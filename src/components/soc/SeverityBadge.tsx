import { severityStyles, type SeverityStyle } from "@/lib/security";
import { cn } from "@/lib/utils";

export function SeverityBadge({ severity, className }: { severity: string; className?: string | undefined }) {
  const s: SeverityStyle = severityStyles[severity] ?? severityStyles["low"]!;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[0.65rem] font-semibold uppercase tracking-widest",
        s.text,
        s.bg,
        s.border,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} />
      {severity}
    </span>
  );
}
