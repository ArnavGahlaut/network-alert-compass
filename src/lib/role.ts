import { useSyncExternalStore } from "react";

export type Role = "teacher" | "student" | "cyber";

export const ROLE_LABELS: Record<Role, string> = {
  teacher: "Teacher",
  student: "Student",
  cyber: "Cyber / Admin",
};

const STORAGE_KEY = "sentinel.role";
const listeners = new Set<() => void>();

function isRole(v: string | null): v is Role {
  return v === "teacher" || v === "student" || v === "cyber";
}

function read(): Role | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    // Profile picker is paused for now: default to Cyber / Admin.
    return isRole(v) ? v : "cyber";
  } catch {
    return "cyber";
  }
}

export function setRole(role: Role | null) {
  try {
    if (role) window.localStorage.setItem(STORAGE_KEY, role);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** undefined while hydrating (server render), null when no profile was picked. */
export function useRole(): Role | null | undefined {
  return useSyncExternalStore<Role | null | undefined>(subscribe, read, () => undefined);
}

export function homeFor(role: Role): "/overview" | "/attendance" {
  return role === "cyber" ? "/overview" : "/attendance";
}
