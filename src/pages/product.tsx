// Product detail — gallery, plans (flash-sale aware), qty, buy/add, features,
// video (F29), cross-sell (F13), notify-me (F12), compare (F30), bundle parts
// (F8), reviews with photos (F34), related, JSON-LD (F26).

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  BadgeCheck,
  Bell,
  ChevronRight,
  Clock3,
  GitCompareArrows,
  Heart,
  MessageSquarePlus,
  ShieldCheck,
  ShoppingBag,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductArt } from "@/components/site/product-art";
import { EmptyState, PriceTag, QtyInput, SectionHeading, StarRating } from "@/components/site/bits";
import { ProductCard } from "@/components/site/product-card";
import { useCart } from "@/context/cart";
import { useAuth } from "@/context/auth";
import { useT } from "@/context/lang";
import { useFmt } from "@/context/currency";
import { db, useData, useSettings } from "@/data/store";
import { usePageMeta, useJsonLd } from "@/lib/seo";
import { formatDateTime, tk } from "@/lib/format";
import { displayMinPrice } from "@/lib/checkout";
import { effectiveStock } from "@/lib/keys";
import { pushRecent, getCompare, toggleCompare } from "@/lib/lists";
import { uid } from "@/data/ids";
import { cn } from "@/lib/utils";

