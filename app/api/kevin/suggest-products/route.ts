// app/api/kevin/suggest-products/route.ts
import { NextResponse } from "next/server";
import { getDb } from "../../../../app/lib/mongodb";

type DemandLevel = "HOT" | "WARM" | "COLD";

function normalizeDemandLevel(v: unknown): DemandLevel | undefined {
  const s = String(v ?? "").toUpperCase().trim();
  if (s === "HOT" || s === "WARM" || s === "COLD") return s as DemandLevel;
  return undefined;
}

function toSafeNumber(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const db = await getDb();

    const docs = await db
      .collection("products")
      .find(
        {},
        {
          projection: {
            _id: 1,
            title: 1,
            price: 1,
            channel: 1,
            demandLevel: 1,
            description: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .limit(8) // give Kevin a better set to choose from
      .toArray();

    const products = docs
      .map((p: any) => {
        const id = String(p?._id ?? "").trim();
        const title = String(p?.title ?? "").trim() || "Untitled product";

        return {
          id,
          title,
          price: toSafeNumber(p?.price, 0),
          channel: p?.channel ? String(p.channel) : undefined,
          demandLevel: normalizeDemandLevel(p?.demandLevel),
          description: p?.description ? String(p.description) : undefined,
        };
      })
      // ✅ IMPORTANT: must have id + title
      .filter((p) => p.id && p.title);

    return NextResponse.json({ products });
  } catch (err: any) {
    console.error("suggest-products error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch suggested products" },
      { status: 500 }
    );
  }
}
