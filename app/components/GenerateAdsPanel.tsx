"use client";

import React, { useMemo, useState } from "react";

export type DemandLevel = "HOT" | "WARM" | "COLD";

export type AdsProduct = {
  title: string;
  price: number;
  channel: string;
  demandLevel: DemandLevel;
  createdAt: string;
};

type AdPreferences = {
  targetAudience: string;
  mainGoal: string;
  vibe: string;
  platform: "tiktok" | "facebook";
};

// OLD/LEGACY (kept for backwards compat)
type LegacyGenerateAdResponse = {
  tiktok?: { script15?: string; script30?: string };
  facebook?: { primaryText?: string[]; headlines?: string[] };
};

// NEW FACEBOOK
type FacebookCopyResponse = {
  mode: "facebook_copy";
  reply?: string;
  facebook: {
    primaryText: string[];
    headlines: string[];
  };
};

type VideoLayoutScene = {
  idx: number;
  durationSec: number;
  visual: string;
  onScreenText?: string;
  voiceover?: string;
  brollNotes?: string;
  sfxMusic?: string;
  caption?: string;
};

type StyleGuide = {
  pacing?: string;
  textStyle?: string;
  transitions?: string[];
  effects?: string[];
  musicStyle?: string;
  export?: string;
};

type BuildVideoLayoutResponse = {
  mode?: "build_layout";
  reply?: string;
  build?: {
    adType?: string;
    platform?: string;
    totalDurationSec?: number;
    angle?: string;
    hook?: string;
    cta?: string;
    scenes?: VideoLayoutScene[];
    styleGuide?: StyleGuide;
    assetsNeeded?: string[];
    editingNotes?: string[];
    variants?: string[];
  };
};

// NEW: plan-only wrapper (BYPASS_SHOTSTACK=1)
type PlanOnlyResponse = {
  mode?: "build_layout";
  reply?: string;
  plan?: BuildVideoLayoutResponse;
};

type VideoResponse = {
  mode: "video";
  reply?: string;
  renderId: string;
  videoUrl: string;
  plan: BuildVideoLayoutResponse;
};

type GenerateAdsPanelProps = { product: AdsProduct };

function isObject(v: unknown): v is Record<string, any> {
  return !!v && typeof v === "object";
}
function isLegacyResponse(v: unknown): v is LegacyGenerateAdResponse {
  return isObject(v) && ("tiktok" in v || "facebook" in v);
}
function isFacebookCopyResponse(v: unknown): v is FacebookCopyResponse {
  return (
    isObject(v) &&
    v.mode === "facebook_copy" &&
    isObject(v.facebook) &&
    Array.isArray(v.facebook.primaryText) &&
    Array.isArray(v.facebook.headlines)
  );
}
function isBuildLayoutResponse(v: unknown): v is BuildVideoLayoutResponse {
  return isObject(v) && (v.mode === "build_layout" || "build" in v);
}
function isPlanOnlyResponse(v: unknown): v is PlanOnlyResponse {
  return isObject(v) && ("plan" in v || (v.mode === "build_layout" && "plan" in v));
}
function isVideoResponse(v: unknown): v is VideoResponse {
  return isObject(v) && v.mode === "video" && typeof v.videoUrl === "string";
}

function fmtMoney(n: unknown) {
  const num = typeof n === "number" ? n : Number(n);
  const safe = Number.isFinite(num) ? num : 0;
  return `$${safe.toFixed(2)}`;
}

function safeArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
}

