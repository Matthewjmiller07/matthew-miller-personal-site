"""Builds public/zikhron/street/city.json for /zikhron/street from input/ (see measure.py).

    PYTHONHASHSEED=0 python3 scripts/zikhron-street/build-data.py

Same chunk format as Ra'anana's city.json, so the same engine draws it, with two differences: Zikhron is on a hill, so
everything flat is cut on an 8 m grid that can bend over the ground, and there is a height grid. Coordinates are decimetres,
x east and z south of 32.5739249 N 34.955024 E (Jabotinsky 43), shifted OX east so that none of the places hand-made for
Ra'anana, which are looked up by coordinate, can fall inside this town.
"""
import collections, gzip, json, math
from pathlib import Path
from shapely.affinity import translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union, linemerge
from shapely.prepared import prep
from shapely.strtree import STRtree
here = Path(__file__).resolve().parent; out = here.parents[1] / 'public/zikhron/street/city.json'
load = lambda n: json.loads(gzip.decompress((here / 'input' / n).read_bytes()))
OSM, SEEN = load('osm.json.gz'), load('seen.json.gz')
OX, CH, CELL, R = 20000, 200, 8, 600

def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [LineString(g.coords)]
    return [l for q in getattr(g, 'geoms', []) for l in lines(q)]
def flat(c): return [v for x, z, *_ in c for v in (round((x + OX) * 10), round(z * 10))]
def pack(p): return [flat(p.exterior.coords[:-1])] + [flat(r.coords[:-1]) for r in p.interiors if Polygon(r).area > .3]
def key(x, z): return f'{math.floor((x + OX) / CH)},{math.floor(z / CH)}'
chunks = collections.defaultdict(lambda: collections.defaultdict(list)); area = box(-R, -R, R, R)

DRIVE = {'primary': 7.4, 'secondary': 7.4, 'tertiary': 7.2, 'residential': 7, 'living_street': 6, 'unclassified': 6.4, 'service': 4.6}
WIDE = {'Jabotinsky': 8.4}                    # cars stand along it in the overhead photo
roads, plazas, brick, parking, greens, blds = [], [], [], [], [], []
# Where the map has one block, the overhead photo has separate houses. 467956633 is down as Jabotinsky 41, but photos and the
# directory entry of the office on its ground floor say 43, so the numbers next to it are not used either.
REDRAW = {467956632: [(-13, 71.5, 1.5, 86.5), (6, 72, 20.5, 87)], 467956631: [(-6.5, 94.5, 7, 108), (11.5, 94.5, 24.5, 108)], 467956634: [(-28, 93.5, -17, 104), (-42, 91, -33, 108)]}
new = [dict(id=-w['id'] * 10 - i, t={'building': 'house'}, p=[(a, b), (c, b), (c, d), (a, d), (a, b)]) for w in OSM['ways'] if w['id'] in REDRAW for i, (a, b, c, d) in enumerate(REDRAW[w['id']])]
# Houses the map leaves out, traced from the overhead photo: one behind 43, and the old yards between HaMeyasdim and the lot.
new += [dict(id=-1 - i, t={'building': 'house', 'building:levels': str(n)}, p=[(a, b), (c, b), (c, d), (a, d), (a, b)]) for i, (a, b, c, d, n) in enumerate([(4, 54, 11, 64, 1), (-73, 9.8, -46, 22, 1), (-73, 26, -64, 36, 1), (-59, 25.5, -39.8, 36, 2), (-59, 49, -43, 57.5, 2), (-78, 59.5, -46, 69, 1), (-71, 72, -55, 78, 1), (-75, 79, -51, 89, 1), (-46.5, 0, -39.2, 6.8, 1)])]
for w in new: SEEN['roofs'][str(w['id'])] = [0 if w['p'][0][0] == -42 else 1, 190]
OSM['ways'] = [w for w in OSM['ways'] if w['id'] not in REDRAW] + new
for w in OSM['ways']:
    t, p = w['t'], w['p']; k = t.get('highway', '').replace('_link', '')
    if t.get('tunnel') == 'yes' or len(p) < 2: continue
    if k in DRIVE and LineString(p).intersects(area):
        en = t.get('name:en', ''); wd = WIDE.get(en, DRIVE[k]); wd = 3.4 if t.get('service') == 'driveway' else wd
        if t.get('oneway') == 'yes' and k != 'service': wd = 5.6
        roads.append(dict(k=k, w=wd, one=t.get('oneway') == 'yes', he=t.get('name', ''), en=en, line=LineString(p), av=t.get('service') == 'parking_aisle'))
    elif k == 'pedestrian': (plazas.append(Polygon(p).buffer(0)) if p[0] == p[-1] and len(p) > 3 else brick.append(LineString(p).buffer(4.2, cap_style='flat')))
    elif k in ('footway', 'path', 'steps', 'cycleway'): plazas.append(LineString(p).buffer(.8 if k == 'path' else 1, cap_style='flat'))
    elif t.get('amenity') == 'parking' and t.get('parking', 'surface') == 'surface' and len(p) > 3: parking.append(Polygon(p).buffer(0))
    elif 'building' in t and len(p) > 3:
        for q in polys(Polygon(p).buffer(0)):
            if w['id'] == 423062661: q = Polygon([(12.5, -16), (1.5, -16), (1.5, -5.3), (-18, -5.3), (-18, 8.9), (12.5, 8.9)])   # Jabotinsky 43, squared up with the overhead photo
            if w['id'] == 470332609: q = translate(q, 0, 4.6)                                                               # stood on the pavement
            if q.area > 9 and area.contains(q.centroid): blds.append((w['id'], t, q.simplify(.12)))
    elif (t.get('leisure') in ('park', 'garden', 'playground', 'pitch') or t.get('landuse') in ('grass', 'village_green', 'meadow', 'vineyard', 'orchard', 'forest')) and len(p) > 3: greens.append(Polygon(p).buffer(0))

