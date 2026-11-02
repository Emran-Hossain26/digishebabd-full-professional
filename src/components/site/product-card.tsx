// ProductCard — used on Home, Shop, related products, wishlist grids.

import { Link } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ProductArt } from "@/components/site/product-art";
import { PriceTag, StarRating } from "@/components/site/bits";
import { useCart } from "@/context/cart";
import { useAuth } from "@/context/auth";
import { useData } from "@/data/store";
import { tk } from "@/lib/format";
import { displayMinPrice } from "@/lib/checkout";
import { toast } from "sonner";
import type { Product } from "@/data/types";
import { cn } from "@/lib/utils";

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const { add, wishlist, toggleWish, setCartOpen } = useCart();
  const { user } = useAuth();
  const reviews = useData("reviews");
  const wished = wishlist.includes(product.id);
  const from = displayMinPrice(product);
  const base = Math.min(...product.plans.map((p) => p.price));
  const old = product.plans.find((p) => p.old)?.old;
  const discount = old && old > from ? Math.round(((old - from) / old) * 100) : from < base ? Math.round(((base - from) / base) * 100) : 0;
  const approved = reviews.filter((r) => r.productId === product.id && r.approved);
  const rating = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 0;

  const quickAdd = () => {
    const cheapest = [...product.plans].sort((a, b) => a.price - b.price)[0];
    if (!cheapest) return;
    add(product, cheapest.label, 1);
    setCartOpen(true);
    toast.success(`${product.name} added to cart`);
  };

  return (
    <Card className={cn("group relative flex h-full flex-col overflow-hidden pt-0 transition-shadow hover:shadow-lg", className)}>
      <button
        type="button"
        aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        onClick={() => {
          toggleWish(product.id);
          toast(wished ? "Removed from wishlist" : user ? "Added to wishlist" : "Added to wishlist (sign in to keep it)");
        }}
        className="absolute right-2.5 top-2.5 z-20 grid h-8 w-8 place-items-center rounded-full bg-background/80 shadow-sm backdrop-blur transition hover:scale-110"
      >
        <Heart className={cn("h-4 w-4", wished ? "fill-sale text-sale" : "text-foreground")} />
      </button>

      <Link to={`/product/${product.id}`} className="relative block">
        <ProductArt product={product} className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.03]" iconSize="text-5xl" />
        <div className="absolute left-2.5 top-2.5 z-10 flex flex-col gap-1.5">
          {discount > 0 && <Badge className="bg-sale text-white hover:bg-sale">-{discount}%</Badge>}
          {product.deal && <Badge className="bg-star text-deep hover:bg-star">🔥 Deal</Badge>}
        </div>
        {!product.inStock && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-background/60 backdrop-blur-[2px]">
            <Badge variant="secondary" className="text-sm font-bold">Out of stock</Badge>
          </div>
        )}
      </Link>

      <CardContent className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{product.category}</p>
        <Link to={`/product/${product.id}`} className="line-clamp-2 text-sm font-bold leading-snug hover:text-primary">
          {product.name}
        </Link>
        <p className="line-clamp-2 text-xs text-muted-foreground">{product.short}</p>
        {rating > 0 && (
          <div className="flex items-center gap-1.5">
            <StarRating value={rating} size="h-3.5 w-3.5" />
            <span className="text-[11px] text-muted-foreground">({approved.length})</span>
          </div>
        )}
        <div className="mt-auto pt-1.5">
          <PriceTag price={from} old={old} />
          {product.plans.length > 1 && <span className="ml-1 text-[11px] text-muted-foreground">onwards</span>}
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <Button
          className="w-full"
          size="sm"
          onClick={quickAdd}
          disabled={!product.inStock}
          variant={product.inStock ? "default" : "secondary"}
        >
          <ShoppingBag className="h-4 w-4" />
          {product.inStock ? "Add to Cart" : "Unavailable"}
        </Button>
      </CardFooter>
    </Card>
  );
}

/** Compact list-row variant used by shop list view & wishlist. */
export function ProductRow({ product }: { product: Product }) {
  const { add, setCartOpen } = useCart();
  const from = displayMinPrice(product);
  const old = product.plans.find((p) => p.old)?.old;
  return (
    <Card className="flex overflow-hidden pt-0">
      <Link to={`/product/${product.id}`} className="w-28 shrink-0 sm:w-40">
        <ProductArt product={product} className="h-full w-full" iconSize="text-3xl" showName={false} />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{product.category}</p>
        <Link to={`/product/${product.id}`} className="font-bold hover:text-primary">{product.name}</Link>
        <p className="line-clamp-2 text-xs text-muted-foreground">{product.short}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <PriceTag price={from} old={old} />
          <Button size="sm" disabled={!product.inStock} onClick={() => {
            const cheapest = [...product.plans].sort((a, b) => a.price - b.price)[0];
            if (cheapest) {
              add(product, cheapest.label, 1);
              setCartOpen(true);
              toast.success(`${product.name} (${cheapest.label}) added — ${tk(cheapest.price)}`);
            }
          }}>
            <ShoppingBag className="h-4 w-4" /> Add to Cart
          </Button>
        </div>
      </div>
    </Card>
  );
}
