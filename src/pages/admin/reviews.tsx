// Reviews moderation — approve / reject customer reviews.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { StarRating } from "@/components/site/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { formatDateTime } from "@/lib/format";
import type { Review } from "@/data/types";

export function ReviewsAdmin() {
  const reviews = useData("reviews");
  const products = useData("products");
  const { user } = useAuth();
  const [tab, setTab] = useState<"pending" | "approved">("pending");

  const list = useMemo(
    () =>
      reviews
        .filter((r) => (tab === "pending" ? !r.approved : r.approved))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviews, tab],
  );

  const approve = async (r: Review) => {
    await db.patch("reviews", r.id, { approved: true });
    await db.logActivity(user?.email ?? "system", `Approved review by ${r.userName}`);
    toast.success("Review approved — now visible on the product");
  };

  const reject = async (r: Review) => {
    await db.remove("reviews", r.id);
    await db.logActivity(user?.email ?? "system", `Rejected review by ${r.userName}`);
    toast("Review rejected and removed");
  };

  return (
    <div>
      <AdminPageHeader
        title="Reviews"
        subtitle={`${reviews.filter((r) => !r.approved).length} awaiting moderation · ${reviews.filter((r) => r.approved).length} published`}
      />

      <div className="mb-4 flex gap-1.5">
        {(["pending", "approved"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
              tab === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
            }`}
          >
            {t} ({reviews.filter((r) => (t === "pending" ? !r.approved : r.approved)).length})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card className="pt-6">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Star className="h-8 w-8 text-muted-foreground" />
            <p className="font-bold">No {tab} reviews</p>
            {tab === "pending" && <p className="text-sm text-muted-foreground">New customer reviews land here for approval.</p>}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => {
            const product = products.find((p) => p.id === r.productId);
            return (
              <Card key={r.id} className="pt-5">
                <CardContent>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">{r.userName.slice(0, 1)}</span>
                      <div>
                        <p className="text-sm font-bold">{r.userName}</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(r.createdAt)}</p>
                      </div>
                    </div>
                    <StarRating value={r.rating} size="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-2.5 text-sm text-muted-foreground">"{r.comment}"</p>
                  <p className="mt-2 text-xs font-semibold text-primary">on {product?.name ?? r.productId}</p>
                  <div className="mt-3 flex justify-end gap-2">
                    {!r.approved ? (
                      <>
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => approve(r)}><Check className="h-3.5 w-3.5" /> Approve</Button>
                        <ConfirmButton
                          variant="outline"
                          size="sm"
                          confirmLabel="Reject"
                          title="Reject this review?"
                          description="It will be removed permanently."
                          onConfirm={() => reject(r)}
                        >
                          <X className="h-3.5 w-3.5 text-destructive" /> Reject
                        </ConfirmButton>
                      </>
                    ) : (
                      <ConfirmButton
                        variant="outline"
                        size="sm"
                        confirmLabel="Delete review"
                        title="Delete this published review?"
                        onConfirm={() => reject(r)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" /> Delete
                      </ConfirmButton>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
