// Tefillin Violation Tickets: each ticket is an issue raised in one of the SCP Hilchot Tefillin
// shiurim. The ticket printer (public/tefillin-violation-tickets/index.html) prints a QR code that
// lands on /tefillin-violation-tickets/<slug>, which shows that stretch of the shiur's Sofer.ai
// transcript and its sources. Data: public/tefillin-violation-tickets/tickets.json and
// public/tefillin-violation-tickets/shiurim/shiur-<n>.json ([{t: seconds, text}], 30-second paragraphs).
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'public', 'tefillin-violation-tickets');

export interface Source { ref: string; he: string; en: string }
export interface Ticket {
  code: string; slug: string; title: string; he: string; desc: string; penalty: string;
  siman: number; seif: number; shiur: number; start: number; end: number; ruling: string; sources: Source[]; audio?: string;
}
export interface ShiurMeta { date: string; title: string; he: string; minutes: number }
export interface Para { t: number; text: string }

export interface SimanMeta { title: string; he: string }
interface Data { series: string; transcribedBy: string; shiurim: Record<string, ShiurMeta>; simanim: Record<string, SimanMeta>; tickets: Ticket[] }

let cache: Data | null = null;
export function ticketData(): Data {
  cache ??= JSON.parse(fs.readFileSync(path.join(DIR, 'tickets.json'), 'utf8')) as Data;
  return cache;
}

const shiurCache = new Map<number, Para[]>();
export function shiurParas(n: number): Para[] {
  if (!shiurCache.has(n)) {
    shiurCache.set(n, JSON.parse(fs.readFileSync(path.join(DIR, 'shiurim', `shiur-${n}.json`), 'utf8')));
  }
  return shiurCache.get(n)!;
}

/** The paragraphs of the ticket's section. */
export function excerpt(t: Ticket): Para[] {
  return shiurParas(t.shiur).filter((p) => p.t >= t.start && p.t < t.end);
}

export const clock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(sec).padStart(2, '0')}`;
};

/** Sofer marks transliterated words with <i>; keep those and escape everything else. */
export function safeTranscript(text: string): string {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/&lt;i&gt;/g, '<i>').replace(/&lt;\/i&gt;/g, '</i>');
}

export function sefariaUrl(ref: string): string | null {
  if (!/^(Menachot|Berakhot|Shulchan Arukh|Mishnah Berurah|Mishneh Torah)/.test(ref)) return null;
  const full = ref.replace(/^Mishneh Torah, Tefillin /, 'Mishneh Torah, Tefillin, Mezuzah and the Torah Scroll ');
  return 'https://www.sefaria.org/' + encodeURIComponent(full.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, '.');
}
