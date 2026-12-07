// Services helpers: URLs, ordering and the price label.

import type { Service } from "@/data/types";
import { tk } from "@/lib/format";

export const serviceUrl = (s: Pick<Service, "slug">) => `/services/${s.slug}`;

export const sortServices = (list: Service[]): Service[] => [...list].sort((a, b) => a.order - b.order);

export const hasServicePrice = (s: Pick<Service, "startingPrice">): boolean => typeof s.startingPrice === "number" && s.startingPrice > 0;

export function servicePriceLabel(s: Pick<Service, "startingPrice">, lang: "en" | "bn"): string {
  if (!hasServicePrice(s)) return lang === "bn" ? "চুক্তি সাপেক্ষে মূল্য" : "Contract for price";
  return `${lang === "bn" ? "শুরু " : "From "}${tk(s.startingPrice!)}`;
}

/** Group services by their English group name, keeping first-seen order. */
export function groupServices(list: Service[]): { group: Service["group"]; items: Service[] }[] {
  const map = new Map<string, { group: Service["group"]; items: Service[] }>();
  for (const s of list) {
    const g = map.get(s.group.en) ?? { group: s.group, items: [] };
    g.items.push(s);
    map.set(s.group.en, g);
  }
  return [...map.values()];
}
