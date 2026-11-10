import { NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb";

export async function POST() {
  try {
    const db = await getDb();
    const products = db.collection("products");

    // Optional: clear old Depop demo products so you don't stack duplicates
    await products.deleteMany({ channel: "Depop", isDemo: true });

    const now = new Date();

    const demoProducts = [
      {
        title: "Vintage Racing Jacket",
        price: 69.99,
        channel: "Depop",
        image:
          "https://images.pexels.com/photos/7671166/pexels-photo-7671166.jpeg",
        demandLevel: "HOT",
        createdAt: now,
        isDemo: true,
        source: "depop-demo",
      },
      {
        title: "Y2K Graphic Baby Tee",
        price: 24.99,
        channel: "Depop",
        image:
          "https://images.pexels.com/photos/7691087/pexels-photo-7691087.jpeg",
        demandLevel: "WARM",
        createdAt: now,
        isDemo: true,
        source: "depop-demo",
      },
      {
        title: "Distressed Carpenter Jeans",
        price: 49.99,
        channel: "Depop",
        image:
          "https://images.pexels.com/photos/7671281/pexels-photo-7671281.jpeg",
        demandLevel: "HOT",
        createdAt: now,
        isDemo: true,
        source: "depop-demo",
      },
    ];

    const result = await products.insertMany(demoProducts);

    // Log it in automationLogs so it shows up in your logs page
    await db.collection("automationLogs").insertOne({
      type: "DEPOP_DEMO_IMPORT",
      createdAt: now,
      details: {
        importedCount: result.insertedCount,
      },
    });

    return NextResponse.json(
      { ok: true, importedCount: result.insertedCount },
      { status: 200 }
    );
  } catch (err) {
    console.error("Depop demo import failed:", err);
    return NextResponse.json(
      { ok: false, error: "DEPOP_DEMO_IMPORT_FAILED" },
      { status: 500 }
    );
  }
}
