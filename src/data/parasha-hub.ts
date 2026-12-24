// The parasha hub (/parasha): every per-parasha resource on the site, joined to the 5787
// reading calendar. The calendar is the PhDs on the Parsha season (Israel schedule), so a
// new sheet, reader or book shows up here as soon as its data file exists.
import season from './phds-on-the-parsha/season-5787.json';
import { books } from './parasha-books/books.mjs';
import { sheets as simonSheets } from './uriel-simon-reader';
import dweck from './dweck-haftara/episodes.json';
import levyThesesData from './levy-theses.json';
import coinsData from './boi-bible-coins.json';
import paintedTorah from './painted-torah/index.json';

const SHEET_FILES = import.meta.glob('./parasha-sheets/*.json', { eager: true, import: 'default' }) as Record<
  string,
  { slug: string }
>;

// Spelling-insensitive key: "Lech Lecha", "lech-lecha" and "Lech-Lecha" all become "lechlecha".
const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');

// Where the season's spelling differs from the site's slugs or Shnayim Mikra's list.
const SLUG_ALIAS: Record<string, string> = { breishit: 'bereshit' };
const SHNAYIM_NAMES = [
  'Bereshit', 'Noach', 'Lech-Lecha', 'Vayera', 'Chayei Sarah', 'Toldot', 'Vayetze', 'Vayishlach',
  'Vayeshev', 'Miketz', 'Vayigash', 'Vayechi', 'Shemot', "Va'era", 'Bo', 'Beshalach',
  'Yitro', 'Mishpatim', 'Terumah', 'Tetzaveh', 'Ki Tisa', 'Vayakhel', 'Pekudei', 'Vayikra',
  'Tzav', 'Shmini', 'Tazria', 'Metzora', 'Acharei Mot', 'Kedoshim', 'Emor', 'Behar',
  'Bechukotai', 'Bamidbar', 'Nasso', "Beha'alotecha", "Sh'lach", 'Korach', 'Chukat', 'Balak',
  'Pinchas', 'Matot', 'Masei', 'Devarim', "Va'etchanan", 'Eikev', "Re'eh", 'Shoftim',
  'Ki Teitzei', 'Ki Tavo', 'Nitzavim', 'Vayelech', "Ha'azinu", "V'Zot HaBerachah",
];
const SHNAYIM_ALIAS: Record<string, string> = {
  breishit: 'bereshit', vayetzei: 'vayetze', naso: 'nasso', behaalotcha: 'behaalotecha',
  shelach: 'shlach', vayeilech: 'vayelech',
};
// "Lech Lecha" → "lech-lecha", "Beha'alotcha" → "behaalotcha".
const slugOf = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const shnayimByKey = Object.fromEntries(SHNAYIM_NAMES.map((n) => [key(n), n]));

const sheetSlugByKey = Object.fromEntries(Object.values(SHEET_FILES).map((s) => [key(s.slug), s.slug]));
const bookByKey = Object.fromEntries(books.map((b: { slug: string }) => [key(b.slug), b]));
const simonByKey = Object.fromEntries(simonSheets.map((s) => [key(s.slug), s]));
const dweckByKey = Object.fromEntries(dweck.episodes.map((e) => [key(e.parsha), e]));

// The Levy theses: McGill M.A. theses from B. Barry Levy's "History of the Jewish
// Interpretation of the Bible" stream, each tracing one verse/passage through its
// Jewish interpretation. Data: src/data/levy-theses.json (also mirrored into the
// Mega Bible's literary_bible table, keyed to the same verses).
export interface LevyThesis {
  author: string;
  title: string;
  year: number;
  book: string;
  chapter: number;
  verse: number;
  verseEnd: number | null;
  ref: string;
  parsha: string;
  blurb: string;
  url: string;
  urlLabel: string;
  anchor: string; // in-page anchor of this thesis's card in the #levy-theses section
}
const thesisAnchor = (author: string) => `levy-${author.split(' ').pop()!.toLowerCase().replace(/[^a-z]/g, '')}`;
export const levyTheses: LevyThesis[] = [...(levyThesesData.theses as Omit<LevyThesis, 'anchor'>[])]
  .sort((a, b) => a.year - b.year)
  .map((t) => ({ ...t, anchor: thesisAnchor(t.author) }));
export const levyThesesIntro = levyThesesData.intro;

