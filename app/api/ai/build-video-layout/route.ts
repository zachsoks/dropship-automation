// app/api/ai/build-video-layout/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs"; // ensure Node runtime (OpenAI SDK needs it)

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

type DemandLevel = "HOT" | "WARM" | "COLD";

type KevinAdProduct = {
  id: string;
  title: string;
  description: string;
  price: number;
  demandLevel?: DemandLevel;
  channel?: string;
};

type AdPrefs = {
  targetAudience: string;
  mainGoal: string;
  vibe: string;
  platform: string;
};

type BuildVideoLayoutBody = {
  product?: KevinAdProduct;
  prefs?: AdPrefs;
  feedback?: string;
};

/**
 * Robustly extract text from OpenAI Responses API result across SDK variants.
 */
function extractOutputText(completion: unknown): string {
  const c: any = completion as any;

  // Newer SDK convenience
  if (typeof c?.output_text === "string" && c.output_text.trim()) {
    return c.output_text.trim();
  }

  // Common structured output path
  if (Array.isArray(c?.output)) {
    const first = c.output[0];
    if (first && Array.isArray(first.content)) {
      const textChunk = first.content.find(
        (x: any) => x?.type === "output_text" && typeof x?.text === "string"
      );
      if (textChunk?.text?.trim()) return textChunk.text.trim();

      // sometimes content is plain text items
      const anyText = first.content.find((x: any) => typeof x?.text === "string");
      if (anyText?.text?.trim()) return anyText.text.trim();
    }
  }

  return "";
}

function safeJsonParse(text: string): { ok: true; value: any } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? "Failed to parse JSON" };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BuildVideoLayoutBody;

    const product = body.product;
    const prefs = body.prefs;
    const feedback = body.feedback ?? "";

    if (!product || !prefs) {
      return NextResponse.json({ error: "Missing product or prefs" }, { status: 400 });
    }

    // Hard rules: we DO NOT use response_format json_schema/json_object here
    // because your SDK/API combo is throwing unsupported/invalid_json_schema.
    // Instead: force JSON via prompt + parse/validate server-side.
    const prompt = [
      `You are Kevin, an elite performance marketer AND editor.`,
      `Return ONLY valid JSON. No markdown. No backticks. No commentary.`,
      ``,
      `Goal: Build a faceless, shootable short-form video layout with scene-by-scene timeline.`,
      `No illegal/medical guarantees. No impossible claims. TikTok-native pacing. Hook in first 2 seconds.`,
      ``,
      `JSON SHAPE REQUIRED (must match exactly):`,
      `{
  "platform": "TikTok" | "Instagram Reels" | "YouTube Shorts",
  "totalSeconds": number,
  "conceptName": string,
  "hook": { "text": string, "pattern": string },
  "scenes": [
    {
      "index": number,
      "seconds": number,
      "visual": string,
      "onScreenText": string[],
      "voiceover": string,
      "broll": string[],
      "sfx": string[],
      "music": string,
      "transition": string
    }
  ],
  "captions": { "style": string, "safeWords": string[] },
  "assetsNeeded": string[],
  "editingNotes": string[],
  "variantsToTest": string[]
}`,
      ``,
      `Constraints:`,
      `- Must be faceless / non-animated (real footage + text + b-roll + screenshots)`,
      `- Scenes must be chronological and practical to film/edit`,
      `- 5 to 10 scenes`,
      `- onScreenText: 1 to 4 short strings per scene`,
      `- safeWords: 3 to 12 words`,
      `- assetsNeeded/editingNotes: 4 to 20 items`,
      `- variantsToTest: 3 to 10 items`,
      ``,
      `Product: ${JSON.stringify(product)}`,
      `Preferences: ${JSON.stringify(prefs)}`,
      feedback ? `Extra feedback: ${feedback}` : ``,
    ]
      .filter(Boolean)
      .join("\n");

    const completion = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: [{ role: "user", content: prompt }],
      // IMPORTANT: don't pass response_format/text.format here (your env errors on it)
    });

    const outputText = extractOutputText(completion);

    if (!outputText) {
      return NextResponse.json(
        { error: "No output from model", debug: completion },
        { status: 502 }
      );
    }

    const parsed = safeJsonParse(outputText);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: "Model returned invalid JSON", raw: outputText, parseError: parsed.error },
        { status: 502 }
      );
    }

    return NextResponse.json(parsed.value);
  } catch (err) {
    console.error("build-video-layout error", err);
    return NextResponse.json({ error: "Kevin failed to build layout" }, { status: 500 });
  }
}
