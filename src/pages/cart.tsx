// Full cart page — line editing (incl. plan switch), coupon, summary.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductArt } from "@/components/site/product-art";
import { EmptyState, QtyInput } from "@/components/site/bits";
import { useCart } from "@/context/cart";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { applyCoupon } from "@/lib/checkout";
import { minPrice, tk } from "@/lib/format";

export function CartPage() {
  usePageMeta("Your Cart", undefined, undefined, { noindex: true });
  const { priced, subtotal, setQty, removeLine, add, couponCode, setCouponCode } = useCart();
  const coupons = useData("coupons");
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const coupon = coupons.find((c) => c.code === (couponCode ?? "").toUpperCase());
  const couponRes = coupon ? applyCoupon(coupon, subtotal) : null;
  const discount = couponRes?.ok ? couponRes.discount : 0;
  const total = Math.max(0, subtotal - discount);

  const apply = () => {
    const c = code.trim().toUpperCase();
    const found = coupons.find((x) => x.code === c);
    if (!found) return setError("Coupon not found");
    const res = applyCoupon(found, subtotal);
    if (!res.ok) return setError(res.reason);
    setCouponCode(c);
    setError(null);
    setCode("");
    toast.success(`Coupon ${c} applied — you save ${tk(res.discount)}`);
  };

  if (priced.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Your cart is empty"
          text="Add some genuine digital products and they'll show up here."
          actionLabel="Browse the shop"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Your Cart</h1>
      <p className="mt-1 text-sm text-muted-foreground">{priced.length} item{priced.length > 1 ? "s" : ""} ready for instant delivery</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* Lines */}
        <div className="space-y-4">
          {priced.map((l) => (
            <Card key={`${l.productId}|${l.plan}`} className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-center">
              <CardContent className="flex flex-1 flex-col gap-4 p-0 sm:flex-row sm:items-center">
                <Link to={`/product/${l.productId}`} className="shrink-0">
                  <ProductArt product={l.product} className="h-20 w-full rounded-xl sm:h-20 sm:w-28" iconSize="text-2xl" showName={false} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${l.productId}`} className="font-bold hover:text-primary">{l.product.name}</Link>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Plan:</span>
                    <Select
                      value={l.plan}
                      onValueChange={(v) => {
                        removeLine(l.productId, l.plan);
                        add(l.product, v, l.qty);
                      }}
                    >
                      <SelectTrigger className="h-7 w-40 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {l.product.plans.map((p) => <SelectItem key={p.label} value={p.label}>{p.label} — {tk(p.price)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{tk(l.unitPrice)} × {l.qty}</p>
                </div>
                <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                  <QtyInput value={l.qty} onChange={(v) => setQty(l.productId, l.plan, v)} />
                  <div className="flex items-center gap-3">
                    <span className="text-base font-extrabold text-primary">{tk(l.lineTotal)}</span>
                    <button
                      aria-label="Remove"
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeLine(l.productId, l.plan)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card className="pt-6">
            <CardContent className="space-y-4">
              <h2 className="font-extrabold">Order Summary</h2>

              {couponCode ? (
                <div className="flex items-center justify-between rounded-lg bg-accent px-3 py-2 text-sm">
                  <span className="flex items-center gap-1.5 font-semibold text-accent-foreground"><Tag className="h-3.5 w-3.5" /> {couponCode} {couponRes?.ok && <span className="text-primary">(-{tk(discount)})</span>}</span>
                  <button className="text-xs font-semibold text-muted-foreground underline" onClick={() => setCouponCode(null)}>Remove</button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <Input value={code} onChange={(e) => { setCode(e.target.value); setError(null); }} placeholder="Coupon code" className="h-9 uppercase" />
                    <Button variant="outline" size="sm" className="h-9" onClick={apply}>Apply</Button>
                  </div>
                  {error && <p className="mt-1 text-xs font-medium text-destructive">{error}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">Try WELCOME10 — 10% off orders over ৳300</p>
                </div>
              )}

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="font-semibold text-foreground">{tk(subtotal)}</span></div>
                {discount > 0 && <div className="flex justify-between text-primary"><span>Coupon discount</span><span className="font-semibold">-{tk(discount)}</span></div>}
                <div className="flex justify-between text-muted-foreground"><span>Delivery</span><span className="font-semibold text-primary">Instant & free</span></div>
                <Separator />
                <div className="flex justify-between text-lg font-extrabold"><span>Total</span><span>{tk(total)}</span></div>
              </div>

              <Button size="lg" className="w-full" onClick={() => navigate("/checkout")}>
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="w-full" asChild>
                <Link to="/shop">Continue shopping</Link>
              </Button>
              <p className="text-center text-xs text-muted-foreground">bKash · Nagad · Rocket · Card · WhatsApp</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
