/**
 * Live calendar feeds. Events live in Supabase (`calendar_events`, one row per event,
 * keyed by calendar + id) and src/pages/calendar/[feed].ics.ts renders the .ics on each
 * request, so a new event is live as soon as it's inserted, with no deploy.
 *
 * Plain JS with no dependencies: the site imports it, and so do the pipeline scripts in
 * scripts/calendars/ (Node, run from GitHub Actions or the Mac).
 *
 * Event shape (camelCase, as the pipelines and the old events.json files use it):
 *   { id, title, date: 'YYYY-MM-DD', time?: 'HH:MM', endTime?, endDate?, durationMinutes?,
 *     allDay?, location?, description?, url?, source?, sourceExcerpt?, category?,
 *     sourceMessageId?, sourceSubject?, sourceDate? }
 * Times are local wall-clock in the feed's time zone; the builder converts them to UTC.
 */

export const FEEDS = {
  likutei_peshatim: {
    tz: 'America/Chicago',
    prodid: '-//Likutei Peshatim//Community Events//EN',
    name: 'Likutei Peshatim - Community Events',
    desc: 'Dated events parsed from the weekly HTC Likutei Peshatim newsletter',
    uidDomain: 'likutei-peshatim.theothermatthewmiller.com',
  },
  torah_tidbits_events: {
    tz: 'Asia/Jerusalem',
    prodid: '-//Torah Tidbits Events//Advertised Events//EN',
    name: 'Torah Tidbits Events - Advertised Events',
    desc: 'Dated events advertised in the weekly OU Israel Torah Tidbits',
    uidDomain: 'torah-tidbits-events.theothermatthewmiller.com',
  },
  raanana_events: {
    tz: 'Asia/Jerusalem',
    prodid: "-//Raanana Events//Ra'anana//EN",
    name: 'Raanana Events',
    desc: "Community, culture and family events in Ra'anana — exhibitions, concerts, performances, festivals, family activities, guided tours (sourced from raanana.news)",
    uidDomain: 'raanana-events.theothermatthewmiller.com',
  },
  ai_tech_events: {
    tz: 'Asia/Jerusalem',
    prodid: '-//AI Tech Events//Sharon and Central Israel//EN',
    name: 'AI Tech Events — Sharon & Central Israel',
    desc: 'AI and tech networking events in the Sharon and central Israel — conferences, meetups, summits',
    uidDomain: 'ai-tech-events.theothermatthewmiller.com',
  },
};

// camelCase event field <-> calendar_events column
const COLUMNS = {
  id: 'id',
  title: 'title',
  date: 'date',
  time: 'time',
  endTime: 'end_time',
  endDate: 'end_date',
  durationMinutes: 'duration_minutes',
  allDay: 'all_day',
  location: 'location',
  description: 'description',
  url: 'url',
  source: 'source',
  sourceExcerpt: 'source_excerpt',
  category: 'category',
  sourceMessageId: 'source_message_id',
  sourceSubject: 'source_subject',
  sourceDate: 'source_date',
};

export function eventToRow(calendar, ev) {
  const row = { calendar };
  for (const [k, col] of Object.entries(COLUMNS)) {
    const v = ev[k];
    row[col] = v === undefined || v === '' ? null : v;
  }
  row.all_day = Boolean(ev.allDay);
  const unknown = Object.keys(ev).filter((k) => !(k in COLUMNS));
  if (unknown.length) throw new Error(`Event ${ev.id}: unknown field(s) ${unknown.join(', ')}`);
  if (!ev.id || !ev.title || !/^\d{4}-\d{2}-\d{2}$/.test(ev.date || '')) {
    throw new Error(`Event ${ev.id ?? '(no id)'}: id, title and date (YYYY-MM-DD) are required`);
  }
  return row;
}

export function rowToEvent(row) {
  const ev = {};
  for (const [k, col] of Object.entries(COLUMNS)) {
    if (row[col] !== null && row[col] !== undefined) ev[k] = row[col];
  }
  if (!row.all_day) delete ev.allDay;
  return ev;
}

// ---- ICS ----

const pad = (n) => String(n).padStart(2, '0');

