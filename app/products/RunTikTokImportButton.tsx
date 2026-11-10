"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function RunTikTokImportButton() {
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
      const res = await fetch("/api/tiktok-demo-import", {
        method: "POST",
      });

      if (!res.ok) {
        console.error("TikTok import failed", await res.text());
        setLastMessage("TikTok demo import failed.");
        return;
      }

      const data = await res.json().catch(() => ({} as any));
      const imported = data?.importedCount ?? 0;

      setLastMessage(
        `TikTok demo import complete. Imported ${imported} mock product${
          imported === 1 ? "" : "s"
        }.`
      );

      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      console.error("TikTok import error", err);
      setLastMessage("TikTok demo import failed (network error).");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={loading}
        className={`px-3 py-1.5 rounded text-xs font-medium border border-purple-500/70 bg-purple-600/80 text-white hover:bg-purple-600 disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        {loading ? "Importing TikTok demo…" : "Run TikTok demo import"}
      </button>
      {lastMessage && (
        <p className="text-[10px] text-right text-gray-300 max-w-xs">
          {lastMessage}
        </p>
      )}
    </div>
  );
}
