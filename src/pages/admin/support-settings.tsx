// Admin → Site Settings → Support: bKash number, bank details and the two QR pictures shown on /support.

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { RotateCcw, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmButton } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db } from "@/data/store";
import { getSupport, resetSupport, saveSupport, SUPPORT_DEFAULTS, type SupportConfig } from "@/data/support";
import { fileToSmallImage } from "@/lib/image-file";

function QrPicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    try {
      // high quality and large enough that the QR stays sharp for scanners
      onChange(await fileToSmallImage(f, 1000, 0.92));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read the image");
    }
  };
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-2 flex items-start gap-4">
        <div className="grid h-40 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white">
          {value ? <img src={value} alt={label} className="h-full w-full object-contain" /> : <span className="px-2 text-center text-xs text-neutral-500">No image</span>}
        </div>
        <div className="space-y-2">
          <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
          <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()}><Upload className="h-4 w-4" /> {value ? "Change picture" : "Upload picture"}</Button>
          {value && <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>Remove (hides the QR button)</Button>}
          <p className="max-w-xs text-xs text-muted-foreground">Upload the screenshot of the QR card. It stays hidden on the site until a visitor clicks the support button.</p>
        </div>
      </div>
    </div>
  );
}

export function SupportSettings() {
  const { user } = useAuth();
  const [cfg, setCfg] = useState<SupportConfig | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    getSupport().then((c) => live && setCfg(c)).catch((e) => { toast.error(e instanceof Error ? e.message : "Could not load"); if (live) setCfg({ ...SUPPORT_DEFAULTS }); });
    return () => { live = false; };
  }, []);

  if (!cfg) return <p className="py-8 text-sm text-muted-foreground">Loading…</p>;
  const set = (p: Partial<SupportConfig>) => setCfg((c) => (c ? { ...c, ...p } : c));
  const field = (k: keyof SupportConfig, label: string, hint?: string) => (
    <div>
      <Label htmlFor={`sp-${k}`}>{label}</Label>
      <Input id={`sp-${k}`} className="mt-1.5" value={cfg[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<SupportConfig>)} />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  const save = async () => {
    setBusy(true);
    try {
      await saveSupport(cfg);
      await db.logActivity(user?.email ?? "system", "Updated support page payment details");
      toast.success("Support page updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };
  const reset = async () => {
    try {
      await resetSupport();
      setCfg({ ...SUPPORT_DEFAULTS });
      await db.logActivity(user?.email ?? "system", "Reset support page payment details");
      toast.success("Back to the default details");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Reset failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Shown on the public <b>/support</b> page. Saved separately from "Save all changes".</p>
        <div className="flex gap-2">
          <ConfirmButton variant="outline" size="sm" title="Reset support details?" description="The bKash, bank details and QR pictures go back to the built-in defaults." onConfirm={reset}><RotateCcw className="h-4 w-4" /> Reset</ConfirmButton>
          <Button onClick={save} disabled={busy}><Save className="h-4 w-4" /> Save support details</Button>
        </div>
      </div>

      <Card className="pt-6">
        <CardContent className="space-y-5">
          <h2 className="font-extrabold">bKash</h2>
          <div className="grid gap-4 sm:grid-cols-2">{field("bkashNumber", "bKash number", "Shown on the card. The Copy button copies the digits only.")}</div>
          <QrPicker label="bKash QR picture" value={cfg.bkashQr} onChange={(v) => set({ bkashQr: v })} />
        </CardContent>
      </Card>

      <Card className="pt-6">
        <CardContent className="space-y-5">
          <h2 className="font-extrabold">Bank / Bangla QR</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("bankName", "Bank name")}
            {field("bankHolder", "Account holder")}
            {field("bankAccount", "Account number", "Type it masked (like 1071*****9111) if you do not want it public.")}
            {field("bankRouting", "Routing number", "Leave empty to hide this row.")}
          </div>
          <QrPicker label="Bangla QR picture" value={cfg.banglaQr} onChange={(v) => set({ banglaQr: v })} />
        </CardContent>
      </Card>

      <Card className="pt-6">
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">{field("reference", "Payment reference", "Visitors are asked to write this in the payment note.")}</div>
        </CardContent>
      </Card>
    </div>
  );
}
