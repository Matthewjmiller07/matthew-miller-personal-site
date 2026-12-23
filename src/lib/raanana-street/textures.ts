// Every surface in the street view is painted here at load time: a colour canvas, a height canvas that
// becomes the normal map, and a roughness/metalness canvas. No image files are used.
import * as THREE from 'three';

export type Ctx = CanvasRenderingContext2D;
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (x: number, y: number, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

let grain: HTMLCanvasElement;
function grainTile() {
  if (grain) return grain;
  grain = canvas(256, 256); const g = grain.getContext('2d')!; const d = g.createImageData(256, 256); const r = rng(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return grain;
}
/** Fine grain plus soft blotches, so nothing is ever a flat colour. */
export function weather(c: Ctx, w: number, h: number, fine: number, blotch: number, r: () => number) {
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = fine;
  c.fillStyle = c.createPattern(grainTile(), 'repeat')!; c.fillRect(0, 0, w, h);
  c.imageSmoothingEnabled = true;
  // Tile the noise three by three and stretch the lot, so the blotches wrap at the texture's edges.
  for (const [n, a] of [[14, 1], [46, .7]]) { const t = canvas(n * 3, n * 3), g = t.getContext('2d')!, ox = Math.floor(r() * 180), oy = Math.floor(r() * 180); for (let i = 0; i < 9; i++) g.drawImage(grainTile(), ox, oy, n, n, (i % 3) * n, Math.floor(i / 3) * n, n, n); c.globalAlpha = blotch * a; c.drawImage(t, -w, -h, w * 3, h * 3); }
  c.restore();
}

export interface Maps { map: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture; metalnessMap?: THREE.Texture }
export const quality = { size: 1, aniso: 8 };

function tex(c: HTMLCanvasElement, srgb: boolean) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = quality.aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function normalFrom(hc: HTMLCanvasElement, strength: number) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const o = canvas(w, h), g = o.getContext('2d')!, d = g.createImageData(w, h), D = d.data;
  for (let y = 0; y < h; y++) {
    const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, y0 = y * w;
    for (let x = 0; x < w; x++) {
      const l = src[(y0 + (x + w - 1) % w) * 4], r = src[(y0 + (x + 1) % w) * 4], u = src[(yu + x) * 4], b = src[(yd + x) * 4];
      const nx = (l - r) * strength / 255, ny = (b - u) * strength / 255, k = 127.5 / Math.sqrt(nx * nx + ny * ny + 1), i = (y0 + x) * 4;
      D[i] = 127.5 + nx * k; D[i + 1] = 127.5 + ny * k; D[i + 2] = 127.5 + k; D[i + 3] = 255;
    }
  }
  g.putImageData(d, 0, 0); return o;
}
/** Paint colour (c), height (h, mid grey = flush) and roughness/metal (m: green = roughness, blue = metal). */
export function paint(w: number, h: number, draw: (c: Ctx, h: Ctx, m: Ctx, r: () => number) => void, o: { bump?: number; rough?: number; seed?: number; half?: boolean } = {}): Maps {
  w = Math.round(w * quality.size); h = Math.round(h * quality.size);
  const cc = canvas(w, h), hc = canvas(w, h), mc = canvas(w, h);
  const c = cc.getContext('2d')!, hh = hc.getContext('2d', { willReadFrequently: true })!, m = mc.getContext('2d')!;
  hh.fillStyle = '#808080'; hh.fillRect(0, 0, w, h);
  m.fillStyle = `rgb(0,${Math.round((o.rough ?? .9) * 255)},0)`; m.fillRect(0, 0, w, h);
  for (const g of [c, hh, m]) g.scale(quality.size, quality.size);
  draw(c, hh, m, rng(o.seed ?? 1));
  const mr = tex(mc, false);
  return { map: tex(cc, true), normalMap: tex(normalFrom(hc, o.bump ?? 2), false), roughnessMap: mr, metalnessMap: mr };
}

const rgb = (r: number, g: number, b: number) => `rgb(${r | 0},${g | 0},${b | 0})`;
const rect = (g: Ctx, f: string, x: number, y: number, w: number, h: number) => { g.fillStyle = f; g.fillRect(x, y, w, h); };

// ------------------------------------------------------------------ ground
export const asphalt = () => paint(1024, 1024, (c, h, _m, r) => {
  rect(c, '#747473', 0, 0, 1024, 1024);
  for (let i = 0; i < 26000; i++) { const v = 70 + r() * 78, x = r() * 1024, y = r() * 1024, s = .8 + r() * 1.9; rect(c, `rgba(${v + 2},${v},${v - 3},.55)`, x, y, s, s); if (i % 2) rect(h, r() < .5 ? '#707070' : '#929292', x, y, s, s); }
  c.strokeStyle = 'rgba(38,38,40,.55)'; h.strokeStyle = '#555';
  for (let i = 0; i < 5; i++) { let x = r() * 1024, y = r() * 1024, a = r() * 6.3; for (const g of [c, h]) { g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); } for (let k = 0; k < 26; k++) { a += (r() - .5) * .9; x += Math.cos(a) * 11; y += Math.sin(a) * 11; c.lineTo(x, y); h.lineTo(x, y); } c.stroke(); h.stroke(); }
  weather(c, 1024, 1024, .22, .08, r);
}, { bump: 1.1, rough: .93 });

