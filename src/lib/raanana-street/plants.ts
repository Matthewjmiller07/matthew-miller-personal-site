// Ra'anana's street trees, grown from code: ficus, date palm, washingtonia, cypress, tipuana, jacaranda, citrus.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from './textures';

export type Species = 'ficus' | 'date' | 'wash' | 'cypress' | 'tipuana' | 'jacaranda' | 'citrus' | 'reed' | 'pine' | 'queen' | 'cycad';
export interface Plant { x: number; y: number; z: number; s: number; k: Species; r: number }
interface Part { geo: THREE.BufferGeometry; mat: THREE.Material }

function tube(path: THREE.Vector3[], r0: number, r1: number, sides = 7) {
  const curve = new THREE.CatmullRomCurve3(path), seg = Math.max(3, path.length * 2), g = new THREE.TubeGeometry(curve, seg, 1, sides, false), P = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const t = i / seg, r = r0 + (r1 - r0) * t; curve.getPointAt(t, c); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; P.setXYZ(k, c.x + (P.getX(k) - c.x) * r, c.y + (P.getY(k) - c.y) * r, c.z + (P.getZ(k) - c.z) * r); } }
  const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i), U.getX(i) * 3); g.computeVertexNormals(); return g;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Leaf cards scattered through a set of blobs; normals point away from the crown so light wraps softly. */
