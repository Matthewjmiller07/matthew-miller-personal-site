"""Builds public/raanana/street/city.json for /raanana/street.

Inputs (OpenStreetMap, ODbL; Overture building footprints, ODbL):
  city.json        roads, buildings and areas in local metres (x east, z south of 32.1836N 34.8706E),
                   from https://raanana-street-level.vercel.app/data/city.json
  osm-source.json  the raw OSM ways behind it (parking lots, lane counts, dual carriageways), same host
  pois.json        an Overpass extract: shop / amenity / tree / crossing / signal / bus stop / power nodes

  measured.json.gz roofs, wall colours, heights and trees read off photographs by the scripts in measure/ (committed)

    python3 scripts/raanana-street/build-data.py [dir with the first three files; default input/, gzipped]

The street surface is computed rather than drawn: every carriageway is buffered to its width and merged,
so kerbs, corner radii, roundabouts and planted medians fall out as the edges and holes of one polygon.
Output is cut into 200 m chunks, coordinates in decimetres.
"""
import gzip, json, math, sys, collections
from pathlib import Path
from shapely.geometry.polygon import orient
from shapely.geometry import LineString, Polygon, Point, box, MultiPolygon
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
from shapely.prepared import prep
from shapely.affinity import translate

src = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent / 'input'
load = lambda n: json.loads((src / n).read_text() if (src / n).exists() else gzip.open(src / (n + '.gz'), 'rt', encoding='utf8').read())
out = Path(__file__).resolve().parents[2] / 'public/raanana/street/city.json'
city = load('city.json')
raw = {e['id']: e for e in load('osm-source.json')['elements']}
pois = load('pois.json')['elements']
LAT0, LON0 = city['meta']['origin']
CH = 200

# Same tangent plane as city.json (WGS84 ECEF to local east/south).
def ecef(lat, lon):
    a, e2 = 6378137.0, 6.69437999014e-3
    la, lo = math.radians(lat), math.radians(lon)
    n = a / math.sqrt(1 - e2 * math.sin(la) ** 2)
    return n * math.cos(la) * math.cos(lo), n * math.cos(la) * math.sin(lo), n * (1 - e2) * math.sin(la)
O = ecef(LAT0, LON0)
def proj(lat, lon):
    dx, dy, dz = (p - q for p, q in zip(ecef(lat, lon), O))
    la, lo = math.radians(LAT0), math.radians(LON0)
    return (-math.sin(lo) * dx + math.cos(lo) * dy,
            math.sin(la) * math.cos(lo) * dx + math.sin(la) * math.sin(lo) * dy - math.cos(la) * dz)

def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) for p in polys(p)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [LineString(g.coords)]
    return [l for p in getattr(g, 'geoms', []) for l in lines(p)]
def flat(coords): return [v for x, z, *_ in coords for v in (round(x * 10), round(z * 10))]
def pack(p): return [flat(p.exterior.coords[:-1])] + [flat(r.coords[:-1]) for r in p.interiors if Polygon(r).area > .3]

# What measure/ read off aerial and street photographs: roofs, wall colours, heights, trees.
SEEN = json.loads(gzip.decompress((Path(__file__).parent / 'measured.json.gz').read_bytes()))

# ---------------------------------------------------------------- roads
DRIVE = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'living_street', 'unclassified', 'road', 'service',
         'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link'}
MAIN = {'primary', 'secondary', 'tertiary'}
FAST = {'motorway', 'trunk', 'motorway_link', 'trunk_link'}
roads, surf, service, walk_src = [], [], [], []
# Two-way residential streets with a bus on them are collectors, 10 to 11 m wide with parking on both sides
# (seen in the photographs of Moshe Dayan and Borochov); the map gives no widths at all.
ways = [(LineString(r['points']), r['name']) for r in city['roads'] if len(r['points']) > 1 and r['kind'] in DRIVE and r['kind'] != 'service']
wayT = STRtree([w[0] for w in ways]); BUS = {'Moshe Dayan'}
for e in pois:
    if e['type'] == 'node' and e.get('tags', {}).get('highway') == 'bus_stop':
        q = Point(proj(e['lat'], e['lon'])); i = wayT.nearest(q)
        if ways[i][0].distance(q) < 14 and ways[i][1]: BUS.add(ways[i][1])
