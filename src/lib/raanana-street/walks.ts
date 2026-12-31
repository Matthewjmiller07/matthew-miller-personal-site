// The streets between Moshe Dayan 20, Herzl and Har Sinai, written down frontage by frontage from street photographs
// (Mapillary: the 360-degree ones by trigSkarim, March and May 2025, and nadavs23 to December 2026):
// Bilu from Kikar Narkis to Sokolov, Moshe Dayan north to Ahuza, Herzl from Ahuza to Bilu, and Ahuza between them.
import * as THREE from 'three';
import { lin, type Batches } from './mesh';
import { CARCOL } from './props';
import { hash } from './textures';
import { streetFor } from './herzl';
import { blank, st, xz, type Axes, type LaneOut } from './lane';
import { EAST } from './harsinai';
import type { Species } from './plants';

/** One thing along a frontage, from s0 to s1 metres:
 *  rub kurkar rubble · wall stone or plaster · pick pickets · slat flat boards · rail railings · tin corrugated sheet · hedge · gate · stripes painted kerb · hoops · park parked cars */
type Bit = ['rub', number, number, number] | ['wall', number, number, number, string, ('stone' | 'stucco')?] | ['pick' | 'rail' | 'tin', number, number, number, number, string] | ['slat', number, number, number, number, string]
  | ['hedge', number, number, number, number, number?] | ['gate', number, number, number, string] | ['stripes' | 'hoops' | 'park', number, number];
/** Trees and shrubs: species, how far behind the kerb, size, then where along the street. */
type Row = [Species, number, number, number[]];
interface Side { bits: Bit[]; trees: Row[]; lamps?: number[]; lattice?: number[]; poles?: number[]; bins?: number[]; boxes?: number[] }
interface Walk { A: Axes; L: number; /** half the road */ w: number; /** kerb to garden wall */ p: [number, number]; left: Side; right: Side }
const axis = (a: [number, number], b: [number, number]): { A: Axes; L: number } => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { A: { o: a, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }, L }; };
const WHITE = '#e9e8e2', BROWN = '#4d3524', GREEN = '#1f4a38', CREAM = '#dccfb4', GREY = '#8e8b84';

