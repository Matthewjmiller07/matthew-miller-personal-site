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
  note text check (char_length(note) <= 2000), lead_id uuid, handled boolean not null default false,
  interest text check (interest in ('order','price','gift','look')),
  uses text[] not null default '{}' check (cardinality(uses) <= 8 and pg_column_size(uses) < 1000),
  quantity text check (char_length(quantity) <= 40), timing text check (char_length(timing) <= 60),
  tag text generated always as (case when interest = 'order' then 'HOT' when interest in ('price','gift') then 'WARM'
    when interest = 'look' then 'CURIOUS' else 'NEW' end) stored,
  src text check (char_length(src) <= 40), notified_at timestamptz
);
alter table public.bible_map_requests enable row level security;
create policy "anyone can request a bible map" on public.bible_map_requests
  for insert to anon, authenticated with check (handled = false and notified_at is null and (design is null or pg_column_size(design) < 4000));

-- The notify workflow reads new requests through these, gated by the newsletter token.
create function public.bible_map_requests_pending(p_token text)
 returns setof public.bible_map_requests language plpgsql security definer set search_path to '' as $$
begin
  if not private.newsletter_token_ok(p_token) then raise exception 'forbidden'; end if;
  return query select * from public.bible_map_requests where notified_at is null order by created_at limit 50;
end $$;
create function public.bible_map_requests_mark(p_token text, p_ids uuid[])
 returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.newsletter_token_ok(p_token) then raise exception 'forbidden'; end if;
  update public.bible_map_requests set notified_at = now() where id = any(p_ids);
end $$;

-- Outreach emails waiting to be saved as Gmail drafts (.github/workflows/bible-maps-drafts.yml). Private: no policies.
create table public.bible_map_outbox (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  lead_id uuid not null unique references public.bible_map_leads(id),
  to_email text not null, subject text not null, html text not null, body text not null,
  image_name text, image_b64 text, drafted_at timestamptz
);
alter table public.bible_map_outbox enable row level security;
revoke all on public.bible_map_outbox from anon, authenticated;
create function public.bible_map_outbox_pending(p_token text)
 returns setof public.bible_map_outbox language plpgsql security definer set search_path to '' as $$
begin
  if not private.newsletter_token_ok(p_token) then raise exception 'forbidden'; end if;
  return query select * from public.bible_map_outbox where drafted_at is null order by created_at limit 25;
end $$;
create function public.bible_map_outbox_mark(p_token text, p_id uuid)
 returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.newsletter_token_ok(p_token) then raise exception 'forbidden'; end if;
  update public.bible_map_outbox set drafted_at = now() where id = p_id;
end $$;
