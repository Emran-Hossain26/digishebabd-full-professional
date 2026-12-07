// A conversation: message bubbles plus a composer. Used by the customer account and the admin inbox.

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";
import type { Chat, ChatMessage } from "@/data/types";

type Props = {
  chat: Chat;
  messages: ChatMessage[];
  /** Whose screen this is; decides which bubbles sit on the right. */
  side: "user" | "staff";
  onSend: (text: string) => Promise<void>;
  disabledNote?: string;
};

export function ChatThread({ chat, messages, side, onSend, disabledNote }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const list = messages.filter((m) => m.chatId === chat.id).sort((a, b) => a.at.localeCompare(b.at));

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [list.length, chat.id]);

  const send = async () => {
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    try {
      await onSend(value);
      setText("");
    } catch (e) {
      toast.error((e as Error).message || "Could not send the message");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-[420px] flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite" aria-label="Conversation">
        {list.map((m) => {
          const mine = m.role === side;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm ${mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted"}`}>
                <p className={`mb-0.5 text-[11px] font-bold ${mine ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{m.role === "staff" ? `${m.by} · Support` : m.by}</p>
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={`mt-1 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{formatDateTime(m.at)}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {disabledNote ? (
        <p className="border-t border-border bg-muted/40 px-4 py-3 text-center text-xs text-muted-foreground">{disabledNote}</p>
      ) : (
        <div className="flex items-end gap-2 border-t border-border p-3">
          <Textarea
            value={text}
            rows={2}
            maxLength={2000}
            placeholder="Write a message (Enter to send, Shift+Enter for a new line)"
            aria-label="Message"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            className="min-h-0 resize-none text-sm"
          />
          <Button type="button" onClick={() => void send()} disabled={busy || !text.trim()} aria-label="Send message"><Send className="h-4 w-4" /></Button>
        </div>
      )}
    </div>
  );
}
