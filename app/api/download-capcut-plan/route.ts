import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { product, prefs, build } = body || {};

    if (!product || !prefs || !build) {
      return NextResponse.json({ error: "Missing product, prefs, or build" }, { status: 400 });
    }

    const lines: string[] = [];
    lines.push(`CAPCUT SLIDESHOW PLAN (BETA)`);
    lines.push(`Product: ${product.title ?? ""}`);
    lines.push(`Price: $${Number(product.price ?? 0).toFixed(2)}`);
    lines.push(`Channel: ${product.channel ?? ""}`);
    lines.push(`Demand: ${product.demandLevel ?? ""}`);
    lines.push(`Audience: ${prefs.targetAudience ?? ""}`);
    lines.push(`Goal: ${prefs.mainGoal ?? ""}`);
    lines.push(`Vibe: ${prefs.vibe ?? ""}`);
    lines.push(`Platform: ${build.platform ?? "tiktok"}`);
    lines.push(`Ad Type: ${build.adType ?? "capcut_slideshow"}`);
    if (typeof build.totalDurationSec === "number") lines.push(`Total: ${build.totalDurationSec}s`);
    lines.push("");

    if (build.hook) lines.push(`HOOK: ${build.hook}`);
    if (build.angle) lines.push(`ANGLE: ${build.angle}`);
    if (build.cta) lines.push(`CTA: ${build.cta}`);
    lines.push("");

    if (build.styleGuide) {
      lines.push(`STYLE GUIDE:`);
      if (build.styleGuide.pacing) lines.push(`- Pacing: ${build.styleGuide.pacing}`);
      if (build.styleGuide.textStyle) lines.push(`- Text: ${build.styleGuide.textStyle}`);
      if (Array.isArray(build.styleGuide.transitions) && build.styleGuide.transitions.length) {
        lines.push(`- Transitions: ${build.styleGuide.transitions.join(", ")}`);
      }
      if (Array.isArray(build.styleGuide.effects) && build.styleGuide.effects.length) {
        lines.push(`- Effects: ${build.styleGuide.effects.join(", ")}`);
      }
      if (build.styleGuide.musicStyle) lines.push(`- Music: ${build.styleGuide.musicStyle}`);
      if (build.styleGuide.export) lines.push(`- Export: ${build.styleGuide.export}`);
      lines.push("");
    }

    const scenes = Array.isArray(build.scenes) ? build.scenes : [];
    lines.push(`SLIDES (${scenes.length}):`);
    for (const s of scenes) {
      lines.push(`Slide ${s.idx} (${s.durationSec}s)`);
      lines.push(`- Visual: ${s.visual}`);
      if (s.onScreenText) lines.push(`- On-screen text: ${s.onScreenText}`);
      if (s.voiceover) lines.push(`- VO: ${s.voiceover}`);
      if (s.brollNotes) lines.push(`- Notes: ${s.brollNotes}`);
      if (s.sfxMusic) lines.push(`- SFX/Music: ${s.sfxMusic}`);
      if (s.caption) lines.push(`- Caption: ${s.caption}`);
      lines.push("");
    }

    if (Array.isArray(build.assetsNeeded) && build.assetsNeeded.length) {
      lines.push(`ASSETS NEEDED:`);
      for (const a of build.assetsNeeded) lines.push(`- ${a}`);
      lines.push("");
    }

    if (Array.isArray(build.editingNotes) && build.editingNotes.length) {
      lines.push(`EDITING NOTES:`);
      for (const n of build.editingNotes) lines.push(`- ${n}`);
      lines.push("");
    }

    if (Array.isArray(build.variants) && build.variants.length) {
      lines.push(`VARIANTS:`);
      build.variants.forEach((v: string, i: number) => lines.push(`${i + 1}) ${v}`));
      lines.push("");
    }

    const text = lines.join("\n");

    return new NextResponse(text, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="capcut-plan.txt"`,
      },
    });
  } catch (err) {
    console.error("download-capcut-plan error", err);
    return NextResponse.json({ error: "Failed to download plan" }, { status: 500 });
  }
}
