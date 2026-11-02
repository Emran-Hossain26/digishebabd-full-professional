// Small shared UI pieces used across the storefront.

import { Link } from "react-router-dom";
import { ArrowRight, Minus, Plus, Star, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tk } from "@/lib/format";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  linkTo,
  linkLabel,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  linkTo?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-widest text-primary">{eyebrow}</p>}
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1 max-w-xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {linkTo && (
        <Link to={linkTo} className="group inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          {linkLabel ?? "View all"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export function StarRating({
  value,
  size = "h-4 w-4",
  className,
}: {
  value: number;
  size?: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(size, i <= Math.round(value) ? "fill-star text-star" : "text-muted-foreground/40")}
        />
      ))}
    </span>
  );
}

export function PriceTag({
  price,
  old,
  size = "md",
  className,
}: {
  price: number;
  old?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)}>
      <span
        className={cn(
          "font-extrabold text-primary",
          size === "sm" && "text-sm",
          size === "md" && "text-base",
          size === "lg" && "text-2xl",
        )}
      >
        {tk(price)}
      </span>
      {old !== undefined && old > price && (
        <span className={cn("text-muted-foreground line-through", size === "lg" ? "text-sm" : "text-xs")}>{tk(old)}</span>
      )}
    </span>
  );
}

export function QtyInput({
  value,
  onChange,
  max = 99,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center rounded-lg border border-border", className)}>
      <button
        type="button"
        aria-label="Decrease quantity"
        className="grid h-8 w-8 place-items-center rounded-l-lg text-muted-foreground hover:bg-muted disabled:opacity-40"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-8 text-center text-sm font-bold tabular-nums">{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        className="grid h-8 w-8 place-items-center rounded-r-lg text-muted-foreground hover:bg-muted disabled:opacity-40"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  actionLabel,
  actionTo,
  onAction,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  text?: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center", className)}>
      <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
        {icon ?? <ShoppingBag className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {actionLabel && actionTo && (
        <Button asChild className="mt-4">
          <Link to={actionTo}>{actionLabel}</Link>
        </Button>
      )}
      {actionLabel && !actionTo && (
        <Button className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
