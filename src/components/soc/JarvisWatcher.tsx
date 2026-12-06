import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { intrusionQuery } from "@/services/queries";
import { useRole } from "@/lib/role";
import { alertAnnouncement, findNewAlerts, getAlertVoiceEnabled } from "@/lib/jarvis";

function ActiveJarvisWatcher() {
  const navigate = useNavigate();
  const { data } = useQuery(intrusionQuery());
  const seenRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!data) return;
    const currentIds = new Set(data.alerts.map((alert) => alert.id));
    if (seenRef.current === null) {
      // Existing alerts are the baseline, not a backlog to announce on sign-in.
      seenRef.current = currentIds;
      return;
    }

    const newAlerts = findNewAlerts(seenRef.current, data.alerts);
    seenRef.current = currentIds;
    const alert = newAlerts.at(-1);
    if (!alert) return;

    const announcement = alertAnnouncement(alert);
    void navigate({ to: "/blue-team/threats", search: { alert: alert.id } });
    toast.warning(announcement, { duration: 10000 });
    if (getAlertVoiceEnabled() && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(announcement));
    }
  }, [data, navigate]);

  return null;
}

/** Runs for the whole Cyber/Admin session so navigation does not reset alert history. */
export function JarvisWatcher() {
  const role = useRole();
  return role === "cyber" ? <ActiveJarvisWatcher /> : null;
}