function buildCapcutPlanText(
  product: AdsProduct,
  prefs: AdPreferences,
  build: NonNullable<BuildVideoLayoutResponse["build"]>
) {
  const lines: string[] = [];

  lines.push(`CAPCUT SLIDESHOW PLAN (BETA)`);
  lines.push(`Product: ${product.title}`);
  lines.push(`Price: ${fmtMoney(product.price)}`);
  lines.push(`Channel: ${product.channel}`);
  lines.push(`Demand: ${product.demandLevel}`);
  lines.push(`Audience: ${prefs.targetAudience}`);
  lines.push(`Goal: ${prefs.mainGoal}`);
  lines.push(`Vibe: ${prefs.vibe}`);
  lines.push(`Platform: ${build.platform ?? "tiktok"}`);
  lines.push(`Ad Type: ${build.adType ?? "capcut_slideshow"}`);
  if (typeof build.totalDurationSec === "number") lines.push(`Total: ${build.totalDurationSec}s`);
  lines.push("");

  if (build.hook) lines.push(`HOOK: ${build.hook}`);
  if (build.angle) lines.push(`ANGLE: ${build.angle}`);
  if (build.cta) lines.push(`CTA: ${build.cta}`);
  lines.push("");

  const sg = build.styleGuide ?? {};
  const transitions = safeArray(sg.transitions);
  const effects = safeArray(sg.effects);

  lines.push(`STYLE GUIDE:`);
  if (sg.pacing) lines.push(`- Pacing: ${sg.pacing}`);
  if (sg.textStyle) lines.push(`- Text style: ${sg.textStyle}`);
  if (transitions.length) lines.push(`- Transitions: ${transitions.join(", ")}`);
  if (effects.length) lines.push(`- Effects: ${effects.join(", ")}`);
  if (sg.musicStyle) lines.push(`- Music: ${sg.musicStyle}`);
  if (sg.export) lines.push(`- Export: ${sg.export}`);
  lines.push("");

  const scenes = build.scenes ?? [];
  lines.push(`SLIDES (${scenes.length}):`);
  scenes.forEach((s) => {
    lines.push(`Slide ${s.idx} (${s.durationSec}s)`);
    lines.push(`- Visual: ${s.visual}`);
    if (s.onScreenText) lines.push(`- On-screen text: ${s.onScreenText}`);
    if (s.voiceover) lines.push(`- VO: ${s.voiceover}`);
    if (s.brollNotes) lines.push(`- Notes: ${s.brollNotes}`);
    if (s.sfxMusic) lines.push(`- SFX/Music: ${s.sfxMusic}`);
    if (s.caption) lines.push(`- Caption: ${s.caption}`);
    lines.push("");
  });

  const assets = build.assetsNeeded ?? [];
  if (assets.length) {
    lines.push(`ASSETS NEEDED:`);
    assets.forEach((a) => lines.push(`- ${a}`));
    lines.push("");
  }

  const notes = build.editingNotes ?? [];
  if (notes.length) {
    lines.push(`EDITING NOTES (CAPCUT):`);
    notes.forEach((n) => lines.push(`- ${n}`));
    lines.push("");
  }

  const vars = build.variants ?? [];
  if (vars.length) {
    lines.push(`VARIANTS:`);
    vars.forEach((v, i) => lines.push(`${i + 1}) ${v}`));
    lines.push("");
  }

  return lines.join("\n");
}

