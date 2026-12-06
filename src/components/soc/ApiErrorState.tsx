import { AlertTriangle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function ApiErrorState({ message, onRetry }: { message?: string | undefined; onRetry?: (() => void) | undefined }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-critical/30 bg-critical/8 px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-critical/12 text-critical">
        <AlertTriangle className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-medium">Backend unreachable</p>
      <p className="max-w-md text-xs text-muted-foreground">
        {message ?? "Cannot reach the Sentinel Flask backend."}
      </p>
      <div className="flex gap-2">
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        )}
        <Button size="sm" asChild>
          <Link to="/settings">Open Settings</Link>
        </Button>
      </div>
    </div>
  );
}
