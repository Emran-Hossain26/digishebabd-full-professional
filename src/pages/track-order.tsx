// Public order tracking — enter order code, see live status.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { OrderItems, OrderPaymentBlock, OrderTimeline, StatusBadge } from "@/components/site/order-parts";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { formatDateTime, tk } from "@/lib/format";
import type { Order } from "@/data/types";

export function TrackOrderPage() {
  usePageMeta("Track Order", "Check the live status of your Digital Sheba BD order.");
  const orders = useData("orders");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return;
    const found = orders.find((o) => o.code.toUpperCase() === c);
    if (!found) {
      setResult(null);
      setError(`No order found with code "${c}". Check the code (format DS-YYMMDD-XXXX) or contact support.`);
      return;
    }
    setError(null);
    setResult(found);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent text-primary">
          <PackageSearch className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">Track Your Order</h1>
        <p className="mt-2 text-muted-foreground">Enter the order code from your confirmation (e.g. DS-260130-A7K2).</p>
      </div>

      <form onSubmit={search} className="mx-auto mt-6 flex max-w-md gap-2">
        <Input
          value={code}
          onChange={(e) => { setCode(e.target.value); setError(null); }}
          placeholder="DS-260130-A7K2"
          className="h-11 font-mono uppercase"
          aria-label="Order code"
        />
        <Button type="submit" size="lg" className="shrink-0"><Search className="h-4 w-4" /> Track</Button>
      </form>
      {error && <p className="mx-auto mt-3 max-w-md text-center text-sm font-medium text-destructive">{error}</p>}

      {result && (
        <Card className="mt-8 pt-6">
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
              <span className="font-mono">{result.code}</span>
              <StatusBadge status={result.status} />
            </CardTitle>
            <p className="text-xs text-muted-foreground">Placed {formatDateTime(result.createdAt)} · {result.customer.name}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <OrderTimeline status={result.status} />
            {result.status === "pending" && (
              <p className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
                Payment verification in progress — check back in a few minutes.
              </p>
            )}
            <OrderItems order={result} />
            <OrderPaymentBlock order={result} />
            <Separator />
            <div className="flex justify-between text-base font-extrabold"><span>Total</span><span>{tk(result.total)}</span></div>
            <p className="text-center text-xs text-muted-foreground">
              Questions? <Link to="/contact" className="font-semibold text-primary underline">Contact us</Link> with your order code.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
