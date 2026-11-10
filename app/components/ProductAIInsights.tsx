// app/components/ProductAIInsights.tsx
"use client";

import { useEffect, useState } from "react";

export type DemandLevel = "HOT" | "WARM" | "COLD";

export type ProductForAI = {
  title?: string;
  price?: number;
  channel?: string;
  demandLevel?: DemandLevel;
  createdAt?: string;
};

type AIInsights = {
  summary: string;
  pricingAdvice: string;
  demandConfidence: string;
  testingIdeas: string[];
};

// product is optional/null-safe so TS never complains at the call-site
type Props = {
  product?: ProductForAI | null;
};

export default function ProductAIInsights({ product }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insight, setInsight] = useState<AIInsights | null>(null);

  useEffect(() => {
    // If no product, don't call the API at all
    if (!product) return;

    // Capture a non-null version of product for the async function
    const safeProduct: ProductForAI = product;

    let cancelled = false;

    async function loadAI(p: ProductForAI) {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/ai/product-insights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: p.title ?? "",
            price: p.price ?? 0,
            channel: p.channel ?? "",
            demandLevel: p.demandLevel ?? "WARM",
            createdAt: p.createdAt ?? "",
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as { insights?: AIInsights };

        if (!cancelled && data.insights) {
          setInsight(data.insights);
        }
      } catch (err) {
        console.error("AI fetch error", err);
        if (!cancelled) {
          setError("AI is temporarily unavailable. Showing placeholder info.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    // Call with the safe, non-null product
    loadAI(safeProduct);

    return () => {
      cancelled = true;
    };
  }, [product]);

  // If there is literally no product, just render a subtle placeholder panel
  if (!product) {
    return (
      <section className="mt-10 rounded-xl border border-slate-700 bg-slate-900/70 p-5 text-sm text-slate-100 shadow-lg">
        <h2 className="text-xl font-semibold mb-2">AI Insights</h2>
        <p className="text-slate-400 text-sm">
          No product data available for AI yet.
        </p>
      </section>
    );
  }

  const niceTitle = product.title || "this product";

  return (
    <section className="mt-10 rounded-xl border border-slate-700 bg-slate-900/70 p-5 text-sm text-slate-100 shadow-lg">
      <h2 className="text-xl font-semibold mb-2">AI Insights</h2>

      <p className="text-slate-300 mb-4">
        Smart, AI-generated insights about {niceTitle}&apos;s demand, pricing and
        testing ideas.
      </p>

      {loading && (
        <p className="text-slate-400 text-sm">Thinking about {niceTitle}…</p>
      )}

      {error && !loading && (
        <p className="text-red-400 text-sm mb-3">{error}</p>
      )}

      {!loading && !error && insight && (
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-1">Summary</h3>
            <p className="text-slate-200">{insight.summary}</p>
          </div>

          <div>
            <h3 className="font-semibold mb-1">Pricing advice</h3>
            <p className="text-slate-200">{insight.pricingAdvice}</p>
          </div>

          <div>
            <h3 className="font-semibold mb-1">Demand confidence</h3>
            <p className="text-slate-200">{insight.demandConfidence}</p>
          </div>

          {insight.testingIdeas && insight.testingIdeas.length > 0 && (
            <div>
              <h3 className="font-semibold mb-1">Ideas to test next</h3>
              <ul className="list-disc list-inside space-y-1 text-slate-200">
                {insight.testingIdeas.map((idea, idx) => (
                  <li key={idx}>{idea}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!loading && !error && !insight && (
        <p className="text-slate-400 text-sm">
          No AI insight yet for this product.
        </p>
      )}
    </section>
  );
}