LANES = {359713819, 1233613011}
for r in city['roads']:
    k = r['kind']
    if len(r['points']) < 2 or r['tunnel'] == 'yes': continue
    tags = raw.get(r['id'], {}).get('tags', {})
    if k not in DRIVE: continue
    one = r['oneway'] == 'yes'
    lanes = int(tags['lanes']) if tags.get('lanes', '').isdigit() else 0
    base = k.replace('_link', '')
    if k == 'service': w = 3.4 if tags.get('service') == 'driveway' else 4.6
    elif base in ('motorway', 'trunk'): w = max(lanes or 2, 1) * 3.6 + 1.2
    elif k.endswith('_link'): w = max(lanes, 1) * 3.6 + .6
    elif one: w = max(lanes, 2 if base in MAIN else 1) * 3.25 + (.5 if base in MAIN else 3.2)
    elif r['name'] == 'Bilu' and not one: w = 10.4             # cars parked down both sides, in every photograph
    elif base == 'residential' and r['name'] in BUS: w = 10.6
    else: w = max(lanes, 2) * 3.1 + (.4 if base in MAIN else 1.8)
    line = LineString(r['points'])
    roads.append(dict(id=r['id'], he=r['he'] or '', en=r['name'] or '', k=k, base=base, one=one, w=w, line=line, lanes=lanes))
    if r['id'] in LANES: roads.pop(); continue             # drawn by src/lib/raanana-street/lane.ts
    (service if k == 'service' else surf).append(line.buffer(w / 2, cap_style='round', join_style='round', quad_segs=5))

parking = []
for e in raw.values():
    t = e.get('tags', {})
    if t.get('amenity') == 'parking' and t.get('parking', 'surface') == 'surface' and len(e.get('geometry', [])) > 3:
        p = Polygon([proj(q['lat'], q['lon']) for q in e['geometry']]).buffer(0)
        if p.area > 60: parking.append(p)

# The public car park across Ahuza from the square, traced from the overhead view.
parking.append(Polygon([(139, 174), (171, 183), (156, 262), (143, 259), (106, 249), (117, 200), (133, 204)]))

# The two brick lanes off Bilu by Kikar Narkis are modelled by hand (lane.ts): its ground, walls, terraces and planting.
# Frame: O at Bilu's north kerb, s along the lane, t to its right.
def lane_box(o, d, s0, s1, t0, t1): return Polygon([(o[0] + d[0] * s - d[1] * t, o[1] + d[1] * s + d[0] * t) for s, t in ((s0, t0), (s1, t0), (s1, t1), (s0, t1))])
HAND = unary_union([lane_box((-743, 362.1), (.255, -.967), 5.2, 66, -8.5, 8.5), lane_box((-744.2, 366), (-.255, .967), 5.2, 58, -9, 9)])
MOUTH = unary_union([lane_box((-743, 362.1), (.255, -.967), 0, 6, -3.7, 3.7), lane_box((-744.2, 366), (-.255, .967), 0, 6, -4.6, 4.6)])   # dropped kerbs
HAND_BUILT = {391086886, 391087014, 391087158}
def LANE_PAIR(c):
    """Wall colours read off the street photos: white for Moshe Dayan 24/22, warm yellow for 20/18."""
    s, t = (c.x + 743) * .255 - (c.y - 362.1) * .967, (c.x + 743) * .967 + (c.y - 362.1) * .255
    return None if t < 0 else [90, 89, 86] if s < 22 else [93, 78, 52] if s < 42 else None