export default function GenerateAdsPanel({ product }: GenerateAdsPanelProps) {
  const [prefs, setPrefs] = useState<AdPreferences>({
    targetAudience: "college students",
    mainGoal: "sales",
    vibe: "confident and funny",
    platform: "tiktok",
  });

  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<
    LegacyGenerateAdResponse | BuildVideoLayoutResponse | PlanOnlyResponse | VideoResponse | FacebookCopyResponse | null
  >(null);

  const payload = useMemo(() => ({ product, prefs }), [product, prefs]);

  async function onGenerate() {
    setLoading(true);
    setError(null);
    setResult(null);
    setCopied(false);

    try {
      const res = await fetch("/api/ai/generate-ad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as any)?.error || `Request failed (${res.status})`);
      setResult(data);
    } catch (e: any) {
      setError(e?.message || "Failed to generate ads");
    } finally {
      setLoading(false);
    }
  }

  function getBuildFromResult(): NonNullable<BuildVideoLayoutResponse["build"]> | null {
    if (!result) return null;

    // video mode -> result.plan.build
    if (isVideoResponse(result)) return result.plan?.build ?? null;

    // plan-only mode -> result.plan.build
    if (isPlanOnlyResponse(result)) {
      const plan = (result as any).plan;
      if (isBuildLayoutResponse(plan)) return plan.build ?? null;
      return null;
    }

    // direct build_layout -> result.build
    if (isBuildLayoutResponse(result)) return result.build ?? null;

    return null;
  }

  async function onCopyPlan() {
    const build = getBuildFromResult();
    if (!build) return;

    const text = buildCapcutPlanText(product, prefs, build);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      setError("Could not copy to clipboard (browser blocked).");
    }
  }

  async function onDownloadPlan() {
    const build = getBuildFromResult();
    if (!build) return;

    const res = await fetch("/api/ai/download-capcut-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product, prefs, build }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError((data as any)?.error || "Failed to download plan");
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `capcut-plan-${product.title.replaceAll(" ", "-").toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // --------- normalize outputs for UI ----------
  const legacy = result && isLegacyResponse(result) ? result : null;

  // build response could be:
  // - direct build_layout: result.build
  // - plan-only: result.plan.build
  // - video: result.plan.build
  const build = getBuildFromResult();

  const hasTikTokScripts = !!legacy?.tiktok?.script15 || !!legacy?.tiktok?.script30;

  // facebook could be legacy or new
  const facebookPrimary =
    (legacy?.facebook?.primaryText && legacy.facebook.primaryText) ||
    (isFacebookCopyResponse(result) ? result.facebook.primaryText : []);
  const facebookHeadlines =
    (legacy?.facebook?.headlines && legacy.facebook.headlines) ||
    (isFacebookCopyResponse(result) ? result.facebook.headlines : []);

  const hasFacebookCopy = (facebookPrimary?.length || 0) > 0 || (facebookHeadlines?.length || 0) > 0;

  const hasBuildLayout = !!build && (build.scenes?.length || 0) > 0;
  const isCapcut = (build?.adType || "").toLowerCase().includes("capcut");

  // reply/message could be on top-level, or nested in plan
  const replyText =
    (isVideoResponse(result) && result.reply) ||
    (isFacebookCopyResponse(result) && result.reply) ||
    ((isPlanOnlyResponse(result) && (result as any).reply) || (isBuildLayoutResponse(result) && (result as any).reply)) ||
    "";

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm text-slate-300">
          Target audience
          <input
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
            value={prefs.targetAudience}
            onChange={(e) => setPrefs((p) => ({ ...p, targetAudience: e.target.value }))}
          />
        </label>

        <label className="text-sm text-slate-300">
          Main goal
          <input
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
            value={prefs.mainGoal}
            onChange={(e) => setPrefs((p) => ({ ...p, mainGoal: e.target.value }))}
          />
        </label>

        <label className="text-sm text-slate-300">
          Vibe
          <input
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
            value={prefs.vibe}
            onChange={(e) => setPrefs((p) => ({ ...p, vibe: e.target.value }))}
          />
        </label>

        <label className="text-sm text-slate-300">
          Platform
          <select
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
            value={prefs.platform}
            onChange={(e) => setPrefs((p) => ({ ...p, platform: e.target.value as "tiktok" | "facebook" }))}
          >
            <option value="tiktok">TikTok</option>
            <option value="facebook">Facebook</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={onGenerate}
          disabled={loading}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {loading ? "Generating…" : "Generate Ads"}
        </button>

        {hasBuildLayout && (
          <>
            <button
              type="button"
              onClick={onCopyPlan}
              className="rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-800"
            >
              {copied ? "Copied ✅" : "Copy CapCut Plan"}
            </button>

            <button
              type="button"
              onClick={onDownloadPlan}
              className="rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-800"
            >
              Download .txt
            </button>
          </>
        )}
      </div>

      {error && (
        <div className="rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {isVideoResponse(result) && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2">
          <p className="text-slate-100 font-semibold">Rendered video</p>
          <p className="text-slate-300 text-sm break-all">
            <span className="text-slate-400">URL:</span> {result.videoUrl}
          </p>

          <video className="w-full rounded-lg border border-slate-800" controls src={result.videoUrl} />

          <p className="text-slate-400 text-xs">Render ID: {result.renderId}</p>
        </div>
      )}

      {!!replyText && (
        <div className="rounded-md border border-slate-800 bg-slate-950/40 p-3 text-sm text-slate-200">
          {replyText}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between gap-3 mb-2">
              <h3 className="text-slate-50 font-semibold">TikTok</h3>
              {hasBuildLayout && (
                <span className="text-[11px] rounded-full border border-slate-700 bg-slate-900 px-2 py-1 text-slate-300">
                  {isCapcut ? "CapCut slideshow" : "Storyboard"}
                </span>
              )}
            </div>

            {hasTikTokScripts ? (
              <>
                {legacy?.tiktok?.script15 && (
                  <p className="text-slate-300 text-sm mb-2">
                    <span className="text-slate-400">15s:</span> {legacy.tiktok.script15}
                  </p>
                )}
                {legacy?.tiktok?.script30 && (
                  <p className="text-slate-300 text-sm">
                    <span className="text-slate-400">30s:</span> {legacy.tiktok.script30}
                  </p>
                )}
              </>
            ) : hasBuildLayout ? (
              <div className="space-y-3">
                <div className="text-sm text-slate-300 space-y-1">
                  {build?.hook && (
                    <p>
                      <span className="text-slate-400">Hook:</span> {build.hook}
                    </p>
                  )}
                  {build?.angle && (
                    <p>
                      <span className="text-slate-400">Angle:</span> {build.angle}
                    </p>
                  )}
                  {build?.cta && (
                    <p>
                      <span className="text-slate-400">CTA:</span> {build.cta}
                    </p>
                  )}
                  {typeof build?.totalDurationSec === "number" && (
                    <p>
                      <span className="text-slate-400">Total:</span> {build.totalDurationSec}s
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  {build?.scenes?.map((s) => (
                    <div key={s.idx} className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
                      <p className="text-slate-100 text-sm font-semibold mb-1">
                        {isCapcut ? `Slide ${s.idx}` : `Scene ${s.idx}`} • {s.durationSec}s
                      </p>

                      <p className="text-slate-300 text-sm">
                        <span className="text-slate-400">Visual:</span> {s.visual}
                      </p>

                      {s.onScreenText && (
                        <p className="text-slate-300 text-sm">
                          <span className="text-slate-400">On-screen:</span> {s.onScreenText}
                        </p>
                      )}
                      {s.voiceover && (
                        <p className="text-slate-300 text-sm">
                          <span className="text-slate-400">VO:</span> {s.voiceover}
                        </p>
                      )}
                      {s.brollNotes && (
                        <p className="text-slate-300 text-sm">
                          <span className="text-slate-400">Notes:</span> {s.brollNotes}
                        </p>
                      )}
                      {s.sfxMusic && (
                        <p className="text-slate-300 text-sm">
                          <span className="text-slate-400">SFX/Music:</span> {s.sfxMusic}
                        </p>
                      )}
                      {s.caption && (
                        <p className="text-slate-300 text-sm">
                          <span className="text-slate-400">Caption:</span> {s.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-sm">No TikTok content returned.</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-slate-50 font-semibold mb-2">Facebook</h3>

            {hasFacebookCopy ? (
              <>
                {(facebookPrimary?.length || 0) > 0 && (
                  <div className="mb-3">
                    <p className="text-slate-400 text-xs mb-1">Primary text</p>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-300">
                      {facebookPrimary?.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {(facebookHeadlines?.length || 0) > 0 && (
                  <div>
                    <p className="text-slate-400 text-xs mb-1">Headlines</p>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-300">
                      {facebookHeadlines?.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <p className="text-slate-400 text-sm">No Facebook copy returned.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
