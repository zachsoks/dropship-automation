// app/api/shopify/start/route.ts
import { NextResponse } from "next/server";
import { beginShopifyOAuth } from "../../../lib/shopify";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  let shop = searchParams.get("shop")?.trim() || "";

  if (!shop) {
    return NextResponse.json(
      { error: "Missing shop query parameter (?shop=...)" },
      { status: 400 }
    );
  }

  // Allow either "dropship-auto-dev" or "dropship-auto-dev.myshopify.com"
  if (!shop.endsWith(".myshopify.com")) {
    shop = `${shop}.myshopify.com`;
  }

  try {
    const authUrl = beginShopifyOAuth(shop); // from lib/shopify.ts
    return NextResponse.redirect(authUrl);
  } catch (err: any) {
    console.error("Error building Shopify OAuth URL:", err);
    return NextResponse.json(
      { error: "Failed to start Shopify OAuth" },
      { status: 500 }
    );
  }
}
