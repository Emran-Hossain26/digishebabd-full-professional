// Blog list — admin-managed posts.

import { Link } from "react-router-dom";
import { ArrowRight, Newspaper } from "lucide-react";
import { EmptyState } from "@/components/site/bits";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { formatDate } from "@/lib/format";

export function BlogPage() {
  const posts = useData("posts");
  usePageMeta("Blog", "Guides and practical notes on business software, payments and digital licences from Digital Sheba BD.");
  const published = posts.filter((p) => p.published).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Blog</h1>
        <p className="mt-2 text-muted-foreground">Guides and practical notes on business software, payments and digital licences.</p>
      </div>

      {published.length === 0 ? (
        <EmptyState className="mt-10" icon={<Newspaper className="h-6 w-6" />} title="No posts yet" text="New guides are on the way." />
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {published.map((p) => (
            <Link key={p.id} to={`/blog/${p.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:border-primary hover:shadow-lg">
              <div className="h-40 w-full overflow-hidden bg-gradient-to-br from-primary to-deep">
                {p.cover ? (
                  <img src={p.cover} alt={p.title} className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="grid h-full place-items-center text-4xl font-extrabold text-white/80">{p.title.slice(0, 1)}</div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <span key={t} className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-foreground">{t}</span>
                  ))}
                </div>
                <h2 className="mt-2.5 line-clamp-2 font-bold leading-snug group-hover:text-primary">{p.title}</h2>
                <p className="mt-1.5 line-clamp-3 text-sm text-muted-foreground">{p.excerpt}</p>
                <div className="mt-auto flex items-center justify-between pt-4 text-xs text-muted-foreground">
                  <span>{formatDate(p.createdAt)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">Read <ArrowRight className="h-3.5 w-3.5" /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
