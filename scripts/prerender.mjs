// Post-build SEO step (runs after `vite build`).
//
// The app is a single-page React app, which means the HTML a crawler or a link
// preview receives is empty. This script writes a real HTML file for every
// public page into dist/ with its own <title>, description, canonical URL,
// Open Graph and Twitter tags, JSON-LD structured data and readable content
// (React replaces the content once it loads). It also writes sitemap.xml and
// robots.txt.
//
// Catalogue source:
//   - default: the built-in seed data
//   - VITE_DATA_MODE=supabase + keys in .env: your live rows (software,
//     products, posts, pages), so SEO always matches what the admin published.
//
// Set VITE_SITE_URL (for example https://digitalsheba.com) before building.

import { build } from "esbuild";
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

// ── env ────────────────────────────────────────────────────────────────────
function loadEnv() {
  const env = { ...process.env };
  for (const f of [".env", ".env.production", ".env.local"]) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return env;
}
const env = loadEnv();
let SITE = (env.VITE_SITE_URL || "").replace(/\/$/, "");
if (!SITE) {
  SITE = "https://example.com";
  console.warn("\n[prerender] WARNING: VITE_SITE_URL is not set. Canonical URLs and the sitemap use https://example.com.\n            Set VITE_SITE_URL=https://your-domain and build again before going live.\n");
}

// ── catalogue ──────────────────────────────────────────────────────────────
async function loadSeed() {
  const out = path.join(root, "node_modules", ".cache", "prerender", "data.mjs");
  await build({
    entryPoints: [path.join(root, "scripts", "prerender-data.ts")],
    outfile: out,
    bundle: true,
    platform: "node",
    format: "esm",
    alias: { "@": path.join(root, "src") },
    logLevel: "silent",
  });
  return import(pathToFileURL(out).href + `?t=${Date.now()}`);
}

const snakeToCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
function fromRow(row) {
  const o = {};
  for (const [k, v] of Object.entries(row)) {
    let val = v;
    if (typeof v === "string" && /^[[{]/.test(v)) {
      try { val = JSON.parse(v); } catch { /* keep string */ }
    }
    o[snakeToCamel(k)] = val;
  }
  return o;
}
async function fetchTable(url, key, table, query = "") {
  const res = await fetch(`${url}/rest/v1/${table}?select=*${query}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`);
  // Cloud tables are dsb_<name>(id, owner, data jsonb): the item itself lives in `data`.
  return (await res.json()).map((r) => (r.data && typeof r.data === "object" ? r.data : fromRow(r)));
}

async function loadCatalogue() {
  const seed = await loadSeed();
  const cat = {
    settings: seed.DEFAULT_SETTINGS,
    software: seed.SEED_SOFTWARE,
    services: seed.SEED_SERVICES,
    products: seed.SEED_PRODUCTS,
    categories: seed.SEED_CATEGORIES,
    faqs: seed.SEED_FAQS,
    posts: seed.SEED_POSTS,
    pages: seed.SEED_PAGES,
    source: "seed",
  };
  const cloud = JSON.parse(fs.readFileSync(new URL("../src/data/cloud-defaults.json", import.meta.url), "utf8"));
  const cloudUrl = env.VITE_SUPABASE_URL || cloud.url;
  const cloudKey = env.VITE_SUPABASE_ANON_KEY || cloud.publishableKey;
  if ((env.VITE_DATA_MODE ?? "supabase") === "supabase" && cloudUrl && cloudKey) {
    try {
      const u = cloudUrl.replace(/\/$/, "");
      const k = cloudKey;
      const [software, services, products, posts, pages, faqs, settings] = await Promise.all([
        fetchTable(u, k, "dsb_software"),
        fetchTable(u, k, "dsb_services").catch(() => []),
        fetchTable(u, k, "dsb_products"),
        fetchTable(u, k, "dsb_posts"),
        fetchTable(u, k, "dsb_pages"),
        fetchTable(u, k, "dsb_faqs"),
        fetchTable(u, k, "dsb_settings").catch(() => []),
      ]);
      // An empty cloud collection (starter data not loaded yet) keeps the built-in default.
      const live = { software, services, products, posts, pages, faqs };
      for (const [name, rows] of Object.entries(live)) if (rows.length) cat[name] = rows;
      cat.source = "supabase";
      if (settings[0]) cat.settings = { ...cat.settings, ...settings[0] };
    } catch (e) {
      console.warn(`[prerender] Supabase fetch failed (${e.message}); using seed data.`);
    }
  }
  return cat;
}

// ── html helpers ───────────────────────────────────────────────────────────
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (md) => String(md ?? "").replace(/[#*_`>]/g, "").replace(/\[(.*?)\]\(.*?\)/g, "$1").replace(/\s+/g, " ").trim();
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const abs = (p) => `${SITE}${p}`;
const slugify = (n) => String(n).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const money = (n) => `BDT ${Math.round(n).toLocaleString("en-US")}`;
const paras = (md) => String(md ?? "").split(/\n{2,}/).map((p) => `<p>${esc(plain(p))}</p>`).join("\n");

function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}
const crumbs = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it[0], item: abs(it[1]) })),
});

