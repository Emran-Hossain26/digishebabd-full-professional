// MiniCart — slide-over cart with qty steppers, coupon input and totals.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ProductArt } from "@/components/site/product-art";
import { QtyInput } from "@/components/site/bits";
import { useCart } from "@/context/cart";
import { useData } from "@/data/store";
import { applyCoupon } from "@/lib/checkout";
import { tk } from "@/lib/format";

export function MiniCart() {
  const { cartOpen, setCartOpen, priced, count, subtotal, setQty, removeLine, couponCode, setCouponCode } = useCart();
  const coupons = useData("coupons");
  const products = useData("products");
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  const coupon = coupons.find((c) => c.code === (couponCode ?? "").toUpperCase());
  const couponRes = coupon ? applyCoupon(coupon, subtotal) : null;
  const discount = couponRes?.ok ? couponRes.discount : 0;
  const total = Math.max(0, subtotal - discount);

  const applyCode = () => {
    const c = code.trim().toUpperCase();
    if (!c) return;
    const found = coupons.find((x) => x.code === c);
    if (!found) {
      setCouponError("Coupon not found");
      return;
    }
    const res = applyCoupon(found, subtotal);
    if (!res.ok) {
      setCouponError(res.reason);
      return;
    }
    setCouponCode(c);
    setCouponError(null);
    setCode("");
    toast.success(`Coupon ${c} applied — you save ${tk(res.discount)}`);
  };

  const go = (path: string) => {
    setCartOpen(false);
    navigate(path);
  };

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" /> Your Cart {count > 0 && <span className="text-sm font-semibold text-muted-foreground">({count} item{count > 1 ? "s" : ""})</span>}
          </SheetTitle>
          <SheetDescription className="sr-only">Review your cart items and checkout</SheetDescription>
        </SheetHeader>

        {priced.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-muted">
              <ShoppingBag className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="font-bold">Your cart is empty</p>
            <p className="max-w-56 text-sm text-muted-foreground">Browse the shop and add some genuine digital goodies.</p>
            <Button onClick={() => go("/shop")}>Go to Shop</Button>
          </div>
        ) : (
          <>
            <div className="-mx-2 flex-1 space-y-3 overflow-y-auto px-2 py-2">
              {priced.map((l) => (
                <div key={`${l.productId}|${l.plan}`} className="flex gap-3 rounded-xl border border-border p-2.5">
                  <ProductArt product={l.product} className="h-16 w-16 shrink-0 rounded-lg" iconSize="text-lg" showName={false} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="truncate text-sm font-bold">{l.product.name}</p>
                    <p className="text-xs text-muted-foreground">{l.plan}</p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                      <QtyInput value={l.qty} onChange={(v) => setQty(l.productId, l.plan, v)} />
                      <span className="text-sm font-extrabold text-primary">{tk(l.lineTotal)}</span>
                    </div>
                  </div>
                  <button
                    aria-label={`Remove ${l.product.name}`}
                    className="self-start rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => removeLine(l.productId, l.plan)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t pt-3">
              {couponCode ? (
                <div className="flex items-center justify-between rounded-lg bg-accent px-3 py-2 text-sm">
                  <span className="font-semibold text-accent-foreground">Coupon: {couponCode} {couponRes?.ok && <span className="text-primary">(-{tk(discount)})</span>}</span>
                  <button className="text-xs font-semibold text-muted-foreground underline" onClick={() => setCouponCode(null)}>Remove</button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <Input
                      value={code}
                      onChange={(e) => { setCode(e.target.value); setCouponError(null); }}
                      placeholder="Coupon code (e.g. WELCOME10)"
                      className="h-9 uppercase"
                    />
                    <Button variant="outline" size="sm" className="h-9 shrink-0" onClick={applyCode}>Apply</Button>
                  </div>
                  {couponError && <p className="mt-1 text-xs font-medium text-destructive">{couponError}</p>}
                </div>
              )}

              <div className="space-y-1 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-semibold text-foreground">{tk(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Coupon discount</span>
                    <span className="font-semibold">-{tk(discount)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between text-base font-extrabold">
                  <span>Total</span>
                  <span>{tk(total)}</span>
                </div>
              </div>

              <Button size="lg" className="w-full" onClick={() => go("/checkout")}>
                Checkout <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="w-full" asChild>
                <Link to="/cart" onClick={() => setCartOpen(false)}>View full cart</Link>
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
