// Generic editable content page (/page/:slug) — terms, privacy, refund,
// how-to-order, payment-methods. Content managed in Admin → Content → Pages.

import { Link, useParams } from "react-router-dom";
import { FileText } from "lucide-react";
import { Markdownish } from "@/components/site/markdown";
import { EmptyState } from "@/components/site/bits";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { formatDate } from "@/lib/format";

const TITLES: Record<string, string> = {
  terms: "Terms & Conditions",
  privacy: "Privacy Policy",
  refund: "Refund & Replacement Policy",
  "how-to-order": "How to Order",
  "payment-methods": "Payment Methods",
};

const clip158 = (s: string) => { const t = s.replace(/[#*_`>\[\]()-]+/g, " ").replace(/\s+/g, " ").trim(); return t.length > 158 ? `${t.slice(0, 157).trimEnd()}…` : t; };
export function ContentPage() {
  const { slug } = useParams<{ slug: string }>();
  const pages = useData("pages");
  const page = pages.find((p) => p.slug === slug);
  usePageMeta(page?.title ?? TITLES[slug ?? ""] ?? "Information", page ? clip158(page.content) : undefined, undefined, { noindex: !page });

  if (!page) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Page not found"
          text="This page doesn't exist or hasn't been set up yet."
          actionLabel="Back to home"
          actionTo="/"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{page.title}</h1>
      <p className="mt-1 text-xs text-muted-foreground">Last updated {formatDate(page.updatedAt)}</p>
      <div className="mt-4 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <Markdownish content={page.content} />
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Questions? <Link to="/contact" className="font-semibold text-primary underline">Contact us</Link> — we reply fast.
      </p>
    </div>
  );
}
