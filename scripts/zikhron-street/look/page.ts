// The bare 3D view, for taking pictures of it from scripts. Bundled by shots.cjs.
import * as THREE from 'three';
import { Hill } from '../../../src/lib/zikhron-street/hill';
import { OX, routes } from '../../../src/lib/zikhron-street/spot';
(async () => {
  const city = await (await fetch('/city.json')).json(), canvas = document.getElementById('c') as HTMLCanvasElement, w = new Hill(canvas, city, !location.search.includes('high')), g = window as any, R = Math.PI / 180;
  await document.fonts?.load('700 60px Rubik', 'חניה').catch(() => null); for (const _ of w.build()); w.resize(innerWidth, innerHeight); g.w = w; g.routes = routes; g.ribbons = routes.map((r) => w.ribbon(r.way, r.col));
  /** Stand at x, z (metres from Jabotinsky 43), h above the ground, facing yaw (0 north, + left) and pitch, in degrees. */
  g.view = (x: number, h: number, z: number, yaw: number, pitch: number, fov = 58, radius = 330, still = false) => { w.radius = radius; w.camera.position.set(x + OX, w.ground(x + OX, z) + h, z); w.camera.rotation.set(pitch * R, yaw * R, 0); w.camera.fov = fov; w.camera.updateProjectionMatrix(); while (w.stream(1e5) > 0); w.update(.016, still); w.update(.016, true); };
  g.grab = (q = .92) => { w.update(.001, true); return canvas.toDataURL('image/jpeg', q); };
  g.project = (x: number, h: number, z: number) => { const v = new THREE.Vector3(x + OX, w.ground(x + OX, z) + h, z).project(w.camera); return [(v.x + 1) / 2, (1 - v.y) / 2, v.z]; };
  g.ready = 1;
})().catch((e) => { console.error(e.stack); });
