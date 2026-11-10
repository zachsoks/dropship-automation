import Link from "next/link";
import { getDb } from "../lib/mongodb";
import HeatMeter from "../components/HeatMeter";

import RunImportButton from "./RunImportButton";
import RunPriceButton from "./RunPriceButton";
import RunTikTokImportButton from "./RunTikTokImportButton";
import RunDepopDemoImportButton from "./RunDepopDemoImportButton";

type Product = {
  _id: any;
  remoteId?: string;
  title?: string;
  price?: number;
  channel?: string;
  createdAt?: string | Date;
  image?: string;
  demandLevel?: "HOT" | "WARM" | "COLD";
};

// Helper for product image
function getProductImage(product: Product): string {
  if (product.image) return product.image;
  return "https://images.pexels.com/photos/97075/pexels-photo-97075.jpeg";
}

// TEMP: simple demand level logic until we have real AI/metrics
function getDemandLevel(product: Product): "HOT" | "WARM" | "COLD" {
  if (
    product.demandLevel === "HOT" ||
    product.demandLevel === "WARM" ||
    product.demandLevel === "COLD"
  ) {
    return product.demandLevel;
  }

  // dumb fallback based on price
  if (product.price && product.price > 40) return "COLD";
  if (product.price && product.price > 20) return "WARM";
  return "HOT";
}

/* MAIN PAGE – server component */
export default async function ProductsPage() {
  const db = await getDb();

  const products = (await db
    .collection("products")
    .find({})
    .sort({ createdAt: -1 })
    .toArray()) as Product[];

  return (
    <div className="p-6 space-y-6">

      {/* HEADER SECTION */}
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-3xl font-bold">Products</h1>

        <div className="flex items-start gap-3">

          {/* Shopify real import */}
          <RunImportButton />

          {/* Price sync */}
          <RunPriceButton />

          {/* TikTok demo import (if exists) */}
          <RunTikTokImportButton />

          {/* Depop demo import */}
          <RunDepopDemoImportButton />

          {/* Automation details link */}
          <div className="flex items-center">
            <Link
              href="/automations"
              className="text-sm text-blue-700 hover:underline"
            >
              View automation details
            </Link>
          </div>

        </div>
      </div>

      {/* CATALOG SECTION */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Catalog</h2>

        {products.length === 0 ? (
          <p className="text-gray-600">
            No products yet. Try running the import button above.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
              const demand = getDemandLevel(product);

              return (
                <Link
                  key={product._id.toString()}
                  href={`/products/${product._id}`}
                  className="border rounded-lg p-4 shadow-sm hover:shadow-md transition"
                >
                  <img
                    src={getProductImage(product)}
                    alt={product.title || "Product"}
                    className="w-full h-48 object-cover rounded"
                  />

                  <h3 className="mt-3 text-xl font-semibold line-clamp-2">
                    {product.title || "Untitled product"}
                  </h3>

                  <p className="text-sm text-gray-600">
                    {product.channel || "Unknown source"}
                  </p>

                  <p className="mt-1 font-medium text-lg">
                    {product.price != null
                      ? `$${product.price.toFixed(2)}`
                      : "Price N/A"}
                  </p>

                  <div className="mt-3">
                    <HeatMeter level={demand} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
