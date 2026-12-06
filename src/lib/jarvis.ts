import type { Alert } from "@/services/api";
import { threatLabel } from "@/lib/security";

export type IncidentChoice = "acknowledged" | "ignored";

export interface IncidentAction {
  choice: IncidentChoice;
  at: string;
}

export interface IncidentReport {
  alert: Alert;
  choice: IncidentChoice;
  resolvedAt: string;
  /** Every manual action taken on this alert, oldest first. */
  history: IncidentAction[];
}

export type TriageStatus = "all" | "open" | IncidentChoice;

/** Map alert ID → latest manual choice, for triage filters. */
export function incidentStatusMap(reports: IncidentReport[]): Map<string, IncidentChoice> {
  return new Map(reports.map((r) => [r.alert.id, r.choice]));
}

export function matchesTriageStatus(
  alertId: string,
  status: TriageStatus,
  statuses: ReadonlyMap<string, IncidentChoice>,
): boolean {
  if (status === "all") return true;
  const choice = statuses.get(alertId);
  return status === "open" ? !choice : choice === status;
}

const REPORTS_KEY = "sentinel.incidentReports";
const ALERT_VOICE_KEY = "sentinel.alertVoice";

/** Only IDs absent from the previous snapshot are new; updates to an ID are ignored. */
export function findNewAlerts(previousIds: ReadonlySet<string>, alerts: Alert[]): Alert[] {
  return alerts.filter((alert) => !previousIds.has(alert.id));
}

export function alertAnnouncement(alert: Alert): string {
  return `Sir, a ${alert.severity} ${threatLabel(alert.type)} has been detected. Opening your cyber project dashboard.`;
}

/** Plain-language detail assembled exclusively from fields returned by Flask. */
export function explainAlert(alert: Alert): string {
  const parts = [`${threatLabel(alert.type)} alert from ${alert.source_ip}.`, alert.message];
  if (alert.type === "port_scan" && alert.detected_ports?.length) {
    parts.push(
      `${alert.detected_ports.length} ports were detected: ${alert.detected_ports.join(", ")}.`,
    );
  }
  if (alert.destination_ip) parts.push(`Destination IP: ${alert.destination_ip}.`);
  if (alert.destination_port !== undefined)
    parts.push(`Destination port: ${alert.destination_port}.`);
  return parts.join(" ");
}

export function alertRecommendations(alert: Alert): string {
  if (!alert.recommendations?.length) {
    return "The backend did not return recommendations for this alert. No preventive advice is available from the real alert data.";
  }
  return `The backend recommends: ${alert.recommendations.join(" ")}`;
}

export function isAlertQuestion(question: string): boolean {
  const q = question.toLowerCase();
  return /what(?:'s| is)? (?:the )?(?:problem|happening|wrong)|explain (?:this|the) alert|what happened/.test(
    q,
  );
}

export function isPreventionQuestion(question: string): boolean {
  const q = question.toLowerCase();
  return /what can i do|how do i prevent|how can i prevent|prevention|recommend(?:ation|ed actions)?|mitigat/.test(
    q,
  );
}

let reportsRaw: string | null | undefined;
let reportsCache: IncidentReport[] = [];

export function readIncidentReports(): IncidentReport[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(REPORTS_KEY);
  } catch {
    raw = null;
  }
  // useSyncExternalStore requires a stable snapshot when storage has not changed.
  if (raw === reportsRaw) return reportsCache;
  reportsRaw = raw;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    reportsCache = Array.isArray(parsed)
      ? parsed.filter(isIncidentReport).map((r) => ({
          ...r,
          history: Array.isArray(r.history) ? r.history : [{ choice: r.choice, at: r.resolvedAt }],
        }))
      : [];
  } catch {
    reportsCache = [];
  }
  return reportsCache;
}

function isIncidentReport(value: unknown): value is IncidentReport {
  if (!value || typeof value !== "object") return false;
  const report = value as Partial<IncidentReport>;
  return (
    (report.choice === "acknowledged" || report.choice === "ignored") &&
    typeof report.resolvedAt === "string" &&
    !!report.alert &&
    typeof report.alert.id === "string" &&
    typeof report.alert.type === "string" &&
    typeof report.alert.severity === "string" &&
    typeof report.alert.timestamp === "string" &&
    typeof report.alert.source_ip === "string"
  );
}

/** One report per alert ID; a later manual choice replaces the earlier choice. */
export function recordIncidentReport(alert: Alert, choice: IncidentChoice): IncidentReport {
  const at = new Date().toISOString();
  const existing = readIncidentReports();
  const previous = existing.find((item) => item.alert.id === alert.id);
  const report: IncidentReport = {
    alert,
    choice,
    resolvedAt: at,
    history: [...(previous?.history ?? []), { choice, at }],
  };
  const next = [report, ...existing.filter((item) => item.alert.id !== alert.id)];
  window.localStorage.setItem(REPORTS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("sentinel:incident-reports"));
  return report;
}

export function clearIncidentReports(): void {
  window.localStorage.removeItem(REPORTS_KEY);
  window.dispatchEvent(new Event("sentinel:incident-reports"));
}

export function getAlertVoiceEnabled(): boolean {
  try {
    return window.localStorage.getItem(ALERT_VOICE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setAlertVoiceEnabled(enabled: boolean): void {
  window.localStorage.setItem(ALERT_VOICE_KEY, enabled ? "1" : "0");
  if (!enabled && "speechSynthesis" in window) window.speechSynthesis.cancel();
  window.dispatchEvent(new Event("sentinel:alert-voice"));
}

export function subscribeAlertVoice(callback: () => void): () => void {
  window.addEventListener("sentinel:alert-voice", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("sentinel:alert-voice", callback);
    window.removeEventListener("storage", callback);
  };
}
