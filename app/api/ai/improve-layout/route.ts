// app/api/ai/improve-layout/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

// ✅ IMPORTANT: this path assumes you have:
// app/lib/kevin/videoLayoutSchema.ts
import {
  VIDEO_LAYOUT_JSON_SCHEMA_V1,
  type VideoLayoutV1,
} from "../../../lib/kevin/videoLayoutSchema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

/**
 * Normalize your schema export into the exact shape OpenAI expects:
 * text.format = { type: "json_schema", name, strict, schema }
 *
 * Your VIDEO_LAYOUT_JSON_SCHEMA_V1 may be either:
 *  A) { name, strict, schema }  ✅ preferred
 *  B) { schema: {...} } or raw JSON Schema object
 */
function getTextFormat(schemaMaybe: any) {
  const name = schemaMaybe?.name ?? "video_layout_v1";
  const strict =
    typeof schemaMaybe?.strict === "boolean" ? schemaMaybe.strict : true;
  const schema = schemaMaybe?.schema ?? schemaMaybe;

  return {
    type: "json_schema" as const,
    name,
    strict,
    schema,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const layout = body?.layout;

    // ✅ Support both keys (KevinDock now sends `feedback`)
    const instructionsRaw =
      (body?.feedback as string | undefined) ??
      (body?.instructions as string | undefined) ??
      "Improve pacing and clarity.";

    const instructions = instructionsRaw?.trim() || "Improve pacing and clarity.";

    const keep_total_duration = !!body?.keep_total_duration;
    const keep_scene_count = !!body?.keep_scene_count;
    const keep_hook_structure = !!body?.keep_hook_structure;

    if (!layout) {
      return NextResponse.json(
        { error: "Missing layout in request body" },
        { status: 400 }
      );
    }

    const prompt = `
You are Kevin, a performance creative director.

TASK:
Improve the video ad layout JSON while respecting the rules.

NON-NEGOTIABLE RULES:
- Output must match layout_version "1.0".
- No scene overlaps. Scenes must be chronological.
- If keep_total_duration is true, total_duration_s MUST remain exactly ${layout?.format?.total_duration_s ?? "the current total_duration_s"}.
- If keep_scene_count is true, number of scenes MUST remain exactly ${(layout?.scenes?.length ?? "the current scene count")}.
- If keep_hook_structure is true, hook.start_s must stay 0 and hook.end_s must stay ${layout?.hook?.end_s ?? "the current hook.end_s"}.
- Make improvements realistic: TikTok-native pacing, clear hook, clear CTA.
- Make language ad-review-safe (no "guaranteed", "cures", etc.).

CONTEXT FLAGS:
- keep_total_duration: ${keep_total_duration}
- keep_scene_count: ${keep_scene_count}
- keep_hook_structure: ${keep_hook_structure}

INSTRUCTIONS FROM USER:
${instructions}

CURRENT LAYOUT JSON:
${JSON.stringify(layout, null, 2)}
`.trim();

    const completion = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: prompt,
      // ✅ Correct way for Responses API JSON schema
      text: {
        format: getTextFormat(VIDEO_LAYOUT_JSON_SCHEMA_V1),
      },
    });

    // ✅ Best path: JSON returned directly
    const jsonDirect = (completion as any)?.output?.[0]?.content?.find(
      (c: any) => c?.type === "output_text" || c?.type === "output_json" || c?.json
    )?.json as VideoLayoutV1 | undefined;

    if (jsonDirect) {
      return NextResponse.json(jsonDirect);
    }

    // ✅ Fallback: parse output_text
    const outputText: string =
      (completion as any)?.output_text ??
      (completion as any)?.output?.[0]?.content?.find((c: any) => c?.text)?.text ??
      "";

    if (!outputText) {
      return NextResponse.json(
        { error: "Model did not return output.", debug: completion },
        { status: 502 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(outputText);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON from model", raw: outputText },
        { status: 502 }
      );
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("improve-layout error:", err);
    return NextResponse.json(
      { error: "Failed to improve layout" },
      { status: 500 }
    );
  }
}
