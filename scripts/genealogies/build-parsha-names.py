"""Build the data for "Explore by parsha" on /genealogies: for each of the 54 weekly portions, every
name of a person or place in it, and every word in it that Israelis give as a baby name, with the
Israeli birth records for each.

Text: STEPBible TAHOT (Translators Amalgamated Hebrew OT, STEPBible.org, CC BY 4.0), which tags
every word of the Leningrad text with its lemma, Strong's sense and grammar, including whether it
is a proper noun of a person (Npm/Npf) or place (Npl). Verses use the Hebrew numbering.
Names: babynamesIL (Aviezer Lifshitz, CC0), Israel CBS release 391/2025, babies born 1949-2024.

    git clone --depth 1 https://github.com/aviezerl/babynamesIL /tmp/bn
    git clone --depth 1 --filter=blob:none --sparse https://github.com/STEPBible/STEPBible-Data /tmp/step
    (cd /tmp/step && git sparse-checkout set --no-cone 'Translators Amalgamated OT+NT/TAHOT Gen-Deu*')
    python3 scripts/genealogies/build-parsha-names.py /tmp/bn/data-raw /tmp/step

Run parsha-calendar.mjs first (it writes src/data/genealogies/parsha-calendar.json).
Writes public/data/genealogies/parshiot.json (fetched by the page when the parsha view opens).
"""
import csv, glob, json, os, re, sys, unicodedata
from collections import Counter, defaultdict

BN = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bn/data-raw'
STEP = sys.argv[2] if len(sys.argv) > 2 else '/tmp/step'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# id, English, Hebrew, book, first verse (Hebrew chapter:verse numbering).
PARSHIOT = [
    ('bereshit', 'Bereshit', 'בראשית', 'Genesis', 1, 1), ('noach', 'Noach', 'נח', 'Genesis', 6, 9),
    ('lech-lecha', 'Lech Lecha', 'לך לך', 'Genesis', 12, 1), ('vayera', 'Vayera', 'וירא', 'Genesis', 18, 1),
    ('chayei-sarah', 'Chayei Sarah', 'חיי שרה', 'Genesis', 23, 1), ('toldot', 'Toldot', 'תולדות', 'Genesis', 25, 19),
    ('vayetzei', 'Vayetzei', 'ויצא', 'Genesis', 28, 10), ('vayishlach', 'Vayishlach', 'וישלח', 'Genesis', 32, 4),
    ('vayeshev', 'Vayeshev', 'וישב', 'Genesis', 37, 1), ('miketz', 'Miketz', 'מקץ', 'Genesis', 41, 1),
    ('vayigash', 'Vayigash', 'ויגש', 'Genesis', 44, 18), ('vayechi', 'Vayechi', 'ויחי', 'Genesis', 47, 28),
    ('shemot', 'Shemot', 'שמות', 'Exodus', 1, 1), ('vaera', 'Va’era', 'וארא', 'Exodus', 6, 2),
    ('bo', 'Bo', 'בא', 'Exodus', 10, 1), ('beshalach', 'Beshalach', 'בשלח', 'Exodus', 13, 17),
    ('yitro', 'Yitro', 'יתרו', 'Exodus', 18, 1), ('mishpatim', 'Mishpatim', 'משפטים', 'Exodus', 21, 1),
    ('terumah', 'Terumah', 'תרומה', 'Exodus', 25, 1), ('tetzaveh', 'Tetzaveh', 'תצוה', 'Exodus', 27, 20),
    ('ki-tisa', 'Ki Tisa', 'כי תשא', 'Exodus', 30, 11), ('vayakhel', 'Vayakhel', 'ויקהל', 'Exodus', 35, 1),
    ('pekudei', 'Pekudei', 'פקודי', 'Exodus', 38, 21),
    ('vayikra', 'Vayikra', 'ויקרא', 'Leviticus', 1, 1), ('tzav', 'Tzav', 'צו', 'Leviticus', 6, 1),
    ('shemini', 'Shemini', 'שמיני', 'Leviticus', 9, 1), ('tazria', 'Tazria', 'תזריע', 'Leviticus', 12, 1),
    ('metzora', 'Metzora', 'מצורע', 'Leviticus', 14, 1), ('achrei-mot', 'Achrei Mot', 'אחרי מות', 'Leviticus', 16, 1),
    ('kedoshim', 'Kedoshim', 'קדושים', 'Leviticus', 19, 1), ('emor', 'Emor', 'אמור', 'Leviticus', 21, 1),
    ('behar', 'Behar', 'בהר', 'Leviticus', 25, 1), ('bechukotai', 'Bechukotai', 'בחוקותי', 'Leviticus', 26, 3),
    ('bamidbar', 'Bamidbar', 'במדבר', 'Numbers', 1, 1), ('nasso', 'Nasso', 'נשא', 'Numbers', 4, 21),
    ('behaalotcha', 'Beha’alotcha', 'בהעלותך', 'Numbers', 8, 1), ('shlach', 'Sh’lach', 'שלח', 'Numbers', 13, 1),
    ('korach', 'Korach', 'קרח', 'Numbers', 16, 1), ('chukat', 'Chukat', 'חקת', 'Numbers', 19, 1),
    ('balak', 'Balak', 'בלק', 'Numbers', 22, 2), ('pinchas', 'Pinchas', 'פינחס', 'Numbers', 25, 10),
    ('matot', 'Matot', 'מטות', 'Numbers', 30, 2), ('masei', 'Masei', 'מסעי', 'Numbers', 33, 1),
    ('devarim', 'Devarim', 'דברים', 'Deuteronomy', 1, 1), ('vaetchanan', 'Vaetchanan', 'ואתחנן', 'Deuteronomy', 3, 23),
    ('eikev', 'Eikev', 'עקב', 'Deuteronomy', 7, 12), ('reeh', 'Re’eh', 'ראה', 'Deuteronomy', 11, 26),
    ('shoftim', 'Shoftim', 'שופטים', 'Deuteronomy', 16, 18), ('ki-teitzei', 'Ki Teitzei', 'כי תצא', 'Deuteronomy', 21, 10),
    ('ki-tavo', 'Ki Tavo', 'כי תבוא', 'Deuteronomy', 26, 1), ('nitzavim', 'Nitzavim', 'נצבים', 'Deuteronomy', 29, 9),
    ('vayeilech', 'Vayeilech', 'וילך', 'Deuteronomy', 31, 1), ('haazinu', 'Ha’azinu', 'האזינו', 'Deuteronomy', 32, 1),
    ('vezot-haberachah', 'V’Zot HaBerachah', 'וזאת הברכה', 'Deuteronomy', 33, 1),
]
BOOK = {'Gen': 'Genesis', 'Exo': 'Exodus', 'Lev': 'Leviticus', 'Num': 'Numbers', 'Deu': 'Deuteronomy'}
BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']
def parsha_index(book, ch, v):
    found = None
    for i, (_, _, _, b, c, vv) in enumerate(PARSHIOT):
        if b == book and (c, vv) <= (ch, v):
            found = i
    return found

