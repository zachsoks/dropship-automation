// app/products/detail/GenerateAdsPanel.tsx
"use client";

import { useEffect, useRef, useState } from "react";

type GenerateAdPanelProps = {
  product: {
    title: string;
    price: number;
    channel?: string;
    demandLevel?: string;
    createdAt?: string;
  };
};

type StatusResp =
  | { status: "processing" }
  | { status: "done"; videoUrl: string }
  | { status: "failed"; error?: string };

export default function GenerateAdPanel({ product }: GenerateAdPanelProps) {
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<any>(null);
  const [reply, setReply] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [renderId, setRenderId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "planning" | "rendering">("idle");

  const pollTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pollTimer.current) window.clearInterval(pollTimer.current);
    };
  }, []);

  async function pollStatus(id: string) {
    const res = await fetch(`/api/ai/generate-ad/status?renderId=${encodeURIComponent(id)}`);
    const data = (await res.json()) as StatusResp;

    if (!res.ok) {
      throw new Error((data as any)?.error || "Status check failed");
    }

    if (data.status === "done") {
      setVideoUrl(data.videoUrl);
      setStage("idle");
      setLoading(false);
      if (pollTimer.current) window.clearInterval(pollTimer.current);
      pollTimer.current = null;
    } else if (data.status === "failed") {
      setError(data.error || "Render failed");
      setStage("idle");
      setLoading(false);
      if (pollTimer.current) window.clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
    // processing: keep polling
  }

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setPlan(null);
    setReply(null);
    setVideoUrl(null);
    setRenderId(null);
    setStage("planning");

    if (pollTimer.current) window.clearInterval(pollTimer.current);
    pollTimer.current = null;

    try {
      const res = await fetch("/api/ai/generate-ad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product,
          prefs: {
            targetAudience: "college students",
            mainGoal: "sales",
            vibe: "confident and funny",
            platform: "tiktok",
          },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "Failed to generate ads");
      }

      // show plan immediately
      const receivedPlan = data?.plan ?? data;
      setPlan(receivedPlan);
      setReply(data?.reply ?? null);

      // If backend starts render, begin polling
      const id = data?.renderId as string | undefined;
      if (id) {
        setRenderId(id);
        setStage("rendering");

        // poll immediately once, then interval
        await pollStatus(id);

        pollTimer.current = window.setInterval(() => {
          pollStatus(id).catch((e) => {
            setError(e?.message || "Status polling failed");
            setStage("idle");
            setLoading(false);
            if (pollTimer.current) window.clearInterval(pollTimer.current);
            pollTimer.current = null;
          });
        }, 1500);
      } else {
        // no render id means plan-only (bypass) finished
        setStage("idle");
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message ?? "Something went wrong");
      setStage("idle");
      setLoading(false);
    }
  }

  return (
    <section className="mt-10 border-t pt-6">
      <h2 className="text-lg font-semibold mb-3">AI Ad Generator</h2>

      <button
        onClick={handleGenerate}
        disabled={loading}
        className="px-4 py-2 rounded-md bg-black text-white text-sm disabled:opacity-50"
      >
        {stage === "planning"
          ? "Planning…"
          : stage === "rendering"
          ? "Rendering…"
          : loading
          ? "Working…"
          : "Generate Ads"}
      </button>

      {reply && <p className="mt-3 text-sm text-slate-600">{reply}</p>}

      {renderId && (
        <p className="mt-2 text-xs text-slate-500">
          Render ID: <span className="font-mono">{renderId}</span>
        </p>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {videoUrl && (
        <div className="mt-6 rounded-lg border bg-white p-4">
          <div className="text-sm font-medium mb-2">Rendered Video</div>
          <video
            src={videoUrl}
            controls
            playsInline
            className="w-full rounded-md"
          />
          <a
            href={videoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block mt-3 text-sm underline"
          >
            Open video
          </a>
        </div>
      )}

      {plan?.build && (
        <div className="mt-6 space-y-4 rounded-lg border bg-gray-50 p-4">
          <div>
            <div className="font-semibold text-base">{plan.build.hook}</div>
            <div className="text-sm text-slate-500">
              CTA: {plan.build.cta} • Angle: {plan.build.angle} • Total:{" "}
              {plan.build.totalDurationSec}s
            </div>
          </div>

          <div className="space-y-2">
            {plan.build.scenes?.map((s: any) => (
              <div key={s.idx} className="rounded border bg-white p-3">
                <div className="text-xs text-slate-500 mb-1">
                  Slide {s.idx} • {s.durationSec}s
                </div>
                <div className="font-medium">{s.onScreenText}</div>
                <div className="text-xs text-slate-500 mt-1">{s.visual}</div>
                {s.voiceover && (
                  <div className="text-xs italic mt-1">🎙 {s.voiceover}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
