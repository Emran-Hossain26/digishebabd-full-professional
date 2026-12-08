// Software catalogue: search, category filter and cards.

import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/site/bits";
import { SoftwareCard } from "@/components/site/software-card";
import { useData } from "@/data/store";
import { useBi } from "@/lib/bi";
import { absoluteUrl, breadcrumbLd, useJsonLd, usePageMeta } from "@/lib/seo";
import { softwareUrl, sortSoftware } from "@/lib/software";
import { softwareCategoryUrl } from "@/lib/slug";
import { cn } from "@/lib/utils";

export function SoftwarePage() {
  const { tr, lang } = useBi();
  const all = useData("software");
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const cat = params.get("cat") ?? "";

  const published = useMemo(() => sortSoftware(all.filter((s) => s.published)), [all]);
  const categories = useMemo(() => {
    const seen = new Map<string, { en: string; bn: string }>();
    for (const s of published) if (!seen.has(s.category.en)) seen.set(s.category.en, s.category);
    return [...seen.values()];
  }, [published]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return published.filter((s) => {
      if (cat && s.category.en !== cat) return false;
      if (!term) return true;
      const hay = [s.name.en, s.name.bn, s.tagline.en, s.tagline.bn, s.category.en, ...s.modules.map((m) => m.name.en + " " + m.name.bn)].join(" ").toLowerCase();
      return hay.includes(term);
    });
  }, [published, q, cat]);

  usePageMeta(
    "Business software for Bangladeshi organisations",
    "HRMS, office intranet, canteen, IT asset management, newspaper circulation ERP and e-paper software. Bangla and English, live demos, installed or hosted.",
    undefined,
    { path: "/software" },
  );
  useJsonLd(
    useMemo(
      () => [
        breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Software", path: "/software" },
        ]),
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Business software",
          itemListElement: published.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name.en, url: absoluteUrl(softwareUrl(s)) })),
        },
      ],
      [published],
    ),
  );

  const setCat = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set("cat", value);
    else next.delete("cat");
    setParams(next, { replace: true });
  };

  return (
    <div>
      <section className="hero-glow">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <nav aria-label="Breadcrumb" className="text-xs text-deep-muted">
            <Link to="/" className="hover:text-deep-foreground">{tr("Home", "হোম")}</Link> <span aria-hidden="true">/</span>{" "}
            <span className="text-deep-foreground">{tr("Software", "সফটওয়্যার")}</span>
          </nav>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-deep-foreground sm:text-4xl">
            {tr("Business software for Bangladeshi organisations", "বাংলাদেশি প্রতিষ্ঠানের জন্য বিজনেস সফটওয়্যার")}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-deep-muted">
            {tr(
              "Each product runs in a live organisation. Open its demo, read what every module does and why it matters, then ask for a quote.",
              "প্রতিটি পণ্য কোনো না কোনো প্রতিষ্ঠানে চালু আছে। ডেমো খুলুন, প্রতিটি মডিউল কী করে ও কেন গুরুত্বপূর্ণ তা পড়ুন, তারপর কোটেশন চান।",
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="sw-search" className="sr-only">{tr("Search software", "সফটওয়্যার খুঁজুন")}</label>
            <Input id="sw-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Search software or module", "সফটওয়্যার বা মডিউল খুঁজুন")} className="pl-9" />
          </div>
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={tr("Filter by category", "ক্যাটাগরি অনুযায়ী ফিল্টার")}>
            {[{ en: "", bn: "" }, ...categories].map((c) => (
              <button
                key={c.en || "all"}
                type="button"
                aria-pressed={cat === c.en}
                onClick={() => setCat(c.en)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition",
                  cat === c.en ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50",
                )}
              >
                {c.en ? (lang === "bn" ? c.bn : c.en) : tr("All", "সব")}
              </button>
            ))}
          </div>
        </div>

        {cat && (
          <p className="mt-4 text-sm">
            <Link to={softwareCategoryUrl(cat)} className="font-semibold text-primary hover:underline">{tr("Open the full category page", "পুরো ক্যাটাগরি পেজ দেখুন")}</Link>
          </p>
        )}

        {list.length === 0 ? (
          <EmptyState
            className="mt-8"
            title={tr("No software matches your search", "আপনার খোঁজে কোনো সফটওয়্যার মেলেনি")}
            text={tr("Try a different word, or tell us what you need and we will advise.", "অন্য শব্দে খুঁজুন, অথবা কী দরকার জানান, আমরা পরামর্শ দেব।")}
            actionLabel={tr("Talk to us", "যোগাযোগ করুন")}
            actionTo="/demo"
          />
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => (
              <SoftwareCard key={s.id} software={s} />
            ))}
          </div>
        )}

        <aside className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
          <div>
            <h2 className="font-extrabold">{tr("Need something that is not listed?", "তালিকায় নেই এমন কিছু দরকার?")}</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              {tr("We also build custom software and adapt these products to your workflow.", "আমরা কাস্টম সফটওয়্যারও বানাই এবং এই পণ্যগুলো আপনার কাজের ধরনে মানিয়ে দিই।")}
            </p>
          </div>
          <Button asChild>
            <Link to="/demo">{tr("Request a quote", "কোটেশন চান")}</Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
