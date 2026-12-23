import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Batch, lin, type V3 } from './mesh';

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const M = new THREE.Matrix4();

// ------------------------------------------------------------------ cars
/** One lengthwise station of a body: x, half width, floor, shoulder height, deck height. */
type St = [number, number, number, number, number];
function loft(b: Batch, st: St[], tumble: number) {
  const ring = ([x, w, f, s, d]: St): V3[] => [[x, f, 0], [x, f, w * .86], [x, f + .1, w * .97], [x, (f + s) / 2, w], [x, s - .07, w * .985], [x, s, w * .95], [x, s + (d - s) * .72, w * (.95 - tumble * .6)], [x, d, w * (.95 - tumble)], [x, d + .012, 0]];
  const R = st.map(ring), n = R[0].length, pos = (i: number, j: number, m: number): V3 => [R[i][j][0], R[i][j][1], R[i][j][2] * m];
  for (const m of [1, -1]) {
    const base = b.p.length / 3; for (let i = 0; i < st.length; i++) for (let j = 0; j < n; j++) b.vert(...pos(i, j, m), 0, 0, 0, i / 4, j / 4);
    for (let i = 0; i + 1 < st.length; i++) for (let j = 0; j + 1 < n; j++) { const a = base + i * n + j, c = a + n; if (m > 0) b.ix.push(a, a + 1, c, a + 1, c + 1, c); else b.ix.push(a, c, a + 1, a + 1, c, c + 1); }
    for (const [i, s] of [[0, 1], [st.length - 1, -1]]) { const q = b.vert(st[i][0], (st[i][2] + st[i][3]) / 2, 0, 0, 0, 0, 0, 0); for (let j = 0; j + 1 < n; j++) { const a = base + i * n + j; if (m * s > 0) b.ix.push(q, a + 1, a); else b.ix.push(q, a, a + 1); } }
  }
}
export interface CarKind { paint: THREE.BufferGeometry; trim: THREE.BufferGeometry; glass: THREE.BufferGeometry; len: number; w: number }
function car(L: number, W: number, H: number, belt: number, hood: number, cab: [number, number, number, number], boot: number, wheel: number, taxi = false): CarKind {
  // x forward; cab = [windscreen base, roof front, roof rear, rear glass base] as fractions of length from the nose
  const w = W / 2, X = (t: number) => L / 2 - t * L, f = .24, paint = new Batch(), glass = new Batch(), trim = new Batch(); paint.col = glass.col = [1, 1, 1];
  loft(paint, [[X(0), w * .7, .3, .5, .56], [X(.012), w * .84, .27, .62, .68], [X(.05), w * .95, f, hood - .12, hood - .04], [X(.14), w, f, hood - .02, hood + .05], [X(cab[0]), w, f, belt - .03, belt + .02], [X(cab[1] + .1), w, f, belt, belt + .02], [X(.62), w, f, belt + .02, belt + .04], [X(cab[3] - .02), w, f, belt + .03, belt + .05], [X(.95), w * .97, f + .04, boot - .04, boot], [X(.985), w * .92, .3, boot - .1, boot - .03], [X(1), w * .8, .34, boot - .3, boot - .24]], .1);
  const by = belt - .02, gw = w * .93;
  loft(glass, [[X(cab[0]), gw * .94, by, by + .02, by + .03], [X((cab[0] + cab[1]) / 2), gw * .96, by, by + .06, (by + H) / 2 + .06], [X(cab[1]), gw * .97, by, by + .08, H - .03], [X((cab[1] + cab[2]) / 2), gw * .97, by, by + .08, H], [X(cab[2]), gw * .96, by, by + .08, H - .03], [X((cab[2] + cab[3]) / 2), gw * .94, by, by + .06, (by + H) / 2 + .1], [X(cab[3]), gw * .92, by, by + .02, by + .03]], .24);
  // roof skin and pillars in body colour
  loft(paint, [[X(cab[1] - .012), gw * .72, H - .055, H - .04, H - .02], [X(cab[1] + .05), gw * .74, H - .06, H - .02, H + .02], [X((cab[1] + cab[2]) / 2), gw * .75, H - .06, H - .01, H + .035], [X(cab[2] - .03), gw * .74, H - .06, H - .02, H + .02], [X(cab[2] + .015), gw * .7, H - .07, H - .045, H - .025]], .12);
  const bar = (b: Batch, a: V3, c: V3, t: number) => { for (const s of [1, -1]) { const A: V3 = [a[0], a[1], a[2] * s], C: V3 = [c[0], c[1], c[2] * s], d = new THREE.Vector3(C[0] - A[0], C[1] - A[1], C[2] - A[2]), g = new THREE.BoxGeometry(t, d.length(), .045); M.compose(new THREE.Vector3((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); b.add(g, M); } };
  bar(paint, [X(cab[0]) - .05, by, gw * .9], [X(cab[1]), H - .04, gw * .72], .085); bar(paint, [X(cab[3]) + .1, by, gw * .9], [X(cab[2]), H - .04, gw * .72], .16); trim.col = lin('#0c0d0e'); const mid = (cab[1] + cab[2]) / 2 + .02; bar(trim, [X(mid), by, gw * .955], [X(mid), H - .05, gw * .735], .1);
  const bx = (x: number, y: number, z: number, a: number, h: number, d: number, col: string) => { trim.col = lin(col); trim.box(x, y, z, 1, 0, a, h, d, 1); };
  for (const s of [1, -1]) { bx(X(.02), hood - .22, s * w * .7, .2, .1, w * .36, '#dfe6ea'); bx(X(.988), boot - .25, s * w * .76, .1, .11, w * .3, '#a01512'); bx(X(.93), boot - .24, s * w * .945, .2, .1, .04, '#9c100d'); bx(X(cab[0] + .06), belt + .03, s * (w + .1), .12, .14, .19, '#15171a'); bx(0, f - .02, s * w * .955, L * .5, .12, .08, '#1a1b1d'); for (const q of [cab[1] + .12, cab[2] - .08]) bx(X(q), belt - .16, s * w * .985, .16, .03, .05, '#c9cccf'); }
  bx(X(.012), .3, 0, .12, .2, W * .6, '#141517'); bx(X(.012), hood - .26, 0, .1, .1, W * .4, '#17181a'); bx(X(.988), .32, 0, .1, .17, W * .78, '#1b1c1e'); bx(X(-.002), .42, 0, .03, .11, .52, '#f2c21a'); bx(X(1.002), boot - .52, 0, .03, .11, .52, '#f2c21a');
  if (taxi) bx(X(.47), H + .03, 0, .2, .13, .5, '#f5d44c');
  const tyre = new THREE.CylinderGeometry(wheel, wheel, .21, 22).rotateX(Math.PI / 2), arch = new THREE.CylinderGeometry(wheel + .065, wheel + .065, .04, 22).rotateX(Math.PI / 2), rim = new THREE.CylinderGeometry(wheel * .66, wheel * .66, .02, 16).rotateX(Math.PI / 2), spoke = new THREE.BoxGeometry(wheel * 1.18, .055, .025);
  for (const x of [X(.185), X(.8)]) for (const s of [1, -1]) { trim.col = lin('#0b0b0c'); trim.add(arch, M.makeTranslation(x, wheel + .03, s * (w - .012))); trim.col = lin('#17181a'); trim.add(tyre, M.makeTranslation(x, wheel, s * (w - .08))); trim.col = lin('#4c5054'); trim.add(rim, M.makeTranslation(x, wheel, s * (w + .026))); trim.col = lin('#c3c7ca'); for (let k = 0; k < 5; k++) trim.add(spoke, new THREE.Matrix4().makeTranslation(x, wheel, s * (w + .034)).multiply(new THREE.Matrix4().makeRotationZ(k * Math.PI / 5))); }
  const P = paint.geometry(), G = glass.geometry(), Tm = trim.geometry(); P.computeVertexNormals(); G.computeVertexNormals(); return { paint: P, glass: G, trim: Tm, len: L, w: W };
}
export const carKinds = (): CarKind[] => [
  car(4.46, 1.84, 1.63, 1.02, .98, [.24, .37, .8, .955], 1.06, .345),        // compact SUV: the Israeli default
  car(3.95, 1.7, 1.5, .93, .87, [.21, .36, .8, .955], .96, .3),               // hatchback
  car(4.6, 1.8, 1.45, .92, .82, [.25, .4, .7, .87], .98, .32),                // saloon
  car(4.95, 1.93, 1.97, 1.16, 1.02, [.17, .27, .955, .985], 1.2, .34),        // van
  car(4.65, 1.82, 1.47, .93, .84, [.25, .39, .7, .87], .98, .32, true),       // taxi
];
// Weighted to what is parked outside: mostly white and silver.
export const CARCOL = ['#f3f3f1', '#f3f3f1', '#f3f3f1', '#f0f0ee', '#ecedec', '#b9bdc0', '#b9bdc0', '#a4a9ad', '#62676c', '#3c4146', '#1c1e21', '#2a3f63', '#7e1d1f', '#8fa7bd', '#c8c1b2'];

export function bus() {
  const b = new Batch(), g = new Batch(), L = 12, W = 2.55, H = 3.15, c = (x: string) => { b.col = lin(x); };
  c('#f2f3f1'); b.box(0, .35, 0, 1, 0, L, H - .35, W, 2); c('#5fa53a'); b.box(-3.6, .34, 0, 1, 0, 4.84, .95, W + .02, 2); b.box(-5.2, .34, 0, 1, 0, 1.64, H - .36, W + .015, 2); c('#e4e5e3'); b.box(0, H, 0, 1, 0, 9, .22, 1.9, 2); c('#17181a'); b.box(0, .25, 0, 1, 0, L - .2, .14, W - .1, 2);
  g.col = [1, 1, 1]; g.box(.4, 1.35, 0, 1, 0, 9.8, 1.25, W + .04, 2); g.box(5.96, 1.05, 0, 1, 0, .12, 1.75, 2.3, 2); g.box(-5.98, 1.7, 0, 1, 0, .1, .95, 2, 2); g.box(4.6, .45, W / 2, 1, 0, 1.2, 2.2, .06, 2); g.box(-.6, .45, W / 2, 1, 0, 1.3, 2.2, .06, 2);
  c('#ff9d1f'); b.box(6.03, 2.66, 0, 1, 0, .03, .2, 1.3, 1); c('#f2c21a'); b.box(6.03, .52, 0, 1, 0, .03, .12, .52, 1); b.box(-6.03, .62, 0, 1, 0, .03, .12, .52, 1); for (const s of [1, -1]) { c('#f4f7fa'); b.box(6.02, .74, s * .95, 1, 0, .05, .18, .34, 1); c('#b3120f'); b.box(-6.02, .9, s * 1.08, 1, 0, .05, .4, .16, 1); }
  const t = new THREE.CylinderGeometry(.48, .48, .3, 20).rotateX(Math.PI / 2); for (const x of [3.4, -2.9]) for (const s of [1, -1]) { c('#141516'); b.add(t, M.makeTranslation(x, .48, s * 1.14)); }
  return { body: b.geometry(), glass: g.geometry() };
}

// ------------------------------------------------------------------ street furniture, one geometry each
const cyl = (b: Batch, x: number, y: number, z: number, r0: number, r1: number, h: number, s = 10) => { const g = new THREE.CylinderGeometry(r1, r0, h, s); b.add(g, new THREE.Matrix4().makeTranslation(x, y + h / 2, z)); };
const rod = (b: Batch, a: V3, c: V3, r: number, s = 6) => { const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), g = new THREE.CylinderGeometry(r, r, d.length(), s); M.compose(new THREE.Vector3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); b.add(g, M); };
export function flag(b: Batch, x: number, y: number, z: number, w: number, h: number, kind: 'il' | 'city') {
  // Israeli flag as geometry: stripes and a six-pointed star, both faces. The city's is violet and white.
  const wave = (u: number) => Math.sin(u * 5) * .06 * u, P = (u: number, v: number, o: number): V3 => [x + u * w, y - v * h - u * .12, z + wave(u) + o];
  const band = (u0: number, u1: number, v0: number, v1: number, col: string, o: number) => { b.col = lin(col); const n = 6; for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + 1) / n; b.quad(P(a, v1, o), P(c, v1, o), P(c, v0, o), P(a, v0, o)); b.quad(P(c, v1, -o), P(a, v1, -o), P(a, v0, -o), P(c, v0, -o)); } };
  if (kind === 'city') { band(0, 1, 0, 1, '#f6f5f1', .001); band(.36, .64, .3, .7, '#5d8f4a', .004); band(.42, .58, .38, .62, '#e0902c', .006); return; }
  band(0, 1, 0, 1, '#fbfbfa', .001); band(0, 1, .1, .24, '#1f4fb0', .004); band(0, 1, .76, .9, '#1f4fb0', .004);
  b.col = lin('#1f4fb0'); for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const q = (i: number, r: number): [number, number] => [.5 + Math.sin(i * 2.0944) * r * h / w, .5 - s * Math.cos(i * 2.0944) * r]; const [a, c] = [q(k, .2), q(k + 1, .2)], [d, e] = [q(k, .155), q(k + 1, .155)]; for (const o of [.006, -.006]) { b.quad(P(a[0], a[1], o), P(c[0], c[1], o), P(e[0], e[1], o), P(d[0], d[1], o)); b.quad(P(d[0], d[1], o), P(e[0], e[1], o), P(c[0], c[1], o), P(a[0], a[1], o)); } }
}
export function furniture() {
  const G: Record<string, THREE.BufferGeometry> = {};
  const make = (k: string, f: (b: Batch) => void) => { const b = new Batch(); f(b); G[k] = b.geometry(); };
  make('lampTwin', (b) => { b.col = lin('#aeb4b8'); cyl(b, 0, 0, 0, .1, .06, 9); for (const s of [1, -1]) { rod(b, [0, 8.9, 0], [s * 1.5, 9.15, 0], .035); b.col = lin('#c9ced1'); b.box(s * 1.75, 9.12, 0, 1, 0, .75, .09, .28, 1); b.col = lin('#fff6dc'); b.box(s * 1.75, 9.1, 0, 1, 0, .6, .02, .2, 1); b.col = lin('#aeb4b8'); } });
  make('lampFlag', (b) => { b.add(G.lampTwin, new THREE.Matrix4()); b.col = lin('#d7dadc'); rod(b, [0, 6.2, 0], [.9, 7.2, 0], .018); rod(b, [0, 6.2, 0], [-.9, 7.2, 0], .018); flag(b, .55, 7.2, 0, 1.05, .74, 'il'); flag(b, -1.65, 7.2, 0, 1.05, .74, 'il'); });
  make('lamp', (b) => { b.col = lin('#9ea4a8'); cyl(b, 0, 0, 0, .085, .05, 6.6); rod(b, [0, 6.5, 0], [0, 6.75, 1.1], .03); b.col = lin('#c9ced1'); b.box(0, 6.7, 1.35, 0, 1, .6, .08, .24, 1); });
  make('lampPlaza', (b) => { b.col = lin('#7f878b'); cyl(b, 0, 0, 0, .075, .055, 4.6); cyl(b, 0, 4.6, 0, .05, .3, .34, 14); b.col = lin('#e8ecec'); cyl(b, 0, 4.94, 0, .3, .26, .07, 14); });
  make('signal', (b) => { b.col = lin('#70777b'); cyl(b, 0, 0, 0, .07, .06, 3.6); const head = (y: number, r: string) => { b.col = lin('#101112'); b.box(0, y, .12, 1, 0, .34, 1, .24, 1); for (const [k, c] of [[.68, r], [.36, '#3a2c08'], [.04, '#0c2a14']] as [number, string][]) { b.col = lin(c); const g = new THREE.CylinderGeometry(.11, .11, .03, 14).rotateX(Math.PI / 2); b.add(g, M.makeTranslation(0, y + k + .14, .25)); } }; head(2.55, '#ff2a1c');
    b.col = lin('#70777b'); rod(b, [0, 3.5, 0], [0, 5.7, 0], .06); rod(b, [0, 5.6, 0], [3.2, 5.9, 0], .05); b.col = lin('#101112'); b.box(3.2, 5.15, .1, 1, 0, .34, 1, .24, 1); b.col = lin('#ff2a1c'); b.add(new THREE.CylinderGeometry(.11, .11, .03, 14).rotateX(Math.PI / 2), M.makeTranslation(3.2, 5.97, .23)); });
  // The Electric Corporation's lattice poles along Ahuza.
  make('pylon', (b) => { b.col = lin('#8a8f90'); const h = 11.5, W = (y: number) => .34 - y * .012, c = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; for (const [i, j] of c) rod(b, [i * W(0), 0, j * W(0)], [i * W(h), h, j * W(h)], .03, 4); for (let y = 0; y < h - .1; y += .72) c.forEach(([i, j], k) => { const [p, q] = c[(k + 1) % 4], a = W(y), d = W(y + .72); rod(b, [i * a, y, j * a], [p * d, y + .72, q * d], .014, 3); }); for (const y of [9.2, 10.3, 11.3]) { b.box(0, y, .1, 0, 1, 2.5, .09, .09, 1); b.box(0, y, -.1, 0, 1, 2.5, .09, .09, 1); b.col = lin('#5b4636'); for (const s of [-1.1, -.45, .45, 1.1]) cyl(b, 0, y + .08, s, .05, .035, .2, 6); b.col = lin('#8a8f90'); } b.col = lin('#b8bcbb'); b.box(.42, 4.6, 0, 1, 0, .4, .7, .5, 1); b.col = lin('#f1b51c'); b.box(.35, 2.1, 0, 1, 0, .02, .34, .26, 1); });
  make('bench', (b) => { b.col = lin('#8a5c38'); for (const z of [-.16, 0, .16]) b.box(0, .43, z, 1, 0, 1.8, .045, .13, 1); for (const y of [.62, .8]) b.box(0, y, .27, 1, 0, 1.8, .13, .04, 1); b.col = lin('#4b5053'); for (const x of [-.7, .7]) { b.box(x, 0, 0, 1, 0, .06, .43, .42, 1); b.box(x, .43, .3, 1, 0, .05, .52, .05, 1); } });
  make('bin', (b) => { b.col = lin('#3f6b46'); cyl(b, 0, .1, 0, .22, .25, .75, 14); b.col = lin('#2b2e2f'); cyl(b, 0, .85, 0, .26, .2, .1, 14); });
  make('wheelie', (b) => { b.col = lin('#2f6b3b'); b.box(0, .12, 0, 1, 0, 1.15, .95, .75, 1); b.col = lin('#26572f'); b.box(0, 1.07, 0, 1, 0, 1.22, .12, .82, 1); });
  make('bollard', (b) => { b.col = lin('#a9adae'); cyl(b, 0, 0, 0, .07, .07, .85); cyl(b, 0, .85, 0, .085, .03, .09); });
  make('hoops', (b) => { b.col = lin('#b7bcbe'); for (const s of [-1, 1]) b.box(s * .98, 0, 0, 1, 0, .07, 1.02, .07, 1); for (const [y, h] of [[.62, .34], [.32, .3]]) { let p: V3 | null = null; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1, q: V3 = [u * .98, y + (1 - u * u) * h, 0]; if (p) rod(b, p, q, .02, 5); p = q; } } });
  make('shelter', (b) => { b.col = lin('#4d5458'); for (const x of [-1.9, 1.9]) { b.box(x, 0, -.5, 1, 0, .1, 2.45, .1, 1); b.box(x, 0, .6, 1, 0, .1, 2.45, .1, 1); } b.box(0, 2.45, 0, 1, 0, 4.3, .12, 1.7, 1); b.col = lin('#8a5c38'); b.box(0, .44, -.25, 1, 0, 2.6, .07, .4, 1); b.col = lin('#d8dcdd'); b.box(0, .5, -.55, 1, 0, 3.7, 1.8, .03, 1); b.col = lin('#c8d9e4'); b.box(1.9, .5, .05, 0, 1, 1, 1.75, .1, 1); });
  make('stop', (b) => { b.col = lin('#9aa1a5'); cyl(b, 0, 0, 0, .04, .04, 2.8); b.col = lin('#f1c21b'); b.box(.28, 2.05, 0, 1, 0, .5, .72, .04, 1); b.col = lin('#1d1f22'); b.box(.28, 2.45, 0, 1, 0, .32, .2, .05, 1); });
  make('keep', (b) => { b.col = lin('#9aa1a5'); cyl(b, 0, 0, 0, .035, .035, 1.5); b.col = lin('#1c56b4'); b.add(new THREE.CylinderGeometry(.3, .3, .03, 24).rotateX(Math.PI / 2), M.makeTranslation(0, 1.55, .04)); b.col = lin('#ffffff'); const g = new THREE.BoxGeometry(.09, .32, .02); b.add(g, new THREE.Matrix4().makeTranslation(0, 1.55, .065).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 4 + Math.PI))); b.add(new THREE.BoxGeometry(.2, .08, .02), M.makeTranslation(.06, 1.44, .065)); b.add(new THREE.BoxGeometry(.08, .2, .02), M.makeTranslation(.12, 1.5, .065)); });
  make('nameSign', (b) => { b.col = lin('#8b9296'); cyl(b, 0, 0, 0, .035, .035, 2.75); });
  make('dud', (b) => { b.col = lin('#f3f4f2'); const t = new THREE.CylinderGeometry(.27, .27, 1.25, 16).rotateZ(Math.PI / 2); b.add(t, M.makeTranslation(0, 1.32, -.5)); b.col = lin('#8a9094'); for (const x of [-.5, .5]) { b.box(x, 0, -.5, 1, 0, .05, 1.1, .05, 1); b.box(x, 0, .75, 1, 0, .05, .3, .05, 1); } const p = new THREE.BoxGeometry(1.1, .07, 1.6), m = new THREE.Matrix4().makeTranslation(0, .72, .2).multiply(new THREE.Matrix4().makeRotationX(.62)); b.col = lin('#c3c7ca'); b.add(p, m); b.col = lin('#101b30'); b.add(new THREE.BoxGeometry(1, .08, 1.5), m); });
  make('planter', (b) => { b.col = lin('#cfc9bc'); cyl(b, 0, 0, 0, .34, .5, .8, 18); b.col = lin('#4c7a33'); const g = new THREE.SphereGeometry(.46, 12, 8); g.scale(1, .6, 1); b.add(g, M.makeTranslation(0, .84, 0)); });
  make('parasol', (b) => { b.col = lin('#d9d2c2'); cyl(b, 0, 0, 0, .03, .03, 2.5); b.col = lin('#efe5cd'); const g = new THREE.ConeGeometry(1.7, .55, 4, 1); g.rotateY(Math.PI / 4); b.add(g, M.makeTranslation(0, 2.55, 0)); b.col = lin('#6b4a30'); cyl(b, .6, .7, 0, .35, .35, .04, 16); cyl(b, .6, 0, 0, .03, .03, .7); for (const [x, z] of [[1.25, .1], [.1, .5]]) { b.box(x, .43, z, 1, 0, .42, .04, .42, 1); b.box(x + .2, .45, z, 1, 0, .04, .42, .42, 1); for (const q of [-.17, .17]) for (const s of [-.17, .17]) b.box(x + q, 0, z + s, 1, 0, .03, .43, .03, 1); } });
  make('pigeon', (b) => { b.col = lin('#6d737c'); const g = new THREE.SphereGeometry(.075, 8, 6); g.scale(1.7, 1, .95); b.add(g, M.makeTranslation(0, .13, 0)); b.col = lin('#3f4a52'); b.add(new THREE.SphereGeometry(.036, 7, 5), M.makeTranslation(.12, .22, 0)); b.box(-.15, .12, 0, 1, 0, .12, .02, .06, 1); b.col = lin('#b2584a'); b.box(0, 0, .02, 1, 0, .012, .07, .012, 1); b.box(0, 0, -.02, 1, 0, .012, .07, .012, 1); });
  return G;
}

