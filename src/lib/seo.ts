// SEO helpers: per-page title, description, canonical, Open Graph, Twitter card,
// robots and JSON-LD. The same tags are written into the static HTML at build
// time by scripts/prerender.mjs so crawlers and link previews see them without
// running JavaScript.

import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSettings } from "@/data/store";

/** Public origin used for canonical URLs. Set VITE_SITE_URL in production. */
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? "").replace(/\/$/, "");

export function absoluteUrl(path: string): string {
  const origin = SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

/** File name of a page's generated share image (built by scripts/prerender.mjs). */
export const ogName = (p: string) => (p === "/" ? "home" : p.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase());

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function removeMeta(attr: "name" | "property", key: string) {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

type MetaOptions = { noindex?: boolean; type?: "website" | "article"; path?: string };

export function usePageMeta(title?: string, description?: string, image?: string, options: MetaOptions = {}) {
  const settings = useSettings();
  const { pathname } = useLocation();
  const path = options.path ?? pathname;
  useEffect(() => {
    const siteName = settings.siteName;
    const full = title ? `${title} | ${siteName}` : `${siteName} | ${settings.tagline}`;
    document.title = full;
    const desc = description ?? settings.seo.metaDescription;
    if (desc) setMeta("name", "description", desc);

    const url = absoluteUrl(path);
    setCanonical(url);
    setMeta("property", "og:type", options.type ?? "website");
    setMeta("property", "og:site_name", siteName);
    setMeta("property", "og:title", full);
    if (desc) setMeta("property", "og:description", desc);
    setMeta("property", "og:url", url);
    const ogImg = image ?? (options.noindex ? settings.seo.ogImage || "/og-image.png" : `/og/${ogName(path)}.png`);
    if (ogImg) {
      setMeta("property", "og:image", ogImg.startsWith("http") ? ogImg : absoluteUrl(ogImg));
      setMeta("name", "twitter:card", "summary_large_image");
    } else {
      removeMeta("property", "og:image");
      setMeta("name", "twitter:card", "summary");
    }
    setMeta("name", "twitter:title", full);
    if (desc) setMeta("name", "twitter:description", desc);

    setMeta("name", "robots", options.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large");
    if (settings.seo.verification) setMeta("name", "google-site-verification", settings.seo.verification);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, image, path, options.noindex, options.type, settings.siteName, settings.tagline, settings.seo.metaDescription, settings.seo.ogImage, settings.seo.verification]);
}

/** Inject JSON-LD structured data (removed on unmount). */
export function useJsonLd(data: object | object[] | null) {
  const json = data ? JSON.stringify(data) : "";
  useEffect(() => {
    if (!json) return;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.text = json;
    document.head.appendChild(el);
    return () => {
      el.remove();
    };
  }, [json]);
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}
