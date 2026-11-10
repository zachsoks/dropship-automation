// app/api/ai/build-template-instructions/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

/**
 * This route generates structured “template build instructions” for editors like CapCut / Canva.
 * Fix included: the JSON Schema for capcut_slideshow now includes `voiceover` in the required[]
 * list for each scene item (the API rejects schemas where required[] doesn’t include every key).
 */

type TemplateInstructions = {
  capcut: {
    projectSetup: string[];
    sceneBuild: Array<{
      scene: number;
      durationSeconds: number;
      layers: Array<{
        type: "video" | "image" | "text" | "sticker" | "shape";
        description: string;
        styleNotes?: string;
        timing?: string; // e.g. "0.0s–1.8s"
      }>;
      transitions?: string[];
      effects?: string[];
      captions?: string[];
      voiceover?: {
        script: string;
        delivery?: string; // e.g. "confident, funny, fast"
      };
    }>;
    exportSettings: string[];
    searchTerms: string[];
  };
  canva: {
    templateType: "Video (9:16)";
    setup: string[];
    pages: Array<{
      page: number;
      durationSeconds: number;
      elements: Array<{
        type: "text" | "photo" | "video" | "shape" | "sticker";
        content: string;
        styleNotes?: string;
      }>;
      animations?: string[];
      transitions?: string[];
    }>;
    exportSettings: string[];
    searchTerms: string[];
  };
};

function safeJson(input: unknown) {
  return typeof input === "string" ? input : JSON.stringify(input, null, 2);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));

    const {
      targetAudience = "general audience",
      mainGoal = "sales",
      platform = "TikTok",
      vibe = "confident and funny",
      product = "",
      offer = "",
      brand = "Kevin",
    } = body ?? {};

    const prompt = `
You are Kevin, an ads + creative director.
Generate structured build instructions for BOTH:
1) CapCut slideshow short-form ad
2) Canva 9:16 video template ad

Constraints:
- Platform: ${platform}
- Target audience: ${targetAudience}
- Main goal: ${mainGoal}
- Vibe: ${vibe}
- Product: ${product || "(not provided)"}
- Offer: ${offer || "(not provided)"}
- Brand/persona name: ${brand}

Output MUST match the schema exactly.
Make it practical, scene-by-scene, with clear layers, timing guidance, captions, and voiceover.
Keep it 15–25 seconds total.
`;

    // ---- JSON Schemas for Structured Outputs ----
    // IMPORTANT: For OpenAI structured outputs, required[] must include every key in properties.
    // The user error was: Missing `voiceover` in required[] inside build.scenes.items.
    const capcutSchema = {
      name: "capcut_slideshow",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          build: {
            type: "object",
            additionalProperties: false,
            properties: {
              projectSetup: {
                type: "array",
                items: { type: "string" },
              },
              scenes: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    scene: { type: "number" },
                    durationSeconds: { type: "number" },
                    layers: {
                      type: "array",
                      items: {
                        type: "object",
                        additionalProperties: false,
                        properties: {
                          type: {
                            type: "string",
                            enum: ["video", "image", "text", "sticker", "shape"],
                          },
                          description: { type: "string" },
                          styleNotes: { type: "string" },
                          timing: { type: "string" },
                        },
                        required: ["type", "description", "styleNotes", "timing"],
                      },
                    },
                    transitions: { type: "array", items: { type: "string" } },
                    effects: { type: "array", items: { type: "string" } },
                    captions: { type: "array", items: { type: "string" } },

                    // ✅ keep as an object (even if sometimes "none") so it can always be required
                    voiceover: {
                      type: "object",
                      additionalProperties: false,
                      properties: {
                        script: { type: "string" },
                        delivery: { type: "string" },
                      },
                      required: ["script", "delivery"],
                    },
                  },

                  // ✅ REQUIRED MUST INCLUDE EVERY KEY IN properties ABOVE
                  required: [
                    "scene",
                    "durationSeconds",
                    "layers",
                    "transitions",
                    "effects",
                    "captions",
                    "voiceover",
                  ],
                },
              },
              exportSettings: { type: "array", items: { type: "string" } },
              searchTerms: { type: "array", items: { type: "string" } },
            },
            required: ["projectSetup", "scenes", "exportSettings", "searchTerms"],
          },
        },
        required: ["build"],
      },
    } as const;

    const canvaSchema = {
      name: "canva_video_template",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          templateType: { type: "string", enum: ["Video (9:16)"] },
          setup: { type: "array", items: { type: "string" } },
          pages: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                page: { type: "number" },
                durationSeconds: { type: "number" },
                elements: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      type: {
                        type: "string",
                        enum: ["text", "photo", "video", "shape", "sticker"],
                      },
                      content: { type: "string" },
                      styleNotes: { type: "string" },
                    },
                    required: ["type", "content", "styleNotes"],
                  },
                },
                animations: { type: "array", items: { type: "string" } },
                transitions: { type: "array", items: { type: "string" } },
              },
              // required[] must include every key in properties
              required: [
                "page",
                "durationSeconds",
                "elements",
                "animations",
                "transitions",
              ],
            },
          },
          exportSettings: { type: "array", items: { type: "string" } },
          searchTerms: { type: "array", items: { type: "string" } },
        },
        required: [
          "templateType",
          "setup",
          "pages",
          "exportSettings",
          "searchTerms",
        ],
      },
    } as const;

    // ---- Call OpenAI twice (one for CapCut, one for Canva) ----
    const [capcutRes, canvaRes] = await Promise.all([
      openai.responses.create({
        model: "gpt-4.1-mini",
        input: prompt,
        // Structured output:
        // If your SDK version uses a different shape, keep the schema object the same —
        // the important part is the JSON Schema itself is valid.
        text: {
          format: capcutSchema as any,
        },
      } as any),

      openai.responses.create({
        model: "gpt-4.1-mini",
        input: prompt,
        text: {
          format: canvaSchema as any,
        },
      } as any),
    ]);

    // Extract structured data safely.
    // Different SDK versions return structured output differently; try common paths.
    const capcutOut =
      (capcutRes as any).output_parsed ??
      (capcutRes as any).output?.[0]?.content?.[0]?.parsed ??
      (capcutRes as any).output?.[0]?.content?.[0]?.text ??
      null;

    const canvaOut =
      (canvaRes as any).output_parsed ??
      (canvaRes as any).output?.[0]?.content?.[0]?.parsed ??
      (canvaRes as any).output?.[0]?.content?.[0]?.text ??
      null;

    // Normalize to your TemplateInstructions shape
    const result: TemplateInstructions = {
      capcut: {
        projectSetup: capcutOut?.build?.projectSetup ?? [],
        sceneBuild: capcutOut?.build?.scenes ?? [],
        exportSettings: capcutOut?.build?.exportSettings ?? [],
        searchTerms: capcutOut?.build?.searchTerms ?? [],
      },
      canva: {
        templateType: canvaOut?.templateType ?? "Video (9:16)",
        setup: canvaOut?.setup ?? [],
        pages: canvaOut?.pages ?? [],
        exportSettings: canvaOut?.exportSettings ?? [],
        searchTerms: canvaOut?.searchTerms ?? [],
      },
    };

    return NextResponse.json({ ok: true, data: result });
  } catch (err: any) {
    console.error("build-template-instructions error:", err);

    return NextResponse.json(
      {
        ok: false,
        error:
          err?.message ??
          "Unknown error generating template instructions (CapCut/Canva).",
        detail: safeJson(err),
      },
      { status: 500 }
    );
  }
}
