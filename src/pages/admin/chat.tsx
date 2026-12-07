// Chat inbox - conversations that customers start from their account.

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCheck, MessagesSquare, RotateCcw, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AdminPageHeader } from "@/components/admin/bits";
import { ChatThread } from "@/components/chat/chat-thread";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { markChatRead, sendChatMessage, unreadForStaff } from "@/lib/chat";
import { timeAgo } from "@/lib/format";

type Filter = "open" | "unread" | "closed" | "all";

export function ChatAdmin() {
  const chats = useData("chats");
  const messages = useData("chatMessages");
  const { user } = useAuth();
  const [filter, setFilter] = useState<Filter>("open");
  const [selected, setSelected] = useState<string | null>(null);
  const actor = user?.email ?? "system";

  const sorted = useMemo(() => [...chats].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt)), [chats]);
  const list = sorted.filter((c) => (filter === "all" ? true : filter === "unread" ? c.status === "open" && !c.staffRead : c.status === filter));
  const active = chats.find((c) => c.id === selected) ?? list[0] ?? null;

  useEffect(() => {
    if (active && !active.staffRead) void markChatRead(active, "staff");
  }, [active]);

  const setStatus = async (status: "open" | "closed") => {
    if (!active) return;
    await db.patch("chats", active.id, { status });
    await db.logActivity(actor, status === "closed" ? "Closed chat" : "Reopened chat", active.userName);
    toast.success(status === "closed" ? "Conversation closed" : "Conversation reopened");
  };

  const assignMe = async () => {
    if (!active) return;
    await db.patch("chats", active.id, { assignedTo: actor });
    toast.success("Assigned to you");
  };

  const filters: { id: Filter; label: string }[] = [
    { id: "open", label: "Open" },
    { id: "unread", label: `Unread (${unreadForStaff(chats)})` },
    { id: "closed", label: "Closed" },
    { id: "all", label: "All" },
  ];

  return (
    <div>
      <AdminPageHeader title="Chat" subtitle="Conversations started by signed-in customers. Replies appear in their account." />
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter conversations">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${filter === f.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card className="grid overflow-hidden p-0 md:grid-cols-[300px_1fr]">
        <ul className="max-h-72 overflow-y-auto border-b border-border md:max-h-[560px] md:border-b-0 md:border-r">
          {list.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setSelected(c.id)}
                className={`w-full border-b border-border px-3.5 py-3 text-left text-sm transition hover:bg-muted/60 ${active?.id === c.id ? "bg-accent" : ""}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold">{c.userName}</span>
                  {c.status === "open" && !c.staffRead && <Badge className="bg-sale text-white hover:bg-sale">New</Badge>}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{c.subject}</span>
                <span className="text-[11px] text-muted-foreground">{timeAgo(c.lastMessageAt)}{c.assignedTo ? ` · ${c.assignedTo.split("@")[0]}` : ""}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && (
            <li className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <MessagesSquare className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-bold">No conversations here</p>
              <p className="text-xs text-muted-foreground">New chats from customers appear in this list.</p>
            </li>
          )}
        </ul>

        <div className="min-w-0">
          {active ? (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{active.userName} <span className="font-normal text-muted-foreground">· {active.userEmail}</span></p>
                  <p className="text-xs text-muted-foreground">{active.subject}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => void assignMe()} disabled={active.assignedTo === actor}><UserCheck className="h-3.5 w-3.5" /> Assign to me</Button>
                {active.status === "open" ? (
                  <Button size="sm" variant="outline" onClick={() => void setStatus("closed")}><CheckCheck className="h-3.5 w-3.5" /> Close</Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => void setStatus("open")}><RotateCcw className="h-3.5 w-3.5" /> Reopen</Button>
                )}
              </div>
              <ChatThread chat={active} messages={messages} side="staff" onSend={(text) => sendChatMessage(active, user?.name ?? "Support", "staff", text)} />
            </>
          ) : (
            <p className="grid min-h-[320px] place-items-center text-sm text-muted-foreground">Select a conversation</p>
          )}
        </div>
      </Card>
    </div>
  );
}