function applyHead(template, { title, description, path: p, type = "website", ld = [], noindex = false }, siteName, ogImage) {
  const full = title ? `${title} | ${siteName}` : `${siteName} | Business software and digital products`;
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(full)}</title>`);
  // Remove the generic tags from the template, then add page-specific ones.
  html = html.replace(/\s*<meta\s+name="description"[\s\S]*?\/>/i, "");
  html = html.replace(/\s*<meta\s+property="og:[^"]+"[\s\S]*?\/>/gi, "");
  html = html.replace(/\s*<meta\s+name="twitter:[^"]+"[\s\S]*?\/>/gi, "");
  const tags = [
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${esc(abs(p))}" />`,
    `<meta name="robots" content="${noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="${esc(siteName)}" />`,
    `<meta property="og:title" content="${esc(full)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(abs(p))}" />`,
    ogImage ? `<meta property="og:image" content="${esc(ogImage.startsWith("http") ? ogImage : abs(ogImage))}" />` : "",
    `<meta name="twitter:card" content="${ogImage ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${esc(full)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    ...ld.map(jsonLd),
  ].filter(Boolean);
  return html.replace("</head>", `    ${tags.join("\n    ")}\n  </head>`);
}

function shell(main, cat) {
  const nav = [["/", "Home"], ["/software", "Software"], ["/services", "Services"], ["/shop", "Digital Shop"], ["/demo", "Book a demo"], ["/blog", "Blog"], ["/contact", "Contact"]];
  const sw = cat.software.filter((s) => s.published !== false);
  const sv = (cat.services || []).filter((s) => s.published !== false);
  return `<div id="splash" aria-label="Loading"><i></i></div><div data-prerender><header><nav aria-label="Main">${nav.map(([h, l]) => `<a href="${h}">${l}</a>`).join(" ")}</nav></header>
<main>${main}</main>
<footer><nav aria-label="Categories">${[...new Set(sv.map((s) => s.group.en))].map((g) => `<a href="/services/category/${slugify(g)}">${esc(g)}</a>`).join(" ")} ${cat.categories.map((c) => `<a href="/shop/category/${slugify(c.name)}">${esc(c.name)}</a>`).join(" ")}</nav>
<nav aria-label="Services">${sv.map((s) => `<a href="/services/${esc(s.slug)}">${esc(s.name.en)}</a>`).join(" ")}</nav>
<nav aria-label="Software">${sw.map((s) => `<a href="/software/${esc(s.slug)}">${esc(s.name.en)}</a>`).join(" ")}</nav>
<p>${esc(cat.settings.siteName)} - ${esc(cat.settings.contactAddress || "Dhaka, Bangladesh")}</p></footer></div>`;
}

// ── page builders ──────────────────────────────────────────────────────────
function buildPages(cat) {
  const s = cat.settings;
  const name = s.siteName || "Digital Sheba BD";
  const sw = cat.software.filter((x) => x.published !== false).sort((a, b) => a.order - b.order);
  const pages = [];
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name,
    url: abs("/"),
    telephone: s.contactPhone,
    email: s.contactEmail,
    address: { "@type": "PostalAddress", streetAddress: s.contactAddress, addressCountry: "BD" },
    sameAs: Object.values(s.socials || {}).filter(Boolean),
  };
  const sc = s.showcase || {};

  // Home
  pages.push({
    path: "/",
    title: "",
    description: s.seo?.metaDescription || "Business software and digital products for Bangladeshi organisations.",
    ld: [org, { "@context": "https://schema.org", "@type": "WebSite", name, url: abs("/") }],
    main: `<h1>${esc(sc.heroTitle?.en || name)}</h1>
