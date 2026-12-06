import { useQuery } from "@tanstack/react-query";
import { Activity, Radio } from "lucide-react";
import { packetQuery } from "@/services/queries";

export function PacketFlowMonitor() {
  const query = useQuery(packetQuery());
  const stats = query.isError ? undefined : query.data;
  return <section className="panel p-5">
    <div className="mb-5 flex items-center justify-between gap-3"><h2 className="font-semibold">Live Network Traffic</h2><Radio className={stats?.capture_active ? "size-4 text-safe" : "size-4 text-muted-foreground"}/></div>
    {!stats ? <div className="py-8 text-center text-sm text-muted-foreground"><Activity className="mx-auto mb-3 size-7"/>{query.isPending ? "Waiting for packet statistics…" : "Packet statistics unavailable"}</div> : <>
      <div className="grid grid-cols-3 gap-3">{[["Total", stats.total], ["Incoming", stats.incoming], ["Outgoing", stats.outgoing]].map(([label, value]) => <div key={label} className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 break-all font-mono text-2xl font-semibold">{value}</p></div>)}</div>
      <div className="mt-6 space-y-3 border-t border-border pt-4">{Object.entries(stats.protocols).map(([protocol, count]) => <div key={protocol} className="flex justify-between gap-4 text-sm"><span className="uppercase text-muted-foreground">{protocol}</span><span className="font-mono">{count}</span></div>)}</div>
      <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground"><span className={stats.capture_active ? "text-safe" : "text-medium"}>Capture {stats.capture.state}</span><span>{stats.packets_per_second} packets / s</span><span>Unclassified: {stats.unclassified}</span></div>
      <p className="mt-3 break-words font-mono text-xs text-muted-foreground">Last packet: {stats.last_update ?? "None captured"}</p>
      {stats.capture.error && <p className="mt-3 text-xs text-critical">{stats.capture.error}</p>}
    </>}
  </section>;
}
