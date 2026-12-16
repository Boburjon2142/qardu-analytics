// Statistika paneli interfeysi: kutubxonasiz, sahifalar shu faylda.
import { DICT, KEEP_WORDS, CYR_WORDS } from './i18n.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* xotira yopiq */ } },
};
const S = { cfg: null, user: null, boards: [], lang: store.get('lang') || 'lat', menuOpen: false, renderId: 0 };
const app = document.getElementById('app');
/* Panel domen ichidagi yo'lda (masalan /panel) ishlashi mumkin: server <meta name="app-base"> beradi.
   Bo'sh bo'lsa hamma yo'l avvalgidek ildizdan boshlanadi. */
const BASE = (document.querySelector('meta[name="app-base"]')?.content || '').replace(/\/+$/, '');
const PORTAL = document.querySelector('meta[name="portal-url"]')?.content || '';
const withBase = (u) => (BASE && typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') && u !== BASE && !u.startsWith(`${BASE}/`) ? BASE + u : u);
const appPath = () => {
  let p = location.pathname;
  if (BASE && (p === BASE || p.startsWith(`${BASE}/`))) p = p.slice(BASE.length);
  return p.replace(/\/+$/, '') || '/';
};

/* ---------- DOM ---------- */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  fill(el, attrs, kids);
  return el;
}
function fill(el, attrs, kids) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : (k === 'href' || k === 'src') ? withBase(v) : v);
  }
  kids.flat(Infinity).forEach((x) => { if (x != null && x !== false) el.append(x.nodeType ? x : String(x)); });
}
function svg(tag, attrs, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  fill(el, attrs, kids);
  return el;
}
const ICONS = {
  cap: 'M2 9l10-5 10 5-10 5zM6 11.5V16c2 2 10 2 12 0v-4.5M22 9v5',
  users: 'M16 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM22 20v-1a4 4 0 00-3-3.8M16 4.2a3.5 3.5 0 010 6.6',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  brief: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18',
  building: 'M5 21V4h14v17M3 21h18M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-4h4v4',
  map: 'M12 21s7-6.1 7-11.5A7 7 0 005 9.500C5 14.900 12 21 12 21zM12 12a2.500 2.500 0 100-5 2.500 2.500 0 000 5z',
  home: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  flask: 'M9 3h6M10 3v6L5 19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1l-5-10V3M7.5 14h9',
  board: 'M3 4h18v12H3zM8 20h8M12 16v4',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  moon: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  down: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 20a7 7 0 0114 0',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  coin: 'M12 21a9 9 0 100-18 9 9 0 000 18zM15 9c-1-1.500-6-1.500-6 .8s6 2 6 4.400-5 2.300-6 .8M12 6v12',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
  check: 'M5 12l5 5 9-10',
  link: 'M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1',
  org: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  chev: 'M6 9l6 6 6-6',
  sliders: 'M3 6h8M15 6h6M3 12h4M11 12h10M3 18h10M17 18h4M13 4v4M9 10v4M15 16v4',
  chevL: 'M15 6l-6 6 6 6',
  chevR: 'M9 6l6 6-6 6',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  flow: 'M3 8h5v5H3zM16 11h5v5h-5zM8 10.500h3.500v3h4.500',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  grid: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4z',
  aurora: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 16l.800 2.200L22 19l-2.200.800L19 22l-.800-2.200L16 19l2.200-.800z',
};
const icon = (n) => svg('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: ICONS[n] }));

/* ---------- Format ---------- */
function fmt(n, digits = 0) {
  if (n == null) return '—';
  const fixed = Number(n).toFixed(digits && !Number.isInteger(Number(n)) ? digits : 0);
  const [a, b] = fixed.split('.');
  const dec = b ? b.replace(/0+$/, '') : '';
  return a.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (dec ? `,${dec}` : '');
}
const pct = (a, b) => (b ? (a / b) * 100 : 0);
const nf = (n) => (fmt(n, 1).includes(',') ? fmt(n, 1) : `${fmt(n, 1)},0`);
const fp = (a, b) => `${nf(pct(a, b))}%`;
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
function today() {
  const d = new Date();
  if (S.lang === 'ru' || S.lang === 'en') return d.toLocaleDateString(S.lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${d.getDate()}-${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
}

/* ---------- Tillar: lotin manba matni -> kirill, rus, ingliz ---------- */
const KEEP = new Set(KEEP_WORDS);
const CY = { a: 'а', b: 'б', c: 'с', d: 'д', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'й', z: 'з' };
const DI = { sh: 'ш', ch: 'ч', yo: 'ё', yu: 'ю', ya: 'я', ye: 'е' };
function word(raw) {
  const w = raw.replace(/[’ʻʼ`]/g, "'");
  if (KEEP.has(w)) return raw;
  if (CYR_WORDS[w]) return CYR_WORDS[w];
  const allUp = w.length > 1 && w === w.toUpperCase();
  let out = '';
  for (let i = 0; i < w.length;) {
    const two = w.slice(i, i + 2).toLowerCase();
    let c; let step = 1;
    if (two === "o'") { c = 'ў'; step = 2; }
    else if (two === "g'") { c = 'ғ'; step = 2; }
    else if (DI[two] && w.slice(i + 1, i + 3).toLowerCase() !== "o'") { c = DI[two]; step = 2; }
    else {
      const l = w[i].toLowerCase();
      if (l === 'e') c = i === 0 ? 'э' : 'е';
      else if (l === "'") c = 'ъ';
      else c = CY[l] ?? w[i];
    }
    out += w[i] !== w[i].toLowerCase() ? c.toUpperCase() : c;
    i += step;
  }
  out = out.replace(/акулт/g, 'акульт').replace(/ксия/g, 'кция').replace(/нсия/g, 'нция').replace(/тси(?=[оя])/g, 'ци');
  return allUp ? out.toUpperCase() : out;
}
const cyr = (s) => s.replace(/[A-Za-z]+(?:\.[a-z]+)+|[A-Za-z][A-Za-z'’ʻʼ`]*/g, (m) => (m.includes('.') ? m : word(m)));
const PATTERNS = Object.keys(DICT).filter((k) => k.includes('{}')).sort((a, b) => b.length - a.length).map((k) => [
  new RegExp(`^${k.split('{}').map((p) => p.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('(.+?)')}$`), k]);

function lookup(core, idx) {
  if (/^[A-Z][a-z]*\.[a-z.]+$/.test(core)) return core;
  if (DICT[core]) return DICT[core][idx];
  for (const [re, key] of PATTERNS) {
    const m = core.match(re);
    if (m) { let i = 1; return DICT[key][idx].replace(/\{\}/g, () => lookup(m[i++], idx)); }
  }
  for (const sep of [' · ', ': ', ' — ', ' / ', ' → ']) {
    if (core.includes(sep)) return core.split(sep).map((x) => lookup(x, idx)).join(sep);
  }
  return core;
}
function foreign(text, idx) {
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m[2]) return text;
  const out = lookup(m[2], idx);
  return m[1] + (idx === 1 ? out.replace(/(\d),(\d)/g, '$1.$2') : out) + m[3];
}
function tr(s) {
  const t = String(s); const k = t.trim();
  const draft = S.customDraft?.[k]?.[S.lang];
  if (draft != null) return draft;
  const c = S.custom?.[k];
  if (c?.[S.lang] != null && !c._a?.includes(S.lang)) return c[S.lang];
  if (S.lang === 'cyr') return cyr(t);
  if (S.lang === 'lat') return t;
  if (c?.[S.lang] != null && !DICT[k] && !PATTERNS.some(([re]) => re.test(k))) return t.replace(k, c[S.lang]);
  return foreign(t, S.lang === 'ru' ? 0 : 1);
}
/* Tarjimalar: {_on: Google tarjima yoqilganmi, items: {manba: {ru, en, cyr, _a: [avtomatik tillar]}}} */
async function loadI18n() {
  const r = await api('/api/i18n');
  S.custom = r.items || {}; S.trOn = !!r._on;
}
const ATTRS = ['placeholder', 'title', 'aria-label', 'data-tip', 'alt'];
function translate(root) {
  if (S.lang === 'lat') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.parentElement.closest('[contenteditable], .leaflet-control-attribution')) n.nodeValue = tr(n.nodeValue);
  }
  root.querySelectorAll?.('[placeholder],[title],[aria-label],[data-tip],[alt]').forEach((el) => {
    ATTRS.forEach((a) => { if (el.hasAttribute(a)) el.setAttribute(a, tr(el.getAttribute(a))); });
  });
}
const logoSrc = (white) => `/img/logo/${S.lang}-${white ? 'white' : 'ink'}.${S.lang === 'cyr' ? 'png' : 'svg'}`;
// Yuqori panel (topbar) har doim to'q ko'k, shuning uchun logotip doim oq variantda.
const siteLogo = (cls) => h('img', { class: cls, src: logoSrc(true), alt: S.cfg.org_name });

/* ---------- API ---------- */
async function api(path, method = 'GET', body) {
  const res = await fetch(withBase(path), {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/api/login') { S.user = null; go('/login'); throw new Error(data.error || 'Tizimga kiring'); }
  if (!res.ok) throw Object.assign(new Error(data.error || 'Xatolik yuz berdi'), { data });
  return data;
}
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, tr(msg));
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
}
function go(path) { history.pushState(null, '', withBase(path)); route(); }
/* Uch rejim: kunduzgi (light), QarDU (qardu: kunduzgi asosda universitet ranglari) va tungi (aurora).
   QarDU rejimi data-theme="light" ustiga data-skin="qardu" qo'yadi: kunduzgi rejimning barcha qoidalari unda ham ishlaydi. */
const THEMES = [
  { id: 'qardu', l: 'QarshiDU rejimi', ic: () => qarduMark() },
  { id: 'light', l: 'Kunduzgi rejim', ic: () => modeIcon('cap', 'ti-day') },
  { id: 'aurora', l: 'Tungi rejim', ic: () => modeIcon('moon', 'ti-night') },
];
function modeIcon(name, cls) { const el = icon(name); el.classList.add(cls); return el; }
function themeMode() { return document.documentElement.dataset.skin === 'qardu' ? 'qardu' : document.documentElement.dataset.theme; }
function setTheme(t) {
  const root = document.documentElement;
  root.dataset.theme = t === 'qardu' ? 'light' : t;
  if (t === 'qardu') root.dataset.skin = 'qardu'; else delete root.dataset.skin;
  store.set('theme', t);
}
// Eski "dark" tanlovi tungi rejimga o'tadi.
const savedTheme = store.get('theme');
setTheme(savedTheme === 'dark' ? 'aurora' : THEMES.some((x) => x.id === savedTheme) ? savedTheme : (matchMedia('(prefers-color-scheme: dark)').matches ? 'aurora' : 'light'));
const LANG_TAG = { lat: 'uz', cyr: 'uz-Cyrl', ru: 'ru', en: 'en' };
function setLang(l) { S.lang = l; store.set('lang', l); document.documentElement.lang = LANG_TAG[l]; route(); }

/* ---------- Charts ---------- */
const COLORS = ['--s1', '--s2', '--s3', '--s4', '--s5', '--s6', '--s7', '--s8'].map((c) => `var(${c})`);
function donut(segs, top, bottom) {
  const total = segs.reduce((a, s) => a + (s.value || 0), 0) || 1;
  const R = 42; const C = 2 * Math.PI * R; const gap = segs.filter((s) => s.value).length > 1 ? 1.6 : 0;
  let off = 0;
  const arcs = segs.map((s, i) => {
    const len = ((s.value || 0) / total) * C;
    const arc = svg('circle', {
      cx: 50, cy: 50, r: R, stroke: s.color || COLORS[i],
      'stroke-dasharray': `${Math.max(len - gap, 0)} ${C}`, 'stroke-dashoffset': -off,
      'data-tip': `${s.label}: ${fmt(s.value)}`,
    });
    off += len;
    return arc;
  });
  return h('div', { class: 'donut' }, svg('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': `${top} ${bottom}` }, arcs),
    h('div', { class: 'c' }, h('b', {}, top), h('small', {}, bottom)));
}
function legend(segs, total) {
  return h('div', { class: 'legend' }, segs.map((s, i) => h('div', {},
    h('i', { style: `background:${COLORS[i]}` }), h('span', {}, s.label), h('b', {}, fmt(s.value)),
    h('em', {}, total ? fp(s.value || 0, total) : ''))));
}
function stackBar(segs) {
  const total = segs.reduce((a, s) => a + (s.value || 0), 0) || 1;
  return [h('div', { class: 'stack-bar' }, segs.map((s, i) => h('i', {
    style: `flex:${(s.value || 0) / total} 0 0;background:${COLORS[i]}`, 'data-tip': `${s.label}: ${fmt(s.value)}`,
  }))),
  h('div', { class: 'mini-legend' }, segs.map((s, i) => h('span', {}, h('i', { style: `background:${COLORS[i]}` }), s.label, ' ', h('b', {}, fmt(s.value)))))];
}
function hbars(items) {
  const max = Math.max(...items.map((x) => x.value || 0), 1);
  return h('div', { class: 'hbars' }, items.map((x) => h('div', { class: 'hbar' },
    h('div', { class: 't' }, h('span', {}, x.label, x.note ? h('small', {}, x.note) : null), h('b', {}, fmt(x.value))),
    h('div', { class: 'track' }, h('i', { style: `width:${pct(x.value || 0, max)}%`, 'data-tip': `${x.label}: ${fmt(x.value)}` })))));
}
function vbars(items) {
  const max = Math.max(...items.map((x) => x.value || 0), 1);
  return h('div', { class: 'vbars' }, items.map((x) => h('div', {},
    h('b', {}, fmt(x.value)), h('i', { style: `height:${pct(x.value || 0, max) * 0.62}%`, 'data-tip': `${x.label}: ${fmt(x.value)}` }),
    h('span', { class: 'vlabel' }, x.label))));
}
function compareBars(items, names) {
  const max = Math.max(...items.flatMap((x) => [x.a || 0, x.b || 0]), 1);
  return [h('div', { class: 'mini-legend' }, names.map((n, i) => h('span', {}, h('i', { style: `background:${COLORS[i]}` }), n))),
    h('div', { class: 'hbars' }, items.map((x) => h('div', { class: 'hbar' },
      h('div', { class: 't' }, h('span', {}, x.label), h('b', {}, `${fmt(x.a)} / ${fmt(x.b)}`)),
      h('div', { class: 'track dbl' },
        h('i', { style: `width:${pct(x.a || 0, max)}%;background:${COLORS[0]}`, 'data-tip': `${names[0]}: ${fmt(x.a)}` }),
        h('i', { style: `width:${pct(x.b || 0, max)}%;background:${COLORS[1]}`, 'data-tip': `${names[1]}: ${fmt(x.b)}` })))))];
}

/* ---------- Shared parts ---------- */
const srcTag = (s) => h('span', { class: `src ${s === 'h' ? 'hemis' : s === 'o' ? 'open' : ''}` }, s === 'h' ? 'HEMIS' : s === 'o' ? 'OpenAlex' : "Qo'lda");
const srcCode = (source) => (source === 'hemis' ? 'h' : source === 'open' ? 'o' : 'm');
const demoPill = () => (S.cfg.demo ? h('span', { class: 'pill' }, "Namunaviy ma'lumotlar")
  : h('span', { class: 'pill live' }, S.values?._updated ? `Yangilangan · ${S.values._updated}` : '2026'));
/* Foydalanuvchi rasmi yoki ismining bosh harflari. */
const initials = (name) => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const avatar = (u, cls = 'ava') => (u?.photo ? h('img', { class: `${cls} photo`, src: u.photo, alt: u.full_name }) : h('span', { class: cls }, initials(u?.full_name)));
function panel(title, ic, src, ...body) {
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('div', { class: 'badge-i sm' }, icon(ic)), h('div', { class: 'grow' }, h('h3', {}, title)), src ? srcTag(src) : null), body);
}
function kpi(title, ic, src, value, unit, segs, note) {
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('div', { class: 'badge-i sm' }, icon(ic)), h('div', { class: 'grow' }, h('h3', {}, title)), src ? srcTag(src) : null),
    h('div', { class: 'big md' }, value, unit ? h('span', {}, unit) : null),
    note ? h('p', { class: 'note' }, note) : null, segs ? stackBar(segs) : null);
}
function homeCard(href, ic, title, sub, big, unit, ...body) {
  return h('a', { class: 'card', href, 'data-link': true },
    h('div', { class: 'card-head' }, h('div', { class: 'badge-i' }, icon(ic)), h('div', { class: 'grow' }, h('h3', {}, title), h('small', {}, sub)), h('span', { class: 'go' }, icon('arrow'))),
    h('div', { class: 'big' }, big, unit ? h('span', {}, unit) : null), body);
}
const foot = (items) => h('div', { class: 'foot-stats' }, items.map(([l, v]) => h('div', {}, h('small', {}, l), h('b', {}, v))));
function sectionHead(title, sub, ic, crumbHref = '/', crumbLabel = 'Bosh sahifa') {
  return [
    h('nav', { class: 'crumbs' }, h('a', { href: crumbHref, 'data-link': true }, icon('back'), crumbLabel), '/', h('b', {}, title)),
    h('header', { class: 'hero' }, h('div', { class: 'sec-hero' }, h('div', { class: 'ic' }, icon(ic)),
      h('div', { class: 'grow' }, h('h1', {}, title), h('p', {}, sub)), demoPill())),
  ];
}

/* ---------- Pages ---------- */
const when = (v, keys, fn) => (keys.some((k) => v[k] != null) ? fn() : null);
function pending(v, items, dirId) {
  const left = items.filter(([, keys]) => keys.every((k) => v[k] == null)).map(([l]) => l);
  if (!left.length) return null;
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('div', { class: 'badge-i sm' }, icon('info')),
      h('div', { class: 'grow' }, h('h3', {}, 'Kiritilmagan qiymatlar'), h('small', {}, "Bu ko'rsatkichlar hali kiritilmagan")),
      h('a', { class: 'btn', href: `/indicators/${dirId}`, 'data-link': true }, icon('edit'), "To'ldirish")),
    h('div', { class: 'plain-chips' }, left.map((l) => h('span', {}, l))));
}
const statGrid = (items) => h('div', { class: 'kv' }, items.map(([l, n]) => h('div', {}, h('span', {}, l), h('b', {}, n))));

async function viewHome() {
  const v = await api('/api/values'); S.values = v;
  const reminder = await reminderBanner().catch(() => null);
  const prog = [{ label: 'Bakalavriat', value: v['programs.total'] }, { label: 'Magistratura', value: v['programs.master'] }, { label: 'Doktorantura', value: v['programs.doc'] }];
  const progSum = prog.reduce((a, s) => a + (s.value || 0), 0);
  const emp = [{ label: 'Bandlar', value: v['emp.employed'] }, { label: 'Sariq toifa', value: v['emp.yellow'] }, { label: "Band bo'lmaganlar", value: v['emp.none'] }];
  return h('div', { class: 'stack home' },
    h('header', { class: 'hero' }, h('div', { class: 'hero-top' }, h('span', {}, today()), demoPill()),
      h('h1', {}, `Xush kelibsiz, ${S.user.full_name}`),
      h('p', {}, "Asosiy ko'rsatkichlar. Kartani bosing: bo'lim ichida batafsil diagrammalar ochiladi.")),
    reminder,
    h('div', { class: 'grid home-grid' },
      homeCard('/bolim/talabalar', 'cap', 'Talabalar', "Ta'lim dasturlari, dual ta'lim, turar joy", fmt(v['students.total']), 'nafar',
        h('div', { class: 'donut-row' }, donut(prog, fmt(progSum), 'dastur'), legend(prog, progSum)),
        foot([["Dual ta'lim", fmt(v['dual.total'])], ['Xorijiy', `${fmt(v['foreign.total'])}+`], ['Stipendiya', fmt(v['sch.total'])]])),
      homeCard('/bolim/oqituvchilar', 'users', "Professor-o'qituvchilar", 'Ilmiy daraja va salohiyat', fmt(v['staff.total']), 'nafar',
        stackBar([{ label: 'Fan doktori (DSc)', value: v['staff.dsc'] }, { label: 'Fan nomzodi (PhD)', value: v['staff.phd'] }]),
        foot([['Ilmiy salohiyat', `${fmt(v['sci.potential'])}%`], ['Ilmiy kengashlar', fmt(v['sci.councils'])], ['Stajirovka', fmt(v['intern.total'])]])),
      homeCard('/bolim/ilmiy-faoliyat', 'spark', 'Ilmiy faoliyat', 'Nashrlar, himoyalar va loyihalar', fmt(v['pub.total']), 'nashr',
        vbars([['OAK', 'pub.oak'], ['Xorijiy', 'pub.foreign'], ['Scopus', 'pub.scopus'], ['WoS', 'pub.wos'], ['Monografiya', 'pub.mono']].map(([label, k]) => ({ label, value: v[k] }))),
        foot([['Himoyalar', fmt(v['def.total'])], ['Patentlar', `${fmt(v['pat.total'])}+`], ['Scopus va WoS', fmt(v['pub.sw'])]])),
      homeCard('/bolim/bitiruvchilar', 'brief', 'Bitiruvchilar', 'Bitiruvchilarning bandligi', fp(v['emp.employed'], v['grad.total']), 'band',
        h('div', { class: 'donut-row' }, donut(emp, fmt(v['grad.total']), 'bitiruvchi'), legend(emp, v['grad.total'])),
        foot([['Jami', fmt(v['grad.total'])], ['Bandlar', fmt(v['emp.employed'])], ['Sariq toifa', fmt(v['emp.yellow'])]])),
      homeCard('/bolim/infratuzilma', 'building', 'Infratuzilma', "Binolar, o'quv o'rinlari, jihozlar, yotoqxonalar", fmt(v['bld.total']), "o'quv binosi",
        statGrid([["O'quv o'rinlari", fmt(v['seats.total'])], ["Yotoqxona o'rinlari", fmt(v['dorm.beds'])], ['Kompyuterlar', fmt(v['eq.pc'])], ['Interaktiv panellar', fmt(v['eq.panel'])], ["O'quv adabiyotlari", fmt(v['eq.books'])]])),
      homeCard('/passport', 'map', 'Universitet', 'Xaritada bosh bino va fakultetlar', `${fmt(v['org.faculties'])} / ${fmt(v['org.departments'])}`, 'fakultet / kafedra',
        statGrid([["Bakalavr ta'lim yo'nalishlari", fmt(v['programs.total'])], ['Magistratura mutaxassisliklari', fmt(v['programs.master'])], ['Doktorantura ixtisosliklari', fmt(v['programs.doc'])], ['QS Asia University Rankings', fmt(v['rank.qs_asia'])], ['GreenMetric World Ranking', fmt(v['rank.green'])]])),
));
}

/* Bo'lim sahifalari: yuqorida ko'rsatkichlar qatori, pastda teng balandlikdagi diagramma bloklari. */
/* Ko'rsatkichlar qatori: kartalar soniga qarab teng qatorlarga bo'linadi (data-n). */
const kpiRow = (...items) => { const list = items.flat().filter(Boolean); return h('div', { class: 'grid sec-kpis', 'data-n': list.length }, list); };
const span2 = (el) => { if (el) el.classList.add('span2'); return el; };
const donutPanel = (title, ic, src, segs, top, bottom, total) => panel(title, ic, src, h('div', { class: 'donut-row' }, donut(segs, top, bottom), legend(segs, total)));

function secStudents(v) {
  const house = [{ label: 'Talabalar turar joyida', value: v['house.dorm'] }, { label: 'Ijara xonadonlarida', value: v['house.rent'] }, { label: "O'z uyi va qarindoshlarinikida", value: v['house.own'] }];
  const dual = [['Tillar', 'dual.lang'], ["Pedagogika, sport va san'at", 'dual.ped'], ['Tibbiyot', 'dual.med'], ['Fizika-matematika', 'dual.phys'], ['Iqtisodiyot va ijtimoiy fanlar', 'dual.econ'], ['Tabiiy fanlar va agronomiya', 'dual.nat']].map(([label, k]) => ({ label, value: v[k] }));
  const forms = [['Kunduzgi', 'form.day'], ['Sirtqi', 'form.ext'], ['Kechki', 'form.eve'], ['Masofaviy', 'form.dist']].map(([label, k]) => ({ label, value: v[k] }));
  const gender = [{ label: "O'g'il bolalar", value: v['students.male'] }, { label: 'Qizlar', value: v['students.female'] }];
  const sum = (a) => a.reduce((t, x) => t + (x.value || 0), 0);
  return h('div', { class: 'stack sec' },
    sectionHead('Talabalar', "Ta'lim dasturlari, dual ta'lim, turar joy, stipendiya va yutuqlar", 'cap'),
    kpiRow(
      kpi('Jami talabalar', 'cap', 'h', fmt(v['students.total']), 'nafar', null, `${fmt(v['org.faculties'])} ta fakultet, ${fmt(v['org.departments'])} ta kafedra`),
      kpi("Dual ta'lim", 'brief', 'm', fmt(v['dual.total']), 'nafar', null, `${fmt(v['dual.programs'])} ta ta'lim yo'nalishi`),
      kpi("Qo'shma ta'lim dasturlari", 'globe', 'm', fmt(v['joint.programs']), 'ta', [{ label: 'Bakalavriat', value: v['joint.bachelor'] }, { label: 'Magistratura', value: v['joint.master'] }], `${fmt(v['joint.unis'])} ta hamkor universitet`),
      kpi('Xorijiy talabalar', 'globe', 'h', `${fmt(v['foreign.total'])}+`, 'nafar'),
      kpi("Moddiy rag'batlantirish", 'coin', 'm', fmt(v['sup.total']), 'nafar', [{ label: 'Talaba-yoshlar', value: v['sup.students'] }, { label: 'Xodimlar', value: v['sup.staff'] }]),
      when(v, ['admission.total'], () => kpi('Qabul', 'user', 'm', fmt(v['admission.total']), 'nafar', [{ label: 'Bakalavriat', value: v['admission.bachelor'] }, { label: 'Magistratura', value: v['admission.master'] }]))),
    h('div', { class: 'grid sec-grid' },
      panel("Dual ta'lim: fakultetlar kesimida", 'building', 'm', hbars(dual)),
      donutPanel('Talabalar turar joyi', 'home', 'm', house, fmt(v['house.total']), 'talaba', v['house.total']),
      panel('Stipendiya va tanlovlar', 'spark', 'm', hbars([{ label: 'Prezident stipendiyasi', value: v['sch.president'] }, { label: 'Nomli davlat stipendiyalari', value: v['sch.named'] }, { label: 'Fan olimpiadasi', value: v['tal.olymp'] }, { label: 'Nufuzli tanlovlar', value: v['tal.contest'] }])),
      when(v, ['form.day', 'form.ext', 'form.eve', 'form.dist'], () => donutPanel("Ta'lim shakli bo'yicha", 'cap', 'h', forms, fmt(sum(forms)), 'talaba', sum(forms))),
      when(v, ['students.male', 'students.female'], () => donutPanel("Jins bo'yicha", 'users', 'h', gender, fmt(v['students.total']), 'talaba', v['students.total'])),
      when(v, ['course.1', 'course.2', 'course.3', 'course.4', 'course.5'], () => panel("Kurslar bo'yicha", 'chart', 'h', vbars([1, 2, 3, 4, 5].map((n) => ({ label: `${n}-kurs`, value: v[`course.${n}`] })))))),
    pending(v, [["Ta'lim shakli bo'yicha", ['form.day', 'form.ext', 'form.eve', 'form.dist']], ["Jins bo'yicha", ['students.male', 'students.female']], ["Kurslar bo'yicha", ['course.1', 'course.2', 'course.3', 'course.4', 'course.5']], ['Qabul', ['admission.total']]], 1));
}

function secTeachers(v) {
  const levels = [{ label: 'Fan doktori (DSc)', value: v['staff.dsc'] }, { label: 'Fan nomzodi (PhD)', value: v['staff.phd'] }];
  const edu = [['Tyutorlar', 'edu.tutor'], ["Dekan o'rinbosarlari", 'edu.vice'], ['Tarbiyachi-pedagoglar', 'edu.ped'], ['«Qalqon» xodimlari', 'edu.shield'], ['Psixologlar', 'edu.psy'], ['Profilaktika inspektorlari', 'edu.ins']].map(([label, k]) => ({ label, value: v[k] }));
  const sci = (v['staff.dsc'] || 0) + (v['staff.phd'] || 0);
  return h('div', { class: 'stack sec' },
    sectionHead("Professor-o'qituvchilar", 'Ilmiy darajalar, salohiyat, stajirovkalar va tarbiyaviy xodimlar', 'users'),
    kpiRow(
      kpi("Professor-o'qituvchilar", 'users', 'h', fmt(v['staff.total']), 'nafar'),
      kpi('Ilmiy salohiyat', 'chart', 'm', `${fmt(v['sci.potential'])}%`, null, null, `${fmt(sci)} nafar ilmiy darajali`),
      when(v, ['age.all'], () => kpi("O'rtacha yosh", 'clock', 'h', fmt(v['age.all']), 'yosh')),
      when(v, ['women.total'], () => kpi("Ayol professor-o'qituvchilar", 'users', 'h', fmt(v['women.total']), 'nafar'))),
    h('div', { class: 'grid sec-grid' },
      donutPanel("Ilmiy daraja bo'yicha", 'cap', 'h', levels, fmt(sci), 'nafar', sci),
      panel('Tarbiyaviy ishlar xodimlari', 'users', 'm', hbars(edu)),
      panel('Xorijiy ilmiy stajirovkalar', 'globe', 'm', h('div', { class: 'big md' }, fmt(v['intern.total']), h('span', {}, 'nafar yosh olim')), hbars([{ label: '«El-yurt umidi» jamg\'armasi', value: v['intern.ey'] }, { label: 'Fulbright dasturi', value: v['intern.fb'] }, { label: 'Innovatsion rivojlanish agentligidan', value: v['intern.ag'] }]))),
    pending(v, [["Ayol professor-o'qituvchilar", ['women.total']], ["O'rtacha yosh", ['age.all']]], 2));
}

function secResearch(v) {
  const kinds = [['OAK', 'oak'], ['Xorijiy', 'foreign'], ['Scopus', 'scopus'], ['WoS', 'wos'], ['Monografiya', 'mono']];
  const pubs = kinds.map(([label, k]) => ({ label, value: v[`pub.${k}`] }));
  const money = (ic, title, count, key, unit) => h('div', { class: 'proj-row' }, h('div', { class: 'badge-i sm' }, icon(ic)), h('div', { class: 'grow' }, h('b', {}, title), h('small', {}, `${fmt(count)} ta`)), h('strong', {}, fmt(v[key], 3), ' ', h('span', {}, unit)));
  return h('div', { class: 'stack sec' },
    sectionHead('Ilmiy faoliyat', 'Nashrlar, ilmiy himoyalar, patentlar va loyihalar', 'spark'),
    kpiRow(
      kpi('Ilmiy nashrlar (2026-yil)', 'board', 'm', fmt(v['pub.total']), 'ta', null, `Scopus va Web of Science: ${fmt(v['pub.sw'])}`),
      kpi('Ilmiy himoyalar', 'cap', 'm', fmt(v['def.total']), 'ta', [{ label: 'DSc', value: v['def.dsc'] }, { label: 'PhD', value: v['def.phd'] }]),
      kpi('Patentlar', 'check', 'm', `${fmt(v['pat.total'])}+`, 'ta')),
    h('div', { class: 'grid sec-grid' },
      donutPanel("Nashrlar turi bo'yicha", 'board', 'm', pubs, fmt(v['pub.total']), 'nashr', v['pub.total']),
      span2(panel('Loyihalar va shartnomalar', 'coin', 'm', h('div', { class: 'proj-grid' },
        money('map', 'Mahalliy loyihalar', v['proj.local'], 'proj.local.sum', "mlrd so'm"), money('globe', 'Xalqaro loyihalar', v['proj.intl'], 'proj.intl.sum', '$'),
        money('spark', 'Startap loyihalar', v['proj.start'], 'proj.start.sum', "mlrd so'm"), money('brief', "Xo'jalik shartnomalari", v['proj.econ'], 'proj.econ.sum', "mlrd so'm"))))),
    pending(v, [['Kunduzgi doktorantura', ['doc.total']]], 2));
}

function secGrads(v) {
  const emp = [{ label: 'Bandlar', value: v['emp.employed'] }, { label: 'Sariq toifa', value: v['emp.yellow'] }, { label: "Band bo'lmaganlar", value: v['emp.none'] }];
  const kinds = [['Yuridik shaxsda bandlar (ishchilar)', 'legal'], ["O'qishni davom ettirayotganlar (magistr)", 'master'], ['Shartnoma asosida ishlayotganlar', 'contract'], ["Yuridik shaxsda bandlar (ta'sischi)", 'founder'], ['YaTT', 'ie'], ["O'qishni davom ettirayotganlar (ikkinchi ta'lim)", 'second'], ['Davlat xizmatchisi', 'civil']]
    .map(([label, k]) => ({ label, value: v[`emp.${k}`] })).sort((a, b) => (b.value || 0) - (a.value || 0));
  return h('div', { class: 'stack sec' },
    sectionHead('Bitiruvchilar', 'Bitiruvchilar soni va ularning ish bilan bandligi', 'brief'),
    kpiRow(
      kpi('Bandlik darajasi', 'brief', 'm', fp(v['emp.employed'], v['grad.total']), null, null, `${fmt(v['emp.employed'])} / ${fmt(v['grad.total'])} bitiruvchi`),
      kpi('Jami bitiruvchilar', 'cap', 'm', fmt(v['grad.total']), 'nafar'),
      kpi('Sariq toifa', 'clock', 'm', fmt(v['emp.yellow']), 'nafar', null, `Band bo'lmaganlar: ${fmt(v['emp.none'])}`)),
    h('div', { class: 'grid sec-grid' },
      donutPanel('Bandlik holati', 'users', 'm', emp, fmt(v['grad.total']), 'bitiruvchi', v['grad.total']),
      span2(panel('Bandlik turlari', 'brief', 'm', hbars(kinds)))));
}

function secInfra(v) {
  const eq = [['Interaktiv panellar', 'eq.panel'], ["O'quv laboratoriya jihozlari", 'eq.lab'], ['Ilmiy laboratoriya jihozlari', 'eq.sci'], ["O'quv adabiyotlari", 'eq.books'], ['Kompyuterlar', 'eq.pc']].map(([label, k]) => [label, fmt(v[k])]);
  return h('div', { class: 'stack sec' },
    sectionHead('Infratuzilma', "O'quv binolari, o'rinlar, jihozlar, yotoqxonalar va energiya", 'building'),
    h('div', { class: 'toolbar' }, mapBtn(''), h('span', { class: 'note' }, "Bosh bino va boshqa binolar xaritada")),
    kpiRow(
      kpi("O'quv binolari", 'building', 'm', fmt(v['bld.total']), 'ta', null, `Navbatlilik koeffitsiyenti: ${fmt(v['shift.now'], 1)}`),
      kpi("Jami o'quv o'rinlari", 'users', 'm', fmt(v['seats.total']), "o'rin"),
      kpi("Yotoqxona o'rinlari", 'home', 'm', fmt(v['dorm.beds']), "o'rin", [{ label: 'Yangi qurilgan', value: v['dorm.new'] }, { label: "Ta'mirlangan", value: v['dorm.ren'] }]),
      kpi('Talabalarga xizmat turlari', 'brief', 'm', `${fmt(v['svc.types'])}+`, 'tur', null, `Talabalar oshxonasi: ${fmt(v['svc.canteen'])} o'rin`)),
    h('div', { class: 'grid sec-grid' },
      panel('Jihozlar va kutubxona fondi', 'chart', 'm', statGrid(eq)),
      panel('Energiya samaradorligi', 'spark', 'm', statGrid([['Quyosh panellari', `${fmt(v['en.solar'])} kVt/soat`], ['Tejalgan elektr energiyasi', `${fmt(v['en.saved'])} MVt`], ['Elektr korxonalariga uzatildi', `${fmt(v['en.sold'], 1)} MVt`], ['Tejalgan tabiiy gaz', `${fmt(v['en.gas'])} m³`]])),
      panel('Universitet haqida', 'info', null, h('div', { class: 'deflist' }, S.cfg.about.map(([k, t]) => h('div', {}, h('b', {}, k), t))))));
}
const SECTIONS = { talabalar: secStudents, oqituvchilar: secTeachers, 'ilmiy-faoliyat': secResearch, bitiruvchilar: secGrads, infratuzilma: secInfra };

