// Downloads every chapter of the Mishneh Torah (Sefaria, Touger English + Hebrew) into .cache/.
// Safe to stop and rerun: chapters already on disk are skipped.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const toc = JSON.parse(readFileSync(new URL('../../src/data/mega-maimonides/toc.json', import.meta.url)));
export const CACHE = new URL('./.cache/', import.meta.url);
export const CHAPTERS = toc.books.flatMap((b) => b.sections.flatMap((s) =>
  Array.from({ length: s.chapters }, (_, i) => ({ section: s.title, he: s.he, slug: s.slug, chapter: i + 1 }))));
export const fileOf = (c) => new URL(`${c.slug.replace(/[^A-Za-z_]/g, '')}.${c.chapter}.json`, CACHE);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchChapter(c) {
  const file = fileOf(c);
  if (existsSync(file)) return JSON.parse(readFileSync(file));
  const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(`${c.slug}.${c.chapter}`)}?version=english&version=hebrew`;
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (res?.ok) {
      const d = await res.json();
      const text = (lang) => [d.versions?.find((v) => v.language === lang)?.text || []].flat(3);
      const data = { en: text('en'), he: text('he') };
      mkdirSync(CACHE, { recursive: true });
      writeFileSync(file, JSON.stringify(data));
      await wait(700); // be polite to Sefaria
      return data;
    }
    if (tries > 6) throw new Error(`${c.slug}.${c.chapter}: ${res?.status ?? 'no response'}`);
    await wait(5000 * (tries + 1));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let done = 0;
  const failed = [];
  for (const c of CHAPTERS) {
    await fetchChapter(c).catch((e) => failed.push(e.message));
    if (++done % 100 === 0) console.log(done, 'of', CHAPTERS.length);
  }
  console.log('done', CHAPTERS.length - failed.length, 'failed', failed);
}
