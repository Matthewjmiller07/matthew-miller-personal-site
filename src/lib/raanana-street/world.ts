import * as THREE from 'three';
import * as T from './textures';
import { Batches } from './mesh';
import { building, inside, type Bld, type Sign, type Heater } from './buildings';
import { ground, markings, hedge } from './ground';
import { Grove, makePlants, type Plant, type Species } from './plants';
import { bus, CARCOL, carKinds, furniture, person, personMat } from './props';
import { lettering, yad, yadPoint } from './yad';
import { laneCorner, laneBlocked, laneKeepOut, lanes, type LaneOut } from './lane';
import { herzl, herzlBlocked, herzlKeepOut } from './herzl';
import { harBlocked, harGone, harKeepOut, harSinai } from './harsinai';
import { shivtei, shivteiBlocked, shivteiKeepOut } from './shivtei';
import { flowerMedian, median, unlined, walks, walksBlocked, walksKeepOut } from './walks';
import { birkat, birkatBlocked, birkatGone, birkatKeepOut } from './birkat';
import { mohar, moharBlocked, moharGone, moharKeepOut } from './mohar';
import { mizBlocked, mizGone, mizKeepOut, mizrachi } from './mizrachi';
import { yafe, yafeBlocked, yafeGone, yafeKeepOut } from './yafe';
import { arlo, arloBlocked, arloGone, arloKeepOut } from './arlo';
import { safra, safraBlocked, safraGone, safraKeepOut } from './safra';
import { klr, klrBlocked, klrGone, klrKeepOut } from './klr';
import { morBlocked, morGone, moriah, morKeepOut } from './moriah';
import { lechu, lekBlocked, lekGone, lekKeepOut } from './lechu';
import { etzBlocked, etzGone, etzion, etzKeepOut } from './etzion';
import { gdud, gdudBlocked, gdudGone, gdudKeepOut } from './gdud';

type Street = [number, number, number, string, string, number[]];
interface City { chunk: number; stamp: string; streets: Street[]; chunks: Record<string, any> }
interface Put { k: string; x: number; y: number; z: number; a: number; s?: number }
interface Parked { x: number; z: number; a: number; kind: number; col: number; y?: number }
interface Chunk { i: number; j: number; group: THREE.Group; detail: THREE.Group; plants: Plant[]; puts: Put[]; cars: Parked[]; solids: number[][] }
const { hash } = T;
/** Ground a hand-modelled place draws for itself. */
const kept = (x: number, z: number) => laneKeepOut(x, z) || herzlKeepOut(x, z) || harKeepOut(x, z) || shivteiKeepOut(x, z) || walksKeepOut(x, z) || birkatKeepOut(x, z) || moharKeepOut(x, z) || mizKeepOut(x, z) || yafeKeepOut(x, z) || arloKeepOut(x, z) || safraKeepOut(x, z) || klrKeepOut(x, z) || gdudKeepOut(x, z) || morKeepOut(x, z) || lekKeepOut(x, z) || etzKeepOut(x, z);

