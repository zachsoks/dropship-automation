import crypto from "crypto";

const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY!;
const SHOPIFY_API_SECRET = process.env.SHOPIFY_API_SECRET!;
const SHOPIFY_SCOPES = process.env.SHOPIFY_SCOPES!;
const SHOPIFY_APP_URL = process.env.SHOPIFY_APP_URL!;
const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN!;
const SHOPIFY_ADMIN_ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN!;

/* ----------------------------------------
   OAUTH (for real merchant installation)
---------------------------------------- */
export function beginShopifyOAuth(shop: string) {
  if (!shop.endsWith(".myshopify.com")) {
    throw new Error("Invalid shop domain");
  }

  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = `${SHOPIFY_APP_URL}/api/shopify/callback`;

  const oauthUrl =
    `https://${shop}/admin/oauth/authorize?` +
    `client_id=${SHOPIFY_API_KEY}` +
    `&scope=${SHOPIFY_SCOPES}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${state}`;

  return oauthUrl;
}

/* ----------------------------------------
   DIRECT ADMIN API CLIENT (for automations)
---------------------------------------- */
export async function shopifyAdminRequest(path: string, method = "GET", body?: any) {
  const url = `https://${SHOPIFY_STORE_DOMAIN}/admin/api/2024-01/${path}`;

  const res = await fetch(url, {
    method,
    headers: {
      "X-Shopify-Access-Token": SHOPIFY_ADMIN_ACCESS_TOKEN,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("Shopify Admin API Error:", text);
    throw new Error(`Request failed: ${res.status} ${res.statusText}`);
  }

  return res.json();
}
