// Theme context — light/dark mode + admin-chosen accent color.
// Admin sets default mode & accent in Site Settings; visitors can override
// the mode with the header toggle (persisted per browser).

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSettings } from "@/data/store";

type ThemeContextValue = { mode: "light" | "dark"; setMode: (m: "light" | "dark") => void; toggle: () => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_KEY = "dsb:theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const [mode, setMode] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" || saved === "light" ? saved : settings.theme.defaultMode;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    localStorage.setItem(THEME_KEY, mode);
  }, [mode]);

  useEffect(() => {
    document.documentElement.dataset.accent = settings.theme.accent;
  }, [settings.theme.accent]);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, setMode, toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")) }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