export function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useT();
  const { fmt } = useFmt();
  const products = useData("products");
  const categories = useData("categories");
  const reviewsAll = useData("reviews");
  const settings = useSettings();
  const { add, setCartOpen, wishlist, toggleWish } = useCart();
  const { user } = useAuth();

  const product = products.find((p) => p.id === id);
  usePageMeta(product?.name ?? product?.nameBn, product?.short, product?.images[0]);

  const [planIdx, setPlanIdx] = useState(0);
  const [qty, setQtyLocal] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewPhotos, setReviewPhotos] = useState("");
  const [notifyContact, setNotifyContact] = useState("");
  const [compareCount, setCompareCount] = useState(() => getCompare().length);

  // recently viewed (F28)
  useEffect(() => {
    if (product) pushRecent(product.id);
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const reviews = useMemo(
    () => reviewsAll.filter((r) => r.productId === id && r.approved).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviewsAll, id],
  );

  const stock = product ? effectiveStock(product.id) : { unlimited: false, count: 0, inStock: false };
  const soldOut = product ? !stock.inStock : false;
  const canNotify = settings.notifyMe.enabled && soldOut;

  // JSON-LD Product schema (F26)
  const jsonLd = useMemo(() => {
    if (!product) return null;
    const price = displayMinPrice(product);
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.short,
      brand: { "@type": "Brand", name: product.brand },
      offers: { "@type": "Offer", price, priceCurrency: "BDT", availability: stock.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
    };
  }, [product, stock.inStock]);
  useJsonLd(jsonLd);

  const crossSell = useMemo(
    () => (product?.crossSell ?? []).map((cid) => products.find((p) => p.id === cid)).filter(Boolean).slice(0, 3),
    [product?.crossSell, products],
  );

  const [compareIds, setCompareIds] = useState<string[]>(() => getCompare());

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title={t("Page not found")}
          text={t("This page wandered off")}
          actionLabel={t("Shop")}
          actionTo="/shop"
        />
      </div>
    );
  }

  const plan = product.plans[Math.min(planIdx, product.plans.length - 1)] ?? product.plans[0];
  if (!plan) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title={t("Page not found")} actionLabel={t("Shop")} actionTo="/shop" />
      </div>
    );
  }
  const saleNow = displayMinPrice(product) < Math.min(...product.plans.map((p) => p.price));
  const discount = plan.old && plan.old > plan.price ? Math.round(((plan.old - plan.price) / plan.old) * 100) : 0;
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const related = products.filter((p) => p.category === product.category && p.id !== product.id && p.inStock).slice(0, 4);
  const cat = categories.find((c) => c.name === product.category);
  const wished = wishlist.includes(product.id);
  const gallery = product.images.length > 0 ? product.images : [];
  const bundleProducts = (product.bundleItems ?? []).map((b) => products.find((p) => p.id === b.productId)).filter(Boolean);
  const inCompare = compareIds.includes(product.id);

  const doAdd = (openCart = true) => {
    if (soldOut) {
      toast.error(t("Out of stock"));
      return;
    }
    add(product, plan.label, qty);
    if (openCart) setCartOpen(true);
    toast.success(`${product.name} (${plan.label}) × ${qty} — ${t("Add to Cart")} ✓`);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (reviewText.trim().length < 5) {
      toast.error("Please write at least a few words");
      return;
    }
    await db.put("reviews", {
      id: uid("rev"),
      productId: product.id,
      userId: user.id,
      userName: user.name,
      rating: Math.min(5, Math.max(1, reviewRating)) as 1 | 2 | 3 | 4 | 5,
      comment: reviewText.trim(),
      approved: false,
      createdAt: new Date().toISOString(),
      photos: reviewPhotos.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 3),
    });
    await db.logActivity(user.email, `Reviewed ${product.name}`, "awaiting moderation");
    setReviewText("");
    setReviewRating(5);
    setReviewPhotos("");
    toast.success("Thanks! Your review will appear after moderation.");
  };

  const subscribeNotify = async (e: React.FormEvent) => {
    e.preventDefault();
    const contact = notifyContact.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact) && !/^01[3-9]\d{8}$/.test(contact.replace(/\D/g, ""))) {
      toast.error("Enter a valid email or mobile number");
      return;
    }
    await db.put("stockAlerts", {
      id: uid("stk"),
      productId: product.id,
      contact,
      userId: user?.id,
      notified: false,
      createdAt: new Date().toISOString(),
    });
    setNotifyContact("");
    toast.success("You'll be notified the moment it's back in stock!");
  };

  const onToggleCompare = () => {
    const next = toggleCompare(product.id);
    setCompareIds(next);
    setCompareCount(next.length);
    toast(next.includes(product.id) ? "Added to compare" : "Removed from compare", {
      action: next.length >= 2 ? { label: t("Compare"), onClick: () => navigate("/compare") } : undefined,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink asChild><Link to="/">{t("Home")}</Link></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink asChild><Link to="/shop">{t("Shop")}</Link></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><span className="font-semibold">{product.name}</span></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* ── Gallery ── */}
        <div>
          <div className="relative overflow-hidden rounded-3xl border border-border">
            <ProductArt key={activeImage} product={{ ...product, images: gallery[activeImage] ? [gallery[activeImage]!] : [] }} className="aspect-square w-full" iconSize="text-8xl" showName={!gallery.length} />
            <div className="absolute left-4 top-4 flex gap-2">
              {discount > 0 && <Badge className="bg-sale text-white hover:bg-sale">-{discount}% {t("Discount").toLowerCase()}</Badge>}
              {saleNow && <Badge className="bg-sale text-white hover:bg-sale">⚡ Flash Sale</Badge>}
              {product.deal && <Badge className="bg-star text-deep hover:bg-star">🔥 Deal</Badge>}
            </div>
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {gallery.map((img, i) => (
                <button
                  key={img + i}
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition",
                    i === activeImage ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <ProductArt product={{ ...product, images: [img] }} className="h-full w-full" iconSize="text-lg" showName={false} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Buy box ── */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">{cat?.icon} {product.category} · {product.brand}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{product.name}</h1>
          {product.nameBn && <p className="mt-0.5 text-lg font-semibold text-muted-foreground">{product.nameBn}</p>}
          <p className="mt-2 text-muted-foreground">{product.short}</p>

          {reviews.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <StarRating value={avg} />
              <span className="text-sm text-muted-foreground">{avg.toFixed(1)} · {reviews.length} {t("Reviews").toLowerCase()}</span>
            </div>
          )}

          <Separator className="my-5" />

          {/* Plans */}
          <p className="mb-2 text-sm font-bold">{t("Choose your plan")}</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {product.plans.map((p, i) => (
              <button
                key={p.label}
                type="button"
                onClick={() => { setPlanIdx(i); setQtyLocal(1); }}
                className={cn(
                  "flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left transition",
                  i === planIdx ? "border-primary bg-accent" : "border-border bg-card hover:border-primary/50",
                )}
              >
                <div>
                  <p className="text-sm font-bold">{p.label}</p>
                  {p.old && p.old > p.price && <p className="text-xs text-muted-foreground line-through">{fmt(p.old)}</p>}
                </div>
                <span className="text-base font-extrabold text-primary">{fmt(p.price)}</span>
              </button>
            ))}
          </div>

          {/* Bundle contents (F8) */}
          {product.isBundle && bundleProducts.length > 0 && (
            <div className="mt-4 rounded-xl border border-border bg-accent/50 p-3">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-primary">{t("This bundle includes")}</p>
              <ul className="space-y-1 text-sm">
                {bundleProducts.map((bp) => (
                  <li key={bp!.id} className="flex items-center gap-1.5">
                    <BadgeCheck className="h-3.5 w-3.5 text-primary" /> {bp!.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Stock info (F16) */}
          {!stock.unlimited && (
            <p className={cn("mt-3 text-xs font-semibold", stock.inStock ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
              {stock.inStock ? `✓ ${stock.count} in stock` : `✗ ${t("Out of stock")}`}
            </p>
          )}

          <div className="mt-4 flex items-center gap-4">
            <PriceTag price={plan.price} old={plan.old} size="lg" />
            <QtyInput value={qty} onChange={setQtyLocal} />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="lg" className="flex-1 sm:flex-none sm:px-8" onClick={() => doAdd(true)} disabled={soldOut}>
              <ShoppingBag className="h-4 w-4" /> {soldOut ? t("Out of stock") : t("Add to Cart")}
            </Button>
            <Button
              size="lg"
              variant="deep"
              className="flex-1 sm:flex-none sm:px-8"
              onClick={() => { doAdd(false); navigate("/checkout"); }}
              disabled={soldOut}
            >
              <Zap className="h-4 w-4" /> {t("Buy Now")}
            </Button>
            <Button size="lg" variant="outline" aria-label="Toggle wishlist" onClick={() => toggleWish(product.id)}>
              <Heart className={cn("h-4 w-4", wished && "fill-sale text-sale")} />
            </Button>
            <Button
              size="lg"
              variant="outline"
              aria-label={t("Compare")}
              title={t("Compare products")}
              className={cn(inCompare && "border-primary text-primary")}
              onClick={onToggleCompare}
            >
              <GitCompareArrows className="h-4 w-4" />
              {compareCount > 0 && <span className="ml-1 text-xs font-bold">{compareCount}</span>}
            </Button>
          </div>

          {/* Trust chips */}
          <div className="mt-6 grid gap-2 rounded-2xl border border-border bg-muted/40 p-4 text-sm sm:grid-cols-3">
            <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-primary" /> {t("100% Genuine")}</span>
            <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" /> {t("Instant Delivery")}</span>
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> {t("Full Warranty")}</span>
          </div>

          {/* Features */}
          {product.features.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wide">{t("What you get")}</h2>
              <ul className="space-y-1.5">
                {product.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Description */}
          <div className="mt-6">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide">{t("Description")}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
          </div>

          {/* Video (F29) */}
          {product.videoUrl && (
            <div className="mt-6">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wide">{t("Video")}</h2>
              <div className="aspect-video overflow-hidden rounded-2xl border border-border">
                <iframe
                  src={product.videoUrl.replace("watch?v=", "embed/")}
                  title={`${product.name} video`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
                  allowFullScreen
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Notify me (F12) ── */}
      {canNotify && (
        <Card className="mx-auto mt-10 max-w-2xl pt-6">
          <CardContent>
            <form onSubmit={subscribeNotify} className="flex flex-col items-center gap-3 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-primary"><Bell className="h-6 w-6" /></span>
              <p className="font-bold">{t("Notify me when available")}</p>
              <div className="flex w-full max-w-md gap-2">
                <Input value={notifyContact} onChange={(e) => setNotifyContact(e.target.value)} placeholder="email or 01XXXXXXXXX" />
                <Button type="submit" className="shrink-0"><Bell className="h-4 w-4" /> {t("Notify me when available")}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ── Cross-sell (F13) ── */}
      {crossSell.length > 0 && (
        <section className="mt-14">
          <SectionHeading eyebrow={t("Frequently bought together")} title={t("Frequently bought together")} />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {crossSell.map((p) => <ProductCard key={p!.id} product={p!} />)}
          </div>
        </section>
      )}

      {/* ── Reviews ── */}
      <section className="mt-14">
        <SectionHeading eyebrow={t("Reviews")} title={`${t("Customer Reviews")} ${reviews.length > 0 ? `(${reviews.length})` : ""}`} />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            {reviews.length === 0 && (
              <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No reviews yet — be the first to share your experience.
              </p>
            )}
            {reviews.map((r) => (
              <Card key={r.id} className="pt-5">
                <CardContent>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">{r.userName.slice(0, 1)}</span>
                      <div>
                        <p className="text-sm font-bold">{r.userName}</p>
                        <p className="text-[11px] text-muted-foreground">{formatDateTime(r.createdAt)}</p>
                      </div>
                    </div>
                    <StarRating value={r.rating} size="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{r.comment}</p>
                  {r.photos && r.photos.length > 0 && (
                    <div className="mt-3 flex gap-2">
                      {r.photos.map((ph) => (
                        <a key={ph} href={ph} target="_blank" rel="noreferrer" className="h-16 w-16 overflow-hidden rounded-lg border border-border">
                          <img src={ph} alt="review" className="h-full w-full object-cover" loading="lazy" />
                        </a>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="h-fit pt-6">
            <CardContent>
              <p className="flex items-center gap-2 font-bold"><MessageSquarePlus className="h-4 w-4 text-primary" /> {t("Write a review")}</p>
              {user ? (
                <form onSubmit={submitReview} className="mt-4 space-y-3">
                  <Select value={String(reviewRating)} onValueChange={(v) => setReviewRating(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <SelectItem key={n} value={String(n)}>{n} ★</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="How was the product & delivery?" rows={4} />
                  <Textarea
                    value={reviewPhotos}
                    onChange={(e) => setReviewPhotos(e.target.value)}
                    placeholder="Photo URLs (optional, one per line, max 3)"
                    rows={2}
                    className="text-xs"
                  />
                  <Button type="submit" className="w-full">{t("Submit review")}</Button>
                  <p className="text-xs text-muted-foreground">Reviews are published after a quick moderation check.</p>
                </form>
              ) : (
                <div className="mt-4 text-sm text-muted-foreground">
                  <Button asChild size="sm" className="mt-2"><Link to={`/auth?redirect=/product/${product.id}`}>{t("Sign in to review")}</Link></Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ── Related ── */}
      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeading eyebrow={t("You may also like")} title={`${t("You may also like")}`} linkTo={`/shop?cat=${encodeURIComponent(product.category)}`} linkLabel={t("Shop")} />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
