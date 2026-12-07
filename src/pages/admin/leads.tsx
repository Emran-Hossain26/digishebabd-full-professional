// Leads admin — demo and quote requests as a simple sales pipeline.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Inbox, Mail, MessageCircle, Phone, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { Lead, LeadStatus } from "@/data/types";

const STATUSES: { id: LeadStatus; label: string }[] = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "demo", label: "Demo done" },
  { id: "quote", label: "Quote sent" },
  { id: "won", label: "Won" },
  { id: "lost", label: "Lost" },
];
const TYPE_LABEL: Record<Lead["type"], string> = { demo: "Demo request", quote: "Quote request", enquiry: "Enquiry" };

function csvCell(v: string | undefined) {
  return `"${(v ?? "").replace(/"/g, '""')}"`;
}

export function LeadsAdmin() {
  const leads = useData("leads");
  const { user } = useAuth();
  const [filter, setFilter] = useState<LeadStatus | "all">("all");
  const sorted = useMemo(() => [...leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [leads]);
  const list = filter === "all" ? sorted : sorted.filter((l) => l.status === filter);
  const count = (s: LeadStatus) => leads.filter((l) => l.status === s).length;
  const actor = user?.email ?? "system";

  const setStatus = async (l: Lead, status: LeadStatus) => {
    await db.patch("leads", l.id, { status });
    await db.logActivity(actor, `Lead moved to ${status}`, l.name);
  };

  const exportCsv = () => {
    const head = ["created_at", "type", "software", "name", "phone", "email", "company", "users", "status", "message", "note"];
    const rows = sorted.map((l) => [l.createdAt, l.type, l.softwareName ?? l.serviceName, l.name, l.phone, l.email, l.company, l.users, l.status, l.message, l.note].map((v) => csvCell(v)).join(","));
    const blob = new Blob([[head.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${sorted.length} leads`);
  };

  return (
    <div>
      <AdminPageHeader
        title="Leads"
        subtitle={`${count("new")} new of ${leads.length} requests from the demo and quote forms`}
        actions={<Button variant="outline" onClick={exportCsv} disabled={!leads.length}><Download className="h-4 w-4" /> Export CSV</Button>}
      />

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by stage">
        {[{ id: "all" as const, label: "All" }, ...STATUSES].map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={filter === s.id}
            onClick={() => setFilter(s.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${filter === s.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"}`}
          >
            {s.label} ({s.id === "all" ? leads.length : count(s.id)})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card className="pt-6">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Inbox className="h-8 w-8 text-muted-foreground" />
            <p className="font-bold">No leads here yet</p>
            <p className="text-sm text-muted-foreground">Requests from the demo and software pages appear in this list.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((l) => (
            <Card key={l.id} className="pt-5">
              <CardContent>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {l.name}
                      {l.company && <span className="text-sm font-normal text-muted-foreground">· {l.company}</span>}
                      {l.status === "new" && <Badge className="bg-sale text-white hover:bg-sale">New</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {TYPE_LABEL[l.type]}
                      {l.softwareName || l.serviceName ? ` · ${l.softwareName ?? l.serviceName}` : ""}
                      {l.users ? ` · ${l.users} users` : ""} · <span title={formatDateTime(l.createdAt)}>{timeAgo(l.createdAt)}</span>
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    Stage
                    <select
                      value={l.status}
                      onChange={(e) => setStatus(l, e.target.value as LeadStatus)}
                      className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  </label>
                </div>

                {l.message && <p className="mt-3 rounded-lg bg-muted/60 p-3 text-sm">{l.message}</p>}

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline"><a href={`tel:${l.phone}`}><Phone className="h-3.5 w-3.5" /> {l.phone}</a></Button>
                  <Button asChild size="sm" variant="outline"><a href={`https://wa.me/${l.phone.replace(/\D/g, "").replace(/^0/, "880")}`} target="_blank" rel="noopener"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a></Button>
                  {l.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${l.email}`}><Mail className="h-3.5 w-3.5" /> {l.email}</a></Button>}
                  <ConfirmButton variant="ghost" size="icon" className="ml-auto h-8 w-8 text-destructive hover:text-destructive" title="Delete this lead?" description="This removes the request permanently." onConfirm={() => db.remove("leads", l.id)}>
                    <Trash2 className="h-4 w-4" />
                  </ConfirmButton>
                </div>

                <Textarea
                  key={l.id + (l.note ?? "")}
                  defaultValue={l.note ?? ""}
                  placeholder="Private note (saved when you click away)"
                  rows={2}
                  className="mt-3 text-sm"
                  aria-label={`Note for ${l.name}`}
                  onBlur={async (e) => {
                    const note = e.target.value.trim();
                    if (note !== (l.note ?? "")) {
                      await db.patch("leads", l.id, { note: note || undefined });
                      toast.success("Note saved");
                    }
                  }}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
