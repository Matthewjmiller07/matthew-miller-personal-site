// Zikhron Ya'akov: Ra'anana's street engine, laid over a real hill.
import * as THREE from 'three';
import { World } from '../raanana-street/world';
import { building, type Bld, type Heater, type Sign } from '../raanana-street/buildings';
import { Batches } from '../raanana-street/mesh';
import { home, homeBlocked } from './home';
import { muza, muzaBlocked } from './muza';
import { OX, routes } from './spot';

/** Lifts the whole town so that no ground is below zero. */
const UP = 90;
interface Heights { near: number[]; far: number[] }
const grid = (a: number[], half: number, step: number) => { const n = 2 * half / step + 1; return (x: number, z: number) => { const u = Math.max(0, Math.min(n - 1.001, (x + half) / step)), v = Math.max(0, Math.min(n - 1.001, (z + half) / step)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * n + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + n] * (1 - f) + a[k + n + 1] * f) * g; }; };

export class Hill extends World {
  ground: (x: number, z: number) => number;
  constructor(canvas: HTMLCanvasElement, city: any, low: boolean) {
    super(canvas, city, low); const h = city.h as Heights, near = grid(h.near, 720, 16), far = grid(h.far, 1440, 48);
    this.ground = (x, z) => { x -= OX; return UP + (Math.abs(x) < 720 && Math.abs(z) < 720 ? near(x, z) : far(x, z)); };
    this.places = [{ x: OX, z: 0, r: 420, make: () => muza(this.ground) }, { x: OX - 20, z: 60, r: 420, make: () => home(this.ground) }];
  }
  protected level(x: number, z: number) { return this.ground(x, z); }
  floor(x: number, z: number) { return super.floor(x, z) + this.ground(x, z); }
  blocked(x: number, z: number) { return muzaBlocked(x - OX, z) || homeBlocked(x - OX, z) || super.blocked(x, z); }

  /** No Yad LaBanim here. Instead, the hill itself: fine under the town, coarse out to the horizon. */
  protected landmark() {
    this.plain.visible = false; const sheet = (half: number, step: number, drop: (x: number, z: number) => number, col: string, rep: number) => {
      const n = 2 * half / step, g = new THREE.PlaneGeometry(2 * half, 2 * half, n, n).rotateX(-Math.PI / 2), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setXYZ(i, x + OX, this.ground(x + OX, z) - drop(x, z), z); U.setXY(i, x / rep, z / rep); } g.computeVertexNormals();
      const src = this.mats.soil as THREE.MeshStandardMaterial, m = this.std({ map: src.map!, normalMap: src.normalMap!, roughnessMap: src.roughnessMap! }, { vertexColors: false, color: col }, .3); const q = new THREE.Mesh(g, m); q.receiveShadow = true; this.scene.add(q); };
    sheet(600, 8, () => .07, '#fff2d6', 7); sheet(1440, 48, (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 620 ? 7 : .4), '#dfe0b4', 16);
  }

  /** A building stands level. Its floor is near the uphill side, on a stone footing that shows on the downhill one. */
  protected erect(B: Batches, D: Batches, b: Bld, signs: Sign[], heat: Heater[]) {
    const r = b.p[0]; let lo = Infinity, hi = -Infinity; for (let i = 0; i < r.length; i += 2) { const h = this.ground(r[i] / 10, r[i + 1] / 10); lo = Math.min(lo, h); hi = Math.max(hi, h); } const y = lo + (hi - lo) * .6, b2 = new Batches(), d2 = new Batches(), s2: Sign[] = [], h2: Heater[] = [];
    building(b2, d2, b, s2, h2, this.roadDist);
    if (b.t !== 7 && hi - lo > .15) { const f = b2.get('rubble'), n = r.length / 2; f.col = [1, .97, .9]; let a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } for (let i = 0; i < n; i++) { let p = i, q = (i + 1) % n; if (a > 0) [p, q] = [q, p]; const x0 = r[p * 2] / 10, z0 = r[p * 2 + 1] / 10, x1 = r[q * 2] / 10, z1 = r[q * 2 + 1] / 10, L = Math.hypot(x1 - x0, z1 - z0), k = lo - y - .4; f.quad([x0, k, z0], [x1, k, z1], [x1, 0, z1], [x0, 0, z0], 0, 0, L / 2.2, -k / 2.2); } }
    // Everything is lifted by the ground under each vertex in make(); taking that off here leaves the building level.
    for (const [from, to] of [[b2, B], [d2, D]] as const) for (const [k, q] of from.m) { const t = to.get(k), base = t.p.length / 3; for (let i = 0; i < q.p.length; i += 3) t.p.push(q.p[i], q.p[i + 1] + y - this.ground(q.p[i], q.p[i + 2]), q.p[i + 2]); for (const v of q.n) t.n.push(v); for (const v of q.u) t.u.push(v); for (const v of q.c) t.c.push(v); for (const v of q.ix) t.ix.push(v + base); }
    for (const s of s2) signs.push({ ...s, y: s.y + y - this.ground(s.x, s.z) }); for (const h of h2) heat.push({ ...h, y: h.y + y - this.ground(h.x, h.z) });
  }
  protected make(key: string) {
    super.make(key); const c = this.chunks.get(key)!, lot = (x: number, z: number) => x > OX - 39 && x < OX + 17.6 && z > 8 && z < 53.5 || x > OX - 24.5 && x < OX - 11 && z > 50 && z < 91;
    c.plants = c.plants.filter((p) => !lot(p.x, p.z)); c.puts = c.puts.filter((p) => !lot(p.x, p.z) || p.k === 'shelter' || p.k === 'stop' || p.k === 'dud');
    c.plants = c.plants.filter((p) => !routes.some((r) => r.way.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 1.3)));
    c.cars = c.cars.filter((p) => !lot(p.x, p.z) && Math.hypot(p.x - OX - 20, p.z + 27) > 11 && !routes.some((r) => r.way.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 1.9)));        // nobody parks in a junction, or in the way
    for (const g of [c.group, c.detail]) g.traverse((o) => { const p = (o as THREE.Mesh).geometry?.attributes.position; if (!p) return; const a = p.array as Float32Array; for (let i = 0; i < a.length; i += 3) a[i + 1] += this.ground(a[i], a[i + 2]); p.needsUpdate = true; });
    for (const p of [...c.plants, ...c.puts]) p.y += this.ground(p.x, p.z);
  }
  /** Cars lean with the street. */
  protected tilt(o: THREE.Object3D) {
    const { x, z } = o.position, e = 1.4, n = new THREE.Vector3(this.ground(x - e, z) - this.ground(x + e, z), 2 * e, this.ground(x, z - e) - this.ground(x, z + e)).normalize();
    o.position.y += this.ground(x, z); o.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
  }
  /** A line painted along the ground, half a metre a point. */
  ribbon(pts: [number, number][], col = '#ff4fa0', w = .8) {
    const p: number[] = [], ix: number[] = []; pts.forEach(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2; for (const s of [-1, 1]) p.push(x + nx * s, super.floor(x, z) + this.ground(x + nx * s, z + nz * s) + .05, z + nz * s); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.visible = false; this.scene.add(m); return m;
  }
}
