// node scripts/gan-door/stills.mjs <outdir> <t[,t…]> [WxH]   — render single moments of the film.
import { launch } from './browser.mjs';
import fs from 'node:fs';
const [out, times, size = '960x540'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const { page, close } = await launch(W, H);
for (const t of times.split(',')) fs.writeFileSync(`${out}/t${t}.jpg`, Buffer.from(await page.evaluate((t) => window.jpg(t), Number(t)), 'base64'));
await close();
