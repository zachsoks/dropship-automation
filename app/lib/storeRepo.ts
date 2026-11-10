// app/lib/storeRepo.ts
import { getDb } from "./mongodb";

const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_DEV_STORE_DOMAIN!;
const SHOPIFY_ADMIN_ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN!;

/** Shape we store in Mongo */
export type StoredProduct = {
  _id?: any;
  remoteId: string;
  title: string;
  price?: number;
  channel: string;
  createdAt: Date;
  image?: string;
};

export type AutomationLog = {
  _id?: any;
  automation: string;
  ranAt: Date;
  status: "success" | "error";
  updatedCount?: number;
  error?: string | null;
};

/** ---- Shopify helpers ---- */

async function fetchShopifyProducts() {
  if (!SHOPIFY_STORE_DOMAIN || !SHOPIFY_ADMIN_ACCESS_TOKEN) {
    throw new Error("Shopify env vars missing");
  }

  const url = `https://${SHOPIFY_STORE_DOMAIN}/admin/api/2024-10/products.json?limit=20`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "X-Shopify-Access-Token": SHOPIFY_ADMIN_ACCESS_TOKEN,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Shopify API ${res.status}: ${text}`);
  }

  const data = (await res.json()) as { products: any[] };

  return data.products.map((p) => {
    const firstVariant = p.variants?.[0];
    const mainImage = p.image ?? p.images?.[0];

    return {
      remoteId: String(p.id),
      title: p.title ?? "Untitled product",
      price: firstVariant?.price ? Number(firstVariant.price) : undefined,
      channel: "shopify",
      createdAt: p.created_at ? new Date(p.created_at) : new Date(),
      image: mainImage?.src,
    } as StoredProduct;
  });
}

/** ---- Automation logging ---- */

async function logAutomation(entry: AutomationLog) {
  const db = await getDb();
  await db.collection("automation_logs").insertOne(entry);
}

/** ---- Product IMPORT automation (real Shopify) ---- */

export async function runProductImportAutomation() {
  const db = await getDb();
  const productsCol = db.collection<StoredProduct>("products");

  const startedAt = new Date();

  try {
    const shopifyProducts = await fetchShopifyProducts();

    let updatedCount = 0;

    for (const p of shopifyProducts) {
      if (!p.remoteId) continue;

      const result = await productsCol.updateOne(
        { remoteId: p.remoteId },
        {
          $set: {
            remoteId: p.remoteId,
            title: p.title,
            price: p.price,
            channel: p.channel,
            createdAt: p.createdAt,
            image: p.image,
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );

      if (result.upsertedCount || result.modifiedCount) {
        updatedCount++;
      }
    }

    await logAutomation({
      automation: "run-product-import",
      ranAt: startedAt,
      status: "success",
      updatedCount,
      error: null,
    });

    return { updatedCount };
  } catch (err: any) {
    await logAutomation({
      automation: "run-product-import",
      ranAt: startedAt,
      status: "error",
      updatedCount: 0,
      error: err?.message ?? String(err),
    });

    throw err;
  }
}

/** ---- Price SYNC automation (keep existing behaviour, just simple) ---- */

export async function runPriceSyncAutomation() {
  const db = await getDb();
  const productsCol = db.collection<StoredProduct>("products");

  const startedAt = new Date();
  const products = await productsCol.find({}).toArray();

  let updatedCount = 0;

  for (const p of products) {
    if (typeof p.price !== "number") continue;

    // simple fake price change just so automation does *something*
    const newPrice = Number((p.price * 1.01).toFixed(2));

    const result = await productsCol.updateOne(
      { _id: p._id },
      { $set: { price: newPrice, updatedAt: new Date() } }
    );

    if (result.modifiedCount) updatedCount++;
  }

  await logAutomation({
    automation: "run-price-sync",
    ranAt: startedAt,
    status: "success",
    updatedCount,
    error: null,
  });

  return { updatedCount };
}
