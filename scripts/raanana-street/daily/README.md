# Ra'anana, yom yom

Every night one stretch of `/raanana/street` is brought closer to the real place, from street photos.
`queue.json` is the order of work, set by Matthew: Herzl 66 (with the walk down Bilu past Bilu school), Har Sinai 11, then
(added 29 December) KLR at Ahuza 198, HaGdud HaIvri all the way up, Moriah and Lechu Neranena, then the rest of the
Religious Council's list of synagogues (mdrn.org.il/directory-synagogues, read 23 December 2026), then restaurants and cafes
(OpenStreetMap, neighbours grouped), and after that the rest of the city.

## One night

1. Start from the latest `main`. Take the first `todo` in `queue.json`; if there is time and it went well, a second. When nothing is left,
   add 400 m squares of the city as new items, densest first, skipping squares already well covered.
2. Look before changing anything: `look/photos.py near x z 80`, `get`, `crop`, and read the newest photos from several directions. The stretch
   is what a person sees standing there: the place itself, its neighbours, walls, gates, planting, paving, signs, parking.
   Work out which house is which from numbers you can read. For a synagogue or a shop, find its own name on the building before you call it done, and
   follow side lanes: 360-degree photos often go down them when the car photos do not. Check the council's position against the photos; the list has a few that are off.
3. Render the same spots with `look/shots.cjs` and list what is wrong, worst first. Fix those. Then compare again, photo beside render, until
   the place is recognisable to someone who lives there.
4. Where the fix goes:
   - facts about many buildings or streets: `build-data.py`, then rebuild `city.json` (2 to 3 minutes, run it in the background).
     `PYTHONHASHSEED=0 python3 scripts/raanana-street/build-data.py`. It is 8 MB in git each time, so rebuild once a night at most, and only if needed.
     After a rebuild compare with the old file: only what you meant to change may differ, and no house numbers may disappear.
   - one place: a hand-made model in its own file, the way `src/lib/raanana-street/lane.ts` does it (a local frame, shared batches, plants and cars
     returned to `world.ts`). Build it only when the walker is near, so the page stays fast as places add up.
     `kitFor` in `lane.ts` has the shared tools (walls, hedges, gates, lamps, signs) and `herzl.ts` shows a whole street made with them
     (`streetFor` is its street kit). `harsinai.ts` adds buildings: prisms with rounded corners, windows, balconies, and `harGone`, which drops a
     map outline that is drawn by hand instead (give such a place a big enough radius in `places` that no gap shows from afar).
     Register the place in `places` in `world.ts`, and add its ground to `kept`, so the generic walls, trees and cars stay out of it.
   - a building whose height or roof is plainly wrong in the photos: `EYE` in `build-data.py`.
   - an address the map lacks: `where.ts` (`SEEN`), only from a number read in a photo.
   - the best spot of the night: a view with a photo slider in `views.ts`, with the photographer's name and date. Keep the row of buttons
     to places people know; not every night needs one.
5. Check: `npx tsc --noEmit` shows nothing new in these files; the page opens in Chromium on desktop and phone sizes with no errors,
   `?address=` for the place lands facing it, and `?address=20 Moshe Dayan`, `#shvil` and `#ahuza` still look right.
6. Set the item to `done` (or `skipped`) with `date`, a one-line `did`, `at` (`[x, z, yaw, pitch]`: the best place to stand and look at it) and `r` (metres rebuilt around it).
   **Every night, without fail:** before merging, `node scripts/raanana-street/look/progress.cjs <id>` draws its before and after pictures. That is all the Progress board on the page needs:
   it reads `queue.json` when the site is built (`/raanana/street/#progress`). Open it and check the new entry, on desktop and phone. `did` and `name` are public there.
   Put the board's link in the report too. Then add or update one bullet in `writing/desk/next-issue.md`; keep a single
   running bullet for the nightly work rather than one a night.
7. Pull request, wait for the Netlify preview check to pass, squash-merge to `main`. No `[deploy]`: it goes live with the next midnight deploy.
   If a check fails and cannot be fixed that night, leave the pull request open and say so.

## Rules

- The view is generated in code. Photos appear only in the compare slider, credited (Mapillary is CC BY-SA 4.0).
- Never invent a shop name, a number or a fact. What no photo shows is left plain, and the report says what was guessed.
- No people, number plates, family names on gates, or anything else private. Do not say who lives where.
- No Google Street View or other imagery whose terms forbid this. If a site refuses, use another source.
- If a place has no usable photo, mark it `skipped` with the reason and take the next one.
- Keep it fast: no more than about 5% on frame time or 150 KB on the script for a night's work.

## Tools

    look/photos.py near|get|crop      street photos (the environment's proxy adds the Mapillary key)
    look/progress.cjs id              before and after pictures for the Progress board
    look/shots.cjs out name:x,y,z,yaw,pitch     the model from any spot; --compare viewId puts it under its photo

Coordinates are metres from 32.1836 N 34.8706 E, x east, z south. Yaw 0 is north and positive turns left, so yaw is minus the compass heading.
Photo positions are good to a metre or two. In this container the browser draws in software: at most two pages at once.
