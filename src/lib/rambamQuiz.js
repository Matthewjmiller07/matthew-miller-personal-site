// Daily Rambam quiz (/mega-maimonides/quiz). Every question is cut from the Mishneh Torah's own words:
// a ruling or a number is blanked out, and the answer is whatever the Rambam wrote. Gemini Decision 2
// can't write text, only score it, so it works as the editor: it ranks the candidate blanks and the
// best five make the quiz. Without a key (or if the call fails) a simple heuristic ranks them instead.

export const QUIZ_LENGTH = 5;
const MAX_CANDIDATES = 40;
const SNIPPET_MAX = 460;
export const BLANK = '▢▢▢';
const DECISIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/decisions';
const SEFARIA = 'https://www.sefaria.org';

export const TRACKS = {
  one: 'Daily Rambam',
  three: 'Daily Rambam (3 Chapters)',
};

// Longer phrases come first inside each pattern, so "not liable" is never read as "liable".
const VERDICTS = [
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

const NUMBERS = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, eighteen: 18, twenty: 20, 'twenty-four': 24, thirty: 30,
  'thirty-nine': 39, forty: 40, fifty: 50, sixty: 60, seventy: 70, 'one hundred': 100, 'two hundred': 200,
};
const NUMBER_RE = new RegExp(`(?<![\\w-])(${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')})(?![\\w-])`, 'gi');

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

const stripTags = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&(\w+|#\d+);/g, (all, e) => ENTITIES[e] ?? all).replace(/\s+/g, ' ').trim();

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

function shuffle(list, rand) {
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

// ——— The editor: Gemini Decision 2 ———

const RUBRIC = [
  'Broken: the other words in the passage give the answer away, or the passage makes no sense on its own.',
  'Weak: the blank is incidental wording, not a point of law.',
  'Good: the blank is a real legal ruling or measure and the case is clear.',
  'Excellent: a central, memorable ruling with a concrete case; a learner of this chapter would know it, others would have to think.',
];

export async function geminiRank(candidates, { apiKey, model = 'gemini-decision-2', fetchImpl = fetch }) {
  const input = candidates
    .map((c, i) => `Passage q${i} (${c.ref}). Answer choices: ${c.options.join(' / ')}. Correct answer: ${c.options[c.answer]}.\n${c.prompt}`)
    .join('\n\n');
  const questions = Object.fromEntries(candidates.map((c, i) => [`q${i}`, {
    type: 'score',
    instructions: `These are fill-in-the-blank quiz questions on Maimonides' Mishneh Torah; ${BLANK} marks the blank. How good a quiz question is passage q${i}?`,
    criteria: RUBRIC,
  }]));
  const res = await fetchImpl(DECISIONS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({ model, input, questions }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const { answers, usage } = await res.json();
  console.log('rambam-quiz: Gemini usage', JSON.stringify(usage || {}));
  const scores = candidates.map((_, i) => answers?.[`q${i}`]?.score);
  if (!scores.every(Number.isFinite)) throw new Error('Gemini returned no scores');
  return scores;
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
    en: cleanEn(en),
    he: stripTags(he[i]),
    ref: `${title.replace('Mishneh Torah, ', '')} ${chapter}:${i + 1}`,
    heRef: `${d.heRef || ''}:${i + 1}`,
    url: `${SEFARIA}/${encodeURIComponent(title.replace(/ /g, '_'))}.${chapter}.${i + 1}`,
  })).filter((h) => h.en);
}

export async function buildQuiz({ date, track, apiKey, model, fetchImpl = fetch }) {
  const refs = await todaysChapters(date, track, fetchImpl);
  const chapters = refs.flatMap(chaptersOf);
  const text = (await Promise.all(chapters.map((c) => halachot(c, fetchImpl)))).flat();
  const rand = rng(`${date}:${track}`);
  const all = text.flatMap((h) => candidatesFor(h, rand));
  if (!all.length) throw new Error('no questions could be made from this reading');
  // Keep the strongest kinds when there are more than the editor should see, then restore text order.
  const order = new Map(all.map((c, i) => [c, i]));
  const tie = new Map(all.map((c) => [c, rand()]));
  const candidates = [...all]
    .sort((a, b) => b.weight - a.weight || tie.get(a) - tie.get(b))
    .slice(0, MAX_CANDIDATES)
    .sort((a, b) => order.get(a) - order.get(b));

  let editor = 'rules';
  let scores = candidates.map((c) => c.weight + rand() * 0.2 - Math.abs(c.prompt.length - 240) / 2000);
  if (apiKey) {
    try {
      scores = await geminiRank(candidates, { apiKey, model, fetchImpl });
      editor = 'gemini';
    } catch (err) {
      console.error('rambam-quiz:', err.message);
    }
  }
  const label = refs.map((r) => r.replace('Mishneh Torah, ', '')).join(' · ');
  return { date, track, label, editor, questions: pick(candidates, scores) };
}
