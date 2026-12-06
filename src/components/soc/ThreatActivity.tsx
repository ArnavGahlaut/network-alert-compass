import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Alert } from "@/services/api";
import { parseAlertTime, threatLabel } from "@/lib/security";
import { EmptyState } from "./EmptyState";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

const RANGES = [
  { key: "1H", hours: 1 },
  { key: "6H", hours: 6 },
  { key: "24H", hours: 24 },
  { key: "7D", hours: 24 * 7 },
] as const;

const TYPE_COLORS: Record<string, string> = {
  syn_flood: "var(--critical)",
  port_scan: "var(--high)",
  risky_port: "var(--medium)",
};

export function ThreatActivity({ alerts }: { alerts: Alert[] }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("24H");

  const hours = (RANGES.find((r) => r.key === range)?.hours ?? 24);

  const filtered = useMemo(() => {
    const cutoff = Date.now() - hours * 3600_000;
    return alerts.filter((a) => {
      const t = parseAlertTime(a.timestamp);
      return t ? t.getTime() >= cutoff : true;
    });
  }, [alerts, hours]);

  // The backend exposes only the most recent alerts (no historical series),
  // so we aggregate the real alerts we do have by detection type.
  const data = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((a) => map.set(a.type, (map.get(a.type) ?? 0) + 1));
    return [...map.entries()].map(([type, count]) => ({
      type,
      name: threatLabel(type),
      count,
    }));
  }, [filtered]);

  return (
    <section className="panel p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Threat Activity</h2>
          <p className="text-xs text-muted-foreground">
            Detections by rule type from /detect-intrusion (no historical series is exposed by the backend)
          </p>
        </div>
        <div className="flex rounded-lg border border-border/70 p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={cn(
                "rounded-md px-3 py-1 font-mono text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                range === r.key
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-pressed={range === r.key}
            >
              {r.key}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyState icon={BarChart3} title="No detections in this window" />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: -18 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: "var(--surface-2)", opacity: 0.4 }}
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  color: "var(--foreground)",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={64}>
                {data.map((d) => (
                  <Cell key={d.type} fill={TYPE_COLORS[d.type] ?? "var(--primary)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