// ------------------------------------------------------------------ people
/** A jointed figure: each limb carries its phase in uv so one shader walks the whole crowd. */
export function person(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, m: THREE.Matrix4, col: string, swing: number, pivot: number) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m); const n = g.attributes.position.count, c = lin(col), C = new Float32Array(n * 3), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { C.set(c, i * 3); U.set([swing, pivot], i * 2); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); parts.push(g); };
  const t = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  const torso = new THREE.CapsuleGeometry(.155, .34, 5, 12); torso.scale(.78, 1, 1.18); add(torso, t(0, 1.17, 0), '#ffffff', 0, 0);
  add(new THREE.SphereGeometry(.112, 14, 11).scale(1, 1.18, .92), t(.01, 1.62, 0), '#c98f6b', 0, 0); add(new THREE.SphereGeometry(.12, 14, 8, 0, 6.3, 0, 1.7).scale(1.03, 1.1, 1), t(-.012, 1.645, 0), '#2b1f18', 0, 0); add(new THREE.CylinderGeometry(.05, .06, .12, 9), t(0, 1.47, 0), '#c98f6b', 0, 0);
  for (const s of [1, -1]) { add(new THREE.CapsuleGeometry(.078, .66, 4, 9), t(0, .5, s * .088), '#2d3a52', s, .92); add(new THREE.BoxGeometry(.25, .075, .1), t(.05, .04, s * .088), '#e9e7e2', s, .92); add(new THREE.CapsuleGeometry(.048, .24, 4, 8), t(0, 1.25, s * .235), '#ffffff', -s, 1.4); add(new THREE.CapsuleGeometry(.037, .26, 4, 8), t(.03, .98, s * .245), '#c98f6b', -s, 1.4); }
  return mergeGeometries(parts)!;
}
export const personMat = (time: { value: number }) => { const m = std({ vertexColors: true, roughness: .85 }); m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  if (abs(uv.x) > .5) { float an = uv.x * sin(uT * 6.4 + float(gl_InstanceID) * 1.7) * .5, yy = transformed.y - uv.y; transformed.x += -yy * sin(an); transformed.y = uv.y + yy * cos(an); }`); }; return m; };
