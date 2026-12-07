// Moderation — one queue for everything the public can submit: reviews, blog comments, new leads.

import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Check, MessageSquare, ShieldCheck, Star, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { StarRating } from "@/components/site/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { formatDateTime } from "@/lib/format";

function Empty({ text }: { text: string }) {
  return (
    <Card className="pt-6">
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        <ShieldCheck className="h-8 w-8 text-muted-foreground" />
        <p className="font-bold">Nothing waiting</p>
        <p className="text-sm text-muted-foreground">{text}</p>
      </CardContent>
    </Card>
  );
}

export function ModerationAdmin() {
  const reviews = useData("reviews");
  const comments = useData("comments");
  const posts = useData("posts");
  const products = useData("products");
  const leads = useData("leads");
  const { user } = useAuth();
  const actor = user?.email ?? "system";
  const [tab, setTab] = useState("reviews");

  const pendingReviews = reviews.filter((r) => !r.approved).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pendingComments = comments.filter((c) => !c.approved).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const newLeads = leads.filter((l) => l.status === "new");

  return (
    <div>
      <AdminPageHeader title="Moderation" subtitle="Approve or remove anything the public submits before it appears on the site" />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="reviews"><Star className="mr-1.5 h-4 w-4" /> Reviews {pendingReviews.length > 0 && <Badge className="ml-1 bg-sale text-white hover:bg-sale">{pendingReviews.length}</Badge>}</TabsTrigger>
          <TabsTrigger value="comments"><MessageSquare className="mr-1.5 h-4 w-4" /> Comments {pendingComments.length > 0 && <Badge className="ml-1 bg-sale text-white hover:bg-sale">{pendingComments.length}</Badge>}</TabsTrigger>
          <TabsTrigger value="leads">New leads {newLeads.length > 0 && <Badge className="ml-1 bg-sale text-white hover:bg-sale">{newLeads.length}</Badge>}</TabsTrigger>
        </TabsList>

        <TabsContent value="reviews" className="mt-4 space-y-3">
          {pendingReviews.length === 0 && <Empty text="New product reviews will wait here for approval." />}
          {pendingReviews.map((r) => (
            <Card key={r.id} className="pt-5">
              <CardContent>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">{r.userName}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(r.createdAt)} · {products.find((p) => p.id === r.productId)?.name ?? r.productId}</p>
                  </div>
                  <StarRating value={r.rating} size="h-3.5 w-3.5" />
                </div>
                <p className="mt-2.5 text-sm text-muted-foreground">{r.comment}</p>
                <div className="mt-3 flex justify-end gap-2">
                  <Button size="sm" onClick={async () => { await db.patch("reviews", r.id, { approved: true }); await db.logActivity(actor, "Approved review", r.userName); toast.success("Review approved"); }}><Check className="h-3.5 w-3.5" /> Approve</Button>
                  <ConfirmButton variant="outline" size="sm" confirmLabel="Reject" title="Reject this review?" description="It is removed permanently." onConfirm={async () => { await db.remove("reviews", r.id); await db.logActivity(actor, "Rejected review", r.userName); }}>
                    <X className="h-3.5 w-3.5 text-destructive" /> Reject
                  </ConfirmButton>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="comments" className="mt-4 space-y-3">
          {pendingComments.length === 0 && <Empty text="Blog comments will wait here for approval." />}
          {pendingComments.map((c) => (
            <Card key={c.id} className="pt-5">
              <CardContent>
                <p className="text-sm font-bold">{c.name}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(c.createdAt)} · {posts.find((p) => p.id === c.postId)?.title ?? c.postId}</p>
                <p className="mt-2.5 text-sm text-muted-foreground">{c.text}</p>
                <div className="mt-3 flex justify-end gap-2">
                  <Button size="sm" onClick={async () => { await db.patch("comments", c.id, { approved: true }); await db.logActivity(actor, "Approved comment", c.name); toast.success("Comment approved"); }}><Check className="h-3.5 w-3.5" /> Approve</Button>
                  <ConfirmButton variant="outline" size="sm" confirmLabel="Reject" title="Reject this comment?" description="It is removed permanently." onConfirm={async () => { await db.remove("comments", c.id); await db.logActivity(actor, "Rejected comment", c.name); }}>
                    <X className="h-3.5 w-3.5 text-destructive" /> Reject
                  </ConfirmButton>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="leads" className="mt-4 space-y-3">
          {newLeads.length === 0 && <Empty text="New demo and quote requests appear here until you act on them." />}
          {newLeads.map((l) => (
            <Card key={l.id} className="pt-5">
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">{l.name}{l.company ? ` · ${l.company}` : ""}</p>
                  <p className="text-xs text-muted-foreground">{l.softwareName ?? "General"} · {l.phone} · {formatDateTime(l.createdAt)}</p>
                </div>
                <Button size="sm" variant="outline" asChild><Link to="/admin/leads">Open in Leads</Link></Button>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
