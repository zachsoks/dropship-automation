// app/api/ai/generate-ad/status/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const SHOTSTACK_API_KEY = process.env.SHOTSTACK_API_KEY || "";
const SHOTSTACK_OWNER = process.env.SHOTSTACK_OWNER || "";

function assertEnv() {
  if (!SHOTSTACK_API_KEY) throw new Error("Missing SHOTSTACK_API_KEY");
}

function shotstackBaseUrl() {
  const root = "https://api.shotstack.io";
  const env = (
    process.env.SHOTSTACK_STAGE ||
    process.env.SHOTSTACK_ENV ||
    "stage"
  ).toLowerCase();

  return env === "prod" || env === "production" ? root : `${root}/stage`;
}

async function readJsonSafe(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    assertEnv();

    const { searchParams } = new URL(req.url);
    const renderId = searchParams.get("renderId");
    if (!renderId) {
      return NextResponse.json({ error: "Missing renderId" }, { status: 400 });
    }

    const url = `${shotstackBaseUrl()}/render/${encodeURIComponent(renderId)}`;

    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "x-api-key": SHOTSTACK_API_KEY,
        ...(SHOTSTACK_OWNER ? { "x-shotstack-owner": SHOTSTACK_OWNER } : {}),
      },
      cache: "no-store",
    });

    const json = await readJsonSafe(res);

    if (!res.ok) {
      return NextResponse.json(
        { status: "failed", error: json?.message || `Shotstack status failed (${res.status})`, raw: json },
        { status: 500 }
      );
    }

    const status = json?.response?.status;
    const videoUrl = json?.response?.url;

    if (status === "done" && videoUrl) {
      return NextResponse.json({ status: "done", videoUrl });
    }

    if (status === "failed") {
      return NextResponse.json(
        { status: "failed", error: json?.response?.error || json?.message || "Shotstack render failed", raw: json },
        { status: 500 }
      );
    }

    return NextResponse.json({ status: "processing" });
  } catch (err: any) {
    return NextResponse.json(
      { status: "failed", error: err?.message || "Status route failed" },
      { status: 500 }
    );
  }
}
