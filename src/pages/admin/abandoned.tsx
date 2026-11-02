// Abandoned carts admin (F15) — shoppers who left items behind + nudge.

import { useMemo } from "react";
import { toast } from "sonner";
import { Clock, MessageCircle, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AdminPageHeader } from "@/components/admin/bits";
import { db, useData, useSettings } from "@/data/store";
import { useAuth } from "@/context/auth";
import { timeAgo, tk } from "@/lib/format";

export function AbandonedAdmin() {
  const snapshots = useData("cartSnapshots");
  const settings = useSettings();
  const { user } = useAuth();

  const carts = useMemo(
    () =>
      [...snapshots]
        .filter((s) => s.items.length > 0)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [snapshots],
  );
  const stale = carts.filter((c) => Date.now() - new Date(c.updatedAt).getTime() > settings.abandonedCart.remindAfterHours * 3_600_000);
  const potentialValue = stale.reduce((s, c) => s + c.value, 0);

  const remind = async (contact: string | undefined, value: number) => {
    const to = contact?.trim();
    if (!to) {
      toast.error("No contact info on this cart (guest without email)");
      return;
    }
    const link = `https://wa.me/${to.replace(/\D/g, "").replace(/^880/, "").padStart(13, "880")}?text=${encodeURIComponent(
      `Hi! You left ৳${value.toLocaleString("en-US")} worth of items in your ${settings.siteName} cart. Complete your order — we deliver within the hour! 🚀`,
    )}`;
    window.open(link, "_blank");
    await db.logActivity(user?.email ?? "system", "Abandoned-cart reminder sent", to);
    toast.success("Reminder opened in WhatsApp");
  };

  return (
    <div>
      <AdminPageHeader
        title="Abandoned Carts"
        subtitle={
          settings.abandonedCart.enabled
            ? `Carts idle for over ${settings.abandonedCart.remindAfterHours}h · ৳${potentialValue.toLocaleString("en-US")} recoverable`
            : "Feature disabled in Settings → Marketing"
        }
      />

      {stale.length === 0 ? (
        <Card className="pt-6">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <ShoppingBag className="h-8 w-8 text-muted-foreground" />
            <p className="font-bold">No abandoned carts right now</p>
            <p className="text-sm text-muted-foreground">Carts appear here when shoppers leave items without checking out.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {stale.map((c) => (
            <Card key={c.id} className="pt-4">
              <CardContent className="flex flex-wrap items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Clock className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">
                    {c.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {c.contact ?? "guest — no contact"} · left {timeAgo(c.updatedAt)}
                  </p>
                </div>
                <Badge variant="secondary">{tk(c.value)}</Badge>
                {c.reminded ? (
                  <Badge variant="outline">reminded ✓</Badge>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => void remind(c.contact, c.value)}>
                    <MessageCircle className="h-3.5 w-3.5" /> Nudge
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