def bare(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if '\u05d0' <= c <= '\u05ea')

FINAL = str.maketrans('ךםןףץ', 'כמנפצ')
def spellings(pointed):
    """Modern spellings of a pointed Masoretic word: the bare consonants, plus a vav for every
    holam or qubuts the Bible writes without one (אַהֲרֹן → אהרון, שְׁלֹמֹה → שלומה)."""
    s = unicodedata.normalize('NFD', pointed)
    letters = []  # (letter, insert_vav_after)
    for ch in s:
        if '\u05d0' <= ch <= '\u05ea':
            letters.append([ch, False])
        elif ch in '\u05b9\u05bb' and letters:   # holam, qubuts
            letters[-1][1] = True
    out = {''.join(l for l, _ in letters)}
    slots = [i for i, (l, v) in enumerate(letters) if v and l != 'ו' and (i + 1 >= len(letters) or letters[i + 1][0] != 'ו')]
    for mask in range(1, 1 << len(slots)):
        w = ''
        for i, (l, _) in enumerate(letters):
            w += l.translate(FINAL) if i < len(letters) - 1 else l
            if i in slots and mask >> slots.index(i) & 1:
                w += 'ו'
        out.add(w)
    return out

# ---- Israeli names
YEARS = list(range(1949, 2025))
DECADES = [(1949, 1959), (1960, 1969), (1970, 1979), (1980, 1989), (1990, 1999), (2000, 2009), (2010, 2019), (2020, 2024)]
totals = defaultdict(lambda: defaultdict(int))
with open(os.path.join(BN, 'babynamesIL_totals.csv'), encoding='utf-8') as f:
    for r in csv.DictReader(f):
        totals[r['name']][f"{r['sector']}|{r['sex']}"] += int(r['total'])
yearly = defaultdict(lambda: defaultdict(lambda: [0] * len(YEARS)))
with open(os.path.join(BN, 'babynamesIL.csv'), encoding='utf-8') as f:
    for r in csv.DictReader(f):
        yearly[r['name']][r['sector'] == 'Jewish'][int(r['year']) - 1949] += int(r['n'])

