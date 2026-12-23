// Yad LaBanim, Ahuza 147, modelled by hand from its footprint and photographs: battered limestone walls,
// the half-barrel vault, the brass canopy, the honey-coloured steps and the terraces either side.
import * as THREE from 'three';
import { Batch, Batches, lin, type V3 } from './mesh';
import { flag } from './props';
import { hedge } from './ground';

const O = [29.16, 315.937], U = [.967554, .252663];                 // u runs east along the front, v runs south into the building
const P = (u: number, y: number, v: number): V3 => [O[0] + U[0] * u - U[1] * v, y, O[1] + U[1] * u + U[0] * v];
export const yadPoint = P;

export function yad(B: Batches, D: Batches) {
  const st = B.get('yad'); st.col = [1, 1, 1];
  const S = 6;
  /** Wall panel seen from outside, corners bottom-left, bottom-right, top-right, top-left as the viewer sees them. */
  const wall = (a: V3, b: V3, c: V3, d: V3, u0 = 0) => { const w = Math.hypot(b[0] - a[0], b[2] - a[2]); const i = st.p.length / 3; st.quad(a, b, c, d); const ex = (b[0] - a[0]) / w, ez = (b[2] - a[2]) / w, at = (p: V3) => [u0 + (p[0] - a[0]) * ex + (p[2] - a[2]) * ez, p[1]], uv = [a, b, c, d].map(at); uv.forEach(([x, y], k) => { st.u[(i + k) * 2] = x / S; st.u[(i + k) * 2 + 1] = y / S; }); };
  // From the north the viewer's left is east (large u).
  const front = (u0: number, u1: number, v: number, h0: number, h1: number, lean = 0, b0 = 0, b1 = 0) => wall(P(u1 + b1, 0, v), P(u0 - b0, 0, v), P(u0, h0, v + lean), P(u1, h1, v + lean));
  const east = (u: number, v0: number, v1: number, h0: number, h1: number, lean = 0) => wall(P(u + lean, 0, v1), P(u + lean, 0, v0), P(u, h0, v0), P(u, h1, v1));
  const west = (u: number, v0: number, v1: number, h0: number, h1: number, lean = 0) => wall(P(u - lean, 0, v0), P(u - lean, 0, v1), P(u, h1, v1), P(u, h0, v0));
  const back = (u0: number, u1: number, v: number, h: number) => wall(P(u0, 0, v), P(u1, 0, v), P(u1, h, v), P(u0, h, v));
  const lid = (u0: number, u1: number, v0: number, v1: number, h0: number, h1 = h0) => B.get('roof').quad(P(u0, h0, v1), P(u1, h1, v1), P(u1, h1, v0), P(u0, h0, v0), 0, 0, 3, 3);
  B.get('roof').col = [1, 1, 1];

  const HT = 16.5;
  // the great hall, leaning back on two sides
  front(0, 25.6, 10.2, HT, HT, 2.2, .6, 2.4); east(25.6, 12.4, 44, HT, HT, 2.4); wall(P(28, 0, 12.4), P(28, 0, 10.2), P(25.6, HT, 12.4), P(25.6, HT, 12.4)); west(0, 12.4, 44, HT, HT, .6); wall(P(-.6, 0, 10.2), P(-.6, 0, 12.4), P(0, HT, 12.4), P(0, HT, 12.4)); back(0, 25.6, 44, HT); lid(0, 25.6, 12.4, 44, HT - .1);
  // the low north wing, its roofline falling to the west
  front(0, 23.6, 0, 5.7, 8.4, .5, .1, 2.3); east(23.6, .5, 11.5, 8.4, 8.4, 2.3); wall(P(25.9, 0, .5), P(25.9, 0, 0), P(23.6, 8.4, .5), P(23.6, 8.4, .5)); west(0, 0, 10.4, 5.7, 5.7); lid(0, 23.6, .5, 11.5, 5.65, 8.35);
  // the recessed entrance block
  front(26, 45, 15.7, 12.8, 12.8); east(45, 15.7, 44, 12.8, 12.8); lid(26, 45, 15.7, 44, 12.7); back(26, 45, 44, 12.8);
  // the east wing, and the vault behind it
  front(38, 54, 10.7, 8.5, 8.5, 0, 1.1); west(38, 10.7, 15.7, 8.5, 8.5, 1.1); east(54, 10.7, 36, 8.5, 8.5); back(45, 54, 36, 8.5); lid(38, 54, 10.7, 36, 8.45);
  { const c = 45.6, R = 5.4, y = 10.9, n = 28, v = 15.4; front(c - R, c + R, v, y, y); east(c + R, v, 34, y, y); for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, q = (t: number, vv: number): V3 => P(c + Math.cos(t) * R, y + Math.sin(t) * R, vv); wall(P(c + Math.cos(a) * R, y, v), P(c + Math.cos(b) * R, y, v), q(b, v), q(a, v), 7 - Math.cos(a) * R); const r = B.get('roof'); r.quad(q(a, 34), q(a, v), q(b, v), q(b, 34)); } }

  // ---- windows: deep small openings, as punched in the stone
  const dark = D.get('winDark'), metal = D.get('metal');
  const win = (u: number, y: number, v: number, w: number, h: number, lean = 0) => { const f = (y2: number) => v + lean * y2, d = .02; metal.col = lin('#6d6a62'); metal.quad(P(u + w / 2 + .07, y - .07, f(y) - d), P(u - w / 2 - .07, y - .07, f(y) - d), P(u - w / 2 - .07, y + h + .07, f(y + h) - d), P(u + w / 2 + .07, y + h + .07, f(y + h) - d)); dark.col = [1, 1, 1]; dark.quad(P(u + w / 2, y, f(y) - d * 2), P(u - w / 2, y, f(y) - d * 2), P(u - w / 2, y + h, f(y + h) - d * 2), P(u + w / 2, y + h, f(y + h) - d * 2)); metal.col = lin('#8f9190'); for (let k = 1; k < 6; k++) metal.box(...P(u, y + h * k / 6, f(y + h * k / 6) - .06), U[0], U[1], w, .02, .02, 1); };
  for (const y of [6.4, 9.7]) for (let i = 0; i < 5; i++) win(28.3 + i * 1.85, y, 15.7, .68, 1.25);
  for (const y of [2.6, 5.6]) for (let i = 0; i < 6; i++) win(39.6 + i * 2.35, y, 10.7, .72, 1.3);
  for (const u of [3.2, 7.2, 11.4, 15.6, 20.6]) win(u, u < 5 ? 3.5 : u > 18 ? 4.6 : 4.0, 0, u > 18 ? 1.7 : 1.25, 1.1, .5 / 8);
  for (const u of [3.4, 6.6]) win(u, 1.1, 0, .9, 1, .5 / 8); win(20.4, .95, 0, 4.4, 1.7, .5 / 8); win(15.9, .1, 0, 1.6, 2.4, .5 / 8); win(13.8, .9, 0, 1.6, 1.6, .5 / 8);
  dark.col = [1, 1, 1]; dark.quad(P(12, 0, -.01), P(9.8, 0, -.01), P(9.8, 2.5, .13), P(12, 2.5, .13)); metal.col = lin('#d8dadb'); metal.box(...P(10.9, 0, -.05), U[0], U[1], .06, 2.45, .05, 1); metal.box(...P(10.9, 2.5, .1), U[0], U[1], 2.5, .12, .2, 1);

  // ---- entrance: glass doors under the brass canopy, floor 2.1 m above the square
  const F = 2.1; dark.quad(P(36.9, F, 15.6), P(26.6, F, 15.6), P(26.6, 4.6, 15.6), P(36.9, 4.6, 15.6)); metal.col = lin('#c9cccc'); for (let u = 26.8; u < 37; u += 1.42) metal.box(...P(u, F, 15.55), U[0], U[1], .08, 2.2, .08, 1); metal.box(...P(31.8, F + 2.05, 15.55), U[0], U[1], 10.2, .08, .08, 1);
  st.box(...P(33.9, F, 14.2), U[0], U[1], .55, 2.3, .55, S);
  const brass = B.get('brass'); brass.col = lin('#d6b445'); brass.box(...P(31.8, 4.3, 14), U[0], U[1], 10.9, 1.25, 3.5, 2);

  // ---- steps: one broad flight up to a landing, a shorter one to the doors
  const step = B.get('steps'), pav = B.get('pavers'); step.col = [1, .92, .76]; pav.col = [.62, .62, .64];
  const N = 9, rise = 1.3 / N; for (let i = 0; i < N; i++) { const v = 1.4 + i * .42; step.box(...P(33.9, 0, (v + 11.6) / 2), U[0], U[1], 14 - i * .16, rise * (i + 1), 11.6 - v, 3, false); }
  pav.box(...P(33.8, 1.3, 9), U[0], U[1], 12.6, .02, 5, 2.4, false);
  for (let i = 0; i < 5; i++) { const v = 11 + i * .4; step.box(...P(32, 0, (v + 15.7) / 2), U[0], U[1], 11.2, 1.3 + .16 * (i + 1), 15.7 - v, 3, false); }
  // handrails
  metal.col = lin('#c3c8ca'); const rail = (u: number, v0: number, y0: number, v1: number, y1: number) => { const n = 5; for (let i = 0; i <= n; i++) { const t = i / n; if (i % 2 === 0 || i === n) metal.box(...P(u, y0 + (y1 - y0) * t, v0 + (v1 - v0) * t), 1, 0, .045, .92, .045, 1); } for (const h of [.55, .92]) { const a = P(u, y0 + h, v0), b = P(u, y1 + h, v1), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.CylinderGeometry(.025, .025, d.length(), 6); metal.add(g, new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); } };
  for (const u of [31.2, 37]) rail(u, 1.3, 0, 5, 1.3); for (const u of [28.6, 35.2]) rail(u, 10.9, 1.3, 13, 2.1); rail(27.4, 3, .9, 10.6, 2); rail(41.4, 3, .7, 10, 1.7);

  // ---- terraces and planting either side
  const planter = (u0: number, u1: number, v0: number, v1: number, h: number) => { st.box(...P((u0 + u1) / 2, 0, (v0 + v1) / 2), U[0], U[1], u1 - u0, h, v1 - v0, S, false); const g = B.get('grass'); g.col = [.8, .9, .7]; g.box(...P((u0 + u1) / 2, h, (v0 + v1) / 2), U[0], U[1], u1 - u0 - .5, .05, v1 - v0 - .5, 3, false); g.col = [1, 1, 1]; };
  planter(15, 26.6, -5.4, -2, .65); planter(41.8, 53.5, 6.6, 10.2, .7); st.box(...P(27.2, 0, 6), U[0], U[1], .5, 1, 7.4, S, false); st.box(...P(41.4, 0, 6), U[0], U[1], .5, .8, 7.4, S, false);
  hedge(D.get('hedge'), ...P(47.6, .7, 8.4), U[0], U[1], 11, .9, 2.4);

  // ---- three flags, the red cabinet, the culture department's long banner, the street number
  for (const [i, u] of [27.6, 26.9, 26.2].entries()) { metal.col = lin('#e2e4e4'); const [x, , z] = P(u, 0, 3 - i * 1.5), g = new THREE.CylinderGeometry(.03, .05, 6.2, 8); metal.add(g, new THREE.Matrix4().makeTranslation(x, 3.1, z)); flag(D.get('flags'), x, 6.1, z, .62, 1.05, 'il'); }
  metal.col = lin('#b32a22'); metal.box(...P(26.2, .9, 7), U[0], U[1], 1.1, 1, .5, 1);
  metal.col = lin('#8a9094'); return { front: P(40, 0, 6.5) };
}
/** Raised letters for the canopy and wall signs, cut from type at load time. */
export function lettering(text: string, h: number, color: string, font: string, bg?: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, px = 128; g.font = `${font.replace('$', String(px))}`; const w = Math.ceil(g.measureText(text).width) + 40; c.width = w; c.height = 180; if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, 180); }
  g.font = font.replace('$', String(px)); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, w / 2, 94); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(h * w / 180, h), new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: .5, metalness: bg ? 0 : .3, polygonOffset: true, polygonOffsetFactor: -2 }));
}
