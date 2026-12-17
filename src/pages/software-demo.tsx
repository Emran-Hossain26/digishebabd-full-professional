// Live demo viewer: sign-in only. Shows the admin-uploaded mockup.html, or a built-in demo, full screen.
// Built-in demos are served by /api/demo, which checks the visitor's session and watermarks the page.
// Uploaded files run in an isolated frame: scripts allowed, no access to the site or its storage.

import { watermarkHtml } from "@/lib/demo-watermark";
import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, FileQuestion, LockKeyhole, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBi } from "@/lib/bi";
import { useAuth } from "@/context/auth";
import { getDemoHtml } from "@/data/demo-files";
import { CLOUD_MODE, getSupabase } from "@/data/supabase-client";
import { db, useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { softwareUrl } from "@/lib/software";

type State =
  | { kind: "loading" }
  | { kind: "uploaded"; html: string }
  | { kind: "builtin"; html: string }
  | { kind: "none" }
  | { kind: "error"; message: string };

async function fetchBuiltIn(file: string): Promise<string | null> {
  const headers: Record<string, string> = {};
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { data } = await sb.auth.getSession();
    if (data.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  const res = await fetch(`/api/demo?f=${encodeURIComponent(file)}`, { headers });
  if (res.status === 404) return null;
  if (!res.ok) {
    const msg = await res.json().then((j: { error?: string }) => j.error).catch(() => undefined);
    throw new Error(msg || "Could not load the demo");
  }
  return res.text();
}

const termsKey = (id: string) => `dsb:demo-terms:${id}`;

/** One-time step before the demo: contact details (Google sign-in has no phone number) and the demo terms. */
function DemoAccess({ onDone }: { onDone: () => void }) {
  const { user, updateProfile } = useAuth();
  const { tr } = useBi();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error(tr("Please enter your name", "আপনার নাম লিখুন"));
    if (!/^[+0-9][0-9\s-]{7,15}$/.test(phone.trim())) return toast.error(tr("Enter a valid mobile number", "সঠিক মোবাইল নম্বর দিন"));
    if (!agree) return toast.error(tr("Please accept the demo terms", "ডেমোর শর্তে সম্মত হোন"));
    setBusy(true);
    const r = await updateProfile({ name: name.trim(), phone: phone.trim() });
    setBusy(false);
    if (!r.ok) return toast.error(r.error ?? "Could not save");
    localStorage.setItem(termsKey(user.id), new Date().toISOString());
    onDone();
  };

  return (
    <div className="mx-auto grid h-full max-w-md place-items-center overflow-y-auto px-4 py-6">
      <form onSubmit={submit} className="w-full space-y-4">
        <div className="text-center">
          <h1 className="text-xl font-extrabold">{tr("One last step before the demo", "ডেমো দেখার আগে শেষ ধাপ")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{tr("So our team can follow up if you want a quote or a walkthrough.", "কোটেশন বা ওয়াকথ্রু চাইলে যাতে আমরা যোগাযোগ করতে পারি।")}</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="da-name">{tr("Full name", "পূর্ণ নাম")}</Label>
          <Input id="da-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="da-phone">{tr("Mobile number", "মোবাইল নম্বর")}</Label>
          <Input id="da-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" inputMode="tel" autoComplete="tel" />
        </div>
        <div className="rounded-xl border border-border bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
          <p className="font-bold text-foreground">{tr("Demo terms and copyright", "ডেমোর শর্ত ও কপিরাইট")}</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>{tr("This demo, its design, text and code are the property of Digital Sheba BD and protected by copyright.", "এই ডেমো, এর ডিজাইন, লেখা ও কোড ডিজিটাল সেবা বিডির সম্পত্তি এবং কপিরাইট দ্বারা সুরক্ষিত।")}</li>
            <li>{tr("You may use it only to evaluate the software. Copying, scraping, recording or reusing it is not allowed.", "এটি শুধু সফটওয়্যার মূল্যায়নের জন্য ব্যবহার করা যাবে। কপি, স্ক্র্যাপ, রেকর্ড বা পুনর্ব্যবহার নিষিদ্ধ।")}</li>
            <li>{tr("All data inside is sample data. Your sign-in details are linked to the demo you view.", "ভেতরের সব তথ্য নমুনা। আপনার সাইন-ইন তথ্য আপনার দেখা ডেমোর সঙ্গে যুক্ত থাকবে।")}</li>
          </ul>
          <label className="mt-3 flex items-start gap-2 font-semibold text-foreground">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--primary)]" />
            {tr("I accept these terms", "আমি এই শর্তে সম্মত")}
          </label>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? tr("Saving…", "সংরক্ষণ হচ্ছে…") : tr("View the demo", "ডেমো দেখুন")}</Button>
      </form>
    </div>
  );
}