# Curated figures from the genealogies: their spellings and homograph calls win.
people = json.load(open(os.path.join(ROOT, 'src/data/genealogies/people.json'), encoding='utf-8'))
GEN = defaultdict(list)
for p in people:
    GEN[bare(p['he'].split(' ')[0])].append(p)

# Proper nouns whose spelling in Israel is overwhelmingly a different name (a different word that
# happens to share the letters). Shown, but flagged and kept out of the rankings and totals.
# Reviewed against every match with 30+ babies.
HOMOGRAPH = {
    'אור': 'Ur of the Chaldees has the letters of Or, “light”',
    'אלה': 'Israeli Ela is the terebinth tree (or Ella), not the Edomite chief',
    'אן': 'On (Heliopolis) has the letters of Ann',
    'חור': 'in Israel חור is the Arabic name Hur',
    'סלוא': 'in Israel סלוא is the Arabic name Salwa',
    'בקי': 'in Israel בקי is Becky',
    'לבנה': 'Levana is the moon; Libnah is a desert camp',
    'שרין': 'in Israel שרין is Shirin',
    'עזה': 'in Israel עזה is the Arabic name Azza',
    'מגדל': 'in Israel מגדל is the Arabic name Majdal',
    'מורה': 'the letters of Mora, not the oak of Moreh',
    'ספר': 'not a name from Sephar',
    # Second audit, every match down to 5 babies (see scripts/genealogies/parsha-audit.md)
    'ענה': 'the girls spelled ענה are Ana; Anah is a Horite man',
    'עלוה': 'the girls spelled עלוה are Alva (foliage), not the Edomite chief Alvah',
    'עלין': 'the girls spelled עלין are Elin or Alin, not the Horite Alvan',
    'חלן': 'the girls spelled חלן are not Helon, a man of Zebulun',
    'יעלם': 'the girls spelled יעלם are not Jalam, a son of Esau',
    'מזה': 'the girls spelled מזה are not Mizzah, a grandson of Esau',
    'אזני': 'the girls spelled אזני are not Ozni, a son of Gad',
    'דברי': 'the girls spelled דברי are Dvori, not Dibri',
    'משא': 'the girls spelled משא are Masha',
    'אוי': 'the girls spelled אוי are Evi or Avi, not the Midianite king',
    'סוסי': 'the girls spelled סוסי are Susie',
    'אלישה': 'the girls spelled אלישה are Alisha',
    'ששי': 'not clearly Sheshai: ששי is also read Shishi or Sasi',
    'סוף': 'Sof is not a name from the Sea of Reeds',
    'שיאן': 'not clearly Mount Sion: these are Zion spelled as Sion',
    'לוז': 'in Israel לוז is the Spanish name Luz',
    'קנת': 'not clearly a name from Kenath',
    'יאר': 'the boys spelled יאר are Yair spelled short, not the Nile',
    'הר': 'Har and Hor are not names from Mount Hor',
    'עין': 'not clearly a name from Ain',
    'סכות': 'in Israel סכות is an Arabic name, not Succoth',
    'רדן': 'in Israel רדן is an Arabic name',
    'והב': 'in Israel והב is the Arabic name Wahb',
    'חמדן': 'in Israel חמדן is the Arabic name Hamdan',
    'עשק': 'in Israel עשק is an Arabic name',
    'מוסרה': 'in Israel מוסרה is an Arabic name',
    'עמרה': 'in Israel עמרה is the Arabic name Amra, not Gomorrah',
    'מסה': 'in Israel מסה is an Arabic name',
    'לודי': 'in Israel לודי is a Christian Arab name',
    'נמרה': 'in Israel נמרה is mostly the Arabic name Nimra',
    'שמוע': 'in Israel שמוע is an Arabic name',
}
# Names whose Muslim, Christian Arab or Druze records are a different Arabic name: only Jewish
# babies count (Karam is “generosity”, not vineyard; Aya is “verse”, not the bird).
JEWISH_ONLY = {'עדי', 'כרם', 'איה', 'יפה', 'יכין', 'ארם', 'אנוש', 'גדי', 'גולן', 'אדיר'}
# Spellings that are a different name altogether, never counted for that key.
NOT_SPELLED = {'מריה': {'מריה'}, 'חרב': {'חרב'}}
# Divine names and lemmas tagged as names that aren't anyone's name.
SKIP = {'יה', 'יהוה', 'אדני', 'שדי', 'עליון', 'אל',
        'נחל', 'נהר'}   # “the wadi”, “the River”: tagged as places, but not names of one
