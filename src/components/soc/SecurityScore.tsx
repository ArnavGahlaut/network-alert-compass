export function SecurityScore({ score }: { score: number | null }) {
  const size = 148;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score ?? 0;
  const color = score === null ? "var(--muted-foreground)" : score >= 80 ? "var(--safe)" : score >= 60 ? "var(--medium)" : score >= 35 ? "var(--high)" : "var(--critical)";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c - (c * pct) / 100}
            style={{ transition: "stroke-dashoffset 700ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="font-mono text-3xl font-semibold tabular-nums" style={{ color }}>
            {score === null ? "N/A" : score}
          </span>
          {score !== null && <span className="text-[0.65rem] text-muted-foreground">/ 100</span>}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {score === null
          ? "Backend data unavailable"
          : "Derived from live intrusion alerts"}
      </p>
    </div>
  );
}
