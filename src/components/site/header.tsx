// Site header: announcement bar, sticky nav, working search, cart & account,
// language (বাংলা/EN) + currency toggles, PWA install prompt.

import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Heart,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Search,
  ShoppingBag,
  Sun,
  UserRound,
  Zap,
  DollarSign,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MiniCart } from "@/components/site/mini-cart";
import { SearchBox } from "@/components/site/site-search";
import { useCart } from "@/context/cart";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useT } from "@/context/lang";
import { useFmt } from "@/context/currency";
import { useSettings } from "@/data/store";
import { ROLE_LABEL } from "@/context/auth";
import { cn } from "@/lib/utils";
import { stripEmoji } from "@/lib/text";
import { useBi } from "@/lib/bi";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/software", label: "Software" },
  { to: "/services", label: "Services" },
  { to: "/shop", label: "Digital Shop" },
  { to: "/track-order", label: "Track Order" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
];

type InstallPromptEvent = Event & { prompt: () => Promise<void> };

export function Header() {
  const settings = useSettings();
  const { count, setCartOpen } = useCart();
  const { user, isAdmin, logout } = useAuth();
  const { mode, toggle } = useTheme();
  const { lang, setLang, t } = useT();
  const { inUsd, toggle: toggleUsd } = useFmt();
  const { tr } = useBi();
  const [searchOpen, setSearchOpen] = useState(false); // phone/tablet search bar
  const [mobileOpen, setMobileOpen] = useState(false);
  const [installEvt, setInstallEvt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        const box = document.getElementById("hdr-search");
        if (box && box.offsetParent !== null) box.focus();
        else setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {settings.announcement.enabled && settings.announcement.text && (
        <div className="bg-deep px-4 py-2 text-center text-xs font-medium text-deep-foreground">
          {stripEmoji(settings.announcement.text)}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-border bg-background/97 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Zap className="h-5 w-5" />
            </span>
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-base font-extrabold tracking-tight">{settings.siteName}</span>
              <span className="text-[10px] font-medium text-muted-foreground">{settings.tagline}</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground xl:px-3",
                    isActive && "bg-accent text-accent-foreground",
                  )
                }
              >
                {t(n.label)}
              </NavLink>
            ))}
          </nav>

          {/* Search */}
          <SearchBox
            inputId="hdr-search"
            align="right"
            className="ml-auto hidden w-48 transition-[width] duration-200 focus-within:w-72 xl:block 2xl:w-60 2xl:focus-within:w-96"
            inputClassName="h-10"
            placeholder={tr("Search…", "খুঁজুন…")}
            hint="Ctrl K"
          />

          <div className="ml-auto flex items-center gap-1 xl:ml-2">
            <Button variant="ghost" size="icon" className="rounded-full xl:hidden" aria-label={tr("Search", "খুঁজুন")} onClick={() => setSearchOpen(true)}>
              <Search className="h-5 w-5" />
            </Button>

            {installEvt && (
              <Button
                variant="ghost"
                size="sm"
                className="hidden rounded-full text-primary sm:inline-flex"
                onClick={() => {
                  void installEvt.prompt();
                  setInstallEvt(null);
                }}
              >
                <Download className="h-4 w-4" /> {t("Install")}
              </Button>
            )}

            {settings.currency.enabled && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle currency"
                onClick={toggleUsd}
                className="hidden rounded-full text-xs font-extrabold sm:grid sm:place-items-center"
                title="৳ / $"
              >
                {inUsd ? <DollarSign className="h-4 w-4" /> : "৳"}
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              aria-label="Toggle language"
              onClick={() => setLang(lang === "en" ? "bn" : "en")}
              className="gap-1 rounded-full text-xs font-extrabold"
              title="English / বাংলা"
            >
              <Languages className="h-4 w-4" />
              {lang === "en" ? "বাংলা" : "EN"}
            </Button>

            <Button variant="ghost" size="icon" aria-label={t("Toggle dark mode")} onClick={toggle} className="rounded-full">
              {mode === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            <Button variant="ghost" size="icon" asChild className="relative hidden rounded-full sm:inline-flex">
              <Link to="/account?tab=wishlist" aria-label={t("Wishlist")}>
                <Heart className="h-5 w-5" />
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="relative rounded-full"
              aria-label={`${t("Open cart")} (${count})`}
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-sale px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </Button>

            <Button asChild size="sm" className="ml-1 hidden rounded-full px-4 md:inline-flex">
              <Link to="/demo">{tr("Book a Demo", "ডেমো বুক করুন")}</Link>
            </Button>

            {/* Account */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 rounded-full pl-2 pr-3">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden max-w-24 truncate text-sm font-semibold md:inline">{user.name.split(" ")[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="truncate font-bold">{user.name}</p>
                    <p className="truncate text-xs font-normal text-muted-foreground">{user.email} · {ROLE_LABEL[user.role]}</p>
                    {settings.wallet.enabled && user.balance !== undefined && user.balance > 0 && (
                      <p className="mt-1 text-xs font-bold text-primary">Wallet: ৳{user.balance.toLocaleString("en-US")}</p>
                    )}
                    {settings.loyalty.enabled && user.points !== undefined && user.points > 0 && (
                      <p className="text-xs font-semibold text-primary">{t("Points")}: {user.points.toLocaleString("en-US")}</p>
                    )}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/account"><UserRound className="h-4 w-4" /> {t("My Account")}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/account?tab=orders"><Package className="h-4 w-4" /> {t("My Orders")}</Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin"><LayoutDashboard className="h-4 w-4" /> {t("Admin Panel")}</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" /> {t("Sign out")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild className="hidden rounded-full sm:inline-flex">
                <Link to="/auth">{t("Sign in")}</Link>
              </Button>
            )}

            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full lg:hidden" aria-label={t("Open menu")}>
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80">
                <SheetTitle className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
                    <Zap className="h-4 w-4" />
                  </span>
                  {settings.siteName}
                </SheetTitle>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setSearchOpen(true);
                  }}
                  className="mt-4 flex h-10 w-full items-center gap-2 rounded-md border border-input px-3 text-sm text-muted-foreground"
                >
                  <Search className="h-4 w-4" /> {tr("Search…", "খুঁজুন…")}
                </button>
                <nav className="mt-4 flex flex-col gap-1">
                  {NAV.map((n) => (
                    <NavLink
                      key={n.to}
                      to={n.to}
                      end={n.to === "/"}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn("rounded-lg px-3 py-2.5 text-sm font-semibold", isActive ? "bg-accent text-accent-foreground" : "hover:bg-muted")
                      }
                    >
                      {t(n.label)}
                    </NavLink>
                  ))}
                </nav>
                <div className="mt-auto flex flex-col gap-2 border-t pt-4">
                  <Button asChild><Link to="/demo" onClick={() => setMobileOpen(false)}>{tr("Book a Demo", "ডেমো বুক করুন")}</Link></Button>
                  {user ? (
                    <>
                      <Button asChild variant="outline"><Link to="/account" onClick={() => setMobileOpen(false)}>{t("My Account")}</Link></Button>
                      {isAdmin && <Button asChild variant="outline"><Link to="/admin" onClick={() => setMobileOpen(false)}>{t("Admin Panel")}</Link></Button>}
                      <Button variant="destructive" onClick={() => { logout(); setMobileOpen(false); }}>{t("Sign out")}</Button>
                    </>
                  ) : (
                    <Button asChild><Link to="/auth" onClick={() => setMobileOpen(false)}>{t("Sign in / Register")}</Link></Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
        {searchOpen && (
          <div className="border-t border-border bg-background px-4 py-3 xl:hidden">
            <div className="mx-auto flex max-w-7xl items-center gap-2">
              <SearchBox autoFocus className="min-w-0 flex-1" onDone={() => setSearchOpen(false)} />
              <Button variant="ghost" size="sm" onClick={() => setSearchOpen(false)}>{tr("Cancel", "বাতিল")}</Button>
            </div>
          </div>
        )}
      </header>

      <MiniCart />
    </>
  );
}
