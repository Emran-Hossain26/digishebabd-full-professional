// Language context (F5) — Bangla/English UI toggle, persisted per browser.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSettings } from "@/data/store";
import { translate, type Lang } from "@/lib/i18n";

type LangContextValue = { lang: Lang; setLang: (l: Lang) => void; t: (text: string) => string };

const LangContext = createContext<LangContextValue | null>(null);
const LANG_KEY = "dsb:lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === "bn" || saved === "en" ? saved : settings.defaultLanguage;
  });

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang === "bn" ? "bn" : "en";
  }, [lang]);

  const value = useMemo<LangContextValue>(
    () => ({ lang, setLang, t: (text: string) => translate(text, lang) }),
    [lang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useT(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useT must be used inside <LangProvider>");
  return ctx;
}
