import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { CalendarCheck, GraduationCap, ShieldCheck, Terminal } from "lucide-react";

import { homeFor, setRole, type Role } from "@/lib/role";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Choose your profile | Sentinel AI" },
      {
        name: "description",
        content: "Pick a Teacher, Student or Cyber / Admin profile to enter the Sentinel AI platform.",
      },
      { property: "og:title", content: "Choose your profile | Sentinel AI" },
      { property: "og:description", content: "Role-based entry to the Sentinel AI cyber defense platform." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  // Profile picker paused for now; everyone enters as Cyber / Admin.
  beforeLoad: () => {
    throw redirect({ to: "/overview" });
  },
  component: Login,
});

const profiles: { role: Role; title: string; icon: React.ElementType; blurb: string }[] = [
  {
    role: "teacher",
    title: "Teacher",
    icon: CalendarCheck,
    blurb: "Attendance view only.",
  },
  {
    role: "student",
    title: "Student",
    icon: GraduationCap,
    blurb: "Your own attendance record only.",
  },
  {
    role: "cyber",
    title: "Cyber / Admin",
    icon: Terminal,
    blurb: "Blue Team dashboard, Red Team catalog, AI assistant and attendance.",
  },
];

function Login() {
  const navigate = useNavigate();
  return (
    <div className="grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-3xl">
        <div className="mb-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
            <ShieldCheck className="size-6" aria-hidden />
          </div>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight">SENTINEL AI</h1>
          <p className="mt-2 text-sm text-muted-foreground">Choose your profile to continue</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {profiles.map(({ role, title, icon: Icon, blurb }) => (
            <button
              key={role}
              type="button"
              onClick={() => {
                setRole(role);
                void navigate({ to: homeFor(role) });
              }}
              className="panel flex flex-col items-start gap-3 p-6 text-left transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="grid size-10 place-items-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/25">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-base font-semibold">{title}</span>
              <span className="text-xs text-muted-foreground">{blurb}</span>
            </button>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          Demo profile picker — not a full sign-in system.
        </p>
      </div>
    </div>
  );
}
