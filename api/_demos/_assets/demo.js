/*!
 * Demo mockup engine (vanilla JS, no dependencies, works offline / file://).
 *
 * Usage: load this script, then define window.DEMO in an inline script. The shell boots on DOMContentLoaded.
 * Text values are either a plain string (kept as is: ids, dates) or a bilingual pair {en, bn} (use DemoKit.B(en,bn)).
 * In Bangla mode every digit inside a pair, and every number/money value, is converted to Bangla digits.
 *
 * window.DEMO = {
 *   brand:{en,bn}, org:{en,bn}, icon:'iconName', user:{name:{en,bn}, role:{en,bn}},
 *   screens:[{ id, icon, title:{en,bn}, desc:{en,bn}?, actions:[{label}]?, blocks:[ block, ... ] }]
 * }
 * block = { type, span:1..12 (default 12), title:{en,bn}?, actions:[{label}]?, ...type fields }
 *   kpis     items:[{label, value(number|pair|{money:n}), delta?, trend:'up|down', icon, tone:'ok|warn|bad|info'}]
 *   bar      data:[{label, value | v:[a,b]}], names:[pairs]?, money?     line  labels:[pairs], series:[{name, data}], money?
 *   donut    data:[{label, value}], center:pair?                        progress items:[{label, value, max, tone, right?}]
 *   table    cols:[{key,label,num?}], rows:[{key:cell}], filter?:false, detail?:true
 *            cell = string | number | pair | {money} | {pill:pair,tone} | {check:bool} | {pct,tone} | {av:pair} | {mono} | {act:[{label,tone,result,rtone}]}
 *   list     items:[{title, sub, right(cell), icon, tone}]               timeline items:[{title, sub, state:'done|active|todo'}]
 *   chain    steps:[{label, count, sub, state}]                         kanban columns:[{title, tone, cards:[{title, sub, tag(cell)}]}], advance?
 *   heat     rows:[pairs], cols:[pairs], data:[[n]], max?               calendar month:pair, start:0-6 (weekday of day 1, Sun=0), days, today, events:{day:[{t,tone}]}
 *   form     fields:[{label, type:text|number|date|select|textarea|toggle, value, options:[pairs], hint, full?}], submit:pair
 *   custom   render(host, kit)  - build any DOM with the DemoKit helpers (re-invoked on language change)
 * Hash routing: #<screen id>. Language toggle persists in localStorage ('demo-lang').
 */
