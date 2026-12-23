// The day's quiz for /mega-maimonides/quiz. Built once per date and track, then kept in Netlify Blobs
// (which survives deploys) and on the CDN, so Gemini is called about twice a day, not once per player.
// Needs GOOGLE_AI_STUDIO_API_KEY in Netlify; without it the quiz still works. The key decides who pays:
// create it in a project on the billing account that holds the monthly Developer Program credit.
// Deliberately no GEMINI_API_KEY fallback, so an injected or borrowed key is never billed instead.
import { getStore } from '@netlify/blobs';
import { buildQuiz, TRACKS } from '../../lib/rambamQuiz.js';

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

function store() {
  try {
    return getStore({ name: 'rambam-quiz', consistency: 'strong' });
  } catch {
    return null; // local dev: no Blobs
  }
}

export async function GET({ url }) {
  const date = url.searchParams.get('date') || '';
  const track = url.searchParams.get('track') || 'three';
  if (!Object.hasOwn(TRACKS, track)) return json({ error: 'Unknown track' }, 400);
  // Only today, give or take a time zone: nobody can run up the bill by asking for other dates.
  const days = (Date.parse(date) - Date.parse(new Date().toISOString().slice(0, 10))) / 864e5;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(Math.abs(days) <= 1)) return json({ error: 'Only today’s quiz is available' }, 400);

  const key = `${date}-${track}`;
  const blobs = store();
  const env = (name) => import.meta.env[name] || process.env[name];
  try {
    const saved = await blobs?.get(key, { type: 'json' }).catch(() => null);
    const apiKey = env('GOOGLE_AI_STUDIO_API_KEY');
    const quiz = saved || (await buildQuiz({ date, track, apiKey, model: env('GEMINI_DECISION_MODEL') || undefined }));
    // Only an edited quiz is final; a rules-only one is rebuilt, so adding the key takes effect.
    if (!saved && quiz.editor === 'gemini') await blobs?.set(key, JSON.stringify(quiz)).catch(() => {});
    return json(quiz, 200, `public, durable, s-maxage=${quiz.editor === 'gemini' ? 86400 : 900}`);
  } catch (err) {
    console.error('rambam-quiz:', err);
    return json({ error: 'Could not build today’s quiz. Try again in a minute.' }, 502);
  }
}
