import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, CheckCircle2, FlaskConical, KeyRound, Loader2, Play, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { api, type LabTechnique } from "@/services/api";

export function RedTeamLabPanel() {
  const qc = useQueryClient();
  const [token, setToken] = useState("");
  const [target, setTarget] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<LabTechnique | null>(null);
  const status = useQuery({ queryKey: ["lab-status", token], queryFn: () => api.labStatus(token), enabled: token.length >= 24, refetchInterval: 2000, retry: 0, gcTime: 0 });
  const data = status.isError ? undefined : status.data;
  const run = data?.run;
  const running = run?.status === "running";
  const execute = useMutation({
    mutationFn: (technique: LabTechnique) => api.executeLab(token, { target, technique: technique.id, profile: profiles[technique.id] ?? technique.profiles[0] ?? "", authorized }),
    onSuccess: () => { setAuthorized(false); void qc.invalidateQueries({ queryKey: ["lab-status"] }); void qc.invalidateQueries({ queryKey: ["intrusion"] }); },
  });
  const ready = !!data && data.allowlist.includes(target) && authorized && data.capture.state === "active" && !running && !execute.isPending;

  return <div className="space-y-7">
    <section className="lab-authorization">
      <div className="flex items-center gap-2"><KeyRound className="size-4 text-primary"/><h2 className="font-semibold">Lab authorization</h2></div>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="lab-token">Local lab token</Label><Input id="lab-token" type="password" autoComplete="off" value={token} onChange={e => { setToken(e.target.value); setAuthorized(false); }} placeholder="Operator-issued token" /></div>
        <div className="space-y-2"><Label htmlFor="lab-target">Authorized target · IPv4</Label><Input id="lab-target" value={target} onChange={e => { setTarget(e.target.value.trim()); setAuthorized(false); }} placeholder="IPv4 Address from ipconfig" /></div>
      </div>
      <div className="mt-4 flex items-start gap-3"><Checkbox id="lab-authorized" checked={authorized} onCheckedChange={v => setAuthorized(v === true)}/><Label htmlFor="lab-authorized" className="text-sm leading-5">I own this target or have explicit permission to send bounded test traffic to it.</Label></div>
      <div className="mt-5 flex flex-wrap gap-4 text-xs text-muted-foreground" role="status">
        <span>{data ? `Capture: ${data.capture.state}` : token.length >= 24 ? status.isError ? "Lab unavailable" : "Connecting…" : "Lab locked"}</span>
        <span>{data ? `Packet budget: ${data.packet_budget} maximum per run` : "No execution authorized"}</span>
        {data && <span>Allowlist: {data.allowlist.join(", ") || "not configured"}</span>}
      </div>
      {status.isError && <p className="mt-3 text-sm text-critical">{status.error.message}</p>}
      {data && target && !data.allowlist.includes(target) && <p className="mt-3 text-sm text-medium">This target is not in the local operator’s allowlist.</p>}
      {data?.capture.error && <p className="mt-3 text-sm text-critical">{data.capture.error}</p>}
    </section>

    <section>
      <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Executable techniques</h2><span className="label-eyebrow">Scapy / Npcap</span></div>
      {!data ? <div className="empty-lab"><FlaskConical className="size-8 text-muted-foreground"/><p className="mt-3 font-medium">No lab connected</p><p className="mt-1 text-sm text-muted-foreground">Authorized techniques will appear when the local capture service is connected.</p></div> : <div className="grid gap-4 lg:grid-cols-2">{data.techniques.map(technique => <article className="technique-card" key={technique.id}>
        <div className="flex items-start justify-between gap-3"><ShieldCheck className="size-5 text-critical"/><span className="font-mono text-xs text-muted-foreground">{technique.mitre}</span></div>
        <h3 className="mt-4 font-semibold">{technique.name}</h3>
        <p className="mt-2 text-xs text-muted-foreground">Expected detection: {technique.rules.join(" · ")}</p>
        <div className="mt-5 space-y-2"><Label htmlFor={`profile-${technique.id}`}>Target service / port range</Label><select id={`profile-${technique.id}`} className="lab-select" value={profiles[technique.id] ?? technique.profiles[0] ?? ""} disabled={running} onChange={e => setProfiles(p => ({ ...p, [technique.id]: e.target.value }))}>{technique.profiles.map(profile => <option key={profile}>{profile}</option>)}</select></div>
        <div className="mt-5 flex items-center justify-between gap-3"><span className="font-mono text-xs text-muted-foreground">≤ {technique.max_packets} packets</span><Button variant="outline" disabled={!ready} onClick={() => setSelected(technique)}><Play className="size-3.5"/>Run test</Button></div>
      </article>)}</div>}
    </section>
    {execute.isError && <p role="alert" className="text-sm text-critical">{execute.error.message}</p>}
    <section className="border-t border-border pt-6">
      <div className="flex items-center gap-2"><ArrowRight className="size-4 text-primary"/><h2 className="font-semibold">Latest execution</h2></div>
      {!run ? <p className="py-8 text-sm text-muted-foreground">No execution has been reported by the connected lab.</p> : <div className="mt-4 space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-sm">{running ? <Loader2 className="size-4 animate-spin text-primary"/> : run.status === "failed" ? <AlertTriangle className="size-4 text-critical"/> : <CheckCircle2 className="size-4 text-safe"/>}<strong>{run.status}</strong><span className="font-mono">{run.target}</span><span>{run.technique} / {run.profile}</span></div>
        <div className="grid gap-3 text-sm sm:grid-cols-3"><div><p className="text-muted-foreground">Packets sent</p><p className="mt-1 font-mono">{running ? "In progress" : run.packets_sent}</p></div><div><p className="text-muted-foreground">Blue Team detection</p><p className="mt-1 font-mono">{run.detection.replaceAll("_", " ")}</p></div><div><p className="text-muted-foreground">Captured matching alerts</p><p className="mt-1 font-mono">{run.matched_alerts.length}</p></div></div>
        {run.error && <p role="alert" className="text-critical">{run.error}</p>}
        {run.detection === "not_observed" && <p className="text-sm text-medium">Traffic was sent, but matching detection was not observed on the selected capture interface.</p>}
        {run.matched_alerts.map(a => <div key={a.id} className="border-l-2 border-primary pl-3 text-sm"><p className="font-medium">{a.type}</p><p className="mt-1 text-muted-foreground">{a.source_ip} → {a.destination_ip} · {a.timestamp}</p></div>)}
        {run.result !== undefined && <pre className="lab-result">{JSON.stringify(run.result, null, 2)}</pre>}
      </div>}
    </section>
    <AlertDialog open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Send real test traffic?</AlertDialogTitle><AlertDialogDescription>{selected?.name} will send up to {selected?.max_packets} packets to {target}. This is a real network operation, not a simulation. Only proceed for an isolated, authorized lab.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction disabled={!ready} onClick={() => { if (selected) execute.mutate(selected); setSelected(null); }}>Confirm authorized test</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
