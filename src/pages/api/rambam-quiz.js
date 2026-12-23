// The day's quiz for /mega-maimonides/quiz, from the question bank in src/data/rambam-quiz-bank/.
import { buildQuiz, TRACKS } from '../../lib/rambamQuiz.js';

const BANK = import.meta.glob('../../data/rambam-quiz-bank/*.json', { import: 'default' });
const loadBank = async (key) => BANK[`../../data/rambam-quiz-bank/${key}.json`]?.();

export const prerender = false;

const json = (body, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': cache,
      'Netlify-Vary': 'query=date|track',
    },
  });

export async function GET({ url }) {
  const date = url.searchParams.get('date') || '';
  const track = url.searchParams.get('track') || 'three';
  if (!Object.hasOwn(TRACKS, track)) return json({ error: 'Unknown track' }, 400);
  // Only today, give or take a time zone: nobody can run up the bill by asking for other dates.
  const days = (Date.parse(date) - Date.parse(new Date().toISOString().slice(0, 10))) / 864e5;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(Math.abs(days) <= 1)) return json({ error: 'Only today’s quiz is available' }, 400);

  try {
    const quiz = await buildQuiz({ date, track, loadBank });
    return json(quiz, 200, 'public, durable, s-maxage=86400');
  } catch (err) {
    console.error('rambam-quiz:', err);
    return json({ error: 'Could not build today’s quiz. Try again in a minute.' }, 502);
  }
}
