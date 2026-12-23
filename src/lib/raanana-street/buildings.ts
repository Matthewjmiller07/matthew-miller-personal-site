import * as THREE from 'three';
import { Batches, lin, type V3 } from './mesh';
import { hash } from './textures';

export interface Bld { t: number; h: number; p: number[][]; m?: number; r?: 0 | 1; rc?: number; wc?: number[]; fa?: 1; hp?: 1; n?: string; nm?: string; s?: [number, number, string, string][]; id?: number }
export interface Sign { x: number; y: number; z: number; ax: number; az: number; w: number; h: number; text: string; sub?: string; kind: string }
export interface Heater { x: number; y: number; z: number; a: number }
export const enum T { Villa, Flats, Stone, Mixed, Office, Public, Shed, Canopy }

const BAY = 3.5, FL = 3.1;
const FACE = ['fVilla', 'fFlats', 'fStone', 'fMixed', 'curtain', 'fPublic', 'shed', 'stucco'];
const PLAIN = ['stucco', 'stucco', 'stone', 'stone', 'stone', 'stone', 'shed', 'stucco'];
// Ra'anana's palette: cream, sand, off-white, a few faded pinks and yellows.
const TINT = ['#ffffff', '#fbf4e4', '#f6ead2', '#fdf6ea', '#f3e4c8', '#f8eee0', '#f2e2cf', '#efe6d8', '#f7e8c6'].map(lin);
const STONET = ['#ffffff', '#fbf3e2', '#f6ecd8', '#f2ece2'].map(lin);

