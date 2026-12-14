// SoftwareCard — used on Home and the Software list.

import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/lib/icons";
import { useBi } from "@/lib/bi";
import { STATUS_LABEL, hasPrice, planPriceLabel, softwareUrl } from "@/lib/software";
import { useDemoHref } from "@/lib/use-demo-link";
import type { Software } from "@/data/types";

export function SoftwareCard({ software }: { software: Software }) {
  const { pick, tr, lang } = useBi();
  const demoHref = useDemoHref();
  const priced = software.plans.filter(hasPrice).sort((a, b) => a.price! - b.price!)[0];
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition hover:border-primary/60 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon name={software.icon} className="h-6 w-6" />
        </span>
        <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          {pick(STATUS_LABEL[software.status])}
        </span>
      </div>

      <p className="mt-5 text-[11px] font-bold uppercase tracking-widest text-primary">{pick(software.category)}</p>
      <h3 className="mt-1 text-lg font-extrabold leading-snug tracking-tight">
        <Link to={softwareUrl(software)} className="hover:text-primary">
          {pick(software.name)}
        </Link>
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pick(software.tagline)}</p>

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={tr("Key modules", "প্রধান মডিউল")}>
        {software.modules.slice(0, 4).map((mod) => (
          <li key={mod.name.en} className="rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
            {pick(mod.name)}
          </li>
        ))}
        {software.modules.length > 4 && (
          <li className="rounded-md px-2 py-1 text-[11px] font-semibold text-primary">
            +{software.modules.length - 4} {tr("more", "আরও")}
          </li>
        )}
      </ul>

      <p className="mt-5 text-sm font-semibold">
        {priced ? (
          <>
            <span className="text-xs font-medium text-muted-foreground">{tr("From", "শুরু")} </span>
            {planPriceLabel(priced, lang)}
          </>
        ) : (
          <span className="text-muted-foreground">{tr("Contract for price", "চুক্তি সাপেক্ষে মূল্য")}</span>
        )}
      </p>

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Button asChild size="sm">
          <Link to={softwareUrl(software)}>
            {tr("Details", "বিস্তারিত")} <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        {software.demoUrl && (
          <Button asChild size="sm" variant="outline">
            <a href={demoHref(software)} target="_blank" rel="noopener">
              {tr("Live demo", "লাইভ ডেমো")} <ExternalLink className="h-3.5 w-3.5" />
              <span className="sr-only">{tr("(opens in a new tab)", "(নতুন ট্যাবে খুলবে)")}</span>
            </a>
          </Button>
        )}
      </div>
    </article>
  );
}
