import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plug, Palette, Info, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/services/api";
import {
  DEFAULT_API_BASE_URL,
  getApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
} from "@/services/apiConfig";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings | Sentinel AI Platform" },
      {
        name: "description",
        content:
          "Configure the Sentinel AI backend API base URL, test the Flask connection and review system information.",
      },
      { property: "og:title", content: "Settings | Sentinel AI Platform" },
      {
        property: "og:description",
        content:
          "API configuration, connection testing and system information for the Sentinel AI SOC console.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});

type Status = "unknown" | "testing" | "connected" | "disconnected";

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-9 place-items-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/25">
          <Icon className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Settings() {
  const qc = useQueryClient();
  const [value, setValue] = useState(DEFAULT_API_BASE_URL);
  const [status, setStatus] = useState<Status>("unknown");
  const [module, setModule] = useState<string | null>(null);

  useEffect(() => {
    setValue(getApiBaseUrl());
  }, []);

  const test = async () => {
    setApiBaseUrl(value);
    setStatus("testing");
    try {
      const res = await api.health();
      setStatus("connected");
      setModule(res.module);
      toast.success("Connected to the Sentinel backend");
      qc.invalidateQueries();
    } catch (e) {
      setStatus("disconnected");
      setModule(null);
      toast.error((e as Error).message);
    }
  };

  const reset = () => {
    resetApiBaseUrl();
    setValue(DEFAULT_API_BASE_URL);
    setStatus("unknown");
    toast.info("API base URL reset to default");
    qc.invalidateQueries();
  };

  return (
    <AppShell>
      <PageHeader title="Settings" subtitle="Platform configuration for the Sentinel AI console" />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <Section
            icon={Plug}
            title="API Configuration"
            description="Where the console reaches the Flask backend"
          >
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="api-url">API Base URL</Label>
                <Input
                  id="api-url"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={DEFAULT_API_BASE_URL}
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Default: <span className="font-mono">{DEFAULT_API_BASE_URL}</span> — stored in
                  this browser.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={test} disabled={status === "testing"}>
                  {status === "testing" ? "Testing…" : "Test Connection"}
                </Button>
                <Button variant="outline" onClick={reset}>
                  <RotateCcw className="size-4" aria-hidden /> Reset to Default
                </Button>
                <span
                  role="status"
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
                    status === "connected"
                      ? "border-safe/40 bg-safe/10 text-safe"
                      : status === "disconnected"
                        ? "border-critical/40 bg-critical/10 text-critical"
                        : "border-border bg-surface-2/60 text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      status === "connected"
                        ? "bg-safe"
                        : status === "disconnected"
                          ? "bg-critical"
                          : "bg-muted-foreground",
                    )}
                  />
                  {status === "connected"
                    ? "Connected"
                    : status === "disconnected"
                      ? "Disconnected"
                      : status === "testing"
                        ? "Testing"
                        : "Not tested"}
                </span>
              </div>
            </div>
          </Section>
        </div>

        <Section icon={Palette} title="Appearance" description="Console theme">
          <div className="rounded-lg border border-border/60 bg-surface-2/40 p-4">
            <p className="text-sm font-medium">SOC Dark</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Optimized for low-light operations rooms. Additional themes are planned.
            </p>
            <div className="mt-3 flex gap-2">
              {[
                "--background",
                "--surface",
                "--primary",
                "--safe",
                "--medium",
                "--high",
                "--critical",
              ].map((t) => (
                <span
                  key={t}
                  className="size-6 rounded-md ring-1 ring-border"
                  style={{ background: `var(${t})` }}
                  title={t}
                />
              ))}
            </div>
          </div>
        </Section>

        <Section icon={Info} title="System Information" description="Runtime and backend details">
          <dl className="space-y-3 text-sm">
            {[
              ["Console", "Sentinel AI — SOC Console"],
              ["Active module", "Blue Team — Network Security & Phishing Detection"],
              ["Backend", "Flask (Python) · network-security-module"],
              ["Detection engine", "Rule-based IDS (port scan, SYN flood, risky ports)"],
              ["Phishing model", "Random Forest · lexical URL features"],
              ["Reported module", module ?? "N/A"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex justify-between gap-4 border-b border-border/50 pb-2 last:border-0"
              >
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </AppShell>
  );
}
