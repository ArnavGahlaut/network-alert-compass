import { Sparkles } from "lucide-react";
import type { Alert } from "@/services/api";
import { countBySeverity, threatLabel } from "@/lib/security";

function buildSummary(alerts: Alert[]): string[] {
  if (alerts.length === 0) {
    return ["No intrusion alerts are recorded in the current capture session; this alone does not establish that the network is safe."];
  }
  const counts = countBySeverity(alerts);
  const types = [...new Set(alerts.map((a) => a.type))].map(threatLabel);
  const ips = [...new Set(alerts.map((a) => a.source_ip))];
  const lines = [
    `${alerts.length} detection${alerts.length === 1 ? "" : "s"} reported: ${counts['critical'] ?? 0} critical, ${counts['high'] ?? 0} high, ${counts['medium'] ?? 0} medium.`,
    `Detection types observed: ${types.join(", ")}.`,
    `Source addresses involved: ${ips.join(", ")}.`,
  ];
  if (counts['critical']) {
    lines.push("Priority: contain the critical flood source first (rate-limit / SYN cookies), then review recon activity.");
  } else if (counts['high']) {
    lines.push("Priority: investigate reconnaissance activity and close unused listening ports.");
  }
  return lines;
}

export function AiInsight({ alerts }: { alerts: Alert[] | undefined }) {
  return (
    <section className="panel p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/25">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-semibold">Sentinel AI Insight</h2>
          <p className="text-xs text-muted-foreground">
            Security Analysis — rule-derived summary. LLM (JARVIS) layer not yet integrated.
          </p>
        </div>
      </div>
      {!alerts ? (
        <p className="text-sm text-muted-foreground">Backend data unavailable.</p>
      ) : (
        <ul className="space-y-2 text-sm text-muted-foreground">
          {buildSummary(alerts).map((line) => (
            <li key={line} className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/70" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
