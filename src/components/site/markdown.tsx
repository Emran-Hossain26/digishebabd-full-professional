// Lightweight markdown-ish renderer for editable page content & blog posts.
// Supports: ## headings, **bold**, [links](https://…), ![pictures](/images/x.jpg), - lists, 1. lists, --- rules, blank lines.

import { cn } from "@/lib/utils";

function inline(text: string, keyBase: string): React.ReactNode[] {
  // [label](https://link) and **bold** segments. Only http(s) links are turned into anchors.
  const parts = text.split(/(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part, i) => {
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part);
    if (link) {
      const raw = link[1] ?? "";
      const label = raw.startsWith("**") && raw.endsWith("**") ? raw.slice(2, -2) : raw;
      return (
        <a key={`${keyBase}-${i}`} href={link[2] ?? "#"} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline-offset-4 hover:underline">
          {label}
        </a>
      );
    }
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={`${keyBase}-${i}`} className="font-bold text-foreground">{part.slice(2, -2)}</strong>;
    return <span key={`${keyBase}-${i}`}>{part}</span>;
  });
}

export function Markdownish({ content, className }: { content: string; className?: string }) {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushList = (key: string) => {
    if (!list) return;
    const L = list;
    blocks.push(
      L.ordered ? (
        <ol key={key} className="my-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
          {L.items.map((it, i) => <li key={i}>{inline(it, `${key}-${i}`)}</li>)}
        </ol>
      ) : (
        <ul key={key} className="my-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
          {L.items.map((it, i) => <li key={i}>{inline(it, `${key}-${i}`)}</li>)}
        </ul>
      ),
    );
    list = null;
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const key = `b${idx}`;
    if (/^-\s+/.test(line)) {
      if (!list || list.ordered) flushList(`${key}-pre`);
      list = list ?? { ordered: false, items: [] };
      list.items.push(line.replace(/^-\s+/, ""));
      return;
    }
    if (/^\d+\.\s+/.test(line)) {
      if (!list || !list.ordered) flushList(`${key}-pre`);
      list = list ?? { ordered: true, items: [] };
      list.items.push(line.replace(/^\d+\.\s+/, ""));
      return;
    }
    flushList(`${key}-flush`);
    if (!line.trim()) return;
    // ![alt](/images/x.jpg) or ![alt](https://...) on its own line becomes a picture
    const pic = /^!\[([^\]]*)\]\((\/[^)\s]+|https?:\/\/[^)\s]+)\)$/.exec(line.trim());
    if (pic) {
      blocks.push(
        <figure key={key} className="my-5">
          <img src={pic[2]} alt={pic[1] ?? ""} loading="lazy" decoding="async" className="w-full rounded-xl border border-border shadow-sm" />
          {pic[1] && <figcaption className="mt-2 text-center text-xs text-muted-foreground">{pic[1]}</figcaption>}
        </figure>,
      );
      return;
    }
    if (line.trim() === "---") {
      blocks.push(<hr key={key} className="my-6 border-border" />);
      return;
    }
    if (line.startsWith("### ")) {
      blocks.push(<h3 key={key} className="mb-1.5 mt-5 text-base font-extrabold">{inline(line.slice(4), key)}</h3>);
      return;
    }
    if (line.startsWith("## ")) {
      blocks.push(<h2 key={key} className="mb-2 mt-7 text-xl font-extrabold tracking-tight">{inline(line.slice(3), key)}</h2>);
      return;
    }
    if (line.startsWith("# ")) {
      blocks.push(<h1 key={key} className="mb-3 mt-4 text-2xl font-extrabold tracking-tight">{inline(line.slice(2), key)}</h1>);
      return;
    }
    // paragraph (merge consecutive plain lines? keep simple: one <p> per line)
    blocks.push(<p key={key} className="my-2.5 text-sm leading-relaxed text-muted-foreground">{inline(line, key)}</p>);
  });
  flushList("tail");

  return <div className={cn("max-w-none", className)}>{blocks}</div>;
}
