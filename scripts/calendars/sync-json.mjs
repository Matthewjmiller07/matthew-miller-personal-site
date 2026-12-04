#!/usr/bin/env node
/**
 * Bridge for calendars whose pipelines still edit a JSON file in the repo
 * (src/data/<dir>/events.json for torah_tidbits_events, raanana_events, ai_tech_events):
 * upserts every event in the file into Supabase calendar_events, where the live feed
 * /calendar/<feed>.ics reads it. Upsert only: removing an event from the JSON does not delete
 * it from the feed (use `events.mjs delete <feed> <id>`).
 *
 * Runs two ways:
 *  - from the old gen-calendar-*.mjs entry points, which those pipelines still call after
 *    editing events.json (needs SUPABASE_SERVICE_ROLE_KEY in env/.env; without it this warns
 *    and exits 0, and the push to main syncs instead);
 *  - from .github/workflows/calendar-sync.yml on every push to main that touches one of them.
 *
 *   node scripts/calendars/sync-json.mjs [feed ...]     (default: all bridged feeds)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIcs } from '../../src/lib/calendar-feeds.js';

export const BRIDGED = {
  torah_tidbits_events: 'src/data/torah-tidbits-events/events.json',
  raanana_events: 'src/data/raanana-events/events.json',
  ai_tech_events: 'src/data/ai-tech-events/events.json',
};

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function hasServiceKey() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return true;
  const env = path.join(repoRoot, '.env');
  return fs.existsSync(env) && /^\s*SUPABASE_SERVICE_ROLE_KEY\s*=\s*\S/m.test(fs.readFileSync(env, 'utf8'));
}

export function syncFeeds(feeds) {
  // Snapshot .ics in public/calendar/, only so pipelines that `git add` it keep working. The
  // build deletes it from dist/ (scripts/calendars/strip-static-feeds.mjs): the live route serves.
  for (const feed of feeds) {
    const file = BRIDGED[feed];
    if (!file) throw new Error(`sync-json: "${feed}" is not a JSON-bridged feed`);
    const events = JSON.parse(fs.readFileSync(path.join(repoRoot, file), 'utf8'));
    fs.writeFileSync(path.join(repoRoot, 'public', 'calendar', `${feed}.ics`), buildIcs(feed, events));
  }
  if (!hasServiceKey()) {
    console.warn(
      'sync-json: no SUPABASE_SERVICE_ROLE_KEY here, so not syncing now. Commit and push events.json: ' +
        'the calendar-sync workflow upserts it into Supabase and the live feed picks it up.',
    );
    return;
  }
  for (const feed of feeds) {
    const file = BRIDGED[feed];
    execFileSync('node', [path.join(repoRoot, 'scripts/calendars/events.mjs'), 'upsert', feed, path.join(repoRoot, file)], {
      stdio: 'inherit',
    });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  syncFeeds(args.length ? args : Object.keys(BRIDGED));
}
