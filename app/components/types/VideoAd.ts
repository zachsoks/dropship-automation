// app/types/VideoAd.ts

export type VideoPlatform = "TikTok" | "Instagram Reels" | "YouTube Shorts";

export type VideoAdScene = {
  index: number; // 1-based
  seconds: number; // duration for this scene
  visual: string; // what viewer sees
  onScreenText: string[]; // text overlays
  voiceover?: string; // optional VO line
  broll?: string[]; // b-roll ideas
  sfx?: string[]; // sfx suggestions
  music?: string; // music vibe / search term
  transition?: string; // cut/whip/zoom/etc
};

export type VideoAdLayout = {
  platform: VideoPlatform;
  totalSeconds: number;
  conceptName: string;

  hook: {
    text: string;
    pattern: string; // e.g. "problem/solution", "shock fact", etc
  };

  scenes: VideoAdScene[];

  captions: {
    style: string; // e.g. "clean bold kinetic"
    safeWords: string[]; // words/phrases to avoid (claims policy)
  };

  assetsNeeded: string[];
  editingNotes: string[];

  variantsToTest: string[];
};
