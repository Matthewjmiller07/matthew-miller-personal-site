// Serves the bare 3D view and opens it in Chromium: const s = await stage(); const p = await s.open(w, h); … await s.close()
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), HTML = '<!doctype html><style>body{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c></canvas><script type=module src=/dev.js></script>';
exports.ROOT = ROOT;
exports.stage = async () => {
  const js = execFileSync('npx', ['esbuild', path.join(__dirname, 'page.ts'), '--bundle', '--format=esm', '--log-level=error'], { cwd: ROOT, maxBuffer: 1e8 });
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/dev.js') { r.setHeader('content-type', 'text/javascript'); r.end(js); } else if (u === '/city.json') fs.createReadStream(path.join(ROOT, 'public/raanana/street/city.json')).pipe(r); else { r.setHeader('content-type', 'text/html'); r.end(HTML); } }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  return { open: async (width, height, low = true) => { const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 400)); }); await p.goto(`http://localhost:${srv.address().port}/${low ? '?low' : ''}`); await p.waitForFunction(() => window.ready, { timeout: 90000 }); return p; }, close: async () => { await b.close(); srv.close(); } };
};