(function () {
  'use strict';
  var BNd = '০১২৩৪৫৬৭৮৯', lang = 'en', cfg, state = { q: '', filters: [] }, el = {};
  var NS = 'http://www.w3.org/2000/svg';
  var PAL = ['#22a05a', '#2f6fdb', '#d08a10', '#d14b4b', '#7a4fd0', '#12a3a3', '#8a8f98'];
  function B(en, bn) { return { en: en, bn: bn }; }
  var UI = {
    banner: B('Demo preview - sample data only', 'ডেমো প্রিভিউ - নমুনা তথ্য মাত্র'),
    search: B('Search this screen...', 'এই পাতায় খুঁজুন...'),
    filter: B('Filter rows...', 'সারি ফিল্টার করুন...'),
    showing: B('Showing', 'দেখানো হচ্ছে'), of: B('of', 'এর মধ্যে'),
    none: B('No matching rows', 'কোনো মিল পাওয়া যায়নি'),
    close: B('Close', 'বন্ধ করুন'), details: B('Details', 'বিস্তারিত'),
    menu: B('Menu', 'মেনু'), lang: B('Language', 'ভাষা'),
    demo: B('Demo only - nothing is saved', 'শুধু ডেমো - কিছুই সংরক্ষিত হচ্ছে না'),
    next: B('Move to next stage', 'পরবর্তী ধাপে নিন'), notif: B('Notifications', 'বিজ্ঞপ্তি'),
    foot: B('Sample product preview', 'নমুনা পণ্য প্রিভিউ'), nav: B('Modules', 'মডিউল'),
    wd: [B('Sun', 'রবি'), B('Mon', 'সোম'), B('Tue', 'মঙ্গল'), B('Wed', 'বুধ'), B('Thu', 'বৃহ'), B('Fri', 'শুক্র'), B('Sat', 'শনি')]
  };
  var ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    truck: '<path d="M2 6h11v10H2zM13 9h4l4 3v4h-8"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M17 20h4M20 17v3"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M13 16V8M18 16v-8"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10"/>',
    utensils: '<path d="M6 3v8a2 2 0 0 0 2 2v8M10 3v8a2 2 0 0 1-2 2M8 3v6"/><path d="M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.2"/>',
    newspaper: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4"/>',
    message: '<path d="M4 5h16v11H9l-5 4z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    printer: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 20h20"/>',
    network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5M12 12l6 5"/>',
    wrench: '<path d="M14 7a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9"/>',
    device: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 7h4M12 18h.01"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    thumb: '<path d="M7 11v9H4v-9zM7 11l4-8c1.7 0 2.5 1.2 2 3l-.7 3H19a2 2 0 0 1 2 2.3l-1 6A2 2 0 0 1 18 21H7"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    trending: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    cart: '<path d="M3 4h3l2 12h11l2-8H7"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 17l-5-5-9 8"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
    left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6M11 8v6"/>',
    exit: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    pie: '<path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 1 1 9 3.5"/>', hand: '<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 7-6 7-3 0-5-2-6-5l-1-3a1.5 1.5 0 0 1 3-1l1 2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'
  };
  var NAMES = [
    ['Rahim Uddin', 'রহিম উদ্দিন'], ['Nusrat Jahan', 'নুসরাত জাহান'], ['Tanvir Ahmed', 'তানভীর আহমেদ'], ['Farzana Akter', 'ফারজানা আক্তার'],
    ['Kamal Hossain', 'কামাল হোসেন'], ['Shirin Sultana', 'শিরিন সুলতানা'], ['Mizanur Rahman', 'মিজানুর রহমান'], ['Sadia Islam', 'সাদিয়া ইসলাম'],
    ['Arif Chowdhury', 'আরিফ চৌধুরী'], ['Tasnim Haque', 'তাসনিম হক'], ['Jahangir Alam', 'জাহাঙ্গীর আলম'], ['Mahmuda Khatun', 'মাহমুদা খাতুন'],
    ['Imran Hasan', 'ইমরান হাসান'], ['Rubina Yasmin', 'রুবিনা ইয়াসমিন'], ['Shafiqul Karim', 'শফিকুল করিম'], ['Anika Tabassum', 'আনিকা তাবাসসুম'],
    ['Habibur Rahman', 'হাবিবুর রহমান'], ['Moushumi Das', 'মৌসুমী দাস'], ['Sabbir Hossain', 'সাব্বির হোসেন'], ['Nasrin Parvin', 'নাসরিন পারভীন']];
  var DEPTS = [B('Accounts', 'হিসাব'), B('HR', 'মানবসম্পদ'), B('IT', 'আইটি'), B('Sales', 'বিক্রয়'), B('Operations', 'অপারেশনস'), B('Admin', 'প্রশাসন'), B('Marketing', 'বিপণন'), B('Production', 'উৎপাদন')];

  /* ---------- helpers ---------- */
  function toBn(s) { return String(s).replace(/\d/g, function (d) { return BNd[d]; }); }
  function t(x) {
    if (x == null) return '';
    if (typeof x === 'object' && ('en' in x || 'bn' in x)) { var v = x[lang] != null ? x[lang] : x.en; return lang === 'bn' ? toBn(v) : v; }
    return lang === 'bn' && typeof x === 'string' && /^[\d:\/ -]+$/.test(x) ? toBn(x) : x;
  }
  function num(n, dec) {
    if (dec == null) dec = n % 1 ? 1 : 0;
    var neg = n < 0, s = Math.abs(n).toFixed(dec), p = s.split('.'), i = p[0];
    if (i.length > 3) i = i.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + i.slice(-3);
    s = (neg ? '-' : '') + i + (p[1] ? '.' + p[1] : '');
    return lang === 'bn' ? toBn(s) : s;
  }
  function money(n) { return '৳' + num(n); }
  function compact(n, mny) {
    var s = n >= 100000 ? num(n / 100000, n % 100000 ? 1 : 0) + (lang === 'bn' ? ' লা' : 'L') : n >= 1000 ? num(n / 1000, n % 1000 ? 1 : 0) + (lang === 'bn' ? ' হা' : 'k') : num(n);
    return mny ? '৳' + s : s;
  }
  function add(e, k) {
    if (k == null || k === false) return;
    if (Array.isArray(k)) k.forEach(function (x) { add(e, x); });
    else if (k.nodeType) e.appendChild(k);
    else e.appendChild(document.createTextNode(String(k)));
  }
  function h(tag, a, kids) {
    var e = document.createElement(tag);
    if (a) for (var k in a) {
      var v = a[k]; if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    add(e, kids); return e;
  }
  function s(tag, a, kids) {
    var e = document.createElementNS(NS, tag);
    if (a) for (var k in a) e.setAttribute(k, a[k]);
    add(e, kids); return e;
  }
  function icon(name, size) {
    var e = h('span', { class: 'ic', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" focusable="false">' + (ICONS[name] || ICONS.file) + '</svg>' });
    if (size) { e.style.width = e.style.height = size + 'px'; } return e;
  }
  function ui(k) { return t(UI[k]); }
  function initials(en) { return String(en).split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  var toastT;
  function toast(msg) {
    el.toast.textContent = msg ? t(msg) : ui('demo'); el.toast.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { el.toast.classList.remove('on'); }, 2200);
  }
  function btn(a, cls, fn) { return h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: fn || function () { toast(a.toast); } }, t(a.label)); }

  /* ---------- cells ---------- */
  function pill(v) { return h('span', { class: 'pill ' + (v.tone || '') }, t(v.pill)); }
  function barNode(pct, tone) { return h('span', { class: 'pb' }, [h('span', { class: 'bar ' + (tone || ''), role: 'img', 'aria-label': num(pct) + '%' }, h('i', { style: 'width:' + Math.min(100, pct) + '%' })), h('span', null, num(pct) + '%')]); }
  function cell(td, v, col, row, drawer) {
    td.textContent = '';
    if (v == null || v === '') { td.appendChild(document.createTextNode('-')); return; }
    if (typeof v === 'number') { td.textContent = col && col.raw ? String(v) : num(v); return; }
    if (typeof v === 'string') { td.textContent = v; return; }
    if ('en' in v || 'bn' in v) { td.textContent = t(v); return; }
    if ('money' in v) { td.textContent = money(v.money); return; }
    if ('pill' in v) { td.appendChild(pill(v)); return; }
    if ('check' in v) { td.appendChild(v.check ? h('span', { style: 'color:var(--ok)', 'aria-label': 'Yes' }, icon('check', 18)) : h('span', { class: 'muted', 'aria-label': 'No' }, '-')); return; }
    if ('pct' in v) { td.appendChild(barNode(v.pct, v.tone)); return; }
    if ('av' in v) { td.appendChild(h('span', { class: 'nm' }, [h('span', { class: 'av', 'aria-hidden': 'true' }, initials(v.av.en)), t(v.av)])); return; }
    if ('mono' in v) { td.appendChild(h('code', null, v.mono)); return; }
    if ('act' in v) {
      if (drawer) { td.textContent = '-'; return; }
      v.act.forEach(function (a) {
        td.appendChild(h('button', { type: 'button', class: 'btn sm ' + (a.tone || ''), style: 'margin-right:4px', onclick: function (e) {
          e.stopPropagation();
          if (a.result) { row[col.key] = { pill: a.result, tone: a.rtone || 'ok' }; cell(td, row[col.key], col, row); applyAll(); } toast(a.toast || UI.demo);
        } }, t(a.label)));
      }); return;
    }
    td.textContent = JSON.stringify(v);
  }
  function cellNode(v, col) { var td = h('span'); cell(td, v, col || {}, {}, true); return td; }

  /* ---------- charts ---------- */
  function niceStep(v) {
    var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }
  function axes(svg, max, W, H, L, R, T, Bt, mny) {
    var step = niceStep(max / 4), top = Math.ceil(max / step) * step, n = Math.round(top / step), ih = H - T - Bt;
    for (var i = 0; i <= n; i++) {
      var y = T + ih - ih * i / n;
      svg.appendChild(s('line', { x1: L, x2: W - R, y1: y, y2: y, class: 'gl' }));
      svg.appendChild(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, compact(step * i, mny)));
    }
    return top;
  }
  function legend(names) {
    return names && names.length ? h('div', { class: 'legend' }, names.map(function (n, i) { return h('span', null, [h('i', { style: 'background:' + PAL[i % PAL.length] }), t(n)]); })) : null;
  }
  function barChart(b) {
    var W = 560, H = 240, L = 56, R = 10, T = 12, Bt = 32, iw = W - L - R, ih = H - T - Bt, d = b.data, k = 1, max = 1;
    d.forEach(function (x) { x._v = x.v || [x.value]; k = Math.max(k, x._v.length); x._v.forEach(function (n) { max = Math.max(max, n); }); });
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': t(b.title) }), top = axes(svg, max, W, H, L, R, T, Bt, b.money);
    var gw = iw / d.length, bw = Math.min(34, gw * 0.7 / k);
    d.forEach(function (x, i) {
      var gx = L + gw * i + (gw - bw * k) / 2;
      x._v.forEach(function (n, j) {
        var bh = ih * n / top;
        svg.appendChild(s('rect', { x: gx + bw * j, y: T + ih - bh, width: Math.max(1, bw - 2), height: bh, rx: 3, fill: PAL[j % PAL.length] },
          s('title', null, t(x.label) + ': ' + (b.money ? money(n) : num(n)))));
      });
      if (d.length <= 14 || i % 2 === 0) svg.appendChild(s('text', { x: L + gw * i + gw / 2, y: H - 12, 'text-anchor': 'middle' }, t(x.label)));
    });
    return h('div', { class: 'chart' }, [svg, legend(b.names)]);
  }
  function lineChart(b) {
    var W = 560, H = 240, L = 56, R = 16, T = 12, Bt = 32, iw = W - L - R, ih = H - T - Bt, max = 1, n = b.labels.length;
    b.series.forEach(function (se) { se.data.forEach(function (v) { max = Math.max(max, v); }); });
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': t(b.title) }), top = axes(svg, max, W, H, L, R, T, Bt, b.money);
    function X(i) { return L + (n === 1 ? iw / 2 : iw * i / (n - 1)); }
    function Y(v) { return T + ih - ih * v / top; }
    b.labels.forEach(function (lb, i) { if (n <= 12 || i % 2 === 0) svg.appendChild(s('text', { x: X(i), y: H - 12, 'text-anchor': 'middle' }, t(lb))); });
    b.series.forEach(function (se, j) {
      var pts = se.data.map(function (v, i) { return X(i) + ',' + Y(v); }), c = PAL[j % PAL.length];
      if (j === 0 && b.area !== false) svg.appendChild(s('polygon', { points: X(0) + ',' + (T + ih) + ' ' + pts.join(' ') + ' ' + X(n - 1) + ',' + (T + ih), fill: c, opacity: .14 }));
      svg.appendChild(s('polyline', { points: pts.join(' '), fill: 'none', stroke: c, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      se.data.forEach(function (v, i) { svg.appendChild(s('circle', { cx: X(i), cy: Y(v), r: 3.4, fill: c }, s('title', null, t(se.name) + ' - ' + t(b.labels[i]) + ': ' + (b.money ? money(v) : num(v))))); });
    });
    return h('div', { class: 'chart' }, [svg, legend(b.series.map(function (x) { return x.name; }))]);
  }
  function donutChart(b) {
    var tot = 0, C = 2 * Math.PI * 54, off = 0;
    b.data.forEach(function (x) { tot += x.value; });
    var svg = s('svg', { viewBox: '0 0 160 160', role: 'img', 'aria-label': t(b.title) });
    svg.appendChild(s('circle', { cx: 80, cy: 80, r: 54, fill: 'none', stroke: 'var(--mute-bg)', 'stroke-width': 24 }));
    b.data.forEach(function (x, i) {
      var len = C * x.value / tot;
      svg.appendChild(s('circle', { cx: 80, cy: 80, r: 54, fill: 'none', stroke: PAL[i % PAL.length], 'stroke-width': 24, 'stroke-dasharray': len + ' ' + (C - len), 'stroke-dashoffset': -off, transform: 'rotate(-90 80 80)' }, s('title', null, t(x.label) + ': ' + num(x.value))));
      off += len;
    });
    svg.appendChild(s('text', { x: 80, y: 82, 'text-anchor': 'middle', class: 'big' }, num(b.total != null ? b.total : tot)));
    svg.appendChild(s('text', { x: 80, y: 100, 'text-anchor': 'middle' }, b.center ? t(b.center) : ''));
    return h('div', { class: 'donut chart' }, [svg, h('ul', null, b.data.map(function (x, i) {
      return h('li', null, [h('i', { style: 'background:' + PAL[i % PAL.length] }), h('span', null, t(x.label)), h('b', null, b.money ? money(x.value) : num(x.value))]);
    }))]);
  }
  function qr(seed, size, n) {
    n = n || 21; var r = seed * 9301 + 49297, cells = '';
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    function finder(x, y) { return (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7); }
    function inFinder(x, y) {
      var fx = x < 7 ? x : x >= n - 7 ? x - (n - 7) : -1, fy = y < 7 ? y : y >= n - 7 ? y - (n - 7) : -1;
      return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
    }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var on = finder(x, y) ? inFinder(x, y) : rnd() > 0.52;
      if (on) cells += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>';
    }
    return h('span', { html: '<svg viewBox="0 0 ' + n + ' ' + n + '" width="' + size + '" height="' + size + '" role="img" aria-label="QR code sample" shape-rendering="crispEdges" fill="#111"><rect width="' + n + '" height="' + n + '" fill="#fff"/>' + cells + '</svg>' });
  }

  /* ---------- blocks ---------- */
  function card(b, kids, cls) {
    var head = null;
    if (b.title || b.actions) head = h('div', { class: 'ch' }, [b.title ? h('h3', null, t(b.title)) : h('span', { style: 'flex:1' }), (b.actions || []).map(function (a) { return btn(a, a.tone || ''); })]);
    return h('section', { class: 'card s' + (b.span || 12) + (cls ? ' ' + cls : '') }, [head, kids]);
  }
  var BLOCKS = {
    kpis: function (b) {
      return h('div', { class: 's' + (b.span || 12) }, h('div', { class: 'kpis' }, b.items.map(function (k) {
        var v = typeof k.value === 'number' ? num(k.value) : (k.value && k.value.money != null) ? money(k.value.money) : t(k.value);
        return h('div', { class: 'card kpi' }, [h('span', { class: 'chip ' + (k.tone || '') }, icon(k.icon || 'chart')),
          h('div', null, [h('small', null, t(k.label)), h('b', null, v), k.delta ? h('em', { class: k.trend || '' }, t(k.delta)) : null])]);
      })));
    },
    bar: function (b) { return card(b, barChart(b)); },
    line: function (b) { return card(b, lineChart(b)); },
    donut: function (b) { return card(b, donutChart(b)); },
    progress: function (b) {
      return card(b, h('div', { class: 'prog' }, b.items.map(function (x) {
        var pct = Math.round(100 * x.value / (x.max || 100));
        return h('div', { class: 'row' }, [h('span', null, t(x.label)), h('span', { class: 'bar ' + (x.tone || ''), role: 'img', 'aria-label': num(pct) + '%' }, h('i', { style: 'width:' + pct + '%' })), h('span', { class: 'sm muted' }, x.right ? t(x.right) : num(pct) + '%')]);
      })));
    },
    table: function (b) {
      var q = '', trs = [], tbody = h('tbody'), count = h('span'), empty = h('p', { class: 'muted sm', style: 'padding:8px', hidden: true }, ui('none'));
      var fl = b.filter === false ? null : h('input', { class: 'flt', type: 'search', placeholder: ui('filter'), 'aria-label': ui('filter'), oninput: function (e) { q = e.target.value.toLowerCase(); apply(); } });
      b.rows.forEach(function (row) {
        var tr = h('tr', { class: b.detail ? 'click' : null, tabindex: b.detail ? 0 : null });
        b.cols.forEach(function (c) { var td = h('td', { class: c.num ? 'r' : null }); cell(td, row[c.key], c, row); tr.appendChild(td); });
        if (b.detail) {
          var open = function (e) { if (e.target.closest && e.target.closest('button')) return; openDrawer(b, row, tr); };
          tr.addEventListener('click', open);
          tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
        }
        trs.push(tr); tbody.appendChild(tr);
      });
      function apply() {
        var g = state.q.toLowerCase(), n = 0;
        trs.forEach(function (tr) { var x = tr.textContent.toLowerCase(), ok = (!q || x.indexOf(q) > -1) && (!g || x.indexOf(g) > -1); tr.hidden = !ok; if (ok) n++; });
        count.textContent = ui('showing') + ' ' + num(n) + ' ' + ui('of') + ' ' + num(trs.length); empty.hidden = n > 0;
      }
      state.filters.push(apply); apply();
      var nb = Object.assign({}, b, { actions: null, title: null });
      var c = card(nb, null, 'tablecard');
      var head = h('div', { class: 'ch' }, [b.title ? h('h3', null, t(b.title)) : h('span', { style: 'flex:1' }), fl, (b.actions || []).map(function (a) { return btn(a, a.tone || ''); })]);
      c.appendChild(head);
      c.appendChild(h('div', { class: 'tw' }, h('table', { class: 'dt' }, [h('thead', null, h('tr', null, b.cols.map(function (cc) { return h('th', { scope: 'col', class: cc.num ? 'r' : null }, t(cc.label)); }))), tbody])));
      c.appendChild(empty); c.appendChild(h('div', { class: 'tf' }, count));
      return c;
    },
    list: function (b) {
      return card(b, h('ul', { class: 'list' }, b.items.map(function (x) {
        return h('li', null, [x.icon ? h('span', { class: 'chip ' + (x.tone || '') }, icon(x.icon, 18)) : x.av ? h('span', { class: 'av', 'aria-hidden': 'true' }, initials(x.av.en)) : null,
          h('div', { class: 'lt' }, [h('b', null, t(x.title)), x.sub ? h('small', null, t(x.sub)) : null]), x.right != null ? cellNode(x.right) : null]);
      })));
    },
    timeline: function (b) {
      return card(b, h('ol', { class: 'tl' }, b.items.map(function (x) { return h('li', { class: x.state || 'todo' }, [h('b', null, t(x.title)), x.sub ? h('small', null, t(x.sub)) : null]); })));
    },
    chain: function (b) {
      return card(b, h('div', { class: 'chain' }, b.steps.map(function (x) {
        return h('div', { class: 'st ' + (x.state || '') }, [h('span', { class: 'lb' }, t(x.label)), h('b', null, typeof x.count === 'number' ? num(x.count) : t(x.count)), x.sub ? h('small', null, t(x.sub)) : null]);
      })));
    },
    kanban: function (b) {
      var host = h('div', { class: 'kan' });
      function draw() {
        host.textContent = '';
        b.columns.forEach(function (col, ci) {
          host.appendChild(h('div', { class: 'kc' }, [h('h4', null, [t(col.title), h('span', { class: 'pill ' + (col.tone || '') }, num(col.cards.length))]),
            col.cards.map(function (cd, i) {
              return h('div', { class: 'kcard' }, [h('b', null, t(cd.title)), cd.sub ? h('small', null, t(cd.sub)) : null,
                h('div', { class: 'ft' }, [cd.tag ? cellNode(cd.tag) : h('span'), b.advance && ci < b.columns.length - 1 ? h('button', { type: 'button', class: 'btn sm', 'aria-label': ui('next') + ': ' + t(cd.title), title: ui('next'), onclick: function () { col.cards.splice(i, 1); b.columns[ci + 1].cards.push(cd); draw(); } }, icon('right', 16)) : null])]);
            })]));
        });
      }
      draw(); return card(b, host);
    },
    heat: function (b) {
      var max = b.max || Math.max.apply(null, [].concat.apply([], b.data)) || 1, g = h('div', { class: 'heat', style: 'grid-template-columns:auto repeat(' + b.cols.length + ',minmax(28px,1fr))' });
      g.appendChild(h('div', { class: 'h' }));
      b.cols.forEach(function (c) { g.appendChild(h('div', { class: 'h' }, t(c))); });
      b.rows.forEach(function (r, i) {
        g.appendChild(h('div', { class: 'rl' }, t(r)));
        b.data[i].forEach(function (v) { g.appendChild(h('div', { style: 'background:rgba(34,160,90,' + (0.08 + 0.55 * v / max).toFixed(2) + ');color:var(--text)' }, num(v))); });
      });
      return card(b, g);
    },
    calendar: function (b) {
      var g = h('div', { class: 'cal' }), i, d;
      UI.wd.forEach(function (w) { g.appendChild(h('div', { class: 'wd' }, t(w))); });
      for (i = 0; i < b.start; i++) g.appendChild(h('div', { class: 'd off' }));
      for (d = 1; d <= b.days; d++) {
        g.appendChild(h('div', { class: 'd' + (d === b.today ? ' today' : '') }, [h('span', null, num(d)), (b.events && b.events[d] || []).map(function (e) { return h('span', { class: 'cal-ev ' + (e.tone || ''), title: t(e.t) }, t(e.t)); })]));
      }
      return card(Object.assign({}, b, { title: b.title || b.month }), g);
    },
    form: function (b) {
      var f = h('div', { class: 'form' });
      b.fields.forEach(function (x, i) {
        var id = 'f' + Math.random().toString(36).slice(2, 7), inp;
        if (x.type === 'toggle') {
          var on = !!x.value, sw = h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-checked': String(on), 'aria-label': t(x.label), onclick: function () { on = !on; sw.setAttribute('aria-checked', String(on)); } });
          f.appendChild(h('div', { class: 'fld full' }, h('div', { class: 'swr' }, [sw, h('div', null, [h('span', { class: 'lbl', style: 'color:var(--text);font-size:14px' }, t(x.label)), x.hint ? h('small', { style: 'display:block' }, t(x.hint)) : null])]))); return;
        }
        if (x.type === 'select') inp = h('select', { id: id }, (x.options || []).map(function (o) { return h('option', { selected: t(o) === t(x.value) }, t(o)); }));
        else if (x.type === 'textarea') { inp = h('textarea', { id: id, placeholder: x.ph ? t(x.ph) : null }); inp.value = t(x.value || ''); }
        else { inp = h('input', { id: id, type: x.type || 'text', placeholder: x.ph ? t(x.ph) : null }); if (x.value != null) inp.value = typeof x.value === 'number' ? num(x.value) : (x.type === 'date' ? x.value : t(x.value)); }
        f.appendChild(h('div', { class: 'fld' + (x.full || x.type === 'textarea' ? ' full' : '') }, [h('label', { for: id }, t(x.label)), inp, x.hint ? h('small', null, t(x.hint)) : null]));
      });
      return card(b, [f, b.submit ? h('div', { class: 'fa' }, [h('button', { type: 'button', class: 'btn p', onclick: function () { toast(); } }, t(b.submit))]) : null]);
    },
    custom: function (b) {
      var c = card(b, null); var host = h('div'); c.appendChild(host);
      b.render(host, KIT); return c;
    }
  };

  /* ---------- drawer ---------- */
  function openDrawer(b, row, tr) {
    var c0 = b.cols[0], dl = h('dl');
    b.cols.forEach(function (c, i) { if (i === 0) return; dl.appendChild(h('dt', null, t(c.label))); dl.appendChild(h('dd', null, cellNode(row[c.key], c))); });
    if (row.note) { dl.appendChild(h('dt', null, ui('details'))); dl.appendChild(h('dd', null, t(row.note))); }
    var tt = cellNode(row[c0.key], c0);
    el.drawer.textContent = '';
    el.drawer.appendChild(h('div', { class: 'ch' }, [h('h3', { id: 'dr-t' }, tt.textContent), h('button', { type: 'button', class: 'btn sm', 'aria-label': ui('close'), onclick: closeDrawer }, icon('x', 16))]));
    el.drawer.appendChild(dl);
    el.drawer.classList.add('open'); el.drawer.removeAttribute('aria-hidden'); el.drawer._ret = tr;
    el.drawer.querySelector('button').focus();
  }
  function closeDrawer() { el.drawer.classList.remove('open'); el.drawer.setAttribute('aria-hidden', 'true'); if (el.drawer._ret && el.drawer._ret.focus) el.drawer._ret.focus(); }
  function applyAll() { state.filters.forEach(function (f) { f(); }); }

  /* ---------- shell ---------- */
  function build() {
    var app = document.getElementById('app'); app.textContent = '';
    el.banner = h('div', { class: 'banner', role: 'note' });
    el.nav = h('nav', { class: 'nav' });
    el.brand = h('div', { class: 'brand' });
    el.side = h('aside', { class: 'side', id: 'side' }, [el.brand, el.nav, h('div', { class: 'side-foot' })]);
    el.scrim = h('div', { class: 'scrim', onclick: toggleMenu });
    el.hamb = h('button', { type: 'button', class: 'hamb', 'aria-controls': 'side', 'aria-expanded': 'false', onclick: toggleMenu }, icon('menu'));
    el.title = h('h1');
    el.q = h('input', { type: 'search', oninput: function (e) { state.q = e.target.value; applyAll(); } });
    el.langBtns = ['en', 'bn'].map(function (l) { return h('button', { type: 'button', lang: l, onclick: function () { setLang(l); } }, l === 'en' ? 'EN' : 'বাং'); });
    el.seg = h('div', { class: 'seg', role: 'group' }, el.langBtns);
    el.bell = h('button', { type: 'button', class: 'ibtn', onclick: function () { toast(); } }, [icon('bell', 18), h('span', { class: 'dot' })]);
    el.user = h('button', { type: 'button', class: 'user', onclick: function () { toast(); } });
    el.top = h('header', { class: 'top' }, [el.hamb, el.title, h('div', { class: 'search' }, [icon('search'), el.q]), el.seg, el.bell, el.user]);
    el.content = h('div', { class: 'content', id: 'content', tabindex: '-1' });
    el.main = h('main', { class: 'main' }, [el.top, el.content]);
    el.drawer = h('aside', { class: 'drawer', role: 'dialog', 'aria-labelledby': 'dr-t', 'aria-hidden': 'true' });
    el.toast = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
    [el.banner, el.side, el.scrim, el.main, el.drawer, el.toast].forEach(function (n) { app.appendChild(n); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDrawer(); if (el.side.classList.contains('open')) toggleMenu(); } });
  }
  function toggleMenu() {
    var o = el.side.classList.toggle('open'); el.scrim.classList.toggle('on', o); el.hamb.setAttribute('aria-expanded', String(o));
  }
  function setLang(l) {
    lang = l; try { localStorage.setItem('demo-lang', l); } catch (e) { }
    document.documentElement.lang = l === 'bn' ? 'bn' : 'en'; chrome(); screen();
  }
  function cur() {
    var id = (location.hash || '').slice(1);
    return cfg.screens.filter(function (x) { return x.id === id; })[0] || cfg.screens[0];
  }
  function chrome() {
    var sc = cur();
    el.banner.textContent = ui('banner');
    el.brand.textContent = '';
    el.brand.appendChild(h('span', { class: 'logo' }, icon(cfg.icon || 'dashboard', 22)));
    el.brand.appendChild(h('div', null, [h('b', null, t(cfg.brand)), h('small', null, t(cfg.org))]));
    el.side.querySelector('.side-foot').textContent = ui('foot');
    el.nav.setAttribute('aria-label', ui('nav')); el.nav.textContent = '';
    cfg.screens.forEach(function (x) {
      var a = h('a', { href: '#' + x.id, onclick: function () { if (el.side.classList.contains('open')) toggleMenu(); } }, [icon(x.icon), h('span', null, t(x.title))]);
      if (x === sc) a.setAttribute('aria-current', 'page'); el.nav.appendChild(a);
    });
    el.title.textContent = t(sc.title); document.title = t(sc.title) + ' - ' + t(cfg.brand);
    el.q.placeholder = ui('search'); el.q.setAttribute('aria-label', ui('search'));
    el.hamb.setAttribute('aria-label', ui('menu')); el.seg.setAttribute('aria-label', ui('lang'));
    el.langBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.lang === lang)); });
    el.bell.setAttribute('aria-label', ui('notif'));
    el.user.textContent = ''; el.user.setAttribute('aria-label', t(cfg.user.name));
    el.user.appendChild(h('span', { class: 'av' }, initials(cfg.user.name.en)));
    el.user.appendChild(h('span', { class: 'who' }, [h('b', null, t(cfg.user.name)), h('small', null, t(cfg.user.role))]));
    el.drawer.querySelector && closeDrawer();
  }
  function screen() {
    var sc = cur(); state.filters = []; el.content.textContent = '';
    var hd = h('div', { class: 'sh' }, [h('div', null, [h('h2', null, t(sc.title)), sc.desc ? h('p', null, t(sc.desc)) : null]), (sc.actions || []).map(function (a, i) { return btn(a, i ? '' : 'p'); })]);
    var g = h('div', { class: 'grid' });
    sc.blocks.forEach(function (b) {
      var n = BLOCKS[b.type](b); g.appendChild(n);
    });
    el.content.appendChild(hd); el.content.appendChild(g);
  }
  function route(reset) {
    if (reset) { state.q = ''; el.q.value = ''; window.scrollTo(0, 0); }
    chrome(); screen();
  }
  function boot() {
    cfg = window.DEMO; if (!cfg) return;
    try { var sl = localStorage.getItem('demo-lang'); if (sl === 'bn' || sl === 'en') lang = sl; } catch (e) { }
    var m = /[?&]lang=(en|bn)/.exec(location.search); if (m) lang = m[1];
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    build(); route(false);
    window.addEventListener('hashchange', function () { route(true); });
  }
  var KIT = {
    B: B, t: t, h: h, s: s, num: num, money: money, icon: icon, qr: qr, toast: toast, add: add, PAL: PAL,
    lang: function () { return lang; }, ui: ui, cell: cellNode, barChart: barChart, lineChart: lineChart, donutChart: donutChart, openDrawer: openDrawer,
    P: function (en, bn, tone) { return { pill: B(en, bn), tone: tone || 'mute' }; },
    M: function (n) { return { money: n }; }, AV: function (en, bn) { return { av: B(en, bn) }; },
    OK: function (v) { return { check: !!v }; }, PCT: function (n, tone) { return { pct: n, tone: tone }; },
    ACT: function (list) { return { act: list }; },
    N: function (i) { var n = NAMES[i % NAMES.length]; return B(n[0], n[1]); }, D: function (i) { return DEPTS[i % DEPTS.length]; },
    NA: function (i) { var n = NAMES[i % NAMES.length]; return { av: B(n[0], n[1]) }; }
  };
  window.DemoKit = KIT;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
