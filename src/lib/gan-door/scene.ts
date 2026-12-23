// Magnetic gates, in 3D. Everything on screen is a pure function of a Pose, so the page can
// animate it live and scripts/gan-door/render-film.mjs can render the same scene frame by frame.
//
// We stand on the pavement. Three gates share one street: a green gan gate (upright magnet between the
// two halves, camera bell), a white gan gate (magnet at the top, bell on the pillar) and a grey gate at
// home (keypad). The teacher, her screen and the button are in a doll's-house slice of the gan: across the
// yard from the green gate, beside the white one. The coil is drawn as a simple spiral round an iron bar; a real lock winds it
// flat round the middle of an E-shaped core.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type GateId = 'green' | 'white' | 'home';
export interface Pose {
  gate: GateId;
  awake: number;   // 1 = current on, magnet holding
  door: number;    // 0 shut … 1 wide open
  press: number;   // button pushed in
  xray: number;    // 1 = see inside the magnet
  arm: number;     // teacher's arm reaching the button
  ring: number;    // abba at the bell, or at the keypad
  beep: number;    // 0 dark … 1 bell or keypad lit
  kid: number;     // 0 standing back … 1 at the gate, pushing
  shake: number;   // -1..1 gate rattle
  hop: number;     // 0..1 children jumping
  flow: number;    // how far the electricity has travelled (only grows while awake)
  time: number;    // seconds, for idle motion
}
export const REST: Pose = { gate: 'green', awake: 1, door: 0, press: 0, xray: 0, arm: 0, ring: 0, beep: 0, kid: 0, shake: 0, hop: 0, flow: 0, time: 0 };

export type PartId = 'magnet' | 'plate' | 'button' | 'coil' | 'power' | 'door' | 'bell';
export interface View { pos: [number, number, number]; at: [number, number, number] }
type Views = Record<'door' | 'magnet' | 'inside', View> & { teacher?: View };
const top: Omit<Views, 'door'> = {
  magnet: { pos: [-1.0, 1.55, 1.75], at: [-0.38, 1.94, 0.05] },
  inside: { pos: [-0.36, 1.95, 1.46], at: [-0.4, 1.98, 0.1] },
};
export const VIEWS: Record<GateId, Views> = {
  green: {
    door: { pos: [0.95, 1.55, 5.4], at: [0.78, 1.18, 0] },
    magnet: { pos: [-0.28, 1.45, 1.5], at: [0.25, 1.2, 0.02] },
    inside: { pos: [0.36, 1.32, 1.12], at: [0.23, 1.2, 0] },
    teacher: { pos: [2.75, 1.95, -0.75], at: [2.85, 1.7, -4.2] },
  },
  white: { door: { pos: [0.95, 1.55, 5.4], at: [0.78, 1.22, 0] }, ...top },
  home: { door: { pos: [0.3, 1.55, 5.2], at: [0.1, 1.22, 0] }, ...top },
};

const C = { cream: 0xfff1d8, coral: 0xf47c63, sky: 0x4aa8e0, sun: 0xffc83d, green: 0x35b86b, ink: 0x24324f, wood: 0xdba56b };

const mat = (color: number, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.72, envMapIntensity: o.metalness ? 1.15 : 0.42, ...o });
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function faceTex(awake: boolean) {
  return canvasTex(1024, 256, (g) => {
    g.lineCap = 'round'; g.strokeStyle = '#24324f'; g.fillStyle = '#24324f'; g.lineWidth = 15;
    for (const x of [400, 624]) {
      g.beginPath();
      if (awake) {
        g.ellipse(x, 104, 27, 35, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 9, 90, 10, 0, 7); g.fill(); g.fillStyle = '#24324f';
      } else { g.arc(x, 88, 32, 0.25, Math.PI - 0.25); g.stroke(); }
    }
    g.beginPath();
    if (awake) g.arc(512, 120, 50, 0.3, Math.PI - 0.3); else g.ellipse(512, 168, 13, 17, 0, 0, 7);
    g.stroke();
    g.fillStyle = 'rgba(244,124,99,.62)';
    for (const x of [318, 706]) { g.beginPath(); g.ellipse(x, 152, 36, 22, 0, 0, 7); g.fill(); }
  });
}

function drawing(kind: number) {
  return canvasTex(256, 200, (g) => {
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 200); g.lineWidth = 8; g.lineCap = 'round';
    if (kind === 0) {
      g.strokeStyle = g.fillStyle = '#ffc02e'; g.beginPath(); g.arc(70, 66, 28, 0, 7); g.fill();
      for (let i = 0; i < 9; i++) { const a = i * 0.7; g.beginPath(); g.moveTo(70 + 40 * Math.cos(a), 66 + 40 * Math.sin(a)); g.lineTo(70 + 56 * Math.cos(a), 66 + 56 * Math.sin(a)); g.stroke(); }
      g.strokeStyle = '#4fae5a'; g.beginPath(); g.moveTo(14, 176); g.quadraticCurveTo(128, 140, 242, 176); g.stroke();
      g.strokeStyle = '#e8604c'; g.strokeRect(148, 100, 58, 54); g.beginPath(); g.moveTo(140, 100); g.lineTo(177, 64); g.lineTo(214, 100); g.stroke();
    } else if (kind === 1) {
      ['#e8604c', '#ff9f38', '#ffcf3f', '#5bb96b', '#4aa0dc', '#8d6bd1'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 12; g.beginPath(); g.arc(128, 170, 118 - i * 13, Math.PI, 0); g.stroke(); });
    } else {
      g.fillStyle = '#e8604c'; for (const [x, y] of [[80, 74], [150, 60], [190, 110]]) { for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + 17 * Math.cos(k * 1.26), y + 17 * Math.sin(k * 1.26), 13, 0, 7); g.fill(); } }
      g.strokeStyle = '#4fae5a'; for (const [x, y] of [[80, 100], [150, 88], [190, 136]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, 184); g.stroke(); }
    }
  });
}

