// Single blog post.

import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MessageSquare, Newspaper, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Markdownish } from "@/components/site/markdown";
import { EmptyState } from "@/components/site/bits";
import { db, useData, useSettings } from "@/data/store";
import { uid } from "@/data/ids";
import { useAuth } from "@/context/auth";
import { toast } from "sonner";
import { useState } from "react";
import { usePageMeta } from "@/lib/seo";
import { formatDate } from "@/lib/format";

const clip158 = (s: string) => { const t = s.replace(/[#*_`>\[\]()-]+/g, " ").replace(/\s+/g, " ").trim(); return t.length > 158 ? `${t.slice(0, 157).trimEnd()}…` : t; };
export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const posts = useData("posts");
  const settings = useSettings();
  const post = posts.find((p) => p.slug === slug && p.published);
  usePageMeta(post?.title ?? "Blog", post ? clip158(post.excerpt || post.content) : undefined, post?.cover, { type: "article", noindex: !post });

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Newspaper className="h-6 w-6" />}
          title="Post not found"
          text="It may have been unpublished or renamed."
          actionLabel="All posts"
          actionTo="/blog"
        />
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
        <Link to="/blog"><ArrowLeft className="h-4 w-4" /> All posts</Link>
      </Button>

      <div className="flex flex-wrap gap-1.5">
        {post.tags.map((t) => (
          <span key={t} className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-accent-foreground">{t}</span>
        ))}
      </div>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{post.title}</h1>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarDays className="h-4 w-4" /> {formatDate(post.createdAt)}
      </p>

      {post.cover && (
        <img src={post.cover} alt={post.title} className="mt-6 max-h-96 w-full rounded-2xl object-cover" />
      )}

      <div className="mt-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <p className="mb-4 border-l-4 border-primary pl-4 text-base font-medium text-foreground">{post.excerpt}</p>
        <Markdownish content={post.content} />
      </div>

      {settings.blogComments.enabled && <CommentSection postId={post.id} />}
    </article>
  );
}

function CommentSection({ postId }: { postId: string }) {
  const comments = useData("comments");
  const settings = useSettings();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const approved = comments.filter((c) => c.postId === postId && c.approved).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const minePending = user ? comments.filter((c) => c.postId === postId && c.userId === user.id && !c.approved) : [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 3) return toast.error("Write a bit more");
    await db.put("comments", {
      id: uid("cmt"),
      postId,
      name: user?.name ?? "Guest",
      userId: user?.id,
      text: text.trim(),
      approved: false,
      createdAt: new Date().toISOString(),
    });
    setText("");
    toast.success("Thanks! Your comment appears after moderation.");
  };

  return (
    <section className="mt-8">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold"><MessageSquare className="h-5 w-5 text-primary" /> Comments ({approved.length})</h2>
      <form onSubmit={submit} className="mb-5 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={user ? "Share your thoughts…" : "Sign in to comment"}
          className="h-11 flex-1 rounded-xl border border-border bg-card px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <Button type="submit" className="shrink-0"><Send className="h-4 w-4" /> Comment</Button>
      </form>
      {minePending.length > 0 && <p className="mb-3 text-xs font-semibold text-amber-600 dark:text-amber-400">Your comment(s) awaiting moderation: {minePending.length}</p>}
      <div className="space-y-3">
        {approved.map((c) => (
          <div key={c.id} className="rounded-xl border border-border p-4">
            <p className="text-sm font-bold">{c.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