EN = {'שילה': 'Shiloh', 'נחל': 'the wadi', 'נהר': 'the River (Euphrates)'}

# Common words (by Strong's sense) that are also Israeli given names, reviewed one by one: the name
# is that word (Tal is dew, Hadar is glory). Homographs like אשר “which” / Asher or חנה “to camp” /
# Hannah are left out, and so is דוד “uncle”, which is not where David comes from. The gloss is ours.
WORDS = {
    'H0216': 'light', 'H3974': 'light, luminary', 'H2919': 'dew', 'H8558': 'date palm', 'H7892B': 'song',
    'H7892A': 'song', 'H2580': 'grace, favour', 'H1926': 'splendour', 'H6643B': 'gazelle',
    'H7965G': 'peace', 'H7965I': 'wellbeing', 'H1293': 'blessing', 'H8057': 'joy', 'H5601': 'sapphire',
    'H0730': 'cedar', 'H1612': 'vine', 'H3754': 'vineyard', 'H1865': 'liberty', 'H0738B': 'lion',
    'H0738A': 'lion', 'H3833C': 'lioness, lion', 'H2061': 'wolf', 'H3104': 'ram’s horn, jubilee',
    'H5716': 'ornament', 'H2416E': 'life', 'H0436H': 'oak, terebinth', 'H0437': 'oak',
    'H0424': 'terebinth', 'H0386': 'steadfast, enduring', 'H7837': 'dawn', 'H7161A': 'horn, ray',
    'H4976': 'gift', 'H8247': 'almond', 'H0024': 'spring, ripe barley', 'H3303': 'beautiful',
    'H2896C': 'goodness', 'H0117': 'mighty', 'H1300B': 'lightning', 'H3759': 'orchard, fresh grain',
    'H7468': 'companion', 'H5959': 'young woman', 'H1516R': 'valley', 'H0098': 'pool',
    'H5997': 'fellow, neighbour',
}

# ---- Text
WORDROW = re.compile(r'^(Gen|Exo|Lev|Num|Deu)\.(\d+)\.(\d+)(?:\((\d+)\.(\d+)\))?#\d+=\S*\t')
EXP = re.compile(r'\{(H\d+[A-Z]?)=([^=]+)=([^}]*)\}')
occ = [defaultdict(lambda: {'n': 0, 'first': None}) for _ in PARSHIOT]
lemmas = {}
words_in = [0] * len(PARSHIOT)
path = glob.glob(os.path.join(STEP, 'Translators Amalgamated OT+NT', 'TAHOT Gen-Deu*.txt'))[0]
with open(path, encoding='utf-8') as f:
    for line in f:
        m = WORDROW.match(line)
        if not m:
            continue
        b, ech, ev, hch, hv = m.groups()
        book = BOOK[b]
        ch, v = int(hch or ech), int(hv or ev)
        pi = parsha_index(book, ch, v)
        cols = line.rstrip('\n').split('\t')
        words_in[pi] += 1
        mm = EXP.search(cols[11] if len(cols) > 11 else '')
        if not mm:
            continue
        sid, lemma, gloss = mm.groups()
        parts = cols[4].split('/')
        gram = cols[5][1:].split('/') if cols[5].startswith('H') else cols[5].split('/')
        core = next((g for p, g in zip(parts, gram) if '{' in p), '')
        if core.startswith('Np') and core[:3] in ('Npm', 'Npf', 'Npl'):
            kind = {'Npm': 'person', 'Npf': 'person', 'Npl': 'place'}[core[:3]]
            sex = 'F' if core[:3] == 'Npf' else 'M' if core[:3] == 'Npm' else None
        elif sid in WORDS:
            kind, sex = 'word', None
        else:
            continue
        # English name from the gloss: "Eden»Eden@Gen.2.8-Jol" → Eden
        lemma = lemma.split(', ')[0]
        if kind == 'word':
            en = WORDS[sid]
        else:
            en = gloss.split('»')[0].split('@')[0].strip(': "').replace('_', ' ')
            en = re.sub(r'\s*\(?(KJV|NIV):.*$', '', en)
            en = re.sub(r'\(([^)]*)\)', r'\1', en).strip()
        if bare(lemma) in SKIP or en.startswith('-'):   # divine names; tails of compounds (Paddan-aram)
            continue
        key = (kind, bare(lemma))
        d = occ[pi][key]
        d['n'] += 1
        d['first'] = d['first'] or f'{book} {ch}:{v}'
        d.setdefault('sids', set()).add(sid)
        d.setdefault('en', Counter())[en] += 1
        d['he'] = d.get('he') or lemma
        d['sex'] = d.get('sex') or sex

