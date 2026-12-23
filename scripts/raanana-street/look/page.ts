// The bare 3D view, for taking pictures of it from scripts. Bundled by stage.cjs.
import * as THREE from 'three';
import { World } from '../../../src/lib/raanana-street/world';
(async () => {
  const city = await (await fetch('/city.json')).json(), w = new World(document.getElementById('c') as any, city, location.search.includes('low')), g = window as any, R = Math.PI / 180;
  for (const _ of w.build()); w.resize(innerWidth, innerHeight); g.w = w;
  /** Stand at x, y, z (metres; y up) facing yaw (0 north, + left) and pitch, in degrees. */
  g.view = (x: number, y: number, z: number, yaw: number, pitch: number, fov = 54, radius = 160) => { w.radius = radius; w.camera.position.set(x, y, z); w.camera.rotation.set(pitch * R, yaw * R, 0); w.camera.fov = fov; w.camera.updateProjectionMatrix(); while (w.stream(1e5) > 0); w.update(.016); w.update(.016, true); };
  g.grab = (q = .92) => { w.update(.001, true); return (document.getElementById('c') as HTMLCanvasElement).toDataURL('image/jpeg', q); };
  g.project = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(w.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; };
  g.ready = 1;
})();
