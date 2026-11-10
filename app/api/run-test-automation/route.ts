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
    const logs = db.collection("logs");

    await logs.insertOne({
      event: "test_automation_run",
      metadata: { status: "completed", notes: "Dummy test run" },
      createdAt: new Date(),
    });

    return NextResponse.json({ ok: true, message: "Test automation complete" });
  } catch (err) {
    console.error("Automation error:", err);
    return new NextResponse("Error", { status: 500 });
  }
}
