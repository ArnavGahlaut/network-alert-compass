import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import { ShieldOff, Volume2, VolumeX } from "lucide-react";
import { AppSidebar } from "./AppSidebar";
import { ConnectionBadge } from "@/components/soc/ConnectionBadge";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, homeFor, useRole, type Role } from "@/lib/role";
import { getAlertVoiceEnabled, setAlertVoiceEnabled, subscribeAlertVoice } from "@/lib/jarvis";

/** `allow` lists the profiles that may open the page; Blue Team pages default to Cyber / Admin only. */
export function AppShell({ children, allow = ["cyber"] }: { children: ReactNode; allow?: Role[] }) {
  const [collapsed, setCollapsed] = useState(false);
  const role = useRole();
  const navigate = useNavigate();
  const alertVoice = useSyncExternalStore(subscribeAlertVoice, getAlertVoiceEnabled, () => true);

  useEffect(() => {
    if (role === null) void navigate({ to: "/login" });
  }, [role, navigate]);

  useEffect(() => {
    const stored = window.localStorage.getItem("sentinel.sidebarCollapsed");
    if (stored) setCollapsed(stored === "true");
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      window.localStorage.setItem("sentinel.sidebarCollapsed", String(!c));
      return !c;
    });
  };

  if (!role) {
    return (
      <div
        className="grid min-h-screen place-items-center text-sm text-muted-foreground"
        role="status"
      >
        Loading profile…
      </div>
    );
  }

  const allowed = allow.includes(role);

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden">
      <div className="hidden md:block">
        <AppSidebar collapsed={collapsed} onToggle={toggle} role={role} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-20 flex items-center justify-between gap-4 px-4 py-3 md:px-8">
          <p className="label-eyebrow">
            Sentinel AI · {role === "cyber" ? "Operations" : "Attendance"}
          </p>
          <div className="flex items-center gap-3">
            {role === "cyber" && <ConnectionBadge />}
            {role === "cyber" && (
              <Button
                variant="ghost"
                size="sm"
                aria-pressed={alertVoice}
                aria-label={
                  alertVoice
                    ? "Mute JARVIS alert announcements"
                    : "Enable JARVIS alert announcements"
                }
                title={alertVoice ? "JARVIS alert voice on" : "JARVIS alert voice muted"}
                onClick={() => setAlertVoiceEnabled(!alertVoice)}
              >
                {alertVoice ? (
                  <Volume2 className="size-4" aria-hidden />
                ) : (
                  <VolumeX className="size-4" aria-hidden />
                )}
              </Button>
            )}
            <span className="rounded-full border border-border px-3 py-1 text-xs font-medium">
              {ROLE_LABELS[role]}
            </span>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          {allowed ? (
            children
          ) : (
            <div className="panel mx-auto mt-12 max-w-md p-8 text-center">
              <ShieldOff className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <h1 className="mt-4 text-lg font-semibold">Not available for your profile</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                This area is only open to Cyber / Admin. You are signed in as {ROLE_LABELS[role]}.
              </p>
              <Button asChild className="mt-6">
                <Link to={homeFor(role)}>Go to my home</Link>
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
