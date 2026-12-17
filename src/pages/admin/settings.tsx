// Site Settings — the super-admin control center.
// Tabs: General · Appearance · Homepage · Payments · Security · Backup · Activity

import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  Database,
  Download,
  KeyRound,
  Megaphone,
  Palette,
  Plug,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  UserCog,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CLOUD_MODE } from "@/data/supabase-client";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmButton } from "@/components/admin/bits";
import { ROLE_LABEL, useAuth } from "@/context/auth";
import { randomBase32Secret, otpauthUri, verifyTotp } from "@/lib/totp";
import { ADMIN_MODULES } from "@/pages/admin/AdminApp";
import { SupportSettings } from "@/pages/admin/support-settings";
import { db, useData, useSettings } from "@/data/store";
import { formatDateTime } from "@/lib/format";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import type { AccentName, SiteSettings } from "@/data/types";
import type { DbDump } from "@/data/types";
import { cn } from "@/lib/utils";

export function SettingsAdmin() {
  const settings = useSettings();
  const { user, isSuperAdmin, changePassword } = useAuth();
  const users = useData("users");
  const activity = useData("activity");
  const [draft, setDraft] = useState<SiteSettings>(structuredClone(settings));
  const fileRef = useRef<HTMLInputElement>(null);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");

  const set = (patch: Partial<SiteSettings>) => setDraft((d) => ({ ...d, ...patch }));

  const saveAll = async () => {
    await db.putSettings(draft);
    await db.logActivity(user?.email ?? "system", "Updated site settings");
    toast.success("Settings saved — live on the storefront");
  };

  const exportBackup = () => {
    const dump = db.exportAll();
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `digisheba-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded");
  };

  const importBackup = async (file: File) => {
    try {
      const text = await file.text();
      const dump = JSON.parse(text) as DbDump;
      await db.importAll(dump);
      await db.logActivity(user?.email ?? "system", `Imported backup (${file.name})`);
      toast.success("Backup imported — everything replaced");
      setDraft(structuredClone(db.getSettings()));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    }
  };

  const loadStarter = async () => {
    try {
      await db.seedStarterData();
      await db.logActivity(user?.email ?? "system", "Loaded starter data");
      toast.success("Starter catalogue loaded");
      setDraft(structuredClone(db.getSettings()));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load starter data");
    }
  };

  const addNewStarter = async () => {
    try {
      const added = await db.addMissingStarter();
      if (added.length === 0) return toast.info("Nothing new to add. Everything is already there.");
      await db.logActivity(user?.email ?? "system", "Added new starter items", added.join("; "));
      toast.success(`Added ${added.length} item${added.length === 1 ? "" : "s"}: ${added.join(", ")}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add the new items");
    }
  };

  const resetSeed = async () => {
    await db.resetToSeed();
    await db.logActivity(user?.email ?? "system", "Reset everything to seed data");
    toast.success("Store reset to seed data");
    setDraft(structuredClone(db.getSettings()));
  };

  const doChangePassword = async () => {
    if (newPw.length < 6) return toast.error("New password must be at least 6 characters");
    const res = await changePassword(curPw, newPw);
    if (res.ok) {
      toast.success("Your password has been changed");
      setCurPw("");
      setNewPw("");
    } else toast.error(res.error ?? "Failed");
  };

  const admins = users.filter((u) => u.role !== "customer");

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Site Settings</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Every change here updates the storefront instantly · last saved {formatDateTime(settings.updatedAt)}
          </p>
        </div>
        <Button onClick={saveAll} size="lg"><Save className="h-4 w-4" /> Save all changes</Button>
      </div>

      <Tabs defaultValue="general">
        <TabsList className="flex-wrap">
          <TabsTrigger value="general"><SlidersHorizontal className="mr-1.5 h-4 w-4" /> General</TabsTrigger>
          <TabsTrigger value="appearance"><Palette className="mr-1.5 h-4 w-4" /> Appearance</TabsTrigger>
          <TabsTrigger value="homepage">Homepage</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
          <TabsTrigger value="marketing"><Megaphone className="mr-1.5 h-4 w-4" /> Marketing</TabsTrigger>
          <TabsTrigger value="integrations"><Plug className="mr-1.5 h-4 w-4" /> Integrations</TabsTrigger>
          <TabsTrigger value="security"><ShieldCheck className="mr-1.5 h-4 w-4" /> Security</TabsTrigger>
          <TabsTrigger value="backup"><Database className="mr-1.5 h-4 w-4" /> Backup</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        {/* ── GENERAL ── */}
        <TabsContent value="general" className="mt-4">
          <Card className="pt-6">
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Site name</Label>
                <Input value={draft.siteName} onChange={(e) => set({ siteName: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Tagline</Label>
                <Input value={draft.tagline} onChange={(e) => set({ tagline: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Contact phone</Label>
                <Input value={draft.contactPhone} onChange={(e) => set({ contactPhone: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Contact email</Label>
                <Input value={draft.contactEmail} onChange={(e) => set({ contactEmail: e.target.value })} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Address (footer & contact page)</Label>
                <Input value={draft.contactAddress} onChange={(e) => set({ contactAddress: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Facebook URL</Label>
                <Input value={draft.socials.facebook ?? ""} onChange={(e) => set({ socials: { ...draft.socials, facebook: e.target.value || undefined } })} placeholder="https://facebook.com/…" />
              </div>
              <div className="space-y-1.5">
                <Label>YouTube URL</Label>
                <Input value={draft.socials.youtube ?? ""} onChange={(e) => set({ socials: { ...draft.socials, youtube: e.target.value || undefined } })} placeholder="https://youtube.com/@…" />
              </div>
              <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Default language (F5)</Label>
                  <Select value={draft.defaultLanguage} onValueChange={(v) => set({ defaultLanguage: v as "en" | "bn" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="bn">বাংলা (Bangla)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Visitors can switch with the language button in the header.</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-2">
                    <Switch checked={draft.currency.enabled} onCheckedChange={(v) => set({ currency: { ...draft.currency, enabled: v } })} /> Multi-currency display (F31) — ৳ ⇄ $
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    value={draft.currency.usdRate}
                    onChange={(e) => set({ currency: { ...draft.currency, usdRate: Number(e.target.value) || 122 } })}
                    placeholder="1 USD = ? BDT"
                    disabled={!draft.currency.enabled}
                  />
                  <p className="text-xs text-muted-foreground">Charges are always in BDT — this only switches the displayed currency.</p>
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Announcement bar text (top of every page)</Label>
                <div className="flex items-center gap-3">
                  <Switch checked={draft.announcement.enabled} onCheckedChange={(v) => set({ announcement: { ...draft.announcement, enabled: v } })} />
                  <Input value={draft.announcement.text} onChange={(e) => set({ announcement: { ...draft.announcement, text: e.target.value } })} disabled={!draft.announcement.enabled} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── APPEARANCE ── */}
        <TabsContent value="appearance" className="mt-4">
          <Card className="pt-6">
            <CardContent className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label className="mb-3 block">Accent color (site-wide)</Label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["green", "bg-emerald-600"],
                      ["blue", "bg-sky-600"],
                      ["purple", "bg-purple-600"],
                      ["orange", "bg-orange-500"],
                    ] as [AccentName, string][]
                  ).map(([name, swatch]) => (
                    <button
                      key={name}
                      onClick={() => set({ theme: { ...draft.theme, accent: name } })}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-bold capitalize transition",
                        draft.theme.accent === name ? "border-primary" : "border-border hover:border-primary/50",
                      )}
                    >
                      <span className={cn("h-5 w-5 rounded-full", swatch)} /> {name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="mb-3 block">Default theme mode for new visitors</Label>
                <div className="flex gap-2">
                  {(["light", "dark"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => set({ theme: { ...draft.theme, defaultMode: m } })}
                      className={cn(
                        "flex-1 rounded-xl border-2 px-4 py-2.5 text-sm font-bold capitalize transition",
                        draft.theme.defaultMode === m ? "border-primary bg-accent" : "border-border hover:border-primary/50",
                      )}
                    >
                      {m === "light" ? "Light" : "Dark"}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Visitors can still toggle with the moon button.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── HOMEPAGE ── */}
        <TabsContent value="homepage" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="pt-6">
              <CardContent className="space-y-4">
                <h2 className="font-extrabold">Hero section (legacy)</h2>
                <p className="text-xs text-muted-foreground">The homepage now uses Admin → Showcase. These fields are kept for compatibility only.</p>
                <div className="space-y-1.5">
                  <Label>Headline</Label>
                  <Input value={draft.hero.title} onChange={(e) => set({ hero: { ...draft.hero, title: e.target.value } })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Subheadline</Label>
                  <Textarea value={draft.hero.subtitle} onChange={(e) => set({ hero: { ...draft.hero, subtitle: e.target.value } })} rows={3} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Button text</Label>
                    <Input value={draft.hero.ctaText} onChange={(e) => set({ hero: { ...draft.hero, ctaText: e.target.value } })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Hero image URL (optional)</Label>
                    <Input value={draft.hero.image ?? ""} onChange={(e) => set({ hero: { ...draft.hero, image: e.target.value || undefined } })} placeholder="https://…" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent>
                <h2 className="mb-3 font-extrabold">Homepage sections on/off</h2>
                <div className="space-y-3">
                  {(
                    [
                      ["categories", "Categories grid"],
                      ["bestsellers", "Best sellers"],
                      ["testimonials", "Testimonials"],
                      ["blog", "Blog preview"],
                      ["faq", "FAQ accordion"],
                      ["newsletter", "Newsletter signup"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                      <span className="text-sm font-semibold">{label}</span>
                      <Switch
                        checked={draft.sections[key]}
                        onCheckedChange={(v) => set({ sections: { ...draft.sections, [key]: v } })}
                        aria-label={`Toggle ${label}`}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── PAYMENTS ── */}
        <TabsContent value="payments" className="mt-4">
          <Card className="mb-4 pt-6">
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-extrabold">Automatic backups (F24)</h2>
                <p className="text-xs text-muted-foreground">Stores the last few backups inside this browser — download them weekly anyway.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.autoBackup.enabled} onCheckedChange={(v) => set({ autoBackup: { ...draft.autoBackup, enabled: v } })} /> Enabled
                </Label>
                <Select value={draft.autoBackup.frequency} onValueChange={(v) => set({ autoBackup: { ...draft.autoBackup, frequency: v as "daily" | "weekly" } })}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                  </SelectContent>
                </Select>
                <AutoBackupRunner enabled={draft.autoBackup.enabled} frequency={draft.autoBackup.frequency} keep={draft.autoBackup.keep} />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            {(["bkash", "nagad", "rocket"] as const).map((m) => (
              <Card key={m} className="pt-6">
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold capitalize">{m}</h2>
                    <Switch
                      checked={draft.payments[m].enabled}
                      onCheckedChange={(v) => set({ payments: { ...draft.payments, [m]: { ...draft.payments[m], enabled: v } } })}
                      aria-label={`Enable ${m}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Merchant number</Label>
                    <Input
                      value={draft.payments[m].number}
                      onChange={(e) => set({ payments: { ...draft.payments, [m]: { ...draft.payments[m], number: e.target.value } } })}
                      className="font-mono"
                      disabled={!draft.payments[m].enabled}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Account type</Label>
                    <Select
                      value={draft.payments[m].accountType}
                      onValueChange={(v) => set({ payments: { ...draft.payments, [m]: { ...draft.payments[m], accountType: v } } })}
                      disabled={!draft.payments[m].enabled}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Merchant">Merchant</SelectItem>
                        <SelectItem value="Personal">Personal</SelectItem>
                        <SelectItem value="Agent">Agent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card className="pt-6">
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold">Card payment</h2>
                  <Switch checked={draft.payments.card.enabled} onCheckedChange={(v) => set({ payments: { ...draft.payments, card: { ...draft.payments.card, enabled: v } } })} aria-label="Enable card" />
                </div>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch
                    checked={draft.payments.card.sandbox}
                    onCheckedChange={(v) => set({ payments: { ...draft.payments, card: { ...draft.payments.card, sandbox: v } } })}
                  /> Sandbox mode (no real charge)
                </Label>
                <div className="space-y-1.5">
                  <Label>Checkout note shown to customers</Label>
                  <Textarea
                    value={draft.payments.card.note}
                    onChange={(e) => set({ payments: { ...draft.payments, card: { ...draft.payments.card, note: e.target.value } } })}
                    rows={2}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Live gateway (SSLCommerz / bKash API) plugs into the same checkout later — no redesign needed.</p>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold">WhatsApp ordering</h2>
                  <Switch checked={draft.payments.whatsapp.enabled} onCheckedChange={(v) => set({ payments: { ...draft.payments, whatsapp: { ...draft.payments.whatsapp, enabled: v } } })} aria-label="Enable whatsapp" />
                </div>
                <div className="space-y-1.5">
                  <Label>WhatsApp number (with country code)</Label>
                  <Input
                    value={draft.payments.whatsapp.number}
                    onChange={(e) => set({ payments: { ...draft.payments, whatsapp: { ...draft.payments.whatsapp, number: e.target.value.replace(/\D/g, "") } } })}
                    placeholder="8801XXXXXXXXX"
                    className="font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Mobile-banking instructions (shown at checkout)</Label>
                  <Textarea
                    value={draft.payments.instructions}
                    onChange={(e) => set({ payments: { ...draft.payments, instructions: e.target.value } })}
                    rows={4}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── MARKETING (F2/F3/F7/F9/F10/F12/F15/F33) ── */}
        <TabsContent value="support" className="mt-4">
          <SupportSettings />
        </TabsContent>

        <TabsContent value="marketing" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Reseller program (F2)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.reseller.enabled} onCheckedChange={(v) => set({ reseller: { ...draft.reseller, enabled: v } })} /> Enabled
                </Label>
                <div className="space-y-1.5">
                  <Label>Reseller discount %</Label>
                  <Input type="number" min={0} max={90} value={draft.reseller.discountPercent} onChange={(e) => set({ reseller: { ...draft.reseller, discountPercent: Number(e.target.value) } })} />
                </div>
                <div className="space-y-1.5">
                  <Label>How to join (shown to customers)</Label>
                  <Textarea value={draft.reseller.note} onChange={(e) => set({ reseller: { ...draft.reseller, note: e.target.value } })} rows={2} />
                </div>
                <p className="text-xs text-muted-foreground">Mark resellers in the Customers module (toggle in their profile).</p>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Referrals (F9)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.referral.enabled} onCheckedChange={(v) => set({ referral: { ...draft.referral, enabled: v } })} /> Enabled
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Friend discount %</Label>
                    <Input type="number" min={0} max={50} value={draft.referral.friendPercent} onChange={(e) => set({ referral: { ...draft.referral, friendPercent: Number(e.target.value) } })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Referrer commission %</Label>
                    <Input type="number" min={0} max={50} value={draft.referral.earnerPercent} onChange={(e) => set({ referral: { ...draft.referral, earnerPercent: Number(e.target.value) } })} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Commissions land in the referrer's wallet when payment is confirmed.</p>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Loyalty points (F10)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.loyalty.enabled} onCheckedChange={(v) => set({ loyalty: { ...draft.loyalty, enabled: v } })} /> Enabled
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Points per ৳100 spent</Label>
                    <Input type="number" min={0} value={draft.loyalty.pointsPer100} onChange={(e) => set({ loyalty: { ...draft.loyalty, pointsPer100: Number(e.target.value) } })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>1 point = ৳</Label>
                    <Input type="number" min={0} value={draft.loyalty.redeemValue} onChange={(e) => set({ loyalty: { ...draft.loyalty, redeemValue: Number(e.target.value) } })} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Customer tools</h2>
                {([
                  ["wallet", "Wallet — deposit & pay from balance (F7)"],
                  ["notifyMe", "Notify-me on out-of-stock products (F12)"],
                  ["blogComments", "Blog comments (moderated) (F33)"],
                ] as const).map(([key, label]) => (
                  <Label key={key} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm font-medium">
                    {label}
                    <Switch checked={draft[key].enabled} onCheckedChange={(v) => set({ [key]: { ...draft[key], enabled: v } } as Partial<SiteSettings>)} />
                  </Label>
                ))}
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Renewal reminders (F3)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.renewal.enabled} onCheckedChange={(v) => set({ renewal: { ...draft.renewal, enabled: v } })} /> Enabled
                </Label>
                <div className="space-y-1.5">
                  <Label>Remind N days before expiry</Label>
                  <Input type="number" min={1} max={30} value={draft.renewal.daysBefore} onChange={(e) => set({ renewal: { ...draft.renewal, daysBefore: Number(e.target.value) } })} />
                </div>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Abandoned carts (F15)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.abandonedCart.enabled} onCheckedChange={(v) => set({ abandonedCart: { ...draft.abandonedCart, enabled: v } })} /> Enabled
                </Label>
                <div className="space-y-1.5">
                  <Label>Consider abandoned after (hours)</Label>
                  <Input type="number" min={1} max={72} value={draft.abandonedCart.remindAfterHours} onChange={(e) => set({ abandonedCart: { ...draft.abandonedCart, remindAfterHours: Number(e.target.value) } })} />
                </div>
                <p className="text-xs text-muted-foreground">Nudge customers with a pre-written WhatsApp message from Admin → Abandoned Carts.</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── INTEGRATIONS (F17/F18/F27/F32) ── */}
        <TabsContent value="integrations" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">SMS gateway (F17)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.integrations.sms.enabled} onCheckedChange={(v) => set({ integrations: { ...draft.integrations, sms: { ...draft.integrations.sms, enabled: v } } })} /> Enabled
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Provider</Label>
                    <Select value={draft.integrations.sms.provider} onValueChange={(v) => set({ integrations: { ...draft.integrations, sms: { ...draft.integrations.sms, provider: v } } })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BulkSMSBD">BulkSMSBD</SelectItem>
                        <SelectItem value="MIMSMS">MIMSMS</SelectItem>
                        <SelectItem value="AlphaSMS">Alpha SMS</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Sender ID</Label>
                    <Input value={draft.integrations.sms.senderId} onChange={(e) => set({ integrations: { ...draft.integrations, sms: { ...draft.integrations.sms, senderId: e.target.value } } })} placeholder="DIGISHEBA" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>API key</Label>
                  <Input value={draft.integrations.sms.apiKey} onChange={(e) => set({ integrations: { ...draft.integrations, sms: { ...draft.integrations.sms, apiKey: e.target.value } } })} placeholder="paste provider API key" />
                </div>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">WhatsApp Cloud API (F18)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.integrations.whatsappApi.enabled} onCheckedChange={(v) => set({ integrations: { ...draft.integrations, whatsappApi: { ...draft.integrations.whatsappApi, enabled: v } } })} /> Enabled
                </Label>
                <div className="space-y-1.5">
                  <Label>Phone number ID</Label>
                  <Input value={draft.integrations.whatsappApi.phoneId} onChange={(e) => set({ integrations: { ...draft.integrations, whatsappApi: { ...draft.integrations.whatsappApi, phoneId: e.target.value } } })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Access token</Label>
                  <Input value={draft.integrations.whatsappApi.token} onChange={(e) => set({ integrations: { ...draft.integrations, whatsappApi: { ...draft.integrations.whatsappApi, token: e.target.value } } })} placeholder="EAAG…" />
                </div>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Live chat (F27)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.integrations.livechat.enabled} onCheckedChange={(v) => set({ integrations: { ...draft.integrations, livechat: { ...draft.integrations.livechat, enabled: v } } })} /> Tawk.to widget
                </Label>
                <div className="space-y-1.5">
                  <Label>Tawk.to property ID</Label>
                  <Input value={draft.integrations.livechat.propertyId} onChange={(e) => set({ integrations: { ...draft.integrations, livechat: { ...draft.integrations.livechat, propertyId: e.target.value } } })} placeholder="e.g. 64f1a2b3c4d5e6f7" />
                  <p className="text-xs text-muted-foreground">Free account at tawk.to → Administration → Property ID.</p>
                </div>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent className="space-y-3">
                <h2 className="font-extrabold">Google login (F32) & SEO (F26)</h2>
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={draft.integrations.googleLogin.enabled} onCheckedChange={(v) => set({ integrations: { ...draft.integrations, googleLogin: { ...draft.integrations.googleLogin, enabled: v } } })} /> Show "Continue with Google" (needs Supabase Auth)
                </Label>
                <div className="space-y-1.5">
                  <Label>Default SEO description</Label>
                  <Textarea value={draft.seo.metaDescription} onChange={(e) => set({ seo: { ...draft.seo, metaDescription: e.target.value } })} rows={2} maxLength={170} />
                  <p className="text-[11px] text-muted-foreground">{draft.seo.metaDescription.length}/170</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Open Graph image URL</Label>
                    <Input value={draft.seo.ogImage ?? ""} onChange={(e) => set({ seo: { ...draft.seo, ogImage: e.target.value } })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Google verification code</Label>
                    <Input value={draft.seo.verification} onChange={(e) => set({ seo: { ...draft.seo, verification: e.target.value } })} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Local mode: SMS/WhatsApp sends are simulated and listed in Admin → Notifications. Once you deploy with Supabase
            server functions holding these keys, the same settings deliver for real. Never expose provider keys in the browser bundle.
          </p>
        </TabsContent>

        {/* ── SECURITY ── */}

        <TabsContent value="security" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="pt-6">
              <CardContent>
                <h2 className="mb-1 flex items-center gap-2 font-extrabold"><UserCog className="h-4 w-4 text-primary" /> Team & admins</h2>
                <p className="mb-3 text-xs text-muted-foreground">Roles are also manageable per-customer in the Customers module{isSuperAdmin ? "" : " (super admin only)"}.</p>
                <div className="space-y-2">
                  {admins.map((u) => (
                    <div key={u.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                      <div>
                        <p className="text-sm font-bold">{u.name} {u.id === user?.id && <span className="text-xs font-normal text-muted-foreground">(you)</span>}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                      <Badge variant="secondary">{ROLE_LABEL[u.role]}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="pt-6">
              <CardContent>
                <h2 className="mb-3 font-extrabold">Change your password</h2>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Current password</Label>
                    <Input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} autoComplete="current-password" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>New password</Label>
                    <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" />
                  </div>
                  <Button onClick={doChangePassword}>Update password</Button>
                </div>
                <div className="mt-5 rounded-lg bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
                  <p className="mb-1 font-bold text-foreground">Security notes</p>
                  <p>• Local mode passwords are demo-grade (hashed in-browser). Supabase Auth replaces them with server-side bcrypt when you switch modes.</p>
                  <p>• Never share your super-admin password. Block ex-staff from the Customers module immediately.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Permissions matrix (F20) */}
        <Card className="mt-4 pt-6">
          <CardContent>
            <h2 className="mb-1 font-extrabold">Module permissions (F20)</h2>
            <p className="mb-3 text-xs text-muted-foreground">Unchecked modules are hidden from that role. Empty selection = full access for that role. Super admins always see everything.</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-96 text-sm">
                <thead>
                  <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pr-4">Module</th>
                    <th className="py-2 pr-4 text-center">Moderator</th>
                    <th className="py-2 text-center">Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {ADMIN_MODULES.map((m) => (
                    <tr key={m} className="border-b last:border-0">
                      <td className="py-1.5 pr-4 font-medium capitalize">{m === "keypool" ? "key pool" : m}</td>
                      {(["staff", "admin"] as const).map((role) => (
                        <td key={role} className="py-1.5 pr-4 text-center">
                          <Switch
                            checked={draft.rolePermissions[role].length === 0 || draft.rolePermissions[role].includes(m)}
                            onCheckedChange={(v) => {
                              const list = draft.rolePermissions[role].length === 0
                                ? [...ADMIN_MODULES.filter((x) => x !== m)]
                                : v ? [...draft.rolePermissions[role], m] : draft.rolePermissions[role].filter((x) => x !== m);
                              set({ rolePermissions: { ...draft.rolePermissions, [role]: v && list.length === ADMIN_MODULES.length ? [] : list } });
                            }}
                            aria-label={`${role} ${m}`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Two-factor auth (F22) */}
        <Card className="mt-4 pt-6">
          <CardContent>
            <h2 className="mb-1 flex items-center gap-2 font-extrabold"><KeyRound className="h-4 w-4 text-primary" /> Two-factor authentication (F22)</h2>
            {user?.twoFactor?.enabled ? (
              <div className="space-y-2">
                <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">2FA is ON for your account — codes required at every login.</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await db.patch("users", user.id, { twoFactor: { secret: user.twoFactor!.secret, enabled: false } });
                    await db.logActivity(user.email, "2FA disabled");
                    toast.success("2FA disabled");
                  }}
                >
                  Disable 2FA
                </Button>
              </div>
            ) : (
              <TwoFactorSetup />
            )}
          </CardContent>
        </Card>

        {/* ── BACKUP ── */}
        <TabsContent value="backup" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="pt-6">
              <CardContent className="space-y-3 text-center">
                <Download className="mx-auto h-8 w-8 text-primary" />
                <h2 className="font-extrabold">Export backup</h2>
                <p className="text-xs text-muted-foreground">Downloads every product, order, customer, coupon, setting & page as one JSON file. Keep weekly copies!</p>
                <Button className="w-full" onClick={exportBackup}>Download backup</Button>
              </CardContent>
            </Card>
            <Card className="pt-6">
              <CardContent className="space-y-3 text-center">
                <Upload className="mx-auto h-8 w-8 text-primary" />
                <h2 className="font-extrabold">Import backup</h2>
                <p className="text-xs text-muted-foreground">Replaces ALL current data with the backup file. Export first if unsure.</p>
                <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importBackup(f); e.target.value = ""; }} />
                <Button variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>Choose backup file…</Button>
              </CardContent>
            </Card>
            <Card className="pt-6">
              <CardContent className="space-y-3 text-center">
                <Download className="mx-auto h-8 w-8 text-primary" />
                <h2 className="font-extrabold">Add new starter items</h2>
                <p className="text-xs text-muted-foreground">Adds only the software and blog posts that are not in your database yet (for example DigiPrint). Nothing you edited is changed or removed.</p>
                <Button variant="outline" className="w-full" onClick={addNewStarter}>Add new items</Button>
              </CardContent>
            </Card>
            {CLOUD_MODE ? (
              <Card className="pt-6">
                <CardContent className="space-y-3 text-center">
                  <Database className="mx-auto h-8 w-8 text-primary" />
                  <h2 className="font-extrabold">Load starter data</h2>
                  <p className="text-xs text-muted-foreground">Cloud database: adds the starter products, software, FAQs, blog posts and pages, and resets site settings. Do this once on a new project. Super admin only.</p>
                  <ConfirmButton
                    variant="default"
                    size="default"
                    confirmLabel="Load now"
                    title="Load the starter catalogue?"
                    description="Items with the same ID are overwritten and site settings return to defaults. Orders, customers and chats are not touched."
                    onConfirm={loadStarter}
                  >
                    <Database className="h-4 w-4" /> Load starter data
                  </ConfirmButton>
                </CardContent>
              </Card>
            ) : (
            <Card className="pt-6">
              <CardContent className="space-y-3 text-center">
                <RotateCcw className="mx-auto h-8 w-8 text-destructive" />
                <h2 className="font-extrabold">Reset to seed</h2>
                <p className="text-xs text-muted-foreground">Wipes everything and restores the original demo catalog, settings & sample orders.</p>
                <ConfirmButton
                  variant="destructive"
                  size="default"
                  confirmLabel="Wipe & reset"
                  title="Reset the entire store?"
                  description="All products, orders, customers, messages and settings are replaced by the original seed data. Export a backup first!"
                  onConfirm={resetSeed}
                >
                  <RotateCcw className="h-4 w-4" /> Reset store
                </ConfirmButton>
              </CardContent>
            </Card>
            )}
          </div>

          <Card className="mt-4 pt-6">
            <CardContent className="text-sm text-muted-foreground">
              <p className="font-bold text-foreground">Moving to Supabase later? Easy:</p>
              <p className="mt-1">1. Export a backup here · 2. Create a free project at supabase.com · 3. Run <code className="rounded bg-muted px-1">supabase/setup.sql</code> in its SQL Editor · 4. Put your URL + anon key in <code className="rounded bg-muted px-1">.env</code> and set <code className="rounded bg-muted px-1">VITE_DATA_MODE=supabase</code> · 5. Import this backup JSON through a one-time script (docs/04 has exact steps).</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── ACTIVITY ── */}
        <TabsContent value="activity" className="mt-4">
          <Card className="pt-0">
            <CardContent className="p-0">
              <div className="max-h-[60vh] overflow-y-auto">
                {activity.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">No activity recorded yet.</p>}
                {[...activity].sort((a, b) => b.at.localeCompare(a.at)).map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 text-sm last:border-0">
                    <Badge variant="secondary" className="shrink-0">{a.actor}</Badge>
                    <span className="font-semibold">{a.action}</span>
                    {a.detail && <span className="text-xs text-muted-foreground">— {a.detail}</span>}
                    <span className="ml-auto text-xs text-muted-foreground">{formatDateTime(a.at)}</span>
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


function TwoFactorSetup() {
  const { user } = useAuth();
  const [secret, setSecret] = useState(() => randomBase32Secret());
  const [code, setCode] = useState("");
  const regen = () => setSecret(randomBase32Secret());
  if (!user) return null;
  return (
    <div className="space-y-3">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Open Google Authenticator / Authy → add account → enter key manually.</li>
        <li>Key: <code className="select-all rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-bold">{secret}</code></li>
        <li>Or scan this link on your phone: <a className="break-all font-mono text-xs text-primary underline" href={otpauthUri(secret, user.email, "DigiSheba")}>{otpauthUri(secret, user.email, "DigiSheba")}</a></li>
        <li>Enter the 6-digit code to activate.</li>
      </ol>
      <div className="flex flex-wrap gap-2">
        <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" className="w-32 font-mono" />
        <Button
          onClick={async () => {
            const ok = await verifyTotp(secret, code);
            if (!ok) return toast.error("Wrong code — check your authenticator");
            await db.patch("users", user.id, { twoFactor: { secret, enabled: true } });
            await db.logActivity(user.email, "2FA enabled");
            toast.success("2FA activated");
          }}
        >
          Activate
        </Button>
        <Button variant="ghost" onClick={regen}>New key</Button>
      </div>
    </div>
  );
}

const AUTOBACKUP_KEY = "dsb:autobackups";

function AutoBackupRunner({ enabled, frequency, keep }: { enabled: boolean; frequency: "daily" | "weekly"; keep: number }) {
  const run = () => {
    try {
      const list = JSON.parse(localStorage.getItem(AUTOBACKUP_KEY) ?? "[]") as { at: string; dump: unknown }[];
      list.unshift({ at: new Date().toISOString(), dump: db.exportAll() });
      localStorage.setItem(AUTOBACKUP_KEY, JSON.stringify(list.slice(0, Math.max(1, keep))));
      toast.success("Backup snapshot stored in this browser");
    } catch {
      toast.error("Storage full — download & clear old backups");
    }
  };
  // auto-run check on mount
  const last = (JSON.parse(localStorage.getItem(AUTOBACKUP_KEY) ?? "[]") as { at: string }[])[0]?.at;
  const due = enabled && (!last || Date.now() - new Date(last).getTime() > (frequency === "daily" ? 864e5 : 7 * 864e5));
  if (due) setTimeout(run, 3000);
  return (
    <Button variant="outline" size="sm" onClick={run}>
      Run snapshot now
    </Button>
  );
}
