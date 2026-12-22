export const prerender = false;

/**
 * /bible-maps: a congregation asks for a print, or opens the link it was sent.
 *
 * POST { name, email, interest?, role?, congregation?, uses?, quantity?, timing?, town?, design?, note?, lead?, src? } saves it in
 *      Supabase `bible_map_requests` with the anon key (RLS allows INSERT only, so nobody can read them back),
 *      which tags it HOT / WARM / CURIOUS from `interest`, then starts the bible-maps-notify workflow that emails
 *      Matthew. Without GITHUB_DISPATCH_TOKEN, or if GitHub doesn't answer, the workflow's hourly run sends it.
 * POST { opened: <lead id> } counts a visit from a lead's own link (needs SUPABASE_SERVICE_ROLE_KEY; silent without).
 */

import { createClient } from '@supabase/supabase-js';

const URL_ = import.meta.env.PUBLIC_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const ANON = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = import.meta.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTEREST = ['order', 'price', 'gift', 'look'];
const DISPATCH_TOKEN = import.meta.env.GITHUB_DISPATCH_TOKEN || process.env.GITHUB_DISPATCH_TOKEN;
const NOTIFY = 'https://api.github.com/repos/Matthewjmiller07/matthew-miller-personal-site/actions/workflows/bible-maps-notify.yml/dispatches';
async function notify() {
  if (!DISPATCH_TOKEN) return;
  try {
    await fetch(NOTIFY, { method: 'POST', headers: { Authorization: `Bearer ${DISPATCH_TOKEN}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' }, body: JSON.stringify({ ref: 'main' }), signal: AbortSignal.timeout(5000) });
  } catch { /* the hourly run picks it up */ }
}
const DESIGN = ['town', 'style', 'words', 'refs', 'layout', 'verses', 'for'];

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const str = (v, max) => String(v ?? '').trim().slice(0, max) || null;
const db = (key) => createClient(URL_, key, { auth: { persistSession: false, autoRefreshToken: false } });

export async function POST({ request }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Send JSON.' }, 400); }

  if (body?.opened) {
    if (URL_ && SERVICE && UUID.test(body.opened)) {
      const s = db(SERVICE);
      const { data } = await s.from('bible_map_leads').select('opens').eq('id', body.opened).maybeSingle();
      if (data) await s.from('bible_map_leads').update({ opens: data.opens + 1, last_opened_at: new Date().toISOString() }).eq('id', body.opened);
    }
    return json({ ok: true });
  }

  if (!URL_ || !ANON) return json({ error: 'This form is not configured on the server.' }, 503);
  if (body?.website) return json({ ok: true }); // honeypot: people never see this field
  const name = str(body?.name, 120), email = str(body?.email, 200)?.toLowerCase();
  if (!name) return json({ error: 'Please add your name.' }, 400);
  if (!email || !EMAIL.test(email)) return json({ error: 'That email address doesn’t look right.' }, 400);
  const design = {};
  for (const k of DESIGN) if (body?.design?.[k]) design[k] = str(body.design[k], 500);
  const { error } = await db(ANON).from('bible_map_requests').insert({
    name, email, role: str(body.role, 60), congregation: str(body.congregation, 200), phone: str(body.phone, 40), town: str(body.town, 120),
    interest: INTEREST.includes(body.interest) ? body.interest : null, uses: (Array.isArray(body.uses) ? body.uses : []).slice(0, 8).map((u) => str(u, 60)).filter(Boolean),
    quantity: str(body.quantity, 40), timing: str(body.timing, 60), src: str(body.src, 40),
    design, note: str(body.note, 2000), lead_id: UUID.test(body.lead || '') ? body.lead : null,
  });
  if (error) return json({ error: 'That didn’t save. Please try again.' }, 500);
  await notify();
  return json({ ok: true });
}
