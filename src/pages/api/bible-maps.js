export const prerender = false;

/**
 * /bible-maps: a congregation asks for a print, or opens the link it was sent.
 *
 * POST { name, email, role?, congregation?, phone?, town?, design?, note?, lead? } saves the request in
 *      Supabase `bible_map_requests` with the anon key (RLS allows INSERT only, so nobody can read them back).
 * POST { opened: <lead id> } counts a visit from a lead's own link (needs SUPABASE_SERVICE_ROLE_KEY; silent without).
 */

import { createClient } from '@supabase/supabase-js';

const URL_ = import.meta.env.PUBLIC_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const ANON = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = import.meta.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DESIGN = ['town', 'style', 'words', 'refs', 'layout', 'for'];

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
  for (const k of DESIGN) if (body?.design?.[k]) design[k] = str(body.design[k], 200);
  const { error } = await db(ANON).from('bible_map_requests').insert({
    name, email, role: str(body.role, 60), congregation: str(body.congregation, 200), phone: str(body.phone, 40), town: str(body.town, 120),
    design, note: str(body.note, 2000), lead_id: UUID.test(body.lead || '') ? body.lead : null,
  });
  if (error) return json({ error: 'That didn’t save. Please try again.' }, 500);
  return json({ ok: true });
}
