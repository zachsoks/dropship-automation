import { NextResponse } from "next/server";
import { getDb } from "../../lib/mongodb";  // ✅ new correct import

export async function GET() {
  try {
    const db = await getDb();          // ✅ new correct call
    await db.command({ ping: 1 });     // simple connection check

    return NextResponse.json({
      message: "MongoDB Connected Successfully!",
    });
  } catch (error) {
    console.error("MongoDB connection failed:", error);

    return NextResponse.json(
      { message: "MongoDB connection failed" },
      { status: 500 }
    );
  }
}
