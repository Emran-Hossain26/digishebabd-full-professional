// Home: software-first showcase, then the digital products shop.
// Every block is bilingual and switchable from Admin → Showcase / Site Settings.

import { SearchBox } from "@/components/site/site-search";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, ChevronRight, LayoutGrid, MessageCircle, PackageSearch, Phone, Store, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SectionHeading, StarRating } from "@/components/site/bits";
import { ProductCard } from "@/components/site/product-card";
import { SoftwareCard } from "@/components/site/software-card";
import { ServiceCard } from "@/components/site/service-card";
import { DashboardMock } from "@/components/site/dashboard-mock";
import { db, useData, useSettings } from "@/data/store";
import { absoluteUrl, usePageMeta, useJsonLd } from "@/lib/seo";
import { Icon } from "@/lib/icons";
import { useBi, bnDigits } from "@/lib/bi";
import { sortSoftware } from "@/lib/software";
import { sortServices } from "@/lib/services";

function NewsletterForm() {
  const { tr } = useBi();
  const [email, setEmail] = useState("");
  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
      toast.error(tr("Please enter a valid email address", "সঠিক ইমেইল ঠিকানা দিন"));
      return;
    }
    if (db.list("subscribers").some((s) => s.email === clean)) {
      toast.info(tr("You are already subscribed", "আপনি ইতিমধ্যে সাবস্ক্রাইব করেছেন"));
      return;
    }
    await db.put("subscribers", {
      id: `sub_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      email: clean,
      createdAt: new Date().toISOString(),
    });
    await db.logActivity(clean, "Newsletter subscription");
    setEmail("");
    toast.success(tr("Subscribed. Thank you.", "সাবস্ক্রাইব হয়েছে। ধন্যবাদ।"));
  };
  return (
    <form onSubmit={subscribe} className="mx-auto flex max-w-md gap-2">
      <label htmlFor="nl-email" className="sr-only">{tr("Email address", "ইমেইল ঠিকানা")}</label>
      <input
        id="nl-email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@email.com"
        className="h-11 min-w-0 flex-1 rounded-xl border border-deep-card bg-deep-card px-4 text-base sm:text-sm text-deep-foreground placeholder:text-deep-muted focus:outline-none focus:ring-2 focus:ring-primary"
      />
      <Button type="submit" size="lg" className="shrink-0">{tr("Subscribe", "সাবস্ক্রাইব")}</Button>
    </form>
  );
}

export function Home() {
  const settings = useSettings();
  const sc = settings.showcase;
  const { pick, tr, lang } = useBi();
  const software = useData("software");
  const products = useData("products");
  const categories = useData("categories");
  const testimonials = useData("testimonials");
  const faqs = useData("faqs");
  const posts = useData("posts");

  usePageMeta(undefined, settings.seo.metaDescription, undefined, { path: "/" });
  useJsonLd(
    useMemo(
      () => [
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: settings.siteName,
          url: absoluteUrl("/"),
          telephone: settings.contactPhone,
          email: settings.contactEmail,
          address: { "@type": "PostalAddress", streetAddress: settings.contactAddress, addressCountry: "BD" },
          sameAs: Object.values(settings.socials).filter(Boolean),
        },
        { "@context": "https://schema.org", "@type": "WebSite", name: settings.siteName, url: absoluteUrl("/") },
      ],
      [settings],
    ),
  );

  const published = useMemo(() => sortSoftware(software.filter((s) => s.published)), [software]);
  const allServices = useData("services");
  const featuredServices = useMemo(() => sortServices(allServices.filter((s) => s.published && s.featured)).slice(0, 6), [allServices]);
  const best = useMemo(() => [...products].filter((p) => p.inStock).sort((a, b) => b.popularity - a.popularity).slice(0, 4), [products]);
  const sortedCats = useMemo(() => [...categories].sort((a, b) => a.order - b.order), [categories]);
  const activeTestimonials = testimonials.filter((t) => t.active);
  const activeFaqs = faqs.filter((f) => f.active).sort((a, b) => a.order - b.order).slice(0, 5);
  const latestPosts = posts.filter((p) => p.published).slice(0, 3);
  const wa = settings.socials.whatsapp;

  return (
    <div>
      {/* Hero */}
      <section className="hero-glow relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-10 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-deep-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" /> {pick(sc.heroEyebrow)}
            </p>
            <h1 className="mt-5 text-3xl font-extrabold leading-[1.15] tracking-tight text-deep-foreground sm:text-5xl">{pick(sc.heroTitle)}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-deep-muted">{pick(sc.heroSubtitle)}</p>
            <SearchBox className="relative z-20 mt-7 max-w-xl" inputClassName="h-12 border-white/20 shadow-lg" />
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link to="/software">{tr("Explore software", "সফটওয়্যার দেখুন")} <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full border-white/25 bg-transparent px-7 text-deep-foreground hover:bg-white/10 hover:text-deep-foreground">
                <Link to="/demo">{tr("Book a demo", "ডেমো বুক করুন")}</Link>
              </Button>
            </div>
            {sc.stats.length > 0 && (
              <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/10 pt-8 sm:grid-cols-4">
                {sc.stats.map((s) => (
                  <div key={s.label.en} className="flex flex-col-reverse">
                    <dt className="mt-1 text-xs text-deep-muted">{pick(s.label)}</dt>
                    <dd className="text-2xl font-extrabold text-deep-foreground">{bnDigits(s.value, lang)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="hidden lg:block">
            <DashboardMock />
          </div>
        </div>
      </section>

      {/* App-style quick actions (phones) */}
      <section className="border-b border-border bg-card lg:hidden" aria-label={tr("Quick actions", "দ্রুত অ্যাকশন")}>
        <ul className="mx-auto grid max-w-xl grid-cols-3 gap-2 px-4 py-4">
          {[
            { to: "/services", icon: Wrench, en: "Services", bn: "সেবা" },
            { to: "/software", icon: LayoutGrid, en: "Software", bn: "সফটওয়্যার" },
            { to: "/shop", icon: Store, en: "Digital shop", bn: "ডিজিটাল শপ" },
            { to: "/demo", icon: CalendarCheck, en: "Book a demo", bn: "ডেমো বুক" },
            { to: "/track-order", icon: PackageSearch, en: "Track order", bn: "অর্ডার ট্র্যাক" },
            { to: "/contact", icon: Phone, en: "Contact", bn: "যোগাযোগ" },
          ].map((a) => (
            <li key={a.to}>
              <Link to={a.to} className="flex h-full flex-col items-center gap-1.5 rounded-2xl border border-border bg-background px-2 py-3 text-center text-xs font-bold active:scale-95 active:bg-accent">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><a.icon className="h-5 w-5" aria-hidden="true" /></span>
                {tr(a.en, a.bn)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Industries */}
      {sc.sections.industries && sc.industries.length > 0 && (
        <section className="border-b border-border bg-card" aria-label={tr("Industries we serve", "যেসব খাতে কাজ করি")}>
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-5">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{tr("Built for", "যাদের জন্য")}</p>
            <ul className="flex flex-wrap gap-x-7 gap-y-2">
              {sc.industries.map((i) => (
                <li key={i.en} className="text-sm font-semibold text-foreground/80">{pick(i)}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Services */}
      {featuredServices.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-10 sm:pt-16" aria-labelledby="services-heading">
          <SectionHeading
            eyebrow={tr("IT services", "আইটি সেবা")}
            title={tr("IT support, networks, web and marketing", "আইটি সাপোর্ট, নেটওয়ার্ক, ওয়েব ও মার্কেটিং")}
            subtitle={tr("Practical services for Bangladeshi businesses. Ask for a quote or a free IT audit.", "বাংলাদেশি ব্যবসার জন্য বাস্তব সেবা। কোটেশন বা ফ্রি আইটি অডিট চান।")}
            linkTo="/services"
            linkLabel={tr("All services", "সব সেবা")}
          />
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {featuredServices.map((s) => (
              <div key={s.id} className="relative w-[80%] shrink-0 snap-start sm:w-auto"><ServiceCard service={s} /></div>
            ))}
          </div>
        </section>
      )}

      {/* Software */}
      {sc.sections.software && published.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:py-16" aria-labelledby="software-heading">
          <SectionHeading
            eyebrow={tr("Business software", "বিজনেস সফটওয়্যার")}
            title={pick(sc.softwareTitle)}
            subtitle={pick(sc.softwareSubtitle)}
            linkTo="/software"
            linkLabel={tr("All software", "সব সফটওয়্যার")}
          />
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {published.slice(0, 6).map((s) => (
              <div key={s.id} className="relative w-[80%] shrink-0 snap-start sm:w-auto"><SoftwareCard software={s} /></div>
            ))}
          </div>
        </section>
      )}

      {/* Process */}
      {sc.sections.process && sc.process.length > 0 && (
        <section className="border-y border-border bg-muted/50 py-16">
          <div className="mx-auto max-w-7xl px-4">
            <SectionHeading eyebrow={tr("How we work", "আমরা যেভাবে কাজ করি")} title={tr("From first demo to daily use", "প্রথম ডেমো থেকে নিয়মিত ব্যবহার")} />
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {sc.process.map((s, i) => (
                <li key={s.title.en} className="rounded-2xl border border-border bg-card p-6">
                  <span className="text-sm font-extrabold tabular-nums text-primary">{bnDigits(String(i + 1).padStart(2, "0"), lang)}</span>
                  <h3 className="mt-3 font-bold">{pick(s.title)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pick(s.text)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Why */}
      {sc.sections.why && sc.why.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16">
          <SectionHeading eyebrow={tr("Why Digital Sheba", "কেন ডিজিটাল সেবা")} title={tr("Software from the people who support it", "যাঁরা সাপোর্ট দেন, তাঁদের তৈরি সফটওয়্যার")} />
          <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {sc.why.map((w) => (
              <div key={w.title.en} className="border-l-2 border-primary pl-5">
                <h3 className="font-bold">{pick(w.title)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pick(w.text)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Digital products */}
      {sc.sections.shop && (
        <section className="border-t border-border bg-muted/50 py-16" aria-labelledby="shop-heading">
          <div className="mx-auto max-w-7xl px-4">
            <SectionHeading
              eyebrow={tr("Digital shop", "ডিজিটাল শপ")}
              title={pick(sc.shopTitle)}
              subtitle={pick(sc.shopSubtitle)}
              linkTo="/shop"
              linkLabel={tr("Browse all products", "সব পণ্য দেখুন")}
            />
            {settings.sections.categories && sortedCats.length > 0 && (
              <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {sortedCats.map((c) => {
                  const n = products.filter((p) => p.category === c.name && p.inStock).length;
                  return (
                    <Link
                      key={c.id}
                      to={`/shop?cat=${encodeURIComponent(c.name)}`}
                      className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition hover:border-primary"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <Icon name={c.icon} fallbackId={c.id} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold group-hover:text-primary">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{n} {tr(n === 1 ? "product" : "products", "পণ্য")}</p>
                      </div>
                      <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  );
                })}
              </div>
            )}
            {settings.sections.bestsellers && best.length > 0 && (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {best.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4">
        {/* Testimonials */}
        {settings.sections.testimonials && activeTestimonials.length > 0 && (
          <section className="py-16">
            <SectionHeading eyebrow={tr("Customer feedback", "গ্রাহকের মতামত")} title={tr("What customers say", "গ্রাহকরা যা বলেন")} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeTestimonials.slice(0, 3).map((t) => (
                <Card key={t.id} className="pt-6">
                  <CardContent>
                    <StarRating value={t.rating} />
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.text}</p>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">{t.name.slice(0, 1)}</span>
                      <div>
                        <p className="text-sm font-bold">{t.name}</p>
                        {t.role && <p className="text-xs text-muted-foreground">{t.role}</p>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Blog */}
        {settings.sections.blog && latestPosts.length > 0 && (
          <section className="pb-16">
            <SectionHeading eyebrow={tr("Insights", "লেখা")} title={tr("From the blog", "ব্লগ থেকে")} linkTo="/blog" linkLabel={tr("All posts", "সব লেখা")} />
            <div className="grid gap-4 sm:grid-cols-3">
              {latestPosts.map((p) => (
                <Link key={p.id} to={`/blog/${p.slug}`} className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary hover:shadow-md">
                  <div className="flex flex-wrap gap-1.5">
                    {p.tags.map((t) => (
                      <span key={t} className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-foreground">{t}</span>
                    ))}
                  </div>
                  <h3 className="mt-3 line-clamp-2 font-bold group-hover:text-primary">{p.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{p.excerpt}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">{tr("Read more", "আরও পড়ুন")} <ArrowRight className="h-3.5 w-3.5" /></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* FAQ */}
        {settings.sections.faq && activeFaqs.length > 0 && (
          <section className="pb-16">
            <SectionHeading eyebrow={tr("Digital shop", "ডিজিটাল শপ")} title={tr("Frequently asked questions", "সচরাচর জিজ্ঞাসা")} linkTo="/faq" linkLabel={tr("All FAQs", "সব প্রশ্ন")} />
            <Accordion type="single" collapsible className="mx-auto max-w-3xl">
              {activeFaqs.map((f) => (
                <AccordionItem key={f.id} value={f.id}>
                  <AccordionTrigger className="text-left text-sm font-bold sm:text-base">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}
      </div>

      {/* Closing call to action */}
      {sc.sections.cta && (
        <section className="mx-auto max-w-7xl px-4 pb-6">
          <div className="hero-glow rounded-3xl px-6 py-14 text-center">
            <h2 className="mx-auto max-w-2xl text-2xl font-extrabold tracking-tight text-deep-foreground sm:text-3xl">{pick(sc.ctaTitle)}</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-deep-muted">{pick(sc.ctaText)}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link to="/demo">{tr("Book a demo", "ডেমো বুক করুন")}</Link>
              </Button>
              {wa && (
                <Button asChild size="lg" variant="outline" className="rounded-full border-white/25 bg-transparent px-7 text-deep-foreground hover:bg-white/10 hover:text-deep-foreground">
                  <a href={wa} target="_blank" rel="noopener"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
                </Button>
              )}
              <Button asChild size="lg" variant="outline" className="rounded-full border-white/25 bg-transparent px-7 text-deep-foreground hover:bg-white/10 hover:text-deep-foreground">
                <a href={`tel:${settings.contactPhone}`}><Phone className="h-4 w-4" /> {settings.contactPhone}</a>
              </Button>
            </div>
          </div>
        </section>
      )}

      {settings.sections.newsletter && (
        <section className="mx-auto max-w-7xl px-4 pb-4 pt-10">
          <div className="text-center">
            <h2 className="text-lg font-extrabold">{tr("Get product updates", "পণ্যের আপডেট পান")}</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{tr("New modules, guides and offers. No spam.", "নতুন মডিউল, গাইড ও অফার। কোনো স্প্যাম নয়।")}</p>
            <div className="mt-4 [&_input]:border-border [&_input]:bg-card [&_input]:text-foreground [&_input]:placeholder:text-muted-foreground">
              <NewsletterForm />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
