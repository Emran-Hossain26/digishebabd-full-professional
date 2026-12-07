// ServiceCard: used on Home and the Services list.

import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Icon } from "@/lib/icons";
import { useBi } from "@/lib/bi";
import { servicePriceLabel, serviceUrl } from "@/lib/services";
import type { Service } from "@/data/types";

export function ServiceCard({ service }: { service: Service }) {
  const { pick, lang } = useBi();
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition hover:border-primary/60 hover:shadow-lg">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon name={service.icon} className="h-5 w-5" />
      </span>
      <h3 className="mt-4 text-base font-extrabold leading-snug tracking-tight">
        <Link to={serviceUrl(service)} className="hover:text-primary">{pick(service.name)}</Link>
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pick(service.tagline)}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <span className="text-xs font-semibold text-muted-foreground">{servicePriceLabel(service, lang)}</span>
        <Link to={serviceUrl(service)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          {lang === "bn" ? "বিস্তারিত" : "Details"} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
