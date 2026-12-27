"""Reads Zikhron's trees, roofs and hills off open imagery and terrain tiles into input/seen.json.gz.

    python3 scripts/zikhron-street/measure.py <work dir holding raw OpenStreetMap /api/0.6/map answers as osm*.json>

Esri World Imagery sits a few metres off the map here, so the shift that best lays red roofs on building outlines is found first.
Heights are Terrarium tiles (Mapzen / AWS open data), smoothed: the source is a 30 m surface that also catches roofs.
"""
import gzip, json, math, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np
work, here = Path(sys.argv[1]), Path(__file__).parent
LAT0, LON0, R = 32.5739249, 34.955024, 640
kx, kz = 111320 * math.cos(math.radians(LAT0)), 110900
proj = lambda la, lo: ((lo - LON0) * kx, (LAT0 - la) * kz)

N, W, Rl = {}, {}, {}
for f in sorted(work.glob('osm?.json')):
    for e in json.loads(f.read_text())['elements']: {'node': N, 'way': W, 'relation': Rl}[e['type']][e['id']] = e
KEEP = ('building', 'highway', 'amenity', 'shop', 'natural', 'landuse', 'leisure', 'barrier', 'power', 'historic', 'tourism', 'man_made')
DROP = ('source', 'gtfs', 'contact', 'phone', 'email', 'website', 'operator', 'ref', 'object', 'brand', 'wiki', 'opening', 'created')
clean = lambda t: {k: v for k, v in t.items() if not k.startswith(DROP)}
ways, nodes = [], []
for w in W.values():
    t = clean(w.get('tags', {}))
    if not any(k in t for k in KEEP): continue
    p = [[round(v, 2) for v in proj(N[n]['lat'], N[n]['lon'])] for n in w['nodes'] if n in N]
    if any(abs(x) < R + 120 and abs(z) < R + 120 for x, z in p): ways.append(dict(id=w['id'], t=t, p=p))
for n in N.values():
    t = clean(n.get('tags', {}))
    if any(k in t for k in KEEP):
        x, z = proj(n['lat'], n['lon'])
        if abs(x) < R + 60 and abs(z) < R + 60: nodes.append(dict(id=n['id'], t=t, p=[round(x, 2), round(z, 2)]))

def grid(z, rad, url, name):
    n = 2 ** z; tx, ty = (LON0 + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(LAT0))) / math.pi) / 2 * n; m = 156543.03 * math.cos(math.radians(LAT0)) / n
    r = math.ceil(rad / m / 256); (work / name).mkdir(exist_ok=True)
    def one(q):
        f = work / name / f'{z}_{q[0]}_{q[1]}'
        if not f.exists(): subprocess.run(['curl', '-sS', '-f', '-m', '30', '--retry', '2', '-o', str(f), url.format(z=z, x=q[0], y=q[1])], check=True)
        return cv2.imread(str(f))
    q = [(int(tx) + a, int(ty) + b) for b in range(-r, r + 1) for a in range(-r, r + 1)]
    with ThreadPoolExecutor(10) as p: im = list(p.map(one, q))
    k = 2 * r + 1; return np.vstack([np.hstack(im[i * k:i * k + k]) for i in range(k)]), (tx - int(tx) + r) * 256, (ty - int(ty) + r) * 256, m

