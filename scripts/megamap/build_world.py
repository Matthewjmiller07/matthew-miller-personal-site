"""Build public/megamap/world.json: MegaMap's borrowed place names, worldwide.

Usage:
  npm i all-the-cities@3.1.0   (in a scratch dir), then export it:
  node -e "const c=require('all-the-cities');require('fs').writeFileSync('cities.json',JSON.stringify(c.map(x=>[x.name,x.altName||'',x.country,x.adminCode,x.population,+x.loc.coordinates[1].toFixed(4),+x.loc.coordinates[0].toFixed(4),x.featureCode])))"
  pip install pycountry-convert
  python3 scripts/megamap/build_world.py <path to cities.json>

Inputs
  public/megamap/megamap.json   the curated US data (build_data.py): biblical places with their
                                verses and US namesakes, and US towns named after British towns
  cities.json                   GeoNames cities1000 (every town of 1,000+ people), via all-the-cities

Two families of names come out:
  bible  the curated biblical places, now with namesakes anywhere in the Christian-naming world,
         including the local spellings (Belém and Belén are Bethlehem, Nazaré is Nazareth)
  old    "Old World" names: towns in the Americas, Oceania, southern Africa and the Philippines
         that share a name with a European town (Valencia, Venezuela; Rotterdam, New York;
         New Hamburg, Ontario). The curated British pairs are kept and marked as verified (v=1);
         computed matches only claim a shared name, which the page says plainly.
"""
import json, math, os, re, sys, unicodedata
import pycountry_convert as pcc

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
CURATED = os.path.join(ROOT, 'public', 'megamap', 'megamap.json')
OUT = os.path.join(ROOT, 'public', 'megamap', 'world.json')

def norm(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r"['’ʼ`]", '', s)
    return re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9]+', ' ', s)).strip()

def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(min(1, h)))

def continent(cc):
    if cc == 'XK': return 'EU'
    try: return pcc.country_alpha2_to_continent_code(cc)
    except Exception: return None

# ── world towns ──────────────────────────────────────────────
rows = json.load(open(sys.argv[1]))
towns = []
for name, alt, cc, admin, pop, lat, lng, fcode in rows:
    if not cc or fcode in ('PPLX', 'PPLH', 'PPLQ', 'PPLW'): continue   # sections, historical, abandoned
    towns.append({'n': name, 'k': norm(name), 'cc': cc, 'a': admin or '', 'pop': pop or 0, 'p': [lat, lng], 'ct': continent(cc)})
print(len(towns), 'world towns')

C = json.load(open(CURATED))

# ── 1. biblical names, worldwide ────────────────────────────
# Local spellings of the best-known names. Only used for names already in the curated list.
VARIANTS = {
    'Bethlehem': ['Belem', 'Belen', 'Betlehem', 'Betlemme', 'Bethleem', 'Betleem', 'Betlem'],
    'Nazareth': ['Nazare', 'Nazaret'],
    'Jerusalem': ['Jerusalen', 'Gerusalemme', 'Jerozolima'],
    'Jericho': ['Jerico'],
    'Galilee': ['Galilea', 'Galileia'],
    'Lebanon': ['Libano'],
    'Canaan': ['Canaa'],
    'Bethany': ['Betania', 'Bethanie'],
    'Emmaus': ['Emaus'],
    'Babylon': ['Babilonia'],
    'Nineveh': ['Ninive'],
    'Damascus': ['Damasco'],
    'Antioch': ['Antioquia'],
    'Ephesus': ['Efeso'],
    'Smyrna': ['Esmirna'],
    'Carmel': ['Carmelo'],
    'Bethel': ['Betel'],
    'Cana': ['Cana'],
    'Samaria': ['Samaria'],
    'Hebron': ['Hebron'],
    'Goshen': ['Gosen'],
    'Shiloh': ['Silo'],
    'Tabor': ['Tabor'],
    'Zarephath': ['Sarepta'],
    'Bethsaida': ['Betsaida'],
    'Capernaum': ['Cafarnaum', 'Capharnaum'],
    'Jordan': ['Jordao'],
}
# Classical and national names: towns called Rome or Athens are named for the classical city, not
# for the Bible, so they stay US-only (as curated) and are not matched worldwide.
CLASSICAL = {'rome', 'athens', 'alexandria', 'syracuse', 'macedonia', 'greece', 'italy', 'spain', 'cyprus', 'crete',
             'malta', 'media', 'arabia', 'ethiopia', 'egypt', 'persia', 'india', 'troas', 'troy', 'corinth', 'sparta',
             'tarsus', 'assyria', 'libya', 'sardis', 'thessalonica', 'rhodes', 'patmos', 'philippi', 'cush', 'asia',
             'samos', 'mesopotamia',
             # generic words in the place list, and names that only coincide abroad (Tema, Ghana; Myra, Norway)
             'north', 'south', 'east', 'west', 'river', 'tema', 'myra'}
