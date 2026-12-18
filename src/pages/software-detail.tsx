// Software detail page: what it does, why it matters, modules, pricing, FAQ, request form.

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Check, Download, ExternalLink, FileCheck2, Scale } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SoftwareCard } from "@/components/site/software-card";
import { LeadForm } from "@/components/site/lead-form";
import { Icon } from "@/lib/icons";
import { db, useData } from "@/data/store";
import { useAuth } from "@/context/auth";
import { uid } from "@/data/ids";
import { getGallery } from "@/data/gallery";
import { OPEN_SOURCE_DEFAULTS } from "@/data/software-seed";
import { useBi, bnDigits } from "@/lib/bi";
import { absoluteUrl, breadcrumbLd, useJsonLd, usePageMeta } from "@/lib/seo";
import { STATUS_LABEL, hasPrice, planPriceLabel, softwareUrl, sortSoftware } from "@/lib/software";
import { useDemoHref } from "@/lib/use-demo-link";
import { SoftwareGallery } from "@/components/site/software-gallery";
import { cn } from "@/lib/utils";
import { NotFoundPage } from "@/pages/not-found";

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function SoftwareDetailPage() {
  const { slug } = useParams();
  const { pick, tr, lang } = useBi();
  const demoHref = useDemoHref();
  const { user } = useAuth();
  const navigate = useNavigate();
  const all = useData("software");
  const sw = all.find((s) => s.slug === slug && s.published);
  const [shots, setShots] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    setShots(sw?.gallery ?? []);
    if (slug) getGallery(slug).then((g) => alive && g.length > 0 && setShots(g)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [slug, sw?.gallery]);
  const related = useMemo(() => sortSoftware(all.filter((s) => s.published && s.slug !== slug)).slice(0, 3), [all, slug]);

  usePageMeta(
    sw ? sw.metaTitle || `${sw.name.en}: ${sw.category.en} software` : "Software not found",
    sw ? sw.metaDescription || clip(sw.summary.en, 158) : undefined,
    undefined,
    { path: sw ? softwareUrl(sw) : undefined, noindex: !sw },
  );

  const ld = useMemo(() => {
    if (!sw) return null;
    const priced = sw.plans.filter(hasPrice);
    return [
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Software", path: "/software" },
        { name: sw.name.en, path: softwareUrl(sw) },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: sw.name.en,
        alternateName: sw.name.bn,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description: sw.summary.en,
        inLanguage: ["en", "bn"],
        url: absoluteUrl(softwareUrl(sw)),
        featureList: sw.modules.map((m) => m.name.en),
        ...(priced.length
          ? { offers: priced.map((p) => ({ "@type": "Offer", name: p.label.en, price: p.price, priceCurrency: "BDT" })) }
          : {}),
      },
      ...(sw.faqs.length
        ? [
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: sw.faqs.map((f) => ({ "@type": "Question", name: f.q.en, acceptedAnswer: { "@type": "Answer", text: f.a.en } })),
            },
          ]
        : []),
    ];
  }, [sw]);
  useJsonLd(ld);

  if (!sw) return <NotFoundPage />;
  const os = sw.openSource ?? OPEN_SOURCE_DEFAULTS[sw.slug];
  // Downloads need a sign-in: signed-out visitors go to the login page and come back to this section.
  const onDownload = (file: string) => (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      navigate(`/auth?redirect=${encodeURIComponent(`${softwareUrl(sw)}#download`)}`);
      return;
    }
    void db
      .put("downloads", { id: uid("dl"), at: new Date().toISOString(), userId: user.id, userName: user.name, userEmail: user.email, softwareSlug: sw.slug, softwareName: sw.name.en, file })
      .catch(() => undefined);
  };

  const nav: [string, string][] = [
    ["overview", tr("Overview", "সারসংক্ষেপ")],
    ...(shots.length > 0 ? ([["screenshots", tr("Screenshots", "স্ক্রিনশট")]] as [string, string][]) : []),
    ...(os ? ([["download", tr("Open source and download", "ওপেন সোর্স ও ডাউনলোড")]] as [string, string][]) : []),
    ["modules", tr("Modules", "মডিউল")],
    ["value", tr("Why it matters", "কেন গুরুত্বপূর্ণ")],
    ["pricing", tr("Pricing", "মূল্য")],
    ["faq", tr("FAQ", "প্রশ্নোত্তর")],
    ["request", tr("Request", "অনুরোধ")],
  ];

  return (
    <article>
      {/* Header */}
      <section className="hero-glow">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <nav aria-label="Breadcrumb" className="text-xs text-deep-muted">
              <Link to="/" className="hover:text-deep-foreground">{tr("Home", "হোম")}</Link> <span aria-hidden="true">/</span>{" "}
              <Link to="/software" className="hover:text-deep-foreground">{tr("Software", "সফটওয়্যার")}</Link> <span aria-hidden="true">/</span>{" "}
              <span className="text-deep-foreground">{pick(sw.name)}</span>
            </nav>
            <p className="mt-5 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
              <Icon name={sw.icon} className="h-4 w-4" /> {pick(sw.category)}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-deep-foreground sm:text-4xl">{pick(sw.name)}</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-deep-muted">{pick(sw.tagline)}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {os && (
                <Button asChild size="lg" className="rounded-full px-7">
                  <a href="#download"><Download className="h-4 w-4" /> {tr("Free download", "ফ্রি ডাউনলোড")}</a>
                </Button>
              )}
              {sw.demoUrl && (
                <Button asChild size="lg" variant={os ? "outline" : "default"} className={cn("rounded-full px-7", os && "border-white/25 bg-transparent text-deep-foreground hover:bg-white/10 hover:text-deep-foreground")}>
                  <a href={demoHref(sw)} target="_blank" rel="noopener">
                    {tr("Open live demo", "লাইভ ডেমো খুলুন")} <ExternalLink className="h-4 w-4" />
                    <span className="sr-only">{tr("(opens in a new tab)", "(নতুন ট্যাবে খুলবে)")}</span>
                  </a>
                </Button>
              )}
              <Button asChild size="lg" variant="outline" className="rounded-full border-white/25 bg-transparent px-7 text-deep-foreground hover:bg-white/10 hover:text-deep-foreground">
                <a href="#request">{tr("Request a quote", "কোটেশন চান")}</a>
              </Button>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 text-sm">
            {[
              [tr("Status", "অবস্থা"), pick(STATUS_LABEL[sw.status])],
              [tr("Modules", "মডিউল"), bnDigits(sw.modules.length, lang)],
              [tr("Language", "ভাষা"), tr("Bangla and English", "বাংলা ও ইংরেজি")],
              [tr("Deployment", "ডিপ্লয়মেন্ট"), tr("Your server or hosted", "নিজস্ব সার্ভার বা হোস্টেড")],
            ].map(([k, v]) => (
              <div key={k} className="bg-[oklch(0.19_0.035_155)] p-4">
                <dt className="text-[11px] uppercase tracking-wider text-deep-muted">{k}</dt>
                <dd className="mt-1 font-bold text-deep-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <nav aria-label={tr("On this page", "এই পেজে")} className="sticky top-16 z-30 border-b border-border bg-background/90 backdrop-blur">
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2">
          {nav.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-7xl space-y-20 px-4 py-14">
        {/* Overview */}
        <section id="overview" className="scroll-mt-32 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">{tr("What it is", "এটি কী")}</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{pick(sw.summary)}</p>
          </div>
          <div className="rounded-2xl border border-border bg-muted/50 p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-primary">{tr("The problem it solves", "যে সমস্যার সমাধান")}</h3>
            <p className="mt-3 leading-relaxed">{pick(sw.problem)}</p>
          </div>
        </section>

        {/* Open source and download */}
        {os && (
          <section id="download" className="scroll-mt-32 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-extrabold tracking-tight">{tr("Open source and download", "ওপেন সোর্স ও ডাউনলোড")}</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Scale className="h-3.5 w-3.5" /> {os.license}
              </span>
            </div>
            <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
              {tr(
                "Free to download and use. The full source code is public on GitHub, so you can read it, build it yourself or run the installers as they are.",
                "ডাউনলোড ও ব্যবহার সম্পূর্ণ বিনামূল্যে। পুরো সোর্স কোড গিটহাবে উন্মুক্ত, তাই আপনি পড়তে, নিজে বিল্ড করতে অথবা ইনস্টলার সরাসরি চালাতে পারেন।",
              )}
            </p>

            <div className="mt-7 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-primary">{tr("Download", "ডাউনলোড")}</h3>
                {!user && (
                  <p className="mt-2 text-xs text-muted-foreground">{tr("Free account needed: you will be asked to sign in first.", "ফ্রি অ্যাকাউন্ট লাগবে: ডাউনলোডের আগে সাইন ইন করতে বলা হবে।")}</p>
                )}
                <ul className="mt-3 space-y-3">
                  {os.downloads.map((d) => (
                    <li key={d.url}>
                      <a href={d.url} rel="noopener" onClick={onDownload(d.file)} className="group flex items-center gap-3 rounded-2xl border border-border p-4 transition-colors hover:border-primary hover:bg-accent/40">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Download className="h-5 w-5" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold">{pick(d.label)}</span>
                          <span className="block truncate text-xs text-muted-foreground">{d.file}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm" className="rounded-full">
                    <a href={os.repoUrl} target="_blank" rel="noopener">{tr("Source code on GitHub", "গিটহাবে সোর্স কোড")} <ExternalLink className="h-3.5 w-3.5" /></a>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="rounded-full">
                    <a href={os.releasesUrl} target="_blank" rel="noopener">{tr("All releases", "সব রিলিজ")} <ExternalLink className="h-3.5 w-3.5" /></a>
                  </Button>
                  {os.verifyUrl && (
                    <Button asChild variant="ghost" size="sm" className="rounded-full">
                      <a href={os.verifyUrl} target="_blank" rel="noopener"><FileCheck2 className="h-3.5 w-3.5" /> {tr("Checksums (SHA-256)", "চেকসাম (SHA-256)")}</a>
                    </Button>
                  )}
                </div>
                <h3 className="mt-7 text-xs font-bold uppercase tracking-widest text-primary">{tr("You need", "যা লাগবে")}</h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {os.requirements.map((r, i) => (
                    <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {pick(r)}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-primary">{tr("How to install", "কীভাবে ইনস্টল করবেন")}</h3>
                <ol className="mt-3 space-y-3">
                  {os.steps.map((st, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{bnDigits(i + 1, lang)}</span>
                      <span>{pick(st)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>
        )}

        {/* Screenshots */}
        {shots.length > 0 && (
          <section id="screenshots" className="scroll-mt-32">
            <h2 className="text-2xl font-extrabold tracking-tight">{tr("Screenshots", "স্ক্রিনশট")}</h2>
            <SoftwareGallery images={shots} name={pick(sw.name)} />
          </section>
        )}

        {/* Modules */}
        <section id="modules" className="scroll-mt-32">
          <h2 className="text-2xl font-extrabold tracking-tight">{tr("Modules and what they do", "মডিউল ও তাদের কাজ")}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sw.modules.map((m, i) => (
              <div key={m.name.en} className="rounded-2xl border border-border bg-card p-5">
                <span className="text-xs font-extrabold tabular-nums text-primary">{bnDigits(String(i + 1).padStart(2, "0"), lang)}</span>
                <h3 className="mt-2 font-bold">{pick(m.name)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pick(m.desc)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Value */}
        <section id="value" className="scroll-mt-32">
          <h2 className="text-2xl font-extrabold tracking-tight">{tr("Why it matters", "কেন গুরুত্বপূর্ণ")}</h2>
          <blockquote className="mt-5 border-l-4 border-primary bg-primary/5 p-6 text-lg leading-relaxed">{pick(sw.marketValue)}</blockquote>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {sw.benefits.map((b) => (
              <div key={b.title.en} className="rounded-2xl border border-border p-5">
                <h3 className="flex items-center gap-2 font-bold">
                  <Check className="h-4 w-4 text-primary" aria-hidden="true" /> {pick(b.title)}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pick(b.text)}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{tr("Who it is for", "কাদের জন্য")}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {sw.audience.map((a) => (
                  <li key={a.en} className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{pick(a)}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{tr("Built with", "প্রযুক্তি")}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {sw.techStack.map((t) => (
                  <li key={t} className="rounded-md border border-border px-2.5 py-1 text-xs font-semibold">{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-32">
          <h2 className="text-2xl font-extrabold tracking-tight">{tr("Pricing", "মূল্য")}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {tr(
              "Where a price is shown it is the listed price. Otherwise the price is agreed by contract based on users, modules and hosting.",
              "যেখানে দাম দেখানো আছে তা নির্ধারিত মূল্য। অন্যথায় ব্যবহারকারী, মডিউল ও হোস্টিং অনুযায়ী চুক্তির মাধ্যমে মূল্য ঠিক হয়।",
            )}
          </p>
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {sw.plans.map((p) => (
              <div key={p.id} className={cn("flex flex-col rounded-2xl border p-6", p.highlight ? "border-primary shadow-lg shadow-primary/10" : "border-border")}>
                {p.highlight && <span className="mb-3 w-fit rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">{tr("Most chosen", "সবচেয়ে বেশি বেছে নেওয়া")}</span>}
                <h3 className="font-extrabold">{pick(p.label)}</h3>
                <p className={cn("mt-2 text-2xl font-extrabold", hasPrice(p) ? "text-primary" : "text-foreground")}>{planPriceLabel(p, lang)}</p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f.en} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="text-muted-foreground">{pick(f)}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild className="mt-6" variant={p.highlight ? "default" : "outline"}>
                  <a href="#request">
                    {hasPrice(p) ? tr("Get started", "শুরু করুন") : tr("Request a quote", "কোটেশন চান")} <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        {sw.faqs.length > 0 && (
          <section id="faq" className="scroll-mt-32">
            <h2 className="text-2xl font-extrabold tracking-tight">{tr("Frequently asked questions", "সচরাচর জিজ্ঞাসা")}</h2>
            <Accordion type="single" collapsible className="mt-4 max-w-3xl">
              {sw.faqs.map((f, i) => (
                <AccordionItem key={f.q.en} value={`f${i}`}>
                  <AccordionTrigger className="text-left font-bold">{pick(f.q)}</AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{pick(f.a)}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}

        {/* Request */}
        <section id="request" className="scroll-mt-32 grid gap-10 rounded-3xl border border-border bg-muted/40 p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">{tr("Talk to us about", "আলোচনা করুন")} {pick(sw.name)}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {tr(
                "Book a walkthrough or ask for a quote. Tell us your team size and what you want to improve, and we will reply with the right next step.",
                "ওয়াকথ্রু বুক করুন বা কোটেশন চান। আপনার দলের আকার ও কী উন্নত করতে চান জানান, আমরা উপযুক্ত পরবর্তী ধাপ জানিয়ে দেব।",
              )}
            </p>
            {sw.demoUrl && (
              <Button asChild variant="outline" className="mt-5">
                <a href={demoHref(sw)} target="_blank" rel="noopener">
                  {tr("Try the live demo first", "আগে লাইভ ডেমো দেখুন")} <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
          </div>
          <LeadForm software={sw} defaultType="quote" idPrefix="sw" />
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section aria-labelledby="related-heading">
            <h2 id="related-heading" className="text-2xl font-extrabold tracking-tight">{tr("More software", "আরও সফটওয়্যার")}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((s) => (
                <SoftwareCard key={s.id} software={s} />
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