# The lot behind Jabotinsky 43: an island with big trees at its south end and a planted one by the street, from the overhead photo.
LOT_ISLES = [Polygon([(-34, 55.5), (-28, 55.5), (-25.2, 62), (-25.2, 85), (-30, 88), (-34.5, 79), (-35.5, 68)]).buffer(1.2), Polygon([(7.5, 21), (16, 21), (17, 37), (8.5, 37)]).buffer(.8)]
isles = unary_union(LOT_ISLES)
solid = unary_union([q for *_, q in blds])
main = unary_union([r['line'].buffer(r['w'] / 2, quad_segs=5) for r in roads if r['k'] != 'service']); main = main.buffer(1.7, quad_segs=5).buffer(-1.7, quad_segs=5)
lots = unary_union([r['line'].buffer(r['w'] / 2, quad_segs=4) for r in roads if r['k'] == 'service'] + parking)
brick.append(box(-18.8, 50.5, -11, 70.3))      # the paved forecourt of Jabotinsky 43
bricks = unary_union(brick).difference(main).difference(solid) if brick else Polygon()
asphalt = unary_union([main, lots]).difference(solid.buffer(.35)).difference(bricks).difference(isles).intersection(area).simplify(.06)
asphalt = unary_union([p for p in polys(asphalt) if p.area > 25])
walk = unary_union([r['line'].buffer(r['w'] / 2 + (2.6 if r['k'] == 'tertiary' else 1.9), cap_style='flat') for r in roads if r['k'] != 'service'] + plazas)
# A strip of paving runs along the back of 43, between its wall and the cars.
walk = unary_union([walk, box(-73, 4, -38, 78), box(-95, 4.6, -70, 7.8), box(-18.5, 8.7, 17.6, 11.2), box(12.3, -22.4, 17.6, 11.2)]); asphalt = asphalt.difference(box(-18.5, 8.7, 17.6, 11.2).union(box(12.3, -22.4, 17.6, 11.2)))
walk = walk.difference(asphalt).difference(solid).difference(bricks).intersection(area).simplify(.08); walk = unary_union([p for p in polys(walk) if p.area > 2])
lawn = unary_union(greens + [isles]).intersection(area).difference(asphalt).difference(walk).difference(solid).difference(bricks).simplify(.15)

