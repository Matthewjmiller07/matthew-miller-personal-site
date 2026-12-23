// Every question the text of one chapter can yield. Nothing is written by a model: each is the
// Rambam's own sentence with a ruling, a number or a term blanked out, or a ruling stated as
// true/false. The decision model then judges which of these are worth asking.
import { BLANK, NUMBERS, NUMBER_RE, VERDICTS, cleanEn, rng, shuffle, stripTags } from '../../src/lib/rambamQuiz.js';

const MAX = 440;
const MIN = 80;

export function sentences(text) {
  const cuts = [0];
  for (const m of text.matchAll(/[.?!]["”')\]]?\s+(?=["“'(\[]?[A-Z])/g)) cuts.push(m.index + m[0].length);
  cuts.push(text.length);
  return cuts.slice(0, -1).map((from, i) => ({ from, to: cuts[i + 1] }));
}

/** The sentence holding [at, end), with earlier ones for context while they fit and don't match `tell`. */
function window(text, at, end, tell) {
  const list = sentences(text);
  let i = list.findIndex((s) => at < s.to);
  let j = i;
  while (j < list.length - 1 && list[j].to < end) j++;
  const to = list[j].to;
  const clean = (from) => [...text.slice(from, to).matchAll(tell)].length === 1;
  if (to - list[i].from > MAX || !clean(list[i].from)) return null;
  while (i > 0 && to - list[i - 1].from <= MAX && clean(list[i - 1].from)) i--;
  const cut = text.slice(list[i].from, to).trimEnd();
  return cut.length >= MIN && at - list[i].from >= 20 ? { from: list[i].from, text: cut, sentence: list[j].from - list[i].from } : null;
}

const blanked = (w, at, len) => w.text.slice(0, at - w.from) + BLANK + w.text.slice(at - w.from + len);
const keepCase = (said, to) => (said[0] === said[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to);

// Rulings that can be turned into their opposite without breaking the grammar.
const FLIP = {
  may: 'may not', 'may not': 'may', should: 'should not', 'should not': 'should', must: 'need not', 'need not': 'must',
  liable: 'exempt', exempt: 'liable', permitted: 'forbidden', forbidden: 'permitted', pure: 'impure', impure: 'pure',
  valid: 'invalid', invalid: 'valid', acceptable: 'unacceptable', unacceptable: 'acceptable',
  obligated: 'not obligated', 'not obligated': 'obligated',
};

// Everyday rulings, too loose for the rules-only quiz but fine once a model has judged each one.
const EXTRA = [
  { options: ['may', 'may not'], re: /\b(may not|may)\b/g, map: {} }, // lower case only: not the month
  { options: ['should', 'should not'], re: /\b(should not|should)\b/gi, map: {} },
  { options: ['must', 'need not'], re: /\b(need not|must(?! not))\b/gi, map: {} },
];
const RULINGS = [...VERDICTS.filter((x) => !x.weak), ...EXTRA];

/** Transliterated terms (italics in the translation) used anywhere in a chapter's raw English. */
export function termsOf(rawEn) {
  const terms = rawEn.flatMap((html) => {
    const body = String(html).replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/<i class="footnote">(?:<i>.*?<\/i>|.)*?<\/i>/g, '');
    return [...body.matchAll(/<i>([^<]{3,24})<\/i>/g)].map((m) => stripTags(m[1]).replace(/[^\p{L}' -]/gu, '').trim());
  });
  return [...new Set(terms.filter((t) => /^[a-z]/.test(t) && !/^(not|and|the|all|any|one|may)\b/.test(t)))];
}

/** `chapter` = { en: [raw html], he: [..] }; `pool` = terms of the whole section, for distractors. */
export function chapterCandidates(chapter, id, pool) {
  const rand = rng(id);
  const out = [];
  const seen = new Set();
  const add = (q) => {
    const key = `${q.k}|${q.p}`;
    if (!seen.has(key) && q.a >= 0) { seen.add(key); out.push(q); }
  };
  const terms = termsOf(chapter.en);

  chapter.en.forEach((html, i) => {
    const text = cleanEn(html);
    const h = i + 1;

    for (const v of RULINGS) {
      for (const m of text.matchAll(v.re)) {
        const said = m[0].toLowerCase();
        const before = text.slice(0, m.index);
        const w = window(text, m.index, m.index + m[0].length, v.re);
        if (!w || /\ban?\s$/i.test(before)) continue;
        const answer = v.options.indexOf(v.map[said] || said);
        add({ k: 'ruling', h, p: blanked(w, m.index, m[0].length), o: v.options, a: answer, w: m[0] });
        // The same ruling as a true/false statement, about half of them turned around.
        if (!FLIP[said] || /\b(not|no|nor|neither|never)\s(\w+\s)?$/i.test(before)) continue;
        const flip = rand() < 0.5;
        const at = m.index - w.from;
        const statement = flip ? w.text.slice(0, at) + keepCase(m[0], FLIP[said]) + w.text.slice(at + m[0].length) : w.text;
        add({ k: 'truefalse', h, p: statement, o: ['True', 'False'], a: flip ? 1 : 0, w: m[0] });
      }
    }

    for (const m of text.matchAll(NUMBER_RE)) {
      const word = m[0].toLowerCase();
      if (/(chapter|halachah|halachot)\s$/i.test(text.slice(0, m.index))) continue;
      const w = window(text, m.index, m.index + m[0].length, new RegExp(`(?<![\\w-])${word}(?![\\w-])`, 'gi'));
      if (!w) continue;
      const near = Object.entries(NUMBERS).filter(([, n]) => n !== NUMBERS[word])
        .sort((a, b) => Math.abs(a[1] - NUMBERS[word]) - Math.abs(b[1] - NUMBERS[word])).slice(0, 6).map(([x]) => x);
      const o = [word, ...shuffle(near, rand).slice(0, 3)].sort((a, b) => NUMBERS[a] - NUMBERS[b]);
      add({ k: 'number', h, p: blanked(w, m.index, m[0].length), o, a: o.indexOf(word), w: m[0] });
    }

    for (const term of terms) {
      const re = new RegExp(`(?<![\\w-])${term}(?![\\w-])`, 'gi');
      const m = [...text.matchAll(re)][0];
      if (!m) continue;
      const w = window(text, m.index, m.index + m[0].length, re);
      // Distractors must not already appear in the passage.
      const others = w && shuffle(pool.filter((t) => t !== term && !t.includes(term) && !term.includes(t) && !w.text.toLowerCase().includes(t)), rand).slice(0, 3);
      if (!w || others.length < 3) continue;
      const o = shuffle([term, ...others], rand);
      add({ k: 'term', h, p: blanked(w, m.index, m[0].length), o, a: o.indexOf(term), w: m[0] });
    }
  });
  return out;
}