const WALKS: Walk[] = [
  // ---------------------------------------------------------------- Bilu, Kikar Narkis to Sokolov, walking east
  { ...axis([-696, 378], [-462, 439]), w: 5.2, p: [2.9, 2.9],
    left: { bits: [['rub', 3, 17, .5], ['slat', 3, 17, .67, 1.15, '#b9793f'], ['rub', 17, 40, .45], ['hedge', 17, 40, .5, 1.75], ['wall', 40, 60, 1.7, CREAM], ['rub', 60, 77, .4], ['hedge', 60, 77, .45, 1.55], ['rub', 77, 83, .7], ['slat', 77, 83, .87, .8, WHITE],
      ['rub', 95, 109, 1.45], ['rail', 95, 109, 1.6, .95, '#7d6b55'], ['hedge', 95, 109, 1.4, 1.5, 1.6], ['rub', 109, 120, .85], ['slat', 109, 120, 1.02, 1.2, '#6a5140'], ['hedge', 109, 120, .6, 2.6, 1.7], ['rub', 124.5, 137, 1.5], ['rail', 124.5, 137, 1.67, .9, '#d5d6d3'],
      ['rub', 149, 165, .85], ['hedge', 149, 165, .9, 2.9, 1.5], ['wall', 165.4, 171.8, 2.35, '#a4583c', 'stucco'], ['gate', 166.4, 170.8, 2.05, '#e6e2d8'], ['rub', 177, 186, .5], ['pick', 177, 186, .67, 1.15, WHITE],
      ['rub', 186, 200, .5], ['rail', 186, 200, .67, 1.5, GREEN], ['hedge', 187, 200, .5, 2.4, 1.5], ['gate', 200.4, 203.4, 2, GREEN], ['rub', 203.6, 214, .55], ['rail', 203.6, 214, .7, 1.5, GREEN], ['hedge', 206, 214, .5, 1.7], ['wall', 214, 227, 1.25, '#c3a088'], ['slat', 214, 227, 1.5, .5, BROWN],
      ['stripes', 0, 16], ['stripes', 122, 139], ['stripes', 148, 156], ['stripes', 196, 206], ['hoops', 197, 205], ['park', 20, 80], ['park', 98, 120], ['park', 178, 195], ['park', 208, 226]],
      trees: [['ficus', 4.6, .72, [1.5, 7]], ['ficus', 1.1, .9, [40.5, 57]], ['ficus', 1.2, .98, [99, 104.5]], ['ficus', 5, .9, [96, 101, 107, 113, 118]], ['citrus', 4.6, 1.25, [126, 130, 133.5]], ['ficus', 5.6, .8, [136.5, 151, 156, 161, 165]], ['ficus', 5, 1.02, [187, 192, 197]], ['queen', 5.4, .8, [78.5, 181]], ['wash', 6, .92, [205]], ['jacaranda', 1.3, 1.02, [212, 222]], ['ficus', 5.5, .95, [209, 217]], ['queen', 5, .75, [225]], ['date', 8, .8, [88]]],
      lamps: [28.5, 45, 79, 112, 155, 184, 211], bins: [83.6, 172.6, 205], boxes: [51, 215] },
    right: { bits: [['wall', 4, 13.5, .95, '#b79f86'], ['pick', 1.5, 4, .3, 1.5, WHITE], ['hedge', 4.5, 13.5, .9, 2, 1.4], ['rub', 14, 47, .75], ['pick', 14, 47, .92, 1.05, WHITE], ['hedge', 17, 34, 1.4, 2.5, 1.6], ['rub', 47, 63, .8], ['pick', 47, 63, .97, .95, WHITE], ['slat', 40, 60, 2.1, .5, '#9a8468'],
      ['rub', 64, 80.5, .95], ['pick', 64, 80.5, 1.12, .95, WHITE], ['rub', 92, 108, 1.5], ['rail', 92, 108, 1.67, 1, '#3c4038'], ['rub', 108, 119, .7], ['pick', 108, 119, .87, .8, WHITE], ['hedge', 109, 119, .9, 1.7, 1.2], ['rub', 121, 136, .7], ['pick', 121, 136, .87, 1.15, WHITE],
      ['wall', 150, 162, .75, '#8d7866'], ['hedge', 149, 162, .7, 1.9, 1.7], ['hedge', 171, 174.5, .1, 4.2, 2.6], ['wall', 175, 187, 1.6, '#cdc3a4', 'stucco'], ['slat', 189, 203, .2, 1.75, '#66625d'], ['rub', 207, 222, .75], ['pick', 207, 222, .92, .8, BROWN], ['hedge', 209, 221, .8, 1.1],
      ['stripes', 0, 12], ['stripes', 136, 141], ['stripes', 148, 172], ['stripes', 188, 203], ['park', 16, 62], ['park', 94, 120], ['park', 174, 187], ['park', 205, 224]],
      trees: [['ficus', 4.8, .95, [6, 11]], ['queen', 5.6, .8, [25, 28.5, 32, 59, 61.5]], ['jacaranda', 1.2, .92, [49.5, 76, 201]], ['tipuana', 1.3, 1.02, [208.5]], ['ficus', 5.4, .85, [66, 71, 94, 111, 116]], ['pine', 5.6, .72, [104]], ['queen', 5.2, .85, [118, 124, 135, 137.5]], ['citrus', 1.7, .8, [128, 131.5]], ['ficus', 5.6, .7, [151, 155, 160]], ['cypress', 5.5, .8, [178]], ['queen', 6, .8, [148]], ['ficus', 6, .8, [205, 214, 219]]],
      poles: [108.5, 206], bins: [188, 204] } },
  { ...axis([-462, 439], [-418, 450]), w: 5.2, p: [2.9, 2.9],
    left: { bits: [['wall', 10, 45, 1.5, '#d8c6a2'], ['gate', 20, 21.4, 1.75, '#4a4f52'], ['gate', 34, 35.6, 1.75, '#4a4f52'], ['hedge', 11, 45, 1.4, .8, 1.2], ['stripes', 3, 14], ['park', 16, 42]], trees: [['tipuana', 1.3, 1.08, [22, 37]], ['tipuana', 5.6, .9, [13]], ['queen', 6.5, .85, [17]], ['ficus', 6, .7, [28, 41]]] },
    right: { bits: [['rub', 4, 25, .85], ['pick', 4, 25, 1.02, 1.1, WHITE], ['rub', 28.5, 44, .85], ['pick', 28.5, 44, 1.02, 1.1, WHITE], ['hedge', 5, 24, .9, 1.5], ['stripes', 0, 10], ['hoops', 1, 9], ['park', 14, 42]], trees: [['ficus', 4.7, .95, [6, 14, 31, 39]], ['ficus', 1.3, .85, [20, 34]]], lamps: [27] } },

  // ---------------------------------------------------------------- Moshe Dayan, Kikar Narkis north to Ahuza
  { ...axis([-706, 364], [-684, 272]), w: 5.3, p: [2.9, 3],
    left: { bits: [['rub', 7, 50, .9], ['pick', 7, 14, 1.07, 1.1, '#9da19f'], ['slat', 14, 44, 1.07, 1.1, '#4a3023'], ['slat', 44, 50, 1.07, 1, WHITE], ['rub', 50, 59, .8], ['hedge', 50, 59, .9, 1.4], ['stripes', 0, 20], ['hoops', 68, 92], ['park', 23, 58]],
      trees: [['jacaranda', 1.2, 1, [32, 42]], ['jacaranda', 1.4, .85, [22, 53]], ['ficus', 5.4, .75, [17, 25, 38, 47]], ['jacaranda', 6, .95, [69, 78, 87]]], lattice: [3.5] },
    right: { bits: [['rub', 5, 12.5, .7], ['pick', 5, 12.5, .87, 1.15, WHITE], ['rub', 12.5, 15, .8], ['gate', 15, 19.5, 2, '#1b1d1e'], ['wall', 20, 26, 1.9, '#a89a86', 'stucco'], ['rub', 27, 36, .6], ['pick', 27, 36, .77, 1.05, WHITE], ['wall', 45, 56, 1.6, '#c9bda6', 'stucco'], ['hedge', 45, 56, 1.4, 1.3, 1.2], ['rub', 58, 74, .7], ['rail', 58, 74, .87, 1.2, '#a5aaa9'], ['rail', 83, 94, .2, 1.9, GREEN], ['park', 24, 76]],
      trees: [['queen', 5, .85, [9, 25]], ['jacaranda', 1.2, 1, [31, 50]], ['ficus', 5.2, .9, [22, 46, 53]], ['tipuana', 1.3, .95, [59]], ['jacaranda', 1.4, .7, [80]]], lamps: [27, 70] } },
  { ...axis([-684, 272], [-662, 198]), w: 5.3, p: [2.9, 3],
    left: { bits: [['rub', 12, 38, .4], ['hedge', 12, 38, .45, .95, 1.4], ['rub', 57, 76, .55], ['hedge', 57, 76, .6, 1.15, 1.3], ['stripes', 1, 10], ['park', 14, 40], ['park', 58, 74]], trees: [['pine', 5.6, .85, [62, 70]], ['cypress', 6, .95, [66]], ['ficus', 6, .8, [22, 33, 74]], ['ficus', 4.4, .5, [54.5]]], lattice: [9.5], boxes: [14] },
    right: { bits: [['rub', 0, 26, .55], ['rail', 0, 26, .72, 1.45, GREEN], ['hedge', 13, 26, .5, 1.2], ['rub', 26, 76, .6], ['hedge', 26, 76, .65, .95, 1.4], ['park', 8, 72]], trees: [['jacaranda', 1.2, 1.05, [4, 14, 24, 35, 45, 56, 67]], ['cypress', 6.5, 1.1, [-4, -1, 2]], ['pine', 7, .7, [8]], ['ficus', 6, .95, [18, 30, 41, 52, 63, 73]]], lamps: [12, 48] } },
  { ...axis([-662, 198], [-640, 175]), w: 5.3, p: [3.2, 3],
    left: { bits: [['rub', 0, 18, .55], ['hedge', 1, 17, .5, .6, 1.2], ['stripes', 4, 21]], trees: [['pine', 5, .82, [2, 9]], ['ficus', 5, .62, [15]]], lattice: [19], bins: [11] },
    right: { bits: [['rub', 0, 24, .6], ['hedge', 0, 24, .65, 1, 1.4]], trees: [['jacaranda', 1.3, 1.05, [3, 13, 22]], ['ficus', 6, .8, [8, 18]]] } },
  { ...axis([-640, 175], [-616, 138]), w: 5.3, p: [3.2, 3],
    left: { bits: [['stripes', 2, 44]], trees: [['ficus', 5.6, 1.3, [7, 18, 29, 40]], ['ficus', 12, 1.25, [3, 13, 24, 35]]], bins: [21] },
    right: { bits: [['rub', 4, 27, .6], ['hedge', 4, 27, .65, 1.05, 1.4], ['stripes', 26, 44]], trees: [['jacaranda', 1.3, 1, [2, 13, 34, 42]], ['ficus', 5.6, .7, [8, 17, 24]]] } },

  // ---------------------------------------------------------------- Herzl, Ahuza south to Bilu
  { ...axis([-143, 199], [-225, 501]), w: 4, p: [3.7, 4.3],
    left: { bits: [['rub', 25, 62, .45], ['hedge', 25, 62, .5, .75, 1.4], ['wall', 77.6, 102.2, 2.05, '#ddd0b8'], ['hedge', 115.5, 140, .1, 1.5, 1.6], ['wall', 147, 157, 1.05, '#d3bdb0'], ['hedge', 168, 186, .1, 1.75, 1.4], ['rub', 196, 215, .5], ['hedge', 197, 215, .55, 1.1, 1.3], ['tin', 217, 236, .1, 2.05, '#b9bdbd'], ['rub', 240, 254, .5], ['hedge', 240, 253, .5, .9, 1.2], ['wall', 255, 263, 1.35, '#e6e3da', 'stucco'], ['rub', 263, 285, .95], ['tin', 263, 285, 1.12, .95, '#cdd0ce'],
      ['stripes', 183, 189], ['park', 27, 60], ['park', 79, 98], ['park', 113, 138], ['park', 170, 184], ['park', 196, 214], ['park', 252, 262]],
      trees: [['cycad', 4.6, 1.3, [21, 24]], ['tipuana', 1.4, 1.05, [35.5, 60]], ['ficus', 5.4, .8, [27, 67]], ['ficus', 2.7, 1.18, [80, 84.5, 89, 100.5]], ['ficus', 6.4, 1.15, [80, 89, 98, 114, 122, 131, 138]], ['ficus', 1.6, 1.05, [117, 127, 136]], ['ficus', 4.7, .75, [172, 183]], ['cypress', 5.4, .95, [192.6, 194.2]], ['wash', 6.5, 1.25, [197.5, 202.6]], ['ficus', 4.8, .98, [209.5, 215]], ['ficus', 4.8, .55, [244, 250]], ['ficus', 1.7, .95, [237.5]], ['ficus', 4.6, .72, [266.5]], ['date', 3, .5, [276.5]], ['pine', 6, .5, [262, 291]]], boxes: [64, 176, 193] },
    right: { bits: [['hoops', 17, 27], ['rail', 27, 44, .1, 1.7, '#8f9290'], ['gate', 44.5, 49.5, 1.9, '#2b6a40'], ['rub', 51, 62, .5], ['pick', 51, 62, .67, .8, WHITE], ['wall', 63, 68, 1.4, '#a8a196', 'stucco'], ['wall', 70, 82, 1.35, '#b5aa98', 'stucco'], ['gate', 82, 85, 1.35, '#393633'], ['wall', 85, 95.5, 1.4, '#bdb3a1', 'stucco'],
      ['wall', 96, 103, .95, '#c0a183'], ['gate', 103, 107, 1.1, '#b49e86'], ['wall', 107, 121.5, .95, '#c0a183'], ['gate', 121.5, 126.5, 1.05, '#c9c4b8'], ['wall', 126.5, 143, .95, '#c0a183'], ['hedge', 127, 143, .9, .85, 1.1], ['gate', 143.5, 148, 1.05, '#8f8c86'], ['hedge', 157, 167, .1, 1, 1.4], ['hedge', 173, 181, .1, 1, 1.3], ['wall', 184, 195.5, 1, '#cdb795'], ['hedge', 184, 195, .95, .95, 1.2], ['rub', 202, 212, .7], ['pick', 202, 212, .87, .9, WHITE],
      ['wall', 212, 231.5, .85, '#b99d7c'], ['slat', 214, 228, 1.1, .7, '#4c4742'], ['hedge', 214, 231, 1, 1.15, 1.1], ['rub', 236, 246.5, .5], ['hedge', 236, 246, .55, .65, 1.3], ['slat', 258, 284, .2, 1.6, '#8d8378'],
      ['stripes', 16, 30], ['stripes', 70, 94], ['stripes', 104, 124], ['stripes', 146, 154], ['stripes', 194, 202], ['stripes', 258, 270], ['park', 32, 43], ['park', 54, 66], ['park', 128, 143], ['park', 156, 168], ['park', 174, 192], ['park', 206, 230], ['park', 237, 250], ['park', 272, 284]],
      trees: [['ficus', 5.4, .72, [20, 25]], ['ficus', 1.6, 1.05, [32, 37.5]], ['cypress', 6.2, 1, [29]], ['cycad', 6, 1.7, [87, 89.5]], ['ficus', 6.8, .85, [92, 109]], ['queen', 6.4, .8, [134, 153.5]], ['jacaranda', 1.5, 1.08, [160, 176, 222]], ['date', 6.4, .55, [182]], ['ficus', 6, .7, [165, 188, 205, 210, 228]], ['tipuana', 6.5, .85, [192]], ['wash', 5.4, .7, [244]], ['tipuana', 2.2, .85, [239]], ['citrus', 5.4, 1.2, [248.5, 256]], ['cypress', 6.5, 1.35, [287, 290]]], lamps: [132, 170], lattice: [65, 231], poles: [104, 156.5, 197, 268, 284.5], bins: [234, 235.4, 290], boxes: [171.5] } },
];

