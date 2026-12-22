"""Build public/megamap/megamap.json from the original MegaMap CSVs.

Usage: python3 scripts/megamap/build_data.py <dir with the MegaMap repo's CSV/JSON files>

Sources: github.com/matthewjmiller07/MegaMap
  processed_biblical_places_sorted.csv  biblical places (OpenBible.info geocoding) + US towns named for them
  cities_with_both_coords.csv           US towns named after UK towns, with both coordinates
  books_parshas.json                    Tanakh chapter lengths + parsha ranges
"""
import csv, json, re, sys, os

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'megamap', 'megamap.json')

STATES = {'Alabama':'AL','Alaska':'AK','Arizona':'AZ','Arkansas':'AR','California':'CA','Colorado':'CO','Connecticut':'CT','Delaware':'DE','District of Columbia':'DC','Florida':'FL','Georgia':'GA','Hawaii':'HI','Idaho':'ID','Illinois':'IL','Indiana':'IN','Iowa':'IA','Kansas':'KS','Kentucky':'KY','Louisiana':'LA','Maine':'ME','Maryland':'MD','Massachusetts':'MA','Michigan':'MI','Minnesota':'MN','Mississippi':'MS','Missouri':'MO','Montana':'MT','Nebraska':'NE','Nevada':'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND','Ohio':'OH','Oklahoma':'OK','Oregon':'OR','Pennsylvania':'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD','Tennessee':'TN','Texas':'TX','Utah':'UT','Vermont':'VT','Virginia':'VA','Washington':'WA','West Virginia':'WV','Wisconsin':'WI','Wyoming':'WY'}

NT = {'Matt':'Matthew','Mark':'Mark','Luke':'Luke','John':'John','Acts':'Acts','Rom':'Romans','1Cor':'1 Corinthians','2Cor':'2 Corinthians','Gal':'Galatians','Eph':'Ephesians','Phil':'Philippians','Col':'Colossians','1Thess':'1 Thessalonians','2Thess':'2 Thessalonians','1Tim':'1 Timothy','2Tim':'2 Timothy','Titus':'Titus','Phlm':'Philemon','Heb':'Hebrews','Jas':'James','1Pet':'1 Peter','2Pet':'2 Peter','1John':'1 John','2John':'2 John','3John':'3 John','Jude':'Jude','Rev':'Revelation'}
TANAKH_FIX = {'I Samuel':'1 Samuel','II Samuel':'2 Samuel','I Kings':'1 Kings','II Kings':'2 Kings','I Chronicles':'1 Chronicles','II Chronicles':'2 Chronicles','JoNahum':'Jonah','Eccl':'Ecclesiastes'}

def r5(x): return round(float(x), 4)

def clean_town(n):
    """'Town of Bethlehem' -> 'Bethlehem'; 'St. Albans (city)' -> 'St. Albans'."""
    n = re.sub(r'^(Town|City|Village|Borough) of ', '', n.strip())
    return re.sub(r'\s*\((city|town|village)\)$', '', n).strip()

def words(s):
    return re.sub(r"[^a-z0-9 ]", " ", re.sub(r"[’'ʼ]", "", s.lower())).split()

def named_for(town, place):
    """The original pipeline matched substrings (Lod -> Lodi, Hali -> Halifax). Keep a town only
    if the place name appears in it as whole words: Mount Gilead, New Canaan, Bethany Beach."""
    t, p = words(town), words(place)
    return any(t[i:i + len(p)] == p for i in range(len(t) - len(p) + 1))

# Biblical names that only coincide with Native or unrelated names (Hali Murk, Neah Bay, Angle Inlet).
NOT_BIBLICAL = {'Hali', 'Neah', 'Angle'}

STREETY = re.compile(r'\b(Court|Drive|Avenue|Road|Way|Street|Lane)$|^New York City$|^Whitmore Village$')

def parse_ref(ref):
    ref = ref.strip()
    if not ref: return None
    m = re.match(r'^([1-3]?[A-Za-z]+):(\d+):(\d+)$', ref)      # NT style Acts:10:39
    if m:
        b, c, v = m.groups()
        if b in TANAKH_FIX: return [TANAKH_FIX[b], int(c), int(v), 0]
        return [NT.get(b, b), int(c), int(v), 1]
    m = re.match(r'^(.+?)\s+(\d+):(\d+)$', ref)
    if m:
        b, c, v = m.groups()
        return [TANAKH_FIX.get(b, b), int(c), int(v), 0]
    return None

