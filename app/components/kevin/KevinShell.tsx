// app/components/kevin/KevinShell.tsx
"use client";

import { useMemo, useState } from "react";
import { useKevinContext } from "../../lib/kevin/KevinContext";
import type { KevinMessage } from "../../lib/kevin/types";

export default function KevinShell() {
  const { page, product } = useKevinContext();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState<KevinMessage[]>([
    {
      id: "intro",
      type: "intro",
      text: "I’m here when you need me.",
      ts: Date.now(),
    },
  ]);

  const contextBadge = useMemo(() => {
    if (product?.title) return `${page} • ${product.title}`;
    return page;
  }, [page, product]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: KevinMessage = {
      id: crypto.randomUUID(),
      type: "user",
      text,
      ts: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // Optional: quick visibility while debugging context flow
      console.log("🧠 KevinShell sending:", { page, product, message: text });

      const res = await fetch("/api/ai/kevin-conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          page,
          product,
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        const msg =
          data?.error ||
          data?.message ||
          `Kevin route error (${res.status})`;
        throw new Error(msg);
      }

      const kevinMsg: KevinMessage = {
        id: crypto.randomUUID(),
        type: "kevin",
        text: data?.reply ?? "…",
        ts: Date.now(),
      };

      setMessages((prev) => [...prev, kevinMsg]);
    } catch (e: any) {
      const errMsg: KevinMessage = {
        id: crypto.randomUUID(),
        type: "system",
        text: e?.message
          ? `Kevin hit an error: ${e.message}`
          : "Kevin hit an error. Try again.",
        ts: Date.now(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-50 h-12 w-12 rounded-full bg-indigo-500 text-white font-bold shadow-lg"
      >
        K
      </button>

      {open && (
        <div className="fixed bottom-20 right-6 z-50 w-[420px] rounded-2xl border border-slate-800 bg-slate-950 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-slate-100">Kevin</div>
              <div className="text-xs text-slate-400">{contextBadge}</div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-slate-200"
            >
              Close
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-[420px]">
            {messages.map((m: KevinMessage) => {
              const isUser = m.type === "user";
              const isKevin = m.type === "kevin" || m.type === "intro";
              const isSystem = m.type === "system";

              return (
                <div
                  key={m.id}
                  className={[
                    "rounded-2xl border px-3 py-2 text-sm whitespace-pre-wrap",
                    isUser
                      ? "ml-auto max-w-[85%] border-indigo-500/40 bg-indigo-500/10 text-slate-100"
                      : isKevin
                      ? "mr-auto max-w-[85%] border-slate-700 bg-slate-900/40 text-slate-100"
                      : isSystem
                      ? "mr-auto max-w-[85%] border-red-500/40 bg-red-500/10 text-red-200"
                      : "mr-auto max-w-[85%] border-slate-700 bg-slate-900/40 text-slate-100",
                  ].join(" ")}
                >
                  {m.text}
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-800 p-3 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
              placeholder={loading ? "Kevin is thinking…" : "Ask Kevin…"}
              disabled={loading}
              className="flex-1 rounded-lg bg-slate-900/60 border border-slate-800 px-3 py-2 text-sm text-slate-100 outline-none disabled:opacity-60"
            />
            <button
              onClick={send}
              disabled={loading}
              className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
            >
              {loading ? "…" : "Send"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
