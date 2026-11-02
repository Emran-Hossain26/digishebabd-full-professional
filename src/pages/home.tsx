// Home — every section is toggleable & editable from Admin → Site Settings.

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Clock3,
  CreditCard,
  Headset,
  ShieldCheck,
  Sparkles,
  Timer,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SectionHeading, StarRating } from "@/components/site/bits";
import { ProductCard } from "@/components/site/product-card";
import { useData, useSettings } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { tk } from "@/lib/format";
import { toast } from "sonner";
import { db } from "@/data/store";
import { getRecent } from "@/lib/lists";

function useCountdown(target: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const end = new Date(target).getTime();
  const diff = Math.max(0, end - now);
  return {
    ended: diff <= 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

function Countdown({ target }: { target: string }) {
  const c = useCountdown(target);
  if (c.ended) return <span className="text-sm font-bold text-sale">Deal ended — new deals coming soon!</span>;
  const box = (v: number, label: string) => (
    <div className="flex flex-col items-center rounded-xl bg-deep px-3 py-2 text-deep-foreground">
      <span className="text-xl font-extrabold tabular-nums leading-none">{String(v).padStart(2, "0")}</span>
      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-deep-muted">{label}</span>
    </div>
  );
  return (
    <div className="flex items-center gap-2">
      <Timer className="h-5 w-5 text-sale" />
      {box(c.days, "Days")}
      {box(c.hours, "Hrs")}
      {box(c.minutes, "Min")}
      {box(c.seconds, "Sec")}
    </div>
  );
}

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
      toast.error("Please enter a valid email address");
      return;
    }
    const subs = db.list("subscribers");
    if (subs.some((s) => s.email === clean)) {
      toast.info("You're already subscribed!");
      return;
    }
    await db.put("subscribers", {
      id: `sub_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      email: clean,
      createdAt: new Date().toISOString(),
    });
    await db.logActivity(clean, "Newsletter subscription");
    setEmail("");
    toast.success("Subscribed! You'll get deal alerts first. 🎉");
  };
  return (
    <form onSubmit={subscribe} className="mx-auto flex max-w-md gap-2">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@email.com"
        aria-label="Email address"
        className="h-11 flex-1 rounded-xl border border-deep-card bg-deep-card px-4 text-sm text-deep-foreground placeholder:text-deep-muted focus:outline-none focus:ring-2 focus:ring-primary"
      />
      <Button type="submit" size="lg" className="shrink-0">Subscribe</Button>
    </form>
  );
}

export function Home() {
  const settings = useSettings();
  const products = useData("products");
  const categories = useData("categories");
  const testimonials = useData("testimonials");
  const faqs = useData("faqs");
  const posts = useData("posts");
  usePageMeta(undefined, settings.hero.subtitle);

  const deals = useMemo(() => products.filter((p) => p.deal && p.inStock).slice(0, 4), [products]);
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecent());
  useEffect(() => {
    const sync = () => setRecentIds(getRecent());
    window.addEventListener("dsb-lists", sync);
    return () => window.removeEventListener("dsb-lists", sync);
  }, []);
  const recentProducts = recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4);
  const best = useMemo(() => [...products].filter((p) => p.inStock).sort((a, b) => b.popularity - a.popularity).slice(0, 8), [products]);
  const activeTestimonials = testimonials.filter((t) => t.active);
  const activeFaqs = faqs.filter((f) => f.active).sort((a, b) => a.order - b.order).slice(0, 5);
  const latestPosts = posts.filter((p) => p.published).slice(0, 3);
  const sortedCats = [...categories].sort((a, b) => a.order - b.order);

  return (
    <div>
      {/* ── Hero ── */}
      <section className="hero-glow relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:py-20 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
              <Sparkles className="h-3.5 w-3.5" /> 100% genuine · instant delivery
            </span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-deep-foreground sm:text-5xl">
              {settings.hero.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-deep-muted">
              {settings.hero.subtitle}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-6">
                <Link to="/shop">{settings.hero.ctaText} <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full border-deep-card bg-transparent px-6 text-deep-foreground hover:bg-deep-card hover:text-deep-foreground">
                <Link to="/page/how-to-order">How to order</Link>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-deep-muted">
              <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-primary" /> Genuine keys</span>
              <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-primary" /> 15–60 min delivery</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" /> Full warranty</span>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="absolute -inset-6 rounded-[2rem] bg-primary/20 blur-3xl" />
            {settings.hero.image ? (
              <img src={settings.hero.image} alt="DigiSheba" className="relative rounded-3xl shadow-2xl" />
            ) : (
              <div className="relative grid grid-cols-2 gap-4">
                {best.slice(0, 4).map((p) => (
                  <Link key={p.id} to={`/product/${p.id}`} className="group rounded-2xl border border-deep-card bg-deep-card/60 p-4 backdrop-blur transition hover:border-primary/50">
                    <p className="line-clamp-2 text-sm font-bold text-deep-foreground">{p.name}</p>
                    <p className="mt-1 text-xs text-deep-muted">{p.short}</p>
                    <p className="mt-2 font-extrabold text-primary">{tk(Math.min(...p.plans.map((x) => x.price)))}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Trust bar ── */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 sm:grid-cols-4">
          {[
            { icon: BadgeCheck, title: "100% Genuine", text: "Retail keys & official upgrades" },
            { icon: Truck, title: "Instant Delivery", text: "15–60 min after payment" },
            { icon: ShieldCheck, title: "Full Warranty", text: "Free replacement on every plan" },
            { icon: Headset, title: "Human Support", text: "WhatsApp & email, 9am–11pm" },
          ].map((t) => (
            <div key={t.title} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-primary"><t.icon className="h-5 w-5" /></span>
              <div>
                <p className="text-sm font-bold">{t.title}</p>
                <p className="text-xs text-muted-foreground">{t.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        {/* ── Categories ── */}
        {settings.sections.categories && sortedCats.length > 0 && (
          <section className="py-14">
            <SectionHeading eyebrow="Browse" title="Shop by Category" subtitle="Everything genuine, everything instant — pick your category." linkTo="/shop" linkLabel="All products" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {sortedCats.map((c) => {
                const n = products.filter((p) => p.category === c.name && p.inStock).length;
                return (
                  <Link
                    key={c.id}
                    to={`/shop?cat=${encodeURIComponent(c.name)}`}
                    className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition hover:border-primary hover:shadow-md"
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-2xl">{c.icon}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold group-hover:text-primary">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{n} product{n === 1 ? "" : "s"}</p>
                    </div>
                    <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* ── Hot deals ── */}
        {settings.sections.deals && deals.length > 0 && (
          <section className="pb-14">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-accent px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-sale">Hot deals 🔥</p>
                <h2 className="text-2xl font-extrabold tracking-tight">Limited-time offers</h2>
              </div>
              <Countdown target={settings.deals.endsAt} />
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {deals.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}

        {/* ── Recently viewed (F28) ── */}
        {settings.sections.recent && recentProducts.length > 0 && (
          <section className="pb-14">
            <SectionHeading eyebrow="Pick up where you left" title="Recently viewed" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {recentProducts.map((p) => <ProductCard key={p!.id} product={p!} />)}
            </div>
          </section>
        )}

        {/* ── Best sellers ── */}
        {settings.sections.bestsellers && best.length > 0 && (
          <section className="pb-14">
            <SectionHeading eyebrow="Most loved" title="Best Sellers" subtitle="What everyone is buying right now." linkTo="/shop?sort=popularity" linkLabel="Show more" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {best.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </div>

      {/* ── How it works ── */}
      {settings.sections.howitworks && (
        <section className="border-y border-border bg-muted/50 py-14">
          <div className="mx-auto max-w-7xl px-4">
            <SectionHeading eyebrow="Simple & fast" title="How It Works" subtitle="From click to activation in four steps." />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { step: 1, title: "Choose product", text: "Pick a product and the plan you need — monthly, yearly or lifetime." },
                { step: 2, title: "Pay your way", text: "bKash, Nagad, Rocket, card or WhatsApp — whatever suits you." },
                { step: 3, title: "We verify", text: "Payment checked by our team in minutes and your order is confirmed." },
                { step: 4, title: "Get delivery", text: "Your key or subscription appears in My Orders — usually within an hour." },
              ].map((s) => (
                <Card key={s.step} className="relative overflow-hidden pt-6">
                  <span className="absolute -right-2 -top-4 text-7xl font-extrabold text-accent select-none">{s.step}</span>
                  <CardContent className="relative">
                    <CreditCard className="mb-3 h-6 w-6 text-primary" />
                    <p className="font-bold">{s.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4">
        {/* ── Testimonials ── */}
        {settings.sections.testimonials && activeTestimonials.length > 0 && (
          <section className="py-14">
            <SectionHeading eyebrow="Reviews" title="What Our Customers Say" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeTestimonials.slice(0, 6).map((t) => (
                <Card key={t.id} className="pt-6">
                  <CardContent>
                    <StarRating value={t.rating} />
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">“{t.text}”</p>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                        {t.name.slice(0, 1)}
                      </span>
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

        {/* ── Blog preview ── */}
        {settings.sections.blog && latestPosts.length > 0 && (
          <section className="pb-14">
            <SectionHeading eyebrow="Learn" title="From the Blog" linkTo="/blog" linkLabel="All posts" />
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
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Read more <ArrowRight className="h-3.5 w-3.5" /></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── FAQ preview ── */}
        {settings.sections.faq && activeFaqs.length > 0 && (
          <section className="pb-14">
            <SectionHeading eyebrow="Good to know" title="Frequently Asked Questions" linkTo="/faq" linkLabel="All FAQs" />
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

      {/* ── Newsletter ── */}
      {settings.sections.newsletter && (
        <section className="mx-auto max-w-7xl px-4 pb-4">
          <div className="hero-glow rounded-3xl px-6 py-12 text-center">
            <h2 className="text-2xl font-extrabold text-deep-foreground sm:text-3xl">Get deal alerts first</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-deep-muted">
              Join our newsletter — flash deals, price drops and free guides. No spam, ever.
            </p>
            <div className="mt-6"><NewsletterForm /></div>
          </div>
        </section>
      )}
    </div>
  );
}
