#!/usr/bin/env node
// Builds the Daily Rambam question bank: up to 15 questions per chapter in three sets of five.
//   node scripts/rambam-quiz/build-bank.mjs --dry-run          yield and price, no API calls
//   node scripts/rambam-quiz/build-bank.mjs --limit 5          a pilot
//   node scripts/rambam-quiz/build-bank.mjs --max-usd 8        everything not yet in the bank
//   node scripts/rambam-quiz/build-bank.mjs --rechoose         redo the picking from saved judgments, free
// The Google AI Studio key comes from GOOGLE_AI_STUDIO_API_KEY, or is added by the cloud
// environment's proxy (network secret on generativelanguage.googleapis.com, header x-goog-api-key;
// run with NODE_USE_ENV_PROXY=1). Reruns skip chapters already banked.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BLANK, rng, shuffle } from '../../src/lib/rambamQuiz.js';
import { chapterCandidates, termsOf } from './candidates.mjs';
import { CHAPTERS, fetchChapter } from './fetch-text.mjs';

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const DRY = process.argv.includes('--dry-run');
const LIMIT = Number(arg('--limit', Infinity));
const MAX_USD = Number(arg('--max-usd', 8));
const MODEL = process.env.GEMINI_DECISION_MODEL || 'gemini-decision-2';
const USD_PER_TOKEN = 0.10 / 1e6; // input; output is free
const MAX_PER_CALL = 60;
const PER_CHAPTER = 15;
// A candidate must pass all three checks, and the blind solver must not be sure of a different answer.
const MIN_CHECK = 0.5;
const MIN_SOLVE = 0.12;
const BANK = new URL('../../src/data/rambam-quiz-bank/', import.meta.url);
// Raw judgments are kept, so the cut-offs can be retuned and the bank rebuilt without paying again.
const JUDGMENTS = new URL('./.cache/judgments/', import.meta.url);
export const bankKey = (slug) => slug.replace(/[^A-Za-z_]/g, '');

const KIND = {
  ruling: 'fill-in-the-blank on a ruling',
  number: 'fill-in-the-blank on a number',
  term: 'fill-in-the-blank on a halachic term',
  truefalse: 'true-or-false statement (a false one has had its ruling reversed on purpose)',
};

// Pass 1: three narrow yes/no checks a candidate. Narrow questions judge better than one "how good is it?".
const CHECKS = {
  alone: ['Can question {q} be understood and answered from its own passage, without the surrounding text?',
    'The case and what is being asked are both clear.', 'It refers to something not shown, or is a fragment.'],
  law: ['Does question {q} test a point of law worth remembering?',
    'It turns on a real ruling, measure or concept.', 'It turns on incidental wording, an introduction or a proof text.'],
  fair: ['Is the marked answer to question {q} clearly right, and every other choice clearly wrong?',
    'Exactly one choice fits.', 'Another choice also fits, the marked one is doubtful, or the passage gives it away.'],
};

/** At most MAX_PER_CALL, taking the kinds in turn so no kind crowds out the others. */
function sample(list, rand) {
  if (list.length <= MAX_PER_CALL) return list;
  const queues = Object.keys(KIND).map((k) => shuffle(list.filter((q) => q.k === k), rand));
  const out = [];
  while (out.length < MAX_PER_CALL) for (const q of queues) if (q.length && out.length < MAX_PER_CALL) out.push(q.pop());
  return out.sort((a, b) => a.h - b.h);
}

export function judgeRequest(title, list) {
  const passages = list.map((q, i) =>
    `Question q${i} (${KIND[q.k]}). Choices: ${q.o.join(' / ')}. Marked answer: ${q.o[q.a]}.\n${q.p}`).join('\n\n');
  return {
    model: MODEL,
    input: `Candidate quiz questions on Maimonides' Mishneh Torah, ${title}. ${BLANK} marks a blank.\n\n${passages}`,
    questions: Object.fromEntries(list.flatMap((_, i) => Object.entries(CHECKS).map(([name, [ask, yes, no]]) =>
      [`q${i}_${name}`, { type: 'noul', instructions: ask.replace('{q}', `q${i}`), criteria: { true_description: yes, false_description: no } }]))),
  };
}