bld = []
for b in city['renderBuildings']:
    p = Polygon(b['points'], [h for h in b.get('holes', []) if len(h) > 3]).buffer(0)
    for q in polys(p):
        if q.area > 9: bld.append((b, q.simplify(.12)))
btree = STRtree([q for _, q in bld])
solid = unary_union([q for b, q in bld if b['kind'] != 'roof' and b['minHeight'] < 2])

main = unary_union(surf)
main = main.buffer(1.7, quad_segs=5).buffer(-1.7, quad_segs=5)          # kerb radii at the corners
lots = unary_union(service + parking)
asphalt = unary_union([main, lots]).difference(solid.buffer(.4)).simplify(.06)
asphalt = MultiPolygon([p for p in polys(asphalt) if p.area > 25])

# Islands: small holes in the main carriageway are medians, roundabouts and refuges.
islands = []
for p in polys(main):
    for ring in p.interiors:
        h = Polygon(ring)
        if 2 < h.area < 9000 and (h.area / h.length < 5.2) and not solid.intersects(h.buffer(-1.5)): islands.append(h)
islands = [q for h in islands for q in polys(h.difference(asphalt)) if q.area > 1.5]
islandU = unary_union(islands)

walk = unary_union([r['line'].buffer(r['w'] / 2 + (4.6 if r['base'] == 'secondary' else 3.0 if r['base'] in MAIN else 2.1), cap_style='flat')
                    for r in roads if r['k'] != 'service' and r['base'] not in FAST])
plazas = []
for r in city['roads']:
    if r['kind'] == 'pedestrian' and len(r['points']) > 3 and r['points'][0] == r['points'][-1]:
        plazas.append(Polygon(r['points']).buffer(0))
    elif r['kind'] in ('footway', 'pedestrian', 'cycleway', 'path', 'steps') and len(r['points']) > 1:
        w = {'pedestrian': 4, 'cycleway': 2.2, 'path': 1.4, 'steps': 2}.get(r['kind'], 2)
        plazas.append(LineString(r['points']).buffer(w / 2, cap_style='flat'))
# The square in front of Yad LaBanim, traced from the overhead view: OSM only has its paths.
square = Polygon([(23, 262), (92, 279), (118, 288), (112, 312), (104, 344), (96, 372), (72, 366), (76, 338), (52, 332), (29, 316), (16, 312)])
plazas.append(square)
greens = [Polygon(a['points']).buffer(0) for a in city['areas']
          if a['kind'] in ('park', 'grass', 'garden', 'playground', 'village_green', 'flowerbed', 'dog_park', 'pitch') and len(a['points']) > 3]
small_green = unary_union([g for g in greens if g.area < 1500])
walk = unary_union([walk] + plazas).difference(asphalt).difference(islandU).difference(solid)
walk = walk.difference(small_green.intersection(square)).difference(MOUTH).simplify(.08)
walk = MultiPolygon([p for p in polys(walk) if p.area > 2])
lawn = unary_union(greens).difference(asphalt).difference(walk).difference(solid).difference(islandU).simplify(.15)
fields = unary_union([Polygon(a['points']).buffer(0) for a in city['areas'] if a['kind'] in ('farmland', 'orchard', 'meadow', 'construction') and len(a['points']) > 3]).difference(asphalt).difference(walk).simplify(.3)

# ---------------------------------------------------------------- points
pt = collections.defaultdict(list)
for e in pois:
    if e['type'] != 'node' or 'tags' not in e: continue
    t = e['tags']; x, z = proj(e['lat'], e['lon'])
    if t.get('natural') == 'tree': pt['tree'].append((x, z, t))
    if t.get('highway') in ('crossing', 'traffic_signals', 'bus_stop'): pt[t['highway']].append((x, z, t))
    if t.get('power') in ('tower', 'portal'): pt['tower'].append((x, z, t))
    if t.get('amenity') == 'bench': pt['bench'].append((x, z, t))
    if t.get('name') and (t.get('shop') or t.get('amenity') in ('cafe', 'restaurant', 'fast_food', 'bank', 'pharmacy', 'ice_cream', 'clinic')):
        pt['shop'].append((x, z, t))

