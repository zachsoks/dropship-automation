// app/api/ai/kevin-conversation/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

type DemandLevel = "HOT" | "WARM" | "COLD";

type KevinContextProduct = {
  id: string;
  title?: string;
  description?: string;
  price?: number;
  demandLevel?: DemandLevel | string;
  channel?: string;
};

type BodyShape = {
  message?: string;
  userMessage?: string;
  stage?: string;
  page?: string | null;
  product?: KevinContextProduct | null;
};

function safeString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function isAskingWhatProduct(text: string) {
  const t = text.toLowerCase();
  return (
    t.includes("what product") ||
    t.includes("which product") ||
    t.includes("what am i looking at") ||
    t.includes("what item") ||
    t.includes("what listing")
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BodyShape;

    const userMessage: string = safeString(body?.message ?? body?.userMessage ?? "", "");
    const stage: string = safeString(body?.stage ?? "INTRO", "INTRO");
    const page: string | null =
      typeof body?.page === "string" ? body.page : body?.page === null ? null : null;

    const product: KevinContextProduct | null =
      body?.product && typeof body.product === "object" ? body.product : null;

    // ✅ Deterministic shortcut: if we DO have product context and user asks "what product am I looking at?"
    // This prevents the model from ever answering incorrectly here.
    if (product && isAskingWhatProduct(userMessage)) {
      const title = product.title?.trim() || "this product";
      const channel = product.channel?.trim();
      const price =
        typeof product.price === "number" && !Number.isNaN(product.price)
          ? `$${product.price.toFixed(2)}`
          : undefined;
      const demand = product.demandLevel ? String(product.demandLevel) : undefined;

      const parts = [
        `You’re looking at **${title}**.`,
        channel ? `Channel: **${channel}**.` : null,
        price ? `Price: **${price}**.` : null,
        demand ? `Demand: **${demand}**.` : null,
      ].filter(Boolean);

      return NextResponse.json({
        reply: parts.join(" "),
        nextStage: stage || "INTRO",
      });
    }

    // ✅ Context block for Kevin
    const contextBlock = {
      stage: stage ?? "INTRO",
      page: page ?? "unknown",
      product: product
        ? {
            id: product.id,
            title: product.title ?? "",
            description: product.description ?? "",
            price: typeof product.price === "number" ? product.price : null,
            demandLevel: product.demandLevel ?? null,
            channel: product.channel ?? null,
          }
        : null,
    };

    const system = `
You are Kevin, the AI operating system inside the DropshipAuto web app.

VOICE:
- Clear, confident, practical. Short, actionable steps. No fluff.

GROUNDING (IMPORTANT):
- You are NOT a generic chatbot.
- You DO receive in-app context (page + product) via the CONTEXT JSON below.
- If CONTEXT.product is not null, you MUST acknowledge that product and use its fields.
- You MUST NOT say "I can't see your screen" or "I don't know what product you're looking at" when CONTEXT.product exists.

CONTEXT (truth source):
${JSON.stringify(contextBlock, null, 2)}

TASK:
- Help with ads, product decisions, and next actions.
- If the user asks about the current product and CONTEXT.product exists, answer using that product.
- Move the user through stages: INTRO -> SUGGEST_AD -> ASK_AD_QUESTIONS -> BUILD_AD -> DONE.

Return ONLY valid JSON that matches the schema. No extra keys, no markdown.
`.trim();

    const user = userMessage || "(none)";

    // ✅ Strict JSON Schema (unchanged)
    const schema = {
      type: "object",
      additionalProperties: false,
      properties: {
        reply: { type: "string" },
        nextStage: {
          type: "string",
          enum: ["INTRO", "SUGGEST_AD", "ASK_AD_QUESTIONS", "BUILD_AD", "DONE"],
        },
      },
      required: ["reply", "nextStage"],
    } as const;

    const completion = (await openai.responses.create({
      model: "gpt-4.1-mini",
      input: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "kevin_conversation",
          strict: true,
          schema,
        },
      },
    })) as any;

    const outputText: string =
      completion.output_text ??
      completion.output?.[0]?.content?.find((c: any) => c?.type === "output_text")?.text ??
      completion.output?.[0]?.content?.[0]?.text ??
      "";

    if (!outputText) {
      return NextResponse.json(
        { error: "Kevin returned no text output" },
        { status: 502 }
      );
    }

    let parsed: { reply: string; nextStage: string };
    try {
      parsed = JSON.parse(outputText);
    } catch {
      return NextResponse.json(
        { error: "Kevin returned invalid JSON", raw: outputText },
        { status: 502 }
      );
    }

    // ✅ Safety: if model returns empty stage, keep current stage
    if (!parsed?.nextStage) {
      parsed.nextStage = stage || "INTRO";
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Kevin conversation error:", err);
    return NextResponse.json({ error: "Kevin failed to respond" }, { status: 500 });
  }
}
