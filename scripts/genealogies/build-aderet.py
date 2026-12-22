"""Build the data for "HaAderet VeHaEmunah: which of its words are names" on /genealogies.

Each of the 44 attributes of the hymn (Ashkenaz Yom Kippur text, Koren), plus the refrain's חי,
the Edot HaMizrach reading זיו for זך, and the pairs of the older Hekhalot Rabbati version that
differ, is checked against every Hebrew spelling it could take as a given name in Israel.

Israel: babynamesIL (Aviezer Lifshitz, CC0), CBS release 391/2025, babies born 1949-2024.
US: Social Security Administration card applications 1880-2017, via the hadley/babynames package
(names given to 5+ babies of one sex in a year). Hand-copied below, since ssa.gov is the source.

    python3 scripts/genealogies/build-aderet.py /tmp/bn/data-raw
"""
import csv, json, os, re, sys
from collections import defaultdict

BN = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bn/data-raw'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
YEARS = list(range(1949, 2025))

# (pointed word, meaning, spellings to count as the name, US names [(name, sex, total 1880-2017)],
#  false: spellings whose Israeli records are a different name, note)
W = lambda he, en, sp, us=(), false=None, note='', doubt=None: dict(he=he, en=en, sp=sp.split(), us=list(us), false=false, note=note, doubt=doubt)
# doubt: the spelling is on record, but the babies can't be shown to carry this word. Not counted.
PAIRS = [
    (W('אַדֶּרֶת', 'majesty, mantle', 'אדרת', note='Since 1981. Also how a great rabbi was known: the Aderet, the acronym of Rabbi Eliyahu David Rabinowitz-Teomim, Chief Rabbi of Jerusalem (d. 1905).'),
     W('אֱמוּנָה', 'faith', 'אמונה', [('Emunah', 'F', 153), ('Emuna', 'F', 35)], note='Steady since the 1990s, with its best year in 2023. Rabbis disagree about it as a name: some recommend it for a girl, some advise against.')),
    (W('בִּינָה', 'understanding', 'בינה', [('Bina', 'F', 1125), ('Binah', 'F', 38)], note='An old name: its best year was 1956. In Eastern Europe Bine was a Yiddish girl’s name too.'),
     W('בְּרָכָה', 'blessing', 'ברכה', [('Bracha', 'F', 1845), ('Brucha', 'F', 502)], note='Given since the state began, and more now than ever: its peak year was 2018.')),
    (W('גַּאֲוָה', 'pride', 'גאוה גאווה'), W('גְּדֻלָּה', 'greatness', 'גדולה')),
    (W('דֵּעָה', 'knowledge', 'דעה', doubt='7 girls spelled דעה, too few to tell from Dea'), W('דִּבּוּר', 'speech', 'דבור דיבור', doubt='5 boys spelled דבור; no sign it is Dibur rather than a short Dvora or Dvir')),
    (W('הוֹד', 'glory', 'הוד', false='Muslim', note='Mostly boys. The Muslim babies spelled הוד are Hud, a prophet in the Quran.'),
     W('הָדָר', 'splendour', 'הדר', [('Hadar', 'F', 168)], note='Given to girls and boys; peaked in 2005. Hadara (הדרה) adds 195 girls. The etrog is פְּרִי עֵץ הָדָר, “the fruit of a goodly tree” (Leviticus 23:40).')),
    (W('וַעַד', 'assembly', 'ועד', false='Muslim Druze Christian-Arab', note='Not a Hebrew name. The 1,000 babies spelled ועד are Arab and Druze girls named Wa’d, “promise”.'),
     W('וָתִיקוּת', 'ancientness', 'ותיקות')),
    (W('זֹךְ', 'purity (Ashkenaz)', 'זך זוך', doubt='27 boys spelled זך: Zach, but just as likely the English Zack', note='Edot HaMizrach siddurim read הַזִּיו here instead, and Ziv is a real name.'),
     W('זֹהַר', 'radiance', 'זוהר זהר', [('Zohar', 'F', 140), ('Zohar', 'M', 77)], note='Almost evenly split between boys and girls. The feminine Zohara (זוהרה, זהרה) adds 1,157 girls.')),
    (W('חַיִל', 'might', 'חיל חייל', doubt='26 babies spelled חיל, both sexes, never five in a year: no way to tell Chayil from Hil'), W('חֹסֶן', 'strength', 'חוסן', false='Muslim Druze', note='Never given. The 9,800 babies spelled חסן are Hassan.')),
    (W('טֶכֶס', 'order', 'טכס טקס'), W('טֹהַר', 'purity', 'טוהר טהר', [('Taher', 'M', 192)], note='A modern name, first given in 1978. Its best year was 2018. (The US Taher is Arabic.)')),
    (W('יִחוּד', 'oneness', 'יחוד ייחוד'), W('יִרְאָה', 'awe', 'יראה', doubt='28 boys spelled יראה, more likely Yir’eh, as in “Adonai Yir’eh” (Genesis 22:14), than yir’ah, awe')),
    (W('כֶּתֶר', 'crown', 'כתר', note='The newest name in the hymn: six babies in 2024, the first year it was ever given to five or more.'),
     W('כָּבוֹד', 'honour', 'כבוד')),
    (W('לֶקַח', 'teaching', 'לקח'), W('לִבּוּב', 'devotion', 'ליבוב לבוב', doubt='the 5 girls spelled ליבוב are Lyubov, Russian for “love” (ליובוב, 1,957 girls; לובוב, 1,046)')),
    (W('מְלוּכָה', 'kingship', 'מלוכה'), W('מֶמְשָׁלָה', 'dominion', 'ממשלה')),
    (W('נוֹי', 'beauty', 'נוי', [('Noy', 'F', 22)], note='A 1990s name: given to 604 babies in 1994 alone. Its feminine, Noya (נויה), is bigger: 15,250 girls.'),
     W('נֵצַח', 'eternity', 'נצח', note='First given in 1967, the year of the Six-Day War, which is still its best year. Mostly boys.')),
    (W('סִגּוּי', 'exaltation', 'שגוי שיגוי סגוי'), W('שֶׂגֶב', 'loftiness', 'שגב', note='Segev, mostly boys. The same root gives Sagiv (1,456 babies).')),
    (W('עֹז', 'strength', 'עוז', [('Oz', 'M', 372)], false=None, note='Its best year was 2024, after the kibbutz Nir Oz was attacked on October 7. Uzi (עוזי), “my strength”, adds 2,056 boys. (The spelling עז is mostly the Arabic name Izz, so it isn’t counted.)'),
     W('עֲנָוָה', 'humility', 'ענוה ענווה', note='Anava, 191 girls.')),
    (W('פְּדוּת', 'redemption', 'פדות', note='Pdut, 165 girls, most of them before 2000.'),
     W('פְּאֵר', 'splendour', 'פאר', [('Peer', 'M', 23)], note='Rising: its best year was 2023.')),
    (W('צְבִי', 'beauty, gazelle', 'צבי', [('Tzvi', 'M', 2779), ('Zvi', 'M', 584)], note='The most given boy’s name in the hymn. Its best year was 1949; the feminine Tzviya adds 4,896 girls.'),
     W('צֶדֶק', 'justice', 'צדק')),
    (W('קְרִיאָה', 'proclamation', 'קריאה'), W('קְדֻשָּׁה', 'holiness', 'קדושה')),
    (W('רֹן', 'song of joy', 'רון רן', [('Ron', 'M', 36087)], note='Ron and Ran are both this word. (The US Ron is mostly short for Ronald.)'),
     W('רוֹמֵמוּת', 'exaltedness', 'רוממות')),
    (W('שִׁיר', 'song', 'שיר', [('Shir', 'F', 185)], note='Shir, mostly girls; peaked in 1993. Count Shira, “song” too, and it adds 40,836 girls.'),
     W('שֶׁבַח', 'praise', 'שבח')),
    (W('תְּהִלָּה', 'praise', 'תהילה תהלה', [('Tehila', 'F', 618), ('Tehilla', 'F', 369), ('Tehillah', 'F', 107)], note='Given every year since 1949.'),
     W('תִּפְאֶרֶת', 'glory', 'תפארת', [('Tiferet', 'F', 20)], note='Since 1962, rising.')),
]
EXTRA = {
    'refrain': W('חַי', 'living (“to the One who lives forever”)', 'חי', [('Chai', 'M', 318), ('Chai', 'F', 180)], note='The refrain’s own word. Mostly boys; Chai is also a common middle name.'),
    'edot': W('זִיו', 'radiance (Edot HaMizrach)', 'זיו', [('Ziv', 'M', 157)], note='Where Ashkenaz reads זך. More than 12,000 babies, both boys and girls.'),
}
# Pairs in Hekhalot Rabbati (Sefaria, Heikhalot Rabbati 28:1) that differ from the prayerbook.
HEKHALOT = [
    W('זְכוּת', 'merit', 'זכות'), W('זִכָּרוֹן', 'remembrance', 'זכרון'),
    W('חֵן', 'grace', 'חן', [('Chen', 'M', 164), ('Chen', 'F', 57)], note='A 1980s hit (967 babies in 1989), now rare.'),
    W('חֶסֶד', 'kindness', 'חסד', note='Brand new: first given in 2019.'),
    W('טוֹב', 'goodness', 'טוב טובה', [('Tova', 'F', 2200), ('Tovah', 'F', 544)], note='Tova for girls since 1949; Tov for boys only since 2010.'),
    W('יְשׁוּעָה', 'salvation', 'ישועה', doubt='139 babies spelled ישועה, mostly boys in the 1960s: likely Yeshua, the short form of Yehoshua', note='In the US, Yeshua is Jesus.'),
    W('מַלְכוּת', 'kingdom', 'מלכות'), W('פֶּלֶא', 'wonder', 'פלא', note='Since 2002, rising: 42 babies in 2024.'),
    W('צָהֳלָה', 'jubilation', 'צהלה', note='Tzahala: girls of the 1950s.'),
    W('רְנָנוֹת', 'songs of joy', 'רננה רננות', note='As Renana, 3,069 girls.'),
    W('רַחֲמִים', 'compassion', 'רחמים', note='Rachamim: an old men’s name, given mostly in the 1950s.'),
    W('שֶׁקֶט', 'quiet', 'שקט'), W('שַׁאֲנָן', 'tranquillity', 'שאנן'), W('סוֹד', 'secret', 'סוד'), W('שֶׂכֶל', 'wisdom', 'שכל'),
]

