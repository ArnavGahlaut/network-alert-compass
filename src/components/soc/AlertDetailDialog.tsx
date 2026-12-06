import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import type { Alert } from "@/services/api";
import { threatLabel, whyItMatters } from "@/lib/security";
import { recordIncidentReport } from "@/lib/jarvis";
import { SeverityBadge } from "./SeverityBadge";
import { cn } from "@/lib/utils";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="label-eyebrow">{label}</p>
      <p className="mt-1 text-sm">{value}</p>
    </div>
  );
}

function FlowVisualization({ alert }: { alert: Alert }) {
  const hasDestination = alert.destination_ip || alert.destination_port;
  if (!hasDestination) return null;

  return (
    <div className="rounded-lg border border-border/50 bg-card/30 p-4">
      <p className="label-eyebrow mb-3">Attack Flow</p>
      <div className="flex items-center gap-2 text-sm">
        <div className="flex-shrink-0 rounded-md bg-destructive/10 px-3 py-2 font-mono text-destructive">
          {alert.source_ip}
        </div>
        <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
        {alert.destination_ip && (
          <>
            <div className="flex-shrink-0 rounded-md bg-primary/10 px-3 py-2 font-mono text-primary">
              {alert.destination_ip}
            </div>
            {alert.destination_port && (
              <>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                <div className="flex-shrink-0 rounded-md bg-accent/50 px-3 py-2 font-mono">
                  Port {alert.destination_port}
                </div>
              </>
            )}
          </>
        )}
        {!alert.destination_ip && alert.destination_port && (
          <div className="flex-shrink-0 rounded-md bg-accent/50 px-3 py-2 font-mono">
            Port {alert.destination_port}
          </div>
        )}
      </div>
    </div>
  );
}

function PortScanTable({ alert }: { alert: Alert }) {
  if (alert.type !== "port_scan" || !alert.detected_ports?.length) return null;

  return (
    <div className="rounded-lg border border-border/50 bg-card/30 p-4">
      <p className="label-eyebrow mb-3">Detected Ports ({alert.detected_ports.length})</p>
      <div className="max-h-[200px] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border/50">
            <tr className="text-muted-foreground">
              <th className="pb-2 text-left font-medium">Port</th>
              <th className="pb-2 text-left font-medium">Service</th>
              <th className="pb-2 text-left font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/30">
            {alert.detected_ports.map((port) => (
              <tr key={port} className="hover:bg-accent/20">
                <td className="py-2 font-mono">{port}</td>
                <td className="py-2">{alert.port_services?.[port] || "Unknown"}</td>
                <td className="py-2 text-muted-foreground">Observed</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AlertDetailDialog({
  alert,
  onOpenChange,
}: {
  alert: Alert | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [action, setAction] = useState<"acknowledged" | "ignored" | null>(null);

  const handleAction = (type: "acknowledged" | "ignored") => {
    if (!alert) return;
    setAction(type);
    recordIncidentReport(alert, type);
    // The choice is stored locally for Reports; no backend or firewall action is performed.
    setTimeout(() => {
      onOpenChange(false);
      setAction(null);
    }, 1000);
  };

  return (
    <Dialog open={!!alert} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border-border/70 bg-popover">
        {alert && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                {threatLabel(alert.type)}
                <SeverityBadge severity={alert.severity} />
              </DialogTitle>
              <DialogDescription>Investigation detail from the intrusion monitor</DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              {/* Basic Info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Alert ID"
                  value={<span className="font-mono text-xs">{alert.id}</span>}
                />
                <Field
                  label="Timestamp"
                  value={<span className="font-mono text-xs">{alert.timestamp}</span>}
                />
                <Field
                  label="Source IP"
                  value={<span className="font-mono">{alert.source_ip}</span>}
                />
                {alert.destination_ip && (
                  <Field
                    label="Destination IP"
                    value={<span className="font-mono">{alert.destination_ip}</span>}
                  />
                )}
                {alert.destination_port && (
                  <Field
                    label="Destination Port"
                    value={<span className="font-mono">{alert.destination_port}</span>}
                  />
                )}
              </div>

              {/* Flow Visualization */}
              <FlowVisualization alert={alert} />

              {/* Port Scan Table */}
              <PortScanTable alert={alert} />

              {/* Why It Matters */}
              <div className="rounded-lg border border-border/50 bg-card/30 p-4">
                <Field label="Why This Matters" value={whyItMatters(alert.type)} />
              </div>

              {/* Detection Reason */}
              <Field label="Detection Reason" value={alert.message} />

              {/* Recommendations */}
              <div>
                <p className="label-eyebrow mb-2">Recommended Actions</p>
                {alert.recommendations?.length ? (
                  <ul className="space-y-1.5 text-sm">
                    {alert.recommendations.map((rec, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-primary">•</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">None returned by the backend.</p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                <p className="mb-3 text-xs text-medium">
                  Manual review only — saves an incident report; no firewall changes made
                </p>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAction("acknowledged")}
                    disabled={!!action}
                    className={cn(
                      "flex-1",
                      action === "acknowledged" &&
                        "border-green-500/50 bg-green-500/10 text-green-600",
                    )}
                  >
                    {action === "acknowledged" ? (
                      <>
                        <CheckCircle2 className="size-4" /> Acknowledged
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-4" /> Acknowledge
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAction("ignored")}
                    disabled={!!action}
                    className={cn(
                      "flex-1",
                      action === "ignored" && "border-gray-500/50 bg-gray-500/10 text-gray-600",
                    )}
                  >
                    {action === "ignored" ? (
                      <>
                        <XCircle className="size-4" /> Ignored
                      </>
                    ) : (
                      <>
                        <XCircle className="size-4" /> Ignore
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
