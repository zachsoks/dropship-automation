import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI!;
const DB_NAME = "dropship-automation";

let cachedClient: MongoClient | null = null;

async function getDb() {
  if (!cachedClient) {
    cachedClient = await MongoClient.connect(MONGODB_URI);
  }
  return cachedClient.db(DB_NAME);
}

export async function POST() {
  try {
    const db = await getDb();
    const products = db.collection("products");
    const logs = db.collection("logs");

    // Mock products – standing in for real TikTok API data
    const mockProducts = [
      {
        platform: "tiktok_mock",
        remoteId: "tt-prod-001",
        title: "LED Car Interior Strip Lights",
        price: 19.99,
        currency: "USD",
        status: "active",
      },
      {
        platform: "tiktok_mock",
        remoteId: "tt-prod-002",
        title: "Wireless CarPlay Adapter",
        price: 59.99,
        currency: "USD",
        status: "active",
      },
      {
        platform: "tiktok_mock",
        remoteId: "tt-prod-003",
        title: "Anti-Spill Car Trash Bin",
        price: 14.5,
        currency: "USD",
        status: "active",
      },
    ];

    // Upsert each product (so repeated imports don’t create duplicates)
    for (const p of mockProducts) {
      const now = new Date();

      await products.updateOne(
        { platform: p.platform, remoteId: p.remoteId },
        {
          $set: {
            title: p.title,
            price: p.price,
            currency: p.currency,
            status: p.status,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true }
      );
    }

    // Log the automation run
    await logs.insertOne({
      event: "products_import",
      metadata: {
        platform: "tiktok_mock",
        importedCount: mockProducts.length,
      },
      createdAt: new Date(),
    });

    return NextResponse.json({
      ok: true,
      imported: mockProducts.length,
      message: "Mock products imported successfully",
    });
  } catch (err) {
    console.error("Import products error:", err);
    return new NextResponse("Error importing products", { status: 500 });
  }
}
