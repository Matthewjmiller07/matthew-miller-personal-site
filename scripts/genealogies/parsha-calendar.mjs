// Israel's weekly Torah reading for every Shabbat 2025-2035, for "Explore by parsha" on
// /genealogies to open on this week's portion without calling an API.
//
//   npm i --no-save @hebcal/core
//   node scripts/genealogies/parsha-calendar.mjs > src/data/genealogies/parsha-calendar.json
//
// Output: { "2026-12-26": "vayechi", ... }. A double portion maps to its first half; a Shabbat
// with a holiday reading (no weekly portion) is left out.
import { HDate, Sedra } from '@hebcal/core';

const ID = {
  'Bereshit': 'bereshit', 'Noach': 'noach', 'Lech-Lecha': 'lech-lecha', 'Vayera': 'vayera',
  'Chayei Sara': 'chayei-sarah', 'Toldot': 'toldot', 'Vayetzei': 'vayetzei', 'Vayishlach': 'vayishlach',
  'Vayeshev': 'vayeshev', 'Miketz': 'miketz', 'Vayigash': 'vayigash', 'Vayechi': 'vayechi',
  'Shemot': 'shemot', 'Vaera': 'vaera', 'Bo': 'bo', 'Beshalach': 'beshalach', 'Yitro': 'yitro',
  'Mishpatim': 'mishpatim', 'Terumah': 'terumah', 'Tetzaveh': 'tetzaveh', 'Ki Tisa': 'ki-tisa',
  'Vayakhel': 'vayakhel', 'Pekudei': 'pekudei', 'Vayikra': 'vayikra', 'Tzav': 'tzav', 'Shmini': 'shemini',
  'Tazria': 'tazria', 'Metzora': 'metzora', 'Achrei Mot': 'achrei-mot', 'Kedoshim': 'kedoshim',
  'Emor': 'emor', 'Behar': 'behar', 'Bechukotai': 'bechukotai', 'Bamidbar': 'bamidbar', 'Nasso': 'nasso',
  "Beha'alotcha": 'behaalotcha', "Sh'lach": 'shlach', 'Korach': 'korach', 'Chukat': 'chukat',
  'Balak': 'balak', 'Pinchas': 'pinchas', 'Matot': 'matot', 'Masei': 'masei', 'Devarim': 'devarim',
  'Vaetchanan': 'vaetchanan', 'Eikev': 'eikev', "Re'eh": 'reeh', 'Shoftim': 'shoftim',
  'Ki Teitzei': 'ki-teitzei', 'Ki Tavo': 'ki-tavo', 'Nitzavim': 'nitzavim', 'Vayeilech': 'vayeilech',
  "Ha'azinu": 'haazinu', 'Vezot Haberakhah': 'vezot-haberachah',
};
const out = {};
const sedra = {};
let d = new Date(Date.UTC(2025, 0, 4));   // a Saturday
while (d.getUTCFullYear() <= 2035) {
  const hd = new HDate(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const yr = hd.getFullYear();
  sedra[yr] ||= new Sedra(yr, true);   // true: Israel
  const r = sedra[yr].lookup(hd);
  if (!r.chag) {
    const id = ID[r.parsha[0]];
    if (!id) throw new Error(`unknown parsha ${r.parsha[0]}`);
    out[d.toISOString().slice(0, 10)] = id;
  }
  d = new Date(d.getTime() + 7 * 864e5);
}
process.stdout.write(JSON.stringify(out) + '\n');
