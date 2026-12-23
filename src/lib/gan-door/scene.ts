// The gan door, in 3D. Everything on screen is a pure function of a Pose, so the page can
// animate it live and scripts/gan-door/render-film.mjs can render the same scene frame by frame.
//
// We are inside the gan looking at a door that swings outward. The magnet hangs from the frame,
// the steel plate rides on the door, and pressing the button cuts the current. The coil is drawn
// as a simple spiral round an iron bar; a real lock winds it flat round the middle of an E-shaped core.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Pose {
  awake: number;   // 1 = current on, magnet holding
  door: number;    // 0 shut … 1 wide open
  press: number;   // button pushed in
  xray: number;    // 1 = see inside the magnet
  arm: number;     // teacher's arm reaching the button
  kid: number;     // 0 standing back … 1 at the door, pushing
  shake: number;   // -1..1 door rattle
  hop: number;     // 0..1 children jumping
  flow: number;    // how far the electricity has travelled (only grows while awake)
  time: number;    // seconds, for idle motion
}
export const REST: Pose = { awake: 1, door: 0, press: 0, xray: 0, arm: 0, kid: 0, shake: 0, hop: 0, flow: 0, time: 0 };

export type PartId = 'magnet' | 'plate' | 'button' | 'coil' | 'power' | 'door';
export interface View { pos: [number, number, number]; at: [number, number, number] }
export const VIEWS: Record<'door' | 'magnet' | 'inside' | 'button', View> = {
  door: { pos: [0.35, 1.5, 5.1], at: [0.12, 1.24, 0] },
  magnet: { pos: [-0.75, 1.5, 1.5], at: [0.05, 1.98, 0.05] },
  inside: { pos: [0.12, 1.95, 1.42], at: [0.05, 1.99, 0.1] },
  button: { pos: [0.55, 1.62, 1.9], at: [1.02, 1.42, 0.05] },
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

export function createGanDoor(canvas: HTMLCanvasElement, opts: { shadows?: boolean; preserve?: boolean } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!opts.preserve });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = opts.shadows !== false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9def7);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 60);

  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xe9b98a, 0.5));
  const key = new THREE.DirectionalLight(0xfff0d6, 2.1);
  key.position.set(-2.6, 4.6, 4.4); key.target.position.set(0, 1, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3, bottom: -2.4, near: 1, far: 12 });
  scene.add(key, key.target);

  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const pickable: THREE.Object3D[] = [];
  const tag = (o: THREE.Object3D, id: PartId) => { o.userData.part = id; pickable.push(o); };

  // ── Room ────────────────────────────────────────────────────────────────
  const wall = mat(C.cream, { roughness: 0.95 }), dado = mat(0xf9b59f, { roughness: 0.9 }), trim = mat(0xffffff, { roughness: 0.6 });
  const ws = new THREE.Shape();
  ([[-4.6, 0], [-0.56, 0], [-0.56, 2.14], [0.56, 2.14], [0.56, 0], [4.6, 0], [4.6, 8], [-4.6, 8]] as const).forEach(([x, y], i) => (i ? ws.lineTo(x, y) : ws.moveTo(x, y)));
  add(scene, new THREE.ExtrudeGeometry(ws, { depth: 0.16, bevelEnabled: false }), wall, 0, 0, -0.08);
  for (const s of [-1, 1]) {
    add(scene, new THREE.BoxGeometry(3.98, 0.8, 0.02), dado, s * 2.6, 0.4, 0.09);
    add(scene, rbox(3.98, 0.05, 0.05), trim, s * 2.6, 0.82, 0.1);
    add(scene, rbox(0.1, 2.24, 0.24, 0.02), trim, s * 0.57, 1.1, 0);
  }
  add(scene, rbox(1.24, 0.12, 0.24, 0.02), trim, 0, 2.19, 0);
  const floor = canvasTex(1024, 1024, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ['#e2b27b', '#dca970', '#e7ba86', '#d9a66c'][i % 4]; g.fillRect(i * 128, 0, 128, 1024);
      g.fillStyle = 'rgba(120,72,30,.35)'; g.fillRect(i * 128, 0, 3, 1024); g.fillRect(i * 128, (i * 397) % 1024, 128, 3);
    }
  });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(4, 2.4);
  const fl = add(scene, new THREE.PlaneGeometry(9, 5.5), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6, envMapIntensity: 0.4 }), 0, 0, 2.7);
  fl.rotation.x = -Math.PI / 2;
  [[0.98, C.sky], [0.8, 0xfff6e2], [0.58, C.sun], [0.34, C.coral]].forEach(([r, c], i) =>
    add(scene, new THREE.CylinderGeometry(r, r, 0.012, 64), mat(c, { roughness: 1 }), 0.05, 0.007 + i * 0.006, 1.35));
  // bunting
  const flags = [C.coral, C.sun, C.sky, C.green];
  for (let i = 0; i < 17; i++) {
    const u = i / 16, x = -3.2 + u * 6.4, y = 3.02 - 0.3 * Math.sin(((u * 2) % 1) * Math.PI);
    const s = new THREE.Shape(); s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.lineTo(0, -0.24);
    add(scene, new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }), mat(flags[i % 4]), x, y, 0.13);
  }
  [[-1.32, 1.72, 0.05], [-2.02, 1.6, -0.06], [-1.36, 1.2, -0.04]].forEach(([x, y, r], i) => {
    const p = add(scene, new THREE.BoxGeometry(0.52, 0.41, 0.012), new THREE.MeshStandardMaterial({ map: drawing(i), roughness: 1, envMapIntensity: 0.4 }), x, y, 0.095);
    p.rotation.z = r;
  });
  // hooks and bags
  [0x6f8fe8, C.sun, C.coral].forEach((c, i) => {
    const x = 1.75 + i * 0.42;
    add(scene, new THREE.SphereGeometry(0.03, 16, 12), trim, x, 1.2, 0.14);
    add(scene, rbox(0.28, 0.34, 0.13, 0.06), mat(c), x, 0.99, 0.18);
    add(scene, rbox(0.2, 0.14, 0.05, 0.025), mat(c).clone(), x, 0.92, 0.26);
  });

  // ── Playground outside ──────────────────────────────────────────────────
  const grass = add(scene, new THREE.CircleGeometry(16, 48), mat(0x8ccf6e, { roughness: 1 }), 0, -0.02, -14); grass.rotation.x = -Math.PI / 2;
  const path = add(scene, new THREE.PlaneGeometry(1.1, 6), mat(0xf3dcb0, { roughness: 1 }), 0, -0.01, -3.1); path.rotation.x = -Math.PI / 2;
  for (const [x, z, s] of [[-1.7, -7, 1.3], [2.6, -8, 1.6], [0.4, -11, 1.5]]) {
    add(scene, new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 1.1 * s, 14), mat(0xa9713f), x, 0.55 * s, z);
    for (const [a, b, r] of [[0, 1.5, 0.6], [-0.4, 1.25, 0.42], [0.42, 1.3, 0.45]]) add(scene, new THREE.SphereGeometry(r * s, 24, 18), mat(0x58b368, { roughness: 1 }), x + a * s, b * s, z);
  }
  const slide = add(scene, rbox(0.5, 0.05, 1.9, 0.02), mat(C.coral), 0.55, 0.62, -4.4); slide.rotation.set(0.66, 0.5, 0);
  for (const x of [0.02, 0.42]) add(scene, new THREE.CylinderGeometry(0.03, 0.03, 1.25, 10), mat(C.sun), x, 0.62, -5.3);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffdf6b })); sun.position.set(-1.3, 5, -15); scene.add(sun);

  // ── Door ────────────────────────────────────────────────────────────────
  const hinge = new THREE.Group(); hinge.position.set(-0.52, 0, -0.02); scene.add(hinge);
  const leaf = new THREE.Group(); leaf.position.x = 0.52; hinge.add(leaf);
  const slab = add(leaf, rbox(1.02, 2.1, 0.055, 0.015), mat(C.sky, { roughness: 0.5 }), 0, 1.07, 0); tag(slab, 'door');
  const panel = mat(0x6cbcec, { roughness: 0.5 });
  tag(add(leaf, rbox(0.74, 0.62, 0.02, 0.01), panel, 0, 0.45, 0.028), 'door');
  // round window
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshStandardMaterial({ color: 0xd9f3ff, roughness: 0.08, metalness: 0.1 })); win.position.set(0, 1.36, 0.0285); leaf.add(win); tag(win, 'door');
  add(leaf, new THREE.TorusGeometry(0.205, 0.025, 16, 48), trim, 0, 1.36, 0.03);
  const bar = add(leaf, new THREE.CapsuleGeometry(0.018, 0.3, 6, 14), mat(0xe9edf2, { metalness: 0.9, roughness: 0.25 }), 0.4, 1.0, 0.075);
  tag(bar, 'door');
  const steel = mat(0xe6ebf1, { metalness: 0.7, roughness: 0.38, envMapIntensity: 0.95 });
  const plate = add(leaf, rbox(0.72, 0.21, 0.022, 0.008), steel, 0.07, 1.975, 0.039); tag(plate, 'plate');
  add(leaf, new THREE.CylinderGeometry(0.02, 0.02, 0.006, 24), mat(0x9aa5b1, { metalness: 0.9, roughness: 0.3 }), 0.07, 1.893, 0.05).rotation.x = Math.PI / 2;

  // ── Magnet ──────────────────────────────────────────────────────────────
  const mag = new THREE.Group(); mag.position.set(0.07, 2.02, 0.095); scene.add(mag);
  const shellMat = mat(0xe3e8ee, { metalness: 0.55, roughness: 0.36, transparent: true, emissive: 0xffb52e, emissiveIntensity: 0 });
  const shell = add(mag, rbox(0.74, 0.17, 0.12, 0.028), shellMat); tag(shell, 'magnet');
  const faces = [faceTex(true), faceTex(false)].map((t) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.165), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    f.position.z = 0.0615; f.renderOrder = 3; mag.add(f);
    return f;
  });
  const core = add(mag, rbox(0.6, 0.062, 0.062, 0.008), mat(0x6d7784, { metalness: 0.8, roughness: 0.4 }));
  const N = 15, coilPts: THREE.Vector3[] = [];
  for (let i = 0; i <= N * 24; i++) { const a = (i / 24) * Math.PI * 2; coilPts.push(new THREE.Vector3(0.265 - (0.53 * i) / (N * 24), 0.053 * Math.cos(a), 0.047 * Math.sin(a))); }
  const coilCurve = new THREE.CatmullRomCurve3(coilPts);
  const copper = mat(0xe07b3c, { metalness: 0.6, roughness: 0.3, emissive: 0xff8a1f, emissiveIntensity: 0 });
  const coil = add(mag, new THREE.TubeGeometry(coilCurve, N * 28, 0.0095, 8), copper); tag(coil, 'coil');
  // arms that hug the plate
  const mitt = mat(C.sun, { roughness: 0.6 });
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 0.365, -0.02, 0.0); mag.add(a);
    const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.03), new THREE.Vector3(s * 0.055, 0.004, 0.01), new THREE.Vector3(s * 0.045, -0.02, -0.035), new THREE.Vector3(-s * 0.0, -0.05, -0.036)]);
    add(a, new THREE.TubeGeometry(cv, 24, 0.0135, 10), mitt);
    add(a, new THREE.SphereGeometry(0.027, 18, 14), mitt, -s * 0.012, -0.055, -0.03);
    return a;
  });
  // glow
  const glowTex = canvasTex(256, 128, (g) => { const r = g.createRadialGradient(128, 64, 4, 128, 64, 64); r.addColorStop(0, 'rgba(255,214,92,.95)'); r.addColorStop(0.45, 'rgba(255,196,60,.35)'); r.addColorStop(1, 'rgba(255,190,50,0)'); g.setTransform(2, 0, 0, 1, -128, 0); g.fillStyle = r; g.fillRect(0, 0, 256, 128); });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glow.position.set(0, 0, -0.03); glow.renderOrder = 1; mag.add(glow);
  // Zzz
  const zTex = canvasTex(128, 128, (g) => { g.font = '700 110px Fredoka, "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText('z', 64, 58); g.fillStyle = '#5a78c9'; g.fillText('z', 64, 58); });
  const zs = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false, toneMapped: false })); s.renderOrder = 5; mag.add(s); return s; });

  // ── Power box, button, wire ─────────────────────────────────────────────
  const BX = 1.05, BY = 1.4;
  const box = add(scene, rbox(0.3, 0.34, 0.12, 0.03), mat(0x5f6fb5, { roughness: 0.5 }), 1.5, 2.42, 0.14); tag(box, 'power');
  const bolt = new THREE.Shape(); ([[0.025, 0.1], [-0.06, -0.012], [-0.008, -0.012], [-0.025, -0.1], [0.06, 0.02], [0.008, 0.02]] as const).forEach(([x, y], i) => (i ? bolt.lineTo(x, y) : bolt.moveTo(x, y)));
  const boltM = mat(C.sun, { emissive: 0xffb52e, emissiveIntensity: 0.5 });
  tag(add(scene, new THREE.ExtrudeGeometry(bolt, { depth: 0.012, bevelEnabled: false }), boltM, 1.5, 2.42, 0.2), 'power');
  tag(add(scene, rbox(0.25, 0.25, 0.035, 0.03), trim, BX, BY, 0.1), 'button');
  add(scene, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 40), mat(0xb9c2cc, { metalness: 0.7, roughness: 0.3 }), BX, BY, 0.122).rotation.x = Math.PI / 2;
  const btnMat = mat(C.green, { roughness: 0.35, emissive: 0x35ff8a, emissiveIntensity: 0.15 });
  const btn = add(scene, new THREE.CylinderGeometry(0.07, 0.074, 0.06, 40), btnMat, BX, BY, 0.15); btn.rotation.x = Math.PI / 2; tag(btn, 'button');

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
  const wireA = corner([[1.5, 2.25, 0.115], [1.5, 1.4, 0.115], [1.17, 1.4, 0.115]]);
  const wireB = corner([[1.05, 1.52, 0.115], [1.05, 2.36, 0.115], [0.34, 2.36, 0.115], [0.34, 2.24, 0.14], [0.34, 2.09, 0.14]]);
  const wireMat = [0, 1].map(() => mat(0xffb01f, { roughness: 0.5, emissive: 0xffa012, emissiveIntensity: 0.2 }));
  [wireA, wireB].forEach((c, i) => add(scene, new THREE.TubeGeometry(c as any, 160, 0.014, 10), wireMat[i]));
  // sparks of electricity
  const mkSparks = (n: number, r: number, parent: THREE.Object3D) => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfffbe0, toneMapped: false }), n);
    m.frustumCulled = false; m.renderOrder = 4; parent.add(m); return m;
  };
  const sA = mkSparks(9, 0.024, scene), sB = mkSparks(14, 0.024, scene), sC = mkSparks(46, 0.0125, mag);

  // ── People ──────────────────────────────────────────────────────────────
  const teacher = person(1.62, 0x7c6bd6, 0x5a3825, 0xf0c39c, true); teacher.g.position.set(1.62, 0, 0.52); teacher.g.rotation.y = -0.5; scene.add(teacher.g);
  const kid = person(0.98, C.sun, 0x6b4226, 0xe8b288, false); scene.add(kid.g);
  const pal = person(0.92, C.coral, 0x2f2320, 0xc98d62, true); pal.g.position.set(-1.62, 0, 0.72); pal.g.rotation.y = 0.55; scene.add(pal.g);
  scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.Mesh).userData.part) { const m = (o as THREE.Mesh).material as THREE.Material; if (!m.transparent && !(m as any).isMeshBasicMaterial) { o.castShadow = o.receiveShadow = true; } } });

  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const place = (m: THREE.InstancedMesh, curve: THREE.Curve<THREE.Vector3> | THREE.CurvePath<THREE.Vector3>, phase: number, scale: number) => {
    for (let i = 0; i < m.count; i++) {
      const u = (((i + phase) / m.count) % 1 + 1) % 1;
      curve.getPointAt(u, P); S.setScalar(Math.max(0.0001, scale * Math.min(1, u * 14, (1 - u) * 14)));
      m.setMatrixAt(i, M.compose(P, Q, S));
    }
    m.instanceMatrix.needsUpdate = true;
  };
  const down = new THREE.Vector3(0, -1, 0), qa = new THREE.Quaternion(), qi = new THREE.Quaternion();
  const lerp = THREE.MathUtils.lerp;

  function pose(p: Pose) {
    hinge.rotation.y = p.door * 1.28 + p.shake * 0.006;
    btn.position.z = 0.15 - p.press * 0.026;
    btnMat.emissiveIntensity = 0.15 + p.press * 0.9;
    const breathe = 0.5 + 0.5 * Math.sin(p.time * 3.2);
    shellMat.opacity = 1 - 0.9 * p.xray; shellMat.depthWrite = p.xray < 0.4; shell.castShadow = p.xray < 0.4;
    shellMat.emissiveIntensity = p.awake * (0.09 + 0.05 * breathe) * (1 - p.xray);
    core.visible = coil.visible = sC.visible = p.xray > 0.02;
    copper.emissiveIntensity = p.awake * (0.5 + 0.25 * breathe);
    const blink = p.awake > 0.5 && p.time % 4.1 > 0.13;
    (faces[0].material as THREE.MeshBasicMaterial).opacity = (blink ? 1 : 0) * Math.max(0, 1 - 1.6 * p.xray);
    (faces[1].material as THREE.MeshBasicMaterial).opacity = (blink ? 0 : 1) * Math.max(0, 1 - 1.6 * p.xray);
    (glow.material as THREE.MeshBasicMaterial).opacity = p.awake * (0.42 + 0.16 * breathe);
    mag.scale.setScalar(1 + (p.awake > 0.5 ? 0 : 0.008 * Math.sin(p.time * 1.8)));
    arms.forEach((a) => { a.rotation.x = lerp(1.9, 0, p.awake); a.visible = p.xray < 0.6; });
    zs.forEach((z, i) => {
      const u = (p.time * 0.42 + i / 3) % 1;
      z.position.set(0.28 + u * 0.2 + 0.03 * Math.sin(u * 9), 0.06 + u * 0.36, 0.1); z.scale.setScalar(0.06 + u * 0.09);
      z.material.opacity = (1 - p.awake) * Math.sin(u * Math.PI) * (1 - 0.4 * p.xray);
    });
    const on = p.awake;
    wireMat[0].emissiveIntensity = 0.35; wireMat[1].emissiveIntensity = 0.04 + 0.4 * on;
    place(sA, wireA, p.flow * 1.6, 1); place(sB, wireB, p.flow * 1.6, on); place(sC, coilCurve, p.flow * 1.6, on);

    const b = Math.sin(p.time * 1.7) * 0.012;
    // teacher
    const T = teacher.g; T.position.y = 0;
    T.updateMatrixWorld();
    const sh = teacher.arms[0]; // the arm on the button side
    const target = T.worldToLocal(new THREE.Vector3(BX, BY, 0.2 - p.press * 0.026)).sub(sh.position).normalize();
    sh.quaternion.copy(qi.identity().slerp(qa.setFromUnitVectors(down, target), p.arm));
    if (p.arm < 0.02) sh.rotation.z = -0.22;
    sh.scale.y = lerp(1, 1.05, p.arm);
    teacher.arms[1].rotation.z = 0.22 + b; teacher.head.rotation.y = lerp(0.1, -0.35, p.arm); teacher.head.rotation.z = b;
    // child at the door
    const k = p.kid, K = kid.g, hop = Math.abs(Math.sin(p.time * 6.2)) * 0.11 * p.hop;
    K.position.set(lerp(-1.02, 0.02, k), hop, lerp(0.86, 0.42, k)); K.rotation.y = lerp(0.35, Math.PI * 0.95, k); K.rotation.x = 0;
    kid.head.rotation.x = lerp(-0.14, 0.05, k); kid.head.rotation.z = b * 2;
    kid.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(lerp(0, -1.45, k) - p.hop * 2.5, 0, s * (0.25 * (1 - k) + 0.35 * p.hop)); });
    if (k > 0.5) K.rotation.x = 0.0, K.rotateX(0.16 + p.shake * 0.03);
    pal.g.position.y = Math.abs(Math.sin(p.time * 6.2 + 1)) * 0.1 * p.hop;
    pal.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-p.hop * 2.4, 0, s * (0.25 + 0.3 * p.hop)); });
    pal.head.rotation.z = -b * 2; pal.head.rotation.x = -0.14;
  }

  const anchors: Record<PartId, () => THREE.Vector3> = {
    magnet: () => new THREE.Vector3(-0.2, 2.13, 0.16),
    coil: () => new THREE.Vector3(0.07, 1.96, 0.15),
    plate: () => plate.localToWorld(new THREE.Vector3(-0.26, -0.1, 0.02)),
    button: () => new THREE.Vector3(BX, BY - 0.15, 0.15),
    power: () => new THREE.Vector3(1.5, 2.6, 0.2),
    door: () => leaf.localToWorld(new THREE.Vector3(0, 0.5, 0.05)),
  };
  const ray = new THREE.Raycaster();
  return {
    renderer, scene, camera, pose, anchors,
    pick(x: number, y: number): PartId | null {
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      const hit = ray.intersectObjects(pickable, false)[0];
      return hit ? hit.object.userData.part : null;
    },
    resize(w: number, h: number, dpr = 1) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    render() { renderer.render(scene, camera); },
  };
}
