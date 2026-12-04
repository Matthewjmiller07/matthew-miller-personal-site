#!/usr/bin/env node
/**
 * Runs after `astro build` (netlify.toml). Netlify serves a static file before any server
 * route, so a leftover public/calendar/<feed>.ics would shadow the live Supabase feed at
 * the same URL. Delete those from dist/ so /calendar/<feed>.ics always reaches
 * src/pages/calendar/[feed].ics.ts.
 */
import fs from 'node:fs';
import { FEEDS } from '../../src/lib/calendar-feeds.js';

for (const feed of Object.keys(FEEDS)) {
  const p = `dist/calendar/${feed}.ics`;
  if (fs.existsSync(p)) {
    fs.rmSync(p);
    console.log(`strip-static-feeds: removed ${p} (served live instead)`);
  }
}
