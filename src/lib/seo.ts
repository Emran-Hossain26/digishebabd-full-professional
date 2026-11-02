// SEO helper — per-page title, description, Open Graph tags + JSON-LD (F26).

import { useEffect } from "react";
import { useSettings } from "@/data/store";

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

export function usePageMeta(title?: string, description?: string, image?: string) {
  const settings = useSettings();
  useEffect(() => {
    const siteName = settings.siteName;
    document.title = title ? `${title} — ${siteName}` : `${siteName} — ${settings.tagline}`;
    const desc = description ?? settings.seo.metaDescription;
    if (desc) setMeta("name", "description", desc);
    // Open Graph
    setMeta("property", "og:title", document.title);
    if (desc) setMeta("property", "og:description", desc);
    setMeta("property", "og:url", window.location.href);
    const ogImg = image ?? settings.seo.ogImage;
    if (ogImg) setMeta("property", "og:image", ogImg);
    // Google site verification (admin-configurable)
    if (settings.seo.verification) setMeta("name", "google-site-verification", settings.seo.verification);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, image, settings.siteName, settings.seo.metaDescription, settings.seo.ogImage, settings.seo.verification]);
}

/** Inject JSON-LD structured data (removed on unmount). */
export function useJsonLd(data: object | null) {
  useEffect(() => {
    if (!data) return;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.text = JSON.stringify(data);
    document.head.appendChild(el);
    return () => {
      el.remove();
    };
  }, [data]);
}
