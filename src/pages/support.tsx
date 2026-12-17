// Support page: sponsor our free open-source tools (e.g. DigiPrint) or pay for remote IT setup and AMC.
// The payment QR images stay hidden until the visitor chooses to donate, and are not even downloaded before that.

import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, Landmark, MessageCircle, QrCode, Smartphone, Wrench, HeartHandshake } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useSettings } from "@/data/store";
import { getSupport, SUPPORT_DEFAULTS, type SupportConfig } from "@/data/support";
import { useBi } from "@/lib/bi";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }
}

function CopyButton({ value, label }: { value: string; label?: string }) {
  const { tr } = useBi();
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      variant={done ? "secondary" : "outline"}
      className="h-8 shrink-0 rounded-full px-3 text-xs"
      aria-label={label ?? tr("Copy", "কপি")}
      onClick={async () => {
        if (await copyText(value)) {
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        }
      }}
    >
      {done ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
      <span aria-live="polite">{done ? tr("Copied", "কপি হয়েছে") : (label ?? tr("Copy", "কপি"))}</span>
    </Button>
  );
}

function Row({ label, value, copy }: { label: string; value: string; copy?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-semibold">{value}</p>
      </div>
      {copy && <CopyButton value={copy} />}
    </div>
  );
}

/** The QR image is mounted only after the visitor asks for it. The white pad keeps it scannable in dark mode. */
function QrReveal({ src, alt, ctaEn, ctaBn }: { src: string; alt: string; ctaEn: string; ctaBn: string }) {
  const { tr } = useBi();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4">
      <Button type="button" className="w-full rounded-full" variant={open ? "outline" : "default"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <QrCode className="h-4 w-4" />
        {open ? tr("Hide QR code", "QR কোড লুকান") : tr(ctaEn, ctaBn)}
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </Button>
      {open && (
        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/10">
          <img src={src} alt={alt} loading="lazy" decoding="async" className="mx-auto h-auto w-full max-w-[18rem] rounded-lg" />
          <p className="mt-3 text-center text-xs text-neutral-600">
            {tr("Open your bKash or bank app and scan. Keep the screen bright.", "বিকাশ বা ব্যাংক অ্যাপ খুলে স্ক্যান করুন। স্ক্রিনের ব্রাইটনেস বাড়িয়ে রাখুন।")}
          </p>
        </div>
      )}
    </div>
  );
}