<p>${esc(sc.heroSubtitle?.en || "")}</p>
<p lang="bn">${esc(sc.heroSubtitle?.bn || "")}</p>
<h2>${esc(sc.softwareTitle?.en || "Business software")}</h2>
<ul>${sw.map((x) => `<li><a href="/software/${esc(x.slug)}">${esc(x.name.en)}</a>: ${esc(x.tagline.en)}</li>`).join("")}</ul>
${(cat.services || []).length ? `<h2>IT services</h2><ul>${(cat.services || []).filter((x) => x.published !== false && x.featured).map((x) => `<li><a href="/services/${esc(x.slug)}">${esc(x.name.en)}</a>: ${esc(x.tagline.en)}</li>`).join("")}</ul><p><a href="/services">All services</a></p>` : ""}
<h2>${esc(sc.shopTitle?.en || "Digital products")}</h2>
<p><a href="/shop">Browse the digital shop</a></p>`,
  });

  // Software list
  pages.push({
    path: "/software",
    title: "Business software for Bangladeshi organisations",
    description: "HRMS, office intranet, canteen, IT asset management, newspaper circulation ERP and e-paper software. Bangla and English, live demos, installed or hosted.",
    ld: [
      crumbs([["Home", "/"], ["Software", "/software"]]),
      { "@context": "https://schema.org", "@type": "ItemList", name: "Business software", itemListElement: sw.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name.en, url: abs(`/software/${x.slug}`) })) },
    ],
    main: `<h1>Business software for Bangladeshi organisations</h1>
<ul>${sw.map((x) => `<li><h2><a href="/software/${esc(x.slug)}">${esc(x.name.en)}</a></h2><p>${esc(x.summary.en)}</p><p lang="bn">${esc(x.summary.bn)}</p></li>`).join("")}</ul>`,
  });

  // Software detail
  for (const x of sw) {
    const priced = (x.plans || []).filter((p) => typeof p.price === "number" && p.price > 0);
    const p = `/software/${x.slug}`;
    pages.push({
      path: p,
      title: x.metaTitle || `${x.name.en}: ${x.category.en} software`,
      description: x.metaDescription || clip(x.summary.en, 158),
      ld: [
        crumbs([["Home", "/"], ["Software", "/software"], [x.name.en, p]]),
        {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: x.name.en,
          alternateName: x.name.bn,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: x.summary.en,
          inLanguage: ["en", "bn"],
          url: abs(p),
          featureList: x.modules.map((m) => m.name.en),
          ...(priced.length ? { offers: priced.map((q) => ({ "@type": "Offer", name: q.label.en, price: q.price, priceCurrency: "BDT" })) } : {}),
        },
        ...(x.faqs?.length
          ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: x.faqs.map((f) => ({ "@type": "Question", name: f.q.en, acceptedAnswer: { "@type": "Answer", text: f.a.en } })) }]
          : []),
      ],
      main: `<h1>${esc(x.name.en)}</h1>
