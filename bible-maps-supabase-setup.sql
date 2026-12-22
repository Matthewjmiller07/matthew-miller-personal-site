-- Bible Maps (/bible-maps): congregation leads and print requests. Already applied to the main Supabase project.
-- Leads have no public policies at all; the public can insert requests but never read them. Both are read by
-- /api/bible-maps-tracker with the service key, behind the desk passcode.
create table public.bible_map_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  town_slug text not null, name text not null, tradition text, clergy_name text, clergy_title text,
  address text, city text, state text, postcode text, phone text, email text, website text,
  confidence numeric, source text, source_id text unique,
  status text not null default 'New', contacted_at date, next_step text, notes text,
  opens integer not null default 0, last_opened_at timestamptz
);
create index on public.bible_map_leads (town_slug);
create index on public.bible_map_leads (status);
alter table public.bible_map_leads enable row level security;

create table public.bible_map_requests (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  name text not null check (char_length(name) <= 120), role text check (char_length(role) <= 60),
  congregation text check (char_length(congregation) <= 200), email text not null check (char_length(email) <= 200),
  phone text check (char_length(phone) <= 40), town text check (char_length(town) <= 120), design jsonb,
  note text check (char_length(note) <= 2000), lead_id uuid, handled boolean not null default false
);
alter table public.bible_map_requests enable row level security;
create policy "anyone can request a bible map" on public.bible_map_requests
  for insert to anon, authenticated with check (handled = false and (design is null or pg_column_size(design) < 4000));
