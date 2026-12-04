---
name: likutei-peshatim
description: Parse a Likutei Peshatim (HTC weekly Torah newsletter) email into calendar events and publish them to /calendars. Use when the user says /likutei-peshatim, "parse this week's Likutei Peshatim", or names a specific email/message ID to process.
---

# Likutei Peshatim — newsletter to calendar

Every week HTC emails "Likutei Peshatim: <Parsha> - <Year>" to matthewjmiller07@gmail.com.
It's a dense community bulletin (Torah insights, shul announcements, job postings, yahrzeits,
event listings) mixed together in one wall of text. This skill extracts the calendar-worthy
events and writes them to Supabase (`calendar_events`, feed `likutei_peshatim`).
`src/pages/calendar/[feed].ics.ts` renders `/calendar/likutei_peshatim.ics` from that table on
request, so new events are live within the hour: **no commit and no deploy.** Read and write
the feed with `scripts/calendars/events.mjs` (needs `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
in the env or `.env`).

## 1. Get the raw email

Automated runs pass a scratch text file path. Two runners write it, with the same output and
the same processed-email bookkeeping (Supabase `calendar_sources`), so whichever runs first wins:
`.github/workflows/likutei-peshatim.yml` (the main one: `fetch-new-emails-imap.py` reads the
inbox over IMAP with a Gmail app password; Thursday night, plus a staleness alarm) and the Mac's
launchd `weekly-run.sh` (`fetch-new-emails.mjs`, via the local `gws` CLI). For an ad hoc run on a specific message, fetch it directly:

```bash
gws gmail users messages get --params '{"userId":"me","id":"<messageId>","format":"full"}'
```

The plaintext body is at `payload.parts[].body.data` (or nested deeper for
multipart/mixed) — base64url-decode it.

**First check** `node scripts/calendars/events.mjs processed likutei_peshatim` — if this
message ID is already there, stop; it's already been parsed. Never reprocess.

## 2. What counts as an event

Include anything with a resolvable date: shiurim, drashos, screenings, races, fast-day
schedules, fundraising campaigns with a date window, Scholar-in-Residence talks, and
**yahrzeits** (as all-day events — Matthew has explicitly asked for these to be included).

Skip: job postings, open-ended asks ("join our waitlist", "seeking a...for hire"), and
anything with no date at all.

Granularity: prefer one event per distinct time/session rather than collapsing a whole
schedule into one block (e.g. a Tisha B'Av schedule with 4 service times → 4 events, not 1).
When several locations share one time (e.g. "NILI Shabbat shiurim, all at 5:30 PM" across
3 homes), one event with all locations/speakers in the description is fine.

## 3. Resolving dates

The email header always anchors a Hebrew date to a Gregorian one, e.g.
`2 Av 5786 | July 16, 2026`. Most events already give an explicit Gregorian date in the
body ("Monday evening, July 20th") — use that directly.

For Hebrew-only dates (yahrzeits are almost always given only as "7 Av", "כ״ח תמוז", etc.):
**never hand-compute the Gregorian date from month-length knowledge or day-offset arithmetic
— always resolve it with the Hebcal converter API.** The Hebrew year comes from the email
header (e.g. `5786`). Call:

```
https://www.hebcal.com/converter?cfg=json&hy=<hebrew_year>&hm=<hebrew_month>&hd=<hebrew_day>&h2g=1
```

`hm` takes standard English transliterations (`Tamuz`, `Av`, `Elul`, `Tishrei`, `Cheshvan`,
`Kislev`, `Teves`, `Shvat`, `Adar`, `Adar1`/`Adar2` in a leap year, etc. — not the Hebrew
glyphs from the email). The response's `gy`/`gm`/`gd` is the Gregorian date. Example:

```bash
curl -s "https://www.hebcal.com/converter?cfg=json&hy=5786&hm=Av&hd=2&h2g=1"
# {"gy":2026,"gm":7,"gd":16,...}  →  2026-07-16
```

For Hebrew-only dates written in Hebrew glyphs (e.g. "כ״ח תמוז"), transliterate the month
and convert the gematria day number before calling the API — don't guess the Gregorian date
from the glyphs directly.

**Still sanity-check the result** against known fixed points stated elsewhere in the same
email (e.g. Tisha B'Av) and against day-of-week where given ("Wednesday 8/22/26" that
doesn't match the API's date is very likely a copy-paste typo in the newsletter itself —
trust the API, note the correction in the event's description, don't blindly transcribe an
inconsistent date).

Times are America/Chicago local time — store as plain `"HH:MM"` (24h), not with an offset;
the feed renderer (`src/lib/calendar-feeds.js`) handles the UTC/DST conversion.

## 4. Event schema

Write the new events to a scratch JSON file (an array), each entry:

```json
{
  "id": "lp-YYYYMMDD-short-slug",
  "title": "string",
  "date": "YYYY-MM-DD",
  "time": "HH:MM",            // omit or set allDay:true for all-day (yahrzeits, etc.)
  "endTime": "HH:MM",         // optional; else durationMinutes (default 60) is used
  "durationMinutes": 60,      // optional
  "endDate": "YYYY-MM-DD",    // optional, for multi-day all-day spans
  "allDay": false,
  "location": "string or null",
  "description": "string",
  "sourceExcerpt": "verbatim quote from the email this event was parsed from",
  "category": "shiur|drasha|screening|race|fast|campaign|event|yahrzeit",
  "sourceMessageId": "<gmail message id>",
  "sourceSubject": "<email subject>",
  "sourceDate": "YYYY-MM-DD"  // date the email was sent
}
```

`id` must be unique and stable. Dedupe against what's already in the feed: dump it with
`node scripts/calendars/events.mjs list likutei_peshatim > /tmp/lp-existing.json` (same
title+date already present from a prior week means don't re-add; an id that already exists is
overwritten by the upsert, so only reuse an id on purpose, to correct that event).

## 5. Finish: write to Supabase, mark processed

1. `node scripts/calendars/events.mjs upsert likutei_peshatim /tmp/lp-new.json`
   (skip if there are no new events).
2. `node scripts/calendars/events.mjs mark-processed likutei_peshatim <messageId> <sentDate YYYY-MM-DD> <eventCount> <subject>`
   — **even if eventCount is 0** (e.g. an addendum with no dated content), so it's never
   reprocessed.
3. That's it: nothing to commit, push or deploy. The feed and the event count on `/calendars`
   update from Supabase within the hour. To fix or remove an event later: `upsert` it again
   with the same id, or `events.mjs delete likutei_peshatim <id>`.