DECOR_PRE = r'(?:new|mount|mt|port|fort|east|west|north|south|little|lake|glen|old|upper|lower|nueva|nuevo|nova|novo|nouvelle|neu|neue)'
DECOR_SUF = r'(?:city|springs|heights|beach|falls|hills|park|junction|center|centre|village|valley|station|grove|mills|plains|ridge|hill|creek|lake)'
# Where people named towns after the Bible: the Americas, Europe, Oceania, Africa south of the
# Sahara and the Philippines. Elsewhere a Salem or an Eden is almost always a coincidence.
NORTH_AFRICA = {'EG', 'LY', 'TN', 'DZ', 'MA', 'SD', 'EH', 'MR'}
def bible_ok_country(cc, ct):
    if cc == 'PH': return True
    if ct in ('NA', 'SA', 'EU', 'OC'): return True
    return ct == 'AF' and cc not in NORTH_AFRICA

by_key = {}
for t in towns: by_key.setdefault(t['k'], []).append(t)

def same_town(a, b):  # curated US town vs GeoNames town
    return norm(a['n']) == norm(b['n']) and km(a['p'], b['p']) < 12

bible = []
for p in C['bible']:
    name = p['name']
    origins = p['c']
    us = [{'n': t['n'], 'cc': 'US', 'a': t['s'], 'p': t['p'], 't': t.get('t', ''), 'v': 1} for t in p['us']]
    out_towns = list(us)
    k = norm(name)
    if k not in CLASSICAL and len(k) >= 4:
        forms = {k} | {norm(v) for v in VARIANTS.get(name, [])}
        pat = re.compile(r'^(?:%s )?(?:%s)(?: %s)?$' % (DECOR_PRE, '|'.join(map(re.escape, sorted(forms))), DECOR_SUF))
        cands = [t for f in forms for t in by_key.get(f, [])]
        # decorated forms: scan the keys that contain any form as a whole word
        for f in forms:
            for key, ts in by_key.items():
                if key != f and f in key and pat.match(key): cands += ts
        seen = set()
        for t in cands:
            if id(t) in seen: continue
            seen.add(id(t))
            if not bible_ok_country(t['cc'], t['ct']): continue
            if min(km(o, t['p']) for o in origins) < 400: continue      # the place itself, or its modern town
            if t['cc'] == 'US':
                if any(same_town(u, t) for u in us): continue
                if not any(norm(u['n']) == t['k'] for u in us) and t['pop'] < 1000: continue
            out_towns.append({'n': t['n'], 'cc': t['cc'], 'a': t['a'] if t['cc'] == 'US' else '', 'p': t['p'], 'pop': t['pop']})
    for u in out_towns[:len(us)]:   # add populations to curated US towns where GeoNames has them
        m = next((t for t in by_key.get(norm(u['n']), []) if t['cc'] == 'US' and km(t['p'], u['p']) < 12), None)
        if m: u['pop'] = m['pop']
    bible.append({**{k2: p[k2] for k2 in ('name', 'alt', 'c', 'tm', 'refs')}, 'towns': out_towns})

bible_keys = {}
for b in bible:
    for t in b['towns']:
        bible_keys.setdefault(norm(t['n']), set()).add(t['cc'])

# ── 2. Old World names ──────────────────────────────────────
DEST_CT = ('NA', 'SA', 'OC')
DEST_EXTRA = {'ZA', 'NA', 'PH', 'ZW', 'KE'}
def is_dest(t): return t['ct'] in DEST_CT or t['cc'] in DEST_EXTRA
def is_origin(t): return t['ct'] == 'EU' and t['cc'] not in ('GL',)

