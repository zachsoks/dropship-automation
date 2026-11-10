const ADMIN_API_TOKEN = process.env.SHOPIFY_ADMIN_API_ACCESS_TOKEN!;
const SHOP = process.env.SHOPIFY_STORE_DOMAIN!;

export async function getProductsFromShopify() {
  const url = `https://${SHOP}/admin/api/2023-10/products.json`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "X-Shopify-Access-Token": ADMIN_API_TOKEN,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Shopify API error: ${res.status}`);
  }

  const data = await res.json();
  return data.products;
}
