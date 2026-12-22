# Bible Maps data

`/bible-maps` draws from `public/bible-maps/` (street geometry in metres from each town centre, and verse text) with
`src/lib/bible-maps.js`. To add a town, add it to `T` in `towns.py` and its captions to `src/data/bible-maps/towns.json`, then:

1. `pull.py segment | water | place` reads that area from Overture Maps (public parquet; `pip install duckdb duckdb-extensions duckdb-extension-httpfs shapely`).
2. `geo.py` projects, merges and simplifies it. Goshen is moved to the eastern Delta, where Genesis puts it.
3. `verses.py` collects each place's verses: Hebrew from `public/data/tanakh-verses-*.json` (ketiv, no vowels), JPS 1917 from
   Sefaria, King James from the `bible-kjv` npm package, unpacked in `./kjv`. It lines up Hebrew and English numbering and drops
   verses that don't contain the name. Revelation 2:9 and 3:9 are left out on purpose.
4. `thumbs.cjs` renders the thumbnails and the link-preview card.

These scripts ran from a scratch folder: output paths are absolute, so check them first.

**Leads are never stored here.** This repo is public. `leads.py` writes `leads.json` locally from Overture's places of worship;
the rows live in Supabase `bible_map_leads` (no public access) and show at `/bible-maps/tracker`, behind the desk passcode.
