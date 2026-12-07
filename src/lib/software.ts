// Software showcase helpers: pricing display, URLs and status labels.

import type { Software, SoftwarePlan } from "@/data/types";
import { tk } from "@/lib/format";

export const softwareUrl = (s: Pick<Software, "slug">) => `/software/${s.slug}`;

/** Page that shows a software's live demo (uploaded file first, then the built-in one). */
export const demoPath = (slug: string) => `/software/${slug}/demo`;

/** Where the "Live demo" buttons go: our viewer, or the external address if one was entered. */
export const demoHref = (s: Pick<Software, "slug" | "demoUrl">) => (/^https?:\/\//.test(s.demoUrl) ? s.demoUrl : demoPath(s.slug));

export function hasPrice(plan: SoftwarePlan): boolean {
  return typeof plan.price === "number" && plan.price > 0;
}

export function planPriceLabel(plan: SoftwarePlan, lang: "en" | "bn"): string {
  if (!hasPrice(plan)) return lang === "bn" ? "চুক্তি সাপেক্ষে" : "Contract for price";
  const per = plan.billing === "monthly" ? (lang === "bn" ? "/মাস" : "/month") : plan.billing === "yearly" ? (lang === "bn" ? "/বছর" : "/year") : "";
  return `${tk(plan.price!)}${per}`;
}

export const STATUS_LABEL: Record<Software["status"], { en: string; bn: string }> = {
  operational: { en: "In operation", bn: "চালু আছে" },
  ready: { en: "Ready to deploy", bn: "ডিপ্লয়ের জন্য প্রস্তুত" },
  development: { en: "In development", bn: "ডেভেলপমেন্টে" },
};

export function sortSoftware(list: Software[]): Software[] {
  return [...list].sort((a, b) => a.order - b.order);
}