/* ---------- Ko'rsatkichlar ---------- */
const fillPct = (d) => (d.manual_total ? Math.round(pct(d.manual_filled, d.manual_total)) : null);
/* Kartalarni bo'sh joysiz joylash: har bir karta balandligiga qarab qatorlar soni hisoblanadi. */
function masonry(grid) {
  const apply = () => {
    if (!grid.isConnected) { ro.disconnect(); return; }
    const gap = 16; const row = 4;
    [...grid.children].forEach((card) => {
      const height = card.getBoundingClientRect().height;
      card.style.gridRowEnd = `span ${Math.max(1, Math.ceil((height + gap) / row))}`;
    });
  };
  const ro = new ResizeObserver(() => requestAnimationFrame(apply));
  [...grid.children].forEach((card) => ro.observe(card));
  apply();
}
async function viewIndicators() {
  const dirs = await api('/api/indicators');
  const list = h('div', { class: 'grid ind-dirs' });
  const paint = (q) => {
    const term = q.trim().toLowerCase();
    const cards = dirs.flatMap((d) => {
      const hits = term ? d.indicators.filter((i) => i.name.toLowerCase().includes(term) || tr(i.name).toLowerCase().includes(term) || cyr(i.name).toLowerCase().includes(term) || i.code === term) : d.indicators.slice(0, 3);
      if (term && !hits.length) return [];
      const f = fillPct(d); const empty = d.manual_total - d.manual_filled;
      const segs = f == null ? [{ label: 'HEMIS', value: 1, color: COLORS[2] }] : [{ label: "To'ldirilgan", value: d.manual_filled, color: COLORS[0] }, { label: "Bo'sh", value: empty, color: COLORS[1] }];
      return [h('a', { class: 'card dir-card', href: `/indicators/${d.id}`, 'data-link': true },
        h('div', { class: 'card-head' }, h('div', { class: 'badge-i' }, icon(d.icon)), h('div', { class: 'grow' }, h('h3', {}, d.name), h('small', { class: 'dir-person' }, d.person || d.responsible)),
          h('span', { class: 'go' }, icon('arrow'))),
        h('div', { class: 'dir-staff' },
          d.staff.length ? d.staff.map((n) => h('span', {}, n)) : h('span', { class: 'none' }, 'Xodim biriktirilmagan')),
        h('div', { class: 'dir-body' }, donut(segs, f == null ? 'HEMIS' : `${f}%`, f == null ? '' : "to'ldirilgan"),
          h('div', {}, h('div', { class: 'big md', style: 'margin:0' }, d.indicators.length, h('span', {}, "ko'rsatkich")),
            h('p', { class: 'note' }, f == null ? "Barchasi HEMIS'dan" : `${d.manual_filled} / ${d.manual_total} qator to'ldirilgan`),
            empty > 0 ? h('span', { class: 'warn-chip' }, `${empty} ta bo'sh`) : null)),
        h('div', { class: 'kv' }, hits.map((i) => h('div', {}, h('span', {}, i.name), h('b', {}, fmt(i.rows[0].value, 3))))),
        h('p', { class: 'meta' }, icon('clock'), d.last_at ? h('span', {}, h('b', {}, `Oxirgi kiritish: ${d.last_at}`), h('small', {}, d.last_by)) : h('span', {}, h('b', {}, 'Tizimda hali kiritilmagan'))))];
    });
    list.replaceChildren(...(cards.length ? cards : [h('div', { class: 'card empty', style: 'grid-column:1/-1' }, "Bunday ko'rsatkich topilmadi")]));
    translate(list);
  };
  paint('');
  const page = h('div', { class: 'stack' },
    h('div', { class: 'ind-head' },
      h('div', { class: 'page-title' }, h('h1', {}, "Ko'rsatkichlar hisoboti"), h('p', {}, "Mas'ul yo'nalishlar bo'yicha universitet ko'rsatkichlari")),
      h('div', { class: 'toolbar' },
        h('label', { class: 'search' }, icon('search'), h('input', { type: 'search', placeholder: "Ko'rsatkich nomi yoki raqami…", 'aria-label': "Ko'rsatkichni qidirish", oninput: (e) => paint(e.target.value) })),
        h('a', { class: 'btn', href: '/api/indicators/export?dir=all', download: 'korsatkichlar.xlsx' }, icon('down'), 'Excel'),
        false ? h('label', { class: 'btn', style: 'cursor:pointer' }, icon('edit'), "Excel'dan yuklash", h('input', { type: 'file', accept: '.xlsx', hidden: true, onchange: (e) => { if (e.target.files[0]) importExcel(e.target.files[0]); e.target.value = ''; } })) : null)),
    h('div', { class: 'ind-wrap' }, list));
  return page;
}

function parseValue(text) {
  const t = text.replace(/[\s ]/g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) throw new Error('Son kiriting');
  return n;
}
async function viewDirection(id) {
  const [dirs, d, snaps] = await Promise.all([api('/api/indicators'), api(`/api/indicators/${id}`), api('/api/snapshots')]);
  const history = (key) => {
    const pts = snaps.periods.filter((p) => snaps.data[key]?.[p] != null);
    return pts.length < 2 ? null : h('div', { class: 'mini-hist' }, h('small', {}, "Davrlar bo'yicha"), vbars(pts.map((p) => ({ label: p, value: snaps.data[key][p] }))));
  };
  const heroStats = h('div', { class: 'hero-stats' });
  const paintHero = () => {
    const f = fillPct(d);
    heroStats.replaceChildren(h('div', {}, h('small', {}, "Ko'rsatkichlar"), h('b', {}, d.indicators.length)),
      f == null ? h('div', {}, h('small', {}, 'Manba'), h('b', {}, 'HEMIS'))
        : h('div', {}, h('small', {}, "To'ldirilganlik"), h('b', {}, `${f}%`), ` ${d.manual_filled} / ${d.manual_total}`, h('div', { class: 'progress' }, h('i', { style: `width:${f}%` }))),
      h('a', { class: 'btn glass', href: `/api/indicators/export?dir=${d.id}`, download: 'korsatkichlar.xlsx' }, icon('down'), 'Excel'));
    translate(heroStats);
  };
  paintHero();
  const metaText = (r) => (r.updated_at ? `Kiritdi: ${r.updated_by} · ${r.updated_at}` : 'Hali kiritilmagan');
  const valueCell = (r, ind, meta, onChange, isMain) => {
    if (r.api) return h(isMain ? 'div' : 'b', { class: `${isMain ? 'row-main' : ''} api-val`, title: "API orqali avtomatik keladi, qo'lda o'zgartirib bo'lmaydi" }, fmt(r.value, 3), h('span', { class: 'lock', 'aria-label': 'API' }, icon('lock')));
    if (!r.can_edit) return h(isMain ? 'div' : 'b', { class: isMain ? 'row-main' : null }, fmt(r.value, 3));
    const input = h('input', {
      class: `val-input ${isMain ? 'lead' : ''} ${r.value == null ? 'blank' : ''}`, inputmode: 'decimal', value: r.value == null ? '' : fmt(r.value, 3), 'aria-label': r.label, placeholder: 'Kiriting',
      onchange: async () => {
        input.classList.remove('err');
        let value;
        try { value = parseValue(input.value); } catch (e) { input.classList.add('err'); toast(e.message); return; }
        try {
          const saved = await api(`/api/rows/${r.id}`, 'PUT', { value });
          if (ind.source === 'manual') d.manual_filled += (saved.value != null) - (r.value != null);
          Object.assign(r, saved);
          if ('total' in saved) {
            const m = ind.rows[0];
            if (ind.source === 'manual') d.manual_filled += (saved.total != null) - (m.value != null);
            m.value = saved.total; m.updated_at = saved.updated_at; m.updated_by = saved.total_by;
          }
          input.value = r.value == null ? '' : fmt(r.value, 3);
          input.classList.toggle('blank', r.value == null);
          meta.textContent = tr(metaText(r));
          onChange(); paintHero(); toast('Saqlandi');
          if (saved.recalc) { route.keep = true; route(); }
          checkConsistency();
        } catch (e) { input.classList.add('err'); toast(e.message); }
      },
    });
    return input;
  };
  const cards = d.indicators.map((ind) => {
    const main = ind.rows[0]; const subs = ind.rows.slice(1);
    const updaters = [];
    const refresh = () => updaters.forEach((f) => f());
    const meta = h('p', { class: 'meta' }, metaText(main));
    const mainEl = valueCell(main, ind, meta, refresh, true);
    if (ind.auto_sum) updaters.push(() => { mainEl.textContent = fmt(main.value, 3); meta.textContent = tr(metaText(main)); });
    return h('section', { class: 'card' },
      h('div', { class: 'title-row' }, h('div', { style: 'display:flex;gap:10px;align-items:center;min-width:0' }, h('span', { class: 'code' }, ind.code), h('h3', { style: 'font-size:14.5px;font-weight:600' }, ind.name)),
        h('div', { style: 'display:flex;gap:6px;align-items:center' }, false && main.can_edit && !main.api && (S.values?._facs || []).length && !/^(org|rank|oa|shift|sci)\./.test(main.key) && !/%|reyting|koeffitsiyent/i.test(ind.name) ? h('button', { class: 'btn sm', title: tr('Fakultetlar kesimini kiritish'), onclick: () => editFac(main, ind) }, icon('building'), tr('Fakultetlar')) : null,
          h('span', { class: `tag ${ind.source === 'hemis' ? 'hemis' : ind.source === 'open' ? 'open' : ''}` }, ind.source === 'hemis' ? 'HEMIS' : ind.source === 'open' ? 'OPENALEX' : "QO'LDA"))),
      h('div', { style: 'margin:10px 0' }, mainEl, ind.auto_sum ? h('span', { class: 'tag' }, ind.auto_kind === 'formula' ? 'Avtomatik hisoblanadi' : "Qatorlar yig'indisi") : null, history(main.key)),
      subs.map((r) => {
        const pctEl = h('span', { class: 'pct' }); const bar = h('i');
        const subMeta = h('span');
        const partOfMain = !/21$|\.sum$|^(rank|part)\.|^oa\.(rank|uz|i10|mean|cited|oa$)/.test(r.key);
        const update = () => { const p = pct(r.value || 0, main.value); pctEl.textContent = main.value && partOfMain ? `${Math.round(p)}%` : ''; bar.style.width = partOfMain ? `${Math.min(p, 100)}%` : '0'; };
        updaters.push(update); update();
        return h('div', { class: 'subrow' },
          h('div', { class: 'top' }, h('span', {}, r.label), h('div', { class: 'nums' }, valueCell(r, ind, subMeta, refresh, false), pctEl)),
          h('div', { class: 'thin' }, bar));
      }), meta);
  });
  const grid = h('div', { class: 'grid ind-grid masonry' }, cards);
  const openBox = d.indicators.some((x) => x.source === 'open') ? await openDataCard() : null;
  const page = h('div', { class: 'stack' },
    h('div', {}, h('nav', { class: 'crumbs' }, h('a', { href: '/indicators', 'data-link': true }, icon('back'), "Ko'rsatkichlar"), '/', h('b', {}, d.name)),
      h('header', { class: 'hero' }, h('div', { class: 'sec-hero' }, h('div', { class: 'ic' }, icon(d.icon)), h('div', { class: 'grow' }, h('h1', {}, d.name), h('p', {}, `Mas'ul: ${d.responsible}${d.last_at ? ` · oxirgi kiritish ${d.last_at}` : ''}`))), heroStats)),
    h('nav', { class: 'tabs' }, dirs.map((x) => {
      const empty = x.manual_total - x.manual_filled;
      return h('a', { class: `tab ${x.id === d.id ? 'on' : ''}`, href: `/indicators/${x.id}`, 'data-link': true }, icon(x.icon), x.name, empty ? h('em', {}, empty) : null);
    })),
    h('p', { class: 'note' }, icon('lock'), " ", "Bu sahifa faqat ko'rish uchun: barcha raqamlar planshetlardan olinadi. Qiymatni o'zgartirish uchun uni ko'rsatadigan planshetni tahrirlang."),
    openBox, grid);
  page.afterMount = () => masonry(grid);
  return page;
}

/* Ochiq manba (OpenAlex) holati: oxirgi yangilanish, xato, havolalar va administrator uchun qo'lda yangilash. */
async function openDataCard() {
  const st = await api('/api/opendata').catch(() => ({}));
  const box = h('section', { class: 'card open-src' });
  const paint = (x) => {
    box.replaceChildren(
      h('div', { class: 'badge-i sm' }, icon('globe')),
      h('div', { class: 'grow' },
        h('h3', {}, "Ochiq manba: OpenAlex"),
        h('p', { class: 'note' }, x.ok_at ? `Oxirgi yangilanish: ${x.ok_at} · har ${x.refresh_hours || 24} soatda avtomatik` : 'Hali yangilanmagan',
          x.error ? h('span', { class: 'bad' }, ` · Xato: ${x.error}`) : null),
        h('p', { class: 'note' }, "Ilmiy ishlar, iqtiboslar va xalqaro hamkorlik ochiq bazadan olinadi (CC0). QS, THE va GreenMetric ochiq API bermaydi: ularning o'rinlari qo'lda kiritiladi."),
        x.links ? h('div', { class: 'chips', style: 'margin-top:6px' }, Object.entries(x.links).map(([k, u]) => h('a', { class: 'chip', href: u, target: '_blank', rel: 'noopener noreferrer' }, k, ' ↗'))) : null),
      S.user.role === 'admin' ? h('button', { class: 'btn', onclick: async (e) => {
        e.target.disabled = true;
        try { const r = await api('/api/opendata/sync', 'POST', {}); if (r.error) toast(r.error); else { toast(`Yangilandi: ${r.changed} ta qiymat o'zgardi`); route(); } } catch (err) { toast(err.message); }
        e.target.disabled = false;
      } }, icon('clock'), 'Hozir yangilash') : null);
    translate(box);
  };
  paint(st);
  return box;
}

/* ---------- Xarita ---------- */
/* CDN fayllarining SRI xeshlari: fayl CDN da o'zgartirilsa (ta'minot zanjiri hujumi) brauzer uni ishga tushirmaydi. */
const SRI = {
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js': 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css': 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw==',
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js': 'sha512-BNaRQnYJYiPSqHHDb58B0yaPfCu+Wgds8Gp/gU33kqBtgNS4tSPHuGibyoeqMV/TJlSKda6FXzoEyYGjTe+vXA==',
};
function loadScript(src) {
  return new Promise((ok, fail) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = h('script', { src, integrity: SRI[src], crossorigin: 'anonymous', referrerpolicy: 'no-referrer', onload: ok, onerror: () => fail(new Error('Kutubxona yuklanmadi')) });
    document.head.append(s);
  });
}
const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min';
/* Bino nomi xaritadagi joyga mos keladimi (katta-kichik harf va tutuq belgisiz). */
const normName = (t) => String(t || '').toLowerCase().replace(/[ʻʼ’'`‘]/g, '').replace(/\s+/g, ' ').trim();
const placeMatch = (p, name) => { const a = normName(p.name); const b = normName(name); return !!b && (a === b || a.includes(b) || b.includes(a)); };
const mapLink = (name) => `/passport${name ? `?joy=${encodeURIComponent(name)}` : ''}`;
const MAP_WORDS = /bino|infratuzilma|yotoqxona|o.?rinlar|rekonstruksiya|kampus|turar joy/i;
function mapBtn(name, cls = 'btn') {
  return h('a', { class: cls, href: mapLink(name), 'data-link': true, onclick: (e) => e.stopPropagation() }, icon('map'), "Xaritada ko'rish");
}
/* Universitet sahifasi ma'lumotlari va xaritadagi binolarni administrator sahifaning o'zidan o'zgartiradi. */
function editSite() {
  const aboutText = (S.cfg.about || []).map(([k, t]) => `${k} | ${t}`).join('\n');
  const placeText = (S.cfg.map.places || []).map((p) => [p.name, p.type, p.lat, p.lng].join(' | ')).join('\n');
  const about = h('textarea', { class: 'dt-area', rows: 6, 'aria-label': "Umumiy ma'lumotlar" }, aboutText);
  const places = h('textarea', { class: 'dt-area', rows: 6, 'aria-label': 'Xaritadagi joylar' }, placeText);
  const error = h('p', { class: 'error', hidden: true });
  const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => x.split('|').map((y) => y.trim()));
  const dlg = h('dialog', { onclose: () => dlg.remove() }, h('form', { onsubmit: async (e) => {
    e.preventDefault(); error.hidden = true;
    try {
      const body = {
        about: lines(about.value).map((r) => [r[0] || '', r.slice(1).join(' | ')]),
        places: lines(places.value).map((r) => ({ name: r[0], type: r[1] || 'bld', lat: Number(String(r[2]).replace(',', '.')), lng: Number(String(r[3]).replace(',', '.')) })),
      };
      await api('/api/site', 'PUT', body);
      S.cfg = await (await fetch(withBase('/api/config'))).json();
      dlg.close(); route(); toast('Saqlandi');
    } catch (err) { error.textContent = tr(err.message); error.hidden = false; }
  } }, h('h3', { style: 'margin-bottom:12px' }, "Universitet ma'lumotlari"), error,
  h('label', { class: 'dlg-field' }, h('span', {}, "Umumiy ma'lumotlar: har qatorda «Sarlavha | Matn»"), about),
  h('label', { class: 'dlg-field' }, h('span', {}, "Xaritadagi joylar: har qatorda «Nomi | turi | kenglik | uzunlik». Turi: main - bosh bino, bld - o'quv binosi, dorm - yotoqxona"), places),
  h('div', { class: 'confirm-btns' }, h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Bekor qilish'), h('button', { type: 'submit', class: 'btn primary' }, 'Saqlash'))));
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
async function viewMap() {
  const box = h('div', { id: 'map', class: 'sk-map', 'aria-busy': 'true' }, h('span', {}, 'Xarita yuklanmoqda…'));
  const places = S.cfg.map.places;
  const markers = [];
  let map = null;
  const focus = (i) => { if (map) { map.flyTo(markers[i].getLatLng(), 16); markers[i].openPopup(); } };
  const showAll = () => { if (map) map.flyToBounds(window.L.latLngBounds(markers.map((m) => m.getLatLng())).pad(0.15), { maxZoom: S.cfg.map.zoom }); };
  const num = (p) => (p.type === 'main' ? '★' : p.type === 'dorm' ? 'T' : p.num || String(places.filter((x) => x.type === 'bld').indexOf(p) + 1));
  const node = h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('div', { class: 'chips' }, places.map((p, i) => h('button', { class: 'chip', onclick: () => focus(i) }, h('span', { class: `n t-${p.type}` }, num(p)), p.name)),
      h('button', { class: 'chip', onclick: showAll, style: 'padding-left:12px' }, 'Hammasi')),
    h('div', { class: 'mini-legend', style: 'margin-top:14px' }, h('span', {}, h('i', { style: 'background:var(--s7)' }), 'Bosh bino'),
      S.user.role === 'admin' ? h('button', { class: 'btn', onclick: editSite }, icon('edit'), 'Tahrirlash') : null)),
    box,
    h('section', { class: 'card' }, h('div', { class: 'deflist', style: 'margin:0' }, S.cfg.about.map(([k, t]) => h('div', {}, h('b', {}, k), t)))));
  node.afterMount = async () => {
    try {
      if (!document.querySelector(`link[href="${LEAFLET}.css"]`)) document.head.append(h('link', { rel: 'stylesheet', href: `${LEAFLET}.css`, integrity: SRI[`${LEAFLET}.css`], crossorigin: 'anonymous', referrerpolicy: 'no-referrer' }));
      await loadScript(`${LEAFLET}.js`);
      if (!box.isConnected) return;
      box.textContent = '';
      box.classList.remove('sk-map'); box.removeAttribute('aria-busy');
      box.style.display = 'block';
      const L = window.L;
      map = L.map(box).setView(S.cfg.map.center, S.cfg.map.zoom);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap', referrerPolicy: 'strict-origin-when-cross-origin' }).addTo(map);
      places.forEach((p) => {
        const inner = document.createElement('div');
        inner.className = `pin t-${p.type}`;
        inner.textContent = num(p);
        const label = document.createElement('b');
        label.textContent = tr(p.name);
        markers.push(L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: inner, iconSize: [26, 26], iconAnchor: [13, 13] }), title: tr(p.name) }).addTo(map).bindPopup(label));
      });
      map.fitBounds(L.latLngBounds(markers.map((m) => m.getLatLng())).pad(0.15), { maxZoom: S.cfg.map.zoom });
      const want = new URLSearchParams(location.search).get('joy');
      if (want) {
        const k = places.findIndex((p) => placeMatch(p, want));
        if (k >= 0) setTimeout(() => focus(k), 300);
        else toast(`«${tr(want)}» ${tr('xaritaga hali qo\'shilmagan')}`);
      }
    } catch (e) { box.textContent = tr("Xarita yuklanmadi. Internet aloqasini tekshiring."); }
  };
  return node;
}

