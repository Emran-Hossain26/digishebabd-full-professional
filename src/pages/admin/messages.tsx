// Messages inbox (contact form) + newsletter subscribers with CSV export.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Mail, MailOpen, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { db, useData } from "@/data/store";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { ContactMessage } from "@/data/types";

export function MessagesAdmin() {
  const messages = useData("messages");
  const subscribers = useData("subscribers");
  const [openId, setOpenId] = useState<string | null>(null);

  const sorted = useMemo(() => [...messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [messages]);
  const unread = messages.filter((m) => !m.read).length;

  const openMessage = async (m: ContactMessage) => {
    setOpenId(m.id === openId ? null : m.id);
    if (!m.read) await db.patch("messages", m.id, { read: true });
  };

  const exportSubs = () => {
    const rows = ["email,subscribed_at", ...subscribers.map((s) => `${s.email},${s.createdAt}`)].join("\n");
    const blob = new Blob([rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `digisheba-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${subscribers.length} subscribers`);
  };

  return (
    <div>
      <AdminPageHeader title="Messages & Subscribers" subtitle={`${unread} unread of ${messages.length} messages · ${subscribers.length} newsletter subscribers`} />

      <Tabs defaultValue="inbox">
        <TabsList>
          <TabsTrigger value="inbox"><Mail className="mr-1.5 h-4 w-4" /> Inbox {unread > 0 && <Badge className="ml-1 bg-sale text-white hover:bg-sale">{unread}</Badge>}</TabsTrigger>
          <TabsTrigger value="subs">Subscribers ({subscribers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="mt-4 space-y-2.5">
          {sorted.length === 0 && (
            <Card className="pt-6">
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <MailOpen className="h-8 w-8 text-muted-foreground" />
                <p className="font-bold">Inbox is empty</p>
                <p className="text-sm text-muted-foreground">Contact-form messages will appear here.</p>
              </CardContent>
            </Card>
          )}
          {sorted.map((m) => (
            <Card key={m.id} className="pt-0">
              <CardContent className="p-0">
                <button onClick={() => openMessage(m)} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left hover:bg-muted/40">
                  {m.read ? <MailOpen className="h-4 w-4 shrink-0 text-muted-foreground" /> : <Mail className="h-4 w-4 shrink-0 text-primary" />}
                  <span className={`min-w-0 flex-1 truncate text-sm ${m.read ? "text-muted-foreground" : "font-bold"}`}>
                    {m.subject}
                  </span>
                  <span className="text-xs text-muted-foreground">{m.name} · {m.email}</span>
                  <span className="text-xs text-muted-foreground">{timeAgo(m.createdAt)}</span>
                  <ConfirmButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onConfirm={async () => { await db.remove("messages", m.id); toast.success("Message deleted"); }}
                    title="Delete this message?"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </ConfirmButton>
                </button>
                {openId === m.id && (
                  <div className="border-t border-border bg-muted/30 px-4 py-4">
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{m.message}</p>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="outline" asChild>
                        <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`}><Mail className="h-3.5 w-3.5" /> Reply by email</a>
                      </Button>
                      <span className="self-center text-xs text-muted-foreground">Received {formatDateTime(m.createdAt)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="subs" className="mt-4">
          <Card className="pt-0">
            <CardContent className="p-0">
              <div className="flex items-center justify-between px-4 py-3">
                <p className="text-sm font-bold">{subscribers.length} subscribers</p>
                <Button size="sm" variant="outline" onClick={exportSubs} disabled={subscribers.length === 0}>
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
              </div>
              <div className="max-h-96 overflow-y-auto border-t">
                {subscribers.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">No subscribers yet.</p>}
                {[...subscribers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((s) => (
                  <div key={s.id} className="flex items-center justify-between border-b px-4 py-2.5 text-sm last:border-0">
                    <span className="font-medium">{s.email}</span>
                    <span className="text-xs text-muted-foreground">{formatDateTime(s.createdAt)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