/** Pale rectangular sidewalk pavers in running bond, as on Ahuza: cream, grey and a little rose. */
export const pavers = () => paint(1024, 1024, (c, h, _m, r) => {
  rect(c, '#8f8678', 0, 0, 1024, 1024); rect(h, '#4a4a4a', 0, 0, 1024, 1024);
  const bw = 128, bh = 64;
  for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
    const px = x * bw + (y % 2) * 64, v = r(), t = r(), b = 186 + v * 34, col = t < .12 ? [b, b - 16, b - 26] : t < .4 ? [b - 12, b - 14, b - 20] : [b, b - 8, b - 22];
    if (x === 7 && y % 2) continue;
    rect(c, rgb(col[0], col[1], col[2]), px + 1.5, y * bh + 1.5, bw - 3, bh - 3); rect(h, rgb(142 + v * 16, 142 + v * 16, 142 + v * 16), px + 2, y * bh + 2, bw - 4, bh - 4);
    if (x === -1 && y % 2) { rect(c, rgb(col[0], col[1], col[2]), 1024 + px + 1.5, y * bh + 1.5, bw - 3, bh - 3); rect(h, rgb(142 + v * 16, 142 + v * 16, 142 + v * 16), 1024 + px + 2, y * bh + 2, bw - 4, bh - 4); }
  }
  weather(c, 1024, 1024, .2, .22, r);
}, { bump: 1.2, rough: .86 });

export const grass = () => paint(1024, 1024, (c, h, _m, r) => {
  rect(c, '#5f7038', 0, 0, 1024, 1024);
  for (let i = 0; i < 30000; i++) { const x = r() * 1024, y = r() * 1024, v = r(); c.strokeStyle = v < .12 ? `rgba(168,158,92,.5)` : `rgba(${74 + v * 62},${98 + v * 52},${40 + v * 28},.65)`; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 9, y - 4 - r() * 9); c.stroke(); if (i % 3 === 0) rect(h, r() < .5 ? '#666' : '#a0a0a0', x, y, 2, 5); }
  weather(c, 1024, 1024, .15, .3, r);
}, { bump: 1.4, rough: 1 });

/** Sharon hamra: the red sandy loam that shows in every untended plot. */
export const soil = () => paint(1024, 1024, (c, h, _m, r) => {
  rect(c, '#a08a68', 0, 0, 1024, 1024);
  for (let i = 0; i < 12000; i++) { const v = r(), x = r() * 1024, y = r() * 1024, s = 1 + r() * 3; rect(c, `rgba(${120 + v * 80},${98 + v * 72},${66 + v * 56},.5)`, x, y, s, s); if (i % 3 === 0) rect(h, r() < .5 ? '#707070' : '#969696', x, y, s, s); }
  for (let i = 0; i < 5200; i++) { const x = r() * 1024, y = r() * 1024, v = r(); if (hash(Math.floor(x / 128), Math.floor(y / 128)) < .4) continue; c.strokeStyle = `rgba(${96 + v * 60},${112 + v * 44},${54 + v * 26},.6)`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 12, y - r() * 12); c.stroke(); }
  weather(c, 1024, 1024, .2, .35, r);
}, { bump: 1.3, rough: 1 });

