// Shared order display: status timeline, items with delivered license keys,
// payment block, print-able invoice sheet.

import type { Order } from "@/data/types";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, Copy, KeyRound, Printer, XCircle } from "lucide-react";
import { ProductArt } from "@/components/site/product-art";
import { useSettings } from "@/data/store";
import { formatDateTime, tk } from "@/lib/format";
import { METHOD_META } from "@/lib/payment";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const STATUS_META: Record<Order["status"], { label: string; className: string; step: number }> = {
  pending: { label: "Pending verification", className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300", step: 0 },
  confirmed: { label: "Payment confirmed", className: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300", step: 1 },
  delivered: { label: "Delivered", className: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300", step: 2 },
  cancelled: { label: "Cancelled", className: "bg-destructive/10 text-destructive", step: -1 },
};

export function StatusBadge({ status }: { status: Order["status"] }) {
  const meta = STATUS_META[status];
  return <Badge className={cn("border-transparent", meta.className)}>{meta.label}</Badge>;
}

export function OrderTimeline({ status }: { status: Order["status"] }) {
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
        <XCircle className="h-4 w-4" /> This order was cancelled. If you paid, contact support with your TrxID.
      </div>
    );
  }
  const steps = ["Order placed", "Payment verified", "Delivered"];
  const current = STATUS_META[status].step;
  return (
    <div className="flex items-center">
      {steps.map((s, i) => (
        <div key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <span className={cn("grid h-8 w-8 place-items-center rounded-full text-xs font-bold", i <= current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
              {i <= current ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-3.5 w-3.5" />}
            </span>
            <span className={cn("whitespace-nowrap text-[10px] font-semibold sm:text-xs", i <= current ? "text-foreground" : "text-muted-foreground")}>{s}</span>
          </div>
          {i < steps.length - 1 && <div className={cn("mx-2 h-0.5 flex-1 rounded", i < current ? "bg-primary" : "bg-border")} />}
        </div>
      ))}
    </div>
  );
}

export function OrderItems({ order }: { order: Order }) {
  return (
    <div className="space-y-3">
      {order.items.map((it, i) => {
        const key = it.deliveryKey;
        return (
          <div key={i} className="rounded-xl border border-border p-3">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{it.name}</p>
                <p className="text-xs text-muted-foreground">{it.plan} × {it.qty} · {tk(it.price)} each</p>
              </div>
              <span className="text-sm font-extrabold">{tk(it.price * it.qty)}</span>
            </div>
            {key && (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-emerald-500/10 px-3 py-2">
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <KeyRound className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <code className="truncate font-mono text-sm font-bold text-emerald-800 dark:text-emerald-300">{key}</code>
                </span>
                <button
                  className="shrink-0 text-xs font-semibold text-emerald-700 underline dark:text-emerald-400"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(key);
                      toast.success("License key copied");
                    } catch {
                      toast.error("Copy failed — select and copy manually");
                    }
                  }}
                >
                  <Copy className="mr-1 inline h-3 w-3" />Copy
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function OrderPaymentBlock({ order }: { order: Order }) {
  const meta = METHOD_META[order.payment.method];
  return (
    <div className="space-y-1.5 rounded-xl border border-border p-4 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">Method</span>
        <span className="font-bold" style={{ color: meta.color }}>{meta.label}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">Payment status</span>
        <span className="font-semibold">
          {order.payment.state === "paid" ? "Paid ✓" :
           order.payment.state === "awaiting_verification" ? "Awaiting verification" :
           order.payment.state === "failed" ? "Failed" : "Not paid yet"}
        </span>
      </div>
      {order.payment.trxId && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">TrxID</span>
          <code className="font-mono text-xs font-bold">{order.payment.trxId}</code>
        </div>
      )}
      {order.payment.senderPhone && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Sender</span>
          <span className="font-semibold">{order.payment.senderPhone}</span>
        </div>
      )}
      {order.payment.cardLast4 && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Card</span>
          <span className="font-semibold">•••• {order.payment.cardLast4}</span>
        </div>
      )}
      {order.payment.paidAt && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Paid at</span>
          <span className="font-semibold">{formatDateTime(order.payment.paidAt)}</span>
        </div>
      )}
      {order.couponCode && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Coupon</span>
          <span className="font-semibold text-primary">{order.couponCode} (-{tk(order.discount)})</span>
        </div>
      )}
    </div>
  );
}

export function InvoiceSheet({ order }: { order: Order }) {
  const s = useSettings();
  return (
    <div className="print-area rounded-2xl border border-border p-6 text-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-lg font-extrabold">{s.siteName}</p>
          <p className="text-xs text-muted-foreground">{s.contactPhone} · {s.contactEmail}</p>
          <p className="text-xs text-muted-foreground">{s.contactAddress}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Invoice</p>
          <p className="font-mono text-base font-extrabold">{order.code}</p>
          <p className="text-xs text-muted-foreground">{formatDateTime(order.createdAt)}</p>
          <p className="mt-1 inline-block rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase">{STATUS_META[order.status].label}</p>
        </div>
      </div>
      <Separator className="my-4" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Billed to</p>
          <p className="font-bold">{order.customer.name}</p>
          <p>{order.customer.phone}</p>
          <p>{order.customer.email}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Payment</p>
          <p className="font-bold">{METHOD_META[order.payment.method].label} · {order.payment.state.replace(/_/g, " ")}</p>
          {order.payment.trxId && <p className="text-xs">TrxID: {order.payment.trxId}</p>}
        </div>
      </div>
      <Separator className="my-4" />
      <table className="w-full text-left text-xs sm:text-sm">
        <thead>
          <tr className="border-b text-[10px] uppercase tracking-wider text-muted-foreground">
            <th className="py-1.5">Product</th>
            <th className="py-1.5">Plan</th>
            <th className="py-1.5 text-center">Qty</th>
            <th className="py-1.5 text-right">Price</th>
            <th className="py-1.5 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((it, i) => (
            <tr key={i} className="border-b last:border-0">
              <td className="py-1.5 font-semibold">{it.name}</td>
              <td className="py-1.5">{it.plan}</td>
              <td className="py-1.5 text-center">{it.qty}</td>
              <td className="py-1.5 text-right">{tk(it.price)}</td>
              <td className="py-1.5 text-right font-bold">{tk(it.price * it.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 ml-auto w-56 space-y-1 text-sm">
        <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{tk(order.subtotal)}</span></div>
        {order.discount > 0 && <div className="flex justify-between text-primary"><span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span><span>-{tk(order.discount)}</span></div>}
        <div className="flex justify-between border-t pt-1 text-base font-extrabold"><span>Total</span><span>{tk(order.total)}</span></div>
      </div>
      <p className="mt-4 text-center text-[10px] text-muted-foreground">Thank you for shopping with {s.siteName} — this invoice was generated by the website.</p>
    </div>
  );
}

export function PrintInvoiceButton({ order }: { order: Order }) {
  return (
    <Button variant="outline" size="sm" className="no-print" onClick={() => window.print()}>
      <Printer className="h-4 w-4" /> Invoice
    </Button>
  );
}

export { ProductArt };