// "Genesis 37:1–40:23" → comparable [chapter, verse] endpoints.
const refRange = (ref: string) => {
  const m = ref.replace(/–/g, '-').match(/^(\w+) (\d+):(\d+)-(\d+):(\d+)$/);
  if (!m) return null;
  return { book: m[1], from: [Number(m[2]), Number(m[3])] as const, to: [Number(m[4]), Number(m[5])] as const };
};
const pos = (c: number, v: number) => c * 1000 + v;
// Theses whose verse/passage falls inside this week's Torah reading. A thesis on a
// haftarah (Binik on Joshua 2, read with Shelach) attaches by parsha name instead.
const thesesForWeek = (w: any): LevyThesis[] => {
  const range = refRange(w.ref);
  return levyTheses.filter((t) => {
    if (range && t.book === range.book) {
      const from = pos(t.chapter, t.verse);
      const to = pos(t.chapter, t.verseEnd ?? t.verse);
      if (from >= pos(range.from[0], range.from[1]) && to <= pos(range.to[0], range.to[1])) return true;
    }
    return key(t.parsha.replace(/\(.*\)/, '')) === key(w.parsha);
  });
};

// Rabbi Dweck's haftara episodes (The Parasha with Rabbi Dweck, 5787), newest first.
export const dweckShow = dweck.show;
export const dweckEpisodes = [...dweck.episodes].sort((a, b) => b.date.localeCompare(a.date));

export interface Link {
  kind: 'simon' | 'dweck' | 'sheet' | 'balashon' | 'book' | 'phd' | 'thesis' | 'coin' | 'mega' | 'shnayim' | 'sefaria' | 'painting';
  label: string;
  href: string;
  note?: string;
  noteHref?: string; // when set, the note itself renders as a link (e.g. a PhD guest's cited work)
  img?: string; // optional thumbnail (coin links carry the coin's image)
}

// The Bank of Israel "Pictures from the Bible" (תמונות מן התנ״ך) coins: one
// commemorative coin on a biblical scene a year, 1994–2025. Data:
// src/data/boi-bible-coins.json (also mirrored into the Mega Bible's
// literary_bible table, keyed to the same verses). The Bank's catalog names
// each scene but prints no chapter and verse, so every verse/parsha mapping
// is INFERENCE from the depicted scene and is labelled as such wherever shown.
export interface BibleCoin {
  year: number;
  name_en: string;
  name_he: string;
  slug: string;
  image: string;
  book: string;
  chapter: number;
  verse: number;
  chapter_end: number;
  verse_end: number;
  ref: string;
  parsha: string | null;
  attach: 'torah' | 'haftarah' | null;
  association: string | null;
  note: string;
  boi_url: string;
  words?: string;
  alt?: { book: string; chapter: number; verse: number; ref: string };
  anchor: string; // in-page anchor of this coin's card in the #bible-coins section
}
export const bibleCoins: BibleCoin[] = [...(coinsData.coins as Omit<BibleCoin, 'anchor'>[])]
  .sort((a, b) => a.year - b.year)
  .map((c) => ({ ...c, anchor: `coin-${c.year}` }));
// Canonical Tanakh order — the DEFAULT order for presenting the coins as a
// set (the /bible-coins page and the hub's #bible-coins grid): book order,
// then chapter, then verse. (Genesis 1 first; the year of issue is card
// metadata, not the sort key.) bibleCoins above stays year-ordered for the
// per-week joins; sort a copy with byBibleOrder wherever a set is displayed.
export const TANAKH_BOOK_ORDER = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy',
  'Joshua', 'Judges', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings',
  'Isaiah', 'Jeremiah', 'Ezekiel',
  'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum',
  'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Psalms', 'Proverbs', 'Job', 'Song of Songs', 'Ruth', 'Lamentations',
  'Ecclesiastes', 'Esther', 'Daniel', 'Ezra', 'Nehemiah',
  '1 Chronicles', '2 Chronicles',
];
const tanakhIdx = (book: string) => {
  const i = TANAKH_BOOK_ORDER.indexOf(book);
  return i === -1 ? TANAKH_BOOK_ORDER.length : i;
};
export const byBibleOrder = (
  a: { book: string; chapter: number; verse: number; year?: number },
  b: { book: string; chapter: number; verse: number; year?: number },
) =>
  tanakhIdx(a.book) - tanakhIdx(b.book) ||
  a.chapter - b.chapter ||
  a.verse - b.verse ||
  (a.year ?? 0) - (b.year ?? 0);
