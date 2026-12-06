import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { EmptyState } from "@/components/soc/EmptyState";
export const Route = createFileRoute("/reports")({ head: () => ({ meta: [
  { title: "Incident Reports | Sentinel AI" }, { name: "description", content: "Incident report availability for the Sentinel security service." },
  { property: "og:title", content: "Incident Reports | Sentinel AI" }, { property: "og:description", content: "Report records appear only when supplied by a connected reporting service." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: Reports });
function Reports() { return <AppShell><PageHeader title="Incident Reports" subtitle="Reporting service"/><EmptyState icon={FileText} title="No reporting service connected" description="The capture service does not provide saved incident reports. No report records are available."/></AppShell>; }