const where = (x: number, z: number, f: (W: Walk, s: number, t: number) => boolean) => { if (x < -745 || x > -130 || z < 130 || z > 505) return false; return WALKS.some((W) => { const [s, t] = st(W.A, x, z); return f(W, s, t); }); };
/** Simtat HaAdmor miKlivland, the footpath from Ahuza up to the bend of Har Sinai; its top end belongs to harsinai.ts. */
const LANE: Axes = { o: xz(EAST, .3, 82), d: [EAST.d[1], -EAST.d[0]] }, LANE_L = 48;
const inLane = (x: number, z: number, w: number) => { if (x < -170 || x > -120 || z < 140 || z > 215) return false; const [s, t] = st(LANE, x, z); return s > 4 && s < LANE_L && Math.abs(t) < w; };
/** The ground these streets draw for themselves, wall to wall. The lane at 14-24, its corner and the roundabout are not theirs. */
export const walksKeepOut = (x: number, z: number) => inLane(x, z, 4.4) || Math.hypot(x + 709.5, z - 376.4) > 13 && where(x, z, (W, s, t) => s > 0 && s < W.L && t < W.w + W.p[1] + 1.4 && t > -W.w - W.p[0] - 1.4 && !(W.w === 4 && s < 16));
const SOLID = new Set(['rub', 'wall', 'pick', 'slat', 'rail', 'tin', 'hedge', 'gate']);
export const walksBlocked = (x: number, z: number) => (inLane(x, z, 3.4) && !inLane(x, z, 2.2)) || where(x, z, (W, s, t) => { const k = t > 0 ? 1 : 0, d = Math.abs(t) - W.w - W.p[k]; return d > -.4 && d < 1 && (k ? W.right : W.left).bits.some((b) => SOLID.has(b[0]) && s > b[1] && s < b[2]); });
/** Bilu has no line down its middle, whatever the width of the road suggests. */
export const unlined = (x: number, z: number) => where(x, z, (W, s, t) => W.w === 5.2 && s > -4 && s < W.L + 4 && Math.abs(t) < 2.5);