# Zebras on the arms of Kikar Narkis, placed from street photographs.
pt['crossing'] += [(-728.4, 369.1, {}), (-704.6, 357.8, {}), (-691.0, 377.0, {}), (-714.6, 396.8, {})]

rt = STRtree([r['line'] for r in roads])
def nearest_road(p, ok, dmax):
    best = None
    for i in rt.query(p.buffer(dmax)):
        r = roads[i]
        if ok(r):
            d = r['line'].distance(p)
            if d <= dmax and (best is None or d < best[0]): best = (d, r)
    return best

# ---------------------------------------------------------------- buildings
shops = collections.defaultdict(list)
for x, z, t in pt['shop']:
    p = Point(x, z); best = None
    for i in btree.query(p.buffer(16)):
        d = bld[i][1].distance(p)
        if d <= 16 and (best is None or d < best[0]): best = (d, i)
    if best: shops[best[1]].append((x, z, t))
ahuza = unary_union([r['line'] for r in roads if r['en'] == 'Ahuza'])
VILLA, FLATS, STONE, MIXED, OFFICE, PUBLIC, SHED, CANOPY = range(8)
def classify(i, b, q):
    k, h, a = b['kind'], b['height'], q.area
    if k == 'roof': return CANOPY
    if k in ('greenhouse', 'shed', 'industrial', 'warehouse', 'bunker'): return SHED
    if k in ('school', 'kindergarten', 'hospital', 'public', 'civic', 'synagogue', 'amenity', 'train_station'): return PUBLIC
    if k == 'office': return OFFICE
    if shops[i] or k in ('retail', 'commercial') or (ahuza.distance(q) < 24 and a > 180): return MIXED
    if a < 45: return SHED
    if k in ('house', 'detached', 'semidetached_house') or (k == 'yes' and a < 260 and h < 13): return VILLA
    if k == 'yes' and a > 2200: return PUBLIC
    return STONE if h > 16 or (b['id'].__hash__() % 5 == 0) else FLATS

chunks = collections.defaultdict(lambda: collections.defaultdict(list))
def key(x, z): return f'{math.floor(x / CH)},{math.floor(z / CH)}'
(BX0, BZ0), (BX1, BZ1) = city['meta']['bounds']
def inside(k):
    i, j = map(int, k.split(','))
    return BX0 - CH < i * CH < BX1 and BZ0 - CH < j * CH < BZ1
def cells(g):
    x0, z0, x1, z1 = g.bounds
    for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
        for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1): yield i, j

# Buildings the point clouds or the aerial photo got wrong, put right by looking at street photos: type, height, tiles (2: hipped, not gabled), wall colour.
EYE = {1326288971: (VILLA, 6.6, 0, [96, 91, 80]),      # Bilu, south side: two cream storeys, not eight
       391087066: (VILLA, 6.3, 1, [93, 86, 70]),       # facing the end of Bilu: two storeys under tiles, not seven
       391535618: (VILLA, 6.3, 1, [93, 88, 74]),       # Herzl, behind the white garage door
       391086965: (FLATS, 11.6, 0, [94, 86, 70]),      # Bilu by Herzl: older flats on pillars, behind a hedge
       391538932: (VILLA, 3.3, 2, [97, 95, 90]), 391539105: (VILLA, 3.3, 2, [84, 80, 70]),      # Herzl 55 and the old house beside it: one storey
       391539007: (VILLA, 6.4, 0, [96, 88, 72]),       # Herzl 66
       # the walks between Moshe Dayan, Herzl and Har Sinai
       391087173: (FLATS, 9.2, 0, [96, 94, 88]), 391538957: (FLATS, 12.4, 0, [96, 96, 95]), 391539215: (VILLA, 6.8, 0, [93, 82, 58]),      # Bilu: white houses, and the yellow terrace the map had at seven storeys
       391086905: (FLATS, 9.9, 0, [96, 95, 92]), 391087156: (VILLA, 3.8, 2, [90, 86, 78]), 391086995: (FLATS, 10.2, 0, [92, 84, 66]),      # Herzl near Ahuza: old flats on pillars; a cottage; three storeys, not eight
       391086962: (FLATS, 10, 0, [95, 93, 88]), 391087094: (VILLA, 3.4, 2, [88, 84, 74]), 391086955: (VILLA, 3.4, 2, [80, 77, 68]),       # Herzl above Bilu: the old one-storey houses
       391086892: (PUBLIC, 10.4, 0, None), 890935667: (VILLA, 3.6, 2, [97, 97, 95])}       # the school on Moshe Dayan; the white cottage on Ahuza
