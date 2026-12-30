// HaGdud HaIvri, both sides, from where klr.ts leaves off by Ahuza up to its far end past HaHayil (22 and 24).
// Read off street photographs on Mapillary: trigSkarim's 360-degree ones of March 2025 and nadavs23's of June and December 2026, by when the
// new blocks on the east side were finished. Where the buildings stand is the map's; what they look like is the photographs'.
// Plates read: 8, 14, 16. 22 is worked out, not read: the new blocks come in pairs, one on the street and one behind (the building permits pair 16
// with 18 and 20 with 22), and 24 is the white tower after them. The plate on the corner of HaHayil is there, but no photograph shows its number.
import * as THREE from 'three';
import { lin, type V3 } from './mesh';
import { CARCOL } from './props';
import { hash } from './textures';
import { streetFor, crossing, disc, type Draw } from './herzl';
import { blank, st, type Axes, type LaneOut } from './lane';
import { buildFor } from './harsinai';
import type { Species } from './plants';

const axis = (a: [number, number], b: [number, number]): Axes => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { o: a, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; };
/** s metres up the street, t metres east of its middle. LOW runs from Ahuza to HaNotrim, UP from HaNotrim on (HaHayil crosses at 200.7). */
export const LOW: Axes = axis([-504.3, 93.2], [-476.5, -25.1]), UP: Axes = axis([-476.5, -25.1], [-425.1, -219.1]);
const LL = 121.5, K = 3.2, T = 6.3;
type Rect = [number, number, number, number];
/** What stands here: s0, s1, t0, t1. */
const HOUSES_LOW: Rect[] = [[7, 33, -32, -12], [28, 54, -58, -32], [65, 89, -39, -11.5], [84, 112, -57, -32], [82, 106, 10, 35], [64, 87, 32, 56]];
const HOUSES_UP: Rect[] = [[12, 36, 11, 36], [29, 53, 31, 56], [100, 125, 12, 36], [84, 108, 34, 57], [142, 164, 14, 36], [161, 188, 26, 52], [214, 238, 14, 38], [234, 261, 30, 54], [277, 300, 5.6, 31], [293, 319, 25, 51],
  [79, 102, -39, -23], [54, 72, -56, -28], [110.5, 133, -55, -12], [162, 189, -43, -12]];
const GONE = [[-531.2, 55.2], [-518.2, .2], [-453.1, 18.4], [-373, -305.4], [-383, -245.1], [-458.4, -201.5], [-416.6, -117.1], [-403.3, -175], [-500.7, -96.8], [-476.1, -150.9], [-436, -48], [-482, -85.7], [-503.2, -61.2], [-499.8, -41.5], [-483.4, -120.8]];
/** Outlines on the map that are drawn here by hand, or that were never buildings: it takes the canopies over the sports court for one. */
export const gdudGone = (r: number[]) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } x /= r.length * 5; z /= r.length * 5; return x < -360 && x > -540 && z < 70 && z > -320 && GONE.some(([a, b]) => Math.hypot(x - a, z - b) < 1.5); };
const far = (x: number, z: number) => x < -575 || x > -335 || z < -345 || z > 95;
const inn = (R: Rect[], s: number, t: number, m = 0) => R.some(([a, b, c, d]) => s > a - m && s < b + m && t > c - m && t < d + m);
export const gdudKeepOut = (x: number, z: number) => { if (far(x, z)) return false; const [s, t] = st(LOW, x, z), [u, v] = st(UP, x, z);
  return (s > 9 && s < LL && t < 0 && t > -11.5) || (s > 61 && s < LL && t >= 0 && t < 10) || inn(HOUSES_LOW, s, t, 1) || (u > -2 && u < 262 && Math.abs(v) < 11.5 && Math.abs(u - 200.7) > 5) || (u > 4 && u < 136 && v < 0 && v > -58) || (u > 54 && u < 192 && v > 0 && v < 58) || (u > 205 && u < 322 && v > 0 && v < 56) || inn(HOUSES_UP, u, v, 1); };
/** Runs of wall, fence and hedge a walker cannot pass: s0, s1, t. */
const RUNS_LOW: Rect[] = [[11, 50, -6.9, -6.1], [64, 114, -6.9, -6.1], [69.5, 118, 6.1, 6.9]];
const RUNS_UP: Rect[] = [[6, 137, -7, -6.1], [148, 151.5, -7, -6.1], [160, 190, -7, -6.1], [5, 15.6, 6.1, 6.9], [18, 38.6, 6.1, 6.9], [41.6, 55, 6.1, 6.9], [56, 73, 6.1, 6.6], [79, 105.8, 6.1, 7.2], [108.2, 141, 6.1, 7.2], [143.4, 188, 6.1, 7.2], [211, 248, -6.2, -5.2], [213, 237, 8, 8.8]];
export const gdudBlocked = (x: number, z: number) => { if (far(x, z)) return false; const [s, t] = st(LOW, x, z), [u, v] = st(UP, x, z); return (u < 0 && (inn(HOUSES_LOW, s, t) || inn(RUNS_LOW, s, t))) || (u > 0 && (inn(HOUSES_UP, u, v) || inn(RUNS_UP, u, v))); };

/** The last stretch, past HaHayil, which the map leaves nameless. */
export const gdudEnd = (x: number, z: number) => { if (far(x, z)) return false; const [s, t] = st(UP, x, z); return s > 206 && s < 300 && t > -15 && t < 52; };

