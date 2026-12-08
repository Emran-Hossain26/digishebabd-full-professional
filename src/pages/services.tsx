// Services: search, group filter and cards grouped by area.

import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/site/bits";
import { ServiceCard } from "@/components/site/service-card";
import { useData } from "@/data/store";
import { useBi } from "@/lib/bi";
import { absoluteUrl, breadcrumbLd, useJsonLd, usePageMeta } from "@/lib/seo";
import { groupServices, serviceUrl, sortServices } from "@/lib/services";
import { serviceCategoryUrl } from "@/lib/slug";
import { cn } from "@/lib/utils";

export function ServicesPage() {
  const { tr, pick, lang } = useBi();
  const all = useData("services");
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const grp = params.get("group") ?? "";

  const published = useMemo(() => sortServices(all.filter((s) => s.published)), [all]);
  const groups = useMemo(() => groupServices(published).map((g) => g.group), [published]);
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return published.filter((s) => {
      if (grp && s.group.en !== grp) return false;
      if (!term) return true;
      return [s.name.en, s.name.bn, s.tagline.en, s.tagline.bn, s.group.en, ...s.includes.map((i) => i.en)].join(" ").toLowerCase().includes(term);
    });
  }, [published, q, grp]);
  const grouped = useMemo(() => groupServices(list), [list]);

  usePageMeta(
    "IT services in Bangladesh: support, networks, web and marketing",
    "Managed IT, helpdesk, networks, firewall, cloud, CCTV, repair, web and app development, ERP, AI and SEO for Bangladeshi businesses. Request a free quote.",
    undefined,
    { path: "/services" },
  );
  useJsonLd(
    useMemo(
      () => [
        breadcrumbLd([{ name: "Home", path: "/" }, { name: "Services", path: "/services" }]),
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "IT services",
          itemListElement: published.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name.en, url: absoluteUrl(serviceUrl(s)) })),
        },
      ],
      [published],
    ),
  );

  const setGroup = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set("group", value);
    else next.delete("group");
    setParams(next, { replace: true });
  };

  return (
    <div>
      <section className="hero-glow">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <nav aria-label="Breadcrumb" className="text-xs text-deep-muted">
            <Link to="/" className="hover:text-deep-foreground">{tr("Home", "হোম")}</Link> <span aria-hidden="true">/</span>{" "}
            <span className="text-deep-foreground">{tr("Services", "সেবা")}</span>
          </nav>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-deep-foreground sm:text-4xl">
            {tr("IT services for your business", "আপনার ব্যবসার জন্য আইটি সেবা")}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-deep-muted">
            {tr(
              "From daily IT support and networks to websites, software and marketing. Tell us what you need and we will send a clear quote.",
              "দৈনন্দিন আইটি সাপোর্ট ও নেটওয়ার্ক থেকে ওয়েবসাইট, সফটওয়্যার ও মার্কেটিং। কী দরকার জানান, আমরা স্পষ্ট কোটেশন পাঠাব।",
            )}
          </p>
          <Button asChild className="mt-6"><Link to="/demo?type=quote">{tr("Request a free quote", "ফ্রি কোটেশন চান")}</Link></Button>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="svc-search" className="sr-only">{tr("Search services", "সেবা খুঁজুন")}</label>
            <Input id="svc-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Search services", "সেবা খুঁজুন")} className="pl-9" />
          </div>
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={tr("Filter by area", "বিভাগ অনুযায়ী ফিল্টার")}>
            {[{ en: "", bn: "" }, ...groups].map((c) => (
              <button
                key={c.en || "all"}
                type="button"
                aria-pressed={grp === c.en}
                onClick={() => setGroup(c.en)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition",
                  grp === c.en ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50",
                )}
              >
                {c.en ? (lang === "bn" ? c.bn : c.en) : tr("All", "সব")}
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <EmptyState
            className="mt-8"
            title={tr("No service matches your search", "আপনার খোঁজে কোনো সেবা মেলেনি")}
            text={tr("Try a different word, or tell us what you need.", "অন্য শব্দে খুঁজুন, অথবা কী দরকার জানান।")}
            actionLabel={tr("Talk to us", "যোগাযোগ করুন")}
            actionTo="/demo?type=quote"
          />
        ) : (
          grouped.map((g) => (
            <section key={g.group.en} className="mt-10" aria-labelledby={`g-${g.group.en.replace(/\W+/g, "-")}`}>
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 id={`g-${g.group.en.replace(/\W+/g, "-")}`} className="text-xl font-extrabold tracking-tight">{pick(g.group)}</h2>
                <Link to={serviceCategoryUrl(g.group.en)} className="shrink-0 text-xs font-semibold text-primary hover:underline">{tr("View all", "সব দেখুন")}</Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((s) => <ServiceCard key={s.id} service={s} />)}
              </div>
            </section>
          ))
        )}

        <aside className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
          <div>
            <h2 className="font-extrabold">{tr("Not sure what you need?", "কী দরকার বুঝতে পারছেন না?")}</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              {tr("Describe the problem and we will suggest the right service.", "সমস্যাটা জানান, আমরা সঠিক সেবার পরামর্শ দেব।")}
            </p>
          </div>
          <Button asChild><Link to="/demo?type=quote">{tr("Request a quote", "কোটেশন চান")}</Link></Button>
        </aside>
      </div>
    </div>
  );
}
