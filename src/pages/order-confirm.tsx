// Order confirmation — status timeline, items, license keys, invoice print.

import { Link, useParams } from "react-router-dom";
import { PackageOpen, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/site/bits";
import { InvoiceSheet, OrderItems, OrderPaymentBlock, OrderTimeline, PrintInvoiceButton, StatusBadge } from "@/components/site/order-parts";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { formatDateTime, tk } from "@/lib/format";

export function OrderConfirmPage() {
  const { code } = useParams<{ code: string }>();
  const orders = useData("orders");
  const order = orders.find((o) => o.code === code);
  usePageMeta(`Order ${code ?? ""}`, undefined, undefined, { noindex: true });

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<PackageOpen className="h-6 w-6" />}
          title="Order not found"
          text={`We couldn't find order "${code}". Check the code on the tracking page.`}
          actionLabel="Track an order"
          actionTo="/track-order"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="no-print">
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 px-5 py-4">
          <PartyPopper className="h-7 w-7 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h1 className="text-lg font-extrabold">Order placed — thank you, {order.customer.name.split(" ")[0]}!</h1>
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              Order <span className="font-mono font-bold text-foreground">{order.code}</span> · {formatDateTime(order.createdAt)} · <StatusBadge status={order.status} />
            </p>
          </div>
        </div>

        <Card className="mt-6 pt-6">
          <CardHeader>
            <CardTitle className="text-base">Order progress</CardTitle>
          </CardHeader>
          <CardContent>
            <OrderTimeline status={order.status} />
            {order.status === "pending" && (
              <p className="mt-4 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
                We're verifying your payment now — usually takes a few minutes (9am–11pm). This page updates automatically.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <Card className="pt-6">
            <CardHeader>
              <CardTitle className="text-base">Items & delivery</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderItems order={order} />
              {order.status === "delivered" && (
                <p className="mt-3 text-xs text-muted-foreground">Your license keys/credentials are above — they stay in My Orders forever.</p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="pt-6">
              <CardContent className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="font-semibold text-foreground">{tk(order.subtotal)}</span></div>
                {order.discount > 0 && <div className="flex justify-between text-primary"><span>Discount</span><span className="font-semibold">-{tk(order.discount)}</span></div>}
                <Separator />
                <div className="flex justify-between text-base font-extrabold"><span>Total</span><span>{tk(order.total)}</span></div>
              </CardContent>
            </Card>
            <OrderPaymentBlock order={order} />
            <div className="flex gap-2">
              <PrintInvoiceButton order={order} />
              <Button variant="ghost" size="sm" asChild><Link to="/shop">Continue shopping</Link></Button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable invoice — hidden on screen, shown by print CSS */}
      <div className="hidden print:block">
        <InvoiceSheet order={order} />
      </div>
    </div>
  );
}
