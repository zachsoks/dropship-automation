// app/components/AutomationsControls.tsx
"use client";

import { useState } from "react";
import Link from "next/link";

export default function AutomationsControls() {
  const [loading, setLoading] = useState<null | "import" | "price">(null);
  const [message, setMessage] = useState<string | null>(null);

  const runImport = async () => {
    setLoading("import");
    setMessage(null);
    try {
      const res = await fetch("/api/import-products", {
        method: "POST",
      });

      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }

      setMessage("✅ Import started successfully.");
    } catch (err) {
      console.error("Import failed:", err);
      setMessage("⚠️ Import failed. Check the API route name or server logs.");
    } finally {
      setLoading(null);
    }
  };

  const runPriceSync = async () => {
    setLoading("price");
    setMessage(null);
    try {
      // ⬇️ adjust this path if your price sync API is named differently
      const res = await fetch("/api/run-price-sync", {
        method: "POST",
      });

      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }

      setMessage("✅ Price sync started successfully.");
    } catch (err) {
      console.error("Price sync failed:", err);
      setMessage("⚠️ Price sync failed. Check the API route name or server logs.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Automations</h2>
      </div>

      {message && (
        <p className="text-sm text-gray-700">
          {message}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {/* Import Products automation */}
        <div className="border rounded-lg p-4 space-y-3 shadow-sm">
          <div>
            <h3 className="text-lg font-semibold">Import Products</h3>
            <p className="text-sm text-gray-600">
              Pull products in from your connected store into DropshipAuto.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={runImport}
              disabled={loading === "import"}
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium disabled:opacity-60"
            >
              {loading === "import" ? "Running…" : "Run import"}
            </button>

            <Link
              href="/automations/import-products"
              className="px-4 py-2 rounded-md border text-sm font-medium hover:bg-gray-50"
            >
              View automation detail
            </Link>
          </div>
        </div>

        {/* Price Sync automation */}
        <div className="border rounded-lg p-4 space-y-3 shadow-sm">
          <div>
            <h3 className="text-lg font-semibold">Run Price Sync</h3>
            <p className="text-sm text-gray-600">
              Sync prices from your vendor/source to your storefront.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={runPriceSync}
              disabled={loading === "price"}
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium disabled:opacity-60"
            >
              {loading === "price" ? "Running…" : "Run price sync"}
            </button>

            <Link
              href="/automations/price-sync"
              className="px-4 py-2 rounded-md border text-sm font-medium hover:bg-gray-50"
            >
              View automation detail
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
