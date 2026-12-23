// The two brick lanes off Bilu by Kikar Narkis, modelled by hand from street photographs (Mapillary, nadavs23):
// north, the shvil to Moshe Dayan 14-24; south, the white terraces of Bilu 47 and 49. Build-data leaves both to this file.
import * as THREE from 'three';
import { Batch, Batches, lin, type V3 } from './mesh';
import { hedge } from './ground';
import { flag } from './props';
import { hash } from './textures';
import type { Plant, Species } from './plants';

/** A lane's own axes: s metres in from Bilu's kerb, t metres to the right of its middle. */
export interface Axes { o: [number, number]; d: [number, number] }
export const NORTH: Axes = { o: [-743, 362.1], d: [.255, -.967] }, SOUTH: Axes = { o: [-744.2, 366], d: [-.255, .967] };
export const xz = ({ o, d }: Axes, s: number, t: number): [number, number] => [o[0] + d[0] * s - d[1] * t, o[1] + d[1] * s + d[0] * t];
export const st = ({ o, d }: Axes, x: number, z: number): [number, number] => [(x - o[0]) * d[0] + (z - o[1]) * d[1], -(x - o[0]) * d[1] + (z - o[1]) * d[0]];
export const inShvil = (x: number, z: number) => { const [s, t] = st(NORTH, x, z); return s > 2 && s < 66 && Math.abs(t) < 8; };
/** Where no car parks and no lamp stands: the mouths, and the lanes themselves. */
export const laneKeepOut = (x: number, z: number) => { const [s, t] = st(NORTH, x, z), [a, b] = st(SOUTH, x, z); return (s > 0 && s < 66 && Math.abs(t) < 6.2) || (a > 0 && a < 58 && Math.abs(b) < 7.6); };
/** Garden edges on Bilu that this file draws itself. */
export const laneCorner = (x: number, z: number) => { const [s, t] = st(NORTH, x, z), [a, b] = st(SOUTH, x, z); return (s > 0 && s < 12 && t > 3 && t < 26) || (a > 0 && a < 9 && Math.abs(b) < 21); };
export const laneBlocked = (x: number, z: number) => { const [s, t] = st(NORTH, x, z), [a, b] = st(SOUTH, x, z); return (s > 5.6 && s < 66 && Math.abs(t) > 3.35 && Math.abs(t) < 8.5) || (s > 62.6 && s < 66 && Math.abs(t) < 8) || (a > 7 && a < 54 && Math.abs(b) > 4.1 && Math.abs(b) < 19.4); };

const BROWN = '#4a2d1c', PALE = '#e9e4d8', PINK = '#d9b8a4', IRON = '#54565a';
export interface LaneCar { x: number; z: number; a: number; kind: number; col: number; y?: number }
export interface LaneOut { B: Batches; D: Batches; signs: THREE.Mesh[]; plants: Plant[]; cars: LaneCar[]; puts: { k: string; x: number; y: number; z: number; a: number; s?: number }[]; poles?: [number, number, number][] }

