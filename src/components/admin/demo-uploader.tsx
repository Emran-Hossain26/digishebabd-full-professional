// Upload, replace, preview or remove the mockup.html shown as a software's live demo.

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalLink, FileCode2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { db } from "@/data/store";
import { getDemoHtml, listDemoMeta, MAX_DEMO_BYTES, removeDemoHtml, saveDemoHtml, type DemoMeta } from "@/data/demo-files";
import { formatDateTime } from "@/lib/format";
import { demoPath } from "@/lib/software";

export function DemoUploader({ softwareId, saved }: { softwareId: string; saved: boolean }) {
  const { user } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState<DemoMeta | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!saved) return;
    try {
      setMeta((await listDemoMeta()).find((m) => m.id === softwareId) ?? null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [saved, softwareId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!saved) {
    return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Save this software first, then you can upload its demo file here.</p>;
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.html?$/i.test(file.name)) return toast.error("Choose an .html file");
    if (file.size > MAX_DEMO_BYTES) return toast.error("File is larger than 3 MB");
    setBusy(true);
    try {
      const html = await file.text();
      if (!/<html|<body|<!doctype/i.test(html)) throw new Error("This does not look like an HTML page");
      await saveDemoHtml(softwareId, file.name, html, user?.email ?? "system");
      const sw = db.get("software", softwareId);
      if (sw && !sw.demoUrl) await db.patch("software", softwareId, { demoUrl: demoPath(softwareId) });
      await db.logActivity(user?.email ?? "system", "Uploaded demo file", softwareId);
      toast.success("Demo uploaded. Visitors now see this file.");
      await refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await removeDemoHtml(softwareId);
      await db.logActivity(user?.email ?? "system", "Removed demo file", softwareId);
      toast.success("Uploaded demo removed");
      await refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    const html = await getDemoHtml(softwareId);
    if (!html) return;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = meta?.name ?? "mockup.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-accent text-primary"><FileCode2 className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{meta ? meta.name : "No uploaded demo"}</p>
          <p className="text-xs text-muted-foreground">
            {meta ? `${(meta.size / 1024).toFixed(0)} KB · updated ${formatDateTime(meta.updatedAt)}` : "Without an upload the built-in demo (if any) is shown."}
          </p>
        </div>
        <input ref={input} type="file" accept=".html,.htm,text/html" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
        <Button type="button" size="sm" disabled={busy} onClick={() => input.current?.click()}><Upload className="h-3.5 w-3.5" /> {meta ? "Replace file" : "Upload mockup.html"}</Button>
        {meta && (
          <>
            <Button type="button" size="sm" variant="outline" asChild><a href={demoPath(softwareId)} target="_blank" rel="noopener"><ExternalLink className="h-3.5 w-3.5" /> Preview</a></Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void download()}>Download</Button>
            <Button type="button" size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={busy} onClick={() => void remove()} aria-label="Remove uploaded demo"><Trash2 className="h-3.5 w-3.5" /></Button>
          </>
        )}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        One self-contained HTML file (styles and scripts inside it, up to 3 MB). It runs in an isolated frame, so it cannot touch the site, and browser storage (localStorage) is unavailable inside it.
      </p>
    </div>
  );
}
