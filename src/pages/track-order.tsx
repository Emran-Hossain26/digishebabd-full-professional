// Public order tracking — enter order code, see live status.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { OrderItems, OrderPaymentBlock, OrderTimeline, StatusBadge } from "@/components/site/order-parts";
import { db } from "@/data/store";
import { CLOUD_MODE } from "@/data/supabase-client";
import { usePageMeta } from "@/lib/seo";
import { formatDateTime, tk } from "@/lib/format";
import type { Order } from "@/data/types";

export function TrackOrderPage() {
  usePageMeta("Track Order", "Check the live status of your Digital Sheba BD order.");
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return;
    if (CLOUD_MODE && phone.replace(/\D/g, "").length < 10 && !db.list("orders").some((o) => o.code.toUpperCase() === c)) {
      setResult(null);
      setError("Enter the mobile number you used at checkout.");
      return;
    }
    setBusy(true);
    try {
      const found = await db.trackOrder(c, phone);
      if (!found) {
        setResult(null);
        setError(CLOUD_MODE
          ? `No order matches that code and phone number. Check both, or contact support.`
          : `No order found with code "${c}". Check the code (format DS-YYMMDD-XXXX) or contact support.`);
        return;
      }
      setError(null);
      setResult(found);
    } catch {
      setResult(null);
      setError("Could not look up the order right now. Please try again.");
    } finally {
      setBusy(false);
    }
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

      <form onSubmit={search} className="mx-auto mt-6 flex max-w-md flex-wrap gap-2 sm:flex-nowrap">
        <Input
          value={code}
          onChange={(e) => { setCode(e.target.value); setError(null); }}
          placeholder="DS-260130-A7K2"
          className="h-11 font-mono uppercase"
          aria-label="Order code"
        />
        {CLOUD_MODE && (
          <Input
            value={phone}
            onChange={(e) => { setPhone(e.target.value); setError(null); }}
            placeholder="01XXXXXXXXX"
            className="h-11 font-mono"
            inputMode="tel"
            aria-label="Mobile number used at checkout"
          />
        )}
        <Button type="submit" size="lg" className="shrink-0" disabled={busy}><Search className="h-4 w-4" /> Track</Button>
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
