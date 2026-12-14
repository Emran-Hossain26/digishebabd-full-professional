// Compare products (F30) — side-by-side plans, prices and features.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GitCompareArrows, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProductArt } from "@/components/site/product-art";
import { EmptyState, PriceTag, StarRating } from "@/components/site/bits";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { useT } from "@/context/lang";
import { useFmt } from "@/context/currency";
import { clearCompare, getCompare, toggleCompare } from "@/lib/lists";
import { displayMinPrice } from "@/lib/checkout";

export function ComparePage() {
  usePageMeta("Compare products", undefined, undefined, { noindex: true });
  const { t } = useT();
  const { fmt } = useFmt();
  const products = useData("products");
  const reviews = useData("reviews");
  const [ids, setIds] = useState<string[]>(() => getCompare());

  useEffect(() => {
    const sync = () => setIds(getCompare());
    window.addEventListener("dsb-lists", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("dsb-lists", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const items = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean);

  if (items.length < 2) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<GitCompareArrows className="h-6 w-6" />}
          title={t("No products to compare yet")}
          text="Tap the compare icon on at least two product pages, then come back."
          actionLabel={t("Shop")}
          actionTo="/shop"
        />
      </div>
    );
  }

  const ratingOf = (pid: string) => {
    const rs = reviews.filter((r) => r.productId === pid && r.approved);
    return rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("Compare products")}</h1>
        <Button variant="outline" size="sm" onClick={() => { clearCompare(); setIds([]); }}>{t("Clear all filters").replace("filters", "compare")}</Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-36">{t("Categories")}</TableHead>
              {items.map((p) => (
                <TableHead key={p!.id} className="min-w-52">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/product/${p!.id}`} className="flex flex-col items-center gap-2 text-center">
                      <ProductArt product={p!} className="h-16 w-16 rounded-xl" iconSize="text-xl" showName={false} />
                      <span className="text-sm font-bold hover:text-primary">{p!.name}</span>
                    </Link>
                    <button
                      aria-label="Remove"
                      className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setIds(toggleCompare(p!.id))}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-semibold">{t("Price")}</TableCell>
              {items.map((p) => (
                <TableCell key={p!.id}><PriceTag price={displayMinPrice(p!)} old={p!.plans.find((pl) => pl.old)?.old} /></TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold">{t("Reviews")}</TableCell>
              {items.map((p) => (
                <TableCell key={p!.id}>
                  {ratingOf(p!.id) > 0 ? <StarRating value={ratingOf(p!.id)} size="h-3.5 w-3.5" /> : <span className="text-xs text-muted-foreground">—</span>}
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold">{t("Plan")}</TableCell>
              {items.map((p) => (
                <TableCell key={p!.id} className="text-xs">
                  {p!.plans.map((pl) => `${pl.label}: ${fmt(pl.price)}`).join(" · ")}
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold">{t("Categories")}</TableCell>
              {items.map((p) => <TableCell key={p!.id} className="text-xs">{p!.category} · {p!.brand}</TableCell>)}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold align-top">{t("What you get")}</TableCell>
              {items.map((p) => (
                <TableCell key={p!.id} className="align-top text-xs text-muted-foreground">
                  <ul className="list-disc space-y-1 pl-4">
                    {p!.features.slice(0, 4).map((f) => <li key={f}>{f}</li>)}
                  </ul>
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell />
              {items.map((p) => (
                <TableCell key={p!.id}>
                  <Button asChild size="sm" className="w-full">
                    <Link to={`/product/${p!.id}`}>{t("Buy Now")}</Link>
                  </Button>
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
