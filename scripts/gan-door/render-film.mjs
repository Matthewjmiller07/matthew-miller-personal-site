// Renders public/gan-door/film.mp4 from the 3D scene.
//   node scripts/gan-door/render-film.mjs <audio dir> <work dir> [workers]
// <audio dir> holds f1.wav … f8.wav (narration) and music.mp3. Frames are drawn by several
// browsers at once, then ffmpeg mixes narration, music and the magnet's clicks.
import { launch } from './browser.mjs';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
const [audio, work, workers = '3'] = process.argv.slice(2);
const W = 1280, H = 720, FPS = 24, N = Number(workers);
const src = fs.readFileSync(new URL('./film.ts', import.meta.url), 'utf8');
const CUES = JSON.parse(src.match(/CUES = (\[.*?\])/)[1]), LENGTH = Number(src.match(/LENGTH = (\d+)/)[1]);
const total = LENGTH * FPS;
fs.mkdirSync(work, { recursive: true });
const part = async (k) => {
  const { page, close } = await launch(W, H);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', `${work}/p${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = Math.floor((total * k) / N); i < Math.floor((total * (k + 1)) / N); i++) {
    const b = Buffer.from(await page.evaluate((t) => window.jpg(t), i / FPS), 'base64');
    if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.once('close', r)); await close();
};
await Promise.all(Array.from({ length: N }, (_, k) => part(k)));
fs.writeFileSync(`${work}/list.txt`, Array.from({ length: N }, (_, k) => `file 'p${k}.mp4'\n`).join(''));
const clicks = [CUES[0] + 8.3, CUES[4] + 9, CUES[5] + 6.1, CUES[6] + 9.6];
const inputs = [...CUES.flatMap((_, i) => ['-i', `${audio}/f${i + 1}.wav`]), '-stream_loop', '-1', '-i', `${audio}/music.mp3`, '-f', 'lavfi', '-i', "aevalsrc='0.6*sin(2*PI*(90+260*exp(-t*30))*t)*exp(-t*26)':d=0.3:s=44100"];
const n = CUES.length, d = (s) => Math.round(s * 1000);
const graph = [
  ...CUES.map((c, i) => `[${i + 1}:a]aresample=44100,adelay=${d(c)}:all=1[v${i}]`),
  `${CUES.map((_, i) => `[v${i}]`).join('')}amix=inputs=${n}:normalize=0,apad,atrim=0:${LENGTH},asplit[voice][side]`,
  `[${n + 1}:a]aresample=44100,atrim=0:${LENGTH},volume=0.42,afade=t=in:d=1,afade=t=out:st=${LENGTH - 3}:d=3[m]`,
  `[m][side]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=500[bed]`,
  `[${n + 2}:a]asplit=${clicks.length}${clicks.map((_, i) => `[k${i}]`).join('')}`,
  ...clicks.map((c, i) => `[k${i}]adelay=${d(c)}:all=1[c${i}]`),
  `[voice][bed]${clicks.map((_, i) => `[c${i}]`).join('')}amix=inputs=${2 + clicks.length}:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5[a]`,
].join(';');
const out = new URL('../../public/gan-door/film.mp4', import.meta.url).pathname;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${work}/list.txt`, ...inputs, '-filter_complex', graph, '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-t', String(LENGTH), '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log('wrote', out);
