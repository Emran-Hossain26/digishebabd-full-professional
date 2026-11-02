// Blog admin — create/edit/publish posts with slug + tags.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { MessageSquare, Newspaper, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { slugify, uid } from "@/data/ids";
import { formatDate } from "@/lib/format";
import type { BlogPost } from "@/data/types";

export function BlogAdmin() {
  const posts = useData("posts");
  const comments = useData("comments");
  const { user } = useAuth();
  const [editing, setEditing] = useState<BlogPost | "new" | null>(null);

  const sorted = useMemo(() => [...posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [posts]);

  return (
    <div>
      <AdminPageHeader
        title="Blog"
        subtitle={`${posts.filter((p) => p.published).length} published of ${posts.length}`}
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New post</Button>}
      />

      <Tabs defaultValue="posts">
        <TabsList>
          <TabsTrigger value="posts"><Newspaper className="mr-1.5 h-4 w-4" /> Posts</TabsTrigger>
          <TabsTrigger value="comments"><MessageSquare className="mr-1.5 h-4 w-4" /> Comments ({comments.filter((c) => !c.approved).length})</TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="mt-4 space-y-2.5">
        {sorted.map((p) => (
          <Card key={p.id} className="pt-4">
            <CardContent className="flex flex-wrap items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-primary to-deep text-lg font-extrabold text-white">
                {p.cover ? <img src={p.cover} alt="" className="h-full w-full object-cover" /> : p.title.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-bold">
                  <span className="truncate">{p.title}</span>
                  {p.published ? <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Published</Badge> : <Badge variant="secondary">Draft</Badge>}
                </p>
                <p className="truncate text-xs text-muted-foreground">/blog/{p.slug} · {formatDate(p.createdAt)} · {p.tags.join(", ")}</p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" className="h-8" onClick={() => setEditing(p)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                <ConfirmButton
                  variant="ghost"
                  size="sm"
                  className="h-8 text-destructive hover:text-destructive"
                  onConfirm={async () => { await db.remove("posts", p.id); await db.logActivity(user?.email ?? "system", `Deleted post ${p.title}`); toast.success("Post deleted"); }}
                  title={`Delete "${p.title}"?`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </ConfirmButton>
              </div>
            </CardContent>
          </Card>
        ))}
        {sorted.length === 0 && (
          <Card className="pt-6">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <Newspaper className="h-8 w-8 text-muted-foreground" />
              <p className="font-bold">No posts yet — share your first guide!</p>
            </CardContent>
          </Card>
        )}
        </TabsContent>

        <TabsContent value="comments" className="mt-4 space-y-2.5">
          {[...comments].sort((a, b) => Number(a.approved) - Number(b.approved) || b.createdAt.localeCompare(a.createdAt)).map((c) => (
            <Card key={c.id} className="pt-4">
              <CardContent className="flex flex-wrap items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">{c.name.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{c.name} <span className="text-xs font-normal text-muted-foreground">on {posts.find((x) => x.id === c.postId)?.title ?? c.postId}</span></p>
                  <p className="truncate text-xs text-muted-foreground">{c.text}</p>
                </div>
                {c.approved ? (
                  <>
                    <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Published</Badge>
                    <ConfirmButton
                      variant="outline"
                      size="sm"
                      confirmLabel="Delete"
                      title="Delete this comment?"
                      onConfirm={async () => { await db.remove("comments", c.id); toast.success("Comment deleted"); }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </ConfirmButton>
                  </>
                ) : (
                  <>
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={async () => { await db.patch("comments", c.id, { approved: true }); toast.success("Comment approved"); }}>Approve</Button>
                    <ConfirmButton
                      variant="outline"
                      size="sm"
                      confirmLabel="Reject"
                      title="Reject this comment?"
                      onConfirm={async () => { await db.remove("comments", c.id); toast("Comment rejected"); }}
                    >
                      <X className="h-3.5 w-3.5 text-destructive" /> Reject
                    </ConfirmButton>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {editing && <PostDialog post={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function PostDialog({ post, onClose }: { post: BlogPost | null; onClose: () => void }) {
  const { user } = useAuth();
  const isNew = post === null;
  const [form, setForm] = useState<BlogPost>(
    post ?? {
      id: uid("post"),
      slug: "",
      title: "",
      cover: undefined,
      excerpt: "",
      content: "",
      tags: [],
      published: false,
      createdAt: new Date().toISOString(),
    },
  );
  const [tagsText, setTagsText] = useState((post?.tags ?? []).join(", "));

  const save = async () => {
    if (form.title.trim().length < 5) return toast.error("Title too short");
    const slug = (form.slug.trim() || slugify(form.title)) || uid("post");
    if (form.content.trim().length < 20) return toast.error("Content is too short");
    const final: BlogPost = {
      ...form,
      slug,
      title: form.title.trim(),
      cover: form.cover?.trim() || undefined,
      excerpt: form.excerpt.trim() || `${form.content.trim().slice(0, 120)}…`,
      content: form.content.trim(),
      tags: tagsText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    };
    await db.put("posts", final);
    await db.logActivity(user?.email ?? "system", `${isNew ? "Created" : "Updated"} blog post ${final.title}`);
    toast.success("Post saved");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{isNew ? "New post" : "Edit post"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Slug (auto from title if empty)</Label>
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} placeholder="my-post-slug" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Cover image URL (optional)</Label>
              <Input value={form.cover ?? ""} onChange={(e) => setForm({ ...form, cover: e.target.value })} placeholder="https://…" />
            </div>
            <div className="space-y-1.5">
              <Label>Tags (comma separated)</Label>
              <Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="guide, bkash" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Excerpt (auto-generated if empty)</Label>
            <Textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label>Content — supports ## headings, **bold**, - lists, ---</Label>
            <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={12} className="font-mono text-xs" />
          </div>
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={form.published} onCheckedChange={(v) => setForm({ ...form, published: v })} /> Published — visible on the blog
          </Label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save post</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
