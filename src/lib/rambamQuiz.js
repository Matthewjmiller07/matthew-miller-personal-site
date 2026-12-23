// Daily Rambam quiz (/mega-maimonides/quiz). Every question is cut from the Mishneh Torah's own words:
// a ruling, number or term is blanked out (or a ruling stated as true/false). The questions come from a
// bank built ahead of time with Gemini Decision 2 as the judge (scripts/rambam-quiz/build-bank.mjs),
// so the site itself calls no model. A day the bank doesn't cover gets blanks picked by simple rules.

export const QUIZ_LENGTH = 5;
const SNIPPET_MAX = 460;
export const BLANK = '▢▢▢';
const SEFARIA = 'https://www.sefaria.org';

export const TRACKS = {
  one: 'Daily Rambam',
  three: 'Daily Rambam (3 Chapters)',
};

// Longer phrases come first inside each pattern, so "not liable" is never read as "liable".
export const VERDICTS = [
  { options: ['liable', 'exempt'], re: /\b(not liable|liable|exempt)\b/gi, map: { 'not liable': 'exempt' } },
  { options: ['permitted', 'forbidden'], re: /\b(not permitted|permitted|forbidden|prohibited)\b/gi, map: { 'not permitted': 'forbidden', prohibited: 'forbidden' } },
  { options: ['pure', 'impure'], re: /\b(not impure|not pure|impure|pure)\b/gi, map: { 'not impure': 'pure', 'not pure': 'impure' } },
  { options: ['acceptable', 'unacceptable'], re: /\b(not acceptable|unacceptable|acceptable|disqualified)\b/gi, map: { 'not acceptable': 'unacceptable', disqualified: 'unacceptable' } },
  { options: ['obligated', 'not obligated'], re: /\b(not obligated|not required|obligated|required)\b/gi, map: { 'not required': 'not obligated', required: 'obligated' } },
  { options: ['valid', 'invalid'], re: /\b(not valid|invalid|valid|void)\b/gi, map: { 'not valid': 'invalid', void: 'invalid' } },
  { options: ['binding', 'not binding'], re: /\b(not binding|binding)\b/gi, map: {} },
  { options: ['lashed', 'not lashed'], re: /\b(not lashed|not given lashes|lashed|given lashes)\b/gi, map: { 'not given lashes': 'not lashed', 'given lashes': 'lashed' } },
  { options: ['true', 'false'], re: /\b(not true|true|false)\b/gi, map: { 'not true': 'false' }, weak: true },
  { options: ['may', 'may not'], re: /\b(may not|may)\b/gi, map: {}, weak: true },
];

export const NUMBERS = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, eighteen: 18, twenty: 20, 'twenty-four': 24, thirty: 30,
  'thirty-nine': 39, forty: 40, fifty: 50, sixty: 60, seventy: 70, 'one hundred': 100, 'two hundred': 200,
};
export const NUMBER_RE = new RegExp(`(?<![\\w-])(${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')})(?![\\w-])`, 'gi');

// ——— Text ———

const ENTITIES = { nbsp: ' ', thinsp: ' ', hinsp: '', amp: '&', quot: '"', lt: '<', gt: '>', '#39': "'" };

