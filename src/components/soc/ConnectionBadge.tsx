import { useQuery } from "@tanstack/react-query";
import { healthQuery } from "@/services/queries";
import { cn } from "@/lib/utils";

export function ConnectionBadge() {
  const { data, isError, isLoading } = useQuery(healthQuery());
  const connected = !!data && !isError;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
        connected
          ? "border-safe/40 bg-safe/10 text-safe"
          : isLoading
            ? "border-border bg-surface-2/60 text-muted-foreground"
            : "border-critical/40 bg-critical/10 text-critical",
      )}
      role="status"
    >
      <span
        className={cn(
          "size-2 rounded-full",
          connected ? "bg-safe pulse-dot" : isLoading ? "bg-muted-foreground" : "bg-critical",
        )}
      />
      {isLoading ? "Checking backend" : connected ? "Backend Connected" : "Backend Disconnected"}
    </div>
  );
}
