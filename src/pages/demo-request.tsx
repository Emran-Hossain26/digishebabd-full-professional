// Book a demo / request a quote. Also lists every live demo.

import { ExternalLink, Mail, MessageCircle, Phone } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { LeadForm } from "@/components/site/lead-form";
import { Icon } from "@/lib/icons";
import { useData, useSettings } from "@/data/store";
import { useBi } from "@/lib/bi";
import { usePageMeta } from "@/lib/seo";
import { sortSoftware } from "@/lib/software";
import { useDemoHref } from "@/lib/use-demo-link";

export function DemoRequestPage() {
  const demoHref = useDemoHref();
  const { pick, tr } = useBi();
  const s = useSettings();
  const software = sortSoftware(useData("software").filter((x) => x.published && x.demoUrl));
  const [params] = useSearchParams();
  const chosen = software.find((x) => x.slug === params.get("software"));
  const chosenService = useData("services").find((x) => x.published && x.slug === params.get("service"));
  const t = params.get("type");
  const defaultType = t === "quote" || t === "enquiry" || t === "demo" ? t : undefined;
  usePageMeta(
    "Book a software demo or request a quote",
    "Book a live walkthrough or request a quote for HRMS, office intranet, canteen, IT management and newspaper circulation software in Bangladesh.",
    undefined,
    { path: "/demo" },
  );

  const contacts = [
    { icon: Phone, label: s.contactPhone, href: `tel:${s.contactPhone}` },
    { icon: Mail, label: s.contactEmail, href: `mailto:${s.contactEmail}` },
    ...(s.socials.whatsapp ? [{ icon: MessageCircle, label: "WhatsApp", href: s.socials.whatsapp }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">{tr("Get in touch", "যোগাযোগ")}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{tr("Book a demo or request a quote", "ডেমো বুক করুন বা কোটেশন চান")}</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          {tr(
            "A short walkthrough with sample data, in Bangla or English, with no obligation. Prices are agreed by contract once we understand your team and modules.",
            "নমুনা তথ্য দিয়ে বাংলা বা ইংরেজিতে একটি সংক্ষিপ্ত ওয়াকথ্রু, কোনো বাধ্যবাধকতা ছাড়াই। আপনার দল ও মডিউল বুঝে চুক্তির মাধ্যমে মূল্য ঠিক হয়।",
          )}
        </p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <LeadForm key={`${chosen?.id ?? "any"}-${chosenService?.id ?? ""}-${defaultType ?? ""}`} software={chosen} service={chosenService} defaultType={defaultType} idPrefix="demo" />
        </div>
        <aside className="space-y-8">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">{tr("Reach us directly", "সরাসরি যোগাযোগ")}</h2>
            <ul className="mt-3 space-y-2">
              {contacts.map((c) => (
                <li key={c.href}>
                  <a href={c.href} className="flex items-center gap-3 rounded-xl border border-border p-3.5 text-sm font-semibold transition hover:border-primary">
                    <c.icon className="h-4 w-4 text-primary" aria-hidden="true" /> {c.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">{s.contactAddress}</p>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">{tr("Open a demo yourself", "নিজে ডেমো খুলে দেখুন")}</h2>
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
              {software.map((x) => (
                <li key={x.id}>
                  <a href={demoHref(x)} target="_blank" rel="noopener" className="flex items-center gap-3 p-3.5 text-sm font-semibold transition hover:bg-muted/60">
                    <Icon name={x.icon} className="h-4 w-4 text-primary" />
                    <span className="flex-1">{pick(x.name)}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="sr-only">{tr("(opens in a new tab)", "(নতুন ট্যাবে খুলবে)")}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              <Link to="/software" className="font-semibold text-primary hover:underline">{tr("See all software", "সব সফটওয়্যার দেখুন")}</Link>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