/** A wooden peg-doll person. Faces +z. */
function person(h: number, shirt: number, hair: number, skin: number, long: boolean) {
  const g = new THREE.Group();
  const R = h * 0.15;
  const pts: [number, number][] = [[0, 0], [0.16, 0], [0.185, 0.03], [0.175, 0.2], [0.13, 0.5], [0.09, 0.64], [0.05, 0.68], [0, 0.68]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * h, y * h)), 40), mat(shirt));
  const head = new THREE.Group();
  head.position.y = h * 0.8;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), mat(skin));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.09, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(hair, { roughness: 0.9 }));
  cap.rotation.x = -0.5;
  head.add(skull, cap);
  if (long) {
    const back = new THREE.Mesh(new THREE.SphereGeometry(R * 1.02, 24, 18), mat(hair, { roughness: 0.9 }));
    back.scale.set(1, 1.3, 0.75); back.position.set(0, -R * 0.32, -R * 0.42);
    head.add(back);
  }
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(R * 0.11, 12, 10), mat(C.ink, { roughness: 0.3 }));
    eye.position.set(s * R * 0.34, R * 0.02, R * 0.94);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(R * 0.15, 16), new THREE.MeshBasicMaterial({ color: 0xf08a77, transparent: true, opacity: 0.55 }));
    cheek.position.set(s * R * 0.56, -R * 0.25, R * 0.83); cheek.rotation.y = s * 0.6; cheek.rotation.x = 0.28;
    head.add(eye, cheek);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(R * 0.23, R * 0.035, 8, 20, Math.PI * 0.8), mat(0xb8433a));
  smile.rotation.z = Math.PI + 0.31; smile.position.set(0, -R * 0.14, R * 0.93);
  head.add(smile);
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * h * 0.095, h * 0.6, 0);
    const L = h * 0.3;
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(h * 0.036, L * 0.8, 6, 14), mat(shirt));
    sleeve.position.y = -L * 0.45;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(h * 0.043, 16, 12), mat(skin));
    hand.position.y = -L;
    a.add(sleeve, hand);
    return a;
  });
  g.add(body, head, ...arms);
  return { g, head, arms };
}

/** Rough stone blocks. */
const stoneTex = () => canvasTex(512, 256, (g) => {
  g.fillStyle = '#b9a98c'; g.fillRect(0, 0, 512, 256);
  const c = ['#efe3cb', '#e4d5b8', '#f5ecd9', '#dccbac'];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) {
    const j = (n: number) => ((r * 31 + k * 17 + n * 13) % 11) - 5, x = k * 66 - (r % 2) * 33, y = r * 64;
    g.fillStyle = c[(r * 3 + k) % 4]; g.beginPath();
    g.moveTo(x + 6 + j(1), y + 6); g.lineTo(x + 60 + j(2), y + 5 + j(3) * 0.4); g.lineTo(x + 61, y + 58 + j(4) * 0.5); g.lineTo(x + 8 + j(5), y + 60); g.fill();
  }
});
const brickTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = '#c9998a'; g.fillRect(0, 0, 512, 512);
  const c = ['#d98f7e', '#cf8271', '#e29d8b', '#c97b6c', '#dba48f'];
  for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { g.fillStyle = c[(r * 2 + k + 5) % 5]; g.fillRect(k * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 58); }
});
/** The magnet's face, on a square, for the upright magnet. */
const squareFace = (awake: boolean) => canvasTex(256, 256, (g) => {
  g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#24324f'; g.lineWidth = 13;
  for (const x of [80, 176]) {
    g.beginPath();
    if (awake) { g.ellipse(x, 100, 21, 28, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 7, 89, 8, 0, 7); g.fill(); g.fillStyle = '#24324f'; }
    else { g.arc(x, 88, 25, 0.25, Math.PI - 0.25); g.stroke(); }
  }
  g.beginPath(); if (awake) g.arc(128, 130, 36, 0.3, Math.PI - 0.3); else g.ellipse(128, 168, 11, 14, 0, 0, 7); g.stroke();
  g.fillStyle = 'rgba(244,124,99,.62)'; for (const x of [40, 216]) { g.beginPath(); g.ellipse(x, 150, 24, 17, 0, 0, 7); g.fill(); }
});

