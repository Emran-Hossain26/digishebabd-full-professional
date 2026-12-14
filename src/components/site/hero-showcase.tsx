// Interactive home-hero panel: cycles through the software products with animated sample screens.
// Hover or focus pauses it; the tabs below jump to a product. Sample numbers only, nothing is live data.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useBi } from "@/lib/bi";
import { cn } from "@/lib/utils";

const SLIDE_MS = 5200;

type Bi = [string, string];
type Dash = {
  kind: "dash";
  slug: string;
  tab: Bi;
  url: string;
  kpis: [Bi, string][];
  chart: Bi;
  bars: number[];
  rows: [Bi, Bi, Bi?][]; // [text, time, chip]
};
type Feed = {
  kind: "feed";
  slug: string;
  tab: Bi;
  url: string;
  posts: { who: string; tag: Bi; title: Bi; likes: number; comments: number; anon?: boolean }[];
  poll: { q: Bi; options: [Bi, number][] };
};
type Slide = Dash | Feed;

const SLIDES: Slide[] = [
  {
    kind: "dash",
    slug: "hrms-leave-management",
    tab: ["Leave and HR", "ছুটি ও এইচআর"],
    url: "your-company.example/leave",
    kpis: [[["Present", "উপস্থিত"], "96%"], [["On leave", "ছুটিতে"], "7"], [["Pending", "অপেক্ষমাণ"], "3"]],
    chart: ["Attendance this month", "এ মাসের উপস্থিতি"],
    bars: [88, 92, 90, 95, 93, 60, 91, 96, 94, 97],
    rows: [
      [["Casual leave approved", "নৈমিত্তিক ছুটি অনুমোদিত"], ["Today", "আজ"], ["Approved", "অনুমোদিত"]],
      [["Overtime submitted", "ওভারটাইম জমা"], ["09:12", "০৯:১২"], ["Review", "যাচাই"]],
      [["Shift swap requested", "শিফট বদলের অনুরোধ"], ["Yesterday", "গতকাল"], ["Pending", "অপেক্ষমাণ"]],
    ],
  },
  {
    kind: "dash",
    slug: "canteen-management",
    tab: ["Canteen", "ক্যান্টিন"],
    url: "your-company.example/canteen",
    kpis: [[["Meals today", "আজকের মিল"], "412"], [["Pre-orders", "প্রি-অর্ডার"], "86"], [["Wallet", "ওয়ালেট"], "৳2.1L"]],
    chart: ["Orders by hour", "ঘণ্টা অনুযায়ী অর্ডার"],
    bars: [10, 24, 46, 88, 96, 70, 38, 22, 12, 8],
    rows: [
      [["Lunch token #214 served", "লাঞ্চ টোকেন #২১৪ পরিবেশিত"], ["12:41", "১২:৪১"], ["Served", "পরিবেশিত"]],
      [["Special menu published", "বিশেষ মেনু প্রকাশিত"], ["Today", "আজ"], ["Live", "চালু"]],
      [["Wallet top-up ৳500", "ওয়ালেট টপ-আপ ৳৫০০"], ["11:05", "১১:০৫"], ["Paid", "পরিশোধিত"]],
    ],
  },
  {
    kind: "dash",
    slug: "it-management-system",
    tab: ["IT operations", "আইটি অপারেশন্স"],
    url: "your-company.example/it",
    kpis: [[["Assets", "অ্যাসেট"], "640"], [["Open tickets", "খোলা টিকিট"], "14"], [["Uptime", "আপটাইম"], "99.9%"]],
    chart: ["Tickets resolved", "নিষ্পন্ন টিকিট"],
    bars: [42, 55, 38, 64, 70, 52, 78, 66, 84, 90],
    rows: [
      [["Printer offline, Floor 2", "প্রিন্টার বন্ধ, ২য় তলা"], ["Urgent", "জরুরি"], ["High", "উচ্চ"]],
      [["New laptop assigned", "নতুন ল্যাপটপ বরাদ্দ"], ["10:20", "১০:২০"], ["Done", "সম্পন্ন"]],
      [["Licence renewal due", "লাইসেন্স নবায়নের সময়"], ["3 days", "৩ দিন"], ["Watch", "নজর"]],
    ],
  },
  {
    kind: "dash",
    slug: "circulation-erp",
    tab: ["Circulation", "সার্কুলেশন"],
    url: "your-company.example/circulation",
    kpis: [[["Copies", "কপি"], "58k"], [["Routes", "রুট"], "124"], [["Collections", "আদায়"], "৳4.8L"]],
    chart: ["Daily dispatch", "দৈনিক সরবরাহ"],
    bars: [38, 52, 44, 66, 58, 74, 62, 86, 70, 92],
    rows: [
      [["Route 12 delivered", "রুট ১২ ডেলিভারড"], ["08:40", "০৮:৪০"], ["On time", "সময়মতো"]],
      [["Agent settlement posted", "এজেন্ট হিসাব জমা"], ["Today", "আজ"], ["Posted", "জমা"]],
      [["Return copies counted", "ফেরত কপি গণনা"], ["07:15", "০৭:১৫"], ["Checked", "যাচাই"]],
    ],
  },
  {
    kind: "feed",
    slug: "mukto-monch",
    tab: ["Mukto Monch", "মুক্ত মঞ্চ"],
    url: "your-company.example/forum",
    posts: [
      { who: "Rima S.", tag: ["Official", "অফিসিয়াল"], title: ["Monthly all-hands moved to Thursday", "মাসিক অল-হ্যান্ডস বৃহস্পতিবার"], likes: 41, comments: 6 },
      { who: "Anonymous", tag: ["Idea", "আইডিয়া"], title: ["Add a quiet room on the 3rd floor", "৩য় তলায় একটি নীরব কক্ষ চাই"], likes: 28, comments: 9, anon: true },
    ],
    poll: { q: ["Best day for team lunch?", "টিম লাঞ্চের সেরা দিন?"], options: [[["Thursday", "বৃহস্পতিবার"], 62], [["Wednesday", "বুধবার"], 38]] },
  },
];