<p>${esc(x.tagline.en)}</p>
<p lang="bn">${esc(x.name.bn)}: ${esc(x.tagline.bn)}</p>
<h2>What it is</h2><p>${esc(x.summary.en)}</p><p lang="bn">${esc(x.summary.bn)}</p>
<h2>The problem it solves</h2><p>${esc(x.problem.en)}</p><p lang="bn">${esc(x.problem.bn)}</p>
<h2>Modules</h2>
<ul>${x.modules.map((m) => `<li><strong>${esc(m.name.en)}</strong>: ${esc(m.desc.en)} <span lang="bn">${esc(m.name.bn)}: ${esc(m.desc.bn)}</span></li>`).join("")}</ul>
<h2>Why it matters</h2><p>${esc(x.marketValue.en)}</p><p lang="bn">${esc(x.marketValue.bn)}</p>
<h2>Pricing</h2>
<ul>${(x.plans || []).map((q) => `<li>${esc(q.label.en)}: ${typeof q.price === "number" && q.price > 0 ? money(q.price) : "Contract for price"}</li>`).join("")}</ul>
<h2>Frequently asked questions</h2>
${(x.faqs || []).map((f) => `<h3>${esc(f.q.en)}</h3><p>${esc(f.a.en)}</p>`).join("")}
<p><a href="/demo">Book a demo</a></p>`,
    });
  }

  // Services list and detail
  const sv = (cat.services || []).filter((x) => x.published !== false).sort((a, b) => a.order - b.order);
  if (sv.length) {
    pages.push({
      path: "/services",
      title: "IT services in Bangladesh: support, networks, web and marketing",
      description: "Managed IT, helpdesk, networks, firewall, cloud, CCTV, repair, web and app development, ERP, AI and SEO for Bangladeshi businesses. Request a free quote.",
      ld: [
        crumbs([["Home", "/"], ["Services", "/services"]]),
        { "@context": "https://schema.org", "@type": "ItemList", name: "IT services", itemListElement: sv.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name.en, url: abs(`/services/${x.slug}`) })) },
      ],
      main: `<h1>IT services for your business</h1>
<ul>${sv.map((x) => `<li><h2><a href="/services/${esc(x.slug)}">${esc(x.name.en)}</a></h2><p>${esc(x.tagline.en)}</p><p lang="bn">${esc(x.tagline.bn)}</p></li>`).join("")}</ul>
<p><a href="/demo?type=quote">Request a free quote</a></p>`,
    });
    for (const x of sv) {
      const p = `/services/${x.slug}`;
      pages.push({
        path: p,
        title: x.metaTitle || `${x.name.en} in Bangladesh`,
        description: x.metaDescription || clip(x.summary.en, 158),
        ld: [
          crumbs([["Home", "/"], ["Services", "/services"], [x.name.en, p]]),
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: x.name.en,
            alternateName: x.name.bn,
            serviceType: x.group.en,
            description: x.summary.en,
            url: abs(p),
            areaServed: { "@type": "Country", name: "Bangladesh" },
            provider: { "@type": "Organization", name: name, url: abs("/") },
          },
        ],
        main: `<h1>${esc(x.name.en)}</h1>
