// app/api/connect-shopify/route.ts
import { NextResponse, NextRequest } from "next/server";
import { getDb } from "../../lib/mongodb";
import { beginShopifyOAuth } from "../../lib/shopify";

/**
 * STEP 1: Start OAuth when you visit:
 *   GET /api/connect-shopify?shop=dropship-auto-dev.myshopify.com
 *
 * or if you omit ?shop=, it will fall back to SHOPIFY_STORE_DOMAIN.
 */
export async function GET(req: NextRequest) {
  try {
    const url = req.nextUrl;
    const shopFromQuery = url.searchParams.get("shop");
    const fallbackShop = process.env.SHOPIFY_STORE_DOMAIN;

    const shop = shopFromQuery || fallbackShop;

    if (!shop) {
      return NextResponse.json(
        { error: "Missing shop domain. Add ?shop=xxx.myshopify.com or set SHOPIFY_STORE_DOMAIN in .env.local." },
        { status: 400 }
      );
    }

    // Build the Shopify OAuth URL using your helper (redirects to /api/shopify/callback)
    const oauthUrl = beginShopifyOAuth(shop);

    return NextResponse.redirect(oauthUrl);
  } catch (err: any) {
    console.error("ERROR in GET /api/connect-shopify:", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * OPTIONAL: keep your existing POST handler
 * if your UI is already calling POST /api/connect-shopify with { storeUrl } JSON.
 * This just normalizes the URL and stores it in MongoDB as a placeholder.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log("DEBUG – Raw request body:", body);

    const { storeUrl } = body;

    if (!storeUrl || typeof storeUrl !== "string") {
      console.error("DEBUG – Missing or invalid storeUrl:", storeUrl);
      return NextResponse.json(
        { error: "storeUrl is required" },
        { status: 400 }
      );
    }

    // Normalize URL
    const normalizedUrl = storeUrl.startsWith("http")
      ? storeUrl
      : `https://${storeUrl}`;

    const shopHost = new URL(normalizedUrl).host;

    const db = await getDb();

    // Use the SAME collection your import code reads from: "shops"
    const result = await db.collection("shops").updateOne(
      { shop: shopHost },
      {
        $setOnInsert: { createdAt: new Date() },
        $set: {
          shop: shopHost,
          originalStoreUrl: normalizedUrl,
          // token starts null – callback will fill it with a real shpat_ value
          accessToken: null,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    console.log("DEBUG – Upserted store record, matched:", result.matchedCount, "modified:", result.modifiedCount);

    return NextResponse.json({
      message: "Shopify store saved to MongoDB!",
      shop: shopHost,
    });

  } catch (error: any) {
    console.error("Error inserting store:", error);
    return NextResponse.json(
      { error: error?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}
