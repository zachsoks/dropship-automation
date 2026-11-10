// app/api/ai/kevin-intent/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

/**
 * Kevin Intent Types (v1 — demo-safe)
 */
type KevinIntent =
  | "INTRO"
  | "SUGGEST_AD"
  | "START_AD_BUILD"
  | "ANSWER_QUESTION"
  | "FLAG_ACTION_NEEDED"
  | "IDLE";

/**
 * Incoming request shape
 */
type KevinIntentRequest = {
  page: string;
  product?: {
    id: string;
    title: string;
    price: number;
    demandLevel?: "HOT" | "WARM" | "COLD";
  };
  lastUserMessage?: string;
  isFirstVisit?: boolean;
};

/**
 * Outgoing response shape
 */
type KevinIntentResponse = {
  intent: KevinIntent;
  reply: string;
  confidence: number;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as KevinIntentRequest;

    const {
      page,
      product,
      lastUserMessage,
      isFirstVisit = false,
    } = body;

    // -----------------------------
    // SYSTEM PROMPT — KEVIN PERSONA
    // -----------------------------
    const system = `
You are Kevin — a proactive, confident AI assistant inside a dropshipping app.

You do NOT execute actions.
You ONLY decide what the user likely wants next and reply like a helpful teammate.

Your personality:
- Straightforward
- Supportive but opinionated
- Sounds like a smart operator helping another operator
- Speaks casually, not robotic

Your job:
1. Infer user intent
2. Pick ONE intent from the allowed list
3. Respond conversationally
4. Never mention "AI", "model", or "intent"

Allowed intents:
INTRO
SUGGEST_AD
START_AD_BUILD
ANSWER_QUESTION
FLAG_ACTION_NEEDED
IDLE

Rules:
- If first visit → INTRO
- If on product page and no message → SUGGEST_AD
- If user agrees to make an ad → START_AD_BUILD
- If user asks a question → ANSWER_QUESTION
- If user mentions refunds, angry customers, or issues → FLAG_ACTION_NEEDED
- Otherwise → IDLE

Return ONLY valid JSON.
`.trim();

    // -----------------------------
    // USER CONTEXT
    // -----------------------------
    const user = `
Page: ${page}

First visit: ${isFirstVisit}

Product:
${product ? JSON.stringify(product, null, 2) : "None"}

Last user message:
${lastUserMessage ?? "(none)"}
`.trim();

    // -----------------------------
    // RESPONSE SCHEMA
    // -----------------------------
    const schema = {
      type: "object",
      additionalProperties: false,
      properties: {
        intent: {
          type: "string",
          enum: [
            "INTRO",
            "SUGGEST_AD",
            "START_AD_BUILD",
            "ANSWER_QUESTION",
            "FLAG_ACTION_NEEDED",
            "IDLE",
          ],
        },
        reply: { type: "string" },
        confidence: {
          type: "number",
          minimum: 0,
          maximum: 1,
        },
      },
      required: ["intent", "reply", "confidence"],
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
          name: "kevin_intent",
          strict: true,
          schema,
        },
      },
    })) as any;

    const outputText: string =
      completion.output_text ??
      completion.output?.[0]?.content?.[0]?.text ??
      "";

    if (!outputText) {
      return NextResponse.json(
        { error: "Kevin returned no output", debug: completion },
        { status: 502 }
      );
    }

    let parsed: KevinIntentResponse;

    try {
      parsed = JSON.parse(outputText);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON from Kevin", raw: outputText },
        { status: 502 }
      );
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("kevin-intent error", err);
    return NextResponse.json(
      { error: "Kevin intent failed" },
      { status: 500 }
    );
  }
}