<p>${esc(x.tagline.en)}</p>
<p lang="bn">${esc(x.name.bn)}: ${esc(x.tagline.bn)}</p>
<h2>Overview</h2><p>${esc(x.summary.en)}</p><p lang="bn">${esc(x.summary.bn)}</p>
<h2>What is included</h2><ul>${(x.includes || []).map((i) => `<li>${esc(i.en)} <span lang="bn">${esc(i.bn)}</span></li>`).join("")}</ul>
<h2>Why it matters</h2>${(x.benefits || []).map((b) => `<h3>${esc(b.title.en)}</h3><p>${esc(b.text.en)}</p>`).join("")}
<h2>Who it is for</h2><ul>${(x.audience || []).map((a) => `<li>${esc(a.en)}</li>`).join("")}</ul>
<p>${typeof x.startingPrice === "number" && x.startingPrice > 0 ? `From ${money(x.startingPrice)}` : "Contract for price"}. <a href="/demo?service=${esc(x.slug)}&amp;type=quote">Request a quote</a></p>`,
      });
    }
  }

  // Category landing pages (one per service group, software category, shop category)
  const catPage = ({ path: p, title, description, parentName, parentPath, items, intro }) => ({
    path: p,
    title,
    description: clip(description, 158),
    ld: [
      crumbs([["Home", "/"], [parentName, parentPath], [title, p]]),
      { "@context": "https://schema.org", "@type": "CollectionPage", name: title, description, url: abs(p) },
      { "@context": "https://schema.org", "@type": "ItemList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: abs(it.url) })) },
    ],
    main: `<h1>${esc(title)}</h1><p>${esc(intro || description)}</p><ul>${items.map((it) => `<li><a href="${esc(it.url)}">${esc(it.name)}</a>${it.text ? `: ${esc(it.text)}` : ""}</li>`).join("")}</ul>`,
  });
  const groupsOf = (arr, key) => [...new Map(arr.map((x) => [x[key].en, x[key]])).values()];
  for (const g of groupsOf(sv, "group")) {
    const list = sv.filter((x) => x.group.en === g.en);
    pages.push(catPage({
      path: `/services/category/${slugify(g.en)}`,
      title: `${g.en} services in Bangladesh`,
      description: `${g.en} for Bangladeshi businesses: ${list.map((x) => x.name.en).join(", ")}. Clear written quote, local support. Request a free quote.`,
      parentName: "Services", parentPath: "/services",
      items: list.map((x) => ({ name: x.name.en, url: `/services/${x.slug}`, text: x.tagline.en })),
    }));
  }
  for (const c of groupsOf(sw, "category")) {
    const list = sw.filter((x) => x.category.en === c.en);
    pages.push(catPage({
      path: `/software/category/${slugify(c.en)}`,
      title: `${c.en} software for Bangladeshi organisations`,
      description: `${c.en} software in Bangla and English: ${list.map((x) => x.name.en).join(", ")}. Live demo, installed or hosted. Request a quote.`,
      parentName: "Software", parentPath: "/software",
      items: list.map((x) => ({ name: x.name.en, url: `/software/${x.slug}`, text: x.tagline.en })),
    }));
  }
  for (const c of [...cat.categories].sort((a, b) => a.order - b.order)) {
    const list = cat.products.filter((x) => x.category === c.name);
    if (!list.length) continue;
    pages.push(catPage({
      path: `/shop/category/${slugify(c.name)}`,
      title: `${c.name}: genuine licences and subscriptions`,
      description: `${c.description || c.name}. ${list.map((x) => x.name).join(", ")}. Pay with bKash, Nagad, Rocket or card.`,
      parentName: "Digital Shop", parentPath: "/shop",
      items: list.map((x) => ({ name: x.name, url: `/product/${x.id}`, text: x.short })),
    }));
  }

  // Demo request
  pages.push({
    path: "/demo",
    title: "Book a software demo or request a quote",
    description: "Book a live walkthrough or request a quote for HRMS, office intranet, canteen, IT management and newspaper circulation software in Bangladesh.",
    ld: [crumbs([["Home", "/"], ["Book a demo", "/demo"]])],
    main: `<h1>Book a demo or request a quote</h1><p>A short walkthrough with sample data, in Bangla or English, with no obligation.</p>`,
  });

  // Shop + products
  const inStock = cat.products;
  pages.push({
    path: "/shop",
    title: "Digital shop: genuine licences and subscriptions",
    description: "Windows, Office, Adobe, Canva, Netflix, ChatGPT Plus and more. Pay with bKash, Nagad, Rocket or card. Delivery tracked from your account.",
    ld: [crumbs([["Home", "/"], ["Digital Shop", "/shop"]])],
    main: `<h1>Digital products and subscriptions</h1><ul>${inStock.map((x) => `<li><a href="/product/${esc(x.id)}">${esc(x.name)}</a>: ${esc(x.short)}</li>`).join("")}</ul>`,
  });
  for (const x of inStock) {
    const prices = (x.plans || []).map((q) => q.price).filter((n) => typeof n === "number");
    const p = `/product/${x.id}`;
    pages.push({
      path: p,
      title: `${x.name}: ${x.short}`,
      description: clip(plain(x.description), 158),
      ld: [
        crumbs([["Home", "/"], ["Digital Shop", "/shop"], [x.name, p]]),
        {
          "@context": "https://schema.org",
          "@type": "Product",
          name: x.name,
          description: plain(x.description),
          brand: { "@type": "Brand", name: x.brand },
          category: x.category,
          ...(x.images?.length ? { image: x.images } : {}),
          ...(prices.length
            ? {
                offers: {
                  "@type": "AggregateOffer",
                  priceCurrency: "BDT",
                  lowPrice: Math.min(...prices),
                  highPrice: Math.max(...prices),
                  offerCount: prices.length,
                  availability: x.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
                },
              }
            : {}),
        },
      ],
      main: `<h1>${esc(x.name)}</h1><p>${esc(x.short)}</p>${paras(x.description)}
