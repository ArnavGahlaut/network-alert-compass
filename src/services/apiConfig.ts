export const DEFAULT_API_BASE_URL = "http://127.0.0.1:5001";
const STORAGE_KEY = "sentinel.apiBaseUrl";

const listeners = new Set<(url: string) => void>();

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") return DEFAULT_API_BASE_URL;
  try {
    return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_API_BASE_URL;
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

export function setApiBaseUrl(url: string) {
  const clean = url.trim().replace(/\/+$/, "") || DEFAULT_API_BASE_URL;
  try {
    window.localStorage.setItem(STORAGE_KEY, clean);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l(clean));
}

export function resetApiBaseUrl() {
  setApiBaseUrl(DEFAULT_API_BASE_URL);
}

export function subscribeApiBaseUrl(cb: (url: string) => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
