// LeadForm — demo / quote request. Submissions land in Admin → Leads.

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { db, useData } from "@/data/store";
import { uid } from "@/data/ids";
import { isValidEmail } from "@/lib/checkout";
import { useBi } from "@/lib/bi";
import { sortSoftware } from "@/lib/software";
import { sortServices } from "@/lib/services";
import type { Lead, Service, Software } from "@/data/types";

type Props = { software?: Software; service?: Service; defaultType?: Lead["type"]; idPrefix?: string };

export function LeadForm({ software, service, defaultType = "demo", idPrefix = "lead" }: Props) {
  const { tr, pick } = useBi();
  const all = useData("software");
  const catalogue = sortSoftware(all.filter((s) => s.published));
  const serviceCatalogue = sortServices(useData("services").filter((s) => s.published));
  const [type, setType] = useState<Lead["type"]>(defaultType);
  const [softwareId, setSoftwareId] = useState(software ? `sw:${software.id}` : service ? `svc:${service.id}` : "");
  const [form, setForm] = useState({ name: "", phone: "", email: "", company: "", users: "", message: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.website) return; // honeypot
    if (form.name.trim().length < 2) return toast.error(tr("Please enter your name", "আপনার নাম লিখুন"));
    if (form.phone.replace(/\D/g, "").length < 8) return toast.error(tr("Please enter a valid phone number", "সঠিক ফোন নম্বর দিন"));
    if (form.email.trim() && !isValidEmail(form.email)) return toast.error(tr("Please enter a valid email", "সঠিক ইমেইল দিন"));
    setBusy(true);
    const chosen = software ?? catalogue.find((s) => `sw:${s.id}` === softwareId);
    const chosenService = service ?? serviceCatalogue.find((s) => `svc:${s.id}` === softwareId);
    const lead: Lead = {
      id: uid("lead"),
      type,
      softwareId: chosen?.id,
      softwareName: chosen ? chosen.name.en : undefined,
      serviceId: chosenService?.id,
      serviceName: chosenService ? chosenService.name.en : undefined,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      company: form.company.trim(),
      users: form.users.trim() || undefined,
      message: form.message.trim(),
      status: "new",
      createdAt: new Date().toISOString(),
    };
    await db.put("leads", lead);
    await db.logActivity(lead.email || lead.phone, `${type === "demo" ? "Demo" : type === "quote" ? "Quote" : "Enquiry"} request`, lead.softwareName ?? lead.serviceName);
    setBusy(false);
    setSent(true);
  };

  if (sent) {
    return (
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
        <h3 className="mt-3 text-lg font-extrabold">{tr("Request received", "অনুরোধ পেয়েছি")}</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          {tr("Thank you. We will contact you shortly to arrange the next step.", "ধন্যবাদ। পরবর্তী ধাপ ঠিক করতে আমরা শীঘ্রই আপনার সাথে যোগাযোগ করব।")}
        </p>
      </div>
    );
  }

  const id = (n: string) => `${idPrefix}-${n}`;
  const types: [Lead["type"], string][] = [
    ["demo", tr("Book a demo", "ডেমো বুক করুন")],
    ["quote", tr("Request a quote", "কোটেশন চান")],
    ["enquiry", tr("General enquiry", "সাধারণ জিজ্ঞাসা")],
  ];
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{tr("Request type", "অনুরোধের ধরন")}</legend>
        {types.map(([v, label]) => (
          <label
            key={v}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-bold transition focus-within:ring-2 focus-within:ring-ring ${
              type === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50"
            }`}
          >
            <input type="radio" name={id("type")} value={v} checked={type === v} onChange={() => setType(v)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>

      {!software && !service && (
        <div className="space-y-1.5">
          <Label htmlFor={id("software")}>{tr("Interested in", "আগ্রহের বিষয়")}</Label>
          <select
            id={id("software")}
            value={softwareId}
            onChange={(e) => setSoftwareId(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">{tr("Not sure yet", "এখনো নিশ্চিত নই")}</option>
            <optgroup label={tr("Services", "সেবা")}>
              {serviceCatalogue.map((s) => (
                <option key={s.id} value={`svc:${s.id}`}>{pick(s.name)}</option>
              ))}
            </optgroup>
            <optgroup label={tr("Software", "সফটওয়্যার")}>
              {catalogue.map((s) => (
                <option key={s.id} value={`sw:${s.id}`}>{pick(s.name)}</option>
              ))}
            </optgroup>
          </select>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={id("name")}>{tr("Your name", "আপনার নাম")} *</Label>
          <Input id={id("name")} value={form.name} onChange={set("name")} autoComplete="name" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("phone")}>{tr("Phone / WhatsApp", "ফোন / হোয়াটসঅ্যাপ")} *</Label>
          <Input id={id("phone")} value={form.phone} onChange={set("phone")} autoComplete="tel" inputMode="tel" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("email")}>{tr("Email", "ইমেইল")}</Label>
          <Input id={id("email")} type="email" value={form.email} onChange={set("email")} autoComplete="email" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("company")}>{tr("Organisation", "প্রতিষ্ঠান")}</Label>
          <Input id={id("company")} value={form.company} onChange={set("company")} autoComplete="organization" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={id("users")}>{tr("Approximate number of users", "আনুমানিক ব্যবহারকারী সংখ্যা")}</Label>
        <Input id={id("users")} value={form.users} onChange={set("users")} inputMode="numeric" placeholder={tr("e.g. 150", "যেমন ১৫০")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={id("message")}>{tr("What would you like to achieve?", "আপনি কী অর্জন করতে চান?")}</Label>
        <Textarea id={id("message")} value={form.message} onChange={set("message")} rows={4} />
      </div>
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
        </label>
      </div>
      <Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">
        <Send className="h-4 w-4" /> {busy ? tr("Sending...", "পাঠানো হচ্ছে...") : tr("Send request", "অনুরোধ পাঠান")}
      </Button>
    </form>
  );
}
