// The film's timeline: poses and camera moves keyed to the narration. Rendered by render-film.mjs.
import * as THREE from 'three';
import { createGanDoor, REST, type Pose } from '../../src/lib/gan-door/scene';

// start of each narration clip, in seconds (render-film.mjs mixes the audio at the same times)
export const CUES = [0.8, 12.7, 29.2, 45.1, 55.2, 70.1, 80.6, 93.8];
export const LENGTH = 107;
const [a, b, c, d, e, f, g, h] = CUES;
const HOME = g - 0.4, WHITE = h - 0.35; // hard cuts to the home gate and the white gate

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
  awake: [[0, 1], [a + 8.2, 1], [a + 8.4, 0], [b - 0.7, 0], [b - 0.5, 1], [c + 1.2, 1], [c + 1.8, 0], [c + 9, 0], [c + 10.2, 1], [e + 8.5, 1], [e + 10.6, 0], [f + 2.8, 0], [f + 5, 1], [g + 9.6, 1], [g + 10.6, 0], [WHITE, 0], [WHITE + 0.01, 1], [LENGTH, 1]],
  door: [[0, 0], [a + 8.6, 0], [a + 9.9, 1], [b - 1.7, 1], [b - 0.7, 0], [e + 12.9, 0], [e + 14.2, 1], [f + 0.5, 1], [f + 2.2, 0], [g + 11, 0], [g + 12.3, 1], [WHITE, 1], [WHITE + 0.01, 0], [LENGTH, 0]],
  press: [[0, 0], [a + 6.7, 0], [a + 7, 1], [a + 9.8, 1], [a + 10.1, 0], [e + 7, 0], [e + 7.4, 1], [e + 13.9, 1], [e + 14.2, 0], [LENGTH, 0]],
  arm: [[0, 0], [a + 5.6, 0], [a + 6.6, 1], [a + 10.1, 1], [a + 11, 0], [e + 5.4, 0], [e + 6.7, 1], [e + 14.2, 1], [f + 0.6, 0], [LENGTH, 0]],
  ring: [[0, 0], [e, 0], [e + 1.6, 1], [e + 9.6, 1], [e + 11.2, 0], [g + 4.6, 0], [g + 6.2, 1], [g + 9.7, 1], [g + 11, 0], [LENGTH, 0]],
  beep: [[0, 0], [e + 2, 0], [e + 2.3, 1], [e + 3.4, 1], [e + 4.2, 0], [g + 7.9, 0], [g + 8, 1], [g + 9.3, 1], [g + 9.4, 0], [LENGTH, 0]],
  xray: [[0, 0], [c + 2.6, 0], [c + 4.4, 1], [d - 0.6, 1], [d + 0.6, 0], [LENGTH, 0]],
  kid: [[0, 0], [a + 1.6, 0], [a + 2.8, 1], [a + 5.6, 1], [a + 6.8, 0], [d + 0.4, 0], [d + 1.6, 1], [d + 8.2, 1], [d + 9.4, 0], [LENGTH, 0]],
  hop: [[0, 0], [a + 8.8, 0], [a + 9.2, 1], [a + 10.8, 1], [a + 11.2, 0], [e + 13.4, 0], [e + 13.8, 1], [f, 1], [f + 0.4, 0], [g + 11.6, 0], [g + 12, 1], [WHITE, 1], [WHITE + 0.01, 0], [h + 9.6, 0], [h + 10, 1], [LENGTH - 1, 1], [LENGTH, 0]],
};
// camera: x,y,z then target x,y,z
// over the fence and across the yard, to the teacher
const INSIDE = [2.75, 1.95, -0.75, 2.85, 1.7, -4.2], CLOSER = [2.7, 1.88, -1.05, 2.8, 1.68, -4.2];
const CAM: [number, number[]][] = [
  [0, [0.75, 1.85, 6.4, 0.75, 1.22, 0]], [a + 5.55, [0.55, 1.5, 4.9, 0.6, 1.18, 0]], [a + 5.551, INSIDE], [a + 7.9, CLOSER], [a + 7.901, [0.55, 1.5, 4.7, 0.6, 1.18, 0]], [a + 11, [0.9, 1.55, 5, 0.7, 1.18, 0]],
  [b, [0.8, 1.55, 4.9, 0.65, 1.18, 0]], [b + 3.6, [-0.1, 1.45, 1.75, 0.25, 1.2, 0.02]], [b + 8, [-0.42, 1.5, 1.35, 0.2, 1.2, 0.02]], [b + 10.8, [0.12, 1.26, 0.98, 0.17, 1.2, 0.02]], [c - 0.3, [0.05, 1.36, 1.1, 0.19, 1.2, 0.02]],
  [c + 3.6, [0.36, 1.3, 1.2, 0.26, 1.2, 0]], [c + 8.5, [-0.12, 1.38, 0.95, 0.26, 1.2, 0]], [c + 14.6, [0.62, 1.28, 1.1, 0.26, 1.2, 0]],
  [d + 1.6, [-1.6, 1.4, 4.2, 0.1, 1.05, 0]], [d + 9, [-0.9, 1.35, 4, 0.1, 1.08, 0]],
  [e + 1.6, [0.05, 1.5, 2.9, 0.75, 1.25, 0]], [e + 3.3, [0.05, 1.48, 2.7, 0.75, 1.25, 0]], [e + 5.4, INSIDE], [e + 7.8, CLOSER],
  [e + 9.7, [0.0, 1.45, 1.7, 0.3, 1.22, 0]], [e + 11.8, [0, 1.45, 1.75, 0.3, 1.22, 0]], [e + 13.4, [0.75, 1.5, 4.8, 0.55, 1.18, 0]],
  [f + 2, [0.4, 1.5, 4, 0.4, 1.2, 0]], [f + 4.4, [-0.1, 1.42, 1.6, 0.25, 1.2, 0.02]], [HOME, [-0.3, 1.45, 1.45, 0.25, 1.2, 0.02]],
  [HOME + 0.001, [1.2, 1.7, 5.8, 0.1, 1.2, 0]], [g + 4.6, [0.4, 1.55, 4.9, 0, 1.2, 0]], [g + 7.2, [-0.35, 1.5, 2.9, -0.55, 1.4, 0]], [g + 9.3, [-0.35, 1.52, 2.7, -0.55, 1.45, 0]], [g + 11.2, [0.3, 1.5, 4.4, -0.1, 1.2, 0]], [WHITE, [0.4, 1.55, 4.9, 0, 1.2, 0]],
  [WHITE + 0.001, [0.1, 1.45, 3.8, 0.05, 1.25, 0]], [h + 5, [0.7, 1.55, 5, 0.6, 1.2, 0]], [LENGTH, [0.75, 1.85, 6.5, 0.75, 1.25, 0]],
];
const between = (t: number, x: number, y: number) => (t > x && t < y ? Math.min(1, (t - x) * 4, (y - t) * 4) : 0);

export function poseAt(t: number): Pose {
  let flow = 0;
  for (let s = 0; s < t; s += 1 / 24) flow += track(T.awake, s) / 24;
  const pushing = between(t, a + 3.2, a + 5.4) + between(t, d + 1.8, d + 7.8);
  return { ...REST, gate: t < HOME ? 'green' : t < WHITE ? 'home' : 'white', ring: track(T.ring, t), beep: track(T.beep, t), awake: track(T.awake, t), door: track(T.door, t), press: track(T.press, t), arm: track(T.arm, t), xray: track(T.xray, t), kid: track(T.kid, t), hop: track(T.hop, t), shake: pushing * Math.sin(t * 17), flow, time: t };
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