export function SoftwareDemoPage() {
  const { slug = "" } = useParams();
  const { pick, tr } = useBi();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const software = useData("software");
  const sw = software.find((s) => s.slug === slug && s.published);
  usePageMeta(sw ? `${sw.name.en} demo` : "Demo", undefined, undefined, { noindex: true });
  const [state, setState] = useState<State>({ kind: "loading" });
  const [accessDone, setAccessDone] = useState(false);
  const ready = !!user && (accessDone || (!!user.phone?.trim() && !!localStorage.getItem(termsKey(user.id))));
  const builtInFile = sw?.demoUrl && sw.demoUrl.startsWith("/demos/") ? sw.demoUrl.slice("/demos/".length) : null;

  useEffect(() => {
    if (authLoading || !user || !ready) return;
    let alive = true;
    setState({ kind: "loading" });
    (async () => {
      try {
        const uploaded = await getDemoHtml(slug).catch(() => null);
        if (uploaded) return alive && setState({ kind: "uploaded", html: uploaded });
        const built = builtInFile ? await fetchBuiltIn(builtInFile) : null;
        if (alive) setState(built ? { kind: "builtin", html: built } : { kind: "none" });
      } catch (e) {
        if (alive) setState({ kind: "error", message: e instanceof Error ? e.message : "Could not load the demo" });
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug, builtInFile, user, authLoading, ready]);

  const viewed = state.kind === "uploaded" || state.kind === "builtin";
  useEffect(() => {
    if (viewed && user && sw) void db.logActivity(user.email, "Viewed demo", sw.name.en);
  }, [viewed, user?.id, sw?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (software.length > 0 && !sw) return <Navigate to="/software" replace />;
  if (sw?.demoUrl && /^https?:\/\//.test(sw.demoUrl)) {
    window.location.replace(sw.demoUrl);
    return null;
  }

  const redirect = encodeURIComponent(location.pathname);

  return (
    <div className="flex h-dvh flex-col bg-background">
      <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-2.5">
        <Button asChild variant="ghost" size="sm"><Link to={sw ? softwareUrl(sw) : "/software"}><ArrowLeft className="h-4 w-4" /> {tr("Back", "ফিরে যান")}</Link></Button>
        <p className="min-w-0 flex-1 truncate text-sm font-bold">{sw ? pick(sw.name) : ""} <span className="hidden font-normal text-muted-foreground sm:inline">· {tr("Interactive demo with sample data", "নমুনা তথ্যসহ ইন্টারঅ্যাকটিভ ডেমো")}</span></p>
        <Button asChild size="sm"><Link to={`/demo?software=${slug}`}><MessageSquareText className="h-4 w-4" /> {tr("Request a quote", "কোটেশন চান")}</Link></Button>
      </div>
      <div className="relative min-h-0 flex-1">
        {(authLoading || (ready && state.kind === "loading")) && <p className="grid h-full place-items-center text-sm text-muted-foreground" role="status">{tr("Loading demo…", "ডেমো লোড হচ্ছে…")}</p>}

        {!authLoading && !user && (
          <div className="mx-auto grid h-full max-w-md place-items-center px-4 text-center">
            <div>
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole className="h-7 w-7" /></span>
              <h1 className="mt-4 text-xl font-extrabold">{tr("Sign in to view the live demo", "লাইভ ডেমো দেখতে সাইন ইন করুন")}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {tr(
                  "The interactive demo is free for registered visitors. Create an account or sign in, and you come straight back here.",
                  "ইন্টারঅ্যাকটিভ ডেমো রেজিস্টার্ড ভিজিটরদের জন্য বিনামূল্যে। অ্যাকাউন্ট খুলুন বা সাইন ইন করুন, আপনি সরাসরি এখানে ফিরে আসবেন।",
                )}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button asChild><Link to={`/auth?redirect=${redirect}`}>{tr("Sign in or register", "সাইন ইন / রেজিস্টার")}</Link></Button>
                <Button asChild variant="outline"><Link to={`/demo?software=${slug}`}>{tr("Ask for a guided demo", "গাইডেড ডেমো চান")}</Link></Button>
              </div>
            </div>
          </div>
        )}

        {user && !ready && <DemoAccess onDone={() => setAccessDone(true)} />}

        {ready && state.kind === "uploaded" && (
          <iframe title={sw ? sw.name.en : "Demo"} srcDoc={watermarkHtml(state.html, user?.email ?? "")} sandbox="allow-scripts allow-forms allow-popups" className="h-full w-full border-0 bg-white" />
        )}
        {ready && state.kind === "builtin" && (
          // Built-in demos are our own files. They need their own storage (language, theme), so same-origin is allowed here.
          <iframe title={sw ? sw.name.en : "Demo"} srcDoc={watermarkHtml(state.html, user?.email ?? "")} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" className="h-full w-full border-0 bg-white" />
        )}
        {ready && state.kind === "error" && (
          <div className="mx-auto grid h-full max-w-md place-items-center px-4 text-center">
            <div>
              <h1 className="text-lg font-extrabold">{tr("The demo could not be loaded", "ডেমো লোড করা যায়নি")}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{state.message}</p>
              <Button className="mt-4" onClick={() => window.location.reload()}>{tr("Try again", "আবার চেষ্টা করুন")}</Button>
            </div>
          </div>
        )}
        {ready && state.kind === "none" && (
          <div className="mx-auto grid h-full max-w-md place-items-center px-4 text-center">
            <div>
              <FileQuestion className="mx-auto h-10 w-10 text-muted-foreground" />
              <h1 className="mt-3 text-lg font-extrabold">{tr("The demo is being prepared", "ডেমো প্রস্তুত করা হচ্ছে")}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{tr("Ask us for a guided walkthrough in the meantime.", "ততক্ষণ আমাদের কাছ থেকে সরাসরি ডেমো দেখে নিতে পারেন।")}</p>
              <Button asChild className="mt-4"><Link to={`/demo?software=${slug}`}>{tr("Book a demo", "ডেমো বুক করুন")}</Link></Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
