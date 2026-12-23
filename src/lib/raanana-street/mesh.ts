import * as THREE from 'three';

export type V3 = [number, number, number];
/** Accumulates triangles for one material; one Batch becomes one draw call. */
export class Batch {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; ix: number[] = [];
  col: V3 = [1, 1, 1];
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(...this.col); return this.p.length / 3 - 1;
  }
  /** a,b,c,d counter-clockwise seen from the front. */
  quad(a: V3, b: V3, c: V3, d: V3, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.vert(...a, nx, ny, nz, u0, v0); this.vert(...b, nx, ny, nz, u1, v0); this.vert(...c, nx, ny, nz, u1, v1); this.vert(...d, nx, ny, nz, u0, v1);
    this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Box on a local frame: o = centre of the base, (ax,az) = unit x axis in plan; s = texture metres per repeat. */
  box(ox: number, oy: number, oz: number, ax: number, az: number, w: number, h: number, d: number, s = 2, bottom = true) {
    const bx = -az, bz = ax, P = (x: number, y: number, z: number): V3 => [ox + ax * x + bx * z, oy + y, oz + az * x + bz * z];
    const X = w / 2, Z = d / 2, W = w / s, H = h / s, D = d / s;
    this.quad(P(-X, 0, Z), P(X, 0, Z), P(X, h, Z), P(-X, h, Z), 0, 0, W, H);
    this.quad(P(X, 0, -Z), P(-X, 0, -Z), P(-X, h, -Z), P(X, h, -Z), 0, 0, W, H);
    this.quad(P(X, 0, Z), P(X, 0, -Z), P(X, h, -Z), P(X, h, Z), 0, 0, D, H);
    this.quad(P(-X, 0, -Z), P(-X, 0, Z), P(-X, h, Z), P(-X, h, -Z), 0, 0, D, H);
    this.quad(P(-X, h, Z), P(X, h, Z), P(X, h, -Z), P(-X, h, -Z), 0, 0, W, D);
    if (bottom) this.quad(P(-X, 0, -Z), P(X, 0, -Z), P(X, 0, Z), P(-X, 0, Z), 0, 0, W, D);
  }
  /** Flat polygon (outer ring then holes, decimetres) at height y, world-space UVs. */
  poly(rings: number[][], y: number, s: number) {
    const R = rings.map((r) => { const o: THREE.Vector2[] = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i] / 10, r[i + 1] / 10)); return o; });
    if (R[0].length < 3) return;
    const tris = THREE.ShapeUtils.triangulateShape(R[0], R.slice(1)), pts = R.flat(), base = this.p.length / 3;
    for (const p of pts) this.vert(p.x, y, p.y, 0, 1, 0, p.x / s, p.y / s);
    for (const [a, b, c] of tris) { const A = pts[a], B = pts[b], C = pts[c]; const up = (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) > 0; this.ix.push(base + a, base + (up ? b : c), base + (up ? c : b)); }
  }
  add(g: THREE.BufferGeometry, m: THREE.Matrix4) {
    const q = g.clone().applyMatrix4(m), P = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv, base = this.p.length / 3;
    for (let i = 0; i < P.count; i++) this.vert(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    if (q.index) for (let i = 0; i < q.index.count; i++) this.ix.push(base + q.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(base + i);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.ix); return g;
  }
}
export class Batches {
  m = new Map<string, Batch>();
  get(k: string) { let b = this.m.get(k); if (!b) this.m.set(k, b = new Batch()); return b; }
}
export const lin = (hex: string): V3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
