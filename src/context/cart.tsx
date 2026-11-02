// Cart + wishlist + coupon context.
// Guest carts live in localStorage and merge into the user's cart on sign-in.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { db, useData } from "@/data/store";
import type { Product } from "@/data/types";
import { priceLines, type CartLine, type PricedLine } from "@/lib/checkout";
import { useAuth } from "@/context/auth";

type CartContextValue = {
  lines: CartLine[];
  priced: PricedLine[];
  count: number;
  subtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  add: (product: Product, plan: string, qty?: number) => void;
  setQty: (productId: string, plan: string, qty: number) => void;
  removeLine: (productId: string, plan: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWish: (productId: string) => void;
  couponCode: string | null;
  setCouponCode: (code: string | null) => void;
  coupon: { code: string; type: "percent" | "fixed"; value: number } | null;
};

const CartContext = createContext<CartContextValue | null>(null);

const cartKey = (scope: string) => `dsb:cart:${scope}`;
const wishKey = (scope: string) => `dsb:wish:${scope}`;
const GUEST = "guest";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const products = useData("products");
  const coupons = useData("coupons");
  const scope = user?.id ?? GUEST;

  const [lines, setLines] = useState<CartLine[]>(() => readJson<CartLine[]>(cartKey(GUEST), []));
  const [wishlist, setWishlist] = useState<string[]>(() => readJson<string[]>(wishKey(GUEST), []));
  const [couponCode, setCouponCode] = useState<string | null>(() => localStorage.getItem("dsb:coupon"));
  const [cartOpen, setCartOpen] = useState(false);

  // Merge guest cart/wishlist into the user's on sign-in, and switch scope.
  useEffect(() => {
    const guestCart = readJson<CartLine[]>(cartKey(GUEST), []);
    const userCart = readJson<CartLine[]>(cartKey(scope), []);
    if (scope !== GUEST && guestCart.length > 0) {
      const merged = [...userCart];
      for (const gl of guestCart) {
        const found = merged.find((l) => l.productId === gl.productId && l.plan === gl.plan);
        if (found) found.qty = Math.min(99, found.qty + gl.qty);
        else merged.push(gl);
      }
      localStorage.setItem(cartKey(scope), JSON.stringify(merged));
      localStorage.removeItem(cartKey(GUEST));
      setLines(merged);
    } else {
      setLines(userCart);
    }

    const guestWish = readJson<string[]>(wishKey(GUEST), []);
    const userWish = readJson<string[]>(wishKey(scope), []);
    if (scope !== GUEST && guestWish.length > 0) {
      const merged = [...new Set([...userWish, ...guestWish])];
      localStorage.setItem(wishKey(scope), JSON.stringify(merged));
      localStorage.removeItem(wishKey(GUEST));
      setWishlist(merged);
    } else {
      setWishlist(userWish);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const persistLines = useCallback(
    (next: CartLine[]) => {
      setLines(next);
      localStorage.setItem(cartKey(scope), JSON.stringify(next));
    },
    [scope],
  );

  const add = useCallback(
    (product: Product, plan: string, qty = 1) => {
      const next = [...lines];
      const found = next.find((l) => l.productId === product.id && l.plan === plan);
      if (found) found.qty = Math.min(99, found.qty + qty);
      else next.push({ productId: product.id, plan, qty: Math.min(99, Math.max(1, qty)) });
      persistLines(next);
    },
    [lines, persistLines],
  );

  const setQty = useCallback(
    (productId: string, plan: string, qty: number) => {
      const next = lines
        .map((l) => (l.productId === productId && l.plan === plan ? { ...l, qty: Math.min(99, Math.max(0, qty)) } : l))
        .filter((l) => l.qty > 0);
      persistLines(next);
    },
    [lines, persistLines],
  );

  const removeLine = useCallback(
    (productId: string, plan: string) => {
      persistLines(lines.filter((l) => !(l.productId === productId && l.plan === plan)));
    },
    [lines, persistLines],
  );

  const clearCart = useCallback(() => persistLines([]), [persistLines]);

  const toggleWish = useCallback(
    (productId: string) => {
      const next = wishlist.includes(productId) ? wishlist.filter((w) => w !== productId) : [...wishlist, productId];
      setWishlist(next);
      localStorage.setItem(wishKey(scope), JSON.stringify(next));
    },
    [wishlist, scope],
  );

  const handleSetCoupon = useCallback((code: string | null) => {
    setCouponCode(code);
    if (code) localStorage.setItem("dsb:coupon", code);
    else localStorage.removeItem("dsb:coupon");
  }, []);

  const priced = useMemo(() => priceLines(lines, products), [lines, products]);
  const subtotal = useMemo(() => priced.reduce((s, l) => s + l.lineTotal, 0), [priced]);
  const count = useMemo(() => priced.reduce((s, l) => s + l.qty, 0), [priced]);

  const coupon = useMemo(() => {
    if (!couponCode) return null;
    const c = coupons.find((x) => x.code === couponCode.toUpperCase() && x.active);
    return c ? { code: c.code, type: c.type, value: c.value } : null;
  }, [couponCode, coupons]);

  const value: CartContextValue = {
    lines,
    priced,
    count,
    subtotal,
    cartOpen,
    setCartOpen,
    add,
    setQty,
    removeLine,
    clearCart,
    wishlist,
    toggleWish,
    couponCode,
    setCouponCode: handleSetCoupon,
    coupon,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