<ul>${(x.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
<ul>${(x.plans || []).map((q) => `<li>${esc(q.label)}: ${money(q.price)}</li>`).join("")}</ul>`,
    });
  }

  // Blog
  const posts = cat.posts.filter((x) => x.published !== false);
  pages.push({
    path: "/blog",
    title: "Blog",
    description: "Guides and practical notes on business software, payments and digital licences.",
    ld: [crumbs([["Home", "/"], ["Blog", "/blog"]])],
    main: `<h1>Blog</h1><ul>${posts.map((x) => `<li><a href="/blog/${esc(x.slug)}">${esc(x.title)}</a>: ${esc(x.excerpt)}</li>`).join("")}</ul>`,
  });
  for (const x of posts) {
    const p = `/blog/${x.slug}`;
    pages.push({
      path: p,
      title: x.title,
      description: clip(plain(x.excerpt), 158),
      type: "article",
      ld: [
        crumbs([["Home", "/"], ["Blog", "/blog"], [x.title, p]]),
        { "@context": "https://schema.org", "@type": "BlogPosting", headline: x.title, description: plain(x.excerpt), datePublished: x.createdAt, mainEntityOfPage: abs(p), author: { "@type": "Organization", name } },
      ],
      main: `<h1>${esc(x.title)}</h1>${paras(x.content)}`,
    });
  }

  // Content pages, FAQ, contact, about, track
  for (const x of cat.pages) {
    const p = x.slug === "about" ? "/about" : `/page/${x.slug}`;
    pages.push({ path: p, title: x.title, description: clip(plain(x.content), 158), ld: [crumbs([["Home", "/"], [x.title, p]])], main: `<h1>${esc(x.title)}</h1>${paras(x.content)}` });
  }
  const faqs = cat.faqs.filter((f) => f.active !== false);
  pages.push({
    path: "/faq",
    title: "Frequently asked questions",
    description: "Answers about payments, delivery, warranty and refunds for digital products.",
    ld: [
      crumbs([["Home", "/"], ["FAQ", "/faq"]]),
      { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
    main: `<h1>Frequently asked questions</h1>${faqs.map((f) => `<h2>${esc(f.q)}</h2><p>${esc(f.a)}</p>`).join("")}`,
  });
  pages.push({
    path: "/contact",
    title: "Contact us",
    description: `Contact ${name} by phone, WhatsApp, email or the form. ${s.contactAddress || ""}`.trim(),
    ld: [crumbs([["Home", "/"], ["Contact", "/contact"]])],
    main: `<h1>Contact us</h1><p>${esc(s.contactPhone)} - ${esc(s.contactEmail)} - ${esc(s.contactAddress)}</p>`,
  });
  pages.push({
    path: "/track-order",
    title: "Track your order",
    description: `Check the live status of your ${name} order with your order code.`,
    ld: [crumbs([["Home", "/"], ["Track order", "/track-order"]])],
    main: `<h1>Track your order</h1><p>Enter your order code to see its status.</p>`,
  });

  // de-duplicate by path (content pages may include about twice)
  const seen = new Set();
  return pages.filter((pg) => (seen.has(pg.path) ? false : (seen.add(pg.path), true)));
}

// ── Open Graph images ──────────────────────────────────────────────────────
// One 1200x630 PNG per page, written to dist/og/. Keep ogName in sync with src/lib/seo.ts.
const ogName = (p) => (p === "/" ? "home" : p.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase());
const FONT = path.join(root, "scripts", "fonts", "PlusJakartaSans.ttf");
function wrap(text, max, lines) {
  const words = String(text).split(/\s+/);
  const out = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, "") + "…"; }
  return out;
}
const kickerOf = (p) =>
  p.startsWith("/services") ? "IT SERVICES" : p.startsWith("/software") ? "BUSINESS SOFTWARE" : p.startsWith("/shop") || p.startsWith("/product") ? "DIGITAL SHOP" : p.startsWith("/blog") ? "BLOG" : "DIGITAL SHEBA BD";
function ogPng(title, kicker, siteName) {
  const size = title.length > 52 ? 54 : title.length > 34 ? 62 : 72;
  const lines = wrap(title, size > 60 ? 24 : 30, 3);
  const y0 = 300 - ((lines.length - 1) * size * 1.2) / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><radialGradient id="g" cx="80%" cy="50%" r="70%"><stop offset="0" stop-color="#1B9E4F" stop-opacity="0.55"/><stop offset="1" stop-color="#0b1f15" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="630" fill="#0b1f15"/><rect width="1200" height="630" fill="url(#g)"/>
<rect x="70" y="70" width="64" height="64" rx="16" fill="#1B9E4F"/>
<path d="M107 84 L90 108 H104 L98 124 L118 98 H104 Z" fill="#fff"/>
<text x="152" y="115" font-family="Plus Jakarta Sans" font-size="34" font-weight="800" fill="#fff" stroke="#fff" stroke-width="1">${esc(siteName)}</text>
<text x="70" y="${y0 - size - 10}" font-family="Plus Jakarta Sans" font-size="26" font-weight="700" letter-spacing="4" fill="#4ade80" stroke="#4ade80" stroke-width="0.8">${esc(kicker)}</text>
${lines.map((l, i) => `<text x="70" y="${y0 + i * size * 1.2}" font-family="Plus Jakarta Sans" font-size="${size}" font-weight="800" fill="#fff" stroke="#fff" stroke-width="2.4" stroke-linejoin="round">${esc(l)}</text>`).join("")}
<text x="70" y="570" font-family="Plus Jakarta Sans" font-size="28" font-weight="600" fill="#a7c4b3">${esc(new URL(SITE).host)}</text>
<rect x="0" y="618" width="1200" height="12" fill="#1B9E4F"/>
</svg>`;
  return new Resvg(svg, { font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: "Plus Jakarta Sans" } }).render().asPng();
}

