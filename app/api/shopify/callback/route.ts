// app/api/shopify/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb";

const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY!;
const SHOPIFY_API_SECRET = process.env.SHOPIFY_API_SECRET!;
const APP_URL = process.env.SHOPIFY_APP_URL || "http://localhost:3000";

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const shop = url.searchParams.get("shop");
  const code = url.searchParams.get("code");

  if (!shop || !code) {
    console.error("Shopify callback missing shop or code", { shop, code });
    return NextResponse.json(
      { error: "Missing required Shopify OAuth parameters" },
      { status: 400 }
    );
  }

  try {
    // Exchange code for a permanent access token
    const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: SHOPIFY_API_KEY,
        client_secret: SHOPIFY_API_SECRET,
        code,
      }),
    });

    if (!tokenRes.ok) {
      const text = await tokenRes.text();
      console.error("Failed to exchange code for token:", tokenRes.status, text);
      return NextResponse.json(
        { error: "Failed to get access token from Shopify" },
        { status: 500 }
      );
    }

    const data = (await tokenRes.json()) as { access_token: string };
    const accessToken = data.access_token;

    console.log("Shopify access token obtained:", accessToken.slice(0, 8) + "...");

    const db = await getDb();
    await db.collection("shops").updateOne(
      { shop },
      {
        $set: {
          shop,
          accessToken,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    console.log("Saved Shopify token to Mongo for", shop);

    // Send user back into your app (e.g., Settings page)
    return NextResponse.redirect(`${APP_URL}/settings?shopConnected=1`);
  } catch (err: any) {
    console.error("Error in Shopify callback:", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error in callback" },
      { status: 500 }
    );
  }
}
