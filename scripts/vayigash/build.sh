#!/bin/sh
# Run from the repository root. Requires Blender 4.3, Python, NumPy, SciPy and Pillow.
set -eu
python scripts/vayigash/terrain.py
for arg in relief true-scale; do
  blender -b -t 8 --python-exit-code 1 -P scripts/vayigash/render.py -- "$arg"
done
python - <<'PY'
from PIL import Image
for n in [1,32]:
    Image.open(f'tiles/relief{n}.png').save(f'public/vayigash/relief{n}.webp',quality=87)
PY
