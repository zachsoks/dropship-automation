// app/components/KevinDock.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type DemandLevel = "HOT" | "WARM" | "COLD";

export type KevinDockProduct = {
  id: string;
  title: string;
  description?: string;
  price: number;
  demandLevel?: DemandLevel;
  channel?: string;
};

type KevinDockProps = {
  product?: KevinDockProduct;
  page?: string; // will be provided by KevinDockMount
};

type KevinMessage = {
  role: "kevin" | "user";
  text: string;
};

type KevinResponse = {
  reply: string;
  nextStage: string;
};

type KevinContextEventDetail = {
  page: string;
  product: {
    id: string;
    title?: string;
    price?: number;
    demandLevel?: string;
    channel?: string;
    description?: string;
  } | null;
};

type SuggestedProduct = {
  id: string;
  title: string;
  price: number;
  channel?: string;
  demandLevel?: DemandLevel;
  description?: string;
};

function normalizeDemandLevel(value?: string): DemandLevel | undefined {
  const v = String(value ?? "").toUpperCase().trim();
  if (v === "HOT" || v === "WARM" || v === "COLD") return v as DemandLevel;
  return undefined;
}

function buildNextActions(level: DemandLevel): { title: string; why: string }[] {
  if (level === "HOT") {
    return [
      { title: "Scale testing", why: "Demand is HOT—prioritize volume capture." },
      { title: "Generate 5 new ad angles", why: "More creative iteration finds winners faster." },
      { title: "Test a slightly higher price", why: "HOT demand often tolerates +5–10%." },
    ];
  }

  if (level === "WARM") {
    return [
      { title: "Run a 3–7 day test", why: "WARM is viable but unproven—validate quickly." },
      { title: "Test 2 price points", why: "WARM demand is often price-sensitive." },
      { title: "Try 2 channels", why: "Channel fit can be the difference-maker." },
    ];
  }

  return [
    { title: "Don’t spend on ads yet", why: "COLD demand has low ROI odds." },
    { title: "Adjust the offer", why: "Try a bundle/variant to increase perceived value." },
    { title: "Swap product or niche", why: "Time is better spent on stronger-signal items." },
  ];
}

function formatNextActionsMessage(productTitle: string, level: DemandLevel) {
  const actions = buildNextActions(level);
  const lines = actions.map((a, i) => `${i + 1}) ${a.title} — ${a.why}`).join("\n");
  return `Next actions for "${productTitle}"\nDemand: ${level}\n\n${lines}`;
}

/** Command helpers */
function isCommand(text: string) {
  return text.trim().startsWith("/");
}
function getCommand(text: string) {
  return text.trim().split(/\s+/)[0].toLowerCase();
}

function localCommandReply(cmd: string, ctxProduct: KevinDockProduct | null, level: DemandLevel) {
  const title = ctxProduct?.title ?? "this page";
  const price = typeof ctxProduct?.price === "number" ? ctxProduct.price : 0;
  const channel = ctxProduct?.channel ?? "Unknown";

  if (cmd === "/help") {
    return `Commands:
  /next  — show next actions
  /ads   — generate ad angles
  /price — pricing test suggestions
  /help  — show commands

Tip: click “Suggest products” to pick from your catalog.`;
  }

  if (cmd === "/next") {
    if (!ctxProduct?.title) return `No product context yet. Open a product page and try /next.`;
    return formatNextActionsMessage(ctxProduct.title, level);
  }

  if (cmd === "/price") {
    if (!ctxProduct?.title) return `No product context yet. Open a product page and try /price.`;
    const base = price > 0 ? price : 0;
    const low = Math.max(1, Math.round(base * 0.9));
    const mid = Math.max(1, Math.round(base * 1.0));
    const high = Math.max(1, Math.round(base * 1.1));

    return `Pricing test for "${title}"
Demand: ${level}
Channel: ${channel}

Test 3 price points:
1) $${low}
2) $${mid}
3) $${high}

Run 3–7 days and compare CVR + CPA.`;
  }

  if (cmd === "/ads") {
    if (!ctxProduct?.title) return `No product context yet. Open a product page and try /ads.`;
    return `Ad angles for "${title}" (Demand: ${level})
1) Problem → Solution
2) Luxury / premium flex
3) Before vs After
4) 3 reasons you need this
5) Unboxing + reaction

Say: "make hooks for #3" and I’ll write 10 hooks.`;
  }

  return `Unknown command. Type /help`;
}