export const bibleCoinsCanon: BibleCoin[] = [...bibleCoins].sort(byBibleOrder);
export const coinsIntro = coinsData.series.intro;
export const coinsCatalogUrl = coinsData.series.catalog_url;
// Coins whose scene falls inside this week's Torah reading (verse-range
// containment, like the theses). A coin on a haftarah (Solomon's Judgment,
// read with Miketz; Deborah, read with Beshalach) attaches by parsha name.
const coinsForWeek = (w: any): BibleCoin[] => {
  const range = refRange(w.ref);
  return bibleCoins.filter((c) => {
    if (c.attach === 'torah' && range && c.book === range.book) {
      if (pos(c.chapter, c.verse) >= pos(range.from[0], range.from[1]) &&
          pos(c.chapter_end, c.verse_end) <= pos(range.to[0], range.to[1])) return true;
    }
    if (c.attach === 'haftarah' && c.parsha) return key(c.parsha) === key(w.parsha);
    return false;
  });
};

// Where a PhD guest's cited work has a verified record of its own, the note links
// there rather than to the scholar's profile in the season data (guest.url).
// Bernat: *Sign of the Covenant* (SBL Press, Ancient Israel and Its Literature 3,
// 2009), hosted by the publisher; verified resolving 2026-10-20.
const PHD_WORK_URL: Record<string, string> = {
  lechlecha: 'https://www.sbl-site.org/wp-content/uploads/2024/12/Bernat_Sign.pdf',
};

export interface Week {
  n: number;
  slug: string; // URL slug for per-week pages that cover every parasha (/balashon/<slug>)
  parsha: string;
  hebrew: string;
  ref: string;
  date: string; // Shabbat it is read (Israel)
  book: string;
  links: Link[];
}

export const weeks: Week[] = season.weeks.map((w: any) => {
  const k = SLUG_ALIAS[key(w.parsha)] ?? key(w.parsha);
  const [book, start] = w.ref.split(' ');
  const chapter = start.split(':')[0];
  const links: Link[] = [];

  const simon = simonByKey[k];
  if (simon) links.push({ kind: 'simon', label: 'Uriel Simon Reader', href: `/uriel-simon/${simon.slug}`, note: simon.title });

  const ep = dweckByKey[k];
  if (ep) links.push({ kind: 'dweck', label: 'Rabbi Dweck on the haftara', href: `#dweck-${ep.slug}`, note: `“${ep.title},” ${ep.haftara}` });

  const sheetSlug = sheetSlugByKey[k];
  if (sheetSlug) links.push({ kind: 'sheet', label: 'Parasha sheet', href: `/parasha-sheet/${sheetSlug}` });

  links.push({ kind: 'balashon', label: 'Balashon reader', href: `/balashon/${slugOf(w.parsha)}`, note: 'The parasha’s Hebrew words, traced by Balashon' });

  const pb = bookByKey[k];
  if (pb) links.push({ kind: 'book', label: 'Picture book', href: `/parasha-books/${pb.slug}`, note: pb.title });

  if (w.guest?.name) {
    links.push({
      kind: 'phd',
      label: 'PhDs on the Parsha',
      href: '/phds-on-the-parsha',
      note: `${w.guest.name}, “${w.guest.title}”`,
      noteHref: PHD_WORK_URL[k] ?? (w.guest.url || undefined),
    });
  }

  for (const t of thesesForWeek(w)) {
    links.push({
      kind: 'thesis',
      label: 'Levy thesis',
      href: `#${t.anchor}`,
      note: `${t.author} on ${t.ref} (${t.year})`,
    });
  }

  for (const c of coinsForWeek(w)) {
    links.push({
      kind: 'coin',
      label: 'Bible coin',
      href: `/bible-coins#${c.anchor}`,
      note: `${c.year} · “${c.name_en}” (${c.name_he}) · ${c.ref} · inferred`,
      noteHref: c.boi_url,
      img: `/images/coins/${c.image}`,
    });
  }

  // The Painted Torah: every chapter painted, filed under the parsha of the verse it paints.
  for (const p of paintedTorah.filter((x) => key(x.parsha) === key(w.parsha))) {
    links.push({
      kind: 'painting',
      label: `${p.book} ${p.ch}:${p.v}`,
      href: `/painted-torah?parsha=${p.slug}#${p.book.toLowerCase()}-${p.ch}`,
      img: p.img.replace('.jpg', '-t.jpg'),
    });
  }

  links.push({ kind: 'mega', label: 'Mega Bible', href: `/mega-bible?book=${book}&chapter=${chapter}` });

  const shn = shnayimByKey[SHNAYIM_ALIAS[key(w.parsha)] ?? key(w.parsha)];
  if (shn) links.push({ kind: 'shnayim', label: 'Shnayim Mikra', href: `/mega-bible/shnayim?parsha=${encodeURIComponent(shn)}` });

  const sefariaRef = w.ref.replace(/–/g, '-').replace(/ /g, '_');
  links.push({ kind: 'sefaria', label: 'Sefaria', href: `https://www.sefaria.org/${sefariaRef}` });

  return { n: w.n, slug: slugOf(w.parsha), parsha: w.parsha, hebrew: w.hebrew, ref: w.ref, date: w.date, book, links };
});