/* ---------- Planshet tahrirlagichi: bloklar katalogi ---------- */
const PALETTE = ['cobalt', 'cyan', 'gold', 'rose', 'violet', 'amber'];
const nextC = (list) => PALETTE[list.length % 6];
const T_NEW = "Yangi bo'lim"; const T_ROW = 'Yangi qator';
// Har bir blok turidagi ro'yxatlar: key - maydon, sel - qator elementi, make - yangi qator.
const LISTS = {
  stats: [{ key: 'items', sel: '.tile', make: () => ({ v: '0', l: "Yangi ko'rsatkich", c: 'cobalt' }) }],
  hbar: [{ key: 'items', sel: '.hb-r', make: (b) => (b.items.some((x) => x.b != null) ? { l: T_ROW, v: 0, b: 0 } : { l: T_ROW, v: 0 }) }],
  vbar: [{ key: 'items', sel: '.vb > div', make: () => ({ l: T_ROW, v: 0 }) }],
  cards: [{ key: 'items', sel: '.bcs > div', make: (b) => ({ t: 'Yangi karta', d: 'Izoh', ...(b.items.some((x) => x.v) ? { v: '0' } : {}) }) }],
  table: [{ key: 'rows', sel: 'tbody tr', make: (b) => b.cols.map(() => '—') }],
  pills: [{ key: 'items', sel: '.gchips > span', make: () => 'Yangi teg' }],
  donut: [{ key: 'items', sel: '.hl > div', make: (b, l) => ({ l: T_ROW, v: 10, p: '0%', c: nextC(l) }) }],
  split: [{ key: 'segs', sel: '.glg > span', make: (b, l) => ({ n: T_ROW, v: 10, c: nextC(l) }) }],
  growth: [{ key: 'items', sel: '.prow', make: (b, l) => ({ n: T_ROW, a: 10, b: 20, c: nextC(l) }) }],
  ranks: [{ key: 'items', sel: '.ranks > div', make: (b, l) => ({ src: 'QS', v: '0', l: 'Yangi reyting', c: nextC(l) }) }],
  projects: [{ key: 'items', sel: '.gproj > div', make: (b, l) => ({ n: '0', t: 'Yangi loyiha', a: "0 mlrd so'm", c: nextC(l) }) }],
  ba: [{ key: 'items', sel: '.ba > div', make: (b, l) => ({ l: "Yangi ko'rsatkich", o: '0', n: '0', d: '+0%', c: nextC(l) }) }],
  rooms: [{ key: 'items', sel: '.rooms > span', make: (b, l) => ({ v: '0', t: 'yangi band', c: nextC(l) }) }],
  soon: [{ key: 'items', sel: '.gsoon > div', make: (b, l) => ({ t: 'Yangi reja', c: nextC(l), ic: 'spark' }) }],
  steps: [{ key: 'items', sel: ':scope > div', make: () => ({ t: 'Yangi bosqich', d: 'Izoh' }) }],
  steps2: [{ key: 'items', sel: 'li', make: () => 'Yangi band' }],
  hub: [{ key: 'left', sel: '.hub .l', label: '+ chap', make: () => 'Yangi tizim' }, { key: 'right', sel: '.hub .r', label: "+ o'ng", make: () => 'Yangi tizim' }],
  slider: [{ key: 'items', sel: '.cmp-row', make: () => ({ n: 'Yangi rasm', a: '', b: '' }) }],
  flow: [{ key: 'items', sel: '.flow > .fs', make: () => ({ t: 'Yangi bosqich', d: 'Izoh', v: '' }) }],
  goal: [{ key: 'items', sel: '.goals > .goal', make: () => ({ l: 'Yangi maqsad', now: 0, plan: 100, unit: '%', note: 'Izoh' }) }],
  resplan: [{ key: 'items', sel: '.resplan > .rp-row', make: () => ({ t: "Yangi yo'nalish", a: 'Erishilgan natija', b: 'Rejadagi ish', ic: 'check' }) }],
  xtable: [{ key: 'rows', sel: 'tbody tr.xt-main', make: (b) => ({ c: b.cols.map((x, i) => (i ? '0' : T_ROW)), sub: [] }) }],
  trend: [{ key: 'series', sel: '.tr-edit tbody tr', make: (b, l) => ({ n: 'Yangi qator', c: nextC(l), v: b.labels.map(() => 0) }) }],
};
const LIST_EXTRAS = {
  xtable: [{ label: '+ ustun', title: "Ustun qo'shish", run: (b) => { b.cols.push('Ustun'); b.rows.forEach((r) => { r.c.push('—'); r.sub.forEach((x) => x.push('—')); }); } },
    { label: '− ustun', title: "Oxirgi ustunni o'chirish", confirm: "Oxirgi ustun o'chiriladi.", run: (b) => { if (b.cols.length > 1) { b.cols.pop(); b.rows.forEach((r) => { r.c.pop(); r.sub.forEach((x) => x.pop()); }); } } }],
  trend: [{ label: '+ davr', title: "Davr qo'shish", run: (b) => { const last = b.labels.at(-1); b.labels.push(/^\d{4}$/.test(last) ? String(Number(last) + 1) : 'Yangi'); b.series.forEach((x) => x.v.push(x.v.at(-1) ?? 0)); } },
    { label: '− davr', title: "Oxirgi davrni o'chirish", confirm: "Oxirgi davr o'chiriladi.", run: (b) => { if (b.labels.length > 2) { b.labels.pop(); b.series.forEach((x) => x.v.pop()); } } }],
  table: [{ label: '+ ustun', title: "Ustun qo'shish", run: (b) => { b.cols.push('Ustun'); b.rows.forEach((r) => r.push('—')); } },
    { label: '− ustun', title: "Oxirgi ustunni o'chirish", confirm: "Oxirgi ustun o'chiriladi.", run: (b) => { if (b.cols.length > 1) { b.cols.pop(); b.rows.forEach((r) => r.pop()); } } }],
};
const CATALOG = [
  ['Diagrammalar', [
    ['chart', 'Gistogramma', () => ({ type: 'vbar', span: 4, title: T_NEW, items: [{ l: '2024', v: 40 }, { l: '2025', v: 65 }, { l: '2026', v: 90 }] })],
    ['chart', 'Chiziqli diagramma', () => ({ type: 'hbar', span: 4, title: T_NEW, items: [{ l: 'Birinchi', v: 80 }, { l: 'Ikkinchi', v: 50 }, { l: 'Uchinchi', v: 30 }] })],
    ['chart', 'Taqqoslash diagrammasi', () => ({ type: 'hbar', span: 4, title: T_NEW, left: '2025', right: '2026', items: [{ l: 'Birinchi', v: 60, b: 80 }, { l: 'Ikkinchi', v: 40, b: 30 }] })],
    ['spark', 'Doiraviy diagramma', () => ({ type: 'donut', span: 4, title: T_NEW, center: '100', sub: 'jami', items: [{ l: 'Birinchi', v: 60, p: '60,0%', c: 'cobalt' }, { l: 'Ikkinchi', v: 40, p: '40,0%', c: 'gold' }] })],
    ['clock', 'Foiz halqasi', () => ({ type: 'ring', span: 3, title: T_NEW, percent: 50, center: '50%', sub: 'izoh' })],
    ['brief', "Ulushlar chizig'i", () => ({ type: 'split', span: 6, title: T_NEW, segs: [{ n: 'Birinchi', v: 60, c: 'cobalt' }, { n: 'Ikkinchi', v: 40, c: 'gold' }] })],
    ['trend', "Trend chizig'i", () => ({ type: 'trend', span: 6, title: T_NEW, unit: '', labels: ['2022', '2023', '2024', '2025', '2026'], series: [{ n: 'Birinchi', c: 'cobalt', v: [40, 52, 61, 70, 84] }, { n: 'Ikkinchi', c: 'gold', v: [30, 34, 45, 50, 58] }] })],
    ['chart', "O'sish qatorlari", () => ({ type: 'growth', span: 6, title: T_NEW, la: 'Oldingi davr ulushi', lb: "Hozirgi davrgacha o'sish", note: 'Izoh', items: [{ n: 'Birinchi', a: 40, b: 100, c: 'cobalt' }, { n: 'Ikkinchi', a: 30, b: 60, c: 'cyan' }] })],
  ]],
  ["Ko'rsatkichlar", [
    ['trend', 'Hozir → reja', () => ({ type: 'goal', span: 6, title: T_NEW, items: [{ l: 'Birinchi maqsad', now: 52, plan: 60, unit: '%', note: 'Izoh' }, { l: 'Ikkinchi maqsad', now: 75, plan: 90, unit: 'ta', note: 'Izoh' }] })],
    ['home', "Ko'rsatkich kartalari", () => ({ type: 'stats', span: 12, title: T_NEW, cols: 3, filled: false, items: [{ v: '0', l: "Birinchi ko'rsatkich", c: 'cobalt' }, { v: '0', l: "Ikkinchi ko'rsatkich", c: 'cobalt' }, { v: '0', l: "Uchinchi ko'rsatkich", c: 'cobalt' }] })],
    ['home', "To'ldirilgan kartalar", () => ({ type: 'stats', span: 12, cols: 4, filled: true, items: [1, 2, 3, 4].map(() => ({ v: '0', l: "Yangi ko'rsatkich", c: 'cobalt', ic: 'chart' })) })],
    ['coin', 'Banner', () => ({ type: 'banner', span: 4, big: '0', title: 'Sarlavha', text: 'Izoh' })],
    ['check', "Edi va bo'ldi raqamlari", () => ({ type: 'ba', span: 4, title: T_NEW, y1: 'Oldingi davr', y2: 'Hozir', items: [{ l: "Yangi ko'rsatkich", o: '0', n: '0', d: '+0%', c: 'cobalt' }] })],
    ['globe', 'Reytinglar', () => ({ type: 'ranks', span: 6, title: T_NEW, items: [{ src: 'QS', v: '0', l: 'Yangi reyting', c: 'gold' }, { src: 'THE', v: '0', l: 'Yangi reyting', c: 'cyan' }] })],
    ['coin', 'Loyihalar', () => ({ type: 'projects', span: 6, title: T_NEW, items: [{ n: '0', t: 'Yangi loyiha', a: "0 mlrd so'm", c: 'cobalt' }, { n: '0', t: 'Yangi loyiha', a: "0 mlrd so'm", c: 'cyan' }] })],
    ['grid', 'Katakchali hisoblagich', () => ({ type: 'counter', span: 6, title: T_NEW, total: 38, done: 38, unit: 'ta filial', note: 'Izoh' })],
    ['building', 'Katta raqam va bandlar', () => ({ type: 'rooms', span: 6, title: T_NEW, big: '0', bigt: 'izoh', items: [{ v: '0', t: 'yangi band', c: 'gold' }] })],
  ]],
  ["Matn va ro'yxat", [
    ['check', 'Natija va reja', () => ({ type: 'resplan', span: 12, title: 'Natija va reja', la: '2025–2026 o\'quv yili natijalari', lb: '2026–2027 o\'quv yili rejalari', items: [{ t: 'Birinchi yo\'nalish', a: 'Erishilgan natija', b: 'Rejadagi ish', ic: 'check' }] })],
    ['board', 'Jadval', () => ({ type: 'table', span: 8, title: T_NEW, cols: ["Ko'rsatkich", '2025', '2026'], rows: [[T_ROW, '0', '0'], [T_ROW, '0', '0']] })],
    ['menu', 'Ochiladigan jadval', () => ({ type: 'xtable', span: 8, title: T_NEW, cols: ['Nomi', '2025', '2026'], rows: [{ c: ['Birinchi', '0', '0'], sub: [['Ichki qator', '0', '0']] }, { c: ['Ikkinchi', '0', '0'], sub: [] }] })],
    ['doc', 'Hujjat kartasi', () => ({ type: 'doc', span: 6, kind: 'Qaror', no: '№ 0', date: '01.01.2026', title: 'Hujjat nomi', text: 'Hujjatning qisqacha mazmuni.', url: '' })],
    ['brief', 'Matnli kartalar', () => ({ type: 'cards', span: 12, title: T_NEW, cols: 3, items: [{ t: 'Yangi karta', d: 'Izoh', v: '0' }, { t: 'Yangi karta', d: 'Izoh', v: '0' }, { t: 'Yangi karta', d: 'Izoh', v: '0' }] })],
    ['edit', 'Matn', () => ({ type: 'textcard', span: 6, title: T_NEW, text: 'Matningizni shu yerga yozing.' })],
    ['menu', 'Teglar', () => ({ type: 'pills', span: 4, title: T_NEW, items: ['Birinchi', 'Ikkinchi'] })],
    ['check', "Raqamli ro'yxat", () => ({ type: 'steps2', span: 4, title: T_NEW, items: ['Birinchi band', 'Ikkinchi band'] })],
    ['clock', "Vaqt chizig'i", () => ({ type: 'steps', span: 12, items: [{ t: '1-bosqich', d: 'Izoh' }, { t: '2-bosqich', d: 'Izoh' }, { t: '3-bosqich', d: 'Izoh' }] })],
    ['spark', 'Rejalar', () => ({ type: 'soon', span: 12, title: T_NEW, items: [{ t: 'Yangi reja', c: 'violet', ic: 'spark' }, { t: 'Yangi reja', c: 'cyan', ic: 'chart' }] })],
  ]],
  ['Tuzilma', [
    ['menu', "Bo'lim sarlavhasi", () => ({ type: 'section', span: 12, title: T_NEW })],
    ['flow', "Yo'l sxemasi", () => ({ type: 'flow', span: 12, title: T_NEW, items: [{ t: 'Ariza', d: 'Izoh', v: '1 kun' }, { t: "Ko'rib chiqish", d: 'Izoh', v: '3 kun' }, { t: 'Natija', d: 'Izoh', v: '' }] })],
    ['info', 'Xulosa qatori', () => ({ type: 'notebar', span: 12, k: 'Xulosa', t: 'Asosiy fikr', d: 'Izoh' })],
    ['globe', 'Tizimlar sxemasi', () => ({ type: 'hub', span: 6, title: T_NEW, center: 'HEMIS', sub: 'izoh', left: ['Birinchi tizim'], right: ['Ikkinchi tizim'] })],
    ['expand', 'Rasm solishtirish', () => ({ type: 'slider', span: 8, title: T_NEW, before: 'EDI', after: "BO'LDI", hint: "Surg'ichni surib solishtiring", items: [{ n: 'Yangi rasm', a: '', b: '' }] })],
  ]],
];
const SPANS = [[3, '25%'], [4, '33%'], [5, '42%'], [6, '50%'], [7, '58%'], [8, '67%'], [9, '75%'], [12, '100%']];
/* Planshet qiymatlari: shablon ichidagi {ifoda} ko'rsatkichdan olinadi (eval ishlatilmaydi). */
const LINKABLE = { stats: ['v'], hbar: ['v', 'b'], vbar: ['v'], cards: ['v'], banner: ['big'], donut: ['v', 'center'], split: ['v'], growth: ['a', 'b', 'from', 'to'], ranks: ['v'], projects: ['n', 'a'], ba: ['o', 'n'], rooms: ['v', 'big'], ring: ['percent', 'center'], counter: ['total', 'done'], flow: ['v'], goal: ['now', 'plan'] };
function evalExpr(expr, st) {
  const V = S.values || {}; const est = new Set(V._est || []);
  if (expr.endsWith('@')) { const t = V._labels?.[expr.slice(0, -1)]; return { n: 0, t: t || '—' }; }
  const val = (k) => { if (est.has(k)) st.est = true; return V[k]; };
  const empty = { n: 0, t: '—' };
  const m = expr.match(/^(.+?)([%^/])(.+)$/);
  if (m) {
    const a = val(m[1]); const b = val(m[3]);
    if (a == null || !b) return empty;
    if (m[2] === '%') { const n = (a / b) * 100; return { n, t: fmt(n, 2) }; }
    if (m[2] === '^') { const n = Math.round(((a - b) / b) * 100); return { n, t: fmt(n) }; }
    const n = a / b; return { n, t: fmt(n, 1) };
  }
  let total = 0;
  for (const part of expr.split(/(?=[+-])/)) {
    const v = val(part.replace(/^[+-]/, ''));
    if (v == null) return empty;
    total += part[0] === '-' ? -v : v;
  }
  return { n: total, t: fmt(total, 3) };
}
function resolveLinks(blocks) {
  const out = structuredClone(blocks);
  const visit = (o) => {
    if (Array.isArray(o)) { o.forEach(visit); return; }
    if (!o || typeof o !== 'object') return;
    if (o.link) {
      const st = { est: false };
      Object.entries(o.link).forEach(([f, tpl]) => {
        o[f] = typeof o[f] === 'number' ? evalExpr(tpl.replace(/[{}]/g, ''), st).n : tpl.replace(/\{([^}]+)\}/g, (_, e) => evalExpr(e, st).t);
      });
      if (!o.type || o.link.big) { if (st.est) o.est = true; else delete o.est; }
    }
    Object.values(o).forEach(visit);
  };
  visit(out);
  out.forEach((b) => {
    if ((b.type === 'hbar' || b.type === 'donut') && b.est && b.items.every((x) => ['v', 'b'].filter((f) => x[f] != null).every((f) => x.link?.[f]))) {
      if (b.items.some((x) => x.est)) b.est = true; else delete b.est;
    }
    if (b.type === 'donut' && b.items.some((x) => x.link?.v)) {
      const total = b.items.reduce((a, x) => a + (x.v || 0), 0);
      b.items.forEach((x) => { if (!x.link?.p && String(x.p).endsWith('%')) x.p = fp(x.v || 0, total); });
    }
  });
  return out;
}
function ownerOf(root, path) {
  const keys = path.split('.'); let o = root;
  keys.slice(0, -1).forEach((k) => { o = o?.[k]; });
  return { o, f: keys.at(-1) };
}
function setLink(root, path, key) {
  const { o, f } = ownerOf(root, path);
  let tpl = `{${key}}`;
  if (typeof o[f] === 'string') {
    const m = o[f].match(/\d[\d\s]*(?:[.,]\d+)?/);
    if (m) tpl = o[f].replace(m[0], () => `{${key}}`);
  }
  o.link = { ...(o.link || {}), [f]: tpl };
}
function dropLink(root, path) {
  const shown = ownerOf(resolveLinks(root), path);
  const { o, f } = ownerOf(root, path);
  o[f] = shown.o[shown.f];
  delete o.link[f];
  if (!Object.keys(o.link).length) delete o.link;
}
async function openLinkPicker(tpl, onPick, onUnlink) {
  const dirs = await api('/api/indicators');
  const rows = dirs.flatMap((d) => d.indicators.flatMap((ind) => ind.rows.map((r) => ({ key: r.key, name: r.is_main ? tr(ind.name) : `${tr(ind.name)} → ${tr(r.label)}`, value: r.value }))));
  const list = h('div', { class: 'lp-list' });
  const close = () => { dlg.close(); dlg.remove(); };
  const paintList = (q) => {
    const t = q.trim().toLowerCase();
    list.replaceChildren(...rows.filter((r) => !t || r.name.toLowerCase().includes(t)).map((r) => h('button', { type: 'button', onclick: () => { close(); onPick(r.key); } }, h('span', {}, r.name), h('b', {}, fmt(r.value, 3)))));
  };
  const current = tpl ? rows.filter((r) => new RegExp(`[{+\\-%^/]${r.key.replace(/\./g, '\\.')}[}+\\-%^/]`).test(tpl)).map((r) => r.name).join('; ') : '';
  const dlg = h('dialog', { class: 'catalog', onclose: () => dlg.remove() },
    h('div', { class: 'title-row', style: 'margin-bottom:12px' }, h('h3', {}, "Ko'rsatkichga ulash"), h('button', { class: 'btn', onclick: () => dlg.close() }, 'Yopish')),
    tpl ? h('div', { class: 'lp-cur' }, h('div', {}, h('small', {}, 'Hozir ulangan:'), h('span', {}, current || tpl)), h('button', { class: 'btn danger', onclick: () => { close(); onUnlink(); } }, 'Ulashni uzish')) : null,
    h('input', { class: 'lp-q', type: 'search', placeholder: "Ko'rsatkichni qidiring…", 'aria-label': "Ko'rsatkichni qidiring…", oninput: (e) => paintList(e.target.value) }), list);
  paintList('');
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
function askDelete(message, onYes, yes = "O'chirish", question = "Haqiqatan ham o'chirasizmi?") {
  const dlg = h('dialog', { class: 'confirm', onclose: () => dlg.remove() },
    h('h3', {}, question), h('p', { class: 'note' }, message),
    h('div', { class: 'confirm-btns' },
      h('button', { type: 'button', class: 'btn', autofocus: true, onclick: () => dlg.close() }, 'Bekor qilish'),
      h('button', { type: 'button', class: 'btn danger', onclick: () => { dlg.close(); dlg.remove(); onYes(); } }, yes)));
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
/* Mas'ul xodimning o'z bo'limi: o'zi qo'shgan (egasi o'zi) yoki hali saqlanmagan yangi bo'lim. */
const ownBlock = (b) => !!b && (!b.uid || b.owner === S.user?.id);
/* Mas'ul xodim uchun (boshqalar qo'shgan bo'limda): faqat yangi qator qo'shish va batafsil oynani tahrirlash tugmalari. */
function decorateLite(el, b, n, act) {
  if (b.ref) return;
  el.append(h('div', { class: 'bedit' },
    (LISTS[b.type] || []).map((list) => h('button', { type: 'button', class: 'bplus', title: "Qator qo'shish", 'aria-label': "Qator qo'shish", onclick: () => act.addItem(n, list.key) }, list.label || '+')),
    act.detail && !NO_DETAIL.has(b.type) ? h('button', { type: 'button', class: `btxt bdet ${b.detail ? 'on' : ''}`, title: 'Karta bosilganda ochiladigan oyna', onclick: () => act.detail(n) }, b.detail ? 'Batafsil ✓' : 'Batafsil') : null));
  tileDetailButtons(el, b, n, act);
}
/* Katakchali bo'limda (stats) har bir katakcha uchun alohida batafsil oyna tugmasi */
function tileDetailButtons(el, b, n, act) {
  if (b.type !== 'stats' || !act.tileDetail || b.ref) return;
  [...el.querySelectorAll('.tiles > .tile')].forEach((t, i) => t.append(h('button', { type: 'button', class: `btxt bdet tdet ${b.items[i]?.detail ? 'on' : ''}`, title: 'Shu katakcha bosilganda ochiladigan oyna',
    onclick: (e) => { e.stopPropagation(); act.tileDetail(n, i); } }, b.items[i]?.detail ? 'Batafsil ✓' : 'Batafsil')));
}
function decorateBlock(el, b, n, act) {
  // Havola blokining ichi manba planshetda tahrirlanadi: bu yerda faqat joyi, kengligi va o'chirish qoladi.
  if (b.ref) b = { type: 'ref', span: b.span };
  (LISTS[b.type] || []).forEach((list) => {
    const data = b[list.key];
    if (data.length < 2) return;
    [...el.querySelectorAll(list.sel)].slice(0, data.length).forEach((node, i) => {
      const bx = h('button', { type: 'button', class: 'bx', title: "Qatorni o'chirish", 'aria-label': "Qatorni o'chirish", onclick: () => askDelete("Bu qator o'chiriladi.", () => act.removeItem(n, list.key, i)) }, '×');
      if (node.tagName === 'TR') node.append(h('td', { class: 'bxtd' }, bx));
      else if (node.hasAttribute('contenteditable')) { const w = h('span', { class: 'bi-wrap' }); node.replaceWith(w); w.append(node, bx); }
      else { node.classList.add('bi'); node.append(bx); }
    });
  });
  if (b.type === 'table' || b.type === 'xtable') el.querySelector('thead tr')?.append(h('th'));
  const moveBtn = (d, label, title) => h('button', { type: 'button', title, 'aria-label': title, onclick: () => act.move(n, d) }, label);
  const options = SPANS.some(([v]) => v === (b.span || 12)) ? SPANS : [...SPANS, [b.span, `${b.span}/12`]];
  el.append(h('div', { class: 'bedit' },
    (LISTS[b.type] || []).map((list) => h('button', { type: 'button', class: 'bplus', title: "Qator qo'shish", 'aria-label': "Qator qo'shish", onclick: () => act.addItem(n, list.key) }, list.label || '+')),
    (LIST_EXTRAS[b.type] || []).map((x) => h('button', { type: 'button', class: 'btxt', title: x.title, onclick: () => (x.confirm ? askDelete(x.confirm, () => act.extra(n, x.run)) : act.extra(n, x.run)) }, x.label)),
    act.detail && !NO_DETAIL.has(b.type) ? h('button', { type: 'button', class: `btxt bdet ${b.detail ? 'on' : ''}`, title: 'Karta bosilganda ochiladigan oyna', onclick: () => act.detail(n) }, b.detail ? 'Batafsil ✓' : 'Batafsil') : null,
    moveBtn(-1, '←', 'Oldinga surish'), moveBtn(1, '→', 'Orqaga surish'),
    h('select', { title: 'Kenglik', 'aria-label': 'Kenglik', onchange: (e) => act.span(n, Number(e.target.value)) }, options.map(([v, l]) => h('option', { value: v, selected: v === (b.span || 12) }, l))),
    h('button', { type: 'button', class: 'bdel', title: "Bo'limni o'chirish", 'aria-label': "Bo'limni o'chirish", onclick: () => askDelete("Bu bo'lim va ichidagi barcha ma'lumotlar o'chiriladi.", () => act.remove(n)) }, '×')));
  tileDetailButtons(el, b, n, act);
}
/* Blokning qisqa nomi: turi va sarlavhasi (sarlavha bo'lmasa birinchi band). */
let TYPE_NAMES = null;
function blockName(b) {
  TYPE_NAMES ||= Object.fromEntries(CATALOG.flatMap(([, items]) => items.map(([, name, make]) => [make().type, name])).reverse());
  const kind = tr(TYPE_NAMES[b.type] || b.type);
  const x = b.items?.[0] || b.segs?.[0] || {};
  const label = b.title || b.k || (b.big ? `${b.big} ${b.bigt || b.title || ''}` : '') || x.t || x.l || x.n || (typeof x === 'string' ? x : '');
  const text = tr(String(label || '').trim());
  return text ? `${kind} · ${text.length > 60 ? `${text.slice(0, 58)}…` : text}` : kind;
}
/* Umumiy planshetga boshqa planshetdagi blokni qo'shish: avval planshet, keyin uning bloki tanlanadi. */
function openRefPicker(target, onDone) {
  const body = h('div');
  const dlg = h('dialog', { class: 'catalog', onclose: () => dlg.remove() },
    h('div', { class: 'title-row', style: 'margin-bottom:12px' }, h('h3', {}, "Blok qo'shish"), h('button', { class: 'btn', onclick: () => dlg.close() }, 'Yopish')), body);
  const have = new Set(target.blocks.filter((b) => b.ref).map((b) => `${b.ref.board}/${b.ref.uid}`));
  const listBoards = () => {
    const current = target.blocks.map((b, n) => (b.type === 'head' ? null : h('div', { class: 'ref-row' },
      h('span', {}, b.ref ? icon('link') : null, ' ', blockName(b), b.ref?.from ? h('small', { class: 'muted' }, ` · ${tr(b.ref.from)}`) : null),
      h('button', { type: 'button', class: 'btn sm', title: "1-planshetdan olib tashlash", onclick: () => askDelete("Blok faqat shu planshetdan olib tashlanadi, o'z planshetida qoladi.", async () => {
        try { await api(`/api/boards/${target.id}/refs/remove`, 'POST', { index: n }); dlg.close(); onDone("Blok olib tashlandi"); } catch (e) { toast(e.message); }
      }, 'Olib tashlash', 'Blok olib tashlansinmi?') }, 'Olib tashlash'))));
    body.replaceChildren(
      h('details', { class: 'ref-current' }, h('summary', {}, `${tr('Planshetdagi bloklar')}: ${current.filter(Boolean).length}`), h('div', { class: 'ref-list' }, current)),
      h('p', { class: 'note', style: 'margin:10px 0' }, "Qo'shish uchun planshetni tanlang"),
      h('div', { class: 'ref-list' }, S.boards.map((b, i) => (b.summary ? null : h('button', { type: 'button', onclick: () => listBlocks(b) },
        h('span', { class: 'code' }, i + 1), h('span', {}, tr(b.title)), b.restricted ? icon('lock') : null)))));
    translate(body);
  };
  const listBlocks = (src) => {
    body.replaceChildren(
      h('div', { class: 'title-row', style: 'margin-bottom:10px' }, h('button', { type: 'button', class: 'btn', onclick: listBoards }, icon('back'), "Planshetlar"), h('b', {}, tr(src.title))),
      src.restricted ? h('p', { class: 'note', style: 'margin:0 0 10px' }, icon('lock'), " Yopiq planshet: blok 1-planshetda faqat rektor, biriktirilgan prorektor va administratorga ko'rinadi") : null,
      h('div', { class: 'ref-list' }, src.blocks.map((b, n) => {
        if (b.type === 'head' || b.ref) return null;
        const added = b.uid && have.has(`${src.id}/${b.uid}`);
        return h('button', { type: 'button', disabled: added, title: added ? "Allaqachon qo'shilgan" : null, onclick: async () => {
          try { await api(`/api/boards/${target.id}/refs`, 'POST', { board: src.id, index: n }); dlg.close(); onDone("Blok qo'shildi"); } catch (e) { toast(e.message); }
        } }, h('span', { class: 'code' }, n), h('span', {}, blockName(b)), added ? icon('check') : null);
      })));
    translate(body);
  };
  listBoards();
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
function openCatalog(onPick) {
  const dlg = h('dialog', { class: 'catalog', onclose: () => dlg.remove() },
    h('div', { class: 'title-row', style: 'margin-bottom:12px' }, h('h3', {}, "Yangi bo'lim qo'shish"), h('button', { class: 'btn', onclick: () => dlg.close() }, 'Yopish')),
    CATALOG.map(([group, items]) => [h('h4', {}, group), h('div', { class: 'cat-grid' }, items.map(([ic, name, make]) => h('button', { type: 'button', onclick: () => { dlg.close(); dlg.remove(); onPick(make()); } }, icon(ic), h('span', {}, name))))]));
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
async function shrinkPhoto(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

/* ---------- Planshetlar ---------- */
/* Har bir qator 12 ustunni to'liq egallashi uchun kengliklar taqsimlanadi: bo'sh joy qatordagi bloklarga ulushiga qarab bo'linadi.
   Keng ekran (--sp) va o'rta ekran (--spm, 4 ustundan torroq bloklar yarim kenglikka o'tadi) uchun alohida hisoblanadi. */
function fitRows(blocks, key, base) {
  let row = []; let sum = 0;
  const flush = () => {
    if (row.length && sum < 12) {
      let rem = 12 - sum; const order = [...row].sort((a, b) => b[key] - a[key]);
      row.forEach((b) => { const add = Math.floor(((12 - sum) * b[key]) / sum); b[key] += add; rem -= add; });
      for (let i = 0; rem > 0; i = (i + 1) % order.length, rem -= 1) order[i][key] += 1;
    }
    row = []; sum = 0;
  };
  blocks.forEach((b) => {
    if (b.type === 'head') return;
    b[key] = Math.min(12, Math.max(1, base(b)));
    if (sum + b[key] > 12) flush();
    row.push(b); sum += b[key];
    if (sum >= 12) flush();
  });
  flush();
}

/* Moslashuvchan joylashuv: har bir blok uchun mazmuni toshib ketmaydigan eng kichik kenglik (ustunlarda) o'lchanadi,
   so'ng bloklar tartibi o'zgarmagan holda qatorlarga shunday bo'linadiki, muallif bergan kenglikdan chetlanish eng kam bo'lsin.
   Natija: keng ekranda muallif taqsimoti saqlanadi, torroq ekranda bloklar siqilib qolmaydi va yolg'iz cho'zilgan blok qolmaydi. */
const PHONE_W = 560;
const SOLO = new Set(['section', 'notebar', 'steps', 'flow', 'resplan', 'slider']);
/* Torayganda bo'yiga cho'ziladigan matnli bloklar: ularni toraytirish "qimmatroq" */
const TALL_WHEN_NARROW = new Set(['cards', 'pills', 'textcard', 'steps2', 'stats', 'rooms', 'soon', 'ranks', 'projects', 'table']);
/* Siqilgan elementlar: toshib chiqqanlar (3px gacha farq ko'rinmaydi) va 3 qatorga bo'linib ketgan qisqa yozuvlar */
function overflowing(c) {
  const out = new Set();
  [c, ...c.querySelectorAll('*')].forEach((e) => {
    if (e.closest('svg')) return;
    const cs = getComputedStyle(e);
    if (e.clientWidth && e.scrollWidth > e.clientWidth + 3 && cs.display !== 'inline') { out.add(e); return; }
    /* Diagramma chizig'i ko'rinadigan uzunlikda bo'lishi kerak */
    if (e.matches('.hb-b, .gtrack, .track') && cs.display !== 'none' && e.clientWidth < (e.matches('.hb-b') ? 96 : 56)) { out.add(e); return; }
    if (e.children.length) return;
    const len = e.textContent.trim().length;
    if (!len || len > 30) return;
    const range = document.createRange(); range.selectNodeContents(e);
    const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    if (lines >= 3) out.add(e);
  });
  return out;
}
function setSpan(el, s) {
  el.style.setProperty('--sp', s);
  el.classList.toggle('sp12', s === 12);
}
function minSpan(el) {
  const keep = el.style.gridColumn;
  el.style.alignSelf = 'start'; /* qator balandligi o'lchovga ta'sir qilmasin */
  /* To'liq kenglikda ham toshadigan elementlar kenglikka bog'liq emas: ular e'tiborga olinmaydi */
  el.style.gridColumn = '1 / span 12';
  const fixed = overflowing(el);
  const fits = (s) => { el.style.gridColumn = `1 / span ${s}`; return [...overflowing(el)].every((e) => fixed.has(e)); };
  let lo = 2; let hi = 12;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (fits(mid)) hi = mid; else lo = mid + 1; }
  el.style.gridColumn = keep; el.style.alignSelf = '';
  return lo;
}
/* Qatordagi kengliklar: muallif kengligidan nisbiy chetlanish eng kam bo'ladigan taqsimot
   (s = p + λ·p², eng kichik kenglikdan torayadiganlari shu kenglikda qotiriladi) */
function rowSpans(row) {
  const lock = row.map(() => false);
  let exact = row.map((x) => x.p);
  for (let it = 0; it <= row.length; it += 1) {
    let rest = 12; let p1 = 0; let p2 = 0;
    const shrink = row.reduce((a, x, i) => a + (lock[i] ? x.m : x.p), 0) > 12;
    const w = (x) => (shrink ? x.w : 1);
    row.forEach((x, i) => { if (lock[i]) rest -= x.m; else { p1 += x.p; p2 += (x.p * x.p) / w(x); } });
    const lam = p2 ? (rest - p1) / p2 : 0;
    exact = row.map((x, i) => (lock[i] ? x.m : x.p + (lam * x.p * x.p) / w(x)));
    const low = row.map((x, i) => !lock[i] && exact[i] < x.m);
    if (!low.some(Boolean)) break;
    low.forEach((v, i) => { if (v) lock[i] = true; });
  }
  const out = exact.map(Math.floor);
  let rem = 12 - out.reduce((a, v) => a + v, 0);
  const order = exact.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; rem > 0; k = (k + 1) % order.length, rem -= 1) out[order[k][1]] += 1;
  return out;
}
function layoutGrid(grid) {
  const els = [...grid.children].filter((el) => el.__b);
  if (!els.length) return;
  const width = grid.clientWidth;
  const inners = els.map(innerList);
  inners.forEach((x) => { if (x) { x.style.gridTemplateColumns = x.dataset.c0; x.classList.remove('wide'); } }); /* o'lchovdan oldin muallif ustunlari */
  if (width < PHONE_W) { els.forEach((el) => setSpan(el, 12)); return; }
  /* Sarlavha, xulosa qatori, bosqichlar kabi bloklar doim alohida qatorda. Qolgan to'liq kenglikdagi bloklar
     (masalan, 2 ta kartali statistika) yonida yolg'iz blok cho'zilib qolmasligi uchun qatorni bo'lishishi mumkin */
  const items = els.map((el) => {
    const p = Math.min(12, Number(el.__b.span) || 12);
    if (p === 12 && SOLO.has(el.__b.type)) return { el, p, m: 12, w: 1 };
    const w = TALL_WHEN_NARROW.has(el.__b.type) ? 2 : 1;
    const m = Math.min(12, minSpan(el));
    /* Yarim kenglikka sig'maydigan to'liq blok (masalan, 5 ta asosiy raqam qatori) alohida qatorda qoladi */
    return { el, p, w, m: p === 12 && m > 6 ? 12 : m };
  });
  /* Eng yaxshi qatorlarga bo'lish (dinamik dasturlash): narx = muallif kengligidan nisbiy chetlanish kvadrati + har bir qator uchun kichik jarima */
  const n = items.length; const best = Array(n + 1).fill(Infinity); const cut = Array(n + 1).fill(0); best[0] = 0;
  for (let j = 1; j <= n; j += 1) {
    let need = 0;
    for (let i = j - 1; i >= 0; i -= 1) {
      need += items[i].m;
      if (need > 12) break;
      const row = items.slice(i, j); const sp = rowSpans(row);
      const cost = best[i] + 0.15 + row.reduce((a, x, k) => a + (sp[k] < x.p ? x.w : 1) * ((sp[k] - x.p) / x.p) ** 2, 0);
      if (cost < best[j]) { best[j] = cost; cut[j] = i; }
    }
  }
  for (let j = n; j > 0; j = cut[j]) {
    const row = items.slice(cut[j], j);
    rowSpans(row).forEach((s, k) => setSpan(row[k].el, s));
  }
  inners.forEach((x) => { if (x) fitColumns(x); });
}
/* Blok ichidagi kartalar to'ri (raqamli kartalar, kartochkalar): ustunlar soni mavjud kenglikka qarab tanlanadi,
   shunda keng blokda kartalar ichi bo'm-bo'sh qolmaydi, tor blokda esa siqilmaydi */
function innerList(el) {
  const x = el.querySelector(':scope > .tiles.s, :scope > .bcs, :scope > .ranks, :scope > .pills');
  if (!x) return null;
  if (x.dataset.c0 == null) x.dataset.c0 = x.style.gridTemplateColumns;
  const cols = Number(el.__b.cols) || 1;
  /* Bitta ustunli kartochkalar ro'yxat sifatida o'ylangan: ularga tegilmaydi */
  if (x.classList.contains('bcs') && cols < 2) return null;
  return x;
}
function fitColumns(x) {
  const kids = [...x.children]; const n = kids.length;
  if (n < 2) return;
  const own = Number(x.closest('.bcard')?.__b?.cols) || 1;
  const gap = parseFloat(getComputedStyle(x).columnGap) || 8;
  /* Bitta kartaga eng kamida shuncha joy kerak; qolganini haqiqiy sinov hal qiladi (toshish, 3 qatorli yozuv) */
  const need = x.classList.contains('bcs') ? 200 : x.classList.contains('pills') ? 130 : 100;
  const cap = Math.min(n, Math.max(1, Math.floor((x.clientWidth + gap) / (need + gap))));
  /* Afzal tartib: oxirgi qatorda bo'sh katak qolmaydigan (n ga bo'linadigan) ustunlar soni,
     keyin oxirgi qatorda faqat bitta katak kam bo'ladigani; har birida ko'proq ustun yaxshiroq */
  const ks = [];
  for (let k = cap; k > own; k -= 1) if (n % k === 0) ks.push(k);
  /* Muallif tartibi bo'sh kataksiz bo'lsa, bo'sh katakli variantga almashtirilmaydi */
  if (n % own !== 0) for (let k = cap; k > own; k -= 1) if (k >= 3 && n % k !== 0 && n % k >= k - 1) ks.push(k);
  /* Muallif ustun bermagan ro'yxatlar (reytinglar, teglar): oxirgi chora 2 ustun, toq oxirgisi butun qatorni oladi */
  if (own < 2 && cap >= 2 && !ks.includes(2)) ks.push(2);
  const done = () => {
    /* Juda keng raqamli kartalarda (masalan, qatorda 2 ta) mazmun markazga olinadi, chetda bo'shliq qolmaydi */
    if (x.classList.contains('tiles')) x.classList.toggle('wide', (x.children[0]?.clientWidth || 0) > 420);
    /* 2 ustunda toq sonli karta: oxirgisi butun qatorni egallaydi, bo'sh katak qolmaydi */
    const cols = getComputedStyle(x).gridTemplateColumns.split(' ').length;
    kids.forEach((k, i) => { k.style.gridColumn = cols === 2 && n % 2 === 1 && i === n - 1 ? '1 / -1' : ''; });
  };
  const before = overflowing(x);
  for (const k of ks) {
    x.style.gridTemplateColumns = `repeat(${k},minmax(0,1fr))`;
    if ([...overflowing(x)].every((e) => before.has(e))) { done(); return; }
  }
  x.style.gridTemplateColumns = x.dataset.c0;
  done();
}
const gridObserver = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => {
  entries.forEach((e) => {
    const w = e.target.clientWidth;
    if (e.target.__w === w) return;
    e.target.__w = w; layoutGrid(e.target);
    /* Shrift hali yuklanmagan bo'lsa, yuklangach qayta o'lchanadi */
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => layoutGrid(e.target));
  });
}) : null;

function renderBoard(board, editing, act) {
  const num = (v) => fmt(v, 3);
  const blocks = resolveLinks(board.blocks);
  const own = (b) => Number(b.span) || 12;
  if (editing) blocks.forEach((b) => { b._sp = own(b); b._spm = own(b) <= 6 ? 6 : 12; });
  else { fitRows(blocks, '_sp', own); fitRows(blocks, '_spm', (b) => (own(b) <= 6 ? 6 : 12)); }
  const ed = (tag, value, path, attrs = {}) => {
    if (!editing) return h(tag, attrs, value);
    const own = ownerOf(blocks, path);
    if (own.o?.link?.[own.f] != null) {
      const tplRaw = String(own.o.link[own.f]);
      const single = tplRaw.match(/^([^{}]*)\{([a-z][\w.]*)\}([^{}]*)$/i);
      if (act.values && !act.linkMode && single && !(S.values?._fixed || []).includes(single[2]) && S.values?.[single[2]] !== undefined) {
        const key = single[2];
        const shown = act.valDraft?.[key] ?? fmt(S.values[key], 3);
        return h(tag, { ...attrs, class: `${attrs.class || ''} linked editable`, contenteditable: 'plaintext-only', spellcheck: 'false', 'data-lkey': key,
          title: "Ko'rsatkich qiymati: o'zgarsa, shu ko'rsatkichga ulangan boshqa planshetlarda ham yangilanadi",
          oninput: (e) => { (act.valDraft ||= {})[key] = e.target.textContent.trim(); } }, single[1], shown, single[3]);
      }
      const apiSet = new Set(S.values?._api || []);
      const keys = [...String(own.o.link[own.f]).matchAll(/[a-z][\w.]*/gi)].map((m) => m[0].replace(/@$/, ''));
      const locked = act.role !== 'admin' || keys.some((k) => apiSet.has(k) || k.startsWith('oa.'));
      return h(tag, { ...attrs, class: `${attrs.class || ''} linked ${locked ? 'locked' : ''}`,
        title: locked ? (keys.some((k) => apiSet.has(k) || k.startsWith('oa.')) ? "API orqali avtomatik keladi, o'zgartirib bo'lmaydi" : "Ko'rsatkichlardan olinadi: ulanishni faqat administrator o'zgartiradi") : "Ko'rsatkichlardan olinadi. O'zgartirish uchun bosing",
        onclick: locked ? null : () => act.pickLink(path) }, value);
    }
    // Mas'ul xodim: mavjud matnlar o'zgarmaydi, faqat raqamlar va o'zi qo'shgan yangi qatorlar tahrirlanadi.
    if (act.role === 'editor' && !ownBlock(blocks[Number(path.split('.')[0])]) && typeof value !== 'number' && !/\d/.test(String(value ?? '')) && ![...(act.newPaths || [])].some((x) => path.startsWith(`${x}.`))) return h(tag, attrs, value);
    const src = S.lang !== 'lat' && typeof value === 'string' && /[A-Za-z]{2}/.test(value) ? value : null;
    const srcAttrs = src ? { 'data-src': src, 'data-shown': tr(src).trim() } : {};
    const shownValue = src ? tr(src) : value;
    const canLink = act.linkMode && LINKABLE[blocks[path.split('.')[0]]?.type]?.includes(own.f);
    if (canLink) return h(tag, { ...attrs, class: `${attrs.class || ''} lk`, 'data-path': path, ...srcAttrs, title: "Ko'rsatkichga ulash", onclick: () => act.pickLink(path) }, shownValue);
    return h(tag, { ...attrs, contenteditable: 'plaintext-only', 'data-path': path, spellcheck: 'false', ...srcAttrs }, shownValue);
  };
  const color = (x, base = 'cobalt') => `c-${x.c || base}`;
  const span = (b) => `--sp:${b._sp || b.span || 12};--spm:${b._spm || 12};--dot:var(--${b.dot || 'cobalt'})`;
  const card = (b, p, ...body) => h('section', { class: 'bcard', style: span(b) },
    b.title ? h('div', { class: 'ch' }, ed('h2', b.title, `${p}.title`, { class: b.est ? 'est' : null }), b.pill ? ed('span', b.pill, `${p}.pill`, { class: 'bpill' }) : null) : null,
    b.desc ? ed('p', b.desc, `${p}.desc`, { class: 'bdesc' }) : null, body);
  const tile = (x, p) => h('div', { class: `tile ${color(x)}` },
    x.ic ? h('span', { class: 'tic' }, icon(x.ic)) : null, h('div', { class: 'tv' }, ed('b', x.v, `${p}.v`, { class: `num ${x.est ? 'est' : ''}` }), x.u ? ed('small', x.u, `${p}.u`) : null), ed('span', x.l, `${p}.l`), x.p ? ed('i', x.p, `${p}.p`) : null);
  const tiles = (items, p, cols, tone = '') => h('div', { class: `tiles n${cols} ${tone}` }, items.map((x, i) => tile(x, `${p}.${i}`)));
  const segs = (b, p) => {
    if (!b.segs) return null;
    return [h('div', { class: 'gstack' }, b.segs.map((s) => h('span', { class: color(s), style: `flex:${s.v} 0 0`, 'data-tip': `${s.n}: ${fmt(s.v)}` }))),
      h('div', { class: 'glg' }, b.segs.map((s, i) => h('span', {}, h('i', { class: color(s) }), ed('span', s.n, `${p}.segs.${i}.n`))))];
  };
  const chips = (list, p) => (list ? h('div', { class: 'gchips' }, list.map((x, i) => ed('span', x, `${p}.${i}`))) : null);
  const notes = (b, p) => (b.notes ? h('div', { class: 'gnote' }, b.notes.map((x, i) => h('span', {}, ed('span', x.l, `${p}.notes.${i}.l`), ' ', ed('b', x.v, `${p}.notes.${i}.v`)))) : null);
  const flow = (b, p) => (b.flow ? h('div', { class: 'gflow' }, ed('b', b.flow.a, `${p}.flow.a`), b.flow.at ? ed('span', b.flow.at, `${p}.flow.at`) : null, h('em', {}, '→'), ed('b', b.flow.b, `${p}.flow.b`), b.flow.bt ? ed('span', b.flow.bt, `${p}.flow.bt`) : null) : null);
  const ring = (b, p) => {
    const arc = (r, val, cls, w) => [svg('circle', { cx: 50, cy: 50, r, class: 'rt', 'stroke-width': w }),
      svg('circle', { cx: 50, cy: 50, r, class: cls, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-dasharray': `${(Math.min(val, 100) / 100) * 2 * Math.PI * r} ${2 * Math.PI * r}` })];
    return h('div', { class: 'gring' }, svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, arc(44, b.percent, 'ra', 7), b.percent2 ? arc(34, b.percent2, 'rb', 5) : null),
      h('div', { class: 'lbl' }, h('div', {}, ed('b', b.center, `${p}.center`), ed('small', b.sub, `${p}.sub`))));
  };
  const pie = (b, p) => {
    const total = b.items.reduce((a, x) => a + x.v, 0) || 1; const C = 2 * Math.PI * 42; let off = 0;
    return h('div', { class: 'gring' }, svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, b.items.map((x) => {
      const len = (x.v / total) * C;
      const el = svg('circle', { cx: 50, cy: 50, r: 42, fill: 'none', 'stroke-width': 10, style: `stroke:var(--${x.c})`, 'stroke-dasharray': `${Math.max(len - 1.4, 0)} ${C}`, 'stroke-dashoffset': -off, 'data-tip': `${x.l}: ${fmt(x.v)}` });
      off += len; return el;
    })), h('div', { class: 'lbl' }, h('div', {}, ed('b', b.center, `${p}.center`), ed('small', b.sub, `${p}.sub`))));
  };
  const slider = (b, p) => {
    const box = h('div', { class: 'cmp', style: '--x:50%' });
    const before = h('img', { alt: '' }); const after = h('img', { alt: '' });
    const name = h('b', {}); const counter = h('span', { class: 'bpill' });
    const range = h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': `${tr(b.before)} / ${tr(b.after)}`, oninput: () => box.style.setProperty('--x', `${range.value}%`) });
    const thumbs = b.items.map((x, i) => h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => pick(i) }, h('img', { src: x.b, alt: '' }), h('span', {}, tr(x.n))));
    function pick(i) {
      before.src = b.items[i].a; after.src = b.items[i].b; name.textContent = tr(b.items[i].n); counter.textContent = `${i + 1} / ${b.items.length}`;
      thumbs.forEach((t, j) => t.setAttribute('aria-pressed', String(j === i)));
      range.value = 50; box.style.setProperty('--x', '50%');
    }
    box.append(h('div', { class: 'before' }, before), h('div', { class: 'after' }, after), h('div', { class: 'bar' }), h('div', { class: 'knob', 'aria-hidden': 'true' }, '◂ ▸'),
      h('span', { class: 'tag l' }, ed('span', b.before, `${p}.before`)), h('span', { class: 'tag r' }, ed('span', b.after, `${p}.after`)),
      h('div', { class: 'cap' }, name, h('small', {}, ed('span', b.hint, `${p}.hint`))), editing ? null : range);
    pick(0);
    return h('section', { class: 'bcard', style: span(b) }, h('div', { class: 'ch' }, ed('h2', b.title, `${p}.title`), counter), h('div', { class: 'cmpw' }, box, h('div', { class: 'cmpn', style: `grid-template-rows:repeat(${b.items.length},minmax(0,1fr))` }, thumbs)), editing ? h('div', { class: 'cmp-edit' }, b.items.map((x, i) => {
      const pickFile = (key, label) => h('label', { class: 'btn' }, icon('down'), label, h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => { if (e.target.files[0]) act.photo(Number(p), i, key, e.target.files[0]); } }));
      return h('div', { class: 'cmp-row' }, ed('span', x.n, `${p}.items.${i}.n`), pickFile('a', tr(b.before)), pickFile('b', tr(b.after)));
    })) : null);
  };
  const events = (b, p) => {
    const max = Math.max(...b.items.map((x) => x.e), 1);
    const info = h('div', { class: 'einfo' });
    const rows = [];
    const show = (i) => { const x = b.items[i]; info.replaceChildren(h('i', { style: `background:var(--${x.c})` }), h('div', {}, h('b', {}, `${tr(x.n)}. `), h('span', {}, tr(x.d)))); rows.forEach((r, j) => r.classList.toggle('on', j === i)); };
    b.items.forEach((x, i) => {
      const q = `${p}.items.${i}`;
      const inner = [h('div', { class: 't' }, ed('span', x.n, `${q}.n`, { class: 'nm' }), h('div', { class: 'gtrack' }, h('div', { class: 'f', style: `width:${pct(x.e, max).toFixed(1)}%` }))),
        h('span', { class: 'ev' }, ed('span', fmt(x.e), `${q}.e`), h('small', {}, b.unit)), h('span', { class: 'cv' }, ed('span', x.cv, `${q}.cv`), ed('small', x.cu, `${q}.cu`))];
      const row = editing ? h('div', { class: `erow ${color(x)}` }, inner, h('p', { class: 'bdesc', style: 'grid-column:1/-1' }, ed('span', x.d, `${q}.d`)))
        : h('button', { type: 'button', class: `erow ${color(x)}`, onmouseenter: () => show(i), onfocus: () => show(i), onclick: () => show(i) }, inner);
      rows.push(row);
    });
    if (!editing) show(0);
    return [tiles(b.tops, `${p}.tops`, 3), h('div', { class: 'erows' }, rows), editing ? null : info, b.note ? h('div', { class: 'glg' }, ed('span', b.note, `${p}.note`)) : null];
  };
  const xtable = (b, p) => {
    const toggle = (e, row) => { e.stopPropagation(); const open = row.classList.toggle('open'); row.querySelector('.xt-t')?.setAttribute('aria-expanded', String(open)); for (let s2 = row.nextElementSibling; s2?.classList.contains('xt-sub'); s2 = s2.nextElementSibling) s2.classList.toggle('show', open); };
    return h('table', { class: 'btab xtab' }, h('thead', {}, h('tr', {}, h('th', { class: 'xt-c' }), b.cols.map((c, i) => ed('th', c, `${p}.cols.${i}`)))),
      h('tbody', {}, b.rows.map((r, i) => {
        const has = r.sub?.length > 0;
        const subRows = (r.sub || []).map((x, k) => h('tr', { class: `xt-sub ${editing ? 'show' : ''}` }, h('td', { class: 'xt-c' }, editing ? h('button', { type: 'button', class: 'bx', title: "Ichki qatorni o'chirish", 'aria-label': "Ichki qatorni o'chirish", onclick: () => askDelete("Bu ichki qator o'chiriladi.", () => act.extra(Number(p), (bb) => bb.rows[i].sub.splice(k, 1))) }, '×') : null),
          x.map((c, j) => ed('td', c, `${p}.rows.${i}.sub.${k}.${j}`))));
        const main = h('tr', { class: `xt-main ${has ? 'has' : ''} ${editing ? 'open' : ''}`, onclick: has && !editing ? (e) => toggle(e, main) : null },
          h('td', { class: 'xt-c' }, editing ? h('button', { type: 'button', class: 'bplus sm', title: "Ichki qator qo'shish", 'aria-label': "Ichki qator qo'shish", onclick: () => act.extra(Number(p), (bb) => { bb.rows[i].sub = bb.rows[i].sub || []; bb.rows[i].sub.push(bb.cols.map((c2, j) => (j ? '0' : 'Ichki qator'))); }) }, '+')
            : has ? h('button', { type: 'button', class: 'xt-t', 'aria-expanded': 'false', 'aria-label': `${tr(r.c[0])}: ${tr('ochish')}`, onclick: (e) => toggle(e, main) }, icon('chev')) : null),
          r.c.map((c, j) => ed('td', c, `${p}.rows.${i}.c.${j}`)));
        return [main, subRows];
      })));
  };
  const trend = (b, p) => {
    const W = 600; const H = 230; const L = 44; const R = b.series.length <= 4 ? 96 : 16; const T = 14; const B = 30;
    const all = b.series.flatMap((x) => x.v.map(Number)).filter((v) => Number.isFinite(v));
    const hi0 = Math.max(...all, 1); const lo0 = Math.min(...all, 0);
    const lo = lo0 > hi0 * 0.5 ? lo0 - (hi0 - lo0) * 0.25 : Math.min(lo0, 0);
    const hi = hi0 + (hi0 - lo) * 0.08;
    const n = b.labels.length; const X = (i) => L + (n < 2 ? 0 : (i * (W - L - R)) / (n - 1)); const Y = (v) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
    const grid = [0, 1, 2, 3].map((k) => { const v = lo + ((hi - lo) * k) / 3; return [svg('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'tr-grid' }), svg('text', { x: L - 8, y: Y(v) + 4, class: 'tr-ax', 'text-anchor': 'end' }, fmt(v, v < 10 ? 1 : 0))]; });
    const xl = b.labels.map((l, i) => svg('text', { x: X(i), y: H - 8, class: 'tr-ax', 'text-anchor': 'middle' }, tr(String(l))));
    const lines = b.series.map((x) => { const pts = x.v.map((v, i) => [X(i), Y(Number(v) || 0)]); const col = `var(--${x.c || 'cobalt'})`;
      return svg('g', { style: `--c:${col}` }, svg('polyline', { points: pts.map((q) => q.join(',')).join(' '), class: 'tr-line' }),
        pts.map((q, i) => svg('circle', { cx: q[0], cy: q[1], r: 4, class: 'tr-dot', 'data-tip': `${tr(String(b.labels[i]))} · ${tr(x.n)}: ${fmt(x.v[i], 1)}${b.unit ? ` ${tr(b.unit)}` : ''}` })),
        b.series.length <= 4 ? svg('text', { x: pts.at(-1)[0] + 9, y: pts.at(-1)[1] + 4, class: 'tr-lbl' }, fmt(x.v.at(-1), 1), svg('tspan', { class: 'nm' }, ` · ${tr(x.n)}`.slice(0, 16))) : null); });
    return [svg('svg', { class: 'trend', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${tr(b.title || '')}` }, grid, xl, lines),
      b.series.length > 1 ? h('div', { class: 'glg' }, b.series.map((x) => h('span', {}, h('i', { style: `background:var(--${x.c || 'cobalt'})` }), tr(x.n)))) : null,
      b.unit && !editing ? h('div', { class: 'glg' }, h('span', {}, tr('Birlik'), ': ', tr(b.unit))) : null,
      editing ? h('div', { class: 'tr-edit' }, h('div', { class: 'durl' }, h('small', {}, 'Birlik:'), ed('span', b.unit || '', `${p}.unit`)),
        h('table', { class: 'btab' }, h('thead', {}, h('tr', {}, h('th', {}, ''), b.labels.map((l, i) => ed('th', String(l), `${p}.labels.${i}`)), h('th'))),
          h('tbody', {}, b.series.map((x, i) => h('tr', {}, ed('td', x.n, `${p}.series.${i}.n`), x.v.map((v, j) => ed('td', num(v), `${p}.series.${i}.v.${j}`))))))) : null];
  };
  const blockBody = (b, p) => {
    if (b.ref && editing) {
      // Havola bloki: manba planshetda tahrirlanadi, bu yerda faqat joyi va kengligi o'zgaradi.
      return h('section', { class: 'bcard bref', style: span(b) }, h('div', { class: 'ch' }, h('h2', {}, icon('link'), ' ', blockName(b))),
        h('p', { class: 'note' }, b.ref.from ? `${tr('Manba')}: ${tr(b.ref.from)}` : tr('Manba blok topilmadi')));
    }
    switch (b.type) {
      case 'hero': return card(b, p, h('div', { class: 'gbig' }, h('div', { class: 'l' }, h('span', { class: 'hb' }, icon('cap')), ed('span', b.big, `${p}.big`, { class: 'num gt' }), ed('span', b.unit, `${p}.unit`, { class: 'nf' })), ed('small', b.label, `${p}.label`)),
        h('div', { class: 'kp' }, b.items.map((x, i) => h('div', { class: `kpi ${color(x)}` }, h('span', { class: 'bd' }, icon(x.ic)), h('div', {}, ed('b', x.v, `${p}.items.${i}.v`, { class: 'num' }), ed('small', x.l, `${p}.items.${i}.l`))))));
      case 'stats': return card(b, p, h('div', { class: `tiles s n${b.cols} ${b.filled ? 'solid' : ''}`, style: `grid-template-columns:repeat(${b.cols},minmax(0,1fr))` }, b.items.map((x, i) => {
        const t = tile(x, `${p}.items.${i}`);
        if (!editing) {
          const k = String(x.link?.v || '').match(/^[^{}]*\{([a-z][\w.]*)\}[^{}]*$/i)?.[1];
          const c = k ? keyChange(k) : null;
          if (c && c.pc != null) t.querySelector('.tv')?.append(h('em', { class: `dyn ${c.d >= 0 ? 'up' : 'down'}`, title: `${tr("o'tgan davr")} (${c.pts.at(-2).p}): ${fmt(c.a, 1)}` }, `${c.d >= 0 ? '↑' : '↓'} ${nf(Math.abs(c.pc))}%`));
          const st = k && !(S.values?._fixed || []).includes(k) ? staleInfo([k]) : null;
          if (st) t.append(h('i', { class: 'stale-dot', title: `${tr('Yangilanmagan')}: ${st.days} ${tr('kun')}` }));
        }
        if (!editing && act?.openDetail && /^\d+$/.test(p)) {
          // Har bir katakchaning alohida batafsil oynasi
          t.classList.add('tile-click'); t.tabIndex = 0; t.setAttribute('role', 'button');
          t.setAttribute('aria-label', `${tr(x.l || '')}: ${tr('batafsil')}`);
          const go = (e) => { e.stopPropagation(); act.openDetail(Number(p), i); };
          t.addEventListener('click', go);
          t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
        }
        return t;
      })));
      case 'section': return h('div', { class: 'bsec', style: span(b) }, h('span', { class: 'dotc' }), ed('h3', b.title, `${p}.title`), b.note ? ed('span', b.note, `${p}.note`, { class: 'bsnote' }) : null);
      case 'hbar': {
        const max = Math.max(...b.items.flatMap((x) => [x.v, x.b || 0]), 1);
        const bar = (v, q, cls) => h('div', { class: 'hb-b' }, h('i', { class: cls, style: `width:${pct(v, max).toFixed(1)}%` }), ed('b', num(v), q));
        return card(b, p, h('div', { class: 'hbl' }, b.items.map((x, i) => h('div', { class: 'hb-r' }, ed('span', x.l, `${p}.items.${i}.l`), h('div', {}, bar(x.v, `${p}.items.${i}.v`, ''), x.b != null ? bar(x.b, `${p}.items.${i}.b`, 'alt') : null)))),
          b.left ? h('div', { class: 'glg' }, h('span', {}, h('i', { class: 'k1' }), ed('span', b.left, `${p}.left`)), h('span', {}, h('i', { class: 'k2' }), ed('span', b.right, `${p}.right`))) : null);
      }
      case 'vbar': {
        const max = Math.max(...b.items.map((x) => x.v), 1);
        return card(b, p, h('div', { class: 'vb' }, b.items.map((x, i) => h('div', {}, ed('b', num(x.v), `${p}.items.${i}.v`), h('i', { style: `height:${(pct(x.v, max) * 0.72).toFixed(1)}%`, 'data-tip': `${x.l}: ${num(x.v)}` }), ed('span', x.l, `${p}.items.${i}.l`)))));
      }
      case 'banner': return h('section', { class: 'bcard bbanner', style: span(b) }, ed('b', b.big, `${p}.big`, { class: b.est ? 'est' : null }), h('div', {}, ed('strong', b.title, `${p}.title`), ed('span', b.text, `${p}.text`)));
      case 'cards': return card(b, p, h('div', { class: `bcs n${b.cols}`, style: `grid-template-columns:repeat(${b.cols},minmax(0,1fr))` }, b.items.map((x, i) => h('div', {}, h('div', {}, ed('strong', x.t, `${p}.items.${i}.t`), ed('span', x.d, `${p}.items.${i}.d`)), x.v ? ed('b', x.v, `${p}.items.${i}.v`, { class: b.est ? 'est' : null }) : null))));
      case 'table': return card(b, p, h('table', { class: 'btab' }, h('thead', {}, h('tr', {}, b.cols.map((c, i) => ed('th', c, `${p}.cols.${i}`)))), h('tbody', {}, b.rows.map((r, i) => h('tr', {}, r.map((c, j) => ed('td', c, `${p}.rows.${i}.${j}`)))))));
      case 'pills': return card(b, p, h('div', { class: 'gchips pills' }, b.items.map((x, i) => ed('span', x, `${p}.items.${i}`))));
      case 'notebar': return h('section', { class: 'bcard bnote', style: span(b) }, ed('b', b.k, `${p}.k`), h('div', {}, ed('strong', b.t, `${p}.t`), b.d ? ed('span', b.d, `${p}.d`) : null));
      case 'split': { const total = b.segs.reduce((a, x) => a + x.v, 0) || 1; return card(b, p, h('div', { class: 'gstack big' }, b.segs.map((s) => h('span', { class: `c-${s.c}`, style: `flex:${s.v / total} 0 0` }))), h('div', { class: 'glg' }, b.segs.map((s, i) => h('span', {}, h('i', { class: `c-${s.c}` }), ed('span', s.n, `${p}.segs.${i}.n`), editing ? ed('b', num(s.v), `${p}.segs.${i}.v`) : null)))); }
      case 'steps': return h('div', { class: 'tline', style: `${span(b)};grid-template-columns:repeat(${b.items.length},minmax(0,1fr))` }, b.items.map((x, i) => h('div', {}, h('em', {}, String(i + 1).padStart(2, '0')), ed('strong', x.t, `${p}.items.${i}.t`), ed('span', x.d, `${p}.items.${i}.d`))));
      case 'steps2': return card(b, p, h('ol', { class: 'num-list' }, b.items.map((x, i) => h('li', {}, h('em', {}, i + 1), ed('span', x, `${p}.items.${i}`)))));
      case 'textcard': return card(b, p, ed('p', b.text, `${p}.text`, { class: 'bdesc', style: 'margin:0' }));
      case 'hub': return card(b, p, h('div', { class: 'hub' }, h('div', {}, b.left.map((x, i) => ed('span', x, `${p}.left.${i}`, { class: 'l' }))), h('div', { class: 'c' }, ed('b', b.center, `${p}.center`), ed('small', b.sub, `${p}.sub`)), h('div', {}, b.right.map((x, i) => ed('span', x, `${p}.right.${i}`, { class: 'r' })))));
      case 'tiles': return card(b, p, tiles(b.items, `${p}.items`, b.cols || 3, b.tone || ''), segs(b, p), b.sub ? tiles(b.sub, `${p}.sub`, 4, 'mini') : null, chips(b.chips, `${p}.chips`), flow(b, p), notes(b, p));
      case 'ring': return card(b, p, h('div', { class: 'gring solo' }, ring(b, p).childNodes[0], ring(b, p).childNodes[1]), editing ? h('div', { class: 'ring-edit' }, 'Foiz: ', ed('b', num(b.percent), `${p}.percent`)) : null);
      case 'donut': return card(b, p, h('div', { class: 'pot wide' }, pie(b, p), h('div', { class: 'hl' }, b.items.map((x, i) => h('div', { class: color(x) }, h('i'), ed('span', x.l, `${p}.items.${i}.l`), h('span', { class: 'num' }, editing ? ed('b', num(x.v), `${p}.items.${i}.v`) : null, ed('small', x.p, `${p}.items.${i}.p`)))))));
      case 'ranks': return card(b, p, h('div', { class: 'ranks' }, b.items.map((x, i) => h('div', { class: color(x) }, ed('span', x.src, `${p}.items.${i}.src`, { class: 'src' }), ed('b', x.v, `${p}.items.${i}.v`), ed('small', x.l, `${p}.items.${i}.l`)))));
      case 'projects': return card(b, p, h('div', { class: 'gproj' }, b.items.map((x, i) => h('div', { class: color(x) }, ed('div', x.n, `${p}.items.${i}.n`, { class: 'cnt' }), ed('span', x.t, `${p}.items.${i}.t`), ed('div', x.a, `${p}.items.${i}.a`, { class: 'amt' })))));
      case 'growth': return card(b, p, b.from ? h('div', { class: 'ptot' }, h('div', { class: 'v' }, ed('span', b.from, `${p}.from`, { class: 'num' }), h('small', {}, '')), h('em', {}, '→'), h('div', { class: 'v nw' }, ed('span', b.to, `${p}.to`, { class: 'num gt' }), h('small', {}, '')), h('div', { class: 'x' }, ed('span', b.x, `${p}.x`), ed('small', b.xl, `${p}.xl`))) : null,
        h('div', { class: `prows ${b.wide ? 'wide' : ''}` }, b.items.map((x, i) => h('div', { class: `prow ${color(x)}`, 'data-tip': `${x.n}: ${fmt(x.a)} → ${fmt(x.b)}` }, ed('span', x.n, `${p}.items.${i}.n`, { class: 'nm' }), ed('span', num(x.a), `${p}.items.${i}.a`, { class: 'v21' }),
          h('div', { class: 'gtrack' }, h('div', { class: 'f' }), h('div', { class: 'o', style: `width:${pct(x.a, x.b).toFixed(1)}%` })), ed('span', num(x.b), `${p}.items.${i}.b`, { class: 'v26' }), h('span', { class: 'mx' }, x.a ? `×${(x.b / x.a).toFixed(1).replace('.', ',')}` : '—')))),
        h('div', { class: 'glg' }, h('span', {}, h('i', { class: 'hatch' }), b.la ? ed('span', b.la, `${p}.la`) : null), h('span', {}, h('i', { class: 'grad' }), b.lb ? ed('span', b.lb, `${p}.lb`) : null), ed('span', b.note, `${p}.note`)));
      case 'bars': {
        const max = Math.max(...b.items.map((x) => x.v), 1);
        return card(b, p, tiles(b.tops, `${p}.tops`, 4, 'soft'), h('div', { class: 'drows' }, b.items.map((x, i) => h('div', { class: `drow ${color(x)}` }, ed('span', x.n, `${p}.items.${i}.n`, { class: 'nm' }), h('div', { class: 'gtrack' }, h('div', { class: 'f', style: `width:${pct(x.v, max).toFixed(1)}%` })), ed('span', fmt(x.v), `${p}.items.${i}.v`, { class: 'v' }), ed('span', x.p, `${p}.items.${i}.p`, { class: 'mx' })))),
          b.note ? h('div', { class: 'glg' }, ed('span', b.note, `${p}.note`)) : null);
      }
      case 'rows': return card(b, p, b.big ? h('div', { class: 'ib' }, ed('span', b.big, `${p}.big`, { class: 'num gt' }), ed('small', b.bigt, `${p}.bigt`)) : null, chips(b.chips, `${p}.chips`),
        h('div', { class: `grows ${b.large ? 'large' : ''}` }, b.items.map((x, i) => h('div', { class: color(x) }, ed('span', x.v, `${p}.items.${i}.v`, { class: 'num' }), ed('span', x.t, `${p}.items.${i}.t`)))));
      case 'ba': return card(b, p, h('div', { class: 'ba' }, b.items.map((x, i) => h('div', { class: color(x) }, ed('small', x.l, `${p}.items.${i}.l`), h('div', { class: 'v' }, ed('span', x.o, `${p}.items.${i}.o`, { class: 'old' }), ed('span', x.n, `${p}.items.${i}.n`, { class: 'new' }), ed('span', x.d, `${p}.items.${i}.d`, { class: 'dl' })), h('div', { class: 'yrs' }, b.y1 ? ed('span', b.y1, `${p}.y1`) : null, b.y2 ? ed('span', b.y2, `${p}.y2`) : null)))));
      case 'rooms': return card(b, p, h('div', { class: 'ib' }, ed('span', b.big, `${p}.big`, { class: 'num gt' }), ed('small', b.bigt, `${p}.bigt`)), h('div', { class: 'rooms' }, b.items.map((x, i) => h('span', { class: color(x) }, ed('b', x.v, `${p}.items.${i}.v`), ed('span', x.t, `${p}.items.${i}.t`)))));
      case 'soon': return card(b, p, h('div', { class: 'gsoon' }, b.items.map((x, i) => h('div', { class: color(x) }, h('span', { class: 'ic' }, icon(x.ic)), ed('span', x.t, `${p}.items.${i}.t`)))));
      case 'events': return card(b, p, events(b, p));
      case 'flow': return card(b, p, h('div', { class: 'flow' }, b.items.map((x, i) => h('div', { class: `fs ${color(x, PALETTE[i % 6])}` },
        h('em', {}, i + 1), h('div', {}, ed('strong', x.t, `${p}.items.${i}.t`), x.d || editing ? ed('span', x.d, `${p}.items.${i}.d`) : null),
        x.v || editing ? ed('b', x.v, `${p}.items.${i}.v`, { class: 'fv' }) : null))));
      case 'xtable': return card(b, p, xtable(b, p));
      case 'trend': return card(b, p, trend(b, p));
      case 'counter': {
        const total = Math.max(0, Math.min(Number(b.total) || 0, 300)); const done = Math.max(0, Math.min(Number(b.done) || 0, total));
        return card(b, p, h('div', { class: 'cnt-top' }, h('b', { class: `num ${b.est ? 'est' : ''}` }, ed('span', num(b.done), `${p}.done`), done < total || editing ? [' / ', ed('span', num(b.total), `${p}.total`)] : null), ed('span', b.unit, `${p}.unit`)),
          h('div', { class: 'cells', role: 'img', 'aria-label': `${fmt(done)} / ${fmt(total)}` }, Array.from({ length: total }, (_, i) => h('i', { class: i < done ? 'on' : '', 'data-tip': `${i + 1}` }, i + 1))),
          b.note || editing ? ed('p', b.note, `${p}.note`, { class: 'bdesc' }) : null);
      }
      case 'doc': {
        const okUrl = /^https?:\/\/[^\s]+$/i.test(String(b.url || '').trim());
        return h('section', { class: 'bcard bdoc', style: span(b) }, h('span', { class: 'dico' }, icon('doc')),
          h('div', { class: 'dbody' }, h('div', { class: 'dmeta' }, ed('span', b.kind, `${p}.kind`, { class: 'bpill' }), ed('span', b.no, `${p}.no`), h('span', {}, '·'), ed('span', b.date, `${p}.date`)),
            ed('h2', b.title, `${p}.title`), ed('p', b.text, `${p}.text`, { class: 'bdesc' }),
            editing ? h('div', { class: 'durl' }, h('small', {}, 'Havola:'), ed('span', b.url || '', `${p}.url`)) : okUrl ? h('a', { class: 'btn dlink', href: b.url.trim(), target: '_blank', rel: 'noopener noreferrer', onclick: (e) => e.stopPropagation() }, icon('link'), 'Hujjatni ochish') : null));
      }
      case 'goal': return card(b, p, h('div', { class: 'goals' }, (b.items || []).map((x, i) => {
        const now = parseNum(x.now); const plan = parseNum(x.plan); const pv = plan ? Math.max(0, Math.min(100, (now / plan) * 100)) : 0;
        return h('div', { class: 'goal' },
          h('div', { class: 'gtop' }, ed('span', x.l, `${p}.items.${i}.l`), h('b', { class: x.est ? 'est' : null }, ed('span', editing ? x.now : gv(x.now), `${p}.items.${i}.now`), h('em', {}, ' → '), ed('span', editing ? x.plan : gv(x.plan), `${p}.items.${i}.plan`), x.unit != null ? [' ', ed('small', x.unit, `${p}.items.${i}.unit`)] : null)),
          h('div', { class: 'gbar', 'data-tip': `${fmt(pv, 1)}%` }, h('i', { style: `width:${pv}%` })),
          h('div', { class: 'gfoot' }, x.note != null ? ed('span', x.note, `${p}.items.${i}.note`) : h('span'), plan ? h('span', {}, `${tr('maqsadning')} ${fmt(pv, 1)}%`) : null));
      })));
      case 'resplan': return card(b, p, h('div', { class: 'resplan' },
        h('div', { class: 'rp-h' }, h('span'), ed('small', b.la, `${p}.la`), ed('small', b.lb, `${p}.lb`, { class: 'rp-b' })),
        (b.items || []).map((x, i) => h('div', { class: 'rp-row' },
          h('div', { class: 'rp-t' }, h('span', { class: 'tic' }, icon(x.ic || 'check')), ed('b', x.t, `${p}.items.${i}.t`)),
          ed('p', x.a, `${p}.items.${i}.a`), ed('p', x.b, `${p}.items.${i}.b`, { class: 'rp-b' })))));
      case 'slider': return slider(b, p);
      default: return null;
    }
  };
  let top = null; const body = [];
  blocks.forEach((b, n) => {
    if (b.type === 'head') {
      top = h('header', { class: 'bhead' }, h('img', { class: 'blogo', src: logoSrc(true), alt: S.cfg.org_name }),
        h('div', { class: 'ttl' }, ed('h1', b.title, `${n}.title`), ed('div', b.sub, `${n}.sub`, { class: 'bsub' })),
        b.goal ? h('div', { class: 'bgoal' }, h('small', {}, 'Maqsad:'), ed('span', b.goal, `${n}.goal`)) : b.meta ? h('div', { class: 'bmeta' }, ed('b', b.meta, `${n}.meta`), b.metaSub ? ed('small', b.metaSub, `${n}.metaSub`) : null) : null);
      if (!editing && act?.openOverview) {
        top.classList.add('clickable'); top.tabIndex = 0; top.setAttribute('role', 'button');
        top.setAttribute('aria-label', `${tr(b.title || '')}: ${tr('planshet haqida')}`);
        top.addEventListener('click', () => act.openOverview());
        top.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act.openOverview(); } });
      }
    } else {
      const el = blockBody(b, String(n));
      if (editing && el) (act.role === 'editor' && !ownBlock(b) ? decorateLite : decorateBlock)(el, b, n, act);
      if (!editing && el && act?.openDetail && !NO_DETAIL.has(b.type)) {
        el.classList.add('clickable'); el.tabIndex = 0; el.setAttribute('role', 'button');
        el.setAttribute('aria-label', `${tr(detailHead(b).title)}: ${tr('batafsil')}`);
        if (b.detail) el.classList.add('has-detail');
        el.addEventListener('click', () => act.openDetail(n));
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act.openDetail(n); } });
        const spec = ITEM_CLICK.has(b.type) ? (LISTS[b.type] || [])[0] : null;
        if (spec) [...el.querySelectorAll(spec.sel)].forEach((node, i) => {
          node.classList.add('item-click');
          node.title = tr('Shu bandning batafsil oynasi');
          node.addEventListener('click', (e) => { e.stopPropagation(); act.openDetail(n, null, i); });
        });
        if (b.type === 'donut') {
          // Bandga sichqoncha olib borilganda halqa markazida o'sha band ko'rinadi
          const lbl = el.querySelector('.gring .lbl > div');
          const keep = lbl ? [...lbl.childNodes].map((c) => c.textContent) : null;
          [...el.querySelectorAll('.hl > div')].forEach((node, i) => {
            node.addEventListener('mouseenter', () => { if (lbl) { lbl.children[0].textContent = fmt(b.items[i].v, 1); lbl.children[1].textContent = `${b.items[i].p || ''} · ${tr(b.items[i].l)}`; } });
            node.addEventListener('mouseleave', () => { if (lbl && keep) { lbl.children[0].textContent = keep[0]; lbl.children[1].textContent = keep[1]; } });
          });
        }
      }
      if (el) { el.__b = b; el.classList.toggle('sp12', (b._sp || 12) === 12); }
      body.push(el);
    }
  });
  const grid = editing ? h('div', { class: 'b-grid' }, body, h('button', { type: 'button', class: 'badd', onclick: act.addBlock }, '+ ', "Yangi bo'lim qo'shish"))
    : h('div', { class: 'b-grid auto' }, body);
  if (!editing) {
    gridObserver?.observe(grid);
    /* Sahifaga qo'yilishi bilan darhol hisoblanadi (yashirin oynada kuzatuvchi kechikishi mumkin) */
    let tries = 0;
    const first = () => {
      if (grid.__w != null) return;
      if (!grid.isConnected) { if ((tries += 1) < 40) setTimeout(first, 25); return; }
      grid.__w = grid.clientWidth; layoutGrid(grid);
    };
    queueMicrotask(first);
  }
  return h('article', { class: `board ${blocks.find((x) => x.type === 'head')?.compact ? 'compact' : ''}`, 'data-edit': editing || null }, h('div', { class: 'b-inner' }, top, grid,
    h('footer', { class: 'bfoot' }, h('span', {}, `${S.cfg.org_name} · 2026`))));
}
function setPath(root, path, text) {
  const keys = path.split('.');
  let obj = root;
  keys.slice(0, -1).forEach((k) => { obj = obj[k]; });
  const last = keys.at(-1);
  const before = obj[last];
  obj[last] = typeof before === 'number' ? (Number(text.replace(/\s/g, '').replace(',', '.')) || 0) : text.trim();
  const shown = typeof before === 'number' ? before !== obj[last] : String(before).trim() !== obj[last];
  if (shown) { delete obj.est; delete root[keys[0]].est; }
}
function countUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('.num').forEach((el) => {
    if (el.children.length || !/^\d[\d ]*$/.test(el.textContent) || el.isContentEditable) return;
    const end = Number(el.textContent.replace(/\s/g, ''));
    if (end < 10) return;
    const t0 = performance.now();
    const step = (t) => { const k = 1 - (1 - Math.min((t - t0) / 1000, 1)) ** 3; el.textContent = fmt(Math.round(end * k)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function fitBoard() {
  document.querySelectorAll('#app .board, .present .board, dialog.detail .board').forEach((board) => {
    const inner = board.firstChild; const full = document.fullscreenElement === board || !!board.closest('.present');
    const W = full ? innerWidth : board.clientWidth;
    if (!W || W < 900) { inner.style.zoom = ''; return; }
    let z = W / 1280;
    inner.style.zoom = z.toFixed(4);
    if (full) {
      for (let k = 0; k < 4; k += 1) {
        const next = Math.max(0.5, Math.min(W / 1280, z * innerHeight / inner.getBoundingClientRect().height));
        if (Math.abs(next - z) < 0.004) break;
        z = next; inner.style.zoom = z.toFixed(4);
      }
    }
  });
}
document.addEventListener('fullscreenchange', fitBoard);
window.addEventListener('resize', fitBoard);
document.addEventListener('pointermove', (e) => {
  const c = e.target.closest?.('.bcard');
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
});
function stepBoard(delta) {
  const id = Number(location.hash.replace('#p-', '')) || S.boards[0]?.id;
  const i = S.boards.findIndex((b) => b.id === id);
  const next = S.boards[(i + delta + S.boards.length) % S.boards.length];
  if (next) go(`/planshetlar#p-${next.id}`);
}
document.addEventListener('keydown', (e) => {
  if (appPath() !== '/planshetlar' || document.fullscreenElement || document.querySelector('.present') || document.querySelector('[data-edit], dialog[open]') || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') stepBoard(1);
  if (e.key === 'ArrowLeft') stepBoard(-1);
});
/* Planshetdagi ko'rsatkichga ulangan qiymatlar soni. */
function linkCount(node) {
  if (Array.isArray(node)) return node.reduce((a, x) => a + linkCount(x), 0);
  if (!node || typeof node !== 'object') return 0;
  return Object.entries(node).reduce((a, [k, v]) => a + (k === 'link' && v && typeof v === 'object' ? Object.keys(v).length : linkCount(v)), 0);
}
/* Boshqa tilda kiritilgan matnlar: saqlashda o'zbek lotinga o'giriladi (manba), kiritilgan til esa qo'lda yozilgan tarjima bo'lib qoladi. */
const notePending = (text) => { if (S.lang !== 'lat' && text.trim()) (S.trPending ||= new Map()).set(text.trim(), S.lang); };
function replaceStrings(node, map) {
  if (Array.isArray(node)) node.forEach((v, i) => { if (typeof v === 'string' && map.has(v.trim())) node[i] = map.get(v.trim()); else replaceStrings(v, map); });
  else if (node && typeof node === 'object') Object.entries(node).forEach(([k, v]) => { if (k === 'link') return; if (typeof v === 'string' && map.has(v.trim())) node[k] = map.get(v.trim()); else replaceStrings(v, map); });
}
async function resolvePending(draft) {
  const pend = [...(S.trPending || new Map())];
  if (!pend.length) return;
  const map = new Map();
  for (const lang of new Set(pend.map(([, l]) => l))) {
    const texts = pend.filter(([, l]) => l === lang).map(([t]) => t);
    const { texts: out } = await api('/api/translate', 'POST', { lang, texts });
    texts.forEach((t, i) => {
      const lat = String(out[i] || t).trim(); map.set(t, lat);
      S.customDraft = S.customDraft || {};
      S.customDraft[lat] = { ...(S.customDraft[lat] || {}), [lang]: t };
    });
  }
  replaceStrings(draft, map);
}
/* Bloklar tahrirlagichi: planshet va batafsil oyna uchun umumiy (getRoot - bloklar ro'yxati). */
function blockEditor(getRoot, holder, repaint) {
  const sync = () => {
    const draft = getRoot();
    holder.querySelectorAll('[data-path]').forEach((el) => {
      const { src, shown, path } = el.dataset; const text = el.textContent.trim();
      if (src == null) { setPath(draft, path, el.textContent); if (S.lang !== 'lat' && /\p{L}{2}/u.test(text)) notePending(text); return; }
      if (text === shown) return;
      if (S.lang === 'cyr' || S.trOn) { setPath(draft, path, text); notePending(text); return; }
      if (/^(Yangi|Izoh|Birinchi|Ikkinchi|Uchinchi|Sarlavha|Asosiy fikr|Matningizni|\d-bosqich|Ustun)/.test(src)) { setPath(draft, path, text); return; }
      S.customDraft = S.customDraft || {};
      S.customDraft[src] = { ...(S.customDraft[src] || {}), [S.lang]: text };
    });
    draft.filter((b) => b.type === 'donut').forEach((b) => {
      const total = b.items.reduce((a, x) => a + (x.v || 0), 0);
      b.items.forEach((x) => { if (String(x.p).endsWith('%')) x.p = fp(x.v || 0, total); });
    });
  };
  const mutate = (fn) => { sync(); fn(); repaint(); };
  const specOf = (b, key) => LISTS[b.type].find((l) => l.key === key);
  const act = {
    addItem: (n, key) => mutate(() => {
      const b = getRoot()[n]; const list = b[key];
      list.push(specOf(b, key).make(b, list));
      (act.newPaths ||= new Set()).add(`${n}.${key}.${list.length - 1}`);
      if (b.type === 'stats' && b.cols === list.length - 1 && b.cols < 6) b.cols += 1;
    }),
    removeItem: (n, key, i) => mutate(() => {
      const b = getRoot()[n]; b[key].splice(i, 1);
      if (b.type === 'stats' && b.cols > b[key].length) b.cols = Math.max(1, b[key].length);
    }),
    extra: (n, run) => mutate(() => run(getRoot()[n])),
    move: (n, d) => mutate(() => { const draft = getRoot(); const j = n + d; if (draft[j] && draft[j].type !== 'head') [draft[n], draft[j]] = [draft[j], draft[n]]; }),
    span: (n, v) => mutate(() => { getRoot()[n].span = v; }),
    remove: (n) => mutate(() => { getRoot().splice(n, 1); }),
    linkMode: false,
    pickLink: (path) => {
      const { o, f } = ownerOf(getRoot(), path);
      openLinkPicker(o.link?.[f], (key) => mutate(() => setLink(getRoot(), path, key)), () => mutate(() => dropLink(getRoot(), path))).catch((e) => toast(e.message));
    },
    addBlock: () => openCatalog((block) => {
      mutate(() => getRoot().push(block));
      [...holder.querySelectorAll('.b-grid > *')].at(-2)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }),
    photo: async (n, i, key, file) => {
      try {
        const { url } = await api('/api/uploads', 'POST', { data: await shrinkPhoto(file) });
        mutate(() => { getRoot()[n].items[i][key] = url; });
        toast('Rasm yuklandi');
      } catch (e) { toast(e.message); }
    },
  };
  return { act, sync, mutate };
}

/* ---------- Batafsil oyna: planshet kartasi bosilganda ochiladi ---------- */
const NO_DETAIL = new Set(['head', 'section', 'slider', 'events', 'ref']);
const SUMMABLE = new Set(['hbar', 'vbar', 'donut', 'split', 'bars', 'rooms', 'projects']);
/* Bandlar bir butunning qismlarimi: turi mos va yig'indisi blokdagi umumiy songa (bo'lsa) teng. "rooms" bandlari odatda kesishadi (DSc, ayol, yosh). */
function partsOfWhole(b) {
  if (!SUMMABLE.has(b.type) || b.type === 'rooms') return false;
  const whole = parseNum(b.big ?? b.center);
  if (!whole) return true;
  const sum = blockItems(b).reduce((a, x) => a + (x.v || 0), 0);
  return Math.abs(sum - whole) <= whole * 0.02;
}
const parseNum = (v) => {
  if (typeof v === 'number') return v;
  const m = String(v ?? '').match(/-?\d[\d\s\u00a0]*(?:[.,]\d+)?/);
  return m ? Number(m[0].replace(/[\s\u00a0]/g, '').replace(',', '.')) : null;
};
/* Karta ichidagi qatorlar: nom, ko'rinadigan matn, son. */
function blockItems(b) {
  const pick = (list, l, v) => (list || []).map((x) => ({ l: typeof x === 'string' ? x : x[l], text: typeof x === 'string' ? '' : (typeof x[v] === 'number' ? fmt(x[v], 1) : String(x[v] ?? '')), v: typeof x === 'string' ? null : parseNum(x[v]), est: !!x.est }));
  const twoPeriod = b.type === 'hbar' && b.left && b.right && (b.items || []).length && b.items.every((i) => typeof i.b === 'number');
  switch (b.type) {
    case 'stats': case 'tiles': case 'hero': return pick(b.items, 'l', 'v');
    case 'hbar': return pick(b.items, 'l', twoPeriod ? 'b' : 'v');
    case 'vbar': case 'donut': case 'ranks': return pick(b.items, 'l', 'v');
    case 'split': return pick(b.segs, 'n', 'v');
    case 'growth': return pick(b.items, 'n', 'b');
    case 'projects': return pick(b.items, 't', 'n');
    case 'ba': return pick(b.items, 'l', 'n');
    case 'rooms': case 'rows': return pick(b.items, 't', 'v');
    case 'cards': return pick(b.items, 't', 'v');
    case 'bars': return pick(b.items, 'n', 'v');
    case 'table': return (b.rows || []).map((r) => ({ l: r[0], text: r.slice(1).join(' · '), v: parseNum(r.at(-1)) }));
    case 'pills': case 'steps2': return pick(b.items, 'l', 'v');
    case 'steps': case 'soon': return pick(b.items, 't', 'd');
    case 'flow': return pick(b.items, 't', 'v');
    case 'xtable': return (b.rows || []).map((r) => ({ l: r.c[0], text: r.c.slice(1).join(' · '), v: parseNum(r.c.at(-1)) }));
    case 'trend': return (b.series || []).map((x) => ({ l: x.n, text: fmt(x.v.at(-1), 1), v: Number(x.v.at(-1)) }));
    case 'counter': return [{ l: b.unit, text: Number(b.done) < Number(b.total) ? `${fmt(b.done)} / ${fmt(b.total)}` : fmt(b.total), v: Number(b.done) }];
    case 'goal': return (b.items || []).map((x) => ({ l: x.l, text: `${gv(x.now)} → ${gv(x.plan)}${x.unit ? ` ${x.unit}` : ''}`, v: parseNum(x.now), est: !!x.est }));
    case 'resplan': return (b.items || []).map((x) => ({ l: x.t, text: x.a, v: null }));
    case 'doc': return [{ l: b.kind, text: [b.no, b.date].filter(Boolean).join(' · '), v: null }];
    default: return [];
  }
}
function detailHead(b, fallback) {
  const items = blockItems(b).filter((x) => x.l);
  const title = b.title || b.k || b.t || b.label || fallback || items[0]?.l || 'Batafsil';
  let big = b.big ?? b.center ?? b.to ?? null; let unit = b.unit || b.bigt || b.sub || '';
  if (b.type === 'flow') { big = (b.items || []).length; unit = tr('ta bosqich'); }
  if (b.type === 'xtable') { big = (b.rows || []).length; unit = tr('ta qator'); }
  if (b.type === 'goal' && b.items?.length) { const g = b.items[0]; big = `${gv(g.now)} → ${gv(g.plan)}`; unit = g.unit ? `${g.unit} · ${tr(g.l)}` : tr(g.l); }
  if (b.type === 'resplan') { big = (b.items || []).length; unit = tr("ta yo'nalish"); }
  if (b.type === 'banner') { big = b.big ?? ''; unit = b.title || ''; }
  if (b.type === 'table' && (b.rows || []).length) { big = b.rows.length; unit = tr('ta qator'); }
  if (b.type === 'notebar' || b.type === 'textcard') { big = ''; unit = ''; }
  if (b.type === 'hub') { big = b.center || ''; unit = b.sub || ''; }
  if (['pills', 'steps', 'steps2', 'soon'].includes(b.type) && (b.items || []).length) { big = b.items.length; unit = tr('ta band'); }
  if (big === '' && ['notebar', 'textcard', 'banner', 'hub'].includes(b.type)) return { title, big: '', unit };
  if (big == null || big === '') {
    const nums = items.filter((x) => x.v != null);
    if (partsOfWhole(b) && nums.length > 1) { big = fmt(nums.reduce((a, x) => a + x.v, 0), 1); unit = 'jami'; }
    else if (items.length) { big = items[0].text || items.length; unit = items[0].text ? items[0].l : 'ta band'; }
    else big = '—';
  }
  return { title, big: String(big), unit };
}
/* Kartadagi ulangan ko'rsatkich kalitlari: {a+b} kabi shablonlardan olinadi. */


/* Tahrirlash rejimida: ulangan raqam yonida fakultetlar kesimini kiritish tugmasi (bir kalit uchun bitta tugma) */
function facButtons(holder, board) {
  const facs = S.values?._facs || [];
  if (!facs.length) return;
  const done = new Set();
  holder.querySelectorAll('[data-lkey]').forEach((el) => {
    const key = el.dataset.lkey;
    if (done.has(key) || /^(org|rank|oa|shift|sci)\./.test(key) || /%/.test(el.textContent)) return;
    done.add(key);
    const has = Object.values(S.values?._fac?.[key] || {}).some((v) => v != null);
    el.after(h('button', { type: 'button', class: `facbtn ${has ? 'on' : ''}`, title: tr('Fakultetlar kesimini kiritish'), 'aria-label': tr('Fakultetlar kesimini kiritish'),
      onclick: (e) => { e.stopPropagation(); editBoardFac(board, key); } }, icon('building')));
  });
}
async function editBoardFac(board, key) {
  S.indCache = S.indCache || await api('/api/indicators').catch(() => null);
  const facs = S.values?._facs || []; const cur = S.values?._fac?.[key] || {};
  const name = indName(key) || key;
  formDialog(`${tr(name)}: ${tr('fakultetlar kesimi')}`, facs.map((f, i) => ({ name: `f${i}`, label: f, type: 'number', value: cur[f] ?? '' })), 'Saqlash', async (v) => {
    const values = Object.fromEntries(facs.map((f, i) => [f, v[`f${i}`] === '' || v[`f${i}`] == null ? null : Number(String(v[`f${i}`]).replace(',', '.'))]));
    await api(`/api/boards/${board.id}/fac`, 'PUT', { key, values });
    S.values = await api('/api/values');
    document.querySelectorAll(`.facbtn`).forEach((b) => { if (b.previousElementSibling?.dataset?.lkey === key) b.classList.toggle('on', Object.values(values).some((x) => x != null)); });
    toast('Saqlandi');
  });
}
/* Ko'rsatkichning fakultetlar kesimi: har bir fakultet uchun qiymat (bo'sh qoldirilsa - kiritilmagan) */
function editFac(row, ind) {
  const facs = S.values?._facs || []; const cur = S.values?._fac?.[row.key] || {};
  formDialog(`${tr(ind.name)}: ${tr('fakultetlar kesimi')}`, facs.map((f, i) => ({ name: `f${i}`, label: f, type: 'number', value: cur[f] ?? '' })), 'Saqlash', async (v) => {
    const values = Object.fromEntries(facs.map((f, i) => [f, v[`f${i}`] === '' || v[`f${i}`] == null ? null : Number(String(v[`f${i}`]).replace(',', '.'))]));
    await api(`/api/rows/${row.id}/fac`, 'PUT', { values });
    S.values = await api('/api/values');
    toast('Saqlandi');
  });
}
/* ---------- Dinamika (oylik saqlangan davrlar), eskirgan ma'lumot, vazifalar, fakultet kesimi ---------- */
const parseStamp = (t) => { const m = String(t || '').match(/(\d{2})\.(\d{2})\.(\d{4})/); return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null; };
/* Kalitning davrlar bo'yicha qiymatlari (eng kamida 2 ta davr bo'lsa) */
function keySeries(k) {
  const sn = S.snaps; if (!sn || !sn.data?.[k]) return null;
  const pts = sn.periods.filter((p) => sn.data[k][p] != null).map((p) => ({ p, v: sn.data[k][p] }));
  return pts.length >= 2 ? pts : null;
}
function keyChange(k) {
  const pts = keySeries(k); if (!pts) return null;
  const a = pts.at(-2).v; const z = pts.at(-1).v;
  return { pts, a, z, d: z - a, pc: a ? ((z - a) / a) * 100 : null, next: z + (z - a) };
}
const spark = (pts) => {
  const vs = pts.map((x) => x.v); const lo = Math.min(...vs); const hi = Math.max(...vs); const W = 120; const H = 32;
  const xy = vs.map((v, i) => `${(i / (vs.length - 1)) * W},${H - 3 - (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * (H - 6)}`);
  return svg('svg', { class: 'spark', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, svg('polyline', { points: xy.join(' '), fill: 'none', 'stroke-width': 2 }));
};
function dynSection(keys, index) {
  const list = keys.map((k) => ({ k, c: keyChange(k) })).filter((x) => x.c).slice(0, 4);
  if (!list.length) return null;
  return dvCard('Dinamika', `${S.snaps.periods.length} ${tr('ta davr')} · ${tr("har oy avtomatik saqlanadi")}`, h('div', { class: 'dt-kpis' }, list.map(({ k, c }) => {
    const r = index[k]?.r; const name = r ? (r.is_main ? index[k].ind.name : r.label) : k;
    /* Joriy qiymat oynada boshqa joyda bor: bu yerda faqat o'zgarish, o'tgan davr va prognoz */
    return h('div', { class: 'card dt-kpi dyn-card' }, h('small', {}, tr(name)),
      h('b', { class: `dt-share ${c.d >= 0 ? 'up' : 'down'}` }, c.pc != null ? `${c.d >= 0 ? '↑ +' : '↓ '}${nf(c.pc)}%` : `${c.d >= 0 ? '+' : ''}${fmt(c.d, 1)}`),
      spark(c.pts), h('small', { class: 'muted' }, `${tr("o'tgan davr")} (${c.pts.at(-2).p}): ${fmt(c.a, 1)} · ${tr("shu sur'atda keyingisi")}: ${fmt(c.next, 1)}`), HISOB());
  })));
}
/* Eskirgan ma'lumot: oxirgi kiritish 90 kundan eski yoki topshirish muddatidan oldin yangilanmagan */
function staleInfo(keys) {
  const upd = S.values?._upd || {};
  const dates = keys.map((k) => parseStamp(upd[k])).filter(Boolean);
  if (!dates.length) return null;
  const last = new Date(Math.max(...dates));
  const days = Math.floor((Date.now() - last) / 864e5);
  const dl = S.settingsCache?.deadline ? new Date(S.settingsCache.deadline) : null;
  const missed = dl && Date.now() > dl.getTime() && last < new Date(dl.getTime() - 30 * 864e5);
  return days > 90 || missed ? { days, missed } : null;
}
/* Matnli kartalar uchun vazifalar: { t, s: done|doing|plan, due, who } */
const TASK_S = { done: 'bajarildi', doing: 'jarayonda', plan: 'reja' };
function taskSection(tasks) {
  if (!tasks?.length) return null;
  const done = tasks.filter((x) => x.s === 'done').length;
  return dvCard('Vazifalar', `${done} / ${tasks.length} ${tr('bajarildi')}`,
    h('div', { class: 'thin task-bar' }, h('i', { style: `width:${pct(done, tasks.length)}%` })),
    h('div', { class: 'dv-tasks' }, tasks.map((x) => h('div', { class: `t-${x.s || 'plan'}` }, h('span', { class: 'st' }, tr(TASK_S[x.s] || TASK_S.plan)), h('strong', {}, x.t),
      h('small', {}, [x.due ? `${tr('muddat')}: ${x.due}` : '', x.who ? `${tr("mas'ul")}: ${x.who}` : ''].filter(Boolean).join(' · '))))));
}
const parseTasks = (text) => text.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p[0]).map(([t, s, due, who]) => ({
  t, s: /bajar|done|✓/i.test(s || '') ? 'done' : /jarayon|doing/i.test(s || '') ? 'doing' : 'plan', ...(due ? { due } : {}), ...(who ? { who } : {}) }));
const tasksText = (tasks) => (tasks || []).map((x) => [x.t, TASK_S[x.s] || 'reja', x.due || '', x.who || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
/* Fakultetlar kesimi: ko'rsatkichlar sahifasida kiritilgan qiymatlar */
function facEntered(keys, index) {
  const F = S.values?._fac || {};
  for (const k of keys) {
    const m = F[k]; if (!m) continue;
    const items = Object.entries(m).filter(([, v]) => v != null).map(([t, v]) => ({ t, n: v, v: fmt(v, 1) }));
    if (items.length < 2) continue;
    const sum = items.reduce((a, x) => a + x.n, 0); const main = S.values?.[k];
    const name = index[k] ? (index[k].r.is_main ? index[k].ind.name : index[k].r.label) : k;
    return dvCard(`${tr('Fakultetlar kesimida')}: ${tr(name)}`, main ? `${tr('kiritilgan')} ${fmt(sum, 1)} / ${tr('jami')} ${fmt(main, 1)}` : `${items.length} ${tr('ta fakultet')}`, rankList(items));
  }
  return null;
}
/* ===================== Batafsil oyna: qo'shimcha tahlil bo'limlari ===================== */
/* Diagramma qatori, ustuni yoki jadval satri bosilganda o'sha bandning o'z oynasi ochiladi */
const ITEM_CLICK = new Set(['hbar', 'vbar', 'donut', 'table', 'ranks', 'projects', 'cards', 'rooms', 'split', 'growth', 'ba', 'goal']);
const HISOB = () => h('small', { class: 'calc' }, tr('hisoblangan'));
/* Formula kichik «i» belgisi ortida: bosilganda ochiladi, yana bosilsa yoki boshqa joy bosilsa yopiladi */
function fxTip(lines) {
  const list = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
  if (!list.length) return null;
  const pop = h('span', { class: 'fx-pop', role: 'tooltip', hidden: true }, h('b', {}, tr('Hisoblash formulasi')), list.map((t) => h('span', {}, t)));
  const btn = h('button', { type: 'button', class: 'fx-i', 'aria-label': tr('Hisoblash formulasi'), title: tr('Hisoblash formulasi'),
    onclick: (e) => {
      e.stopPropagation();
      const open = pop.hidden;
      document.querySelectorAll('.fx-pop').forEach((x) => { x.hidden = true; });
      pop.hidden = !open;
      if (open) setTimeout(() => document.addEventListener('click', () => { pop.hidden = true; }, { once: true }));
    } }, 'i');
  return h('span', { class: 'fx-wrap', onclick: (e) => e.stopPropagation() }, btn, pop);
}
const pureNum = (c) => /^[\s\d.,%+\-−–~≈]+[a-z%$]{0,3}\.?\s*$/i.test(String(c ?? '')) && parseNum(c) != null;
function itemBlock(blk, i) {
  const res = resolveLinks([blk])[0];
  if (blk.type === 'table') {
    const row = (res.rows || [])[i] || [];
    return { raw: { type: 'stats', span: 12, cols: Math.min(4, Math.max(1, row.length - 1)), title: String(row[0] ?? ''),
      items: (res.cols || []).slice(1).map((c, j) => ({ l: c, v: String(row[j + 1] ?? '—') })) }, ctx: { kind: 'table', blk: res, i } };
  }
  const items = blockItems(res);
  const it = items[i] || {};
  const rawItem = (blk.items || blk.segs || [])[i] || {};
  const tpl = rawItem.link ? (rawItem.link.v || rawItem.link.b || rawItem.link.n || rawItem.link.now || Object.values(rawItem.link)[0]) : null;
  const value = it.text || (it.v != null ? fmt(it.v, 1) : '—');
  return { raw: { type: 'stats', span: 12, cols: 1, title: tr(it.l || ''), items: [{ l: tr(res.title || ''), v: value, ...(tpl ? { link: { v: String(tpl) } } : {}) }] },
    ctx: { kind: 'item', blk: res, i, items } };
}
/* Ko'rsatkichlardan hisoblanadigan nisbatlar */
const RATIOS = [
  { keys: ['students.total', 'staff.total'], l: "1 o'qituvchiga talaba", f: (a, b) => a / b, d: 1, how: "talabalar ÷ professor-o'qituvchilar" },
  { keys: ['eq.books', 'students.total'], l: '1 talabaga adabiyot', f: (a, b) => a / b, d: 1, u: 'nusxa', how: "o'quv adabiyotlari ÷ talabalar" },
  { keys: ['students.total', 'eq.pc'], l: '1 kompyuterga talaba', f: (a, b) => a / b, d: 1, how: 'talabalar ÷ kompyuterlar' },
  { keys: ['students.total', 'seats.total'], l: "1 o'quv o'rniga talaba", f: (a, b) => a / b, d: 2, how: "talabalar ÷ o'quv o'rinlari" },
  { keys: ['dorm.beds', 'students.total'], l: "Yotoqxona bilan ta'minlash", f: (a, b) => (a / b) * 100, d: 1, u: '%', how: "yotoqxona o'rinlari ÷ talabalar × 100" },
  { keys: ['staff.dsc', 'staff.total'], l: 'Fan doktorlari ulushi', f: (a, b) => (a / b) * 100, d: 1, u: '%', how: "DSc ÷ professor-o'qituvchilar × 100" },
  { keys: ['women.total', 'staff.total'], l: "Ayol o'qituvchilar ulushi", f: (a, b) => (a / b) * 100, d: 1, u: '%', how: "ayollar ÷ professor-o'qituvchilar × 100" },
  { keys: ['students.master', 'students.total'], l: 'Magistrantlar ulushi', f: (a, b) => (a / b) * 100, d: 1, u: '%', how: 'magistrantlar ÷ talabalar × 100' },
  { keys: ['pub.total', 'staff.total'], l: "1 o'qituvchiga nashr", f: (a, b) => a / b, d: 2, how: "nashrlar ÷ professor-o'qituvchilar" },
  { keys: ['proj.local.sum', 'proj.local'], l: '1 mahalliy loyihaga o\'rtacha', f: (a, b) => a / b, d: 2, u: "mlrd so'm", how: 'mablag\' ÷ loyihalar soni' },
  { keys: ['proj.econ.sum', 'proj.econ'], l: '1 xo\'jalik shartnomasiga o\'rtacha', f: (a, b) => a / b, d: 2, u: "mlrd so'm", how: 'mablag\' ÷ shartnomalar soni' },
  { keys: ['admission.total', 'students.total'], l: 'Qabulning kontingentdagi ulushi', f: (a, b) => (a / b) * 100, d: 1, u: '%', how: 'qabul ÷ talabalar × 100' },
];
const FORMULA_TEXT = {
  'sci.potential': "Ilmiy salohiyat = (DSc + PhD) ÷ professor-o'qituvchilar × 100",
  'grad.total': 'Bitiruvchilar = band + sariq toifa + band emas',
};
function ratioCards(keys) {
  const V = S.values || {};
  const want = new Set(keys);
  return RATIOS.filter((r) => r.keys.some((k) => want.has(k)) && r.keys.every((k) => typeof V[k] === 'number' && V[k]))
    .map((r) => ({ ...r, val: r.f(V[r.keys[0]], V[r.keys[1]]) }));
}
function calcSection(keys, isNew) {
  const list = ratioCards(keys).filter((r) => isNew(Math.round(r.val * 10) / 10)).slice(0, 6);
  calcSection.shown = list;
  if (!list.length) return null;
  return [h('h3', { class: 'dv-sub' }, "Hisoblangan ko'rsatkichlar"), h('div', { class: 'dt-kpis' }, list.slice(0, 6).map((r) =>
    h('div', { class: 'card dt-kpi' }, h('small', {}, tr(r.l)), h('b', {}, `${fmt(r.val, r.d)}${r.u ? ` ${tr(r.u)}` : ''}`), h('small', { class: 'calc' }, tr('hisoblangan'), fxTip(`${tr(r.l)} = ${tr(r.how)}`)))))];
}
/* Hisob usuli: oynadagi avtomatik hisoblanadigan raqamlar qanday olingani */
function formulaOf(k, index, auto = new Set(S.values?._auto || [])) {
  if (FORMULA_TEXT[k]) return FORMULA_TEXT[k];
  if (auto.has(k) && index[k] && index[k].ind.rows.length > 1) return `${tr(index[k].ind.name)} = ${tr("ichki qatorlar yig'indisi")} (${index[k].ind.rows.slice(1).map((r) => tr(r.label)).join(' + ')})`;
  return null;
}
function methodLines(keys, index) {
  return [...new Set(keys.map((k) => formulaOf(k, index)).filter(Boolean))].slice(0, 8);
}
function methodSection(keys, index, shownRatios = null) {
  const auto = new Set(S.values?._auto || []);
  const lines = [];
  keys.forEach((k) => {
    if (FORMULA_TEXT[k]) lines.push(FORMULA_TEXT[k]);
    else if (auto.has(k) && index[k]) lines.push(`${tr(index[k].ind.name)} = ${tr("ichki qatorlar yig'indisi")} (${index[k].ind.rows.slice(1).map((r) => tr(r.label)).join(' + ')})`);
  });
  (shownRatios || ratioCards(keys)).forEach((r) => lines.push(`${tr(r.l)} = ${tr(r.how)}`));
  const uniq = [...new Set(lines)];
  return uniq.length ? dvCard('Hisob usuli', null, h('ul', { class: 'dv-method' }, uniq.slice(0, 8).map((t) => h('li', {}, t)))) : null;
}
/* Maqsadga yetish uchun: reja va hozirgi holat farqi; ilmiy salohiyat uchun kerakli darajali o'qituvchilar soni */
function allGoals(re) {
  const out = [];
  const visit = (blocks) => (blocks || []).forEach((x) => {
    if (x.type === 'goal') (x.items || []).forEach((g) => { if (re.test(`${g.l} ${x.title || ''}`)) out.push(g); });
    if (x.detail?.blocks) visit(x.detail.blocks);
  });
  (S.boards || []).forEach((bd) => visit(bd.blocks));
  return out;
}
function targetSection(b, keys) {
  const V = S.values || {};
  const rows = [];
  if ((keys.includes('sci.potential') || /salohiyat/i.test(b.title || '')) && V['staff.total']) {
    const have = (V['staff.dsc'] || 0) + (V['staff.phd'] || 0);
    const plans = [...new Set(allGoals(/salohiyat/i).map((g) => parseNum(g.plan)).filter((p) => p && p <= 100 && (p / 100) * V['staff.total'] > have))].sort((a, c) => a - c);
    plans.slice(0, 3).forEach((p) => rows.push(h('div', {}, h('b', {}, `+${Math.ceil((p / 100) * V['staff.total'] - have)} ${tr('nafar')}`),
      h('span', {}, `${fmt(p, 1)}% ${tr('ilmiy salohiyat uchun')}`), h('small', {}, `${tr("yana shuncha DSc yoki PhD darajali o'qituvchi kerak")} (${tr("o'qituvchilar")} ${fmt(V['staff.total'])})`), HISOB())));
  }
  if (b.type === 'goal') (b.items || []).forEach((g) => {
    const now = parseNum(g.now); const plan = parseNum(g.plan);
    if (now == null || !plan || now >= plan) return;
    rows.push(h('div', {}, h('b', {}, `+${fmt(plan - now, 1)}${g.unit ? ` ${tr(g.unit)}` : ''}`), h('span', {}, tr(g.l)),
      h('small', {}, `${gv(g.now)} → ${gv(g.plan)} · ${tr('bajarilgan')} ${fmt((now / plan) * 100, 1)}%`), HISOB()));
  });
  return rows.length ? dvCard('Maqsadga yetish uchun', null, h('div', { class: 'dv-target' }, rows)) : null;
}
/* Sarlavhadagi jami va qatorlar yig'indisi farq qilsa */
function mismatchSection(b) {
  if (!SUMMABLE.has(b.type) || b.type === 'rooms') return null;
  const whole = parseNum(b.big ?? b.center);
  const nums = blockItems(b).filter((x) => x.v != null);
  if (!whole || nums.length < 2 || /%/.test(String(b.big ?? b.center))) return null;
  const sum = nums.reduce((a, x) => a + x.v, 0);
  if (Math.abs(sum - whole) <= whole * 0.02 || sum > whole * 3 || sum < whole * 0.3) return null;
  return dvCard('Manbalar farqi', null, h('p', { class: 'note' }, `${tr('Kartadagi jami')}: ${fmt(whole, 1)} · ${tr("qatorlar yig'indisi")}: ${fmt(sum, 1)} · ${tr('farq')}: ${fmt(whole - sum, 1)} (${fp(Math.abs(whole - sum), whole)}). `,
    tr("Qatorlar to'liq emas yoki jami boshqa manbadan olingan.")));
}
/* Tuzilma xaritasi: har bir fakultet va undagi kafedralar (bitta katak - bitta kafedra) */
function structureMap(b, keys) {
  if (!keys.some((k) => /^org\./.test(k)) && !/kafedra/i.test(String(b.title || ''))) return null;
  const fb = (S.boards || []).find((x) => /^fakultetlar$/i.test(String(x.title).trim()));
  if (!fb) return null;
  const facs = fb.blocks.filter((x) => x.type === 'stats' && /fakultet/i.test(x.title || '')).map((x) => {
    const k = (x.items || []).find((i) => /kafedra/i.test(i.l || ''));
    return k ? { t: x.title, n: Math.round(parseNum(k.v) || 0) } : null;
  }).filter((x) => x && x.n > 0);
  if (facs.length < 2) return null;
  const total = facs.reduce((a, x) => a + x.n, 0);
  void total; /* jami kafedralar soni sarlavhada: bu yerda takrorlanmaydi */
  return dvCard('Tuzilma xaritasi', tr('bitta katak — bitta kafedra'),
    h('div', { class: 'dv-struct' }, facs.map((x, i) => h('div', {}, h('span', {}, tr(x.t)), h('div', { class: 'cells' }, Array.from({ length: x.n }, () => h('i', { style: `background:var(--${PALETTE[i % PALETTE.length]})` }))), h('b', {}, x.n)))));
}
/* Matnli kartalar uchun: shu planshetdagi raqamli kartalar (hozirgi holat) */
function boardNumbers(board, n, b) {
  if (!['banner', 'notebar', 'textcard', 'steps', 'steps2', 'soon', 'pills', 'flow', 'resplan', 'cards'].includes(b.type)) return [];
  if (b.type === 'cards' && blockItems(b).some((x) => x.v != null)) return [];
  const topics = blockTopics(b).map((t) => t.name);
  const rb = resolveLinks(board.blocks);
  const list = board.blocks.map((x, m) => ({ x, m })).filter(({ x, m }) => m !== n && !NO_DETAIL.has(x.type) && blockItems(rb[m]).some((i) => i.v != null))
    .map(({ m }) => ({ board, n: m, keys: [], head: detailHead(rb[m]), tp: blockTopics(rb[m]).map((t) => t.name) }));
  return list.filter((x) => x.tp.some((t) => topics.includes(t))).slice(0, 6);
}
/* Batafsil oynaning standart bloklari: kartadagi ko'rsatkichlarning bo'laklari ustunli diagramma va
   (bo'laklar jamini tashkil qilsa) halqa ko'rinishida. Hammasi ko'rsatkichga ulangan: qiymat o'zgarsa, oynada ham o'zgaradi. */
function indIndex() {
  const index = {};
  (S.indCache || []).forEach((d) => d.indicators.forEach((ind) => ind.rows.forEach((r) => { index[r.key] = { r, ind, d }; })));
  return index;
}
const CHART_TYPES = new Set(['vbar', 'hbar', 'donut', 'split', 'bars', 'rooms', 'ring', 'counter', 'growth', 'trend']);
/* Shu ko'rsatkichni ishlatadigan tayyor diagrammalar: avval shu planshetdan, keyin boshqa planshetlardan */
function chartsWithKeys(keys, board, skip) {
  const want = new Set(keys);
  const boards = [board, ...(S.boards || []).filter((x) => x.id !== board?.id)].filter(Boolean);
  const out = [];
  for (const bd of boards) {
    for (const x of bd.blocks || []) {
      if (out.length >= 2) return out;
      if (x === skip || !CHART_TYPES.has(x.type) || x.ref) continue;
      if (![...linkedKeys(x)].some((k) => want.has(k))) continue;
      const copy = structuredClone(x);
      ['detail', 'uid', 'owner', 'ref'].forEach((f) => delete copy[f]);
      copy.span = 6;
      if (bd.id !== board?.id) copy.desc = `${tr(bd.title)} ${tr('planshetidan')}`;
      if (!out.some((y) => JSON.stringify(y) === JSON.stringify(copy))) out.push(copy);
    }
  }
  return out;
}
/* Bo'laklar ichidan yig'indisi jamiga teng bo'lgan eng katta to'plam (halqa uchun) */
function wholeParts(subs, total) {
  if (!total || subs.length > 10) return null;
  let best = null;
  for (let m = 1; m < 1 << subs.length; m += 1) {
    const pick = subs.filter((_, i) => m & (1 << i));
    if (pick.length < 2 || (best && pick.length <= best.length)) continue;
    const sum = pick.reduce((a, r) => a + r.value, 0);
    if (Math.abs(sum - total) <= total * 0.005) best = pick;
  }
  return best;
}
function defaultDetailBlocks(raw, board = null, isTile = false, skip = raw) {
  const index = indIndex();
  const keys = [...linkedKeys(raw)].filter((k) => index[k]);
  // Katakcha uchun avval planshetdagi tayyor diagrammalar (masalan, talabalar soni -> "Talabalar ta'lim bosqichi" halqasi)
  if (isTile) { const found = chartsWithKeys(keys, board, skip); if (found.length) return found; }
  const out = [];
  const inds = [...new Map(keys.map((k) => [index[k].ind.id, index[k].ind])).values()];
  inds.slice(0, 2).forEach((ind) => {
    const main = ind.rows[0];
    const subs = ind.rows.slice(1).filter((r) => r.key && r.value != null && !/\.sum$|^(rank|part)\.|^oa\.(rank|uz|i10|mean|cited|oa$)/.test(r.key) && !keys.includes(r.key));
    if (subs.length < 2) return;
    out.push({ type: 'vbar', span: 6, title: ind.name, items: subs.map((r) => ({ l: r.label, v: r.value, link: { v: `{${r.key}}` } })) });
    const parts = wholeParts(subs, main?.value);
    if (parts) {
      out.push({ type: 'donut', span: 6, title: ind.name, center: fmt(main.value, 3), sub: 'jami', link: { center: `{${main.key}}` },
        items: parts.map((r, i) => ({ l: r.label, v: r.value, p: fp(r.value, main.value), c: PALETTE[i % PALETTE.length], link: { v: `{${r.key}}`, p: `{${r.key}%${main.key}}%` } })) });
    }
  });
  if (!out.length && !isTile) out.push(...chartsWithKeys(keys, board, skip));
  // Bo'laklari yo'q, lekin bir nechta ko'rsatkichli karta (masalan, "fakultet / kafedra"): ularni solishtiruvchi diagramma
  if (!out.length && keys.length >= 2) out.push({ type: 'vbar', span: 12, title: detailHead(resolveLinks([raw])[0]).title, items: keys.slice(0, 8).map((k) => ({ l: index[k].r.is_main ? index[k].ind.name : index[k].r.label, v: index[k].r.value, link: { v: `{${k}}` } })) });
  return out;
}
/* Oynaning asosiy qismi: kartochkali bloklarda standart diagrammalar (bo'lsa), qolganlarida blokning o'z tahlili (blockView).
   Qo'lda qo'shilgan bo'limlar asosiy qismni almashtirmaydi: kartochkali bloklarda standart diagrammalar o'rnida, boshqalarida uning ostida chiqadi. */
const USE_DEFAULT = new Set(['stats', 'cards', 'rooms', 'ranks', 'projects', 'pills', 'soon']);
function detailPlan(raw, board, isTile, skip = raw) {
  const useDefault = isTile || USE_DEFAULT.has(raw.type);
  const base = useDefault ? defaultDetailBlocks(raw, board, isTile, skip) : [];
  return { useDefault, base, showView: !useDefault || !base.length };
}
/* Karta ichidagi bitta katakcha (stats bandi) o'z batafsil oynasi uchun alohida blok sifatida */
const tileBlock = (item) => ({ type: 'stats', span: 12, cols: 1, items: [item], detail: item.detail });
function linkedKeys(node, out = new Set()) {
  if (Array.isArray(node)) { node.forEach((x) => linkedKeys(x, out)); return out; }
  if (!node || typeof node !== 'object') return out;
  Object.entries(node).forEach(([k, v]) => {
    if (k === 'link' && v && typeof v === 'object') Object.values(v).forEach((tpl) => (String(tpl).match(/\{[^}]+\}/g) || []).forEach((e) => (e.match(/[a-z][\w]*(?:\.[\w]+)+/gi) || []).forEach((key) => out.add(key))));
    else if (k !== 'detail') linkedKeys(v, out);
  });
  return out;
}
function periodFact(x) {
  if (!(x.type === 'hbar' && x.left && x.right && (x.items || []).length && x.items.every((i) => typeof i.b === 'number'))) return null;
  if (x.items.length <= 3) return [x.items.map((i) => `${tr(i.l)} ${fmt(Number(i.v) || 0, 1)} → ${fmt(i.b, 1)}`).join('; '), ` (${x.left} → ${x.right})`];
  const A = x.items.reduce((m, i) => m + (Number(i.v) || 0), 0); const B = x.items.reduce((m, i) => m + i.b, 0);
  return A ? [`${x.left} — ${fmt(A, 1)}`, ' → ', `${x.right} — ${fmt(B, 1)}`, ` (${B >= A ? '+' : ''}${fp(B - A, A)})`] : null;
}
function trendFacts(x) {
  if (x.type !== 'trend' || (x.labels || []).length < 2) return [];
  return (x.series || []).map((ser) => {
    const a = Number(ser.v[0]); const z = Number(ser.v.at(-1));
    return [tr(ser.n), ': ', `${x.labels[0]} — ${fmt(a, 1)}`, ' → ', `${x.labels.at(-1)} — ${fmt(z, 1)}`, a ? ` (${z >= a ? '+' : ''}${fp(z - a, a)})` : ''];
  });
}
const gv = (v) => (typeof v === 'number' ? fmt(v, 1) : String(v ?? ''));
const goalFacts = (x) => (x.type === 'goal' ? (x.items || []).map((g) => { const now = parseNum(g.now); const plan = parseNum(g.plan);
  return [tr(g.l), ': ', `${gv(g.now)} → ${gv(g.plan)}${g.unit ? ` ${tr(g.unit)}` : ''}`, plan ? ` (${tr('maqsadning')} ${fmt(Math.min(100, (now / plan) * 100), 1)}%)` : '']; }) : []);
function insights(b) {
  const items = blockItems(b).filter((x) => x.l && x.v != null);
  const out = [];
  const pf = periodFact(b); if (pf) out.push([tr('Jami'), ': ', ...pf]);
  out.push(...trendFacts(b), ...goalFacts(b));
  if (b.type === 'ba') (b.items || []).forEach((x) => out.push([x.l, ': ', String(x.o), ' → ', String(x.n), x.d ? ` (${x.d})` : '']));
  else if (b.type === 'growth') (b.items || []).forEach((x) => out.push([x.n, ': ', fmt(x.a), ' → ', fmt(x.b), x.a ? ` (×${(x.b / x.a).toFixed(1).replace('.', ',')})` : '']));
  else if (items.length > 1 && partsOfWhole(b)) {
    /* Qiymatlar va ulushlar tarkib diagrammasida bor: bu yerda faqat ulardan kelib chiqadigan yangi xulosalar */
    const sorted = [...items].sort((a, c) => c.v - a.v);
    const total = items.reduce((a, x) => a + x.v, 0);
    const [a, c] = sorted;
    if (c?.v > 0 && a.v / c.v >= 1.2) out.push([a.l, ' ', c.l, tr('dan'), ' ', `${nf(a.v / c.v)} `, tr('marta ko\'p')]);
    if (sorted.length >= 3 && total) out.push([tr('Eng katta 2 tasi birgalikda'), ': ', fp(a.v + c.v, total), ` ${tr('ulush')}`]);
    const low = sorted.filter((x) => total && x.v / total < 0.05);
    if (low.length && low.length < sorted.length) out.push([`${low.length} `, tr("ta qatorning har biri 5% dan kam"), ': ', low.map((x) => x.l).join(', ')]);
  }
  return out;
}
const indName = (k) => (k && S.indCache ? S.indCache.flatMap((d) => d.indicators).find((i) => i.rows.some((r) => r.key === k))?.name : null) || null;
/* Kartaning ichidan aynan shu ko'rsatkichga ulangan qatorni topadi: uning qiymati va nomi ko'rsatiladi. */
function matchHead(raw, res, keys) {
  const walk = (o, r) => {
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const f = walk(o[i], r?.[i]); if (f) return f; } return null; }
    if (!o || typeof o !== 'object') return null;
    if (o.link && typeof o.link === 'object') {
      const field = Object.keys(o.link).find((f) => keys.some((k) => String(o.link[f]).includes(k)));
      if (field && r) return { big: typeof r[field] === 'number' ? fmt(r[field], 1) : String(r[field] ?? '—'), title: tr(r.l || r.t || r.n || r.title || res.title || '') };
    }
    for (const [k, v] of Object.entries(o)) { if (k === 'link' || k === 'detail') continue; const f = walk(v, r?.[k]); if (f) return f; }
    return null;
  };
  return walk(raw, res);
}
/* Boshqa planshetlarda xuddi shu ko'rsatkichlarga ulangan kartalar. */
function sharedBlocks(excludeId, keys) {
  const out = [];
  if (!keys.size) return out;
  S.boards.forEach((bd) => {
    if (bd.id === excludeId) return;
    let rb = null;
    bd.blocks.forEach((x, n) => {
      if (NO_DETAIL.has(x.type)) return;
      const ks = [...linkedKeys(x)].filter((k) => keys.has(k));
      if (!ks.length) return;
      rb = rb || resolveLinks(bd.blocks);
      out.push({ board: bd, n, keys: ks, head: matchHead(x, rb[n], ks) || detailHead(rb[n]) });
    });
  });
  return out;
}
const openElsewhere = (bd, n) => { go(`/planshetlar#p-${bd.id}`); setTimeout(() => openDetail(bd, n).catch((e) => toast(e.message)), 450); };
function sharedSection(list, close, title = 'Boshqa planshetlarda') {
  if (!list.length) return null;
  return h('section', { class: 'card dt-shared' }, h('div', { class: 'title-row' }, h('h3', {}, title), h('small', { class: 'muted' }, `${list.length} ${tr('ta karta')}`)),
    h('div', { class: 'sh-grid' }, list.slice(0, 9).map((x) => h('button', { type: 'button', class: 'sh-card', onclick: () => { close(); openElsewhere(x.board, x.n); } },
      h('small', {}, tr(x.board.title)), h('b', {}, x.head.big), h('span', {}, tr(x.head.title))))));
}
/* ---------- Batafsil oyna: blok turiga mos ko'rinish ---------- */
/* Blok ichidagi bandlar: nom (t), ko'rinadigan qiymat (v), son (n), izoh (d), rang (c), belgi (ic). */
function dvItems(b) {
  const s = (x) => (x == null || x === '' ? '' : typeof x === 'number' ? fmt(x, 1) : String(x));
  const m = (list, f) => (list || []).map((x, i) => {
    const o = typeof x === 'string' ? { t: x } : { ...f(x), c: x.c, ic: x.ic, est: !!x.est };
    const raw = typeof x === 'object' && x ? (typeof x.v === 'number' ? x.v : typeof x.n === 'number' ? x.n : null) : null;
    return { ...o, i, n: raw ?? (o.v ? parseNum(o.v) : null) };
  });
  const L = b.items;
  switch (b.type) {
    case 'stats': case 'tiles': case 'hero': return m(L, (x) => ({ t: x.l, v: s(x.v), d: x.d }));
    case 'hbar': case 'vbar': case 'donut': return m(L, (x) => ({ t: x.l, v: s(x.v), d: x.p }));
    case 'ranks': return m(L, (x) => ({ t: x.l, v: s(x.v), d: x.src }));
    case 'cards': return m(L, (x) => ({ t: x.t, v: s(x.v), d: x.d }));
    case 'rows': case 'rooms': return m(L, (x) => ({ t: x.t, v: s(x.v) }));
    case 'projects': return m(L, (x) => ({ t: x.t, v: s(x.n), d: x.a }));
    case 'bars': return m(L, (x) => ({ t: x.n, v: s(x.v) }));
    case 'growth': return m(L, (x) => ({ t: x.n, v: `${s(x.a)} → ${s(x.b)}` })).map((x) => ({ ...x, n: null }));
    case 'ba': return m(L, (x) => ({ t: x.l, v: `${s(x.o)} → ${s(x.n)}`, d: x.d })).map((x) => ({ ...x, n: null }));
    case 'flow': return m(L, (x) => ({ t: x.t, v: s(x.v), d: x.d }));
    case 'soon': return m(L, (x) => ({ t: x.t }));
    case 'steps': return m(L, (x) => ({ t: x.t, d: x.d }));
    case 'pills': case 'steps2': return m(L, (x) => ({ t: x.l, v: s(x.v) }));
    case 'resplan': return m(L, (x) => ({ t: x.t, d: x.a }));
    case 'split': return m(b.segs, (x) => ({ t: x.n, v: s(x.v) }));
    case 'hub': return m([...(b.left || []), ...(b.right || [])], () => ({}));
    default: return [];
  }
}
/* Ustun sarlavhasini bosib tartiblanadigan jadval. Katak: {t: matn, v: son yoki null}. */
function sortTable(cols, rows) {
  let key = -1; let dir = -1; let painted = false;
  const body = h('tbody');
  const paint = () => {
    /* "Jami" qatori tartiblashda ham oxirida qoladi */
    const isTotal = (r) => /^(jami|umumiy|итого|всего|total)\b/i.test(String(r[0]?.t || '').trim());
    const list = key < 0 ? rows : [...rows.filter((r) => !isTotal(r)).sort((a, c) => {
      const x = a[key]; const y = c[key];
      return (x.v != null && y.v != null ? x.v - y.v : String(x.t).localeCompare(String(y.t))) * dir;
    }), ...rows.filter(isTotal)];
    body.replaceChildren(...list.map((r) => h('tr', {}, r.map((c) => h('td', { class: c.v != null ? 'num' : null }, c.t)))));
    if (painted) translate(body);
    painted = true;
  };
  const ths = cols.map((c, i) => h('th', {
    tabindex: 0, class: `sortable${rows[0]?.[i]?.v != null ? ' num' : ''}`, title: 'Tartiblash',
    onclick: () => { dir = key === i ? -dir : (rows[0]?.[i]?.v != null ? -1 : 1); key = i; ths.forEach((t) => t.removeAttribute('aria-sort')); ths[i].setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending'); paint(); },
    onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } },
  }, c));
  paint();
  return h('div', { class: 'dv-tablewrap' }, h('table', { class: 'btab dv-table' }, h('thead', {}, h('tr', {}, ths)), body));
}
const dvCard = (title, note, ...body) => h('section', { class: 'card dv-card' },
  h('div', { class: 'title-row' }, h('h3', { class: 'card-title' }, title), note ? h('small', { class: 'muted' }, note) : null), body);
/* Kartochkalar: belgi yoki tartib raqami, qiymat, nom, izoh. */
function dvTiles(items, numbered) {
  return h('div', { class: 'dv-tiles' }, items.map((x) => h('div', { class: `dv-tile c-${x.c || PALETTE[x.i % PALETTE.length]}` },
    h('span', { class: 'ic' }, x.ic && ICONS[x.ic] ? icon(x.ic) : numbered || !x.v ? String(x.i + 1) : icon('chart')),
    h('div', {}, x.v ? h('b', { class: x.est ? 'est' : null }, x.v) : null, h('strong', {}, x.t || ''), x.d ? h('span', {}, x.d) : null))));
}
/* Reyting ro'yxati: o'rin, nom, qiymat, ulush (yoki qo'shimcha izoh) va chiziq. Bandlar: {t, n, v?, note?} */
function rankList(items, { share = true, color, mark = null } = {}) {
  const total = items.reduce((a, x) => a + (x.n || 0), 0);
  const max = Math.max(...items.map((x) => x.n || 0), 1);
  const sorted = [...items].sort((x, y) => y.n - x.n);
  const LIMIT = 8;
  const box = h('div', { class: 'dv-rank' }, sorted.map((x, k) => h('div', { class: `${x.t === mark ? 'on' : ''} ${k >= LIMIT && sorted.length > LIMIT + 2 ? 'more' : ''}` },
    h('em', {}, k + 1), h('span', {}, x.t), h('b', { class: x.est ? 'est' : null }, x.v || fmt(x.n, 1)),
    h('small', {}, x.note ?? (share && total ? fp(x.n, total) : '')),
    h('i', { class: 'track' }, h('i', { style: `width:${pct(x.n, max)}%;background:${color || COLORS[items.indexOf(x) % COLORS.length]}` })))));
  if (sorted.length <= LIMIT + 2) return box;
  const btn = h('button', { type: 'button', class: 'btn sm dv-all', onclick: () => { box.classList.toggle('open'); btn.textContent = box.classList.contains('open') ? tr('Yig\'ish') : `${tr('Hammasi')} (${sorted.length})`; } }, `${tr('Hammasi')} (${sorted.length})`);
  return h('div', {}, box, btn);
}
/* Bir nechta ko'rsatkich: tab bilan tanlanadi, har biri kattadan kichikka. groups: [{name, items}] */
function compareTabs(groups, est) {
  const holder = h('div');
  const tabs = groups.map((g, i) => h('button', { type: 'button', class: 'dv-tab', 'aria-pressed': String(i === 0), onclick: () => pick(i) }, g.name));
  const pick = (i) => {
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
    holder.replaceChildren(rankList(groups[i].items, { share: !/%|kpi|reyting|o'rin/i.test(groups[i].name), color: COLORS[i % COLORS.length] }));
    translate(holder);
  };
  pick(0);
  return [groups.length > 1 ? h('div', { class: 'dv-tabs', role: 'group' }, tabs) : null, holder,
  ];
}
/* Mavzular: blok matnidan aniqlanadi. col - "Fakultetlar" jadvalidagi mos ustun, dims - tahlil uchun kerakli kesimlar. */
const D = (name, re) => [name, re];
const TOPICS = [
  { name: 'Ilmiy salohiyat', re: /ilmiy salohiyat|\bdsc\b|\bphd\b|ilmiy daraja|doktorant|himoya/i, col: /dsc|phd/i, ratio: /o'qituvchi/i,
    dims: [D('Fakultetlar kesimida', /fakultet/i), D('Ilmiy daraja va unvon', /dsc|phd|unvon|daraja/i), D("Jins bo'yicha", /jins|ayol|erkak/i), D("Yosh bo'yicha", /yosh/i), D('Yillar dinamikasi', /20\d\d|yillar|dinamika/i), D('Maqsad (reja)', /maqsad|reja/i)] },
  { name: 'Professor-o\'qituvchilar', re: /o'qituvchi|professor|kadr|xodim/i, col: /o'qituvchi/i,
    dims: [D('Fakultetlar kesimida', /fakultet/i), D("Ilmiy daraja bo'yicha", /dsc|phd|daraja/i), D("Jins bo'yicha", /jins|ayol|erkak/i), D("Yosh bo'yicha", /yosh/i), D("Lavozim bo'yicha", /lavozim|dotsent|assistent|katta o'qituvchi/i), D("Shtat turi (asosiy / o'rindosh)", /o'rindosh|soatbay|shtat/i)] },
  { name: 'Talabalar', re: /talaba|kontingent|bakalavr|magistratura|ta'lim shakl|ta'lim bosqich/i, col: /talaba/i,
    dims: [D('Fakultetlar kesimida', /fakultet/i), D("Ta'lim bosqichi bo'yicha", /bakalavr|magistr/i), D("Ta'lim shakli bo'yicha", /kunduzgi|sirtqi|kechki|masofaviy/i), D("Jins bo'yicha", /jins|qiz|ayol|erkak/i), D("Kurslar bo'yicha", /\bkurs/i), D("Hududlar bo'yicha", /viloyat|hudud/i), D("To'lov turi (grant / kontrakt)", /grant|kontrakt/i)] },
  { name: 'Ilmiy nashrlar', re: /nashr|maqola|scopus|ilmiy ish|monografiya|patent/i, col: /nashr|maqola/i,
    dims: [D('Fakultetlar kesimida', /fakultet/i), D('Yillar dinamikasi', /20\d\d|yillar/i), D('Bazalar (Scopus / WoS)', /scopus|wos|web of science/i), D("Nashr turi bo'yicha", /monografiya|darslik|qo'llanma|maqola|patent/i), D('Iqtiboslar', /iqtibos|h-indeks/i)] },
  { name: 'Bitiruvchilar', re: /bitiruvchi|bandlik|ish bilan ta'min/i,
    dims: [D('Fakultetlar kesimida', /fakultet/i), D("Bandlik turi bo'yicha", /yuridik|o'zini o'zi|tadbirkor|bandlik tur/i), D("Sohalar bo'yicha", /soha/i), D("Oylar bo'yicha dinamika", /yanvar|avgust|sentabr|oktabr|oy/i), D("Hududlar bo'yicha", /viloyat|hudud/i)] },
  { name: 'Qabul', re: /qabul|ariza/i,
    dims: [D("Yo'nalishlar bo'yicha", /yo'nalish|fakultet/i), D("Hududlar bo'yicha", /viloyat|hudud/i), D('Grant / kontrakt', /grant|kontrakt/i), D('Yillar dinamikasi', /20\d\d|dinamika/i), D("O'tish bali", /ball/i)] },
  { name: 'Moliya', re: /mlrd|mln|so'm|kontrakt|tushum|byudjet|budjet|moliya|\$/i,
    dims: [D("Manbalar bo'yicha", /manba|grant|shartnoma|budjet|byudjet/i), D('Yillar dinamikasi', /20\d\d|dinamika/i), D('Reja va ijro', /reja|ijro/i), D('Fakultetlar kesimida', /fakultet/i)] },
  { name: 'Xalqaro hamkorlik', re: /xalqaro|xorij|hamkor|erasmus|stajirovka|reyting/i,
    dims: [D("Davlatlar bo'yicha", /davlat|mamlakat/i), D('Hamkor oliygohlar', /universitet|oliygoh/i), D('Yillar dinamikasi', /20\d\d|dinamika/i), D("Dasturlar bo'yicha", /dastur|loyiha/i)] },
];
const blockText = (b) => [b.title, b.k, b.t, b.label, b.sub, b.bigt, b.unit, ...dvItems(b).map((x) => `${x.t} ${x.d || ''}`), ...(Array.isArray(b.cols) ? b.cols : []), ...(Array.isArray(b.rows) ? b.rows.map((r) => (Array.isArray(r) ? r[0] : r?.c?.[0])) : [])].filter(Boolean).join(' ');
/* Mavzu kartaning sarlavhasidan aniqlanadi (ichidagi qator nomlari emas: "Talabalar maqolalari" talabalar soni haqida emas) */
function blockTopics(b) {
  const t = [b.title, b.k, b.label, b.sub, b.bigt, b.unit, detailHead(b).title].filter((x) => typeof x === 'string').join(' ');
  return TOPICS.filter((x) => x.re.test(t)).slice(0, 2);
}
/* "Fakultetlar" planshetidagi jadval: birinchi ustuni fakultet bo'lgan jadval */
function facultyTable(colRe) {
  const found = [];
  for (const bd of S.boards || []) for (const x of bd.blocks || []) {
    if (x.type === 'table' && Array.isArray(x.cols) && /fakultet/i.test(String(x.cols[0] || '')) && (x.rows || []).length >= 3
      && x.cols.some((c, k) => k > 0 && colRe.test(c))) found.push({ board: bd, t: x });
  }
  return found.find((x) => /fakultet/i.test(x.board.title)) || found[0] || null;
}
function facultySection(b, board, close) {
  const topic = blockTopics(b).find((x) => x.col);
  if (!topic) return null;
  const ft = facultyTable(topic.col);
  if (!ft || ft.board.id === board.id) return null;
  const j = ft.t.cols.findIndex((c, k) => k > 0 && topic.col.test(c));
  const jr = topic.ratio ? ft.t.cols.findIndex((c, k) => k > 0 && topic.ratio.test(c)) : -1;
  const items = ft.t.rows.map((r) => {
    const n = parseNum(r[j]); const base = jr > 0 ? parseNum(r[jr]) : null;
    return n == null ? null : { t: String(r[0]), n, v: String(r[j]), note: base ? `${nf(pct(n, base))}%` : undefined };
  }).filter(Boolean);
  if (items.length < 2) return null;
  return dvCard(`${tr('Fakultetlar kesimida')}: ${tr(ft.t.cols[j])}`, jr > 0 ? `${tr("o'ngda")}: ${tr(ft.t.cols[j])} / ${tr(ft.t.cols[jr])}` : `${items.length} ${tr('ta fakultet')}`,
    rankList(items, { share: jr < 0 }),
    h('div', { class: 'dv-row' }, h('span'),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { close(); go(`/planshetlar#p-${ft.board.id}`); } }, tr(ft.board.title), ' ', icon('arrow'))));
}
/* Mavzusi bir xil, boshqa planshetlardagi raqamli kartalar (ko'rsatkich orqali ulanmaganlar ham). */
function relatedByTopic(b, board, exclude = []) {
  const topics = blockTopics(b).map((x) => x.name);
  if (!topics.length) return [];
  const skip = new Set(exclude.map((x) => `${x.board.id}:${x.n}`));
  const out = [];
  (S.boards || []).forEach((bd) => {
    if (bd.id === board.id) return;
    let rb = null;
    bd.blocks.forEach((x, n) => {
      if (NO_DETAIL.has(x.type) || skip.has(`${bd.id}:${n}`) || !blockItems(x).some((i) => i.v != null)) return;
      const tp = blockTopics(x).map((t) => t.name);
      if (!tp.length || tp[0] !== topics[0]) return;
      rb = rb || resolveLinks(bd.blocks);
      out.push({ board: bd, n, keys: [], head: detailHead(rb[n]) });
    });
  });
  return out.slice(0, 6);
}
/* Tahlil uchun kerakli kesimlar: shu kartada, uning oynasida yoki ulangan ko'rsatkichlarda bor-yo'qligi */
function dimsSection(b, raw, extra, hasFaculty) {
  const topics = blockTopics(b);
  if (!topics.length) return null;
  const pool = [blockText(b), ...(raw.detail?.blocks ? resolveLinks(raw.detail.blocks).map(blockText) : []), extra].join(' \n ');
  const seen = new Set();
  const dims = topics.flatMap((tp) => tp.dims).filter(([n]) => !seen.has(n) && seen.add(n))
    .map(([n, re]) => ({ n, ok: n === 'Fakultetlar kesimida' ? hasFaculty || re.test(pool) : re.test(pool) }));
  const ok = dims.filter((x) => x.ok).length;
  return dvCard("Ma'lumot kesimlari", `${ok} / ${dims.length} ${tr('mavjud')}`,
    h('div', { class: 'dv-dims' }, dims.map((x) => h('span', { class: x.ok ? 'ok' : null }, x.ok ? icon('check') : h('i'), x.n))),
    ok < dims.length ? h('p', { class: 'note' }, "Belgilanmaganlari hali kiritilmagan: ular qo'shilsa, tahlil to'liqroq bo'ladi.") : null);
}
function blockView(b, raw, withKpis, headBig = '') {
  const out = [];
  const items = dvItems(b).filter((x) => x.t);
  const nums = items.filter((x) => x.n != null);
  const twoPeriod = b.type === 'hbar' && b.left && b.right && (b.items || []).length && b.items.every((i) => typeof i.b === 'number');
  /* Bayonot bloklari: maqsad, shior, matn */
  if (['banner', 'notebar', 'textcard'].includes(b.type)) {
    const big = b.type === 'notebar' ? b.k : null; /* banner raqami sarlavhada: qayta yozilmaydi */
    const title = b.type === 'notebar' ? b.t : b.title;
    out.push(h('section', { class: 'card dv-hero' }, big ? h('b', { class: b.est ? 'est' : null }, big) : h('span', { class: 'ic' }, icon('info')),
      h('div', {}, title ? h('strong', {}, title) : null, h('p', {}, b.text || b.d || ''))));
    return out;
  }
  /* Ikki davr: qiymatlar, o'zgarish va jadval */
  if (twoPeriod) {
    const rows = b.items.map((x) => ({ label: x.l, a: Number(x.v) || 0, b: x.b }));
    {
      const A = rows.reduce((s, x) => s + x.a, 0); const B = rows.reduce((s, x) => s + x.b, 0);
      const up = rows.filter((x) => x.b > x.a).map((x) => tr(x.label)); const down = rows.filter((x) => x.b < x.a).map((x) => tr(x.label));
      const k = (l, v, note, calc) => h('div', { class: 'card dt-kpi' }, h('small', {}, l), h('b', {}, v), note ? h('small', { class: 'muted' }, note) : null, calc ? HISOB() : null);
      const sg = (v) => (v >= 0 ? '+' : '');
      out.push(h('div', { class: 'dt-kpis' },
        rows.length > 1 ? [k(b.left, fmt(A, 1), tr('jami')), numsIn(headBig ?? '').includes(Math.round(B * 10) / 10) ? null : k(b.right, fmt(B, 1), tr('jami')), k('Farq', `${sg(B - A)}${fmt(B - A, 1)}`, A ? `${sg(B - A)}${fp(B - A, A)}` : null, true)] : null,
        up.length ? k("O'sganlar", up.length, up.join(', ')) : null,
        down.length ? k('Kamayganlar', down.length, down.join(', ')) : null,
        rows.length > 1 && A > 0 && B > 0 ? k("Shu sur'atda davom etsa", fmt(B * (B / A), 1), `${tr('keyingi davr')}`, true) : null));
    }
    out.push(dvCard(`${b.left} → ${b.right}`, `${rows.length} ${tr('ta qator')}`, compareBars(rows, [b.left, b.right])));
    /* Ulush o'zgarishi: har bir qatorning jamidagi ulushi ikki davrda, farqi foiz punktda */
    const tA = rows.reduce((s, x) => s + x.a, 0); const tB = rows.reduce((s, x) => s + x.b, 0);
    const pp = (x) => pct(x.b, tB) - pct(x.a, tA);
    const sign = (v) => (v >= 0 ? '+' : '');
    /* Qiymatlar yuqoridagi diagrammada: jadvalda faqat o'zgarish va ulush o'zgarishi */
    out.push(dvCard("O'zgarish", 'Ustunni bosing: tartiblanadi', sortTable(['Nomi', "O'zgarish", `${tr('Ulush')}: ${b.left} → ${b.right}`], rows.map((x) => [
      { t: x.label },
      { t: `${sign(x.b - x.a)}${fmt(x.b - x.a, 1)}${x.a ? ` (${sign(x.b - x.a)}${fp(x.b - x.a, x.a)})` : ''}`, v: x.b - x.a },
      { t: rows.length > 1 && tA && tB ? `${fp(x.a, tA)} → ${fp(x.b, tB)} (${sign(pp(x))}${nf(pp(x))} ${tr('f.p.')})` : '—', v: rows.length > 1 && tA && tB ? pp(x) : null }]))));
    return out;
  }
  /* Qismlarga bo'linadigan sonlar: tarkib, reyting, jadval */
  /* Qismlarga bo'linadigan sonlar: bitta ko'rinish. 8 tagacha qator - tarkib diagrammasi (kattadan kichikka, qiymat va ulush bilan),
     ko'proq bo'lsa - reyting ro'yxati. Har bir raqam oynada bir marta chiqadi. */
  if (partsOfWhole(b) && nums.length >= 2) {
    const total = nums.reduce((a, x) => a + x.n, 0);
    const sorted = [...nums].sort((x, y) => y.n - x.n);
    if (nums.length <= 8) {
      const segs = sorted.map((x) => ({ label: x.t, value: x.n }));
      out.push(dvCard('Tarkibi', null, h('div', { class: 'dv-pie wide' }, donut(segs, String(nums.length), tr('ta qator')), legend(segs, total))));
    } else out.push(dvCard('Kattadan kichikka', `${nums.length} ${tr('ta qator')}`, rankList(sorted)));
    return out;
  }
  /* Jadval: ustunni tanlab solishtirish va to'liq, tartiblanadigan jadval */
  if (b.type === 'table' && (b.rows || []).length) {
    const body = b.rows.filter((r) => !/^(jami|umumiy)\b/i.test(String(r[0] || '').trim()));
    /* Solishtirish faqat sof sonli ustunlarda: "67 nafar g'olib" va "18 ta" kabi har xil birlikdagi qatorlar bir-biriga solishtirilmaydi */
    const pure = (c) => /^[\s\d.,%+\-−–~≈]+[a-z%$]{0,3}\.?\s*$/i.test(String(c ?? '')) && parseNum(c) != null;
    const numCols = (b.cols || []).map((c, j) => j).filter((j) => j > 0 && body.length >= 2 && body.filter((r) => pure(r[j])).length >= body.length * 0.8);
    /* Hozir → reja: "reja" yoki "maqsad" ustuni va undan oldingi sonli ustun */
    const jp = (b.cols || []).findIndex((c, j) => j > 1 && /reja|maqsad|plan/i.test(c));
    /* qator ichida birlik bir xil, shuning uchun bu yerda "nafar", "ta" kabi so'zli qiymatlar ham olinadi */
    const looseCols = (b.cols || []).map((c, j) => j).filter((j) => j > 0 && body.filter((r) => parseNum(r[j]) != null).length >= body.length * 0.6);
    const jn = jp > 1 ? [...looseCols].reverse().find((j) => j < jp) : undefined;
    if (jn != null) {
      const prog = body.map((r) => ({ t: String(r[0] ?? ''), a: parseNum(r[jn]), p: parseNum(r[jp]), av: String(r[jn] ?? ''), pv: String(r[jp] ?? '') })).filter((x) => x.a != null && x.p);
      if (prog.length) out.push(dvCard(`${tr('Hozir')} → ${tr('reja')}`, `${b.cols[jn]} → ${b.cols[jp]}`, h('div', { class: 'dv-goal' }, prog.map((x) => {
        const done = Math.min(100, pct(x.a, x.p));
        /* Qiymatlar pastdagi jadvalda: bu yerda faqat bajarilish foizi */
        return h('div', { class: 'pct-only' }, h('span', {}, x.t), h('b', {}, `${nf(done)}%`),
          h('i', { class: 'track' }, h('i', { style: `width:${done}%` })));
      }))));
    }
    /* Ustunlarni solishtirish alohida ko'rsatilmaydi: o'sha raqamlar jadvalda, ustun sarlavhasini bosib tartiblanadi */
    void numCols;
    out.push(dvCard(b.title || 'Jadval', `${b.rows.length} ${tr('ta qator')}`, sortTable(b.cols || [], b.rows.map((r) => r.map((c, j) => ({ t: String(c ?? ''), v: j ? parseNum(c) : null }))))));
    return out;
  }
  /* Kattalashtirilgan blok: halqa, hisoblagich, dinamika, maqsad, jarayon va boshqalar */
  if (['ring', 'counter', 'trend', 'goal', 'xtable', 'flow', 'hub', 'doc', 'resplan', 'growth', 'ba'].includes(b.type)) {
    const big = { ...raw, span: 12 }; delete big.detail; delete big.title;
    out.push(h('section', { class: 'card dv-big' }, renderBoard({ blocks: [big] }, false)));
    if (b.type === 'trend' && (b.labels || []).length >= 2) {
      const fc = (b.series || []).map((s) => { const z = Number(s.v.at(-1)); const y = Number(s.v.at(-2)); return { n: s.n, z, next: y ? z * (z / y) : z + (z - y) }; }).filter((x) => Number.isFinite(x.next));
      if (fc.length) out.push(h('div', { class: 'dt-kpis' }, fc.slice(0, 4).map((x) => h('div', { class: 'card dt-kpi' }, h('small', {}, `${tr(x.n)}: ${tr("shu sur'atda davom etsa")}`), h('b', {}, fmt(x.next, 1)), h('small', { class: 'muted' }, `${tr('keyingi davr')} · ${tr('hozir')} ${fmt(x.z, 1)}`), HISOB()))));
    }
    return out; /* bandlar kattalashtirilgan blokning o'zida bor: qayta kartochka qilinmaydi */
  }
  /* Bandlar kartochkalarda */
  if (items.length && !['flow', 'xtable', 'goal', 'trend'].includes(b.type)) {
    /* sarlavhadagi raqam bandlarda qayta chiqmaydi ("92,5%" va "92,5" bir xil hisoblanadi) */
    /* Mos keladigan birinchi bandda faqat raqam olib tashlanadi: nomi va izohi qoladi */
    const hb = numsIn(headBig ?? '').join();
    let used = false;
    const same = (s) => !!hb && !!s && numsIn(s).join() === hb;
    const rest = items.map((x) => {
      if (used || !(same(x.v) || same(x.d))) return x;
      used = true;
      return { ...x, v: same(x.v) ? '' : x.v, d: same(x.d) ? '' : x.d };
    });
    out.push(dvCard('Barcha bandlar', `${rest.length} ${tr('ta band')}`, dvTiles(rest, ['steps', 'steps2'].includes(b.type))));
  }
  return out;
}
/* Matndagi sonlar ("1 496", "59,1%", "2,8") 0,1 aniqlikda: oynada bir raqam qayta chiqmasligini tekshirish uchun */
function numsIn(text) {
  return (String(text).match(/\d{1,3}(?:[   ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/g) || [])
    .map((s) => Number(s.replace(/[   ]/g, '').replace(',', '.'))).filter((v) => Number.isFinite(v)).map((v) => Math.round(v * 10) / 10);
}
async function openDetail(board, n, tileIdx = null, itemIdx = null) {
  const host = board.blocks[n]?.items?.[tileIdx];
  const itemCtx = itemIdx != null && board.blocks[n] ? itemBlock(board.blocks[n], itemIdx) : null;
  const raw = itemCtx ? itemCtx.raw : tileIdx != null && host ? tileBlock(host) : board.blocks[n];
  const b = itemCtx || (tileIdx != null && host) ? resolveLinks([raw])[0] : resolveLinks(board.blocks)[n];
  const canEdit = board.can_edit ?? (S.user?.role === 'admin' || (S.user?.boards || []).includes(board.id));
  if (!raw || NO_DETAIL.has(raw.type)) return;
  S.indCache = S.indCache || await api('/api/indicators');
  [S.snaps, S.settingsCache] = await Promise.all([S.snaps || api('/api/snapshots').catch(() => null), S.settingsCache || api('/api/settings').catch(() => ({}))]);
  const plan = detailPlan(raw, board, tileIdx != null || itemCtx != null, itemCtx ? board.blocks[n] : raw);
  const custom = raw.detail?.blocks?.length ? raw.detail.blocks : null;
  const ownBlocks = custom || plan.base;
  const index = {};
  S.indCache.forEach((d) => d.indicators.forEach((ind) => ind.rows.forEach((r) => { index[r.key] = { r, ind, d }; })));
  const est = new Set(S.values?._est || []);
  const keys = [...linkedKeys(raw)].filter((k) => index[k]);
  const head = detailHead(b, keys.length ? index[keys[0]].ind.name : null);
  const auto = raw.detail?.auto !== false;
  const close = () => dlg.close();
  const sections = [];
  if (plan.showView && !itemCtx) sections.push(...blockView(b, raw, !keys.length, head.big));
  if (ownBlocks.length) sections.push(h('div', { class: 'dt-board' }, renderBoard({ blocks: ownBlocks }, false)));
  /* Kattalashtirilgan blok (halqa, hisoblagich) yoki tayyor oyna sarlavhadagi raqamni o'zi ko'rsatsa, sarlavhada u takrorlanmaydi */
  const hbNums = numsIn(head.big ?? '');
  const bodyNums = (el) => { const out = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let t = w.nextNode(); t; t = w.nextNode()) out.push(...numsIn(t.nodeValue)); return out; };
  const headInBody = hbNums.length && sections[0]?.matches?.('.dv-big, .dt-board') && hbNums.every((v) => bodyNums(sections[0]).includes(v));
  sections.push(dynSection(keys, index), taskSection(raw.detail?.tasks), structureMap(b, keys), facEntered(keys, index));
  const tgtSec = targetSection(b, keys); const misSec = mismatchSection(b);
  const facSec = facultySection(b, board, close);
  sections.push(facSec);
  /* Oynada allaqachon ko'rsatilgan raqamlar: keyingi bo'limlar faqat yangi raqam qo'shsa chiqadi */
  const seen = new Set(numsIn(head.big ?? ''));
  /* Har bir matn bo'lagi alohida o'qiladi: yonma-yon "78" va "59,1%" bitta "7859,1" bo'lib qo'shilib ketmasin */
  const see = (el) => {
    if (!el) return el;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) numsIn(t.nodeValue).forEach((v) => seen.add(v));
    return el;
  };
  const isNew = (v) => v != null && !seen.has(Math.round(Number(v) * 10) / 10);
  sections.forEach(see);
  if (auto && keys.length) {
    /* Avval ko'rsatkich bo'laklari paneli (faqat oynada hali yo'q bo'laklar bilan), so'ng qolgan yangi qiymatlar kartalarda */
    const panels = [];
    [...new Map(keys.map((k) => [index[k].ind.id, index[k]])).values()].filter(({ ind }) => ind.rows.length > 2).slice(0, 4).forEach(({ ind }) => {
      const subs = ind.rows.slice(1).filter((r) => isNew(r.value));
      if (subs.length < 2) return;
      panels.push(see(panel(ind.name, 'chart', srcCode(ind.source),
        isNew(ind.rows[0].value) ? h('p', { class: 'note' }, `${ind.rows[0].label || ind.name}: `, h('b', {}, fmt(ind.rows[0].value, 3))) : null,
        hbars(subs.map((r) => ({ label: r.label, value: r.value, note: est.has(r.key) ? ' *' : '' }))))));
    });
    const fresh = keys.filter((k) => isNew(index[k].r.value));
    if (fresh.length || panels.length) sections.push(h('h3', { class: 'dv-sub' }, "Ko'rsatkichlar bazasidan"));
    if (fresh.length) sections.push(see(h('div', { class: 'dt-kpis' }, fresh.slice(0, 8).map((k) => {
      const { r, ind } = index[k];
      const main = ind.rows[0]?.value;
      const share = !r.is_main && main && r.value != null && r.value <= main && !/rank|reyting|%/i.test(`${ind.name} ${r.key}`) ? pct(r.value, main) : null;
      return h('div', { class: 'card dt-kpi' }, h('small', {}, r.is_main ? ind.name : r.label), h('b', {}, fmt(r.value, 3), share != null ? h('em', { class: 'dt-share' }, ` ${nf(share)}%`) : null),
        share != null ? h('div', { class: 'thin' }, h('i', { style: `width:${Math.min(share, 100)}%` })) : null,
        h('div', { class: 'dt-tags' }, srcTag(srcCode(ind.source)), est.has(k) ? h('span', { class: 'dt-namuna' }, 'Namuna') : null, fxTip(formulaOf(k, index))));
    }))));
    sections.push(...panels);
  }
  const calc = calcSection(keys, isNew);
  if (calc) calc.forEach(see);
  const facts = insights(b);
  /* Oyna ichidagi diagrammalar bo'yicha ham xulosa: eng katta / eng kichik, ikki davr farqi */
  if (ownBlocks.length) resolveLinks(ownBlocks).forEach((x) => {
    if (x.type === 'trend') { trendFacts(x).forEach((f) => facts.push([tr(x.title || ''), ' · ', ...f])); return; }
    if (x.type === 'goal') { goalFacts(x).forEach((f) => facts.push(f)); return; }
    if (!SUMMABLE.has(x.type) || !x.title) return;
    const its = blockItems(x).filter((i) => i.l && i.v != null);
    if (its.length < 2) return;
    const t = tr(x.title);
    const pf = periodFact(x); if (pf) facts.push([t, ': ', ...pf]);
    /* "eng kattasi / eng kichigi" diagrammaning o'zida ko'rinib turadi: qayta yozilmaydi */
  });
  if (auto) [...new Map(keys.map((k) => [index[k].ind.id, index[k]])).values()].forEach(({ ind }) => {
    const main = ind.rows[0]?.value; const subs = ind.rows.slice(1).filter((r) => r.value != null);
    if (!main || !subs.length || /rank|reyting|%/i.test(ind.name)) return;
    const top = [...subs].sort((x, y) => y.value - x.value)[0];
    if (top.value <= main && isNew(top.value)) facts.push([tr(ind.name), ': ', tr(top.label), ' — ', fmt(top.value, 3), ` (${fp(top.value, main)})`]);
  });
  /* Tahlilda faqat yangi raqam beradigan xulosalar qoladi (oynada bor raqamni qayta aytadiganlari tashlanadi) */
  const factText = (f) => f.map((p) => (typeof p === 'string' || typeof p === 'number' ? String(p) : p?.textContent || '')).join('');
  const newFacts = facts.filter((f) => { const ns = numsIn(factText(f)); return !ns.length || ns.filter((v) => !seen.has(v)).length * 2 >= ns.length; });
  if (newFacts.length) sections.push(see(h('section', { class: 'card dt-insight' }, h('h3', {}, icon('info'), 'Tahlil'), h('ul', {}, newFacts.slice(0, 8).map((f) => h('li', {}, f))))));
  sections.push(tgtSec);
  if (calc) sections.push(...calc);
  sections.push(misSec);
  const doc = raw.detail?.doc;
  if (doc?.items?.length) sections.push(h('section', { class: 'card dt-doc' }, h('div', { class: 'title-row' }, h('h3', {}, doc.name ? `${tr(doc.name)} ${tr("bo'yicha bog'liq vazifalar")}` : "Bog'liq hujjat vazifalari"), doc.name ? h('span', { class: 'tag' }, doc.name) : null),
    h('ul', {}, doc.items.map((t) => h('li', {}, t)))));
  const shared = sharedBlocks(board.id, new Set(keys));
  /* Boshqa kartada shu oynadagi raqam bo'lsa, raqam qayta yozilmaydi: faqat qayerda ekani */
  const noRepeat = (list) => list.map((x) => (numsIn(String(x.head.big ?? '')).every((v) => seen.has(v)) ? { ...x, head: { ...x.head, big: '' } } : x));
  /* Bitta "Bog'liq kartalar" bo'limi: bir xil ko'rsatkichli, mavzusi mos va shu planshetdagi kartalar, ko'pi bilan 6 ta */
  const relSeen = new Set([`${board.id}:${n}`]);
  const related = [...shared, ...relatedByTopic(b, board, shared), ...(!itemCtx && tileIdx == null ? boardNumbers(board, n, b) : [])]
    .filter((x) => !relSeen.has(`${x.board.id}:${x.n}`) && relSeen.add(`${x.board.id}:${x.n}`)).slice(0, 6);
  const relatedSec = sharedSection(noRepeat(related), () => dlg.close(), "Bog'liq kartalar");
  const missing = keys.filter((k) => index[k].r.value == null);
  const shown = auto ? [...new Set(keys.flatMap((k) => index[k].ind.rows.map((r) => r.key)))] : keys;
  const samples = shown.filter((k) => est.has(k) && index[k]);
  const nameOf = (k) => { const { r, ind } = index[k]; return r.is_main ? ind.name : `${tr(ind.name)} → ${tr(r.label)}`; };
  const estBlocks = (raw.detail?.blocks?.length ? resolveLinks(raw.detail.blocks) : [])
    .filter((x) => x.est || (x.items || x.segs || []).some((i) => i && i.est)).map((x) => tr(x.title || x.k || x.t || "Bo'lim"));
  void samples; void estBlocks;
  const todo = raw.detail?.todo || [];
  if (missing.length || todo.length) sections.push(h('section', { class: 'card dt-missing' }, h('h3', {}, 'Hali kiritilmagan'),
    h('ul', {}, missing.map((k) => h('li', {}, nameOf(k))), todo.map((t) => h('li', {}, t)))));
  sections.push(relatedSec);
  /* Ma'lumot kesimlari - ma'lumot kirituvchi uchun: faqat tahrirlay oladiganlarga */
  if (canEdit) sections.push(dimsSection(b, raw, keys.flatMap((k) => [index[k].ind.name, ...index[k].ind.rows.map((r) => r.label || '')]).join(' '), !!facSec));
  /* Ulanmaganlik haqidagi eslatma faqat tahrirlay oladiganlarga */
  if (!keys.length && canEdit && blockItems(b).some((x) => x.v != null)) sections.push(h('p', { class: 'note dv-foot' }, icon('info'),
    "Bu karta ko'rsatkichlarga ulanmagan: raqamlar planshetga qo'lda yozilgan. Tahrirlashda «Ko'rsatkichga ulash» orqali ulang."));
  const src = keys.length ? index[keys[0]] : null;
  const tasks = raw.detail?.tasks || [];
  if (tasks.length && (head.big === '' || head.big === '—')) { head.big = `${tasks.filter((x) => x.s === 'done').length} / ${tasks.length}`; head.unit = tr('vazifa bajarildi'); }
  const stale = staleInfo(keys.filter((k) => !(S.values?._fixed || []).includes(k)));
  const stamp = keys.map((k) => index[k].r).filter((r) => r.updated_at).sort((x, y) => (y.updated_at.split(',')[0].split('.').reverse().join('') + y.updated_at.split(',')[1]).localeCompare(x.updated_at.split(',')[0].split('.').reverse().join('') + x.updated_at.split(',')[1]))[0];
  const dlg = h('dialog', { class: 'detail', onclose: () => dlg.remove(), onclick: (e) => { if (e.target === dlg) close(); } },
    h('header', { class: 'dt-head' },
      h('div', {}, h('small', {}, head.title, ' ', fxTip(methodLines(keys, index))), !headInBody && (head.big !== '' || head.unit) ? h('div', { class: 'dt-big' }, head.big !== '' ? h('b', { class: b.est ? 'est' : null }, head.big) : null, head.unit ? h('span', {}, head.unit) : null) : null,
        h('p', {}, raw.detail?.sub || board.title, stamp ? ` · ${tr('Yangilangan')}: ${stamp.updated_at}` : '', keys.length ? ` · ${keys.length} ${tr("ta ko'rsatkich")}` : '',
          /* Manba sarlavhada: raqamlar ko'rsatkich kartalarida takrorlanmasa ham qayerdan kelgani ko'rinadi */
          ...[...new Set(keys.map((k) => srcCode(index[k].ind.source)))].map((s) => [' ', srcTag(s)]),
          stale ? h('span', { class: 'stale-chip', title: stale.missed ? tr('Topshirish muddatidan oldin yangilanmagan') : '' }, icon('clock'), ` ${tr('Yangilanmagan')}: ${stale.days} ${tr('kun')}`) : null)),
      h('button', { class: 'dt-x', 'aria-label': 'Yopish', title: 'Yopish', onclick: close }, '×')),
    h('div', { class: 'dt-body' }, sections,
      h('div', { class: 'dt-actions' }, raw.map || MAP_WORDS.test(`${b.title || ''} ${b.bigt || ''} ${head.title}`) ? mapBtn(typeof raw.map === 'string' ? raw.map : '') : null, src ? h('a', { class: 'btn', href: `/indicators/${src.d.id}`, 'data-link': true, onclick: close }, icon('chart'), "Ko'rsatkichlarda ochish") : null,
        canEdit && !board.summary && !itemCtx && !raw.ref && !board.blocks[n]?.ref ? h('button', { class: 'btn', title: tr("Shu oynaning bo'limlarini tahrirlash"), onclick: () => editDetailFromWindow(board, n, tileIdx, dlg) }, icon('edit'), 'Tahrirlash') : null,
        h('button', { class: 'btn', title: tr('Oynani PNG rasm qilib yuklash'), onclick: () => saveDetailImage(dlg, head.title) }, icon('down'), 'Rasm'),
        h('button', { class: 'btn', title: tr('Chop etish yoki PDF qilib saqlash'), onclick: () => printDetail() }, icon('doc'), 'Chop etish'),
        h('button', { class: 'btn primary', onclick: close }, 'Yopish'))));
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
  requestAnimationFrame(fitBoard);
}
/* Planshet sarlavhasi bosilganda: bo'limlar ro'yxati, boshqa planshetlar bilan bog'liqlik va hali kiritilmaganlar. */
/* Batafsil oynani o'zidan tahrirlash: tahrirlagich ochiladi, «Tayyor» bosilsa planshet saqlanadi va oyna yangilanadi */
function editDetailFromWindow(board, n, tileIdx, dlg) {
  const blocks = structuredClone(board.blocks);
  const host = tileIdx != null ? blocks[n]?.items?.[tileIdx] : blocks[n];
  if (!host) return;
  const before = JSON.stringify(host.detail ?? null);
  const role = S.user.role === 'admin' ? 'admin' : S.user.role === 'prorector' ? 'prorector' : 'editor';
  dlg.close();
  openDetailEditor(host, async () => {
    if (JSON.stringify(host.detail ?? null) === before) { openDetail(board, n, tileIdx).catch((e) => toast(e.message)); return; }
    try {
      const res = await api(`/api/boards/${board.id}`, 'PUT', { blocks, title: board.title });
      Object.assign(board, res, { blocks, versions: (board.versions || 0) + 1 });
      toast('Saqlandi');
    } catch (e) { toast(e.message); }
    openDetail(board, n, tileIdx).catch((e) => toast(e.message));
  }, role, tileIdx != null ? tileBlock(host) : host, board);
}
/* Batafsil oynani rasm qilib yuklash: oyna to'liq balandligida olinadi */
async function saveDetailImage(dlg, title) {
  try {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    dlg.classList.add('capturing');
    const canvas = await window.html2canvas(dlg, { scale: 2, backgroundColor: getComputedStyle(document.body).backgroundColor, windowHeight: dlg.scrollHeight + 200,
      onclone: (doc) => { const d = doc.querySelector('dialog.detail[open]'); if (d) { d.style.maxHeight = 'none'; d.style.overflow = 'visible'; d.style.height = 'auto'; } } });
    const a = h('a', { href: canvas.toDataURL('image/png'), download: `${String(title || 'oyna').replace(/[^\p{L}\d]+/gu, '-').slice(0, 60)}.png` });
    document.body.append(a); a.click(); a.remove();
  } catch (e) { toast(tr("Rasm saqlanmadi")); } finally { dlg.classList.remove('capturing'); }
}
function printDetail() {
  document.body.classList.add('print-detail');
  const done = () => { document.body.classList.remove('print-detail'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}
async function openBoardOverview(board) {
  S.indCache = S.indCache || await api('/api/indicators');
  const index = {};
  S.indCache.forEach((d) => d.indicators.forEach((ind) => ind.rows.forEach((r) => { index[r.key] = { r, ind }; })));
  const blocks = resolveLinks(board.blocks);
  const keys = [...linkedKeys(board.blocks)].filter((k) => index[k]);
  const est = new Set(S.values?._est || []);
  const close = () => dlg.close();
  const groups = []; let g = null;
  blocks.forEach((b, n) => {
    if (b.type === 'head') return;
    if (b.type === 'section') { g = { title: b.title, rows: [] }; groups.push(g); return; }
    if (!g) { g = { title: null, rows: [] }; groups.push(g); }
    const hd = detailHead(b);
    g.rows.push(h('button', { type: 'button', class: 'ov-row', disabled: NO_DETAIL.has(b.type) || null, onclick: () => { close(); openDetail(board, n).catch((e) => toast(e.message)); } },
      h('span', {}, hd.title), h('b', { class: b.est ? 'est' : null }, hd.big), hd.unit ? h('small', {}, hd.unit) : null, board.blocks[n].detail ? h('em', { class: 'ov-det' }, 'oyna') : null));
  });
  const cards = board.blocks.filter((b) => !['head', 'section'].includes(b.type));
  const byBoard = new Map();
  sharedBlocks(board.id, new Set(keys)).forEach((x) => { const e = byBoard.get(x.board.id) || { board: x.board, keys: new Set(), n: x.n }; x.keys.forEach((k) => e.keys.add(k)); byBoard.set(x.board.id, e); });
  const missing = keys.filter((k) => index[k].r.value == null);
  const todo = board.blocks.flatMap((b) => b.detail?.todo || []);
  const nameOf = (k) => { const { r, ind } = index[k]; return r.is_main ? ind.name : `${tr(ind.name)} → ${tr(r.label)}`; };
  const head = board.blocks.find((b) => b.type === 'head');
  const kpi = (l, v, note) => h('div', { class: 'card dt-kpi' }, h('small', {}, l), h('b', {}, v), note ? h('small', { class: 'muted' }, note) : null);
  const sections = [
    h('div', { class: 'dt-kpis' }, kpi("Bo'limlar", cards.length, `${groups.filter((x) => x.title).length} ${tr('ta guruh')}`),
      kpi("Ko'rsatkichga ulangan", keys.length, `${linkCount(board.blocks)} ${tr('ta qiymat')}`),
      kpi('Tayyor batafsil oyna', cards.filter((b) => b.detail).length, `${cards.length} ${tr('ta kartadan')}`)),
    h('section', { class: 'card' }, h('h3', { class: 'card-title' }, "Planshet bo'limlari"),
      groups.map((x) => h('div', { class: 'ov-group' }, x.title ? h('h4', {}, x.title) : null, x.rows))),
    byBoard.size ? h('section', { class: 'card dt-shared' }, h('h3', {}, 'Boshqa planshetlarda'),
      h('div', { class: 'sh-grid' }, [...byBoard.values()].sort((a, b) => b.keys.size - a.keys.size).map((x) => h('button', { type: 'button', class: 'sh-card', onclick: () => { close(); go(`/planshetlar#p-${x.board.id}`); } },
        h('small', {}, x.board.scope), h('strong', { class: 'sh-t' }, tr(x.board.title)), h('span', {}, `${x.keys.size} ${tr("ta umumiy ko'rsatkich")}`))))) : null,
    missing.length || todo.length ? h('section', { class: 'card dt-missing' }, h('h3', {}, 'Hali kiritilmagan'), h('ul', {}, missing.map((k) => h('li', {}, nameOf(k))), todo.map((t) => h('li', {}, t)))) : null,
  ];
  const dlg = h('dialog', { class: 'detail', onclose: () => dlg.remove(), onclick: (e) => { if (e.target === dlg) close(); } },
    h('header', { class: 'dt-head' },
      h('div', {}, h('small', {}, board.scope), h('div', { class: 'dt-big' }, h('b', {}, tr(board.title))),
        h('p', {}, head?.sub || '', board.updated_at ? ` · ${tr('Yangilangan')}: ${board.updated_at}` : '')),
      h('button', { class: 'dt-x', 'aria-label': 'Yopish', title: 'Yopish', onclick: close }, '×')),
    h('div', { class: 'dt-body' }, sections, h('div', { class: 'dt-actions' }, h('button', { class: 'btn primary', onclick: close }, 'Yopish'))));
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
/* Tahrirlash: kartaning batafsil oynasiga bo'limlar qo'shish. */
function openDetailEditor(block, onDone, role = 'admin', headBlock = block, board = null) {
  const d = structuredClone(block.detail || { blocks: [] });
  d.blocks = d.blocks || [];
  const plan = detailPlan(headBlock, board, headBlock !== block);
  // Oynada hali o'z bo'limi bo'lmasa, ko'rish rejimidagi standart diagrammalar tahrirlash uchun tayyor turadi
  if (!d.blocks.length) d.blocks = structuredClone(plan.base);
  // Ko'rish rejimidagi asosiy qism (blokning o'zidan avtomatik tuziladi): tahrirlashda ham ko'rinadi, o'zgarmaydi
  const autoView = plan.showView ? h('div', { class: 'dt-autoview' }, h('div', { class: 'dt-autohead' }, icon('lock'), ' ', tr("Asosiy qism: blokning o'zidan avtomatik tuziladi. Blokdagi raqam va matnni planshetda o'zgartiring. Quyida qo'shimcha bo'limlar qo'shishingiz mumkin.")),
    blockView(resolveLinks([headBlock])[0], headBlock, true, '')) : null;
  const holder = h('div', { class: 'dt-board' });
  const ed = blockEditor(() => d.blocks, holder, () => paint());
  // Batafsil oynani prorektor ham, mas'ul xodim ham to'liq tahrirlaydi va yangi bo'lim qo'shadi; ulanishni faqat administrator o'zgartiradi.
  ed.act.role = role === 'admin' ? 'admin' : 'prorector';
  const subInput = h('input', { class: 'title-input', value: d.sub || '', placeholder: 'Manba yoki izoh (sarlavha ostida)', 'aria-label': 'Manba yoki izoh' });
  const autoBox = h('input', { type: 'checkbox', checked: d.auto !== false });
  const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);
  const todoArea = h('textarea', { class: 'dt-area', rows: 3, placeholder: "Har qatorda bitta: hali kiritilmagan ma'lumot", 'aria-label': 'Hali kiritilmagan' }, (d.todo || []).join('\n'));
  const docName = h('input', { class: 'title-input', value: d.doc?.name || '', placeholder: 'Hujjat nomi, masalan: PF-60-son farmon', 'aria-label': 'Hujjat nomi' });
  const docArea = h('textarea', { class: 'dt-area', rows: 3, placeholder: "Har qatorda bitta: hujjatdagi bog'liq vazifa", 'aria-label': "Bog'liq vazifalar" }, (d.doc?.items || []).join('\n'));
  const taskArea = h('textarea', { class: 'dt-area', rows: 4, placeholder: "Vazifa | bajarildi / jarayonda / reja | muddat | mas'ul", 'aria-label': 'Vazifalar' }, tasksText(d.tasks));
  const tools = h('div', { class: 'toolbar' });
  function paint() {
    holder.replaceChildren(d.blocks.length ? renderBoard({ blocks: d.blocks }, true, ed.act)
      : h('div', { class: 'card empty' }, autoView ? "Qo'shimcha bo'lim yo'q. «Yangi bo'lim» tugmasi bilan diagramma, jadval yoki matn qo'shing." : "Hali bo'lim yo'q. «Yangi bo'lim» tugmasi bilan diagramma, jadval yoki matn qo'shing."));
    tools.replaceChildren(
      h('button', { class: 'btn', onclick: ed.act.addBlock }, '+ ', "Yangi bo'lim"),
      role === 'admin' ? h('button', { class: `btn ${ed.act.linkMode ? 'primary' : ''}`, onclick: () => ed.mutate(() => { ed.act.linkMode = !ed.act.linkMode; }) }, icon('link'), "Ko'rsatkichga ulash") : null,
      h('label', { class: 'chk' }, autoBox, h('span', {}, "Ulangan ko'rsatkichlarni avtomatik ko'rsatish")));
    translate(holder); translate(tools);
    requestAnimationFrame(fitBoard);
  }
  const finish = (save) => {
    if (save) {
      if (d.blocks.length) ed.sync();
      d.sub = subInput.value.trim() || undefined;
      d.auto = autoBox.checked ? undefined : false;
      d.todo = lines(todoArea.value).length ? lines(todoArea.value) : undefined;
      d.tasks = parseTasks(taskArea.value).length ? parseTasks(taskArea.value) : undefined;
      d.doc = docName.value.trim() || lines(docArea.value).length ? { name: docName.value.trim(), items: lines(docArea.value) } : undefined;
      if (!d.blocks.length && !d.sub && d.auto !== false && !d.todo && !d.doc && !d.tasks) delete block.detail; else block.detail = JSON.parse(JSON.stringify(d));
    }
    dlg.close(); onDone();
  };
  const dlg = h('dialog', { class: 'detail editing', onclose: () => dlg.remove() },
    h('header', { class: 'dt-head' }, h('div', {}, h('small', {}, 'Batafsil oyna'), h('div', { class: 'dt-big' }, h('b', {}, detailHead(resolveLinks([headBlock])[0], indName([...linkedKeys(headBlock)][0])).title)), subInput),
      h('button', { class: 'dt-x', 'aria-label': 'Yopish', title: 'Yopish', onclick: () => finish(false) }, '×')),
    h('div', { class: 'dt-body' }, tools,
      h('p', { class: 'note' }, "Karta bosilganda ochiladigan oyna. Bu yerdagi bo'limlar oynaning yuqorisida, avtomatik qism (ko'rsatkichlar, tahlil, hali kiritilmaganlar) pastida chiqadi."),
      autoView, holder,
      h('div', { class: 'dt-extra card' },
        h('label', {}, h('b', {}, 'Vazifalar'), h('small', { class: 'muted' }, "Har qatorda: vazifa | holat (bajarildi / jarayonda / reja) | muddat | mas'ul"), taskArea),
        h('label', {}, h('b', {}, 'Hali kiritilmagan'), h('small', { class: 'muted' }, "Oynaning oxirida ro'yxat bo'lib chiqadi"), todoArea),
        h('label', {}, h('b', {}, "Bog'liq hujjat vazifalari"), h('small', { class: 'muted' }, "Qaror, farmon yoki strategiyadagi shu kartaga oid vazifalar"), docName, docArea)),
      h('div', { class: 'dt-actions' }, h('button', { class: 'btn', onclick: () => finish(false) }, 'Bekor qilish'), h('button', { class: 'btn primary', onclick: () => finish(true) }, icon('check'), 'Tayyor'))));
  paint();
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
function viewBoards() {
  S.indCache = null;
  const id = Number(location.hash.replace('#p-', '')) || S.boards[0]?.id;
  const board = S.boards.find((b) => b.id === id) || S.boards[0];
  if (!board) return h('div', { class: 'card empty' }, "Planshetlar yo'q");
  const isAdmin = S.user.role === 'admin';
  const canEdit = board.can_edit ?? (isAdmin || (S.user.boards || []).includes(board.id));
  const holder = h('div');
  const bar = h('div', { class: 'board-bar' });
  let editing = false; let draft = null; let draftTitle = '';
  const refreshBoards = async (targetId) => { S.boards = await api('/api/boards'); go(`/planshetlar#p-${targetId}`); };
  const moveBoard = async (d) => {
    const ids = S.boards.map((b) => b.id); const i = ids.indexOf(board.id); const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    try { await api('/api/boards/reorder', 'POST', { ids }); S.boards = await api('/api/boards'); route(); } catch (e) { toast(e.message); }
  };
  const removeBoard = () => askDelete("Bu planshet butunlay o'chiriladi.", async () => {
    try { await api(`/api/boards/${board.id}`, 'DELETE'); S.boards = await api('/api/boards'); go(`/planshetlar#p-${S.boards[0].id}`); toast("O'chirildi"); } catch (e) { toast(e.message); }
  });
  const archiveBoard = () => askDelete("Planshet ro'yxatdan olinib, arxivga o'tadi. Uni «Arxiv» oynasidan istalgan vaqt qaytarish mumkin.", async () => {
    try { await api(`/api/boards/${board.id}/archive`, 'POST', {}); S.boards = await api('/api/boards'); go(`/planshetlar#p-${S.boards[0].id}`); toast('Arxivga olindi'); } catch (e) { toast(e.message); }
  }, 'Arxivga olish', 'Arxivga olinsinmi?');
  const { act, sync, mutate } = blockEditor(() => draft, holder, () => paint());
  // Administrator - hammasi; prorektor - bo'lim qo'shish, o'chirish, joyi va kengligi; mas'ul xodim - raqamlar va yangi qatorlar.
  act.role = isAdmin ? 'admin' : S.user.role === 'prorector' ? 'prorector' : 'editor';
  act.values = true;
  /* Batafsil oyna planshet tahrirlash rejimidan emas, oynaning o'zidagi «Tahrirlash» tugmasi orqali tahrirlanadi */
  const view = { openDetail: (n, i = null, item = null) => openDetail(board, n, i, item).catch((e) => toast(e.message)), openOverview: () => openBoardOverview(board).catch((e) => toast(e.message)) };
  const paint = () => {
    holder.replaceChildren(editing ? renderBoard({ ...board, blocks: draft }, true, act) : renderBoard(board, false, view));
    if (editing) facButtons(holder, board);
    bar.replaceChildren(...[
      h('button', { class: 'icon-btn', onclick: () => stepBoard(-1), 'aria-label': 'Oldingi planshet' }, icon('back')),
      h('span', { class: 'code' }, `${S.boards.indexOf(board) + 1} / ${S.boards.length}`),
      h('button', { class: 'icon-btn', onclick: () => stepBoard(1), 'aria-label': 'Keyingi planshet' }, icon('arrow')),
      editing && isAdmin ? h('input', { class: 'title-input', value: draftTitle, 'aria-label': 'Planshet nomi', oninput: (e) => { draftTitle = e.target.value; } }) : h('h2', {}, board.title), h('span', { class: 'tag' }, board.scope), board.restricted ? h('span', { class: 'tag', title: "Faqat rektor, biriktirilgan prorektor va mas'ul xodim ko'radi" }, icon('lock'), 'Yopiq') : null,
      board.summary ? h('span', { class: 'tag', title: "Bu planshet tahrirlanmaydi: barcha raqamlari boshqa planshetlardan avtomatik olinadi" }, icon('link'), 'Avtomatik') : null,
      !editing && board.updated_at ? h('button', { class: 'b-meta', title: "O'zgarishlar tarixi", onclick: history_ }, icon('clock'), `${board.updated_by} · ${board.updated_at}`, board.versions ? h('em', {}, board.versions) : null) : null,
      h('span', { class: 'spacer' }),
      editing ? [
        isAdmin ? h('button', { class: 'icon-btn', title: "Ro'yxatda oldinga", 'aria-label': "Ro'yxatda oldinga", onclick: () => moveBoard(-1) }, '↑') : null,
        isAdmin ? h('button', { class: 'icon-btn', title: "Ro'yxatda orqaga", 'aria-label': "Ro'yxatda orqaga", onclick: () => moveBoard(1) }, '↓') : null,
        isAdmin ? h('button', { class: 'btn', onclick: archiveBoard }, 'Arxivga olish') : null,
        isAdmin ? h('button', { class: 'btn', onclick: removeBoard }, "Planshetni o'chirish") : null,
        isAdmin ? h('button', { class: `btn ${act.linkMode ? 'primary' : ''}`, onclick: () => mutate(() => { act.linkMode = !act.linkMode; }) }, icon('link'), "Ko'rsatkichga ulash") : null,
        h('button', { class: 'btn', onclick: act.addBlock }, '+ ', "Yangi bo'lim"),
        act.role === 'editor' ? h('span', { class: 'b-linked', title: "Boshqalar qo'shgan bo'limlarda faqat raqamlar va yangi qatorlar; o'zingiz qo'shgan bo'limni to'liq tahrirlaysiz va o'chirasiz" }, icon('lock'), "Raqamlar, yangi qator va yangi bo'lim") : null,
        h('button', { class: 'btn primary', onclick: save }, icon('check'), 'Saqlash'),
        h('button', { class: 'btn', onclick: () => { editing = false; draft = null; act.linkMode = false; act.valDraft = {}; act.newPaths = new Set(); S.customDraft = {}; S.trPending = null; paint(); } }, 'Bekor qilish'),
      ] : [
        canEdit ? h('button', { class: 'btn', onclick: () => { draft = structuredClone(board.blocks); draftTitle = board.title; S.customDraft = {}; S.trPending = null; editing = true; paint(); } }, icon('edit'), 'Tahrirlash') : null,
        h('button', { class: 'btn', onclick: () => startPresentation(S.boards.indexOf(board)) }, icon('expand'), 'Taqdimot'),
        downloadMenu(),
        h('button', { class: 'btn', onclick: () => holder.firstChild.requestFullscreen?.() }, icon('expand'), "To'liq ekran"),
      ]].flat().filter(Boolean));
    translate(holder);
    if (!editing) countUp(holder);
    if (holder.isConnected) fitBoard();
    requestAnimationFrame(fitBoard);
    translate(bar);
  };
  async function save() {
    sync();
    const blocks = draft;
    try {
      await resolvePending(blocks);
      const vals = {};
      for (const [key, text] of Object.entries(act.valDraft || {})) {
        const m = String(text).replace(/[\s\u00a0\u202f]/g, '').match(/-?\d+(?:[.,]\d+)?/);
        if (!m) throw new Error(`«${text}» son emas`);
        const v = Number(m[0].replace(',', '.'));
        if (v !== S.values?.[key]) vals[key] = v;
      }
      if (Object.keys(vals).length) await api(`/api/boards/${board.id}/values`, 'PUT', { values: vals });
      act.valDraft = {};
      const res = await api(`/api/boards/${board.id}`, 'PUT', { blocks, title: draftTitle });
      act.newPaths = new Set();
      Object.assign(board, res, { blocks, title: draftTitle.trim() || board.title });
      const items = Object.entries(S.customDraft || {}).flatMap(([source, langs]) => Object.entries(langs).map(([lang, text]) => ({ source, lang, text })));
      if (items.length) await api('/api/i18n', 'PUT', { items });
      await loadI18n();
      if (res.translate_error) toast(`Saqlandi, lekin avtomatik tarjima bo'lmadi: ${res.translate_error}`);
      S.customDraft = {}; S.trPending = null;
      editing = false; draft = null; act.linkMode = false; S.values = await api('/api/values'); route(); toast('Saqlandi');
    } catch (e) { toast(e.message); }
  }
  const history_ = () => boardHistory(board, canEdit);
  function printAll() {
    const area = document.getElementById('print-area');
    area.replaceChildren(...S.boards.map((b) => renderBoard(b, false)));
    translate(area);
    window.print();
  }
  /* Ochiladigan menyu: bitta tugma, ichida bir nechta amal. Tashqariga bosilsa yoki Escape bosilsa yopiladi. */
  function dropMenu(iconName, label, items) {
    const menu = h('details', { class: 'dl-menu' },
      h('summary', { class: 'btn' }, icon(iconName), label, icon('chev')),
      h('div', { class: 'dl-list' }, items.map((it) =>
        h('button', { type: 'button', onclick: () => { menu.open = false; it.run(); } }, it.icon ? icon(it.icon) : null, it.label))));
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      const away = (e) => { if (!menu.contains(e.target)) { menu.open = false; } };
      const esc = (e) => { if (e.key === 'Escape') { menu.open = false; menu.firstChild.focus(); } };
      const off = () => { document.removeEventListener('click', away, true); document.removeEventListener('keydown', esc, true); };
      document.addEventListener('click', away, true); document.addEventListener('keydown', esc, true);
      menu.addEventListener('toggle', () => { if (!menu.open) off(); }, { once: true });
    });
    return menu;
  }
  function downloadMenu() {
    return dropMenu('down', 'Yuklab olish', [
      { label: 'Shu planshet: rasm (PNG)', run: png },
      { label: 'Hamma planshetlar: PDF (chop etish)', run: printAll }]);
  }
  async function png() {
    try {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      const node = holder.firstChild; node.classList.add('exporting'); node.firstChild.style.zoom = '';
      const canvas = await window.html2canvas(node, { scale: 2, backgroundColor: getComputedStyle(document.body).backgroundColor, onclone: (doc) => doc.querySelector('.board')?.classList.add('capturing') });
      node.classList.remove('exporting'); fitBoard();
      const a = h('a', { href: canvas.toDataURL('image/png'), download: `planshet-${S.boards.indexOf(board) + 1}.png` });
      a.click();
    } catch (e) { holder.firstChild.classList.remove('exporting'); fitBoard(); toast('Rasmni yuklab bo\'lmadi'); }
  }
  paint();
  return h('div', { class: 'stack' }, bar, holder);
}

/* ---------- Umumiy shakl oynasi ---------- */
function formDialog(title, fields, submitLabel, onSubmit) {
  const error = h('p', { class: 'error', hidden: true });
  const inputs = fields.map((f) => {
    if (f.type === 'checks') {
      const chosen = new Set((f.value || []).map(String));
      const boxes = f.options.map(([v, l]) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', name: f.name, value: v, checked: chosen.has(String(v)) }), h('span', {}, l)));
      const wrap = h('div', { class: 'dlg-field', 'data-show-if': f.showIf ? f.showIf.join('=') : null }, h('span', {}, f.label),
        h('div', { class: 'check-tools' },
          h('button', { type: 'button', class: 'btn sm', onclick: () => boxes.forEach((b) => { b.firstChild.checked = true; }) }, 'Hammasini belgilash'),
          h('button', { type: 'button', class: 'btn sm', onclick: () => boxes.forEach((b) => { b.firstChild.checked = false; }) }, 'Tozalash')),
        h('div', { class: 'check-list' }, boxes));
      return wrap;
    }
    const el = f.type === 'select'
      ? h('select', { name: f.name }, f.options.map(([v, l]) => h('option', { value: v, selected: String(f.value ?? '') === String(v) }, l)))
      : h('input', { name: f.name, type: f.type || 'text', value: f.value ?? '', required: f.required, autocomplete: f.type === 'password' ? 'new-password' : 'off', placeholder: f.placeholder });
    return h('label', { class: 'dlg-field', 'data-show-if': f.showIf ? f.showIf.join('=') : null }, h('span', {}, f.label), el);
  });
  const toggleShown = (form) => inputs.forEach((el) => {
    const rule = el.dataset.showIf; if (!rule) return;
    const [name, want] = rule.split('=');
    el.hidden = !want.split('|').includes(form.elements[name]?.value);
  });
  const dlg = h('dialog', { onclose: () => dlg.remove() }, h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      error.hidden = true;
      const fd = new FormData(e.target); const values = Object.fromEntries(fd);
      fields.filter((f) => f.type === 'checks').forEach((f) => { values[f.name] = fd.getAll(f.name).map(Number); });
      try { await onSubmit(values); dlg.close(); dlg.remove(); } catch (err) { error.textContent = tr(err.message); error.hidden = false; }
    },
    onchange: (e) => toggleShown(e.currentTarget),
  }, h('h3', { style: 'margin-bottom:12px' }, title), error, inputs,
  h('div', { class: 'confirm-btns' }, h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Bekor qilish'), h('button', { type: 'submit', class: 'btn primary' }, submitLabel))));
  toggleShown(dlg.querySelector('form'));
  translate(dlg);
  document.body.append(dlg);
  dlg.showModal();
}
function changePassword() {
  formDialog('Parolni almashtirish', [{ name: 'old', label: 'Joriy parol', type: 'password', required: true }, { name: 'new', label: 'Yangi parol (kamida 8 belgi)', type: 'password', required: true }], 'Saqlash', async (v) => {
    await api('/api/me/password', 'POST', v);
    toast('Parol almashtirildi');
  });
}

/* ---------- Foydalanuvchilar ---------- */
async function viewUsers(embed = false) {
  const [users, dirs] = await Promise.all([api('/api/users'), api('/api/indicators')]);
  const roleOpts = Object.entries(ROLE_NAME).map(([v, l]) => [v, tr(l)]);
  const dirOpts = [['', '—'], ...dirs.map((d) => [d.id, tr(d.name)])];
  const payload = (v) => ({ ...v, direction_id: v.direction_id ? Number(v.direction_id) : null, boards: v.boards || [] });
  const boardOpts = S.boards.map((b, i) => [b.id, `${i + 1}. ${tr(b.title)}`]);
  const boardField = (value) => ({ name: 'boards', label: "Biriktirilgan planshetlar (mas'ul xodim uchun)", type: 'checks', options: boardOpts, value, showIf: ['role', 'editor'] });
  const dirField = (value) => ({ name: 'direction_id', label: "Yo'nalish (prorektor uchun)", type: 'select', options: dirOpts, value, showIf: ['role', 'prorector'] });
  const add = () => formDialog("Foydalanuvchi qo'shish", [
    { name: 'login', label: 'Login', required: true }, { name: 'full_name', label: 'F.I.O.', required: true }, { name: 'position', label: 'Lavozimi' }, { name: 'role', label: 'Rol', type: 'select', options: roleOpts, value: 'viewer' },
    dirField(''), boardField([]), { name: 'password', label: 'Parol (kamida 8 belgi)', type: 'password', required: true }], "Qo'shish", async (v) => {
    await api('/api/users', 'POST', payload(v)); route(); toast('Saqlandi');
  });
  const edit = (u) => formDialog('Foydalanuvchini tahrirlash', [
    { name: 'full_name', label: 'F.I.O.', value: u.full_name, required: true }, { name: 'position', label: 'Lavozimi', value: u.position || '' }, { name: 'role', label: 'Rol', type: 'select', options: roleOpts, value: u.role },
    dirField(u.direction_id ?? ''), boardField(u.boards), { name: 'password', label: "Yangi parol (o'zgartirmasangiz bo'sh qoldiring)", type: 'password' }], 'Saqlash', async (v) => {
    await api(`/api/users/${u.id}`, 'PUT', payload(v)); route(); toast('Saqlandi');
  });
  const dirName = (id) => dirs.find((d) => d.id === id)?.name || '—';
  const scopeCell = (u) => {
    if (u.role !== 'editor') return h('td', {}, dirName(u.direction_id));
    const names = u.boards.map((id) => S.boards.find((b) => b.id === id)?.title).filter(Boolean);
    return h('td', { title: names.join(', ') }, h('div', { class: 'board-chips' }, names.slice(0, 3).map((n) => h('span', { class: 'tag' }, n)), names.length > 3 ? h('span', { class: 'tag' }, `+${names.length - 3}`) : null));
  };
  if (embed) return { addButton: h('button', { class: 'btn primary', onclick: add }, '+ ', "Foydalanuvchi qo'shish"),
    table: h('section', { class: 'card', style: 'overflow-x:auto' }, h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, ['Login', 'F.I.O.', 'Rol', "Yo'nalish / planshetlar", ''].map((c) => h('th', {}, c)))),
      h('tbody', {}, users.map((u) => h('tr', {}, h('td', {}, u.login), h('td', {}, h('div', { class: 'u-cell' }, avatar(u), h('div', {}, h('b', {}, u.full_name), u.position ? h('small', {}, u.position) : null))), h('td', {}, ROLE_NAME[u.role]), scopeCell(u),
        h('td', { class: 'row-actions' }, h('button', { class: 'btn', onclick: () => edit(u) }, icon('edit'), 'Tahrirlash'),
          u.id === S.user.id ? null : h('button', { class: 'btn', onclick: () => askDelete("Bu foydalanuvchi o'chiriladi.", async () => { try { await api(`/api/users/${u.id}`, 'DELETE'); route(); toast("O'chirildi"); } catch (e) { toast(e.message); } }) }, "O'chirish"))))))) };
  return h('div', { class: 'stack' },
    h('div', { class: 'title-row' }, h('div', { class: 'page-title' }, h('h1', {}, 'Foydalanuvchilar'), h('p', {}, "Akkauntlar, rollar, mas'ul yo'nalishlar va biriktirilgan planshetlar")), h('button', { class: 'btn primary', onclick: add }, '+ ', "Foydalanuvchi qo'shish")),
    h('section', { class: 'card', style: 'overflow-x:auto' }, h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, ['Login', 'F.I.O.', 'Rol', "Yo'nalish / planshetlar", ''].map((c) => h('th', {}, c)))),
      h('tbody', {}, users.map((u) => h('tr', {}, h('td', {}, u.login), h('td', {}, h('div', { class: 'u-cell' }, avatar(u), h('div', {}, h('b', {}, u.full_name), u.position ? h('small', {}, u.position) : null))), h('td', {}, ROLE_NAME[u.role]), scopeCell(u),
        h('td', { class: 'row-actions' }, h('button', { class: 'btn', onclick: () => edit(u) }, icon('edit'), 'Tahrirlash'),
          u.id === S.user.id ? null : h('button', { class: 'btn', onclick: () => askDelete("Bu foydalanuvchi o'chiriladi.", async () => { try { await api(`/api/users/${u.id}`, 'DELETE'); route(); toast("O'chirildi"); } catch (e) { toast(e.message); } }) }, "O'chirish"))))))));
}

/* ---------- Nazorat ---------- */
const CHECKS = [
  ['Bakalavriat + magistratura = talabalar jami', (v) => v['students.bachelor'] + v['students.master'], (v) => v['students.total']],
  ["O'g'il bolalar + qizlar = talabalar jami", (v) => v['students.male'] + v['students.female'], (v) => v['students.total']],
  ["Ta'lim shakllari yig'indisi = bakalavriat", (v) => v['form.sum'], (v) => v['students.bachelor']],
  ["Kurslar yig'indisi = bakalavriat", (v) => v['course.sum'], (v) => v['students.bachelor']],
  ['Bandlar + sariq toifa + band emaslar = bitiruvchilar', (v) => v['emp.employed'] + v['emp.yellow'] + v['emp.none'], (v) => v['grad.total']],
  ['DSc + PhD himoyalari = jami himoyalar', (v) => v['def.dsc'] + v['def.phd'], (v) => v['def.total']],
  ['Ilmiy salohiyat = (DSc + PhD) / jami, %', (v) => Math.round(((v['staff.dsc'] + v['staff.phd']) / v['staff.total']) * 1000) / 10, (v) => v['sci.potential']],
];
const dayText = (iso) => iso.split('-').reverse().join('.');
function deadlineState(deadline) {
  if (!deadline) return null;
  const days = Math.ceil((new Date(`${deadline}T23:59:59`) - new Date()) / 86400000);
  return { days, late: days < 0 };
}
function directionStats(d) {
  let empty = 0; let est = 0; let total = 0;
  d.indicators.forEach((ind) => ind.rows.forEach((r) => { total += 1; if (r.value == null) empty += 1; else if (r.updated_by === 'Taxminiy qiymat') est += 1; }));
  return { empty, est, total, done: total - empty - est };
}
/* Sozlama qatori: belgi, sarlavha va izoh chapda, boshqaruv o'ngda, qo'shimchasi pastda. */
function setCard(ic, title, sub, controls, extra) {
  return h('section', { class: 'card set-card' },
    h('div', { class: 'card-head' }, h('div', { class: 'badge-i' }, icon(ic)), h('div', { class: 'grow' }, h('h3', {}, title), h('small', {}, sub)),
      controls ? h('div', { class: 'set-ctl' }, controls) : null),
    extra ? h('div', { class: 'set-extra' }, extra) : null);
}
async function viewControl(embed = false) {
  const isAdmin = S.user.role === 'admin';
  const [dirs, v, settings, snaps, audit] = await Promise.all([api('/api/indicators'), api('/api/values'), api('/api/settings'), api('/api/snapshots'), isAdmin ? api('/api/audit') : []]);
  const state = deadlineState(settings.deadline);
  const ACTIONS = { 'login.ok': 'Kirish', 'login.fail': 'Xato parol','login.blocked': 'Bloklangan kirish', 'password.change': 'Parol almashtirildi', 'password.wrong': 'Xato joriy parol',
    'user.create': "Foydalanuvchi qo'shildi", 'user.update': 'Foydalanuvchi tahrirlandi', 'user.delete': "Foydalanuvchi o'chirildi", 'user.cli': 'Konsoldan foydalanuvchi',
    'board.create': 'Planshet yaratildi', 'board.save': 'Planshet saqlandi', 'board.delete': "Planshet o'chirildi", 'board.archive': 'Planshet arxivlandi', 'board.unarchive': 'Planshet qaytarildi', 'board.restore': 'Versiya tiklandi', 'board.reorder': 'Tartib o\'zgardi',
    'settings.deadline': 'Muddat', 'snapshot.save': 'Davr saqlandi', 'snapshot.delete': "Davr o'chirildi", 'excel.import': "Excel'dan yuklash", 'opendata.sync': 'Ochiq manba yangilandi' };
  const risky = (a) => /fail|blocked|wrong|delete/.test(a);
  const auditCard = isAdmin ? h('section', { class: 'card', style: 'overflow-x:auto' }, h('h3', { style: 'margin-bottom:4px' }, 'Xavfsizlik jurnali'),
    h('p', { class: 'note', style: 'margin-bottom:10px' }, "Kirishlar, xato urinishlar va boshqaruv amallari (oxirgi 300 ta, 400 kun saqlanadi)"),
    audit.length ? h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ['Vaqt', 'Kim', 'IP', 'Amal', 'Tafsilot'].map((c) => h('th', {}, c)))),
      h('tbody', {}, audit.map((a) => h('tr', {}, h('td', {}, a.ts), h('td', {}, a.user_name || '—'), h('td', {}, h('code', {}, a.ip || '')),
        h('td', {}, risky(a.action) ? h('span', { class: 'warn-chip' }, ACTIONS[a.action] || a.action) : (ACTIONS[a.action] || a.action)), h('td', {}, a.detail || ''))))) : h('p', { class: 'note' }, "Hali yozuv yo'q")) : null;
  const problems = CHECKS.map(([label, a, b]) => ({ label, a: a(v), b: b(v) })).filter((c) => Number.isFinite(c.a) && Number.isFinite(c.b) && Math.abs(c.a - c.b) > 0.5);
  const deadlineInput = h('input', { type: 'date', value: settings.deadline || '', class: 'date-input', 'aria-label': 'Muddat' });
  const periodInput = h('input', { class: 'date-input', placeholder: 'Masalan, 2026-yanvar', 'aria-label': 'Davr nomi' });
  const parts = {
    deadline: setCard('clock', "To'ldirish muddati", !state ? 'Muddat belgilanmagan' : state.late ? `Muddat o'tgan: ${dayText(settings.deadline)}` : `${dayText(settings.deadline)} gacha, ${state.days} kun qoldi`,
      isAdmin ? [deadlineInput, h('button', { class: 'btn primary', onclick: async () => { try { await api('/api/settings', 'PUT', { deadline: deadlineInput.value }); route(); toast('Saqlandi'); } catch (e) { toast(e.message); } } }, 'Saqlash')] : null),
    duties: h('section', { class: 'card', style: 'overflow-x:auto' }, h('h3', { style: 'margin-bottom:10px' }, "Mas'ullar nazorati"), h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, ["Yo'nalish", "Mas'ul", "To'ldirilgan", "Bo'sh", 'Oxirgi kiritish'].map((c) => h('th', {}, c)))),
      h('tbody', {}, dirs.map((d) => { const s = directionStats(d); return h('tr', {}, h('td', {}, h('a', { href: `/indicators/${d.id}`, 'data-link': true, class: 'plain-link' }, d.name)), h('td', {}, d.responsible), h('td', {}, `${s.done} / ${s.total}`), h('td', {}, s.empty ? h('span', { class: 'warn-chip' }, s.empty) : '0'), h('td', {}, d.last_at || '—')); })))),
    consistency: h('section', { class: 'card' }, h('h3', { style: 'margin-bottom:10px' }, "Ma'lumotlar mosligi"),
      problems.length ? h('div', { class: 'checks' }, problems.map((c) => h('div', {}, icon('info'), h('span', {}, c.label), h('b', {}, `${fmt(c.a, 1)} ≠ ${fmt(c.b, 1)}`)))) : h('p', { class: 'note' }, 'Nomuvofiqlik topilmadi')),
    periods: setCard('chart', "Davrlar bo'yicha saqlash", "Joriy qiymatlar nusxasi saqlanadi va ko'rsatkichlar sahifasida dinamika chiqadi. Kamida 2 davr kerak.",
      isAdmin ? [periodInput, h('button', { class: 'btn primary', onclick: async () => { try { await api('/api/snapshots', 'POST', { period: periodInput.value }); route(); toast('Saqlandi'); } catch (e) { toast(e.message); } } }, 'Davrni saqlash')] : null,
      snaps.periods.length ? h('div', { class: 'plain-chips' }, snaps.periods.map((p) => h('span', {}, p, isAdmin ? h('button', { class: 'chip-x', 'aria-label': "O'chirish", onclick: () => askDelete("Bu davr ma'lumotlari o'chiriladi.", async () => { try { await api(`/api/snapshots/${encodeURIComponent(p)}`, 'DELETE'); route(); } catch (e) { toast(e.message); } }) }, '×') : null))) : h('p', { class: 'note' }, 'Hali davr saqlanmagan')),
    audit: auditCard, auditRows: audit,
  };
  if (embed) return parts;
  return h('div', { class: 'stack' },
    h('div', { class: 'page-title' }, h('h1', {}, 'Nazorat'), h('p', {}, "Mas'ullar, ma'lumotlar mosligi va davrlar")),
    parts.deadline, parts.duties, parts.consistency, parts.periods, parts.audit);
}
/* ---------- Sozlamalar (administrator): nazorat, foydalanuvchilar, xavfsizlik ---------- */
const SETTINGS_TABS = [
  ['umumiy', 'Umumiy', 'clock', "To'ldirish muddati, davrlar va universitet ma'lumotlari"],
  ['planshetlar', 'Planshetlar', 'board', "Yangi planshet, biriktirish, blok qo'shish, arxiv va o'zgarishlar tarixi"],
  ['nazorat', 'Nazorat', 'check', "Mas'ullar holati va ma'lumotlar mosligi"],
  ['foydalanuvchilar', 'Foydalanuvchilar', 'user', "Akkauntlar, rollar, mas'ul yo'nalishlar va biriktirilgan planshetlar"],
  ['xavfsizlik', 'Xavfsizlik', 'lock', "Parol va kirish jurnali"],
];
async function viewSettings(tabId) {
  const tab = SETTINGS_TABS.find((x) => x[0] === tabId) || SETTINGS_TABS[0];
  let action = null; let body = [];
  if (tab[0] === 'foydalanuvchilar') {
    const u = await viewUsers(true);
    action = u.addButton; body = [u.table];
  } else if (tab[0] === 'planshetlar') {
    S.boards = await api('/api/boards');
    const reload = async () => { S.boards = await api('/api/boards'); route(); };
    action = h('div', { class: 'toolbar' },
      h('button', { class: 'btn', onclick: boardArchiveList }, icon('doc'), 'Arxiv'),
      h('button', { class: 'btn primary', onclick: boardNew }, '+ ', 'Yangi planshet'));
    body = [h('section', { class: 'card', style: 'overflow-x:auto' }, S.boards.length
      ? h('table', { class: 'data' },
        h('thead', {}, h('tr', {}, ['№', 'Nomi', "Kim ko'radi", "Oxirgi o'zgarish", ''].map((c) => h('th', {}, c)))),
        h('tbody', {}, S.boards.map((b, i) => h('tr', {},
          h('td', {}, String(i + 1)),
          h('td', {}, h('a', { href: `/planshetlar#p-${b.id}`, 'data-link': true, class: 'plain-link' }, b.title)),
          h('td', {}, b.restricted ? h('span', { class: 'tag' }, icon('lock'), ' Yopiq') : 'Barcha foydalanuvchilar'),
          h('td', {}, b.updated_at ? `${b.updated_at}${b.updated_by ? ` · ${b.updated_by}` : ''}` : '—'),
          h('td', { class: 'row-actions' },
            b.summary ? h('button', { class: 'btn sm', onclick: () => openRefPicker(b, async (msg) => { await reload(); toast(msg); }) }, '+ ', "Blok qo'shish") : null,
            h('button', { class: 'btn sm', onclick: () => boardAccess(b, reload) }, icon('users'), 'Biriktirish'),
            h('button', { class: 'btn sm', onclick: () => boardHistory(b, true) }, icon('clock'), 'Tarix'))))))
      : h('p', { class: 'note' }, "Planshetlar yo'q"))];
  } else {
    const c = await viewControl(true);
    if (tab[0] === 'umumiy') {
      body = [c.deadline, c.periods,
        setCard('map', "Universitet ma'lumotlari", "Umumiy ma'lumotlar va xaritadagi joylar",
          h('button', { class: 'btn', onclick: editSite }, icon('edit'), 'Tahrirlash'))];
    } else if (tab[0] === 'nazorat') {
      body = [c.duties, c.consistency];
    } else {
      const count = (re) => c.auditRows.filter((a) => re.test(a.action)).length;
      body = [
        h('div', { class: 'grid g3' },
          kpi('Muvaffaqiyatli kirishlar', 'check', null, count(/^login\.ok$/), 'ta', null, 'Oxirgi yozuvlar ichida'),
          kpi('Xato urinishlar', 'info', null, count(/^(login\.fail|password\.wrong)$/), 'ta', null, 'Oxirgi yozuvlar ichida'),
          kpi('Bloklangan kirishlar', 'lock', null, count(/^login\.blocked$/), 'ta', null, 'Oxirgi yozuvlar ichida')),
        h('section', { class: 'card' }, h('h3', { class: 'card-title' }, "Parolni o'zgartirish"), passwordForm(() => toast('Parol almashtirildi'))),
        c.audit];
    }
  }
  const nav = h('nav', { class: 'set-nav', 'aria-label': "Sozlamalar bo'limlari" }, SETTINGS_TABS.map(([id, label, ic]) =>
    h('a', { href: `/sozlamalar/${id}`, 'data-link': true, class: id === tab[0] ? 'on' : '', 'aria-current': id === tab[0] ? 'page' : null }, icon(ic), label)));
  return h('div', { class: 'stack' },
    h('div', { class: 'page-title' }, h('h1', {}, 'Sozlamalar'), h('p', {}, "Tizim, foydalanuvchilar va xavfsizlik sozlamalari")),
    h('div', { class: 'set-layout' }, nav,
      h('div', { class: 'set-body stack' },
        h('div', { class: 'set-head' }, h('div', {}, h('h2', {}, tab[1]), h('p', {}, tab[3])), action),
        ...body)));
}
/* ---------- Planshetlarni boshqarish (Sozlamalar > Planshetlar) ---------- */
async function boardGo(id) { S.boards = await api('/api/boards'); go(`/planshetlar#p-${id}`); }
function boardNew() {
  formDialog('Yangi planshet', [{ name: 'title', label: 'Nomi', required: true },
  { name: 'copy', label: 'Asos', type: 'select', options: [['', tr("Bo'sh planshet")], ...S.boards.map((b) => [b.id, tr(b.title)])] }], "Qo'shish", async (v) => {
  const res = await api('/api/boards', 'POST', { title: v.title, copy_from: v.copy ? Number(v.copy) : null });
  await boardGo(res.id);
});
}
async function boardAccess(board, after) {
  try {
    const st = await api('/api/structure');
    formDialog('Planshetni biriktirish', [
      { name: 'directions', label: 'Tahrirlay oladigan prorektorlar', type: 'checks', value: board.directions || [], options: st.branches.map((x) => [x.direction_id, x.responsible]) },
      { name: 'restricted', label: "Kim ko'radi", type: 'select', value: board.restricted ? '1' : '0',
        options: [['0', 'Barcha foydalanuvchilar'], ['1', "Faqat rektor, biriktirilgan prorektor va mas'ul xodim"]] },
    ], 'Saqlash', async (v) => {
      await api(`/api/boards/${board.id}/access`, 'PUT', { directions: v.directions, restricted: v.restricted === '1' });
      await after();
      toast('Saqlandi');
    });
  } catch (e) { toast(e.message); }
}
async function boardArchiveList() {
  try {
    const list = await api('/api/boards/archive');
    const dlg = h('dialog', { onclose: () => dlg.remove() },
      h('div', { class: 'title-row', style: 'margin-bottom:10px' }, h('h3', {}, 'Arxivdagi planshetlar'), h('button', { class: 'btn', onclick: () => dlg.close() }, 'Yopish')),
      h('p', { class: 'note', style: 'margin:0 0 10px' }, "Bu planshetlarning ma'lumoti boshqa planshetlarga ko'chirilgan. Qaytarilgan planshet ro'yxat oxiriga qo'shiladi."),
      list.length ? list.map((x) => h('div', { class: 'ver' }, h('span', {}, h('b', {}, x.title), ` · ${x.scope}`), h('button', {
        class: 'btn',
        onclick: async () => {
          try { await api(`/api/boards/${x.id}/unarchive`, 'POST', {}); S.boards = await api('/api/boards'); dlg.close(); go(`/planshetlar#p-${x.id}`); toast('Qaytarildi'); } catch (e) { toast(e.message); }
        },
      }, 'Qaytarish'))) : h('p', { class: 'note' }, "Arxiv bo'sh"));
    translate(dlg);
    document.body.append(dlg);
    dlg.showModal();
  } catch (e) { toast(e.message); }
}
async function boardHistory(board, canEdit) {
  try {
    const versions = await api(`/api/boards/${board.id}/versions`);
    const dlg = h('dialog', { onclose: () => dlg.remove() },
      h('div', { class: 'title-row', style: 'margin-bottom:10px' }, h('h3', {}, "O'zgarishlar tarixi"), h('button', { class: 'btn', onclick: () => dlg.close() }, 'Yopish')),
      versions.length ? versions.map((x) => h('div', { class: 'ver' }, h('span', {}, `${x.ts} · ${x.user_name}`), canEdit ? h('button', {
        class: 'btn',
        onclick: async () => {
          try {
            await api(`/api/boards/${board.id}/restore/${x.id}`, 'POST', {});
            S.boards = await api('/api/boards');
            dlg.close(); route(); toast('Tiklandi');
          } catch (e) { toast(e.message); }
        },
      }, 'Tiklash') : null)) : h('p', { class: 'note' }, "Hali o'zgarishlar yo'q"));
    translate(dlg);
    document.body.append(dlg);
    dlg.showModal();
  } catch (e) { toast(e.message); }
}

async function checkConsistency() {
  try {
    const v = await api('/api/values');
    const bad = CHECKS.map(([label, a, b]) => ({ label, a: a(v), b: b(v) })).find((c) => Number.isFinite(c.a) && Number.isFinite(c.b) && Math.abs(c.a - c.b) > 0.5);
    if (bad) setTimeout(() => toast(`${tr('Mos emas')}: ${tr(bad.label)} (${fmt(bad.a, 1)} ≠ ${fmt(bad.b, 1)})`), 1600);
  } catch { /* tekshiruv ixtiyoriy */ }
}
async function reminderBanner() {
  if (S.user.role !== 'prorector') return null;
  const [d, settings] = await Promise.all([api(`/api/indicators/${S.user.direction_id}`), api('/api/settings')]);
  const manual = { ...d, indicators: d.indicators.filter((i) => i.source === 'manual') };
  const s = directionStats(manual); const todo = s.empty + s.est;
  if (!todo) return null;
  const state = deadlineState(settings.deadline);
  return h('a', { class: 'callout reminder', href: `/indicators/${d.id}`, 'data-link': true }, icon('clock'), h('span', {}, `Yo'nalishingizda ${todo} ta qator to'ldirilishi kerak`), state ? h('b', {}, state.late ? "Muddat o'tgan" : `${dayText(settings.deadline)} gacha`) : null);
}

/* ---------- Excel'dan yuklash ---------- */
async function importExcel(file) {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
    const data = btoa(bin);
    const res = await api('/api/indicators/import', 'POST', { data, apply: false });
    const summary = h('p', { class: 'note' }, `${res.changes.length} ta qator o'zgaradi` , res.denied ? ` · ${res.denied} ta ruxsat yo'q` : '', res.unknown ? ` · ${res.unknown} ta topilmadi` : '', res.invalid ? ` · ${res.invalid} ta noto'g'ri` : '');
    const dlg = h('dialog', { class: 'catalog', onclose: () => dlg.remove() }, h('h3', { style: 'margin-bottom:6px' }, "Excel'dan yuklash"), summary,
      h('div', { class: 'lp-list' }, res.changes.slice(0, 200).map((c) => h('div', { class: 'imp-row' }, h('span', {}, `${c.code} · ${c.label}`), h('b', {}, `${fmt(c.old, 3)} → ${fmt(c.new, 3)}`)))),
      h('div', { class: 'confirm-btns' }, h('button', { class: 'btn', onclick: () => dlg.close() }, 'Bekor qilish'),
        res.changes.length ? h('button', { class: 'btn primary', onclick: async () => { try { await api('/api/indicators/import', 'POST', { data, apply: true }); dlg.close(); dlg.remove(); route(); toast('Saqlandi'); } catch (e) { toast(e.message); } } }, "Qo'llash") : null));
    translate(dlg);
    document.body.append(dlg);
    dlg.showModal();
  } catch (e) { toast(e.message); }
}

/* ---------- Taqdimot rejimi ---------- */
function startPresentation(startIndex) {
  let i = startIndex; let sec = 15; let timer = null; let paused = false;
  const stage = h('div', { class: 'p-stage' });
  const counter = h('span', {});
  const pauseBtn = h('button', { 'aria-label': 'Pauza', onclick: () => { paused = !paused; pauseBtn.textContent = paused ? '▶' : '❚❚'; arm(); } }, '❚❚');
  const secSel = h('select', { 'aria-label': 'Interval', onchange: (e) => { sec = Number(e.target.value); arm(); } }, [10, 15, 30, 60].map((s) => h('option', { value: s, selected: s === 15 }, `${s} s`)));
  const show = () => {
    stage.replaceChildren(renderBoard(S.boards[i], false));
    translate(stage);
    counter.textContent = `${i + 1} / ${S.boards.length}`;
    fitBoard();
    requestAnimationFrame(fitBoard);
  };
  const step = (d) => { i = (i + d + S.boards.length) % S.boards.length; show(); arm(); };
  function arm() { clearTimeout(timer); if (!paused) timer = setTimeout(() => step(1), sec * 1000); }
  const onKey = (e) => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === ' ') { e.preventDefault(); pauseBtn.click(); } else if (e.key === 'Escape') finish();
  };
  function finish() {
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', onFs);
    host.remove();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }
  function onFs() { if (!document.fullscreenElement) finish(); }
  const host = h('div', { class: 'present' }, stage, h('div', { class: 'p-bar' },
    h('button', { 'aria-label': 'Oldingi planshet', onclick: () => step(-1) }, '←'), counter, h('button', { 'aria-label': 'Keyingi planshet', onclick: () => step(1) }, '→'), pauseBtn, secSel, h('button', { 'aria-label': 'Yopish', onclick: finish }, '×')));
  translate(host);
  document.body.append(host);
  document.addEventListener('keydown', onKey, true);
  show(); arm();
  host.requestFullscreen?.().then(() => document.addEventListener('fullscreenchange', onFs)).catch(() => {});
}

/* ---------- Login ---------- */
const LANGS = [['lat', 'Lat'], ['cyr', 'Кир'], ['ru', 'Рус'], ['en', 'Eng']];
function langSeg() {
  const seg = h('div', { class: 'seg notr', role: 'radiogroup', 'aria-label': 'Til' }, LANGS.map(([k, l]) => h('button', { class: S.lang === k ? 'on' : '', role: 'radio', 'aria-checked': String(S.lang === k), onclick: () => setLang(k) }, l)));
  return seg;
}
/* QarDU logosidagi qanot belgisi (logo/mark.svg dagi shakl), rejim tugmasi uchun */
function qarduMark() {
  const id = `qg${Math.random().toString(36).slice(2, 8)}`;
  const el = svg('svg', { class: 'qmark', viewBox: '298 200 292 80', 'aria-hidden': 'true' },
    svg('defs', {}, svg('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '0' },
      svg('stop', { offset: '0', 'stop-color': '#662483' }), svg('stop', { offset: '.55', 'stop-color': '#7A1F86' }),
      svg('stop', { offset: '.8', 'stop-color': '#951B81' }), svg('stop', { offset: '1', 'stop-color': '#F9CF33' }))),
    svg('path', { fill: `url(#${id})`, d: 'M587.31,205.59l-65.27,50.39l0,0.03l-27.4,21.14c0,0,8.97-46.95-194.08-24.94c0.15-0.01,0.39-0.04,0.78-0.11L587.31,205.59z' }),
    svg('path', { fill: 'currentColor', opacity: '.18', d: 'M522.05,255.98l0,0.03l-27.4,21.14c0,0,8.97-46.95-194.08-24.94c0.15-0.01,0.39-0.04,0.78-0.11C316.75,250.02,592.23,200.84,522.05,255.98z' }));
  return el;
}
/* Rejim tanlagich: odatda faqat ishlab turgan rejim belgisi; kursor olib borilganda (yoki bosilganda) ostida uchala rejim chiqadi */
const themeSeg = () => {
  const now = THEMES.find((x) => x.id === themeMode()) || THEMES[0];
  const wrap = h('div', { class: 'theme-sw' });
  const cur = h('button', { type: 'button', class: 'icon-btn theme-cur', 'aria-haspopup': 'true', 'aria-label': `${tr(now.l)} · ${tr("Ko'rinish rejimi")}`, title: tr(now.l),
    onclick: () => wrap.classList.toggle('open') }, now.ic());
  const menu = h('div', { class: 'theme-menu', role: 'radiogroup', 'aria-label': tr("Ko'rinish rejimi") },
    THEMES.map((x) => h('button', { type: 'button', class: `theme-opt${x.id === now.id ? ' on' : ''}`, role: 'radio', 'aria-checked': String(x.id === now.id),
      'aria-label': tr(x.l), title: tr(x.l), 'data-mode': x.id,
      onclick: () => { wrap.classList.remove('open'); if (x.id !== now.id) { setTheme(x.id); route(); } } }, x.ic())));
  wrap.append(cur, menu);
  wrap.addEventListener('mouseleave', () => wrap.classList.remove('open'));
  return wrap;
};
/* Portalning asosiy sahifasiga qaytish. href'ni withBase'dan o'tkazmaymiz: u panel yo'li emas. */
function homeLink(cls = 'login-home') {
  if (!PORTAL) return null;
  const a = h('a', { class: cls, title: 'Asosiy sahifaga qaytish' }, icon('back'), h('span', { class: 'nl' }, 'Asosiy sahifaga qaytish'));
  a.setAttribute('href', PORTAL);
  return a;
}
function viewLogin() {
  const error = h('p', { class: 'error', hidden: true });
  const login = h('input', { name: 'login', autocomplete: 'username', placeholder: 'Loginingiz', required: true, autofocus: true });
  const pass = h('input', { name: 'password', type: 'password', autocomplete: 'current-password', placeholder: 'Parolingiz', required: true });
  const submit = h('button', { class: 'submit', type: 'submit' }, 'Kirish', icon('arrow'));
  const form = h('form', {
    class: 'card',
    onsubmit: async (e) => {
      e.preventDefault();
      submit.disabled = true; error.hidden = true;
      try {
        await api('/api/login', 'POST', { login: login.value, password: pass.value });
        await boot();
        go('/');
      } catch (err) { error.textContent = tr(err.message); error.hidden = false; }
      submit.disabled = false;
    },
  }, error,
  h('label', { class: 'field' }, 'Login', h('div', {}, icon('user'), login)),
  h('label', { class: 'field' }, 'Parol', h('div', {}, icon('lock'), pass, h('button', { type: 'button', 'aria-label': "Parolni ko'rsatish", onclick: () => { pass.type = pass.type === 'password' ? 'text' : 'password'; } }, icon('eye')))),
  submit);
  return h('div', { class: 'login' },
    h('aside', { class: 'login-art' }, h('img', { class: 'login-logo', src: logoSrc(true), alt: S.cfg.org_name }),
      h('div', {}, h('h1', {}, S.cfg.org_name), h('p', {}, S.cfg.tagline),
        h('div', { class: 'features' }, [['chart', "Talaba va kadrlar statistikasi"], ['edit', "Mas'ul prorektorlar kiritadigan ko'rsatkichlar"], ['board', 'Xarita va taqdimot planshetlari']].map(([ic, t]) => h('div', { class: 'feat' }, h('span', {}, icon(ic)), t)))),
      h('small', { class: 'copy' }, `© ${S.cfg.org_name}`)),
    h('main', { class: 'login-side' }, h('div', { class: 'login-tools' }, langSeg(), themeSeg()),
      h('div', { class: 'login-box' }, h('h2', {}, 'Tizimga kirish'), h('p', {}, 'Davom etish uchun login va parolingizni kiriting'), form,
        h('p', { class: 'hint' }, icon('info'), 'Login va parolni tizim administratori beradi'),
        homeLink())));
}

/* ---------- Shell va router ---------- */
const ROLE_NAME = { admin: 'Administrator', rector: 'Rahbar', prorector: 'Prorektor', editor: "Mas'ul xodim", viewer: "Ko'ruvchi" };
function shell(path, content) {
  const closeMenu = () => { S.menuOpen = false; side.classList.remove('open'); scrim.classList.remove('open'); };
  const activeHash = Number(location.hash.replace('#p-', '')) || S.boards[0]?.id;
  const link = (href, ic, label, on) => h('a', { href, 'data-link': true, class: on ? 'on' : '', onclick: closeMenu, title: label }, icon(ic), h('span', { class: 'nl' }, label));
  const collapsed = store.get('side') === 'collapsed';
  const toggleSide = () => {
    const next = !layout.classList.contains('collapsed');
    layout.classList.toggle('collapsed', next);
    store.set('side', next ? 'collapsed' : 'open');
    const label = next ? 'Panelni yoyish' : "Panelni yig'ish";
    toggleBtn.setAttribute('aria-label', tr(label)); toggleBtn.title = tr(label);
    toggleBtn.replaceChildren(icon(next ? 'chevR' : 'chevL'));
    setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 220);
  };
  const toggleBtn = h('button', { class: 'side-toggle', 'aria-label': collapsed ? 'Panelni yoyish' : "Panelni yig'ish", title: collapsed ? 'Panelni yoyish' : "Panelni yig'ish", onclick: toggleSide }, icon(collapsed ? 'chevR' : 'chevL'));
  const side = h('aside', { class: 'sidebar' },
    toggleBtn,
    h('nav', { class: 'nav', onscroll: (e) => { S.navTop = e.currentTarget.scrollTop; } },
      S.user.role === 'editor' ? null : [
        link('/', 'home', 'Bosh sahifa', path === '/' || path.startsWith('/bolim')),
        link('/indicators', 'chart', "Ko'rsatkichlar", path.startsWith('/indicators')),
        link('/tuzilma', 'org', 'Boshqaruv tuzilmasi', path === '/tuzilma'),
        link('/passport', 'map', 'Universitet', path === '/passport')],
      S.user.role === 'admin' ? link('/sozlamalar', 'sliders', 'Sozlamalar', /^\/(sozlamalar|nazorat|foydalanuvchilar)/.test(path)) : null,
      link('/planshetlar', 'board', 'Planshetlar', path === '/planshetlar'),
      h('div', { class: 'subnav' }, S.boards.map((b, i) => h('a', { href: `/planshetlar#p-${b.id}`, 'data-link': true, onclick: closeMenu, class: path === '/planshetlar' && b.id === activeHash ? 'on' : '' }, h('em', {}, i + 1), h('span', {}, b.title))))),
    h('div', { class: 'side-foot' },
      h('div', { class: 'who' },
        h('a', { class: `who-link ${path === '/profil' ? 'on' : ''}`, href: '/profil', 'data-link': true, onclick: closeMenu, title: 'Profil' }, avatar(S.user), h('div', {}, h('b', {}, S.user.full_name), h('small', {}, ROLE_NAME[S.user.role]))),
        h('button', { class: 'icon-btn plain', 'aria-label': 'Chiqish', title: 'Chiqish', onclick: logout }, icon('logout'))),
      langSeg()));
  const scrim = h('div', { class: 'scrim', onclick: closeMenu });
  const layout = h('div', { class: `layout ${collapsed ? 'collapsed' : ''}` }, side, scrim, h('main', { class: `main ${path === '/planshetlar' || path === '/' || path.startsWith('/indicators') || path.startsWith('/bolim') ? 'wide' : ''}` }, content));
  return [
    h('header', { class: 'topbar' }, h('a', { href: '/', 'data-link': true, class: 'brand' }, siteLogo('top-logo'), h('small', { class: 'panel-name' }, S.cfg.panel_name)),
      h('span', { class: 'dev-badge', role: 'note' }, icon('flask'), 'Sayt sinov rejimida ishlab chiqilmoqda.'),
      h('span', { class: 'spacer' }), themeSeg(),
      h('button', { class: 'icon-btn plain menu-btn', 'aria-label': 'Menyu', onclick: () => { side.classList.add('open'); scrim.classList.add('open'); } }, icon('menu'))),
    layout,
  ];
}
const logout = async () => { await api('/api/logout', 'POST', {}).catch(() => {}); S.user = null; go('/login'); };
/* ---------- Profil ---------- */
function viewProfile() {
  const u = S.user;
  const fileInput = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, onchange: async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try { const res = await api('/api/me/photo', 'POST', { data: await shrinkPhoto(file, 800) }); u.photo = res.photo; route(); toast('Rasm saqlandi'); } catch (err) { toast(err.message); }
  } });
  const rows = [['F.I.Sh.', u.full_name], ['Lavozimi', u.position || ROLE_NAME[u.role]], ['Login', h('code', {}, u.login)], ['Rol', ROLE_NAME[u.role]],
    u.role === 'editor' ? ['Biriktirilgan planshetlar', h('div', { class: 'board-chips' }, (u.boards || []).map((id) => S.boards.find((b) => b.id === id)).filter(Boolean).map((b) => h('a', { class: 'tag', href: `/planshetlar#p-${b.id}`, 'data-link': true }, b.title)))] : null,
    ["Ro'yxatga olingan", u.created_at || '—']].filter(Boolean);
  const form = passwordForm(() => toast('Parol almashtirildi'));
  return h('div', { class: 'stack profile' },
    h('div', { class: 'page-title' }, h('h1', {}, 'Profil'), h('p', {}, "Rasmingiz va parolingizni shu yerda o'zgartirasiz")),
    h('section', { class: 'card profile-card' },
      avatar(u, 'ph'),
      h('div', { class: 'toolbar', style: 'justify-content:center' }, h('button', { class: 'btn', onclick: () => fileInput.click() }, icon('edit'), 'Rasm tanlash'),
        u.photo ? h('button', { class: 'btn', onclick: () => askDelete("Profil rasmi o'chiriladi.", async () => { try { await api('/api/me/photo', 'DELETE'); u.photo = null; route(); } catch (e) { toast(e.message); } }) }, "Rasmni o'chirish") : null, fileInput),
      h('p', { class: 'note' }, "JPEG, PNG yoki WebP. Yuz rasmning yuqori qismida bo'lsin: kartada yuqori qismi ko'rinadi."),
      h('div', { class: 'profile-name' }, h('h2', {}, u.full_name), h('p', {}, u.position || ROLE_NAME[u.role]), h('span', { class: 'tag' }, ROLE_NAME[u.role]))),
    h('div', { class: 'grid g2' },
      h('section', { class: 'card' }, h('h3', { class: 'card-title' }, "Ma'lumotlarim"),
        h('div', { class: 'deftable' }, rows.map(([k, v]) => h('div', {}, h('span', {}, k), h('b', {}, v)))),
        h('p', { class: 'note', style: 'margin-top:12px' }, "F.I.Sh., login, lavozim va biriktirilgan bo'limni administrator o'zgartiradi.")),
      h('section', { class: 'card' }, h('h3', { class: 'card-title' }, "Parolni o'zgartirish"), form)));
}
function passwordForm(onDone) {
  const err = h('p', { class: 'error', hidden: true });
  const pw = (name, label) => h('label', { class: 'dlg-field' }, h('span', {}, label), h('input', { name, type: 'password', required: true, autocomplete: name === 'old' ? 'current-password' : 'new-password' }));
  return h('form', { class: 'pw-form', onsubmit: async (e) => {
    e.preventDefault(); err.hidden = true;
    const v = Object.fromEntries(new FormData(e.target));
    if (v.new !== v.repeat) { err.textContent = tr('Yangi parollar bir xil emas'); err.hidden = false; return; }
    try { await api('/api/me/password', 'POST', { old: v.old, new: v.new }); e.target.reset(); onDone(); } catch (x) { err.textContent = tr(x.message); err.hidden = false; }
  } }, err, pw('old', 'Joriy parol'), pw('new', 'Yangi parol'), pw('repeat', 'Yangi parolni takrorlang'),
  h('p', { class: 'note' }, "Kamida 8 belgi. Boshqa saytlarda ishlatmagan parolingizni tanlang."),
  h('button', { class: 'btn primary', type: 'submit' }, icon('lock'), "Parolni o'zgartirish"));
}