export function HeroShowcase() {
  const { tr, lang } = useBi();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = SLIDES[i]!;
  const t = (b: Bi) => (lang === "bn" ? b[1] : b[0]);

  useEffect(() => {
    if (paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setI((v) => (v + 1) % SLIDES.length), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [i, paused]);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={tr("Our software at a glance", "আমাদের সফটওয়্যার এক নজরে")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[oklch(0.19_0.035_155)] shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="ml-3 truncate rounded-md bg-white/5 px-3 py-1 text-[11px] text-white/50">{slide.url}</span>
          <Link
            to={`/software/${slide.slug}`}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground hover:opacity-90"
          >
            {tr("View", "দেখুন")} <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* key restarts every animation when the slide changes */}
        <div key={slide.slug} aria-live={paused ? "polite" : "off"} className="min-h-[24.5rem] p-4">
          {slide.kind === "dash" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                {slide.kpis.map(([k, v], n) => (
                  <div key={k[0]} className="dsb-fade-up rounded-lg bg-white/5 p-2.5" style={{ animationDelay: `${n * 80}ms` }}>
                    <p className="text-[10px] text-white/50">{t(k)}</p>
                    <p className="mt-0.5 text-base font-extrabold text-white">{v}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                <p className="mb-2 text-[10px] text-white/50">{t(slide.chart)}</p>
                <div className="flex h-24 items-end gap-1.5">
                  {slide.bars.map((h, n) => (
                    <span key={n} className="dsb-rise flex-1 rounded-sm bg-primary" style={{ height: `${h}%`, opacity: 0.45 + (n / slide.bars.length) * 0.55, animationDelay: `${150 + n * 55}ms` }} />
                  ))}
                </div>
              </div>
              <ul className="space-y-1.5">
                {slide.rows.map(([a, b, chip], n) => (
                  <li key={a[0]} className="dsb-fade-up flex items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-[11px]" style={{ animationDelay: `${500 + n * 110}ms` }}>
                    <span className="min-w-0 flex-1 truncate text-white/80">{t(a)}</span>
                    {chip && <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">{t(chip)}</span>}
                    <span className="shrink-0 text-white/40">{t(b)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-3">
              {slide.posts.map((p, n) => (
                <div key={p.title[0]} className="dsb-fade-up rounded-lg bg-white/5 p-3" style={{ animationDelay: `${n * 120}ms` }}>
                  <div className="flex items-center gap-2">
                    <span className={cn("grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold", p.anon ? "bg-white/15 text-white/70" : "bg-primary text-primary-foreground")}>{p.anon ? "?" : p.who.slice(0, 2)}</span>
                    <span className="text-[11px] font-semibold text-white/85">{p.anon ? tr("Anonymous", "বেনামী") : p.who}</span>
                    <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">{t(p.tag)}</span>
                  </div>
                  <p className="mt-2 text-[13px] font-bold text-white">{t(p.title)}</p>
                  <p className="mt-2 text-[11px] text-white/45">{p.likes} {tr("reactions", "প্রতিক্রিয়া")} · {p.comments} {tr("comments", "মন্তব্য")}</p>
                </div>
              ))}
              <div className="dsb-fade-up rounded-lg bg-white/5 p-3" style={{ animationDelay: "320ms" }}>
                <p className="text-[11px] font-bold text-white/85">{t(slide.poll.q)}</p>
                <div className="mt-2 space-y-2">
                  {slide.poll.options.map(([label, pct], n) => (
                    <div key={label[0]}>
                      <div className="flex justify-between text-[10px] text-white/60"><span>{t(label)}</span><span>{pct}%</span></div>
                      <div className="mt-1 h-2 rounded-full bg-white/10">
                        <div className="dsb-grow h-2 rounded-full bg-primary" style={{ width: `${pct}%`, animationDelay: `${500 + n * 150}ms` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="h-0.5 bg-white/5">
          {!paused && <div key={`${i}-p`} className="dsb-progress h-full bg-primary" style={{ ["--dsb-dur" as string]: `${SLIDE_MS}ms` }} />}
        </div>
      </div>

      <div role="tablist" aria-label={tr("Choose a product", "সফটওয়্যার বেছে নিন")} className="mt-3 flex flex-wrap justify-center gap-1.5">
        {SLIDES.map((s, n) => (
          <button
            key={s.slug}
            type="button"
            role="tab"
            aria-selected={n === i}
            onClick={() => setI(n)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] font-semibold transition",
              n === i ? "border-primary bg-primary text-primary-foreground" : "border-white/15 text-deep-muted hover:border-white/40 hover:text-deep-foreground",
            )}
          >
            {t(s.tab)}
          </button>
        ))}
      </div>
    </div>
  );
}
