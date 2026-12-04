/** { feedId: eventCount } for the live Supabase feeds; the /calendars cards fill their counts from it. */
import type { APIRoute } from 'astro';
import { FEEDS } from '../../lib/calendar-feeds.js';

export const prerender = false;

export const GET: APIRoute = async () => {
  const url = import.meta.env.PUBLIC_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY;
  const counts: Record<string, number | null> = {};
  await Promise.all(
    Object.keys(FEEDS).map(async (feed) => {
      try {
        const res = await fetch(`${url}/rest/v1/calendar_events?calendar=eq.${feed}&select=id`, {
          method: 'HEAD',
          headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' },
        });
        const total = res.headers.get('content-range')?.split('/')[1];
        counts[feed] = res.ok && total && total !== '*' ? Number(total) : null;
      } catch {
        counts[feed] = null;
      }
    }),
  );
  return new Response(JSON.stringify(counts), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300',
      'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
};