export function building(B: Batches, D: Batches, b: Bld, signs: Sign[], heaters: Heater[], roads: (x: number, z: number) => number) {
  let ring = b.p[0]; const n0 = ring.length / 2; let area = 0, cx = 0, cz = 0;
  for (let i = 0; i < n0; i++) { const j = (i + 1) % n0; area += ring[i * 2] * ring[j * 2 + 1] - ring[j * 2] * ring[i * 2 + 1]; cx += ring[i * 2]; cz += ring[i * 2 + 1]; }
  cx /= n0 * 10; cz /= n0 * 10; area = Math.abs(area) / 200;
  const seed = hash(cx, cz); let tint = (b.t === T.Villa || b.t === T.Flats || b.t === T.Canopy ? TINT : STONET)[Math.floor(seed * 97) % (b.t === T.Villa || b.t === T.Flats || b.t === T.Canopy ? TINT.length : STONET.length)];
  if (b.wc) tint = [b.wc[0] / 100, b.wc[1] / 100, b.wc[2] / 100];
  const H = b.h / 10, y0 = (b.m ?? 0) / 10, corner = b.id === 1414748153 || b.id === 904704623;
  const face = corner ? 'fRibbon' : b.t === T.Mixed && seed > .72 ? 'fRibbon' : b.t === T.Mixed && seed < .3 ? 'fFlats' : b.t === T.Office && seed < .45 ? 'fRibbon' : b.t === T.Villa && seed > .82 ? 'fStone' : FACE[b.t], plain = corner ? 'stone' : PLAIN[b.t];
  const roof = B.get('roof'); roof.col = [1, 1, 1];
  if (b.t === T.Canopy) { const s = B.get('stucco'); s.col = tint; s.poly(b.p, H, 4); rim(s, ring, H - .3, H); posts(D.get('metal'), ring, H); return; }

  const groundH = b.t === T.Mixed || b.t === T.Office ? 3.9 : b.t === T.Flats || b.t === T.Stone ? 3 : 0;
  const hip = b.r === 1 && H > 3 ? obb(ring) : null, tiled = !!hip && area / (hip.w * hip.d) > .56, gable = !!hip && !b.hp && area / (hip.w * hip.d) > .84 && Math.min(hip.w, hip.d) < 15 && (seed < .72 || !!b.fa);
  const parapet = tiled ? 0 : b.t === T.Shed ? .15 : b.t === T.Villa ? .5 : .95, top = H;
  const faces = B.get(face), walls = B.get(plain), ground = groundH ? B.get(b.t === T.Mixed || b.t === T.Office ? 'shop' : 'lobby') : null;
  faces.col = walls.col = tint; if (ground) ground.col = tint;
  const floors = Math.max(1, Math.round((top - y0 - groundH) / FL)), fh = (top - y0 - groundH) / floors;
  const edges: { x: number; z: number; ax: number; az: number; L: number; street: number }[] = [];
  b.p.forEach((r, ri) => {
    const n = r.length / 2; let a2 = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
    const flip = (a2 > 0) === (ri > 0);       // walk so the outside is always at (dz, -dx)
    for (let i = 0; i < n; i++) {
      let p = i, q = (i + 1) % n; if (flip) [p, q] = [q, p];
      const x0 = r[p * 2] / 10, z0 = r[p * 2 + 1] / 10, x1 = r[q * 2] / 10, z1 = r[q * 2 + 1] / 10, L = Math.hypot(x1 - x0, z1 - z0); if (L < .05) continue;
      const ax = (x0 - x1) / L, az = (z0 - z1) / L, sx = x1, sz = z1, ex = x0, ez = z0, S = (yb: number, yt: number, m: typeof faces, u0: number, v0: number, u1: number, v1: number) => m.quad([sx, yb, sz], [ex, yb, ez], [ex, yt, ez], [sx, yt, sz], u0, v0, u1, v1);
      const bays = Math.round(L / BAY), off = Math.floor(hash(x0, z0) * 4), voff = Math.floor(hash(x1, z1, 3) * 4);
      let y = y0;
      if (corner && L < 3.2 && ri === 0) { S(3.9, top + 1.6, B.get('curtain'), 0, 0, L / 14, (top + 1.6 - 3.9) / 12.4); if (ground) S(y0, 3.9, ground, .1, .05, .1 + L / 14, 1); continue; }
      if (ground) { if (L > 2.4) S(y, y + groundH, ground, off / 4, 0, off / 4 + Math.max(1, bays) / 4, 1); else S(y, y + groundH, walls, 0, 0, L / 4, groundH / 4); y += groundH; }
      if (bays >= 1 && L > 2.2) S(y, top, faces, off / 4, voff / 4, off / 4 + bays / 4, voff / 4 + floors / 4); else S(y, top, walls, 0, 0, L / 4, (top - y) / 4);
      if (parapet) { S(top, top + parapet, walls, 0, 0, L / 4, parapet / 4); walls.quad([ex, top, ez], [sx, top, sz], [sx, top + parapet, sz], [ex, top + parapet, ez], 0, 0, L / 4, parapet / 4); const nx = -az, nz = ax; walls.quad([sx, top + parapet, sz], [ex, top + parapet, ez], [ex - nx * .22, top + parapet, ez - nz * .22], [sx - nx * .22, top + parapet, sz - nz * .22], 0, 0, L / 4, .05); }
      if (ri === 0) edges.push({ x: ex, z: ez, ax: -ax, az: -az, L, street: roads((x0 + x1) / 2 - az * 2, (z0 + z1) / 2 + ax * 2) });
    }
  });

  if (tiled && hip) { const t = B.get('tiles'), q = (b.rc ?? 100) / 100; t.col = [q, q, q]; gable ? gableRoof(t, walls, D, hip, H, b.fa ? .01 : seed, !!b.fa) : hipRoof(t, walls, hip, H); } else roof.poly(b.p, top + .02, 6);

  // ---- things that stand off the wall (drawn only near the viewer)
  const dw = D.get(plain === 'shed' ? 'stucco' : plain), metal = D.get('metal'), glass = D.get('railGlass'); dw.col = tint;
  const long = [...edges].filter((e) => e.L > 6).sort((p, q) => p.street - q.street);
  // the strip of tiles over the ground floor that so many of the terraces have
  if (tiled && b.t === T.Villa && H > 5 && (b.fa || seed * 7 % 1 < .55)) for (const e of b.fa ? long : long.slice(0, 2)) { const t = D.get('tiles'), nx = e.az, nz = -e.ax, P = (s: number, o: number, y: number): V3 => [e.x + e.ax * s + nx * o, y, e.z + e.az * s + nz * o]; t.col = [1, 1, 1]; t.quad(P(e.L - .3, .85, 2.72), P(.3, .85, 2.72), P(.3, 0, 3.14), P(e.L - .3, 0, 3.14), 0, 0, e.L / 3.2, .3); dw.quad(P(.3, .85, 2.7), P(e.L - .3, .85, 2.7), P(e.L - .3, 0, 2.7), P(.3, 0, 2.7)); }
  const flatsLike = b.t === T.Flats || b.t === T.Stone || (b.t === T.Mixed && face === 'fFlats');
  if (flatsLike) long.slice(0, 3).forEach((e, k) => {
    const bays = Math.round(e.L / BAY), bw = e.L / bays, nx = e.az, nz = -e.ax, newer = b.t === T.Stone;
    for (let i = 0; i < bays; i++) {
      if (hash(cx + i, cz, k) > (bays < 3 ? .8 : .5)) continue;
      const wide = i + 1 < bays && hash(cx + i, cz, k + 9) < .55 ? 2 : 1, w = bw * wide - .35, m = (i + wide / 2) * bw, dep = newer ? 1.7 : 1.35;
      for (let f = 0; f < floors; f++) {
        const y = y0 + groundH + f * fh, px = e.x + e.ax * m + nx * dep / 2, pz = e.z + e.az * m + nz * dep / 2;
        dw.box(px, y - .16, pz, e.ax, e.az, w, .2, dep, 4);
        const fx = e.x + e.ax * m + nx * (dep - .06), fz = e.z + e.az * m + nz * (dep - .06);
        if (newer) { glass.col = [.75, .86, .9]; glass.box(fx, y + .04, fz, e.ax, e.az, w, .98, .03, 1); metal.col = lin('#8d9296'); metal.box(fx, y + 1.02, fz, e.ax, e.az, w, .05, .06, 1); }
        else dw.box(fx, y + .04, fz, e.ax, e.az, w, .95, .12, 4);
        for (const s of [-1, 1]) { const qx = px + e.ax * s * (w / 2 - .06), qz = pz + e.az * s * (w / 2 - .06); (newer ? glass : dw).box(qx, y + .04, qz, e.ax, e.az, newer ? .03 : .12, .95, dep - .1, 4); }
        // the odd enclosed balcony: a full-height shutter, the way half the city's have ended up
        if (!newer && hash(cx + f, cz + i, k) < .3) { const sh = D.get('shutter'); sh.col = lin(['#f4f1ea', '#d9d4c8', '#cfd3d2'][f % 3]); sh.box(fx, y + .99, fz, e.ax, e.az, w, fh - 1.18, .1, 1); }
      }
      i += wide - 1;
    }
  });
  if (b.t !== T.Shed && b.t !== T.Public && b.t !== T.Office) edges.forEach((e, k) => {          // air-conditioner condensers
    if (e.L < 4) return; const bays = Math.round(e.L / BAY), bw = e.L / bays, nx = e.az, nz = -e.ax;
    for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) if (hash(cx + i * 3 + k, cz + f, 5) < .13) { const m = (i + .02) * bw + .1, y = y0 + groundH + f * fh + .35; metal.col = lin('#dcdcd6'); metal.box(e.x + e.ax * (m + .45) + nx * .2, y, e.z + e.az * (m + .45) + nz * .2, e.ax, e.az, .84, .62, .32, 1); metal.col = lin('#3a3c3d'); metal.box(e.x + e.ax * (m + .36) + nx * .37, y + .08, e.z + e.az * (m + .36) + nz * .37, e.ax, e.az, .48, .46, .02, 1); }
  });
  // roof: stair head, and the solar boilers every Israeli roof carries, panels tilted south
  if (!tiled) if (flatsLike || b.t === T.Villa || b.t === T.Mixed) {
    if (area > 160) dw.box(cx, top, cz, long[0]?.ax ?? 1, long[0]?.az ?? 0, 4.2, 2.6, 3.4, 4);
    const cnt = b.t === T.Villa ? 1 : Math.min(14, Math.round(area / 34)), o = obb(ring), k = Math.ceil(Math.sqrt(cnt));
    for (let i = 0; i < cnt; i++) { const u = ((i % k) + .5) / k - .5, v = (Math.floor(i / k) + .5) / k - .5, x = o.x + o.ax * u * o.w * .72 - o.az * v * o.d * .72, z = o.z + o.az * u * o.w * .72 + o.ax * v * o.d * .72; if (inside(ring, x, z) && Math.hypot(x - cx, z - cz) > (area > 160 ? 3.4 : 0)) heaters.push({ x, y: top, z, a: 0 }); }
  }
  // ---- signs: only names that OpenStreetMap records on this building
  const taken: [number, number, number][] = [];
  const place = (sx: number, sz: number, text: string, kind: string, y: number, w: number, h: number) => {
    let best: { d: number; e: typeof edges[0]; m: number } | null = null;
    edges.forEach((e, k) => { if (e.L < 2.6) return; const m = Math.max(w / 2 + .1, Math.min(e.L - w / 2 - .1, (sx - e.x) * e.ax + (sz - e.z) * e.az)); if (taken.some(([q, a, b2]) => q === k && Math.abs(a - m) < (b2 + w) / 2)) return; const d = Math.hypot(e.x + e.ax * m - sx, e.z + e.az * m - sz) + Math.min(e.street, 30) * .5; if (!best || d < best.d) best = { d, e, m }; });
    if (!best) return; const { e, m } = best as { e: typeof edges[0]; m: number }; taken.push([edges.indexOf(e), m, w]);
    signs.push({ x: e.x + e.ax * m + e.az * .16, y, z: e.z + e.az * m - e.ax * .16, ax: e.ax, az: e.az, w: Math.min(w, e.L - .2), h, text, kind });
    if (kind !== 'plate' && kind !== 'name' && hash(sx, sz) < .6) { const aw = D.get('awning'); aw.col = lin(['#a63a2e', '#2f5d4a', '#e9e3d4', '#28425e', '#c98a2b'][Math.floor(hash(sz, sx) * 5)]); const nx = e.az, nz = -e.ax, W = w / 2; const P = (s: number, d: number, yy: number): V3 => [e.x + e.ax * (m + s) + nx * d, yy, e.z + e.az * (m + s) + nz * d]; aw.quad(P(W, 1.5, 2.55), P(-W, 1.5, 2.55), P(-W, .06, 3.0), P(W, .06, 3.0)); aw.quad(P(W, 1.5, 2.3), P(-W, 1.5, 2.3), P(-W, 1.5, 2.55), P(W, 1.5, 2.55)); }
  };
  for (const [x, z, name, kind] of b.s ?? []) place(x / 10, z / 10, name, kind, 3.36, Math.min(6, 2.4 + name.length * .26), .74);
  if (b.nm && !b.s?.some((s) => s[2] === b.nm) && long[0]) place(long[0].x + long[0].ax * long[0].L / 2, long[0].z + long[0].az * long[0].L / 2, b.nm, 'name', Math.min(H - .7, 4.6), Math.min(8, 2 + b.nm.length * .3), .7);
  if (b.n && long[0]) place(long[0].x + long[0].ax * 1.2, long[0].z + long[0].az * 1.2, b.n, 'plate', 2.35, .5, .5);
}

