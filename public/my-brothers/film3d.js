/* I Am Looking For My Brothers — cinematic cut.
 *
 * A music video rendered live in WebGL. Every set, figure, cloth, light and particle is
 * built from code at load time: no models, no images, no video, no generative imagery.
 * The song (made with Suno) is the clock: every frame is a pure function of t, timed to
 * Suno's word-level lyric alignment and beat map (77.8 BPM, G minor).
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DUR = 273.8;
const SONG_ID = 'd22b71e8-d598-4b9a-ab44-6652936eb250';
const SOURCES = ['/my-brothers/song.mp3', `https://cdn1.suno.ai/${SONG_ID}.mp3`];

// ───────────────────────── math ─────────────────────────
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = (t, a, b) => smooth(seg(t, a, b));
const win = (t, a, b, fi = 1, fo = 1) => Math.min(ss(t, a, a + fi), 1 - ss(t, b - fo, b));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeIO = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const TAU = Math.PI * 2;
const lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const hash = (i) => { const r = rng(i * 9301 + 49297); r(); return r(); };
const noise1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), u) * 2 - 1; };
function h2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return mix(mix(h2(ix, iy), h2(ix + 1, iy), ux), mix(h2(ix, iy + 1), h2(ix + 1, iy + 1), ux), uy); }
function fbm2(x, y) { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * vnoise(x, y); x = x * 2.03 + 1.7; y = y * 2.03 - 0.9; a *= 0.5; } return s; }

// ───────────────────────── song data ─────────────────────────
const BEATS = [0.48,1.3,2.11,2.93,3.74,4.56,5.38,6.19,7.01,7.82,8.64,9.45,10.26,11.07,11.87,12.67,13.46,14.24,15.02,15.79,16.56,17.32,18.09,18.85,19.61,20.37,21.13,21.9,22.66,23.42,24.18,24.94,25.7,26.46,27.21,27.96,28.71,29.46,30.21,30.96,31.72,32.48,33.24,34,34.76,35.52,36.28,37.04,37.8,38.56,39.32,40.08,40.84,41.6,42.36,43.11,43.87,44.63,45.39,46.15,46.91,47.68,48.45,49.22,49.99,50.76,51.53,52.3,53.07,53.84,54.6,55.36,56.13,56.89,57.65,58.41,59.17,59.94,60.7,61.47,62.24,63.02,63.8,64.58,65.35,66.13,66.91,67.68,68.46,69.23,70,70.77,71.54,72.31,73.07,73.84,74.61,75.38,76.15,76.92,77.69,78.46,79.23,80,80.76,81.53,82.3,83.07,83.84,84.61,85.38,86.15,86.92,87.69,88.46,89.22,89.99,90.76,91.53,92.3,93.07,93.83,94.6,95.37,96.15,96.92,97.69,98.46,99.23,100,100.78,101.55,102.32,103.1,103.88,104.66,105.45,106.24,107.03,107.83,108.62,109.41,110.19,110.96,111.73,112.5,113.27,114.04,114.81,115.58,116.35,117.12,117.89,118.66,119.43,120.2,120.97,121.74,122.52,123.29,124.06,124.83,125.6,126.37,127.14,127.91,128.67,129.44,130.21,130.97,131.74,132.51,133.27,134.04,134.81,135.58,136.35,137.12,137.89,138.66,139.42,140.19,140.96,141.73,142.5,143.27,144.03,144.8,145.57,146.34,147.1,147.87,148.63,149.4,150.16,150.92,151.68,152.45,153.21,153.97,154.73,155.49,156.26,157.02,157.78,158.53,159.29,160.04,160.8,161.56,162.32,163.08,163.83,164.59,165.35,166.11,166.86,167.62,168.38,169.14,169.89,170.65,171.41,172.16,172.92,173.68,174.44,175.2,175.96,176.72,177.48,178.25,179.01,179.78,180.55,181.32,182.09,182.86,183.64,184.41,185.18,185.96,186.73,187.5,188.28,189.05,189.82,190.59,191.36,192.13,192.9,193.67,194.44,195.21,195.98,196.75,197.52,198.29,199.07,199.84,200.61,201.38,202.15,202.92,203.69,204.46,205.23,206,206.77,207.54,208.31,209.09,209.86,210.63,211.4,212.17,212.95,213.72,214.49,215.26,216.03,216.81,217.58,218.35,219.11,219.88,220.64,221.41,222.17,222.94,223.71,224.48,225.25,226.02,226.79,227.56,228.33,229.1,229.86,230.63,231.4,232.17,232.94,233.71,234.48,235.26,236.03,236.8,237.57,238.35,239.12,239.89,240.66,241.44,242.21,242.99,243.76,244.54,245.31,246.09,246.87,247.65,248.43,249.21,249.98,250.76,251.54,252.32,253.1,253.87,254.64,255.41,256.18,256.95,257.72,258.49,259.25,260.02,260.79,261.56,262.34,263.11,263.89,264.67,265.45,266.24,267.02,267.81,268.6,269.38,270.17,270.95,271.74,272.53,273.31];
const LYRICS = [
  [48.19, 52.57, 'I made a coat of many colors'], [54.52, 58.70, "Every thread a word I couldn't say"],
  [60.92, 64.00, "I loved him with his mother's eyes"], [64.24, 71.23, "And I never saw the shadow on the others' face"],
  [73.68, 77.13, 'Seventeen and dreaming of the stars'], [79.06, 83.78, 'Sheaves of wheat that bow before his feet'],
  [85.60, 89.47, 'Our father never looked at us that way'], [91.36, 97.24, 'So we buried all our anger, and we let it eat'],
  [98.07, 101.02, 'A stranger found me wandering'], [101.38, 103.62, 'And asked me what I seek'],
  [107.07, 110.13, 'I am looking for my brothers'], [110.19, 113.08, 'Et akhai anokhi mevakesh', 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ'],
  [113.52, 118.19, 'Through the desert, through the darkness'], [119.49, 122.36, 'I am looking for my brothers'],
  [122.48, 125.07, 'Even when you threw me in the pit'], [125.69, 130.71, 'I was looking for my brothers'],
  [145.40, 148.13, 'They brought me back a coat soaked red'], [148.41, 151.11, 'A wild beast has torn my son'],
  [151.31, 154.32, 'I will go down mourning to the grave'], [154.40, 156.94, 'Every color that I gave him, every color gone'],
  [157.33, 160.17, 'Take me, lord, instead of the boy'], [160.46, 163.40, "I cannot see my father's face"],
  [163.87, 167.04, 'If the child is not beside me'], [167.59, 174.76, "Let me be the slave in Benjamin's place"],
  [182.33, 185.90, 'Send everyone away'], [188.50, 193.81, 'Send everyone away'],
  [195.59, 197.08, 'Ani Yosef', 'אֲנִי יוֹסֵף'], [197.55, 199.53, 'I am Joseph'],
  [200.61, 203.47, 'Is my father still alive?', 'הַעוֹד אָבִי חָי'],
  [208.35, 211.33, 'I was looking for my brothers'], [211.39, 214.40, 'Et akhai anokhi mevakesh', 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ'],
  [214.40, 217.65, 'What you meant for evil'], [218.29, 220.22, 'Heaven turned to good'],
  [220.66, 223.82, 'I was looking for my brothers'], [224.04, 226.64, "Now I've found my brothers"],
  [232.52, 234.76, 'Now I can die'], [238.33, 240.77, 'I have seen your face'], [244.79, 249.11, 'You are still alive'],
  [252.82, 254.72, '', 'הִנֵּנִי'],
];
const CHAPTERS = [[0, 'Prologue'], [48, 'The Coat'], [73, 'The Dream'], [85, 'The Brothers'], [98, 'The Field'], [106.5, 'The Pit'], [131, 'Sold'], [145, 'The Coat Returned'], [157, 'Judah'], [175.7, 'Alone'], [195.55, 'Ani Yosef'], [208.3, 'My Brothers'], [231.5, 'Jacob'], [252.5, 'Hineni']];
const ENERGY = [[0, .08], [46, .18], [72, .3], [97, .45], [106.5, .95], [131, .6], [145, .5], [157, .7], [175, .35], [181, .1], [195, .12], [195.6, 1], [208, .95], [228, .9], [232, .35], [256, .15], [273.8, 0]];
function energy(t) { for (let i = 1; i < ENERGY.length; i++) if (t <= ENERGY[i][0]) { const [a, ea] = ENERGY[i - 1], [b, eb] = ENERGY[i]; return mix(ea, eb, smooth((t - a) / (b - a))); } return 0; }
function lastBeat(t) { let lo = 0, hi = BEATS.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (BEATS[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
function pulse(t, k = 5) { const i = lastBeat(t); return i < 0 ? 0 : Math.exp(-(t - BEATS[i]) * k); }

const COAT_HEX = ['#b3262e', '#e0a526', '#2c4f9e', '#2f8a57', '#c2602a', '#6e3a8c', '#3aa0c8'];
const COAT = COAT_HEX.map((h) => new THREE.Color(h));

// ───────────────────────── renderer ─────────────────────────
const glCanvas = document.getElementById('film');
const txt = document.getElementById('txt');
const tctx = txt.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(1);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.01);
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.05, 4000);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(960, 540), 0.5, 0.4, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uSat: { value: 1 }, uVig: { value: 0.8 }, uGrain: { value: 0.05 }, uAberr: { value: 0 }, uHeat: { value: 0 }, uBox: { value: 0.05 }, uTint: { value: new THREE.Color(1, 1, 1) }, uRes: { value: new THREE.Vector2(1920, 1080) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uFade,uFlash,uSat,uVig,uGrain,uAberr,uHeat,uBox; uniform vec3 uTint; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){ vec2 uv = vUv;
      uv.x += uHeat * 0.004 * sin(uv.y * 70. + uTime * 7.) * smoothstep(0.25, 0.9, 1. - uv.y);
      vec2 d = uv - 0.5; vec3 c;
      c.r = texture2D(tDiffuse, uv + d * uAberr * 0.012).r; c.g = texture2D(tDiffuse, uv).g; c.b = texture2D(tDiffuse, uv - d * uAberr * 0.012).b;
      float y = dot(c, vec3(.299,.587,.114)); c = mix(vec3(y), c, uSat) * uTint;
      c *= mix(1., smoothstep(1.0, 0.25, length(d * vec2(1., .78))), uVig);
      c += (h(uv * uRes + fract(uTime * 7.31)) - 0.5) * uGrain;
      c = mix(c, vec3(1., .97, .9), uFlash); c *= 1. - uFade;
      c *= 1. - (step(uv.y, uBox) + step(1. - uBox, uv.y));
      gl_FragColor = vec4(c, 1.); }`,
});
composer.addPass(grade);

let W = 1920, H = 1080, quality = 1, slow = 0, lastFrame = 0;
function resize() {
  const r = glCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(320, Math.round(Math.min(r.width * dpr, 1920) * quality));
  H = Math.round(W * 9 / 16);
  renderer.setSize(W, H, false);
  composer.setSize(W, H);
  bloom.resolution.set(W / 2, H / 2);
  grade.uniforms.uRes.value.set(W, H);
  txt.width = W; txt.height = H;
}

// ───────────────────────── lights ─────────────────────────
const hemi = new THREE.HemisphereLight(0x8899cc, 0x1a1008, 0.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 260 });
scene.add(sun); scene.add(sun.target);
const rim = new THREE.DirectionalLight(0xffffff, 0); scene.add(rim); scene.add(rim.target);
const lamp = new THREE.PointLight(0xffaa55, 0, 18, 2); lamp.userData.base = 0xffaa55; scene.add(lamp);
const torches = Array.from({ length: 8 }, () => { const l = new THREE.PointLight(0xff9a3c, 0, 26, 2); scene.add(l); return l; });

// ───────────────────────── environments ─────────────────────────
const C = (h) => new THREE.Color(h);
const ENVS = {
  night: { top: '#03040d', mid: '#0b1233', hor: '#2c2546', sunDir: [-0.25, 0.32, -1], sunCol: '#dfe6ff', sunSize: 0.0012, glow: 0.35, stars: 1, light: '#8fa6ff', li: 0.9, hs: '#2a3a7a', hg: '#0a0806', hi: 0.45, fog: '#141225', fd: 0.006, sand: '#5a5068', exp: 1.05, rimC: '#9fb4ff', ri: 0.6 },
  amber: { top: '#1c1438', mid: '#9a4a36', hor: '#ffb066', sunDir: [0.35, 0.05, -1], sunCol: '#ffcf8a', sunSize: 0.004, glow: 2.2, stars: 0.05, light: '#ffb070', li: 3.0, hs: '#7a5a8a', hg: '#2a1408', hi: 0.5, fog: '#a8603a', fd: 0.005, sand: '#d39a60', exp: 0.95, rimC: '#ffcf8a', ri: 1.5 },
  red: { top: '#12030a', mid: '#5c1010', hor: '#ff4a1a', sunDir: [0.05, 0.035, -1], sunCol: '#ff9a50', sunSize: 0.006, glow: 3.5, stars: 0.15, light: '#ff5a28', li: 3.2, hs: '#6a1a20', hg: '#100404', hi: 0.35, fog: '#5a1408', fd: 0.006, sand: '#9a3a20', exp: 1.0, rimC: '#ff6a30', ri: 2.2 },
  field: { top: '#0b0f1e', mid: '#3b3350', hor: '#e8906a', sunDir: [-0.45, 0.05, -1], sunCol: '#ffc89a', sunSize: 0.003, glow: 2.0, stars: 0.3, light: '#ffb088', li: 2.2, hs: '#4a4a7a', hg: '#14100c', hi: 0.45, fog: '#6a4a5a', fd: 0.012, sand: '#6a5a50', exp: 1.0, rimC: '#ffc89a', ri: 1.2, grassBase: '#0d0a0c', grassTip: '#6a5a4a' },
  sunset: { top: '#1a0b22', mid: '#7a2240', hor: '#ff8a38', sunDir: [0.12, 0.045, -1], sunCol: '#ffd28a', sunSize: 0.012, glow: 3.0, stars: 0.05, light: '#ff8a40', li: 2.6, hs: '#5a2a4a', hg: '#1a0808', hi: 0.4, fog: '#8a3a2a', fd: 0.0028, sand: '#a04a2a', exp: 0.95, rimC: '#ffb060', ri: 1.8 },
  rain: { top: '#040508', mid: '#0c0f16', hor: '#1a1f28', sunDir: [0.3, 0.5, -1], sunCol: '#8090b0', sunSize: 0.0, glow: 0.1, stars: 0, light: '#7f90b8', li: 0.9, hs: '#2a3448', hg: '#060608', hi: 0.45, fog: '#0e1118', fd: 0.035, sand: '#3a3840', exp: 1.1, rimC: '#a8b8d8', ri: 1.4 },
  dawn: { top: '#0e1636', mid: '#5a4a7a', hor: '#ffae6a', sunDir: [0, 0.03, -1], sunCol: '#ffd8a0', sunSize: 0.006, glow: 2.6, stars: 0.35, light: '#ffb878', li: 2.6, hs: '#6a6aa0', hg: '#1a1010', hi: 0.55, fog: '#6a5070', fd: 0.006, sand: '#b07a5a', exp: 1.0, rimC: '#ffd0a0', ri: 1.6 },
  gold: { top: '#2e3266', mid: '#e0906a', hor: '#ffe2a0', sunDir: [0, 0.1, -1], sunCol: '#fff0c8', sunSize: 0.007, glow: 1.8, stars: 0, light: '#ffd8a0', li: 3.2, hs: '#a0a0d0', hg: '#2a1a10', hi: 0.6, fog: '#e0b088', fd: 0.008, sand: '#c09060', exp: 0.95, rimC: '#fff0c8', ri: 2.4, grassBase: '#1a1408', grassTip: '#9a9a40' },
  space: { top: '#000004', mid: '#02020c', hor: '#070720', sunDir: [0, -1, 0], sunCol: '#000000', sunSize: 0, glow: 0, stars: 1.2, light: '#ffd8a0', li: 1.2, hs: '#202040', hg: '#000000', hi: 0.2, fog: '#000000', fd: 0.0, sand: '#000000', exp: 1.0, rimC: '#ffffff', ri: 0 },
  dream: { top: '#030616', mid: '#0f1438', hor: '#2a2050', sunDir: [0.5, 0.35, -1], sunCol: '#dfe6ff', sunSize: 0.003, glow: 0.5, stars: 1, light: '#9fb0ff', li: 1.2, hs: '#2a3a7a', hg: '#060410', hi: 0.5, fog: '#141030', fd: 0.02, sand: '#202040', exp: 1.1, rimC: '#c0ccff', ri: 1.2, grassBase: '#04040c', grassTip: '#3a4a7a' },
  pit: { top: '#14224e', mid: '#3a5a98', hor: '#8aa0c8', sunDir: [0.3, 0.75, -0.6], sunCol: '#ffffff', sunSize: 0.0, glow: 0.3, stars: 0.5, light: '#c0d0ff', li: 2.0, hs: '#5060a0', hg: '#100c08', hi: 0.6, fog: '#0a0806', fd: 0.0, sand: '#6a5a48', exp: 1.0, rimC: '#c0d0ff', ri: 0.5 },
  tent: { top: '#000000', mid: '#000000', hor: '#000000', sunDir: [0, -1, 0], sunCol: '#000000', sunSize: 0, glow: 0, stars: 0, light: '#ffb070', li: 0.0, hs: '#3a2414', hg: '#0a0604', hi: 0.25, fog: '#080503', fd: 0.04, sand: '#000000', exp: 1.15, rimC: '#ffb070', ri: 0.6 },
  palace: { top: '#000000', mid: '#000000', hor: '#000000', sunDir: [0.2, 1, 0.35], sunCol: '#000000', sunSize: 0, glow: 0, stars: 0, light: '#ffd6a0', li: 0.7, hs: '#5a3a1a', hg: '#120a04', hi: 0.35, fog: '#120a04', fd: 0.018, sand: '#000000', exp: 1.05, rimC: '#ffc070', ri: 0.8 },
};
for (const e of Object.values(ENVS)) for (const k of ['top', 'mid', 'hor', 'sunCol', 'light', 'hs', 'hg', 'fog', 'sand', 'rimC', 'grassBase', 'grassTip']) if (e[k]) e[k] = C(e[k]);

// ───────────────────────── sky ─────────────────────────
const skyGroup = new THREE.Group(); scene.add(skyGroup);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uTop: { value: C('#000') }, uMid: { value: C('#000') }, uHor: { value: C('#000') }, uSunDir: { value: new THREE.Vector3(0, 0, -1) }, uSunCol: { value: C('#fff') }, uSunSize: { value: 0.003 }, uGlow: { value: 1 } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uTop,uMid,uHor,uSunCol,uSunDir; uniform float uSunSize,uGlow; varying vec3 vDir;
    void main(){ vec3 d = normalize(vDir); float h = d.y;
      vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.22, h)); c = mix(c, uTop, smoothstep(0.18, 0.85, h));
      c = mix(c, uHor * 0.35, smoothstep(0.0, -0.25, h));
      float sd = dot(d, normalize(uSunDir));
      float disk = smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.6, sd);
      c += uSunCol * (disk * 2.4 + pow(max(sd, 0.), 600.) * uGlow * 0.6 + pow(max(sd, 0.), 40.) * uGlow * 0.08 + pow(max(sd, 0.), 6.) * uGlow * 0.03);
      gl_FragColor = vec4(c, 1.); }`,
});
skyGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), skyMat));

const pointFrag = `varying vec3 vCol; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vCol * vA * smoothstep(0.5, 0.0, d), 1.0); }`;
function pointsMat(uniforms, vertexShader) {
  return new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, ...uniforms }, vertexShader, fragmentShader: pointFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
}
// stars
{
  const n = 4000, R = rng(7), pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * s * 1300, Math.abs(u) * 1300 - 60, Math.sin(a) * s * 1300], i * 3); seed[i] = R(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  var starMat = pointsMat({ uAmt: { value: 1 } }, `attribute float aSeed; uniform float uTime, uAmt, uPR; varying vec3 vCol; varying float vA;
    void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 2.5) + aSeed * 50.);
      vA = uAmt * tw * (0.25 + 0.75 * fract(aSeed * 7.31)); vCol = mix(vec3(1., .9, .75), vec3(.75, .85, 1.), fract(aSeed * 3.7)) * 1.6; gl_PointSize = (1.2 + 2.6 * pow(fract(aSeed * 13.1), 5.)) * uPR; }`);
  skyGroup.add(new THREE.Points(g, starMat));
}
// the twelve stars (Jacob's sons), in the sky
const twelve = { pos: new Float32Array(36), bright: new Float32Array(12) };
const twelveGeo = new THREE.BufferGeometry();
twelveGeo.setAttribute('position', new THREE.BufferAttribute(twelve.pos, 3));
twelveGeo.setAttribute('aB', new THREE.BufferAttribute(twelve.bright, 1));
const twelveMat = pointsMat({}, `attribute float aB; uniform float uTime, uPR; varying vec3 vCol; varying float vA;
  void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vA = aB; vCol = vec3(1., .93, .8) * 4.; gl_PointSize = (10. + 6. * sin(uTime * 2. + position.x)) * uPR * min(aB + 0.3, 1.6); }`);
const twelvePts = new THREE.Points(twelveGeo, twelveMat); twelvePts.frustumCulled = false; skyGroup.add(twelvePts);
function setTwelve(bright, ring, t) {
  const c = new THREE.Vector3(0, 0.42, -1).normalize(), u = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3().crossVectors(c, u).normalize();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const scat = new THREE.Vector3(Math.sin(i * 2.4) * 0.9, 0.25 + 0.3 * hash(i + 3), -1).normalize();
    const ringD = c.clone().addScaledVector(u, Math.cos(a) * 0.3).addScaledVector(v, Math.sin(a) * 0.3).normalize();
    const d = scat.lerp(ringD, ring).normalize().multiplyScalar(1200);
    twelve.pos.set([d.x, d.y, d.z], i * 3);
    twelve.bright[i] = Array.isArray(bright) ? bright[i] : bright;
  }
  twelveGeo.attributes.position.needsUpdate = true; twelveGeo.attributes.aB.needsUpdate = true;
}

// ───────────────────────── terrain ─────────────────────────
function heightAt(x, z) {
  const ridge = 5.5 * Math.exp(-(z * z) / 240) * (0.85 + 0.15 * Math.sin(x * 0.04));
  const dunes = (fbm2(x * 0.011 + 3.1, z * 0.011 - 2.3) - 0.5) * 9;
  const ripple = 0.5 * Math.sin(x * 0.07 + z * 0.035 + 3 * fbm2(x * 0.02, z * 0.02));
  const far = smooth(clamp((Math.hypot(x, z) - 60) / 160)) * 14 * fbm2(x * 0.005 - 7, z * 0.005 + 4);
  return ridge + dunes + ripple + far;
}
const G = (x, z) => heightAt(x, z);
function sandNormalMap() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), id = g.createImageData(N, N), hgt = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * TAU, v = y / N * TAU; hgt[y * N + x] = Math.sin(u * 6 + Math.sin(v * 2) * 1.5 + Math.sin(v * 5 + u) * 0.4) * 0.6 + Math.sin(u * 13 + v * 3) * 0.2 + h2(x, y) * 0.15; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = hgt[y * N + ((x + 1) % N)] - hgt[y * N + ((x - 1 + N) % N)], dy = hgt[((y + 1) % N) * N + x] - hgt[((y - 1 + N) % N) * N + x];
    const nx = -dx * 2.2, ny = -dy * 2.2, nz = 1, l = Math.hypot(nx, ny, nz), i = (y * N + x) * 4;
    id.data[i] = (nx / l * 0.5 + 0.5) * 255; id.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; id.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 70); return t;
}
const sandMat = new THREE.MeshStandardMaterial({ color: 0xc8a070, roughness: 1, vertexColors: true, normalMap: sandNormalMap(), normalScale: new THREE.Vector2(0.6, 0.6) });
function terrainMesh(size, segs, drop, ringHole) {
  const g = new THREE.PlaneGeometry(size, size, segs, segs); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let y = heightAt(x, z) - drop;
    if (ringHole) { const r = Math.hypot(x, z); y = mix(ringHole.h, y, smooth(clamp((r - ringHole.r) / 22))); }
    p.setY(i, y);
    const v = 0.8 + 0.35 * fbm2(x * 0.08, z * 0.08); col.set([v, v * 0.97, v * 0.93], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, sandMat); m.receiveShadow = true; return m;
}
const terrain = new THREE.Group();
terrain.add(terrainMesh(320, 320, 0, null));
terrain.add(terrainMesh(3200, 160, 1.2, null));
scene.add(terrain);

// ───────────────────────── figures ─────────────────────────
function stripeTexture(drain = 0) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const col = new THREE.Color(COAT_HEX[i % 7]); const y = 0.3 * col.r + 0.59 * col.g + 0.11 * col.b;
    const k = clamp(drain * 14 - (13 - i)); col.lerp(new THREE.Color(y * 0.5, y * 0.5, y * 0.5), k);
    g.fillStyle = '#' + col.getHexString(); g.fillRect(0, 512 - (i + 1) * (512 / 14), 64, 512 / 14 + 1);
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y2 = 0; y2 < 512 / 14; y2 += 3) g.fillRect(0, 512 - (i + 1) * (512 / 14) + y2, 64, 1);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const coatTex = stripeTexture(0);
const MAT = {
  robe: new THREE.MeshStandardMaterial({ color: 0x2a1d16, roughness: 0.95 }),
  robe2: new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.95 }),
  skin: new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.8 }),
  coat: new THREE.MeshStandardMaterial({ map: coatTex, emissiveMap: coatTex, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.75 }),
  egypt: new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6 }),
  crowd: new THREE.MeshStandardMaterial({ color: 0x8a7a60, roughness: 0.9 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc99a2e, roughness: 0.3, metalness: 0.85, emissive: 0x3a2000, emissiveIntensity: 0.5 }),
  light: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xd8e6ff, emissiveIntensity: 4, transparent: true, opacity: 1 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.9 }),
};
const ROBE = new THREE.LatheGeometry([[0.001, 0], [0.31, 0], [0.285, 0.22], [0.235, 0.66], [0.2, 1.06], [0.22, 1.28], [0.205, 1.38], [0.13, 1.46], [0.07, 1.5], [0.001, 1.52]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
const HEAD = new THREE.SphereGeometry(0.115, 20, 14);
const ARM = new THREE.CapsuleGeometry(0.048, 0.5, 4, 10); ARM.translate(0, -0.3, 0);
const STAFF = new THREE.CylinderGeometry(0.02, 0.025, 1.85, 6); STAFF.translate(0, 0.92, 0);
const NEMES = new THREE.ConeGeometry(0.2, 0.42, 4, 1, true); NEMES.rotateY(Math.PI / 4);
const allFigures = [];
function makeFigure(o = {}) {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const mat = o.mat || MAT.robe;
  const body = new THREE.Mesh(ROBE, mat); body.castShadow = true; inner.add(body);
  const head = new THREE.Mesh(HEAD, o.headMat || (o.mat === MAT.light ? MAT.light : MAT.skin)); head.position.y = 1.64; head.castShadow = true; inner.add(head);
  if (o.hood !== false && o.mat !== MAT.light) { const hood = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 10, 0, TAU, 0, Math.PI * 0.62), o.mat === MAT.coat ? MAT.robe : mat); hood.position.set(0, 1.645, -0.015); hood.castShadow = true; inner.add(hood); }
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(0.2, 1.37, 0); armR.position.set(-0.2, 1.37, 0);
  const am = o.mat === MAT.coat ? MAT.coat : mat;
  armL.add(Object.assign(new THREE.Mesh(ARM, am), { castShadow: true })); armR.add(Object.assign(new THREE.Mesh(ARM, am), { castShadow: true }));
  inner.add(armL, armR);
  let staff = null;
  if (o.staff) { staff = new THREE.Mesh(STAFF, MAT.wood); staff.position.set(0.34, 0, 0.18); staff.castShadow = true; inner.add(staff); }
  if (o.nemes) { const n = new THREE.Mesh(NEMES, MAT.gold); n.position.set(0, 1.62, -0.02); inner.add(n); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 16), MAT.gold); crown.position.y = 1.8; inner.add(crown); const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24), MAT.gold); collar.rotation.x = Math.PI / 2; collar.position.y = 1.43; inner.add(collar); }
  const f = { root, inner, armL, armR, staff, body, scale: o.scale || 1 };
  root.scale.setScalar(f.scale);
  root.visible = false; scene.add(root); allFigures.push(f);
  return f;
}
function pose(f, p) {
  const { x = 0, z = 0, ry = 0, lean = 0, kneel = 0, walk = null, armsUp = 0, armsFwd = 0, sway = 0, tilt = 0 } = p;
  f.root.visible = true;
  f.root.position.set(x, p.y ?? G(x, z), z);
  f.root.rotation.set(0, ry, 0);
  f.inner.rotation.set(lean, 0, tilt);
  f.inner.scale.set(1 + kneel * 0.12, 1 - kneel * 0.4, 1 + kneel * 0.12);
  f.inner.position.y = walk != null ? Math.abs(Math.sin(walk)) * 0.045 : 0;
  const sw = walk != null ? Math.sin(walk) * 0.55 : 0;
  f.armL.rotation.set(-armsFwd * 1.45 + sw, 0, armsUp * 2.3 + 0.06 + sway);
  f.armR.rotation.set(-armsFwd * 1.45 - sw, 0, -armsUp * 2.3 - 0.06 - sway);
}
const joseph = makeFigure({ mat: MAT.coat });
const josephPlain = makeFigure({ mat: MAT.robe2 });
const jacob = makeFigure({ mat: MAT.robe, staff: true });
const brothers = Array.from({ length: 10 }, (_, i) => makeFigure({ mat: i % 2 ? MAT.robe : MAT.robe2, scale: 1.02 + hash(i + 11) * 0.12 }));
const benjamin = makeFigure({ mat: MAT.robe2, scale: 0.88 });
const viceroy = makeFigure({ mat: MAT.egypt, nemes: true, hood: false, scale: 1.08 });
const stranger = makeFigure({ mat: MAT.light, hood: false, scale: 1.25 });
const traders = [makeFigure({ mat: MAT.robe2 }), makeFigure({ mat: MAT.robe })];
const crowd = Array.from({ length: 28 }, () => makeFigure({ mat: MAT.crowd, hood: false, scale: 0.95 + Math.random() * 0.1 }));
const eleven = [...brothers.slice(0, 5), ...brothers.slice(5), benjamin]; // 11 brothers

// camels
const camelMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 1 });
function makeCamel() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), camelMat); body.scale.set(1.15, 0.55, 0.5); body.position.y = 1.9; g.add(body);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), camelMat); hump.scale.set(1, 0.9, 0.8); hump.position.set(-0.1, 2.35, 0); g.add(hump);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.3, 10), camelMat); neck.position.set(1.25, 2.4, 0); neck.rotation.z = -0.75; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), camelMat); head.scale.set(1.6, 0.8, 0.8); head.position.set(1.8, 2.95, 0); g.add(head);
  const legs = [];
  for (let i = 0; i < 4; i++) { const pivot = new THREE.Group(); pivot.position.set(i < 2 ? 0.75 : -0.7, 1.7, i % 2 ? 0.25 : -0.25); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.7, 6), camelMat); leg.position.y = -0.85; pivot.add(leg); g.add(pivot); legs.push(pivot); }
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.userData.legs = legs; g.visible = false; scene.add(g); return g;
}
const camels = Array.from({ length: 5 }, makeCamel);
function poseCamel(c, x, z, phase) { c.visible = true; c.position.set(x, G(x, z), z); c.userData.legs.forEach((l, i) => { l.rotation.z = Math.sin(phase + (i % 2 ? Math.PI : 0) + (i < 2 ? 0 : Math.PI / 2)) * 0.35; }); c.rotation.z = Math.sin(phase * 2) * 0.02; }

// pyramids
const pyramids = new THREE.Group();
{ const pm = new THREE.MeshStandardMaterial({ color: 0x7a4a30, roughness: 1 }); [[30, -320, 70], [110, -340, 55], [-20, -300, 30]].forEach(([x, z, s]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(s, s * 0.95, 4), pm); m.rotation.y = Math.PI / 4; m.position.set(x, G(x, z) + s * 0.45 - 2, z); pyramids.add(m); }); }
scene.add(pyramids);

// ───────────────────────── the coat (hero cloth) ─────────────────────────
const coatUni = { uTime: { value: 0 }, uWeave: { value: 1 }, uDrain: { value: 0 }, uBlood: { value: 0 }, uTear: { value: 0 }, uGlow: { value: 0.2 }, uWave: { value: 1 }, uLight: { value: new THREE.Color(1, 1, 1) }, uCols: { value: COAT } };
const coatHero = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.6, 70, 90), new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: coatUni,
  vertexShader: `uniform float uTime, uWave; varying vec2 vUv; varying float vShade;
    void main(){ vUv = uv; vec3 p = position; float hang = 1. - uv.y;
      float w = sin(p.x * 3. + uTime * 1.3) * 0.05 + sin(p.y * 4. + uTime * 0.9) * 0.04 + sin(p.x * 9. - uTime * 2.1) * 0.01;
      p.z += (w * hang + hang * hang * 0.08) * uWave;
      vShade = 0.72 + 0.28 * clamp(-cos(p.x * 3. + uTime * 1.3) * hang * uWave * 2.5 + sin(p.y * 4. + uTime * .9) * .4, -1., 1.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform float uTime, uWeave, uDrain, uBlood, uTear, uGlow; uniform vec3 uCols[7]; uniform vec3 uLight; varying vec2 vUv; varying float vShade;
    float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * nz(p); p *= 2.03; a *= .5; } return s; }
    void main(){
      vec2 uv = vUv; float ax = abs(uv.x - .5);
      float body = step(ax, mix(0.25, 0.205, smoothstep(0., .6, uv.y))) * step(uv.y, 0.9);
      float sleeve = step(ax, 0.485) * step(0.6 + ax * 0.12, uv.y) * step(uv.y, 0.885 - ax * 0.09);
      float neck = step(0.07, length((uv - vec2(.5, .925)) * vec2(1., 1.4)));
      if (max(body, sleeve) * neck < 0.5) discard;
      float N = 14.; float fb = (0.9 - uv.y) / 0.9 * N; float b = clamp(floor(fb), 0., N - 1.);
      int ci = int(mod(b, 7.)); vec3 col = uCols[0];
      for (int i = 1; i < 7; i++) if (i == ci) col = uCols[i];
      col *= 0.82 + 0.18 * sin(uv.y * 1100.) * (0.6 + 0.4 * sin(uv.x * 420. + sin(uv.y * 70.) * 2.));
      float rev = uWeave * N - b; float xr = mix(0.0, 1.0, clamp(rev, 0., 1.));
      float revealed = rev >= 1. ? 1. : step(0., rev) * step(uv.x, xr);
      vec3 warp = vec3(0.06, 0.045, 0.03) * (0.55 + 0.45 * sin(uv.x * 900.));
      float dk = clamp(uDrain * N - b, 0., 1.); float y = dot(col, vec3(.3, .59, .11)); col = mix(col, vec3(y) * 0.45, dk);
      float bl = smoothstep(0., 0.12, uBlood * 1.35 - uv.y + fbm(uv * 7.) * 0.55 - 0.3);
      col = mix(col, vec3(0.13, 0.004, 0.008), bl * 0.92);
      vec3 c = mix(warp, col, revealed) * vShade * uLight;
      float front = step(0., rev) * (1. - step(1., rev));
      c += vec3(1., .82, .45) * front * exp(-pow((uv.x - xr) * 45., 2.)) * exp(-pow((fb - b - 0.5) * 2.2, 2.)) * 9.;
      c += col * uGlow * revealed;
      float tear = uTear * step(0.975, sin((uv.x * 1.3 + uv.y * 0.7) * 38. + fbm(uv * 9.) * 6.)) * step(0.25, uv.y) * step(uv.y, 0.75);
      c = mix(c, vec3(0.), tear);
      gl_FragColor = vec4(c, 1.); }`,
}));
coatHero.visible = false; scene.add(coatHero);

// ───────────────────────── tent ─────────────────────────
const tent = new THREE.Group();
{
  const rugC = document.createElement('canvas'); rugC.width = rugC.height = 512; const g = rugC.getContext('2d');
  g.fillStyle = '#3a0e0c'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) { g.strokeStyle = ['#b07a2a', '#1a2a4a', '#6a1a12', '#c49a4a'][r % 4]; g.lineWidth = 10; g.strokeRect(20 + r * 28, 20 + r * 28, 472 - r * 56, 472 - r * 56); }
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#c49a4a' : '#1a2a4a'; g.save(); g.translate(256, 256); g.rotate(i / 40 * TAU); g.fillRect(-6, 60, 12, 26); g.restore(); }
  const rt = new THREE.CanvasTexture(rugC); rt.colorSpace = THREE.SRGBColorSpace;
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ map: rt, roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, 1.5); rug.receiveShadow = true; tent.add(rug);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshStandardMaterial({ color: 0x1a120a, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; tent.add(fl);
  const cloth = new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 1, side: THREE.BackSide });
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 6, 24, 1, true), cloth); walls.position.y = 3; tent.add(walls);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7, 3, 24, 1, true), cloth); roof.position.y = 7.5; tent.add(roof);
  [-1.35, 1.35].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.5, 8), MAT.wood); p.position.set(x, 1.75, 0); p.castShadow = true; tent.add(p); });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 8), MAT.wood); bar.rotation.z = Math.PI / 2; bar.position.set(0, 3.2, 0); tent.add(bar);
  const lampMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffb060, emissiveIntensity: 8 })); lampMesh.position.set(-2.2, 1.4, 1.6); tent.add(lampMesh);
}
tent.visible = false; scene.add(tent);

// ───────────────────────── the pit ─────────────────────────
const PITY = heightAt(0, 0);
const pit = new THREE.Group();
{
  const g = new THREE.CylinderGeometry(5.6, 4.4, 24, 64, 40, true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x); const d = 1 + 0.12 * (fbm2(a * 3 + 10, y * 0.3) - 0.5) * 2 + 0.05 * Math.sin(y * 3 + a * 7); p.setX(i, x * d); p.setZ(i, z * d); }
  g.computeVertexNormals();
  const walls = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1, side: THREE.BackSide, normalMap: sandMat.normalMap })); walls.position.y = PITY - 12; walls.receiveShadow = true; pit.add(walls);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32), new THREE.MeshStandardMaterial({ color: 0x3a2c20, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = PITY - 24; floor.receiveShadow = true; pit.add(floor);
  const ring = terrainMesh(320, 300, 0, { r: 7, h: PITY });
  // cut the hole
  const rp = ring.geometry.attributes.position; for (let i = 0; i < rp.count; i++) { const r = Math.hypot(rp.getX(i), rp.getZ(i)); if (r < 5.8) rp.setY(i, PITY - 30); }
  ring.geometry.computeVertexNormals(); pit.add(ring);
}
pit.visible = false; scene.add(pit);

// light shafts (pit, palace)
function shaftMat(color, strength) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: { value: 0 }, uInt: { value: strength }, uCol: { value: C(color) } },
    vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uInt; uniform vec3 uCol; varying vec2 vUv; varying float vF;
      void main(){ float n = 0.6 + 0.4 * sin(vUv.x * 40. + uTime * 0.7) * sin(vUv.x * 17. - uTime * 0.4 + vUv.y * 3.);
        float a = pow(vF, 2.5) * smoothstep(0., 0.6, vUv.y) * n * uInt; gl_FragColor = vec4(uCol * a, 1.); }` });
}
const pitShaft = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 2.6, 24, 40, 1, true), shaftMat('#cfdcff', 0.35)); pitShaft.position.y = PITY - 12; pit.add(pitShaft);

// ───────────────────────── palace ─────────────────────────
const palace = new THREE.Group();
const BRAZ = [[-4.6, 10], [4.6, 10], [-4.6, -4], [4.6, -4], [-4.6, -18], [4.6, -18], [-3.6, -32], [3.6, -32]];
{
  const glyphC = document.createElement('canvas'); glyphC.width = 1024; glyphC.height = 512; const g = glyphC.getContext('2d');
  g.fillStyle = '#2a1a0a'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#c99a4a'; g.fillStyle = '#c99a4a'; g.lineWidth = 3;
  const R = rng(33);
  for (let col = 0; col < 24; col++) for (let row = 0; row < 10; row++) {
    const x = 20 + col * 42, y = 20 + row * 48, k = Math.floor(R() * 6); g.beginPath();
    if (k === 0) { g.ellipse(x + 15, y + 18, 13, 7, 0, 0, TAU); g.moveTo(x + 15, y + 14); g.arc(x + 15, y + 18, 4, 0, TAU); }
    else if (k === 1) { g.arc(x + 15, y + 10, 7, 0, TAU); g.moveTo(x + 15, y + 17); g.lineTo(x + 15, y + 38); g.moveTo(x + 5, y + 24); g.lineTo(x + 25, y + 24); }
    else if (k === 2) { g.moveTo(x + 2, y + 30); for (let w = 0; w < 5; w++) g.lineTo(x + 5 + w * 6, y + (w % 2 ? 22 : 30)); }
    else if (k === 3) { g.moveTo(x + 4, y + 36); g.lineTo(x + 15, y + 6); g.lineTo(x + 26, y + 36); g.closePath(); }
    else if (k === 4) { g.arc(x + 15, y + 20, 10, Math.PI, 0); g.lineTo(x + 25, y + 36); g.lineTo(x + 5, y + 36); g.closePath(); }
    else { g.moveTo(x + 4, y + 8); g.quadraticCurveTo(x + 30, y + 14, x + 8, y + 36); }
    g.stroke();
  }
  const gt = new THREE.CanvasTexture(glyphC); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(2.2, 1.6);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshStandardMaterial({ map: gt, emissiveMap: gt, emissive: 0xffffff, emissiveIntensity: 0.07, roughness: 0.8, color: 0x8a7a6a })); wall.position.set(0, 8, -46); palace.add(wall);
  const stone = new THREE.MeshStandardMaterial({ color: 0x3a2814, roughness: 0.85 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 90), new THREE.MeshStandardMaterial({ color: 0x24170c, roughness: 0.28, metalness: 0.15 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -5; floor.receiveShadow = true; palace.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 90), new THREE.MeshStandardMaterial({ color: 0x0a0602, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 16, -5); palace.add(ceil);
  [-13, 13].forEach((x) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(90, 16), stone); w.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; w.position.set(x, 8, -5); palace.add(w); });
  const colG = new THREE.CylinderGeometry(0.85, 1.0, 14, 24, 1); const capG = new THREE.CylinderGeometry(1.5, 0.85, 1.4, 24); const colM = new THREE.MeshStandardMaterial({ color: 0x8a6a40, roughness: 0.7 });
  for (const z of [18, 8, -2, -12, -22, -32]) for (const x of [-7.5, 7.5]) { const c = new THREE.Mesh(colG, colM); c.position.set(x, 7, z); c.castShadow = true; c.receiveShadow = true; palace.add(c); const cp = new THREE.Mesh(capG, MAT.gold); cp.position.set(x, 14.6, z); palace.add(cp); }
  const d1 = new THREE.Mesh(new THREE.BoxGeometry(11, 0.8, 8), stone); d1.position.set(0, 0.4, -39); d1.receiveShadow = true; palace.add(d1);
  const d2 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.8, 5), stone); d2.position.set(0, 1.2, -40); d2.receiveShadow = true; palace.add(d2);
  const throne = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.2, 1), MAT.gold); throne.position.set(0, 3.2, -41.8); palace.add(throne);
  const bowlG = new THREE.CylinderGeometry(0.55, 0.25, 0.4, 16), standG = new THREE.CylinderGeometry(0.08, 0.2, 1.4, 8);
  BRAZ.forEach(([x, z]) => { const s = new THREE.Mesh(standG, MAT.gold); s.position.set(x, 0.7, z); palace.add(s); const b = new THREE.Mesh(bowlG, MAT.gold); b.position.set(x, 1.55, z); palace.add(b); });
  [[-4, -10], [4, -26]].forEach(([x, z]) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 18, 32, 1, true), shaftMat('#ffd8a0', 0.22)); s.position.set(x, 8, z); s.rotation.z = 0.25; palace.add(s); });
}
palace.visible = false; scene.add(palace);
// silver cup
const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0xdde6f0, metalness: 1, roughness: 0.15, emissive: 0x405060, emissiveIntensity: 1 }));
cup.position.set(1.2, 1.75, -38); palace.add(cup);

// ───────────────────────── dream: sun, moon, eleven stars; wheat ─────────────────────────
const space = new THREE.Group();
const emis = (c, k) => new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: k });
const dreamSun = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), emis(0xffa040, 2.2)); space.add(dreamSun);
const dreamMoon = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 20), emis(0xc8d8ff, 1.3)); space.add(dreamMoon);
const dreamStars = Array.from({ length: 11 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), emis(0xdfe8ff, 2.5)); space.add(m); return m; });
const josephStar = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 16), emis(0xffe0a0, 4)); space.add(josephStar);
space.visible = false; scene.add(space);

const wheat = new THREE.Group();
{
  const parts = [], R = rng(91);
  for (let i = 0; i < 34; i++) {
    const a = R() * TAU, tilt = R() * 0.22, len = 1.3 + R() * 0.3;
    const s = new THREE.CylinderGeometry(0.008, 0.014, len, 4); s.translate(0, len / 2, 0); s.rotateZ(tilt); s.rotateY(a); parts.push(s);
    const hd = new THREE.SphereGeometry(0.045, 6, 6); hd.scale(1, 3.2, 1); hd.translate(0, len + 0.1, 0); hd.rotateZ(tilt); hd.rotateY(a); parts.push(hd);
  }
  const band = new THREE.TorusGeometry(0.12, 0.03, 6, 16); band.rotateX(Math.PI / 2); band.translate(0, 0.45, 0); parts.push(band);
  const geo = mergeGeometries(parts);
  const wm = new THREE.MeshStandardMaterial({ color: 0xd8a848, roughness: 0.6, emissive: 0x6a4a10, emissiveIntensity: 0.9 });
  const jm = new THREE.MeshStandardMaterial({ color: 0xffd070, roughness: 0.5, emissive: 0xffb040, emissiveIntensity: 2.6 });
  for (let i = 0; i < 12; i++) {
    const holder = new THREE.Group(), pivot = new THREE.Group(); holder.add(pivot);
    const m = new THREE.Mesh(geo, i === 11 ? jm : wm); m.castShadow = true; pivot.add(m);
    if (i < 11) { const a = (i / 11) * TAU; holder.position.set(Math.sin(a) * 3.2, 0, Math.cos(a) * 3.2); holder.rotation.y = a; }
    holder.userData.pivot = pivot; wheat.add(holder);
  }
}
wheat.visible = false; scene.add(wheat);

// ───────────────────────── grass ─────────────────────────
const grassUni = { uTime: { value: 0 }, uBase: { value: C('#0a0806') }, uTip: { value: C('#6a5a4a') }, uFog: { value: C('#000') }, uFogD: { value: 0.01 } };
const grass = (() => {
  const blade = new THREE.PlaneGeometry(0.06, 1, 1, 4); blade.translate(0, 0.5, 0);
  const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y)); }
  const n = 26000, m = new THREE.InstancedMesh(blade, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: grassUni,
    vertexShader: `uniform float uTime, uFogD; varying float vH; varying float vFog;
      void main(){ vH = uv.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
        float s = sin(uTime * 1.6 + w.x * 0.35 + w.z * 0.2) * 0.22 + sin(uTime * 3.3 + w.x * 1.3) * 0.05; w.x += s * vH * vH; w.z += s * 0.4 * vH * vH;
        vec4 mv = viewMatrix * w; vFog = 1. - exp(-uFogD * uFogD * dot(mv.xyz, mv.xyz)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform vec3 uBase, uTip, uFog; varying float vH; varying float vFog; void main(){ vec3 c = mix(uBase, uTip, vH * vH); gl_FragColor = vec4(mix(c, uFog, vFog), 1.); }' }), n);
  const R = rng(5), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 70, z = (R() - 0.35) * 46; o.position.set(x, G(x, z) - 0.05, z); o.rotation.set((R() - 0.5) * 0.3, R() * TAU, (R() - 0.5) * 0.3); o.scale.set(1, 0.5 + R() * 0.9, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();

// ───────────────────────── particles ─────────────────────────
function pointCloud(n, fill, uniforms, vs) {
  const g = new THREE.BufferGeometry(), attrs = {};
  fill(attrs, n);
  for (const [k, [arr, size]] of Object.entries(attrs)) g.setAttribute(k, new THREE.BufferAttribute(arr, size));
  const p = new THREE.Points(g, pointsMat(uniforms, vs)); p.frustumCulled = false; p.visible = false; scene.add(p); return p;
}
const R0 = rng(2024);
const randArr = (n, f) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i); return a; };
// blowing sand
const sand = pointCloud(6000, (A, n) => { A.position = [randArr(n * 3, (i) => (i % 3 === 1 ? R0() * 4 : (R0() - 0.5) * 80)), 3]; A.aSeed = [randArr(n, () => R0()), 1]; }, { uAmt: { value: 0.35 }, uCol: { value: C('#e8cfa0') } },
  `attribute float aSeed; uniform float uTime, uPR, uAmt; uniform vec3 uCol; varying vec3 vCol; varying float vA;
   void main(){ vec3 p = position; p.x = mod(p.x + uTime * (5. + aSeed * 6.) + 40., 80.) - 40.; p.y += sin(uTime * 2. + aSeed * 30.) * 0.3 + aSeed * 2.;
     vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vA = uAmt * (0.4 + 0.6 * aSeed); vCol = uCol; gl_PointSize = clamp(40. / -mv.z, 1., 6.) * uPR; }`);
// embers
const embers = pointCloud(1500, (A, n) => { A.position = [randArr(n * 3, (i) => (i % 3 === 1 ? R0() * 14 : (R0() - 0.5) * 36)), 3]; A.aSeed = [randArr(n, () => R0()), 1]; }, { uAmt: { value: 1 } },
  `attribute float aSeed; uniform float uTime, uPR, uAmt; varying vec3 vCol; varying float vA;
   void main(){ vec3 p = position; float y = mod(p.y + uTime * (0.8 + aSeed * 1.6), 14.); p.y = y; p.x += sin(uTime * 0.8 + aSeed * 40.) * 0.8; p.z += cos(uTime * 0.6 + aSeed * 20.) * 0.6;
     vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vA = uAmt * sin(y / 14. * 3.1416) * (0.5 + 0.5 * sin(uTime * 9. + aSeed * 80.));
     vCol = mix(vec3(4., 1.2, .25), vec3(4., 2.6, .8), aSeed); gl_PointSize = clamp(90. / -mv.z, 1., 9.) * (0.4 + aSeed) * uPR; }`);
// dust motes in light
const dust = pointCloud(2500, (A, n) => { A.position = [randArr(n * 3, (i) => (i % 3 === 1 ? R0() * 24 : (R0() - 0.5) * 12)), 3]; A.aSeed = [randArr(n, () => R0()), 1]; }, { uAmt: { value: 0.6 } },
  `attribute float aSeed; uniform float uTime, uPR, uAmt; varying vec3 vCol; varying float vA;
   void main(){ vec3 p = position; p.y = mod(p.y + uTime * 0.15 * (aSeed - 0.3), 24.); p.x += sin(uTime * 0.3 + aSeed * 30.) * 0.4;
     vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vA = uAmt * (0.3 + 0.7 * aSeed); vCol = vec3(1.4, 1.35, 1.2); gl_PointSize = clamp(30. / -mv.z, 1., 4.) * uPR; }`);
// rain (streaks as stretched points)
const rain = (() => {
  const n = 9000, pos = new Float32Array(n * 6), R = rng(77);
  for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 40, y = R() * 22, z = (R() - 0.5) * 40; pos.set([x, y, z, x - 0.05, y + 0.55, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 } },
    vertexShader: 'uniform float uTime; varying float vA; void main(){ vec3 p = position; float sp = 18. + fract(p.x * 13.7) * 8.; p.y = mod(p.y - uTime * sp, 22.); vA = 0.09; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(0.65, 0.72, 0.9) * vA, 1.); }' }));
  m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();
// brazier fire
const fireAmt = new Float32Array(8).fill(1);
const fireCol = Array.from({ length: 8 }, () => new THREE.Color(1, 0.55, 0.15));
const fire = pointCloud(8 * 260, (A, n) => { A.aIdx = [randArr(n, (i) => i % 8), 1]; A.aSeed = [randArr(n, () => R0()), 1]; A.position = [new Float32Array(n * 3), 3]; },
  { uAmt: { value: fireAmt }, uCols: { value: fireCol }, uBraz: { value: BRAZ.map(([x, z]) => new THREE.Vector3(x, 1.7, z)) } },
  `attribute float aIdx, aSeed; uniform float uTime, uPR; uniform float uAmt[8]; uniform vec3 uCols[8]; uniform vec3 uBraz[8]; varying vec3 vCol; varying float vA;
   void main(){ int i = int(aIdx); float amt = 0.; vec3 base = vec3(0.); vec3 col = vec3(1.);
     for (int k = 0; k < 8; k++) if (k == i) { amt = uAmt[k]; base = uBraz[k]; col = uCols[k]; }
     float ph = fract(uTime * (0.9 + aSeed * 0.8) + aSeed * 17.); vec3 p = base + vec3(sin(aSeed * 60. + uTime * 3.) * 0.25 * (1. - ph), ph * 1.8 * (0.5 + amt * 0.5), cos(aSeed * 40. + uTime * 2.7) * 0.25 * (1. - ph));
     vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vA = amt * (1. - ph) * 0.9; vCol = mix(col * 2.4, vec3(2., 0.45, 0.1), ph); gl_PointSize = clamp(110. / -mv.z, 1.5, 18.) * (1. - ph * 0.6) * uPR; }`);
palace.add(fire); fire.visible = true;
// reveal: the disguise bursts; every color flies back to make the coat
const REVEAL_AT = new THREE.Vector3(0, 1.6, -38);
const reveal = pointCloud(14000, (A, n) => {
  const tgt = new Float32Array(n * 3), start = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = new Float32Array(n), R = rng(3);
  const prof = [[0, 0.31], [0.22, 0.285], [0.66, 0.235], [1.06, 0.2], [1.28, 0.22], [1.38, 0.205], [1.46, 0.13]];
  const rAt = (y) => { for (let k = 1; k < prof.length; k++) if (y <= prof[k][0]) return mix(prof[k - 1][1], prof[k][1], (y - prof[k - 1][0]) / (prof[k][0] - prof[k - 1][0])); return 0.13; };
  for (let i = 0; i < n; i++) {
    const y = R() * 1.46, a = R() * TAU, r = rAt(y) * 1.08 * 1.02;
    tgt.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    const u = R() * 2 - 1, b = R() * TAU, s = Math.sqrt(1 - u * u), d = 6 + R() * 14;
    start.set([Math.cos(b) * s * d, 1 + u * d * 0.6, Math.sin(b) * s * d], i * 3);
    const band = Math.min(13, Math.floor((1.46 - y) / 1.46 * 14)); const c = COAT[band % 7]; col.set([c.r, c.g, c.b], i * 3); seed[i] = R();
  }
  A.position = [tgt, 3]; A.aStart = [start, 3]; A.aCol = [col, 3]; A.aSeed = [seed, 1];
}, { uT: { value: 0 } },
  `attribute vec3 aStart, aCol; attribute float aSeed; uniform float uT, uTime, uPR; varying vec3 vCol; varying float vA;
   void main(){ float burst = smoothstep(0., 1.3, uT); float back = smoothstep(2.2 + aSeed * 3.0, 4.6 + aSeed * 3.0, uT);
     vec3 out1 = mix(position, aStart, 1. - pow(1. - burst, 3.));
     vec3 swirl = vec3(sin(uTime * 2. + aSeed * 30.), cos(uTime * 1.7 + aSeed * 20.), sin(uTime * 2.3 + aSeed * 10.)) * 0.6 * (1. - back);
     vec3 p = mix(out1 + swirl, position, back * back * (3. - 2. * back));
     vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
     vCol = mix(vec3(3.5, 3.2, 2.8), aCol * 4.5, smoothstep(0.4, 1.6, uT)); vA = (1. - smoothstep(7.5, 9., uT)) * step(0.001, uT);
     gl_PointSize = clamp(55. / -mv.z, 1.5, 7.) * uPR; }`);
reveal.position.copy(REVEAL_AT);
// finale sparks
const sparks = pointCloud(5000, (A, n) => { const d = new Float32Array(n * 3), col = new Float32Array(n * 3), R = rng(8); for (let i = 0; i < n; i++) { const u = R() * 2 - 1, b = R() * TAU, s = Math.sqrt(1 - u * u), sp = 4 + R() * 16; d.set([Math.cos(b) * s * sp, Math.abs(u) * sp * 1.2 + 2, Math.sin(b) * s * sp], i * 3); const c = COAT[i % 7]; col.set([c.r, c.g, c.b], i * 3); } A.position = [d, 3]; A.aCol = [col, 3]; A.aSeed = [randArr(n, () => R0()), 1]; }, { uT: { value: 0 } },
  `attribute vec3 aCol; attribute float aSeed; uniform float uT, uPR; varying vec3 vCol; varying float vA;
   void main(){ float t = uT; vec3 p = position * (1. - exp(-t * 1.2)) * 1.2; p.y -= 0.6 * t * t * 0.3;
     vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vA = step(0.001, t) * (1. - smoothstep(2.5, 5., t)) * (0.6 + 0.4 * sin(t * 20. + aSeed * 50.)); vCol = aCol * 6.; gl_PointSize = clamp(80. / -mv.z, 1.5, 8.) * uPR; }`);

// ribbons from the pit: the coat's threads going out to find them
const ribbons = COAT_HEX.concat(COAT_HEX.slice(0, 5)).map((hex, i) => {
  const a = (i / 12) * TAU + 0.3, pts = [];
  for (let k = 0; k <= 12; k++) { const s = k / 12, r = mix(0, 260, Math.pow(s, 1.3)), y = PITY - 6 + s * 34 + Math.sin(s * 5 + i) * 6 + s * s * 140; pts.push(new THREE.Vector3(Math.sin(a + s * 1.4 * (i % 2 ? 1 : -1)) * r, y, Math.cos(a + s * 1.4 * (i % 2 ? 1 : -1)) * r - s * 120)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uR: { value: 0 }, uCol: { value: C(hex) }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uR, uTime; uniform vec3 uCol; varying vec2 vUv;
      void main(){ if (vUv.x > uR) discard; float head = exp(-pow((uR - vUv.x) * 60., 2.)); float tail = smoothstep(0., 0.25, vUv.x) * (0.55 + 0.45 * sin(vUv.x * 80. - uTime * 6.));
        gl_FragColor = vec4(uCol * (1.6 * tail + 14. * head), 1.); }` });
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.45, 8, false), mat); m.visible = false; scene.add(m); m.userData.curve = curve; return m;
});
// threads hand to hand (finale)
const threadGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 8, 1, true); threadGeo.translate(0, 0.5, 0); threadGeo.rotateX(Math.PI / 2);
const threads = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(threadGeo, new THREE.MeshBasicMaterial({ color: COAT[i % 7].clone().multiplyScalar(6) })); m.visible = false; scene.add(m); return m; });
function thread(i, a, b, k) { const m = threads[i]; if (k <= 0.001) return; m.visible = true; m.position.copy(a); m.lookAt(b); m.scale.set(1, 1, a.distanceTo(b) * k); }
// shockwave, coins, tear
const shock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5, 4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); shock.rotation.x = Math.PI / 2; shock.visible = false; scene.add(shock);
const coins = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 24), new THREE.MeshStandardMaterial({ color: 0xe8eef6, metalness: 1, roughness: 0.18, emissive: 0xb0a080, emissiveIntensity: 0 })); m.castShadow = true; m.visible = false; scene.add(m); return m; });
const tear = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4) })); tear.scale.set(1, 1.6, 1); tear.visible = false; scene.add(tear);

// ───────────────────────── environment application ─────────────────────────
const sets = { terrain, tent, pit, palace, space, wheat, pyramids, grass, sand, embers, dust, rain, reveal, sparks, coatHero, shock };
function applyEnv(e, focus) {
  skyMat.uniforms.uTop.value.copy(e.top); skyMat.uniforms.uMid.value.copy(e.mid); skyMat.uniforms.uHor.value.copy(e.hor);
  skyMat.uniforms.uSunDir.value.set(...e.sunDir).normalize(); skyMat.uniforms.uSunCol.value.copy(e.sunCol); skyMat.uniforms.uSunSize.value = e.sunSize; skyMat.uniforms.uGlow.value = e.glow;
  starMat.uniforms.uAmt.value = e.stars;
  const sd = new THREE.Vector3(...e.sunDir).normalize();
  sun.color.copy(e.light); sun.intensity = e.li;
  sun.position.copy(focus).addScaledVector(sd, 90); sun.target.position.copy(focus);
  rim.color.copy(e.rimC); rim.intensity = e.ri; rim.position.copy(focus).add(new THREE.Vector3(-sd.x, 0.5, -sd.z).multiplyScalar(-40)); rim.target.position.copy(focus);
  hemi.color.copy(e.hs); hemi.groundColor.copy(e.hg); hemi.intensity = e.hi;
  scene.fog.color.copy(e.fog); scene.fog.density = e.fd;
  sandMat.color.copy(e.sand);
  renderer.toneMappingExposure = e.exp;
  if (e.grassBase) { grassUni.uBase.value.copy(e.grassBase); grassUni.uTip.value.copy(e.grassTip); }
  grassUni.uFog.value.copy(e.fog); grassUni.uFogD.value = e.fd;
}

// ───────────────────────── camera helpers ─────────────────────────
const orbit = (c, r, h, a) => [c[0] + Math.sin(a) * r, c[1] + h, c[2] + Math.cos(a) * r];
const J = (x, z, dy = 0) => [x, G(x, z) + dy, z];
const P = (dy) => PITY + dy;

// positions used across shots
const LINE = (i, gap) => (i - 5.5) * gap;

// ───────────────────────── shots ─────────────────────────
// a: start time; env; show: sets; cam(k, t) -> {p, l, fov, up}; act(t, k); fi/fo: dip to black
const SHOTS = [
  // PROLOGUE
  { a: 0, env: 'night', show: ['terrain', 'sand'], fi: 4, cam: (k) => ({ p: lerp3([-70, 14, 130], [-24, 9, 58], easeIO(k)), l: [0, 8, -200], fov: 42 }),
    act: (t) => { setTwelve(0, 0, t); } },
  { a: 12, env: 'night', show: ['terrain', 'sand'], cam: (k) => ({ p: lerp3(J(6, 11, 0.35), J(3.5, 8, 3.2), easeIO(k)), l: lerp3(J(0, 0, 0.6), J(0, 0, 1.5), k), fov: 36 }),
    act: (t) => { pose(joseph, { x: 0, z: 0, ry: Math.PI }); setTwelve(0, 0, t); } },
  { a: 22, env: 'night', show: ['terrain', 'sand'], cam: (k) => ({ p: orbit(J(0, 0), mix(7.5, 5.5, k), 1.4, mix(0.75, -0.65, easeIO(k))), l: J(0, 0, 1.6), fov: 38 }),
    act: (t) => { pose(joseph, { x: 0, z: 0, ry: Math.PI, armsUp: 0.12 * ss(t, 28, 34) }); setTwelve(0, 0, t); } },
  { a: 36, env: 'night', show: ['terrain', 'sand'], fo: 1.2, cam: (k) => ({ p: lerp3(J(0, 6, 1.2), J(0, 3, 0.9), k), l: lerp3(J(0, 0, 1.8), [0, 120, -260], easeIO(k)), fov: mix(38, 50, k) }),
    act: (t) => { pose(joseph, { x: 0, z: 0, ry: Math.PI, armsUp: 0.15 }); setTwelve(Array.from({ length: 12 }, (_, i) => ss(t, 37 + i * 0.7, 38.5 + i * 0.7) * (i === 10 ? 1.6 : 1)), 0, t); } },
  // THE COAT
  { a: 48, env: 'tent', show: ['tent', 'coatHero', 'dust'], fi: 1.5, cam: (k) => ({ p: lerp3([-1.1, 2.95, 1.7], [0.9, 2.5, 1.6], easeIO(k)), l: lerp3([-0.4, 2.75, 0], [0.4, 2.35, 0], easeIO(k)), fov: 36 }),
    act: (t) => { coatUni.uWeave.value = ss(t, 48.3, 63); coatUni.uWave.value = 0.35; lampOn(t); } },
  { a: 56, env: 'tent', show: ['tent', 'coatHero', 'dust'], cam: (k) => ({ p: lerp3([4.2, 1.9, 5.2], [3.0, 1.7, 4.0], easeIO(k)), l: [0, 1.6, 0.4], fov: 40 }),
    act: (t) => { coatUni.uWeave.value = ss(t, 48.3, 63); coatUni.uWave.value = 0.35; lampOn(t); pose(jacob, { x: -1.6, z: 1.1, y: 0, ry: 2.2, lean: 0.22 }); const w = seg(t, 59.5, 63); pose(josephPlain, { x: mix(4.5, 1.4, w), z: 1.3, y: 0, ry: -1.8, walk: w < 1 ? t * 6 : null }); } },
  { a: 64, env: 'amber', show: ['terrain', 'sand'], cam: (k) => ({ p: lerp3(J(1.8, 9.5, 1.7), J(0.6, 8.8, 1.7), easeIO(k)), l: lerp3(J(0, 5, 1.5), J(0, -6, 2.2), easeIO(seg(k, 0.35, 0.9))), fov: mix(34, 30, k) }),
    act: (t) => { pose(joseph, { x: 0.25, z: 5, ry: 0.3 }); pose(jacob, { x: -0.75, z: 5.3, ry: 0.6, lean: 0.2, armsFwd: 0.45 }); brothers.forEach((b, i) => pose(b, { x: LINE(i, 2.2) + 2, z: -6 - hash(i) * 4, ry: 0.0 + (hash(i + 3) - 0.5) * 0.4 })); } },
  // THE DREAM
  { a: 73.3, env: 'space', show: ['space'], fi: 0.6, cam: (k, t) => ({ p: orbit([0, 0, 0], mix(62, 40, easeIO(k)), mix(14, 6, k), t * 0.06), l: [0, 0, 0], fov: 45 }),
    act: (t) => dreamSky(t) },
  { a: 79, env: 'dream', show: ['terrain', 'wheat', 'dust'], cam: (k) => ({ p: orbit(J(0, 0), mix(9.5, 7.2, k), mix(0.9, 1.5, k), mix(-0.3, 0.35, easeIO(k))), l: J(0, 0, 1.0), fov: 40 }),
    act: (t) => { wheat.position.set(0, G(0, 0) - 0.05, 0); const bow = ss(t, 81.3, 84); wheat.children.forEach((h, i) => { if (i < 11) h.userData.pivot.rotation.x = -bow * (0.75 + hash(i) * 0.15); }); } },
  // THE BROTHERS
  { a: 85, env: 'red', show: ['terrain', 'sand'], cam: (k) => { const x = mix(-17, 9, k); return { p: J(x, 7.5, 1.7), l: J(x + 3, 0, 1.9), fov: 34 }; },
    act: (t) => { brothers.forEach((b, i) => pose(b, { x: LINE(i, 2.6), z: (hash(i + 5) - 0.5) * 1.5, ry: 1.2 + (hash(i) - 0.5) * 0.4 })); pose(joseph, { x: 28, z: -3, ry: -1.4 }); } },
  { a: 91.4, env: 'red', show: ['terrain', 'embers', 'sand'], cam: (k) => ({ p: lerp3(J(3.2, 4.8, 0.35), J(1.4, 3.3, 0.6), easeIO(k)), l: J(-0.5, 0, 2.6), fov: mix(44, 38, k) }),
    act: (t) => { brothers.forEach((b, i) => pose(b, { x: LINE(i, 1.7) + 1, z: (hash(i + 5) - 0.5) * 2, ry: 0.4 + (hash(i) - 0.5) * 0.5, lean: -0.05 })); embers.position.set(0, G(0, 0) - 1, 0); grade.uniforms.uHeat.value = ss(t, 92, 96); } },
  // THE FIELD
  { a: 98, env: 'field', show: ['terrain', 'grass', 'dust'], cam: (k, t) => { const jx = mix(-13, -2, seg(t, 98, 103)); return { p: J(jx + 1.2, 6.5, 1.5), l: J(jx + 1.8, 0, 1.3), fov: 38 }; },
    act: (t) => { const k = seg(t, 98, 103); const jx = mix(-13, -2, k); pose(josephPlain, { x: jx, z: 0, ry: Math.PI / 2, walk: k < 1 ? t * 6.5 : null }); strangerAt(t); } },
  { a: 103, env: 'field', show: ['terrain', 'grass', 'dust'], cam: (k) => ({ p: lerp3(J(0.6, 9.5, 1.5), J(1.0, 8.0, 1.55), easeIO(k)), l: J(1.0, -0.5, 1.45), fov: mix(42, 38, k) }),
    act: (t) => { pose(josephPlain, { x: -2, z: 0, ry: Math.PI / 2 }); strangerAt(t); } },
  // THE PIT (chorus)
  { a: 106.5, env: 'pit', show: ['pit', 'dust'], shake: 0.6, cam: (k, t) => ({ p: [0, P(-21.6 + k * 0.8), 0.25], l: [0, P(2), 0], fov: mix(72, 60, k), up: [Math.sin(t * 0.25), 0, Math.cos(t * 0.25)] }),
    act: (t) => { rimHeads(t); dust.position.set(0, P(-24), 0); } },
  { a: 110.96, env: 'pit', show: ['pit', 'dust'], shake: 0.5, cam: (k) => ({ p: [0.01, P(mix(16, 7, easeOut(k))), 0.01], l: [0, P(-24), 0], fov: 50, up: [0, 0, -1] }),
    act: (t) => { rimHeads(t, true); pose(josephPlain, { x: 0, z: 0, y: P(-24), armsUp: 0.75, ry: 0 }); dust.position.set(0, P(-24), 0); } },
  { a: 113.27, env: 'night', show: ['terrain', 'sand'], shake: 0.4, cam: (k) => ({ p: lerp3(J(0.6, 6.0, 0.9), J(0.2, 5.0, 0.8), k), l: J(0, -30, 2.4), fov: 42 }),
    act: (t) => { brothers.forEach((b, i) => { const x = LINE(i, 1.3), z = -3.5 - seg(t, 113, 117) * 7 - hash(i) * 2; pose(b, { x, z, ry: Math.PI + (hash(i) - 0.5) * 0.3, walk: t * 5 + i }); }); } },
  { a: 116.35, env: 'pit', show: ['pit', 'dust'], shake: 0.5, cam: (k) => ({ p: lerp3([1.1, P(-22.7), 1.3], [0.8, P(-22.4), 0.9], k), l: [0, P(-16), 0], fov: 44 }),
    act: (t) => { rimHeads(t); pose(josephPlain, { x: 0, z: 0, y: P(-24), ry: 0.6, armsUp: 0.95 + Math.sin(t * 2) * 0.03 }); dust.position.set(0, P(-24), 0); } },
  { a: 118.66, env: 'night', show: ['pit'], shake: 0.4, cam: (k) => ({ p: lerp3([0, P(-18), 0.5], [0, P(34), 34], easeIO(k)), l: lerp3([0, P(10), 0], [0, P(18), -60], k), fov: mix(60, 46, k) }),
    act: (t) => { ribbonsAt(t); rimHeads(t); } },
  { a: 122.52, env: 'night', show: ['pit', 'sand'], shake: 0.7, cam: (k, t) => { const c = ribbons[2].userData.curve; const r = ribbonR(t, 2); const hd = c.getPointAt(clamp(r - 0.02)); const bh = c.getPointAt(clamp(r - 0.09)); return { p: [bh.x + 6, bh.y + 5, bh.z + 10], l: [hd.x, hd.y, hd.z], fov: 55 }; },
    act: (t) => ribbonsAt(t) },
  { a: 125.6, env: 'night', show: ['pit', 'sand'], fo: 1.5, cam: (k) => ({ p: lerp3([0, P(6), 46], [0, P(4), 70], k), l: [0, P(70), -220], fov: 50 }),
    act: (t) => { ribbonsAt(t); setTwelve(Array.from({ length: 12 }, (_, i) => ss(t, 126 + i * 0.25, 127.5 + i * 0.25) * 1.4), 0, t); } },
  // SOLD
  { a: 131, env: 'sunset', show: ['terrain', 'pyramids', 'sand'], fi: 1.5, cam: (k, t) => { const cx = caravanX(t) + 2; return { p: J(cx, 22, 1.0), l: J(cx + 2, -10, 3.2), fov: 32 }; },
    act: (t) => caravan(t) },
  { a: 137.1, env: 'sunset', show: ['terrain', 'pyramids'], cam: (k) => { const y = G(0, 9); return { p: lerp3([1.0, y + 0.55, 10.2], [0.7, y + 0.38, 9.9], k), l: [0, y + 0.18, 9], fov: 34 }; },
    act: (t) => coinsAt(t) },
  { a: 141.7, env: 'sunset', show: ['terrain', 'pyramids', 'sand'], fo: 0.8, cam: (k, t) => { const jx = caravanX(t) - 4 * 4.2 - 3.2; return { p: J(jx + 2.8, 2.2, 1.5), l: J(jx - 40, 0, 1.2), fov: 38 }; },
    act: (t) => { caravan(t); { const jx = caravanX(t) - 4 * 4.2 - 3.2; brothers.forEach((b, i) => pose(b, { x: jx - 46 + i * 1.3, z: 1 + hash(i) * 2, ry: 1.5 })); } } },
  // THE COAT RETURNED
  { a: 145, env: 'rain', show: ['terrain', 'rain', 'coatHero'], fi: 0.8, cam: (k) => ({ p: orbit(J(0, 4), mix(4.6, 3.8, k), 1.5, mix(0.7, -0.35, easeIO(k))), l: J(0, 4.4, 0.9), fov: 40 }),
    act: (t) => grief(t) },
  { a: 151.1, env: 'rain', show: ['terrain', 'rain', 'coatHero'], cam: (k) => ({ p: lerp3(J(0.2, 7.0, 3.2), J(0.1, 5.9, 1.7), easeOut(k)), l: J(0, 4.85, 0.3), fov: 42 }),
    act: (t) => grief(t) },
  // JUDAH
  { a: 157, env: 'palace', show: ['palace', 'dust'], fi: 0.4, cam: (k) => ({ p: lerp3([0, 3.6, 30], [0, 2.6, 6], easeIO(k)), l: [0, 3.2, -40], fov: 46 }),
    act: (t) => palaceScene(t, 0) },
  { a: 163.08, env: 'palace', show: ['palace', 'dust'], cam: (k) => ({ p: lerp3([0.9, 0.6, -21.5], [0.5, 0.55, -25.5], easeIO(k)), l: [0, 3.6, -38], fov: 40 }),
    act: (t) => palaceScene(t, 1) },
  { a: 167.62, env: 'palace', show: ['palace', 'dust'], shake: 0.3, cam: (k) => ({ p: lerp3([0.8, 1.7, -32.6], [0.4, 1.9, -34.2], easeIO(k)), l: [0, 3.3, -38], fov: 36 }),
    act: (t) => palaceScene(t, 2) },
  { a: 171.41, env: 'palace', show: ['palace', 'dust'], cam: (k) => ({ p: lerp3([-4.2, 1.6, -23.5], [-2.9, 1.4, -25.8], easeIO(k)), l: [-1.5, 1.1, -29], fov: 38 }),
    act: (t) => palaceScene(t, 3) },
  // ALONE
  { a: 175.7, env: 'palace', show: ['palace', 'dust'], cam: (k) => ({ p: lerp3([15, 9, -8], [12, 7.5, -17], easeIO(k)), l: [0, 1, -31], fov: 44 }),
    act: (t) => palaceScene(t, 4) },
  { a: 182.09, env: 'palace', show: ['palace', 'dust'], cam: (k) => ({ p: lerp3([0, 2.0, -13], [0, 2.2, -22], easeIO(k)), l: [0, 2.8, -38], fov: 40 }),
    act: (t) => palaceScene(t, 5) },
  { a: 188.28, env: 'palace', show: ['palace', 'dust'], cam: (k) => ({ p: lerp3([0, 3.2, -30.5], [0, 3.32, -36.0], easeIn2(k)), l: [0, 3.35, -38], fov: mix(34, 26, k) }),
    act: (t) => palaceScene(t, 6) },
  // ANI YOSEF
  { a: 195.55, env: 'palace', show: ['palace', 'reveal', 'shock', 'dust'], shake: 1.4, cam: (k) => ({ p: orbit([0, 0, -38], mix(10, 6.5, easeOut(k)), mix(2.4, 2.0, k), mix(0.0, 2.3, easeOut(k))), l: [0, 3.1, -38], fov: mix(58, 44, easeOut(k)) }),
    act: (t) => palaceScene(t, 7) },
  { a: 200.61, env: 'palace', show: ['palace', 'reveal', 'dust'], shake: 0.5, cam: (k) => ({ p: orbit([0, 0, -36], mix(14, 12, k), mix(5, 3.6, k), mix(2.3, 3.4, k)), l: [0, 2.2, -36], fov: 44 }),
    act: (t) => palaceScene(t, 8) },
  // MY BROTHERS (final chorus)
  { a: 208.31, env: 'dawn', show: ['terrain', 'sand'], fi: 0.3, shake: 0.4, cam: (k) => ({ p: lerp3(J(0, 26, 3), J(0, 22, 2.5), k), l: J(0, 0, 2.2), fov: 40 }), act: (t) => finale(t) },
  { a: 211.4, env: 'dawn', show: ['terrain', 'sand'], shake: 0.5, cam: (k) => { const x = mix(-11, 2, k); return { p: J(x, 3.2, 1.55), l: J(x + 3.5, 0, 1.6), fov: 38 }; }, act: (t) => finale(t) },
  { a: 214.49, env: 'dawn', show: ['terrain', 'sand'], shake: 0.4, cam: (k) => ({ p: orbit(J(0, 0), 20, 14, mix(-0.7, 0.25, k)), l: J(0, 0, 1), fov: 42 }), act: (t) => finale(t) },
  { a: 217.58, env: 'dawn', show: ['terrain'], shake: 0.3, cam: (k, t) => { const x = finaleX(t, 5) + finaleX(t, 6); return { p: J(x / 2 + 0.3, 3.4, 1.35), l: J(x / 2, 0, 1.12), fov: 22 }; }, act: (t) => finale(t) },
  { a: 220.64, env: 'dawn', show: ['terrain', 'sand'], shake: 0.3, cam: (k) => ({ p: J(0, 9, 1.0), l: lerp3(J(0, -10, 6), [0, 400, -900], easeIO(k)), fov: 52 }), act: (t) => finale(t) },
  { a: 224.48, env: 'dawn', show: ['terrain', 'sparks', 'sand'], shake: 0.8, cam: (k) => ({ p: lerp3(J(0, 9, 2), J(0, 26, 24), easeIO(k)), l: J(0, 0, 1), fov: 44 }), act: (t) => finale(t) },
  { a: 228.33, env: 'dawn', show: ['terrain', 'sparks'], fo: 1.6, cam: (k) => ({ p: J(0.01, 0.01, mix(36, 20, easeOut(k))), l: J(0, 0, 0), fov: 40, up: [0, 0, -1] }), act: (t) => finale(t) },
  // JACOB
  { a: 231.5, env: 'gold', show: ['terrain', 'grass', 'dust'], fi: 1.2, cam: (k, t) => { const jx = reunionX(t); return { p: J((jx - 1) / 2, 10, 1.5), l: J((jx - 1) / 2, 0, 1.3), fov: 36 }; }, act: (t) => reunion(t) },
  { a: 238.35, env: 'gold', show: ['terrain', 'grass', 'dust'], cam: (k) => ({ p: orbit(J(0, 0), mix(5.2, 4.2, k), 1.5, mix(-0.5, 1.5, easeIO(k))), l: J(0, 0, 1.5), fov: 36 }), act: (t) => reunion(t) },
  { a: 246.09, env: 'gold', show: ['terrain', 'grass', 'dust'], fo: 2.5, cam: (k) => ({ p: lerp3(J(0, 6, 2), J(-8, 34, 20), easeIO(k)), l: J(0, 0, 1), fov: 40 }), act: (t) => reunion(t) },
  // HINENI
  { a: 252.5, env: 'night', show: ['terrain'], fi: 2.5, fo: 4, cam: (k) => ({ p: J(0, 14, mix(1.2, 2.2, k)), l: [0, mix(300, 520, k), -1000], fov: 48 }),
    act: (t) => { setTwelve(1.3, 1, t); pose(joseph, { x: 0.5, z: 0, ry: Math.PI }); pose(jacob, { x: -0.5, z: 0.1, ry: Math.PI, lean: 0.15 }); } },
];
SHOTS.forEach((s, i) => { s.b = i + 1 < SHOTS.length ? SHOTS[i + 1].a : DUR; });
function easeIn2(k) { return k * k * (0.3 + 0.7 * k) + k * 0.15 * (1 - k); }

// ───────────────────────── shot actions ─────────────────────────
function lampOn(t) { lamp.color.set(0xffaa55); lamp.position.set(-2.2, 1.4, 1.6); lamp.intensity = 14 * (0.85 + 0.15 * noise1(t * 4)); coatHero.position.set(0, 1.85, 0); coatHero.rotation.set(0, 0, 0); coatUni.uLight.value.setRGB(1.0, 0.82, 0.62); coatUni.uGlow.value = 0.15; dust.position.set(0, 0, 1); }
function dreamSky(t) {
  const bow = ss(t, 75, 78.5);
  josephStar.position.set(0, 0, 0);
  dreamSun.position.set(Math.sin(t * 0.2) * 26 * mix(1, 0.55, bow), mix(6, -6, bow), Math.cos(t * 0.2) * 26 * mix(1, 0.55, bow));
  dreamMoon.position.set(Math.sin(t * 0.2 + 2.5) * 22 * mix(1, 0.55, bow), mix(4, -5, bow), Math.cos(t * 0.2 + 2.5) * 22 * mix(1, 0.55, bow));
  dreamStars.forEach((m, i) => { const a = (i / 11) * TAU + t * 0.12; const r = mix(16 + hash(i) * 6, 7.5, bow); m.position.set(Math.sin(a) * r, mix((hash(i + 4) - 0.5) * 10, -3.5, bow), Math.cos(a) * r); });
}
function strangerAt(t) { const a = win(t, 99.5, 106.5, 1.5, 0.6); if (a <= 0) return; MAT.light.opacity = a; pose(stranger, { x: 4, z: -1, ry: -Math.PI / 2 }); }
function rimHeads(t, lean) { brothers.forEach((b, i) => { const a = (i / 10) * TAU + 0.3, r = 6.6; pose(b, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: PITY - 0.1, ry: a + Math.PI, lean: lean ? 0.5 : 0.42 }); }); }
function ribbonR(t, i) { return clamp(easeOut(seg(t, 119 + hash(i) * 1.2, 128 + hash(i) * 1.5)) * 1.02); }
function ribbonsAt(t) { ribbons.forEach((r, i) => { r.visible = true; r.material.uniforms.uR.value = ribbonR(t, i); r.material.uniforms.uTime.value = t; }); setTwelve(Array.from({ length: 12 }, (_, i) => ss(t, 124 + i * 0.3, 126 + i * 0.3)), 0, t); }
function caravanX(t) { return -38 + (t - 131) * 1.55; }
function caravan(t) {
  const cx = caravanX(t);
  camels.forEach((c, i) => poseCamel(c, cx - i * 4.2, 0.6, t * 3.2 + i));
  pose(traders[0], { x: cx + 2.2, z: 1.4, ry: Math.PI / 2, walk: t * 5 }); pose(traders[1], { x: cx - 9, z: 1.6, ry: Math.PI / 2, walk: t * 5 + 1 });
  const jx = cx - 4 * 4.2 - 3.2;
  pose(josephPlain, { x: jx, z: 0.6, ry: Math.PI / 2 - 0.5 * ss(t, 141.7, 143.5), walk: t * 5.2, lean: 0.12, armsFwd: 0.3 });
}
function coinsAt(t) {
  coins.forEach((c, i) => {
    c.visible = true; const t0 = 137.2 + i * 0.12, tt = t - t0, x = (hash(i) - 0.5) * 0.5, z = 9 + (hash(i + 2) - 0.5) * 0.4, gy = G(0, 9);
    if (tt < 0) { c.position.set(x, gy + 4, z); return; }
    const y = Math.max(gy + 0.012 + i * 0.004, gy + 2.6 - tt * tt * 4.5);
    c.position.set(x, y, z); const landed = y <= gy + 0.03 + i * 0.004;
    c.rotation.set(landed ? 0.05 * hash(i) : tt * 9 + i, i, landed ? 0 : tt * 6);
    c.material.emissiveIntensity = landed ? 0.5 : 1.0 + 1.4 * Math.abs(Math.sin(tt * 9 + i));
  });
}
function grief(t) {
  pose(jacob, { x: 0, z: 4, ry: 0, kneel: 1, lean: 0.38 + Math.sin(t * 1.1) * 0.04, armsFwd: 0.75 });
  coatHero.position.set(0, G(0, 4.8) + 0.28, 4.85); coatHero.rotation.set(-1.4, 0, 0.15); coatHero.scale.setScalar(0.5);
  lamp.position.set(1.3, G(1.3, 5.6) + 0.6, 5.6); lamp.color.set(0xffb070); lamp.intensity = 5 * (0.85 + 0.15 * noise1(t * 5));
  coatUni.uWeave.value = 1; coatUni.uWave.value = 0.25; coatUni.uBlood.value = ss(t, 145.4, 150); coatUni.uTear.value = ss(t, 148.4, 151) * 0.9; coatUni.uDrain.value = ss(t, 153.6, 157.0);
  coatUni.uLight.value.setRGB(0.55, 0.62, 0.8); coatUni.uGlow.value = 0.05;
  rain.position.set(0, G(0, 4), 4);
  grade.uniforms.uSat.value = mix(0.75, 0.12, ss(t, 152, 157));
}
function palaceScene(t, part) {
  const pb = pulse(t, 5), e = energy(t);
  // torches: lit, flare on the beat, die one by one when the hall empties, relight in seven colors at the reveal
  for (let i = 0; i < 8; i++) {
    let amt = 1;
    if (t > 176) amt = 1 - ss(t, 176.5 + i * 0.8, 177.5 + i * 0.8);
    if (i === 7 && t > 176) amt = mix(1, 0.45, ss(t, 180, 190));
    if (t > 195.55) amt = Math.max(amt, ss(t, 201 + (i % 4) * 0.4, 202.5 + (i % 4) * 0.4) * 1.3);
    fireAmt[i] = amt * (1 + pb * 0.35 * (t < 176 ? 1 : 0));
    const colorOn = ss(t, 201, 203);
    fireCol[i].setRGB(1, 0.55, 0.15).lerp(COAT[i % 7].clone().multiplyScalar(1.4), colorOn);
    torches[i].position.set(BRAZ[i][0], 2.4, BRAZ[i][1]);
    torches[i].color.copy(fireCol[i]); torches[i].intensity = 45 * amt * (0.85 + 0.15 * noise1(t * 6 + i * 3)) * (1 + pb * 0.4);
  }
  dust.position.set(0, 0, -30);
  const trem = (part >= 2 && part <= 6) ? (noise1(t * 18) * 0.03) * (part === 6 ? 2 : 1) : 0;
  const vy = 1.6;
  if (t < 195.6) pose(viceroy, { x: trem, z: -38, y: vy, ry: 0, tilt: trem * 2 });
  const judahK = part >= 1 ? ss(t, 165, 167) : 0;
  const prostrate = (i) => ({ kneel: 1, lean: 0.6 });
  if (part <= 3) {
    eleven.forEach((b, i) => { if (b === brothers[3] || b === benjamin) return; pose(b, { x: -5 + (i % 6) * 2.0 + (i > 5 ? 1 : 0), z: -27 + (i > 5 ? 2.4 : 0), y: 0, ry: Math.PI, ...prostrate(i) }); });
    pose(brothers[3], { x: 0, z: mix(-27.5, -31.5, part >= 1 ? ss(t, 163.5, 165.5) : 0), y: 0, ry: Math.PI, kneel: judahK, lean: judahK * 0.3, armsUp: part >= 1 ? 0.25 + 0.35 * ss(t, 166, 168) : 0.1, walk: part === 1 && t < 165.5 ? t * 5 : null });
    pose(benjamin, { x: -1.5, z: -29, y: 0, ry: Math.PI - 0.3 });
    crowd.forEach((c, i) => pose(c, { x: (i % 2 ? 1 : -1) * (9.5 + (i % 3) * 1.1), z: 14 - Math.floor(i / 2) * 3.3, y: 0, ry: i % 2 ? -Math.PI / 2 : Math.PI / 2 }));
  } else {
    // the hall empties; the brothers remain
    crowd.forEach((c, i) => { const go = ss(t, 176 + hash(i) * 5, 180 + hash(i) * 5); if (go >= 1) return; const side = i % 2 ? 1 : -1; pose(c, { x: side * (9.5 + (i % 3) * 1.1 + go * 6), z: 14 - Math.floor(i / 2) * 3.3, y: 0, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, walk: go > 0 ? t * 5 : null }); });
    const rise = part >= 8 ? ss(t, 201, 205) : 0;
    eleven.forEach((b, i) => pose(b, { x: -5.5 + i * 1.1, z: mix(-29, -34.2, rise) + Math.abs(i - 5) * 0.15 * rise, y: 0, ry: Math.PI, kneel: 1 - rise, lean: mix(0.55, -0.05, rise) - (part === 7 ? 0.25 * ss(t, 195.6, 196.4) : 0), armsUp: part === 8 ? 0.2 + 0.25 * rise : 0 }));
  }
  // the tear
  if (part === 6) { const tt = t - 192.5; if (tt > 0 && tt < 2) { tear.visible = true; tear.position.set(0.04, 3.3 + 0.05 - tt * tt * 2.0, -37.86); } }
  // the reveal
  if (part >= 7) {
    reveal.visible = true; reveal.material.uniforms.uT.value = t - 195.6;
    const back = ss(t, 202.3, 203.4);
    if (back > 0) pose(joseph, { x: 0, z: -38, y: vy, ry: 0, armsUp: 0.35 * ss(t, 203, 206) });
    if (t < 196.2) pose(viceroy, { x: 0, z: -38, y: vy, ry: 0 });
    const st = t - 195.6; if (st > 0 && st < 3) { shock.visible = true; shock.position.set(0, 2.2, -38); shock.scale.setScalar(1 + st * 18); shock.material.opacity = 1 - st / 3; }
    grade.uniforms.uSat.value = mix(1.0, 1.25, ss(t, 199, 203));
  }
  if (part === 4 || part === 5) grade.uniforms.uSat.value = mix(1, 0.6, ss(t, 176, 190));
  if (part === 6) { grade.uniforms.uSat.value = 0.55; grade.uniforms.uVig.value = 1 + pulse(t, 8) * 0.25; }
}
function finaleX(t, i) { return LINE(i, mix(3.6, 1.05, ss(t, 209, 223.5))); }
function finale(t) {
  const circ = ss(t, 224.2, 226.5);
  const pos = [];
  const fig = (i) => (i === 5 ? joseph : eleven[i < 5 ? i : i - 1]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, r = 2.35;
    const lx = finaleX(t, i), lz = 0;
    const x = mix(lx, Math.sin(a) * r, circ), z = mix(lz, Math.cos(a) * r, circ);
    const ry = mix(Math.PI * 0.0 + (i - 5.5) * -0.03, a + Math.PI, circ);
    pose(fig(i), { x, z, ry, armsUp: mix(0.32, 0.55, ss(t, 211, 222)) * (1 - circ) + circ * 0.25, armsFwd: circ * 0.5, lean: circ * 0.12 });
    pos.push(new THREE.Vector3(x, G(x, z) + 1.12, z));
  }
  const thr = ss(t, 211.5, 222.5);
  for (let i = 0; i < 11; i++) thread(i, pos[i], pos[i + 1], clamp(thr * 11 - i));
  if (circ > 0.6) thread(11, pos[11], pos[0], ss(t, 225.5, 226.5));
  sparks.visible = sparks.visible && t > 224.4; sparks.position.set(0, G(0, 0) + 1, 0); sparks.material.uniforms.uT.value = t - 224.48;
  setTwelve(Array.from({ length: 12 }, (_, i) => 0.6 + 0.8 * ss(t, 221 + i * 0.15, 222 + i * 0.15)), ss(t, 221.5, 225), t);
  grade.uniforms.uSat.value = 1.12;
}
function reunionX(t) { return mix(19, 1.05, easeOut(seg(t, 231.5, 238.6))); }
function reunion(t) {
  const jx = reunionX(t), hug = ss(t, 238.2, 239.6);
  pose(jacob, { x: -0.25 + hug * 0.05, z: 0, ry: Math.PI / 2, lean: mix(0.28, 0.12, hug), staff: true, armsFwd: hug * 0.75 + ss(t, 236, 238) * 0.2, armsUp: hug * 0.05 });
  pose(joseph, { x: jx - hug * 0.38, z: 0, ry: -Math.PI / 2, walk: jx > 1.1 ? t * 9 : null, lean: hug * 0.22, armsFwd: hug * 0.85 + (jx > 1.1 ? 0 : 0.2) });
  dust.position.set(0, G(0, 0) - 2, 0);
  grade.uniforms.uSat.value = 1.08;
}

// ───────────────────────── text overlay ─────────────────────────
const HE = '"Frank Ruhl Libre", "Noto Serif Hebrew", serif';
const EN = '"Cormorant Garamond", "EB Garamond", Georgia, serif';
const GOLD = '#f2c46b';
function text(c, s, x, y, size, o = {}) {
  if (!s || (o.alpha ?? 1) <= 0.003) return;
  c.save(); c.globalAlpha *= o.alpha ?? 1;
  c.font = `${o.italic ? 'italic ' : ''}${o.weight || 400} ${size}px ${o.he ? HE : EN}`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; if (o.he) c.direction = 'rtl';
  if (o.spacing && 'letterSpacing' in c) c.letterSpacing = o.spacing + 'px';
  c.shadowColor = o.glowColor || 'rgba(0,0,0,.85)'; c.shadowBlur = o.glow ?? 16;
  c.fillStyle = o.color || '#f6efe0'; c.fillText(s, x, y); c.restore();
}
function epigraph(c, t, a, b, he, en, ref, y = 150) {
  const k = win(t, a, b, 1.4, 1.4); if (k <= 0) return;
  const rise = (1 - ss(t, a, a + 2.2)) * 12;
  text(c, he, 960, y + rise, 50, { he: 1, alpha: k, color: GOLD, glow: 22 });
  text(c, en, 960, y + 58 + rise, 28, { italic: 1, alpha: k * 0.9 });
  text(c, ref, 960, y + 96 + rise, 16, { alpha: k * 0.6, spacing: 4 });
}
const EPI = [
  [8, 19.5, 'הִנֵּנִי', 'Here I am', 'GENESIS 37:13', 380, 'big'],
  [50, 63, 'וְיִשְׂרָאֵל אָהַב אֶת־יוֹסֵף מִכָּל־בָּנָיו', 'Now Israel loved Joseph more than all his sons', 'GENESIS 37:3', 120],
  [64.5, 72.5, 'וְלֹא יָכְלוּ דַּבְּרוֹ לְשָׁלֹם', 'and they could not speak a peaceful word to him', 'GENESIS 37:4', 120],
  [73.6, 78.8, 'וְהִנֵּה הַשֶּׁמֶשׁ וְהַיָּרֵחַ וְאַחַד עָשָׂר כּוֹכָבִים מִשְׁתַּחֲוִים לִי', 'the sun, the moon and eleven stars were bowing down to me', 'GENESIS 37:9', 120],
  [79.5, 84.6, 'וְהִנֵּה תְסֻבֶּינָה אֲלֻמֹּתֵיכֶם וַתִּשְׁתַּחֲוֶיןָ לַאֲלֻמָּתִי', 'and your sheaves gathered round and bowed to my sheaf', 'GENESIS 37:7', 120],
  [86, 97.5, 'וַיִּשְׂנְאוּ אֹתוֹ', 'and they hated him', 'GENESIS 37:4', 120],
  [99.6, 106.2, 'מַה־תְּבַקֵּשׁ', '“What are you looking for?”', 'GENESIS 37:15', 120],
  [113.5, 118.4, 'וְהַבּוֹר רֵק אֵין בּוֹ מָיִם', 'the pit was empty; there was no water in it', 'GENESIS 37:24', 120],
  [132, 141.4, 'וַיִּמְכְּרוּ אֶת־יוֹסֵף לַיִּשְׁמְעֵאלִים בְּעֶשְׂרִים כָּסֶף', 'and they sold Joseph to the Ishmaelites for twenty pieces of silver', 'GENESIS 37:28', 120],
  [146, 151, 'טָרֹף טֹרַף יוֹסֵף', 'Joseph has surely been torn to pieces', 'GENESIS 37:33', 120],
  [151.4, 157, 'וַיְמָאֵן לְהִתְנַחֵם', 'and he refused to be comforted', 'GENESIS 37:35', 120],
  [158.5, 175.4, 'כִּי־אֵיךְ אֶעֱלֶה אֶל־אָבִי וְהַנַּעַר אֵינֶנּוּ אִתִּי', 'For how can I go up to my father if the boy is not with me?', 'GENESIS 44:34', 120],
  [177, 188, 'הוֹצִיאוּ כָל־אִישׁ מֵעָלָי', 'Send everyone away from me', 'GENESIS 45:1', 120],
  [188.6, 195.3, 'וַיִּתֵּן אֶת־קֹלוֹ בִּבְכִי', 'and he wept aloud', 'GENESIS 45:2', 120],
  [214.6, 222.4, 'וְאַתֶּם חֲשַׁבְתֶּם עָלַי רָעָה אֱלֹהִים חֲשָׁבָהּ לְטֹבָה', 'You meant evil against me; God meant it for good', 'GENESIS 50:20', 120],
  [232.6, 244.2, 'אָמוּתָה הַפַּעַם אַחֲרֵי רְאוֹתִי אֶת־פָּנֶיךָ', 'Now I can die, now that I have seen your face', 'GENESIS 46:30', 120],
  [244.6, 252, 'כִּי עוֹדְךָ חָי', 'for you are still alive', 'GENESIS 46:30', 120],
];
function overlay(t) {
  const c = tctx; c.setTransform(W / 1920, 0, 0, H / 1080, 0, 0); c.clearRect(0, 0, 1920, 1080);
  for (const [a, b, he, en, ref, y, big] of EPI) {
    if (big) { const k = win(t, a, b, 3, 3); text(c, he, 960, y, 130, { he: 1, alpha: k * 0.85, color: '#fbeccb', glow: 40, glowColor: 'rgba(255,214,140,.8)' }); text(c, en + '  ·  ' + ref, 960, y + 100, 28, { italic: 1, alpha: k * 0.75 }); }
    else epigraph(c, t, a, b, he, en, ref, y);
  }
  // title
  const tk = win(t, 21.5, 35.5, 2.5, 2.5);
  text(c, 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ', 960, 430, 104, { he: 1, alpha: tk, color: GOLD, glow: 40, glowColor: 'rgba(242,196,107,.7)' });
  text(c, 'I  AM  LOOKING  FOR  MY  BROTHERS', 960, 535, 40, { alpha: tk, weight: 600, spacing: 8 });
  text(c, 'Joseph · Jacob · and the rest of the brothers', 960, 592, 26, { italic: 1, alpha: win(t, 24, 35.5, 2.5, 2.5) * 0.8 });
  // the chorus hook, huge
  const pb = pulse(t, 4);
  for (const [a, b] of [[109.9, 113.4], [211.2, 214.6]]) text(c, 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ', 960, 470, 140 + pb * 8, { he: 1, alpha: win(t, a, b, 0.3, 0.9), color: '#fff3d6', glow: 60, glowColor: 'rgba(255,200,120,.95)' });
  // ani yosef
  const sh = Math.exp(-Math.max(0, t - 195.6) * 1.6) * 12;
  text(c, 'אֲנִי יוֹסֵף', 960 + (hash(Math.floor(t * 40)) - 0.5) * sh, 300, 210, { he: 1, weight: 700, alpha: win(t, 195.56, 206, 0.12, 2.2), color: '#fff6dc', glow: 80, glowColor: 'rgba(255,196,100,1)' });
  // end
  const ek = win(t, 253.5, 268, 2.5, 3);
  text(c, 'הִנֵּנִי', 960, 330, 130, { he: 1, alpha: ek, color: '#fbeccb', glow: 50, glowColor: 'rgba(255,214,140,.8)' });
  text(c, 'Here I am', 960, 430, 32, { italic: 1, alpha: ek * 0.85 });
  const cr = win(t, 258, DUR, 2, 2.6);
  text(c, 'I AM LOOKING FOR MY BROTHERS', 960, 640, 34, { alpha: cr, weight: 600, spacing: 8 });
  text(c, 'Genesis 37 – 50', 960, 696, 26, { italic: 1, alpha: cr * 0.85 });
  text(c, 'Music made with Suno  ·  Every set, figure, light and thread built in code: no cameras, no image or video models', 960, 760, 21, { alpha: cr * 0.7 });
  text(c, 'theothermatthewmiller.com', 960, 806, 19, { alpha: cr * 0.55, spacing: 4 });
  // lyrics
  LYRICS.forEach(([a, b, en, he], li) => {
    const next = LYRICS[li + 1], end = Math.min(b + 1.6, next ? next[0] - 0.05 : Infinity);
    if (t < a - 0.4 || t > end) return;
    const out = 1 - ss(t, end - 0.6, end), y = 1080 - 140;
    if (he && en) text(c, he, 960, y - 60, 44, { he: 1, alpha: ss(t, a - 0.3, a + 0.4) * out, color: GOLD, glow: 18 });
    if (!en) return;
    const words = en.split(' ');
    c.save(); c.font = `500 44px ${EN}`;
    const widths = words.map((w) => c.measureText(w + ' ').width), total = widths.reduce((s, w) => s + w, 0);
    let x = 960 - total / 2; c.textAlign = 'left'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 20;
    words.forEach((w, i) => { const wt = a + (b - a) * (i / words.length) * 0.9, k = ss(t, wt - 0.15, wt + 0.25) * out; c.globalAlpha = k; c.fillStyle = '#fbf5e8'; c.fillText(w, x, y + (1 - k) * 10); x += widths[i]; });
    c.restore();
  });
}

// ───────────────────────── frame ─────────────────────────
function shotAt(t) { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.a) s = x; return s; }
const tmpV = new THREE.Vector3();
function render(t) {
  t = clamp(t, 0, DUR - 0.001);
  // reset
  for (const g of Object.values(sets)) g.visible = false;
  allFigures.forEach((f) => (f.root.visible = false));
  camels.forEach((c) => (c.visible = false)); coins.forEach((c) => (c.visible = false));
  ribbons.forEach((r) => (r.visible = false)); threads.forEach((m) => (m.visible = false));
  tear.visible = false; lamp.intensity = 0; torches.forEach((l) => (l.intensity = 0));
  coatHero.scale.setScalar(1); MAT.light.opacity = 1;
  Object.assign(coatUni, {}); coatUni.uDrain.value = 0; coatUni.uBlood.value = 0; coatUni.uTear.value = 0; coatUni.uTime.value = t;
  const gu = grade.uniforms; gu.uSat.value = 1; gu.uHeat.value = 0; gu.uVig.value = 0.85; gu.uFlash.value = 0; gu.uAberr.value = 0; gu.uTime.value = t;
  setTwelve(0, 0, t);
  // shot
  const s = shotAt(t), k = (t - s.a) / (s.b - s.a);
  s.show.forEach((n) => (sets[n].visible = true));
  if (s.show.includes('sand')) sand.position.set(0, G(0, 0) - 0.5, 0);
  const cam = s.cam(k, t);
  const e = energy(t), pb = pulse(t, 6);
  const sh = (s.shake || 0) * (0.35 + e) * 0.06;
  camera.position.set(cam.p[0] + noise1(t * 1.3) * sh * 2, cam.p[1] + noise1(t * 1.7 + 9) * sh * 2 + pb * sh * 0.6, cam.p[2] + noise1(t * 1.1 + 4) * sh);
  camera.up.set(...(cam.up || [0, 1, 0]));
  camera.lookAt(cam.l[0] + noise1(t * 0.9 + 2) * sh * 3, cam.l[1] + noise1(t * 0.8 + 5) * sh * 3, cam.l[2]);
  camera.fov = (cam.fov || 45) - (s.shake ? pb * 1.2 * e : 0); camera.updateProjectionMatrix();
  const focus = tmpV.set(cam.l[0], cam.l[1], cam.l[2]).sub(camera.position).normalize().multiplyScalar(14).add(camera.position);
  applyEnv(ENVS[s.env], focus);
  s.act(t, k);
  skyGroup.position.copy(camera.position);
  skyGroup.visible = !['tent', 'palace'].includes(s.env);
  scene.background = skyGroup.visible ? null : new THREE.Color(0x000000);
  // time for shaders
  starMat.uniforms.uTime.value = t; twelveMat.uniforms.uTime.value = t; grassUni.uTime.value = t;
  for (const p of [sand, embers, dust, fire, reveal, sparks]) p.material.uniforms.uTime.value = t;
  rain.material.uniforms.uTime.value = t;
  scene.traverseVisible((o) => { if (o.material && o.material.uniforms && o.material.uniforms.uTime && o.material.uniforms.uInt) o.material.uniforms.uTime.value = t; });
  const pr = W / 1920 * 1.6; for (const m of [starMat, twelveMat, sand.material, embers.material, dust.material, fire.material, reveal.material, sparks.material]) m.uniforms.uPR.value = pr;
  // grade
  const fi = s.fi ? 1 - ss(t, s.a, s.a + s.fi) : 0, fo = s.fo ? ss(t, s.b - s.fo, s.b) : 0;
  gu.uFade.value = Math.max(fi, fo, 1 - ss(t, 0, 4), ss(t, 192.8, 195.45) * (t < 195.55 ? 0.97 : 0));
  gu.uFlash.value = t >= 195.55 ? Math.exp(-(t - 195.55) * 3.6) : 0;
  gu.uAberr.value = (s.shake ? pb * e * 0.8 : 0) + gu.uFlash.value * 2;
  bloom.strength = 0.42 + e * 0.25 + gu.uFlash.value * 0.8;
  composer.render();
  overlay(t);
}

// ───────────────────────── player ─────────────────────────
const audio = document.getElementById('song');
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let srcIdx = 0, failed = false, clock = 0, playing = false, lastPerf = 0;
function nextSource() { if (srcIdx < SOURCES.length) { audio.src = SOURCES[srcIdx++]; audio.load(); if (playing) startAudio(); } else { failed = true; $('note').textContent = 'The song could not load here, so the picture runs on its own clock. Listen on Suno: suno.com/song/' + SONG_ID; } }
audio.addEventListener('error', nextSource);
// The picture keeps its own clock; whenever the song is actually sounding, the clock follows the song.
  const live = () => !failed && !audio.paused && audio.readyState >= 2;
  const now = () => (live() ? audio.currentTime : clock);
  function startAudio() { if (failed) return; try { audio.currentTime = clock; } catch (e) {} audio.play().catch(() => {}); }
  audio.addEventListener('canplay', () => { if (playing && audio.paused) startAudio(); });
  function tick() { const p = performance.now(); if (live()) clock = audio.currentTime; else clock = Math.min(DUR, clock + (p - lastPerf) / 1000); lastPerf = p; if (clock >= DUR - 0.02) { pause(); clock = DUR - 0.01; } }
function play() { playing = true; $('start').classList.add('gone'); document.body.classList.add('playing'); lastPerf = performance.now(); startAudio(); $('pp').textContent = '❚❚'; }
function pause() { clock = now(); playing = false; audio.pause(); $('pp').textContent = '▶'; document.body.classList.remove('playing'); }
function seek(t) { clock = clamp(t, 0, DUR - 0.01); if (!failed && audio.readyState >= 1) audio.currentTime = clock; if (!playing) render(clock); }
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function hud(t) { $('fill').style.width = (t / DUR) * 100 + '%'; $('time').textContent = `${fmt(t)} / ${fmt(DUR)}`; let ch = CHAPTERS[0][1]; for (const [ct, n] of CHAPTERS) if (t >= ct) ch = n; $('chapter').textContent = ch; }
function loop() {
  const pf = performance.now(), dt = pf - lastFrame; lastFrame = pf;
  if (playing && dt < 500) { slow = slow * 0.95 + (dt > 36 ? 1 : 0) * 0.05; if (slow > 0.6 && quality > 0.45) { quality -= 0.15; slow = 0; resize(); } }
  if (playing) { tick(); render(now()); }
  hud(now()); requestAnimationFrame(loop);
}
function wire() {
  nextSource();
  $('go').addEventListener('click', play);
  $('pp').addEventListener('click', () => (playing ? pause() : play()));
  $('fs').addEventListener('click', () => { const el = $('stage'); document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.(); });
  const bar = $('bar'); bar.addEventListener('pointerdown', (ev) => { const r = bar.getBoundingClientRect(); seek(((ev.clientX - r.left) / r.width) * DUR); });
  window.addEventListener('keydown', (ev) => { if (ev.code === 'Space') { ev.preventDefault(); playing ? pause() : play(); } if (ev.code === 'ArrowRight') seek(now() + 5); if (ev.code === 'ArrowLeft') seek(now() - 5); if (ev.key === 'f') $('fs').click(); });
  audio.addEventListener('ended', () => { pause(); clock = DUR - 0.01; });
  CHAPTERS.forEach(([ct, name]) => { const d = document.createElement('button'); d.className = 'tick'; d.style.left = (ct / DUR) * 100 + '%'; d.title = name; d.addEventListener('click', (ev) => { ev.stopPropagation(); seek(ct + 0.02); }); $('ticks').appendChild(d); });
  window.addEventListener('resize', () => { resize(); if (!playing) render(clock); });
}

resize();
// compile every material up front so cuts never stutter
for (const g of Object.values(sets)) g.visible = true; allFigures.forEach((f) => (f.root.visible = true)); camels.forEach((c) => (c.visible = true)); ribbons.forEach((r) => (r.visible = true));
renderer.compile(scene, camera);
const fontsReady = Promise.all([document.fonts.load(`400 40px ${HE}`, 'אבג'), document.fonts.load(`400 40px ${EN}`), document.fonts.load(`italic 400 40px ${EN}`)]).catch(() => {});
fontsReady.then(() => {
  window.__render = render;
  if (params.has('t')) { clock = parseFloat(params.get('t')) || 0; render(clock); render(clock); if (params.has('still')) { document.body.classList.add('still'); window.__filmReady = true; return; } }
  else render(0.5 * 0 + 30);
  wire(); hud(clock); window.__filmReady = true; loop();
});
