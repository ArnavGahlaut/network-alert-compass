import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, FileText, Mic, MicOff, Send, Settings2, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVoice } from "@/lib/voice";
import {
  alertRecommendations,
  explainAlert,
  isAlertQuestion,
  isPreventionQuestion,
} from "@/lib/jarvis";
import type { Alert, IntrusionResponse } from "@/services/api";
import {
  DEFAULT_OLLAMA_MODEL,
  DEFAULT_OLLAMA_URL,
  OllamaError,
  buildSystemPrompt,
  chatWithOllama,
  collectModuleReports,
  getOllamaConfig,
  saveOllamaConfig,
  type ChatMessage,
  type ModuleReport,
} from "@/lib/ollama";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant | Sentinel AI" },
      {
        name: "description",
        content:
          "Local Ollama assistant that summarizes what the connected Sentinel AI modules report.",
      },
      { property: "og:title", content: "AI Assistant | Sentinel AI" },
      { property: "og:description", content: "Ask a local LLM about live Blue Team data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Assistant,
});

const URL_RE = /https?:\/\/[^\s]+/i;

function latestAlert(reports: ModuleReport[]): Alert | null {
  const blueTeam = reports.find((report) => report.module === "Blue Team");
  if (!blueTeam?.connected || !blueTeam.data || typeof blueTeam.data !== "object") return null;
  const data = blueTeam.data as Record<string, unknown>;
  const intrusion = data["/detect-intrusion"] as IntrusionResponse | undefined;
  return intrusion?.alerts?.at(-1) ?? null;
}