stats = collections.Counter(); measured = 0
for i, (b, q) in enumerate(bld):
    if b['id'] in HAND_BUILT or (q.area < 45 and HAND.contains(q.centroid)) or (b['tags'].get('name:en') == 'Yad Labanim'): continue   # modelled by hand
    if b['id'] == 391086965: q = translate(q, .7, -2.6)       # the map has it standing on Bilu's pavement
    t = classify(i, b, q); h = b['height']; a = q.area
    if b['heightSource'] == 'estimated':                     # nobody has mapped these heights: guess from use and size
        s = (hash((round(q.centroid.x), round(q.centroid.y))) % 1000) / 1000
        if t == VILLA: h = 6.4 if a > 90 else 3.4
        elif t == FLATS: h = (3 + int(s * 2.4)) * 3.1 + .4
        elif t == STONE: h = (6 + int(s * 3)) * 3.1 + .4
        elif t == MIXED: h = (2 + int(s * 3)) * 3.2 + 1.2 if a > 260 else 6.6
        elif t == OFFICE: h = (4 + int(s * 4)) * 3.6
        elif t == PUBLIC: h = 7.2
        elif t == SHED: h = 3 if a < 80 else 5.5
        else: h = 3.6
    if b['id'] in (904704623, 1414748153): h = 17.6            # the Ben Gurion corner, counted from photographs
    c = q.centroid; ext = q.exterior.coords[:-1]
    m = SEEN['b'].get(b['id'].__str__()) or {}; tile = m.get('tile', 0) >= .3 and t in (VILLA, FLATS, STONE, PUBLIC, SHED) and a > 40
    if tile and t != PUBLIC: t = VILLA if a <= 330 else FLATS
    if b['heightSource'] == 'estimated' and b['id'] not in (904704623, 1414748153):
        if tile: h = 6.3 if a <= 330 else 9.7
        if m.get('h') and t not in (SHED, CANOPY): 
            # Clouds catch parapets, roof rooms and the odd treetop, so they read high: about 3 m above mapped heights.
            lo, hi = (5.4, 7.4) if t == VILLA and tile else (3.2, 9.6) if t == VILLA else (6.2, 13) if tile else (3.6, 42); h = min(hi, max(lo, m['h'] - 2.4)); measured += 1
    if b['id'] in EYE: t, h, tile, m['wall'] = EYE[b['id']]; m.setdefault('rgb', [190])
    d = dict(t=t, h=round(h * 10), p=pack(q))
    if tile == 2: d['hp'] = 1
    if tile: d['r'] = 1; d['rc'] = max(78, min(112, round(m['rgb'][0] / 1.9)))
    if m.get('wall') and t in (VILLA, FLATS, STONE): d['wc'] = m['wall']
    if b['minHeight']: d['m'] = round(b['minHeight'] * 10)
    # the pair Moshe Dayan 20 and 18, which the map calls just 18: its numbers are at the gates (lane.ts)
    num = None if b['id'] == 391087062 else b['tags'].get('addr:housenumber') or (b['addresses'][0]['number'] if b.get('addresses') else None)
    if num: d['n'] = num
    if b['id'] == 391087062 or (t == VILLA and HAND.buffer(7).contains(c) and c.y < 362): d.update(wc=[84, 74, 56], fa=1, h=62)   # the six cream houses round the lane, brown eaves
    if d.get('fa') and LANE_PAIR(c): d['wc'] = LANE_PAIR(c)
    if b['name'] and t in (PUBLIC, MIXED, OFFICE): d['nm'] = b['tags'].get('name:he') or b['name']
    if shops[i]:
        d['s'] = [[round(x * 10), round(z * 10), t2['name'], t2.get('shop') or t2['amenity']] for x, z, t2 in shops[i]]
    if b['id'] in (904704623, 1414748153, 390188630, 390188702, 129025314): d['id'] = b['id']
    chunks[key(c.x, c.y)]['b'].append(d); stats[t] += 1

