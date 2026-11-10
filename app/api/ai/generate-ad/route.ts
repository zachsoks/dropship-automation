// app/api/ai/generate-ad/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { renderTextSlideshow } from "@/app/lib/shotstack";
import { uploadImageFromUrl } from "@/app/lib/cloudinary";

export const runtime = "nodejs"; // IMPORTANT (Shotstack fetch + env)
export const dynamic = "force-dynamic";
export const revalidate = 0;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

type DemandLevel = "HOT" | "WARM" | "COLD";

type AdsProduct = {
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

// strict schema = all required keys must exist (strings can be "")
type SlideScene = {
  idx: number;
  durationSec: number;
  visual: string;
  onScreenText: string;
  voiceover: string;
  brollNotes: string;
  sfxMusic: string;
  caption: string;
};

type BuildCapcutSlideshowResponse = {
  mode: "build_layout";
  reply: string;
  build: {
    adType: "capcut_slideshow";
    platform: "tiktok";
    totalDurationSec: number;
    angle: string;
    hook: string;
    cta: string;
    scenes: SlideScene[];
    styleGuide: {
      pacing: string;
      textStyle: string;
      transitions: string[];
      effects: string[];
      musicStyle: string;
      export: string;
    };
    assetsNeeded: string[];
    editingNotes: string[];
    variants: string[];
  };
};

type FacebookCopyResponse = {
  mode: "facebook_copy";
  reply: string;
  facebook: {
    primaryText: string[];
    headlines: string[];
  };
};

type BodyShape = {
  product?: Partial<AdsProduct>;
  prefs?: Partial<AdPreferences>;
};

function normalizeDemandLevel(v: unknown): DemandLevel {
  const s = String(v ?? "").toUpperCase().trim();
  if (s === "HOT" || s === "WARM" || s === "COLD") return s as DemandLevel;
  return "WARM";
}

function safeString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function safeNumber(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function clampScenes(scenes: any[]): SlideScene[] {
  return (scenes || [])
    .map((s, i) => ({
      idx: typeof s?.idx === "number" ? s.idx : i + 1,
      durationSec: typeof s?.durationSec === "number" ? s.durationSec : 2,
      visual: safeString(s?.visual, "Simple background"),
      onScreenText: safeString(s?.onScreenText, ""),
      voiceover: safeString(s?.voiceover, ""),
      brollNotes: safeString(s?.brollNotes, ""),
      sfxMusic: safeString(s?.sfxMusic, ""),
      caption: safeString(s?.caption, ""),
    }))
    .filter((s) => Number(s.durationSec) > 0)
    .slice(0, 14);
}

function toErrorPayload(err: any) {
  const payload: any = {
    message: err?.message || "Unknown error",
    name: err?.name,
    stack: err?.stack,
  };
  if (err?.cause) payload.cause = String(err.cause);
  if (err?.status) payload.status = err.status;
  if (err?.response) payload.response = err.response;
  return payload;
}

function isProbablyUrl(s: string) {
  return /^https?:\/\//i.test(s || "");
}

/**
 * Upload URL visuals to Cloudinary for stable HTTPS sources.
 * Concurrency-limited and order-preserving.
 */
async function cloudinarizeScenes(scenes: SlideScene[], concurrency = 3) {
  const queue = scenes.map((s, idx) => ({ s, idx }));
  const results: Array<{ s: SlideScene; idx: number }> = [];

  async function worker() {
    while (queue.length) {
      const item = queue.shift();
      if (!item) break;

      const { s, idx } = item;
      const visual = safeString(s.visual, "");

      if (!isProbablyUrl(visual)) {
        results.push({ s, idx });
        continue;
      }

      try {
        const cdnUrl = await uploadImageFromUrl(visual);
        results.push({ s: { ...s, visual: cdnUrl }, idx });
      } catch (e: any) {
        console.warn("Cloudinary upload failed; using original visual URL", {
          visual,
          message: e?.message,
        });
        results.push({ s, idx });
      }
    }
  }

  const n = Math.max(1, Math.min(concurrency, 6));
  await Promise.all(Array.from({ length: n }, () => worker()));

  results.sort((a, b) => a.idx - b.idx);
  return results.map((r) => r.s);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BodyShape;

    const product: AdsProduct = {
      title: safeString(body?.product?.title, "Untitled product"),
      price: safeNumber(body?.product?.price, 0),
      channel: safeString(body?.product?.channel, "TikTok"),
      demandLevel: normalizeDemandLevel(body?.product?.demandLevel),
      createdAt: safeString(body?.product?.createdAt, new Date().toISOString()),
    };

    const prefs: AdPreferences = {
      targetAudience: safeString(body?.prefs?.targetAudience, "college students"),
      mainGoal: safeString(body?.prefs?.mainGoal, "sales"),
      vibe: safeString(body?.prefs?.vibe, "confident and funny"),
      platform: body?.prefs?.platform === "facebook" ? "facebook" : "tiktok",
    };

    // ---------- FACEBOOK ----------
    if (prefs.platform === "facebook") {
      const system = `
You are Kevin, the ad engine inside DropshipAuto.

Generate Facebook ad copy for:
Product: "${product.title}"
Price: $${product.price}
Demand: ${product.demandLevel}
Audience: ${prefs.targetAudience}
Goal: ${prefs.mainGoal}
Vibe: ${prefs.vibe}

Return JSON ONLY:
- mode: "facebook_copy"
- reply
- facebook.primaryText (5)
- facebook.headlines (5)
`.trim();

      const schema = {
        type: "object",
        additionalProperties: false,
        properties: {
          mode: { type: "string", enum: ["facebook_copy"] },
          reply: { type: "string" },
          facebook: {
            type: "object",
            additionalProperties: false,
            properties: {
              primaryText: {
                type: "array",
                items: { type: "string" },
                minItems: 3,
                maxItems: 8,
              },
              headlines: {
                type: "array",
                items: { type: "string" },
                minItems: 3,
                maxItems: 8,
              },
            },
            required: ["primaryText", "headlines"],
          },
        },
        required: ["mode", "reply", "facebook"],
      } as const;

      const completion = (await openai.responses.create({
        model: "gpt-4.1-mini",
        input: [
          { role: "system", content: system },
          { role: "user", content: "Generate now." },
        ],
        text: {
          format: { type: "json_schema", name: "facebook_copy", strict: true, schema },
        },
      })) as any;

      const outputText: string =
        completion.output_text ??
        completion.output?.[0]?.content?.find((c: any) => c?.type === "output_text")?.text ??
        completion.output?.[0]?.content?.[0]?.text ??
        "";

      if (!outputText) return NextResponse.json({ error: "No output" }, { status: 502 });

      const parsed = JSON.parse(outputText) as FacebookCopyResponse;
      return NextResponse.json(parsed);
    }

    // ---------- TIKTOK: BUILD + START RENDER ----------
    const system = `
You are Kevin, the ad engine inside DropshipAuto.

We are in BETA.
We are NOT filming UGC. We are generating a slideshow video automatically.

INPUT:
Product: "${product.title}"
Price: $${product.price}
Demand: ${product.demandLevel}
Audience: ${prefs.targetAudience}
Goal: ${prefs.mainGoal}
Vibe: ${prefs.vibe}

OUTPUT REQUIREMENTS:
- Ad type: capcut_slideshow
- 9:16 TikTok slideshow storyboard
- 8–12 slides
- Total 12–20 seconds
- Each slide MUST include:
  idx, durationSec, visual, onScreenText, voiceover, brollNotes, sfxMusic, caption
  (voiceover/brollNotes/sfxMusic/caption can be empty strings)
- Use BIG, punchy text. No paragraphs.
- Include: angle, hook, cta, styleGuide, assetsNeeded, editingNotes, variants (3)

Return JSON ONLY. No markdown.
`.trim();

    const schema = {
      type: "object",
      additionalProperties: false,
      properties: {
        mode: { type: "string", enum: ["build_layout"] },
        reply: { type: "string" },
        build: {
          type: "object",
          additionalProperties: false,
          properties: {
            adType: { type: "string", enum: ["capcut_slideshow"] },
            platform: { type: "string", enum: ["tiktok"] },
            totalDurationSec: { type: "number" },
            angle: { type: "string" },
            hook: { type: "string" },
            cta: { type: "string" },
            scenes: {
              type: "array",
              minItems: 8,
              maxItems: 12,
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  idx: { type: "number" },
                  durationSec: { type: "number" },
                  visual: { type: "string" },
                  onScreenText: { type: "string" },
                  voiceover: { type: "string" },
                  brollNotes: { type: "string" },
                  sfxMusic: { type: "string" },
                  caption: { type: "string" },
                },
                required: [
                  "idx",
                  "durationSec",
                  "visual",
                  "onScreenText",
                  "voiceover",
                  "brollNotes",
                  "sfxMusic",
                  "caption",
                ],
              },
            },
            styleGuide: {
              type: "object",
              additionalProperties: false,
              properties: {
                pacing: { type: "string" },
                textStyle: { type: "string" },
                transitions: {
                  type: "array",
                  items: { type: "string" },
                  minItems: 2,
                  maxItems: 10,
                },
                effects: {
                  type: "array",
                  items: { type: "string" },
                  minItems: 2,
                  maxItems: 10,
                },
                musicStyle: { type: "string" },
                export: { type: "string" },
              },
              required: ["pacing", "textStyle", "transitions", "effects", "musicStyle", "export"],
            },
            assetsNeeded: {
              type: "array",
              items: { type: "string" },
              minItems: 3,
              maxItems: 20,
            },
            editingNotes: {
              type: "array",
              items: { type: "string" },
              minItems: 3,
              maxItems: 20,
            },
            variants: {
              type: "array",
              items: { type: "string" },
              minItems: 3,
              maxItems: 5,
            },
          },
          required: [
            "adType",
            "platform",
            "totalDurationSec",
            "angle",
            "hook",
            "cta",
            "scenes",
            "styleGuide",
            "assetsNeeded",
            "editingNotes",
            "variants",
          ],
        },
      },
      required: ["mode", "reply", "build"],
    } as const;

    const completion = (await openai.responses.create({
      model: "gpt-4.1-mini",
      input: [
        { role: "system", content: system },
        { role: "user", content: "Generate now." },
      ],
      text: {
        format: { type: "json_schema", name: "capcut_slideshow", strict: true, schema },
      },
    })) as any;

    const outputText: string =
      completion.output_text ??
      completion.output?.[0]?.content?.find((c: any) => c?.type === "output_text")?.text ??
      completion.output?.[0]?.content?.[0]?.text ??
      "";

    if (!outputText) return NextResponse.json({ error: "No output" }, { status: 502 });

    const parsed = JSON.parse(outputText) as BuildCapcutSlideshowResponse;

    let scenes = clampScenes(parsed?.build?.scenes ?? []);
    scenes = await cloudinarizeScenes(scenes, 3);

    const total = scenes.reduce((sum, s) => sum + Number(s.durationSec || 0), 0);

    const hardened: BuildCapcutSlideshowResponse = {
      mode: "build_layout",
      reply: parsed.reply || "Here’s your CapCut slideshow storyboard.",
      build: {
        adType: "capcut_slideshow",
        platform: "tiktok",
        totalDurationSec: total > 0 ? total : safeNumber(parsed?.build?.totalDurationSec, 15),
        angle: parsed?.build?.angle || "Problem → Solution",
        hook: parsed?.build?.hook || "Stop scrolling — you need this.",
        cta: parsed?.build?.cta || "Tap to order.",
        scenes,
        styleGuide: parsed.build.styleGuide,
        assetsNeeded: Array.isArray(parsed.build.assetsNeeded) ? parsed.build.assetsNeeded.slice(0, 20) : [],
        editingNotes: Array.isArray(parsed.build.editingNotes) ? parsed.build.editingNotes.slice(0, 20) : [],
        variants: Array.isArray(parsed.build.variants) ? parsed.build.variants.slice(0, 5) : [],
      },
    };

    const BYPASS_SHOTSTACK = process.env.BYPASS_SHOTSTACK === "1";
    if (BYPASS_SHOTSTACK) {
      return NextResponse.json({
        mode: "build_layout",
        reply: "BYPASS_SHOTSTACK=1 (returning plan only).",
        plan: hardened,
      });
    }

    // Start render and return immediately (frontend polls status endpoint)
    const renderId = await renderTextSlideshow(
      (hardened.build.scenes ?? []).map((s, i) => ({
        idx: s.idx ?? i + 1,
        durationSec: s.durationSec,
        visual: s.visual || "Simple background",
        onScreenText: s.onScreenText,
        voiceover: s.voiceover,
        brollNotes: s.brollNotes,
        sfxMusic: s.sfxMusic,
        caption: s.caption,
      }))
    );

    return NextResponse.json({
      mode: "render_started",
      reply: "Started rendering your TikTok slideshow video.",
      renderId,
      plan: hardened,
    });
  } catch (err: any) {
    console.error("generate-ad error:", err);
    return NextResponse.json(
      {
        error: err?.message || "Failed to generate ad",
        detail: toErrorPayload(err),
      },
      { status: 500 }
    );
  }
}
