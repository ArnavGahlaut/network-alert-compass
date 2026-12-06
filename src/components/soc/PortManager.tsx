import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, ShieldAlert, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { PortConfig } from "@/services/api";

export function PortManager() {
  const qc = useQueryClient();

  // Fetch port configuration from backend
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["ports"],
    queryFn: api.getPorts,
    refetchInterval: 5000, // Auto-refresh every 5 seconds
  });

  // Fetch port statistics
  const { data: stats } = useQuery({
    queryKey: ["port-stats"],
    queryFn: api.getPortStats,
    refetchInterval: 5000,
  });

  // Toggle port mutation
  const toggleMutation = useMutation({
    mutationFn: (port: string) => api.togglePort(port),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ["ports"] });
      qc.invalidateQueries({ queryKey: ["port-stats"] });
    },
    onError: (err: Error) => {
      toast.error(`Failed to toggle port: ${err.message}`);
    },
  });

  const ports = data?.ports || {};
  const portEntries = Object.entries(ports);
  const monitoredCount = data?.monitored_count || 0;
  const totalCount = data?.total_count || portEntries.length;

  // Group ports by category
  const groupedPorts = portEntries.reduce((acc, [port, config]) => {
    const category = (config as any).category || "other";
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push([port, config]);
    return acc;
  }, {} as Record<string, [string, PortConfig][]>);

  const categoryLabels: Record<string, string> = {
    web: "Web Services",
    file: "File Transfer",
    email: "Email Services",
    remote: "Remote Access",
    database: "Databases",
    dns: "DNS",
    network: "Network Services",
    sharing: "File Sharing",
    vpn: "VPN",
    auth: "Authentication",
    directory: "Directory Services",
    routing: "Routing",
    messaging: "Messaging",
    container: "Containers & Orchestration",
    monitoring: "Monitoring & Management",
    queue: "Message Queues",
    gaming: "Gaming",
    proxy: "Proxy & Cache",
    dev: "Development",
    admin: "Administration",
    backup: "Backup & Sync",
    other: "Other Services",
  };

  if (isError) {
    return (
      <section className="panel p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold">Port Monitoring Control</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Configure which ports to monitor for intrusion detection
          </p>
        </div>
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center">
          <p className="text-sm text-destructive">Failed to load port configuration</p>
          <p className="mt-1 text-xs text-muted-foreground">{(error as Error)?.message}</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
            Retry
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Port Monitoring Control</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Configure which ports to monitor for intrusion detection
          </p>
        </div>
        <div className="text-right">
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <>
              <p className="text-sm font-medium">
                {monitoredCount} <span className="text-muted-foreground">/ {totalCount}</span>
              </p>
              <p className="text-xs text-muted-foreground">Monitored</p>
            </>
          )}
        </div>
      </div>

      {/* Live Status Banner */}
      <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 p-3 flex gap-3">
        <Info className="size-5 text-primary flex-shrink-0 mt-0.5" />
        <div className="text-xs">
          <p className="font-medium text-primary mb-1">
            ✅ Live Backend Integration
          </p>
          <p className="text-muted-foreground">
            Port states are persisted to backend. Toggle switches control real monitoring configuration.
            Changes are saved immediately and synced across all clients.
          </p>
        </div>
      </div>

      {/* Port List - Grouped by Category */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedPorts).map(([category, categoryPorts]) => (
            <div key={category}>
              {/* Category Header */}
              <div className="mb-3 flex items-center gap-2 border-b border-border/50 pb-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-primary">
                  {categoryLabels[category] || category}
                </h3>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {categoryPorts.length}
                </span>
              </div>

              {/* Ports in this category */}
              <div className="space-y-2">
                {categoryPorts.map(([port, config]) => {
                  const isMonitored = config.enabled;
                  const isToggling = toggleMutation.isPending && toggleMutation.variables === port;
                  const riskColor = {
                    critical: "text-critical",
                    high: "text-critical",
                    medium: "text-medium",
                    low: "text-safe",
                  }[config.risk];

                  return (
                    <div
                      key={port}
                      className={cn(
                        "flex items-center gap-4 rounded-lg border p-3 transition-all",
                        isMonitored
                          ? "border-border/60 bg-card/30"
                          : "border-border/30 bg-surface-2/20 opacity-60"
                      )}
                    >
                      {/* Port Number */}
                      <div className="font-mono text-sm font-semibold w-14 text-center">
                        {port}
                      </div>

                      {/* Service Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{config.service}</p>
                          <span className={cn("text-xs uppercase font-semibold", riskColor)}>
                            {config.risk}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{config.description}</p>
                      </div>

                      {/* Status Icon */}
                      <div className="flex-shrink-0">
                        {isMonitored ? (
                          <Shield className="size-5 text-primary" />
                        ) : (
                          <ShieldAlert className="size-5 text-muted-foreground" />
                        )}
                      </div>

                      {/* Toggle Button */}
                      <Button
                        variant={isMonitored ? "default" : "outline"}
                        size="sm"
                        onClick={() => toggleMutation.mutate(port)}
                        disabled={isToggling}
                        className="min-w-[100px]"
                      >
                        {isToggling ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            Updating...
                          </>
                        ) : isMonitored ? (
                          "Monitoring"
                        ) : (
                          "Disabled"
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-border/50 bg-card/30 p-3 text-center">
          <p className="text-xs text-muted-foreground">High Risk</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-7 w-8 mx-auto" />
          ) : (
            <p className="mt-1 font-mono text-lg font-bold text-critical">
              {stats?.by_risk.high || 0}
            </p>
          )}
        </div>
        <div className="rounded-lg border border-border/50 bg-card/30 p-3 text-center">
          <p className="text-xs text-muted-foreground">Medium Risk</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-7 w-8 mx-auto" />
          ) : (
            <p className="mt-1 font-mono text-lg font-bold text-medium">
              {stats?.by_risk.medium || 0}
            </p>
          )}
        </div>
        <div className="rounded-lg border border-border/50 bg-card/30 p-3 text-center">
          <p className="text-xs text-muted-foreground">Low Risk</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-7 w-8 mx-auto" />
          ) : (
            <p className="mt-1 font-mono text-lg font-bold text-safe">
              {stats?.by_risk.low || 0}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