function rim(b: any, r: number[], y0: number, y1: number) { const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [r[i * 2] / 10, r[i * 2 + 1] / 10], c = [r[j * 2] / 10, r[j * 2 + 1] / 10]; b.quad([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]); b.quad([c[0], y0, c[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [c[0], y1, c[1]]); } }
function posts(b: any, r: number[], h: number) { b.col = lin('#8b9094'); for (let i = 0; i < r.length; i += 2) b.box(r[i] / 10, 0, r[i + 1] / 10, 1, 0, .14, h, .14, 1); }
export function inside(r: number[], x: number, z: number) { x *= 10; z *= 10; let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; }
export function obb(r: number[]) {
  let best = { x: 0, z: 0, ax: 1, az: 0, w: 1, d: 1 }, A = Infinity; const n = r.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; let ax = r[j * 2] - r[i * 2], az = r[j * 2 + 1] - r[i * 2 + 1]; const l = Math.hypot(ax, az); if (l < 5) continue; ax /= l; az /= l;
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let k = 0; k < n; k++) { const u = r[k * 2] * ax + r[k * 2 + 1] * az, v = -r[k * 2] * az + r[k * 2 + 1] * ax; a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); }
    if ((b - a) * (d - c) < A) { A = (b - a) * (d - c); const u = (a + b) / 20, v = (c + d) / 20; best = { x: ax * u - az * v, z: az * u + ax * v, ax, az, w: (b - a) / 10, d: (d - c) / 10 }; } }
  return best;
}
/** A gabled tile roof. About half have the ridge split, with one slope standing above the other. */
function gableRoof(t: any, wall: any, D2: Batches, o: ReturnType<typeof obb>, y: number, seed: number, dark = false) {
  const plain = wall.col, eave: V3 = dark ? lin('#4d3020') : plain; let { ax, az, w, d } = o; if (d > w) { [ax, az, w, d] = [-az, ax, d, w]; }
  const h2 = d / 2, D = h2 + .5, W = w / 2, k = .5, rise = h2 * k, st = seed * 13 % 1 < .5 ? .95 : 0, s = 3.2, P = (u: number, h: number, v: number): V3 => [o.x + ax * u - az * v, y + h, o.z + az * u + ax * v], L = Math.hypot(D, D * k) / s, e = -.5 * k;
  t.quad(P(-W, e, D), P(W, e, D), P(W, rise, 0), P(-W, rise, 0), 0, 0, 2 * W / s, L); t.quad(P(W, e + st, -D), P(-W, e + st, -D), P(-W, rise + st, 0), P(W, rise + st, 0), 0, 0, 2 * W / s, L);
  if (st) { wall.quad(P(-W, rise, 0), P(W, rise, 0), P(W, rise + st, 0), P(-W, rise + st, 0), 0, 0, w / 4, st / 4); wall.quad(P(W, 0, -h2), P(-W, 0, -h2), P(-W, st, -h2), P(W, st, -h2), 0, 0, w / 4, st / 4); }
  for (const q of [1, -1]) { const E = (a: V3, b: V3, c: V3) => q > 0 ? wall.quad(a, b, c, c, 0, 0, d / 8, rise / 4) : wall.quad(b, a, c, c, 0, 0, d / 8, rise / 4), U = W * q; E(P(U, 0, h2), P(U, 0, 0), P(U, rise, 0)); E(P(U, 0, 0), P(U, 0, -h2), P(U, rise + st, 0)); if (st) E(P(U, 0, -h2), P(U, st, -h2), P(U, rise + st, 0));
    wall.col = eave; const c0 = q > 0 ? W - .16 : -W - .1, c1 = c0 + .26, c = .1; wall.quad(P(c0, e + c, D), P(c1, e + c, D), P(c1, rise + c, 0), P(c0, rise + c, 0), 0, 0, .1, L); wall.quad(P(c1, e + st + c, -D), P(c0, e + st + c, -D), P(c0, rise + st + c, 0), P(c1, rise + st + c, 0), 0, 0, .1, L);
    const f = (v: number, h: number, v2: number, h22: number) => { const u = q > 0 ? c1 : c0; q > 0 === v > v2 ? wall.quad(P(u, h - .16, v), P(u, h22 - .16, v2), P(u, h22 + c, v2), P(u, h + c, v), 0, 0, L, .06) : wall.quad(P(u, h22 - .16, v2), P(u, h - .16, v), P(u, h + c, v), P(u, h22 + c, v2), 0, 0, L, .06); }; f(D, e, 0, rise); f(0, rise + st, -D, e + st); wall.col = plain; }
  wall.col = eave; for (const [v, h] of [[D, e], [-D, e + st]]) { wall.quad(P(-W, h - .16, v), P(W, h - .16, v), P(W, h + .02, v), P(-W, h + .02, v)); wall.quad(P(W, h - .16, v), P(-W, h - .16, v), P(-W, h + .02, v), P(W, h + .02, v)); }
  wall.quad(P(-W, e - .02, h2), P(W, e - .02, h2), P(W, e - .02, D), P(-W, e - .02, D)); wall.quad(P(-W, e + st - .02, -D), P(W, e + st - .02, -D), P(W, e + st - .02, -h2), P(-W, e + st - .02, -h2)); wall.col = plain;
  // solar collectors lying on the sunnier slope, their white tanks at the ridge
  const side = ax > 0 ? 1 : -1, up = side > 0 ? 0 : st, n = w > 13 ? 2 : 1, pan = D2.get('winDark'), m = D2.get('metal'); pan.col = [.5, .62, .8];
  for (let i = 0; i < n; i++) for (const j of [0, 1.12]) { const u = (n === 1 ? .12 : i ? .28 : -.3) * w + j, v0 = h2 * .72 * side, v1 = v0 - 1.8 * side, H = (v: number) => rise * (1 - Math.abs(v) / h2) + up + .13, a = P(u, H(v0), v0), b = P(u + 1, H(v0), v0), c = P(u + 1, H(v1), v1), z = P(u, H(v1), v1); side > 0 ? pan.quad(a, b, c, z) : pan.quad(b, a, z, c); if (!j) { m.col = lin('#f1f2ef'); const g = new THREE.CylinderGeometry(.29, .29, 1.15, 12); m.add(g, new THREE.Matrix4().makeTranslation(...P(u + 1.9, H(v1 * .4) + .5, v1 * .4))); } }
}
function hipRoof(t: any, wall: any, o: ReturnType<typeof obb>, y: number) {
  let { ax, az, w, d } = o; if (d > w) { [ax, az, w, d] = [-az, ax, d, w]; }
  const e = .55, W = w / 2 + e, D = d / 2 + e, rise = D * .52, R = Math.max(0, W - D), P = (u: number, h: number, v: number): V3 => [o.x + ax * u - az * v, y + h, o.z + az * u + ax * v], s = 3.2, L = Math.hypot(D, rise) / s;
  const drop = -.12;
  t.quad(P(-W, drop, D), P(W, drop, D), P(R, rise, 0), P(-R, rise, 0), 0, 0, 2 * W / s, L); t.quad(P(W, drop, -D), P(-W, drop, -D), P(-R, rise, 0), P(R, rise, 0), 0, 0, 2 * W / s, L);
  t.quad(P(W, drop, D), P(W, drop, -D), P(R, rise, 0), P(R, rise, 0), 0, 0, 2 * D / s, L); t.quad(P(-W, drop, -D), P(-W, drop, D), P(-R, rise, 0), P(-R, rise, 0), 0, 0, 2 * D / s, L);
  wall.quad(P(-W, drop, -D), P(W, drop, -D), P(W, drop, D), P(-W, drop, D), 0, 0, 2, 2);
}