export function SupportPage() {
  const { tr } = useBi();
  const s = useSettings();
  usePageMeta(
    "Support Us",
    "Sponsor DigiSheba BD's free open-source tools like DigiPrint, or hire us for remote office setup and IT support.",
  );
  const [c, setC] = useState<SupportConfig>(SUPPORT_DEFAULTS);
  useEffect(() => {
    let live = true;
    getSupport().then((x) => live && setC(x)).catch(() => undefined);
    return () => { live = false; };
  }, []);
  const bkashDigits = c.bkashNumber.replace(/[^\d+]/g, "");
  const waBase = s.socials.whatsapp || "https://wa.me/8801924437817";
  const waLink = `${waBase}${waBase.includes("?") ? "&" : "?"}text=${encodeURIComponent("Hello DigiSheba BD, I need office setup / IT support.")}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <header className="mx-auto max-w-3xl text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <HeartHandshake className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{tr("Support DigiSheba BD", "ডিজিশেবা বিডি-কে সাপোর্ট করুন")}</h1>
        <p className="mt-3 text-muted-foreground">
          {tr(
            "We build free, open-source IT tools such as DigiPrint, and we also offer paid remote office setup and yearly maintenance (AMC). Your support keeps the free tools free and maintained.",
            "আমরা DigiPrint-এর মতো বিনামূল্যের ওপেন-সোর্স আইটি টুল তৈরি করি, পাশাপাশি পেইড রিমোট অফিস সেটআপ ও বার্ষিক মেইনটেন্যান্স (AMC) দিই। আপনার সাপোর্টে ফ্রি টুলগুলো ফ্রি থাকে ও নিয়মিত আপডেট হয়।",
          )}
        </p>
      </header>

      <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-2">
          <span className="font-semibold">{tr("Payment reference:", "পেমেন্ট রেফারেন্স:")}</span>
          <span>{tr("please write", "লিখুন")} <b>“{c.reference}”</b> {tr("or your invoice / project name.", "অথবা আপনার ইনভয়েস / প্রজেক্টের নাম।")}</span>
          <CopyButton value={c.reference} />
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* bKash */}
        <Card className="flex flex-col">
          <CardContent className="flex flex-1 flex-col pt-6">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e2136e]/10 text-[#e2136e]"><Smartphone className="h-5 w-5" /></span>
              <div>
                <h2 className="text-lg font-bold">bKash</h2>
                <p className="text-xs text-muted-foreground">{tr("Send Money / personal", "সেন্ড মানি / পার্সোনাল")}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl bg-muted/60 p-3">
              <span className="whitespace-nowrap text-xl font-extrabold tracking-wide">{c.bkashNumber}</span>
              <CopyButton value={bkashDigits} label={tr("Copy number", "নম্বর কপি")} />
            </div>
            <div className="flex-1" />
            {c.bkashQr && <QrReveal src={c.bkashQr} alt={tr(`bKash QR code for ${c.bkashNumber}`, `${c.bkashNumber} নম্বরের বিকাশ QR কোড`)} ctaEn="Support via bKash" ctaBn="বিকাশে সাপোর্ট করুন" />}
          </CardContent>
        </Card>

        {/* Bank / Bangla QR */}
        <Card className="flex flex-col">
          <CardContent className="flex flex-1 flex-col pt-6">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Landmark className="h-5 w-5" /></span>
              <div>
                <h2 className="text-lg font-bold">{tr("Bank / Bangla QR", "ব্যাংক / বাংলা QR")}</h2>
                <p className="text-xs text-muted-foreground">{tr("Any bank or MFS app", "যেকোনো ব্যাংক বা MFS অ্যাপ")}</p>
              </div>
            </div>
            <div className="mt-3">
              <Row label={tr("Bank", "ব্যাংক")} value={c.bankName} copy={c.bankName} />
              <Row label={tr("Account holder", "অ্যাকাউন্ট হোল্ডার")} value={c.bankHolder} copy={c.bankHolder} />
              <Row label={tr("Account number", "অ্যাকাউন্ট নম্বর")} value={c.bankAccount} copy={c.bankAccount.includes("*") ? undefined : c.bankAccount} />
              {c.bankRouting && <Row label={tr("Routing number", "রাউটিং নম্বর")} value={c.bankRouting} copy={c.bankRouting} />}
            </div>
            {c.bankAccount.includes("*") && (
              <p className="mt-2 text-xs text-muted-foreground">
                {tr("Full account and routing details: scan the QR, or ask us on WhatsApp.", "পূর্ণ অ্যাকাউন্ট ও রাউটিং তথ্য: QR স্ক্যান করুন, অথবা হোয়াটসঅ্যাপে জানতে চান।")}
              </p>
            )}
            <div className="flex-1" />
            {c.banglaQr && <QrReveal src={c.banglaQr} alt={tr("Bangla QR code, Eastern Bank PLC", "বাংলা QR কোড, ইস্টার্ন ব্যাংক পিএলসি")} ctaEn="Support via Bangla QR" ctaBn="বাংলা QR-এ সাপোর্ট করুন" />}
          </CardContent>
        </Card>

        {/* Paid services */}
        <Card className="flex flex-col border-primary/30 bg-gradient-to-br from-primary/5 to-transparent md:col-span-2 lg:col-span-1">
          <CardContent className="flex flex-1 flex-col pt-6">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Wrench className="h-5 w-5" /></span>
            <h2 className="mt-3 text-lg font-bold">{tr("Need office setup or custom IT support?", "অফিস সেটআপ বা কাস্টম আইটি সাপোর্ট দরকার?")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {tr(
                "Remote installation of DigiPrint and other tools, printer and network setup, staff training, and yearly AMC packages for your office.",
                "DigiPrint ও অন্যান্য টুলের রিমোট ইনস্টলেশন, প্রিন্টার ও নেটওয়ার্ক সেটআপ, স্টাফ প্রশিক্ষণ এবং আপনার অফিসের জন্য বার্ষিক AMC প্যাকেজ।",
              )}
            </p>
            <div className="flex-1" />
            <div className="mt-5 flex flex-col gap-2">
              <Button asChild className="rounded-full">
                <a href={waLink} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> {tr("Chat on WhatsApp", "হোয়াটসঅ্যাপে কথা বলুন")}</a>
              </Button>
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/contact">{tr("Contact form", "কন্টাক্ট ফর্ম")}</Link>
              </Button>
              <Button asChild variant="ghost" className={cn("rounded-full")}>
                <Link to="/services">{tr("See all IT services", "সব আইটি সেবা দেখুন")}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <p className="mx-auto mt-8 max-w-3xl text-center text-xs text-muted-foreground">
        {tr(
          `Support is voluntary and does not buy a licence or guarantee. Please confirm the name “${c.bankHolder}” in your app before you pay.`,
          `সাপোর্ট সম্পূর্ণ স্বেচ্ছায়, এতে কোনো লাইসেন্স বা গ্যারান্টি কেনা হয় না। পেমেন্টের আগে অ্যাপে “${c.bankHolder}” নামটি মিলিয়ে নিন।`,
        )}
      </p>
    </div>
  );
}
