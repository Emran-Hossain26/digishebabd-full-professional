// ProductArt — image when available, otherwise a restrained brand tile.
// Reused by product cards, mini-cart thumbs, admin tables and the gallery.

import { cn } from "@/lib/utils";
import type { Product } from "@/data/types";

export function ProductArt({
  product,
  className,
  iconSize = "text-4xl",
  showName = true,
}: {
  product: Pick<Product, "name" | "brand" | "gradient" | "images">;
  className?: string;
  iconSize?: string;
  showName?: boolean;
}) {
  if (product.images && product.images.length > 0) {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        <img
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      </div>
    );
  }
  return (
    <div
      className={cn("relative flex items-center justify-center overflow-hidden bg-deep", className)}
      style={{
        backgroundImage:
          "radial-gradient(circle at 80% 15%, color-mix(in oklab, var(--primary) 28%, transparent), transparent 55%), radial-gradient(color-mix(in oklab, white 7%, transparent) 1px, transparent 1px)",
        backgroundSize: "auto, 14px 14px",
      }}
    >
      <div className="relative z-10 flex flex-col items-center gap-2 p-3 text-center">
        <span className={cn("grid place-items-center rounded-2xl border border-white/15 bg-white/10 px-5 py-3 font-extrabold leading-none text-white backdrop-blur-sm", iconSize)}>
          {product.brand.slice(0, 1).toUpperCase()}
        </span>
        {showName && (
          <span className="line-clamp-1 max-w-full text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">{product.brand}</span>
        )}
      </div>
    </div>
  );
}
