// Currency display context (F31) — show ৳ (default) or converted USD.
// Payments are always charged in BDT; this is a display convenience.

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useSettings } from "@/data/store";

type CurContextValue = { inUsd: boolean; toggle: () => void; fmt: (n: number) => string };

const CurContext = createContext<CurContextValue | null>(null);
const CUR_KEY = "dsb:usd";

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const [inUsd, setInUsd] = useState(() => localStorage.getItem(CUR_KEY) === "1");

  const value = useMemo<CurContextValue>(() => {
    const rate = settings.currency.usdRate > 0 ? settings.currency.usdRate : 122;
    return {
      inUsd,
      toggle: () =>
        setInUsd((v) => {
          localStorage.setItem(CUR_KEY, v ? "0" : "1");
          return !v;
        }),
      fmt: (n: number) =>
        settings.currency.enabled && inUsd ? `$${(n / rate).toFixed(2)}` : `৳${Math.round(n).toLocaleString("en-US")}`,
    };
  }, [inUsd, settings.currency]);

  return <CurContext.Provider value={value}>{children}</CurContext.Provider>;
}

export function useFmt(): CurContextValue {
  const ctx = useContext(CurContext);
  if (!ctx) throw new Error("useFmt must be used inside <CurrencyProvider>");
  return ctx;
}
