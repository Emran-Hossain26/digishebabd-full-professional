// Site-wide search over software, services, shop products, blog posts and info pages.
// Matches English and Bangla text. Every word of the query must appear somewhere in an item.

import type { BlogPost, PageContent, Product, Service, Software } from "@/data/types";
import { softwareUrl } from "@/lib/software";
import { serviceUrl } from "@/lib/services";

export type SearchGroup = "software" | "services" | "products" | "blog" | "pages";
export type SearchHit = { id: string; group: SearchGroup; title: string; sub: string; to: string; score: number };

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

type Doc = { id: string; group: SearchGroup; title: string; sub: string; to: string; names: string[]; rest: string[] };

export function buildDocs(src: { software: Software[]; services: Service[]; products: Product[]; posts: BlogPost[]; pages: PageContent[]; bn: boolean }): Doc[] {
  const docs: Doc[] = [];
  for (const s of src.software) {
    if (!s.published) continue;
    docs.push({
      id: `sw:${s.id}`, group: "software", to: softwareUrl(s),
      title: src.bn ? s.name.bn || s.name.en : s.name.en,
      sub: src.bn ? s.tagline.bn || s.tagline.en : s.tagline.en,
      names: [s.name.en, s.name.bn],
      rest: [s.category.en, s.category.bn, s.tagline.en, s.tagline.bn, s.summary.en, ...s.modules.flatMap((m) => [m.name.en, m.name.bn])],
    });
  }
  for (const s of src.services) {
    if (!s.published) continue;
    docs.push({
      id: `sv:${s.id}`, group: "services", to: serviceUrl(s),
      title: src.bn ? s.name.bn || s.name.en : s.name.en,
      sub: src.bn ? s.group.bn || s.group.en : s.group.en,
      names: [s.name.en, s.name.bn],
      rest: [s.group.en, s.group.bn, s.tagline.en, s.tagline.bn, s.summary.en, ...s.includes.map((i) => i.en)],
    });
  }
  for (const p of src.products) {
    docs.push({
      id: `pr:${p.id}`, group: "products", to: `/product/${p.id}`,
      title: src.bn ? p.nameBn || p.name : p.name,
      sub: `${p.brand} · ${p.category}`,
      names: [p.name, p.nameBn ?? "", p.brand],
      rest: [p.category, p.short, p.shortBn ?? "", p.description],
    });
  }
  for (const b of src.posts) {
    if (!b.published) continue;
    docs.push({ id: `bl:${b.id}`, group: "blog", to: `/blog/${b.slug}`, title: b.title, sub: b.excerpt, names: [b.title], rest: [b.excerpt, ...b.tags, b.content] });
  }
  for (const p of src.pages) {
    docs.push({ id: `pg:${p.id}`, group: "pages", to: `/page/${p.slug}`, title: p.title, sub: "", names: [p.title], rest: [p.content] });
  }
  return docs;
}

export function searchDocs(docs: Doc[], query: string, perGroup = 5): SearchHit[] {
  const tokens = norm(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return [];
  const full = norm(query);
  const out: SearchHit[] = [];
  for (const d of docs) {
    const names = d.names.map(norm);
    const rest = d.rest.map(norm);
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      if (names.some((n) => n.split(/[\s\-_/]+/).some((w) => w.startsWith(t)))) score += 40;
      else if (names.some((n) => n.includes(t))) score += 25;
      else if (rest.some((r) => r.split(/[^\p{L}\p{N}]+/u).some((w) => w.startsWith(t)))) score += 8;
      else {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (names.some((n) => n === full)) score += 100;
    else if (names.some((n) => n.startsWith(full))) score += 50;
    out.push({ id: d.id, group: d.group, title: d.title, sub: d.sub, to: d.to, score });
  }
  out.sort((a, b) => b.score - a.score);
  const counts: Record<string, number> = {};
  return out.filter((h) => (counts[h.group] = (counts[h.group] ?? 0) + 1) <= perGroup);
}
