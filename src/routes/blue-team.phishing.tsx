import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Fish, ShieldCheck, ShieldAlert, Link2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { EmptyState } from "@/components/soc/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type ScanUrlResponse } from "@/services/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/blue-team/phishing")({
  head: () => ({
    meta: [
      { title: "AI Phishing Detection | Sentinel AI Blue Team" },
      {
        name: "description",
        content:
          "Classify URLs with the trained lexical machine-learning phishing model and read the live risk score returned by the backend.",
      },
      { property: "og:title", content: "AI Phishing Detection | Sentinel AI Blue Team" },
      {
        property: "og:description",
        content:
          "ML-powered URL classification with a visual risk meter, powered by the Sentinel AI phishing model.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Phishing,
});

function riskBand(score: number) {
  if (score >= 0.75)
    return { label: "CRITICAL RISK", color: "var(--critical)", cls: "text-critical" };
  if (score >= 0.5) return { label: "HIGH RISK", color: "var(--high)", cls: "text-high" };
  if (score >= 0.25) return { label: "MEDIUM RISK", color: "var(--medium)", cls: "text-medium" };
  return { label: "LOW RISK", color: "var(--safe)", cls: "text-safe" };
}

function RiskMeter({ score }: { score: number }) {
  const band = riskBand(score);
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between">
        <span className={cn("font-mono text-sm font-semibold tracking-widest", band.cls)}>
          {band.label}
        </span>
        <span className="font-mono text-sm text-muted-foreground">
          Risk Score: <span className="text-foreground">{score.toFixed(3)}</span>
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{ width: `${Math.max(2, score * 100)}%`, background: band.color }}
        />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[0.6rem] text-muted-foreground">
        <span>0.0 SAFE</span>
        <span>1.0 PHISHING</span>
      </div>
    </div>
  );
}

function Phishing() {
  const [url, setUrl] = useState("");
  const [history, setHistory] = useState<ScanUrlResponse[]>([]);

  const scan = useMutation({
    mutationFn: (u: string) => api.scanUrl(u),
    onSuccess: (res) => {
      setHistory((h) => [res, ...h].slice(0, 8));
      toast.success(res.is_phishing ? "Classified as phishing" : "Classified as legitimate");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const result = scan.data;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      toast.error("Enter a URL to analyze");
      return;
    }
    scan.mutate(url.trim());
  };

  return (
    <AppShell>
      <PageHeader
        title="AI Phishing Detection"
        subtitle="Random Forest classifier trained on lexical URL features — no live network lookups required"
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="panel p-6">
            <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Link2
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/login"
                  aria-label="URL to analyze"
                  className="pl-9 font-mono"
                />
              </div>
              <Button type="submit" disabled={scan.isPending}>
                {scan.isPending ? "Analyzing…" : "Analyze URL"}
              </Button>
            </form>

            <div className="mt-6">
              {scan.isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-3 w-full" />
                </div>
              ) : result ? (
                <div className="animate-in-soft space-y-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold",
                        result.is_phishing
                          ? "border-critical/40 bg-critical/10 text-critical"
                          : "border-safe/40 bg-safe/10 text-safe",
                      )}
                    >
                      {result.is_phishing ? (
                        <ShieldAlert className="size-4" />
                      ) : (
                        <ShieldCheck className="size-4" />
                      )}
                      {result.is_phishing ? "PHISHING" : "LEGITIMATE"}
                    </span>
                    <span className="break-all font-mono text-xs text-muted-foreground">
                      {result.url}
                    </span>
                  </div>
                  <RiskMeter score={result.risk_score} />
                  <p className="text-xs text-muted-foreground">
                    Classification and risk score are returned directly by the model endpoint. The
                    backend does not expose confidence intervals or feature explanations.
                  </p>
                </div>
              ) : (
                <EmptyState
                  icon={Fish}
                  title="No URL analyzed yet"
                  description="Submit a URL to run it through the trained phishing model."
                />
              )}
            </div>
          </section>
        </div>

        <section className="panel h-fit p-5">
          <h2 className="text-base font-semibold">Session Checks</h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Kept in this browser session only — the backend stores no scan history.
          </p>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No checks yet.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((h, i) => (
                <li
                  key={`${h.url}-${i}`}
                  className="animate-in-soft rounded-lg border border-border/60 bg-surface-2/40 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "font-mono text-[0.65rem] font-semibold uppercase",
                        riskBand(h.risk_score).cls,
                      )}
                    >
                      {h.is_phishing ? "phishing" : "legitimate"}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {h.risk_score.toFixed(3)}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{h.url}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
