import { NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb";

type ShopifyProduct = {
  id: number | string;
  title: string;
  variants?: { price?: string }[];
  image?: { src?: string };
};

async function getProductsFromShopify(): Promise<ShopifyProduct[]> {
  const shopDomain = process.env.SHOPIFY_SHOP_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_API_ACCESS_TOKEN;
  const apiVersion = process.env.SHOPIFY_API_VERSION || "2023-10";

  if (!shopDomain || !token) {
    console.error("Missing Shopify env config", {
      shopDomain,
      hasToken: !!token,
    });
    throw new Error("Missing Shopify configuration (domain or token)");
  }

  const url = `https://${shopDomain}/admin/api/${apiVersion}/products.json?limit=10`;

  console.log("Calling Shopify:", url);

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "X-Shopify-Access-Token": token,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("Shopify API error:", res.status, text);
    throw new Error(`Shopify API error ${res.status}`);
  }

  const data = await res.json();
  return (data.products as ShopifyProduct[]) ?? [];
}

export async function POST() {
  const db = await getDb();

  try {
    const products = await getProductsFromShopify();

    let imported = 0;

    for (const p of products) {
      const remoteId = String(p.id);
      const priceStr = p.variants?.[0]?.price ?? "0";
      const price = Number.parseFloat(priceStr);

      const result = await db.collection("products").updateOne(
        { remoteId },
        {
          $set: {
            remoteId,
            title: p.title,
            price: Number.isFinite(price) ? price : 0,
            channel: "shopify",
            image: p.image?.src ?? null,
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );

      if (result.upsertedCount || result.modifiedCount) {
        imported++;
      }
    }

    await db.collection("automationLogs").insertOne({
      createdAt: new Date(),
      name: "run-product-import",
      status: "success",
      imported,
    });

    // 👇 expose imported count clearly
    return NextResponse.json({ ok: true, imported });
  } catch (err: any) {
    console.error("IMPORT ERROR", err);

    await db.collection("automationLogs").insertOne({
      createdAt: new Date(),
      name: "run-product-import",
      status: "error",
      errorMessage: err?.message ?? String(err),
    });

    return NextResponse.json(
      { ok: false, imported: 0, error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}