const STONE = '#ece4d3', DARK = '#85888d', WOOD = '#b97844', GREEN = '#1f5a40', WALL = '#ebdfc6';
const PARK: Draw = (g, W) => { g.fillStyle = '#1c56b4'; g.fillRect(0, 0, W, W); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${W * .8}px Rubik, Arial`; g.fillText('♿', W / 2, W * .54); };
const plateOf = (n: string, bg = '#1f7a55', fg = '#ffffff'): Draw => (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = W * .03; g.strokeRect(W * .06, H * .05, W * .88, H * .9); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${H * .58}px Rubik, Arial`; g.fillText(n, W / 2, H * .53); };
const nameOf = (he: string, en: string): Draw => (g, W, H) => { g.fillStyle = '#f6f6f1'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2f7d4c'; g.lineWidth = H * .05; g.strokeRect(H * .05, H * .05, W - H * .1, H * .9); g.fillStyle = '#1d5c38'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = `700 ${H * .4}px Rubik, Arial`; g.fillText(he, W / 2, H * .38, W * .86); g.direction = 'ltr'; g.font = `600 ${H * .2}px Rubik, Arial`; g.fillText(en, W / 2, H * .75, W * .8); };

export function gdud(): LaneOut {
  const out = blank(), { B, D } = out, street = streetFor(out), S = Math.PI, metal = () => D.get('metal'), BRICK: V3 = [.8, .68, .64];
  const A = street(LOW, K), U = street(UP, K);
  type Face = 'n' | 's' | 'e' | 'w';

  /** Building tools for one stretch. Down a street's right side a front is face n; on its left side, face s. */
  const make = (E: typeof A) => {
    const { on } = buildFor(out, E), { box } = E;
    const mass = (tex: string, col: string | V3, [s0, s1, t0, t1]: Rect, y0: number, y1: number) => { const b = B.get(tex); b.col = typeof col === 'string' ? lin(col) : col; box(b, (s0 + s1) / 2, y0, (t0 + t1) / 2, s1 - s0, y1 - y0, t1 - t0, 4); };
    interface Look { col: string; frame: string; dark: string; fh: number; slab: string; glass: boolean }
    // Windows and rails lie in B, which casts no shadow: that keeps the shadow pass light.
    /** One face, floor by floor, a letter to each bay: w window · h window in a dark band · g dark strip with a window · b balcony · f balcony in a deep frame · s small window · . blank wall */
    const face = (f: Face, R: Rect, bays: string, y0: number, n: number, L: Look) => {
      const along = f === 'n' || f === 's', a0 = along ? R[0] : R[2], a1 = along ? R[1] : R[3], at = f === 'n' ? R[2] : f === 's' ? R[3] : f === 'w' ? R[0] : R[1], bw = (a1 - a0) / bays.length, g = B.get('winDark'), m = B.get('metal'), w = D.get('stucco'), st0 = B.get('stone'), H = n * L.fh;
      const pane = (c: number, y: number, ww: number, h: number, off = 0) => { if (!L.glass) { m.col = lin(L.frame); on(m, f, at, c, y - .05, ww + .14, h + .1, .04, off); } g.col = [1, 1.05, 1.1]; on(g, f, at, c, y, ww, h, .05, off); const v = hash(c * 3.1 + at, y, 4); if (v < .5) { m.col = lin(L.glass ? '#8f9294' : '#d8d5ca'); on(m, f, at, c, y + h * (v < .2 ? .1 : .55), ww, h * (v < .2 ? .9 : .45), .065, off); } };
      [...bays].forEach((k, i) => { const c = a0 + (i + .5) * bw;
        if (k === 'g') { st0.col = lin(L.dark); on(st0, f, at, c, y0, bw * .96, H, .06); }
        for (let q = 0; q < n; q++) { const y = y0 + q * L.fh;
          if (k === 'w') pane(c, y + 1, Math.min(1.7, bw * .5), 1.35); else if (k === 's') pane(c, y + 1.35, .7, .9);
          else if (k === 'g') pane(c, y + .95, Math.min(1.5, bw * .5), 1.4, .06);
          else if (k === 'h') { st0.col = lin(L.dark); on(st0, f, at, c, y + .95, bw, 1.35, .05); pane(c, y + .98, Math.min(1.7, bw * .45), 1.3, .05); }
          else if (k === 'b' || k === 'f') {
            const d = k === 'f' ? 1.9 : 1.7, W = bw * (k === 'f' ? 1 : .94); g.col = [.8, .82, .86]; on(g, f, at, c, y + .05, W * .84, 2.35, .05); m.col = lin(L.frame); for (const o of L.glass ? [0] : [-.42, 0, .42]) on(m, f, at, c + W * o, y + .05, .07, 2.4, .08);
            w.col = lin(L.slab); on(w, f, at, c, y - .26, W, .28, d);
            if (L.glass) { const r = B.get('railGlass'); r.col = lin('#9fb7b4'); on(r, f, at, c, y + .05, W, .95, .03, d - .08); m.col = lin('#8d9396'); on(m, f, at, c, y + 1, W, .05, .06, d - .1); }
            else { w.col = lin(L.slab); on(w, f, at, c, y, W, .55, .12, d - .12); m.col = lin('#d9d9d4'); on(m, f, at, c, y + .92, W, .05, .05, d - .1); for (let o = 0; o <= W; o += 1.1) on(m, f, at, c - W / 2 + o, y + .5, .03, .45, .03, d - .08); }
            if (k === 'f') { w.col = lin(L.slab); for (const o of [-.5, .5]) on(w, f, at, c + W * o, y, .3, L.fh, d); on(w, f, at, c, y + L.fh - .5, W, .3, .3, d - .3); }
          } } });
      if (/f/.test(bays)) { w.col = lin(L.slab); on(w, f, at, (a0 + a1) / 2, y0 + H - .1, a1 - a0, .3, 1.95); }
    };
    return { on, mass, face };
  };
  type Tools = ReturnType<typeof make>;
  const a = make(A), u = make(U);

  /** A new block: white stone, dark grey stone, a timber-look band over the ground floor, glass balconies, a storey set back on the roof under white beams. */
  const block = (E: typeof A, M: Tools, R: Rect, n: number, y0: number, sides: Partial<Record<Face, string>>, band = true, dark = DARK) => {
    const L = { col: STONE, frame: '#33373a', dark, fh: 3.15, slab: '#f1efe8', glass: true }, G = 3.4, top = y0 + G + n * L.fh, [s0, s1, t0, t1] = R;
    const skin = band ? 'stone' : 'stucco', tone: V3 = band ? [1.32, 1.36, 1.46] : [1.08, 1.09, 1.1]; M.mass(skin, tone, R, 0, top); M.mass('roof', '#d8d4ca', [s0 + .2, s1 - .2, t0 + .2, t1 - .2], top, top + .06); const m = metal(), w = D.get('stucco');
    if (band) { m.col = lin(WOOD); for (const [f, at, c, l] of [['n', t0, (s0 + s1) / 2, s1 - s0], ['s', t1, (s0 + s1) / 2, s1 - s0], ['w', s0, (t0 + t1) / 2, t1 - t0], ['e', s1, (t0 + t1) / 2, t1 - t0]] as [Face, number, number, number][]) M.on(m, f, at, c, y0 + G - 1, l + .2, .9, .1); }
    for (const [f, bays] of Object.entries(sides) as [Face, string][]) { M.face(f, R, bays, y0 + G + .1, n, L); M.face(f, R, bays.replace(/[bh]/g, 's').replace(/g/g, 'w'), y0 - .4, 1, { ...L, fh: 2.4 }); }
    // the parapet, the set-back top storey and its beams
    w.col = lin('#f4f2ec'); for (const [f, at, c, l] of [['n', t0, (s0 + s1) / 2, s1 - s0], ['s', t1, (s0 + s1) / 2, s1 - s0], ['w', s0, (t0 + t1) / 2, t1 - t0], ['e', s1, (t0 + t1) / 2, t1 - t0]] as [Face, number, number, number][]) { M.on(w, f, at, c, top, l, .45, .22, -.22); const r = D.get('railGlass'); r.col = lin('#9fb7b4'); M.on(r, f, at, c, top + .45, l, .75, .03, -.15); }
    const P: Rect = [s0 + 3.2, s1 - 3.2, t0 + 3.6, t1 - 3]; M.mass(skin, tone, P, top, top + 3); for (const f of Object.keys(sides).slice(0, 2) as Face[]) M.face(f, P, 'w.w', top, 1, { ...L, fh: 3 });
    w.col = lin('#f4f2ec'); E.box(w, (s0 + s1) / 2, top + 3, (t0 + t1) / 2, s1 - s0 - 1, .22, t1 - t0 - 5, 4); for (let s = s0 + .8; s < s1; s += 1.4) E.box(w, s, top + 2.95, t0 + 2, .16, .26, 3.6, 4); for (const s of [s0 + .8, s1 - .8]) E.box(w, s, top, t0 + .5, .3, 3, .3, 4);
  };
  /** Older plastered flats standing on pillars, cars in the shade underneath. */
  const flats = (E: typeof A, M: Tools, R: Rect, n: number, col: string, sides: Partial<Record<Face, string>>, slab = '#efece3', glass = false) => {
    const L = { col, frame: '#e4e2da', dark: '#b9b4a6', fh: 3.05, slab, glass }, y0 = 2.75, top = y0 + n * L.fh, [s0, s1, t0, t1] = R; M.mass('stucco', col, R, y0, top); M.mass('roof', '#d2cdc2', [s0 + .2, s1 - .2, t0 + .2, t1 - .2], top, top + .05);
    M.mass('stucco', '#8f897c', [s0 + 3.5, s1 - 3.5, t0 + 4, t1 - 4], 0, y0); const w = D.get('stucco'); w.col = lin(col); for (let s = s0 + .3; s <= s1; s += (s1 - s0 - .6) / 4) for (const t of [t0 + .3, t1 - .3]) E.box(w, s, 0, t, .42, y0, .42, 4); for (const s of [s0 + .3, s1 - .3]) E.box(w, s, 0, (t0 + t1) / 2, .42, y0, 2.4, 4);
    B.get('sett').col = [1, 1, 1]; E.flat('sett', s0, s1, t0, t1, .16, 1.6, [.9, .88, .85]); for (const [f, bays] of Object.entries(sides) as [Face, string][]) M.face(f, R, bays, y0 + .12, n, L);
    for (const [f, at, c, l] of [['n', t0, (s0 + s1) / 2, s1 - s0], ['s', t1, (s0 + s1) / 2, s1 - s0], ['w', s0, (t0 + t1) / 2, t1 - t0], ['e', s1, (t0 + t1) / 2, t1 - t0]] as [Face, number, number, number][]) { w.col = lin(slab); M.on(w, f, at, c, top, l, .7, .2, -.2); }
    const m = metal(); for (let i = 0; i < 9; i++) { const f = (Object.keys(sides) as Face[])[i % Object.keys(sides).length], h = hash(s0, i, 3), al = f === 'n' || f === 's', a0 = al ? s0 : t0, a1 = al ? s1 : t1, at = f === 'n' ? t0 : f === 's' ? t1 : f === 'w' ? s0 : s1; m.col = lin('#dcdcd6'); M.on(m, f, at, a0 + 1 + h * (a1 - a0 - 2), y0 + .25 + Math.floor(hash(i, s0, 4) * n) * L.fh, .85, .6, .34, .05); }
    for (const [s, t] of [[.3, .35], [.7, .65]]) { E.put('dud', s0 + (s1 - s0) * s, t0 + (t1 - t0) * t, 0, top); }
  };
  const trees = (E: typeof A, list: [Species, number, number, number][]) => { for (const [k, s, t, z] of list) E.pl(k, s, t, z * (.94 + hash(s, t) * .12), .15); };
  const parked = (E: typeof A, at: number[], side: number) => at.forEach((s) => { const v = hash(s, side, 6); E.car(s, side * (K - 1.02), 0, v < .5 ? 0 : v < .76 ? 1 : 2, Math.floor(hash(s, side, 7) * CARCOL.length)); });
  /** A silk floss tree: a tall pale trunk, swollen like a bottle, holding a dense dark crown well above the cars. */
  const ceiba = (s: number, t: number, z = 1) => { const m = D.get('stucco'); m.col = lin('#aaa08a'); m.add(new THREE.CylinderGeometry(.2 * z, .33 * z, 4.6, 12), new THREE.Matrix4().makeTranslation(...U.P(s, 2.4, t))); U.pl('ficus', s, t, 1.06 * z, 2.3); };
  const fence = (E: typeof A, s0: number, s1: number, t: number, y: number, h: number, col = GREEN) => { const m = B.get('metal'); m.col = lin(col); for (let s = s0; s < s1; s += .21) E.box(m, s, y, t, .045, h, .03, 1); for (const q of [y + .12, y + h - .25]) E.box(m, (s0 + s1) / 2, q, t, s1 - s0, .05, .05, 1); };
  const barrier = (E: typeof A, s0: number, s1: number, t: number, post = '#e0b21c') => { const m = metal(); m.col = lin(post); E.box(m, s0, .15, t, .3, 1, .3, 1); for (let i = 0, n = Math.round(s1 - s0); i < n; i++) { m.col = lin(i % 3 === 1 ? '#c23a32' : '#f2f1ec'); E.box(m, s0 + (s1 - s0) * (i + .5) / n, 1, t, (s1 - s0) / n, .1, .06, 1); } };

  // ================================================================ Ahuza to HaNotrim
  {
    const { flat, rub, wall, hdg, hdgs, stripes, hoops, lamp, put, box, plate, bin, gate, zebra, sign, pole } = A;
    flat('brick', 12, LL - 5, -T, -K - .22, .188, 2.4, BRICK); flat('brick', 61, LL - 5, K + .22, T, .188, 2.4, [.62, .58, .58]); flat('sett', 52, 63, -40, -T, .19, 1.6, [.8, .78, .76]); flat('sett', 62.5, 69.5, T, 62, .19, 1.6, [.72, .7, .7]);
    flat('soil', 11, 52, -12, -T, .18, 3); flat('soil', 63, 116, -12, -T, .18, 3); flat('grass', 70, 116, T, 10, .19, 4);
    // west: white flats behind a rubble wall and a clipped hedge, old trees leaning out over the parked cars; no. 1, the drive, then no. 3
    flats(A, a, [7, 33, -32, -12], 4, '#e6d9b9', { s: 'wfwwfw', e: 'wsswb' }, '#e9e0c8'); flats(A, a, [28, 54, -58, -32], 4, '#e6d9b9', { s: 'wfwwfw', e: 'wsw' }, '#e9e0c8');
    flats(A, a, [65, 89, -39, -11.5], 5, '#e9e8e4', { s: 'w.wbbw', w: 'ws.sww', e: 'w.sw' }, '#f1f0ec'); flats(A, a, [84, 112, -57, -32], 4, '#e9e8e4', { s: 'wwbbww', e: 'wsw' }, '#f1f0ec');
    rub(12, 50, -T, .75); hdgs(13, 50, -T - .75, 1.35, 1.1); rub(64, 114, -T, .8); hdgs(64.5, 114, -T - .75, 1.55, 1.1); A.back(51, -12, -T, .7, WALL, 'rubble');
    barrier(A, 53, 57.5, -T - .4, '#d9d9d4'); barrier(A, 63.4, 58.8, -T - .4); sign(50.6, 2.3, -T + .4, .5, .5, 0, disc('#1c56b4', '#1c56b4', '#fff')); pole(50.6, -T + .4, 2.6);
    trees(A, [['tipuana', 16, -K - .9, 1.05], ['tipuana', 27, -K - .8, 1.15], ['jacaranda', 38, -K - .9, 1.05], ['tipuana', 47.5, -K - 1, 1], ['jacaranda', 67, -K - .9, .95], ['tipuana', 78, -K - .8, 1.18], ['tipuana', 92, -K - .8, 1.2], ['tipuana', 106, -K - .8, 1.12],
      ['ficus', 20, -9.6, .62], ['citrus', 31, -9.4, 1.2], ['citrus', 70, -9.4, 1.25], ['ficus', 95, -10.6, .9], ['ficus', 112, -10, .85], ['cypress', 98, -14, 1]]);
    // east: the drive to no. 6 with its barrier and the big tree in pink flower, a green metal fence, rubble wall and hedge, grey flats with cream-framed balconies
    flats(A, a, [82, 106, 10, 35], 5, '#aaa39b', { n: 'sfff.s', w: 'ss.ww', e: 'w.ss' }, '#ddd1ba', true); flats(A, a, [64, 87, 32, 56], 5, '#aaa39b', { n: 'sfffs', w: 'w.fw' }, '#ddd1ba', true);
    barrier(A, 69, 63.6, T + .3, '#2f62a8'); trees(A, [['jacaranda', 73.5, 9.6, 1.2], ['cycad', 79, 8.8, 1.1], ['citrus', 81, 8.6, 1], ['ficus', 108.5, 9.4, .85], ['ficus', 113, 8.8, .8], ['jacaranda', 99, 8.6, .55]]);
    A.bloom(70, 77, 9.4, 3.6, 2.4, 6, ['#d9a3bd', '#e3b7cc', '#c98aa9'], 200, .15);
    { const m = metal(); m.col = lin('#2f5b45'); box(m, 78, .17, T, 9.4, 1.5, .05, 1); m.col = lin('#234536'); for (let s = 73.4; s < 83; s += 1.55) box(m, s, .17, T - .04, .07, 1.6, .06, 1); }
    rub(83, 117, T, .7); hdgs(83.5, 117, T + .75, 1.5, 1.2); plate(72, K + .6, 2.5, PARK, 2.2, .5, .5, 0); { const m = metal(); m.col = lin('#c9c9c2'); box(m, 109.4, .17, T - .4, .8, 1.35, .4, 1); }
    lamp(44, -1); lamp(84, 1); lamp(112, 1); stripes(50, 60, -1); stripes(60.5, 70.5, 1); stripes(108, 116, 1); stripes(110, 116, -1); parked(A, [15.4, 21, 26.6, 32.4, 38.2, 44.4, 66.5, 72.4, 78.2, 84, 90, 96, 102], -1); parked(A, [75, 80.8, 87, 93, 99, 104.6], 1);
    // the raised brick crossing at HaNotrim
    flat('sett', LL - 8, LL + 7.5, -3.1, 3.1, .05, 1.6, [.86, .7, .66]); flat('sett', LL - 4, LL + 4, -12, 12, .051, 1.6, [.86, .7, .66]); zebra(LL - 7.6, LL - 4.8, -3.1, 3.1); A.ramp(LL - 10, 1); hoops(LL - 11, LL - 5, -K - .5); hoops(LL - 11, LL - 5, K + .5); put('bench', LL - 8.4, -T - .1, 0); bin(LL - 12, K + 2.4, S);
    plate(LL - 6.4, -K - .5, 2.6, crossing, 2.25, .55, .55, 0);
  }

  // ================================================================ HaNotrim to HaHayil
  {
    const { flat, rub, wall, hdg, hdgs, stripes, hoops, lamp, put, box, plate, bin, zebra, sign, pole, tube, P, bed, ramp, car } = U, m = metal(), w = D.get('stucco');
    flat('brick', 4.6, 189, -T, -K - .22, .188, 2.4, BRICK); flat('brick', 4.6, 188, K + .22, T, .188, 2.4, [.86, .66, .6]);
    zebra(4.8, 7.6, -3.1, 3.1); hoops(5, 11, -K - .5); hoops(5, 11, K + .5); plate(6, K + .5, 2.6, crossing, 2.25, .55, .55, S);
    // ---- east. 8 to 12: stone flats behind a low wall of cream stone and big trees
    flats(U, u, [12, 36, 11, 36], 4, '#d9d2c3', { n: 'wbbwsw', w: 'w.sw', e: 'ws.w' }, '#e8e2d4', true); flats(U, u, [29, 53, 31, 56], 5, '#d9d2c3', { n: 'wbbw', w: 'w.s', e: 'w.sw' }, '#e8e2d4', true);
    flat('grass', 5, 55, T, 11, .19, 4); wall(5, 15.6, T, .95, '#e2d6bf'); hdgs(5.4, 15, T + .8, 1.75, 1.2); wall(18, 20.4, T, 1.25, '#e2d6bf'); wall(24.6, 38.6, T, .85, '#e2d6bf'); wall(41.6, 55, T, 1, '#e2d6bf'); flat('sett', 15.6, 18, T, 11, .2, 1.6); flat('sett', 38.6, 41.6, T, 11, .2, 1.6);
    sign(15.1, 1, T - .13, .4, .4, -S / 2, plateOf('8', '#f2f1ec', '#34507c')); m.col = lin('#8f9598'); for (const s of [21.5, 23.6]) box(m, s, .2, T, 1.95, 1.5, .06, 1); m.col = lin('#777d80'); for (let y = .4; y < 1.6; y += .2) box(m, 22.5, y, T - .04, 4, .03, .02, 1);
    { const h = D.get('flags'); for (let i = 0; i < 4; i++) { m.col = lin(['#a9402f', '#c9b37c', '#8d8f8a', '#b14a38'][i]); m.add(new THREE.CylinderGeometry(.08, .08, .55, 9), new THREE.Matrix4().makeTranslation(...P(30 + i * .6, 1.3, T + .5))); h.col = lin('#f1efe8'); box(h, 30.3 + i * .62, .7, T - .13, .38, .22, .02, 1); } }
    hdgs(24.8, 38, T + 1, 2.2, 1.3); trees(U, [['tipuana', 11, 8, 1.15], ['ficus', 21, 9.2, .85], ['jacaranda', 34, 7.8, 1.1], ['jacaranda', 44, 8, 1.2], ['cycad', 47.6, 9, 1.1], ['tipuana', 54, 9, 1]]); lamp(9.4, 1); lamp(40, 1);
    plate(40.4, K + .7, 3, (g, W) => { g.fillStyle = '#c4202b'; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W, W * .92); g.lineTo(0, W * .92); g.fill(); g.fillStyle = '#f7f6f0'; g.beginPath(); g.moveTo(W / 2, W * .2); g.lineTo(W * .82, W * .81); g.lineTo(W * .18, W * .81); g.fill(); g.fillStyle = '#17191a'; for (const x of [.42, .58]) { g.beginPath(); g.arc(W * x, W * .47, W * .045, 0, 7); g.fill(); g.fillRect(W * (x - .035), W * .52, W * .07, W * .22); } }, 2.6, .7, .7, 0);
    // ---- the little park: green pickets, lawn, the basalt stone, a brick path to the slides under their sail
    flat('grass', 55, 78.6, T, 33, .2, 4, [.95, 1.05, .8]); flat('brick', 73.2, 76.4, T, 30, .21, 2.4, [.84, .76, .7]); flat('soil', 60, 73, 16, 27, .215, 3); fence(U, 55.4, 73, T, .2, .95); fence(U, 76.6, 79, T, .2, .95); hoops(69, 79, K + .5);
    { const b = D.get('stucco'); b.col = lin('#4a4b4d'); b.add(new THREE.IcosahedronGeometry(1, 2).scale(1.25, .62, .75), new THREE.Matrix4().makeTranslation(...P(69.6, .72, 9.2))); w.col = lin('#d8d2c4'); box(w, 69.6, .18, 9.2, 2.8, .12, 1.9, 3); }
    { const c: V3[] = [P(59, 4.6, 15), P(74, 3.5, 15), P(74, 4.8, 28), P(59, 3.6, 28)], f = D.get('flags'), o = P(66.5, 3.5, 21.5); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; f.col = lin(i % 2 ? '#dcc99c' : '#e6d5ab'); f.quad(p, q, o, o); f.quad(q, p, o, o); m.col = lin('#c9ccca'); m.add(new THREE.CylinderGeometry(.07, .09, p[1], 9), new THREE.Matrix4().makeTranslation(p[0], p[1] / 2, p[2])); } }
    for (const [s, t, y, h, c] of [[65, 20, 1.3, .12, '#c94f36'], [65, 20, 2.5, .1, '#2f63a5'], [68, 21.5, 1.1, .12, '#e0b430']] as [number, number, number, number, string][]) { m.col = lin(c); box(m, s, y, t, 1.7, h, 1.7, 1); for (const o of [-.8, .8]) for (const q of [-.8, .8]) { m.col = lin('#34566f'); box(m, s + o, .2, t + q, .09, y + .5, .09, 1); } } m.col = lin('#d9562f'); tube(m, [P(66, 1.35, 20), P(67, 1, 18.6), P(68.4, .4, 17.6)], .28); put('bench', 72.6, 14, S / 2, .2); put('bench', 72.6, 19, S / 2, .2);
    trees(U, [['ficus', 58, 10.5, .95], ['ficus', 56.6, 17, 1.1], ['ficus', 63, 30, 1.1], ['tipuana', 72, 32, 1.15], ['citrus', 78, 9, 1.5], ['ficus', 78.4, 19, .8]]); plate(74.8, K + 1, 2.6, disc('#c4202b', '#f6f6f2', '#16181a'), 2.25, .55, .55, 0);
    // ---- 12 to 18: new blocks in pairs, one on the street and one behind, above two terraces of stone wall, planting and bamboo screens
    block(U, u, [100, 125, 12, 36], 6, 1.7, { n: 'wgbbgw', w: 'hgbhh', e: 'hhbgh' }); block(U, u, [84, 108, 34, 57], 6, 1.7, { n: 'wgbbgw', w: 'hgbhh' });
    block(U, u, [142, 164, 14, 36], 6, 1.7, { n: 'wgbbgw', w: 'hhbgh', e: 'hgbhh' }); block(U, u, [161, 188, 26, 52], 6, 1.7, { n: 'gbbgbg', e: 'hhbgh', w: 'hbh' });
    const low = (s0: number, s1: number, h0: number, h1: number) => { const n = Math.max(1, Math.round((s1 - s0) / 7)); for (let i = 0; i < n; i++) wall(s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n, T + .2, h0 + (h1 - h0) * i / n, WALL); };
    low(84, 105.8, .95, 1.35); low(108.2, 141, 1.2, 1.5); low(143.4, 187, 1.7, 1.15); for (const [s0, s1] of [[84, 105.8], [108.2, 141]]) { wall(s0, s1, 9.4, 2.15, '#e6dcc6'); flat('soil', s0, s1, T + .3, 9.4, 1.05, 3); }
    flat('sett', 79, 100, 9.4, 34, 1.5, 1.6, [1.4, 1.32, 1.2]); flat('sett', 125, 142, 9.4, 40, 1.5, 1.6, [1.4, 1.32, 1.2]); U.back(79, T + .2, 34, 1.4, WALL); wall(79, 84, T + .2, .7, WALL); flat('soil', 79, 84, T + .3, 9.4, .7, 3); wall(79, 84, 9.4, 1.4, '#e6dcc6'); flat('sett', 143, 189, 8, 26, 1.02, 1.6, [1.4, 1.32, 1.2]);
    const bamboo = (s0: number, s1: number, t: number, y: number) => { const f = B.get('metal'), c = lin('#b98f4e'); for (let s = s0; s < s1; s += .17) { const v = .85 + hash(s, t) * .3; f.col = [c[0] * v, c[1] * v, c[2] * v]; box(f, s, y, t, .11, 1.45, .05, 1); } m.col = lin('#c89d5a'); box(m, (s0 + s1) / 2, y + 1.4, t, s1 - s0, .22, .1, 1); }; bamboo(84, 105.8, 9.45, 2.35); bamboo(111, 141, 9.45, 2.35); bamboo(80, 84, 9.45, 1.6);
    // the steps up at 14 and at 16, black rails beside them
    for (const [s0, s1] of [[105.8, 108.2], [141, 143.4]]) { const b = D.get('stone'); b.col = lin('#d8ccb4'); for (let i = 0; i < 9; i++) box(b, (s0 + s1) / 2, .1, T + .5 + i * .34, s1 - s0, .15 + i * .17, .36, 3); m.col = lin('#24282a'); for (const s of [s0 + .15, s1 - .15]) { tube(m, [P(s, 1.05, T + .3), P(s, 1.8, T + 1.9), P(s, 2.6, T + 3.4)], .03); } fence(U, s1, s1 + 4, T + .5, 1.6, .95, '#24282a'); }
    sign(105.4, 1.1, T + .06, .3, .42, -S / 2, plateOf('14')); sign(143.9, 1.45, T + .06, .3, .42, -S / 2, plateOf('16')); sign(182, 1, T + .06, .3, .42, -S / 2, plateOf(''));
    { const f = D.get('flags'); for (const s0 of [116, 134]) { m.col = lin('#b7372c'); m.add(new THREE.CylinderGeometry(.13, .13, .75, 10), new THREE.Matrix4().makeTranslation(...P(s0, 1.75, T + .8))); m.col = lin('#2f62a8'); m.add(new THREE.CylinderGeometry(.11, .11, .6, 10), new THREE.Matrix4().makeTranslation(...P(s0 + .5, 1.65, T + .8))); f.col = lin('#f1efe8'); for (let i = 0; i < 3; i++) box(f, s0 - .5 + i * .45, 1, T + .07, .32, .26, .02, 1); } }
    hdg(109, 116, 8.2, 1.05, .9, 1.4); hdg(118, 140.6, 8.2, 1.05, 1.3, 1.6); U.shrubs(85, 105, 8, .7, 1); for (let s = 85; s < 105; s += 1.6) U.pl('reed', s, 7.4, .5, 1.05); wall(143.4, 172, 8.6, 1.75, '#e6dcc6'); U.boards(146, 170, 8.6, 1.95, 1, '#4a4c4d', .05, .09); hdg(173, 186, 7.6, 1, .75, 1.3); flat('soil', 143.4, 187, T + .3, 8.6, 1, 3);
    trees(U, [['jacaranda', 91.5, 5, .82], ['ficus', 97, 7.6, .42], ['jacaranda', 113, 7.8, .4], ['citrus', 119, 7.9, .8], ['jacaranda', 125, 7.9, .4], ['citrus', 131, 7.9, .8], ['jacaranda', 137, 7.9, .4], ['tipuana', 172, 8.4, .8], ['jacaranda', 176, 7.8, .5], ['jacaranda', 183, 7.8, .5], ['tipuana', 151, 11, .55]]);
    bed(89.6, 93.6, 4, 6, '#8f9290', 2); lamp(110.6, 1); lamp(135, 1); lamp(160, 1); lamp(184, 1); stripes(76, 112, 1); stripes(132, 188, 1);

    // ---- west. The court by HaNotrim, under its arched canopies; the green fence with silk floss trees along it
    flat('grass', 8, 47, -58, -T, .185, 4, [.8, 1, .75]); flat('soil', 47, 110, -58, -T, .18, 3); flat('grass', 47, 78, -22, -8, .19, 5, [.8, .9, .7]);
    { const f = D.get('flags'), arch = (q: number, s0: number, s1: number, h: number): [number, number] => { const v = q * S; return [(s0 + s1) / 2 - Math.cos(v) * (s1 - s0) / 2, .4 + Math.sin(v) * h]; };
      const s0 = 14, s1 = 41, N = 16; for (let r = 0; r < 5; r++) { const t0 = -11 - r * 9.4, t1 = t0 - 9; for (let i = 2; i < N - 2; i++) { const [a0, y0] = arch(i / N, s0, s1, 7.4), [a1, y1] = arch((i + 1) / N, s0, s1, 7.4); f.col = lin(['#c6d6a4', '#bdd09b', '#cfddb0'][(i + r) % 3]); f.quad(P(a0, y0, t0), P(a1, y1, t0), P(a1, y1, t1), P(a0, y0, t1)); if (i > 3 && i < 12 && i % 2) for (const t of [t0 - 2, t0 - 6.5]) { f.col = [1.1, 1.12, 1.1]; const c = (a0 + a1) / 2, y = (y0 + y1) / 2; f.quad(P(c - .3, y - .03, t - .3), P(c + .3, y - .03, t - .3), P(c + .3, y - .03, t + .3), P(c - .3, y - .03, t + .3)); } }
        for (const t of r === 4 ? [t0, t1] : [t0]) { m.col = lin('#c3c9c4'); tube(m, Array.from({ length: 13 }, (_, i) => { const [s, y] = arch(i / 12, s0, s1, 7.5); return P(s, y, t); }), .1); m.col = lin('#23805c'); for (const q of [0, 1]) { const p = arch(q ? .9 : .1, s0, s1, 7.5), b = arch(q, s0, s1, 7.5); tube(m, [P(b[0], .1, t), P((b[0] + p[0]) / 2 + (q ? .3 : -.3), (p[1] + .3) / 2, t), P(p[0], p[1], t)], .15); } } }
      // the flat sails pulled out from the front arch to their posts
      for (const [s, e] of [[14.5, 7.6], [40.5, 48]]) { const p = P(s + (e > s ? -2.2 : 2.2), 4.6, -11), q = P(e, 4.3, -9), r = P(e, 4.1, -22), o = P(s + (e > s ? -2.2 : 2.2), 4.6, -24); f.col = lin('#b7ca94'); f.quad(p, q, r, o); f.quad(q, p, o, r); m.col = lin('#a9b0ac'); for (const t of [-9, -22]) { m.add(new THREE.CylinderGeometry(.11, .13, 4.6, 10), new THREE.Matrix4().makeTranslation(...P(e, 2.3, t))); } }
      m.col = lin('#1f7d58'); box(m, 27.5, .1, -8.4, .42, 2.3, .42, 1); m.col = lin('#a9b0ac'); box(m, 27.5, 2.4, -8.4, .34, 5, .34, 1); flat('brick', 17, 38, -34, -14, .2, 3, [.55, .62, .85]); }
    rub(6, 110, -T, .3); fence(U, 6, 110, -T, .45, 1.95); hdgs(6.4, 9, -T - .7, 1.7, 1); hdgs(52, 80, -T - .9, 1.7, 1.3); hdgs(92, 104, -T - .9, 1.4, 1.2); U.back(6, -20, -T, .3, WALL, 'rubble');
    for (const [s, z] of [[13, 1.1], [24, .95], [46, 1.1], [57, 1.05], [69, 1.15], [81, 1.1], [91, 1.05], [101, 1.12], [110, 1.1], [120, 1.02]] as const) ceiba(s, -K - 1, z); trees(U, [['ficus', 52, -11, 1.05], ['ficus', 74, -12, 1.05], ['jacaranda', 93, -14, 1.05], ['ficus', 100, -13, .95], ['tipuana', 88, -19, 1], ['citrus', 46, -12, 1.4]]);
    // low cream classrooms among the trees, tiles on the roof
    for (const R of [[79, 102, -39, -23], [54, 72, -56, -28]] as Rect[]) { u.mass('stucco', '#e6dcc8', R, 0, 3.3); const b = B.get('tiles'), [s0, s1, t0, t1] = R, c = (t0 + t1) / 2; b.col = [.82, .8, .78]; b.quad(P(s0 - .5, 3.25, t1 + .5), P(s1 + .5, 3.25, t1 + .5), P(s1 + .5, 5.4, c), P(s0 - .5, 5.4, c), 0, 0, 7, 3); b.quad(P(s1 + .5, 3.25, t0 - .5), P(s0 - .5, 3.25, t0 - .5), P(s0 - .5, 5.4, c), P(s1 + .5, 5.4, c), 0, 0, 7, 3); for (const s of [s0, s1]) { w.col = lin('#e6dcc8'); w.quad(P(s, 3.2, t0), P(s, 3.2, t1), P(s, 5.35, c), P(s, 5.35, c)); w.quad(P(s, 3.2, t1), P(s, 3.2, t0), P(s, 5.35, c), P(s, 5.35, c)); } u.face('s', R, 'wwwww', -.2, 1, { col: '', frame: '#e4e2da', dark: '', fh: 3, slab: '', glass: false }); }
    // the school: two storeys in panels of colour, the end wall towards the street
    { const R: Rect = [110.5, 133, -55, -12]; u.mass('stucco', '#e4d6bd', R, 0, 8); u.mass('roof', '#d2cdc2', [111, 132.5, -54.5, -12.5], 8, 8.05); const up = ['#e4d6bd', '#bcd8cc', '#b7a48c', '#5b93b8', '#b7a48c', '#ece2cd'], dn = ['#c23b34', '#a8957e', '#a8957e', '#e6b93a', '#ece2cd', '#a9c86c'], bw = 22.5 / 6;
      for (let i = 0; i < 6; i++) { const c = 110.5 + (i + .5) * bw; w.col = lin(up[i]); u.on(w, 's', -12, c, 4.1, bw, 3.9, .07); w.col = lin(dn[i]); u.on(w, 's', -12, c, .1, bw, 4, .07); if (i > 1 && i < 5) for (const y of [2.7, 6.3]) { m.col = lin('#efeee8'); u.on(m, 's', -11.93, c, y, 2.3, .8, .06); const g = D.get('winDark'); g.col = [1, 1, 1]; for (const o of [-.56, .56]) u.on(g, 's', -11.93, c + o, y + .08, 1, .64, .08); } }
      for (let i = 0; i < 8; i++) { const c = -55 + (i + .5) * 43 / 8; w.col = lin(['#5b93b8', '#ece2cd', '#a9c86c', '#e6b93a', '#ece2cd', '#bcd8cc', '#c23b34', '#ece2cd'][i]); for (const [f, at] of [['e', 133], ['w', 110.5]] as [Face, number][]) { u.on(w, f, at, c, 4.1, 5.3, 1, .06); } } for (const f of ['e', 'w'] as Face[]) u.face(f, R, 'wwwwwwww', .1, 2, { col: '', frame: '#efeee8', dark: '', fh: 3.9, slab: '', glass: false }); w.col = lin('#f1efe8'); for (const [f, at, c, l] of [['s', -12, 121.75, 22.5], ['e', 133, -33.5, 43], ['w', 110.5, -33.5, 43]] as [Face, number, number, number][]) u.on(w, f, at, c, 7.95, l, .35, .15); }
    flat('sett', 110, 141, -12, -T, .19, 1.6, [1, .96, .9]); rub(110, 131.5, -T, .85); fence(U, 110, 131.5, -T, 1, 1.75); fence(U, 111, 130, -T - 2.6, 1.6, 1, '#dfe2df'); trees(U, [['citrus', 124, -9.6, 1.5], ['citrus', 129, -9.8, 1.2], ['ficus', 119, -9.8, .5]]);
    // boards hung on the fence, their words left off; the guard's shelter at the gate
    for (const [s, l, c] of [[112.5, 3, '#2f7fc0'], [128, 2.4, '#2f62a8'], [120, 2.8, '#f1efe8']] as [number, number, string][]) { m.col = lin(c); box(m, s, 1.35, -T + .09, l, .95, .03, 1); }
    m.col = lin('#255a41'); for (const s of [132.4, 135.2, 138]) for (const t of [-T - .2, -T - 2.8]) box(m, s, .15, t, .1, 2.5, .1, 1); for (const y of [.9, 1.5]) box(m, 135.2, y, -T - 2.8, 5.6, .06, .05, 1); m.col = lin('#2f6d4e'); box(m, 135.2, 2.62, -T - 1.4, 6.6, .1, 3.8, 1); rub(135.4, 137.6, -T - .1, .55); hoops(119, 137, -K - .5); fence(U, 132.4, 135.3, -T - .2, .3, 1.8);
    flat('asphalt', 139.4, 147.4, -46, -K, .192, 6); fence(U, 147.6, 148.6, -T, .4, 1.6); for (let i = 0; i < 4; i++) car(144.6, -15 - i * 4.4, S / 2, [0, 1, 0, 2, 0, 0, 1][i], (i * 5 + 3) % CARCOL.length);
    // the red bus bay, the crossing at the gate, the hatched box that keeps the gate clear
    flat('asphalt', 84, 110, -K + .02, -K + 2.25, .044, 6, [2.1, .62, .55]); stripes(80, 146, -1); zebra(115.4, 118.4, -3, 3); { const L = U.line; for (const [s0, s1] of [[139, 139.15], [148.8, 148.95], [152, 152.15], [160, 160.15]]) L(s0, s1, -3, .4); for (const s0 of [139, 152]) for (const e of [0, 1]) { const p = D.get('paint'), l = s0 === 139 ? 9.8 : 8; p.col = [1, 1, 1]; const [t0, t1] = e ? [-3, .4] : [.4, -3]; p.quad(P(s0, .047, t0 + .08), P(s0 + l, .047, t1 + .08), P(s0 + l, .047, t1 - .08), P(s0, .047, t0 - .08)); p.quad(P(s0, .047, t0 - .08), P(s0 + l, .047, t1 - .08), P(s0 + l, .047, t1 + .08), P(s0, .047, t0 + .08)); } }
    // past the school: rubble, a green door, a barrier; then cream flats with queen palms, clipped hedge and a reed fence to the corner
    rub(148.6, 152, -T, 1.75); m.col = lin('#23563f'); box(m, 150.2, .2, -T + .2, 1.5, 1.6, .06, 1); flat('sett', 152.2, 159.8, -46, -K, .192, 1.6, [.82, .8, .78]); barrier(U, 152.8, 159, -T - .3, '#c23a32'); rub(160, 165, -T, 1.25); bin(161.6, -T + .7, S); rub(165, 172, -T, .35); hdgs(165, 172, -T - .5, 1.5, 1.2); rub(172, 189, -T, .95); U.upright(173, 188.6, -T - .1, 1.1, 1.3, '#a59a86', .13, .012, .03); m.col = lin('#6f655a'); box(m, 172.5, .5, -T, .9, 1.4, .05, 1);
    flats(U, u, [162, 189, -43, -12], 4, '#e5dccd', { s: 'b.bb.b', w: 'bw.sw', e: 'w.wsb' }, '#cfcac0'); flat('grass', 160.5, 189, -12, -T, .19, 4); trees(U, [['queen', 162, -8.6, 1.12], ['queen', 167, -8.8, 1.2], ['queen', 173, -9, 1], ['tipuana', 149.4, -9.5, 1.1], ['ficus', 151, -13, .9], ['cycad', 164.6, -9, 1.2], ['citrus', 179, -9.4, 1.2], ['ficus', 186.5, -10, .7], ['cypress', 190.6, -15, 1]]);
    plate(166, -K - .5, 2.6, PARK, 2.25, .5, .5, 0); plate(83, -K - .5, 2.8, disc('#c4202b', '#1c56b4', '#c4202b'), 2.45, .6, .6, 0); sign(82.97, 1.8, -K - .5, .56, .64, 0, (g, W, H) => { g.fillStyle = '#eccb1c'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2a24'; for (let i = 0; i < 5; i++) g.fillRect(W * .16, H * (.14 + i * .15), W * .68, H * .05); });
    lamp(60, -1); lamp(150, -1); parked(U, [15.6, 21.4, 27.6, 33.6, 39.6, 45.4, 51.6, 57.6, 63.4, 69.6, 75.4, 164.4, 170.2, 176], -1); parked(U, [81, 86.8], 1);
    // ---- HaHayil: the whole junction raised in brick, zebras on all four sides
    flat('sett', 182.4, 211, -3.15, 3.15, .05, 1.6, [.9, .78, .74]); flat('sett', 197.4, 204, -14, 14, .051, 1.6, [.9, .78, .74]); zebra(190.6, 193.6, -3, 3); zebra(207, 210, -3, 3); zebra(197.6, 203.8, -12, -9.2, .062, false); zebra(197.6, 203.8, 9.2, 12, .062, false); ramp(181.6, 1);
    hoops(179, 191, -K - .5); hoops(180, 190, K + .5); plate(190.2, K + .7, 3.1, (g, W) => { const e = W / 2; g.fillStyle = '#c4202b'; g.beginPath(); for (let i = 0; i < 8; i++) { const v = (i + .5) * S / 4; g.lineTo(e + Math.cos(v) * e, e + Math.sin(v) * e); } g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(e, W * .6, W * .14, W * .17, 0, 0, 7); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(W * (.36 + i * .075), W * (.24 + Math.abs(i - 1.4) * .03), W * .055, W * .34); }, 2.8, .7, .7, 0); sign(190.14, 2.2, K + .7, .55, .55, 0, crossing);
  }

  // ================================================================ past HaHayil: the short last stretch, up to the car park at its end
  {
    // It lies a kerb's height above the map's ground, so it covers the narrow service road the map has here.
    const { flat, rub, wall, hdg, hdgs, stripes, lamp, put, box, plate, bin, sign, pole, P, car } = U, m = metal(), w = D.get('stucco'), Y = .205;
    flat('asphalt', 211.5, 240, -3.5, 3.5, Y, 6); flat('asphalt', 238.4, 276.5, -13, 13, Y, 6); flat('brick', 211, 238.4, 3.5, 8.4, .33, 2.4, [.86, .66, .6]); flat('brick', 211, 241, -5.4, -3.5, .33, 2.4, BRICK); flat('brick', 204.6, 211.4, 3.4, 14, .2, 2.4, [.86, .66, .6]); { const b = B.get('stone'); b.col = lin('#c9c5bb'); box(b, 224.8, 0, 3.4, 27.4, .36, .22, 3); box(b, 226, 0, -3.4, 30, .36, .22, 3); box(b, 211.3, 0, 0, .3, .2, 7, 3); box(b, 211, 0, 6, .2, .34, 5, 3); } 
    // 20 on the corner, 22 set back behind it, 24 the white tower after the drive
    block(U, u, [214, 238, 14, 38], 6, 1, { n: 'hgbbgh', w: 'hhhgw', e: 'hhgbh' }); block(U, u, [234, 261, 30, 54], 6, 1, { n: 'gwbbwg', w: 'gbh', e: 'hhgbh' });
    block(U, u, [277, 300, 5.6, 31], 8, 1, { w: 'bwwsw', n: 'wwbbww', e: 'wwsw' }, false); block(U, u, [293, 319, 25, 51], 8, 1, { w: 'bwwb', n: 'wbbw' }, false);
    flat('sett', 211, 238, 8.6, 14, .6, 1.6, [1.4, 1.32, 1.2]); wall(213, 237, 8.3, .75, WALL); U.back(212.6, 8.3, 40, .75, WALL); fence(U, 213, 237, 8.4, .95, 1, '#2c3032'); { m.col = lin('#2c3032'); for (let t = 8.6; t < 40; t += .3) box(m, 212.6, .95, t, .03, .95, .03, 1); box(m, 212.6, 1.85, 24, .05, .05, 31, 1); }
    // the courtyard and drive between them, open to the street: this is the way in to 22
    flat('sett', 238.4, 276.5, 13, 30, .21, 1.6, [1.35, 1.28, 1.15]); flat('sett', 238.4, 246, 8.4, 30, .212, 1.6, [1.2, 1.12, 1.02]); wall(248, 262, 13.2, .55, WALL); hdg(248.4, 261.6, 14, .3, .85, 1.2); wall(249, 260, 27.6, .7, WALL); hdg(249, 260, 28.3, .5, .8, 1.1); trees(U, [['jacaranda', 251, 15, .62], ['jacaranda', 257, 15.2, .66], ['cypress', 243.6, 25, .75], ['tipuana', 262.6, 22, .8], ['jacaranda', 218, 11, .55], ['jacaranda', 226, 11, .6], ['jacaranda', 233, 11, .55], ['ficus', 270, 17, .75]]); hdg(214, 236.6, 9.4, .6, .7, 1);
    { // cabinets and the lattice power pole on the corner, with the street's name under it
      for (const [s, l, c] of [[207.4, .7, '#b9bcb8'], [206, 1.7, '#6d7a86'], [205, .5, '#d9d2bf']] as [number, number, string][]) { m.col = lin(c); box(m, s, .2, 9.6 + (207.4 - s) * .2, Math.min(l, .8), 1.4, .6, 1); } U.lattice(208.4, 5, true); pole(204.8, 8.4, 3); sign(204.76, 2.75, 8.4, 1.15, .4, 0, nameOf('הגדוד העברי', 'HAGDUD HAIVRI ST.')); sign(204.8, 2.3, 8.4, 1.15, .4, -S / 2, nameOf('החי"ל', 'HAHAYIL ST.')); }
    // west: two courses of rubble, a wall of green with bougainvillea in it, silk floss trees at the kerb
    rub(206, 241, -5.7, 1.15, .5); rub(207, 240, -6.5, 1.9, .5); hdgs(207, 240, -7.6, 4.3, 2); U.bloom(214, 236, -7.6, 1.6, 2.8, 2, ['#c8476c', '#d7637f', '#b73c62'], 130, .12); for (const [s, z] of [[213, 1.15], [225.6, 1.05], [237, 1.12]] as const) ceiba(s, -4.5, z); trees(U, [['queen', 209.6, -10, 1.1], ['ficus', 217, -9, 1.05], ['cypress', 262, -11.5, 1.5], ['ficus', 244, -14.6, 1.1], ['queen', 268, -14, 1], ['cypress', 252, -16, 1.1], ]);
    lamp(222, -1); lamp(236, 1); plate(212.4, -4, 2.8, disc('#c4202b', '#1c56b4', '#c4202b'), 2.5, .6, .6, 0); const at = (s: number, t: number, turn: number, k: number, c: number) => { car(s, t, turn, k, c); out.cars[out.cars.length - 1].y = Y; }; [217.6, 223.4, 229.6, 235.4].forEach((s, i) => at(s, -2.35, 0, [0, 2, 1, 0][i], (i * 7 + 2) % CARCOL.length)); for (let i = 0; i < 4; i++) at(247 + i * 2.8, -10, S / 2, [0, 0, 1, 0, 2][i], (i * 3 + 1) % CARCOL.length); for (let i = 0; i < 2; i++) at(266 + i * 2.8, 9.8, S / 2, [1, 0, 0][i], (i * 5 + 4) % CARCOL.length);
    rub(241, 243.5, -13.4, .8); rub(262, 276, -13.4, .8);
  }
  return out;
}
