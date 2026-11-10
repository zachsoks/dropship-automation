// app/products/RunPriceButton.tsx
"use client";

import RunTikTokImportButton from "./RunTikTokImportButton";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function RunPriceButton() {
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
      // 👇 keep or change to match your real API route
      const res = await fetch("/api/automations/run-price-sync", {
        method: "POST",
      });

      if (!res.ok) {
        console.error("Price sync failed", res.status);
        setLastMessage("❌ Price sync failed – check server logs.");
        return;
      }

      const data = await res.json(); // { ok: true, updatedCount: 3 }

      if (data?.ok) {
        const count = data.updatedCount ?? 0;
        setLastMessage(
          `✅ Price sync complete. Updated ${count} product${
            count === 1 ? "" : "s"
          }.`
        );
      } else {
        setLastMessage("⚠️ Price sync finished, but response was unexpected.");
      }

      // Refresh products so you SEE updated prices
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      console.error("Price sync error", err);
      setLastMessage("❌ Unexpected error while running price sync.");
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
        className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
      >
        {loading ? "Running price sync..." : "Run price sync"}
      </button>

      {lastMessage && (
        <p className="text-xs text-gray-500 max-w-xs text-right">
          {lastMessage}
        </p>
      )}
    </div>
  );
}