export const blank = (): LaneOut => ({ B: new Batches(), D: new Batches(), signs: [], plants: [], cars: [], puts: [] });
/** Building tools in a street's own axes: walls, hedges, fences, lamps, signs. Shared by every hand-made place. */
export const kitFor = ({ B, D, signs, plants, cars, puts }: LaneOut) => (A: Axes) => {
    const P = (s: number, y: number, t: number): V3 => { const [x, z] = xz(A, s, t); return [x, y, z]; }, [dx, dz] = A.d;
    const box = (b: Batch, s: number, y: number, t: number, ls: number, h: number, lt: number, tex = 2) => { const [x, z] = xz(A, s, t); b.box(x, y, z, dx, dz, ls, h, lt, tex); };
    const flat = (k: string, s0: number, s1: number, t0: number, t1: number, y: number, tex: number, tint: V3 = [1, 1, 1]) => { const b = B.get(k); b.col = tint; b.poly([[[s0, t0], [s1, t0], [s1, t1], [s0, t1]].flatMap(([s, t]) => xz(A, s, t).map((v) => v * 10))], y, tex); };
    /** A convex outline in (t, y), run from s0 to s1; every face is double sided. */
    const slab = (b: Batch, o: [number, number][], s0: number, s1: number, tex = 4) => { const n = o.length, two = (a: V3, c: V3, d: V3, e: V3, w: number, h: number) => { b.quad(a, c, d, e, 0, 0, w, h); b.quad(c, a, e, d, 0, 0, w, h); };
      for (let i = 0; i < n; i++) { const [t0, y0] = o[i], [t1, y1] = o[(i + 1) % n], L = Math.hypot(t1 - t0, y1 - y0); two(P(s0, y0, t0), P(s1, y0, t0), P(s1, y1, t1), P(s0, y1, t1), Math.abs(s1 - s0) / tex, L / tex); }
      for (const s of [s0, s1]) for (let i = 1; i + 1 < n; i += 2) { const q = o[Math.min(i + 2, n - 1)]; two(P(s, o[0][1], o[0][0]), P(s, o[i][1], o[i][0]), P(s, o[i + 1][1], o[i + 1][0]), P(s, q[1], q[0]), 1, 1); } };
    const hdg = (s0: number, s1: number, t: number, y: number, h: number, d: number) => { const [x, z] = xz(A, (s0 + s1) / 2, t); hedge(D.get('hedge'), x, y, z, dx, dz, s1 - s0, h, d); };
    /** Flower heads sprinkled over the top and the lane side of a hedge. */
    const bloom = (s0: number, s1: number, t: number, y: number, h: number, d: number, col: string[], n: number, r = .05) => { const b = D.get('flags'); for (let i = 0; i < n * 3; i++) { const a = hash(i, s0, 1), e = hash(i, s1, 2), top = hash(i, t, 3) < .55, s = s0 + a * (s1 - s0), side = t > 0 ? -1 : 1, T = top ? t + (e - .5) * d : t + side * (d / 2 + .06), Y = top ? y + h + .04 : y + h * (.2 + e * .8), q = r * (.35 + hash(i, 5) * .4); b.col = lin(col[i % col.length]); b.quad(P(s - q, Y - q * .5, T + side * q * .5), P(s + q, Y - q * .5, T + side * q * .5), P(s + q, Y + q * .8, T - side * q * .5), P(s - q, Y + q * .8, T - side * q * .5)); } };
    const pl = (k: Species, s: number, t: number, z: number, y = .1) => { const [x, w] = xz(A, s, t); plants.push({ k, x, y, z: w, s: z, r: hash(s, t, 9) }); };
    const put = (k: string, s: number, t: number, a = 0, y = .17, z = 1) => { const [x, w] = xz(A, s, t); puts.push({ k, x, y, z: w, a: a + Math.atan2(-dz, dx), s: z }); };
    const car = (s: number, t: number, turn: number, kind: number, col: number) => { const [x, z] = xz(A, s, t); cars.push({ x, z, a: Math.atan2(-dz, dx) + turn, kind, col, y: .18 }); };
    const rub = (s0: number, s1: number, t: number, h: number, w = .36) => { const b = D.get('rubble'); b.col = [1, .97, .9]; box(b, (s0 + s1) / 2, 0, t, s1 - s0, h + .17, w, 2.2); const c = D.get('stone'); c.col = [.8, .74, .64]; box(c, (s0 + s1) / 2, h + .17, t, s1 - s0, .045, w + .02, 2); };
    /** Upright slats; planks when they touch, pickets when they do not. */
    const upright = (s0: number, s1: number, t: number, y: number, h: number, col: string, w: number, gap: number, thick = .025, round = false) => { const m = D.get('metal'), c = lin(col); let i = 0; for (let s = s0 + w / 2; s < s1; s += w + gap, i++) { const v = .82 + hash(i, s0, 4) * .36; m.col = [c[0] * v, c[1] * v, c[2] * v]; box(m, s, y, t, w, h + (round ? 0 : (hash(i, 7) - .5) * .03), thick, 1); if (round) box(m, s, y + h, t, w * .6, .035, thick, 1); } };
    const across = (s0: number, s1: number, t: number, y: number, n: number, col: string, w = .11, gap = .04) => { const m = D.get('metal'); m.col = lin(col); for (let i = 0; i < n; i++) box(m, (s0 + s1) / 2, y + i * (w + gap), t, s1 - s0, w, .03, 1); const k = Math.max(1, Math.round((s1 - s0) / 1.8)); for (let i = 0; i <= k; i++) box(m, s0 + (s1 - s0) * i / k, y - .05, t, .06, n * (w + gap) + .05, .06, 1); };
    const tube = (b: Batch, pts: V3[], r: number) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 18, r, 7), new THREE.Matrix4());
    /** The lane's lamps: a post bent over like a crook, a white globe hanging from it. */
    const globe = (s: number, t: number, lean: number, h = 2.75, col = '#3b2a20') => { const m = D.get('metal'); m.col = lin(col); tube(m, [P(s, .1, t), P(s, h * .5, t), P(s, h - .1, t), P(s, h + .2, t + lean * .16), P(s, h + .2, t + lean * .44), P(s, h - .02, t + lean * .56)], .042); const g = D.get('flags'), M = new THREE.Matrix4().makeTranslation(...P(s, h - .27, t + lean * .56)); g.col = [1.05, 1.04, 1]; g.add(new THREE.SphereGeometry(.21, 18, 12), M); m.col = lin('#26282a'); m.add(new THREE.CylinderGeometry(.08, .12, .09, 12), new THREE.Matrix4().makeTranslation(...P(s, h - .05, t + lean * .56))); };
    /** A flat sign facing back down the lane towards Bilu (turn 0), or turned by `turn`. */
    const sign = (s: number, y: number, t: number, w: number, h: number, turn: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => { const c = document.createElement('canvas'), k = 256 / Math.max(w, h); c.width = Math.round(w * k); c.height = Math.round(h * k); draw(c.getContext('2d')!, c.width, c.height); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: .5, alphaTest: .5, side: THREE.DoubleSide })); m.position.set(...P(s, y, t)); m.rotation.y = Math.atan2(-dx, -dz) + turn; signs.push(m); };
    const pole = (s: number, t: number, h: number, r = .035, col = '#8b9296') => { const m = D.get('metal'); m.col = lin(col); m.add(new THREE.CylinderGeometry(r, r, h, 9), new THREE.Matrix4().makeTranslation(...P(s, h / 2, t))); };
    return { P, box, flat, slab, hdg, bloom, pl, put, car, rub, upright, across, tube, globe, sign, pole };
};
export function lanes(): LaneOut {
  const out = blank(), { B, D, signs, plants, cars, puts } = out, kit = kitFor(out);
  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number) => { g.font = `700 ${px}px Rubik, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const guide = (lines: string[]) => (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = '#e9efe9'; g.beginPath(); g.roundRect(0, 0, W, H, 22); g.fill(); g.fillStyle = '#1d5b47'; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 17); g.fill(); g.fillStyle = '#fff'; g.direction = 'rtl'; lines.forEach((l, i) => text(g, l, W / 2, H * (i + .75) / (lines.length + .5), Math.min(52, W * 1.55 / Math.max(3, l.length)))); };
  const plate = (n: string) => (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = '#1f4f9d'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; text(g, n, W / 2, H / 2 + 6, W * .62); };
  const metal = () => D.get('metal');

  // ================================================================ north: the shvil to Moshe Dayan 14-24
  {
    const { P, box, flat, slab, hdg, bloom, pl, put, car, rub, upright, across, tube, globe, sign, pole } = kit(NORTH), W = 3.7, E = 3.7;
    flat('grass', 5.6, 66, -19, 19, .13, 4, [.8, .82, .72]); flat('brick', 4.4, 63.4, -W, E, .186, 2.4);
    { const b = B.get('brick'); b.col = [1, 1, 1]; b.quad(P(2.7, .034, -W), P(2.7, .034, E), P(4.4, .186, E), P(4.4, .186, -W), 0, 0, 3.1, .7); }
    flat('sett', 4.5, 5.5, -W, E, .2, 1.6, [1.5, 1.5, 1.45]);
    // driveways and forecourts, grey pavers let into the brick
    const drive = (s0: number, s1: number, side: number, deep = 5.4) => { const a = side * 3.6, c = side * (3.7 + deep); flat('brick', s0, s1, Math.min(a, c), Math.max(a, c), .188, 2.4); flat('sett', s0 + .8, s1 - .8, Math.min(a, c), Math.max(a, c), .2, 1.6, [1.35, 1.35, 1.32]); };
    drive(9.2, 12.4, 1); drive(41.6, 45.6, 1, 4.5); drive(57.4, 63, 1, 7); drive(6.8, 11, -1, 4.4); drive(23, 28.4, -1); drive(38.4, 42.6, -1); drive(53.4, 62.8, -1, 6);
    // manholes
    for (const [s, t] of [[7, -.6], [14.5, .4], [23, -.5], [33, .5], [41, 0], [50, .2], [58, .1]]) { const m = metal(); m.col = lin('#7d6f66'); m.add(new THREE.CylinderGeometry(.34, .34, .012, 24), new THREE.Matrix4().makeTranslation(...P(s, .194, t))); m.col = lin('#5c5049'); m.add(new THREE.CylinderGeometry(.27, .27, .014, 24), new THREE.Matrix4().makeTranslation(...P(s, .195, t))); }

    // ---- east side, walking in from Bilu. The corner house: rubble and weathered grey boards, a rusty gate.
    rub(5.6, 9.2, E, .62); upright(5.6, 9.2, E, .8, 1.25, '#90979c', .15, .035, .04); { const m = metal(); m.col = lin('#6d4a38'); box(m, 8.7, 1.25, E - .06, .3, .42, .12, 1); box(m, 9.2, .1, E, .1, 2, .1, 1); }
    rub(12.4, 13.6, E, .7); rub(13.6, 13.8, E, 1.2);
    { const m = metal(); m.col = lin('#7a4a33'); box(m, 15.6, .3, E - .22, 3.5, 1.55, .035, 1); m.col = lin('#93604a'); for (const y of [.26, 1.02, 1.82]) box(m, 15.6, y, E - .25, 3.6, .07, .07, 1); for (let s = 13.85; s < 17.5; s += .58) box(m, s, .26, E - .25, .05, 1.6, .06, 1); m.col = lin('#8d9296'); box(m, 13.75, .1, E - .1, .1, 2.35, .1, 1); }
    { const f = D.get('flags'); const [x, y, z] = P(13.75, 2.9, E - .1); flag(f, x, y, z, 1.05, .72, 'il'); pole(13.75, E - .1, 3, .025); }
    upright(12.6, 15.2, 5.6, .2, 2.1, '#b98a57', .13, .012); { const m = metal(); m.col = lin('#cdb894'); box(m, 13.9, 2.3, 6.2, 2.9, .07, 1.5, 1); }          // the garden shed behind it
    { const m = metal(); m.col = lin('#b9beba'); box(m, 17.75, .15, E + .05, .5, 1.25, .34, 1); box(m, 18.35, .15, E + .05, .42, 1.05, .34, 1); m.col = lin('#d8dad6'); for (const s of [18.75, 20.05]) box(m, s, .15, E + .3, .06, 1.15, .85, 1); box(m, 19.4, .15, E + .72, 1.3, 1.15, .06, 1); }
    put('wheelie', 19.4, E + .28, -Math.PI / 2, .17, .72);
    // number 22: round-topped brown pickets on rubble, a plank gate, the timber carport; then number 20: grey louvred gates under a palm
    rub(20.1, 23, E, .62); upright(18.75, 23, E + .06, .84, .95, '#7d3d22', .1, .012, .03, true); pl('jacaranda', 20.6, 6.6, .5); pl('ficus', 18, 7.4, .48);
    { const m = metal(); upright(23.05, 23.95, E, .2, 1.85, '#40281b', .12, .006, .04, true); upright(24.1, 28.1, E, .2, 2.02, BROWN, .14, .006, .045); m.col = lin('#5d3522'); for (const s of [24.02, 28.2]) box(m, s, .1, E, .13, 2.6, .13, 1); for (const s of [23, 28.2]) box(m, s, .1, 8, .13, 2.5, .13, 1); box(m, 25.6, 2.3, E, 5.3, .2, .08, 1); m.col = lin('#4a3224'); slab(m, [[E - .35, 2.62], [E - .35, 2.68], [8.4, 2.9], [8.4, 2.84]], 22.9, 28.4, 1); m.col = lin('#d8d2c4'); slab(m, [[E - .42, 2.69], [E - .42, 2.715], [8.4, 2.93], [8.4, 2.91]], 22.8, 28.5, 1); }
    sign(24.02, 2.3, E - .09, .2, .2, -Math.PI / 2, plate('22'));
    across(28.35, 33.4, E, .24, 13, IRON); { const m = metal(); m.col = lin(IRON); box(m, 30.9, 2.42, E + .5, 5.2, .1, 1.3, 1); for (const s of [28.4, 30.9, 33.4]) box(m, s, 2.1, E, .07, .34, .07, 1); }
    rub(33.5, 37.2, E, .72); upright(33.5, 37.2, E + .04, .9, 1.05, '#6a4a3a', .045, .008, .03); pl('date', 34, 6.2, .5); pl('cycad', 32, 6.4, .55);
    { const c = D.get('stone'); c.col = [.86, .85, .8]; for (const s of [37.3, 38.3, 39.3]) box(c, s, 0, E + .3, .1, 1.3, .9, 2); put('wheelie', 37.8, E + .25, -Math.PI / 2, .17, .68); put('wheelie', 38.8, E + .25, -Math.PI / 2, .17, .68); }
    rub(39.4, 41.6, E, .85); hdg(39.4, 41.5, E + .5, .9, 1.7, 1.5); bloom(39.4, 41.5, E + .5, .9, 1.7, 1.5, ['#d3572c', '#e07a35', '#b8402a'], 90, .06); pl('citrus', 40.4, E + 1.4, 1);
    // 16 and 14, the last pair: rubble with pale louvres, a gate, citrus over the wall
    rub(45.6, 51, E, .62); across(45.6, 51, E, .86, 9, '#cfcac0', .1, .03); across(51.1, 53.4, E, .26, 13, '#bcb7ad', .1, .03); rub(53.5, 57.4, E, .62); across(53.5, 57.4, E, .86, 9, '#cfcac0', .1, .03); { const c = D.get('stone'); c.col = [.9, .87, .79]; for (const s of [51.05, 53.45]) box(c, s, 0, E, .28, 2, .4, 2); }
    pl('citrus', 47.4, E + 1.5, 1.25); pl('citrus', 49.8, E + 1.7, 1.35); pl('citrus', 55.4, E + 1.6, 1.2);

    // ---- west side: louvred boards on rubble, a mesh gate, then hedges all the way in
    rub(5.6, 6.6, -W, .75); across(5.6, 6.6, -W, 1, 6, '#8a5a34', .13, .035); { const m = metal(); m.col = lin('#7c7e7c'); for (const y of [.25, .8, 1.35]) box(m, 8.8, y, -W, 4.2, .06, .05, 1); for (let s = 6.8; s < 10.9; s += .15) box(m, s, .28, -W, .02, 1.1, .02, 1); for (const s of [6.75, 8.8, 10.9]) box(m, s, .15, -W, .07, 1.3, .07, 1); }
    rub(11, 17.6, -W, .62); hdg(11, 17.6, -W - .5, .7, 1.75, 1.5); bloom(11, 17.6, -W - .5, .7, 1.75, 1.5, ['#d9c13a', '#e4d36a'], 60, .045); globe(9.4, -W - .6, 1);
    rub(17.6, 23, -W, .66); hdg(17.7, 22.9, -W - .1, .75, .42, .75); rub(22.8, 23, -W - 1.6, .66, 3.2); pl('cycad', 19.2, -5.6, .72); pl('cycad', 21.4, -5.9, .62); pl('queen', 18.4, -6.7, .82); pl('queen', 22.2, -7, .9); globe(22.4, -W - .9, 1, 2.9, '#a9acab');
    car(25.7, -6.3, 0, 2, 5);
    rub(28.4, 34.4, -W, .8); rub(28.4, 28.7, -W - 1.7, .8, 3.4); hdg(28.5, 37.9, -W - .35, .82, .42, 1.1); bloom(28.5, 38, -W - .35, .82, .42, 1.1, ['#b98ad0', '#c79bdc', '#a873c4', '#d6b4e6'], 420, .045); rub(36.9, 38.2, -W, .8); { const c = D.get('stone'); c.col = [.8, .78, .72]; for (const s of [34.5, 35.65, 36.8]) box(c, s, 0, -W - .3, .12, 1, .8, 2); put('wheelie', 35.1, -W - .25, Math.PI / 2, .17, .66); put('wheelie', 36.2, -W - .25, Math.PI / 2, .17, .66); }
    pl('cycad', 30.6, -5.8, .8); pl('reed', 29.6, -5.3, 1, .3); pl('cypress', 36.6, -6.9, .5); pl('cypress', 34, -7.2, .42); globe(30.4, -W - .8, 1, 2.9, '#23262a');
    rub(42.6, 50, -W, .72); rub(42.6, 42.9, -W - 1.6, .72, 3.2); hdg(43, 50, -6.3, .2, 1.5, 1); pl('citrus', 45.4, -5.6, 1.25); pl('citrus', 48.6, -5.7, 1.3); globe(44.2, -W - .7, 1, 2.8, '#23262a'); globe(51, -W - .7, 1, 2.8, '#23262a');
    { const b = D.get('metal'); for (const [s, r, c] of [[43.7, .3, '#b87a55'], [44.8, .24, '#c08c69'], [46.6, .2, '#a86a49']] as [number, number, string][]) { b.col = lin(c); b.add(new THREE.CylinderGeometry(r, r * .7, r * 1.2, 14), new THREE.Matrix4().makeTranslation(...P(s, .92 + r * .6, -W - .45))); pl('reed', s, -W - .45, .34, .92 + r * 1.1); } }
    { const c = D.get('stone'); c.col = [.86, .82, .74]; for (const s of [50.1, 51.2]) box(c, s, 0, -W - .3, .12, 1.25, .8, 2); put('wheelie', 50.65, -W - .2, Math.PI / 2, .17, .66); } rub(51.3, 53.4, -W, .75); pl('citrus', 52.2, -4.6, .95); hdg(51.3, 53.3, -W - .1, .9, .4, .7);
    // number 14's carport: a tiled lean-to over white stone
    { const w = D.get('stone'); w.col = [.95, .93, .86]; box(w, 62.9, .1, -6.1, .25, 2.75, 5, 3); box(w, 58, .1, -9.2, 9.6, 2.75, .25, 3); const m = metal(); m.col = lin(BROWN); for (const s of [53.6, 58]) box(m, s, .1, -W - .2, .15, 2.55, .15, 1); box(m, 58, 2.6, -W - .2, 9.6, .22, .14, 1); const r = B.get('tiles'); r.col = [1, .95, .9]; slab(r, [[-W + .25, 2.7], [-W + .25, 2.78], [-9.4, 3.8], [-9.4, 3.72]], 53.3, 62.8, 2.4); const f = D.get('flags'); f.col = lin('#d9d6d0'); for (let i = 0; i < 9; i++) box(f, 62.55 - (i % 2) * .06, .4, -W - .15 - i * .1, .03, 2.2, .1, 1); }

    // ---- the dead end: a white wall and pickets, blue plumbago tumbling over, the bins in a row
    { const c = D.get('stone'); c.col = [.95, .93, .87]; box(c, 63.7, 0, -2.6, .3, 2.35, 2.4, 2.6); const w = D.get('stucco'); w.col = [.96, .96, .93]; box(w, 63.7, 0, 4.3, .22, .85, 11.4, 4); const m = metal(); m.col = [.9, .91, .92]; for (let t = -1.2; t < 10; t += .155) box(m, 63.7, .85, t, .03, 1.3, .12, 1); for (const y of [1.05, 1.85]) box(m, 63.73, y, 4.3, .03, .08, 11.4, 1);
      m.col = lin('#eceee9'); box(m, 63.4, .2, -2.6, .3, 1.75, 1.25, 1); m.col = lin('#c9ccc6'); box(m, 63.23, .32, -2.6, .02, .4, 1.1, 1); m.col = lin('#c43a2c'); box(m, 63.23, 1.55, -2.6, .02, .2, .55, 1); m.col = lin('#e4e6e1'); box(m, 63.35, .18, 1.15, .35, 1.5, .62, 1);
      const [x, z] = xz(NORTH, 63.5, -.45); hedge(D.get('hedge'), x, 1.05, z, -NORTH.d[1], NORTH.d[0], 2.9, 1.65, 1.2); const f = D.get('flags'); for (let i = 0; i < 620; i++) { const q = .014 + hash(i, 4) * .018, t = -1.9 + hash(i, 1) * 2.9, y = 1.05 + hash(i, 2) * 1.72, s = 62.82 - hash(i, 3) * .1; f.col = lin(['#8fa9e6', '#a9bdf0', '#7c96dc'][i % 3]); f.quad(P(s, y - q, t - q), P(s, y - q, t + q), P(s, y + q, t + q), P(s, y + q, t - q)); } }
    for (const t of [-1.45, -.25, 2.35]) put('wheelie', 63.1, t, Math.PI, .18, .74);
    for (const [k, s, t, z] of [['ficus', 69, -6, 1.05], ['tipuana', 70, 1, 1.05], ['ficus', 68.5, 7, 1], ['tipuana', 71, 13, .9]] as [Species, number, number, number][]) pl(k, s, t, z);
    car(43.6, 7, Math.PI / 2, 1, 0); car(60.6, 7.2, Math.PI / 2, 2, 1); car(40.6, -7.2, -Math.PI / 2, 0, 3);
    globe(9.6, E + .5, -1); globe(23.2, E + .3, -1); globe(34.2, E + .5, -1); globe(45.4, E + .6, -1, 2.75, '#23262a');

    // ---- the mouth on Bilu
    pole(4.6, 4.3, 2.6); sign(4.54, 2.25, 4.3, .56, .86, 0, guide(['משה דיין', '←', '14-24'])); { const m = metal(); m.col = lin('#c9c4b6'); box(m, 5, .17, 5.4, .8, 1.15, .45, 1); m.col = lin('#d9a520'); box(m, 4.55, 1.45, 4.3, .02, .3, .3, 1); }
    pole(4.6, -4.3, 2.9); sign(4.54, 2.62, -4.3, .6, .6, 0, (g, W2) => { g.fillStyle = '#c4202b'; g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 / 2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(W2 * .16, W2 * .4, W2 * .68, W2 * .2); });
    sign(4.54, 1.98, -4.3, .56, .56, 0, (g, W2) => { g.fillStyle = '#c4202b'; g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 / 2, 0, 7); g.fill(); g.fillStyle = '#1f4f9d'; g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 * .38, 0, 7); g.fill(); g.strokeStyle = '#c4202b'; g.lineWidth = W2 * .1; g.beginPath(); g.moveTo(W2 * .2, W2 * .2); g.lineTo(W2 * .8, W2 * .8); g.stroke(); });
    pl('jacaranda', 4, 7.6, .84); pl('citrus', 7, 6.2, 1.25); pl('citrus', 7.6, 9, 1.2); pl('cypress', 23.6, 9.6, .8);
    const CORNER = [[...xz(NORTH, 5.6, E), ...xz(NORTH, 5.9, 17)], [...xz(NORTH, 5.9, 17), ...xz(NORTH, 9.5, 21.5)]];
    // the corner garden's boards carry on along Bilu to the roundabout
    for (const [x0, z0, x1, z1] of CORNER) { const L = Math.hypot(x1 - x0, z1 - z0), ax = (x1 - x0) / L, az = (z1 - z0) / L, r = D.get('rubble'), m = metal(); r.col = [1, .97, .9]; r.box((x0 + x1) / 2, 0, (z0 + z1) / 2, ax, az, L, .8, .36, 2.2); for (let s = .1; s < L; s += .185) { const v = .3 + hash(s, x0) * .1; m.col = [v, v * 1.05, v * 1.1]; m.box(x0 + ax * s, .8, z0 + az * s, ax, az, .15, 1.2, .04, 1); } }
  }

  // ================================================================ south: the terraces of Bilu 47 and 49
  {
    const { P, box, flat, slab, hdg, bloom, pl, car, rub, upright, sign, pole } = kit(SOUTH), W = 4.4;
    flat('grass', 5.6, 58, -22, 22, .12, 4, [.8, .82, .72]); flat('brick', 4.4, 56, -7.6, 7.6, .186, 2.4, [.86, .84, .86]); { const b = B.get('brick'); b.col = [.86, .84, .86]; b.quad(P(2.7, .034, -W), P(2.7, .034, W), P(4.4, .186, W), P(4.4, .186, -W), 0, 0, 3.6, .7); }
    const white = D.get('stucco'), roof = B.get('tiles'), U = 6.8;
    for (const q of [-1, 1]) {
      const T = (t: number) => q * t;
      for (let i = 0; i < 6; i++) { const s0 = 12 + i * U, s1 = s0 + U; const m = metal();
        white.col = [.95, .95, .93]; slab(white, [[T(7.7), .1], [T(7.7), 7.9], [T(19), 5.9], [T(19), .1]], s0 + .02, s1 - .02); roof.col = [.95, .9, .86]; slab(roof, [[T(7.5), 7.96], [T(7.5), 8.06], [T(19.3), 5.97], [T(19.3), 5.87]], s0, s1, 2.4);
        // the tall fin at the head of each house, with a window cut clean through it
        for (const o of [[[5.9, 2.7], [5.9, 8.6], [6.3, 8.48], [6.3, 2.7]], [[7.2, 2.7], [7.2, 8.2], [7.8, 8.02], [7.8, 2.7]], [[6.3, 2.7], [6.3, 6.1], [7.2, 6.1], [7.2, 2.7]], [[6.3, 7.7], [6.3, 8.48], [7.2, 8.2], [7.2, 7.7]]] as [number, number][][]) slab(white, o.map(([t, y]) => [T(t), y] as [number, number]), s0, s0 + .34);
        slab(white, ([[6.7, 2.9], [6.7, 7.6], [7.8, 7.9], [7.8, 2.9]] as [number, number][]).map(([t, y]) => [T(t), y] as [number, number]), s0 + 3.7, s1);
        const g = D.get('winDark'); g.col = [1, 1, 1]; box(g, s0 + 5.2, 4.3, T(6.68), 1.1, 1.15, .04, 1); box(g, s0 + 2, 4.1, T(7.68), 1, 1.5, .04, 1); box(g, s0 + 2.2, .3, T(7.68), 1, 2.1, .04, 1); m.col = lin('#e8e6df'); box(m, s0 + 5.2, 4.22, T(6.66), 1.25, .06, .1, 1);
        // the carport: a brown slatted plane tipped towards the lane, its pink frame folding back under it
        white.col = lin(PINK); const Q = (a: [number, number][]) => a.map(([t, y]) => [T(t), y] as [number, number]);
        for (const s of [s0 + .4, s0 + 5.8]) { slab(white, Q([[7.8, 4.5], [7.8, 4.1], [4.3, 2.3], [4.1, 2.75]]), s, s + .3); slab(white, Q([[4.1, 2.75], [4.55, 2.6], [6.3, .1], [5.8, .1]]), s, s + .3); }
        slab(white, Q([[4.1, 2.75], [4.3, 2.3], [5, 1.55], [4.75, 1.6]]), s0 + .4, s0 + 6.1); m.col = lin('#5b4136'); for (let k = 0; k < 11; k++) { const f = k / 11, t = 4.5 + f * 3.2, y = 2.62 + f * 1.68; box(m, s0 + 3.25, y, T(t), 5.1, .16, .05, 1); }
        if (hash(i, q, 3) < .75) car(s0 + 3.1, T(6.2), Math.PI / 2 * q, Math.floor(hash(i, q, 5) * 3), Math.floor(hash(i, q, 6) * 9)); if (i % 2) hdg(s0 + 6.2, s0 + 7, T(5.4), .1, 1.4, 1.2); }
      white.col = lin(PINK); slab(white, ([[8.6, 3.1], [4.2, 1.5], [5.2, .1], [8.6, .1]] as [number, number][]).map(([t, y]) => [T(t), y] as [number, number]), 11.5, 11.85);
      const m = metal(), g = D.get('winDark'); m.col = lin('#dfe1da'); box(g, 11.97, 4.2, T(12.5), .04, 1.2, 1.1, 1); box(m, 11.95, 4.1, T(12.5), .1, .07, 1.3, 1); m.col = lin('#23282b'); box(m, 11.94, 3.55, T(14.8), .04, .28, .4, 1);
    }
    // west corner: a wall of orange trumpet vine. East corner: rubble, white pickets, lantana.
    hdg(5.6, 10.8, 8.2, .1, 2.35, 3); bloom(5.6, 10.8, 8.2, .1, 2.35, 3, ['#e2711f', '#d95a1c', '#f08c2e'], 420, .07); { const [x, z] = xz(SOUTH, 6.2, 15); hedge(D.get('hedge'), x, .1, z, -SOUTH.d[1], SOUTH.d[0], 11, 2.3, 1.4); const f = D.get('flags'); for (let i = 0; i < 1300; i++) { const t = 6.8 + hash(i, 1) * 13.6, y = .5 + hash(i, 2) * 2, r = .02 + hash(i, 3) * .025; f.col = lin(['#e2711f', '#d95a1c', '#f08c2e'][i % 3]); f.quad(P(5.42, y - r, t - r), P(5.42, y - r, t + r), P(5.42, y + r, t + r), P(5.42, y + r, t - r)); } }
    rub(5.6, 9.5, -5.2, .75); { const r = D.get('rubble'); r.col = [1, .97, .9]; box(r, 5.6, 0, -10, .36, .9, 9.8, 2.2); const m = metal(); m.col = [.88, .88, .86]; for (let t = -5.3; t > -8.6; t -= .17) box(m, 5.6, .9, t, .03, .95, .11, 1); } hdg(6, 10.6, -7.4, .1, 1.5, 3.2); bloom(6, 10.6, -7.4, .1, 1.5, 3.2, ['#e28a2c', '#d9573a', '#e9c04a'], 160, .05); upright(5.6, 9.4, -5.2, .92, .9, '#ecebe6', .1, .07); pl('ficus', 6.5, -11.5, .85);
    // the barrier
    { const m = metal(); m.col = lin('#3b4146'); box(m, 6.6, .17, 3.9, .36, 1.15, .36, 1); m.col = lin('#e3e5e4'); box(m, 6.6, 1.32, 3.9, .42, .1, .42, 1); box(m, 6.6, 1.05, -.2, .07, .1, 8, 1); m.col = lin('#c4202b'); m.add(new THREE.CylinderGeometry(.27, .27, .03, 8).rotateZ(Math.PI / 2).rotateY(Math.atan2(-SOUTH.d[1], SOUTH.d[0])), new THREE.Matrix4().makeTranslation(...P(6.52, 1.1, -1.8))); m.col = lin('#f4f4f2'); m.add(new THREE.BoxGeometry(.035, .1, .34).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-SOUTH.d[1], SOUTH.d[0]))), new THREE.Matrix4().makeTranslation(...P(6.51, 1.05, -1.8))); }
    pole(4.7, -5.4, 2.6); sign(4.64, 2.25, -5.4, .5, .8, 0, guide(['ביל"ו', '47 49', '→'])); pl('cypress', 57, -4, .8); pl('cypress', 57, 0, .85); pl('cypress', 57, 4, .75); pl('ficus', 60, 1, 1);
  }

  // ================================================================ Kikar Narkis and its arms
  {
    const m = metal(), kb = D.get('stone');
    // splitter islands: a sliver of pavers with a yellow-banded post and a keep-right disc facing the traffic coming in
    for (const [x, z, ax, az] of [[-728.6, 369, .949, .315], [-704.8, 358.6, -.247, .969], [-692.2, 377.2, -.967, -.253], [-714.2, 395, .27, -.963]]) {
      const Q = (u: number, v: number) => [(x + ax * u - az * v) * 10, (z + az * u + ax * v) * 10], ring = [[-3.4, -.12], [2.6, -.62], [2.6, .62], [-3.4, .12]].flatMap(([u, v]) => Q(u, v)); kb.col = [.92, .86, .6]; for (let i = 0; i < 4; i++) { const a = ring.slice(i * 2, i * 2 + 2), b = i < 3 ? ring.slice(i * 2 + 2, i * 2 + 4) : ring.slice(0, 2); kb.quad([a[0] / 10, 0, a[1] / 10], [b[0] / 10, 0, b[1] / 10], [b[0] / 10, .15, b[1] / 10], [a[0] / 10, .15, a[1] / 10]); kb.quad([b[0] / 10, 0, b[1] / 10], [a[0] / 10, 0, a[1] / 10], [a[0] / 10, .15, a[1] / 10], [b[0] / 10, .15, b[1] / 10]); } kb.poly([ring], .15, 2);
      const sx = x - ax * 2.2, sz = z - az * 2.2; for (let i = 0; i < 4; i++) { m.col = lin(i % 2 ? '#e8b51d' : '#1c1d1f'); m.add(new THREE.CylinderGeometry(.075, .075, .18, 10), new THREE.Matrix4().makeTranslation(sx, .24 + i * .18, sz)); }
      puts.push({ k: 'keep', x: sx, y: -.25, z: sz, a: Math.atan2(-ax, -az) }); const p = D.get('paint'); p.col = [1, 1, 1];
      for (const v of [-1, 1]) { const a = Q(-3.6, v * .3), b = Q(-9.5, v * .04), w = .11, c = (r: number[], o: number): V3 => [r[0] / 10 - az * o, .044, r[1] / 10 + ax * o]; p.quad(c(b, w / 2), c(a, w / 2), c(a, -w / 2), c(b, -w / 2)); }
    }
    // the power pole on the corner: a dark bundle of cables up the lattice, transformer cans, crossarms and their insulators
    { const x = -722.6, z = 367.4, ax = .95, az = .3; m.col = lin('#2f3133'); m.box(x, .15, z, ax, az, .34, 7.6, .3, 1); m.col = lin('#8f9694'); for (const [o, y] of [[-.55, 6.1], [.55, 5.7]]) m.add(new THREE.CylinderGeometry(.26, .26, 1, 14), new THREE.Matrix4().makeTranslation(x + ax * o, y, z + az * o)); m.col = lin('#a8aca8'); for (const [y, w] of [[8.2, 2.6], [9.3, 2.2], [10.4, 1.6]]) { m.box(x, y, z, ax, az, w, .12, .14, 1); m.col = lin('#5b3a2c'); for (const q of [-.45, -.2, .2, .45]) m.add(new THREE.CylinderGeometry(.05, .07, .3, 8), new THREE.Matrix4().makeTranslation(x + ax * q * w, y + .26, z + az * q * w)); m.col = lin('#a8aca8'); } for (const [o, w] of [[-.62, .05], [.62, .05]]) m.box(x + ax * o * 1.7, 7, z + az * o * 1.7, ax, az, w, 2.4, .05, 1); for (let y = 7; y < 9.4; y += .3) m.box(x, y, z + .1, ax, az, 2.1, .018, .018, 1); }
    // give-way triangles where each arm meets the circle
    for (const [x, z, ax, az] of [[-728.2, 375, .949, .315], [-711, 356.6, -.247, .969], [-691, 371.2, -.967, -.253], [-707.6, 398, .27, -.963]]) { m.col = lin('#8b9296'); m.add(new THREE.CylinderGeometry(.035, .035, 2.5, 8), new THREE.Matrix4().makeTranslation(x, 1.25, z)); for (const [r, c, o] of [[.46, '#c4202b', 0], [.3, '#f6f6f4', .012]] as [number, string, number][]) { const g = new THREE.CylinderGeometry(r, r, .02, 3).rotateX(Math.PI / 2).rotateZ(Math.PI); m.col = lin(c); m.add(g, new THREE.Matrix4().makeRotationY(Math.atan2(-ax, -az)).setPosition(x - ax * (.04 + o), 2.4, z - az * (.04 + o))); } }
    plants.push({ k: 'cypress', x: -684, y: .1, z: 370.6, s: 1.05, r: .3 });
  }
  out.poles = [[-722.6, 367.4, 1.25]];      // the lattice pole with the transformer on the corner of Moshe Dayan
  return out;
}