/* ---------- Boshqaruv tuzilmasi ---------- */
async function viewStructure() {
  const st = await api('/api/structure');
  const personCard = (p, fallbackPos, cls = '') => h('div', { class: `card person ${cls}` },
    avatar(p || { full_name: fallbackPos }, 'ph'),
    h('h3', {}, p?.full_name || 'Biriktirilmagan'), h('p', {}, p?.position || fallbackPos));
  /* Birinchi 3 ta planshet ko'rinadi; "yana N ta planshet" bosilsa qolganlari ham ochiladi (yana bosilsa yig'iladi) */
  const boardLinks = (list) => {
    if (!list.length) return h('small', { class: 'muted' }, "Planshet biriktirilmagan");
    const link = (b) => h('a', { href: `/planshetlar#p-${b.id}`, 'data-link': true }, b.title, ' →');
    const rest = h('div', { class: 'org-more', hidden: true }, list.slice(3).map(link));
    const more = `${tr('yana')} ${list.length - 3} ${tr('ta planshet')}`;
    const btn = list.length > 3 ? h('button', { type: 'button', class: 'org-toggle', 'aria-expanded': 'false', onclick: () => {
      rest.hidden = !rest.hidden; btn.setAttribute('aria-expanded', String(!rest.hidden)); btn.textContent = rest.hidden ? more : tr("Yig'ish");
    } }, more) : null;
    return h('div', { class: 'org-boards' }, list.slice(0, 3).map(link), rest, btn);
  };
  let mode = 'tree';
  try { mode = localStorage.getItem('orgView') || 'tree'; } catch { /* brauzer xotirasi yopiq */ }
  const wrap = h('div', { class: `org-wrap ${mode}` });
  const setMode = (m) => { mode = m; wrap.className = `org-wrap ${m}`; seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.m === m))); try { localStorage.setItem('orgView', m); } catch { /* yo'q */ } };
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': "Ko'rinish" },
    h('button', { type: 'button', 'data-m': 'tree', 'aria-pressed': String(mode === 'tree'), onclick: () => setMode('tree') }, icon('org'), 'Daraxt'),
    h('button', { type: 'button', 'data-m': 'cards', 'aria-pressed': String(mode === 'cards'), onclick: () => setMode('cards') }, icon('home'), 'Kartalar'));
  wrap.append(
    h('div', { class: 'org-top' }, personCard(st.rector, 'Rektor', 'lead')),
    h('div', { class: 'org-line', 'aria-hidden': 'true' }),
    h('div', { class: 'org-grid', style: `--n:${st.branches.length}` }, st.branches.map((b) => h('div', { class: 'org-branch' },
      personCard(b.person, b.responsible),
      h('div', { class: 'org-dir' },
        h('h4', {}, icon(b.icon), b.direction),
        h('a', { class: 'org-ind', href: `/indicators/${b.direction_id}`, 'data-link': true }, icon('chart'), "Ko'rsatkichlar"),
        boardLinks(b.boards))))));
  return h('div', { class: 'stack' },
    h('div', { class: 'page-title row' }, h('div', {}, h('h1', {}, 'Boshqaruv tuzilmasi'), h('p', {}, "Rektor, prorektorlar va ularga biriktirilgan mas'ul yo'nalishlar. Yo'nalishni bosing: uning plansheti ochiladi")), seg),
    wrap);
}

