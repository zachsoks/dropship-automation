// app/api/products/by-remote-id/route.ts

import { NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb"; // from /app/api/products/by-remote-id/ to /app/lib

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const remoteId = url.searchParams.get("remoteId");

    if (!remoteId) {
      return NextResponse.json(
        { error: "remoteId query parameter is required" },
        { status: 400 }
      );
    }

    const db = await getDb();

    // Be flexible about how the field is stored
    const product = await db.collection("products").findOne({
      $or: [
        { remoteId },
        { remoteID: remoteId },
        { remote_id: remoteId },
      ],
    });

    if (!product) {
      return NextResponse.json(
        {
          error: `No product found with remoteId ${remoteId}`,
          debug: { remoteId },
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ product }, { status: 200 });
  } catch (err: any) {
    console.error("Error in by-remote-id API:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
