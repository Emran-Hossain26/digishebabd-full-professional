#!/usr/bin/env node
// Generates public/favicon.ico — the DigiSheba BD mark: white lightning bolt
// on a rounded brand-green square. Pure Node (zlib), no dependencies.
// Run:  node scripts/make-favicon.mjs

import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// ── PNG encoder (RGBA, no filtering) ───────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

// ── Icon drawing ───────────────────────────────────────────────────────────
const S = 256;
const px = Buffer.alloc(S * S * 4);
const GREEN = [27, 158, 79, 255]; // DigiSheba brand green
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

const CORNER = 56; // rounded-rect radius (~22%, like the app logo)
function inRoundedRect(x, y) {
  const xr = Math.min(x, S - 1 - x);
  const yr = Math.min(y, S - 1 - y);
  if (xr >= CORNER || yr >= CORNER) return true;
  const dx = CORNER - xr;
  const dy = CORNER - yr;
  return dx * dx + dy * dy <= CORNER * CORNER;
}

// Lightning bolt (matches the in-app Zap logo), normalized 0..1
const BOLT = [
  [0.542, 0.083],
  [0.125, 0.583],
  [0.5, 0.583],
  [0.458, 0.917],
  [0.875, 0.417],
  [0.5, 0.417],
];
function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    if (!inRoundedRect(x, y)) {
      px[i] = CLEAR[0]; px[i + 1] = CLEAR[1]; px[i + 2] = CLEAR[2]; px[i + 3] = CLEAR[3];
    } else if (inPolygon((x + 0.5) / S, (y + 0.5) / S, BOLT)) {
      px[i] = WHITE[0]; px[i + 1] = WHITE[1]; px[i + 2] = WHITE[2]; px[i + 3] = WHITE[3];
    } else {
      px[i] = GREEN[0]; px[i + 1] = GREEN[1]; px[i + 2] = GREEN[2]; px[i + 3] = GREEN[3];
    }
  }
}

// ── ICO wrapper (single 256×256 PNG entry) ─────────────────────────────────
const img = encodePng(S, S, px);
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // count
const entry = Buffer.alloc(16);
entry[0] = 0; // width 256 (0 = 256)
entry[1] = 0; // height 256
entry[2] = 0; // palette
entry[3] = 0; // reserved
entry.writeUInt16LE(1, 4); // planes
entry.writeUInt16LE(32, 6); // bpp
entry.writeUInt32LE(img.length, 8);
entry.writeUInt32LE(6 + 16, 12); // data offset

const out = join(root, "public", "favicon.ico");
writeFileSync(out, Buffer.concat([header, entry, img]));
console.log(`✓ wrote ${out} (${Buffer.concat([header, entry, img]).length} bytes)`);

// PWA icons (192 & 512) — same artwork, rasterized at each size (F25)
for (const size of [192, 512]) {
  const buf = Buffer.alloc(size * size * 4);
  const corner = Math.round(size * 0.22);
  const inRound = (x, y) => {
    const xr = Math.min(x, size - 1 - x);
    const yr = Math.min(y, size - 1 - y);
    if (xr >= corner || yr >= corner) return true;
    const dx = corner - xr;
    const dy = corner - yr;
    return dx * dx + dy * dy <= corner * corner;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (!inRound(x, y)) { buf[i + 3] = 0; continue; }
      const bolt = inPolygon((x + 0.5) / size, (y + 0.5) / size, BOLT);
      const c = bolt ? WHITE : GREEN;
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = c[3];
    }
  }
  const p = join(root, "public", `icon-${size}.png`);
  writeFileSync(p, encodePng(size, size, buf));
  console.log(`✓ wrote ${p}`);
}