async function resolve(path) {
  if (path === '/') return viewHome();
  const sec = path.match(/^\/bolim\/([\w-]+)$/);
  if (sec && SECTIONS[sec[1]]) { S.values = await api('/api/values'); return SECTIONS[sec[1]](S.values); }
  if (path === '/profil') return viewProfile();
  if (path === '/tuzilma') return viewStructure();
  if (path === '/indicators') return viewIndicators();
  const dir = path.match(/^\/indicators\/(\d+)$/);
  if (dir) { S.values = await api('/api/values'); return viewDirection(Number(dir[1])); }
  if (path === '/passport') return viewMap();
  const settings = path.match(/^\/(?:sozlamalar(?:\/([\w-]+))?|(nazorat)|(foydalanuvchilar))$/);
  if (settings) return S.user.role === 'admin' ? viewSettings(settings[1] || settings[2] || settings[3]) : h('div', { class: 'card empty' }, 'Sahifa topilmadi');
  if (path === '/planshetlar') {
    [S.values, S.snaps, S.settingsCache] = await Promise.all([api('/api/values'), api('/api/snapshots').catch(() => null), api('/api/settings').catch(() => ({}))]);
    return viewBoards();
  }
  return h('div', { class: 'card empty' }, 'Sahifa topilmadi');
}
/* Sahifa ma'lumoti kech kelsa (0,16 s dan ko'p) shu skelet ko'rinadi. */
function skeleton(path) {
  const bar = (w, cls = '') => h('i', { class: `sk ${cls}`, style: `width:${w}` });
  const card = (lines = 3, tall = false) => h('div', { class: `card sk-card ${tall ? 'tall' : ''}` }, bar('42%', 'h'), Array.from({ length: lines }, (_, i) => bar(`${[92, 76, 84, 64][i % 4]}%`)));
  const board = path === '/planshetlar';
  return h('div', { class: 'stack sk-page', 'aria-busy': 'true', 'aria-label': tr('Yuklanmoqda') },
    h('div', { class: 'sk-title' }, bar('min(320px, 70%)', 'xl'), bar('min(460px, 90%)')),
    board ? h('div', { class: 'card sk-card tall board-sk' }, bar('100%', 'band'), h('div', { class: 'grid g3' }, card(2), card(2), card(2)), card(4, true))
      : [h('div', { class: 'grid g3' }, card(2), card(2), card(2)), h('div', { class: 'grid g2' }, card(4, true), card(4, true))]);
}
/* Yon panel qayta chizilganda aylantirish joyi saqlanadi; tanlangan band ko'rinmay qolsa, o'shanga suriladi. */
function keepNav() {
  const nav = document.querySelector('.sidebar .nav');
  if (!nav) return;
  nav.scrollTop = S.navTop || 0;
  const on = nav.querySelector('.subnav a.on');
  if (on) {
    const r = on.getBoundingClientRect(); const n = nav.getBoundingClientRect();
    if (r.top < n.top || r.bottom > n.bottom) { on.scrollIntoView({ block: 'nearest' }); S.navTop = nav.scrollTop; }
  }
}
async function route() {
  const id = ++S.renderId;
  const path = appPath();
  document.title = `${tr(S.cfg.org_short)} — ${tr(S.cfg.panel_name)}`;
  if (!S.user) {
    if (path !== '/login') history.replaceState(null, '', withBase('/login'));
    app.replaceChildren(viewLogin());
    translate(app);
    return;
  }
  if (path === '/login') { history.replaceState(null, '', withBase('/')); return route(); }
  // Mas'ul xodim faqat o'ziga biriktirilgan planshetlarni va o'z profilini ko'radi.
  if (S.user.role === 'editor' && path !== '/planshetlar' && path !== '/profil') { history.replaceState(null, '', withBase('/planshetlar') + location.hash); return route(); }
  let node;
  const skTimer = setTimeout(() => { if (id === S.renderId && S.user && !route.keep) { app.replaceChildren(...shell(path, skeleton(path))); translate(app); keepNav(); } }, 160);
  try { node = await resolve(path); }
  catch (e) { node = h('div', { class: 'card empty' }, e.message); }
  clearTimeout(skTimer);
  if (id !== S.renderId) return;
  const y = window.scrollY;
  app.replaceChildren(...shell(path, node));
  translate(app);
  keepNav();
  if (node.afterMount) node.afterMount();
  window.scrollTo(0, route.keep ? y : 0);
  route.keep = false;
}
async function boot() {
  S.user = await api('/api/me');
  await loadI18n();
  S.boards = await api('/api/boards');
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]');
  if (!a || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});
window.addEventListener('popstate', route);
window.addEventListener('hashchange', route);
const tip = document.getElementById('tip');
document.addEventListener('mousemove', (e) => {
  const t = e.target.closest?.('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.getAttribute('data-tip');
  tip.hidden = false;
  tip.style.left = `${Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)}px`;
  tip.style.top = `${e.clientY + 14}px`;
});

(async () => {
  S.cfg = await (await fetch(withBase('/api/config'))).json();
  if (!LANG_TAG[S.lang]) S.lang = 'lat';
  document.documentElement.lang = LANG_TAG[S.lang];
  const r = await fetch(withBase('/api/me'), { credentials: 'same-origin' });
  if (r.ok) await boot().catch(() => { S.user = null; });
  route();
})();
