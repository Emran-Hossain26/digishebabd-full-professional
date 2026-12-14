// Search dialog (Ctrl/Cmd + K or "/"): finds software, services, products, blog posts and pages at once.

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Boxes, FileText, Newspaper, Search, ShoppingBag, Wrench } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useData } from "@/data/store";
import { useBi } from "@/lib/bi";
import { buildDocs, searchDocs, type SearchGroup } from "@/lib/site-search";
import { cn } from "@/lib/utils";

const GROUPS: { key: SearchGroup; en: string; bn: string; icon: typeof Boxes }[] = [
  { key: "software", en: "Software", bn: "সফটওয়্যার", icon: Boxes },
  { key: "services", en: "Services", bn: "সেবা", icon: Wrench },
  { key: "products", en: "Digital shop", bn: "ডিজিটাল শপ", icon: ShoppingBag },
  { key: "blog", en: "Blog", bn: "ব্লগ", icon: Newspaper },
  { key: "pages", en: "Pages", bn: "পেজ", icon: FileText },
];

const QUICK = [
  { to: "/software", en: "Browse all software", bn: "সব সফটওয়্যার দেখুন" },
  { to: "/services", en: "Browse all services", bn: "সব সেবা দেখুন" },
  { to: "/shop", en: "Open the digital shop", bn: "ডিজিটাল শপ খুলুন" },
  { to: "/track-order", en: "Track an order", bn: "অর্ডার ট্র্যাক করুন" },
];

export function SiteSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { lang, tr } = useBi();
  const navigate = useNavigate();
  const software = useData("software");
  const services = useData("services");
  const products = useData("products");
  const posts = useData("posts");
  const pages = useData("pages");
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const docs = useMemo(() => buildDocs({ software, services, products, posts, pages, bn: lang === "bn" }), [software, services, products, posts, pages, lang]);
  const hits = useMemo(() => searchDocs(docs, q), [docs, q]);
  // Groups with the best match come first.
  const groups = useMemo(() => {
    const best = (k: SearchGroup) => Math.max(0, ...hits.filter((h) => h.group === k).map((h) => h.score));
    return [...GROUPS].sort((a, b) => best(b.key) - best(a.key));
  }, [hits]);
  const ordered = useMemo(() => groups.flatMap((g) => hits.filter((h) => h.group === g.key)), [groups, hits]);
  const shopLink = `/shop?q=${encodeURIComponent(q.trim())}`;
  const rows = q.trim() ? [...ordered.map((h) => h.to), shopLink] : QUICK.map((x) => x.to);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    if (!open) setQ("");
  }, [open]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-row="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, rows.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const to = rows[active];
      if (to) go(to);
    }
  };

  let idx = -1;
  const row = (to: string, node: React.ReactNode) => {
    idx += 1;
    const i = idx;
    return (
      <button
        key={`${i}-${to}`}
        type="button"
        data-row={i}
        onMouseEnter={() => setActive(i)}
        onClick={() => go(to)}
        className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", i === active ? "bg-accent text-accent-foreground" : "hover:bg-muted")}
      >
        {node}
      </button>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">{tr("Search the site", "সাইটে খুঁজুন")}</DialogTitle>
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder={tr("Search software, services, products, blog…", "সফটওয়্যার, সেবা, পণ্য, ব্লগ খুঁজুন…")}
            aria-label={tr("Search the site", "সাইটে খুঁজুন")}
            className="h-14 min-w-0 flex-1 bg-transparent pr-8 text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div ref={listRef} className="max-h-[60vh] overflow-y-auto p-2" role="listbox">
          {!q.trim() &&
            QUICK.map((x) =>
              row(x.to, (
                <>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="text-sm font-semibold">{tr(x.en, x.bn)}</span>
                </>
              )),
            )}
          {q.trim() && ordered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">{tr("Nothing matches", "কিছু পাওয়া যায়নি")} “{q.trim()}”. {tr("Try a shorter word.", "ছোট শব্দ দিয়ে চেষ্টা করুন।")}</p>
          )}
          {q.trim() &&
            groups.map((g) => {
              const items = hits.filter((h) => h.group === g.key);
              if (items.length === 0) return null;
              return (
                <div key={g.key} className="mb-1">
                  <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{tr(g.en, g.bn)}</p>
                  {items.map((h) =>
                    row(h.to, (
                      <>
                        <g.icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{h.title}</span>
                          {h.sub && <span className="block truncate text-xs text-muted-foreground">{h.sub}</span>}
                        </span>
                      </>
                    )),
                  )}
                </div>
              );
            })}
          {q.trim() &&
            row(shopLink, (
              <>
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-sm">{tr("See all shop results for", "শপে সব ফলাফল দেখুন:")} <b>{q.trim()}</b></span>
              </>
            ))}
        </div>
        <p className="hidden border-t border-border px-4 py-2 text-[11px] text-muted-foreground sm:block">↑ ↓ {tr("to move", "চলতে")} · Enter {tr("to open", "খুলতে")} · Esc {tr("to close", "বন্ধ")}</p>
      </DialogContent>
    </Dialog>
  );
}
