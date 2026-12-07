// Bilingual helpers. Software content stores {en, bn}; static UI strings use tr(en, bn).

import { useT } from "@/context/lang";
import type { Bi } from "@/data/types";

export function pick(b: Bi | undefined, lang: "en" | "bn"): string {
  if (!b) return "";
  return lang === "bn" ? b.bn || b.en : b.en || b.bn;
}

export function useBi() {
  const { lang } = useT();
  return {
    lang,
    pick: (b: Bi | undefined) => pick(b, lang),
    tr: (en: string, bn: string) => (lang === "bn" ? bn : en),
  };
}

/** Digits in Bangla script when the UI is Bangla. */
export function bnDigits(value: string | number, lang: "en" | "bn"): string {
  const s = String(value);
  if (lang === "en") return s;
  const map = "০১২৩৪৫৬৭৮৯";
  return s.replace(/\d/g, (d) => map[Number(d)] ?? d);
}