export class World {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(62, 1, .15, 2600); renderer: THREE.WebGLRenderer;
  sun = new THREE.DirectionalLight('#fff1da', 3.4); hemi = new THREE.HemisphereLight('#bcd4ee', '#a39478', 1.15);
  time = { value: 0 }; chunks = new Map<string, Chunk>(); mats: Record<string, THREE.Material> = {}; radius: number;
  private sky!: THREE.Mesh; private grove!: Grove; private furn = new Map<string, THREE.InstancedMesh>(); private last = new THREE.Vector2(1e9, 1e9); private queue: string[] = [];
  private parked: THREE.InstancedMesh[][] = []; private moving: { s: number; d: number; v: number; kind: number; col: number; len: number; pts: number[]; cum: number[]; off: number }[] = []; private mover: THREE.InstancedMesh[][] = []; private busM!: THREE.Mesh[]; private busy: { pts: number[]; cum: number[]; d: number } | null = null;
  private walkers: { x: number; z: number; a: number; v: number; h: number }[] = []; private crowd!: THREE.InstancedMesh; private wires = new THREE.Group(); private kinds = carKinds(); private dirty = true;
  sunDir = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, public city: City, public low: boolean) {
    T.quality.size = low ? .5 : 1; T.quality.aniso = low ? 4 : 12; this.radius = low ? 330 : 520;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const r = this.renderer; r.setPixelRatio(Math.min(devicePixelRatio, low ? 1.5 : 2)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .98; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene.fog = new THREE.Fog('#c8d9e8', 180, 1300);
    this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(low ? 2048 : 4096, low ? 2048 : 4096); const q = low ? 60 : 95; Object.assign(s.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 420 }); s.bias = -.00025; s.normalBias = .045;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.wires); this.camera.rotation.order = 'YXZ';
  }

  *build(): Generator<string> {
    yield 'Mixing asphalt'; this.materials(); yield 'Growing the ficus trees'; this.grove = new Grove(makePlants(this.time), this.low ? 60 : 150, this.low ? 500 : 1400); this.scene.add(this.grove.group);
    yield 'Parking the cars'; this.props(); yield 'Raising the sun'; this.skydome(); this.setHour(12.6); this.landmark();
  }

  protected std(maps: T.Maps | null, o: THREE.MeshStandardMaterialParameters = {}, macro = .16) {
    const m = new THREE.MeshStandardMaterial({ ...(maps ?? {}), vertexColors: true, roughness: maps ? 1 : .8, metalness: maps ? 1 : 0, envMapIntensity: .8, ...o });
    if (macro) m.onBeforeCompile = (s) => {      // slow, large-scale drift in tone: hides texture repeats
      s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = `varying vec3 vW;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float n = vn(vW.xz * .11 + vW.y * .07) * .6 + vn(vW.xz * .43 + vW.y * .3) * .4; diffuseColor.rgb *= 1. + (n - .5) * ${(macro * 2).toFixed(3)}; diffuseColor.rgb *= mix(.8, 1., smoothstep(0., .9, abs(normalize(cross(dFdx(vW), dFdy(vW))).y) > .7 ? 1. : vW.y)); }`);
    };
    return m;
  }
  private materials() {
    const s = (k: string, m: THREE.Material) => { this.mats[k] = m; };
    s('asphalt', this.std(T.asphalt(), { color: '#cac7c1', envMapIntensity: .5 }, .07)); { const pv = T.pavers(); s('pavers', this.std(pv, { color: '#d6cbb8' }, .12)); s('sett', this.std(pv, { color: '#8f8f92' }, .16)); s('brick', this.std(pv, { color: '#b98476', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, .14)); s('redpaint', this.std(null, { color: '#a8483f', roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, .2)); } s('rubble', this.std(T.rubble(), {}, .1)); s('grass', this.std(T.grass(), { color: '#d2cdb0' }, .3)); s('soil', this.std(T.soil(), {}, .3)); s('kerb', this.std(T.kerb(), {}, .08));
    s('stucco', this.std(T.plainStucco())); s('stone', this.std(T.plainStone())); s('yad', this.std(T.yadStone(), { color: '#fff6e6' })); s('roof', this.std(T.flatRoof())); s('tiles', this.std(T.roofTiles())); s('steps', this.std(T.yadStone(), { color: '#fbe3b4' }));
    s('fFlats', this.std(T.facadeFlats())); s('fStone', this.std(T.facadeStone())); s('fMixed', this.std(T.facadeMixed())); s('fRibbon', this.std(T.facadeRibbon())); s('curtain', this.std(T.curtain(), {}, .05)); s('fVilla', this.std(T.facadeVilla())); s('fPublic', this.std(T.facadePublic())); s('shed', this.std(T.facadeShed())); s('shop', this.std(T.shopfront())); s('lobby', this.std(T.lobby()));
    s('hedge', this.std(T.hedgeTex(), {}, .25)); s('metal', this.std(null, { roughness: .45, metalness: .25 }, 0)); s('flags', this.std(null, { roughness: .8, side: THREE.DoubleSide }, 0)); s('shutter', this.std(T.facadeShed(), { roughness: 1, metalness: 0, metalnessMap: null }, 0)); s('awning', this.std(null, { side: THREE.DoubleSide, roughness: .9 }, 0));
    s('railGlass', this.std(null, { transparent: true, opacity: .38, roughness: .06, metalness: .1, depthWrite: false }, 0)); s('brass', this.std(null, { roughness: .42, metalness: .2 }, 0)); s('winDark', this.std(null, { color: '#3d4650', roughness: .12, metalness: .1 }, 0));
    s('paint', this.std(null, { color: '#e9e8e2', roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, .2));
    const g = new THREE.Mesh(new THREE.PlaneGeometry(4800, 4800, 48, 48).rotateX(-Math.PI / 2), (() => { const m = this.std(T.soil(), { vertexColors: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }, .3); for (const t of [m.map, m.normalMap, m.roughnessMap]) t!.repeat.set(800, 800); return m; })()); g.receiveShadow = true; g.position.y = -.05; this.plain = g; this.scene.add(g);
  }
  protected plain!: THREE.Mesh;

  private skydome() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { sun: { value: this.sunDir }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 sun, zen, hor, glow;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fb(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
        void main(){ vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(hor, zen, pow(1.-pow(1.-y, 3.2), .82)); float s = max(dot(v, sun), 0.);
        c += glow * (pow(s, 6.) * .12 + pow(s, 60.) * .3); c = mix(c, vec3(1.), smoothstep(.9996, .9999, s));
        vec2 q = v.xz / (v.y + .22) * 1.5; float w = smoothstep(.56, .9, fb(q * vec2(1., 2.3))) * smoothstep(.02, .3, v.y) * .32; c = mix(c, vec3(1.), w); gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
        }`.replace(' #include', '\n#include') });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); this.sky.frustumCulled = false; this.sky.renderOrder = -1; this.scene.add(this.sky);
  }
  /** Sun over Ra'anana for a clear day in late May, by local clock hour. */
  setHour(h: number) {
    const lat = 32.18 * Math.PI / 180, dec = 21 * Math.PI / 180, H = (h - 12.65) * 15 * Math.PI / 180, up = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
    const E = -Math.cos(dec) * Math.sin(H), N = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H); this.sunDir.set(E, Math.sin(up), -N).normalize(); if (this.sunDir.y < .05) { this.sunDir.y = .05; this.sunDir.normalize(); }
    const t = THREE.MathUtils.smoothstep(this.sunDir.y, .04, .5), mix = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), t), u = (this.sky.material as THREE.ShaderMaterial).uniforms;
    u.zen.value.copy(mix('#4f74a8', '#5a92d4')); u.hor.value.copy(mix('#f1c79a', '#d2e4f4')); u.glow.value.copy(mix('#ffb066', '#fff3da')); this.sun.color.copy(mix('#ffb271', '#fff2de')); this.sun.intensity = 1.7 + 1.9 * t; this.hemi.color.copy(mix('#c3b5bd', '#bcd4ee')); this.hemi.intensity = .95 + .45 * t; (this.scene.fog as THREE.Fog).color.copy(mix('#e6c4a0', '#c4d9ec'));
    // Reflections and ambient colour come from this same sky over warm ground.
    const env = new THREE.Scene(), sk = this.sky.clone(); (sk as THREE.Mesh).scale.setScalar(50); const sm = (this.sky.material as THREE.ShaderMaterial).clone(); sm.uniforms.sun.value = this.sunDir; sm.vertexShader = 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'; (sk as THREE.Mesh).material = sm; env.add(sk);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(49, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8d8474' })); fl.position.y = -2; env.add(fl); const wallsG = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#99917f', side: THREE.BackSide })); wallsG.position.y = 2; env.add(wallsG);
    const pm = new THREE.PMREMGenerator(this.renderer), old = this.scene.environment; this.scene.environment = pm.fromScene(env, .01, .1, 100).texture; old?.dispose(); pm.dispose(); this.dirty = true;
  }

  private props() {
    const vc = this.mats.metal as THREE.MeshStandardMaterial, F = furniture(), max: Record<string, number> = { dud: 1600, hoops: 500, pigeon: 60 };
    for (const [k, g] of Object.entries(F)) { const m = new THREE.InstancedMesh(g, k === 'lampFlag' ? this.mats.flags : vc, max[k] ?? 260); m.count = 0; m.castShadow = k !== 'pigeon'; m.receiveShadow = true; m.frustumCulled = false; this.furn.set(k, m); this.scene.add(m); }
    const paint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, metalness: .12, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 }), glass = new THREE.MeshStandardMaterial({ color: '#12181d', roughness: .05, metalness: .3, envMapIntensity: 1.3 });
    const set = (n: number) => this.kinds.map((c) => [c.paint, c.glass, c.trim].map((g, i) => { const m = new THREE.InstancedMesh(g, [paint, glass, vc][i], n); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m; }));
    this.parked = set(this.low ? 90 : 220); this.mover = set(24); const b = bus(); this.busM = [new THREE.Mesh(b.body, vc), new THREE.Mesh(b.glass, glass)]; for (const m of this.busM) { m.castShadow = true; m.visible = false; this.scene.add(m); }
    this.crowd = new THREE.InstancedMesh(person(), personMat(this.time), 40); this.crowd.castShadow = true; this.crowd.frustumCulled = false; this.crowd.count = 0; this.scene.add(this.crowd);
  }
  protected landmark() {
    const B = new Batches(), D = new Batches(); yad(B, D); const g = new THREE.Group(); for (const S of [B, D]) for (const [k, b] of S.m) { const m = new THREE.Mesh(b.geometry(), this.mats[k]); m.castShadow = m.receiveShadow = true; g.add(m); }
    const put = (m: THREE.Mesh, u: number, y: number, v: number) => { m.position.set(...yadPoint(u, y, v)); m.rotation.y = Math.PI - Math.atan2(.252663, .967554); g.add(m); return m; };
    put(lettering('בית יד לבנים', 1.15, '#34466b', '700 $px "Rubik", Arial'), 32.4, 4.92, 12.2); put(lettering('קופה', .5, '#23272a', '700 $px "Rubik", Arial'), 9.4, 3, .05).rotation.y += 0; put(lettering('147', .62, '#ffffff', '700 $px "Rubik", Arial', '#1f7a55'), 22.6, 3.1, .02);
    const bn = document.createElement('canvas'); bn.width = 160; bn.height = 1000; const c = bn.getContext('2d')!; const gr = c.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, '#c9566b'); gr.addColorStop(.4, '#e7b7c2'); gr.addColorStop(.75, '#8a86b8'); gr.addColorStop(1, '#b52a3a'); c.fillStyle = gr; c.fillRect(0, 0, 160, 1000); c.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 9; i++) c.fillRect(0, 30 + i * 22, 160, 7); c.fillStyle = '#fff'; c.font = '700 40px Rubik, Arial'; c.textAlign = 'center'; c.direction = 'rtl'; ['תרבות', 'רעננה'].forEach((t, i) => c.fillText(t, 80, 620 + i * 54));
    const t = new THREE.CanvasTexture(bn); t.colorSpace = THREE.SRGBColorSpace; put(new THREE.Mesh(new THREE.PlaneGeometry(1.15, 6), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })), 38.6, 3.4, 10.58);
    this.scene.add(g);
  }

  /** Places modelled by hand. Each is built the first time the walker comes near, and drawn only while they are. */
  protected places: { x: number; z: number; r: number; make: () => LaneOut; out?: LaneOut; g?: THREE.Group }[] = [{ x: -735, z: 360, r: 460, make: lanes }, { x: -300, z: 595, r: 430, make: herzl }, { x: -110, z: 105, r: 680, make: harSinai }, { x: -135, z: 25, r: 680, make: shivtei }, { x: -180, z: -894, r: 680, make: birkat }, { x: -95, z: -1420, r: 680, make: mohar }, { x: 165, z: 445, r: 680, make: mizrachi }, { x: 440, z: 220, r: 680, make: yafe }, { x: 765, z: 545, r: 680, make: arlo }, { x: -2050, z: -845, r: 680, make: safra }, { x: -465, z: 75, r: 680, make: klr }, { x: -450, z: -100, r: 720, make: gdud }, { x: -365, z: 125, r: 680, make: moriah }, { x: -120, z: 305, r: 680, make: lechu }, { x: -1095, z: -135, r: 680, make: etzion }, { x: -430, z: 290, r: 720, make: walks }];
  /** What the hand-modelled places near here add to the plants, cars and furniture. */
  private hand(x: number, z: number) {
    return this.places.flatMap((p) => { const near = Math.hypot(x - p.x, z - p.z) < p.r; if (near && !p.out) this.raise(p); if (p.g) p.g.visible = near; return near ? [p.out!] : []; });
  }
  protected raise(p: World['places'][number]) {
    const L = p.out = p.make(), g = p.g = new THREE.Group(); for (const [S, cast] of [[L.B, false], [L.D, true]] as [Batches, boolean][]) for (const [k, b] of S.m) { if (!b.ix.length) continue; const m = new THREE.Mesh(b.geometry(), this.mats[k]); m.castShadow = cast && k !== 'paint'; m.receiveShadow = true; g.add(m); } if (L.signs.length) g.add(...L.signs);
    const f = this.furn.get('pylon')!; for (const [x, z, a] of L.poles ?? []) { const m = new THREE.Mesh(f.geometry, f.material); m.position.set(x, .15, z); m.rotation.y = a; m.castShadow = true; g.add(m); } this.scene.add(g); L.B = new Batches(); L.D = new Batches();
  }

  // What a town on a hill does differently (src/lib/zikhron-street/hill.ts). Ra'anana is flat.
  protected level(_x: number, _z: number) { return 0; }
  protected tilt(_o: THREE.Object3D) {}
  protected erect(B: Batches, D: Batches, b: Bld, signs: Sign[], heat: Heater[]) { building(B, D, b, signs, heat, this.roadDist); }

  roadDist = (x: number, z: number) => { let best = 60; for (const s of this.nearStreets) { const p = s[5]; for (let i = 0; i + 3 < p.length; i += 2) best = Math.min(best, segDist(x, z, p[i] / 10, p[i + 1] / 10, p[i + 2] / 10, p[i + 3] / 10)); } return best; };
  private nearStreets: Street[] = [];
  nearestStreet(x: number, z: number): { s: Street; d: number; px: number; pz: number; a: number } | null {
    let b: any = null; for (const s of this.city.streets) { const p = s[5]; for (let i = 0; i + 3 < p.length; i += 2) { const x0 = p[i] / 10, z0 = p[i + 1] / 10, dx = p[i + 2] / 10 - x0, dz = p[i + 3] / 10 - z0, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l)), px = x0 + dx * t, pz = z0 + dz * t, d = Math.hypot(px - x, pz - z); if (!b || d < b.d) b = { s, d, px, pz, a: Math.atan2(dz, dx) }; } } return b;
  }

  protected make(key: string) {
    const c = this.city.chunks[key], [i, j] = key.split(',').map(Number), S = this.city.chunk, B = new Batches(), D = new Batches(), plants: Plant[] = [], puts: Put[] = [], cars: Parked[] = [], signs: Sign[] = [], heat: Heater[] = [];
    const cx = (i + .5) * S, cz = (j + .5) * S; this.nearStreets = this.city.streets.filter((s) => { for (let k = 0; k < s[5].length; k += 2) if (Math.abs(s[5][k] / 10 - cx) < 190 && Math.abs(s[5][k + 1] / 10 - cz) < 190) return true; return false; });
    const solids = (c.b ?? []).filter((b: Bld) => b.t !== 7 && !b.m && !birkatGone(b.p[0]) && !moharGone(b.p[0]) && !mizGone(b.p[0]) && !yafeGone(b.p[0]) && !arloGone(b.p[0]) && !safraGone(b.p[0]) && !klrGone(b.p[0]) && !gdudGone(b.p[0]) && !morGone(b.p[0]) && !lekGone(b.p[0]) && !etzGone(b.p[0])).map((b: Bld) => b.p[0]), walks: number[][][] = [...(c.w ?? []), ...(c.d ?? [])], hit = (x: number, z: number, m = 0) => solids.some((r: number[]) => inside(r, x, z) || (m > 0 && [[m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => inside(r, x + a, z + b)))), onRoad = (x: number, z: number) => (c.a ?? []).some((p: number[][]) => inPoly(p, x, z));
    ground(B, D, c, (x, z) => hit(x, z) || kept(x, z) || laneCorner(x, z), i > -5 && i < 0 && j > -1 && j < 3); markings(D.get('paint'), { ...c, m: (c.m ?? []).filter(([, l]: [number, number[]]) => !unlined((l[0] + l[2]) / 20, (l[1] + l[3]) / 20)) });
    for (const b of c.b ?? []) if (!harGone(b.p[0]) && !birkatGone(b.p[0]) && !moharGone(b.p[0]) && !mizGone(b.p[0]) && !yafeGone(b.p[0]) && !arloGone(b.p[0]) && !safraGone(b.p[0]) && !klrGone(b.p[0]) && !gdudGone(b.p[0]) && !morGone(b.p[0]) && !lekGone(b.p[0]) && !etzGone(b.p[0])) this.erect(B, D, b, signs, heat);
    for (const h of heat) puts.push({ k: 'dud', x: h.x, y: h.y, z: h.z, a: h.a });
    const pl = (k: Species, x: number, z: number, s: number, y = .1) => plants.push({ k, x, y, z, s, r: hash(x, z, 9) });

    // Medians: a clipped hedge down the middle, date palms through it, twin lamps with flags between them.
    for (const [kind, p] of c.i ?? []) {
      const r = p[0]; let mx = 0, mz = 0; for (let k = 0; k < r.length; k += 2) { mx += r[k]; mz += r[k + 1]; } mx /= r.length * 5; mz /= r.length * 5;
      if (kind === 2 && Math.hypot(mx + 709.5, mz - 376.4) < 6) { hedgeRing(D, mx, mz, 6.6, .42); hedgeRing(D, mx, mz, 4.4, .5); pl('queen', mx, mz, 1.12, .2); for (let k = 0; k < 9; k++) pl('reed', mx + Math.cos(k * .7) * 2.6, mz + Math.sin(k * .7) * 2.6, .7, .2); continue; }
      if (kind === 2) { const h = D.get('stone'); h.col = [.95, .9, .8]; const q = new THREE.CylinderGeometry(1.7, 1.8, .55, 20); h.add(q, new THREE.Matrix4().makeTranslation(mx, .4, mz)); hedgeRing(D, mx, mz); pl('date', mx, mz, .9, .5); for (let k = 0; k < 5; k++) pl('citrus', mx + Math.cos(k * 1.257) * 3.4, mz + Math.sin(k * 1.257) * 3.4, .5); continue; }
      if (kind !== 1) { puts.push({ k: 'keep', x: mx, y: .19, z: mz, a: hash(mx, mz) * 6 }); continue; }
      for (const st of this.nearStreets) { if (!st[1]) continue; const q = st[5]; let run = 0; for (let k = 0; k + 3 < q.length; k += 2) { const x0 = q[k] / 10, z0 = q[k + 1] / 10, dx = q[k + 2] / 10 - x0, dz = q[k + 3] / 10 - z0, L = Math.hypot(dx, dz), ax = dx / L, az = dz / L;
        for (let s = 0; s < L; s += 2) { run += 2; // Israel drives on the right, so the median is on a one-way carriageway's left.
          const X = x0 + ax * s, Z = z0 + az * s, lx = az, lz = -ax; let a = 0, b = 0; for (let e = 2; e < 14; e += .5) { const ins = inPoly(p, X + lx * e, Z + lz * e); if (ins && !a) a = e; if (ins) b = e; if (a && !ins) break; } if (!a || b - a < 1.6) continue;
          const m = (a + b) / 2, hx = X + lx * m, hz = Z + lz * m; if (this.claimed(hx, hz, st)) continue; const W = b - a;
          if (flowerMedian(hx, hz)) { median(D, pl, (k2) => puts.push({ k: k2, x: hx, y: .19, z: hz, a: Math.atan2(-lz, lx) }), hx, hz, ax, az, W, run); continue; }
          if (W > 2.2) { hedge(D.get('hedge'), hx + lx * (W * .22), .19, hz + lz * (W * .22), ax, az, 2.05, .95, Math.min(1.5, W * .34)); }
          const step = run % 24; if (step === 6 || step === 16) pl(st[0] === 2 || W > 3 ? 'date' : 'jacaranda', hx - lx * W * .12, hz - lz * W * .12, .86 + hash(hx, hz) * .3, .15); if (run % 48 === 24) puts.push({ k: 'lampFlag', x: hx, y: .19, z: hz, a: Math.atan2(-lz, lx) });
        } } }
    }
    // Trees somebody has mapped. On the square they are the big ficus and the yellow-flowering tipuanas.
    for (const [x, z] of c.tree ?? []) if (!hit(x / 10, z / 10, .8)) pl(hash(x, z) < .62 ? 'ficus' : 'tipuana', x / 10, z / 10, .95 + hash(z, x) * .3);
    for (const [x, z] of c.bench ?? []) puts.push({ k: 'bench', x: x / 10, y: .17, z: z / 10, a: Math.round(hash(x, z) * 4) * 1.57 + .26 });
    // Pavements: street trees, lamps, bins, and cars at the kerb.
    for (const [cls, one, w, l, he] of c.r ?? []) { if (cls === 3 || /^כיכר/.test(he)) continue; const H = w / 20; let run = 0;
      for (let k = 0; k + 3 < l.length; k += 2) { const x0 = l[k] / 10, z0 = l[k + 1] / 10, dx = l[k + 2] / 10 - x0, dz = l[k + 3] / 10 - z0, L = Math.hypot(dx, dz), ax = dx / L, az = dz / L; for (let s = run ? 0 : 3; s < L; s += 1) { run += 1; const X = x0 + ax * s, Z = z0 + az * s;
        for (const side of [1, -1]) { const nx = -az * side, nz = ax * side, h = hash(Math.round(X), Math.round(Z), side), n = run + (side > 0 ? 0 : 5); if (kept(X + nx * H, Z + nz * H)) continue;
          if (n % 34 === 17 && side > 0 && walks.some((p) => inPoly(p, X + nx * (H + .6), Z + nz * (H + .6)))) puts.push({ k: 'lamp', x: X + nx * (H + .55), y: .17, z: Z + nz * (H + .55), a: Math.atan2(-nx, -nz) });
          if (n % 60 === 31 && walks.some((p) => inPoly(p, X + nx * (H + 1), Z + nz * (H + 1)))) puts.push({ k: cls ? 'bin' : 'wheelie', x: X + nx * (H + .9), y: .17, z: Z + nz * (H + .9), a: Math.atan2(-az, ax) });
          if (cls < 2 && w >= 60 && n % 6 === 0 && h < .52 && (!one || side > 0 || h < .25)) { const px = X + nx * (H - 1.02), pz = Z + nz * (H - 1.02); if (onRoad(px + nx * .7, pz + nz * .7) && onRoad(px + ax * 2.6, pz + az * 2.6) && onRoad(px - ax * 2.6, pz - az * 2.6) && !onRoad(X + nx * (H + 1.1), Z + nz * (H + 1.1)) && !(c.crossing ?? []).some((q: number[]) => Math.hypot(q[0] / 10 - px, q[1] / 10 - pz) < 6)) { const v = hash(px, pz, 3); cars.push({ x: px, z: pz, a: Math.atan2(-az * side, ax * side) , kind: v < .46 ? 0 : v < .72 ? 1 : v < .94 ? 2 : 3, col: Math.floor(hash(pz, px, 4) * CARCOL.length) }); } }
        } } } }
    // Every other tree stands where the aerial photograph shows a crown: x, z, crown radius, and 1 if it is a street tree.
    for (const [x, z, r, street] of c.v ?? []) { const X = x / 10, Z = z / 10; if (kept(X, Z) || laneCorner(X, Z) || Math.hypot(X + 709.5, Z - 376.4) < 9) continue; const R = r / 10, h = hash(x, z, 6), n = street ? this.nearestStreet(X, Z) : null;
      if (n && R > 2) { const sp = n.s[4] === 'Moshe Dayan' && Z > 440 ? 'ficus' : h < .2 ? (['ficus', 'tipuana', 'jacaranda', 'date'] as Species[])[Math.floor(h * 20)] : streetTree(n.s[4]); pl(sp, X, Z, Math.max(.62, Math.min(1.25, R * 1.22 / (sp === 'ficus' ? 4.2 : sp === 'date' ? 3.6 : 4.8)))); }
      else if (R < 1.9) pl('citrus', X, Z, Math.min(1.5, R / 1.35), 0); else if (R < 2.7 && h < .3) pl(h < .1 ? 'cypress' : h < .15 ? 'pine' : 'date', X, Z, .72 + h, 0);
      else { const sp: Species = h < .42 ? 'ficus' : h < .66 ? 'tipuana' : h < .8 ? 'jacaranda' : h < .84 ? 'wash' : h < .87 ? 'cypress' : h < .9 ? 'pine' : R < 2.4 ? 'citrus' : 'ficus'; pl(sp, X, Z, sp === 'citrus' ? Math.min(1.5, R / 1.5) : sp === 'wash' || sp === 'cypress' || sp === 'pine' ? .7 + h * .4 : R * 1.15 / 4.6, 0); } }
    // Junction furniture, from the mapped signals and stops.
    for (const [x, z, a, w, one] of c.traffic_signals ?? []) { const A = a / 1000, ax = Math.cos(A), az = Math.sin(A), H = w / 20 + .55, X = x / 10 - ax * 8, Z = z / 10 - az * 8; puts.push({ k: 'signal', x: X - az * H, y: .17, z: Z + ax * H, a: Math.atan2(-ax, -az) }); if (!one) puts.push({ k: 'signal', x: x / 10 + ax * 8 + az * H, y: .17, z: z / 10 + az * 8 - ax * H, a: Math.atan2(ax, az) }); for (let k = 0; k < 4; k++) puts.push({ k: 'hoops', x: X - ax * (3 + k * 2.03) - az * (H + .1), y: .17, z: Z - az * (3 + k * 2.03) + ax * (H + .1), a: -A }); }
    for (const [x, z, a, w] of c.bus_stop ?? []) { const A = a / 1000, ax = Math.cos(A), az = Math.sin(A), n = this.nearestStreet(x / 10, z / 10); if (!n) continue; let ox = x / 10 - n.px, oz = z / 10 - n.pz; const q = Math.hypot(ox, oz) || 1; ox /= q; oz /= q; const d = w / 20, X = n.px + ox * (d + 2.6), Z = n.pz + oz * (d + 2.6); if (!hit(X, Z, 1.4)) puts.push({ k: 'shelter', x: X, y: .17, z: Z, a: Math.atan2(-ox, -oz) }); puts.push({ k: 'stop', x: n.px + ox * (d + .5) + ax * 3.4, y: .17, z: n.pz + oz * (d + .5) + az * 3.4, a: Math.atan2(-ox, -oz) }); }
    if (i === 0 && j === 1) { for (const [x, z] of [[92, 306], [96, 311], [88, 312], [97, 304]]) puts.push({ k: 'parasol', x, y: .17, z, a: x }); for (let k = 0; k < 34; k++) puts.push({ k: 'pigeon', x: 62 + hash(k, 1) * 32, y: .17, z: 298 + hash(k, 2) * 26, a: hash(k, 3) * 6.3 }); for (const [u, v] of [[8, -6], [52, 1], [44, -18], [2, -22]]) { const p = yadPoint(u, 0, v); puts.push({ k: 'lampPlaza', x: p[0], y: .17, z: p[2], a: 0 }); } for (const [a, b, c2, d, y] of [[15.4, 26.2, -5, -2.4, .7], [42.2, 53, 7, 8, .75]]) for (let u = a; u < b; u += .55) for (let v = c2; v < d; v += .6) { const p = yadPoint(u + hash(u, v) * .3, 0, v + hash(v, u) * .3); pl('reed', p[0], p[2], .8 + hash(u + v, v) * .45, y); } for (const [u, v] of [[52, -7], [57, -10]]) { const p = yadPoint(u, 0, v); pl('wash', p[0], p[2], .95); } for (const [u, v] of [[-3, -14], [-3, -22], [56, 2], [58, 12]]) { const p = yadPoint(u, 0, v); pl('tipuana', p[0], p[2], 1); } }

    const mk = (S2: Batches, shadow: boolean) => { const g = new THREE.Group(); for (const [k, b] of S2.m) { if (!b.ix.length) continue; const m = new THREE.Mesh(b.geometry(), this.mats[k]); m.receiveShadow = true; m.castShadow = shadow && !['asphalt', 'pavers', 'sett', 'grass', 'kerb', 'paint', 'railGlass'].includes(k); m.matrixAutoUpdate = false; g.add(m); } return g; };
    const group = mk(B, true), detail = mk(D, true); if (signs.length) detail.add(this.signage(signs)); this.scene.add(group, detail); this.chunks.set(key, { i, j, group, detail, plants, puts, cars, solids });
  }
  private claims = new Map<string, Street>();
  /** Two carriageways share one median; the first to reach a spot plants it. */
  private claimed(x: number, z: number, s: Street) { const k = `${Math.round(x / 2.4)},${Math.round(z / 2.4)}`; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const o = this.claims.get(`${Math.round(x / 2.4) + a},${Math.round(z / 2.4) + b}`); if (o && o !== s) return true; } this.claims.set(k, s); return false; }
  private square = (x: number, z: number) => x > 20 && x < 115 && z > 272 && z < 372 && inPoly([[230, 2680, 1000, 2890, 1120, 3120, 960, 3720, 160, 3120]], x, z);

  private signage(list: Sign[]) {
    const cols = 4, rows = Math.ceil(list.length / cols), W = 512, H = 96, c = document.createElement('canvas'); c.width = cols * W; c.height = Math.max(1, rows) * H; const g = c.getContext('2d')!, pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = [];
    const pal: Record<string, [string, string][]> = { shop: [['#f7f5ef', '#1d2a44'], ['#1f2d4d', '#ffffff'], ['#b3261e', '#ffffff'], ['#f3f0e8', '#b3261e'], ['#22463a', '#f4ecd6'], ['#171819', '#f0d38a'], ['#f2c230', '#1b1b1b'], ['#2a6db3', '#ffffff']] };
    list.forEach((s, i) => { const x = (i % cols) * W, y = Math.floor(i / cols) * H, plate = s.kind === 'plate', [bg, fg] = plate ? ['#1f7a55', '#ffffff'] : s.kind === 'name' ? ['#e9e2d2', '#33302a'] : pal.shop[Math.floor(hash(s.x, s.z) * 8)], ar = plate ? 1 : s.w / s.h; const pw = Math.min(W, H * ar);
      g.fillStyle = bg; g.fillRect(x, y, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[֐-׿]/.test(s.text) ? 'rtl' : 'ltr'; let f = plate ? 58 : 66; do { g.font = `${s.kind === 'name' ? 500 : 700} ${f}px Rubik, Arial`; f -= 3; } while (g.measureText(s.text).width > pw * .88 && f > 18); g.fillText(s.text, x + pw / 2, y + H / 2 + 4); if (plate) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, pw - 10, H - 10); }
      const rx = -s.ax, rz = -s.az, n = pos.length / 3, u0 = x / c.width, u1 = (x + pw) / c.width, v1 = 1 - y / c.height, v0 = 1 - (y + H) / c.height; for (const [a, b, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { pos.push(s.x + rx * a * s.w / 2, s.y + b * s.h / 2, s.z + rz * a * s.w / 2); nor.push(s.az, 0, -s.ax); uv.push(u, v); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix);
    const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12 })); m.userData.own = true; return m;
  }

  // ---------------------------------------------------------------- streaming
  private want(x: number, z: number) { const S = this.city.chunk, R = this.radius, o: [number, string][] = []; for (let i = Math.floor((x - R) / S); i <= Math.floor((x + R) / S); i++) for (let j = Math.floor((z - R) / S); j <= Math.floor((z + R) / S); j++) { const d = Math.hypot(Math.max(i * S - x, 0, x - (i + 1) * S), Math.max(j * S - z, 0, z - (j + 1) * S)), k = `${i},${j}`; if (d < R && this.city.chunks[k]) o.push([d, k]); } return o.sort((a, b) => a[0] - b[0]).map((q) => q[1]); }
  /** Build chunks nearest first. Returns how many are still waiting. */
  stream(budget: number) {
    const { x, z } = this.camera.position, want = this.want(x, z); this.queue = want.filter((k) => !this.chunks.has(k)); const t = performance.now();
    while (this.queue.length && performance.now() - t < budget) { this.make(this.queue.shift()!); this.dirty = true; }
    const S = this.city.chunk; for (const [k, c] of this.chunks) { const d = Math.hypot((c.i + .5) * S - x, (c.j + .5) * S - z); c.detail.visible = d < (this.low ? 260 : 380); if (d > this.radius + 330) { for (const g of [c.group, c.detail]) { this.scene.remove(g); g.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); if (m.userData.own) { (m.material as THREE.MeshStandardMaterial).map?.dispose(); (m.material as THREE.Material).dispose(); } } }); } this.chunks.delete(k); this.claims.clear(); } }
    return this.queue.length;
  }
  private refill() {
    const { x, z } = this.camera.position, all = [...this.chunks.values()], L = this.hand(x, z); this.grove.fill([...all.flatMap((c) => c.plants), ...L.flatMap((p) => p.plants)], x, z, this.low ? 45 : 85, this.low ? 260 : 480);
    const o = new THREE.Object3D(), puts = [...all.flatMap((c) => c.puts), ...L.flatMap((p) => p.puts)]; for (const [k, m] of this.furn) { const lim = k === 'dud' ? 420 : k === 'pigeon' ? 90 : 240; let n = 0; const list = puts.filter((p) => p.k === k && Math.hypot(p.x - x, p.z - z) < lim); if (list.length > m.instanceMatrix.count) list.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); for (const p of list) { if (n >= m.instanceMatrix.count) break; o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.a, 0); o.scale.setScalar(p.s ?? 1); o.updateMatrix(); m.setMatrixAt(n++, o.matrix); } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
    const cars = [...all.flatMap((c) => c.cars), ...L.flatMap((p) => p.cars)].filter((p) => Math.hypot(p.x - x, p.z - z) < 260).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); this.setCars(this.parked, cars.map((p) => ({ ...p, y: p.y ?? .03 })));
    this.strings(); this.spawn();
  }
  private setCars(sets: THREE.InstancedMesh[][], list: (Parked & { y: number })[]) { const o = new THREE.Object3D(), c = new THREE.Color(), n = this.kinds.map(() => 0); for (const p of list) { const s = sets[p.kind]; if (n[p.kind] >= s[0].instanceMatrix.count) continue; o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.a, 0); this.tilt(o); o.updateMatrix(); for (const m of s) m.setMatrixAt(n[p.kind], o.matrix); s[0].setColorAt(n[p.kind], c.set(p.kind >= 3 ? '#f3f3f1' : CARCOL[p.col])); n[p.kind]++; } sets.forEach((s, k) => s.forEach((m, q) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; if (!q && m.instanceColor) m.instanceColor.needsUpdate = true; })); }

  /** Along Ahuza: lattice power poles and their cables on the south side, strings of bulbs across the road. */
  private wired = ''; private strings() {
    const { x, z } = this.camera.position, key = `${Math.round(x / 60)},${Math.round(z / 60)}`; if (key === this.wired) return; this.wired = key; this.wires.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.wires.clear();
    const pos: number[] = [], bulbs: THREE.Vector3[] = [], poles: { x: number; z: number; a: number }[] = [], cable = (a: THREE.Vector3, b: THREE.Vector3, sag: number, lit: boolean) => { let p = a; const n = 14; for (let i = 1; i <= n; i++) { const t = i / n, q = a.clone().lerp(b, t); q.y -= Math.sin(t * Math.PI) * sag; pos.push(p.x, p.y, p.z, q.x, q.y, q.z); if (lit && i < n) bulbs.push(q.clone()); p = q; } };
    for (const s of this.city.streets) { if (s[4] !== 'Ahuza') continue; const p = s[5], east = p[p.length - 2] > p[0]; if (!east) continue; let prev: { x: number; z: number; ax: number; az: number } | null = null, run = 0; for (let i = 0; i + 3 < p.length; i += 2) { const x0 = p[i] / 10, z0 = p[i + 1] / 10, dx = p[i + 2] / 10 - x0, dz = p[i + 3] / 10 - z0, L = Math.hypot(dx, dz), ax = dx / L, az = dz / L; for (let q = 0; q < L; q += 1) { run++; const X = x0 + ax * q, Z = z0 + az * q; if (Math.hypot(X - x, Z - z) > 330) { prev = null; continue; }
      if (run % 42 === 20) { const c = { x: X - az * 4.35, z: Z + ax * 4.35, ax, az }; poles.push({ x: c.x, z: c.z, a: Math.atan2(-az, ax) }); if (prev) for (const y of [9.4, 10.5, 11.5]) for (const o of y > 10 && y < 11 ? [-1.1, 1.1] : [-1.1, 0, 1.1]) cable(new THREE.Vector3(prev.x - prev.az * o, y, prev.z + prev.ax * o), new THREE.Vector3(c.x - az * o, y, c.z + ax * o), .7, false); prev = c; }
      if (run % 30 === 9) cable(new THREE.Vector3(X - az * 5, 7.4, Z + ax * 5), new THREE.Vector3(X + az * 19 + ax * 9, 7.4, Z - ax * 19 + az * 9), 1.1, true); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.wires.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2a2d30', transparent: true, opacity: .75 })));
    const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 6, 5), new THREE.MeshStandardMaterial({ color: '#fff4d2', emissive: '#ffe2a0', emissiveIntensity: .5 }), Math.max(1, bulbs.length)), M = new THREE.Matrix4(); bulbs.forEach((b, i) => bm.setMatrixAt(i, M.makeTranslation(b.x, b.y - .06, b.z))); bm.count = bulbs.length; bm.frustumCulled = false; this.wires.add(bm);
    const py = this.furn.get('pylon')!, o = new THREE.Object3D(); poles.slice(0, 250).forEach((p, i) => { o.position.set(p.x, .1, p.z); o.rotation.y = p.a; o.updateMatrix(); py.setMatrixAt(i, o.matrix); }); this.pylons = poles.length; this.pylonMatrix = py.instanceMatrix.array.slice(0, poles.length * 16) as Float32Array;
  }
  private pylons = 0; private pylonMatrix = new Float32Array();

  // ---------------------------------------------------------------- life
  private route(s: Street) { const pts = s[5], cum = [0]; for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]) / 10); return { pts, cum }; }
  private at(pts: number[], cum: number[], d: number) { let i = 0; while (i < cum.length - 2 && cum[i + 1] < d) i++; const t = (d - cum[i]) / (cum[i + 1] - cum[i] || 1), x0 = pts[i * 2] / 10, z0 = pts[i * 2 + 1] / 10, x1 = pts[i * 2 + 2] / 10, z1 = pts[i * 2 + 3] / 10, l = Math.hypot(x1 - x0, z1 - z0) || 1; return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, ax: (x1 - x0) / l, az: (z1 - z0) / l }; }
  private spawn() {
    const { x, z } = this.camera.position, ok = this.city.streets.filter((s) => s[0] > 0 && s[1] && s[5].length > 3 && s[5].some((_, i) => i % 2 === 0 && Math.hypot(s[5][i] / 10 - x, s[5][i + 1] / 10 - z) < 200)); this.moving = this.moving.filter((m) => { const p = this.at(m.pts, m.cum, m.d); return Math.hypot(p.x - x, p.z - z) < 320; }); if (!ok.length) return;
    for (let t = 0; t < 260 && this.moving.length < (this.low ? 16 : 34); t++) { const main = ok.filter((q) => q[0] === 2), s = main.length && t % 4 ? main[Math.floor(Math.random() * main.length)] : ok[Math.floor(Math.random() * ok.length)], r = this.route(s), len = r.cum[r.cum.length - 1]; if (len < 40) continue; const d = Math.random() * len, p = this.at(r.pts, r.cum, d), dist = Math.hypot(p.x - x, p.z - z), off = s[2] > 60 ? (Math.random() < .5 ? 1.65 : -1.65) : 0; if (dist < 22 || dist > 240 || this.moving.some((m) => m.pts === r.pts && m.off === off && Math.abs(m.d - d) < 13)) continue; const v = Math.random(); this.moving.push({ s: 0, d, v: 7 + Math.random() * 4, kind: v < .44 ? 0 : v < .66 ? 1 : v < .86 ? 2 : v < .93 ? 3 : 4, col: Math.floor(Math.random() * CARCOL.length), len, off, ...r }); }
    if (!this.busy) { const s = this.city.streets.find((q) => q[4] === 'Ahuza' && q[5].some((_, i) => i % 2 === 0 && Math.hypot(q[5][i] / 10 - x, q[5][i + 1] / 10 - z) < 160)); if (s) { const r = this.route(s); let best = 0, bd = 1e9; r.cum.forEach((c, i) => { const d = Math.hypot(r.pts[i * 2] / 10 - x, r.pts[i * 2 + 1] / 10 - z); if (d < bd) { bd = d; best = c; } }); this.busy = { ...r, d: Math.max(0, best - 120) }; } }
    this.walkers = this.walkers.filter((w) => Math.hypot(w.x - x, w.z - z) < 90); const walks = [...this.chunks.values()].filter((c) => Math.abs((c.i + .5) * 200 - x) < 200 && Math.abs((c.j + .5) * 200 - z) < 200).flatMap((c) => [...(this.city.chunks[`${c.i},${c.j}`].w ?? []), ...(this.city.chunks[`${c.i},${c.j}`].d ?? [])]); for (let t = 0; t < 160 && this.walkers.length < (this.low ? 10 : 26); t++) { const a = Math.random() * 6.28, d = 8 + Math.random() * 70, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!walks.some((p: number[][]) => inPoly(p, X, Z)) || this.blocked(X, Z)) continue; const s = this.nearestStreet(X, Z)!; this.walkers.push({ x: X, z: Z, a: s.a + (Math.random() < .5 ? Math.PI : 0), v: 1 + Math.random() * .5, h: .9 + Math.random() * .16 }); }
    const c = new THREE.Color(); this.walkers.forEach((w, i) => this.crowd.setColorAt(i, c.set(['#e8e4da', '#ffffff', '#9fb4c9', '#c9a27e', '#7f8f78', '#c4746a', '#5c6a86', '#e6cf8d'][i % 8]))); if (this.crowd.instanceColor) this.crowd.instanceColor.needsUpdate = true;
  }
  blocked(x: number, z: number) { if (laneBlocked(x, z) || herzlBlocked(x, z) || harBlocked(x, z) || shivteiBlocked(x, z) || walksBlocked(x, z) || birkatBlocked(x, z) || moharBlocked(x, z) || mizBlocked(x, z) || yafeBlocked(x, z) || arloBlocked(x, z) || safraBlocked(x, z) || klrBlocked(x, z) || gdudBlocked(x, z) || morBlocked(x, z) || lekBlocked(x, z) || etzBlocked(x, z)) return true; for (const c of this.chunks.values()) { if (Math.abs((c.i + .5) * 200 - x) > 170 || Math.abs((c.j + .5) * 200 - z) > 170) continue; for (const r of c.solids) if (inside(r, x, z)) return true; } const u = (x - 29.16) * .967554 + (z - 315.937) * .252663, v = -(x - 29.16) * .252663 + (z - 315.937) * .967554; return (u > -.7 && u < 26.4 && v > -.2 && v < 44.2) || (u > 26 && u < 54.2 && v > 15.4 && v < 44) || (u > 37.4 && u < 54.2 && v > 10.5 && v < 36.2); }
  /** Ground height under the viewer, so the steps of Yad LaBanim can be climbed. */
  floor(x: number, z: number) { const u = (x - 29.16) * .967554 + (z - 315.937) * .252663, v = -(x - 29.16) * .252663 + (z - 315.937) * .967554; if (u > 27.6 && u < 41.2 && v > 1.4) return v < 5 ? .17 + (v - 1.4) / 3.6 * 1.15 : v < 11 ? 1.32 : v < 12.8 ? 1.32 + (v - 11) / 1.8 * .78 : 2.1; for (const c of this.chunks.values()) if (Math.floor(x / 200) === c.i && Math.floor(z / 200) === c.j) { const d = this.city.chunks[`${c.i},${c.j}`]; if ((d.a ?? []).some((p: number[][]) => inPoly(p, x, z))) return .03; } return .17; }

  update(dt: number, still = false) {
    this.time.value += dt; const p = this.camera.position; if (Math.hypot(p.x - this.last.x, p.z - this.last.y) > 16 || this.dirty) { this.last.set(p.x, p.z); this.dirty = false; this.refill(); const py = this.furn.get('pylon')!; (py.instanceMatrix.array as Float32Array).set(this.pylonMatrix); py.count = Math.min(250, this.pylons); py.visible = py.count > 0; py.instanceMatrix.needsUpdate = true; }
    if (!still) { for (const m of this.moving) { const ahead = this.moving.some((o) => o !== m && o.pts === m.pts && o.off === m.off && o.d > m.d && o.d - m.d < 9); m.s += ((ahead ? 0 : m.v) - m.s) * Math.min(1, dt * 1.6); m.d += m.s * dt; } this.moving = this.moving.filter((m) => m.d < m.len - .5); if (this.busy) { this.busy.d += 7 * dt; if (this.busy.d > this.busy.cum[this.busy.cum.length - 1] - 8) this.busy = null; } for (const w of this.walkers) { const nx = w.x + Math.cos(w.a) * w.v * dt, nz = w.z + Math.sin(w.a) * w.v * dt; if (this.blocked(nx + Math.cos(w.a), nz + Math.sin(w.a)) || this.floor(nx + Math.cos(w.a) * 1.2, nz + Math.sin(w.a) * 1.2) < .1) w.a += 1.7; else { w.x = nx; w.z = nz; } } }
    const clear = (d: number, r: { pts: number[]; cum: number[] }, m: number) => { const q = this.at(r.pts, r.cum, d); return Math.hypot(q.x - p.x, q.z - p.z) > m; };   // nothing drives through the viewer
    this.setCars(this.mover, this.moving.filter((m) => clear(m.d, m, 7)).map((m) => { const q = this.at(m.pts, m.cum, m.d); return { x: q.x - q.az * m.off, z: q.z + q.ax * m.off, a: Math.atan2(-q.az, q.ax), y: .03, kind: m.kind, col: m.col }; }));
    for (const m of this.busM) m.visible = !!this.busy && clear(this.busy.d, this.busy, 13); if (this.busy) { const q = this.at(this.busy.pts, this.busy.cum, this.busy.d); for (const m of this.busM) { m.position.set(q.x - q.az * 1.5, .03, q.z + q.ax * 1.5); m.rotation.y = Math.atan2(-q.az, q.ax); } }
    this.plain.position.x = Math.round(p.x / 6) * 6; this.plain.position.z = Math.round(p.z / 6) * 6; const o = new THREE.Object3D(); this.walkers.forEach((w, i) => { o.position.set(w.x, this.floor(w.x, w.z), w.z); o.rotation.y = -w.a; o.scale.setScalar(w.h); o.updateMatrix(); this.crowd.setMatrixAt(i, o.matrix); }); this.crowd.count = this.walkers.length; this.crowd.instanceMatrix.needsUpdate = true;
    // The shadow box follows the viewer, pushed ahead, snapped to whole texels so edges do not swim.
    const f = new THREE.Vector3(); this.camera.getWorldDirection(f); const R = this.sun.shadow.camera.right, tx = 2 * R / this.sun.shadow.mapSize.x, cx = p.x + f.x * R * .55, cz = p.z + f.z * R * .55; const c = new THREE.Vector3(Math.round(cx / tx) * tx, Math.round(this.level(cx, cz) / tx) * tx, Math.round(cz / tx) * tx); this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(this.sunDir, 200); this.sun.target.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }
  resize(w: number, h: number) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
}
/** One species per street, as streets are planted. Named ones are taken from photographs. */
const streetTree = (en: string): Species => { const known: Record<string, Species> = { Ahuza: 'ficus', 'Moshe Dayan': 'jacaranda' }; if (known[en]) return known[en]; const h = hash(en.length * 3.7, (en.charCodeAt(0) || 5) * .77 + (en.charCodeAt(2) || 3)); return h < .34 ? 'jacaranda' : h < .66 ? 'tipuana' : 'ficus'; };
function hedgeRing(D: Batches, x: number, z: number, R = 2.6, h = .5) { const n = Math.round(R * 5.4); for (let k = 0; k < n; k++) { const a = k / n * 6.283; hedge(D.get('hedge'), x + Math.cos(a) * R, .15, z + Math.sin(a) * R, -Math.sin(a), Math.cos(a), 1.2, h, .5); } }
function segDist(x: number, z: number, x0: number, z0: number, x1: number, z1: number) { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x0 + dx * t - x, z0 + dz * t - z); }
export function inPoly(p: number[][], x: number, z: number) { if (!inside(p[0], x, z)) return false; for (let i = 1; i < p.length; i++) if (inside(p[i], x, z)) return false; return true; }