// Pass 2: the model sits the quiz. Each passage travels inside its own question, so no other
// candidate (often the same sentence with a different blank) can give the answer away.
export function solveRequest(title, list) {
  return {
    model: MODEL,
    input: `A quiz on Maimonides' Mishneh Torah, ${title}. Answer each question according to Maimonides' ruling.`,
    questions: Object.fromEntries(list.map(([i, q]) => [`q${i}`, q.k === 'truefalse'
      ? { type: 'noul', instructions: `True or false, according to Maimonides?\n${q.p}` }
      : { type: 'choice', instructions: `Which choice belongs in the blank (${BLANK})?\n${q.p}`, criteria: Object.fromEntries(q.o.map((o) => [o, o])) }])),
  };
}

async function judge(body) {
  const key = process.env.GOOGLE_AI_STUDIO_API_KEY;
  for (let tries = 0; ; tries++) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/decisions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key && { 'x-goog-api-key': key }) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
    if (res.ok) return res.json();
    const why = `Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`;
    if (tries >= 5 || (res.status !== 429 && res.status < 500)) throw new Error(why);
    await new Promise((r) => setTimeout(r, 5000 * 2 ** tries));
  }
}

const passed = (checks) => checks && Object.keys(CHECKS).every((c) => checks[c] >= MIN_CHECK);
const quality = (checks) => checks.alone * checks.law * checks.fair;

/** The model's probability of the marked answer: low means hard, or something wrong with the question. */
function solved(q, answer) {
  if (!answer) return NaN;
  if (q.k !== 'truefalse') return answer.probabilities[q.o[q.a]];
  return q.a === 0 ? answer.noul : 1 - answer.noul;
}

/**
 * The best PER_CHAPTER, at most two per halachah (never on the same word) and six of a kind, dealt
 * into three sets of five: each year's set gets the same spread, and runs from easiest to hardest.
 */
export function choose(list, judged) {
  const ranked = list.map((q, i) => ({ q, ...judged[i] }))
    .filter((x) => passed(x.checks) && x.p >= MIN_SOLVE)
    .sort((a, b) => quality(b.checks) - quality(a.checks));
  const chosen = [];
  for (const { q, p, checks } of ranked) {
    const same = chosen.filter((x) => x.h === q.h);
    if (same.length >= 2 || same.some((x) => x.w.toLowerCase() === q.w.toLowerCase())) continue;
    if (chosen.filter((x) => x.k === q.k).length >= 6) continue;
    chosen.push({ ...q, d: Math.round((1 - p) * 100) / 100, s: Math.round(quality(checks) * 100) / 100 });
    if (chosen.length === PER_CHAPTER) break;
  }
  const sets = [[], [], []];
  for (const q of [...chosen].sort((a, b) => a.d - b.d)) {
    const free = sets.filter((s) => s.length < 5);
    const fresh = free.filter((s) => !s.some((x) => x.h === q.h));
    (fresh.length ? fresh : free).sort((a, b) => a.length - b.length)[0].push(q);
  }
  return sets;
}

