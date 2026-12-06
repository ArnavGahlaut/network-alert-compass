import { Globe, ShieldCheck, Network, Laptop } from "lucide-react";
import { cn } from "@/lib/utils";

const LAYERS = [
  { icon: Globe, title: "External Network", desc: "Untrusted inbound traffic" },
  { icon: ShieldCheck, title: "Security Layer", desc: "Rule-based IDS · phishing classifier" },
  { icon: Network, title: "Internal Network", desc: "Protected segment" },
  { icon: Laptop, title: "Devices", desc: "Endpoints behind the perimeter" },
];

export function NetworkTopology({ active }: { active: boolean }) {
  return (
    <section className="panel p-5">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-base font-semibold">Network Security Layers</h2>
        <span className="label-eyebrow">Conceptual</span>
      </div>
      <p className="mb-6 text-xs text-muted-foreground">
        Conceptual defense-in-depth view — the backend does not expose device topology.
      </p>
      <div className="space-y-1">
        {LAYERS.map((layer, i) => {
          const Icon = layer.icon;
          const isSecurity = i === 1;
          return (
            <div key={layer.title}>
              <div
                className={cn(
                  "flex items-center gap-4 rounded-xl border p-4 transition-colors",
                  isSecurity && active
                    ? "border-primary/40 bg-primary/8"
                    : "border-border/60 bg-surface-2/40",
                )}
              >
                <span
                  className={cn(
                    "grid size-10 place-items-center rounded-lg ring-1",
                    isSecurity
                      ? "bg-primary/12 text-primary ring-primary/30"
                      : "bg-surface-2/70 text-muted-foreground ring-border",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{layer.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{layer.desc}</p>
                </div>
                {isSecurity && (
                  <span
                    className={cn(
                      "ml-auto size-2 rounded-full",
                      active ? "bg-critical pulse-dot" : "bg-safe",
                    )}
                    title={active ? "Threats detected" : "No active threats"}
                  />
                )}
              </div>
              {i < LAYERS.length - 1 && (
                <div className="ml-9 h-5 w-px bg-gradient-to-b from-primary/50 to-border" />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
