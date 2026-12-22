// Thumbnails for /bible-maps and its link-preview card. From the repo root:
//   python3 -m http.server 8123 &  node scripts/bible-maps/thumbs.cjs
const { chromium } = require('playwright'), fs = require('fs');
const towns = JSON.parse(fs.readFileSync('src/data/bible-maps/towns.json')), styles = ['parchment', 'midnight', 'tekhelet'];
(async () => {
  const b = await chromium.launch(); fs.mkdirSync('public/bible-maps/thumbs', { recursive: true });
  const jobs = towns.map((t, i) => ({ ...t, lang: t.tanakh && i % 4 !== 2 ? 'he' : 'kjv', style: styles[i % 3], refs: 'line', bibleCaption: t.where, k: 0.6 }));
  const work = async () => {
    const p = await b.newPage(); await p.goto('http://localhost:8123/scripts/bible-maps/render.html'); await p.waitForFunction('window.ready');
    for (let o; (o = jobs.shift());) {
      await p.evaluate((x) => window.draw(x), o);
      const save = async (file, w, h, sx, sy, sw, sh, type, q) => { const d = await p.evaluate(([w, h, sx, sy, sw, sh, type, q]) => { const s = document.getElementById('c'), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, sx * s.width, sy * s.height, sw * s.width, sh * s.height, 0, 0, w, h); return c.toDataURL(type, q); }, [w, h, sx, sy, sw, sh, type, q]); fs.writeFileSync(file, Buffer.from(d.split(',')[1], 'base64')); };
      await save(`public/bible-maps/thumbs/${o.slug}.webp`, 800, 600, 0, 0, 1, 1, 'image/webp', 0.82);
      if (o.slug === 'bethlehem-pa') { await p.evaluate((x) => window.draw(x), { ...o, k: 1 }); await save('public/bible-maps/og.jpg', 1200, 630, 0.0, 0.055, 1, 0.7, 'image/jpeg', 0.88); }
    }
  };
  await Promise.all([work(), work(), work(), work()]); await b.close();
})();
