// Service detail: what is included, benefits, who it is for, how we work, quote form.

import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Check } from "lucide-react";
import { LeadForm } from "@/components/site/lead-form";
import { ServiceCard } from "@/components/site/service-card";
import { Icon } from "@/lib/icons";
import { useData } from "@/data/store";
import { useBi } from "@/lib/bi";
import { absoluteUrl, breadcrumbLd, useJsonLd, usePageMeta } from "@/lib/seo";
import { serviceUrl, servicePriceLabel, sortServices } from "@/lib/services";
import { NotFoundPage } from "@/pages/not-found";

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function ServiceDetailPage() {
  const { slug } = useParams();
  const { pick, tr, lang } = useBi();
  const all = useData("services");
  const svc = all.find((s) => s.slug === slug && s.published);
  const related = useMemo(
    () => sortServices(all.filter((s) => s.published && s.slug !== slug && svc && s.group.en === svc.group.en)).slice(0, 3),
    [all, slug, svc],
  );

  usePageMeta(
    svc ? svc.metaTitle || `${svc.name.en} in Bangladesh` : "Service not found",
    svc ? svc.metaDescription || clip(svc.summary.en, 158) : undefined,
    undefined,
    { path: svc ? serviceUrl(svc) : undefined, noindex: !svc },
  );
  const ld = useMemo(() => {
    if (!svc) return [];
    return [
      breadcrumbLd([{ name: "Home", path: "/" }, { name: "Services", path: "/services" }, { name: svc.name.en, path: serviceUrl(svc) }]),
      {
        "@context": "https://schema.org",
        "@type": "Service",
        name: svc.name.en,
        alternateName: svc.name.bn,
        serviceType: svc.group.en,
        description: svc.summary.en,
        url: absoluteUrl(serviceUrl(svc)),
        areaServed: { "@type": "Country", name: "Bangladesh" },
        provider: { "@type": "Organization", name: "Digital Sheba BD", url: absoluteUrl("/") },
      },
    ];
  }, [svc]);
  useJsonLd(ld);

  if (!svc) return <NotFoundPage />;

  const steps: [string, string][] = [
    [tr("Tell us what you need", "কী দরকার জানান"), tr("Share your situation by form, phone or WhatsApp.", "ফর্ম, ফোন বা হোয়াটসঅ্যাপে আপনার পরিস্থিতি জানান।")],
    [tr("We review and quote", "আমরা দেখে কোটেশন দিই"), tr("We assess the work and send a clear written quote.", "কাজ যাচাই করে স্পষ্ট লিখিত কোটেশন পাঠাই।")],
    [tr("We deliver and support", "কাজ ও সাপোর্ট"), tr("We do the work and stay available afterwards.", "কাজ সম্পন্ন করি এবং পরেও পাশে থাকি।")],
  ];

  return (
    <div>
      <section className="hero-glow">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <nav aria-label="Breadcrumb" className="text-xs text-deep-muted">
            <Link to="/" className="hover:text-deep-foreground">{tr("Home", "হোম")}</Link> <span aria-hidden="true">/</span>{" "}
            <Link to="/services" className="hover:text-deep-foreground">{tr("Services", "সেবা")}</Link> <span aria-hidden="true">/</span>{" "}
            <span className="text-deep-foreground">{pick(svc.name)}</span>
          </nav>
          <div className="mt-4 flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><Icon name={svc.icon} className="h-7 w-7" /></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-primary">{pick(svc.group)}</p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-deep-foreground sm:text-4xl">{pick(svc.name)}</h1>
              <p className="mt-2 max-w-2xl text-base text-deep-muted">{pick(svc.tagline)}</p>
              <p className="mt-3 text-sm font-semibold text-deep-foreground">{servicePriceLabel(svc, lang)}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <section>
            <h2 className="text-xl font-extrabold tracking-tight">{tr("Overview", "সংক্ষেপে")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pick(svc.summary)}</p>
          </section>
          {svc.includes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold tracking-tight">{tr("What is included", "যা যা থাকছে")}</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {svc.includes.map((i, k) => (
                  <li key={k} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {pick(i)}</li>
                ))}
              </ul>
            </section>
          )}
          {svc.benefits.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold tracking-tight">{tr("Why it matters", "কেন গুরুত্বপূর্ণ")}</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {svc.benefits.map((b, k) => (
                  <div key={k} className="rounded-xl border border-border bg-card p-4">
                    <h3 className="font-bold">{pick(b.title)}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{pick(b.text)}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
          {svc.audience.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold tracking-tight">{tr("Who it is for", "কাদের জন্য")}</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {svc.audience.map((a, k) => <li key={k}>{pick(a)}</li>)}
              </ul>
            </section>
          )}
          <section>
            <h2 className="text-xl font-extrabold tracking-tight">{tr("How we work", "আমরা যেভাবে কাজ করি")}</h2>
            <ol className="mt-3 grid gap-4 sm:grid-cols-3">
              {steps.map(([t, d], k) => (
                <li key={k} className="rounded-xl border border-border bg-card p-4">
                  <span className="text-xs font-bold text-primary">{k + 1}</span>
                  <h3 className="mt-1 font-bold">{t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-extrabold">{tr("Request a quote", "কোটেশন চান")}</h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">{tr("We reply with a clear, written quote.", "আমরা স্পষ্ট লিখিত কোটেশন পাঠাব।")}</p>
            <LeadForm service={svc} defaultType="quote" idPrefix="svc" />
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <div className="mx-auto max-w-7xl px-4 pb-6">
          <h2 className="mb-4 text-xl font-extrabold tracking-tight">{tr("Related services", "সংশ্লিষ্ট সেবা")}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
        </div>
      )}
    </div>
  );
}
