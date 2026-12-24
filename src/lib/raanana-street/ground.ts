import { Batch, Batches } from './mesh';
import { hash } from './textures';

const WALK = .17;
export interface Spot { x: number; z: number; a: number }
/** Everything flat, plus kerbs, garden walls and hedges. Returns where plants and cars can go. */
export function ground(B: Batches, D: Batches, c: any, avoid: (x: number, z: number) => boolean, brick = false) {
  for (const p of c.a ?? []) B.get('asphalt').poly(p, .03, 6);
  // Off the main road the pavements are a faded brick red.
  const pav = B.get('pavers'), main = !brick && (c.r ?? []).some((r: any) => r[0] === 2); pav.col = main ? [1, 1, 1] : [.7, .54, .46]; for (const p of c.w ?? []) pav.poly(p, WALK, 2.4); pav.col = [1, 1, 1];
  for (const p of c.l ?? []) B.get('brick').poly(p, .042, 2.4);
  for (const p of c.d ?? []) B.get('sett').poly(p, WALK, 1.6);
  for (const p of c.g ?? []) B.get('grass').poly(p, .1, 5);
  for (const p of c.f ?? []) B.get('grass').poly(p, .02, 9);
  for (const [kind, p] of c.i ?? []) { const b = B.get(kind === 0 ? 'pavers' : 'grass'), was = b.col; if (kind) b.col = [.8, .72, .66]; b.poly(p, .19, kind === 0 ? 2.4 : 4); b.col = was; }

  const kb = B.get('kerb');
  for (const [paint, l] of c.k ?? []) {
    let s = 0; const v0 = 1 - (paint + .96) / 5, v1 = 1 - (paint + .04) / 5, n = l.length / 2, P: [number, number, number, number][] = [];
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = l[b * 2] - l[a * 2], dz = l[b * 2 + 1] - l[a * 2 + 1], q = Math.hypot(dx, dz) || 1; P.push([l[i * 2] / 10, l[i * 2 + 1] / 10, dz / q, -dx / q]); }
    for (let i = 0; i + 1 < n; i++) { const [x0, z0, a, b] = P[i], [x1, z1, c1, d1] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0), u0 = s / 2, u1 = (s + L) / 2, t = .22, h = WALK + .025; s += L; const vm = (v0 + v1) / 2;
      kb.quad([x0, 0, z0], [x1, 0, z1], [x1, h, z1], [x0, h, z0], u0, v0, u1, vm); kb.quad([x0, h, z0], [x1, h, z1], [x1 + c1 * t, h, z1 + d1 * t], [x0 + a * t, h, z0 + b * t], u0, vm, u1, v1); kb.quad([x1 + c1 * t, 0, z1 + d1 * t], [x0 + a * t, 0, z0 + b * t], [x0 + a * t, h, z0 + b * t], [x1 + c1 * t, h, z1 + d1 * t], u1, vm, u0, v1); }
  }
  // Garden walls and clipped hedges along the plots. Style changes every few metres of street, as it does.
  for (const l of c.e ?? []) for (let i = 0; i + 3 < l.length; i += 2) {
    const x0 = l[i] / 10, z0 = l[i + 1] / 10, x1 = l[i + 2] / 10, z1 = l[i + 3] / 10, L = Math.hypot(x1 - x0, z1 - z0), ax = (x1 - x0) / L, az = (z1 - z0) / L, k = Math.max(1, Math.round(L / 9));
    for (let q = 0; q < k; q++) { const w = L / k, m = (q + .5) * w, x = x0 + ax * m, z = z0 + az * m, v = hash(Math.round(x / 14), Math.round(z / 14)); if (hash(x, z) < .17 || avoid(x, z)) continue;
      const nb = hash(Math.round(x / 14), Math.round(z / 14), 2);
      if (v < .58) { // kurkar rubble below; above it a white picket fence, timber slats, green railings, a hedge, or nothing
        const rb = D.get('rubble'), H = .55 + nb * .5; rb.col = [1, 1, 1]; rb.box(x, 0, z, ax, az, w, H, .34, 2.2); const mt = D.get('metal');
        if (v < .14) { mt.col = [.86, .86, .84]; for (let s = -w / 2 + .1; s < w / 2; s += .17) mt.box(x + ax * s, H, z + az * s, ax, az, .11, .85, .03, 1); mt.box(x, H + .2, z, ax, az, w, .07, .06, 1); mt.box(x, H + .6, z, ax, az, w, .07, .06, 1); }
        else if (v < .28) { mt.col = nb < .5 ? [.17, .085, .045] : [.72, .71, .68]; for (let y = 0; y < 7; y++) mt.box(x, H + .06 + y * .155, z, ax, az, w, .125, .035, 1); for (const s of [-w / 2 + .05, 0]) mt.box(x + ax * s, H, z + az * s, ax, az, .07, 1.16, .07, 1); if (nb > .3) hedge(D.get('hedge'), x - az * .7, 0, z + ax * .7, ax, az, w, H + 1.5 + nb * .6, .8); }
        else if (v < .34) { mt.col = [.02, .09, .07]; for (let s = -w / 2 + .1; s < w / 2; s += .16) mt.box(x + ax * s, H, z + az * s, ax, az, .035, 1.2, .035, 1); mt.box(x, H + 1.1, z, ax, az, w, .05, .05, 1); mt.box(x, H + .1, z, ax, az, w, .05, .05, 1); hedge(D.get('hedge'), x - az * .6, 0, z + ax * .6, ax, az, w, H + 1.3, .7); }
        else if (v < .52) hedge(D.get('hedge'), x, H, z, ax, az, w, .7 + nb * .9, .7); }
      else if (v < .78) { const wb = D.get(nb < .3 ? 'stone' : 'stucco'); wb.col = nb < .3 ? [.93, .89, .8] : [.96, .93, .86]; wb.box(x, 0, z, ax, az, w, .75, .22, 4, false); wb.box(x, .75, z, ax, az, w, .07, .32, 4); if (nb > .2) hedge(D.get('hedge'), x, .8, z, ax, az, w, .75, .6); }
      else hedge(D.get('hedge'), x, 0, z, ax, az, w, 1.35, .8); }
  }
}
/** A clipped hedge: bevelled top, sides pushed in and out a little so the silhouette is not a box. */
export function hedge(b: Batch, x: number, y: number, z: number, ax: number, az: number, w: number, h: number, d: number) {
  const n = Math.max(1, Math.round(w / .8)), bx = -az, bz = ax, ring = (i: number) => { const u = -w / 2 + w * i / n, px = x + ax * u, pz = z + az * u, r = (k: number) => (hash(px * 3.1, pz * 3.7, k) - .5) * .34; return [[-d / 2 + r(1), 0], [-d / 2 + r(2), h * .82], [-d / 2 + .14, h + r(3)], [d / 2 - .14, h + r(4)], [d / 2 + r(5), h * .82], [d / 2 + r(6), 0]].map(([v, yy]) => [px + bx * v, y + yy, pz + bz * v] as [number, number, number]); };
  const V = [0, h * .82, h, h + d - .28, 2 * h + d - .4, 3 * h].map((v) => v / 1.6); b.col = [1, 1, 1];
  for (let i = 0; i < n; i++) { const q = .8 + hash(x + i * 1.7, z - i * 2.3, 8) * .34; b.col = [q * (.95 + hash(i, x, 3) * .2), q, q * .9]; const A = ring(i), C = ring(i + 1), u0 = w * i / n / 1.6, u1 = w * (i + 1) / n / 1.6; for (let k = 0; k < 5; k++) b.quad(C[k], A[k], A[k + 1], C[k + 1], u1, V[k], u0, V[k + 1]); if (i === 0) b.quad(A[5], A[4], A[1], A[0], 0, 0, d / 1.6, h / 1.6); if (i === n - 1) b.quad(C[0], C[1], C[4], C[5], 0, 0, d / 1.6, h / 1.6); }
}
/** Road paint: lane dashes, zebra crossings, stop lines. */
export function markings(b: Batch, c: any) {
  b.col = [1, 1, 1]; const Y = .042;
  const strip = (x: number, z: number, ax: number, az: number, w: number, d: number) => { const bx = -az, bz = ax, X = w / 2, Z = d / 2, P = (u: number, v: number): [number, number, number] => [x + ax * u + bx * v, Y, z + az * u + bz * v]; b.quad(P(-X, Z), P(X, Z), P(X, -Z), P(-X, -Z), x * .2, z * .2, x * .2 + w * .3, z * .2 + d * .3); };
  for (const [one, l] of c.m ?? []) for (let i = 0; i + 3 < l.length; i += 2) { const x0 = l[i] / 10, z0 = l[i + 1] / 10, x1 = l[i + 2] / 10, z1 = l[i + 3] / 10, L = Math.hypot(x1 - x0, z1 - z0), ax = (x1 - x0) / L, az = (z1 - z0) / L; if (one) for (let s = 1.5; s < L - 1; s += 6) strip(x0 + ax * (s + 1), z0 + az * (s + 1), ax, az, 2.2, .14); else strip((x0 + x1) / 2, (z0 + z1) / 2, ax, az, L, .13); }
  for (const [x, z, a, w] of c.crossing ?? []) { const ax = Math.cos(a / 1000), az = Math.sin(a / 1000), W = w / 10; for (let s = -W / 2 + .5; s < W / 2 - .2; s += 1) strip(x / 10 - az * s, z / 10 + ax * s, ax, az, 3.4, .5); }
  for (const [x, z, a, w, one] of c.traffic_signals ?? []) { if (!one) continue; const ax = Math.cos(a / 1000), az = Math.sin(a / 1000), W = w / 10; strip(x / 10 - ax * 11, z / 10 - az * 11, ax, az, .4, W - .6);
    for (const s of [-W / 4, W / 4]) { const ox = x / 10 - ax * 19 - az * s, oz = z / 10 - az * 19 + ax * s; strip(ox, oz, ax, az, 2.6, .15); const T = (u: number, v: number): [number, number, number] => [ox + ax * u - az * v, Y, oz + az * u + ax * v]; b.quad(T(1.2, .42), T(2.4, 0), T(2.4, 0), T(1.2, -.42)); } }
}