async function main() {
  if (process.argv.includes('--rechoose')) return rechoose();
  const sectionTerms = new Map();
  async function poolFor(section) {
    if (!sectionTerms.has(section)) {
      sectionTerms.set(section, (async () => {
        const texts = [];
        for (const c of CHAPTERS.filter((x) => x.slug === section)) texts.push(await fetchChapter(c));
        return [...new Set(texts.flatMap((t) => termsOf(t.en)))];
      })());
    }
    return sectionTerms.get(section);
  }
  const allTerms = async (section) => {
    const own = await poolFor(section);
    // A section with hardly any transliterated terms borrows from a general list.
    return own.length >= 8 ? own : [...own, 'niddah', 'terumah', 'sheviit', 'mikveh', 'chametz', 'sukkah', 'korban', 'ketubah', 'get', 'eruv'];
  };

  const banks = new Map();
  const bankOf = (slug) => {
    if (!banks.has(slug)) {
      const file = new URL(`${bankKey(slug)}.json`, BANK);
      banks.set(slug, existsSync(file) ? JSON.parse(readFileSync(file)) : {});
    }
    return banks.get(slug);
  };
  const only = arg('--only', ''); // a section title, to pilot one section
  const todo = CHAPTERS.filter((c) => (!only || c.section === only) && (DRY || !bankOf(c.slug)[c.chapter])).slice(0, LIMIT);
  let tokens = 0;
  let done = 0;
  let stop = '';
  const counts = [];
  const failed = [];

  async function ask(body) {
    if (DRY) { tokens += JSON.stringify(body).length / 4; return null; }
    const res = await judge(body);
    tokens += res.usage?.total_input_tokens ?? JSON.stringify(body).length / 4;
    const missing = Object.keys(body.questions).filter((k) => !res.answers?.[k]);
    if (missing.length) throw new Error(`${missing.length} answers missing: ${JSON.stringify(res).slice(0, 300)}`);
    return res.answers;
  }

  async function one(c) {
    const id = `${c.section} ${c.chapter}`;
    const list = sample(chapterCandidates(await fetchChapter(c), id, await allTerms(c.slug)), rng(id));
    counts.push({ id, n: list.length, kinds: list.map((q) => q.k), unique: new Set(list.map((q) => q.h)).size });
    if (!list.length) return;
    const first = await ask(judgeRequest(id, list));
    // Dry run: price the second pass as if 25 candidates survive the first.
    const judged = list.map((_, i) => ({ checks: first && Object.fromEntries(Object.keys(CHECKS).map((n) => [n, first[`q${i}_${n}`].noul])) }));
    const survivors = list.map((q, i) => [i, q]).filter(([i]) => (first ? passed(judged[i].checks) : true));
    const second = survivors.length ? await ask(solveRequest(id, first ? survivors : survivors.slice(0, 25))) : null;
    if (DRY) return;
    for (const [i, q] of survivors) judged[i].p = solved(q, second?.[`q${i}`]);
    mkdirSync(JUDGMENTS, { recursive: true });
    writeFileSync(new URL(`${bankKey(c.slug)}.${c.chapter}.json`, JUDGMENTS), JSON.stringify({ list, judged }));
    const bank = bankOf(c.slug);
    bank[c.chapter] = choose(list, judged);
    mkdirSync(BANK, { recursive: true });
    writeFileSync(new URL(`${bankKey(c.slug)}.json`, BANK), JSON.stringify(bank) + '\n');
  }

  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < todo.length && !stop) {
      const c = todo[next++];
      await one(c).catch((e) => {
        failed.push(`${c.section} ${c.chapter}: ${e.message}`);
        if (failed.length >= 10) stop = 'too many failures';
      });
      if (tokens * USD_PER_TOKEN >= MAX_USD && !DRY) stop = `reached the $${MAX_USD} limit`;
      if (++done % 100 === 0) console.log(`${done}/${todo.length}  $${(tokens * USD_PER_TOKEN).toFixed(2)}`);
    }
  }));

  const total = counts.reduce((n, c) => n + c.n, 0);
  console.log(`\n${DRY ? 'DRY RUN. ' : ''}${done} chapters, ${total} candidate questions, ~${Math.round(tokens).toLocaleString()} input tokens, $${(tokens * USD_PER_TOKEN).toFixed(2)}`);
  if (DRY) {
    // Two a halachah at most, so a short chapter cannot reach fifteen however many candidates it has.
    const at = (n) => counts.filter((c) => Math.min(c.n, c.unique * 2) >= n).length;
    console.log(`Chapters that can fill: 15 questions ${at(15)}, 10+ ${at(10)}, 5+ ${at(5)}, under 5: ${counts.length - at(5)}  (upper limit, before the model rejects any)`);
    console.log('By kind:', Object.fromEntries(Object.keys(KIND).map((k) => [k, counts.reduce((n, c) => n + c.kinds.filter((x) => x === k).length, 0)])));
  }
  if (stop) console.log('Stopped:', stop);
  if (failed.length) console.log('Failed:', failed.slice(0, 10));
}

function rechoose() {
  const banks = {};
  for (const c of CHAPTERS) {
    const file = new URL(`${bankKey(c.slug)}.${c.chapter}.json`, JUDGMENTS);
    if (!existsSync(file)) continue;
    const { list, judged } = JSON.parse(readFileSync(file));
    (banks[bankKey(c.slug)] ||= {})[c.chapter] = choose(list, judged);
  }
  mkdirSync(BANK, { recursive: true });
  for (const [key, bank] of Object.entries(banks)) writeFileSync(new URL(`${key}.json`, BANK), JSON.stringify(bank) + '\n');
  console.log('rebuilt', Object.keys(banks).length, 'sections');
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
