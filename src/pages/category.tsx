// Category landing pages: one indexable page per service group, software
// category and shop category, each with its own title, description and
// structured data (also written into static HTML by scripts/prerender.mjs).

import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site/product-card";
import { ServiceCard } from "@/components/site/service-card";
import { SoftwareCard } from "@/components/site/software-card";
import { useData } from "@/data/store";
import { useBi } from "@/lib/bi";
import { absoluteUrl, breadcrumbLd, useJsonLd, usePageMeta } from "@/lib/seo";
import { serviceCategoryUrl, shopCategoryUrl, slugify, softwareCategoryUrl } from "@/lib/slug";
import { serviceUrl, sortServices } from "@/lib/services";
import { softwareUrl, sortSoftware } from "@/lib/software";
import { NotFoundPage } from "@/pages/not-found";
import { cn } from "@/lib/utils";

type Kind = "services" | "software" | "shop";

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

type View = {
  title: string;
  bnTitle: string;
  description: string;
  bnDescription: string;
  path: string;
  parent: { name: string; bn: string; path: string };
  siblings: { name: string; bn: string; path: string; active: boolean }[];
  items: { name: string; url: string }[];
  cards: React.ReactNode;
  cta: { to: string; en: string; bn: string };
};

export function CategoryPage({ kind }: { kind: Kind }) {
  const { slug } = useParams();
  const { tr, lang } = useBi();
  const services = useData("services");
  const software = useData("software");
  const products = useData("products");
  const categories = useData("categories");

  const view = useMemo<View | null>(() => {
    if (kind === "services") {
      const pub = sortServices(services.filter((s) => s.published));
      const groups = new Map<string, { en: string; bn: string }>();
      for (const s of pub) if (!groups.has(s.group.en)) groups.set(s.group.en, s.group);
      const g = [...groups.values()].find((x) => slugify(x.en) === slug);
      if (!g) return null;
      const list = pub.filter((s) => s.group.en === g.en);
      const names = list.map((s) => s.name.en);
      return {
        title: `${g.en} services in Bangladesh`,
        bnTitle: `${g.bn} সেবা`,
        description: clip(`${g.en} for Bangladeshi businesses: ${names.join(", ")}. Clear written quote, local support. Request a free quote.`, 158),
        bnDescription: `${list.map((s) => s.name.bn).join(", ")}। স্পষ্ট লিখিত কোটেশন ও স্থানীয় সাপোর্ট।`,
        path: serviceCategoryUrl(g.en),
        parent: { name: "Services", bn: "সেবা", path: "/services" },
        siblings: [...groups.values()].map((x) => ({ name: x.en, bn: x.bn, path: serviceCategoryUrl(x.en), active: x.en === g.en })),
        items: list.map((s) => ({ name: s.name.en, url: serviceUrl(s) })),
        cards: list.map((s) => <ServiceCard key={s.id} service={s} />),
        cta: { to: "/demo?type=quote", en: "Request a free quote", bn: "ফ্রি কোটেশন চান" },
      };
    }
    if (kind === "software") {
      const pub = sortSoftware(software.filter((s) => s.published));
      const cats = new Map<string, { en: string; bn: string }>();
      for (const s of pub) if (!cats.has(s.category.en)) cats.set(s.category.en, s.category);
      const c = [...cats.values()].find((x) => slugify(x.en) === slug);
      if (!c) return null;
      const list = pub.filter((s) => s.category.en === c.en);
      return {
        title: `${c.en} software for Bangladeshi organisations`,
        bnTitle: `${c.bn} সফটওয়্যার`,
        description: clip(`${c.en} software in Bangla and English: ${list.map((s) => s.name.en).join(", ")}. Live demo, installed or hosted. Request a quote.`, 158),
        bnDescription: `${list.map((s) => s.name.bn).join(", ")}। লাইভ ডেমো সহ।`,
        path: softwareCategoryUrl(c.en),
        parent: { name: "Software", bn: "সফটওয়্যার", path: "/software" },
        siblings: [...cats.values()].map((x) => ({ name: x.en, bn: x.bn, path: softwareCategoryUrl(x.en), active: x.en === c.en })),
        items: list.map((s) => ({ name: s.name.en, url: softwareUrl(s) })),
        cards: list.map((s) => <SoftwareCard key={s.id} software={s} />),
        cta: { to: "/demo", en: "Book a demo", bn: "ডেমো বুক করুন" },
      };
    }
    const sorted = [...categories].sort((a, b) => a.order - b.order);
    const c = sorted.find((x) => slugify(x.name) === slug);
    if (!c) return null;
    const list = products.filter((p) => p.category === c.name).sort((a, b) => b.popularity - a.popularity);
    return {
      title: `${c.name}: genuine licences and subscriptions`,
      bnTitle: c.name,
      description: clip(`${c.description || c.name}. ${list.map((p) => p.name).join(", ")}. Pay with bKash, Nagad, Rocket or card.`, 158),
      bnDescription: c.description || "",
      path: shopCategoryUrl(c.name),
      parent: { name: "Digital Shop", bn: "ডিজিটাল শপ", path: "/shop" },
      siblings: sorted.map((x) => ({ name: x.name, bn: x.name, path: shopCategoryUrl(x.name), active: x.name === c.name })),
      items: list.map((p) => ({ name: p.name, url: `/product/${p.id}` })),
      cards: list.map((p) => <ProductCard key={p.id} product={p} />),
      cta: { to: "/shop", en: "Browse the whole shop", bn: "পুরো শপ দেখুন" },
    };
  }, [kind, slug, services, software, products, categories]);

  usePageMeta(view?.title ?? "Category not found", view?.description, undefined, { path: view?.path, noindex: !view });
  useJsonLd(
    useMemo(() => {
      if (!view) return [];
      return [
        breadcrumbLd([{ name: "Home", path: "/" }, { name: view.parent.name, path: view.parent.path }, { name: view.title, path: view.path }]),
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: view.title,
          description: view.description,
          url: absoluteUrl(view.path),
        },
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: view.items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: absoluteUrl(it.url) })),
        },
      ];
    }, [view]),
  );

  if (!view) return <NotFoundPage />;
  const gridCls = kind === "shop" ? "grid grid-cols-2 gap-4 lg:grid-cols-4" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div>
      <section className="hero-glow">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="text-xs text-deep-muted">
            <Link to="/" className="hover:text-deep-foreground">{tr("Home", "হোম")}</Link> <span aria-hidden="true">/</span>{" "}
            <Link to={view.parent.path} className="hover:text-deep-foreground">{lang === "bn" ? view.parent.bn : view.parent.name}</Link> <span aria-hidden="true">/</span>{" "}
            <span className="text-deep-foreground">{lang === "bn" ? view.bnTitle : view.title}</span>
          </nav>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-deep-foreground sm:text-4xl">{lang === "bn" ? view.bnTitle : view.title}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-deep-muted">{lang === "bn" && view.bnDescription ? view.bnDescription : view.description}</p>
          <Button asChild className="mt-6"><Link to={view.cta.to}>{tr(view.cta.en, view.cta.bn)}</Link></Button>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="group" aria-label={tr("Other categories", "অন্যান্য ক্যাটাগরি")}>
          {view.siblings.map((s) => (
            <Link
              key={s.path}
              to={s.path}
              aria-current={s.active ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition",
                s.active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50",
              )}
            >
              {lang === "bn" ? s.bn : s.name}
            </Link>
          ))}
        </div>

        <div className={cn("mt-6", gridCls)}>{view.cards}</div>

        <aside className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
          <div>
            <h2 className="font-extrabold">{tr("Not sure what you need?", "কী দরকার বুঝতে পারছেন না?")}</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">{tr("Tell us the problem and we will suggest the right option.", "সমস্যাটা জানান, আমরা সঠিক সমাধানের পরামর্শ দেব।")}</p>
          </div>
          <Button asChild><Link to="/demo?type=quote">{tr("Request a quote", "কোটেশন চান")}</Link></Button>
        </aside>
      </div>
    </div>
  );
}
