import { useMemo } from "react";
import { Activity, AlertTriangle, Shield } from "lucide-react";
import type { Alert } from "@/services/api";
import { SEVERITY_ORDER } from "@/lib/security";

interface TrafficSummaryProps {
  alerts: Alert[];
}

export function TrafficSummary({ alerts }: TrafficSummaryProps) {
  const stats = useMemo(() => {
    const typeCount: Record<string, number> = {};
    let highestSeverity: string = "none";
    const portFrequency: Record<number, number> = {};

    alerts.forEach((alert) => {
      // Count by type
      typeCount[alert.type] = (typeCount[alert.type] || 0) + 1;

      // Track highest severity
      const currentIdx = SEVERITY_ORDER.indexOf(alert.severity as any);
      const highestIdx = SEVERITY_ORDER.indexOf(highestSeverity as any);
      if (currentIdx !== -1 && (highestIdx === -1 || currentIdx < highestIdx)) {
        highestSeverity = alert.severity;
      }

      // Track port frequency
      if (alert.destination_port) {
        portFrequency[alert.destination_port] = (portFrequency[alert.destination_port] || 0) + 1;
      }
      if (alert.detected_ports) {
        alert.detected_ports.forEach((port) => {
          portFrequency[port] = (portFrequency[port] || 0) + 1;
        });
      }
    });

    // Get most frequent ports
    const topPorts = Object.entries(portFrequency)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([port, count]) => ({ port: parseInt(port), count }));

    return {
      totalIncidents: alerts.length,
      typeCount,
      highestSeverity,
      topPorts,
      uniqueSources: new Set(alerts.map((a) => a.source_ip)).size,
    };
  }, [alerts]);

  return (
    <div className="panel p-5">
      <div className="mb-4 flex items-center gap-2">
        <Activity className="size-5 text-primary" aria-hidden />
        <h2 className="text-base font-semibold">Traffic Summary</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Incidents */}
        <div className="rounded-lg border border-border/50 bg-card/30 p-4">
          <p className="text-xs text-muted-foreground">Total Incidents</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.totalIncidents}</p>
        </div>

        {/* Unique Sources */}
        <div className="rounded-lg border border-border/50 bg-card/30 p-4">
          <p className="text-xs text-muted-foreground">Unique Source IPs</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.uniqueSources}</p>
        </div>

        {/* Highest Severity */}
        <div className="rounded-lg border border-border/50 bg-card/30 p-4">
          <p className="text-xs text-muted-foreground">Highest Severity</p>
          <div className="mt-2 flex items-center gap-2">
            {stats.highestSeverity === "critical" && (
              <>
                <AlertTriangle className="size-5 text-critical" aria-hidden />
                <span className="font-mono text-lg font-bold uppercase text-critical">Critical</span>
              </>
            )}
            {stats.highestSeverity === "high" && (
              <>
                <AlertTriangle className="size-5 text-high" aria-hidden />
                <span className="font-mono text-lg font-bold uppercase text-high">High</span>
              </>
            )}
            {stats.highestSeverity === "medium" && (
              <>
                <Shield className="size-5 text-medium" aria-hidden />
                <span className="font-mono text-lg font-bold uppercase text-medium">Medium</span>
              </>
            )}
            {stats.highestSeverity === "none" && (
              <>
                <Shield className="size-5 text-safe" aria-hidden />
                <span className="font-mono text-lg font-bold uppercase text-safe">None</span>
              </>
            )}
          </div>
        </div>

        {/* Detections by Type */}
        <div className="rounded-lg border border-border/50 bg-card/30 p-4">
          <p className="text-xs text-muted-foreground">Detections by Type</p>
          <div className="mt-2 space-y-1 text-sm">
            {Object.entries(stats.typeCount).map(([type, count]) => (
              <div key={type} className="flex justify-between">
                <span className="capitalize">{type.replace(/_/g, " ")}</span>
                <span className="font-mono font-semibold">{count}</span>
              </div>
            ))}
            {Object.keys(stats.typeCount).length === 0 && (
              <span className="text-muted-foreground">No detections</span>
            )}
          </div>
        </div>
      </div>

      {/* Most Observed Ports */}
      {stats.topPorts.length > 0 && (
        <div className="mt-4 rounded-lg border border-border/50 bg-card/30 p-4">
          <p className="mb-3 text-xs text-muted-foreground">Most Frequently Observed Ports</p>
          <div className="flex flex-wrap gap-2">
            {stats.topPorts.map(({ port, count }) => (
              <div
                key={port}
                className="rounded-md border border-primary/30 bg-primary/10 px-3 py-1.5 text-sm font-mono"
              >
                <span className="text-primary font-semibold">{port}</span>
                <span className="ml-2 text-xs text-muted-foreground">({count}×)</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
