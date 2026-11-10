// app/api/automations/run-price-sync/route.ts
import { NextResponse } from "next/server";
import { runPriceSyncAutomation } from "../../../lib/storeRepo";
import { getDb } from "../../../lib/mongodb";

export async function POST() {
  try {
    const { updatedCount } = await runPriceSyncAutomation();

    // Log successful run (fire-and-forget style; don't break if it fails)
    try {
      const db = await getDb();
      await db.collection("automation_logs").insertOne({
        automation: "run-price-sync",
        status: "success",
        updatedCount,
        ranAt: new Date(),
      });
    } catch (logErr) {
      console.error("Failed to write automation log (success):", logErr);
    }

    return NextResponse.json({
      ok: true,
      updatedCount,
    });
  } catch (err: any) {
    console.error("runPriceSyncAutomation failed:", err);

    // Log failed run
    try {
      const db = await getDb();
      await db.collection("automation_logs").insertOne({
        automation: "run-price-sync",
        status: "error",
        errorMessage: err?.message || String(err),
        ranAt: new Date(),
      });
    } catch (logErr) {
      console.error("Failed to write automation log (error):", logErr);
    }

    return NextResponse.json(
      {
        ok: false,
        error: err?.message || "Unknown error while syncing prices",
      },
      { status: 500 }
    );
  }
}
