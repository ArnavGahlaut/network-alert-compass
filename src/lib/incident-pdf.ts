import { jsPDF } from "jspdf";
import type { IncidentReport } from "@/lib/jarvis";
import { threatLabel } from "@/lib/security";

const choiceLabel = (c: string) => (c === "acknowledged" ? "Acknowledged" : "Ignored");

/** Builds a PDF of saved incident reports from real alert data only. */
export function buildIncidentReportsPdf(reports: IncidentReport[]): Blob {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 48;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const bottom = doc.internal.pageSize.getHeight() - margin;
  let y = margin;

  const ensure = (h: number) => {
    if (y + h > bottom) {
      doc.addPage();
      y = margin;
    }
  };
  const text = (value: string, size = 10, bold = false, color: [number, number, number] = [30, 30, 30]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(value, width) as string[];
    for (const line of lines) {
      ensure(size + 4);
      doc.text(line, margin, y + size);
      y += size + 4;
    }
  };

  text("Sentinel AI — Incident Reports", 18, true);
  text(`Generated ${new Date().toISOString()} · ${reports.length} report(s)`, 9, false, [110, 110, 110]);
  y += 12;

  reports.forEach((report, i) => {
    const a = report.alert;
    ensure(80);
    doc.setDrawColor(200);
    doc.line(margin, y, margin + width, y);
    y += 10;
    text(`${i + 1}. ${threatLabel(a.type)} — ${a.severity.toUpperCase()}`, 13, true);
    text(`Alert ID: ${a.id}`);
    text(`Alert timestamp: ${a.timestamp}`);
    text(`Source IP: ${a.source_ip}`);
    if (a.destination_ip) text(`Destination IP: ${a.destination_ip}`);
    if (a.destination_port !== undefined) text(`Destination port: ${a.destination_port}`);
    text(`Detection: ${a.message}`);
    if (a.type === "port_scan" && a.detected_ports?.length) {
      text(
        `Detected ports: ${a.detected_ports
          .map((p) => `${p} (${a.port_services?.[String(p)] ?? "Unknown"})`)
          .join(", ")}`,
      );
    }
    y += 4;
    text(`Response taken: ${choiceLabel(report.choice)} (manual)`, 10, true);
    text(`Decision saved: ${report.resolvedAt}`);
    text("Action history:", 10, true);
    report.history.forEach((h) => text(`  • ${h.at} — ${choiceLabel(h.choice)}`));
    text("Backend recommendations:", 10, true);
    if (a.recommendations?.length) a.recommendations.forEach((r) => text(`  • ${r}`));
    else text("  None returned by the backend.", 10, false, [110, 110, 110]);
    y += 14;
  });

  return doc.output("blob");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