SAINT = re.compile(r'^(san|santa|santo|sao|saint|sainte|st|ste|sankt|sant|santiago|santissima|nossa senhora|nuestra senora)\b')
ARTICLE = re.compile(r'^(la|el|los|las|le|les|lo|o|a|os|as|il|de|del|der|die|das)\b')
# Names shared with a European town by coincidence or through a person: US Lincolns are for
# Abraham Lincoln, New Zealand's Nelson for the admiral, Victorias for the queen, Mount Vernons
# for Admiral Vernon. Biblical names (Olivet, Zion) belong to the other layer.
NOT_BORROWED = {norm(x) for x in '''
aguadulce, aguilar, alameda, alba, albertville, aldan, alfaro, algarrobo, amelia, ames, anna, arcos,
ares, augusta, aurora, austin, avellaneda, barra, batalha, bayside, beaumont, bella vista, belleville, bellevue,
belmont, benavides, bentley, bethesda, borger, brandon, bruno, buenavista, cabra, camargo, camas, campanario,
campo real, canaan, canals, carboneras, carmel, carmen, carrizal, castro, caxias, charlotte, cherryville, cifuentes,
clara, clare, cleveland, clinton, colon, concepcion, concordia, courtenay, covelo, currie, dallas, diamante,
dolores, dos hermanas, douglas, ebenezer, eden, elizabeth, esperanza, eugene, eureka, fairview, fatima, florida,
fortuna, franklin, frontera, funes, galvez, ganges, georgetown, gilead, gordon, goshen, grant, granville,
gray, greenville, greenwood, guadalupe, hamilton, hayes, herrera, highland, hinton, hope, houston, independence,
ingenio, isabela, jackson, jefferson, keith, la union, lagoa, lakeside, laval, libertad, liberty, lincoln,
lucas, lusk, lyman, macon, madison, marco, marcos, marin, marion, marks, martin, mercedes,
milagro, moncada, monroe, montgomery, monticello, mount pleasant, nancy, nelson, norton, oakland, oliva, oliveira,
olivet, orange, pantoja, paola, paradise, peralta, piedade, piedras blancas, pilar, port louis, porvenir, posadas,
prado, progreso, providence, puerto real, puerto rico, quesada, quiroga, raleigh, revere, ribeirao, richelieu, rio tinto,
riverside, rosa, rosario, rosenberg, salas, sale, salome, scott, selva, serra, shannon, sharon,
sherman, shiloh, sion, smithton, sofia, soledad, springfield, stanley, stewart, sutton, tomas, tona,
toro, trinidad, union, valley, vera, vernon, victoria, villa castelli, villahermosa, villanueva, villavieja, vincent,
virginia, wallace, warren, washington, wellington, west end, zion, zumarraga
'''.split(',')}
# Settlement links: where a town most plausibly took a European name from. Along a strong link a
# small origin town still counts (Medellin, Extremadura has 2,000 people); anywhere else only a
# real city does (Paris, Texas; Berlin, Wisconsin), because small European towns keep colliding with
# names that came from people or plain words (Augusta, Peralta, Belleville). Latin America and the
# Philippines only borrow from Romance Europe.
LATAM = set('MX GT BZ HN SV NI CR PA CU DO PR CO VE EC PE BO CL AR UY PY BR'.split())
ANGLO = set('US CA AU NZ ZA JM BS BB TT GY BZ AG DM GD KN LC VC BM KY TC VG AI MS NA ZW KE FK'.split())
LINKS = {
    'ES': LATAM | {'PH'}, 'PT': {'BR'},
    'GB': ANGLO, 'IE': ANGLO, 'IM': ANGLO,
    'FR': {'CA', 'HT', 'GP', 'MQ', 'GF'},
    'NL': {'ZA', 'SR', 'AW', 'CW', 'SX'},
    'DE': {'BR', 'CL', 'NA'},
    'IT': {'AR', 'UY', 'BR'},
}
def linked(o, t): return t['cc'] in LINKS.get(o['cc'], ())
ROMANCE = {'ES', 'PT', 'IT', 'FR'}
MIN_POP = 40000          # off a strong link the European town must be a real city
MIN_POP_LINKED = 2000
PREFIX = re.compile(r'^(new|nueva|nuevo|nova|novo|nouvelle|nouveau|neu|neue|nieuw|nieuwe|ny|nya) (.+)$')

