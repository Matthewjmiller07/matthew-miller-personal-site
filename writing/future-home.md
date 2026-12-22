# Jewish Home of the Future

Prepend one record to src/data/future-home.json. Use the publication family (prefer the WO number without its kind suffix) to avoid repeats across jurisdictions. Check inventor, dates and drawings. Mark published applications with `application: true`. If a reported invention has no verified publication, use `report: true`, cite the report, and identify speculative details. Reserve `concept: true` for independent designs. Distinguish the disclosed mechanism from speculative design and physical testing. Keep one reader-facing Workshop desk bullet for the series per issue.

Choose Home Shul, Entryway, Dining room, Living room or Kitchen. Keep exactly one display slot per room, defaulting to the latest item. Never add more furniture for daily additions. The searchable Collection and in-room inspector in src/lib/home-inspector.js expose every object. Display swaps the selected object into its room, while Close preserves the visitor’s position. Test on mobile. Keep inspection in the house and make external showcases optional. Link directly with /jewish-home-of-the-future/#id.

Store a self-contained model.glb and at least two WebP images under public/future-home/id/. Model in metres, Y up, front facing +Z. Keep the model near 1 MB and the first image landscape. Avoid external textures or decoder extensions. Use descriptive alt text. The optional showcase field links to a separate product study.

Run node scripts/check-future-home.mjs. Verify the gallery, mobile controls and model on the preview before merging. The house code is in src/lib/future-home.js. Follow CLAUDE.md for the nightly Netlify release.
