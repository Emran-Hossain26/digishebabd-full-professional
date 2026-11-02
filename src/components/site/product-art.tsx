// ProductArt — image when available, otherwise branded gradient art.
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
  const gradient = product.gradient ?? "from-primary to-deep";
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
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-gradient-to-br", gradient, className)}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(255,255,255,0.25),transparent_55%)]" />
      <div className="relative z-10 flex flex-col items-center gap-1 p-3 text-center">
        <span className={cn("font-extrabold leading-none text-white drop-shadow-sm", iconSize)}>
          {product.brand.slice(0, 1).toUpperCase()}
        </span>
        {showName && (
          <span className="line-clamp-2 max-w-full text-[11px] font-semibold text-white/90">{product.brand} · {product.name}</span>
        )}
      </div>
    </div>
  );
}
