import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { RedTeamLabPanel } from "@/components/soc/RedTeamLabPanel";

export const Route = createFileRoute("/red-team")({
  head: () => ({ meta: [
    { title: "Authorized Red Team Lab | Sentinel AI" },
    { name: "description", content: "Real, bounded Windows Scapy lab operations with captured Blue Team detection evidence." },
    { property: "og:title", content: "Authorized Red Team Lab | Sentinel AI" },
    { property: "og:description", content: "Allowlisted port scans, service probes, bounded SYN tests and attack chains." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: RedTeam,
});
function RedTeam() { return <AppShell><PageHeader title="Red Team Lab" subtitle="Authorized testing / real traffic / captured evidence"/><RedTeamLabPanel/></AppShell>; }
