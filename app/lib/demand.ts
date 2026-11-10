// lib/demand.ts
export type DemandLevel = "COLD" | "WARM" | "HOT";

export function scoreToDemandLevel(score: number): DemandLevel {
  if (score >= 70) return "HOT";
  if (score >= 40) return "WARM";
  return "COLD";
}

export function demandLevelToUi(level: DemandLevel) {
  switch (level) {
    case "HOT":
      return { label: "HOT", meterValue: 100 }; // meterValue optional if you use score directly
    case "WARM":
      return { label: "WARM", meterValue: 60 };
    case "COLD":
    default:
      return { label: "COLD", meterValue: 25 };
  }
}
