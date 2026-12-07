// "Chat" tab of the customer account: start a conversation, read replies from the moderators.

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { MessageSquarePlus, MessagesSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ChatThread } from "@/components/chat/chat-thread";
import { useData } from "@/data/store";
import { CHAT_TOPICS, markChatRead, openChat, sendChatMessage } from "@/lib/chat";
import { timeAgo } from "@/lib/format";
import type { User } from "@/data/types";

export function CustomerChat({ me }: { me: User }) {
  const allChats = useData("chats");
  const messages = useData("chatMessages");
  const chats = useMemo(
    () => allChats.filter((c) => c.userId === me.id).sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt)),
    [allChats, me.id],
  );
  const [selected, setSelected] = useState<string | "new" | null>(null);
  const [topic, setTopic] = useState<string>(CHAT_TOPICS[0]);
  const [first, setFirst] = useState("");
  const [busy, setBusy] = useState(false);

  const active = selected === "new" ? null : chats.find((c) => c.id === (selected ?? chats[0]?.id));
  const creating = selected === "new" || chats.length === 0;

  useEffect(() => {
    if (active && !active.userRead) void markChatRead(active, "user");
  }, [active]);

  const start = async () => {
    if (!first.trim()) return;
    setBusy(true);
    try {
      const chat = await openChat(me, topic, first);
      setFirst("");
      setSelected(chat.id);
      toast.success("Message sent. We usually reply within working hours.");
    } catch (e) {
      toast.error((e as Error).message || "Could not send your message");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="grid overflow-hidden p-0 md:grid-cols-[260px_1fr]">
      <div className="border-b border-border md:border-b-0 md:border-r">
        <div className="flex items-center justify-between p-3">
          <p className="text-sm font-extrabold">Conversations</p>
          <Button size="sm" variant="outline" onClick={() => setSelected("new")}><MessageSquarePlus className="h-3.5 w-3.5" /> New</Button>
        </div>
        <ul className="max-h-72 overflow-y-auto md:max-h-[480px]">
          {chats.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setSelected(c.id)}
                className={`w-full border-t border-border px-3 py-2.5 text-left text-sm transition hover:bg-muted/60 ${active?.id === c.id && !creating ? "bg-accent" : ""}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold">{c.subject}</span>
                  {!c.userRead && <Badge className="bg-sale text-white hover:bg-sale">New</Badge>}
                </span>
                <span className="text-xs text-muted-foreground">{c.status === "closed" ? "Closed · " : ""}{timeAgo(c.lastMessageAt)}</span>
              </button>
            </li>
          ))}
          {chats.length === 0 && <li className="px-3 pb-4 text-xs text-muted-foreground">No conversations yet.</li>}
        </ul>
      </div>

      <div className="min-w-0">
        {creating || !active ? (
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <MessagesSquare className="h-5 w-5 text-primary" />
              <h2 className="font-extrabold">Talk to our team</h2>
            </div>
            <p className="text-sm text-muted-foreground">Ask about a software demo, pricing, an order or a problem. A moderator replies here, and you see it the next time you open this tab.</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Topic">
              {CHAT_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={topic === t}
                  onClick={() => setTopic(t)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${topic === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <Textarea value={first} onChange={(e) => setFirst(e.target.value)} rows={4} maxLength={2000} placeholder="Write your message" aria-label="Your message" />
            <Button onClick={() => void start()} disabled={busy || !first.trim()}>Send message</Button>
          </div>
        ) : (
          <ChatThread
            chat={active}
            messages={messages}
            side="user"
            onSend={(text) => sendChatMessage(active, me.name, "user", text)}
            disabledNote={active.status === "closed" ? "This conversation is closed. Start a new one if you need more help." : undefined}
          />
        )}
      </div>
    </Card>
  );
}
