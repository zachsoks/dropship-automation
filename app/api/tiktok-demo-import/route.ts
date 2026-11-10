import { NextResponse } from "next/server";
import { getDb } from "../../../app/lib/mongodb";

export async function POST() {
  try {
    const db = await getDb();

    // --- Step 1: Mock TikTok products ---
    const mockProducts = [
      {
        title: "LED Sunset Projection Lamp",
        price: 14.99,
        channel: "TikTok",
        image:
          "https://images.pexels.com/photos/276396/pexels-photo-276396.jpeg",
        createdAt: new Date(),
        demandLevel: "HOT",
      },
      {
        title: "Viral Mini Thermal Printer",
        price: 29.99,
        channel: "TikTok",
        image:
          "https://images.pexels.com/photos/2528118/pexels-photo-2528118.jpeg",
        createdAt: new Date(),
        demandLevel: "WARM",
      },
      {
        title: "Pet Grooming Deshedding Tool",
        price: 18.0,
        channel: "TikTok",
        image:
          "https://images.pexels.com/photos/1404819/pexels-photo-1404819.jpeg",
        createdAt: new Date(),
        demandLevel: "HOT",
      },
    ];

    // --- Step 2: Insert into MongoDB ---
    const result = await db.collection("products").insertMany(mockProducts);

    // --- Step 3: Log automation run ---
    await db.collection("automationLogs").insertOne({
      type: "TIKTOK_IMPORT",
      createdAt: new Date(),
      importedCount: mockProducts.length,
    });

    return NextResponse.json({
      ok: true,
      importedCount: mockProducts.length,
    });
  } catch (err) {
    console.error("TikTok demo import error:", err);
    return NextResponse.json(
      { ok: false, error: "TikTok import failed" },
      { status: 500 }
    );
  }
}
