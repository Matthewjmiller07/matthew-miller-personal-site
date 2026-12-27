// /zikhron/street: walking, looking, finding a place, and being shown the way.
import * as THREE from 'three';
import { Hill } from './hill';
import { byId, DOOR, KIOSK, OX, routes, type Route } from './spot';
import { VIEWS } from './views';

interface Spot { x: number; z: number; yaw: number; pitch: number }
export async function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector(s) as T, canvas = $<HTMLCanvasElement>('canvas.scene'), say = $('.load-text'), rad = Math.PI / 180;
  const query = new URLSearchParams(location.search), coarse = matchMedia('(pointer: coarse)').matches, low = coarse || (navigator.hardwareConcurrency ?? 8) < 6 || query.get('q') === 'low', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let world: Hill, city: any;
  try {
    const [res] = await Promise.all([fetch('/zikhron/street/city.json'), document.fonts?.load('700 60px Rubik', 'זכרון').catch(() => null)]); if (!res.ok) throw new Error(`city.json ${res.status}`);
    city = await res.json(); world = new Hill(canvas, city, low); for (const step of world.build()) { say.textContent = step; await new Promise((r) => setTimeout(r)); }
  } catch (e) { console.error(e); root.classList.add('failed'); say.textContent = 'This view needs WebGL, and it could not start here.'; return; }
  const cam = world.camera, S = { yaw: 0, pitch: 0, glide: null as null | { x: number; z: number }, tour: null as null | { d: number; hold: number } }, ribbons = new Map(routes.map((r) => [r, world.ribbon(r.way, r.col)])), menu = $('.ways'), toast = $('.toast'), tourBtn = $<HTMLButtonElement>('.tour'), caption = $('.caption');
  const eye = () => world.floor(cam.position.x, cam.position.z) + 1.66;
  const fit = () => { const w = root.clientWidth, h = root.clientHeight; world.resize(w, h); cam.fov = w < h ? 74 : 62; cam.updateProjectionMatrix(); };
  const mark = (id: string) => root.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.view === id)));
  const place = (v: Spot) => { cam.position.set(v.x + OX, 0, v.z); S.yaw = v.yaw * rad; S.pitch = v.pitch * rad; S.glide = null; world.stream(coarse ? 400 : 900); cam.position.y = eye(); };
  let hush = 0; const tell = (t: string, ms = 9000) => { toast.textContent = t; toast.hidden = !t; clearTimeout(hush); if (t && root.classList.contains('ready')) hush = window.setTimeout(() => { toast.hidden = true; }, ms); };

  // ---- the ways to the door, walked for you
  let R0: Route = routes[0]; const pick = (r: Route) => { R0 = r; for (const [q, m] of ribbons) m.visible = q === r; };
  const hashRoute = () => { const [a, b] = location.hash.slice(1).split('-'); return a === 'way' ? byId(b ?? '') ?? routes[0] : null; }, open = (on: boolean) => { menu.hidden = !on; tourBtn.setAttribute('aria-expanded', String(on)); };
  const along = (d: number) => { const way = R0.way, k = Math.max(0, Math.min(way.length - 1.001, d * 2)), i = Math.floor(k), f = k - i, a = way[i], b = way[Math.min(way.length - 1, i + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const stop = () => { if (!S.tour) return; S.tour = null; root.classList.remove('touring'); tourBtn.textContent = 'Show me the way'; caption.hidden = true; };
  const tour = (r: Route) => { stop(); open(false); tell(''); mark(''); pick(r); S.tour = { d: 0, hold: 0 }; root.classList.add('touring'); tourBtn.textContent = 'Stop'; const [x, z] = along(0), q = along(4); place({ x: x - OX, z, yaw: Math.atan2(-(q[0] - x), -(q[1] - z)) / rad, pitch: -4 }); history.replaceState(null, '', `${location.pathname}#way-${r.id}`); };
  tourBtn.onclick = () => { if (S.tour) stop(); else open(menu.hidden); }; root.parentElement!.querySelectorAll<HTMLElement>('[data-way]').forEach((b) => b.onclick = () => { const r = byId(b.dataset.way!); if (r) { tour(r); root.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); } });
  const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function guide(dt: number) {
    const { length, steps } = R0, T = S.tour!, end = T.d >= length - 1.2; const near = steps.some((s) => s.at > 3 && s.at < length - 2 && Math.abs(s.at - T.d) < 4); if (!end) T.d = Math.min(length - 1.2, T.d + dt * (still ? 3 : near ? 3.4 : 6)); else T.hold += dt;
    const back = end ? 5.5 : 0, [x, z] = along(T.d - back * Math.min(1, T.hold)), p = along(T.d + 5), face = end ? Math.atan2(-(DOOR[0] + OX - x), -(DOOR[1] - z)) : Math.atan2(-(p[0] - x), -(p[1] - z)); cam.position.x = x; cam.position.z = z; S.yaw += turn(S.yaw, face) * Math.min(1, dt * 2.4); S.pitch += ((end ? 1 : -5) * rad - S.pitch) * Math.min(1, dt * 2);
    const s = [...steps].reverse().find((q) => T.d >= q.at - (q.at ? 5 : 0))!, t = end ? steps[steps.length - 1] : s; if (caption.textContent !== t.text) caption.textContent = t.text; caption.hidden = false; if (T.hold > 5) { stop(); tell('That’s the way in. Drag to look around.', 7000); }
  }

  // ---- a street, or a street and a number
  const names = new Map<string, any[]>(); for (const s of city.streets) for (const n of [s[3], s[4]]) if (n) names.set(n, [...(names.get(n) ?? []), s]); const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9א-ת ]/g, '').trim(), centre = (r: number[]) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return [x / r.length / 5, z / r.length / 5]; };
  const toRoad = (x: number, z: number, ss: any[]) => { let b = { d: 1e9, px: x, pz: z }; for (const s of ss) { const p = s[5]; for (let i = 0; i + 3 < p.length; i += 2) { const x0 = p[i] / 10, z0 = p[i + 1] / 10, dx = p[i + 2] / 10 - x0, dz = p[i + 3] / 10 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))), px = x0 + dx * t, pz = z0 + dz * t, d = Math.hypot(px - x, pz - z); if (d < b.d) b = { d, px, pz }; } } return b; };
  function look(q: string): boolean {
    const num = Number(q.match(/\d+/)?.[0] ?? 0), want = plain(q.replace(/\d+/g, '')).replace(/\b(street|st|rechov)\b|רחוב/g, '').trim(); if (!want) return false; const hit = [...names.keys()].find((n) => plain(n) === want) ?? [...names.keys()].find((n) => plain(n).includes(want) || want.includes(plain(n))); if (!hit) return false; const ss = names.get(hit)!;
    if (/jabotinsky|בוטינסקי/i.test(hit) && num === 43) { place(VIEWS.find((v) => v.id === 'door')!); mark('door'); tell('Jabotinsky 43. The way in is from the parking lot, past the doar boxes: the green door, right of Fedida.'); return true; }
    let best: any = null; if (num) for (const c of Object.values<any>(city.chunks)) for (const b of c.b ?? []) { if (!b.n) continue; const [x, z] = centre(b.p[0]), r = toRoad(x, z, ss); if (r.d > 34) continue; const off = Math.abs(parseInt(b.n) - num) + ((parseInt(b.n) - num) % 2 ? .5 : 0); if (!best || off < best.off || (off === best.off && r.d < best.r.d)) best = { off, x, z, r, n: b.n }; }
    if (best) { place({ x: best.r.px - OX, z: best.r.pz, yaw: Math.atan2(-(best.x - best.r.px), -(best.z - best.r.pz)) / rad, pitch: 3 }); if (best.off) tell(`The map has no ${hit} ${num}, so this is the closest it has: ${best.n}.`); }
    else { const p = ss[0][5], k = Math.floor(p.length / 4) * 2, i = Math.min(k, p.length - 4), x = p[i] / 10, z = p[i + 1] / 10; place({ x: x - OX, z, yaw: Math.atan2(-(p[i + 2] / 10 - x), -(p[i + 3] / 10 - z)) / rad, pitch: 2 }); if (num) tell(`No house numbers on ${hit} in the map, so here is the street.`); }
    if (!best?.off) tell(toast.textContent ?? ''); return true;
  }
  const find = $<HTMLInputElement>('.find input'); $('.find datalist').append(...['43 Jabotinsky', ...[...names.keys()].sort()].map((n) => { const o = document.createElement('option'); o.value = n; return o; }));
  $<HTMLFormElement>('.find').onsubmit = (e) => { e.preventDefault(); const q = find.value.trim(); if (!q) return; stop(); mark(''); const ok = look(q); find.setCustomValidity(ok ? '' : 'No street by that name here'); if (!ok) find.reportValidity(); else { find.blur(); history.replaceState(null, '', `${location.pathname}?address=${encodeURIComponent(q)}`); } }; find.oninput = () => find.setCustomValidity('');
  const go = (id: string) => { const v = VIEWS.find((q) => q.id === id); if (!v) return false; stop(); tell(''); place(v); mark(id); history.replaceState(null, '', `${location.pathname}#${id}`); return true; };
  root.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.onclick = () => go(b.dataset.view!));
  $<HTMLButtonElement>('.share').onclick = async () => { const p = cam.position, u = `${location.origin}${location.pathname}?at=${(p.x - OX).toFixed(1)},${p.z.toFixed(1)},${Math.round(S.yaw / rad)},${Math.round(S.pitch / rad)}`, link = hashRoute() ? `${location.origin}${location.pathname}${location.hash}` : u; try { await navigator.clipboard.writeText(link); tell(hashRoute() ? 'Link copied. It opens and shows the way.' : 'Link copied. It opens right here, facing this way.', 5000); } catch { tell(link, 20000); } };

  // ---- looking and walking
  const keys = new Set<string>(), stick = { x: 0, y: 0 }; let drag: { x: number; y: number; id: number; far: number } | null = null, onScreen = true; const free = () => { stop(); mark(''); open(false); if (hashRoute()) history.replaceState(null, '', location.pathname); };
  addEventListener('keydown', (e) => { if ((e.target as HTMLElement).closest('input, button, a, textarea') || e.metaKey || e.ctrlKey || e.altKey || !root.isConnected || !onScreen) return; if (/^(Key[WASDQE]|Arrow|Shift)/.test(e.code)) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); if (!/^Shift/.test(e.code)) { S.glide = null; free(); } } });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  canvas.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId, far: 0 }; canvas.setPointerCapture(e.pointerId); (document.activeElement as HTMLElement | null)?.blur?.(); };
  canvas.onpointermove = (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.far < 5) return; free(); const k = cam.fov * rad / root.clientHeight; S.yaw += dx * k; S.pitch = Math.max(-1.3, Math.min(1.4, S.pitch + dy * k)); };
  canvas.onpointerup = (e) => { if (drag && drag.far < 6 && !S.tour) { const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const o = ray.ray.origin, d = ray.ray.direction; for (let t = 1; t < 45; t += .5) { const x = o.x + d.x * t, z = o.z + d.z * t; if (o.y + d.y * t < world.ground(x, z) + .15) { S.glide = { x, z }; free(); break; } } } drag = null; };
  canvas.onpointercancel = () => { drag = null; };
  const pad = $('.stick'), nub = $('.stick i'), mv = (e: PointerEvent) => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 26}px,${y * 26}px)`; };
  pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); free(); S.glide = null; mv(e); }; pad.onpointermove = (e) => { if (pad.hasPointerCapture(e.pointerId)) mv(e); }; pad.onpointerup = pad.onpointercancel = () => { stick.x = stick.y = 0; nub.style.transform = ''; };
  const hour = $<HTMLInputElement>('.hour'), clock = $('.clock'); let hq = 0; hour.oninput = () => { const h = Number(hour.value); clock.textContent = `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; hour.setAttribute('aria-valuetext', clock.textContent); if (!hq) hq = requestAnimationFrame(() => { hq = 0; world.setHour(Number(hour.value)); }); };

  // ---- the map: north up, the way in colour, click to go there
  const map = $<HTMLCanvasElement>('.map'), g = map.getContext('2d')!, R = 120, dpr = Math.min(2, devicePixelRatio), MS = 168; map.width = map.height = MS * dpr;
  const paths = (ps: number[][][]) => { const q = new Path2D(); for (const p of ps) for (const r of p) { for (let i = 0; i < r.length; i += 2) i ? q.lineTo(r[i] / 10 - OX, r[i + 1] / 10) : q.moveTo(r[0] / 10 - OX, r[1] / 10); q.closePath(); } return q; }, pg = paths(city.plan.g), pa = paths(city.plan.a), pb = paths([...Object.values<any>(city.chunks).flatMap((c) => (c.b ?? []).map((b: any) => b.p)), ...[[-18, -5.3, 1.5, -5.3, 1.5, -16, 12.5, -16, 12.5, 8.9, -18, 8.9], [-11.2, 50, .4, 50, .4, 65, 2, 65, 2, 70, -9.4, 70, -9.4, 65.4, -11.2, 65.4]].map((p) => [p.map((v, i) => (i % 2 ? v : v + OX) * 10)])]), pw = new Map(routes.map((r) => { const q = new Path2D(); r.way.forEach(([x, z], i) => i ? q.lineTo(x - OX, z) : q.moveTo(x - OX, z)); return [r, q]; }));
  const drawMap = () => { const k = MS * dpr / (2 * R), x = cam.position.x - OX, z = cam.position.z; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, map.width, map.height); g.setTransform(k, 0, 0, k, map.width / 2 - x * k, map.height / 2 - z * k); g.fillStyle = '#a9bf86'; g.fill(pg, 'evenodd'); g.fillStyle = '#fff'; g.fill(pa, 'evenodd'); g.fillStyle = '#c9b99a'; g.fill(pb); g.strokeStyle = R0.col; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(pw.get(R0)!); g.fillStyle = '#d3202b'; g.fillRect(KIOSK.x - KIOSK.l, KIOSK.z, KIOSK.l, 3); g.beginPath(); g.arc(DOOR[0], DOOR[1], 4.5, 0, 7); g.fill();
    g.setTransform(dpr, 0, 0, dpr, map.width / 2, map.height / 2); g.rotate(-S.yaw); g.fillStyle = 'rgba(28,86,180,.22)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46, -Math.PI / 2 - .55, -Math.PI / 2 + .55); g.fill(); g.fillStyle = '#1c56b4'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.stroke(); };
  map.onclick = (e) => { const r = map.getBoundingClientRect(), x = cam.position.x + ((e.clientX - r.left) / r.width - .5) * 2 * R, z = cam.position.z + ((e.clientY - r.top) / r.height - .5) * 2 * R, n = world.nearestStreet(x, z); free(); if (n) place({ x: n.px - OX, z: n.pz, yaw: Math.atan2(-Math.cos(n.a), -Math.sin(n.a)) / rad, pitch: 2 }); };

  // ---- run
  const he = $('.street-he'), en = $('.street-en'); let prev = performance.now(), tick = 0, slow = 0, frames = 0; new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; prev = performance.now(); }).observe(root); new ResizeObserver(fit).observe(root);
  const inTown = (x: number, z: number) => Math.abs(x - OX) < 585 && Math.abs(z) < 585, step = (dx: number, dz: number) => { const p = cam.position; if (!world.blocked(p.x + dx * 1.6, p.z) && inTown(p.x + dx, p.z)) p.x += dx; if (!world.blocked(p.x, p.z + dz * 1.6) && inTown(p.x, p.z + dz)) p.z += dz; };
  function frame(now: number) {
    if (!root.isConnected) { world.renderer.dispose(); return; } requestAnimationFrame(frame); if (!onScreen || document.hidden) { prev = now; return; }
    const raw = (now - prev) / 1000, dt = Math.min(.06, raw); prev = now; const h = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    if (S.tour) guide(Math.min(.25, raw)); else {
      const f = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown') - stick.y, s = h('KeyD', 'KeyD') - h('KeyA', 'KeyA') + stick.x; S.yaw += (h('KeyQ', 'ArrowLeft') - h('KeyE', 'ArrowRight')) * dt * 1.5; const v = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 11 : 4.2, sn = Math.sin(S.yaw), cs = Math.cos(S.yaw);
      if (f || s) step((-sn * f + cs * s) * v * dt, (-cs * f - sn * s) * v * dt); else if (S.glide) { const p = cam.position, dx = S.glide.x - p.x, dz = S.glide.z - p.z, d = Math.hypot(dx, dz), l = Math.min(d, Math.max(3, d * 2.4) * dt), ox = p.x, oz = p.z; if (d < .15) S.glide = null; else { step(dx / d * l, dz / d * l); if (Math.hypot(p.x - ox, p.z - oz) < l * .2) S.glide = null; } }
    }
    cam.position.y += (eye() - cam.position.y) * Math.min(1, dt * 12); cam.rotation.set(S.pitch, S.yaw, 0); world.stream(5); world.update(dt, still);
    frames++; if (frames > 40) { slow = slow * .95 + raw * .05; const pr = world.renderer.getPixelRatio(); if (slow > .034 && pr > .8 && frames % 45 === 0) { world.renderer.setPixelRatio(Math.max(.8, pr * .82)); fit(); } }
    if (tick++ % 8 === 0) { drawMap(); const x = cam.position.x - OX, z = cam.position.z, lot = x > -39 && x < 17.5 && z > 8.9 && (z < 49 || x < -11 && z < 90), n = lot ? null : world.nearestStreet(cam.position.x, z); he.textContent = lot ? 'חניה, ז׳בוטינסקי' : n?.s[3] ?? ''; en.textContent = lot ? 'Parking lot, Jabotinsky' : n?.s[4] ?? ''; }
  }
  pick(routes[0]);
  const at = query.get('at')?.split(',').map(Number), address = query.get('address'), hash = location.hash.slice(1); mark('');
  if (at && at.length >= 2 && at.every(Number.isFinite) && inTown(at[0] + OX, at[1])) place({ x: at[0], z: at[1], yaw: at[2] ?? 0, pitch: at[3] ?? 0 }); else if (address && look(address)) { /* there */ } else if (hashRoute()) tour(hashRoute()!); else { if (address) toast.textContent = `No street called “${address}” in this part of town.`; const v = VIEWS.find((q) => q.id === hash) ?? VIEWS[0]; place(v); mark(v.id); }
  addEventListener('hashchange', () => { if (!root.isConnected) return; const r = hashRoute(); if (r) tour(r); else go(location.hash.slice(1)); });
  while (world.stream(60) > 6) { say.textContent = 'Building the streets around you'; await new Promise((r) => setTimeout(r)); } fit(); requestAnimationFrame((t) => { prev = t; frame(t); root.classList.add('ready'); tell(toast.textContent ?? ''); }); (root as any).world = world;
}
