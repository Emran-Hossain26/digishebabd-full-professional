// Notifications outbox admin (F17/F18) — every simulated SMS/WhatsApp/email
// the system generated, plus integration health.

import { useMemo, useState } from "react";
import { Mail, MessageCircle, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AdminPageHeader } from "@/components/admin/bits";
import { useData, useSettings } from "@/data/store";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function OutboxAdmin() {
  const outbox = useData("outbox");
  const settings = useSettings();
  const [channel, setChannel] = useState<"all" | "sms" | "whatsapp" | "email">("all");

  const list = useMemo(
    () => [...outbox].sort((a, b) => b.at.localeCompare(a.at)).filter((o) => (channel === "all" ? true : o.channel === channel)),
    [outbox, channel],
  );

  const icon = (c: string) => (c === "sms" ? <Smartphone className="h-4 w-4" /> : c === "whatsapp" ? <MessageCircle className="h-4 w-4" /> : <Mail className="h-4 w-4" />);

  return (
    <div>
      <AdminPageHeader
        title="Notifications"
        subtitle={`Every automated SMS / WhatsApp / email this store generated (${outbox.length} total)`}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: "SMS gateway", on: settings.integrations.sms.enabled, detail: settings.integrations.sms.enabled ? `${settings.integrations.sms.provider} · sender ${settings.integrations.sms.senderId || "—"}` : "Configure in Settings → Integrations" },
          { label: "WhatsApp API", on: settings.integrations.whatsappApi.enabled, detail: settings.integrations.whatsappApi.enabled ? `phone ${settings.integrations.whatsappApi.phoneId || "—"}` : "Configure in Settings → Integrations" },
          { label: "Live chat", on: settings.integrations.livechat.enabled, detail: settings.integrations.livechat.enabled ? `Tawk.to ${settings.integrations.livechat.propertyId.slice(0, 10)}…` : "Configure in Settings → Integrations" },
        ].map((x) => (
          <Card key={x.label} className="pt-5">
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">{x.label}</p>
                <Badge className={cn(x.on ? "bg-emerald-600 text-white hover:bg-emerald-600" : "bg-muted text-muted-foreground hover:bg-muted")}>
                  {x.on ? "ON" : "OFF"}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{x.detail}</p>
              <p className="mt-2 rounded-lg bg-muted px-2 py-1 text-[10px] leading-relaxed text-muted-foreground">
                Local mode: sends are SIMULATED and listed here. With your provider keys (Supabase mode), the same queue delivers for real.
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mb-4 flex gap-1.5">
        {(["all", "sms", "whatsapp", "email"] as const).map((c) => (
          <button
            key={c}
            onClick={() => setChannel(c)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-bold uppercase transition",
              channel === c ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent",
            )}
          >
            {c} ({c === "all" ? outbox.length : outbox.filter((o) => o.channel === c).length})
          </button>
        ))}
      </div>

      <Card className="pt-0">
        <CardContent className="p-0">
          <div className="max-h-[520px] overflow-y-auto divide-y">
            {list.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing sent yet.</p>}
            {list.map((o) => (
              <div key={o.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">{icon(o.channel)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{o.text}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    to <b>{o.to}</b> · {o.template} · {formatDateTime(o.at)}
                  </p>
                </div>
                <Badge variant="secondary">{o.status}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
