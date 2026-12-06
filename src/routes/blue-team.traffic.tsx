import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { PacketFlowMonitor } from "@/components/soc/PacketFlowMonitor";
import { PortManager } from "@/components/soc/PortManager";
import { Button } from "@/components/ui/button";
import { api } from "@/services/api";

export const Route = createFileRoute("/blue-team/traffic")({ head: () => ({ meta: [
  { title: "Live Traffic Analysis | Sentinel AI Blue Team" }, { name: "description", content: "Captured packet statistics, active detection rules and real port monitoring configuration." },
  { property: "og:title", content: "Live Traffic Analysis | Sentinel AI Blue Team" }, { property: "og:description", content: "Real traffic capture and detection configuration, with no synthetic packets." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: Traffic });
function Traffic() {
  const rules = useQuery({ queryKey: ["detection-rules"], queryFn: api.detectionRules, retry: 0 });
  return <AppShell><PageHeader title="Network Traffic Analysis" subtitle="Capture statistics / detection rules / monitoring configuration" actions={<Button variant="outline" size="sm" onClick={() => void rules.refetch()}><RefreshCw className="size-4"/>Refresh rules</Button>}/>
    <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><PacketFlowMonitor/><section className="border-t border-border pt-5"><h2 className="mb-5 font-semibold">Detection Rules</h2>{rules.isError ? <p className="text-sm text-muted-foreground">Detection rules unavailable.</p> : !rules.data ? <p className="text-sm text-muted-foreground">Loading active rules…</p> : <div className="divide-y divide-border">{rules.data.rules.map(rule => <div key={rule.id} className="py-4 first:pt-0"><div className="flex justify-between gap-4"><h3 className="text-sm font-medium">{rule.name}</h3><span className="font-mono text-xs text-muted-foreground">{rule.severity}</span></div><p className="mt-2 text-sm text-muted-foreground">{rule.detail}</p></div>)}</div>}</section></div>
    <div className="mt-7"><PortManager/></div>
  </AppShell>;
}
