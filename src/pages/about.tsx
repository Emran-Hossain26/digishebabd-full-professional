// About page — content editable in Admin → Content → Pages.

import { Markdownish } from "@/components/site/markdown";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { EmptyState } from "@/components/site/bits";

export function AboutPage() {
  const pages = useData("pages");
  const page = pages.find((p) => p.slug === "about");
  usePageMeta("About Us", "Digital Sheba BD builds business software for Bangladeshi organisations and sells genuine digital licences and subscriptions.");

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">About Us</h1>
      {page ? (
        <div className="mt-4 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <Markdownish content={page.content} />
        </div>
      ) : (
        <EmptyState title="Content coming soon" text="The about page hasn't been written yet." />
      )}
    </div>
  );
}
