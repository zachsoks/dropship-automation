// app/lib/kevinNextActions.ts
export type DemandLevel = "COLD" | "WARM" | "HOT";

export type KevinAction = {
  title: string;
  why: string;
};

export function getKevinNextActions(level: DemandLevel) : KevinAction[] {
  if (level === "HOT") {
    return [
      { title: "Scale test spend", why: "Demand is HOT; prioritize volume capture." },
      { title: "Generate 5 new ad angles", why: "More creative iteration = more winners." },
      { title: "Raise price slightly (+5–10%)", why: "HOT products often tolerate higher price." },
    ];
  }

  if (level === "WARM") {
    return [
      { title: "Run a 3–7 day test", why: "WARM means viable but unproven—validate fast." },
      { title: "Test 2 price points", why: "WARM demand is sensitive to pricing." },
      { title: "Try 2 channels (TikTok + FB)", why: "Channel fit is often the deciding factor." },
    ];
  }

  // COLD
  return [
    { title: "Don’t spend on ads yet", why: "COLD demand = low odds of ROI." },
    { title: "Adjust offer (bundle/variant)", why: "Improve perceived value before testing." },
    { title: "Swap product or change niche", why: "Time is better spent on higher-signal items." },
  ];
}