function ModuleStatus({ reports }: { reports: ModuleReport[] | null }) {
  const items = reports ?? [
    { module: "Blue Team", connected: false, note: "Not checked yet" },
    { module: "Red Team", connected: false, note: "No Red Team REST API exists yet." },
  ];
  return (
    <ul className="grid gap-2 sm:grid-cols-3" aria-label="Module connections">
      {items.map((r) => (
        <li key={r.module} className="panel p-3 text-xs">
          <div className="flex items-center gap-2 font-medium">
            <span
              className={`size-2 rounded-full ${r.connected ? "bg-safe" : "bg-muted-foreground"}`}
              aria-hidden
            />
            {r.module}
            <span className="ml-auto text-muted-foreground">
              {r.connected ? "Connected" : "Not connected"}
            </span>
          </div>
          <p className="mt-1 truncate text-muted-foreground" title={r.note}>
            {r.note}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Assistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [reports, setReports] = useState<ModuleReport[] | null>(null);
  const [showCfg, setShowCfg] = useState(false);
  const [url, setUrl] = useState(DEFAULT_OLLAMA_URL);
  const [model, setModel] = useState(DEFAULT_OLLAMA_MODEL);
  const endRef = useRef<HTMLDivElement>(null);
  const voice = useVoice((text, final) => {
    setInput(text);
    if (final) {
      const q = text.trim();
      if (q) {
        setInput("");
        void askRef.current(q);
      }
    }
  });
  const askRef = useRef<(q: string, d?: string) => Promise<void>>(async () => {});

  useEffect(() => {
    const cfg = getOllamaConfig();
    setUrl(cfg.url);
    setModel(cfg.model);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  async function ask(question: string, display?: string) {
    if (busy) return;
    setBusy(true);
    const history = messages.filter((m) => m.role !== "system");
    setMessages([
      ...history,
      { role: "user", content: display ?? question },
      { role: "assistant", content: "" },
    ]);
    try {
      const found = URL_RE.exec(question)?.[0];
      const fresh = await collectModuleReports(found);
      setReports(fresh);

      // Alert explanations and prevention advice bypass the LLM entirely so they
      // can only contain fields returned by the real Blue Team alert.
      if (isAlertQuestion(question) || isPreventionQuestion(question)) {
        const blueTeam = fresh.find((report) => report.module === "Blue Team");
        const current = latestAlert(fresh);
        const answer = !blueTeam?.connected
          ? `Blue Team is not connected. ${blueTeam?.note ?? "The Flask backend is unreachable."}`
          : !current
            ? "Blue Team returned no current alert to explain."
            : isPreventionQuestion(question)
              ? alertRecommendations(current)
              : explainAlert(current);
        setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: answer }]);
        if (voice.speakReplies) voice.speak(answer);
        return;
      }

      const connected = fresh.filter((r) => r.connected).map((r) => r.module);
      const header = `Modules included: ${connected.length ? connected.join(", ") : "none"}. Not connected: ${
        fresh
          .filter((r) => !r.connected)
          .map((r) => r.module)
          .join(", ") || "none"
      }.`;
      const prompt: ChatMessage[] = [
        { role: "system", content: buildSystemPrompt(fresh) },
        ...history,
        { role: "user", content: question },
      ];
      let finalText = "";
      await chatWithOllama(prompt, (text) => {
        finalText = text;
        setMessages((m) => [
          ...m.slice(0, -1),
          { role: "assistant", content: `${header}\n\n${text}` },
        ]);
      });
      if (voice.speakReplies && finalText) voice.speak(finalText);
    } catch (e) {
      const msg =
        e instanceof OllamaError || e instanceof Error ? e.message : "Something went wrong";
      setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: `⚠ ${msg}` }]);
    } finally {
      setBusy(false);
    }
  }

  askRef.current = ask;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput("");
    void ask(q);
  }

  return (
    <AppShell>
      <PageHeader
        title="AI Assistant"
        subtitle="Local Ollama model. It only summarizes what connected modules actually return."
        actions={
          <Button variant="outline" size="sm" onClick={() => setShowCfg((s) => !s)}>
            <Settings2 className="size-4" aria-hidden /> Ollama settings
          </Button>
        }
      />

      {showCfg && (
        <form
          className="panel mb-4 grid gap-4 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            saveOllamaConfig(url, model);
            toast.success("Ollama settings saved");
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="ollama-url">Ollama URL</Label>
            <Input id="ollama-url" value={url} onChange={(e) => setUrl(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ollama-model">Model</Label>
            <Input id="ollama-model" value={model} onChange={(e) => setModel(e.target.value)} />
          </div>
          <Button type="submit">Save</Button>
        </form>
      )}

      <div className="mb-4">
        <ModuleStatus reports={reports} />
      </div>

      <section className="panel flex h-[28rem] flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && (
            <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">
              <div>
                <Bot className="mx-auto mb-3 size-8" aria-hidden />
                <p>Ask about current alerts, or paste a URL to have Blue Team scan it.</p>
                <p className="mt-1">
                  Try “what’s the problem?” or “what can I do about this?” for real-data-only
                  answers.
                </p>
                <p className="mt-1 text-xs">
                  Needs Ollama running locally with <code>{model}</code> pulled and this site
                  allowed via <code>OLLAMA_ORIGINS</code>.
                </p>
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
                m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-surface-2/70"
              }`}
            >
              {m.content || (busy ? "Thinking…" : "")}
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <form onSubmit={submit} className="flex gap-2 border-t border-border/60 p-3">
          <Input
            aria-label="Message the assistant"
            placeholder="e.g. What alerts are active right now?"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          {voice.canListen && (
            <Button
              type="button"
              variant={voice.listening ? "default" : "outline"}
              disabled={busy}
              aria-pressed={voice.listening}
              aria-label={voice.listening ? "Stop listening" : "Speak your question"}
              onClick={() => (voice.listening ? voice.stopListening() : voice.startListening())}
            >
              {voice.listening ? (
                <MicOff className="size-4" aria-hidden />
              ) : (
                <Mic className="size-4" aria-hidden />
              )}
            </Button>
          )}
          {voice.canSpeak && (
            <Button
              type="button"
              variant={voice.speakReplies ? "default" : "outline"}
              aria-pressed={voice.speakReplies}
              aria-label={voice.speakReplies ? "Turn off spoken replies" : "Read replies aloud"}
              onClick={() => voice.setSpeakReplies(!voice.speakReplies)}
            >
              {voice.speakReplies ? (
                <Volume2 className="size-4" aria-hidden />
              ) : (
                <VolumeX className="size-4" aria-hidden />
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void ask(
                "Write a short report summarizing today's alerts from the connected modules. List which modules are included and which are not connected.",
                "Generate a report of today's alerts",
              )
            }
          >
            <FileText className="size-4" aria-hidden /> Report
          </Button>
          <Button type="submit" disabled={busy || !input.trim()}>
            <Send className="size-4" aria-hidden /> Send
          </Button>
        </form>
        {(voice.error || voice.listening) && (
          <p
            className="border-t border-border/60 px-4 py-2 text-xs text-muted-foreground"
            role="status"
          >
            {voice.error ?? "Listening… speak now."}
          </p>
        )}
      </section>
    </AppShell>
  );
}
