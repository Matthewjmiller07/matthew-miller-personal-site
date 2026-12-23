// The film's timeline: poses and camera moves keyed to the narration. Rendered by render-film.mjs.
import * as THREE from 'three';
import { createGanDoor, REST, type Pose } from '../../src/lib/gan-door/scene';

// start of each narration clip, in seconds (render-film.mjs mixes the audio at the same times)
export const CUES = [0.8, 12.6, 26.4, 42.3, 52.5, 62.6, 72.9];
export const LENGTH = 87;
const [a, b, c, d, e, f, g] = CUES;

type Key = [number, number];
const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
function track(keys: Key[], t: number) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i], [t0, v0] = keys[i - 1];
    if (t < t1) return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
}
const T: Record<string, Key[]> = {
  awake: [[0, 1], [a + 8, 1], [a + 8.15, 0], [b - 0.7, 0], [b - 0.5, 1], [c, 1], [c + 1.2, 1], [c + 1.8, 0], [c + 9, 0], [c + 10.2, 1], [e + 3, 1], [e + 4.8, 0], [f + 2.9, 0], [f + 5, 1], [LENGTH, 1]],
  door: [[0, 0], [a + 8.4, 0], [a + 9.7, 1], [b - 1.6, 1], [b - 0.6, 0], [e + 8, 0], [e + 9.4, 1], [f + 0.4, 1], [f + 2.3, 0], [LENGTH, 0]],
  press: [[0, 0], [a + 7.5, 0], [a + 7.9, 1], [a + 9.6, 1], [a + 9.9, 0], [e + 1.9, 0], [e + 2.3, 1], [e + 9.2, 1], [e + 9.5, 0], [LENGTH, 0]],
  arm: [[0, 0], [a + 6.2, 0], [a + 7.2, 1], [a + 9.9, 1], [a + 10.8, 0], [e + 0.3, 0], [e + 1.5, 1], [e + 9.5, 1], [f + 0.6, 0], [LENGTH, 0]],
  xray: [[0, 0], [c + 2.6, 0], [c + 4.4, 1], [d - 0.6, 1], [d + 0.6, 0], [LENGTH, 0]],
  kid: [[0, 0], [a + 1.6, 0], [a + 2.8, 1], [a + 5.6, 1], [a + 6.8, 0], [d + 0.4, 0], [d + 1.6, 1], [d + 8.2, 1], [d + 9.4, 0], [LENGTH, 0]],
  hop: [[0, 0], [a + 8.6, 0], [a + 9, 1], [a + 10.6, 1], [a + 11, 0], [e + 8.6, 0], [e + 9, 1], [f, 1], [f + 0.4, 0], [g + 8.6, 0], [g + 9, 1], [LENGTH - 1, 1], [LENGTH, 0]],
};
// camera: x,y,z then target x,y,z
const CAM: [number, number[]][] = [
  [0, [0.9, 1.7, 5.9, 0.15, 1.3, 0]], [a + 5, [0.2, 1.45, 4.5, 0.1, 1.25, 0]], [a + 11, [0.35, 1.5, 4.7, 0.12, 1.24, 0]],
  [b, [0.35, 1.5, 4.7, 0.12, 1.24, 0]], [b + 3.4, [-0.55, 1.5, 1.95, 0.05, 1.98, 0.05]], [b + 8, [-0.9, 1.62, 1.25, 0.04, 1.98, 0.05]], [c - 0.3, [-0.55, 1.72, 1.4, 0.05, 1.99, 0.05]],
  [c + 3.6, [0.12, 1.93, 1.36, 0.06, 1.99, 0.09]], [c + 8.5, [-0.42, 2.1, 1.0, 0.07, 1.99, 0.09]], [c + 14.6, [0.5, 1.95, 1.32, 0.07, 1.99, 0.09]],
  [d + 1.6, [-1.9, 1.35, 4.1, 0.05, 1.12, 0]], [d + 9, [-1.1, 1.3, 3.9, 0.05, 1.14, 0]],
  [e + 1.3, [0.62, 1.6, 2.35, 1.05, 1.42, 0.1]], [e + 2.6, [0.6, 1.62, 2.2, 1.0, 1.45, 0.1]], [e + 4.4, [0.0, 1.78, 1.75, 0.08, 1.95, 0.06]], [e + 6.9, [0, 1.78, 1.8, 0.08, 1.95, 0.06]], [e + 8.6, [0.25, 1.45, 4.5, 0.1, 1.25, 0]],
  [f + 2, [-0.1, 1.55, 3.9, 0.08, 1.45, 0]], [f + 4.4, [-0.6, 1.66, 1.6, 0.06, 1.98, 0.05]], [f + 9, [-0.3, 1.8, 1.5, 0.06, 1.98, 0.05]],
  [g + 3.4, [0.2, 1.45, 4.6, 0.12, 1.24, 0]], [LENGTH, [0.9, 1.75, 6.0, 0.15, 1.35, 0]],
];
const between = (t: number, x: number, y: number) => (t > x && t < y ? Math.min(1, (t - x) * 4, (y - t) * 4) : 0);

export function poseAt(t: number): Pose {
  let flow = 0;
  for (let s = 0; s < t; s += 1 / 24) flow += track(T.awake, s) / 24;
  const pushing = between(t, a + 3, a + 5.4) + between(t, d + 1.8, d + 7.8);
  return { ...REST, awake: track(T.awake, t), door: track(T.door, t), press: track(T.press, t), arm: track(T.arm, t), xray: track(T.xray, t), kid: track(T.kid, t), hop: track(T.hop, t), shake: pushing * Math.sin(t * 17), flow, time: t };
}
const w = window as any;
w.start = (W: number, H: number) => {
  const canvas = document.querySelector('canvas')!;
  const s = createGanDoor(canvas, { preserve: true });
  s.resize(W, H, 1);
  const curve = CAM;
  w.show = (t: number, over: Partial<Pose> = {}, cam?: number[]) => {
    s.pose({ ...poseAt(t), ...over });
    const v = cam ?? [0, 1, 2, 3, 4, 5].map((i) => track(curve.map(([k, q]) => [k, q[i]] as Key), t));
    s.camera.position.set(v[0], v[1], v[2]); s.camera.lookAt(new THREE.Vector3(v[3], v[4], v[5]));
    s.render();
  };
  w.jpg = (t: number, over?: any, cam?: number[]) => { w.show(t, over, cam); return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]; };
};