export default function KevinDock({ product, page }: KevinDockProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<KevinMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<string>("INTRO");

  const [ctxPage, setCtxPage] = useState<string | null>(page ?? null);
  const [ctxProduct, setCtxProduct] = useState<KevinDockProduct | null>(product ?? null);

  const [suggested, setSuggested] = useState<SuggestedProduct[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  const lastAutoKeyRef = useRef<string>("");
  const openedOnceRef = useRef(false);

  // Keep ctxPage in sync with prop changes (prevents "unknown")
  useEffect(() => {
    if (page) setCtxPage(page);
  }, [page]);

  // Listen for page context events
  useEffect(() => {
    function handleContext(event: Event) {
      const e = event as CustomEvent<KevinContextEventDetail>;
      const detail = e.detail;

      if (detail?.page) setCtxPage(detail.page);

      if (detail?.product?.id) {
        setCtxProduct({
          id: detail.product.id,
          title: detail.product.title ?? "",
          description: detail.product.description ?? "",
          channel: detail.product.channel ?? "",
          price: typeof detail.product.price === "number" ? detail.product.price : 0,
          demandLevel: normalizeDemandLevel(detail.product.demandLevel),
        });
      } else {
        setCtxProduct(null);
      }
    }

    window.addEventListener("kevin:page_context", handleContext as EventListener);
    return () => window.removeEventListener("kevin:page_context", handleContext as EventListener);
  }, []);

  const headerLabel = useMemo(() => {
    if (ctxProduct?.title) return `product_detail · ${ctxProduct.title}`;
    if (ctxPage) return ctxPage;
    return "dashboard";
  }, [ctxProduct?.title, ctxPage]);

  const effectiveDemandLevel: DemandLevel = useMemo(() => {
    return ctxProduct?.demandLevel ?? "WARM";
  }, [ctxProduct?.demandLevel]);

  const nextActions = useMemo(() => buildNextActions(effectiveDemandLevel), [effectiveDemandLevel]);

  function runLocalCommand(cmdText: string) {
    const cleaned = cmdText.trim();
    const reply = localCommandReply(getCommand(cleaned), ctxProduct, effectiveDemandLevel);
    setMessages((prev) => [...prev, { role: "user", text: cleaned }, { role: "kevin", text: reply }]);
  }

  async function fetchSuggestedProducts() {
    setSuggestLoading(true);
    setSuggestError(null);
    setSuggested([]);

    try {
      const res = await fetch("/api/kevin/suggest-products", { method: "GET" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);

      const raw: any[] = Array.isArray(data?.products) ? data.products : [];

      const list: SuggestedProduct[] = raw
        .map((p: any) => ({
          id: String(p?.id ?? p?._id ?? ""),
          title: String(p?.title ?? ""),
          price: typeof p?.price === "number" ? p.price : Number(p?.price ?? 0),
          channel: typeof p?.channel === "string" ? p.channel : undefined,
          demandLevel: normalizeDemandLevel(p?.demandLevel) ?? undefined,
          description: typeof p?.description === "string" ? p.description : undefined,
        }))
        .filter((p) => p.id && p.title);

      setSuggested(list);

      setMessages((prev) => [
        ...prev,
        {
          role: "kevin",
          text: list.length ? "Pick a product from your catalog below." : "No products found in your catalog yet.",
        },
      ]);
    } catch (e: any) {
      const msg = e?.message || "Failed to load suggestions";
      setSuggestError(msg);
      setMessages((prev) => [...prev, { role: "kevin", text: `Couldn’t load catalog suggestions: ${msg}` }]);
    } finally {
      setSuggestLoading(false);
    }
  }

  function selectSuggestedProduct(p: SuggestedProduct) {
    const picked: KevinDockProduct = {
      id: p.id,
      title: p.title,
      price: typeof p.price === "number" ? p.price : 0,
      channel: p.channel ?? "",
      description: p.description ?? "",
      demandLevel: p.demandLevel,
    };

    setCtxProduct(picked);

    setMessages((prev) => [
      ...prev,
      { role: "user", text: `Select product: ${p.title}` },
      { role: "kevin", text: `Locked in: "${p.title}". Type /ads for angles or /price for pricing.` },
      { role: "kevin", text: formatNextActionsMessage(picked.title, picked.demandLevel ?? "WARM") },
    ]);

    lastAutoKeyRef.current = `${picked.id}:${picked.demandLevel ?? "WARM"}`;
  }

  // On open: show intro once
  useEffect(() => {
    if (!open) return;

    if (!openedOnceRef.current) {
      openedOnceRef.current = true;

      if (ctxProduct?.title) {
        setMessages([{ role: "kevin", text: formatNextActionsMessage(ctxProduct.title, effectiveDemandLevel) }]);
        lastAutoKeyRef.current = `${ctxProduct.id}:${effectiveDemandLevel}`;
      } else {
        setMessages([{ role: "kevin", text: `I'm here when you need me. Type /help or click “Suggest products”.` }]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) openedOnceRef.current = false;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!ctxProduct?.id || !ctxProduct.title) return;

    const key = `${ctxProduct.id}:${effectiveDemandLevel}`;
    if (lastAutoKeyRef.current === key) return;

    setMessages((prev) => [...prev, { role: "kevin", text: formatNextActionsMessage(ctxProduct.title, effectiveDemandLevel) }]);
    lastAutoKeyRef.current = key;
  }, [open, ctxProduct?.id, ctxProduct?.title, effectiveDemandLevel]);

  async function sendMessage(text: string) {
    setLoading(true);

    if (text) setMessages((prev) => [...prev, { role: "user", text }]);

    const res = await fetch("/api/ai/kevin-conversation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text,
        stage,
        page: ctxPage ?? "dashboard",
        product: ctxProduct,
      }),
    });

    const data = (await res.json()) as KevinResponse;
    setMessages((prev) => [...prev, { role: "kevin", text: data.reply }]);
    setStage(data.nextStage);
    setLoading(false);
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-50 h-12 w-12 rounded-full bg-blue-600 text-white font-bold shadow-lg"
        aria-label="Open Kevin"
      >
        K
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-80 rounded-xl border bg-white shadow-xl flex flex-col">
          <div className="p-3 border-b font-semibold text-sm flex items-center justify-between gap-2">
            <span>Kevin · Assistant</span>
            <span className="text-[11px] text-gray-500 truncate max-w-[190px]">{headerLabel}</span>
          </div>

          <div className="px-3 pt-3 pb-2 border-b bg-gray-50 flex gap-2 flex-wrap items-center">
            <button
              type="button"
              onClick={fetchSuggestedProducts}
              disabled={suggestLoading}
              className="text-xs px-2 py-1 rounded-full border bg-white hover:bg-gray-100 disabled:opacity-60"
            >
              {suggestLoading ? "Loading…" : "Suggest products"}
            </button>

            {["/help", "/next", "/ads", "/price"].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runLocalCommand(cmd)}
                className="text-xs px-2 py-1 rounded-full border bg-white hover:bg-gray-100"
              >
                {cmd}
              </button>
            ))}
          </div>

          {(suggestError || suggested.length > 0) && (
            <div className="px-3 pt-3 pb-2 border-b bg-gray-50">
              {suggestError && <div className="text-xs text-red-600 mb-2">{suggestError}</div>}

              {suggested.length > 0 && (
                <>
                  <div className="text-xs font-semibold text-gray-700 mb-2">Catalog picks</div>
                  <div className="flex flex-col gap-2">
                    {suggested.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => selectSuggestedProduct(p)}
                        className="text-left rounded-lg border bg-white hover:bg-gray-100 px-3 py-2"
                      >
                        <div className="text-sm font-semibold text-gray-900 truncate">{p.title}</div>
                        <div className="text-[11px] text-gray-600">
                          ${Number(p.price || 0).toFixed(2)}
                          {p.channel ? ` • ${p.channel}` : ""}
                          {p.demandLevel ? ` • ${p.demandLevel}` : ""}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {ctxProduct?.title && (
            <div className="px-3 pt-3 pb-2 border-b bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-gray-700">Next actions</div>
                <div className="text-[11px] text-gray-600">
                  Demand: <span className="font-semibold">{effectiveDemandLevel}</span>
                </div>
              </div>

              <ul className="mt-2 space-y-1 text-[12px] text-gray-700">
                {nextActions.map((a, idx) => (
                  <li key={idx} className="leading-snug">
                    <span className="font-semibold">
                      {idx + 1}. {a.title}
                    </span>{" "}
                    <span className="text-gray-500">— {a.why}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-2 text-[11px] text-gray-500">
                Tip: type <span className="font-mono">/help</span>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-sm">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded px-2 py-1 whitespace-pre-line ${
                  m.role === "kevin" ? "bg-gray-100 text-gray-900" : "bg-blue-600 text-white ml-auto"
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && <div className="text-xs text-gray-400">Kevin is thinking…</div>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const text = input.trim();
              if (!text) return;

              if (isCommand(text)) {
                runLocalCommand(text);
                setInput("");
                return;
              }

              sendMessage(text);
              setInput("");
            }}
            className="p-2 border-t flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 border rounded px-2 py-1 text-sm"
              placeholder="Ask Kevin…"
            />
            <button type="submit" disabled={loading} className="px-3 rounded bg-blue-600 text-white text-sm disabled:opacity-60">
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}
