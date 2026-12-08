// Shop — real search (header search lands here), category/price filters,
// sorting, grid/list views and pagination.

import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LayoutGrid, List, PackageSearch, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ProductCard, ProductRow } from "@/components/site/product-card";
import { EmptyState } from "@/components/site/bits";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { shopCategoryUrl } from "@/lib/slug";
import { minPrice, tk } from "@/lib/format";
import type { SortKey } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

const SORTS: { key: SortKey; label: string }[] = [
  { key: "popularity", label: "Most popular" },
  { key: "latest", label: "Newest first" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
];

export function Shop() {
  const products = useData("products");
  const categories = useData("categories");
  const [params, setParams] = useSearchParams();

  const initialQ = params.get("q") ?? "";
  const initialCat = params.get("cat");

  const [q, setQ] = useState(initialQ);
  const [cats, setCats] = useState<string[]>(initialCat ? [initialCat] : []);
  const [sort, setSort] = useState<SortKey>((params.get("sort") as SortKey) ?? "popularity");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const priceCeiling = useMemo(
    () => Math.max(1000, ...products.map((p) => minPrice(p.plans))),
    [products],
  );
  const [maxPrice, setMaxPrice] = useState<number>(priceCeiling);

  usePageMeta(
    "Digital shop: genuine licences and subscriptions",
    "Windows, Office, Adobe, Canva, Netflix, ChatGPT Plus and more. Pay with bKash, Nagad, Rocket or card.",
    undefined,
    { path: initialCat ? shopCategoryUrl(initialCat) : "/shop" },
  );

  const filtered = useMemo(() => {
    const needle = q.toLowerCase().trim();
    const list = products.filter((p) => {
      if (cats.length > 0 && !cats.includes(p.category)) return false;
      if (minPrice(p.plans) > maxPrice) return false;
      if (inStockOnly && !p.inStock) return false;
      if (needle && !`${p.name} ${p.brand} ${p.short} ${p.category}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    const cmp: Record<SortKey, (a: (typeof list)[0], b: (typeof list)[0]) => number> = {
      popularity: (a, b) => b.popularity - a.popularity,
      latest: (a, b) => b.addedAt.localeCompare(a.addedAt),
      "price-asc": (a, b) => minPrice(a.plans) - minPrice(b.plans),
      "price-desc": (a, b) => minPrice(b.plans) - minPrice(a.plans),
    };
    return [...list].sort(cmp[sort]);
  }, [products, cats, maxPrice, inStockOnly, q, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const toggleCat = (name: string) => {
    setCats((prev) => (prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]));
    setPage(1);
    const next = new URLSearchParams(params);
    if (cats.includes(name)) next.delete("cat");
    else next.set("cat", name);
    setParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{initialCat || "Shop"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {filtered.length} product{filtered.length === 1 ? "" : "s"} found{q ? ` for “${q}”` : ""}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* ── Filters ── */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:space-y-6 lg:self-start">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Search in shop…"
              className="pl-9"
            />
          </div>

          {/* Phones: swipeable category chips plus a Filters toggle */}
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-bold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            </button>
            {[...categories].sort((a, b) => a.order - b.order).map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={cats.includes(c.name)}
                onClick={() => toggleCat(c.name)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition",
                  cats.includes(c.name) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                )}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className={cn("space-y-6 rounded-xl border border-border bg-card p-4 lg:block lg:border-0 lg:bg-transparent lg:p-0", showFilters ? "block" : "hidden")}>
          <div className="hidden lg:block">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide">Categories</h3>
            <div className="space-y-2.5">
              {[...categories].sort((a, b) => a.order - b.order).map((c) => (
                <Label key={c.id} className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                  <Checkbox checked={cats.includes(c.name)} onCheckedChange={() => toggleCat(c.name)} />
                  <span className="mr-1">{c.icon}</span> {c.name}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {products.filter((p) => p.category === c.name).length}
                  </span>
                </Label>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide">Max price</h3>
            <Slider
              value={[maxPrice]}
              min={100}
              max={priceCeiling}
              step={100}
              onValueChange={([v]) => { setMaxPrice(v ?? priceCeiling); setPage(1); }}
              className="w-full"
            />
            <p className="mt-2 text-sm font-semibold">Up to {tk(maxPrice)}</p>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="instock" className="text-sm font-medium">In stock only</Label>
            <Switch id="instock" checked={inStockOnly} onCheckedChange={(v) => { setInStockOnly(v); setPage(1); }} />
          </div>
          </div>
        </aside>

        {/* ── Results ── */}
        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <Select value={sort} onValueChange={(v) => { setSort(v as SortKey); setPage(1); }}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <ToggleGroup type="single" value={view} onValueChange={(v) => v && setView(v as "grid" | "list")} variant="outline">
              <ToggleGroupItem value="grid" aria-label="Grid view"><LayoutGrid className="h-4 w-4" /></ToggleGroupItem>
              <ToggleGroupItem value="list" aria-label="List view"><List className="h-4 w-4" /></ToggleGroupItem>
            </ToggleGroup>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-6 w-6" />}
              title="No products match your filters"
              text="Try clearing some filters or searching for something else."
              actionLabel="Clear all filters"
              onAction={() => { setQ(""); setCats([]); setMaxPrice(priceCeiling); setInStockOnly(false); setParams({}, { replace: true }); }}
            />
          ) : view === "grid" ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {visible.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {visible.map((p) => <ProductRow key={p.id} product={p} />)}
            </div>
          )}

          {pageCount > 1 && (
            <div className="mt-8 flex justify-center">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => { e.preventDefault(); setPage(Math.max(1, current - 1)); }}
                      aria-disabled={current === 1}
                      className={cn(current === 1 && "pointer-events-none opacity-50")}
                    />
                  </PaginationItem>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                    <PaginationItem key={n}>
                      <PaginationLink
                        href="#"
                        isActive={n === current}
                        onClick={(e) => { e.preventDefault(); setPage(n); }}
                      >
                        {n}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => { e.preventDefault(); setPage(Math.min(pageCount, current + 1)); }}
                      aria-disabled={current === pageCount}
                      className={cn(current === pageCount && "pointer-events-none opacity-50")}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
