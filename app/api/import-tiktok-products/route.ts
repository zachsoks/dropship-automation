import { NextResponse } from "next/server";
import { getDb } from "../../lib/mongodb";

// Shape of our TikTok demo products
type TikTokProduct = {
  remoteId: string;
  title: string;
  price: number;
  channel: "TIKTOK_SHOP";
  image: string;
  demandLevel: "HOT" | "WARM" | "COLD";
};

export async function POST() {
  try {
    const db = await getDb();
    const productsCol = db.collection("products");
    const logsCol = db.collection("automationLogs");

    // Static TikTok-style demo products
    const demoProducts: TikTokProduct[] = [
      {
        remoteId: "tiktok-demo-1",
        title: "LED Galaxy Projector",
        price: 39.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/7915356/pexels-photo-7915356.jpeg",
        demandLevel: "HOT",
      },
      {
        remoteId: "tiktok-demo-2",
        title: "Sunset Lamp (RGB)",
        price: 24.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/7014332/pexels-photo-7014332.jpeg",
        demandLevel: "HOT",
      },
      {
        remoteId: "tiktok-demo-3",
        title: "Viral Car Cleaning Gel",
        price: 12.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/6898858/pexels-photo-6898858.jpeg",
        demandLevel: "WARM",
      },
      {
        remoteId: "tiktok-demo-4",
        title: "Mini Portable Blender",
        price: 34.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/3738061/pexels-photo-3738061.jpeg",
        demandLevel: "HOT",
      },
      {
        remoteId: "tiktok-demo-5",
        title: "Wireless LED Makeup Mirror",
        price: 29.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/3738082/pexels-photo-3738082.jpeg",
        demandLevel: "WARM",
      },
      {
        remoteId: "tiktok-demo-6",
        title: "Desk RGB Strip Light Kit",
        price: 18.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/7014333/pexels-photo-7014333.jpeg",
        demandLevel: "HOT",
      },
      {
        remoteId: "tiktok-demo-7",
        title: "MagSafe Grip Case",
        price: 19.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/5081393/pexels-photo-5081393.jpeg",
        demandLevel: "WARM",
      },
      {
        remoteId: "tiktok-demo-8",
        title: "Viral Lash Growth Kit",
        price: 27.99,
        channel: "TIKTOK_SHOP",
        image:
          "https://images.pexels.com/photos/3738345/pexels-photo-3738345.jpeg",
        demandLevel: "HOT",
      },
    ];

    let affectedCount = 0;

    // Upsert so you can click the button multiple times
    for (const product of demoProducts) {
      const now = new Date();

      const result = await productsCol.updateOne(
        { remoteId: product.remoteId, channel: product.channel },
        {
          $set: {
            ...product,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true }
      );

      if (result.upsertedCount > 0 || result.modifiedCount > 0) {
        affectedCount += 1;
      }
    }

    // Log automation run
    await logsCol.insertOne({
      type: "TIKTOK_IMPORT",
      createdAt: new Date(),
      meta: {
        importedCount: affectedCount,
        channel: "TIKTOK_SHOP",
      },
    });

    return NextResponse.json({
      ok: true,
      importedCount: affectedCount,
    });
  } catch (err) {
    console.error("[import-tiktok-products] error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Failed to import TikTok demo products",
      },
      { status: 500 }
    );
  }
}
