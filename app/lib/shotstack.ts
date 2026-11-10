// app/lib/shotstack.ts

export type SceneInput = {
  idx: number;
  durationSec: number;
  visual: string;
  onScreenText?: string;
  voiceover?: string;
  brollNotes?: string;
  sfxMusic?: string;
  caption?: string;
};

const SHOTSTACK_API_KEY = process.env.SHOTSTACK_API_KEY || "";
const SHOTSTACK_OWNER = process.env.SHOTSTACK_OWNER || "";

const SHOTSTACK_ENV = (
  process.env.SHOTSTACK_STAGE ||
  process.env.SHOTSTACK_ENV ||
  "stage"
).toLowerCase();

function assertEnv() {
  if (!SHOTSTACK_API_KEY) throw new Error("Missing SHOTSTACK_API_KEY");
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Shotstack endpoints:
 *  - Stage: https://api.shotstack.io/stage
 *  - Prod:  https://api.shotstack.io
 */
function shotstackBaseUrl() {
  const root = "https://api.shotstack.io";
  return SHOTSTACK_ENV === "prod" || SHOTSTACK_ENV === "production"
    ? root
    : `${root}/stage`;
}

async function readJsonSafe(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function isUrl(s: string) {
  return /^https?:\/\//i.test(s);
}

function normalizeAssetUrl(input: string) {
  const fallback =
    "https://images.pexels.com/photos/97075/pexels-photo-97075.jpeg";

  if (!input) return fallback;
  if (!isUrl(input)) return fallback;
  if (input.includes("source.unsplash.com")) return fallback;

  return input;
}

function toSafeScenes(scenes: SceneInput[]) {
  const cleaned = (scenes || [])
    .map((s, i) => ({
      ...s,
      idx: typeof s.idx === "number" ? s.idx : i + 1,
      durationSec: clamp(Number(s.durationSec || 0), 1, 12),
    }))
    .filter((s) => s.durationSec > 0);

  if (cleaned.length === 0) {
    cleaned.push({
      idx: 1,
      durationSec: 3,
      visual: "https://images.pexels.com/photos/97075/pexels-photo-97075.jpeg",
      onScreenText: "Your Ad",
    });
  }

  return cleaned;
}

function buildSlideshowBody(scenesInput: SceneInput[]) {
  const scenes = toSafeScenes(scenesInput);
  let t = 0;
  const clips: any[] = [];

  for (const s of scenes) {
    const length = clamp(Number(s.durationSec), 1, 30);
    const start = t;
    const bgSrc = normalizeAssetUrl(s.visual);

    // Background image
    clips.push({
      asset: { type: "image", src: bgSrc },
      start,
      length,
      fit: "cover",
      position: "center",
    });

    // Main title — keep schema minimal
    const title = (s.onScreenText || "").trim().slice(0, 100);
    if (title) {
      clips.push({
        asset: {
          type: "title",
          text: title,
          style: "minimal",
          size: "large",
          color: "#ffffff",
          position: "center",
        },
        start: start + 0.1,
        length: Math.max(0.6, length - 0.2),
      });
    }

    // Caption (optional)
    const caption = (s.caption || "").trim().slice(0, 140);
    if (caption) {
      clips.push({
        asset: {
          type: "title",
          text: caption,
          style: "minimal",
          size: "small",
          color: "#ffffff",
          position: "bottom",
        },
        start: start + 0.1,
        length: Math.max(0.6, length - 0.2),
      });
    }

    t += length;
  }

  return {
    timeline: {
      background: "#000000",
      soundtrack: {
        src: "https://shotstack-assets.s3-ap-southeast-2.amazonaws.com/music/freepd/motions.mp3",
        volume: 0.18,
      },
      tracks: [{ clips }],
    },
    output: {
      format: "mp4",
      resolution: "hd",
      fps: 30,
    },
  };
}

export async function renderTextSlideshow(scenes: SceneInput[]) {
  assertEnv();

  const body = buildSlideshowBody(scenes);
  const url = `${shotstackBaseUrl()}/render`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-api-key": SHOTSTACK_API_KEY,
      ...(SHOTSTACK_OWNER ? { "x-shotstack-owner": SHOTSTACK_OWNER } : {}),
    },
    body: JSON.stringify(body),
  });

  const json = await readJsonSafe(res);

  if (!res.ok) {
    console.error("Shotstack render failed", {
      status: res.status,
      statusText: res.statusText,
      url,
      response: json,
      bodySummary: {
        clipCount: body?.timeline?.tracks?.[0]?.clips?.length,
        totalSeconds: (scenes || []).reduce(
          (a, s) => a + Number(s.durationSec || 0),
          0
        ),
      },
    });

    const msg =
      json?.response?.message ||
      json?.message ||
      json?.error ||
      `Shotstack render failed (${res.status})`;

    throw new Error(msg);
  }

  const renderId = json?.response?.id;
  if (!renderId) throw new Error("Shotstack did not return a render id.");

  return renderId as string;
}

export async function waitForRender(renderId: string, timeoutMs = 180_000) {
  assertEnv();

  const started = Date.now();
  const url = `${shotstackBaseUrl()}/render/${renderId}`;

  while (Date.now() - started < timeoutMs) {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "x-api-key": SHOTSTACK_API_KEY,
        ...(SHOTSTACK_OWNER ? { "x-shotstack-owner": SHOTSTACK_OWNER } : {}),
      },
    });

    const json = await readJsonSafe(res);

    if (!res.ok) {
      console.error("Shotstack status check failed", {
        status: res.status,
        statusText: res.statusText,
        url,
        response: json,
      });
      throw new Error(json?.message || `Shotstack status failed (${res.status})`);
    }

    const status = json?.response?.status;
    const videoUrl = json?.response?.url;

    if (status === "done" && videoUrl) return videoUrl as string;
    if (status === "failed")
      throw new Error(json?.response?.error || "Shotstack render failed");

    await sleep(1500);
  }

  throw new Error("Shotstack render timed out.");
}

export async function renderAndWait(
  scenes: SceneInput[],
  timeoutMs = 180_000
) {
  const id = await renderTextSlideshow(scenes);
  const url = await waitForRender(id, timeoutMs);
  return { renderId: id, videoUrl: url };
}