export const BOOKS = [
  { name: 'Bereshit', en: 'Genesis', he: 'בראשית' },
  { name: 'Shemot', en: 'Exodus', he: 'שמות' },
  { name: 'Vayikra', en: 'Leviticus', he: 'ויקרא' },
  { name: 'Bamidbar', en: 'Numbers', he: 'במדבר' },
  { name: 'Devarim', en: 'Deuteronomy', he: 'דברים' },
];

// Series that follow the parasha week by week.
export const series = [
  {
    name: 'The Uriel Simon Reader',
    href: '/uriel-simon',
    kind: 'Reader',
    text: 'A text and a teaching each week, in memory of Prof. Uriel Simon z"l: the verses beside his own words, on two printable pages.',
  },
  {
    name: 'The Parasha with Rabbi Dweck',
    href: '#dweck',
    kind: 'Podcast',
    text: "This year Rabbi Joseph Dweck is teaching the haftara: each week's prophetic reading, what it says and how it answers the parasha.",
  },
  {
    name: 'Parasha Sheets',
    href: '/parasha-sheet/noach',
    kind: 'Study sheet',
    text: 'Two-page sheets built from the Mega Bible: word and root counts, the words found nowhere else in Tanakh, what the parasha calls God, and Biblical → Modern Hebrew with National Library evidence.',
  },
  {
    name: 'The Balashon Shabbat Reader',
    href: '/balashon',
    kind: 'Reader',
    text: "Two printable pages for the Shabbat table from David Curwin's Balashon, the Hebrew Language Detective: the parasha's words, each with its verse and his account of where it comes from.",
  },
  {
    name: 'Parasha Books',
    href: '/parasha-books',
    kind: 'Picture book',
    text: 'Peshat-based picture books for kids, with the pesukim on every page. Upload your own children to star in them.',
  },
  {
    name: 'PhDs on the Parsha',
    href: '/phds-on-the-parsha',
    kind: 'Podcast',
    text: 'One parsha, one guest who wrote a doctorate on it. The full 5787 season schedule.',
  },
  {
    name: 'The History of a Verse',
    href: '#levy-theses',
    kind: 'Theses',
    text: "McGill M.A. theses from B. Barry Levy's stream on the history of Jewish interpretation: one verse, a hundred sources, a whole thesis. Each is attached to its verse in the Mega Bible.",
  },
  {
    name: 'Pictures from the Bible',
    href: '/bible-coins',
    kind: 'Coins',
    text: "The Bank of Israel's commemorative coins on biblical scenes, one a year since 1994 — each mapped to its verse and its parasha, and attached to its verse in the Mega Bible. Verse mappings are inferred from the scenes.",
  },
];

// Tools that work on any parasha.
export const tools = [
  { name: 'Mega Bible', href: '/mega-bible', text: 'The whole Tanakh in one reader: morphology, literary devices, haftarot by rite, translations, 929 audio.' },
  { name: 'Shnayim Mikra', href: '/mega-bible/shnayim', text: 'The parasha twice in Hebrew and once in Targum Onkelos, a few verses at a time, with Rashi if you want him.' },
  { name: 'Parsha Explorer', href: '/parsha-explorer', text: 'Lemmas, parts of speech and word statistics for any parsha or aliyah.' },
  { name: 'Haftarah Explorer', href: '/haftarah-explorer', text: 'Every haftarah across rites: lengths, overlaps and texts.' },
  { name: 'Parsha Art', href: '/parsha-art', text: "This week's parsha from Sefaria's calendar, with its aliyot and an illustration of its iconic scene." },
  { name: 'The Painted Torah', href: '/painted-torah', text: 'Every chapter of the Torah as a painting, art-directed by Jev; filter by parasha.' },
  { name: 'The Book of Generations', href: '/genealogies', text: 'Every name in the genealogies of Bereshit and Noach, as a family tree and a timeline.' },
  { name: 'Literary Bible', href: '/literary-bible', text: 'The Hebrew Bible with its literary devices colour-coded.' },
  { name: 'Source Sheet Creator', href: '/source-sheet-creator', text: 'Type a topic and get a printable Hebrew–English source sheet.' },
  { name: 'Jewish Learning Hub', href: '/jewish-learning-hub', text: "Today's whole learning calendar: parasha, Daf Yomi, Mishnah, 929, Rambam and more." },
];
