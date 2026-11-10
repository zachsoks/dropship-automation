// app/products/RunImportButton.tsx
"use client";

import RunTikTokImportButton from "./RunTikTokImportButton";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function RunImportButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isRunning, setIsRunning] = useState(false);
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  const loading = isPending || isRunning;

  async function handleClick() {
    if (loading) return;

    setIsRunning(true);
    setLastMessage(null);

    try {
      // 🔥 POINTED AT YOUR REAL ROUTE: /api/import-products
      const res = await fetch("/api/import-products", {
        method: "POST",
      });

      if (!res.ok) {
        console.error("Product import failed", res.status);
        setLastMessage("❌ Product import failed – check server logs.");
        return;
      }

      const data = await res.json(); // { ok: true, importedCount }

      if (data?.ok) {
        const count = data.importedCount ?? 0;
        setLastMessage(
          `✅ Product import complete. Imported ${count} product${
            count === 1 ? "" : "s"
          }.`
        );
      } else {
        setLastMessage("⚠️ Product import finished, but response was unexpected.");
      }

      // Refresh products page to see new items
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      console.error("Product import error", err);
      setLastMessage("❌ Unexpected error while running product import.");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="inline-flex items-center rounded-md bg-gray-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-800 disabled:opacity-60"
      >
        {loading ? "Importing products..." : "Import products"}
      </button>

      {lastMessage && (
        <p className="text-xs text-gray-500 max-w-xs text-right">
          {lastMessage}
        </p>
      )}
    </div>
  );
}
