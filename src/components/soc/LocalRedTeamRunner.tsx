import { useState } from "react";
import { Copy, Download, Terminal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { canUseLocalRunner, CONFIRMED_LAB_TARGET } from "@/lib/red-team-lab";

export function LocalRedTeamRunner({ target }: { target: string }) {
  const [platform, setPlatform] = useState<"windows" | "linux">("windows");
  const command =
    platform === "windows"
      ? `py -m pip install -r requirements.txt\npy run_lab.py --target ${CONFIRMED_LAB_TARGET} --mode scan --authorized`
      : `python3 -m venv .venv\n.venv/bin/python -m pip install -r requirements.txt\nsudo .venv/bin/python run_lab.py --target ${CONFIRMED_LAB_TARGET} --mode scan --authorized`;
  const allowed = canUseLocalRunner(target);

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(command);
      toast.success("Local scan command copied");
    } catch {
      toast.error("Could not copy. Select and copy the command instead.");
    }
  }

  return (
    <div className="min-w-0 space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-medium">
          <Terminal className="size-4" aria-hidden /> GitHub laptop runner
        </h3>
        <span className="text-xs text-muted-foreground">Web executor not connected</span>
      </div>
      <p className="text-xs text-muted-foreground">
        Authorized target: {CONFIRMED_LAB_TARGET} · Ports 20–100 · No flooding
      </p>
      {allowed ? (
        <Button asChild variant="outline" className="max-w-full">
          <a href="/downloads/sentinel-red-team-lab.zip" download>
            <Download aria-hidden /> Download laptop runner
          </a>
        </Button>
      ) : (
        <p className="text-xs text-destructive">
          This runner is scoped to {CONFIRMED_LAB_TARGET}. Save that target to enable the download.
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1" role="group" aria-label="Runner operating system">
          <Button
            size="sm"
            variant={platform === "windows" ? "secondary" : "ghost"}
            aria-pressed={platform === "windows"}
            onClick={() => setPlatform("windows")}
          >
            Windows
          </Button>
          <Button
            size="sm"
            variant={platform === "linux" ? "secondary" : "ghost"}
            aria-pressed={platform === "linux"}
            onClick={() => setPlatform("linux")}
          >
            Linux
          </Button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          title="Copy local scan command"
          aria-label="Copy local scan command"
          disabled={!allowed}
          onClick={() => void copyCommand()}
        >
          <Copy aria-hidden />
        </Button>
      </div>
      <pre className="max-w-full overflow-x-auto rounded-md bg-surface-2 p-3 text-xs leading-relaxed">
        <code>{command}</code>
      </pre>
      <p className="text-xs text-muted-foreground">
        Run on your other laptop from the extracted folder. Windows requires Npcap and an
        Administrator terminal. Linux requires raw-packet privileges.
      </p>
      <p className="text-xs text-muted-foreground">
        Actual results and UTC timestamps: red-team-result.json. Blue Team detection is not
        verified; check Threat Monitor with real capture running on the target. This does not call
        the demo /simulate endpoint.
      </p>
    </div>
  );
}
