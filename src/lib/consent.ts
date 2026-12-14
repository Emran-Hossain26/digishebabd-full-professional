// Cookie consent: "all" lets optional third-party tools (live chat) load; "essential" keeps them off.
import { useSyncExternalStore } from "react";

export type Consent = "all" | "essential" | null;
const KEY = "dsb:consent";
const listeners = new Set<() => void>();

export const getConsent = (): Consent => {
  const v = localStorage.getItem(KEY);
  return v === "all" || v === "essential" ? v : null;
};

export function setConsent(v: "all" | "essential") {
  localStorage.setItem(KEY, v);
  listeners.forEach((l) => l());
}

export function useConsent(): Consent {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getConsent,
    () => null,
  );
}
