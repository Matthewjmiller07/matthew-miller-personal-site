#!/usr/bin/env node
/**
 * Kept so the pipeline that edits src/data/.../events.json can keep calling it.
 * The feed /calendar/torah_tidbits_events.ics is now rendered live from Supabase
 * (src/pages/calendar/[feed].ics.ts), so this no longer writes an .ics file:
 * it upserts events.json into Supabase. See scripts/calendars/sync-json.mjs.
 */
import { syncFeeds } from './calendars/sync-json.mjs';

syncFeeds(['torah_tidbits_events']);
