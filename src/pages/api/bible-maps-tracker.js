export const prerender = false;

/**
 * Data for the private lead tracker at /bible-maps/tracker. Guarded by the desk passcode (DESK_PASSWORD, sent as
 * "Authorization: Bearer <passcode>"); reads and writes with SUPABASE_SERVICE_ROLE_KEY because leads and requests
 * have no public read policy. Lead data lives only in Supabase, never in this (public) repo.
 *
 * GET  -> { statuses, leads, requests }
 * POST -> { id, ...fields } updates a lead · { add: {...} } creates one · { request, handled } marks a request
 */

import { createClient } from '@supabase/supabase-js';
import towns from '../../data/bible-maps/towns.json';

const URL_ = import.meta.env.PUBLIC_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const KEY = import.meta.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = import.meta.env.DESK_PASSWORD || process.env.DESK_PASSWORD;
const STATUSES = ['New', 'Shortlisted', 'Contacted', 'Followed up', 'Replied', 'Interested', 'Ordered', 'Not interested', 'Do not contact'];
const TEXT = { name: 200, tradition: 60, clergy_name: 120, clergy_title: 60, address: 200, phone: 40, email: 200, website: 300, next_step: 300, notes: 4000 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TOWNS = new Map(towns.map((t) => [t.slug, t]));

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
function sameSecret(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function guard(request) {
  if (!URL_ || !KEY || !PASSWORD) return json({ error: 'The tracker is not configured on the server.' }, 503);
  const bearer = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  return sameSecret(bearer, PASSWORD) ? null : json({ error: 'Wrong passcode.' }, 401);
}
const db = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

export async function GET({ request }) {
  const blocked = guard(request); if (blocked) return blocked;
  const s = db(), leads = [];
  for (let from = 0; ; from += 1000) { // Supabase returns at most 1,000 rows at a time
    const { data, error } = await s.from('bible_map_leads').select('id,town_slug,name,tradition,clergy_name,clergy_title,address,phone,email,website,status,contacted_at,next_step,notes,opens,last_opened_at').order('id').range(from, from + 999);
    if (error) return json({ error: 'Couldn’t read the leads.' }, 500);
    leads.push(...data); if (data.length < 1000) break;
  }
  const { data: requests, error } = await s.from('bible_map_requests').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) return json({ error: 'Couldn’t read the requests.' }, 500);
  return json({ statuses: STATUSES, leads, requests });
}

function fields(b) {
  const row = {};
  for (const [k, max] of Object.entries(TEXT)) if (b[k] !== undefined) row[k] = String(b[k] ?? '').trim().slice(0, max) || null;
  if (STATUSES.includes(b.status)) row.status = b.status;
  if (b.contacted_at !== undefined) row.contacted_at = DATE.test(b.contacted_at || '') ? b.contacted_at : null;
  if (row.website && !/^https?:\/\//i.test(row.website)) row.website = `https://${row.website}`;
  if (row.name === null) delete row.name;
  return row;
}
export async function POST({ request }) {
  const blocked = guard(request); if (blocked) return blocked;
  let b; try { b = await request.json(); } catch { return json({ error: 'Send JSON.' }, 400); }
  const s = db();
  if (b?.request) {
    if (!UUID.test(b.request)) return json({ error: 'Unknown request.' }, 400);
    const { error } = await s.from('bible_map_requests').update({ handled: Boolean(b.handled) }).eq('id', b.request);
    return error ? json({ error: 'Couldn’t save that.' }, 500) : json({ ok: true });
  }
  if (b?.add) {
    const t = TOWNS.get(b.add.town_slug), row = fields(b.add);
    if (!t || !row.name) return json({ error: 'A lead needs a town and a name.' }, 400);
    const { data, error } = await s.from('bible_map_leads').insert({ ...row, town_slug: t.slug, city: t.town, state: t.state, source: 'Added by hand' }).select().single();
    return error ? json({ error: 'Couldn’t add that.' }, 500) : json({ ok: true, lead: data });
  }
  if (!UUID.test(b?.id || '')) return json({ error: 'Unknown lead.' }, 400);
  const { data, error } = await s.from('bible_map_leads').update({ ...fields(b), updated_at: new Date().toISOString() }).eq('id', b.id).select().single();
  return error ? json({ error: 'Couldn’t save that.' }, 500) : json({ ok: true, lead: data });
}
