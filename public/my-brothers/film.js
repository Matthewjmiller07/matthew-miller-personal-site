/* I Am Looking For My Brothers — a music video drawn entirely in code.
 *
 * Every frame is a pure function of the song's clock: render(t). Nothing is
 * loaded but the song itself (made with Suno) and two web fonts. No images, no
 * video, no generative-image models: silhouettes, dunes, threads, stars and
 * light are all canvas paths computed on the fly, so scrubbing anywhere works.
 *
 * Timings come from Suno's own analysis of the take: word-level lyric alignment
 * and a beat map (77.8 BPM, G minor).
 */
(() => {
  'use strict';

  const W = 1920, H = 1080, DUR = 273.8;
  const SONG_ID = '0c5bdac8-e800-45e3-baae-3109324dce09';
  const SOURCES = ['/my-brothers/song.mp3', `https://cdn1.suno.ai/${SONG_ID}.mp3`];

  // ───────────────────────── math helpers ─────────────────────────
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, k) => a + (b - a) * k;
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ss = (t, a, b) => smooth(seg(t, a, b));
  // fade in over [a, a+fi], hold, fade out over [b-fo, b]
  const win = (t, a, b, fi = 1, fo = 1) => Math.min(ss(t, a, a + fi), 1 - ss(t, b - fo, b));
  const TAU = Math.PI * 2;
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  }
  const hash = (i) => { const r = rng(i * 9301 + 49297); r(); return r(); };
  const noise1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), u) * 2 - 1; };

  // ───────────────────────── song data ─────────────────────────
  // Beat map (seconds) from Suno's audio analysis.
  const BEATS = [0.48,1.3,2.11,2.93,3.74,4.56,5.38,6.19,7.01,7.82,8.64,9.45,10.26,11.07,11.87,12.67,13.46,14.24,15.02,15.79,16.56,17.32,18.09,18.85,19.61,20.37,21.13,21.9,22.66,23.42,24.18,24.94,25.7,26.46,27.21,27.96,28.71,29.46,30.21,30.96,31.72,32.48,33.24,34,34.76,35.52,36.28,37.04,37.8,38.56,39.32,40.08,40.84,41.6,42.36,43.11,43.87,44.63,45.39,46.15,46.91,47.68,48.45,49.22,49.99,50.76,51.53,52.3,53.07,53.84,54.6,55.36,56.13,56.89,57.65,58.41,59.17,59.94,60.7,61.47,62.24,63.02,63.8,64.58,65.35,66.13,66.91,67.68,68.46,69.23,70,70.77,71.54,72.31,73.07,73.84,74.61,75.38,76.15,76.92,77.69,78.46,79.23,80,80.76,81.53,82.3,83.07,83.84,84.61,85.38,86.15,86.92,87.69,88.46,89.22,89.99,90.76,91.53,92.3,93.07,93.83,94.6,95.37,96.15,96.92,97.69,98.46,99.23,100,100.78,101.55,102.32,103.1,103.88,104.66,105.45,106.24,107.03,107.83,108.62,109.41,110.19,110.96,111.73,112.5,113.27,114.04,114.81,115.58,116.35,117.12,117.89,118.66,119.43,120.2,120.97,121.74,122.52,123.29,124.06,124.83,125.6,126.37,127.14,127.91,128.67,129.44,130.21,130.97,131.74,132.51,133.27,134.04,134.81,135.58,136.35,137.12,137.89,138.66,139.42,140.19,140.96,141.73,142.5,143.27,144.03,144.8,145.57,146.34,147.1,147.87,148.63,149.4,150.16,150.92,151.68,152.45,153.21,153.97,154.73,155.49,156.26,157.02,157.78,158.53,159.29,160.04,160.8,161.56,162.32,163.08,163.83,164.59,165.35,166.11,166.86,167.62,168.38,169.14,169.89,170.65,171.41,172.16,172.92,173.68,174.44,175.2,175.96,176.72,177.48,178.25,179.01,179.78,180.55,181.32,182.09,182.86,183.64,184.41,185.18,185.96,186.73,187.5,188.28,189.05,189.82,190.59,191.36,192.13,192.9,193.67,194.44,195.21,195.98,196.75,197.52,198.29,199.07,199.84,200.61,201.38,202.15,202.92,203.69,204.46,205.23,206,206.77,207.54,208.31,209.09,209.86,210.63,211.4,212.17,212.95,213.72,214.49,215.26,216.03,216.81,217.58,218.35,219.11,219.88,220.64,221.41,222.17,222.94,223.71,224.48,225.25,226.02,226.79,227.56,228.33,229.1,229.86,230.63,231.4,232.17,232.94,233.71,234.48,235.26,236.03,236.8,237.57,238.35,239.12,239.89,240.66,241.44,242.21,242.99,243.76,244.54,245.31,246.09,246.87,247.65,248.43,249.21,249.98,250.76,251.54,252.32,253.1,253.87,254.64,255.41,256.18,256.95,257.72,258.49,259.25,260.02,260.79,261.56,262.34,263.11,263.89,264.67,265.45,266.24,267.02,267.81,268.6,269.38,270.17,270.95,271.74,272.53,273.31];

  // Lines from Suno's word-level alignment: [start, end, english, hebrew?]
  const LYRICS = [
    [48.19, 52.57, 'I made a coat of many colors'],
    [54.52, 58.70, "Every thread a word I couldn't say"],
    [60.92, 64.00, "I loved him with his mother's eyes"],
    [64.24, 71.23, "And I never saw the shadow on the others' face"],
    [73.68, 77.13, 'Seventeen and dreaming of the stars'],
    [79.06, 83.78, 'Sheaves of wheat that bow before his feet'],
    [85.60, 89.47, 'Our father never looked at us that way'],
    [91.36, 97.24, 'So we buried all our anger, and we let it eat'],
    [98.07, 101.02, 'A stranger found me wandering'],
    [101.38, 103.62, 'And asked me what I seek'],
    [107.07, 110.13, 'I am looking for my brothers'],
    [110.19, 113.08, 'Et akhai anokhi mevakesh', 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ'],
    [113.52, 118.19, 'Through the desert, through the darkness'],
    [119.49, 122.36, 'I am looking for my brothers'],
    [122.48, 125.07, 'Even when you threw me in the pit'],
    [125.69, 130.71, 'I was looking for my brothers'],
    [145.40, 148.13, 'They brought me back a coat soaked red'],
    [148.41, 151.11, 'A wild beast has torn my son'],
    [151.31, 154.32, 'I will go down mourning to the grave'],
    [154.40, 156.94, 'Every color that I gave him, every color gone'],
    [157.33, 160.17, 'Take me, lord, instead of the boy'],
    [160.46, 163.40, "I cannot see my father's face"],
    [163.87, 167.04, 'If the child is not beside me'],
    [167.59, 174.76, "Let me be the slave in Benjamin's place"],
    [182.33, 185.90, 'Send everyone away'],
    [188.50, 193.81, 'Send everyone away'],
    [195.59, 197.08, 'Ani Yosef', 'אֲנִי יוֹסֵף'],
    [197.55, 199.53, 'I am Joseph'],
    [200.61, 203.47, 'Is my father still alive?', 'הַעוֹד אָבִי חָי'],
    [208.35, 211.33, 'I was looking for my brothers'],
    [211.39, 214.40, 'Et akhai anokhi mevakesh', 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ'],
    [214.40, 217.65, 'What you meant for evil'],
    [218.29, 220.22, 'Heaven turned to good'],
    [220.66, 223.82, 'I was looking for my brothers'],
    [224.04, 226.64, "Now I've found my brothers"],
    [232.52, 234.76, 'Now I can die'],
    [238.33, 240.77, 'I have seen your face'],
    [244.79, 249.11, 'You are still alive'],
    [252.82, 254.72, '', 'הִנֵּנִי'],
  ];

  const CHAPTERS = [
    [0, 'Prologue'], [48, 'The Coat'], [73, 'The Dream'], [98, 'The Field'], [106, 'The Pit'],
    [131, 'Sold'], [145, 'The Coat Returned'], [157, 'Judah'], [175, 'Alone'], [195.5, 'Ani Yosef'],
    [208, 'My Brothers'], [232, 'Jacob'], [254, 'Hineni'],
  ];

  // Energy envelope, hand-set against Suno's section map.
  const ENERGY = [[0, .08], [46, .18], [72, .3], [97, .45], [106.5, .95], [131, .6], [145, .5], [157, .7], [175, .35], [181, .1], [195, .12], [195.6, 1], [208, .95], [228, .9], [232, .35], [256, .15], [273.8, 0]];
  function energy(t) {
    for (let i = 1; i < ENERGY.length; i++) if (t <= ENERGY[i][0]) { const [a, ea] = ENERGY[i - 1], [b, eb] = ENERGY[i]; return mix(ea, eb, smooth((t - a) / (b - a))); }
    return 0;
  }
  function lastBeat(t) { let lo = 0, hi = BEATS.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (BEATS[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function pulse(t, k = 5) { const i = lastBeat(t); return i < 0 ? 0 : Math.exp(-(t - BEATS[i]) * k); }

  // ───────────────────────── palette ─────────────────────────
  const COAT = ['#b3262e', '#e0a526', '#2c4f9e', '#2f8a57', '#c2602a', '#6e3a8c', '#3aa0c8'];
  const GOLD = '#f2c46b';
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }
  function mixHex(a, b, k) { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], k))).join(',')})`; }
  function drainColor(h, k, a = 1) { const [r, g, b] = hexRgb(h); const y = 0.3 * r + 0.59 * g + 0.11 * b; const d = mix(1, 0.45, k); return `rgba(${Math.round(mix(r, y, k) * d)},${Math.round(mix(g, y, k) * d)},${Math.round(mix(b, y, k) * d)},${a})`; }

  // ───────────────────────── canvas setup ─────────────────────────
  const canvas = document.getElementById('film');
  const ctx = canvas.getContext('2d');
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d');
  let scale = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.min(r.width * dpr, 1920);
    scale = px / W;
    canvas.width = buf.width = Math.round(W * scale);
    canvas.height = buf.height = Math.round(H * scale);
  }

  // Pre-baked randomness (deterministic, so every frame is a function of t).
  const R = rng(1225);
  const STARS = Array.from({ length: 700 }, () => ({ x: R() * W, y: R() * H * 0.8, r: Math.pow(R(), 3) * 2.2 + 0.3, p: R() * TAU, s: 0.5 + R() * 2 }));
  const grain = document.createElement('canvas');
  grain.width = grain.height = 256;
  { const g = grain.getContext('2d'), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = R() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }

  // ───────────────────────── drawing primitives ─────────────────────────
  const HE = '"Frank Ruhl Libre", "Noto Serif Hebrew", serif';
  const EN = '"Cormorant Garamond", "EB Garamond", Georgia, serif';

  function text(c, s, x, y, size, o = {}) {
    if (!s || (o.alpha ?? 1) <= 0.003) return;
    c.save();
    c.globalAlpha *= o.alpha ?? 1;
    c.font = `${o.italic ? 'italic ' : ''}${o.weight || 400} ${size}px ${o.he ? HE : EN}`;
    c.textAlign = o.align || 'center';
    c.textBaseline = 'middle';
    if (o.he) c.direction = 'rtl';
    if (o.spacing && 'letterSpacing' in c) c.letterSpacing = o.spacing + 'px';
    if (o.glow) { c.shadowColor = o.glowColor || o.color || '#fff'; c.shadowBlur = o.glow; }
    c.fillStyle = o.color || '#f4eee1';
    c.fillText(s, x, y);
    if (o.glow) { c.shadowBlur = o.glow * 0.4; c.fillText(s, x, y); }
    c.restore();
  }

  // A verse of Torah: Hebrew, English, citation.
  function epigraph(c, t, a, b, he, en, ref, y = 150) {
    const k = win(t, a, b, 1.6, 1.6);
    if (k <= 0) return;
    const rise = (1 - ss(t, a, a + 2.5)) * 14;
    text(c, he, W / 2, y + rise, 54, { he: 1, alpha: k, color: GOLD, glow: 18, glowColor: 'rgba(242,196,107,.6)' });
    text(c, en, W / 2, y + 62 + rise, 30, { italic: 1, alpha: k * 0.85, color: '#efe6d2' });
    text(c, ref, W / 2, y + 104 + rise, 18, { alpha: k * 0.55, color: '#d9c9a5', spacing: 4 });
  }

  function stars(c, t, alpha, o = {}) {
    if (alpha <= 0) return;
    c.save();
    const drift = o.drift ?? 0.6;
    for (const s of STARS) {
      const tw = 0.55 + 0.45 * Math.sin(t * s.s + s.p);
      c.globalAlpha = alpha * tw * (o.dim ?? 1);
      c.fillStyle = '#fff6e0';
      const x = (s.x + t * drift) % W;
      c.beginPath(); c.arc(x, s.y + (o.yoff || 0), s.r, 0, TAU); c.fill();
    }
    c.restore();
  }

  function glowDot(c, x, y, r, color, a = 1) {
    if (a <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a)); g.addColorStop(0.25, rgba(color, a * 0.45)); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  function dune(c, base, amp, freq, phase, color, seed = 0) {
    c.beginPath(); c.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += 12) {
      const y = base - amp * (0.6 * Math.sin(x * freq + phase) + 0.4 * noise1(x * freq * 1.7 + seed + phase * 0.3));
      c.lineTo(x, y);
    }
    c.lineTo(W + 10, H + 10); c.closePath(); c.fillStyle = color; c.fill();
  }

  function sky(c, stops) {
    const g = c.createLinearGradient(0, 0, 0, H);
    stops.forEach(([p, col]) => g.addColorStop(p, col));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  // A robed human silhouette standing on (x, y), h tall.
  function figure(c, x, y, h, o = {}) {
    c.save();
    c.translate(x, y);
    c.rotate(o.lean || 0);
    if (o.flip) c.scale(-1, 1);
    c.globalAlpha *= o.alpha ?? 1;
    const bob = o.walk ? Math.abs(Math.sin(o.walk)) * h * 0.02 : 0;
    const kneel = o.kneel || 0;
    const hh = h * (1 - kneel * 0.38);
    const body = new Path2D();
    const sw = h * 0.13, hw = h * (0.2 + kneel * 0.12), top = -hh * 0.84 - bob;
    const stride = o.walk ? Math.sin(o.walk) * h * 0.05 : 0;
    body.moveTo(-sw, top + h * 0.03);
    body.quadraticCurveTo(-sw * 1.25, top + hh * 0.35, -hw + stride, 0);
    body.lineTo(hw + stride, 0);
    body.quadraticCurveTo(sw * 1.25, top + hh * 0.35, sw, top + h * 0.03);
    body.quadraticCurveTo(0, top - h * 0.02, -sw, top + h * 0.03);
    const fill = o.color || '#0b0a0d';
    if (o.rim) {
      // rim light as a soft halo behind the body (shadowBlur on big paths is slow)
      const gy = top + hh * 0.35, gr = h * (0.55 + (o.rimBlur ?? 24) / 200);
      const g = c.createRadialGradient(0, gy, h * 0.1, 0, gy, gr);
      g.addColorStop(0, o.rim); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.save(); c.globalAlpha *= 0.55; c.fillStyle = g; c.beginPath(); c.ellipse(0, gy, gr * 0.6, gr, 0, 0, TAU); c.fill(); c.restore();
    }
    if (o.coat) {
      c.fillStyle = fill; c.fill(body);
      c.save(); c.clip(body);
      const n = 7, span = hh;
      for (let i = 0; i < n * 2; i++) {
        c.fillStyle = drainColor(COAT[i % n], o.drain || 0, 1);
        c.fillRect(-hw * 2, top + (i / (n * 2)) * span, hw * 4, span / (n * 2) + 1);
      }
      c.restore();
    } else { c.fillStyle = fill; c.fill(body); }
    // head
    const hr = h * 0.075;
    c.beginPath(); c.arc(0, top - hr * 0.95, hr, 0, TAU); c.fillStyle = o.headColor || fill; c.fill();
    if (o.headdress) { c.beginPath(); c.moveTo(-hr * 1.1, top - hr * 0.6); c.lineTo(-hr * 1.6, top + hr * 1.6); c.lineTo(hr * 1.6, top + hr * 1.6); c.lineTo(hr * 1.1, top - hr * 0.6); c.closePath(); c.fillStyle = o.headdress; c.fill(); c.beginPath(); c.arc(0, top - hr * 0.95, hr * 1.12, Math.PI, 0); c.fill(); }
    c.shadowBlur = 0;
    // staff
    if (o.staff) { c.strokeStyle = fill; c.lineWidth = h * 0.018; c.beginPath(); c.moveTo(-sw * 1.9, top + hh * 0.18); c.lineTo(-sw * 2.3, 0); c.stroke(); }
    // arms: raised (reaching) or open
    if (o.arms) {
      c.strokeStyle = fill; c.lineCap = 'round'; c.lineWidth = h * 0.05;
      const a = o.arms; // 0 down .. 1 up/out
      c.beginPath(); c.moveTo(-sw * 0.8, top + h * 0.06); c.lineTo(-sw * 0.8 - h * 0.22 * Math.cos(a * 1.2), top + h * 0.06 + h * 0.3 * (1 - a * 1.6) ); c.stroke();
      c.beginPath(); c.moveTo(sw * 0.8, top + h * 0.06); c.lineTo(sw * 0.8 + h * 0.22 * Math.cos(a * 1.2), top + h * 0.06 + h * 0.3 * (1 - a * 1.6)); c.stroke();
    }
    c.restore();
  }

  // The coat of many colors, laid flat. s = half-height.
  function coatPath(cx, cy, s) {
    const P = [[-0.12, -1], [-0.46, -0.93], [-0.98, -0.52], [-0.86, -0.34], [-0.42, -0.56], [-0.58, 1], [0.58, 1], [0.42, -0.56], [0.86, -0.34], [0.98, -0.52], [0.46, -0.93], [0.12, -1]];
    const p = new Path2D();
    p.moveTo(cx + P[0][0] * s, cy + P[0][1] * s);
    for (let i = 1; i < P.length; i++) p.lineTo(cx + P[i][0] * s, cy + P[i][1] * s);
    p.quadraticCurveTo(cx, cy - 0.82 * s, cx + P[0][0] * s, cy + P[0][1] * s);
    return p;
  }
  function coat(c, t, cx, cy, s, o = {}) {
    const path = coatPath(cx, cy, s);
    const N = 14, weave = o.weave ?? 1, drain = o.drain || 0, blood = o.blood || 0;
    c.save();
    if (o.glow) { c.shadowColor = rgba(GOLD, o.glow); c.shadowBlur = 60; c.fillStyle = '#120c08'; c.fill(path); c.shadowBlur = 0; }
    c.clip(path);
    c.fillStyle = '#140f0b'; c.fillRect(cx - s * 1.1, cy - s * 1.1, s * 2.2, s * 2.2);
    for (let i = 0; i < N; i++) {
      const reveal = clamp(weave * N - i);
      if (reveal <= 0) continue;
      const y0 = cy - s + (i / N) * 2 * s, bh = (2 * s) / N;
      const dk = clamp(drain * N - (N - 1 - i));
      const col = COAT[i % 7];
      const x1 = cx - s * 1.05 + reveal * s * 2.1;
      c.fillStyle = drainColor(col, dk, 1);
      c.fillRect(cx - s * 1.05, y0, x1 - (cx - s * 1.05), bh + 0.5);
      // threads
      c.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) {
        c.strokeStyle = k % 2 ? 'rgba(255,240,210,.12)' : 'rgba(0,0,0,.18)';
        c.beginPath();
        const yy = y0 + (k + 0.5) * bh / 6;
        for (let x = cx - s * 1.05; x < x1; x += 14) c.lineTo(x, yy + Math.sin(x * 0.09 + k + i) * 1.4);
        c.stroke();
      }
      // the shuttle: a bright point where the thread is being woven
      if (reveal < 1) glowDot(c, x1, y0 + bh / 2, 30, '#fff1c9', 0.9);
    }
    if (blood > 0) {
      for (let k = 0; k < 26; k++) {
        const bx = cx + (hash(k + 3) - 0.5) * s * 1.6, by = cy + s - hash(k + 40) * s * 2 * blood;
        const r = s * (0.18 + hash(k + 77) * 0.35) * clamp(blood * 1.4);
        const g = c.createRadialGradient(bx, by, 0, bx, by, r);
        g.addColorStop(0, 'rgba(90,4,8,.92)'); g.addColorStop(0.6, 'rgba(120,8,12,.55)'); g.addColorStop(1, 'rgba(120,8,12,0)');
        c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill();
      }
    }
    if (o.tear) {
      c.strokeStyle = `rgba(5,3,3,${o.tear})`; c.lineWidth = 7;
      for (let k = 0; k < 4; k++) { c.beginPath(); let x = cx + (hash(k + 9) - 0.5) * s, y = cy - s * 0.3 + hash(k + 19) * s * 0.6; c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += 18 + hash(k * 7 + j) * 20; y += (hash(k * 13 + j) - 0.5) * 50; c.lineTo(x, y); } c.stroke(); }
    }
    c.restore();
    c.save(); c.strokeStyle = 'rgba(255,230,190,.18)'; c.lineWidth = 2; c.stroke(path); c.restore();
  }

  function camel(c, x, y, s, phase, color) {
    c.save(); c.translate(x, y); c.fillStyle = color; c.strokeStyle = color; c.lineCap = 'round';
    c.lineWidth = s * 0.09;
    for (let i = 0; i < 4; i++) {
      const lx = (i < 2 ? -0.35 : 0.35) * s + (i % 2) * s * 0.12;
      const sw = Math.sin(phase + i * Math.PI * 0.5) * s * 0.12;
      c.beginPath(); c.moveTo(lx, -s * 0.75); c.lineTo(lx + sw, 0); c.stroke();
    }
    c.beginPath(); c.ellipse(0, -s * 0.85, s * 0.55, s * 0.22, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(-s * 0.05, -s * 1.05, s * 0.26, s * 0.22, 0, Math.PI, 0); c.fill();
    c.lineWidth = s * 0.13;
    c.beginPath(); c.moveTo(s * 0.48, -s * 0.88); c.quadraticCurveTo(s * 0.8, -s * 0.9, s * 0.78, -s * 1.35); c.stroke();
    c.beginPath(); c.ellipse(s * 0.88, -s * 1.38, s * 0.16, s * 0.08, 0.2, 0, TAU); c.fill();
    c.restore();
  }

  function rays(c, x, y, n, len, color, a, rot = 0, spread = TAU) {
    if (a <= 0) return;
    c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const ang = rot + (i / n) * spread - spread / 2 + (spread === TAU ? 0 : 0);
      const w = 0.035 + 0.03 * hash(i + 5);
      const g = c.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len);
      g.addColorStop(0, rgba(color, a * (0.5 + 0.5 * hash(i)))); g.addColorStop(1, rgba(color, 0));
      c.fillStyle = g;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, len, ang - w, ang + w); c.closePath(); c.fill();
    }
    c.restore();
  }

  function embers(c, t, n, color, a, o = {}) {
    if (a <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const life = 6 + hash(i) * 6, ph = (t / life + hash(i + 100)) % 1;
      const x = hash(i + 200) * W + Math.sin(t * 0.7 + i) * 40 * (o.sway ?? 1);
      const y = (o.down ? -20 + ph * (H + 40) : H + 20 - ph * (H + 40) * (o.rise ?? 1));
      const r = 1 + hash(i + 300) * (o.size ?? 3);
      c.globalAlpha = a * Math.sin(ph * Math.PI);
      c.fillStyle = Array.isArray(color) ? color[i % color.length] : color;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.restore();
  }

  // ───────────────────────── scenes ─────────────────────────
  // Each scene draws the whole frame for its window. Overlapping windows crossfade.

  // 0 · Prologue: the desert at night. A boy on a far dune.
  function sPrologue(c, t) {
    const cam = 1 + ss(t, 0, 50) * 0.12;
    sky(c, [[0, '#04050c'], [0.55, '#0c1230'], [0.8, '#2a2340'], [1, '#3b2a33']]);
    c.save(); c.translate(W / 2, H * 0.7); c.scale(cam, cam); c.translate(-W / 2, -H * 0.7);
    stars(c, t, ss(t, 1, 12), { drift: 0.4 });
    // the twelve, brighter: Jacob's sons as a constellation-in-waiting
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2, x = W / 2 + Math.cos(a) * 300, y = 300 + Math.sin(a) * 150;
      glowDot(c, x, y, 26 + (i === 10 ? 20 : 0), i === 10 ? '#ffe6a8' : '#cfe0ff', ss(t, 14 + i * 0.6, 18 + i * 0.6) * 0.8);
    }
    dune(c, 830, 60, 0.0021, 1.0 + t * 0.004, '#1a1424', 3);
    // the boy, small and bright, on the ridge
    figure(c, 1260, 792 - 18, 64, { coat: 1, color: '#211826', alpha: ss(t, 6, 14), rim: rgba(GOLD, 0.6) });
    dune(c, 930, 70, 0.0016, 2.3 - t * 0.006, '#120d18', 9);
    dune(c, 1040, 60, 0.0012, 4.1 + t * 0.008, '#08060b', 17);
    c.restore();
    embers(c, t, 90, '#e8d3b0', 0.25 * ss(t, 2, 10), { down: 0, rise: 0.25, size: 1.4, sway: 3 });
    text(c, 'הִנֵּנִי', W / 2, 430, 120, { he: 1, alpha: win(t, 7, 19, 3, 3) * 0.75, color: '#f6e7c4', glow: 40, glowColor: 'rgba(255,220,150,.7)' });
    text(c, 'Here I am.  — Genesis 37:13', W / 2, 525, 28, { italic: 1, alpha: win(t, 9, 19, 3, 3) * 0.7 });
    const tk = win(t, 21, 45, 3, 3);
    text(c, 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ', W / 2, 420, 96, { he: 1, alpha: tk, color: GOLD, glow: 36, glowColor: 'rgba(242,196,107,.65)' });
    text(c, 'I  AM  LOOKING  FOR  MY  BROTHERS', W / 2, 520, 40, { alpha: tk, weight: 600, spacing: 8 });
    text(c, 'Joseph · Jacob · and the rest of the brothers', W / 2, 580, 26, { italic: 1, alpha: win(t, 25, 45, 3, 3) * 0.7 });
    text(c, 'a music video made only of code', W / 2, 640, 20, { alpha: win(t, 30, 45, 3, 3) * 0.5, spacing: 6 });
  }

  // 1 · The coat: Jacob weaves love he can't say aloud. Shadows creep in.
  function sCoat(c, t) {
    sky(c, [[0, '#0d0806'], [1, '#1d120b']]);
    const lamp = 0.85 + 0.15 * noise1(t * 3);
    glowDot(c, W / 2, 560, 900 * lamp, '#6b3a14', 0.55);
    glowDot(c, 330, 860, 260 * lamp, '#ffb35c', 0.5);
    // the shadows of ten brothers, sliding in from the edges as he sings "the shadow on the others' face"
    const sh = ss(t, 63.5, 72);
    c.save(); c.fillStyle = 'rgba(0,0,0,.75)';
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1, k = i >> 1;
      const x0 = W / 2 + side * (W * 0.62 - sh * (180 + k * 30));
      c.save(); c.translate(x0, H); c.rotate(side * (0.2 + k * 0.12)); c.scale(1, 3.2);
      c.beginPath(); c.ellipse(0, -110, 34, 110, 0, 0, TAU); c.fill();
      c.beginPath(); c.arc(0, -232, 26, 0, TAU); c.fill();
      c.restore();
    }
    c.restore();
    const weave = ss(t, 48, 66);
    const br = 1 + pulse(t, 3) * 0.01;
    c.save(); c.translate(W / 2, 600); c.scale(br, br); c.translate(-W / 2, -600);
    coat(c, t, W / 2, 610, 300, { weave, glow: 0.25 + 0.2 * weave });
    c.restore();
    embers(c, t, 50, '#ffd59a', 0.45, { rise: 0.5, size: 2 });
    epigraph(c, t, 50, 63, 'וְיִשְׂרָאֵל אָהַב אֶת־יוֹסֵף מִכָּל־בָּנָיו', 'Now Israel loved Joseph more than all his sons', 'GENESIS 37:3', 120);
    epigraph(c, t, 64, 74.5, 'וְעָשָׂה לוֹ כְּתֹנֶת פַּסִּים', 'and he made him a coat of many colors', 'GENESIS 37:3', 120);
  }

  // 2 · The dream, then the brothers in a red dusk.
  function sDream(c, t) {
    const dusk = ss(t, 84, 88);
    sky(c, [[0, '#050716'], [0.6, '#151a3b'], [1, '#2b1d3a']]);
    if (dusk > 0) { c.save(); c.globalAlpha = dusk; sky(c, [[0, '#14060a'], [0.5, '#5c1414'], [0.78, '#c4451c'], [1, '#2a0a08']]); c.restore(); }
    const dreamA = 1 - dusk;
    if (dreamA > 0) {
      c.save(); c.globalAlpha = dreamA;
      stars(c, t, 0.6, { drift: 0.2 });
      const cx = W / 2, cy = 430, bow = ss(t, 75, 79);
      // sun, moon and eleven stars bow to the twelfth
      glowDot(c, cx, cy, 120, '#fff3cf', 0.9);
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * TAU + t * 0.05, rr = mix(330, 200, bow);
        const x = cx + Math.cos(a) * rr * 1.5, y = cy + Math.sin(a) * rr * 0.75 + bow * 40;
        const col = i === 0 ? '#ffb347' : i === 1 ? '#dfe8ff' : '#c9d8ff';
        glowDot(c, x, y, i < 2 ? 70 : 34, col, 0.85 * (1 - bow * 0.35));
      }
      // sheaves
      const sb = ss(t, 79.5, 83);
      if (t > 78) {
        for (let i = 0; i < 12; i++) {
          const center = i === 6, x = 260 + i * 128, base = 960;
          const lean = center ? 0 : (x < W / 2 + 10 ? 1 : -1) * sb * 0.45;
          c.save(); c.translate(x, base); c.rotate(lean);
          c.strokeStyle = center ? '#f2c46b' : '#a9884a'; c.lineWidth = 3; c.globalAlpha = dreamA * ss(t, 78, 80);
          for (let k = -5; k <= 5; k++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(k * 3, -80, k * 7, -170 - Math.abs(k) * -4); c.stroke(); }
          c.fillStyle = c.strokeStyle; for (let k = -5; k <= 5; k++) for (let g = 0; g < 5; g++) { c.beginPath(); c.ellipse(k * 7 + k * g * 0.6, -175 - g * 12 - (5 - Math.abs(k)) * 3, 3.5, 7, k * 0.08, 0, TAU); c.fill(); }
          c.lineWidth = 6; c.beginPath(); c.moveTo(-14, -60); c.lineTo(14, -60); c.stroke();
          c.restore();
        }
      }
      c.restore();
      text(c, 'וְהִנֵּה הַשֶּׁמֶשׁ וְהַיָּרֵחַ וְאַחַד עָשָׂר כּוֹכָבִים מִשְׁתַּחֲוִים לִי', W / 2, 120, 44, { he: 1, alpha: win(t, 74, 84, 1.5, 1.5) * dreamA, color: GOLD, glow: 16 });
      text(c, 'the sun, the moon and eleven stars were bowing down to me  ·  GENESIS 37:9', W / 2, 180, 24, { italic: 1, alpha: win(t, 74.5, 84, 1.5, 1.5) * 0.75 * dreamA });
    }
    if (dusk > 0) {
      c.save(); c.globalAlpha = dusk;
      glowDot(c, W / 2, 760, 520, '#ff6a2a', 0.5 + pulse(t) * 0.15);
      dune(c, 860, 30, 0.002, 0.5, '#1a0606', 4);
      // ten brothers, tall and dark; Joseph small, bright, apart
      const step = ss(t, 86, 97);
      for (let i = 0; i < 10; i++) {
        const x = 300 + i * 115 + Math.sin(i * 7) * 14, hgt = 330 + hash(i) * 50;
        figure(c, x, 870, hgt, { color: '#070304', lean: (hash(i + 4) - 0.5) * 0.06 + step * 0.04, rim: 'rgba(255,90,40,.55)' });
      }
      figure(c, 1660 - step * 40, 870, 200, { coat: 1, color: '#1b1012', rim: rgba(GOLD, 0.8) });
      c.restore();
      embers(c, t, 120, ['#ff7a2a', '#ffb04a', '#ff3b1c'], ss(t, 90, 93) * 0.9, { rise: 0.9, size: 3 });
      epigraph(c, t, 86, 98, 'וְלֹא יָכְלוּ דַּבְּרוֹ לְשָׁלֹם', 'and they could not speak a peaceful word to him', 'GENESIS 37:4', 110);
    }
  }

  // 3 · The field: Joseph wanders; a stranger of light asks what he seeks.
  function sField(c, t) {
    sky(c, [[0, '#0b0f1e'], [0.55, '#3b3350'], [0.75, '#a2675a'], [1, '#2a2120']]);
    glowDot(c, 1400, 700, 380, '#ffb58a', 0.35);
    // grass
    c.save(); c.strokeStyle = '#151016'; c.lineWidth = 2;
    for (let i = 0; i < 420; i++) {
      const x = hash(i) * W, h = 30 + hash(i + 7) * 70, sway = Math.sin(t * 1.3 + x * 0.01) * 10;
      c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + sway * 0.5, H - h * 0.6 - 140, x + sway, H - h - 150); c.stroke();
    }
    c.restore();
    dune(c, 930, 20, 0.003, 1, '#151016', 2);
    const p = seg(t, 97, 107);
    figure(c, mix(300, 900, p), 925, 230, { coat: 1, color: '#1a1214', walk: t * 5, rim: rgba(GOLD, 0.5) });
    const sa = win(t, 98.5, 106.5, 2, 1.5);
    if (sa > 0) {
      glowDot(c, 1180, 760, 260, '#cfe2ff', 0.55 * sa);
      figure(c, 1180, 925, 300, { color: 'rgba(225,236,255,.9)', alpha: sa * 0.85, rim: '#cfe2ff', rimBlur: 60 });
    }
    epigraph(c, t, 98, 106.5, 'מַה־תְּבַקֵּשׁ', '“What are you looking for?”', 'GENESIS 37:15', 130);
  }

  // 4 · The pit, seen from the bottom. Then the threads of the coat go searching.
  function sPit(c, t) {
    const out = ss(t, 117, 121);
    const e = energy(t), pb = pulse(t, 4);
    c.fillStyle = '#030203'; c.fillRect(0, 0, W, H);
    if (out < 1) {
      c.save(); c.globalAlpha = 1 - out;
      const cx = W / 2, cy = 330 + ss(t, 106, 117) * 30, r = 230 + ss(t, 106, 117) * 40;
      // walls: rings of stone
      for (let k = 18; k >= 0; k--) {
        const rr = r + k * 70;
        c.fillStyle = `rgb(${18 + (18 - k) * 2},${14 + (18 - k) * 1.5},${12 + (18 - k)})`;
        c.beginPath(); c.ellipse(cx, cy + k * 30, rr * 1.15, rr, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3;
        for (let j = 0; j < 14; j++) { const a = hash(k * 20 + j) * TAU; c.beginPath(); c.ellipse(cx, cy + k * 30, rr * 1.15, rr, 0, a, a + 0.25); c.stroke(); }
      }
      // the mouth: sky
      c.save(); c.beginPath(); c.ellipse(cx, cy, r * 1.15, r, 0, 0, TAU); c.clip();
      sky(c, [[0, '#1b2b5c'], [0.4, '#4c6ea8'], [1, '#c9d6ea']]);
      stars(c, t, 0.4, { drift: 0.1 });
      c.restore();
      rays(c, cx, cy, 16, 1100, '#cfe0ff', (0.12 + pb * 0.12) * (0.5 + e), Math.PI / 2, 0.9);
      // ten heads looking down over the rim
      for (let i = 0; i < 10; i++) {
        const a = Math.PI + 0.25 + (i / 9) * (Math.PI - 0.5);
        const hx = cx + Math.cos(a) * r * 1.1, hy = cy + Math.sin(a) * r * 0.96;
        c.save(); c.translate(hx, hy); c.rotate(a + Math.PI / 2);
        c.fillStyle = '#050405'; c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(0, -48, 70, 34, 0, 0, TAU); c.fill();
        c.restore();
      }
      // a hand reaching up
      c.save(); c.fillStyle = '#0a0708'; c.strokeStyle = '#0a0708'; c.lineCap = 'round';
      const reach = ss(t, 107, 113) * 120 + Math.sin(t * 2) * 6;
      c.lineWidth = 70; c.beginPath(); c.moveTo(W / 2 + 40, H + 60); c.lineTo(W / 2 + 10, H - 200 - reach); c.stroke();
      c.lineWidth = 18; for (let f = 0; f < 4; f++) { c.beginPath(); c.moveTo(W / 2 + 10 + (f - 1.5) * 18, H - 220 - reach); c.lineTo(W / 2 + 10 + (f - 1.5) * 26, H - 300 - reach - (f === 1 || f === 2 ? 20 : 0)); c.stroke(); }
      c.restore();
      // dust in the light
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 160; i++) { const x = cx + (hash(i) - 0.5) * 700, y = (hash(i + 9) * H + t * 20 * (0.3 + hash(i + 5))) % H; c.globalAlpha = 0.25 * hash(i + 3); c.fillStyle = '#e8eeff'; c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); }
      c.restore();
      c.restore();
      epigraph(c, t, 114, 119.5, 'וְהַבּוֹר רֵק אֵין בּוֹ מָיִם', 'the pit was empty; there was no water in it', 'GENESIS 37:24', 760);
    }
    if (out > 0) {
      c.save(); c.globalAlpha = out;
      sky(c, [[0, '#02030a'], [0.7, '#0b1030'], [1, '#1b1230']]);
      stars(c, t, 0.9, { drift: 2 });
      dune(c, 980, 50, 0.002, t * 0.05, '#07050a', 3);
      // twelve ribbons of the coat, flying out over the desert searching
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const col = COAT[i % 7], head = ss(t, 118 + hash(i) * 2, 125 + hash(i) * 3);
        const side = i % 2 ? 1 : -1, spread = 0.25 + (i >> 1) * 0.15;
        c.beginPath();
        for (let u = 0; u <= head; u += 0.01) {
          const x = W / 2 + side * (u * 1100 * spread + Math.sin(u * 7 + t * 1.6 + i) * 90 * u);
          const y = 1000 - u * 820 + Math.cos(u * 5 + t + i) * 40 * u;
          u === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
        }
        c.strokeStyle = rgba(col, 0.18); c.lineWidth = 26 + pb * 14; c.stroke();
        c.strokeStyle = rgba(col, 0.85); c.lineWidth = 5 + pb * 5; c.stroke();
        if (head > 0.02) { const u = head; glowDot(c, W / 2 + side * (u * 1100 * spread + Math.sin(u * 7 + t * 1.6 + i) * 90 * u), 1000 - u * 820 + Math.cos(u * 5 + t + i) * 40 * u, 40, col, 0.9); }
      }
      c.restore();
      epigraph(c, t, 124, 132, 'וַיַּשְׁלִכוּ אֹתוֹ הַבֹּרָה', 'and they threw him into the pit', 'GENESIS 37:24', 120);
    }
    const hk = win(t, 109.8, 114, 0.4, 1.2);
    text(c, 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ', W / 2, 540, 130 + pb * 6, { he: 1, alpha: hk, color: '#fff2cf', glow: 60, glowColor: 'rgba(255,210,130,.9)' });
  }

  // 5 · Sold: a caravan to Egypt at sunset; twenty pieces of silver.
  function sSold(c, t) {
    sky(c, [[0, '#1a0b1f'], [0.45, '#6b1f3a'], [0.72, '#e4793a'], [1, '#341316']]);
    glowDot(c, 1350, 690, 300, '#ffd38a', 0.9);
    c.save(); c.fillStyle = '#ffe1a6'; c.globalAlpha = 0.95; c.beginPath(); c.arc(1350, 690, 120, 0, TAU); c.fill(); c.restore();
    // pyramids on the horizon
    c.fillStyle = '#3a1520';
    [[1560, 760, 170], [1740, 760, 120], [1430, 760, 80]].forEach(([x, y, s]) => { c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * 0.9); c.lineTo(x + s, y); c.fill(); });
    dune(c, 790, 25, 0.0022, 0.2, '#2a0f16', 5);
    dune(c, 900, 40, 0.0018, 1.1, '#150709', 8);
    const p = seg(t, 130, 147);
    for (let i = 0; i < 5; i++) camel(c, mix(-200, 900, p) + i * 190, 880, 120, t * 4 + i, '#0b0406');
    // Joseph, bound, walking behind the last camel, looking back
    figure(c, mix(-200, 900, p) - 140, 880, 150, { coat: 0, color: '#0b0406', walk: t * 4.2, lean: -0.06, flip: 1 });
    // silver
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) {
      const tt = t - 133 - i * 0.25; if (tt < 0) continue;
      const y = Math.min(150 + tt * tt * 180, 960 - hash(i) * 30), x = 420 + hash(i + 4) * 160;
      c.globalAlpha = 0.9 * (1 - seg(t, 141, 145));
      c.fillStyle = '#e7ecf4'; c.beginPath(); c.ellipse(x, y, 12 * Math.abs(Math.cos(tt * 8 + i)) + 2, 12, 0, 0, TAU); c.fill();
    }
    c.restore();
    epigraph(c, t, 132, 145, 'וַיִּמְכְּרוּ אֶת־יוֹסֵף לַיִּשְׁמְעֵאלִים בְּעֶשְׂרִים כָּסֶף', 'and they sold Joseph to the Ishmaelites for twenty pieces of silver', 'GENESIS 37:28', 120);
  }

  // 6 · Jacob is brought the coat. Rain. Every color drains away.
  function sGrief(c, t) {
    sky(c, [[0, '#06070a'], [1, '#14161c']]);
    glowDot(c, W / 2, 520, 700, '#2a3140', 0.6);
    const blood = ss(t, 145.5, 150), drain = ss(t, 153.6, 157.2);
    coat(c, t, W / 2, 530, 230, { weave: 1, blood, drain, tear: ss(t, 148.5, 151) * 0.9 });
    // Jacob on his knees below it
    figure(c, W / 2, 1010, 300, { color: '#030304', kneel: 1, lean: Math.sin(t * 1.3) * 0.02, rim: 'rgba(150,170,200,.35)', arms: 0.35 });
    // rain
    c.save(); c.strokeStyle = 'rgba(170,190,220,.28)'; c.lineWidth = 1.5;
    for (let i = 0; i < 260; i++) { const x = (hash(i) * W + t * 60) % W, y = (hash(i + 50) * H + t * 1400 * (0.7 + hash(i + 3) * 0.6)) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 38); c.stroke(); }
    c.restore();
    epigraph(c, t, 146, 152, 'טָרֹף טֹרַף יוֹסֵף', 'Joseph has surely been torn to pieces', 'GENESIS 37:33', 100);
    epigraph(c, t, 152, 158, 'וַיְמָאֵן לְהִתְנַחֵם', 'and he refused to be comforted', 'GENESIS 37:35', 100);
  }

  // 7 · Judah before the viceroy of Egypt.
  function sJudah(c, t) {
    const pb = pulse(t, 6), shake = ss(t, 168, 175) * 4;
    sky(c, [[0, '#0d0703'], [1, '#2a1706']]);
    glowDot(c, 1420, 430, 650, '#d79a34', 0.45 + pb * 0.1);
    // columns
    for (let i = 0; i < 7; i++) {
      const x = 110 + i * 290, lit = 0.25 + 0.25 * hash(i) + pb * 0.15;
      const g = c.createLinearGradient(x - 50, 0, x + 50, 0); g.addColorStop(0, '#120a03'); g.addColorStop(0.5, `rgba(${Math.round(120 * lit + 40)},${Math.round(80 * lit + 25)},20,1)`); g.addColorStop(1, '#120a03');
      c.fillStyle = g; c.fillRect(x - 50, 120, 100, 840);
      c.fillStyle = '#1e1206'; c.fillRect(x - 75, 100, 150, 40); c.fillRect(x - 70, 940, 140, 40);
    }
    c.fillStyle = '#0a0602'; c.fillRect(0, 960, W, 120);
    // dais and the viceroy
    c.fillStyle = '#1b1106'; c.fillRect(1240, 820, 420, 140); c.fillRect(1200, 900, 500, 60);
    const vx = 1450 + (hash(Math.floor(t * 30)) - 0.5) * shake;
    figure(c, vx, 820, 380, { color: '#efe4c8', headdress: '#c99a2e', rim: 'rgba(255,210,120,.6)', rimBlur: 40 });
    // the silver cup
    glowDot(c, 1330, 805, 40, '#eef3ff', 0.7 + pb * 0.3);
    // Judah steps forward, kneels; Benjamin behind; the brothers behind him
    const step = ss(t, 157, 164), kneel = ss(t, 164, 168);
    for (let i = 0; i < 9; i++) figure(c, 140 + i * 70, 960, 250 + hash(i) * 30, { color: '#070402', alpha: 0.9 });
    figure(c, 720, 960, 240, { color: '#0a0604', rim: 'rgba(255,190,90,.5)' });
    figure(c, mix(820, 1020, step), 960, 330, { color: '#0a0604', kneel, lean: kneel * 0.15, arms: mix(0.2, 0.8, step), rim: 'rgba(255,190,90,.6)' });
    epigraph(c, t, 158.5, 175.5, 'כִּי־אֵיךְ אֶעֱלֶה אֶל־אָבִי וְהַנַּעַר אֵינֶנּוּ אִתִּי', 'For how can I go up to my father if the boy is not with me?', 'GENESIS 44:34', 100);
  }

  // 8 · "Send everyone away." The hall empties; silence; one tear.
  function sAlone(c, t) {
    const dark = ss(t, 176, 193);
    sky(c, [[0, '#0a0603'], [1, '#1a0f05']]);
    glowDot(c, W / 2, 560, mix(800, 300, dark), '#b9822c', mix(0.4, 0.25, dark));
    // the crowd of Egypt leaves, one by one
    for (let i = 0; i < 40; i++) {
      const leave = ss(t, 176 + hash(i) * 10, 178 + hash(i) * 10);
      const x = (hash(i + 11) * W) + (hash(i + 12) > 0.5 ? 1 : -1) * leave * 600;
      figure(c, x, 960 - hash(i + 2) * 60, 160 + hash(i + 3) * 60, { color: '#0d0804', alpha: (1 - leave) * 0.85 });
    }
    // the eleven, and him
    for (let i = 0; i < 11; i++) figure(c, 260 + i * 80, 970, 230 + hash(i + 30) * 30, { color: '#050302', alpha: 1 - dark * 0.4 });
    const tremble = (noise1(t * 14) * 3) * ss(t, 184, 192);
    figure(c, 1480 + tremble, 970, 330, { color: '#efe4c8', headdress: '#c99a2e', alpha: 1 - dark * 0.3, rim: 'rgba(255,210,120,.5)', lean: ss(t, 188, 194) * 0.08 });
    // vignette closes
    const v = c.createRadialGradient(W / 2, H / 2, mix(900, 200, dark), W / 2, H / 2, mix(1300, 700, dark));
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.97)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    // a heartbeat
    const hb = pulse(t, 9) * ss(t, 184, 195);
    c.fillStyle = `rgba(120,10,10,${hb * 0.15})`; c.fillRect(0, 0, W, H);
    // one tear
    const tt = t - 192.4;
    if (tt > 0 && tt < 3.2) { const y = 420 + tt * tt * 160; c.save(); c.fillStyle = '#dfe9ff'; c.shadowColor = '#cfe0ff'; c.shadowBlur = 25; c.beginPath(); c.moveTo(W / 2, y - 26); c.quadraticCurveTo(W / 2 + 14, y, W / 2, y + 10); c.quadraticCurveTo(W / 2 - 14, y, W / 2, y - 26); c.fill(); c.restore(); }
    epigraph(c, t, 177, 188, 'הוֹצִיאוּ כָל־אִישׁ מֵעָלָי', 'Send everyone away from me', 'GENESIS 45:1', 140);
    epigraph(c, t, 188.5, 195.3, 'וַיִּתֵּן אֶת־קֹלוֹ בִּבְכִי', 'and he wept aloud', 'GENESIS 45:2', 140);
  }

  // 9 · Ani Yosef. Light. Every color comes back.
  function sReveal(c, t) {
    const k = seg(t, 195.5, 208), pb = pulse(t, 4);
    c.fillStyle = '#060409'; c.fillRect(0, 0, W, H);
    rays(c, W / 2, H / 2, 28, 1500, '#ffe2a6', 0.35 * (1 - k * 0.5) + pb * 0.15, t * 0.05);
    // the colors fly back into the coat
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 420; i++) {
      const a = hash(i) * TAU, d0 = 1300 + hash(i + 1) * 600, d = d0 * (1 - smooth(clamp((t - 195.7 - hash(i + 2) * 3) / 4)));
      const x = W / 2 + Math.cos(a) * d, y = 560 + Math.sin(a) * d * 0.7;
      c.globalAlpha = 0.7; c.fillStyle = COAT[i % 7];
      c.beginPath(); c.arc(x, y, 2 + hash(i + 3) * 4, 0, TAU); c.fill();
    }
    c.restore();
    const ca = ss(t, 198, 203);
    if (ca > 0) { c.save(); c.globalAlpha = ca; coat(c, t, W / 2, 575, 245, { weave: 1, glow: 0.8 }); c.restore(); }
    // shockwave rings
    for (let r = 0; r < 4; r++) {
      const tt = t - 195.6 - r * 0.35; if (tt < 0 || tt > 3) continue;
      c.save(); c.strokeStyle = `rgba(255,236,200,${0.6 * (1 - tt / 3)})`; c.lineWidth = 6 * (1 - tt / 3) + 1;
      c.beginPath(); c.ellipse(W / 2, H / 2, tt * 700, tt * 450, 0, 0, TAU); c.stroke(); c.restore();
    }
    const flash = Math.exp(-Math.max(0, t - 195.6) * 2.2) * (t >= 195.55 ? 1 : 0);
    if (flash > 0.01) { c.fillStyle = `rgba(255,248,232,${flash})`; c.fillRect(0, 0, W, H); }
    const sh = Math.exp(-Math.max(0, t - 195.6) * 1.5) * 10;
    text(c, 'אֲנִי יוֹסֵף', W / 2 + (hash(Math.floor(t * 40)) - 0.5) * sh, 250, 190, { he: 1, weight: 700, alpha: win(t, 195.5, 207, 0.15, 2), color: '#fff3d4', glow: 70, glowColor: 'rgba(255,200,110,.95)' });
  }

  // 10 · The twelve, together. Threads of color bind brother to brother.
  function sBrothers(c, t) {
    const pb = pulse(t, 4), e = energy(t);
    const dawn = ss(t, 208, 232);
    sky(c, [[0, '#0a0d2a'], [0.5, '#2a2a5c'], [0.78, mixHex('#7a4a7a', '#e59a5a', dawn)], [1, '#2a1a20']]);
    glowDot(c, W / 2, 900, 900, '#ffb36a', 0.35 + dawn * 0.35 + pb * 0.1);
    stars(c, t, 0.7 * (1 - dawn * 0.7), { drift: 0.3 });
    // twelve stars align into a ring
    const ring = ss(t, 223.5, 227);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      const x0 = 200 + hash(i + 60) * 1520, y0 = 80 + hash(i + 61) * 260;
      const x = mix(x0, W / 2 + Math.cos(a) * 330, ring), y = mix(y0, 300 + Math.sin(a) * 170, ring);
      glowDot(c, x, y, 40 + ring * 30 + pb * 10, i === 10 ? '#ffe6a8' : '#dfe8ff', 0.9);
    }
    if (ring > 0) { c.save(); c.globalAlpha = ring * 0.6; c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.ellipse(W / 2, 300, 330, 170, 0, 0, TAU); c.stroke(); c.restore(); }
    dune(c, 950, 30, 0.002, 0.3, '#120a10', 6);
    // twelve figures drawing together
    const close = ss(t, 209, 226);
    const gap = mix(140, 92, close);
    const xs = [];
    for (let i = 0; i < 12; i++) xs.push(W / 2 + (i - 5.5) * gap);
    // threads hand to hand
    const thr = ss(t, 210, 222);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 11; i++) {
      const k = clamp(thr * 11 - i); if (k <= 0) continue;
      const x1 = xs[i] + 20, x2 = mix(x1, xs[i + 1] - 20, k), y = 830 + Math.sin(t * 2 + i) * 6;
      c.beginPath(); c.moveTo(x1, y); c.quadraticCurveTo((x1 + x2) / 2, y + 20, x2, y);
      c.strokeStyle = rgba(COAT[i % 7], 0.2); c.lineWidth = 22 + pb * 8; c.stroke();
      c.strokeStyle = COAT[i % 7]; c.lineWidth = 5 + pb * 4; c.stroke();
    }
    c.restore();
    for (let i = 0; i < 12; i++) {
      const jo = i === 5; // Joseph, among them at last
      figure(c, xs[i], 950, jo ? 270 : 250 + hash(i + 70) * 40, { coat: jo, color: '#0b0709', lean: (i - 5.5) * -0.012 * close, rim: jo ? rgba(GOLD, 0.9) : rgba('#ffb36a', 0.35 + dawn * 0.4), arms: 0.3 + close * 0.2 });
    }
    embers(c, t, 140, COAT, 0.55 * e, { rise: 0.8, size: 3 });
    epigraph(c, t, 214, 222.5, 'וְאַתֶּם חֲשַׁבְתֶּם עָלַי רָעָה אֱלֹהִים חֲשָׁבָהּ לְטֹבָה', 'You meant evil against me; God meant it for good', 'GENESIS 50:20', 110);
    const hk = win(t, 211.2, 214.6, 0.4, 1);
    text(c, 'אֶת־אַחַי אָנֹכִי מְבַקֵּשׁ', W / 2, 150, 104 + pb * 5, { he: 1, alpha: hk, color: '#fff2cf', glow: 50 });
  }

  // 11 · Goshen. An old man, a staff, a son running. "Now I can die."
  function sJacob(c, t) {
    const sun = ss(t, 230, 252);
    sky(c, [[0, '#2a2342'], [0.5, '#c0706a'], [0.75, '#ffcf8a'], [1, '#5a3a2a']]);
    glowDot(c, W / 2, mix(900, 640, sun), 900, '#fff0c8', 0.75);
    rays(c, W / 2, mix(900, 640, sun), 24, 1400, '#fff3d6', 0.15 + sun * 0.12, -Math.PI / 2, Math.PI * 1.2);
    dune(c, 900, 18, 0.002, 0.7, '#4a2a22', 4);
    dune(c, 980, 26, 0.0016, 2.1, '#22130f', 9);
    const meet = ss(t, 231, 239);
    const jx = mix(1700, 1035, meet), ax = 880;
    const hug = ss(t, 238, 242);
    figure(c, ax + hug * 20, 975, 300, { color: '#120807', staff: 1, lean: mix(0.12, -0.05, hug), rim: 'rgba(255,220,160,.6)', arms: hug * 0.6 });
    figure(c, jx - hug * 30, 975, 330, { color: '#120807', coat: 1, walk: meet < 1 ? t * 7 : 0, lean: mix(-0.05, -0.16, hug), rim: 'rgba(255,220,160,.8)', arms: hug * 0.7 });
    if (hug > 0) glowDot(c, 950, 780, 300, '#fff4d8', hug * 0.5 + pulse(t, 2) * 0.1);
    epigraph(c, t, 232.5, 244, 'אָמוּתָה הַפָּעַם אַחֲרֵי רְאוֹתִי אֶת־פָּנֶיךָ', 'Now I can die, now that I have seen your face', 'GENESIS 46:30', 120);
    epigraph(c, t, 244.5, 256, 'כִּי עוֹדְךָ חָי', 'for you are still alive', 'GENESIS 46:30', 120);
  }

  // 12 · Hineni. Credits.
  function sEnd(c, t) {
    sky(c, [[0, '#03040a'], [1, '#0d0a14']]);
    stars(c, t, 0.8, { drift: 0.2 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU - Math.PI / 2; glowDot(c, W / 2 + Math.cos(a) * 330, 330 + Math.sin(a) * 170, 50, i === 10 ? '#ffe6a8' : '#dfe8ff', 0.85 * ss(t, 252, 256)); }
    text(c, 'הִנֵּנִי', W / 2, 330, 120, { he: 1, alpha: win(t, 252.5, 266, 2, 3), color: '#f6e7c4', glow: 50 });
    text(c, 'Here I am', W / 2, 430, 32, { italic: 1, alpha: win(t, 253.5, 266, 2, 3) * 0.8 });
    const cr = win(t, 258, 273.8, 2, 2.5);
    text(c, 'I AM LOOKING FOR MY BROTHERS', W / 2, 640, 34, { alpha: cr, weight: 600, spacing: 8 });
    text(c, 'Genesis 37 – 50', W / 2, 700, 26, { italic: 1, alpha: cr * 0.8 });
    text(c, 'Music made with Suno  ·  Every frame drawn in code: no cameras, no image or video models', W / 2, 770, 22, { alpha: cr * 0.6 });
    text(c, 'theothermatthewmiller.com', W / 2, 820, 20, { alpha: cr * 0.5, spacing: 4 });
  }

  const SCENES = [
    [0, 50, 0.01, 2.5, sPrologue],
    [47.5, 74.5, 2.5, 1.2, sCoat],
    [73.3, 98.8, 1.2, 1.5, sDream],
    [97.5, 107.2, 1.5, 0.7, sField],
    [106.5, 132.5, 0.7, 2, sPit],
    [130.5, 146.5, 2, 1.6, sSold],
    [145, 158, 1.4, 1.2, sGrief],
    [156.8, 177, 1.2, 2, sJudah],
    [175, 195.6, 2, 0.05, sAlone],
    [195.55, 209.5, 0.05, 1.8, sReveal],
    [207.7, 233.5, 1.8, 2.2, sBrothers],
    [231.3, 256, 2.2, 3, sJacob],
    [253, 273.8, 3, 2.5, sEnd],
  ];

  // ───────────────────────── lyrics ─────────────────────────
  function lyrics(c, t) {
    for (const [a, b, en, he] of LYRICS) {
      if (t < a - 0.4 || t > b + 1.6) continue;
      const out = 1 - ss(t, b + 0.6, b + 1.6);
      const y = H - 150;
      if (he && en) text(c, he, W / 2, y - 62, 44, { he: 1, alpha: ss(t, a - 0.3, a + 0.4) * out, color: GOLD, glow: 14 });
      if (!en) continue;
      const words = en.split(' ');
      c.save();
      c.font = `500 44px ${EN}`;
      const widths = words.map((w) => c.measureText(w + ' ').width);
      const total = widths.reduce((s, w) => s + w, 0);
      let x = W / 2 - total / 2;
      c.textAlign = 'left'; c.textBaseline = 'middle';
      words.forEach((w, i) => {
        const wt = a + (b - a) * (i / words.length) * 0.9;
        const k = ss(t, wt - 0.15, wt + 0.25) * out;
        c.globalAlpha = k; c.fillStyle = '#fbf5e8';
        c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 18;
        c.fillText(w, x, y + (1 - k) * 10);
        x += widths[i];
      });
      c.restore();
    }
  }

  // ───────────────────────── frame ─────────────────────────
  function render(t) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const active = [];
    for (const [a, b, fi, fo, fn] of SCENES) { const k = win(t, a, b, fi, fo); if (k > 0) active.push([k, fn]); }
    active.forEach(([k, fn], i) => {
      if (i === 0) {
        ctx.save(); fn(ctx, t); ctx.restore();
        if (active.length === 1 && k < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - k})`; ctx.fillRect(0, 0, W, H); }
      } else {
        bctx.setTransform(scale, 0, 0, scale, 0, 0); bctx.globalAlpha = 1; bctx.globalCompositeOperation = 'source-over';
        bctx.clearRect(0, 0, W, H);
        bctx.save(); fn(bctx, t); bctx.restore();
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.drawImage(buf, 0, 0); ctx.restore();
      }
    });
    // beat breath
    const e = energy(t), pb = pulse(t, 5);
    if (e > 0.5) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,220,170,${pb * (e - 0.5) * 0.08})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    lyrics(ctx, t);
    // vignette
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    // grain
    ctx.save(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'overlay';
    const ox = Math.floor(hash(Math.floor(t * 24)) * 256), oy = Math.floor(hash(Math.floor(t * 24) + 7) * 256);
    for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) ctx.drawImage(grain, x, y);
    ctx.restore();
    // letterbox
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 54); ctx.fillRect(0, H - 54, W, 54);
  }

  // ───────────────────────── player ─────────────────────────
  const audio = document.getElementById('song');
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  let srcIdx = 0, failed = false, clock = 0, playing = false, lastPerf = 0;
  function nextSource() { if (srcIdx < SOURCES.length) { audio.src = SOURCES[srcIdx++]; audio.load(); if (playing) startAudio(); } else { failed = true; $('note').textContent = 'The song could not load here, so the picture runs on its own clock. Listen on Suno: suno.com/song/' + SONG_ID; } }
  audio.addEventListener('error', nextSource);
  nextSource();

  // The picture keeps its own clock; whenever the song is actually sounding, the clock follows the song.
  const live = () => !failed && !audio.paused && audio.readyState >= 2;
  const now = () => (live() ? audio.currentTime : clock);
  function startAudio() { if (failed) return; try { audio.currentTime = clock; } catch (e) {} audio.play().catch(() => {}); }
  audio.addEventListener('canplay', () => { if (playing && audio.paused) startAudio(); });
  function tick() { const p = performance.now(); if (live()) clock = audio.currentTime; else clock = Math.min(DUR, clock + (p - lastPerf) / 1000); lastPerf = p; if (clock >= DUR - 0.02) { pause(); clock = DUR - 0.01; } }
  function play() {
    playing = true; $('start').classList.add('gone'); document.body.classList.add('playing');
    lastPerf = performance.now();
    startAudio();
    $('pp').textContent = '❚❚';
  }
  function pause() { clock = now(); playing = false; audio.pause(); $('pp').textContent = '▶'; document.body.classList.remove('playing'); }
  function seek(t) { clock = clamp(t, 0, DUR - 0.01); if (!failed && audio.readyState >= 1) audio.currentTime = clock; }

  $('go').addEventListener('click', play);
  $('pp').addEventListener('click', () => (playing ? pause() : play()));
  $('fs').addEventListener('click', () => { const el = $('stage'); document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.(); });
  const bar = $('bar');
  bar.addEventListener('pointerdown', (ev) => { const r = bar.getBoundingClientRect(); seek(((ev.clientX - r.left) / r.width) * DUR); if (!playing) frame(); });
  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space') { ev.preventDefault(); playing ? pause() : play(); }
    if (ev.code === 'ArrowRight') seek(now() + 5);
    if (ev.code === 'ArrowLeft') seek(now() - 5);
    if (ev.key === 'f') $('fs').click();
  });
  audio.addEventListener('ended', () => { pause(); clock = DUR - 0.01; });
  // chapter ticks
  CHAPTERS.forEach(([ct, name]) => { const d = document.createElement('button'); d.className = 'tick'; d.style.left = (ct / DUR) * 100 + '%'; d.title = name; d.addEventListener('click', (ev) => { ev.stopPropagation(); seek(ct + 0.01); if (!playing) frame(); }); $('ticks').appendChild(d); });

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function frame() {
    if (playing) tick();
    const t = now();
    render(t);
    $('fill').style.width = (t / DUR) * 100 + '%';
    $('time').textContent = `${fmt(t)} / ${fmt(DUR)}`;
    let ch = CHAPTERS[0][1]; for (const [ct, n] of CHAPTERS) if (t >= ct) ch = n; $('chapter').textContent = ch;
  }
  function loop() { frame(); requestAnimationFrame(loop); }

  resize();
  window.addEventListener('resize', resize);
  const fontsReady = Promise.all([document.fonts.load(`400 40px ${HE}`, 'אבג'), document.fonts.load(`400 40px ${EN}`), document.fonts.load(`italic 400 40px ${EN}`)]).catch(() => {});
  fontsReady.then(() => {
    if (params.has('t')) { clock = parseFloat(params.get('t')) || 0; render(clock); if (params.has('still')) { document.body.classList.add('still'); window.__filmReady = true; return; } }
    window.__filmReady = true;
    window.__render = (t) => render(t);
    loop();
  });
})();
