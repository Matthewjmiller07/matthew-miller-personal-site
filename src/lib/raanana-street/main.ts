import * as THREE from 'three';
import { World } from './world';
import { VIEWS, type View } from './views';

export async function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector(s) as T, canvas = $<HTMLCanvasElement>('canvas.scene'), say = $('.load-text'), rad = Math.PI / 180;
  const coarse = matchMedia('(pointer: coarse)').matches, low = coarse || (navigator.hardwareConcurrency ?? 8) < 6 || new URLSearchParams(location.search).get('q') === 'low';
  let world: World;
  try {
    const [res] = await Promise.all([fetch('/raanana/street/city.json'), document.fonts?.load('700 60px Rubik', 'רעננה').catch(() => null)]);
    if (!res.ok) throw new Error(`city.json ${res.status}`);
    world = new World(canvas, await res.json(), low);
    for (const step of world.build()) { say.textContent = step; await new Promise((r) => setTimeout(r)); }
  } catch (e) { console.error(e); root.classList.add('failed'); say.textContent = 'This view needs WebGL, and it could not start here.'; return; }
  const cam = world.camera, S = { yaw: 0, pitch: 0, view: null as View | null, compare: false, split: .5, glide: null as null | { x: number; z: number } };

  const place = (v: { x: number; z: number; y?: number; yaw: number; pitch: number }) => { cam.position.set(v.x, 0, v.z); S.yaw = v.yaw * rad; S.pitch = v.pitch * rad; S.glide = null; settle(); };
  const eye = () => world.floor(cam.position.x, cam.position.z) + 1.66;
  function settle() { world.stream(coarse ? 400 : 900); cam.position.y = eye(); }

  // ---- fitting the camera to a photograph: same frame, same crop, so the two line up edge to edge
  const photo = $<HTMLImageElement>('.photo'), handle = $('.handle'), credit = $<HTMLAnchorElement>('.credit'), cmpBtn = $<HTMLButtonElement>('.compare');
  function fit() {
    const w = root.clientWidth, h = root.clientHeight; world.resize(w, h); const v = S.view;
    if (S.compare && v?.photo) {
      const ar = v.photo.ar, W = Math.max(w, h * ar / v.photo.crop), H = W / ar, ox = (W - w) / 2; cam.fov = v.fov!; cam.aspect = ar; cam.setViewOffset(W, H, ox, 0, w, h);
      Object.assign(photo.style, { width: `${W}px`, height: `${H * v.photo.crop}px`, left: `${-ox}px` }); photo.style.clipPath = `inset(0 ${W - ox - w * S.split}px 0 0)`; handle.style.left = `${S.split * 100}%`;
    } else { cam.clearViewOffset(); cam.aspect = w / h; cam.fov = w < h ? 74 : 62; }
    cam.updateProjectionMatrix();
  }
  function go(v: View, compare = S.compare) {
    S.view = v; place(v); S.compare = compare && !!v.photo; root.classList.toggle('comparing', S.compare); cmpBtn.disabled = !v.photo; cmpBtn.textContent = S.compare ? 'Hide the photo' : 'Compare with a photo';
    if (v.photo) { photo.src = v.photo.src; credit.href = v.photo.href; credit.textContent = `Photo: ${v.photo.by}, ${v.photo.date}, ${v.photo.license}`; }
    if (S.compare) cam.position.y = world.floor(v.x, v.z) + (v.y ?? 1.6);
    root.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.view === v.id))); fit(); history.replaceState(null, '', `#${v.id}`);
  }
  const leave = () => { if (S.compare) { S.compare = false; root.classList.remove('comparing'); cmpBtn.textContent = 'Compare with a photo'; fit(); cam.position.y = eye(); } };
  cmpBtn.onclick = () => S.view?.photo ? go(S.view, !S.compare) : undefined;
  root.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.onclick = () => go(VIEWS.find((v) => v.id === b.dataset.view)!));
  const setSplit = (x: number) => { S.split = Math.max(.02, Math.min(.98, x)); handle.setAttribute('aria-valuenow', String(Math.round(S.split * 100))); fit(); };
  handle.onpointerdown = (e) => { handle.setPointerCapture(e.pointerId); e.preventDefault(); }; handle.onpointermove = (e) => { if (handle.hasPointerCapture(e.pointerId)) setSplit((e.clientX - root.getBoundingClientRect().left) / root.clientWidth); };
  handle.onkeydown = (e) => { if (e.key === 'ArrowLeft') setSplit(S.split - .04); else if (e.key === 'ArrowRight') setSplit(S.split + .04); else return; e.preventDefault(); e.stopPropagation(); };

  // ---- looking and walking: drag to look, WASD or arrows, tap the ground to walk there, a stick on touch
  const keys = new Set<string>(); let drag: { x: number; y: number; id: number; far: number } | null = null; const stick = { x: 0, y: 0 };
  const blocked = (e: KeyboardEvent) => (e.target as HTMLElement).closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey;
  addEventListener('keydown', (e) => { if (blocked(e) || (e.target as HTMLElement).closest('.handle') || !root.isConnected) return; if (/^(Key[WASDQE]|Arrow|Shift)/.test(e.code) && onScreen) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); S.glide = null; if (!/^Shift/.test(e.code)) leave(); } });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  canvas.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId, far: 0 }; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.far < 5) return; leave(); const k = cam.fov * rad / root.clientHeight; S.yaw += dx * k; S.pitch = Math.max(-1.3, Math.min(1.4, S.pitch + dy * k)); };
  canvas.onpointerup = (e) => { if (drag && drag.far < 6 && !S.compare) { const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const d = ray.ray.direction; if (d.y < -.015) { const t = Math.min(45, (cam.position.y - .1) / -d.y); S.glide = { x: cam.position.x + d.x * t, z: cam.position.z + d.z * t }; } } drag = null; };
  canvas.onpointercancel = () => { drag = null; };
  const pad = $('.stick'), nub = $('.stick i'); const mv = (e: PointerEvent) => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 26}px,${y * 26}px)`; };
  pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); leave(); S.glide = null; mv(e); }; pad.onpointermove = (e) => { if (pad.hasPointerCapture(e.pointerId)) mv(e); }; pad.onpointerup = pad.onpointercancel = () => { stick.x = stick.y = 0; nub.style.transform = ''; };

  // ---- time of day
  const hour = $<HTMLInputElement>('.hour'), clock = $('.clock'); let hq = 0; hour.oninput = () => { const h = Number(hour.value); clock.textContent = `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`; hour.setAttribute('aria-valuetext', clock.textContent); if (!hq) hq = requestAnimationFrame(() => { hq = 0; world.setHour(Number(hour.value)); }); };

  // ---- find a street
  const find = $<HTMLInputElement>('.find input'), list = $('.find datalist'), names = new Map<string, number[]>();
  // Neighbouring towns reuse names, so prefer the piece with the most street of that name within a kilometre, then the longest.
  const len = (p: number[]) => { let L = 0; for (let i = 0; i + 3 < p.length; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return L; }, same = new Map<string, { p: number[]; L: number }[]>();
  for (const s of world.city.streets) for (const n of new Set([s[4], s[3]])) if (n) { if (!same.has(n)) same.set(n, []); same.get(n)!.push({ p: s[5], L: len(s[5]) }); }
  for (const [n, ps] of same) { let best = -1; for (const a of ps) { let sum = a.L * .01; for (const b of ps) if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < 10000) sum += b.L; if (sum > best) { best = sum; names.set(n, a.p); } } }
  list.append(...[...names.keys()].sort().map((n) => { const o = document.createElement('option'); o.value = n; return o; }));
  const search = () => { const q = find.value.trim().toLowerCase(); if (!q) return; const hit = [...names.keys()].find((n) => n.toLowerCase() === q) ?? [...names.keys()].find((n) => n.toLowerCase().includes(q)); find.setCustomValidity(hit ? '' : 'No street by that name'); if (!hit) { find.reportValidity(); return; } const p = names.get(hit)!, k = Math.max(0, Math.floor(p.length / 4) * 2 - 2), dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1]; leave(); S.view = null; cmpBtn.disabled = true; root.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-current', 'false')); place({ x: (p[k] + p[k + 2]) / 20, z: (p[k + 1] + p[k + 3]) / 20, yaw: Math.atan2(-dx, -dz) / rad, pitch: 3 }); find.blur(); };
  $<HTMLFormElement>('.find').onsubmit = (e) => { e.preventDefault(); search(); }; find.oninput = () => { find.setCustomValidity(''); if (names.has(find.value)) search(); };

  // ---- minimap: north up, click to go there
  const map = $<HTMLCanvasElement>('.map'), g = map.getContext('2d')!, R = 230, dpr = Math.min(2, devicePixelRatio), MS = 168; map.width = map.height = MS * dpr;
  const drawMap = () => { const k = MS * dpr / (2 * R), { x, z } = cam.position; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, map.width, map.height); g.setTransform(k / 10, 0, 0, k / 10, map.width / 2 - x * k, map.height / 2 - z * k); const poly = (p: number[][]) => { g.beginPath(); for (const r of p) { for (let i = 0; i < r.length; i += 2) i ? g.lineTo(r[i], r[i + 1]) : g.moveTo(r[0], r[1]); g.closePath(); } g.fill('evenodd'); };
    const near: any[] = []; for (let i = Math.floor((x - R) / 200); i <= Math.floor((x + R) / 200); i++) for (let j = Math.floor((z - R) / 200); j <= Math.floor((z + R) / 200); j++) { const c = world.city.chunks[`${i},${j}`]; if (c) near.push(c); }
    g.fillStyle = '#a9bf86'; for (const c of near) (c.g ?? []).forEach(poly); g.fillStyle = '#ffffff'; for (const c of near) (c.a ?? []).forEach(poly); g.fillStyle = '#7f9f5c'; for (const c of near) (c.i ?? []).forEach((q: any) => poly(q[1])); g.fillStyle = '#c9b99a'; for (const c of near) (c.b ?? []).forEach((b: any) => poly(b.p));
    g.setTransform(dpr, 0, 0, dpr, map.width / 2, map.height / 2); g.rotate(-S.yaw); g.fillStyle = 'rgba(28,86,180,.22)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46, -Math.PI / 2 - .55, -Math.PI / 2 + .55); g.fill(); g.fillStyle = '#1c56b4'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.stroke(); };
  map.onclick = (e) => { const r = map.getBoundingClientRect(), x = cam.position.x + ((e.clientX - r.left) / r.width - .5) * 2 * R, z = cam.position.z + ((e.clientY - r.top) / r.height - .5) * 2 * R, n = world.nearestStreet(x, z); leave(); if (n) place({ x: n.px, z: n.pz, yaw: Math.atan2(-Math.cos(n.a), -Math.sin(n.a)) / rad, pitch: 3 }); };

  // ---- run
  const nameHe = $('.street-he'), nameEn = $('.street-en'); let prev = performance.now(), tick = 0, onScreen = true, slow = 0, frames = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; prev = performance.now(); }).observe(root); new ResizeObserver(fit).observe(root);
  const walk = (dx: number, dz: number) => { const p = cam.position; if (!world.blocked(p.x + dx * 1.6, p.z)) p.x += dx; if (!world.blocked(p.x, p.z + dz * 1.6)) p.z += dz; };
  function frame(now: number) {
    if (!root.isConnected) { world.renderer.dispose(); return; } requestAnimationFrame(frame); if (!onScreen || document.hidden) { prev = now; return; }
    const raw = (now - prev) / 1000, dt = Math.min(.06, raw); prev = now; const h = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    let f = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown') - stick.y, s = h('KeyD', 'KeyD') - h('KeyA', 'KeyA') + stick.x; S.yaw += (h('KeyQ', 'ArrowLeft') - h('KeyE', 'ArrowRight')) * dt * 1.5; const run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 11 : 4.2, sn = Math.sin(S.yaw), cs = Math.cos(S.yaw);
    if (f || s) walk((-sn * f + cs * s) * run * dt, (-cs * f - sn * s) * run * dt); else if (S.glide) { const dx = S.glide.x - cam.position.x, dz = S.glide.z - cam.position.z, d = Math.hypot(dx, dz), st = Math.min(d, Math.max(3, d * 2.4) * dt), ox = cam.position.x, oz = cam.position.z; if (d < .15) S.glide = null; else { walk(dx / d * st, dz / d * st); if (Math.hypot(cam.position.x - ox, cam.position.z - oz) < st * .2) S.glide = null; } }
    if (!S.compare) cam.position.y += (eye() - cam.position.y) * Math.min(1, dt * 12); cam.rotation.set(S.pitch, S.yaw, 0);
    world.stream(5); world.update(dt, reduce);
    // If the machine is struggling, give up pixels before frames.
    frames++; if (frames > 40) { slow = slow * .95 + raw * .05; const pr = world.renderer.getPixelRatio(); if (slow > .034 && pr > .8 && frames % 45 === 0) { world.renderer.setPixelRatio(Math.max(.8, pr * .82)); fit(); } }
    if (tick++ % 8 === 0) { drawMap(); const n = tick % 24 === 1 ? world.nearestStreet(cam.position.x, cam.position.z) : null; if (n) { nameHe.textContent = n.s[3]; nameEn.textContent = n.s[4]; nameEn.parentElement!.hidden = !n.s[3] && !n.s[4]; } }
  }
  const at = VIEWS.find((v) => `#${v.id}` === location.hash) ?? VIEWS[0]; go(at, new URLSearchParams(location.search).has('compare')); while (world.stream(60) > 6) { say.textContent = 'Building the streets around you'; await new Promise((r) => setTimeout(r)); } fit(); cam.position.y = S.compare ? cam.position.y : eye(); requestAnimationFrame((t) => { prev = t; frame(t); root.classList.add('ready'); });
  (root as any).world = world;
}
