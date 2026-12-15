// Inline search box with live suggestions: finds software, services, products, blog posts and pages
// while you type. Arrow keys move, Enter opens, Esc closes. Used in the header and on the home page.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Boxes, FileText, Mic, Newspaper, Search, ShoppingBag, Wrench, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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

type Props = {
  /** id for the input, so the header can focus it from the keyboard shortcut */
  inputId?: string;
  className?: string;
  inputClassName?: string;
  autoFocus?: boolean;
  placeholder?: string;
  /** called after a result is opened or the box is dismissed (used to close the mobile bar) */
  onDone?: () => void;
  /** where the dropdown aligns to the input */
  align?: "left" | "right";
  /** results sit in the page flow and stay open (used inside the search panel) */
  panel?: boolean;
  /** start voice input as soon as the box appears */
  listen?: boolean;
};

// Browser speech recognition (Chrome, Edge, Safari). Not everywhere, so the mic is hidden when missing.
type Recognizer = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
function speechCtor(): (new () => Recognizer) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function SearchBox({ inputId, className, inputClassName, autoFocus, placeholder, onDone, align = "left", panel, listen }: Props) {
  const { lang, tr } = useBi();
  const navigate = useNavigate();
  const software = useData("software");
  const services = useData("services");
  const products = useData("products");
  const posts = useData("posts");
  const pages = useData("pages");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [listening, setListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState("");
  const rec = useRef<Recognizer | null>(null);
  const voiceOk = !!speechCtor();
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();

  const docs = useMemo(() => buildDocs({ software, services, products, posts, pages, bn: lang === "bn" }), [software, services, products, posts, pages, lang]);
  const hits = useMemo(() => searchDocs(docs, q), [docs, q]);
  const groups = useMemo(() => {
    const best = (k: SearchGroup) => Math.max(0, ...hits.filter((h) => h.group === k).map((h) => h.score));
    return [...GROUPS].sort((a, b) => best(b.key) - best(a.key));
  }, [hits]);
  const ordered = useMemo(() => groups.flatMap((g) => hits.filter((h) => h.group === g.key)), [groups, hits]);
  // one letter matches almost everything, so wait for two before searching
  const query = q.trim().length >= 2 ? q.trim() : "";
  const byKey = useRef(false);
  const shopLink = `/shop?q=${encodeURIComponent(query)}`;
  const rows = query ? [...ordered.map((h) => h.to), shopLink] : QUICK.map((x) => x.to);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    // scroll only for the arrow keys; hovering with the mouse must not move the list
    if (!byKey.current) return;
    byKey.current = false;
    list.current?.querySelector<HTMLElement>(`[data-row="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);
  useEffect(() => {
    if (!open || panel) return;
    const away = (e: MouseEvent | TouchEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("touchstart", away);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("touchstart", away);
    };
  }, [open]);

  const toggleVoice = () => {
    const Ctor = speechCtor();
    if (!Ctor) return;
    if (rec.current && listening) {
      rec.current.stop();
      return;
    }
    const r = new Ctor();
    r.lang = lang === "bn" ? "bn-BD" : "en-US";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i]![0]!.transcript;
      setQ(text);
      setOpen(true);
    };
    r.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setVoiceMsg(tr("Allow the microphone to search by voice.", "ভয়েস সার্চের জন্য মাইক্রোফোনের অনুমতি দিন।"));
      else if (e.error === "no-speech") setVoiceMsg(tr("Didn't hear anything. Try again.", "কিছু শোনা যায়নি। আবার চেষ্টা করুন।"));
      else if (e.error !== "aborted") setVoiceMsg(tr("Voice search isn't available right now.", "ভয়েস সার্চ এখন কাজ করছে না।"));
    };
    r.onend = () => setListening(false);
    rec.current = r;
    setVoiceMsg("");
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
    }
  };
  useEffect(() => {
    if (listen) toggleVoice();
    return () => rec.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (to: string) => {
    setOpen(false);
    setQ("");
    (document.activeElement as HTMLElement | null)?.blur();
    navigate(to);
    onDone?.();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      byKey.current = true;
      setActive((a) => Math.min(a + 1, rows.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      byKey.current = true;
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const to = rows[active];
      if (to) go(to);
    } else if (e.key === "Escape") {
      if (open) setOpen(false);
      else onDone?.();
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
        role="option"
        aria-selected={i === active}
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
    <div ref={wrap} className={cn("relative", className)}>
      <div className="group relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={listening ? tr("Listening… speak now", "শুনছি… বলুন") : (placeholder ?? tr("Search software, services, products…", "সফটওয়্যার, সেবা, পণ্য খুঁজুন…"))}
          aria-label={tr("Search the site", "সাইটে খুঁজুন")}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          // 16px on phones stops iOS from zooming in when the box is focused
          className={cn(
            "h-11 w-full rounded-full border border-input bg-background pl-10 text-base text-foreground shadow-xs outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 sm:text-sm [&::-webkit-search-cancel-button]:hidden",
            voiceOk ? (q ? "pr-[4.5rem]" : "pr-11") : "pr-9",
            inputClassName,
          )}
        />
        {q && (
          <button
            type="button"
            aria-label={tr("Clear search", "মুছে ফেলুন")}
            onClick={() => {
              setQ("");
              (document.getElementById(inputId ?? "") ?? wrap.current?.querySelector("input"))?.focus();
            }}
            className={cn("absolute top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted", voiceOk ? "right-10" : "right-2.5")}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        {voiceOk && (
          <button
            type="button"
            aria-label={listening ? tr("Stop listening", "শোনা বন্ধ করুন") : tr("Search by voice", "ভয়েসে খুঁজুন")}
            aria-pressed={listening}
            onClick={toggleVoice}
            className={cn(
              "absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full transition",
              listening ? "animate-pulse bg-red-500 text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Mic className="h-4 w-4" />
          </button>
        )}
      </div>

      {(open || panel) && (
        <div
          id={listId}
          ref={list}
          role="listbox"
          className={cn(
            panel
              ? "dsb-scroll mt-3 max-h-[60vh] overflow-y-auto [&_.text-muted-foreground]:text-foreground/70 [&_[aria-selected=true]]:!bg-primary/15 [&_[aria-selected=true]]:!text-foreground"
              : cn(
                  "absolute top-full z-[70] mt-2 max-h-[70vh] w-full min-w-[min(22rem,92vw)] overflow-y-auto rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-2xl sm:w-[26rem]",
                  align === "right" ? "right-0" : "left-0",
                ),
          )}
        >
          {voiceMsg && <p className="px-3 py-2 text-xs text-destructive">{voiceMsg}</p>}
          {!query &&
            QUICK.map((x) =>
              row(x.to, (
                <>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="text-sm font-semibold">{tr(x.en, x.bn)}</span>
                </>
              )),
            )}
          {query && ordered.length === 0 && (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">{tr("Nothing matches", "কিছু পাওয়া যায়নি")} “{query}”. {tr("Try a shorter word.", "ছোট শব্দ দিয়ে চেষ্টা করুন।")}</p>
          )}
          {query &&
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
          {query &&
            row(shopLink, (
              <>
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-sm">{tr("See all shop results for", "শপে সব ফলাফল দেখুন:")} <b>{query}</b></span>
              </>
            ))}
        </div>
      )}
    </div>
  );
}

/** Centered search panel: opens over the page so it never covers the header links. */
export function SearchSpotlight({ open, onOpenChange, listen }: { open: boolean; onOpenChange: (v: boolean) => void; listen?: boolean }) {
  const { tr } = useBi();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent overlayClassName="bg-black/25 backdrop-blur-[2px]" className="top-[10%] max-w-2xl translate-y-0 grid-cols-1 gap-0 overflow-hidden border-white/50 bg-white/65 p-4 shadow-2xl backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-slate-900/60 sm:rounded-2xl [&>button:last-child]:top-8 [&>button:last-child]:right-5">
        <DialogTitle className="sr-only">{tr("Search", "খুঁজুন")}</DialogTitle>
        <DialogDescription className="sr-only">{tr("Search software, services, products and articles.", "সফটওয়্যার, সেবা, পণ্য ও লেখা খুঁজুন।")}</DialogDescription>
        <div className="min-w-0 pr-10">
          <SearchBox panel autoFocus listen={listen} inputClassName="h-12 bg-background/50 backdrop-blur" onDone={() => onOpenChange(false)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
