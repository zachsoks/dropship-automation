// app/api/debug/shops/route.ts
import { NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb";

export async function GET() {
  try {
    const db = await getDb();
    const shops = await db
      .collection("shops")
      .find({})
      .limit(10)
      .toArray();

    return NextResponse.json({
      ok: true,
      count: shops.length,
      shops,
    });
  } catch (err: any) {
    console.error("DEBUG /api/debug/shops error:", err);
    return NextResponse.json(
      { ok: false, error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}
