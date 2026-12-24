// Builds the data behind /mega-bible/shnayim. Re-run only to extend the schedule (it ends in 2040).
//
//   npm i --no-save @hebcal/core @hebcal/leyning && node scripts/shnayim/build-data.mjs
//
// src/data/shnayim.json       chapter lengths, aliyot for every parsha and double parsha, and the
//                             parsha read each Shabbat in Israel and in the diaspora
// public/data/shnayim-hapax.json  Torah words whose lemma occurs once in all of Tanakh (OSHB, names excluded)
import fs from 'node:fs';
import path from 'node:path';
import { lookupParsha } from '@hebcal/leyning';
import { HDate, getSedra, parshiot } from '@hebcal/core';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'];
// The spellings already used in Mega Bible and /shnayim links, in hebcal's order.
const NAMES = [
  'Bereshit', 'Noach', 'Lech-Lecha', 'Vayera', 'Chayei Sarah', 'Toldot', 'Vayetze', 'Vayishlach',
  'Vayeshev', 'Miketz', 'Vayigash', 'Vayechi', 'Shemot', "Va'era", 'Bo', 'Beshalach',
  'Yitro', 'Mishpatim', 'Terumah', 'Tetzaveh', 'Ki Tisa', 'Vayakhel', 'Pekudei', 'Vayikra',
  'Tzav', 'Shmini', 'Tazria', 'Metzora', 'Acharei Mot', 'Kedoshim', 'Emor', 'Behar',
  'Bechukotai', 'Bamidbar', 'Nasso', "Beha'alotecha", "Sh'lach", 'Korach', 'Chukat', 'Balak',
  'Pinchas', 'Matot', 'Masei', 'Devarim', "Va'etchanan", 'Eikev', "Re'eh", 'Shoftim',
  'Ki Teitzei', 'Ki Tavo', 'Nitzavim', 'Vayelech', "Ha'azinu", "V'Zot HaBerachah",
];
const DOUBLES = [22, 27, 29, 32, 39, 42, 51]; // first parsha's number (1-based)

const verses = JSON.parse(fs.readFileSync(path.join(root, 'public/data/tanakh-verses-torah.json'), 'utf8')).verses;
const chapters = BOOKS.map(() => []);
for (const [b, c, v] of verses) chapters[b][c - 1] = Math.max(chapters[b][c - 1] || 0, v);

const hebcalName = (n) => parshiot[n - 1] ?? 'Vezot Haberakhah';
function entry(name, key) {
  const p = lookupParsha(key);
  if (!p) throw new Error('no leyning for ' + key);
  const he = p.hebrew.replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, '').replace('־', name.includes('-') && name !== 'Lech-Lecha' ? '–' : ' ');
  const aliyot = [1, 2, 3, 4, 5, 6, 7].map((i) => p.fullkriyah[i].slice(0, 2));
  return { name, he, book: p.book - 1, aliyot };
}
const parshiyot = NAMES.map((n, i) => entry(n, hebcalName(i + 1)));
for (const d of DOUBLES) parshiyot.push(entry(`${NAMES[d - 1]}-${NAMES[d]}`, `${hebcalName(d)}-${hebcalName(d + 1)}`));

// Every parsha must be 7 back-to-back aliyot, and the 54 must tile the Torah.
const flat = new Map(verses.map((v, i) => [`${v[0]} ${v[1]}:${v[2]}`, i]));
let next = 0;
parshiyot.forEach((p, i) => {
  let at = flat.get(`${p.book} ${p.aliyot[0][0]}`);
  if (i < 54 && at !== next) throw new Error('gap before ' + p.name);
  for (const [a, b] of p.aliyot) {
    if (flat.get(`${p.book} ${a}`) !== at) throw new Error(`gap in ${p.name} at ${a}`);
    at = flat.get(`${p.book} ${b}`) + 1;
  }
  if (i < 54) next = at;
});
if (next !== verses.length) throw new Error('Torah not covered');

// Shabbat by Shabbat: index into parshiyot, or -1 when a holiday reading replaces the parsha.
const start = new Date(2026, 9, 3), schedule = { il: [], dia: [] };
for (let d = new Date(start); d.getFullYear() < 2041; d.setDate(d.getDate() + 7)) {
  const hd = new HDate(d);
  for (const [k, il] of [['il', true], ['dia', false]]) {
    const r = getSedra(hd.getFullYear(), il).lookup(hd);
    const nums = r.chag ? [] : [].concat(r.num);
    schedule[k].push(!nums.length ? -1 : nums.length === 2 ? 54 + DOUBLES.indexOf(nums[0]) : nums[0] - 1);
  }
}
fs.writeFileSync(path.join(root, 'src/data/shnayim.json'), JSON.stringify({ books: BOOKS, chapters, start: '2026-10-03', schedule, parshiyot }));

// Hapax legomena, from the OSHB files the Mega Bible reads.
const dir = path.join(root, 'public/parsha-explorer/data');
const count = new Map(), torah = [];
for (const f of fs.readdirSync(dir).filter((f) => /\.xml$/.test(f) && !/Strong|Oshm|VerseMap/.test(f))) {
  const book = ['Gen', 'Exod', 'Lev', 'Num', 'Deut'].indexOf(f.replace('.xml', ''));
  const xml = fs.readFileSync(path.join(dir, f), 'utf8');
  for (const [, c, v, body] of xml.matchAll(/<verse osisID="\w+\.(\d+)\.(\d+)">([\s\S]*?)<\/verse>/g)) {
    for (const [, attrs, w] of body.matchAll(/<w ([^>]*)>([\s\S]*?)<\/w>/g)) {
      const num = attrs.match(/lemma="[^"]*?(\d+)[^"\d]*"/)?.[1];
      if (!num) continue;
      count.set(num, (count.get(num) || 0) + 1);
      if (book >= 0) torah.push([book, +c, +v, num, w.replace(/<[^>]+>|\//g, ''), attrs.match(/morph="([^"]*)"/)?.[1] || '']);
    }
  }
}
const strong = fs.readFileSync(path.join(dir, 'HebrewStrong.xml'), 'utf8');
const strip = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const hapax = {};
for (const [b, c, v, num, w, morph] of torah) {
  if (count.get(num) !== 1 || /N[pg]/.test(morph)) continue; // names and gentilics don't count
  const e = strong.match(new RegExp(`<entry id="H${num}">([\\s\\S]*?)</entry>`))?.[1] || '';
  if (/pos="n-pr/.test(e)) continue;
  const defs = [...(e.match(/<meaning>([\s\S]*?)<\/meaning>/)?.[1] || '').matchAll(/<def>([\s\S]*?)<\/def>/g)].map((m) => strip(m[1]));
  const gloss = [...new Set(defs)].slice(0, 2).join(', ');
  if (gloss) (hapax[`${b}:${c}:${v}`] ??= []).push([w.replace(/[\u0591-\u05AF\u05BD]/g, ''), gloss]);
}
fs.writeFileSync(path.join(root, 'public/data/shnayim-hapax.json'), JSON.stringify(hapax));
console.log(parshiyot.length, 'readings,', schedule.il.length, 'Shabbatot,', Object.keys(hapax).length, 'verses with a hapax');
