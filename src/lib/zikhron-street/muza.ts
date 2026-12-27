// The block on the corner of HaNadiv and Jabotinsky, and the parking lot behind it. The outline, the two tiled roofs and the
// rows of parking are traced from the overhead photo; the walls are a guess.
import * as THREE from 'three';
import { building, type Bld, type Heater, type Sign } from '../raanana-street/buildings';
import { Batches, lin, type V3 } from '../raanana-street/mesh';
import { blank, type LaneOut } from '../raanana-street/lane';
import { hash } from '../raanana-street/textures';
import { BACK, OX } from './spot';

export const muzaBlocked = (x: number, z: number) => (x > -18.2 && x < 12.7 && z > -5.5 && z < BACK + .25) || (x > 1.3 && x < 12.7 && z > -16.2 && z < 0);

export function muza(H: (x: number, z: number) => number): LaneOut {
  const out = blank(), { B, D } = out, at = (x: number, z: number) => H(x + OX, z), rect = (x0: number, z0: number, x1: number, z1: number) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].flatMap(([x, z]) => [Math.round((x + OX) * 10), Math.round(z * 10)]);
  const F = at(-2.6, BACK) + .2, signs: Sign[] = [], heat: Heater[] = [];
  const wing = (b: Bld, y: number) => { const b2 = new Batches(), d2 = new Batches(); building(b2, d2, b, signs, heat, (x) => (x > OX + 10 ? 2 : 30)); for (const [from, to] of [[b2, B], [d2, D]] as const) for (const [k, q] of from.m) { const t = to.get(k), n = t.p.length / 3; for (let i = 0; i < q.p.length; i += 3) t.p.push(q.p[i], q.p[i + 1] + y, q.p[i + 2]); t.n.push(...q.n); t.u.push(...q.u); t.c.push(...q.c); for (const v of q.ix) t.ix.push(v + n); } };
  wing({ t: 1, h: 68, p: [rect(-18, -5.3, 7, BACK)], r: 1, hp: 1, rc: 104, wc: [96, 90, 77] }, F); const E = at(13.5, -4) + .15; wing({ t: 3, h: Math.round((F + 6.8 - E) * 10), p: [rect(1.5, -16, 12.5, BACK - .05)], r: 1, hp: 1, rc: 104, wc: [96, 90, 77] }, E);
  const box = (k: string, col: V3, x: number, y: number, z: number, w: number, h: number, d: number, tex = 2) => { const b = D.get(k); b.col = col; b.box(x + OX, y, z, 1, 0, w, h, d, tex); };
  box('rubble', [1, .97, .9], -7.5, F - 3.4, (BACK - 5.3) / 2, 20.9, 3.4, BACK + 5.3 - .1, 2.2); box('rubble', [1, .97, .9], 7, at(13.5, -4) - 3.3, (BACK - 16) / 2, 10.9, 3.4, BACK + 16 - .1, 2.2);

  // ---- the back wall
  const z = BACK + .06; box('stucco', [.96, .9, .77], -2.75, F - .3, z, 30.5, 3.45, .16, 4); box('stucco', [.96, .9, .77], 5, F - 2.6, z, 15, 2.4, .16, 4);
  for (const x of [-15.5, -12, -8.5, -5, -1.5, 2, 7, 10.3]) { box('winDark', [.6, .72, .8], x, F + 1.1, z + .06, 1.3, 1.15, .06); box('metal', lin('#e9e7e0'), x, F + 1.02, z + .1, 1.44, .07, .12); box('metal', lin('#e9e7e0'), x, F + 2.25, z + .1, 1.44, .07, .1); box('metal', lin('#e9e7e0'), x, F + 1.05, z + .11, .05, 1.25, .05); }
  const sign = (x: number, y: number, d: number, sw: number, sh: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, turn = 0) => { const c = document.createElement('canvas'), k = 1024 / Math.max(sw, sh); c.width = Math.round(sw * k); c.height = Math.round(sh * k); draw(c.getContext('2d')!, c.width, c.height); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshStandardMaterial({ map: tx, roughness: .5 })); m.position.set(x + OX, y, d); m.rotation.y = turn; out.signs.push(m); };

  // ---- the lot: rows of cars and painted bays, where the overhead photo has them
  const paint = D.get('paint'); paint.col = [1, 1, 1]; const strip = (xa: number, za: number, xb: number, zb: number) => { const L = Math.hypot(xb - xa, zb - za), nx = -(zb - za) / L * .06, nz = (xb - xa) / L * .06, Q = (x: number, q: number): V3 => [x + OX, at(x, q) + .055, q]; paint.quad(Q(xa - nx, za - nz), Q(xa + nx, za + nz), Q(xb + nx, zb + nz), Q(xb - nx, zb - nz), 0, 0, L * .3, .05); };
  const row = (x: number, q: number, dx: number, dz: number, n: number, nose: number, skip: number[] = []) => { for (let i = 0; i <= n; i++) { const X = x + dx * 2.55 * i, Z = q + dz * 2.55 * i; strip(X - dz * 2.3 - dx * 1.27, Z - dx * 2.3 - dz * 1.27, X + dz * 2.3 - dx * 1.27, Z + dx * 2.3 - dz * 1.27); if (i === n || skip.includes(i) || hash(X, Z) < .1) continue; const v = hash(Z, X, 3); out.cars.push({ x: X + OX + (hash(X, 1) - .5) * .2, z: Z + (hash(Z, 2) - .5) * .4, a: nose + (hash(X, Z, 5) < .25 ? Math.PI : 0), kind: v < .5 ? 0 : v < .78 ? 1 : v < .96 ? 2 : 3, col: Math.floor(hash(Z, X, 4) * 23), y: .03 }); } };
  const NS = Math.PI / 2; row(-16.6, 13.7, 1, 0, 11, NS); row(-16.6, 24, 1, 0, 7, NS); row(-16.6, 28.7, 1, 0, 7, NS); row(-11.2, 37, 1, 0, 6, NS); row(-25.8, 33, 0, 1, 5, 0); row(-31.5, 16, 0, 1, 6, 0); row(-31.5, 38, 0, 1, 3, 0);
  for (const [x, q, s] of [[11.8, 25, 1.15], [11.5, 32.5, 1.25], [3, 28, 1.1], [-14, 45.5, .9], [-31, 59, .95], [-29.5, 70, 1.25], [-30, 80, 1.1]]) out.plants.push({ k: 'ficus', x: x + OX, y: at(x, q) + .15, z: q, s, r: hash(x, q) });
  for (const [x, q] of [[9, 22.5], [15, 23], [9.5, 35.5], [15.4, 35], [-33, 64], [-27, 66], [-27, 76], [-33, 74]]) out.plants.push({ k: 'citrus', x: x + OX, y: at(x, q) + .15, z: q, s: .45, r: hash(q, x) });
  for (const [x, q, a] of [[4.6, 31.5, 0], [-18, 33, 1.57]]) out.puts.push({ k: 'lamp', x: x + OX, y: at(x, q), z: q, a });
  for (const [x, q] of [[-13.5, 9.7], [-14.7, 9.7]]) out.puts.push({ k: 'wheelie', x: x + OX, y: at(x, q) + .17, z: q, a: 0 });
  // the blue P at the mouth of the lot
  box('metal', lin('#8b9296'), 16.9, at(16.9, 10), 10, .07, 2.9, .07); sign(16.9, at(16.9, 10) + 2.6, 10 - .05, .6, .6, (g, w2, h) => { g.fillStyle = '#1c56b4'; g.fillRect(0, 0, w2, h); g.fillStyle = '#fff'; g.font = `700 ${h * .8}px Rubik, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', w2 / 2, h * .55); }, Math.PI);
  return out;
}