T, cx, cy, m = grid(15, 1500, 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png', 'dem')
T = T.astype(float); H = T[..., 2] * 256 + T[..., 1] + T[..., 0] / 256 - 32768; H = cv2.GaussianBlur(H, (0, 0), 4).astype(np.float32)
def heights(half, step):
    v = np.arange(-half, half + 1, step, dtype=np.float32); X, Z = np.meshgrid(v, v); return cv2.remap(H, (cx + X / m).astype(np.float32), (cy + Z / m).astype(np.float32), cv2.INTER_LINEAR)
h0 = float(cv2.remap(H, np.float32([[cx - 5 / m]]), np.float32([[cy + 15 / m]]), cv2.INTER_LINEAR)[0, 0])
near, far = heights(720, 16) - h0, heights(1440, 48) - h0

M, ix, iy, s = grid(18, R + 40, 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', 'sat')
B, G, Rd = [M[..., i].astype(np.float32) for i in range(3)]; L = (B + G + Rd) / 3; red = ((Rd - B > 42) & (Rd > G * 1.13) & (Rd > 95)).astype(np.float32)
blds = [w for w in ways if 'building' in w['t'] and len(w['p']) > 3]
def mask(dx=0, dz=0):
    o = np.zeros(L.shape, np.uint8)
    for w in blds: cv2.fillPoly(o, [np.int32([[ix + (x + dx) / s, iy + (z + dz) / s] for x, z in w['p']])], 1)
    return o
base = mask().astype(np.float32); best = max(((float((red * np.roll(np.roll(base, round(b / s), 0), round(a / s), 1)).sum()), a, b) for a in np.arange(-8, 8.1, .5) for b in np.arange(-8, 8.1, .5)))
dx, dz = best[1:]; print('imagery is off the map by', dx, dz)
roofs = {}
for w in blds:
    q = np.zeros(L.shape, np.uint8); P = np.int32([[ix + (x + dx) / s, iy + (z + dz) / s] for x, z in w['p']]); x0, y0 = P.min(0); x1, y1 = P.max(0) + 1
    if x0 < 0 or y0 < 0 or x1 >= L.shape[1] or y1 >= L.shape[0]: continue
    q = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(q, [P - [x0, y0]], 1); k = q > 0
    if k.sum() > 8: roofs[w['id']] = [round(float(red[y0:y1, x0:x1][k].mean()), 2), round(float(np.median(Rd[y0:y1, x0:x1][k])))]
rough = cv2.GaussianBlur((L - cv2.GaussianBlur(L, (0, 0), 2.2)) ** 2, (0, 0), 2.5) ** .5
veg = ((G > Rd) & (G > B * 1.02) & (L < 96) & ((rough > 5.5) | (L < 42)) & (cv2.erode(mask(dx, dz), np.ones((3, 3), np.uint8)) == 0)).astype(np.uint8)
veg = cv2.morphologyEx(cv2.morphologyEx(veg, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); trees = []
for lo in (3, 2, 1.2):
    D = cv2.distanceTransform(veg, cv2.DIST_L2, 5); ys, xs = np.nonzero((D == cv2.dilate(D, np.ones((5, 5)))) & (D * s > lo * .8)); done = np.zeros_like(veg)
    for i in np.argsort(-D[ys, xs]):
        y, x = int(ys[i]), int(xs[i])
        if done[y, x]: continue
        r = min(float(D[y, x]) * s, 5.2); cv2.circle(done, (x, y), math.ceil(r / s * 1.15), 1, -1); trees.append([round((x - ix) * s - dx, 1), round((y - iy) * s - dz, 1), round(r, 1)])
    veg[done > 0] = 0
r1 = lambda A: [round(float(v), 1) for v in A.ravel()]
out = here / 'input/seen.json.gz'; out.parent.mkdir(exist_ok=True)
out.write_bytes(gzip.compress(json.dumps(dict(origin=[LAT0, LON0], h0=round(h0, 1), near=r1(near), far=r1(far), roofs=roofs, trees=trees), separators=(',', ':')).encode(), mtime=0))
(here / 'input/osm.json.gz').write_bytes(gzip.compress(json.dumps(dict(ways=ways, nodes=nodes), ensure_ascii=False, separators=(',', ':')).encode(), mtime=0))
print(len(ways), 'ways', len(nodes), 'nodes', len(trees), 'trees', sum(v[0] > .3 for v in roofs.values()), 'tiled of', len(roofs), 'ground at the lot', round(h0, 1), 'm')