totals = defaultdict(lambda: defaultdict(int))
with open(os.path.join(BN, 'babynamesIL_totals.csv'), encoding='utf-8') as f:
    for r in csv.DictReader(f):
        totals[r['name']][f"{r['sector']}|{r['sex']}"] += int(r['total'])
yearly = defaultdict(lambda: [0] * len(YEARS))
with open(os.path.join(BN, 'babynamesIL.csv'), encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if r['sector'] == 'Jewish':
            yearly[r['name']][int(r['year']) - 1949] += int(r['n'])

HEB = re.compile(r'[\u0590-\u05ff]+(?:[ \u05be][\u0590-\u05ff]+)*')
def isolate(text):
    # Hebrew inside English text: isolate each run so numbers and commas beside it stay in order
    return HEB.sub(lambda m: '\u2068' + m.group(0) + '\u2069', text) if text else text

def fill(w):
    w['note'] = isolate(w['note']); w['doubt'] = isolate(w['doubt'])
    t = defaultdict(int)
    for s in w['sp']:
        for k, n in totals[s].items():
            if not (w['false'] and k.split('|')[0] in w['false'].split()):
                t[k] += n
    ys = [sum(yearly[s][i] for s in w['sp']) for i in range(len(YEARS))]
    w['f'] = t.get('Jewish|F', 0); w['m'] = t.get('Jewish|M', 0)
    w['o'] = sum(n for k, n in t.items() if not k.startswith('Jewish'))
    w['all'] = w['f'] + w['m']
    w['first'] = next((YEARS[i] for i, n in enumerate(ys) if n), None)
    pk = max(range(len(ys)), key=lambda i: ys[i]) if any(ys) else None
    w['peak'] = [YEARS[pk], ys[pk]] if pk is not None else None
    w['y'] = ys
    w['found'] = [s for s in w['sp'] if s in totals]
    # every spelling counted, with its Jewish girls and boys
    w['by'] = [[s, totals[s].get('Jewish|F', 0), totals[s].get('Jewish|M', 0)] for s in w['found']
               if totals[s].get('Jewish|F', 0) + totals[s].get('Jewish|M', 0)]
    w['tier'] = 'common' if w['all'] >= 5000 else 'name' if w['all'] >= 100 else 'rare' if w['all'] else 'never'
    if w['doubt']:
        w['seen'] = w['all']
        w.update(f=0, m=0, o=0, all=0, first=None, peak=None, y=[0] * len(YEARS), tier='unclear')
    return w

out = {
    'source': {'il': 'Israel Central Bureau of Statistics, release 391/2025, via babynamesIL (CC0)',
               'us': 'US Social Security Administration, 1880–2017, via the hadley/babynames package'},
    'pairs': [[fill(a), fill(b)] for a, b in PAIRS],
    'refrain': fill(EXTRA['refrain']), 'edot': fill(EXTRA['edot']),
    'hekhalot': [fill(w) for w in HEKHALOT],
}
words = [w for p in out['pairs'] for w in p]
print(len(words), 'words;', {t: sum(w['tier'] == t for w in words) for t in ('common', 'name', 'rare', 'unclear', 'never')})
print('babies:', sum(w['all'] for w in words))
dest = os.path.join(ROOT, 'src/data/genealogies/aderet.json')
json.dump(out, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
