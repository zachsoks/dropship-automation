"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function RunDepopDemoImportButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isRunning, setIsRunning] = useState(false);
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  const loading = isPending || isRunning;

  const handleClick = async () => {
    if (loading) return;

    setIsRunning(true);
    setLastMessage(null);

    try {
      const res = await fetch("/api/demo-import/depop", {
        method: "POST",
      });

      if (!res.ok) {
        console.error("Depop demo import failed", await res.text());
        setLastMessage("Depop demo import failed. Check logs.");
        return;
      }

      const data = await res.json();
      const count = data?.importedCount ?? 0;

      setLastMessage(
        `Depop demo import complete. Imported ${count} mock product${count === 1 ? "" : "s"}.`
      );

      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      console.error("Depop demo import error", err);
      setLastMessage("Unexpected error during Depop demo import.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className={`px-3 py-2 text-xs rounded ${
          loading ? "opacity-60 cursor-not-allowed" : "hover:bg-slate-700"
        } bg-slate-800 text-white`}
      >
        {loading ? "Importing Depop demo…" : "Run Depop demo import"}
      </button>
      {lastMessage && (
        <p className="text-[11px] text-gray-300 max-w-xs text-right">
          {lastMessage}
        </p>
      )}
    </div>
  );
}