# ---------------------------------------------------------------- surfaces, cut into chunks
def cut(g, name, mn=.4):
    ps = polys(g); tree = STRtree(ps)
    x0, z0, x1, z1 = g.bounds
    for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
        for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
            bx = box(i * CH, j * CH, (i + 1) * CH, (j + 1) * CH)
            for n in tree.query(bx):
                for q in polys(ps[n].intersection(bx)):
                    if q.area > mn: chunks[f'{i},{j}'][name].append(pack(q))
cut(asphalt, 'a')
# Lanes between the houses are paved in red brick.
homesU = unary_union([q for i, (b, q) in enumerate(bld) if classify(i, b, q) == VILLA]).buffer(14)
lanes = unary_union([g for g, r in zip(service, [r for r in roads if r['k'] == 'service']) if homesU.contains(g.centroid) and g.area < 900]).difference(main).difference(unary_union(parking)).difference(solid)
cut(lanes, 'l', 3)

# The square is dark grey sett with two pale fields let into it.
pale = unary_union([Polygon([(39, 291), (67, 299), (61, 320), (33, 312)]), Polygon([(80, 290), (103, 296), (98, 318), (74, 312)])])
darkpave = walk.intersection(square.buffer(-1)).difference(pale).difference(unary_union([r['line'] for r in roads if r['k'] != 'service']).buffer(8.2))
walk = walk.difference(darkpave)
cut(walk, 'w'); cut(darkpave, 'd'); cut(lawn, 'g', 4); cut(fields, 'f', 20)

# Medians: long thin islands get a hedge line and palms; round ones are roundabouts.
for h in islands:
    c = h.representative_point(); r = 4 * math.pi * h.area / h.length ** 2
    kind = 2 if r > .72 and h.area > 20 else 1 if h.area > 40 else 0
    chunks[key(c.x, c.y)]['i'].append([kind, pack(h)])