books_parshas = json.load(open(os.path.join(src, 'books_parshas.json')))
TANAKH = list(books_parshas['books'].keys())
TANAKH_N = [TANAKH_FIX.get(b, b) for b in TANAKH]
order = {b: i for i, b in enumerate(TANAKH_N)}
nt_order = {b: 100 + i for i, b in enumerate(NT.values())}

places = []
for row in csv.DictReader(open(os.path.join(src, 'processed_biblical_places_sorted.csv'))):
    coords = []
    for pair in row['Coordinates'].split():
        lon, lat = pair.split(',')
        coords.append([r5(lat), r5(lon)])
    refs = set()
    for col in ('Sorted Biblical References', 'Biblical References'):
        for r in row[col].split(','):
            p = parse_ref(r)
            if p: refs.add(tuple(p))
    refs = sorted(refs, key=lambda r: (order.get(r[0], nt_order.get(r[0], 999)), r[1], r[2]))
    towns = []
    seen = set()
    for t in row['US Matching Cities'].split(';'):
        m = re.match(r'^\s*(.+?) \(([^)]+)\) - (\w+): ([-\d.]+),([-\d.]+)', t)
        if not m: continue
        n, st, ty, lat, lng = m.groups()
        n = clean_town(n)
        if st not in STATES or not named_for(n, row['Place Name']): continue
        key = (n, st, r5(lat), r5(lng))
        if key in seen: continue
        seen.add(key)
        towns.append({'n': n, 's': STATES[st], 't': ty, 'p': [r5(lat), r5(lng)]})
    if not towns or not coords or row['Place Name'].strip() in NOT_BIBLICAL: continue
    t = row['Testament'] or ''
    tcode = 'B' if t.startswith('Both') else 'O' if t.startswith('Old') else 'N' if t.startswith('New') else ('B' if any(r[3] for r in refs) and any(not r[3] for r in refs) else 'N' if refs and refs[0][3] else 'O')
    places.append({
        'name': row['Place Name'].strip(),
        'alt': re.sub(r'\s+\d+\b', '', row['Folder Name']).strip(),
        'c': coords,
        'tm': tcode,
        'refs': [list(r[:3]) for r in refs],
        'us': towns,
    })

# merge places with the same name (e.g. two "Ai"s): keep separate but disambiguate
pairs = {}
for row in csv.DictReader(open(os.path.join(src, 'cities_with_both_coords.csv'))):
    name = clean_town(row['City'])
    if STREETY.search(name): continue
    g = pairs.setdefault(name, {'name': name, 'us': [], 'uk': []})
    p = [r5(row['latitude']), r5(row['longitude'])]
    if row['Country'] == 'US':
        st = STATES.get(row['State'].strip())
        if not st: continue
        if not any(x['p'] == p for x in g['us']): g['us'].append({'n': name, 's': st, 'p': p})
    else:
        if p not in g['uk']: g['uk'].append(p)
uk = [g for g in pairs.values() if g['us'] and g['uk']]

parshas = {}
for k, v in books_parshas['parshaData'].items():
    m = re.match(r'^(.+?) (\d+):(\d+)-(\d+):(\d+)$', v['Whole Parsha'])
    if m:
        b, c1, v1, c2, v2 = m.groups()
        parshas[k] = [TANAKH_FIX.get(b, b), int(c1), int(v1), int(c2), int(v2)]

data = {
    'source': 'Biblical places: OpenBible.info Bible Geocoding (CC BY). US towns: OpenStreetMap. Original app: github.com/matthewjmiller07/MegaMap',
    'books': {TANAKH_FIX.get(b, b): len(d['chapters']) for b, d in books_parshas['books'].items()},
    'parshas': parshas,
    'bible': places,
    'uk': uk,
}
json.dump(data, open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
print(out, os.path.getsize(out), 'bytes;', len(places), 'biblical places,', sum(len(p['us']) for p in places), 'US towns;', len(uk), 'UK names,', sum(len(g['us']) for g in uk), 'US towns')
