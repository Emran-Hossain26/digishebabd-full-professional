// Pages admin — edit all policy/content pages with live preview.

import { useState } from "react";
import { toast } from "sonner";
import { Eye, FileText, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader } from "@/components/admin/bits";
import { Markdownish } from "@/components/site/markdown";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { formatDateTime } from "@/lib/format";

const SLUGS = [
  { slug: "about", label: "About Us" },
  { slug: "terms", label: "Terms & Conditions" },
  { slug: "privacy", label: "Privacy Policy" },
  { slug: "refund", label: "Refund & Replacement Policy" },
  { slug: "how-to-order", label: "How to Order" },
  { slug: "payment-methods", label: "Payment Methods" },
] as const;

export function PagesAdmin() {
  const pages = useData("pages");
  const { user } = useAuth();
  const [slug, setSlug] = useState<string>("about");
  const page = pages.find((p) => p.slug === slug);
  const [title, setTitle] = useState(page?.title ?? "");
  const [content, setContent] = useState(page?.content ?? "");
  const [preview, setPreview] = useState(false);
  const [dirtyKey, setDirtyKey] = useState(slug);

  // Reset form when switching pages
  if (slug !== dirtyKey) {
    setDirtyKey(slug);
    setTitle(pages.find((p) => p.slug === slug)?.title ?? "");
    setContent(pages.find((p) => p.slug === slug)?.content ?? "");
  }

  const save = async () => {
    if (!page) return;
    if (title.trim().length < 3) return toast.error("Title too short");
    await db.put("pages", { ...page, title: title.trim(), content: content.trim(), updatedAt: new Date().toISOString() });
    await db.logActivity(user?.email ?? "system", `Updated page ${slug}`);
    toast.success("Page saved — live on the site now");
  };

  return (
    <div>
      <AdminPageHeader title="Content Pages" subtitle="All policy & info pages — edits go live instantly" />

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {SLUGS.map((s) => {
            const p = pages.find((x) => x.slug === s.slug);
            return (
              <button
                key={s.slug}
                onClick={() => setSlug(s.slug)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition ${
                  slug === s.slug ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
                }`}
              >
                <FileText className="h-4 w-4 shrink-0" />
                {s.label}
                {p && <span className="ml-auto hidden text-[10px] opacity-70 lg:block">{formatDateTime(p.updatedAt).split(",")[0]}</span>}
              </button>
            );
          })}
        </nav>

        {page ? (
          <Card className="pt-6">
            <CardContent className="space-y-4">
              <div className="flex items-end justify-between gap-3">
                <div className="flex-1 space-y-1.5">
                  <Label>Page title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <Button variant="outline" onClick={() => setPreview(!preview)}>
                  <Eye className="h-4 w-4" /> {preview ? "Edit" : "Preview"}
                </Button>
              </div>

              {preview ? (
                <div className="min-h-80 rounded-xl border border-border p-5">
                  <h2 className="mb-2 text-xl font-extrabold">{title}</h2>
                  <Markdownish content={content} />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Content — supports ## headings, **bold**, - lists, --- rules</Label>
                  <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={18} className="font-mono text-xs" />
                </div>
              )}

              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Last updated {formatDateTime(page.updatedAt)}</p>
                <Button onClick={save}><Save className="h-4 w-4" /> Save page</Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="pt-6">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              This page doesn't exist in the database yet.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
