// Faint tiled watermark with the viewer's email, stamped on every demo the viewer shows: uploaded demos here,
// built-in demos already get it from api/_demo-html.js (same look, same data-dsb-wm marker, so it is never added twice).

const xml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export function watermarkHtml(html: string, who: string): string {
  if (!who || html.includes("data-dsb-wm")) return html;
  const label = xml(`${who} - DigiShebaBD demo`);
  // grey text with a thin light outline, so it reads on both light and dark demos
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='220'><text x='20' y='140' transform='rotate(-24 20 140)' font-family='Arial,sans-serif' font-size='15' font-weight='700' fill='#64748b' fill-opacity='0.22' stroke='#ffffff' stroke-opacity='0.28' stroke-width='3' paint-order='stroke'>${label}</text></svg>`;
  const mark = `<div data-dsb-wm aria-hidden="true" style="position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:url(&quot;data:image/svg+xml;utf8,${encodeURIComponent(svg)}&quot;) repeat"></div>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, () => `${mark}</body>`) : html + mark;
}
