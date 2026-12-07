// Live demo viewer: shows the uploaded mockup.html (or the built-in demo) full screen.
// Uploaded files run in an isolated frame: scripts allowed, no access to the site or its storage.

import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, FileQuestion, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBi } from "@/lib/bi";
import { getDemoHtml } from "@/data/demo-files";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { softwareUrl } from "@/lib/software";

type State = { kind: "loading" } | { kind: "html"; html: string } | { kind: "src"; src: string } | { kind: "none" };

export function SoftwareDemoPage() {
  const { slug = "" } = useParams();
  const { pick, tr } = useBi();
  const software = useData("software");
  const sw = software.find((s) => s.slug === slug && s.published);
  usePageMeta(sw ? `${sw.name.en} demo` : "Demo", undefined, undefined, { noindex: true });
  const [state, setState] = useState<State>({ kind: "loading" });
  const builtIn = sw?.demoUrl && sw.demoUrl.startsWith("/demos/") ? sw.demoUrl : null;

  useEffect(() => {
    let alive = true;
    setState({ kind: "loading" });
    getDemoHtml(slug)
      .then((html) => {
        if (!alive) return;
        if (html) setState({ kind: "html", html });
        else if (builtIn) setState({ kind: "src", src: builtIn });
        else setState({ kind: "none" });
      })
      .catch(() => alive && setState(builtIn ? { kind: "src", src: builtIn } : { kind: "none" }));
    return () => {
      alive = false;
    };
  }, [slug, builtIn]);

  if (software.length > 0 && !sw) return <Navigate to="/software" replace />;
  if (sw?.demoUrl && /^https?:\/\//.test(sw.demoUrl)) {
    window.location.replace(sw.demoUrl);
    return null;
  }

  return (
    <div className="flex h-dvh flex-col bg-background">
      <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-2.5">
        <Button asChild variant="ghost" size="sm"><Link to={sw ? softwareUrl(sw) : "/software"}><ArrowLeft className="h-4 w-4" /> {tr("Back", "ফিরে যান")}</Link></Button>
        <p className="min-w-0 flex-1 truncate text-sm font-bold">{sw ? pick(sw.name) : ""} <span className="font-normal text-muted-foreground">· {tr("Interactive demo with sample data", "নমুনা তথ্যসহ ইন্টারঅ্যাকটিভ ডেমো")}</span></p>
        <Button asChild size="sm"><Link to={`/demo?software=${slug}`}><MessageSquareText className="h-4 w-4" /> {tr("Request a quote", "কোটেশন চান")}</Link></Button>
      </div>
      <div className="relative min-h-0 flex-1">
        {state.kind === "loading" && <p className="grid h-full place-items-center text-sm text-muted-foreground">{tr("Loading demo…", "ডেমো লোড হচ্ছে…")}</p>}
        {state.kind === "html" && (
          <iframe title={sw ? sw.name.en : "Demo"} srcDoc={state.html} sandbox="allow-scripts allow-forms allow-popups" className="h-full w-full border-0 bg-white" />
        )}
        {state.kind === "src" && <iframe title={sw ? sw.name.en : "Demo"} src={state.src} className="h-full w-full border-0 bg-white" />}
        {state.kind === "none" && (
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