function offsetMinutes(tz, dateISO) {
  // The zone's UTC offset at midday on that date (DST switches happen overnight).
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset', hour: '2-digit' });
  const part = dtf.formatToParts(new Date(`${dateISO}T12:00:00Z`)).find((p) => p.type === 'timeZoneName');
  const m = part?.value.match(/GMT([+-])(\d+)(?::(\d+))?/);
  if (!m) return 0;
  return (m[1] === '-' ? -1 : 1) * (parseInt(m[2], 10) * 60 + parseInt(m[3] || '0', 10));
}

function utcStamp(tz, dateISO, timeHHMM) {
  const [y, mo, d] = dateISO.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d, hh, mm) - offsetMinutes(tz, dateISO) * 60000);
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00Z`;
}

const dateStamp = (dateISO) => dateISO.replaceAll('-', '');

function nextDateStamp(dateISO) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}`;
}

function escapeText(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

const utf8Len = (s) => new TextEncoder().encode(s).length;

function foldLine(line) {
  // RFC 5545: fold lines longer than 75 octets with CRLF + a leading space.
  if (utf8Len(line) <= 75) return line;
  const out = [];
  let rest = line;
  let first = true;
  while (utf8Len(rest) > (first ? 75 : 74)) {
    const max = first ? 75 : 74;
    let cut = max;
    while (utf8Len(rest.slice(0, cut)) > max) cut--;
    // don't split a surrogate pair
    const code = rest.charCodeAt(cut - 1);
    if (code >= 0xd800 && code <= 0xdbff) cut--;
    out.push((first ? '' : ' ') + rest.slice(0, cut));
    rest = rest.slice(cut);
    first = false;
  }
  out.push(' ' + rest);
  return out.join('\r\n');
}

function addMinutes(timeHHMM, minutes) {
  const [h, m] = timeHHMM.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
}

export function buildIcs(feedId, events) {
  const feed = FEEDS[feedId];
  if (!feed) throw new Error(`Unknown calendar feed: ${feedId}`);
  const { tz } = feed;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${feed.prodid}`,
    'CALSCALE:GREGORIAN',
    foldLine(`X-WR-CALNAME:${escapeText(feed.name)}`),
    foldLine(`X-WR-CALDESC:${escapeText(feed.desc)}`),
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
  ];

  const sorted = [...events].sort((a, b) =>
    (a.date + (a.time ?? '00:00')).localeCompare(b.date + (b.time ?? '00:00')),
  );

  for (const ev of sorted) {
    lines.push('BEGIN:VEVENT');
    lines.push(foldLine(`UID:${ev.id}@${feed.uidDomain}`));
    lines.push(`DTSTAMP:${utcStamp(tz, ev.date, '12:00')}`);
    if (ev.allDay || !ev.time) {
      lines.push(`DTSTART;VALUE=DATE:${dateStamp(ev.date)}`);
      lines.push(`DTEND;VALUE=DATE:${nextDateStamp(ev.endDate || ev.date)}`);
    } else {
      lines.push(`DTSTART:${utcStamp(tz, ev.date, ev.time)}`);
      const endDate = ev.endDate || ev.date;
      const endTime = ev.endTime || addMinutes(ev.time, ev.durationMinutes ?? 60);
      lines.push(`DTEND:${utcStamp(tz, ev.endTime ? endDate : ev.date, endTime)}`);
    }
    lines.push(foldLine(`SUMMARY:${escapeText(ev.title)}`));
    if (ev.location) lines.push(foldLine(`LOCATION:${escapeText(ev.location)}`));
    const desc = [];
    if (ev.description) desc.push(ev.description);
    if (ev.sourceExcerpt) desc.push(`Source text: "${ev.sourceExcerpt}"`);
    if (desc.length) lines.push(foldLine(`DESCRIPTION:${escapeText(desc.join('\n\n'))}`));
    if (ev.url) lines.push(foldLine(`URL:${ev.url}`));
    if (ev.category) lines.push(foldLine(`CATEGORIES:${escapeText(ev.category)}`));
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

// ---- Supabase (read) ----

/** Reads every event of a feed from Supabase over PostgREST, paging past the row cap. */
export async function fetchFeedEvents(feedId, { url, key, fetchImpl = fetch } = {}) {
  if (!url || !key) throw new Error('Supabase URL and key are required');
  const events = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const res = await fetchImpl(
      `${url}/rest/v1/calendar_events?calendar=eq.${encodeURIComponent(feedId)}&select=*&order=date.asc,id.asc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + PAGE - 1}` } },
    );
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    const rows = await res.json();
    events.push(...rows.map(rowToEvent));
    if (rows.length < PAGE) return events;
  }
}