# ---------------------------------------------------------------- kerbs, with the paint Israeli kerbs carry
junction = [Point(p) for p, n in collections.Counter(tuple(c) for r in roads if r['k'] != 'service' for c in (r['line'].coords[0], r['line'].coords[-1])).items() if n > 1]
jt = STRtree(junction); stops = [Point(x, z) for x, z, _ in pt['bus_stop']]; st = STRtree(stops)
cross = [Point(x, z) for x, z, _ in pt['crossing']]; ct = STRtree(cross)
mt = STRtree(islands)
paid = unary_union([r['line'] for r in roads if r['en'] in ('Borochov', 'Eliezer Yaffe', 'Ostrovsky', 'HaSharon', 'Opsterland')]).buffer(9)
paidP = prep(paid); mainP = prep(main.buffer(.5))
def near(tree, p, d): return len(tree.query(p, predicate='dwithin', distance=d)) > 0
nk = 0
for p in polys(asphalt):
    p = orient(p)      # the road is always on the left of the kerb line
    for ring in [p.exterior, *p.interiors]:
        line = LineString(ring.coords)
        if line.length < 4: continue
        n = max(1, round(line.length / 6)); step = line.length / n
        runs, cur, last = [], [line.interpolate(0).coords[0]], None
        # Walk the kerb in ~6 m steps, classify each, keep the original corners.
        ds = sorted({round(line.project(Point(c)), 3) for c in line.coords[:-1]} | {round(i * step, 3) for i in range(n + 1)})
        def paint(d):
            q = line.interpolate(d)
            if len(mt.query(q, predicate='dwithin', distance=.6)): return 1            # black and white
            if not mainP.contains(q): return 0
            if near(st, q, 13): return 3                                                  # red and yellow: bus stop
            if near(jt, q, 13) or near(ct, q, 7): return 2                                # red and white: no stopping
            return 4 if paidP.contains(q) else 0                                          # blue and white: paid parking
        for a, bb in zip(ds, ds[1:]):
            if bb - a < .02: continue
            c = paint((a + bb) / 2); m = line.interpolate((a + bb) / 2); k = key(m.x, m.y)
            if last is not None and (c, k) != last: runs.append((last, cur)); cur = [cur[-1]]
            last = (c, k); cur.append(line.interpolate(bb).coords[0])
        runs.append((last, cur))
        for (c, k), pts in runs:
            if len(pts) > 1:
                for part in lines(LineString(pts).simplify(.04).difference(MOUTH)): chunks[k]['k'].append([c, flat(part.coords)]); nk += 1