/** Rows: plain concrete, black/white, red/white, red/yellow, blue/white. One repeat is two kerbstones. */
export const KERBS = 5;
export const kerb = () => paint(512, 320, (c, h, _m, r) => {
  const p: [string, string][] = [['#b9b4a9', '#b1aca1'], ['#e2e0d9', '#3b3b3c'], ['#e9e6e0', '#b53a30'], ['#e2b62d', '#b53a30'], ['#eceae5', '#44699c']];
  p.forEach(([a, b], i) => { rect(c, a, 0, i * 64, 256, 64); rect(c, b, 256, i * 64, 256, 64); for (const x of [0, 254]) { rect(c, 'rgba(60,56,50,.7)', x, i * 64, 3, 64); rect(h, '#404040', x, i * 64, 3, 64); }
    for (let k = 0; k < 90; k++) rect(c, `rgba(150,145,136,${.2 + r() * .4})`, r() * 512, i * 64 + 2 + r() * 58, 1 + r() * 7, 1 + r() * 3); });
  weather(c, 512, 320, .22, .2, r);
}, { bump: 1.5, rough: .8 });

// ------------------------------------------------------------------ walls
const stucco = (c: Ctx, h: Ctx, w: number, hh: number, col: string, r: () => number) => {
  rect(c, col, 0, 0, w, hh);
  for (let i = 0; i < w * hh / 90; i++) { const x = r() * w, y = r() * hh; rect(h, r() < .5 ? '#777' : '#8a8a8a', x, y, 2, 2); }
};
function stone(c: Ctx, h: Ctx, w: number, hh: number, tw: number, th: number, base: number[], vary: number, r: () => number, bond = true) {
  rect(c, rgb(base[0] - 46, base[1] - 46, base[2] - 46), 0, 0, w, hh); rect(h, '#606060', 0, 0, w, hh);
  const nx = Math.round(w / tw), ny = Math.round(hh / th); tw = w / nx; th = hh / ny;
  for (let y = 0; y < ny; y++) { const off = bond ? (y % 2) * tw / 2 : 0; const v0 = r(); for (let x = 0; x < nx; x++) {
    const v = (r() - .5) * vary + (v0 - .5) * vary * .6, y2 = r() < .1 ? 12 : 0, col = rgb(base[0] + v, base[1] + v - y2 * .3, base[2] + v - y2), g = 128 + r() * 14;
    for (const px of off && x === nx - 1 ? [x * tw + off, x * tw + off - w] : [x * tw + off]) { rect(c, col, px + .8, y * th + .8, tw - 1.6, th - 1.6); rect(h, rgb(g, g, g), px + 1.2, y * th + 1.2, tw - 2.4, th - 2.4); }
  } }
}
export const plainStucco = () => paint(1024, 1024, (c, h, _m, r) => { stucco(c, h, 1024, 1024, '#efe9dc', r); weather(c, 1024, 1024, .14, .16, r); }, { bump: .8, rough: .95 });
export const plainStone = () => paint(1024, 1024, (c, h, _m, r) => { stone(c, h, 1024, 1024, 128, 64, [222, 211, 190], 18, r); weather(c, 1024, 1024, .16, .16, r); }, { bump: 1, rough: .85 });
/** Yad LaBanim: long thin courses of honed limestone, honey and grey, streaked by rain. */
export const yadStone = () => paint(1024, 1024, (c, h, _m, r) => {
  stone(c, h, 1024, 1024, 204.8, 51.2, [232, 221, 197], 15, r);
  for (let i = 0; i < 44; i++) { const x = r() * 1024, y = r() * 1024, l = 60 + r() * 260, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(108,96,74,${.03 + r() * .09})`); g.addColorStop(1, 'rgba(108,96,74,0)'); c.fillStyle = g; c.fillRect(x, y, 6 + r() * 40, l); }
  weather(c, 1024, 1024, .16, .1, r);
}, { bump: 1.8, rough: .88 });
/** Rough yellow-brown kurkar rubble, the stone of half of Ra'anana's garden walls. */
export const rubble = () => paint(1024, 1024, (c, h, _m, r) => {
  rect(c, '#8f7c64', 0, 0, 1024, 1024); rect(h, '#202020', 0, 0, 1024, 1024);
  const N = 15, at = (i: number, j: number): [number, number] => { const q = rng(((i % N + N) % N) * 131 + ((j % N + N) % N) * 7 + 5); return [(i + .5 + (q() - .5) * .75) * 1024 / N, (j + .5 + (q() - .5) * .75) * 1024 / N]; };
  for (let i = -1; i <= N; i++) for (let j = -1; j <= N; j++) { const [x, y] = at(i, j), q = rng(((i % N + N) % N) * 977 + ((j % N + N) % N) * 13 + 1), v = q(), w = 26 + q() * 14, d = 20 + q() * 12, col = v < .5 ? [196, 168, 128] : v < .8 ? [172, 140, 104] : [212, 196, 164], s = (q() - .5) * 34, k = 7, pts: [number, number][] = [];
    for (let e = 0; e < k; e++) { const a = e / k * 6.283 + q() * .5, m = .82 + q() * .32; pts.push([x + Math.cos(a) * w * m, y + Math.sin(a) * d * m]); }
    const path = (g: Ctx, t: number, oy = 0) => { g.beginPath(); pts.forEach(([a, b], n) => { const X = x + (a - x) * t, Y = y + (b - y) * t + oy; n ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); };
    c.fillStyle = rgb((col[0] + s) * .62, (col[1] + s) * .6, (col[2] + s) * .58); path(c, 1); c.fillStyle = rgb(col[0] + s, col[1] + s, col[2] + s); path(c, .86, -3); h.fillStyle = '#7a7a7a'; path(h, 1); h.fillStyle = '#bdbdbd'; path(h, .84); h.fillStyle = '#e8e8e8'; path(h, .55); }
  weather(c, 1024, 1024, .12, .25, r);
}, { bump: 3.2, rough: .95 });
export const roofTiles = () => paint(1024, 1024, (c, h, _m, r) => {
  rect(c, '#7c3a22', 0, 0, 1024, 1024); rect(h, '#303030', 0, 0, 1024, 1024);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 20; x++) { const v = r() * 40, w = 51.2, px = x * w, py = y * 64;
    const g = c.createLinearGradient(px, 0, px + w, 0); g.addColorStop(0, rgb(120 + v, 54 + v * .5, 32)); g.addColorStop(.45, rgb(206 + v, 106 + v * .7, 66 + v * .4)); g.addColorStop(1, rgb(132 + v, 60 + v * .5, 36)); c.fillStyle = g; c.fillRect(px, py + 3, w, 61);
    const q = h.createLinearGradient(px, 0, px + w, 0); q.addColorStop(0, '#404040'); q.addColorStop(.5, '#e0e0e0'); q.addColorStop(1, '#404040'); h.fillStyle = q; h.fillRect(px, py + 4, w, 60); rect(c, 'rgba(50,18,8,.55)', px, py, w, 5); }
  weather(c, 1024, 1024, .2, .3, r);
}, { bump: 2.4, rough: .85 });
export const flatRoof = () => paint(512, 512, (c, h, _m, r) => { rect(c, '#d4d1c9', 0, 0, 512, 512); for (let i = 0; i < 4; i++) { rect(c, 'rgba(120,116,108,.35)', i * 128, 0, 3, 512); rect(h, '#aaa', i * 128, 0, 5, 512); } weather(c, 512, 512, .3, .5, r); }, { bump: .8, rough: .95 });

// ------------------------------------------------------------------ facades: 4 bays by 4 floors per repeat
interface Win { x: number; y: number; w: number; h: number; frame: string; blind?: number; blindCol?: string; panes?: number; sill?: boolean; glass?: [string, string] }
function windowAt(c: Ctx, h: Ctx, m: Ctx, o: Win, r: () => number) {
  const { x, y, w, h: hh, frame } = o, f = Math.max(3, w * .035);
  c.save(); c.shadowColor = 'rgba(40,32,20,.55)'; c.shadowBlur = 8; rect(c, '#4a463e', x - 3, y - 3, w + 6, hh + 6); c.restore();
  rect(h, '#101010', x - 2, y - 2, w + 4, hh + 4);
  rect(c, frame, x, y, w, hh); rect(h, '#404040', x, y, w, hh);
  const n = o.panes ?? 2, pw = (w - f * (n + 1)) / n;
  for (let i = 0; i < n; i++) {
    const px = x + f + i * (pw + f), py = y + f, ph = hh - 2 * f, g = c.createLinearGradient(px, py, px + pw * .6, py + ph);
    const [a, b] = o.glass ?? ['#46586a', '#1c252d']; g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(px, py, pw, ph);
    if (r() < .45) { c.fillStyle = `rgba(226,218,200,${.16 + r() * .3})`; const s = r() < .5; c.fillRect(s ? px : px + pw * .5, py, pw * .5, ph); }
    rect(h, '#202020', px, py, pw, ph); rect(m, 'rgb(0,20,0)', px, py, pw, ph);
  }
  if (o.blind) { const bh = hh * o.blind; rect(c, o.blindCol ?? '#e6e2d8', x + 2, y, w - 4, bh); rect(h, '#606060', x + 2, y, w - 4, bh); rect(m, 'rgb(0,150,0)', x, y, w, bh);
    for (let k = 0; k < bh; k += 6) { rect(c, 'rgba(70,64,54,.32)', x + 2, y + k, w - 4, 1.6); rect(h, '#303030', x + 2, y + k, w - 4, 2); } }
  c.fillStyle = 'rgba(20,18,14,.35)'; c.fillRect(x, y, w, hh * .07);
  if (o.sill !== false) { rect(c, '#d8d0c0', x - 7, y + hh + 1, w + 14, 9); rect(c, 'rgba(50,42,30,.4)', x - 7, y + hh + 10, w + 14, 4); rect(h, '#e8e8e8', x - 7, y + hh + 1, w + 14, 9);
    const g = c.createLinearGradient(0, y + hh + 10, 0, y + hh + 90); g.addColorStop(0, 'rgba(96,84,64,.18)'); g.addColorStop(1, 'rgba(96,84,64,0)'); c.fillStyle = g; c.fillRect(x - 4, y + hh + 12, w + 8, 80); }
}
const B = 512, F = 512;     // one bay is 3.5 m wide, one floor 3.1 m tall
const facade = (bg: (c: Ctx, h: Ctx, r: () => number) => void, cell: (c: Ctx, h: Ctx, m: Ctx, x: number, y: number, r: () => number, i: number, j: number) => void, seed: number, bump = 1.6) =>
  paint(2048, 2048, (c, h, m, r) => { bg(c, h, r); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) cell(c, h, m, i * B, j * F, r, i, j); weather(c, 2048, 2048, .12, .1, r); }, { bump, seed, rough: .93 });
const blinds = (r: () => number) => { const v = r(); return v < .3 ? 0 : v < .5 ? .25 : v < .72 ? .55 : v < .85 ? .8 : 1; };

export const facadeFlats = () => facade((c, h, r) => stucco(c, h, 2048, 2048, '#ece4d3', r), (c, h, m, x, y, r, i) => {
  if (i === 3) { windowAt(c, h, m, { x: x + 90, y: y + 150, w: 92, h: 92, frame: '#ece9e2', panes: 1 }, r); windowAt(c, h, m, { x: x + 270, y: y + 118, w: 176, h: 190, frame: '#ece9e2', blind: blinds(r) }, r); rect(c, '#cfc6b4', x + 222, y, 15, F); rect(h, '#e0e0e0', x + 222, y, 15, F); }
  else { rect(c, '#dcd4c4', x + 126, y + 84, 262, 28); rect(h, '#a8a8a8', x + 126, y + 84, 262, 28); windowAt(c, h, m, { x: x + 130, y: y + 112, w: 254, h: 208, frame: '#eeebe4', blind: blinds(r) }, r); }
}, 11);
export const facadeStone = () => facade((c, h, r) => stone(c, h, 2048, 2048, 85.33, 42.67, [228, 219, 201], 14, r, false), (c, h, m, x, y, r, i, j) => {
  if (i % 2 === 0) windowAt(c, h, m, { x: x + 96, y: y + 90, w: 320, h: 236, frame: '#45474a', blind: blinds(r), blindCol: '#b9b5ac', panes: 2 }, r);
  else { windowAt(c, h, m, { x: x + 70, y: y + 90, w: 150, h: 236, frame: '#45474a', blind: blinds(r) * .7, blindCol: '#b9b5ac', panes: 1 }, r); windowAt(c, h, m, { x: x + 330, y: y + 90, w: 88, h: 150, frame: '#45474a', panes: 1 }, r); }
  if (j === 0) { rect(c, 'rgba(120,108,86,.25)', x, y + F - 10, B, 8); }
}, 12, 1.2);
export const facadeMixed = () => facade((c, h, r) => stone(c, h, 2048, 2048, 128, 64, [226, 214, 192], 16, r), (c, h, m, x, y, r) => {
  windowAt(c, h, m, { x: x + 46, y: y + 100, w: 420, h: 230, frame: '#d9d9d6', panes: 3, blind: r() < .4 ? blinds(r) * .6 : 0, blindCol: '#dcdad4', glass: ['#5a7a96', '#22303c'] }, r);
}, 13);
/** Stone bands and blue glass ribbons: the corner offices where Ben Gurion meets Ahuza. */
export const facadeRibbon = () => facade((c, h, r) => stone(c, h, 2048, 2048, 128, 64, [222, 212, 194], 14, r), (c, h, m, x, y, r) => {
  const y0 = y + 130, hh = 200; rect(c, '#1d2c44', x, y0 - 6, B, hh + 12); rect(h, '#282828', x, y0 - 6, B, hh + 12); rect(m, 'rgb(0,18,40)', x, y0, B, hh);
  for (let k = 0; k < 4; k++) { const g = c.createLinearGradient(0, y0, 0, y0 + hh), v = r() * 24; g.addColorStop(0, rgb(74 + v, 118 + v, 172 + v)); g.addColorStop(1, rgb(24, 46, 82)); c.fillStyle = g; c.fillRect(x + k * 128 + 3, y0, 122, hh); rect(h, '#686868', x + k * 128 - 2, y0, 5, hh); }
}, 14);
export const curtain = () => facade((c) => rect(c, '#28425e', 0, 0, 2048, 2048), (c, h, m, x, y, r) => {
  for (let k = 0; k < 4; k++) for (let q = 0; q < 2; q++) { const v = r() * 30, g = c.createLinearGradient(x, y + q * 256, x + 128, y + q * 256 + 256); g.addColorStop(0, rgb(70 + v, 118 + v, 164 + v)); g.addColorStop(1, rgb(28 + v * .5, 58 + v * .5, 94 + v)); c.fillStyle = g; c.fillRect(x + k * 128, y + q * 256, 128, 256); }
  rect(m, 'rgb(0,16,70)', x, y, B, F);
  for (let k = 0; k < 4; k++) { rect(c, '#9fb0bd', x + k * 128, y, 5, F); rect(h, '#d0d0d0', x + k * 128, y, 5, F); } for (const q of [0, 256]) { rect(c, '#8fa0ae', x, y + q, B, 6); rect(h, '#d0d0d0', x, y + q, B, 6); }
}, 15);
export const facadeVilla = () => facade((c, h, r) => stucco(c, h, 2048, 2048, '#f3efe6', r), (c, h, m, x, y, r, i) => {
  if (i === 1) windowAt(c, h, m, { x: x + 110, y: y + 110, w: 292, h: 300, frame: '#f1efe9', blind: blinds(r) * .6, panes: 2, sill: false }, r);
  else if (i === 3) windowAt(c, h, m, { x: x + 196, y: y + 130, w: 110, h: 180, frame: '#f1efe9', panes: 1 }, r);
  else windowAt(c, h, m, { x: x + 146, y: y + 130, w: 210, h: 190, frame: '#f1efe9', blind: blinds(r) }, r);
}, 16);
export const facadePublic = () => facade((c, h, r) => stone(c, h, 2048, 2048, 170.67, 85.33, [226, 218, 202], 12, r, false), (c, h, m, x, y, r, i) => {
  windowAt(c, h, m, { x: x + 40, y: y + 90, w: 430, h: 250, frame: '#5e7f9c', panes: 4, sill: true, blind: r() < .3 ? .4 : 0 }, r); if (i === 2) rect(c, 'rgba(70,120,160,.5)', x + 40, y + 360, 430, 70);
}, 17);
export const facadeShed = () => paint(512, 512, (c, h, _m, r) => { for (let x = 0; x < 512; x += 32) { const g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, '#aeb2b2'); g.addColorStop(.5, '#dfe1df'); g.addColorStop(1, '#aeb2b2'); c.fillStyle = g; c.fillRect(x, 0, 32, 512); const q = h.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, '#404040'); q.addColorStop(.5, '#d0d0d0'); q.addColorStop(1, '#404040'); h.fillStyle = q; h.fillRect(x, 0, 32, 512); } weather(c, 512, 512, .2, .3, r); }, { bump: 2, rough: .55 });

/** Shopfronts: 4 bays of 3.5 m, one 3.9 m floor. Glass, goods in shadow, warm strip lights, a fascia for the sign. */
export const shopfront = () => paint(2048, 576, (c, h, m, r) => {
  stone(c, h, 2048, 576, 128, 64, [214, 203, 182], 14, r);
  for (let i = 0; i < 4; i++) {
    const x = i * 512 + 26, w = 460, y = 150, hh = 412;
    rect(c, '#2c2e30', x, 40, w, 100); rect(h, '#c0c0c0', x, 40, w, 100);
    const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#6d6250'); g.addColorStop(.25, '#453f36'); g.addColorStop(1, '#191a1b'); c.fillStyle = g; c.fillRect(x, y, w, hh);
    for (let k = 0; k < 4; k++) rect(c, `rgba(255,236,190,${.35 + r() * .4})`, x + 30 + k * 112, y + 22 + r() * 16, 60, 5);
    for (let s = 0; s < 3; s++) for (let k = 0; k < 24; k++) { const hue = r() * 360, bh = 16 + r() * 46; c.fillStyle = `hsla(${hue < 200 ? 20 + hue * .15 : hue},${8 + r() * 26}%,${34 + r() * 30}%,.42)`; c.fillRect(x + 10 + k * 18.4, y + 170 + s * 84 - bh, 12 + r() * 6, bh); }
    c.fillStyle = 'rgba(150,185,210,.13)'; c.beginPath(); c.moveTo(x + 40, y); c.lineTo(x + 210, y); c.lineTo(x + 90, y + hh); c.lineTo(x - 0, y + hh); c.fill();
    rect(m, 'rgb(0,14,0)', x, y, w, hh); rect(h, '#282828', x, y, w, hh);
    const door = Math.floor(r() * 3); for (let k = 0; k <= 4; k++) { rect(c, '#c9ccce', x + k * (w / 4) - 4, y, 8, hh); rect(h, '#a0a0a0', x + k * (w / 4) - 4, y, 8, hh); } rect(c, '#c9ccce', x, y, w, 8); rect(c, '#c9ccce', x, y + hh - 12, w, 12); rect(c, '#e4e6e7', x + (door + 1) * (w / 4) + 14, y + 190, 6, 70);
  }
  weather(c, 2048, 576, .12, .12, r);
}, { bump: 1.6, seed: 21, rough: .85 });
/** Apartment ground floors: a stone-clad base with lobby doors, letterboxes and the dark of the pilotis parking. */
export const lobby = () => paint(2048, 512, (c, h, m, r) => {
  stone(c, h, 2048, 512, 128, 64, [206, 193, 168], 22, r);
  for (let i = 0; i < 4; i++) { const x = i * 512;
    if (i === 1) { const g = c.createLinearGradient(0, 90, 0, 512); g.addColorStop(0, '#6b5f4a'); g.addColorStop(1, '#2a2723'); c.fillStyle = g; c.fillRect(x + 110, 90, 300, 422); rect(h, '#202020', x + 110, 90, 300, 422); rect(m, 'rgb(0,20,0)', x + 110, 90, 300, 422); for (const k of [110, 208, 306, 402]) { rect(c, '#b8b2a6', x + k, 90, 8, 422); } rect(c, '#b8b2a6', x + 110, 90, 300, 8); }
    else if (i === 3) { const g = c.createLinearGradient(0, 60, 0, 512); g.addColorStop(0, '#15140f'); g.addColorStop(1, '#4b463c'); c.fillStyle = g; c.fillRect(x + 40, 60, 432, 452); rect(h, '#101010', x + 40, 60, 432, 452); }
    else windowAt(c, h, m, { x: x + 150, y: y0, w: 210, h: 180, frame: '#e8e4da', blind: blinds(r) }, r); }
  weather(c, 2048, 512, .14, .16, r);
}, { bump: 1.5, seed: 22, rough: .9 });
const y0 = 130;

// ------------------------------------------------------------------ foliage
/** Uploads raw pixels. Going back through a canvas would premultiply the padding and turn it pure green. */
function rawTex(d: ImageData, aniso: number) {
  const { width: w, height: h } = d, out = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) out.set(d.data.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
function leafTex(size: number, draw: (c: Ctx, r: () => number) => void, seed: number) {
  const c = canvas(size, size), g = c.getContext('2d')!; draw(g, rng(seed));
  // Bleed leaf colour into the transparent pixels so mip levels do not go dark at the edges.
  const d = g.getImageData(0, 0, size, size), D = d.data; let R = 0, G = 0, Bl = 0, n = 0;
  for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) { R += D[i]; G += D[i + 1]; Bl += D[i + 2]; n++; }
  for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 8) { D[i] = R / n; D[i + 1] = G / n; D[i + 2] = Bl / n; D[i + 3] = 0; }
  return rawTex(d, 4);
}
const leaf = (g: Ctx, x: number, y: number, a: number, l: number, w: number, col: string) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -w, l, 0); g.quadraticCurveTo(l * .5, w, 0, 0); g.fill(); g.restore(); };
export const leafFicus = () => leafTex(256, (g, r) => { for (let i = 0; i < 230; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 104, v = r(); leaf(g, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r() * 6.3, 20 + r() * 10, 6, rgb(48 + v * 58, 82 + v * 66, 26 + v * 30)); } }, 31);
export const leafFeather = (bloom: string | null) => leafTex(256, (g, r) => {
  for (let i = 0; i < 20; i++) { const a = r() * 6.3, d = r() * 50; let x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; const t = r() * 6.3, v = r(), col = rgb(78 + v * 60, 108 + v * 56, 38 + v * 26); for (let k = 0; k < 11; k++) { x += Math.cos(t) * 7; y += Math.sin(t) * 7; leaf(g, x, y, t + 1.2, 15, 3.4, col); leaf(g, x, y, t - 1.2, 15, 3.4, col); } }
  if (bloom) for (let i = 0; i < 17; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 90; g.fillStyle = bloom; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 3 + r() * 3.4, 0, 7); g.fill(); }
}, bloom ? 32 : 33);
export const leafCypress = () => leafTex(256, (g, r) => { for (let i = 0; i < 420; i++) { const x = 40 + r() * 176, y = 20 + r() * 220, v = r(); leaf(g, x, y, -1.57 + (r() - .5) * .9, 20 + r() * 14, 2.6, rgb(50 + v * 44, 72 + v * 48, 40 + v * 28)); } }, 34);
export const hedgeTex = () => paint(512, 512, (c, h, _m, r) => { rect(c, '#24401a', 0, 0, 512, 512); rect(h, '#202020', 0, 0, 512, 512); for (let i = 0; i < 7000; i++) { const x = r() * 512, y = r() * 512, a = r() * 6.3, v = r(), l = 10 + r() * 7; for (const ox of [0, x < 20 ? 512 : x > 492 ? -512 : 0]) { leaf(c, x + ox, y, a, l, 3.6, rgb(66 + v * 74, 92 + v * 72, 36 + v * 32)); leaf(h, x + ox, y, a, l, 3.6, rgb(90 + v * 150, 90 + v * 150, 90 + v * 150)); } } }, { bump: 2.4, rough: .8 });
/** One palm frond seen flat: u runs along the rib, leaflets sweep forward. */
export const frond = () => { const c = canvas(512, 128), g = c.getContext('2d')!, r = rng(35); for (let i = 0; i < 120; i++) { const t = i / 120, x = 8 + t * 480, l = (Math.sin(Math.min(1, t * 1.25 + .16) * Math.PI) * .7 + .3) * 62; for (const s of [-1, 1]) { const v = r(); g.strokeStyle = rgb(100 + v * 56, 106 + v * 46, 74 + v * 34); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 64); g.lineTo(Math.min(508, x + 26 + r() * 8), 64 + s * l); g.stroke(); } } g.strokeStyle = '#a7a267'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.lineTo(500, 64); g.stroke(); const d = g.getImageData(0, 0, 512, 128); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = 112; d.data[i + 1] = 132; d.data[i + 2] = 70; d.data[i + 3] = 0; } return rawTex(d, 8); };
/** A washingtonia leaf: a fan of stiff blades that split and droop at the tips. */
export const fan = () => leafTex(256, (g, r) => { g.strokeStyle = '#8d8a4e'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 128); g.lineTo(84, 128); g.stroke(); for (let i = 0; i < 30; i++) { const a = -1.75 + i / 29 * 3.5, v = r(), l = 150 * (.72 + .28 * Math.cos(a * .8)) * (.9 + r() * .14); leaf(g, 80, 128, a, l, 7, rgb(78 + v * 44, 98 + v * 40, 52 + v * 26)); } }, 36);
export const barkPalm = () => paint(256, 256, (c, h, _m, r) => { rect(c, '#6f665a', 0, 0, 256, 256); rect(h, '#303030', 0, 0, 256, 256); for (let y = 0; y < 9; y++) for (let x = -1; x < 6; x++) { const px = x * 51.2 + (y % 2) * 25.6, py = y * 28.44, v = r() * 34; for (const [g, a, b] of [[c, rgb(122 + v, 111 + v, 95 + v), 0], [h, '#d0d0d0', 0]] as [Ctx, string, number][]) { g.fillStyle = a; g.beginPath(); g.moveTo(px + 4, py + 26 + b); g.lineTo(px + 25, py + 2); g.lineTo(px + 47, py + 26); g.closePath(); g.fill(); } } weather(c, 256, 256, .3, .2, r); }, { bump: 2.4, rough: 1 });
export const bark = () => paint(256, 512, (c, h, _m, r) => { rect(c, '#a59a88', 0, 0, 256, 512); for (let i = 0; i < 420; i++) { const x = r() * 256, y = r() * 512, l = 20 + r() * 90, v = r(); rect(c, `rgba(${70 + v * 110},${62 + v * 104},${50 + v * 92},.35)`, x, y, 1 + r() * 4, l); rect(h, v < .5 ? '#606060' : '#a0a0a0', x, y, 2, l); } weather(c, 256, 512, .16, .1, r); }, { bump: .9, rough: 1 });
export const blob = () => { const c = canvas(128, 128), g = c.getContext('2d')!, q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.6, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
