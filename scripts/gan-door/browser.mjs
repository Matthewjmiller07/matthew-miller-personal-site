// Bundles film.ts and opens it in headless Chromium.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let code;
export async function launch(W, H) {
  code ??= (await build({ entryPoints: [new URL('./film.ts', import.meta.url).pathname], bundle: true, write: false, format: 'iife', logLevel: 'error' })).outputFiles[0].text;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.error('page:', e.message));
  await page.setContent('<body style="margin:0"><canvas></canvas>');
  await page.addScriptTag({ content: code });
  await page.evaluate(([W, H]) => window.start(W, H), [W, H]);
  return { page, close: () => browser.close() };
}
