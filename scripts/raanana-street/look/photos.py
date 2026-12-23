"""Street photos from Mapillary (CC BY-SA 4.0). The environment's proxy adds the key; never put one here.

  photos.py near <x> <z> <radius m>              photos round a spot, in the model's metres: id x z heading pano date
  photos.py get <dir> <id> [id ...]              full-size photos into <dir>/<id>.jpg
  photos.py crop <in> <out> <yaw> <pitch> <fov>  a flat view out of a 360 photo; yaw is degrees right of its middle
"""
import json, math, subprocess, sys, datetime
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'measure'))
from ptl import proj, LAT0, LON0

def api(path): return json.loads(subprocess.run(['curl', '-sS', '-m', '40', 'https://graph.mapillary.com/' + path], capture_output=True, text=True).stdout)
def near(x, z, r):
    kx, kz = 1 / (111320 * math.cos(math.radians(LAT0))), 1 / 110900
    bb = ','.join('%.6f' % v for v in (LON0 + (x - r) * kx, LAT0 - (z + r) * kz, LON0 + (x + r) * kx, LAT0 - (z - r) * kz))
    d = api(f'images?fields=id,is_pano,computed_geometry,computed_compass_angle,captured_at&bbox={bb}&limit=300')
    if 'data' not in d: sys.exit(json.dumps(d)[:400])
    for i in sorted((i for i in d['data'] if i.get('computed_geometry')), key=lambda i: -i['captured_at']):
        lon, lat = i['computed_geometry']['coordinates']; a, b = proj(lat, lon)
        print(i['id'], round(a, 1), round(b, 1), round(i.get('computed_compass_angle') or 0), 'pano' if i['is_pano'] else 'flat', datetime.date.fromtimestamp(i['captured_at'] / 1000))
def get(out, ids):
    Path(out).mkdir(parents=True, exist_ok=True)
    for i in ids:
        u = api(f'{i}?fields=thumb_original_url,creator')
        subprocess.run(['curl', '-sS', '-f', '-m', '60', '-o', f'{out}/{i}.jpg', u['thumb_original_url']], check=True); print(i, 'by', u.get('creator', {}).get('username'))
def crop(a, b, yaw, pitch, fov, w=1200, h=900):
    import cv2, numpy as np
    i = cv2.imread(a); H, W = i.shape[:2]; yaw, pitch, fov = map(math.radians, (yaw, pitch, fov)); f = w / 2 / math.tan(fov / 2)
    x, y = np.meshgrid(np.arange(w) - w / 2, np.arange(h) - h / 2); d = np.stack([x, y, np.full_like(x, f)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True); c, s = math.cos(pitch), math.sin(pitch)
    Y, Z = d[..., 1] * c - d[..., 2] * s, d[..., 1] * s + d[..., 2] * c; lon, lat = np.arctan2(d[..., 0], Z) + yaw, np.arcsin(np.clip(Y, -1, 1))
    cv2.imwrite(b, cv2.remap(i, (((lon / (2 * np.pi) + .5) % 1) * W).astype(np.float32), ((lat / np.pi + .5) * H).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP))
k, *v = sys.argv[1:] or ['']
if k == 'near': near(*map(float, v[:3]))
elif k == 'get': get(v[0], v[1:])
elif k == 'crop': crop(v[0], v[1], *map(float, v[2:5]))
else: print(__doc__)