origin_best = {}
for t in towns:
    if not is_origin(t) or SAINT.match(t['k']) or len(t['k']) < 4 or t['k'] in NOT_BORROWED: continue
    cur = origin_best.get(t['k'])
    if not cur or t['pop'] > cur['pop']: origin_best[t['k']] = t

old = {}
def group(o):
    g = old.get(o['k'])
    if not g:
        g = old[o['k']] = {'name': o['n'], 'origins': [{'n': o['n'], 'cc': o['cc'], 'p': o['p'], 'pop': o['pop']}], 'towns': []}
    return g

# curated: US towns named after British towns (verified)
for u in C['uk']:
    k = norm(u['name'])
    o = origin_best.get(k)
    if o and o['cc'] == 'GB': g = group(o)
    else:
        g = old.setdefault(k, {'name': u['name'], 'origins': [], 'towns': []})
        if not g['origins']:
            g['origins'] = [{'n': u['name'], 'cc': 'GB', 'p': c} for c in u['uk']]
    g['v'] = 1
    for t in u['us']:
        m = next((x for x in by_key.get(norm(t['n']), []) if x['cc'] == 'US' and km(x['p'], t['p']) < 12), None)
        g['towns'].append({'n': t['n'], 'cc': 'US', 'a': t['s'], 'p': t['p'], 'v': 1, **({'pop': m['pop']} if m else {})})

def origin_for(k, t):
    """Best European namesake for town t's name key k, or None."""
    o = origin_best.get(k)
    if not o or o['k'] in NOT_BORROWED: return None
    if (t['cc'] in LATAM or t['cc'] == 'PH') and o['cc'] not in ROMANCE: return None
    if ARTICLE.match(k): return None   # La Laguna, El Carmen: Spanish words, not borrowings
    if linked(o, t): return o if o['pop'] >= MIN_POP_LINKED else None
    return o if o['pop'] >= MIN_POP else None

for t in towns:
    if not is_dest(t) or SAINT.match(t['k']) or t['k'] in NOT_BORROWED or len(t['k']) < 4: continue
    if t['cc'] in bible_keys.get(t['k'], ()): continue       # Bethlehem, PA is biblical, not German
    o, pre = origin_for(t['k'], t), False
    if not o:
        m = PREFIX.match(t['k'])
        o = origin_for(m.group(2), {**t, 'cc': t['cc']}) if m else None
        if not o: continue
        pre = True
    g = group(o)
    if any(x['cc'] == t['cc'] and norm(x['n']) == t['k'] and km(x['p'], t['p']) < 12 for x in g['towns']): continue
    g['towns'].append({'n': t['n'], 'cc': t['cc'], 'a': t['a'] if t['cc'] == 'US' else '', 'p': t['p'], 'pop': t['pop'], **({'pre': 1} if pre else {})})

old = [g for g in old.values() if g['towns'] and g['origins']]

# ── countries used ───────────────────────────────────────────
used = set()
for b in bible: used |= {t['cc'] for t in b['towns']}
for g in old: used |= {t['cc'] for t in g['towns']} | {o['cc'] for o in g['origins']}
countries = {cc: continent(cc) or '' for cc in sorted(used)}

data = {
    'source': 'Biblical places: OpenBible.info Bible Geocoding (CC BY). Towns: GeoNames (CC BY) via all-the-cities, and OpenStreetMap. Original app: github.com/matthewjmiller07/MegaMap',
    'books': C['books'], 'parshas': C['parshas'], 'countries': countries,
    'bible': bible, 'old': old,
}
json.dump(data, open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False)
nb = sum(len(b['towns']) for b in bible); no = sum(len(g['towns']) for g in old)
print(f"{OUT}: {os.path.getsize(OUT):,} bytes")
print(f"bible: {len(bible)} names, {nb} towns ({sum(1 for b in bible for t in b['towns'] if t['cc'] != 'US')} outside the US)")
print(f"old world: {len(old)} names, {no} towns, {sum(1 for g in old if g.get('v'))} verified groups; {len(countries)} countries")
