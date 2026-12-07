// Decorative browser-window dashboard used in the home hero. Pure markup, no data.

import { useBi } from "@/lib/bi";

const BARS = [38, 52, 44, 66, 58, 74, 62, 86, 70, 92];

export function DashboardMock() {
  const { tr } = useBi();
  const rows = [
    { a: tr("Leave request approved", "ছুটির আবেদন অনুমোদিত"), b: tr("Today", "আজ") },
    { a: tr("Payroll run completed", "পেরোল রান সম্পন্ন"), b: tr("Today", "আজ") },
    { a: tr("Route 12 delivered", "রুট ১২ ডেলিভারড"), b: tr("08:40", "০৮:৪০") },
  ];
  const menu = [tr("Dashboard", "ড্যাশবোর্ড"), tr("Attendance", "উপস্থিতি"), tr("Payroll", "পেরোল"), tr("Assets", "অ্যাসেট"), tr("Reports", "রিপোর্ট")];
  const kpis = [
    [tr("Present", "উপস্থিত"), "96%"],
    [tr("Open tickets", "খোলা টিকিট"), "14"],
    [tr("Collections", "আদায়"), "৳4.8L"],
  ];
  return (
    <div
      role="img"
      aria-label={tr("Example of a business software dashboard", "একটি বিজনেস সফটওয়্যার ড্যাশবোর্ডের উদাহরণ")}
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[oklch(0.19_0.035_155)] shadow-2xl shadow-black/40"
    >
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="ml-3 truncate rounded-md bg-white/5 px-3 py-1 text-[11px] text-white/50">your-organisation.example/dashboard</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr]">
        <div className="hidden space-y-1.5 border-r border-white/10 p-3 sm:block">
          {menu.map((n, i) => (
            <div key={n} className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium ${i === 0 ? "bg-primary text-primary-foreground" : "text-white/55"}`}>
              {n}
            </div>
          ))}
        </div>
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-3 gap-2.5">
            {kpis.map(([k, v]) => (
              <div key={k} className="rounded-lg bg-white/5 p-2.5">
                <p className="text-[10px] text-white/50">{k}</p>
                <p className="mt-0.5 text-base font-extrabold text-white">{v}</p>
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-white/5 p-3">
            <p className="mb-2 text-[10px] text-white/50">{tr("Monthly activity", "মাসিক কার্যক্রম")}</p>
            <div className="flex h-24 items-end gap-1.5">
              {BARS.map((h, i) => (
                <span key={i} className="flex-1 rounded-sm bg-primary" style={{ height: `${h}%`, opacity: 0.45 + (i / BARS.length) * 0.55 }} />
              ))}
            </div>
          </div>
          <ul className="space-y-1.5">
            {rows.map((r) => (
              <li key={r.a} className="flex items-center justify-between rounded-md bg-white/5 px-3 py-2 text-[11px]">
                <span className="text-white/80">{r.a}</span>
                <span className="text-white/40">{r.b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