export function createGanDoor(canvas: HTMLCanvasElement, opts: { shadows?: boolean; preserve?: boolean } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!opts.preserve });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = opts.shadows !== false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = canvasTex(4, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#7cc8f2'); l.addColorStop(0.75, '#d5effb'); g.fillStyle = l; g.fillRect(0, 0, 4, 256); });
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 60);

  scene.add(new THREE.HemisphereLight(0xf4fbff, 0xe9c49a, 0.75));
  const key = new THREE.DirectionalLight(0xfff0d6, 2.3);
  key.position.set(-3.2, 5.2, 4.8); key.target.position.set(0.4, 1, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 3.4, bottom: -3, near: 1, far: 14 });
  scene.add(key, key.target);

  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const pickable: THREE.Object3D[] = [];
  const tag = <T extends THREE.Object3D>(o: T, id: PartId) => { o.userData.part = id; pickable.push(o); return o; };
  const cyl = (r: number, h: number, n = 14) => new THREE.CylinderGeometry(r, r, h, n);
  const rodX = (parent: THREE.Object3D, r: number, len: number, m: THREE.Material, x: number, y: number, z: number) => { const o = add(parent, cyl(r, len), m, x, y, z); o.rotation.z = Math.PI / 2; return o; };
  const rodZ = (parent: THREE.Object3D, r: number, len: number, m: THREE.Material, x: number, y: number, z: number) => { const o = add(parent, cyl(r, len, 32), m, x, y, z); o.rotation.x = Math.PI / 2; return o; };
  const tex = (map: THREE.Texture, rough = 0.95) => new THREE.MeshStandardMaterial({ map, roughness: rough, envMapIntensity: 0.4 });
  const repeat = (t: THREE.Texture, x: number, y: number) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

  // ── Street and yard ─────────────────────────────────────────────────────
  const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = add(scene, new THREE.PlaneGeometry(w, d), m, x, y, z); o.rotation.x = -Math.PI / 2; return o; };
  flat(60, 40, mat(0x8ccf6e, { roughness: 1 }), 0, -0.03, -19.5);
  flat(14, 2.9, tex(repeat(brickTex(), 9, 1.9)), 0, 0, 0.75);
  flat(1.9, 7, tex(repeat(brickTex(), 1.25, 4.6)), 0, -0.01, -4.2);
  flat(30, 9, mat(0x8d929b, { roughness: 1 }), 0, -0.1, 6.7);
  for (let i = 0; i < 12; i++) add(scene, rbox(0.98, 0.14, 0.16, 0.02), mat(i % 2 ? 0xffffff : 0x3f8fd0), -5.5 + i, -0.05, 2.27);
  const trunk = mat(0xa9713f), leafM = mat(0x58b368, { roughness: 1 });
  for (const [x, z, k] of [[-3.4, -5.5, 1.35], [2.9, -7, 1.7], [-1.1, -11, 1.5]]) {
    add(scene, new THREE.CylinderGeometry(0.1 * k, 0.13 * k, 1.1 * k, 14), trunk, x, 0.55 * k, z);
    for (const [a, b, r] of [[0, 1.5, 0.6], [-0.4, 1.25, 0.42], [0.42, 1.3, 0.45]]) add(scene, new THREE.SphereGeometry(r * k, 24, 18), leafM, x + a * k, b * k, z);
  }
  // palm
  add(scene, new THREE.CylinderGeometry(0.09, 0.14, 3, 12), mat(0xb98a57), 1.15, 1.5, -5.6);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.15, 3, -5.6), new THREE.Vector3(1.15 + Math.cos(a) * 0.6, 3.6, -5.6 + Math.sin(a) * 0.6), new THREE.Vector3(1.15 + Math.cos(a) * 1.25, 2.75, -5.6 + Math.sin(a) * 1.25));
    const f = add(scene, new THREE.TubeGeometry(c, 14, 0.07, 6), mat(0x3f9a57, { roughness: 1 })); f.scale.y = 1;
  }
  // slide and house
  const slide = add(scene, rbox(0.5, 0.05, 1.9, 0.02), mat(C.coral), 0.1, 0.62, -4.6); slide.rotation.set(0.66, 0.5, 0);
  for (const x of [-0.42, -0.02]) add(scene, cyl(0.03, 1.25, 10), mat(C.sun), x, 0.62, -5.5);
  add(scene, rbox(2.6, 1.9, 1.6, 0.05), mat(0xf6cf6b, { roughness: 0.9 }), -2.6, 0.95, -8.4);
  add(scene, rbox(2.9, 0.16, 1.9, 0.05), mat(0xd9705a), -2.6, 1.95, -8.4);

  // ── Magnet, shared by every gate ────────────────────────────────────────
  const steel = mat(0xe6ebf1, { metalness: 0.7, roughness: 0.38, envMapIntensity: 0.95 }), rubber = mat(0x2b2f36, { roughness: 0.8 });
  const glowTex = canvasTex(256, 128, (g) => { const r = g.createRadialGradient(128, 64, 4, 128, 64, 64); r.addColorStop(0, 'rgba(255,214,92,.95)'); r.addColorStop(0.45, 'rgba(255,196,60,.35)'); r.addColorStop(1, 'rgba(255,190,50,0)'); g.setTransform(2, 0, 0, 1, -128, 0); g.fillStyle = r; g.fillRect(0, 0, 256, 128); });
  const zTex = canvasTex(128, 128, (g) => { g.font = '700 110px Fredoka, "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText('z', 64, 58); g.fillStyle = '#5a78c9'; g.fillText('z', 64, 58); });
  const mkSparks = (n: number, r: number, parent: THREE.Object3D) => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfffbe0, toneMapped: false }), n);
    m.frustumCulled = false; m.renderOrder = 4; parent.add(m); return m;
  };
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const place = (m: THREE.InstancedMesh, curve: THREE.Curve<THREE.Vector3> | THREE.CurvePath<THREE.Vector3>, phase: number, scale: number) => {
    for (let i = 0; i < m.count; i++) {
      const u = (((i + phase) / m.count) % 1 + 1) % 1;
      curve.getPointAt(u, P); S.setScalar(Math.max(0.0001, scale * Math.min(1, u * 14, (1 - u) * 14)));
      m.setMatrixAt(i, M.compose(P, Q, S));
    }
    m.instanceMatrix.needsUpdate = true;
  };
  const lerp = THREE.MathUtils.lerp;

  /** The magnet never touches its plate: upright ones pull it across a gap on the left, long ones across a gap below. */
  function magnet(parent: THREE.Object3D, up: boolean, x: number, y: number, z: number) {
    const mag = new THREE.Group(); mag.position.set(x, y, z); parent.add(mag);
    const shellMat = mat(0xe3e8ee, { metalness: 0.55, roughness: 0.36, transparent: true, emissive: 0xffb52e, emissiveIntensity: 0 });
    const shell = tag(add(mag, up ? rbox(0.14, 0.52, 0.15, 0.026) : rbox(0.74, 0.17, 0.12, 0.028), shellMat), 'magnet');
    const faces = [true, false].map((a) => {
      const f = new THREE.Mesh(up ? new THREE.PlaneGeometry(0.135, 0.135) : new THREE.PlaneGeometry(0.66, 0.165), new THREE.MeshBasicMaterial({ map: up ? squareFace(a) : faceTex(a), transparent: true, depthWrite: false, toneMapped: false }));
      f.position.set(0, up ? 0.13 : 0, up ? 0.0765 : 0.0615); f.renderOrder = 3; mag.add(f);
      return f;
    });
    const core = add(mag, up ? rbox(0.05, 0.44, 0.05, 0.008) : rbox(0.6, 0.062, 0.062, 0.008), mat(0x6d7784, { metalness: 0.8, roughness: 0.4 }));
    const N = up ? 12 : 15, half = up ? 0.195 : 0.265, ra = up ? 0.044 : 0.053, rb = 0.047, pts: THREE.Vector3[] = [];
    for (let i = 0; i <= N * 24; i++) { const a = (i / 24) * Math.PI * 2, l = half - (2 * half * i) / (N * 24), c = ra * Math.cos(a), d = rb * Math.sin(a); pts.push(up ? new THREE.Vector3(c, l, d) : new THREE.Vector3(l, c, d)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const copper = mat(0xe07b3c, { metalness: 0.6, roughness: 0.3, emissive: 0xff8a1f, emissiveIntensity: 0 });
    const coil = tag(add(mag, new THREE.TubeGeometry(curve, N * 28, 0.0095, 8), copper), 'coil');
    // the pull: lines of force leaping the gap
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const pull = (up ? [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2] : [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]).map((k) => {
      const c = up ? new THREE.QuadraticBezierCurve3(v(-0.045, k, 0.08), v(-0.1, k, 0.135), v(-0.142, k, 0.066)) : new THREE.QuadraticBezierCurve3(v(k, -0.06, 0.064), v(k, -0.115, 0.115), v(k, -0.172, 0.018));
      const l = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.0055, 8), new THREE.MeshBasicMaterial({ color: 0xffc93a, transparent: true, depthWrite: false, toneMapped: false }));
      l.renderOrder = 4; mag.add(l); return l;
    });
    const glow = new THREE.Mesh(up ? new THREE.PlaneGeometry(0.75, 1.15) : new THREE.PlaneGeometry(1.5, 0.62), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    glow.position.set(0, 0, up ? 0.085 : -0.03); glow.renderOrder = 1; mag.add(glow);
    const zs = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false, toneMapped: false })); s.renderOrder = 5; mag.add(s); return s; });
    const sparks = mkSparks(up ? 36 : 46, 0.0125, mag);
    return {
      mag,
      pose(p: Pose) {
        const breathe = 0.5 + 0.5 * Math.sin(p.time * 3.2);
        shellMat.opacity = 1 - 0.9 * p.xray; shellMat.depthWrite = p.xray < 0.4; shell.castShadow = p.xray < 0.4;
        shellMat.emissiveIntensity = p.awake * ((up ? 0.03 : 0.09) + 0.05 * breathe) * (1 - p.xray);
        core.visible = coil.visible = sparks.visible = p.xray > 0.02;
        copper.emissiveIntensity = p.awake * (0.5 + 0.25 * breathe);
        const open = p.awake > 0.5 && p.time % 4.1 > 0.13;
        (faces[0].material as THREE.MeshBasicMaterial).opacity = (open ? 1 : 0) * Math.max(0, 1 - 1.6 * p.xray);
        (faces[1].material as THREE.MeshBasicMaterial).opacity = (open ? 0 : 1) * Math.max(0, 1 - 1.6 * p.xray);
        (glow.material as THREE.MeshBasicMaterial).opacity = p.awake * (0.42 + 0.16 * breathe) * (up ? 0.35 : 1);
        mag.scale.setScalar(1 + (p.awake > 0.5 ? 0 : 0.008 * Math.sin(p.time * 1.8)));
        const shut = Math.max(0, 1 - p.door * 12);
        pull.forEach((l, i) => { (l.material as THREE.MeshBasicMaterial).opacity = p.awake * shut * (0.6 + 0.4 * Math.sin(p.time * 5 - i * 1.1)); });
        zs.forEach((z, i) => {
          const u = (p.time * 0.42 + i / 3) % 1;
          z.position.set((up ? 0.06 : 0.28) + u * 0.2 + 0.03 * Math.sin(u * 9), (up ? 0.24 : 0.06) + u * 0.36, 0.1); z.scale.setScalar(0.06 + u * 0.09);
          z.material.opacity = (1 - p.awake) * Math.sin(u * Math.PI) * (1 - 0.4 * p.xray);
        });
        place(sparks, curve, p.flow * 1.6, p.awake);
      },
    };
  }

  const corner = (pts: [number, number, number][]) => {
    const p = new THREE.CurvePath<THREE.Vector3>(), v = pts.map((q) => new THREE.Vector3(...q)), r = 0.07;
    let from = v[0];
    for (let i = 1; i < v.length - 1; i++) {
      const a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(r)), b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(r));
      p.add(new THREE.LineCurve3(from, a)); p.add(new THREE.QuadraticBezierCurve3(a, v[i], b)); from = b;
    }
    p.add(new THREE.LineCurve3(from, v[v.length - 1]));
    return p;
  };
  function wire(parent: THREE.Object3D, pts: [number, number, number][], n: number) {
    const c = corner(pts), m = mat(0xffb01f, { roughness: 0.5, emissive: 0xffa012, emissiveIntensity: 0.2 });
    add(parent, new THREE.TubeGeometry(c as any, 180, 0.014, 10), m);
    const sp = mkSparks(n, 0.024, parent);
    return (flow: number, on: number) => { m.emissiveIntensity = 0.04 + 0.4 * on; place(sp, c, flow * 1.6, on); };
  }
  const boltShape = new THREE.Shape(); ([[0.025, 0.1], [-0.06, -0.012], [-0.008, -0.012], [-0.025, -0.1], [0.06, 0.02], [0.008, 0.02]] as const).forEach(([x, y], i) => (i ? boltShape.lineTo(x, y) : boltShape.moveTo(x, y)));
  function powerBox(parent: THREE.Object3D, x: number, y: number, z: number) {
    tag(add(parent, rbox(0.3, 0.34, 0.12, 0.03), mat(0x5f6fb5, { roughness: 0.5 }), x, y, z), 'power');
    tag(add(parent, new THREE.ExtrudeGeometry(boltShape, { depth: 0.012, bevelEnabled: false }), mat(C.sun, { emissive: 0xffb52e, emissiveIntensity: 0.5 }), x, y, z + 0.06), 'power');
  }

  // ── The gan, sliced open like a doll's house ────────────────────────────
  const gan = new THREE.Group(); scene.add(gan);
  const L = 1.42, R = 3.12, H = 2.3, cream = mat(C.cream, { roughness: 0.95 }), trim = mat(0xffffff, { roughness: 0.6 }), outer = mat(0xf6cf6b, { roughness: 0.9 });
  const BX = 1.86, BY = 1.3, RZ = -0.3;
  add(gan, new THREE.BoxGeometry(R - L, H, 0.08), cream, (L + R) / 2, H / 2, RZ - 0.04);
  add(gan, new THREE.BoxGeometry(R - L, 0.72, 0.02), mat(0xf9b59f, { roughness: 0.9 }), (L + R) / 2, 0.42, RZ + 0.01);
  add(gan, rbox(R - L, 0.045, 0.04, 0.01), trim, (L + R) / 2, 0.79, RZ + 0.02);
  for (const x of [L, R]) add(gan, new THREE.BoxGeometry(0.09, H, 1.1), outer, x, H / 2, RZ + 0.47);
  add(gan, rbox(R - L + 0.4, 0.13, 1.35, 0.03), mat(0xd9705a), (L + R) / 2, H + 0.06, RZ + 0.5);
  const wood = canvasTex(512, 512, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#e2b27b', '#dca970', '#e7ba86', '#d9a66c'][i % 4]; g.fillRect(i * 64, 0, 64, 512); g.fillStyle = 'rgba(120,72,30,.35)'; g.fillRect(i * 64, 0, 2, 512); } });
  add(gan, new THREE.BoxGeometry(R - L, 0.06, 1.1), tex(wood, 0.6), (L + R) / 2, 0.03, RZ + 0.47);
  [[2.42, 1.86, 0.05, 1], [2.42, 1.4, -0.05, 0]].forEach(([x, y, r, k]) => { add(gan, new THREE.BoxGeometry(0.42, 0.33, 0.012), tex(drawing(k)), x, y, RZ + 0.012).rotation.z = r; });
  powerBox(gan, 2.86, 1.86, RZ + 0.06);
  tag(add(gan, rbox(0.25, 0.25, 0.035, 0.03), trim, BX, BY, RZ + 0.02), 'button');
  rodZ(gan, 0.09, 0.03, mat(0xb9c2cc, { metalness: 0.7, roughness: 0.3 }), BX, BY, RZ + 0.042);
  const btnMat = mat(C.green, { roughness: 0.35, emissive: 0x35ff8a, emissiveIntensity: 0.15 });
  const btn = tag(rodZ(gan, 0.072, 0.06, btnMat, BX, BY, RZ + 0.07), 'button');
  // her screen
  add(gan, rbox(0.4, 0.3, 0.05, 0.025), mat(0x2b3346, { roughness: 0.4 }), BX, 1.73, RZ + 0.025);
  const screenOn = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshBasicMaterial({ map: canvasTex(340, 240, (g) => {
    g.fillStyle = '#bfe6fa'; g.fillRect(0, 0, 340, 240); g.fillStyle = '#3f7fc4'; g.beginPath(); g.ellipse(170, 260, 105, 70, 0, 0, 7); g.fill();
    g.fillStyle = '#f0c39c'; g.beginPath(); g.arc(170, 122, 68, 0, 7); g.fill();
    g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(170, 126, 70, 0.25, Math.PI - 0.25); g.lineTo(108, 124); g.quadraticCurveTo(170, 172, 232, 124); g.fill();
    g.beginPath(); g.arc(170, 104, 68, Math.PI * 1.04, Math.PI * 1.96); g.fill(); g.fillStyle = '#4aa8e0'; g.beginPath(); g.arc(170, 82, 50, Math.PI * 1.08, Math.PI * 1.92); g.fill();
    g.fillStyle = '#24324f'; for (const x of [146, 194]) { g.beginPath(); g.arc(x, 116, 8, 0, 7); g.fill(); }
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(170, 146, 20, 0.3, Math.PI - 0.3); g.stroke();
  }), transparent: true, toneMapped: false }));
  screenOn.position.set(BX, 1.73, RZ + 0.053); gan.add(screenOn);
  const wireA = wire(gan, [[2.86, 1.68, RZ + 0.03], [2.86, BY, RZ + 0.03], [1.99, BY, RZ + 0.03]], 9);
  const teacher = person(1.56, 0xe0a63a, 0x5a3825, 0xf0c39c, true); teacher.g.position.set(2.42, 0.06, 0.16); teacher.g.rotation.y = -0.45; gan.add(teacher.g);

  // From the green gate the gan is across the yard, so the whole room moves back there.
  const FAR = { x: 0.2, z: -4, s: 1.25 };
  const far = (x: number, y: number, z: number): [number, number, number] => [FAR.x + x * FAR.s, y * FAR.s, FAR.z + z * FAR.s];

  // ── Fences ──────────────────────────────────────────────────────────────
  const wallL = add(scene, rbox(3.6, 0.55, 0.26, 0.03), tex(repeat(stoneTex(), 3, 1)), -2.72, 0.275, 0);
  const greenFence = new THREE.Group(), bamboo = new THREE.Group(), homeSide = new THREE.Group(); scene.add(greenFence, bamboo, homeSide);
  const yellow = mat(0xf0b73c, { roughness: 0.6 }), mesh = mat(0x35ab63, { roughness: 0.95 });
  for (let i = 0; i < 4; i++) add(greenFence, cyl(0.035, 1.75), yellow, -1.0 - i * 1.05, 0.9, 0.02);
  for (let i = 0; i < 3; i++) { add(greenFence, rbox(0.96, 1.05, 0.02, 0.008), mesh, -1.525 - i * 1.05, 1.13, 0); for (let k = 0; k < 6; k++) rodX(greenFence, 0.006, 0.96, mat(0x23804a), -1.525 - i * 1.05, 0.66 + k * 0.19, 0.016); }
  // right of the green gate: a low wall with a railing you can see the yard through
  add(greenFence, rbox(3.6, 0.45, 0.24, 0.03), tex(repeat(stoneTex(), 3, 0.9)), 2.78, 0.225, 0);
  const rail = mat(0x2b7d5a, { roughness: 0.5 });
  for (const y of [0.55, 1.3]) add(greenFence, rbox(3.6, 0.035, 0.035, 0.008), rail, 2.78, y, 0);
  for (let i = 0; i < 22; i++) add(greenFence, cyl(0.011, 0.86, 8), rail, 1.06 + i * 0.165, 0.9, 0);
  for (let i = 0; i < 46; i++) { const h = 1.35 + ((i * 7) % 5) * 0.03; add(bamboo, cyl(0.032, h, 8), mat([0xd9b98a, 0xcfae7c, 0xe2c79c][i % 3], { roughness: 0.9 }), -1.06 - i * 0.066, 0.5 + h / 2, ((i * 3) % 4) * 0.01); }
  add(homeSide, rbox(1.75, 2.35, 0.12, 0.02), mat(0xf4d79a, { roughness: 0.95 }), -2.0, 1.17, -0.06);

  // ── Gates ───────────────────────────────────────────────────────────────
  interface Gate { group: THREE.Group; hinge: THREE.Group; turn: number; magnet: ReturnType<typeof magnet>; plate: THREE.Mesh; wires: ((flow: number, on: number) => void)[]; bell: THREE.Vector3; pushX: number; light: (on: number, t: number) => void }

  function greenGate(): Gate {
    const group = new THREE.Group(); scene.add(group);
    const g1 = mat(0x1f6b4c, { roughness: 0.45, metalness: 0.15 }), g2 = mat(0x2b7d5a, { roughness: 0.5 });
    for (const x of [-0.88, 0.9]) add(group, rbox(0.09, 2.06, 0.1, 0.015), g1, x, 1.03, 0);
    add(group, rbox(1.88, 0.07, 0.09, 0.015), g1, 0.01, 2.07, 0);
    const bars = (p: THREE.Object3D, x0: number, x1: number, y0: number, y1: number) => { const n = Math.round((x1 - x0) / 0.08); for (let i = 1; i < n; i++) add(p, cyl(0.0115, y1 - y0, 10), g1, x0 + ((x1 - x0) * i) / n, (y0 + y1) / 2, 0); };
    const frame = (p: THREE.Object3D, x0: number, x1: number) => { for (const x of [x0 + 0.02, x1 - 0.02]) tag(add(p, rbox(0.04, 1.86, 0.05, 0.01), g1, x, 1.03, 0), 'door'); for (const y of [0.12, 1.94]) add(p, rbox(x1 - x0, 0.04, 0.05, 0.01), g1, (x0 + x1) / 2, y, 0); };
    // the half that swings
    const hinge = new THREE.Group(); hinge.position.set(-0.82, 0, 0); group.add(hinge);
    const W = 0.9; frame(hinge, 0, W); bars(hinge, 0, W, 0.12, 1.94);
    tag(add(hinge, rbox(0.7, 0.62, 0.03, 0.012), g2, 0.44, 1.32, 0.02), 'door');
    add(hinge, new THREE.BoxGeometry(0.6, 0.47, 0.008), tex(drawing(2)), 0.44, 1.32, 0.04);
    for (const y of [1.08, 1.32]) rodX(hinge, 0.03, 0.04, rubber, W + 0.012, y, 0);
    const plate = tag(add(hinge, rbox(0.036, 0.52, 0.13, 0.008), steel, W + 0.048, 1.2, 0), 'plate');
    // the half that stays still
    frame(group, 0.4, 0.85); bars(group, 0.4, 0.85, 0.12, 0.92);
    add(group, rbox(0.43, 1.0, 0.03, 0.01), g2, 0.625, 1.43, 0);
    add(group, new THREE.BoxGeometry(0.32, 0.25, 0.008), tex(drawing(1)), 0.625, 1.76, 0.02);
    const amber = mat(0xff9a1f, { roughness: 0.25, emissive: 0xff8a00, emissiveIntensity: 0.25 });
    add(group, rbox(0.2, 0.06, 0.05, 0.02), amber, 0.625, 1.53, 0.035);
    // camera bell in its box
    for (const [w, h, x, y] of [[0.3, 0.02, 0, 0.18], [0.3, 0.02, 0, -0.18], [0.02, 0.36, -0.15, 0], [0.02, 0.36, 0.15, 0]]) add(group, rbox(w, h, 0.1, 0.005), g1, 0.625 + x, 1.27 + y, 0.06);
    tag(add(group, rbox(0.13, 0.29, 0.05, 0.02), mat(0x23262d, { roughness: 0.3 }), 0.625, 1.27, 0.045), 'bell');
    tag(add(group, rbox(0.115, 0.1, 0.012, 0.01), mat(0xaab3bd, { roughness: 0.4, metalness: 0.4 }), 0.625, 1.185, 0.072), 'bell');
    rodZ(group, 0.03, 0.02, mat(0x8fa0b5, { metalness: 0.7, roughness: 0.2 }), 0.625, 1.36, 0.072);
    rodZ(group, 0.021, 0.022, mat(0x14213c, { roughness: 0.05 }), 0.625, 1.36, 0.075);
    const lit = mat(0xf2f5f8, { emissive: 0x6fc8ff, emissiveIntensity: 0 });
    tag(rodZ(group, 0.026, 0.02, lit, 0.625, 1.185, 0.082), 'bell');
    const m = magnet(group, true, 0.268, 1.2, 0);
    for (const y of [1.08, 1.32]) rodX(group, 0.034, 0.06, rubber, 0.37, y, 0);
    return { group, hinge, turn: 1.25, magnet: m, plate, bell: new THREE.Vector3(0.625, 1.185, 0.1), pushX: -0.32,
      wires: [wire(group, [far(1.73, BY, RZ + 0.03), far(1.56, BY, RZ + 0.03), far(1.56, 2.16, RZ + 0.03), [0.27, 2.2, 0.075], [0.27, 1.47, 0.02]], 60)],
      light: (on, t) => { lit.emissiveIntensity = on * 1.4; amber.emissiveIntensity = 0.25 + on * (0.9 + 0.7 * Math.sin(t * 14)); } };
  }

  /** The other two gates hang from hinges on the right, with a long magnet at the top left. */
  function topMagnetGate(id: 'white' | 'home'): Gate {
    const home = id === 'home', group = new THREE.Group(); scene.add(group);
    const f = home ? mat(0x4a4f58, { roughness: 0.55, metalness: 0.25 }) : mat(0xf7f7f3, { roughness: 0.45 });
    const marble = mat(0xe6ded2, { roughness: 0.5 });
    if (home) {
      for (const x of [-0.92, 0.92, 2.95]) add(group, rbox(0.15, 2.4, 0.15, 0.015), f, x, 1.2, 0);
      add(group, rbox(4.1, 0.2, 0.2, 0.02), f, 1.0, 2.42, 0);
      add(group, rbox(1.75, 0.08, 0.12, 0.012), f, 0, 2.12, 0);
      for (let i = 0; i < 12; i++) add(group, rbox(1.84, 0.135, 0.035, 0.008), f, 1.935, 0.17 + i * 0.158, 0);
      for (const x of [1.02, 2.85]) add(group, rbox(0.05, 1.95, 0.05, 0.01), f, x, 1.02, 0.01);
    } else {
      for (const x of [-0.96, 1.1]) add(group, rbox(x < 0 ? 0.14 : 0.34, 2.35, 0.24, 0.015), marble, x, 1.17, 0);
      add(group, rbox(1.95, 0.16, 0.24, 0.02), mat(0xd9b878, { roughness: 0.95 }), 0.02, 2.34, 0);
      add(group, rbox(1.76, 0.12, 0.1, 0.012), f, 0, 2.18, 0);
    }
    const hinge = new THREE.Group(); hinge.position.set(0.82, 0, 0); group.add(hinge);
    const W = 1.64, cx = -W / 2, box = (w: number, h: number, x: number, y: number, z = 0, r = 0.006) => tag(add(hinge, rbox(w, h, 0.03, r), f, x, y, z), 'door');
    for (const x of [-0.03, -W + 0.03]) box(0.06, 2.0, x, 1.08);
    for (const y of [0.1, 2.06]) box(W, 0.06, cx, y);
    if (home) for (let i = 0; i < 12; i++) box(W - 0.1, 0.14, cx, 0.21 + i * 0.16);
    else {
      tag(add(hinge, new THREE.BoxGeometry(W - 0.08, 1.92, 0.012), mat(0x3d5148, { roughness: 0.12, metalness: 0.2 }), cx, 1.08, -0.03), 'door');
      box(W, 0.07, cx, 1.16);
      // seven branches of square, nested arms
      const t = 0.024, base = 1.23, tipY = 1.7;
      box(t, tipY - 1.16, cx, (tipY + 1.16) / 2);
      for (const [r, y] of [[0.14, base + 0.2], [0.28, base + 0.12], [0.42, base + 0.04]]) { box(r * 2 + t, t, cx, y); for (const s of [-1, 1]) box(t, tipY - y, cx + s * r, (tipY + y) / 2); }
      for (let i = -3; i <= 3; i++) add(hinge, new THREE.ConeGeometry(0.034, 0.06, 4), f, cx + i * 0.14, tipY + 0.025, 0);
      for (let i = -5; i <= 5; i++) box(t, 1.04, cx + i * 0.135, 0.62);
      // curly scrolls: a pair beside the menorah, a pair by the tablets, a pair near the ground
      for (const [x, y] of [[0.6, 1.475], [0.3375, 0.66], [0.6, 0.36]]) for (const s of [-1, 1]) for (const up of [1, -1]) add(hinge, new THREE.TorusGeometry(0.055, 0.009, 8, 24, 5), f, cx + s * x, y + up * 0.075, 0.01).rotation.z = up > 0 ? 0 : Math.PI;
      for (const s of [-1, 1]) { box(0.085, 0.13, cx + s * 0.044, 0.74, 0.02); const c = rodZ(hinge, 0.0425, 0.03, f, cx + s * 0.044, 0.805, 0.02); tag(c, 'door'); }
    }
    const MX = -0.4;
    const plate = tag(add(hinge, rbox(0.72, 0.11, 0.05, 0.008), steel, MX - 0.82, 1.8, 0.05), 'plate');
    rodZ(hinge, 0.02, 0.006, mat(0x9aa5b1, { metalness: 0.9, roughness: 0.3 }), MX - 0.82, 1.8, 0.078);
    const m = magnet(group, false, MX, 2.0, 0.06);
    add(group, rbox(0.5, 0.06, 0.05, 0.01), steel, MX, 2.105, 0.05);
    // bell or keypad
    const bx = home ? -0.92 : 1.1, bz = home ? 0.09 : 0.135, by = 1.24;
    const keys: THREE.MeshStandardMaterial[] = [];
    tag(add(group, rbox(0.14, 0.22, 0.04, 0.02), mat(home ? 0x7a828e : 0x23262d, { roughness: 0.35, metalness: 0.2 }), bx, by, bz), 'bell');
    if (home) for (let i = 0; i < 12; i++) { const k = mat(0x2f9bff, { emissive: 0x1f8dff, emissiveIntensity: 0.9 }); keys.push(k); tag(add(group, rbox(0.027, 0.031, 0.012, 0.005), k, bx - 0.036 + (i % 3) * 0.036, by + 0.063 - Math.floor(i / 3) * 0.042, bz + 0.024), 'bell'); }
    else {
      rodZ(group, 0.026, 0.02, mat(0x14213c, { roughness: 0.05 }), bx, by + 0.055, bz + 0.018);
      const k = mat(0xf2f5f8, { emissive: 0x6fc8ff, emissiveIntensity: 0 }); keys.push(k); tag(rodZ(group, 0.028, 0.02, k, bx, by - 0.045, bz + 0.02), 'bell');
    }
    if (home) powerBox(group, -1.62, 1.95, 0.06);
    const wires = home
      ? [wire(group, [[-1.62, 1.77, 0.02], [-1.62, by, 0.02], [-1.0, by, 0.085]], 9), wire(group, [[bx, by + 0.12, 0.09], [bx, 2.22, 0.09], [-0.4, 2.22, 0.09], [-0.4, 2.08, 0.06]], 14)]
      : [wire(group, [[1.73, BY, RZ + 0.03], [1.56, BY, RZ + 0.03], [1.56, 2.19, RZ + 0.03], [1.56, 2.19, 0.14], [-0.4, 2.19, 0.14], [-0.4, 2.08, 0.06]], 26)];
    return { group, hinge, turn: -1.25, magnet: m, plate, wires, bell: new THREE.Vector3(bx, by - 0.03, bz + 0.03), pushX: -0.1,
      light: (on, t) => keys.forEach((k, i) => { k.emissiveIntensity = home ? 0.7 + on * (Math.floor(t * 4) * 5 % 12 === i ? 3 : 0) : on * 1.4; }) };
  }
  const gates: Record<GateId, Gate> = { green: greenGate(), white: topMagnetGate('white'), home: topMagnetGate('home') };

  // ── People ──────────────────────────────────────────────────────────────
  const kid = person(0.98, C.sun, 0x6b4226, 0xe8b288, false); scene.add(kid.g);
  const pal = person(0.92, C.coral, 0x2f2320, 0xc98d62, true); pal.g.position.set(-1.75, 0, 0.8); pal.g.rotation.y = 0.55; scene.add(pal.g);
  const abba = person(1.72, 0x3f7fc4, 0x3a2a20, 0xf0c39c, false); scene.add(abba.g);
  {
    const r = 1.72 * 0.15;
    const beard = add(abba.head, new THREE.SphereGeometry(r * 1.03, 28, 16, 0, Math.PI * 2, Math.PI * 0.635, Math.PI * 0.365), mat(0x3a2a20, { roughness: 0.95 })); beard.rotation.x = 0.04;
    const kippa = add(abba.head, new THREE.SphereGeometry(r * 1.14, 28, 12, 0, Math.PI * 2, 0, 0.55), mat(C.sky, { roughness: 0.9 })); kippa.rotation.x = -0.4;
  }
  scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if ((o as THREE.Mesh).isMesh && !m!.transparent && !(m as any).isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });

  const down = new THREE.Vector3(0, -1, 0), qa = new THREE.Quaternion(), qi = new THREE.Quaternion();
  let cur = gates.green, curId: GateId = 'green';
  const reach = (who: ReturnType<typeof person>, i: number, to: THREE.Vector3, k: number, rest: number) => {
    const a = who.arms[i]; who.g.updateWorldMatrix(true, false);
    const d = who.g.worldToLocal(to.clone()).sub(a.position), len = d.length() / (a.userData.len as number);
    a.quaternion.copy(qi.setFromAxisAngle(new THREE.Vector3(0, 0, 1), rest).slerp(qa.setFromUnitVectors(down, d.normalize()), k));
    a.scale.y = lerp(1, Math.min(1.45, len), k);
  };
  for (const [w, h] of [[teacher, 1.56], [abba, 1.72]] as const) w.arms.forEach((a) => (a.userData.len = h * 0.33));

  function pose(p: Pose) {
    curId = p.gate; cur = gates[p.gate];
    for (const id of Object.keys(gates) as GateId[]) gates[id].group.visible = id === p.gate;
    const home = p.gate === 'home';
    const away = p.gate === 'green';
    gan.position.set(away ? FAR.x : 0, 0, away ? FAR.z : 0); gan.scale.setScalar(away ? FAR.s : 1); gan.updateMatrixWorld(true);
    gan.visible = !home; homeSide.visible = home; greenFence.visible = p.gate === 'green'; bamboo.visible = p.gate === 'white'; wallL.visible = !home;
    cur.hinge.rotation.y = cur.turn * p.door + p.shake * 0.006;
    cur.magnet.pose(p); cur.light(p.beep, p.time);
    if (home) { cur.wires[0](p.flow, 1); cur.wires[1](p.flow, p.awake); } else { wireA(p.flow, 1); cur.wires[0](p.flow, p.awake); }
    btn.position.z = RZ + 0.07 - p.press * 0.026; btnMat.emissiveIntensity = 0.15 + p.press * 0.9;
    (screenOn.material as THREE.MeshBasicMaterial).opacity = Math.min(1, p.ring * 1.2);

    const b = Math.sin(p.time * 1.7) * 0.012;
    reach(teacher, 0, gan.localToWorld(new THREE.Vector3(BX, BY, RZ + 0.13 - p.press * 0.026)), p.arm, -0.22);
    teacher.arms[1].rotation.z = 0.22 + b; teacher.head.rotation.y = lerp(0.1, -0.35, p.arm); teacher.head.rotation.z = b;
    // abba, to the right of whatever he has to press
    const A = abba.g, r = p.ring;
    A.position.set(lerp(home ? 1.5 : 1.12, cur.bell.x + 0.42, r), 0, lerp(1.12, 0.64, r)); A.rotation.y = lerp(-0.5, -Math.PI + 0.55, r);
    reach(abba, 1, cur.bell, Math.max(0, r * 2 - 1), 0.2 + b);
    abba.arms[0].rotation.z = -0.2 - b; abba.head.rotation.z = b;
    // child at the gate
    const k = p.kid, K = kid.g, hop = Math.abs(Math.sin(p.time * 6.2)) * 0.11 * p.hop;
    K.position.set(lerp(-1.2, cur.pushX, k), hop, lerp(0.95, 0.4, k)); K.rotation.set(0, lerp(0.35, Math.PI * 0.95, k), 0);
    kid.head.rotation.x = lerp(-0.14, 0.05, k); kid.head.rotation.z = b * 2;
    kid.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(lerp(0, -1.45, k) - p.hop * 2.5, 0, s * (0.25 * (1 - k) + 0.35 * p.hop)); });
    if (k > 0.5) K.rotateX(0.16 + p.shake * 0.03);
    pal.g.position.y = Math.abs(Math.sin(p.time * 6.2 + 1)) * 0.1 * p.hop;
    pal.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-p.hop * 2.4, 0, s * (0.25 + 0.3 * p.hop)); });
    pal.head.rotation.z = -b * 2; pal.head.rotation.x = -0.14;
  }

  const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const anchors: Record<PartId, () => THREE.Vector3> = {
    magnet: () => cur.magnet.mag.localToWorld(curId === 'green' ? v3(0, 0.29, 0.08) : v3(0.2, 0.11, 0.06)),
    coil: () => cur.magnet.mag.localToWorld(curId === 'green' ? v3(0, 0.22, 0.05) : v3(0, 0.1, 0.05)),
    plate: () => cur.plate.localToWorld(curId === 'green' ? v3(-0.16, 0.02, 0.07) : v3(-0.2, -0.05, 0.03)),
    button: () => gan.localToWorld(v3(BX, BY - 0.15, RZ + 0.1)),
    power: () => (curId === 'home' ? v3(-1.62, 2.14, 0.1) : gan.localToWorld(v3(2.86, 2.05, RZ + 0.1))),
    bell: () => cur.bell.clone(),
    door: () => cur.hinge.localToWorld(v3(cur.turn > 0 ? 0.45 : -0.8, 0.6, 0.05)),
  };
  const ray = new THREE.Raycaster();
  const shown = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  return {
    renderer, scene, camera, pose, anchors,
    pick(x: number, y: number): PartId | null {
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      const hit = ray.intersectObjects(pickable, false).find((h) => shown(h.object));
      return hit ? hit.object.userData.part : null;
    },
    resize(w: number, h: number, dpr = 1) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    render() { renderer.render(scene, camera); },
  };
}
