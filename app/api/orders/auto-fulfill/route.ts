// app/api/orders/auto-fulfill/route.ts
import { NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb";

function randomTracking() {
  const n = Math.floor(Math.random() * 1_000_000_000)
    .toString()
    .padStart(9, "0");
  return `TRK${n}`;
}

export async function POST() {
  try {
    const db = await getDb();

    const pending = await db
      .collection("orders")
      .find({ status: "PENDING" })
      .toArray();

    if (pending.length === 0) {
      return NextResponse.redirect("/orders");
    }

    const now = new Date();

    const bulk = db.collection("orders").initializeUnorderedBulkOp();
    for (const order of pending) {
      bulk
        .find({ _id: order._id })
        .updateOne({
          $set: {
            status: "FULFILLED",
            trackingNumber: randomTracking(),
            fulfilledAt: now,
          },
        });
    }
    await bulk.execute();

    await db.collection("automationLogs").insertOne({
      type: "AUTO_FULFILL",
      processedCount: pending.length,
      createdAt: now,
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
