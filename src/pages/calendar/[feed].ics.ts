/**
 * Live calendar feeds: /calendar/<feed>.ics for every feed in FEEDS (src/lib/calendar-feeds.js).
 * Rendered from Supabase calendar_events on request, so the pipelines' inserts are live
 * without a deploy. Cached at Netlify's edge for an hour.
 * (Static feeds such as hayom_yom.ics are plain files in public/calendar/ and never reach here.)
 */
import type { APIRoute } from 'astro';
import { FEEDS, buildIcs, fetchFeedEvents } from '../../lib/calendar-feeds.js';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const feedId = params.feed ?? '';
  if (!Object.hasOwn(FEEDS, feedId)) return new Response('Not found', { status: 404 });

  const url = import.meta.env.PUBLIC_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY;
  try {
    const events = await fetchFeedEvents(feedId, { url, key });
    return new Response(buildIcs(feedId, events), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `inline; filename="${feedId}.ics"`,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=900',
        'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=3600, stale-while-revalidate=86400',
        'X-Event-Count': String(events.length),
      },
    });
  } catch (err) {
    // Never serve an empty calendar on a failure: subscribers' apps would drop every event.
    // A 503 makes them keep what they have and retry later.
    console.error(`calendar ${feedId}:`, err);
    return new Response('Calendar temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '600', 'Cache-Control': 'no-store' },
    });
  }
};
