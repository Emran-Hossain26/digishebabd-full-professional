// Shared by api/demo.js (Vercel) and the Vite dev server: reads a demo file from api/_demos,
// inlines its shared CSS/JS and stamps a faint watermark with the viewer's identity.
// Files in api/_demos are never served as static files, only through the signed-in API.

import fs from "node:fs";

const DIR = new URL("./_demos/", import.meta.url);
const ASSETS = new URL("./_demos/_assets/", import.meta.url);

export const NAME_RE = /^[a-z0-9-]+\.html$/;

const read = (f) => fs.readFileSync(new URL(f, ASSETS), "utf8");
const xml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function loadDemo(name, who) {
  if (!NAME_RE.test(name)) return null;
  const file = new URL(name, DIR);
  if (!fs.existsSync(file)) return null;
  let html = fs.readFileSync(file, "utf8");

  // srcdoc frames have no base URL, so shared assets are inlined.
  html = html.replace(/<link[^>]+href="\.\/_assets\/([a-z0-9.-]+\.css)"[^>]*>/gi, (_m, f) => `<style>${read(f)}</style>`);
  html = html.replace(/<script[^>]+src="\.\/_assets\/([a-z0-9.-]+\.js)"[^>]*><\/script>/gi, (_m, f) => `<script>${read(f).replace(/<\/script/gi, "<\\/script")}</script>`);

  if (who) {
    const label = xml(`${who} - DigiShebaBD demo`);
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='220'><text x='20' y='140' transform='rotate(-24 20 140)' font-family='Arial,sans-serif' font-size='15' font-weight='700' fill='#64748b' fill-opacity='0.22' stroke='#ffffff' stroke-opacity='0.28' stroke-width='3' paint-order='stroke'>${label}</text></svg>`;
    const mark = `<div data-dsb-wm aria-hidden="true" style="position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:url(&quot;data:image/svg+xml;utf8,${encodeURIComponent(svg)}&quot;) repeat"></div>`;
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, () => `${mark}</body>`) : html + mark;
  }
  return html;
}
