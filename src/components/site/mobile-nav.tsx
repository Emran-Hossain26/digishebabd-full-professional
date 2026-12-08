// App-style bottom tab bar for phones and small tablets (hidden from lg up).

import { NavLink, useLocation } from "react-router-dom";
import { Home, LayoutGrid, Store, UserRound, Wrench } from "lucide-react";
import { useAuth } from "@/context/auth";
import { useBi } from "@/lib/bi";
import { cn } from "@/lib/utils";

export function MobileTabBar() {
  const { tr } = useBi();
  const { user } = useAuth();
  const { pathname } = useLocation();

  const tabs = [
    { to: "/", label: tr("Home", "হোম"), icon: Home, end: true },
    { to: "/services", label: tr("Services", "সেবা"), icon: Wrench },
    { to: "/software", label: tr("Software", "সফটওয়্যার"), icon: LayoutGrid },
    { to: "/shop", label: tr("Shop", "শপ"), icon: Store },
    user
      ? { to: "/account", label: tr("Account", "অ্যাকাউন্ট"), icon: UserRound }
      : { to: "/auth", label: tr("Sign in", "সাইন ইন"), icon: UserRound },
  ];

  // The checkout flow needs the full screen.
  if (pathname.startsWith("/checkout")) return null;

  return (
    <nav
      aria-label={tr("Main tabs", "প্রধান ট্যাব")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {tabs.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold leading-tight transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground active:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", isActive && "bg-primary/12")}>
                    <t.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="max-w-full truncate">{t.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
