import { api, type IntrusionResponse } from "@/services/api";

/** Local Ollama connection settings — free, offline, no API key. */
export const DEFAULT_OLLAMA_URL = "http://localhost:11434";
export const DEFAULT_OLLAMA_MODEL = "llama3.2:3b";
const URL_KEY = "sentinel.ollamaUrl";
const MODEL_KEY = "sentinel.ollamaModel";

export function getOllamaConfig() {
  try {
    return {
      url: window.localStorage.getItem(URL_KEY) || DEFAULT_OLLAMA_URL,
      model: window.localStorage.getItem(MODEL_KEY) || DEFAULT_OLLAMA_MODEL,
    };
  } catch {
    return { url: DEFAULT_OLLAMA_URL, model: DEFAULT_OLLAMA_MODEL };
  }
}

export function saveOllamaConfig(url: string, model: string) {
  try {
    window.localStorage.setItem(URL_KEY, url.trim().replace(/\/+$/, "") || DEFAULT_OLLAMA_URL);
    window.localStorage.setItem(MODEL_KEY, model.trim() || DEFAULT_OLLAMA_MODEL);
  } catch {
    /* storage unavailable */
  }
}

export type ModuleName = "Blue Team" | "Red Team" | "Attendance";

export interface ModuleReport {
  module: ModuleName;
  connected: boolean;
  /** Real JSON returned by the module's REST API, only when connected. */
  data?: unknown;
  note: string;
}

/**
 * Collects live data from every module. Only Blue Team exposes a REST API today;
 * Red Team and Attendance are reported as "not connected" — never faked.
 */
export async function collectModuleReports(scanUrl?: string): Promise<ModuleReport[]> {
  const reports: ModuleReport[] = [];

  try {
    const intrusion: IntrusionResponse = await api.detectIntrusion();
    const data: Record<string, unknown> = { "/detect-intrusion": intrusion };
    if (scanUrl) {
      try {
        data["/scan-url"] = await api.scanUrl(scanUrl);
      } catch (e) {
        data["/scan-url"] = { error: e instanceof Error ? e.message : "scan failed" };
      }
    }
    reports.push({ module: "Blue Team", connected: true, data, note: "Reached Flask API" });
  } catch (e) {
    reports.push({
      module: "Blue Team",
      connected: false,
      note: e instanceof Error ? e.message : "Blue Team API unreachable",
    });
  }

  reports.push({ module: "Red Team", connected: false, note: "Execution evidence is available in the separately authorized Red Team Lab. No lab token is shared with the assistant." });
  reports.push({
    module: "Attendance",
    connected: false,
    note: "Attendance has no REST API yet (separate Streamlit + Supabase app).",
  });
  return reports;
}

export function buildSystemPrompt(reports: ModuleReport[]): string {
  const connected = reports.filter((r) => r.connected).map((r) => r.module);
  const missing = reports.filter((r) => !r.connected);
  return [
    "You are the Sentinel AI master-control assistant for a school cybersecurity project.",
    "Answer ONLY from the module data below. Never invent alerts, IPs, numbers or modules.",
    "If a module is listed as NOT CONNECTED, say so plainly and do not guess what it would report.",
    "Be concise and use plain language.",
    "",
    `CONNECTED MODULES: ${connected.length ? connected.join(", ") : "none"}`,
    ...missing.map((r) => `NOT CONNECTED: ${r.module} — ${r.note}`),
    "",
    "LIVE DATA (JSON fetched just now):",
    JSON.stringify(
      reports.filter((r) => r.connected).map((r) => ({ module: r.module, data: r.data })),
    ).slice(0, 12000),
  ].join("\n");
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export class OllamaError extends Error {}

/** Streams a reply from Ollama's /api/chat, calling onToken with the text so far. */
export async function chatWithOllama(
  messages: ChatMessage[],
  onToken: (textSoFar: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const { url, model } = getOllamaConfig();
  let res: Response;
  try {
    res = await fetch(`${url}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, stream: true }),
      ...(signal ? { signal } : {}),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new OllamaError(
      `Cannot reach Ollama at ${url}. Start it ("ollama serve") and allow this site with OLLAMA_ORIGINS.`,
    );
  }
  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    throw new OllamaError(
      res.status === 404
        ? `Model "${model}" is not installed. Run: ollama pull ${model}`
        : `Ollama returned ${res.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
    );
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const chunk = JSON.parse(line) as { message?: { content?: string } };
        text += chunk.message?.content ?? "";
        onToken(text);
      } catch {
        /* partial line */
      }
    }
  }
  return text;
}