# ---- Join
def stats(spells, jewish_only=False):
    tot = defaultdict(int)
    for s in spells:
        for k, n in totals[s].items():
            if not (jewish_only and not k.startswith('Jewish')):
                tot[k] += n
    jy = [sum(yearly[s][True][i] for s in spells) for i in range(len(YEARS))]
    oy = [0 if jewish_only else sum(yearly[s][False][i] for s in spells) for i in range(len(YEARS))]
    dec = lambda ys: [sum(ys[a - 1949:b - 1949 + 1]) for a, b in DECADES]
    peak = max(range(len(YEARS)), key=lambda i: jy[i]) if any(jy) else None
    return dict(tot=dict(tot), jd=dec(jy), od=dec(oy),
                peak=[YEARS[peak], jy[peak]] if peak is not None else None, last=jy[-1])
all_babies = lambda r: sum(r['tot'].values())
jewish = lambda r: sum(n for k, n in r['tot'].items() if k.startswith('Jewish'))

out = []
NAMES = {}   # stats, shared by every parsha the name appears in
for pi, (pid, en, he, book, c, v) in enumerate(PARSHIOT):
    nxt = PARSHIOT[pi + 1] if pi + 1 < len(PARSHIOT) and PARSHIOT[pi + 1][3] == book else None
    merged = {}
    for (kind, b), d in occ[pi].items():
        m = merged.get(b)
        if not m:
            merged[b] = dict(d, kind=kind)
            continue
        m['n'] += d['n']; m['en'] = m['en'] + d['en']; m['sex'] = m['sex'] or d['sex']
        m['first'] = min(m['first'], d['first'], key=lambda r: (int(r.split(' ')[1].split(':')[0]), int(r.split(':')[1])))
        if kind == 'person' or m['kind'] == 'word':
            m['kind'] = kind
    rows = []
    for b, d in merged.items():
        kind = d['kind']
        gen = next((p for p in GEN.get(b, []) if kind == 'person'), None)
        if gen and gen['names']:
            spells = set(gen['names'])
        else:
            compound = bool(re.search(r'[\s־]', d['he']))
            spells = set() if compound else {s for s in spellings(d['he']) if s in totals}
            spells -= NOT_SPELLED.get(b, set())
        found = sorted(s for s in spells if s in totals)
        st = stats(found, b in JEWISH_ONLY)
        homo = (gen['homograph'] if gen else False) or (kind != 'word' and b in HOMOGRAPH)
        # the same letters can be a homograph as a person and a real name as a word (Elon / Alon, oak)
        key = b + '*' if homo else b
        NAMES.setdefault(key, dict(sp=found, gid=gen['id'] if gen else None, h=homo,
                                   hn=(HOMOGRAPH.get(b) or (gen or {}).get('caveat')) if homo and kind != 'word' else None, **st))
        rows.append(dict(k=key, he=d['he'], en=EN.get(b) or d['en'].most_common(1)[0][0], t=kind, sex=d['sex'], n=d['n'],
                         first=d['first'], **NAMES[key]))
    rows.sort(key=lambda r: (-all_babies(r), -r['n']))
    named = [r for r in rows if not r['h'] and all_babies(r)]
    out.append(dict(id=pid, en=en, he=he, book=book, start=f'{book} {c}:{v}', words=words_in[pi],
                    babies=sum(jewish(r) for r in named),
                    names=[{k: r[k] for k in ('k', 'he', 'en', 't', 'sex', 'n', 'first')} for r in rows]))

data = {
    'source': {'text': 'STEPBible TAHOT (Leningrad Codex, tagged), STEPBible.org, CC BY 4.0',
               'names': 'Israel Central Bureau of Statistics, release 391/2025, via babynamesIL (CC0)'},
    'decades': [f'{a}–{str(b)[2:]}' if a != 1949 else '1949–59' for a, b in DECADES],
    'parshiot': out,
    'names': NAMES,
    # Israel's reading by Shabbat date, from parsha-calendar.mjs, so the page opens on this week's
    'weeks': json.load(open(os.path.join(ROOT, 'src/data/genealogies/parsha-calendar.json'), encoding='utf-8')),
}
os.makedirs(os.path.join(ROOT, 'public/data/genealogies'), exist_ok=True)
dest = os.path.join(ROOT, 'public/data/genealogies/parshiot.json')
json.dump(data, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(out)} parshiot, {sum(len(p["names"]) for p in out)} rows, {os.path.getsize(dest) // 1024} KB')