function crown(blobs: [number, number, number, number, number?][], cards: number, size: number, r: () => number, centre: THREE.Vector3) {
  const p: number[] = [], n: number[] = [], u: number[] = [], c: number[] = [], ix: number[] = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  const vol = blobs.map((b) => b[3] ** 2), tot = vol.reduce((a, b) => a + b, 0); let lo = Infinity, hi = -Infinity; for (const b of blobs) { lo = Math.min(lo, b[1] - b[3]); hi = Math.max(hi, b[1] + b[3]); }
  for (let i = 0; i < cards; i++) {
    let t = r() * tot, k = 0; while (t > vol[k] && k < blobs.length - 1) t -= vol[k++]; const [bx, by, bz, br, sq = .8] = blobs[k];
    const a = r() * 6.283, y = r() * 2 - 1, s = Math.sqrt(1 - y * y), d = br * (.66 + r() * .36), dir = V(Math.cos(a) * s, y, Math.sin(a) * s), o = V(bx + dir.x * d, by + dir.y * d * sq, bz + dir.z * d);
    e.set(r() * 6.3, r() * 6.3, r() * 6.3); q.setFromEuler(e); const w = size * (.75 + r() * .5), A = V(1, 0, 0).applyQuaternion(q).multiplyScalar(w / 2), B = V(0, 1, 0).applyQuaternion(q).multiplyScalar(w / 2), N = o.clone().sub(centre).normalize().add(dir.multiplyScalar(.7)).add(V(0, .35, 0)).normalize(), base = p.length / 3;
    const hgt = (o.y - lo) / (hi - lo), sh = (.56 + .44 * hgt) * (.82 + r() * .3);
    for (const [sa, sb, uu, vv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { p.push(o.x + A.x * sa + B.x * sb, o.y + A.y * sa + B.y * sb, o.z + A.z * sa + B.z * sb); n.push(N.x, N.y, N.z); u.push(uu, vv); c.push(sh, sh, sh); }
    ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}

function fronds(count: number, y: number, len: number, r: () => number, segs: number) {
  const p: number[] = [], u: number[] = [], n: number[] = [], c: number[] = [], ix: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count, a = i * 2.399 + r() * .3, pitch = 1.28 - t * 1.75 + (r() - .5) * .16, L = len * (.86 + r() * .22), droop = (1.15 + r() * .5) / L; let x = .16, h = y - t * .35, ang = pitch; const pts: [number, number, number][] = [];
    for (let s = 0; s <= segs; s++) { pts.push([x, h, ang]); x += Math.cos(ang) * L / segs; h += Math.sin(ang) * L / segs; ang -= droop * L / segs; }
    const ca = Math.cos(a), sa = Math.sin(a), sh = (t > .82 ? .72 : 1) * (.85 + r() * .25), dry = t > .9 ? 1 : 0;
    for (const side of [-1, 1]) { const base = p.length / 3; pts.forEach(([px, py, an], s) => { const w = .52, vx = -sa * side, vz = ca * side, up = .26, U = s / segs;
      for (const e of [0, 1]) { p.push(px * ca + vx * w * e - Math.sin(an) * up * e * ca, py + Math.cos(an) * up * e, px * sa + vz * w * e - Math.sin(an) * up * e * sa); u.push(U, .5 + side * .48 * e); const nn = V(-vx * .4 + ca * .2, .9, -vz * .4 + sa * .2).normalize(); n.push(nn.x, nn.y, nn.z); c.push(sh * (dry ? 1.25 : 1), sh * (dry ? .95 : 1), sh * (dry ? .7 : 1)); } });
      for (let s = 0; s < segs; s++) { const q = base + s * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
function fans(count: number, y: number, r: () => number) {
  const gs: THREE.BufferGeometry[] = []; for (let i = 0; i < count; i++) { const t = i / count, g = new THREE.PlaneGeometry(1.9, 1.9, 2, 2), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const d = Math.max(0, P.getX(k)); P.setZ(k, -d * d * .34 - Math.abs(P.getY(k)) * .3); } g.translate(1.15, 0, 0); g.rotateX(-Math.PI / 2 + (r() - .5) * .8); g.rotateZ(1.25 - t * 2.25); g.rotateY(i * 2.399); g.translate(0, y - t * .7, 0); const c = new Float32Array(P.count * 3), v = t > .8 ? .62 : .85 + r() * .25; for (let k = 0; k < P.count; k++) c.set([v * (t > .8 ? 1.3 : 1), v, v * .9], k * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const N = g.attributes.normal; for (let k = 0; k < N.count; k++) { const n = V(P.getX(k), 1.2 + P.getY(k) - y, P.getZ(k)).normalize(); N.setXYZ(k, n.x, n.y, n.z); } gs.push(g); } return mergeGeometries(gs)!;
}

/** A clump of tall ornamental grass, as planted outside Yad LaBanim. */
function blades(count: number, r: () => number) {
  const p: number[] = [], n: number[] = [], c: number[] = [], ix: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = r() * 6.283, o = r() * .3, L = .75 + r() * .55, lean = .15 + r() * .6, w = .014 + r() * .01, dry = r() < .3, ca = Math.cos(a), sa = Math.sin(a), base = p.length / 3;
    for (let s = 0; s <= 3; s++) { const t = s / 3, d = o + lean * t * t * .8, y = L * t * (1 - .18 * lean * t), k = w * (1 - t * .85), v = .3 + t * .7; for (const e of [-1, 1]) { p.push(ca * d - sa * k * e, y, sa * d + ca * k * e); n.push(ca * .3, .95, sa * .3); c.push(...(dry ? [.36 * v, .3 * v, .13 * v] : [.17 * v, .25 * v, .08 * v])); } if (s < 3) { const q = base + s * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}

export function makePlants(wind: { value: number }) {
  const leafMat = (map: THREE.Texture, alpha = .42, color = '#e8d6b6') => { const m = new THREE.MeshStandardMaterial({ map, alphaTest: alpha, side: THREE.DoubleSide, vertexColors: true, color, roughness: .72, metalness: 0, envMapIntensity: .55 });
    m.onBeforeCompile = (s) => { s.uniforms.uT = wind; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3][0] * .3 + instanceMatrix[3][2] * .2; float am = .012 * max(0., transformed.y - 1.5);
      transformed.x += sin(uT * 1.1 + ph + position.y * .6) * am + sin(uT * 3.7 + position.x * 3. + ph) * .018; transformed.z += cos(uT * .9 + ph + position.x * .5) * am;
      #endif`);
      // Both faces of a leaf card are lit from the crown side, and light bleeds through a little.
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(.085, .085, .03);'); };
    return m; };
  const bark = new THREE.MeshStandardMaterial({ ...T.bark(), roughness: 1, color: '#c9c6bf' }), palm = new THREE.MeshStandardMaterial({ ...T.barkPalm(), roughness: 1 }), darkBark = new THREE.MeshStandardMaterial({ ...T.bark(), roughness: 1, color: '#7d6d5e' }), washBark = new THREE.MeshStandardMaterial({ ...T.bark(), roughness: 1, color: '#b09a80' });
  const ficusM = leafMat(T.leafFicus(), .42, '#d3c6a6'), tipM = leafMat(T.leafFeather('#e3a51e'), .36, '#eee4d2'), jacM = leafMat(T.leafFeather(null), .36), cypM = leafMat(T.leafCypress()), frondM = leafMat(T.frond(), .36, '#d2dacb'), bladeM = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), fanM = leafMat(T.fan());
  // Ficus: two to four pale leaning stems into a dense, wide, dark dome.
  const broad = (seed: number, mat: THREE.Material, size: number, near: number, H: number, R: number, open: number, wd: THREE.Material = bark, fork = 1.4): [Part[], Part[]] => {
    const tk = Math.min(1, H / 8), r = T.rng(seed), wood: THREE.BufferGeometry[] = [tube([V(0, -.1, 0), V(.06, fork * .57, .04), V(0, fork + .3, .05)], .26 * tk, .2 * tk, 9)], blobs: [number, number, number, number, number?][] = [], stems = 4;
    for (let i = 0; i < stems; i++) { const a = i / stems * 6.28 + r(), d = R * (.5 + r() * .2), y = H * (.56 + r() * .16); wood.push(tube([V(0, fork, .05), V(Math.cos(a + .35) * d * .16, fork + 1 + r() * .5, Math.sin(a + .35) * d * .16), V(Math.cos(a - .3) * d * .5, fork + (y - fork) * .62, Math.sin(a - .3) * d * .5), V(Math.cos(a) * d, y, Math.sin(a) * d)], .13 * tk, .04 * tk)); blobs.push([Math.cos(a) * d, y + .3, Math.sin(a) * d, R * (.46 + r() * .12), open]); }
    for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = R * .3 * r(); blobs.push([Math.cos(a) * d, H * (.74 + r() * .1), Math.sin(a) * d, R * (.46 + r() * .1), open]); }
    const c = V(0, H * .6, 0); return [[{ geo: mergeGeometries(wood)!, mat: wd }, { geo: crown(blobs, near, size, T.rng(seed + 1), c), mat }], [{ geo: wood[0], mat: wd }, { geo: crown(blobs, Math.round(near / 5.5), size * 2.1, T.rng(seed + 2), c), mat }]];
  };
  const trunk = (h: number, r0: number, r1: number, m: THREE.Material): Part => ({ geo: tube([V(0, -.1, 0), V(.05, h * .3, 0), V(-.03, h * .7, .04), V(0, h, 0)], r0, r1, 10), mat: m });
  const queenBark = new THREE.MeshStandardMaterial({ ...T.bark(), roughness: 1, color: '#d2cfc8' }), queenGreen = new THREE.MeshStandardMaterial({ color: '#6f8a4a', roughness: .8 }), queenBoot = new THREE.CylinderGeometry(.1, .15, 1, 10, 1); queenBoot.translate(0, 9.7, 0); const cycadM = leafMat(T.frond(), .36, '#b9cba0');
  const boot = new THREE.CylinderGeometry(.4, .21, .8, 10, 1); boot.translate(0, 7.1, 0);
  const cyp = (n: number, s: number) => { const b: [number, number, number, number, number][] = []; for (let i = 0; i < 9; i++) { const t = i / 8; b.push([0, 1 + t * 9.6, 0, Math.sin(Math.min(.93, t * .74 + .2) * Math.PI) * 1.05 + .22, 1.5]); } return crown(b, n, s, T.rng(77), V(0, 5, 0)); };
  // Norfolk Island pine: flat whorls of branches in ever smaller tiers up a dead straight trunk.
  const pine = (tiers: number, arms: number) => { const g: THREE.BufferGeometry[] = [], r = T.rng(31); for (let i = 0; i < tiers; i++) { const t = i / tiers, y = 2.6 + t * 14, R = 3.1 * (1 - t) + .25; for (let k = 0; k < arms; k++) { const a = (k + r() * .3) / arms * 6.283 + i * .5; for (const tilt of [.5, -.5]) { const p = new THREE.PlaneGeometry(R, R * .3 + .5); p.translate(R / 2, 0, 0); p.rotateX(-Math.PI / 2 + tilt); p.rotateZ(.12 + r() * .1); p.rotateY(a); p.translate(0, y, 0); const n = p.attributes.normal, q = p.attributes.position; for (let v = 0; v < n.count; v++) { const m = Math.hypot(q.getX(v), q.getZ(v)) || 1; n.setXYZ(v, q.getX(v) / m * .7, .7, q.getZ(v) / m * .7); } const s = .5 + r() * .3, c = new Float32Array(n.count * 3).fill(s); p.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.push(p); } } } return mergeGeometries(g)!; };
  const skirt = new THREE.CylinderGeometry(.34, .5, 1.6, 9, 1, true); skirt.translate(0, 12.2, 0);
  const lib: Record<Species, [Part[], Part[]]> = {
    ficus: broad(101, ficusM, 1.02, 900, 9.6, 4.2, .82, bark, 1.95),
    tipuana: broad(202, tipM, 1.35, 560, 9.2, 4.8, .5, darkBark, 1.9),
    jacaranda: broad(303, jacM, 1.3, 540, 9.4, 4.8, .46, darkBark, 2),
    citrus: broad(404, ficusM, .62, 300, 3.3, 1.5, .95, bark, 1),
    date: [[trunk(7.3, .235, .19, palm), { geo: boot, mat: palm }, { geo: fronds(58, 7.6, 3.5, T.rng(5), 7), mat: frondM }], [trunk(7.3, .235, .19, palm), { geo: fronds(30, 7.6, 3.6, T.rng(6), 4), mat: frondM }]],
    wash: [[trunk(13, .24, .14, washBark), { geo: skirt, mat: washBark }, { geo: fans(34, 13.6, T.rng(8)), mat: fanM }], [trunk(13, .24, .14, washBark), { geo: fans(18, 13.6, T.rng(9)), mat: fanM }]],
    reed: [[{ geo: blades(90, T.rng(12)), mat: bladeM }], [{ geo: blades(30, T.rng(13)), mat: bladeM }]],
    queen: [[trunk(9.4, .19, .13, queenBark), { geo: queenBoot, mat: queenGreen }, { geo: fronds(26, 10.1, 3.3, T.rng(21), 7), mat: frondM }], [trunk(9.4, .19, .13, queenBark), { geo: fronds(16, 10.1, 3.4, T.rng(22), 4), mat: frondM }]],
    cycad: [[trunk(.7, .36, .3, palm), { geo: fronds(52, 1.05, 2.3, T.rng(23), 6), mat: cycadM }], [{ geo: fronds(26, 1.05, 2.3, T.rng(24), 4), mat: cycadM }]],
    pine: [[trunk(17, .24, .04, darkBark), { geo: pine(20, 7), mat: cypM }], [{ geo: pine(11, 5), mat: cypM }]],
    cypress: [[trunk(2, .16, .14, bark), { geo: cyp(820, .8), mat: cypM }], [{ geo: cyp(110, 1.6), mat: cypM }]],
  };
  return lib;
}
/** Two instanced levels of detail for every species, refilled as the viewer moves. */
export class Grove {
  group = new THREE.Group(); private sets: { k: Species; lod: number; meshes: THREE.InstancedMesh[] }[] = [];
  constructor(lib: ReturnType<typeof makePlants>, private nearMax: number, private farMax: number) {
    for (const k of Object.keys(lib) as Species[]) [0, 1].forEach((lod) => this.sets.push({ k, lod, meshes: lib[k][lod].map(({ geo, mat }) => { const m = new THREE.InstancedMesh(geo, mat, lod ? farMax : nearMax); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.group.add(m); return m; }) }));
  }
  fill(plants: Plant[], x: number, z: number, near: number, far: number) {
    const o = new THREE.Object3D(), list = plants.map((p) => ({ p, d: Math.hypot(p.x - x, p.z - z) })).filter((q) => q.d < far).sort((a, b) => a.d - b.d), c = new THREE.Color();
    for (const s of this.sets) { let n = 0; for (const { p, d } of list) { if (p.k !== s.k || (d < near ? 0 : 1) !== s.lod) continue; if (n >= (s.lod ? this.farMax : this.nearMax)) break; o.position.set(p.x, p.y, p.z); o.rotation.y = p.r * 6.283; o.scale.set(p.s, p.s * (.92 + p.r * .16), p.s); o.updateMatrix(); const v = .84 + p.r * .3; c.setRGB(v, v, v * .97); for (const m of s.meshes) { m.setMatrixAt(n, o.matrix); m.setColorAt(n, c); } n++; }
      for (const m of s.meshes) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = n > 0; } }
  }
}
