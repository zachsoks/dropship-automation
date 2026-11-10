// app/api/ai/product-insights/route.ts
import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

type DemandLevel = "COLD" | "WARM" | "HOT";

type AIInsights = {
  summary: string;
  pricingAdvice: string;
  demandConfidence: string;
  testingIdeas: string[];
};

function normalizeDemandLevel(input: any): DemandLevel {
  const v = String(input ?? "").toUpperCase().trim();
  if (v === "HOT" || v === "WARM" || v === "COLD") return v as DemandLevel;
  return "WARM";
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, price, channel, demandLevel, createdAt } = body ?? {};

    const safeTitle = title || "Unnamed product";
    const safePrice = typeof price === "number" ? price : 0;
    const safeChannel = channel || "Unknown channel";
    const safeDemand: DemandLevel = normalizeDemandLevel(demandLevel);
    const safeCreated = createdAt || "Unknown";

    const completion = (await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: [
            "You are an e-commerce product research assistant for a dropshipping SaaS called DropshipAuto.",
            "You MUST reply with ONLY valid JSON (no markdown, no extra text).",
            "",
            "CRITICAL LABEL RULE:",
            'You may ONLY use these exact demand labels anywhere in your text: "COLD", "WARM", "HOT".',
            'Do NOT use synonyms like "low", "moderate", "high", "medium", "early", "strong", "weak".',
            'If you need to refer to demand, always use the exact provided label: COLD/WARM/HOT.',
            "",
            "STYLE:",
            "Be concise, practical, and operator-focused. Avoid hype. Give specific next steps.",
          ].join("\n"),
        },
        {
          role: "user",
          content: `Analyze this product and reply in JSON only.

Product:
- Title: ${safeTitle}
- Price: ${safePrice}
- Channel: ${safeChannel}
- Demand Level (must be used verbatim): ${safeDemand}
- Created At: ${safeCreated}

Return JSON with this exact shape:

{
  "summary": "...",
  "pricingAdvice": "...",
  "demandConfidence": "...",
  "testingIdeas": ["...", "...", "..."]
}

Extra requirements:
- Wherever you mention demand, you must use "${safeDemand}" exactly.
- Never use the words low/moderate/high/medium (or any synonyms) for demand.`,
        },
      ],
    })) as any;

    const rawContent: string =
      completion?.choices?.[0]?.message?.content ?? "";

    if (!rawContent) {
      console.error("AI returned empty content", completion);
      return NextResponse.json(
        { error: "AI returned empty content" },
        { status: 500 }
      );
    }

    let insights: AIInsights;
    try {
      insights = JSON.parse(rawContent) as AIInsights;
    } catch (err) {
      console.error("Failed to parse AI JSON:", err, rawContent);
      return NextResponse.json(
        { error: "Failed to parse AI JSON" },
        { status: 500 }
      );
    }

    // Basic hardening: guarantee testingIdeas is always an array of strings
    if (!Array.isArray(insights.testingIdeas)) insights.testingIdeas = [];
    insights.testingIdeas = insights.testingIdeas
      .filter((x) => typeof x === "string")
      .slice(0, 6);

    return NextResponse.json({ insights });
  } catch (err: any) {
    console.error("AI insights route error:", err);
    return NextResponse.json(
      {
        error: "AI failed",
        detail: err?.message ?? "Unknown error",
      },
      { status: 500 }
    );
  }
}
