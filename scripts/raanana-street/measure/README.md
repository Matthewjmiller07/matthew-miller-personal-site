# Reading Ra'anana off photographs

How `../measured.json.gz` was made. Run in an empty working directory with the build inputs in `in/`
(see `../build-data.py`), in this order:

1. `tiles.py`, `mosaic.py`: Esri World Imagery at zoom 18, stitched, with a metres-to-pixels transform.
2. `trees.py`: tree crowns, packed as circles into the leafy areas. Position, radius, distance to asphalt.
3. `clusters.py`, `clouds.py`: lists Mapillary's reconstructions (needs an API token) and downloads the
   1,400 best sparse point clouds.
4. `heights.py`: slides each cloud onto the building footprints, then takes heights and wall colours
   from the points on each front. Prints how it compares with buildings whose height is mapped.
5. `merge.py`: tiled roofs from the aerial photograph, plus the above, into `measured.json`; gzip it here.

Heights read about 3 m high against mapped ones (parapets, roof rooms, treetops), with a mean error of
nearly 5 m, so `build-data.py` subtracts 2.4 m and clamps them to what the kind of building allows.
They are used only where the map has no height. Road widths could not be measured: trees hide the kerbs.
