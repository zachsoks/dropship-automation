// app/products/[id]/page.tsx
import Image from "next/image";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { getDb } from "../../lib/mongodb";

import ProductAIInsights, {
  ProductForAI,
  DemandLevel,
} from "../../components/ProductAIInsights";

import GenerateAdsPanel, { AdsProduct } from "../../components/GenerateAdsPanel";
import KevinPageContext from "../../components/kevin/KevinPageContext";

type Product = {
  _id: any;
  title?: string;
  description?: string;
  price?: number;
  channel?: string;
  image?: string;
  demandLevel?: DemandLevel;
  createdAt?: string | Date;
};

function getProductImage(product: Product): string {
  if (product.image) return product.image;
  return "https://images.pexels.com/photos/97075/pexels-photo-97075.jpeg";
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const db = await getDb();
  const collection = db.collection("products");

  let product: Product | null = null;

  if (ObjectId.isValid(id)) {
    product = (await collection.findOne({
      _id: new ObjectId(id),
    })) as Product | null;
  }

  if (!product) {
    product = (await collection.findOne({
      _id: id as any,
    })) as Product | null;
  }

  if (!product) return notFound();

  const demandLevel: DemandLevel =
    (product.demandLevel as DemandLevel) ?? "WARM";

  const createdDate: Date | null =
    product.createdAt instanceof Date
      ? product.createdAt
      : product.createdAt
      ? new Date(product.createdAt)
      : null;

  const productForAI: ProductForAI = {
    title: product.title ?? "",
    price: product.price ?? 0,
    channel: product.channel ?? "",
    demandLevel,
    createdAt: createdDate ? createdDate.toISOString() : "",
  };

  const adsProduct: AdsProduct = {
    title: product.title ?? "",
    price: product.price ?? 0,
    channel: product.channel ?? "TikTok",
    demandLevel,
    createdAt: createdDate
      ? createdDate.toISOString()
      : new Date().toISOString(),
  };

  const image = getProductImage(product);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 space-y-10">
      <KevinPageContext
        page="product_detail"
        product={{
          id: String(product._id),
          title: product.title ?? "",
          description: product.description ?? "",
          price: product.price ?? 0,
          demandLevel,
          channel: product.channel ?? "",
        }}
      />

      <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 grid gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
          <div className="aspect-[16/9] relative">
            <Image
              src={image}
              alt={product.title ?? "Product"}
              fill
              className="object-cover"
            />
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-3xl font-semibold text-slate-50">
            {product.title ?? "Untitled product"}
          </h1>

          <p className="text-slate-400 text-sm">
            Channel:{" "}
            <span className="font-medium text-slate-200">
              {product.channel ?? "Unknown"}
            </span>
          </p>

          <p className="text-2xl font-semibold text-slate-50">
            {typeof product.price === "number"
              ? `$${product.price.toFixed(2)}`
              : "No price"}
          </p>

          <div className="mt-4">
            <p className="text-slate-400 text-sm mb-1">Demand</p>

            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full ${
                  demandLevel === "HOT"
                    ? "bg-red-500"
                    : demandLevel === "WARM"
                    ? "bg-yellow-400"
                    : "bg-slate-500"
                }`}
                style={{
                  width:
                    demandLevel === "HOT"
                      ? "100%"
                      : demandLevel === "WARM"
                      ? "65%"
                      : "30%",
                }}
              />
            </div>

            {/* ✅ Only ever show: COLD | WARM | HOT */}
            <p className="mt-1 text-xs text-slate-400">{demandLevel}</p>
          </div>

          {createdDate && (
            <p className="text-xs text-slate-500">
              Created at:{" "}
              {createdDate.toLocaleString(undefined, {
                year: "numeric",
                month: "short",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}
        </div>
      </section>

      <ProductAIInsights product={productForAI} />

      <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-6">
        <h2 className="text-lg font-semibold text-slate-50 mb-1">
          Kevin — Ad Generator
        </h2>
        <p className="text-sm text-slate-400 mb-4">
          Generate TikTok & Facebook ads using Kevin’s marketing brain.
        </p>

        <GenerateAdsPanel product={adsProduct} />
      </section>
    </main>
  );
}
