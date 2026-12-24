// The progress board: all of Ra'anana from above, with the stretches rebuilt from photographs marked on it.
// Its data is scripts/raanana-street/daily/queue.json, put into the page when the site is built, so finishing an item there is all it takes.
import type { World } from './world';

export interface Done { id: string; name: string; date: string; did: string; at: [number, number, number, number]; r: number; pics: boolean }
export interface Progress { done: Done[]; todo: { name: string; at: [number, number] | null }[] }

export function board(root: HTMLElement, world: World, data: Progress, visit: (d: Done) => void, walk: (x: number, z: number, name: string) => void) {
  const dlg = root.querySelector<HTMLDialogElement>('.progress')!, open = root.querySelector<HTMLButtonElement>('.progress-open')!, map = dlg.querySelector<HTMLCanvasElement>('canvas')!, tip = dlg.querySelector<HTMLElement>('.progress-tip')!, g = map.getContext('2d')!;
  const all = [...data.done.map((d) => d.at), ...data.todo.flatMap((t) => t.at ? [t.at] : [])], xs = all.map((p) => p[0]), zs = all.map((p) => p[1]), PAD = 190, X0 = Math.min(...xs) - PAD, X1 = Math.max(...xs) + PAD, Z0 = Math.min(...zs) - PAD, Z1 = Math.max(...zs) + PAD;
  let k = 1; const px = (x: number, z: number): [number, number] => [(x - X0) * k, (z - Z0) * k];
  const draw = () => {
    const w = map.clientWidth, dpr = Math.min(2, devicePixelRatio); if (!w) return; k = w / (X1 - X0); const h = (Z1 - Z0) * k; map.style.height = `${h}px`; map.width = w * dpr; map.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round';
    for (const cls of [0, 1, 2]) { g.strokeStyle = cls === 2 ? '#fff' : cls ? '#fbf9f3' : '#f6f2e8'; g.lineWidth = [.9, 1.5, 3][cls]; g.beginPath(); for (const s of world.city.streets) { if (s[0] !== cls) continue; const p = s[5]; for (let i = 0; i < p.length; i += 2) { const [a, b] = px(p[i] / 10, p[i + 1] / 10); i ? g.lineTo(a, b) : g.moveTo(a, b); } } g.stroke(); }
    for (const t of data.todo) if (t.at) { const [a, b] = px(...t.at); g.beginPath(); g.arc(a, b, 3.2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#8b8471'; g.stroke(); }
    for (const d of data.done) { const [a, b] = px(d.at[0], d.at[1]); g.beginPath(); g.arc(a, b, Math.max(9, d.r * k), 0, 7); g.fillStyle = 'rgba(28,79,159,.22)'; g.fill(); g.beginPath(); g.arc(a, b, 5, 0, 7); g.fillStyle = '#1c4f9f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
    const c = world.camera.position, [a, b] = px(c.x, c.z); if (a > 0 && a < w && b > 0 && b < h) { g.beginPath(); g.arc(a, b, 4.5, 0, 7); g.fillStyle = '#d98a1f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
  };
  const show = () => { if (!dlg.open) dlg.showModal(); draw(); }, hide = () => dlg.close();
  const under = (e: MouseEvent) => { const r = map.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best: { d: number; done?: Done; todo?: Progress['todo'][0] } = { d: 16 }; const test = (at: [number, number], o: object, ease: number) => { const [a, b] = px(...at), d = Math.hypot(a - x, b - y) - ease; if (d < best.d) best = { d, ...o }; }; for (const t of data.todo) if (t.at) test(t.at, { todo: t }, 0); for (const d of data.done) test([d.at[0], d.at[1]], { done: d }, 5); return best; };
  map.onpointermove = (e) => { const u = under(e); tip.textContent = u.done ? `${u.done.name}: done` : u.todo ? `${u.todo.name}: still to do` : ''; map.style.cursor = u.done || u.todo ? 'pointer' : 'default'; };
  map.onclick = (e) => { const u = under(e); if (u.done) { hide(); visit(u.done); } else if (u.todo) { hide(); walk(...u.todo.at!, u.todo.name); } };
  dlg.querySelector<HTMLButtonElement>('.progress-close')!.onclick = hide; dlg.onclick = (e) => { if (e.target === dlg) hide(); }; dlg.onkeydown = (e) => e.stopPropagation();
  dlg.querySelectorAll<HTMLButtonElement>('[data-done]').forEach((b) => b.onclick = () => { hide(); visit(data.done.find((d) => d.id === b.dataset.done)!); });
  open.onclick = show; new ResizeObserver(() => { if (dlg.open) draw(); }).observe(dlg);
  return show;
}