def cut(g, name, size=CELL, mn=.05):
    ps = polys(g); tree = STRtree(ps)
    for i in range(-R // size, R // size):
        for j in range(-R // size, R // size):
            b = box(i * size, j * size, (i + 1) * size, (j + 1) * size)
            for n in tree.query(b, predicate='intersects'):
                for q in polys(ps[n].intersection(b)):
                    if q.area > mn: chunks[key((i + .5) * size, (j + .5) * size)][name].append(pack(q))
cut(asphalt, 'a'); cut(walk, 'w'); cut(bricks, 'd'); cut(lawn, 'g')

# kerbs: grey, red and white at corners, red and yellow at bus stops
pts = collections.defaultdict(list)
for n in OSM['nodes']:
    t, (x, z) = n['t'], n['p']
    if not area.contains(Point(x, z)): continue
    if t.get('highway') in ('crossing', 'bus_stop'): pts[t['highway']].append((x, z, t))
    elif t.get('natural') == 'tree': pts['tree'].append((x, z, t))
    elif t.get('amenity') == 'bench': pts['bench'].append((x, z, t))
    elif t.get('name') and t.get('shop') != 'erotic' and (t.get('shop') or t.get('amenity') in ('cafe', 'restaurant', 'fast_food', 'bank', 'pharmacy', 'ice_cream', 'pub')): pts['shop'].append((x, z, t))
ends = collections.Counter(tuple(c) for r in roads if r['k'] != 'service' for c in r['line'].coords for _ in (0,)); joint = [Point(p) for p, n in ends.items() if n > 2 or n == 2 and sum(tuple(p) in (tuple(r['line'].coords[0]), tuple(r['line'].coords[-1])) for r in roads if r['k'] != 'service') < 2]
jt, ct, st = STRtree(joint), STRtree([Point(x, z) for x, z, _ in pts['crossing']] or [Point(1e6, 0)]), STRtree([Point(x, z) for x, z, _ in pts['bus_stop']] or [Point(1e6, 0)])
near = lambda tr, p, d: len(tr.query(p, predicate='dwithin', distance=d)) > 0
mainP, edgeP = prep(main.buffer(.5)), prep(area.buffer(-.5))
for p in polys(asphalt):
    p = orient(p)
    for ring in [p.exterior, *p.interiors]:
        l = LineString(ring.coords)
        if l.length < 4: continue
        n = max(1, round(l.length / 4)); ds = sorted({round(l.project(Point(c)), 3) for c in l.coords[:-1]} | {round(i * l.length / n, 3) for i in range(n + 1)}); cur, last = [l.interpolate(0).coords[0]], None
        def flush():
            if last and len(cur) > 1: chunks[last[1]]['k'].append([last[0], flat(cur)])
        for a, b in zip(ds, ds[1:]):
            if b - a < .02: continue
            q = l.interpolate((a + b) / 2)
            if not edgeP.contains(q): flush(); cur, last = [l.interpolate(b).coords[0]], None; continue
            c = 0 if not mainP.contains(q) else 3 if near(st, q, 11) else 2 if near(jt, q, 12) or near(ct, q, 7) else 0
            if last and (c, key(q.x, q.y)) != last: flush(); cur = [cur[-1]]
            last = (c, key(q.x, q.y)); cur.append(l.interpolate(b).coords[0])
        flush()

# ---- buildings
VILLA, FLATS, STONE, MIXED, OFFICE, PUBLIC, SHED, CANOPY = range(8); bt = STRtree([q for *_, q in blds]); shops = collections.defaultdict(list)
for x, z, t in pts['shop']:
    i = min(bt.query(Point(x, z).buffer(14)), key=lambda i: blds[i][2].distance(Point(x, z)), default=None)
    if i is not None: shops[i].append((x, z, t))
HAND = {423062661, 467956633}                 # drawn by hand: src/lib/zikhron-street/muza.ts and home.ts
centre = LineString([(-97, -250), (-97, 260)]); stats = collections.Counter()
for i, (id, t, q) in enumerate(blds):
    if id in HAND: continue
    k, a, c = t['building'], q.area, q.centroid; red, rgb = SEEN['roofs'].get(str(id), [0, 180]); tile = red >= .3 and a > 40
    ty = PUBLIC if k in ('school', 'kindergarten', 'synagogue', 'public', 'civic', 'hospital') or t.get('amenity') in ('place_of_worship', 'school', 'post_office', 'townhall', 'kindergarten') else CANOPY if k == 'roof' else MIXED if shops[i] or t.get('shop') or t.get('amenity') or k in ('retail', 'commercial') else SHED if a < 45 or k in ('shed', 'industrial', 'greenhouse') else VILLA if a < 330 else FLATS
    lv = t.get('building:levels', ''); old = centre.distance(q) < 40
    h = float(lv) * 3.1 + .4 if lv.replace('.', '').isdigit() else {VILLA: 3.7 if old or a < 85 else 6.3, FLATS: 9.7, MIXED: 4.2 if old else 6.8, PUBLIC: 6.4, SHED: 2.9, CANOPY: 3.4, OFFICE: 9, STONE: 9.7}[ty]
    if tile and ty == MIXED: ty = VILLA if old or a < 260 else FLATS
    d = dict(t=ty, h=round(h * 10), p=pack(q))
    if tile: d['r'] = 1; d['rc'] = max(78, min(112, round(rgb / 1.9))); d['hp'] = 1 if (hash((round(c.x), round(c.y))) % 10) < 6 else 0
    if t.get('addr:housenumber'): d['n'] = t['addr:housenumber']
    if t.get('name') and ty == PUBLIC: d['nm'] = t['name']
    if shops[i]: d['s'] = [[*flat([(x, z)]), s['name'], s.get('shop') or s['amenity']] for x, z, s in shops[i]]
    elif t.get('name') and (t.get('shop') or t.get('amenity')) and ty != PUBLIC: d['s'] = [[*flat([(c.x, c.y)]), t['name'], t.get('shop') or t['amenity']]]
    chunks[key(c.x, c.y)]['b'].append(d); stats[ty] += 1

# ---- garden walls along homes
alley = box(-96, 2, -36, 12)
homes = prep(unary_union([q for id, t, q in blds if 'shop' not in t and 'amenity' not in t and t['building'] not in ('retail', 'commercial')]).buffer(15)); aP, sP, pP = prep(asphalt.buffer(.7)), prep(solid.buffer(2.2)), prep(unary_union(parking + brick + [alley, box(-45, -30, 24, 50)]).buffer(2))
e = unary_union([walk, asphalt]).boundary
for l in lines(linemerge(e)):
    run, kk = [], None
    for i in range(int(l.length // 4) + 1):
        q = l.interpolate(i * 4); k = key(q.x, q.y); ok = edgeP.contains(q) and homes.contains(q) and not (aP.contains(q) or sP.contains(q) or pP.contains(q))
        if ok and (kk == k or not run): run.append(q.coords[0]); kk = k
        else:
            if len(run) > 1: chunks[kk]['e'].append(flat(run))
            run = [q.coords[0]] if ok else []; kk = k
    if len(run) > 1: chunks[kk]['e'].append(flat(run))

# ---- centrelines, paint, points, trees
cls = {'primary': 2, 'secondary': 2, 'tertiary': 1}; clear = unary_union([p.buffer(8) for p in joint] + [Point(x, z).buffer(4) for x, z, _ in pts['crossing']])
def by_chunk(l):
    for i in range(-R // CH, R // CH):
        for j in range(-R // CH, R // CH):
            for s in lines(l.intersection(box(i * CH, j * CH, (i + 1) * CH, (j + 1) * CH))):
                if s.length > 2: yield key((i + .5) * CH, (j + .5) * CH), s
for r in roads:
    if r['k'] == 'service': continue
    for k, s in by_chunk(r['line']): chunks[k]['r'].append([cls.get(r['k'], 0), int(r['one']), round(r['w'] * 10), flat(s.coords), r['he'], r['en']])
    if r['k'] == 'tertiary' or r['en'] == 'Jabotinsky':
        for l in lines(r['line'].difference(clear)):
            if l.length > 6:
                for k, s in by_chunk(l): chunks[k]['m'].append([1, flat(s.segmentize(12).coords)])
rl = [r for r in roads if r['k'] != 'service']; rt = STRtree([r['line'] for r in rl])
for name in ('crossing', 'bus_stop'):
    for x, z, t in pts[name]:
        r = rl[rt.nearest(Point(x, z))]
        if r['line'].distance(Point(x, z)) > 14: continue
        d = r['line'].project(Point(x, z)); a, b = r['line'].interpolate(max(0, d - 1.5)), r['line'].interpolate(min(r['line'].length, d + 1.5)); rec = [*flat([(x, z)]), round(math.atan2(b.y - a.y, b.x - a.x) * 1000), round(r['w'] * 10), int(r['one'])]
        chunks[key(x, z)][name].append(rec + ([t.get('name', '')] if name == 'bus_stop' else []))
for name in ('tree', 'bench'):
    for x, z, _ in pts[name]: chunks[key(x, z)][name].append(flat([(x, z)]))
segs = [LineString(q) for g in polys(asphalt) for ring in [g.exterior, *g.interiors] for q in zip(ring.coords, ring.coords[1:])]; sT = STRtree(segs); inA, inS, inB = prep(asphalt), prep(solid.buffer(.6)), prep(bricks.buffer(-2)); nt = 0; built = prep(unary_union([solid.buffer(28), main.buffer(20)]))
for x, z, r in SEEN['trees']:
    p = Point(x, z)
    if not area.contains(p) or (r < 1.9 and not built.contains(p)) or inB.contains(p): continue
    s = segs[sT.nearest(p)]; dist, on, street = s.distance(p), inA.contains(p), 0
    if on and dist > 5.5: continue
    if on or dist < 1:                        # the crown hangs over the road; its trunk stands at the kerb
        q = s.interpolate(s.project(p)); L = math.hypot(q.x - x, q.y - z) or 1; f = .95 if on else -.95; p = Point(q.x + (q.x - x) / L * f, q.y + (q.y - z) / L * f)
        if inA.contains(p): continue
    if dist < 4 and mainP.contains(s.interpolate(s.project(p))): street = 1
    if inS.contains(p): continue
    chunks[key(p.x, p.y)]['v'].append([*flat([(p.x, p.y)]), round(r * 10), street]); nt += 1

streets = [[cls.get(r['k'], 0), int(r['one']), round(r['w'] * 10), r['he'], r['en'], flat(r['line'].simplify(.4).coords)] for r in rl if r['he']]
streets += [[0, 1, 84, w['t'].get('name', ''), w['t'].get('name:en', ''), flat(w['p'])] for w in OSM['ways'] if w['t'].get('highway') == 'pedestrian' and w['t'].get('name') and len(w['p']) > 1]
plan = dict(a=[pack(p) for p in polys(asphalt.union(bricks).simplify(.5))], g=[pack(p) for p in polys(lawn.simplify(.6)) if p.area > 30])
data = dict(origin=SEEN['origin'], ox=OX, chunk=CH, stamp='2026-12-25', h=dict(near=SEEN['near'], far=SEEN['far']), plan=plan, streets=streets, chunks={k: dict(v) for k, v in chunks.items()})
out.parent.mkdir(parents=True, exist_ok=True); out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
print('buildings', dict(stats), 'trees', nt, 'shops', sum(map(len, shops.values())), 'roads', len(rl), f'{out.stat().st_size / 1e6:.2f} MB'); print({r['en'] for r in rl if not r['he']}, len(chunks))
