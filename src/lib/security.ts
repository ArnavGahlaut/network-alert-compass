import type { Alert } from "@/services/api";

export const SEVERITY_ORDER = ["critical", "high", "medium", "low"] as const;
export type SeverityLevel = (typeof SEVERITY_ORDER)[number];

export type SeverityStyle = { text: string; bg: string; border: string; dot: string };
export const severityStyles: Record<string, SeverityStyle> = {
  critical: { text: "text-critical", bg: "bg-critical/10", border: "border-critical/40", dot: "bg-critical" },
  high: { text: "text-high", bg: "bg-high/10", border: "border-high/40", dot: "bg-high" },
  medium: { text: "text-medium", bg: "bg-medium/10", border: "border-medium/40", dot: "bg-medium" },
  low: { text: "text-safe", bg: "bg-safe/10", border: "border-safe/40", dot: "bg-safe" },
  none: { text: "text-safe", bg: "bg-safe/10", border: "border-safe/40", dot: "bg-safe" },
};

export const THREAT_LABELS: Record<string, string> = {
  port_scan: "Port Scan",
  syn_flood: "SYN Flood",
  risky_port: "Risky Port Access",
};

export function threatLabel(type: string) {
  return THREAT_LABELS[type] ?? type.replace(/_/g, " ");
}

/** Mitigation guidance derived from the detection rules in traffic_monitor.py. */
export const MITIGATIONS: Record<string, string> = {
  port_scan:
    "Rate-limit or block the source IP at the perimeter firewall, close unused listening ports, and review recon activity in the same window.",
  syn_flood:
    "Enable SYN cookies, apply per-IP connection rate limits, and blackhole/scrub the source until the burst subsides.",
  risky_port:
    "Disable the insecure service (FTP/Telnet/RDP) or restrict it to VPN-only access and migrate to SFTP/SSH with MFA.",
};

/** Plain-language explanation of why each threat type matters */
export const WHY_IT_MATTERS: Record<string, string> = {
  port_scan:
    "Port scanning is typically the first step in a cyber attack. Attackers probe your network to discover open ports and services, mapping your infrastructure before launching targeted exploits. This reconnaissance activity indicates someone is actively investigating your defenses.",
  syn_flood:
    "SYN flood attacks overwhelm your server by creating massive numbers of half-open TCP connections, exhausting system resources and making services unavailable to legitimate users. This is a Denial-of-Service (DoS) attack that can take down critical infrastructure within seconds.",
  risky_port:
    "Access to insecure legacy protocols like FTP, Telnet, and unencrypted RDP exposes your network to credential theft and man-in-the-middle attacks. These services transmit data in cleartext, allowing attackers to intercept passwords and sensitive information.",
};

export function whyItMatters(type: string): string {
  return (
    WHY_IT_MATTERS[type] ??
    "This detection indicates suspicious network activity that deviates from normal baseline behavior and requires investigation to determine if it represents a genuine security threat."
  );
}

export function countBySeverity(alerts: Alert[]) {
  return alerts.reduce<Record<string, number>>((acc, a) => {
    acc[a.severity] = (acc[a.severity] ?? 0) + 1;
    return acc;
  }, {});
}

/**
 * Deterministic score computed only from the real alerts returned by
 * /detect-intrusion. Returns null when the backend is unreachable.
 */
export function computeSecurityScore(alerts: Alert[] | undefined): number | null {
  if (!alerts) return null;
  const counts = countBySeverity(alerts);
  const penalty = (counts['critical'] ?? 0) * 12 + (counts['high'] ?? 0) * 6 + (counts['medium'] ?? 0) * 2;
  return Math.max(0, Math.min(100, 100 - penalty));
}

export function parseAlertTime(ts: string) {
  const d = new Date(ts.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
}