// ── run ────────────────────────────────────────────────────────────────────
async function main() {
  if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("dist/index.html not found. Run `vite build` first.");
  const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  const cat = await loadCatalogue();
  const siteName = cat.settings.siteName || "Digital Sheba BD";
  const ogImage = cat.settings.seo?.ogImage || "/og-image.png";
  const pages = buildPages(cat);

  fs.mkdirSync(path.join(dist, "og"), { recursive: true });
  for (const pg of pages) {
    const name = ogName(pg.path);
    fs.writeFileSync(path.join(dist, "og", `${name}.png`), ogPng(pg.title || cat.settings.tagline || "Business software and digital products", kickerOf(pg.path), siteName));
    let html = applyHead(template, pg, siteName, pg.image || `/og/${name}.png`);
    html = html.replace(/<div id="root">[\s\S]*?<\/div><\/div>/, `<div id="root">${shell(pg.main, cat)}</div>`);
    const dir = pg.path === "/" ? dist : path.join(dist, ...pg.path.split("/").filter(Boolean));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), html);
  }

  const today = new Date().toISOString().slice(0, 10);
  const prio = (p) => (p === "/" ? "1.0" : p === "/software" || p === "/services" ? "0.9" : p.includes("/category/") ? "0.8" : p.startsWith("/services/") ? "0.8" : p.startsWith("/software/") ? "0.9" : p === "/shop" || p === "/demo" ? "0.8" : p.startsWith("/product/") ? "0.7" : "0.6");
  fs.writeFileSync(
    path.join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map((pg) => `  <url><loc>${esc(abs(pg.path))}</loc><lastmod>${today}</lastmod><priority>${prio(pg.path)}</priority></url>`)
      .join("\n")}\n</urlset>\n`,
  );
  fs.writeFileSync(
    path.join(dist, "robots.txt"),
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nDisallow: /account\nDisallow: /auth\nDisallow: /order/\n\nSitemap: ${SITE}/sitemap.xml\n`,
  );

  console.log(`[prerender] ${pages.length} pages written (${cat.source} data), sitemap.xml and robots.txt updated for ${SITE}`);
}

main().catch((e) => {
  console.error("[prerender] failed:", e);
  process.exit(1);
});
