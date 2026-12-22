// Bible Maps: a town with a biblical name beside the place it was named for, drawn at the same
// scale, with every street, river and border written in the verses that name it (micrography).
// Pure canvas, no DOM beyond that, so the page and the thumbnail script draw the same poster.
//
// Design space is 150 units to the inch: 3600×2700 (24×18") or 2700×3600 (18×24"). `k` scales it.

export const STYLES = {
  parchment: { name: 'Parchment', paper: '#efe3c8', edge: '#d3bd8d', disc: '#f6edd8', ink: '#2b1d0f', mid: '#4b3520', soft: '#7a5f3c', major: '#8f2416', water: '#1f5a80', gold: '#a3701c', under: 0.1 },
  midnight: { name: 'Midnight gold', paper: '#0c1328', edge: '#050817', disc: '#111b38', ink: '#e2c98c', mid: '#cdb37a', soft: '#a18d60', major: '#fff0c0', water: '#6bb8ea', gold: '#f0c55c', under: 0.13 },
  tekhelet: { name: 'Tekhelet', paper: '#f5f7fb', edge: '#d3ddef', disc: '#ffffff', ink: '#1b3a8c', mid: '#3355a6', soft: '#6b86c2', major: '#0c2366', water: '#2aa0c8', gold: '#1b3a8c', under: 0.09 },
  ink: { name: 'Ink', paper: '#ffffff', edge: '#ffffff', disc: '#ffffff', ink: '#111111', mid: '#333333', soft: '#666666', major: '#000000', water: '#7a7a7a', gold: '#111111', under: 0.08 },
};
const FONT = "'Frank Ruhl Libre', 'Noto Serif Hebrew', Georgia, serif";
const VIEW = 1650; // metres from the heart of town to the rim: close enough for letters you can read
const STATES = { PA: 'Pennsylvania', MA: 'Massachusetts', IL: 'Illinois', CT: 'Connecticut', NY: 'New York', MD: 'Maryland', GA: 'Georgia', MS: 'Mississippi', CA: 'California', KY: 'Kentucky', IN: 'Indiana' };
export const stateName = (s) => STATES[s] || s;

// ── words ──────────────────────────────────────────────────────────────────────────────────
const reverent = (s) => s.replace(/(^| )([ובכלמשה]*)יהוה(?= |$)/g, "$1$2ה׳").replace(/אלה(ים|יך|יכם|ינו|יהם|י|יו)(?= |$)/g, 'אלק$1');
/** A choice of verses travels in links as positions in the place's list: "0-3,7". */
export function parseChosen(s) {
  const out = new Set();
  for (const p of String(s || '').split(',')) { const m = p.match(/^(\d{1,3})(?:-(\d{1,3}))?$/); if (m) for (let i = +m[1]; i <= Math.min(+(m[2] ?? m[1]), 999); i++) out.add(i); }
  return out;
}
export const formatChosen = (set) => ranges([...set].sort((a, b) => a - b)).replaceAll('–', '-').replaceAll(', ', ',');
/** Which languages a place can be written in: Hebrew needs verses from the Tanakh. */
export const canHebrew = (verses) => verses.v.some((e) => !e.nt && e.h);
/** verses → { text, rtl, refs, count } written as 'he' | 'jps' | 'kjv' verse text, or 'cite' for the references themselves. */
export function wording(verses, lang, { names = false, chosen = '' } = {}) {
  const ids = parseChosen(chosen), some = verses.v.filter((e, i) => ids.has(i) && (lang === 'kjv' || lang === 'cite' || !e.nt));
  if (some.length) verses = { ...verses, v: some.map((e) => ({ ...e, m: 1 })) };
  const picked = some.length > 0;
  if (lang === 'cite') {
    const list = picked ? verses.v : verses.v.filter((e) => e.m), refs = compactRefs(list, 'kjv');
    return { text: `${list.map((e) => `${e.b} ${e.c}:${e.v}`).join(' ✦ ')} ✦ `, rtl: false, lang, refs, count: list.length, only: true, cite: true, picked };
  }
  const tanakhOnly = lang !== 'kjv';
  let list = verses.v.filter((e) => !tanakhOnly || !e.nt);
  if (!list.length) { list = verses.v; lang = 'kjv'; }
  const pick = lang === 'he' ? (e) => (names ? e.h : reverent(e.h || '')) : lang === 'jps' ? (e) => e.j : (e) => e.k;
  const text = list.map(pick).filter(Boolean).join(lang === 'he' ? ' · ' : ' ✦ ').replace(/\s+/g, ' ') + (lang === 'he' ? ' · ' : ' ✦ ');
  const main = list.filter((e) => e.m);
  return { text, rtl: lang === 'he', lang, refs: compactRefs(main.length ? main : list, lang), count: main.length || list.length, only: main.length === list.length, picked };
}
function compactRefs(list, lang) {
  const by = new Map();
  for (const e of list) {
    const c = lang === 'kjv' || e.nt ? e.c : e.hc, v = lang === 'kjv' || e.nt ? e.v : e.hv;
    if (!by.has(e.b)) by.set(e.b, new Map());
    const ch = by.get(e.b); if (!ch.has(c)) ch.set(c, new Set()); ch.get(c).add(v);
  }
  return [...by].map(([b, chs]) => `${b} ${[...chs].map(([c, vs]) => `${c}:${ranges([...vs].sort((a, z) => a - z))}`).join('; ')}`);
}
function ranges(a) {
  const out = [];
  for (let i = 0; i < a.length;) { let j = i; while (a[j + 1] === a[j] + 1) j++; out.push(i === j ? a[i] : `${a[i]}–${a[j]}`); i = j + 1; }
  return out.join(', ');
}

