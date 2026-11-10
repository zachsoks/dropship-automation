// app/lib/kevin/videoLayoutSchema.ts

export type Platform = "tiktok" | "reels";
export type DemandLevel = "HOT" | "WARM" | "COLD";

export type SceneTransition = "cut" | "jumpcut" | "swipe" | "zoom" | "matchcut";
export type ShotType = "faceless" | "ugc" | "slideshow" | "screenrecord" | "broll";
export type Pacing = "fast" | "medium" | "slow";

export type SceneV1 = {
  id: string; // s1, s2...
  start_s: number;
  end_s: number;
  duration_s: number; // end_s - start_s
  shot_type: ShotType;
  visual: string;
  on_screen_text?: string;
  vo?: string;
  transition?: SceneTransition;
  overlays?: string[];
  pacing: Pacing;
};

export type VideoLayoutV1 = {
  layout_version: "1.0";
  concept_name: string;
  platform: Platform;
  format: {
    aspect_ratio: "9:16";
    fps: 30;
    total_duration_s: number;
  };
  hook: {
    start_s: 0;
    end_s: number;
    on_screen_text: string;
    vo?: string;
  };
  scenes: SceneV1[];
  cta: {
    start_s: number;
    end_s: number;
    on_screen_text: string;
    vo?: string;
  };
  assets_needed: {
    images?: string[];
    broll?: string[];
    screenshots?: string[];
    product_shots?: string[];
    logos?: string[];
    sfx?: string[];
    music_vibe?: string;
    voice_style?: string;
  };
  editing_notes: string[];
  compliance_notes?: string[];
};

// --- HARD RULES (runtime sanity) ---
export function validateLayoutV1(layout: VideoLayoutV1) {
  if (layout.layout_version !== "1.0") {
    throw new Error("layout_version must be '1.0'");
  }

  // scenes ordered + no overlaps + duration correctness
  const scenes = layout.scenes ?? [];
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const dur = Number((s.end_s - s.start_s).toFixed(3));
    const declared = Number(s.duration_s.toFixed(3));
    if (dur !== declared) {
      throw new Error(`Scene ${s.id} duration_s must equal end_s - start_s`);
    }
    if (s.end_s <= s.start_s) throw new Error(`Scene ${s.id} end_s must be > start_s`);
    if (i > 0) {
      const prev = scenes[i - 1];
      if (s.start_s < prev.end_s) {
        throw new Error(`Scene overlap: ${prev.id} ends at ${prev.end_s}, ${s.id} starts at ${s.start_s}`);
      }
    }
  }

  // total duration must match end of last CTA or last scene
  const lastSceneEnd = scenes.length ? scenes[scenes.length - 1].end_s : 0;
  const total = layout.format.total_duration_s;

  if (total <= 0) throw new Error("format.total_duration_s must be > 0");
  if (lastSceneEnd > total + 0.001) {
    throw new Error("format.total_duration_s must be >= end_s of last scene");
  }

  // hook/cta must be in bounds
  if (layout.hook.start_s !== 0) throw new Error("hook.start_s must be 0");
  if (layout.hook.end_s <= 0) throw new Error("hook.end_s must be > 0");
  if (layout.cta.end_s <= layout.cta.start_s) throw new Error("cta end_s must be > start_s");
  if (layout.cta.end_s > total + 0.001) throw new Error("cta must fit within total_duration_s");
}

// --- JSON Schema for OpenAI response_format: json_schema ---
export const VIDEO_LAYOUT_JSON_SCHEMA_V1 = {
  name: "video_layout_v1",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      layout_version: { const: "1.0" },
      concept_name: { type: "string" },
      platform: { enum: ["tiktok", "reels"] },
      format: {
        type: "object",
        additionalProperties: false,
        properties: {
          aspect_ratio: { const: "9:16" },
          fps: { const: 30 },
          total_duration_s: { type: "number" },
        },
        required: ["aspect_ratio", "fps", "total_duration_s"],
      },
      hook: {
        type: "object",
        additionalProperties: false,
        properties: {
          start_s: { const: 0 },
          end_s: { type: "number" },
          on_screen_text: { type: "string" },
          vo: { type: "string" },
        },
        required: ["start_s", "end_s", "on_screen_text"],
      },
      scenes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            id: { type: "string" },
            start_s: { type: "number" },
            end_s: { type: "number" },
            duration_s: { type: "number" },
            shot_type: {
              enum: ["faceless", "ugc", "slideshow", "screenrecord", "broll"],
            },
            visual: { type: "string" },
            on_screen_text: { type: "string" },
            vo: { type: "string" },
            transition: {
              enum: ["cut", "jumpcut", "swipe", "zoom", "matchcut"],
            },
            overlays: {
              type: "array",
              items: { type: "string" },
            },
            pacing: { enum: ["fast", "medium", "slow"] },
          },
          required: ["id", "start_s", "end_s", "duration_s", "shot_type", "visual", "pacing"],
        },
      },
      cta: {
        type: "object",
        additionalProperties: false,
        properties: {
          start_s: { type: "number" },
          end_s: { type: "number" },
          on_screen_text: { type: "string" },
          vo: { type: "string" },
        },
        required: ["start_s", "end_s", "on_screen_text"],
      },
      assets_needed: {
        type: "object",
        additionalProperties: false,
        properties: {
          images: { type: "array", items: { type: "string" } },
          broll: { type: "array", items: { type: "string" } },
          screenshots: { type: "array", items: { type: "string" } },
          product_shots: { type: "array", items: { type: "string" } },
          logos: { type: "array", items: { type: "string" } },
          sfx: { type: "array", items: { type: "string" } },
          music_vibe: { type: "string" },
          voice_style: { type: "string" },
        },
      },
      editing_notes: { type: "array", items: { type: "string" } },
      compliance_notes: { type: "array", items: { type: "string" } },
    },
    required: [
      "layout_version",
      "concept_name",
      "platform",
      "format",
      "hook",
      "scenes",
      "cta",
      "assets_needed",
      "editing_notes",
    ],
  },
} as const;