export function walks(): LaneOut {
  const out = blank(), { D } = out, street = streetFor(out);
  for (const W of WALKS) {
    const k = street(W.A, W.w), { P, box } = k, metal = () => D.get('metal');
    for (const [side, S, p] of [[-1, W.left, W.p[0]], [1, W.right, W.p[1]]] as [number, Side, number][]) {
      const T = side * (W.w + p);
      for (const b of S.bits) { const [kind, a, z] = b; switch (kind) {
        case 'rub': k.rub(a, z, T, b[3]); break;
        case 'wall': k.wall(a, z, T, b[3], b[4], b[5]); break;
        case 'pick': k.upright(a, z, T, b[3], b[4], b[5], .1, .05); k.box(metal(), (a + z) / 2, b[3] + b[4] * .25, T + side * .04, z - a, .06, .03, 1); break;
        case 'rail': k.upright(a, z, T, b[3], b[4], b[5], .035, .1); for (const y of [.06, b[4] - .1]) box(metal(), (a + z) / 2, b[3] + y, T, z - a, .05, .05, 1); break;
        case 'tin': k.upright(a, z, T, b[3], b[4], b[5], .16, 0, .03); break;
        case 'slat': k.boards(a, z, T, b[3], b[4], b[5]); break;
        case 'hedge': k.hdg(a, z, T + side * ((b[5] ?? 1) / 2 + .1), b[3], b[4], b[5] ?? 1); break;
        case 'gate': k.gate(a, z, T - side * .13, b[3], b[4], .2); break;
        case 'stripes': k.stripes(a, z, side); break;
        case 'hoops': k.hoops(a, z, side * (W.w + .45)); break;
        case 'park': for (let s = a + 2.6; s < z - 2; s += 5.5) { const h = hash(s, T, 5); if (h < .84) { const v = hash(s, T, 6); k.car(s + (h - .4) * .5, side * (W.w - 1.05), side > 0 ? 0 : Math.PI, v < .5 ? 0 : v < .76 ? 1 : 2, Math.floor(hash(s, T, 7) * CARCOL.length)); } }
      } }
      for (const [sp, back, size, at] of S.trees) for (const s of at) k.pl(sp, s, side * (W.w + back), size * (.94 + hash(s, back) * .2) * (sp === 'ficus' ? 1.14 : sp === 'tipuana' || sp === 'jacaranda' ? 1.08 : 1), back < 3 ? .15 : .1);
      // what grows over every garden wall, between the trees
      for (const b of S.bits) if ((b[0] === 'rub' || b[0] === 'wall') && b[2] - b[1] > 6) for (let s = b[1] + 1.5; s < b[2] - 1; s += 3.1) { const h = hash(s, T, 11); if (h < .62) { const z = .7 + hash(s, T, 12) * .75; k.pl('citrus', s + h, T + side * (.9 + h * .8), z, .35 - z * .8); } }
      for (const s of S.lamps ?? []) k.lamp(s, side);
      for (const s of S.lattice ?? []) k.lattice(s, side * (W.w + 1), true);
      for (const s of S.poles ?? []) { const m = metal(), t = side * (W.w + .7); k.pole(s, t, 8.6, .12, '#6f5a48'); m.col = lin('#6f5a48'); box(m, s, 7.9, t, .1, .1, 1.7, 1); m.col = lin('#4a3a30'); for (const o of [-.75, 0, .75]) box(m, s, 8, t + o, .07, .2, .07, 1); }
      for (const s of S.bins ?? []) k.bin(s, side * (W.w + p - .55), side > 0 ? 0 : Math.PI);
      for (const s of S.boxes ?? []) { const m = metal(); m.col = lin('#d5d3ca'); box(m, s, .17, side * (W.w + p - .4), .95, 1.35, .42, 1); m.col = lin('#aaa89f'); box(m, s, .2, side * (W.w + p - .62), .02, 1.25, .02, 1); }
      // the wires, pole to pole
      const up = [...(S.poles ?? []), ...(S.lattice ?? [])].sort((a, b) => a - b), m = metal(); m.col = lin('#24272a');
      for (let i = 0; i + 1 < up.length; i++) for (const o of [-.75, 0, .75]) { const n = 7, t = side * (W.w + .8) + o; for (let q = 0; q < n; q++) { const y = (u: number) => 8.2 - Math.sin(u * Math.PI) * .55, s = (u: number) => up[i] + (up[i + 1] - up[i]) * u, a = P(s(q / n), y(q / n), t), c = P(s((q + 1) / n), y((q + 1) / n), t); m.quad(a, c, [c[0], c[1] + .022, c[2]], [a[0], a[1] + .022, a[2]]); m.quad(c, a, [a[0], a[1] + .022, a[2]], [c[0], c[1] + .022, c[2]]); } }
    }
  }
  { // Kikar Moshe Dayan's green: the recycling bins by the park, between the last garden and the bus stop
    const k = street(WALKS[2].A, 5.3), m = D.get('metal'); for (const [s, c] of [[61, '#c65a35'], [63.2, '#2c5f5c'], [65.4, '#c65a35'], [67.6, '#2350a4']] as [number, string][]) { m.col = lin(c); k.box(m, s, .17, -9.6, 1.25, 1.35, 1.05, 1); k.box(m, s, 1.52, -9.6, .95, .28, .8, 1); m.col = lin('#15181a'); k.box(m, s, 1.1, -9.05, .4, .22, .04, 1); } }
  { // the Cleveland lane: red brick between kurkar walls and clipped hedges, old trees leaning over it
    const k = street(LANE, 2.4); k.flat('brick', 4.6, LANE_L + 4, -2.4, 2.4, .196, 2.4); for (const t of [-2.6, 2.6]) { k.rub(9, LANE_L, t, .55); k.hdg(9, LANE_L, t + Math.sign(t) * .6, .6, .75, 1.1); }
    k.lamp(12, 1); k.lamp(36, 1); k.put('bench', 7.5, -5, 0, .17);
    for (const [sp, s, t, z] of [['ficus', 8, -5.4, 1], ['cypress', 15, -5.8, 1.35], ['ficus', 22, -5.2, 1.05], ['ficus', 34, -5.6, 1], ['ficus', 11, 5.2, .95], ['tipuana', 20, 5.6, 1.05], ['ficus', 30, 5.4, 1], ['cypress', 41, 5.4, 1.2]] as [Species, number, number, number][]) k.pl(sp, s, t, z); }
  { // Ahuza. s metres east of Moshe Dayan along the southern carriageway; south kerb at t = 3.5, north kerb at t = -16.2.
    const A: Axes = { o: [-600, 93], d: [.9677, .2519] }, k = street(A, 3.5), N = -16.2;
    const rows: [Species, number, number, number[]][] = [
      // south: a dark unbroken line of ficus over the benches, then flats behind hedges, the pines and olives by Herzl
      ['ficus', 5.4, 1.15, [38, 47, 56, 65, 74, 83, 92]], ['ficus', 10.5, 1.1, [34, 43, 52, 61, 70, 79, 88]], ['jacaranda', 5.2, 1, [142, 152, 163, 174, 186]], ['ficus', 9.6, .8, [150, 170, 192, 206]], ['ficus', 5.6, 1.05, [222, 232, 243, 254]], ['ficus', 10.5, 1, [226, 238, 249, 260, 268]], ['wash', 12, 1.1, [246, 251, 264]], ['cypress', 11, 1.3, [257]], ['ficus', 5.6, 1, [296, 306, 317, 328, 338]], ['ficus', 10.5, .95, [301, 312, 323, 334]], ['ficus', 9.5, .75, [414, 436]], ['ficus', 9, .85, [444, 451]], ['cypress', 10.5, .75, [405, 410, 422, 428, 458]], ['queen', 10.5, .8, [402, 440]],
      // north: big old ficus with palms between, the washingtonias by HaRav Seadia, tall pines before the Cleveland lane
      ['tipuana', N - 3.6, 1.12, [46, 55, 64, 73]], ['ficus', N - 7, .95, [42, 51, 60, 69, 78]], ['ficus', N - 2.4, 1.05, [180, 189, 199, 208]], ['ficus', N - 7, .9, [184, 194]], ['date', N - 6, .85, [203]], ['cypress', N - 7.5, .8, [172, 175, 178]], ['cypress', N - 5.5, 1.45, [299, 309, 320]], ['ficus', N - 5, .9, [304, 315, 326, 333]], ['wash', N - 4.2, .82, [352, 355, 358, 361, 364.5]], ['tipuana', N - 6, .85, [392, 404]],
      ['cypress', N - 5.6, 1.5, [428, 437, 443, 449, 456]], ['ficus', N - 7.5, 1.1, [432, 440, 447, 454, 461]], ['wash', N - 5, .55, [439, 446, 447.6, 450.5]], ['cypress', N - 4.8, 1.35, [472, 476]]];
    for (const [sp, t, z, at] of rows) for (const s of at) if (!inLane(...xz(A, s, t), 3.4)) k.pl(sp, s, t, z * (.93 + hash(s, t) * .14), .15);
    for (const [a, b, h] of [[33, 95, 1.1], [142, 212, 1.2], [224, 270, 1.2], [294, 342, 1.3], [398, 412, .9]]) k.hdg(a, b, 8.4, .1, h, 1.2);
    for (const [a, b, h] of [[40, 82, .9], [170, 211, 1.1], [296, 338, 1.5]]) k.hdg(a, b, N - 5.2, .1, h, 1.2);
    k.wall(18, 40, N - 5, .8, '#cbb594'); k.boards(18, 40, N - 5, 1, .8, '#6d6257'); k.wall(262, 294, N - 5, 1, '#d3c0a0');
    k.wall(414, 431, N - 4.4, .85, '#efeeea', 'stucco'); for (const s of [434, 439.5]) k.put('bench', s, N - 3, 0, .17); k.wall(432, 462, N - 4, .16, '#cfc0a2');
  }
  return out;
}

