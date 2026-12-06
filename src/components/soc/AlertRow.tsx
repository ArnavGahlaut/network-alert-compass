import type { Alert } from "@/services/api";
import { threatLabel } from "@/lib/security";
import { SeverityBadge } from "./SeverityBadge";

export function AlertRow({
  alert,
  onSelect,
  status,
}: {
  alert: Alert;
  onSelect?: ((a: Alert) => void) | undefined;
  status?: "acknowledged" | "ignored" | undefined;
}) {
  const Wrapper = onSelect ? "button" : "div";
  return (
    <Wrapper
      {...(onSelect
        ? { type: "button" as const, onClick: () => onSelect(alert) }
        : {})}
      className="animate-in-soft w-full rounded-xl border border-border/60 bg-surface-2/40 p-4 text-left transition-colors hover:border-primary/35 hover:bg-surface-2/70 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex flex-wrap items-center gap-3">
        <SeverityBadge severity={alert.severity} />
        <span className="font-mono text-sm text-foreground">{alert.source_ip}</span>
        <span className="text-sm text-muted-foreground">{threatLabel(alert.type)}</span>
        {status && (
          <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
            {status === "acknowledged" ? "Acknowledged" : "Ignored"}
          </span>
        )}
        <span className="ml-auto font-mono text-xs text-muted-foreground">{alert.timestamp}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{alert.message}</p>
    </Wrapper>
  );
}
