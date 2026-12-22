// Link-preview cards (og:image) for every page on the Atlas.
//
//   node --experimental-strip-types scripts/og/generate.mjs [--all]
//
// Runs by itself on GitHub (.github/workflows/og-cards.yml) whenever a page lands on main,
// including the daily daf game, and commits any new cards.
//
// Renders scripts/og/card.html with Playwright to public/og/auto/<route>.jpg (1200×630),
// coloured by the page's Atlas constellation, and records each in src/data/og-auto.json,
// which Layout.astro reads: a page that passes its own `image` keeps it, a page with a
// card gets its card, anything else falls back to /og-default.jpg. Cards are only
// re-rendered when a page's title, description or constellation changes (--all forces).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { loadAtlas, CONSTELLATIONS } from '../../src/lib/atlas.ts';

// PW_DIR: where CI installed Playwright on its own (the repo doesn't depend on it)
const require = createRequire(process.env.PW_DIR ? path.join(process.env.PW_DIR, 'noop.js') : import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const manifestPath = path.join(root, 'src/data/og-auto.json');
const outDir = path.join(root, 'public/og/auto');
const all = process.argv.includes('--all');

const old = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const { stars } = loadAtlas();
const byId = Object.fromEntries(CONSTELLATIONS.map((c) => [c.id, c]));
// Whole sentences only, as many as fit; a first sentence that is too long on its own is
// kept whole too (the card shrinks its type to fit rather than cutting it off).
const shorten = (s, n = 200) => {
  const parts = s.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [s];
  let out = '';
  for (const p of parts) { if (out && (out + p).length > n) break; out += p; }
  return out.trim().length > 320 ? out.slice(0, out.lastIndexOf(' ', 300)).replace(/[,;:—–-]$/, '') + '…' : out.trim();
};

const jobs = [], manifest = {};
for (const s of stars) {
  const c = byId[s.group] ?? byId.misc;
  // "Why Not Hallel? · Arakhin 10": the daf goes in the chip, the title stays clean
  const [title, tag] = s.title.split(' · ');
  const card = { path: s.path, title, tag: tag || '', desc: shorten(s.desc || c.blurb), color: c.color, cname: c.name, he: c.he };
  const hash = crypto.createHash('sha1').update(JSON.stringify(card) + fs.readFileSync(path.join(root, 'scripts/og/card.html'))).digest('hex').slice(0, 10);
  manifest[s.path] = hash;
  const file = path.join(outDir, s.path.slice(1) + '.jpg');
  if (all || old[s.path] !== hash || !fs.existsSync(file)) jobs.push({ card, file });
}

if (jobs.length) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(root, 'scripts/og/card.html'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  for (const { card, file } of jobs) {
    await page.evaluate((o) => window.render(o), card);
    await page.evaluate(() => document.fonts.ready);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await page.screenshot({ path: file, type: 'jpeg', quality: 84 });
  }
  await browser.close();
}
// The site-wide default (home page, and any page without a card of its own). Its chip counts
// the pages, so it is redrawn only when that count (or the template) changes.
const defaultHash = crypto.createHash('sha1').update(String(stars.length) + fs.readFileSync(path.join(root, 'scripts/og/card.html'))).digest('hex').slice(0, 10);
manifest.__default = defaultHash;
if (all || old.__default !== defaultHash) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(root, 'scripts/og/card.html'), { waitUntil: 'networkidle' });
  await page.evaluate((o) => window.render(o), {
    path: '/', color: '#ffb84c', cname: `${stars.length} things, one site`, he: '',
    title: 'Torah, AI, maps & games I build for fun.',
    desc: 'Daf Yomi games, the Mega readers, thousands of shiurim transcribed, live maps and more.',
    multi: CONSTELLATIONS.map((c) => c.color),
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'public/og-default.jpg'), type: 'jpeg', quality: 86 });
  await browser.close();
}
// drop cards for pages that no longer exist
for (const r of Object.keys(old)) if (!manifest[r] && r.startsWith('/')) fs.rmSync(path.join(outDir, r.slice(1) + '.jpg'), { force: true });
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 0) + '\n');
console.log(`${stars.length} pages, ${jobs.length} cards rendered`);
