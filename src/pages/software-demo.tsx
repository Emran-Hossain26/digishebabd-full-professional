// Live demo viewer: sign-in only. Shows the admin-uploaded mockup.html, or a built-in demo, full screen.
// Built-in demos are served by /api/demo, which checks the visitor's session and watermarks the page.
// Uploaded files run in an isolated frame: scripts allowed, no access to the site or its storage.

import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, FileQuestion, LockKeyhole, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBi } from "@/lib/bi";
import { useAuth } from "@/context/auth";
import { getDemoHtml } from "@/data/demo-files";
import { CLOUD_MODE, getSupabase } from "@/data/supabase-client";
import { useData } from "@/data/store";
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

export function SoftwareDemoPage() {
  const { slug = "" } = useParams();
  const { pick, tr } = useBi();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const software = useData("software");
  const sw = software.find((s) => s.slug === slug && s.published);
  usePageMeta(sw ? `${sw.name.en} demo` : "Demo", undefined, undefined, { noindex: true });
  const [state, setState] = useState<State>({ kind: "loading" });
  const builtInFile = sw?.demoUrl && sw.demoUrl.startsWith("/demos/") ? sw.demoUrl.slice("/demos/".length) : null;

  useEffect(() => {
    if (authLoading || !user) return;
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
  }, [slug, builtInFile, user, authLoading]);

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
        {(authLoading || (user && state.kind === "loading")) && <p className="grid h-full place-items-center text-sm text-muted-foreground" role="status">{tr("Loading demo…", "ডেমো লোড হচ্ছে…")}</p>}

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

        {user && state.kind === "uploaded" && (
          <iframe title={sw ? sw.name.en : "Demo"} srcDoc={state.html} sandbox="allow-scripts allow-forms allow-popups" className="h-full w-full border-0 bg-white" />
        )}
        {user && state.kind === "builtin" && (
          // Built-in demos are our own files. They need their own storage (language, theme), so same-origin is allowed here.
          <iframe title={sw ? sw.name.en : "Demo"} srcDoc={state.html} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" className="h-full w-full border-0 bg-white" />
        )}
        {user && state.kind === "error" && (
          <div className="mx-auto grid h-full max-w-md place-items-center px-4 text-center">
            <div>
              <h1 className="text-lg font-extrabold">{tr("The demo could not be loaded", "ডেমো লোড করা যায়নি")}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{state.message}</p>
              <Button className="mt-4" onClick={() => window.location.reload()}>{tr("Try again", "আবার চেষ্টা করুন")}</Button>
            </div>
          </div>
        )}
        {user && state.kind === "none" && (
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
