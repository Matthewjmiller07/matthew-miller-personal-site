// Pictures of the model.  node shots.cjs <out dir> name:x,y,z,yaw,pitch[,fov] …     any spot (y is eye height, 1.6)
//                         node shots.cjs <out dir> --compare viewId …              a view in views.ts, under its photo
// Two at a time: more starves the software renderer. Add --high for the full-quality shading (about 8 s a picture).
const { stage, ROOT } = require('./stage.cjs'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  let [out, ...a] = process.argv.slice(2); const high = a.includes('--high'), cmp = a.includes('--compare'); a = a.filter((x) => !x.startsWith('--')); fs.mkdirSync(out, { recursive: true });
  let views = []; if (cmp) { const m = { exports: {} }; new Function('module', 'exports', execFileSync('npx', ['esbuild', 'src/lib/raanana-street/views.ts', '--format=cjs', '--log-level=error'], { cwd: ROOT }).toString())(m, m.exports); views = m.exports.VIEWS; }
  const jobs = a.map((s) => { if (!cmp) { const [n, v] = s.split(':'); return { n, v: v.split(',').map(Number), W: 1280, H: 800 }; } const q = views.find((v) => v.id === s && v.photo); if (!q) throw new Error('no view with a photo: ' + s); return { n: s, v: [q.x, (q.y ?? 1.6) + .05, q.z, q.yaw, q.pitch, q.fov], W: 1000, H: Math.round(1000 / q.photo.ar * q.photo.crop), photo: q.photo }; });
  const S = await stage(); const run = async () => { for (let j; (j = jobs.shift());) { const p = await S.open(j.W, j.H, !high); const d = await p.evaluate(([v, ar]) => { if (ar) { window.w.camera.aspect = ar; window.w.camera.setViewOffset(innerWidth, innerWidth / ar, 0, 0, innerWidth, innerHeight); } window.view(...v); return window.grab(); }, [j.v, j.photo?.ar]); const f = path.join(out, j.n + '.jpg'); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); if (j.photo) execFileSync('convert', [ROOT + '/public' + j.photo.src, '-resize', j.W + 'x', f, '-append', f]); console.log(f); await p.close(); } };
  await Promise.all([run(), run()]); await S.close();
})();
