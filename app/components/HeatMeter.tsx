// app/components/DemandMeter.tsx
type DemandLevel = "HOT" | "WARM" | "COLD";

type DemandMeterProps = {
  level: DemandLevel;
  hoverTitle?: string;
  hoverBody?: string;
};

export default function DemandMeter({
  level,
  hoverTitle,
  hoverBody,
}: DemandMeterProps) {
  const label =
    level === "HOT" ? "High demand" : level === "COLD" ? "Low demand" : "Steady demand";

  const labelColor =
    level === "HOT"
      ? "text-rose-500"
      : level === "COLD"
      ? "text-sky-500"
      : "text-amber-500";

  // Where the little knob sits on the bar
  const knobPosition =
    level === "COLD"
      ? "left-0 translate-x-0"
      : level === "WARM"
      ? "left-1/2 -translate-x-1/2"
      : "right-0 translate-x-0";

  return (
    <div className="mt-3 text-xs">
      {/* Top labels */}
      <div className="mb-1 flex items-center justify-between text-[11px] text-gray-500">
        <span>Demand</span>
        <span className={`font-medium ${labelColor}`}>{label}</span>
      </div>

      {/* Scale + hover card */}
      <div className="relative group">
        {/* Colored scale */}
        <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500" />

        {/* Knob */}
        <div
          className={`absolute -top-1 h-4 w-4 rounded-full border border-white bg-slate-900 shadow-sm transition-transform ${knobPosition}`}
        />

        {/* Hover insight card (demo for now) */}
        {hoverTitle && hoverBody && (
          <div className="pointer-events-none absolute left-1/2 z-20 mt-3 hidden w-72 -translate-x-1/2 rounded-md border bg-white p-3 text-[11px] text-gray-700 shadow-lg group-hover:block">
            <p className="mb-1 text-xs font-semibold">{hoverTitle}</p>
            <p className="leading-snug">{hoverBody}</p>

            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">
                Demo data
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">
                AI insights coming soon
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
