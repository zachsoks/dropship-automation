// app/api/orders/seed-demo/route.ts
import { NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb";

const CHANNELS = ["shopify", "tiktok", "depop"] as const;
const NAMES = ["Jordan Smith", "Amira Lee", "Devon Clark", "Maya Patel", "Luis Ortega"];

export async function POST() {
  try {
    const db = await getDb();

    // Try to grab some real products to tie orders to
    const products = await db
      .collection("products")
      .find({})
      .limit(10)
      .toArray();

    if (products.length === 0) {
      return NextResponse.json(
        { ok: false, message: "No products found. Import products first." },
        { status: 400 }
      );
    }

    const now = new Date();
    const docs = Array.from({ length: 6 }).map((_, i) => {
      const product =
        products[Math.floor(Math.random() * products.length)];

      return {
        orderNumber: `DEMO-${Date.now()}-${i + 1}`,
        sourceChannel: CHANNELS[i % CHANNELS.length],
        customerName: NAMES[i % NAMES.length],
        productTitle: product.title ?? "Demo Product",
        productId: product._id,
        status: "PENDING" as const,
        createdAt: new Date(now.getTime() - i * 15 * 60 * 1000),
      };
    });

    await db.collection("orders").insertMany(docs);

    await db.collection("automationLogs").insertOne({
      type: "SEED_ORDERS",
      count: docs.length,
      createdAt: new Date(),
    });

    return NextResponse.redirect("/orders");
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { ok: false, error: err.message },
      { status: 500 }
    );
  }
}
