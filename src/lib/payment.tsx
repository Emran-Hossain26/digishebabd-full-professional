// Payment method metadata + brand badges (inline CSS/SVG — no external assets).

import { CreditCard, MessageCircle, Smartphone } from "lucide-react";
import type { PaymentMethod } from "@/data/types";
import { cn } from "@/lib/utils";

export type MethodMeta = {
  id: PaymentMethod;
  label: string;
  tagline: string;
  color: string; // brand color (hex)
  soft: string; // soft background
};

export const METHOD_META: Record<PaymentMethod, MethodMeta> = {
  bkash: { id: "bkash", label: "bKash", tagline: "Send Money + TrxID", color: "#D12053", soft: "#FCE7EF" },
  nagad: { id: "nagad", label: "Nagad", tagline: "Send Money + TrxID", color: "#F6921E", soft: "#FEF2E4" },
  rocket: { id: "rocket", label: "Rocket", tagline: "Send Money + TrxID", color: "#8C3494", soft: "#F6E9F8" },
  card: { id: "card", label: "Card", tagline: "Visa / Mastercard", color: "#1A1F71", soft: "#EAEEF9" },
  whatsapp: { id: "whatsapp", label: "WhatsApp", tagline: "Order in chat", color: "#25D366", soft: "#E7F9EE" },
  wallet: { id: "wallet", label: "Wallet", tagline: "Pay from balance", color: "#059669", soft: "#E7F6EF" },
};

export function MethodLogo({ method, className }: { method: PaymentMethod; className?: string }) {
  const meta = METHOD_META[method];
  if (method === "card")
    return (
      <span
        className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-white", className)}
        style={{ backgroundColor: meta.color }}
      >
        <CreditCard className="h-3.5 w-3.5" /> CARD
      </span>
    );
  if (method === "whatsapp")
    return (
      <span
        className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-white", className)}
        style={{ backgroundColor: meta.color }}
      >
        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
      </span>
    );
  const initial = meta.label.slice(0, 1);
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-bold text-white", className)}
      style={{ backgroundColor: meta.color }}
    >
      <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-white/25 text-[9px] leading-none">{initial}</span>
      {meta.label}
    </span>
  );
}

/** Row of little pay-brand chips used in the footer & checkout. */
export function PayBadges({ methods, className }: { methods: PaymentMethod[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {methods.map((m) => (
        <MethodLogo key={m} method={m} />
      ))}
    </div>
  );
}

export function MobileBankIcon({ className }: { className?: string }) {
  return <Smartphone className={className} />;
}

// ─── Card form validation helpers ──────────────────────────────────────────

export type CardDetails = { number: string; name: string; expiry: string; cvc: string };

export function validateCard(c: CardDetails): string | null {
  const digits = c.number.replace(/\D/g, "");
  if (!luhnOk(digits)) return "Card number is invalid";
  if (!c.name.trim()) return "Cardholder name is required";
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(c.expiry.trim());
  if (!m) return "Expiry must be MM/YY";
  const mm = Number(m[1]);
  const yy = Number(m[2]);
  if (mm < 1 || mm > 12) return "Expiry month must be 01–12";
  const now = new Date();
  const exp = new Date(2000 + yy, mm, 0, 23, 59, 59);
  if (exp < now) return "This card has expired";
  if (!/^\d{3,4}$/.test(c.cvc.trim())) return "CVC must be 3–4 digits";
  return null;
}

function luhnOk(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    const ch = digits[i];
    if (ch === undefined) return false;
    let d = Number(ch);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function formatCardNumber(v: string): string {
  return v
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

export function formatExpiry(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}/${d.slice(2)}`;
}
