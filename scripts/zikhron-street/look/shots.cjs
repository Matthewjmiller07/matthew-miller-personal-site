// Pictures of Zikhron.  node shots.cjs <out dir> name:x,h,z,yaw,pitch[,fov] …     (--high for full quality, --way to paint the ways in)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), HTML = '<!doctype html><style>body{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c></canvas><script type=module src=/dev.js></script>';
exports.stage = async (entry = path.join(__dirname, 'page.ts')) => {
  const js = execFileSync('npx', ['esbuild', entry, '--bundle', '--format=esm', '--log-level=error'], { cwd: ROOT, maxBuffer: 1e8 });
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/dev.js') { r.setHeader('content-type', 'text/javascript'); r.end(js); } else if (u === '/city.json') fs.createReadStream(path.join(ROOT, 'public/zikhron/street/city.json')).pipe(r); else { r.setHeader('content-type', 'text/html'); r.end(HTML); } }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  return { open: async (width, height, high) => { const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); }); await p.goto(`http://localhost:${srv.address().port}/${high ? '?high' : ''}`); await p.waitForFunction(() => window.ready, { timeout: 60000 }); return p; }, close: async () => { await b.close(); srv.close(); } };
};
if (require.main === module) (async () => {
  let [out, ...a] = process.argv.slice(2); const high = a.includes('--high'), way = a.includes('--way'), jobs = a.filter((x) => !x.startsWith('--')); fs.mkdirSync(out, { recursive: true }); const S = await exports.stage();
  const run = async () => { const p = await S.open(1200, 750, high); for (let j; (j = jobs.shift());) { const [n, v] = j.split(':'), d = await p.evaluate(([v, way]) => { window.ribbons.forEach((r) => { r.visible = way; }); window.view(...v); return window.grab(); }, [v.split(',').map(Number), way]); fs.writeFileSync(path.join(out, n + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); } };
  await Promise.all([run(), run()]); await S.close();
})();
