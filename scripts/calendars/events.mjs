#!/usr/bin/env node
/**
 * Read and write the live calendar feeds in Supabase (calendar_events / calendar_sources).
 * The feeds at /calendar/<feed>.ics render from these tables on request, so a write here
 * is live within the hour (edge cache), with no commit and no deploy.
 *
 *   node scripts/calendars/events.mjs list <feed>                 # all events as JSON (camelCase)
 *   node scripts/calendars/events.mjs upsert <feed> <file.json|->  # insert/update by id
 *   node scripts/calendars/events.mjs delete <feed> <id> [<id>...]
 *   node scripts/calendars/events.mjs processed <feed>             # source ids already parsed, as JSON
 *   node scripts/calendars/events.mjs mark-processed <feed> <id> <YYYY-MM-DD> <eventCount> <subject>
 *
 * Feeds: likutei_peshatim, torah_tidbits_events, raanana_events, ai_tech_events
 * (see FEEDS in src/lib/calendar-feeds.js). Upsert takes a JSON array of events in the
 * shape documented there; `id` is the key, so re-running is safe.
 *
 * Env: SUPABASE_URL (or PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY; read from
 * .env in the repo root when not set. `list` also works with the anon key
 * (PUBLIC_SUPABASE_ANON_KEY); everything else needs the service role key.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FEEDS, eventToRow, fetchFeedEvents } from '../../src/lib/calendar-feeds.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function loadDotEnv() {
  const p = path.join(repoRoot, '.env');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

function config({ write }) {
  loadDotEnv();
  const url = (process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || (write ? '' : process.env.PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) {
    die(`Missing SUPABASE_URL/PUBLIC_SUPABASE_URL or ${write ? 'SUPABASE_SERVICE_ROLE_KEY' : 'a Supabase key'}.`);
  }
  return { url, key };
}

function die(msg) {
  console.error(`events.mjs: ${msg}`);
  process.exit(1);
}

async function rest(cfg, pathAndQuery, init = {}) {
  const res = await fetch(`${cfg.url}/rest/v1/${pathAndQuery}`, {
    ...init,
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  if (!res.ok) die(`Supabase ${res.status} on ${pathAndQuery.split('?')[0]}: ${await res.text()}`);
  return res;
}

function readJson(file) {
  const text = file === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(file, 'utf8');
  return JSON.parse(text);
}

const [cmd, feed, ...args] = process.argv.slice(2);
if (!cmd || !feed) die('usage: events.mjs <list|upsert|delete|processed|mark-processed> <feed> ...');
if (!Object.hasOwn(FEEDS, feed)) die(`unknown feed "${feed}" (known: ${Object.keys(FEEDS).join(', ')})`);

switch (cmd) {
  case 'list': {
    const cfg = config({ write: false });
    const events = await fetchFeedEvents(feed, cfg);
    process.stdout.write(JSON.stringify(events, null, 2) + '\n');
    break;
  }
  case 'upsert': {
    if (!args[0]) die('upsert needs a JSON file (or - for stdin)');
    const data = readJson(args[0]);
    const events = Array.isArray(data) ? data : [data];
    const rows = events.map((ev) => eventToRow(feed, ev));
    const ids = new Set();
    for (const r of rows) {
      if (ids.has(r.id)) die(`duplicate id in input: ${r.id}`);
      ids.add(r.id);
    }
    if (!rows.length) {
      console.log('Nothing to upsert.');
      break;
    }
    const cfg = config({ write: true });
    for (let i = 0; i < rows.length; i += 500) {
      await rest(cfg, 'calendar_events?on_conflict=calendar,id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(rows.slice(i, i + 500)),
      });
    }
    console.log(`Upserted ${rows.length} event(s) into ${feed}.`);
    break;
  }
  case 'delete': {
    if (!args.length) die('delete needs at least one event id');
    const cfg = config({ write: true });
    const list = args.map((id) => `"${id.replace(/"/g, '\\"')}"`).join(',');
    const res = await rest(cfg, `calendar_events?calendar=eq.${feed}&id=in.(${encodeURIComponent(list)})`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' },
    });
    console.log(`Deleted ${(await res.json()).length} event(s) from ${feed}.`);
    break;
  }
  case 'processed': {
    const cfg = config({ write: true });
    const res = await rest(cfg, `calendar_sources?calendar=eq.${feed}&select=id,subject,date,event_count&order=date.asc`);
    process.stdout.write(JSON.stringify(await res.json(), null, 2) + '\n');
    break;
  }
  case 'mark-processed': {
    const [id, date, count, ...subjectParts] = args;
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d+$/.test(count || '')) {
      die('mark-processed <feed> <id> <YYYY-MM-DD> <eventCount> <subject>');
    }
    const cfg = config({ write: true });
    await rest(cfg, 'calendar_sources?on_conflict=calendar,id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([
        { calendar: feed, id, date, event_count: Number(count), subject: subjectParts.join(' ') || null },
      ]),
    });
    console.log(`Marked ${id} processed for ${feed} (${count} event(s)).`);
    break;
  }
  default:
    die(`unknown command "${cmd}"`);
}
