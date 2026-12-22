-- Live video slots for /mega-bible. One row per chapter (verse null) or per verse.
-- Add a row and it shows up on the page immediately, no deploy needed.
-- src: an mp4 URL (e.g. /video/929-music/x.mp4 or any https URL) a YouTube or Vimeo link (YouTube ?t= honored), or any direct mp4 URL.
create table if not exists public.bible_videos (
  id bigint generated always as identity primary key,
  book text not null,            -- e.g. 'Genesis'
  chapter int not null,
  verse int,                     -- null = whole chapter
  src text not null,
  poster text,
  sub text,                      -- caption shown next to the label
  kind text default 'music',     -- music | lipsync | video
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists bible_videos_book_idx on public.bible_videos (book, chapter);
alter table public.bible_videos enable row level security;
drop policy if exists "public read bible_videos" on public.bible_videos;
create policy "public read bible_videos" on public.bible_videos for select using (true);
