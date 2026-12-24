// The before and after pictures on the progress board, from the item's `at` in queue.json.
//   node progress.cjs <item id> [commit to use as "before", default origin/main]
// "Before" is drawn by that commit's own code, so run it before the night's work is merged. Writes public/raanana/street/progress/<id>-{before,after}.webp.
const { stage, ROOT } = require('./stage.cjs'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, execSync } = require('child_process');
(async () => {
  const [id, base = 'origin/main'] = process.argv.slice(2), item = JSON.parse(fs.readFileSync(ROOT + '/scripts/raanana-street/daily/queue.json')).find((i) => i.id === id);
  if (!item?.at) throw new Error('no `at` for ' + id + ' in queue.json: [x, z, yaw, pitch]');
  const [x, z, yaw, pitch] = item.at, out = ROOT + '/public/raanana/street/progress', tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'raanana-')); fs.mkdirSync(out, { recursive: true });
  // the old commit's engine and city, drawn by today's camera script
  execSync(`git archive ${JSON.stringify(base)} src/lib/raanana-street public/raanana/street/city.json | tar -x -C ${tmp}`, { cwd: ROOT }); fs.mkdirSync(tmp + '/scripts/raanana-street/look', { recursive: true }); for (const f of ['page.ts', 'stage.cjs']) fs.copyFileSync(path.join(__dirname, f), `${tmp}/scripts/raanana-street/look/${f}`); fs.symlinkSync(ROOT + '/node_modules', tmp + '/node_modules');
  const shot = async (which, make) => { const S = await make(), p = await S.open(960, 600), d = await p.evaluate((v) => { window.view(...v); return window.grab(); }, [x, 1.7, z, yaw, pitch, 62]), jpg = `${tmp}/${which}.jpg`; fs.writeFileSync(jpg, Buffer.from(d.split(',')[1], 'base64')); await S.close(); execFileSync('convert', [jpg, '-quality', '76', `${out}/${id}-${which}.webp`]); console.log(`${out}/${id}-${which}.webp`); };
  await Promise.all([shot('before', require(tmp + '/scripts/raanana-street/look/stage.cjs').stage), shot('after', stage)]); fs.rmSync(tmp, { recursive: true });
})();
