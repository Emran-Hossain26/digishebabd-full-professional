// Support tickets admin (F6) — reply, close, filter.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { LifeBuoy, MailOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function SupportAdmin() {
  const tickets = useData("tickets");
  const { user } = useAuth();
  const [filter, setFilter] = useState<"open" | "answered" | "closed" | "all">("open");
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  const list = useMemo(
    () =>
      [...tickets]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .filter((x) => (filter === "all" ? true : x.status === filter)),
    [tickets, filter],
  );

  const counts = {
    open: tickets.filter((x) => x.status === "open").length,
    answered: tickets.filter((x) => x.status === "answered").length,
    closed: tickets.filter((x) => x.status === "closed").length,
  };

  const sendReply = async (id: string, close: boolean) => {
    const ticket = tickets.find((x) => x.id === id);
    if (!ticket) return;
    if (!close && reply.trim().length < 2) return toast.error("Write a reply first");
    const replies = close
      ? ticket.replies
      : [...ticket.replies, { by: user?.name ?? "Support", role: "staff" as const, text: reply.trim(), at: new Date().toISOString() }];
    await db.patch("tickets", id, { replies, status: close ? "closed" : "answered", updatedAt: new Date().toISOString() });
    await db.logActivity(user?.email ?? "system", close ? `Closed ticket ${ticket.code}` : `Replied to ticket ${ticket.code}`);
    setReply("");
    setOpenId(null);
    toast.success(close ? "Ticket closed" : "Reply sent — the customer sees it in their account");
  };

  return (
    <div>
      <AdminPageHeader
        title="Support Tickets"
        subtitle={`${counts.open} open · ${counts.answered} awaiting customer · ${counts.closed} closed`}
      />

      <div className="mb-4 flex gap-1.5">
        {(["open", "answered", "closed", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-bold capitalize transition",
              filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent",
            )}
          >
            {f} ({f === "all" ? tickets.length : counts[f]})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card className="pt-6">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <LifeBuoy className="h-8 w-8 text-muted-foreground" />
            <p className="font-bold">No {filter} tickets</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {list.map((x) => (
            <Card key={x.id} className="pt-0">
              <CardContent className="p-0">
                <button
                  className="flex w-full flex-wrap items-center gap-2 px-4 py-3 text-left hover:bg-muted/40"
                  onClick={() => setOpenId(openId === x.id ? null : x.id)}
                >
                  <span className="font-mono text-xs font-bold">{x.code}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{x.subject}</span>
                  <span className="text-xs text-muted-foreground">{x.name} · {x.email}</span>
                  <Badge
                    className={cn(
                      "border-transparent",
                      x.status === "open" && "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                      x.status === "answered" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
                    )}
                  >
                    {x.status}
                  </Badge>
                </button>
                {openId === x.id && (
                  <div className="space-y-3 border-t border-border px-4 py-4">
                    <div className="space-y-2">
                      {x.replies.map((r, i) => (
                        <div key={i} className={cn("rounded-xl px-3 py-2", r.role === "staff" ? "bg-accent" : "border border-border")}>
                          <p className="text-[11px] font-bold text-muted-foreground">{r.by} · {formatDateTime(r.at)}</p>
                          <p className="mt-1 text-sm">{r.text}</p>
                        </div>
                      ))}
                    </div>
                    {x.status !== "closed" ? (
                      <>
                        <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder="Write your reply — the customer sees it instantly…" />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => void sendReply(x.id, false)}><MailOpen className="h-3.5 w-3.5" /> Send reply</Button>
                          <Button size="sm" variant="outline" onClick={() => void sendReply(x.id, true)}>Close ticket</Button>
                        </div>
                      </>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => void db.patch("tickets", x.id, { status: "open", updatedAt: new Date().toISOString() })}>
                        Re-open
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