/** Sefaria English to plain text: footnote markers and bodies go (bodies nest tags), then tags. */
export function cleanEn(html) {
  let s = String(html || '').replace(/<sup[^>]*class="footnote-marker"[^>]*>.*?<\/sup>/g, '');
  const open = /<i[^>]*class="footnote"[^>]*>/;
  for (let m = s.match(open); m; m = s.match(open)) {
    const tags = /<i\b[^>]*>|<\/i>/g;
    tags.lastIndex = m.index;
    let depth = 0;
    let end = s.length;
    for (let t = tags.exec(s); t; t = tags.exec(s)) {
      depth += t[0] === '</i>' ? -1 : 1;
      if (depth === 0) { end = tags.lastIndex; break; }
    }
    s = s.slice(0, m.index) + s.slice(end);
  }
  return s
    .replace(/<sup[^>]*>\s*\d+\s*<\/sup>/g, '') // unclassed footnote numbers
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(\w+|#\d+);/g, (all, e) => ENTITIES[e] ?? all)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .trim();
}

export const stripTags = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&(\w+|#\d+);/g, (all, e) => ENTITIES[e] ?? all).replace(/\s+/g, ' ').trim();

/** The sentences around [start, end), at most SNIPPET_MAX long, or null if one sentence is too long. */
function snippet(text, start, end) {
  if (text.length <= SNIPPET_MAX) return { text, offset: 0 };
  const cuts = [0];
  for (const m of text.matchAll(/[.?!]["”')\]]?\s+(?=["“'(\[]?[A-Z])/g)) cuts.push(m.index + m[0].length);
  cuts.push(text.length);
  let i = 0;
  while (i + 1 < cuts.length - 1 && cuts[i + 1] <= start) i++;
  let j = i + 1;
  while (j < cuts.length - 1 && cuts[j] < end) j++;
  if (cuts[j] - cuts[i] > SNIPPET_MAX) return null;
  while (i > 0 && cuts[j] - cuts[i - 1] <= SNIPPET_MAX) i--;
  return { text: text.slice(cuts[i], cuts[j]).trim(), offset: cuts[i] };
}

// ——— Seeded randomness, so everyone gets the same quiz ———

export function rng(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ——— Candidates ———

/** Every usable blank in one halachah. `h` = { en, he, ref, heRef, url }. */
export function candidatesFor(h, rand) {
  const out = [];
  const add = (kind, m, options, answer, weight) => {
    const cut = snippet(h.en, m.index, m.index + m[0].length);
    if (!cut) return;
    const at = m.index - cut.offset;
    if (at < 25 || cut.text.length < 90) return; // needs a lead-in and enough of a case
    const prompt = cut.text.slice(0, at) + BLANK + cut.text.slice(at + m[0].length);
    out.push({ kind, prompt, options, answer, weight, ref: h.ref, heRef: h.heRef, url: h.url, he: h.he, full: h.en });
  };

  for (const v of VERDICTS) {
    const hits = [...h.en.matchAll(v.re)];
    if (!hits.length) continue;
    // "May" is also a month and a wish; only blank it when it appears once.
    const cut = snippet(h.en, hits[0].index, hits[0].index + hits[0][0].length);
    if (!cut || [...cut.text.matchAll(v.re)].length !== 1) continue; // another use would give it away
    const said = hits[0][0].toLowerCase();
    if (/\ban?\s$/i.test(h.en.slice(0, hits[0].index))) continue; // "an ▢▢▢" gives away the vowel
    add('ruling', hits[0], v.options, v.options.indexOf(v.map[said] || said), v.weak ? 0.3 : 1);
    if (out.length) break; // one ruling blank per halachah is enough
  }

  for (const m of h.en.matchAll(NUMBER_RE)) {
    const word = m[0].toLowerCase();
    const value = NUMBERS[word];
    if (/(chapter|halachah|halachot)\s$/i.test(h.en.slice(0, m.index))) continue;
    const cut = snippet(h.en, m.index, m.index + m[0].length);
    if (!cut || [...cut.text.matchAll(NUMBER_RE)].filter((x) => NUMBERS[x[0].toLowerCase()] === value).length !== 1) continue;
    const near = Object.entries(NUMBERS)
      .filter(([, n]) => n !== value)
      .sort((a, b) => Math.abs(a[1] - value) - Math.abs(b[1] - value))
      .slice(0, 6)
      .map(([w]) => w);
    const options = [word, ...shuffle(near, rand).slice(0, 3)].sort((a, b) => NUMBERS[a] - NUMBERS[b]);
    add('number', m, options, options.indexOf(word), 0.7);
    break;
  }
  return out;
}

/** Best five, one per halachah, no answer more than twice, at most three of a kind, spread across chapters; then in text order. */
export function pick(candidates, scores) {
  const ranked = candidates.map((c, i) => ({ c, i, s: scores[i] })).sort((a, b) => b.s - a.s || a.i - b.i);
  const chapter = (c) => c.ref.replace(/:\d+$/, '');
  const chapters = new Set(candidates.map(chapter)).size;
  const chosen = [];
  const fits = (x, strict) =>
    !chosen.some((y) => y.c.ref === x.c.ref) &&
    (!strict || (chosen.filter((y) => y.c.kind === x.c.kind).length < 3 &&
      chosen.filter((y) => y.c.options[y.c.answer] === x.c.options[x.c.answer]).length < 2 &&
      chosen.filter((y) => chapter(y.c) === chapter(x.c)).length < Math.ceil(QUIZ_LENGTH / chapters)));
  for (const strict of [true, false]) {
    for (const x of ranked) if (chosen.length < QUIZ_LENGTH && !chosen.includes(x) && fits(x, strict)) chosen.push(x);
  }
  return chosen.sort((a, b) => a.i - b.i).map(({ c: { weight, ...q } }) => q);
}

// ——— Sefaria ———

async function getJson(url, fetchImpl) {
  let res = await fetchImpl(url, { signal: AbortSignal.timeout(8000) });
  if (res.status === 429) {
    await new Promise((done) => setTimeout(done, 1500));
    res = await fetchImpl(url, { signal: AbortSignal.timeout(8000) });
  }
  if (!res.ok) throw new Error(`Sefaria ${res.status}`);
  return res.json();
}

/** "Mishneh Torah, Testimony 8-10" → the three chapter refs. */
export function chaptersOf(ref) {
  const m = ref.match(/^(.*) (\d+)(?:-(\d+))?$/);
  if (!m) return [];
  const [, title, from, to = from] = m;
  return Array.from({ length: to - from + 1 }, (_, i) => ({ title, chapter: +from + i }));
}

async function todaysChapters(date, track, fetchImpl) {
  const [y, mo, d] = date.split('-').map(Number);
  const cal = await getJson(`${SEFARIA}/api/calendars?year=${y}&month=${mo}&day=${d}&diaspora=0`, fetchImpl);
  // A three-chapter day that crosses two sections comes as two entries.
  const refs = cal.calendar_items.filter((c) => c.title.en === TRACKS[track]).map((c) => c.ref);
  if (!refs.length) throw new Error('no Rambam reading for this date');
  return refs;
}

async function halachot({ title, chapter }, fetchImpl) {
  const ref = `${title} ${chapter}`;
  const d = await getJson(`${SEFARIA}/api/v3/texts/${encodeURIComponent(ref)}?version=english&version=hebrew`, fetchImpl);
  const text = (lang) => [d.versions?.find((v) => v.language === lang)?.text || []].flat(3);
  const he = text('he');
  return text('en').map((en, i) => ({
    n: i + 1,
    en: cleanEn(en),
    he: stripTags(he[i]),
    ref: `${title.replace('Mishneh Torah, ', '')} ${chapter}:${i + 1}`,
    heRef: `${d.heRef || ''}:${i + 1}`,
    url: `${SEFARIA}/${encodeURIComponent(title.replace(/ /g, '_'))}.${chapter}.${i + 1}`,
  })).filter((h) => h.en);
}

// ——— The bank ———

// Each chapter has three sets of five; the set changes with each Rambam Yomi cycle. Dates are cycle
// starts from Sefaria's calendar; days before the first one count as the cycle before it.
const CYCLES = { one: { start: '2028-11-16', days: 1017 }, three: { start: '2027-01-08', days: 339 } };
export const setFor = (date, track) =>
  ((Math.floor((Date.parse(date) - Date.parse(CYCLES[track].start)) / 864e5 / CYCLES[track].days) % 3) + 3) % 3;

export const bankKey = (title) => title.replace(/ /g, '_').replace(/[^A-Za-z_]/g, '');

/** Five from today's chapters, taken from each in turn, easiest first. Null if the bank is too thin. */
async function fromBank(chapters, set, loadBank, fetchImpl) {
  const queues = await Promise.all(chapters.map(async ({ title, chapter }) => {
    const sets = (await loadBank(bankKey(title)))?.[chapter] || [];
    // A short chapter may have an empty set this cycle; borrow another year's.
    const list = [set, set + 1, set + 2].map((i) => sets[i % 3]).find((x) => x?.length) || [];
    return list.map((q) => ({ ...q, title, chapter }));
  }));
  const chosen = [];
  for (let i = 0; chosen.length < QUIZ_LENGTH && queues.some((q) => i < q.length); i++) {
    for (const q of queues) if (q[i] && chosen.length < QUIZ_LENGTH) chosen.push(q[i]);
  }
  if (chosen.length < 3) return null;
  const texts = new Map();
  for (const q of chosen) {
    const id = `${q.title} ${q.chapter}`;
    if (!texts.has(id)) texts.set(id, await halachot(q, fetchImpl));
  }
  return chosen.sort((a, b) => a.d - b.d).flatMap((q) => {
    const h = texts.get(`${q.title} ${q.chapter}`).find((x) => x.n === q.h);
    return h ? [{ kind: q.k, prompt: q.p, options: q.o, answer: q.a, word: q.w, ref: h.ref, heRef: h.heRef, url: h.url, he: h.he, full: h.en }] : [];
  });
}

export async function buildQuiz({ date, track, loadBank, fetchImpl = fetch }) {
  const refs = await todaysChapters(date, track, fetchImpl);
  const chapters = refs.flatMap(chaptersOf);
  const label = refs.map((r) => r.replace('Mishneh Torah, ', '')).join(' · ');
  const banked = loadBank && (await fromBank(chapters, setFor(date, track), loadBank, fetchImpl));
  if (banked) return { date, track, label, source: 'bank', questions: banked };
  const text = (await Promise.all(chapters.map((c) => halachot(c, fetchImpl)))).flat();
  const rand = rng(`${date}:${track}`);
  const all = text.flatMap((h) => candidatesFor(h, rand));
  if (!all.length) throw new Error('no questions could be made from this reading');
  const scores = all.map((c) => c.weight + rand() * 0.2 - Math.abs(c.prompt.length - 240) / 2000);
  return { date, track, label, source: 'rules', questions: pick(all, scores) };
}