// ── laying letters ─────────────────────────────────────────────────────────────────────────
const mc = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
const widths = new Map();
function gw(ch, wt) {
  const key = wt + ch; let w = widths.get(key);
  if (w === undefined) { mc.font = `${wt} 100px ${FONT}`; w = mc.measureText(ch).width / 100; widths.set(key, w); }
  return w;
}
export const resetWidths = () => widths.clear();
class Scribe {
  constructor(ctx, k, text, rtl) { this.ctx = ctx; this.k = k; this.t = text; this.i = 0; this.rtl = rtl; this.letters = 0; this.words = text.split(' ').filter(Boolean); this.w = 0; }
  /**
   * Write whole words, in reading order, along one stretch of street: as many as fit, spread to fill it.
   * A word that doesn't fit waits for the next street, so nothing is ever cut and no verse loses a word.
   */
  street(P, size, color, wt) {
    let L = 0; for (let i = 2; i < P.length; i += 2) L += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
    const wide = (w) => { let s = 0; for (const ch of w) s += gw(ch, wt); return s + w.length * 0.02; }, W = this.words;
    for (const z of [size, size * 0.88, size * 0.76]) {
      const room = L - z * 0.5; let used = 0, n = 0, chars = 0;
      while (n < 400) { const w = W[(this.w + n) % W.length], add = wide(w) * z + (n ? 0.3 * z : 0); if (used + add > room) break; used += add; chars += w.length + (n ? 1 : 0); n++; }
      if (!n) continue;
      const line = []; for (let i = 0; i < n; i++) line.push(W[(this.w + i) % W.length]);
      const extra = Math.min(z * 0.2, (room - used) / Math.max(1, chars)), pad = (L - used - extra * chars) / 2;
      const keep = [this.t, this.i]; this.t = line.join(' '); this.i = 0; this.along(P, z, color, wt, { track: 0.02 + extra / z, start: Math.max(0, pad), stop: this.t.length });
      [this.t, this.i] = keep; this.w = (this.w + n) % W.length; return true;
    }
    return false;
  }
  /** Write along a polyline of [x,y,…] design units. `loop`: whole circumference, start anywhere. */
  along(P, size, color, wt = 500, { track = 0.02, keep = false, dy = 0, start = size * 0.1, stop = Infinity } = {}) {
    const { ctx, k, t } = this; const n = P.length / 2; if (n < 2) return;
    // Streets read left to right (or right to left in Hebrew), never upside down.
    let pts = P;
    if (!keep) {
      const dx = P[2 * n - 2] - P[0], ddy = P[2 * n - 1] - P[1];
      const back = Math.abs(dx) > Math.abs(ddy) * 0.15 ? dx < 0 : ddy < 0;
      if (back !== this.rtl) { pts = new Array(P.length); for (let i = 0; i < n; i++) { pts[2 * i] = P[2 * (n - 1 - i)]; pts[2 * i + 1] = P[2 * (n - 1 - i) + 1]; } }
    }
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]);
    const L = cum[n - 1]; if (L < size * 1.2) return;
    ctx.font = `${wt} ${size * k}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const flip = this.rtl ? Math.PI : 0; let seg = 0, s = start;
    while (this.i < stop) {
      const ch = t[this.i % t.length]; const w = (ch === ' ' ? 0.27 : gw(ch, wt)) * size;
      if (s + w > L) break;
      if (ch !== ' ') {
        const m = s + w / 2; while (seg < n - 2 && cum[seg + 1] < m) seg++;
        const ax = pts[2 * seg], ay = pts[2 * seg + 1], bx = pts[2 * seg + 2], by = pts[2 * seg + 3];
        const f = (m - cum[seg]) / (cum[seg + 1] - cum[seg] || 1), a = Math.atan2(by - ay, bx - ax) + flip;
        const c = Math.cos(a), sn = Math.sin(a);
        ctx.setTransform(c, sn, -sn, c, (ax + (bx - ax) * f - sn * dy) * k, (ay + (by - ay) * f + c * dy) * k);
        ctx.fillText(ch, 0, size * 0.04 * k); this.letters++;
      }
      s += w + size * track; this.i++;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  /** Fill a box with ruled lines of writing (clip or mask it yourself). wave bends the lines. */
  fill(x0, y0, x1, y1, size, lead, color, wt = 500, wave = 0) {
    const step = wave ? 14 : x1 - x0;
    for (let y = y0 + lead / 2, r = 0; y < y1; y += lead, r++) {
      const p = []; for (let x = x0; x <= x1 + 0.1; x += step) p.push(x, y + (wave ? Math.sin(x / 34 + r * 0.55) * wave : 0));
      if (this.rtl) { const q = []; for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]); this.along(q, size, color, wt, { keep: true }); } else this.along(p, size, color, wt, { keep: true });
    }
  }
}
const circle = (cx, cy, r, from, cw = true) => { const p = [], n = 240; for (let i = 0; i <= n; i++) { const a = from + (cw ? 1 : -1) * (i / n) * Math.PI * 2; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return p; };
const lighten = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
const miles = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return Math.round(7917.6 * Math.asin(Math.sqrt(h))); };
const coord = ([la, lo]) => `${Math.abs(la).toFixed(2)}° ${la >= 0 ? 'N' : 'S'}   ${Math.abs(lo).toFixed(2)}° ${lo >= 0 ? 'E' : 'W'}`;

function layoutFor(portrait) {
  if (portrait) return { W: 2700, H: 3600, R: 612, A: [926, 1345], B: [1774, 2455], titleY: 440, titleH: 300, titleW: 2050 };
  return { W: 3600, H: 2700, R: 690, A: [1012, 1395], B: [2588, 1395], titleY: 405, titleH: 290, titleW: 2500 };
}

/** The parts of a polyline that lie within r of the centre. */
function inside(a, r) {
  const out = []; let run = [];
  for (let i = 0; i < a.length - 2; i += 2) {
    const n = Math.max(1, Math.ceil(Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]) / 12));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const x = a[i] + ((a[i + 2] - a[i]) * j) / n, y = a[i + 1] + ((a[i + 3] - a[i + 1]) * j) / n;
      if (Math.hypot(x, y) < r) { if (j === 0 || j === n || !run.length || Math.hypot(x, y) > r - 14) run.push(x, y); } else { if (run.length > 2) out.push(run); run = []; }
    }
  }
  if (run.length > 2) out.push(run); return out;
}

/**
 * Give every stretch of street its own room. Busy streets choose first; where a smaller street
 * crosses one, or a divided highway runs beside itself, the later writing breaks off, so no two
 * lines of verse are ever written over each other. → [[distance from centre, class, points]]
 */
function clearRuns(roads, x0, y0, size) {
  const cell = 2.5, n = Math.ceil(size / cell) + 2, grid = new Int32Array(n * n), out = [], mid = size / 2;
  const len = (p) => { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return L; };
  const list = roads.map((r) => [...r, len(r[1])]).sort((a, b) => a[0] - b[0] || b[3] - a[3]);
  list.forEach(([c, p, z, L], idx) => {
    const id = idx + 1, m = Math.max(2, Math.ceil(L / 4)), pts = []; let seg = 0, acc = 0;
    const segLen = (i) => Math.hypot(p[2 * i + 2] - p[2 * i], p[2 * i + 3] - p[2 * i + 1]);
    for (let i = 0; i <= m; i++) {
      const d = (L * i) / m; while (seg < p.length / 2 - 2 && acc + segLen(seg) < d) acc += segLen(seg++);
      const f = Math.min(1, (d - acc) / (segLen(seg) || 1)); pts.push([p[2 * seg] + (p[2 * seg + 2] - p[2 * seg]) * f, p[2 * seg + 1] + (p[2 * seg + 3] - p[2 * seg + 1]) * f]);
    }
    const rad = Math.max(1, Math.round((z * 0.36) / cell)), at = (x, y) => [Math.floor((x - x0) / cell), Math.floor((y - y0) / cell)];
    const free = ([x, y]) => { const [gx, gy] = at(x, y), q = 1; for (let j = -q; j <= q; j += q) for (let i = -q; i <= q; i += q) { const g = grid[(gy + j) * n + gx + i]; if (g && g !== id) return false; } return true; };
    let run = []; const got = [];
    const end = () => { if (run.length * 4 > z * 2) { const a = run[0], b = run[run.length - 1], l = run.length * 4; if (l > z * 14 || Math.hypot(a[0] - b[0], a[1] - b[1]) > l * 0.7) got.push(run); } run = []; };
    for (const q of pts) free(q) ? run.push(q) : end(); end();
    for (const r of got) {
      for (const [x, y] of r) { const [gx, gy] = at(x, y); for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const o = (gy + j) * n + gx + i; if (o >= 0 && o < grid.length && !grid[o]) grid[o] = id; } }
      let d = 1e9; const flat = []; for (const [x, y] of r) { d = Math.min(d, Math.hypot(x - x0 - mid, y - y0 - mid)); flat.push(x, y); }
      out.push([d + c * 25, c, flat]);
    }
  });
  return out;
}

/**
 * Draw a poster. Async: it yields to `tick` so the page can show the writing as it happens.
 * o: { ctx, k, style, portrait, refs: 'none'|'line'|'full', words, town, state, place, he, townMap, bibleMap, dedication, proof, tick }
 * proof: watermark it. The public page only ever shows proofs; print files are made from the tracker.
 */
export async function drawPoster(o) {
  const { ctx, k } = o, S = STYLES[o.style] || STYLES.parchment, L = layoutFor(o.portrait), { W, H, R } = L;
  const tick = o.tick || (async () => true);
  const sc = new Scribe(ctx, k, o.words.text, o.words.rtl);
  const text = (s, x, y, size, color, { wt = 500, align = 'center', ls = 0, max = 0, dir } = {}) => {
    ctx.save(); ctx.scale(k, k); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.direction = dir || 'ltr';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${ls * k}px`;
    let z = size; ctx.font = `${wt} ${z}px ${FONT}`;
    while (max && ctx.measureText(s).width > max && z > 12) { z -= 1; ctx.font = `${wt} ${z}px ${FONT}`; }
    ctx.fillText(s, x, y); ctx.restore(); return z;
  };

  // paper
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(W * k / 2, H * k * 0.46, H * k * 0.2, W * k / 2, H * k / 2, W * k * 0.72);
  g.addColorStop(0, S.paper); g.addColorStop(0.62, S.paper); g.addColorStop(1, S.edge); ctx.fillStyle = g; ctx.fillRect(0, 0, W * k, H * k);
  if (o.style === 'parchment') {
    let h = 7; const rnd = () => ((h = (h * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * 3; ctx.strokeStyle = rnd() > 0.5 ? 'rgba(120,85,35,.055)' : 'rgba(255,250,230,.13)'; ctx.lineWidth = (0.6 + rnd()) * k; ctx.beginPath(); ctx.moveTo(x * k, y * k); ctx.lineTo((x + Math.cos(a) * 26) * k, (y + Math.sin(a) * 26) * k); ctx.stroke(); }
  }

  // border: an interlace of three strands of writing between ruled lines, like a carpet page
  const m = 150, rect = (d) => { const a = d, b = W - d, c = d, e = H - d; return [a, c, b, c, b, e, a, e, a, c]; };
  const ruled = (d, size, color, wt) => { const p = rect(d); for (let i = 0; i < 4; i++) sc.along(p.slice(2 * i, 2 * i + 4), size, color, wt, { keep: !sc.rtl, }); };
  ruled(m - 62, 15, S.ink, 700); ruled(m + 62, 15, S.ink, 700);
  const braid = async () => {
    const I = [m, m, W - m, H - m], legs = [[I[0], I[1], 1, 0, I[2] - I[0]], [I[2], I[1], 0, 1, I[3] - I[1]], [I[2], I[3], -1, 0, I[2] - I[0]], [I[0], I[3], 0, -1, I[3] - I[1]]];
    for (let s = 0; s < 3; s++) for (const [x, y, dx, dy, len] of legs) {
      const n = Math.round(len / 210), p = []; // whole waves on every side, so the strands meet at the corners
      for (let d = 0; d <= len; d += 7) { const a = Math.sin((d / len) * n * Math.PI * 2 + (s * Math.PI * 2) / 3) * 34; p.push(x + dx * d - dy * a, y + dy * d + dx * a); }
      sc.along(p, 20, [S.major, S.gold, S.water][s], 900, { keep: !sc.rtl });
      if (!(await tick())) return false;
    }
    for (const [x, y] of [[m, m], [W - m, m], [W - m, H - m], [m, H - m]]) {
      ctx.fillStyle = S.paper; ctx.beginPath(); ctx.arc(x * k, y * k, 74 * k, 0, 7); ctx.fill();
      for (const [r, z, c] of [[66, 15, S.ink], [47, 13, S.gold], [31, 12, S.major], [15, 10, S.water]]) sc.along(circle(x, y, r, -Math.PI / 2, !sc.rtl), z, c, 700, { keep: true });
    }
    return true;
  };
  if (!(await braid())) return null;

  // title, its letters filled with writing
  {
    const latin = o.place.toUpperCase(), he = o.he, tw = L.titleW, th = L.titleH;
    const off = document.createElement('canvas'); off.width = Math.ceil(tw * k); off.height = Math.ceil(th * k);
    const oc = off.getContext('2d'); const s2 = new Scribe(oc, k, o.words.text, o.words.rtl);
    oc.fillStyle = lighten(S.ink, 0.62); oc.fillRect(0, 0, off.width, off.height); s2.fill(0, 0, tw, th, 17, 14.5, S.paper, 700);
    oc.globalCompositeOperation = 'destination-in'; oc.textAlign = 'center'; oc.textBaseline = 'middle'; oc.direction = o.words.rtl ? 'rtl' : 'ltr';
    const big = o.words.rtl ? he : latin; let z = th * 1.02; const ls = o.words.rtl ? 0 : 0.05;
    const set = () => { oc.font = `900 ${z * k}px ${FONT}`; if ('letterSpacing' in oc) oc.letterSpacing = `${z * ls * k}px`; };
    set(); while (oc.measureText(big).width > tw * 0.97 * k) { z -= 3; set(); }
    oc.fillText(big, off.width / 2, off.height * 0.54); oc.globalCompositeOperation = 'source-over';
    oc.strokeStyle = S.ink; oc.lineWidth = 3.4 * k; oc.lineJoin = 'round'; oc.strokeText(big, off.width / 2, off.height * 0.54);
    ctx.drawImage(off, (W / 2 - tw / 2) * k, (L.titleY - th / 2) * k);
    text(o.words.rtl ? latin : he, W / 2, L.titleY + z * 0.52 + 52, o.words.rtl ? 46 : 62, S.major, { wt: 700, ls: o.words.rtl ? 16 : 6, dir: o.words.rtl ? 'ltr' : 'rtl' });
  }

  // the two maps
  const maps = [[L.A, o.townMap], [L.B, o.bibleMap]];
  for (const [[cx, cy], M] of maps) {
    ctx.fillStyle = S.disc; ctx.beginPath(); ctx.arc(cx * k, cy * k, (R + 6) * k, 0, 7); ctx.fill();
    sc.along(circle(cx, cy, R + 58, Math.PI / 2, !sc.rtl), 36, S.ink, 700, { keep: true, track: 0.05 });
    sc.along(circle(cx, cy, R + 24, 0, !sc.rtl), 18, S.gold, 700, { keep: true });
    ctx.strokeStyle = S.ink; ctx.lineWidth = 2.4 * k; for (const r of [R + 8, R + 84]) { ctx.beginPath(); ctx.arc(cx * k, cy * k, r * k, 0, 7); ctx.stroke(); }
    if (!(await tick())) return null;
  }
  for (const [[cx, cy], M] of maps) {
    const f = R / VIEW, P = (a) => { const q = new Array(a.length); for (let i = 0; i < a.length; i += 2) { q[i] = cx + a[i] * f; q[i + 1] = cy + a[i + 1] * f; } return q; };
    ctx.save(); ctx.beginPath(); ctx.arc(cx * k, cy * k, (R + 2) * k, 0, 7); ctx.clip();
    // water: rippling lines of verse
    if (M.water.length) {
      ctx.save(); const path = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const poly of M.water) for (const ring of poly) { const q = P(ring); for (let i = 0; i < q.length; i += 2) { i ? path.lineTo(q[i] * k, q[i + 1] * k) : path.moveTo(q[i] * k, q[i + 1] * k); x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); } path.closePath(); }
      ctx.fillStyle = lighten(S.water, 0.12); ctx.fill(path, 'evenodd'); ctx.clip(path, 'evenodd');
      sc.fill(Math.max(x0 - 10, cx - R), Math.max(y0 - 8, cy - R), Math.min(x1 + 10, cx + R), Math.min(y1 + 8, cy + R), 17, 17, S.water, 700, 4); ctx.restore();
    }
    if (!(await tick())) return null;
    // streets, from the heart of town outward; busy streets in larger letters
    const spec = { 1: [24, S.major, 900], 2: [19, S.ink, 900], 2.5: [15.5, S.water, 700], 3: [14, S.ink, 700], 4: [12, S.mid, 700] };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // a clear bed under each street first, so bridges read cleanly over the water, then a faint line to carry the eye
    const lines = [...M.rivers.map((a) => [2.5, a]), ...M.roads];
    for (const [c, bed] of [4, 3, 2.5, 2, 1].flatMap((c) => (c === 2.5 ? [[c, 0]] : [[c, 1], [c, 0]]))) {
      ctx.strokeStyle = bed ? S.disc : lighten(spec[c][1], S.under); ctx.lineWidth = spec[c][0] * (bed ? 1.15 : 0.62) * k; ctx.beginPath();
      for (const [rc, a] of lines) if (rc === c) { const q = P(a); for (let i = 0; i < q.length; i += 2) i ? ctx.lineTo(q[i] * k, q[i + 1] * k) : ctx.moveTo(q[0] * k, q[1] * k); }
      ctx.stroke();
    }
    const runs = clearRuns(lines.flatMap(([c, a]) => inside(a, VIEW - 12).map((q) => [c, P(q), spec[c][0]])), cx - R, cy - R, 2 * R);
    runs.sort((p, q) => p[0] - q[0]); let budget = 0;
    for (const [, c, q] of runs) {
      const [z, col, wt] = spec[c]; sc.street(q, z, col, wt); budget += q.length;
      if (budget > 900) { budget = 0; if (!(await tick(sc.letters))) return null; }
    }
    ctx.restore();
    // the heart of the town
    ctx.fillStyle = S.disc; ctx.beginPath(); ctx.arc(cx * k, cy * k, 17 * k, 0, 7); ctx.fill(); ctx.strokeStyle = S.major; ctx.lineWidth = 3 * k; ctx.stroke();
    ctx.fillStyle = S.major; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 - Math.PI / 2, r = i % 2 ? 4.6 : 13; ctx.lineTo((cx + Math.cos(a) * r) * k, (cy + Math.sin(a) * r) * k); } ctx.fill();
  }

  // captions
  const mi = miles(o.townMap.c, o.bibleMap.c).toLocaleString('en-US'), st = stateName(o.state);
  const cap = (x, y, h1, h2, co, align) => { text(h1, x, y, 58, S.ink, { wt: 700, align }); text(h2, x, y + 48, 33, S.major, { wt: 500, align }); text(co, x, y + 92, 24, S.soft, { align, ls: 2 }); };
  const biblical = o.bibleCaption || 'The original';
  const distance = (x, y) => { text(mi, x, y, 78, S.major, { wt: 900 }); text('MILES APART', x, y + 36, 21, S.soft, { wt: 700, ls: 6 }); };
  if (o.portrait) {
    cap(1985, 1180, o.town, st, coord(o.townMap.c), 'center'); cap(715, 2560, o.place, biblical, coord(o.bibleMap.c), 'center');
    distance(1985, 1500);
  } else {
    cap(L.A[0], 2262, o.town, st, coord(o.townMap.c), 'center'); cap(L.B[0], 2262, o.place, biblical, coord(o.bibleMap.c), 'center');
    distance(W / 2, 2180);
  }

  // references and dedication
  const base = H - m - 100, wide = W - 2 * m - 340; let y = base;
  if (o.dedication) { text(o.dedication, W / 2, y, 38, S.major, { wt: 700, max: wide }); y -= 50; }
  const intro = o.words.picked && !o.words.cite ? `Every street, river and border is written in the words of ${o.words.refs.length === 1 && !/[;,–]/.test(o.words.refs[0]) ? o.words.refs[0] : `${o.words.count} chosen verses`}` : o.words.cite ? `Every street, river and border is written in the references that name ${o.place}` : o.words.only ? `Every street, river and border is written in the ${o.words.count} verses that name ${o.place}` : `Every street, river and border is written in the passages that name ${o.place}`;
  if (o.refs === 'full') {
    let z = 21, lines; const all = o.words.refs.join('  ·  ');
    const wrap = () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = `500 ${z}px ${FONT}`; const out = []; let cur = ''; for (const w of all.split(' ')) { if (ctx.measureText(`${cur} ${w}`).width > wide && cur) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w; } out.push(cur); ctx.restore(); return out; };
    const maxLines = o.portrait ? 5 : (o.dedication ? 2 : 3); lines = wrap(); while (lines.length > maxLines && z > 10) { z -= 1; lines = wrap(); }
    for (let i = lines.length - 1; i >= 0; i--) { text(lines[i].trim(), W / 2, y, z, S.mid, { wt: 500 }); y -= z * 1.32; }
    y -= 6;
  }
  if (o.refs !== 'none') text(intro, W / 2, y, 27, S.ink, { wt: 500 });
  if (o.proof) {
    ctx.save(); ctx.scale(k, k); ctx.fillStyle = lighten(S.major, 0.15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 54px ${FONT}`;
    for (const [cx, cy] of [L.A, L.B]) for (const d of [-420, -140, 140, 420]) { ctx.save(); ctx.translate(cx, cy + d); ctx.rotate(-0.42); ctx.fillText('PROOF    theothermatthewmiller.com    PROOF', 0, 0); ctx.restore(); }
    ctx.restore();
  }
  return { letters: sc.letters, miles: mi };
}
export const posterSize = (portrait) => { const { W, H } = layoutFor(portrait); return { W, H }; };
