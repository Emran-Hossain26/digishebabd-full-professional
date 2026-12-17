// Site footer — real links only (every dead link from the old site is gone).

import { Link } from "react-router-dom";
import { Facebook, Mail, MapPin, Phone, Youtube, Zap } from "lucide-react";
import { useSettings } from "@/data/store";
import { useData } from "@/data/store";
import { PayBadges } from "@/lib/payment";
import { useBi } from "@/lib/bi";
import { softwareUrl, sortSoftware } from "@/lib/software";
import { serviceUrl, sortServices } from "@/lib/services";
import { serviceCategoryUrl, shopCategoryUrl } from "@/lib/slug";

export function Footer() {
  const s = useSettings();
  const software = sortSoftware(useData("software").filter((x) => x.published));
  const services = sortServices(useData("services").filter((x) => x.published && x.featured)).slice(0, 6);
  const { pick, tr } = useBi();
  const allServices = sortServices(useData("services").filter((x) => x.published));
  const serviceGroups = [...new Map(allServices.map((x) => [x.group.en, x.group])).values()];
  const shopCats = [...useData("categories")].sort((a, b) => a.order - b.order);

  const payMethods = [
    ...(s.payments.bkash.enabled ? (["bkash"] as const) : []),
    ...(s.payments.nagad.enabled ? (["nagad"] as const) : []),
    ...(s.payments.rocket.enabled ? (["rocket"] as const) : []),
    ...(s.payments.card.enabled ? (["card"] as const) : []),
    ...(s.payments.whatsapp.enabled ? (["whatsapp"] as const) : []),
  ];

  return (
    <footer className="mt-12 border-t border-border sm:mt-20 bg-deep text-deep-foreground">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:gap-10 sm:py-12 lg:grid-cols-6">
        <div className="col-span-2 lg:col-span-1">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Zap className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold">{s.siteName}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-deep-muted">
            {tr(
              "Business software for Bangladeshi organisations, and genuine digital licences and subscriptions.",
              "বাংলাদেশি প্রতিষ্ঠানের জন্য বিজনেস সফটওয়্যার, এবং আসল ডিজিটাল লাইসেন্স ও সাবস্ক্রিপশন।",
            )}
          </p>
          <div className="mt-4 flex gap-2">
            {s.socials.facebook && (
              <a href={s.socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="grid h-9 w-9 place-items-center rounded-lg bg-deep-card transition hover:bg-primary hover:text-primary-foreground">
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {s.socials.youtube && (
              <a href={s.socials.youtube} target="_blank" rel="noreferrer" aria-label="YouTube" className="grid h-9 w-9 place-items-center rounded-lg bg-deep-card transition hover:bg-primary hover:text-primary-foreground">
                <Youtube className="h-4 w-4" />
              </a>
            )}
            {s.socials.whatsapp && (
              <a href={s.socials.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid h-9 w-9 place-items-center rounded-lg bg-deep-card transition hover:bg-primary hover:text-primary-foreground">
                <Phone className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider">{tr("Software", "সফটওয়্যার")}</h3>
          <ul className="space-y-2 text-sm text-deep-muted">
            {software.map((x) => (
              <li key={x.id}><Link className="transition hover:text-deep-foreground" to={softwareUrl(x)}>{pick(x.name)}</Link></li>
            ))}
            <li><Link className="transition hover:text-deep-foreground" to="/demo">{tr("Book a demo", "ডেমো বুক করুন")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider">{tr("Services", "সেবা")}</h3>
          <ul className="space-y-2 text-sm text-deep-muted">
            {services.map((x) => (
              <li key={x.id}><Link className="transition hover:text-deep-foreground" to={serviceUrl(x)}>{pick(x.name)}</Link></li>
            ))}
            {serviceGroups.map((g) => (
              <li key={g.en}><Link className="transition hover:text-deep-foreground" to={serviceCategoryUrl(g.en)}>{pick(g)}</Link></li>
            ))}
            <li><Link className="transition hover:text-deep-foreground" to="/services">{tr("All services", "সব সেবা")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider">{tr("Quick Links", "দ্রুত লিংক")}</h3>
          <ul className="space-y-2 text-sm text-deep-muted">
            <li><Link className="transition hover:text-deep-foreground" to="/shop">Digital Shop</Link></li>
            {shopCats.map((c) => (
              <li key={c.id}><Link className="transition hover:text-deep-foreground" to={shopCategoryUrl(c.name)}>{c.name}</Link></li>
            ))}
            <li><Link className="transition hover:text-deep-foreground" to="/cart">Cart</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/track-order">Track Your Order</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/blog">Blog</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/faq">FAQ</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/contact">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider">Company</h3>
          <ul className="space-y-2 text-sm text-deep-muted">
            <li><Link className="transition hover:text-deep-foreground" to="/about">About Us</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/support">Support Us</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/page/how-to-order">How to Order</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/page/payment-methods">Payment Methods</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/page/refund">Refund Policy</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/page/terms">Terms & Conditions</Link></li>
            <li><Link className="transition hover:text-deep-foreground" to="/page/privacy">Privacy Policy</Link></li>
          </ul>
        </div>

        <div className="col-span-2 lg:col-span-1">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider">Get in Touch</h3>
          <ul className="space-y-2.5 text-sm text-deep-muted">
            <li className="flex items-start gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0" /> {s.contactPhone}</li>
            <li className="flex items-start gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0" /> {s.contactEmail}</li>
            <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {s.contactAddress}</li>
          </ul>
          <h3 className="mb-2 mt-5 text-sm font-bold uppercase tracking-wider">We Accept</h3>
          <PayBadges methods={payMethods} />
        </div>
      </div>

      <div className="border-t border-deep-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-deep-muted">
          <p>
            © {new Date().getFullYear()} {s.siteName}. All rights reserved.
            {" "}
            <a href="https://emranhossain-it.vercel.app/" target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-4 hover:underline">
              {tr("Founder: Md. Emran Hossain", "প্রতিষ্ঠাতা: মো. ইমরান হোসেন")}
            </a>
          </p>
          <p>{tr("Dhaka, Bangladesh", "ঢাকা, বাংলাদেশ")}</p>
        </div>
      </div>
    </footer>
  );
}
