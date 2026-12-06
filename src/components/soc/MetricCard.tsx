import { Link } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  loading,
  href,
}: {
  label: string;
  value: string | number | null;
  hint?: string;
  icon: React.ElementType;
  tone?: "default" | "critical" | "high" | "safe";
  loading?: boolean;
  href?: string;
}) {
  const toneClass = {
    default: "text-primary bg-primary/12 ring-primary/25",
    critical: "text-critical bg-critical/12 ring-critical/25",
    high: "text-high bg-high/12 ring-high/25",
    safe: "text-safe bg-safe/12 ring-safe/25",
  }[tone];

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="label-eyebrow">{label}</p>
        <span className={cn("grid size-9 place-items-center rounded-lg ring-1", toneClass)}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-9 w-20" />
      ) : (
        <p className="mt-3 font-mono text-3xl font-semibold tabular-nums">
          {value === null || value === undefined ? (
            <span className="text-muted-foreground">N/A</span>
          ) : (
            value
          )}
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );

  if (href) {
    return (
      <Link to={href} className="block">
        <div className="panel animate-in-soft p-5 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 cursor-pointer group">
          {content}
        </div>
      </Link>
    );
  }

  return (
    <div className="panel animate-in-soft p-5 transition-colors hover:border-primary/30">
      {content}
    </div>
  );
}
