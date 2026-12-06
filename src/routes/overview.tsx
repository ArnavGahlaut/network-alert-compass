import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, Radio, RefreshCw, Server, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { MetricCard } from "@/components/soc/MetricCard";
import { ThreatActivity } from "@/components/soc/ThreatActivity";
import { AlertRow } from "@/components/soc/AlertRow";
import { AlertDetailDialog } from "@/components/soc/AlertDetailDialog";
import { PacketFlowMonitor } from "@/components/soc/PacketFlowMonitor";
import { EmptyState } from "@/components/soc/EmptyState";
import { ApiErrorState } from "@/components/soc/ApiErrorState";
import { Button } from "@/components/ui/button";
import { healthQuery, intrusionQuery, packetQuery } from "@/services/queries";
import type { Alert } from "@/services/api";

export const Route = createFileRoute("/overview")({ head: () => ({ meta: [
  { title: "Live Security Overview | Sentinel AI" },
  { name: "description", content: "Current captured packets, actual intrusion alerts and capture-service health in Sentinel AI." },
  { property: "og:title", content: "Live Security Overview | Sentinel AI" },
  { property: "og:description", content: "Real packet statistics and capture status without demo traffic or simulated alerts." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: Overview });

function Overview() {
  const intrusion = useQuery(intrusionQuery());
  const packet = useQuery(packetQuery());
  const health = useQuery(healthQuery());
  const [selected, setSelected] = useState<Alert | null>(null);
  const data = intrusion.isError ? undefined : intrusion.data;
  const stats = packet.isError ? undefined : packet.data;
  const service = health.isError ? undefined : health.data;
  const refresh = () => { void intrusion.refetch(); void packet.refetch(); void health.refetch(); };
  return <AppShell>
    <PageHeader title="Cyber Defense Overview" subtitle="Network security / live capture" actions={<Button variant="outline" size="sm" onClick={refresh} disabled={intrusion.isFetching || packet.isFetching || health.isFetching}><RefreshCw className="size-4"/>Refresh</Button>}/>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Captured Packets" value={stats?.total ?? null} icon={Activity} hint="Current capture session" loading={packet.isPending}/>
      <MetricCard label="Intrusion Alerts" value={data?.alert_count ?? null} icon={ShieldAlert} hint="Actual detected events" loading={intrusion.isPending} href="/blue-team/threats"/>
      <MetricCard label="Packet Capture" value={service?.capture?.state ?? null} icon={Radio} hint={service?.capture?.interface ?? "Default capture interface"} loading={health.isPending}/>
      <MetricCard label="Service Health" value={service ? service.status === "ok" ? "Online" : service.status : null} icon={Server} hint={health.isError ? "Connection unavailable" : "Local capture service"} loading={health.isPending}/>
    </div>
    <div className="mt-7 grid gap-7 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-7">
        {data ? <ThreatActivity alerts={data.alerts}/> : <div className="panel p-6"><h2 className="font-semibold">Threat Activity</h2><p className="py-10 text-sm text-muted-foreground">{intrusion.isPending ? "Waiting for captured detections…" : "Detection data unavailable"}</p></div>}
        <section className="border-t border-border pt-6"><div className="mb-5 flex items-center justify-between"><h2 className="font-semibold">Latest Intrusion Alerts</h2><span className="label-eyebrow">Live detections</span></div>
          {intrusion.isError ? <ApiErrorState message={intrusion.error.message} onRetry={() => void intrusion.refetch()}/> : !data ? <p className="py-8 text-sm text-muted-foreground">Waiting for the capture service…</p> : data.alerts.length === 0 ? <EmptyState icon={ShieldAlert} title="No alerts recorded" description={service?.capture?.state === "active" ? "No detection rule has triggered in the current capture session." : "Capture is not active. No security conclusion can be drawn."}/> : <div className="space-y-3">{[...data.alerts].reverse().slice(0, 10).map(alert => <AlertRow key={alert.id} alert={alert} onSelect={setSelected}/>)}</div>}
        </section>
      </div>
      <div className="min-w-0 space-y-7"><PacketFlowMonitor/><section className="border-t border-border pt-6"><h2 className="font-semibold">Capture Health</h2><dl className="mt-5 space-y-4 text-sm"><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Network monitor</dt><dd>{service?.capture?.state ?? "Unavailable"}</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Phishing model</dt><dd>{service ? service.phishing_available ? "Loaded" : "Unavailable" : "Unknown"}</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Data source</dt><dd>Local packet capture</dd></div></dl>{service?.capture?.error && <p className="mt-5 text-sm text-critical">{service.capture.error}</p>}</section></div>
    </div>
    <AlertDetailDialog alert={selected} onOpenChange={open => { if (!open) setSelected(null); }}/>
  </AppShell>;
}