# ---------------------------------------------------------------- plot edges: where garden walls and hedges stand
edge = unary_union([walk, asphalt]).boundary
front = prep(solid.buffer(3.2)); aP = prep(asphalt.buffer(.7)); pub = prep(unary_union([lawn, fields, islandU, square] + parking).buffer(1.5))
comm = prep(unary_union([q for i, (b, q) in enumerate(bld) if classify(i, b, q) in (MIXED, OFFICE, SHED)]).buffer(16))
homes = prep(unary_union([q for i, (b, q) in enumerate(bld) if classify(i, b, q) in (VILLA, FLATS, STONE)]).buffer(16))
for l in lines(linemerge(edge) if edge.geom_type == 'MultiLineString' else edge):
    n = int(l.length // 5); run = []; kk = None
    for i in range(n + 1):
        q = l.interpolate(i * 5); ok = homes.contains(q) and not (front.contains(q) or aP.contains(q) or pub.contains(q) or comm.contains(q))
        k = key(q.x, q.y)
        if ok and (kk == k or not run): run.append(q.coords[0]); kk = k
        else:
            if len(run) > 1: chunks[kk]['e'].append(flat(LineString(run).simplify(.15).coords))
            run = [q.coords[0]] if ok else []; kk = k
    if len(run) > 1: chunks[kk]['e'].append(flat(LineString(run).simplify(.15).coords))

# ---------------------------------------------------------------- centrelines for paint, traffic, planting, names
for r in roads:
    if r['k'] == 'service': continue
    l = r['line'].simplify(.1)
    for i, j in cells(l):
        for s in lines(l.intersection(box(i * CH, j * CH, (i + 1) * CH, (j + 1) * CH))):
            if s.length > 3:
                cls = 3 if r['base'] in FAST else 2 if r['base'] in ('primary', 'secondary') else 1 if r['base'] == 'tertiary' else 0
                chunks[f'{i},{j}']['r'].append([cls, int(r['one']), round(r['w'] * 10), flat(s.coords), r['he'], r['en']])
# Trees seen from above. A trunk that would stand in the road belongs to the kerb beside it.
known = STRtree([Point(x, z) for x, z, _ in pt['tree']]); solidP = prep(solid.buffer(.5)); noTree = prep(unary_union([islandU.buffer(.5), LineString([(0, 0), (.1, 0)])] + [r['line'].buffer(9) for r in roads if r['base'] in FAST]))
segs = [LineString(q) for g in polys(asphalt) for ring in [g.exterior, *g.interiors] for q in zip(ring.coords, ring.coords[1:])]
segT = STRtree(segs); inA = prep(asphalt); nt = 0
for x, z, r, lum in SEEN['t']:
    p = Point(x, z)
    if len(known.query(p, predicate='dwithin', distance=3.5)) or noTree.contains(p) or HAND.contains(p): continue
    e0 = segs[segT.nearest(p)]; dist = e0.distance(p); in_ = inA.contains(p); street = 0
    if in_ and dist > 5: continue
    if in_ or dist < 4:
        mr = nearest_road(p, lambda r: r['k'] != 'service', 14); street = 1 if mr and mr[0] - mr[1]['w'] / 2 < 4 else 0
        if in_ or dist < .9:
            q = e0.interpolate(e0.project(p)); L = math.hypot(q.x - x, q.y - z) or 1; s_ = 1 if in_ else -1
            p = Point(q.x + (q.x - x) / L * .95 * s_, q.y + (q.y - z) / L * .95 * s_)
            if inA.contains(p) or noTree.contains(p): continue
    if solidP.contains(p) or not inside(key(p.x, p.y)): continue
    chunks[key(p.x, p.y)]['v'].append([round(p.x * 10), round(p.y * 10), round(r * 10), street]); nt += 1
for name in ('tree', 'bench', 'tower'):
    for x, z, t in pt[name]: chunks[key(x, z)][name].append([round(x * 10), round(z * 10)])
for name in ('crossing', 'traffic_signals', 'bus_stop'):
    for x, z, t in pt[name]:
        hit = nearest_road(Point(x, z), lambda r: r['k'] != 'service' and r['base'] not in FAST, 9 if name != 'bus_stop' else 16)
        if not hit: continue
        r = hit[1]; d = r['line'].project(Point(x, z)); a, b = r['line'].interpolate(max(0, d - 1.5)), r['line'].interpolate(min(r['line'].length, d + 1.5))
        ang = math.atan2(b.y - a.y, b.x - a.x)
        rec = [round(x * 10), round(z * 10), round(ang * 1000), round(r['w'] * 10), int(r['one'])]
        if name == 'bus_stop': rec.append(t.get('name', ''))
        chunks[key(x, z)][name].append(rec)

# Streets a bus runs down have a centre line, whatever their class.
busy = BUS
# Lane lines stop short of junctions and crossings.
clear = unary_union([p.buffer(9) for p in junction] + [p.buffer(4) for p in cross])
for r in roads:
    if not (r['base'] in MAIN or (r['base'] in ('residential', 'unclassified') and not r['one'] and r['w'] > 7.5 and r['en'] in busy)) or r['k'].endswith('_link'): continue
    for l in lines(r['line'].simplify(.1).difference(clear)):
        if l.length < 6: continue
        for i, j in cells(l):
            for s in lines(l.intersection(box(i * CH, j * CH, (i + 1) * CH, (j + 1) * CH))):
                if s.length > 2: chunks[f'{i},{j}']['m'].append([int(r['one'] or r['base'] not in ('primary', 'secondary')), flat(s.coords)])

# Whole streets, for the map, the search box, traffic and the name in the corner.
streets = [[2 if r['base'] in ('primary', 'secondary') else 1 if r['base'] == 'tertiary' else 0, int(r['one']), round(r['w'] * 10), r['he'], r['en'], flat(r['line'].simplify(.4).coords)]
           for r in roads if r['k'] != 'service' and r['base'] not in FAST]
data = dict(origin=[LAT0, LON0], chunk=CH, stamp=city['meta']['sourceTimestamp'][:10], streets=streets, chunks={k: dict(v) for k, v in chunks.items() if inside(k)})
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
print('measured heights', measured, 'trees', nt); print('buildings', dict(stats), 'islands', len(islands), 'kerb runs', nk, 'shops', sum(len(v) for v in shops.values()), 'chunks', len(chunks), f'{out.stat().st_size / 1e6:.2f} MB')