// ---------------------------------------------------------------- the middle of Ahuza
/** Between Moshe Dayan and HaSharon the median is not a hedge but lawn, seasonal flowers and low shrubs, changing every few dozen metres. */
export const flowerMedian = (x: number, z: number) => x > -640 && x < -62 && Math.abs(z - (93 + (x + 600) * .2603)) < 26;
export function median(D: Batches, pl: (k: Species, x: number, z: number, s: number, y?: number) => void, put: (k: string) => void, x: number, z: number, ax: number, az: number, W: number, run: number) {
  const s = (x + 600) * .9677 + (z - 93) * .2519, bx = -az, bz = ax, zone = s < 22 || (s > 30 && s < 98) || (s > 112 && s < 138) || (s > 250 && s < 262) || (s > 456 && s < 500) ? 'flower' : s < 216 ? 'lawn' : s < 250 ? 'herb' : s < 345 ? 'low' : s < 400 ? 'reed' : 'shrub', w = Math.min(W - .9, 5);
  const at = (u: number, v: number): [number, number] => [x + ax * u + bx * v, z + az * u + bz * v];
  if (zone === 'herb') { const b = D.get('hedge'); for (let i = 0; i < 3; i++) { const v = (i - 1) * w * .3, [X, Z] = at((hash(x, z, i) - .5) * .8, v), r = .42 + hash(i, x, z) * .22, q = .85 + hash(z, i, 2) * .3; b.col = [q * 1.5, q * 1.45, q * 1.6]; b.add(new THREE.IcosahedronGeometry(r, 2), new THREE.Matrix4().makeScale(1.35, .8, 1.2).setPosition(X, .3, Z)); } b.col = [1, 1, 1]; }
  if (zone !== 'lawn' && zone !== 'reed' && zone !== 'herb') { const b = D.get('flags'), n = Math.round(w * (zone === 'flower' ? 26 : 20)); for (let i = 0; i < n; i++) { const h = hash(x + i, z, 1), v = (hash(x, z + i, 2) - .5) * w * .8, [X, Z] = at((h - .5) * 2, v), y = .2, H = (zone === 'flower' ? .22 : .3) + hash(i, x, 3) * .2, c = zone === 'low' ? (hash(i, z, 4) < .6 ? '#a8607f' : '#c98a52') : zone === 'shrub' ? (hash(i, z, 4) < .35 ? '#d98a33' : '#5b8238') : v > w * .12 ? '#c2264a' : v > -w * .26 ? '#eccb2a' : hash(i, z, 4) < .5 ? '#eccb2a' : '#c2264a', g = lin(hash(i, x, 8) < .5 ? '#4f7a34' : '#6b8f45'), f = lin(c), a = hash(i, 5) * 3.14, cx = Math.cos(a) * .042, cz = Math.sin(a) * .042;
      for (const q of [1, -1]) { b.col = g; for (const o of [-1.4, 0, 1.4]) { const u = X + cx * o, r = Z + cz * o; b.quad([u - cx * q * .35, y, r - cz * q * .35], [u + cx * q * .35, y, r + cz * q * .35], [u + cx * (q * .3 + o * .5), y + H * .8, r + cz * (q * .3 + o * .5)], [u - cx * (q * .3 - o * .5), y + H * .8, r - cz * (q * .3 - o * .5)]); }
        b.col = f; for (const o of [-1.5, 0, 1.5]) { const u = X + cx * o, r = Z + cz * o, h = y + H * (.62 + hash(X * 9, o, i) * .3); b.quad([u, h, r], [u + cx * q * .55, h + .035, r + cz * q * .55], [u, h + .085, r], [u - cx * q * .55, h + .035, r - cz * q * .55]); } } } }
  if (zone === 'reed' || zone === 'low') { for (let i = 0; i < (zone === 'reed' ? 4 : 1); i++) { const [X, Z] = at((i % 2) - .5, (hash(x + i, z, 6) - .5) * w * .7); pl('reed', X, Z, zone === 'reed' ? .85 + hash(X, Z) * .3 : .4 + hash(X, Z) * .2, .15); } if (zone === 'low' && run % 24 === 12) pl('citrus', x, z, .55, .15); }
  if (zone === 'shrub') { for (const v of [-.24, .24]) { const [X, Z] = at((hash(x, z, v * 9) - .5) * .8, v * w); pl('citrus', X, Z, .34 + hash(X, Z) * .14, -.22); } if (run % 14 === 6) pl('cypress', x, z, .36, .15); }
  if (zone === 'lawn' ? run % 16 === 8 : zone === 'flower' && run % 24 === 16 && s > 60) pl('date', x, z, .9 + hash(x, z, 2) * .2, .15);
  if (run % 36 === 24) put('lampTwin');
}
