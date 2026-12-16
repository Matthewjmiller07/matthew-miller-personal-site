# Jewish Home of the Future

Prepend one record to src/data/future-home.json. Use the publication family (prefer the WO number without its kind suffix) to avoid repeats across jurisdictions. Check inventor, dates and drawings. Distinguish the disclosed mechanism from speculative design and physical testing. Keep one reader-facing Workshop desk bullet for the series per issue.

Choose Entryway, Dining room, Living room or Kitchen. The tour places the latest item in each room. Each older gallery has a visit button to bring it back. Link directly with /jewish-home-of-the-future/#id.

Store a self-contained model.glb and at least two WebP images under public/future-home/id/. Model in metres, Y up, front facing +Z. Keep the model near 1 MB and the first image landscape. Avoid external textures or decoder extensions. Use descriptive alt text. The optional showcase field links to a separate product study.

Run node scripts/check-future-home.mjs. Verify the gallery, mobile controls and model on the preview before merging. The house code is in src/lib/future-home.js. Follow CLAUDE.md for the nightly Netlify release.
