# Zikhron Ya'akov street view

`/zikhron/street/` uses Ra'anana's engine (`src/lib/raanana-street/`) laid over a real hill (`src/lib/zikhron-street/hill.ts`).

- `measure.py` reads OpenStreetMap answers, terrain tiles and Esri imagery from a work folder and writes `input/`.
- `build-data.py` turns `input/` into `public/zikhron/street/city.json`. Houses the map leaves out or merges are listed there by hand.
- `look/shots.cjs` takes pictures: `node scripts/zikhron-street/look/shots.cjs out door:-21,1.7,57.4,-118,5 --way`.
- `src/lib/zikhron-street/spot.ts` holds the way to Jabotinsky 43, `home.ts` the building, the mailbox kiosk and the lane, `muza.ts` the corner block and the parking lot.

Coordinates are metres east and south of 32.5739249 N 34.955024 E. In the stored data the town is shifted 20 km east (`OX`), so
that Ra'anana's hand-made places, which the engine finds by coordinate, never turn up in it.
