import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { useRole } from "@/lib/role";

export const Route = createFileRoute("/attendance")({
  head: () => ({
    meta: [
      { title: "Attendance | Sentinel AI" },
      { name: "description", content: "Attendance view for the Sentinel AI platform — coming soon." },
      { property: "og:title", content: "Attendance | Sentinel AI" },
      { property: "og:description", content: "Attendance view for the Sentinel AI platform." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Attendance,
});

function Attendance() {
  const role = useRole();
  const student = role === "student";
  return (
    <AppShell allow={["teacher", "student", "cyber"]}>
      <PageHeader
        title={student ? "My Attendance" : "Attendance"}
        subtitle={
          student
            ? "Your own attendance record."
            : "Class attendance from the Attendance module."
        }
      />
      <section className="panel mx-auto flex max-w-xl flex-col items-center gap-3 p-10 text-center">
        <CalendarClock className="size-8 text-muted-foreground" aria-hidden />
        <h2 className="text-lg font-semibold">Attendance — coming soon</h2>
        <p className="text-sm text-muted-foreground">
          The Attendance module (Streamlit + Supabase) does not expose a REST API yet, so no
          records are shown here. Nothing on this page is sample data.
        </p>
      </section>
    </AppShell>
  );
}
