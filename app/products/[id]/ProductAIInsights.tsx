"use client";

type Props = {
  product: any; // keep it loose so TS never complains
};

export default function ProductAIInsights({ product }: Props) {
  return (
    <section className="rounded-lg border border-white/10 bg-black/20 p-4">
      <h2 className="text-lg font-semibold mb-2">AI Insights (demo)</h2>
      <p className="text-sm text-gray-300 mb-3">
        This panel will show real AI-generated insights about this product
        (demand, pricing, angles, and actions). For now, it&apos;s just
        echoing the product data so we can verify wiring.
      </p>

      <pre className="mt-2 text-xs text-gray-400 whitespace-pre-wrap">
        {JSON.stringify(product, null, 2)}
      </pre>
    </section>
  );
}
