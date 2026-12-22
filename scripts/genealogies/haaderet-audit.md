# HaAderet VeHaEmunah: name audit

Every word of the hymn checked against Israel's CBS birth records (release 391/2025, 1949–2024, via babynamesIL).
Only Jewish-sector babies are counted. Generated from `src/data/genealogies/aderet.json` (built by `build-aderet.py`).

Rules: a spelling counts only if the babies plausibly carry *this word*. Spellings that in Israel are an Arabic
name (חסן Hassan, ועד Wa'd, עז Izz, the Muslim הוד Hud) are excluded. Spellings on record that can't be shown to be
the word are marked ⚠️ and not counted. Feminine and possessive forms are listed as related, not counted.

## The 44 words

| | Word | Meaning | Counted | Israeli spellings counted (Jewish babies, 1949–2024) | Related forms, not counted | Verdict |
|---|---|---|---|---|---|---|
| א | אַדֶּרֶת | majesty, mantle | 264 | אדרת 264 (264 girls, 0 boys) |  | ✅ name |
| א | אֱמוּנָה | faith | 2,902 | אמונה 2,902 (2,902 girls, 0 boys) | (אמנה 68 Jewish girls: Amana, a different word) | ✅ name |
| ב | בִּינָה | understanding | 813 | בינה 813 (813 girls, 0 boys) |  | ✅ name |
| ב | בְּרָכָה | blessing | 11,351 | ברכה 11,351 (11,351 girls, 0 boys) | (ברוכה Brucha 40 is “blessed”, a different word) | ✅ name |
| ג | גַּאֲוָה | pride |  |  |  | — never given |
| ג | גְּדֻלָּה | greatness |  |  |  | — never given |
| ד | דֵּעָה | knowledge |  | seen 7: 7 girls spelled דעה, too few to tell from Dea |  | ⚠️ not counted |
| ד | דִּבּוּר | speech |  | seen 5: 5 boys spelled דבור; no sign it is Dibur rather than a short Dvora or Dvir |  | ⚠️ not counted |
| ה | הוֹד | glory | 1,301 | הוד 1,301 (263 girls, 1,038 boys) |  | ✅ name |
| ה | הָדָר | splendour | 19,065 | הדר 19,065 (16,675 girls, 2,390 boys) | הדרה Hadara 195 | ✅ name |
| ו | וַעַד | assembly |  | Not a Hebrew name. The 1,000 babies spelled ועד are Arab and Druze girls named Wa’d, “promise”. |  | — never given |
| ו | וָתִיקוּת | ancientness |  |  |  | — never given |
| ז | זֹךְ | purity (Ashkenaz) |  | seen 27: 27 boys spelled זך: Zach, but just as likely the English Zack |  | ⚠️ not counted |
| ז | זֹהַר | radiance | 13,389 | זוהר 13,389 (7,662 girls, 5,727 boys) | זוהרה 832 + זהרה 325 Zohara | ✅ name |
| ח | חַיִל | might |  | seen 26: 26 babies spelled חיל, both sexes, never five in a year: no way to tell Chayil from Hil |  | ⚠️ not counted |
| ח | חֹסֶן | strength |  | Never given. The 9,800 babies spelled חסן are Hassan. |  | — never given |
| ט | טֶכֶס | order |  |  |  | — never given |
| ט | טֹהַר | purity | 9,634 | טוהר 8,919 (7,645 girls, 1,274 boys) · טהר 715 (605 girls, 110 boys) |  | ✅ name |
| י | יִחוּד | oneness |  |  |  | — never given |
| י | יִרְאָה | awe |  | seen 28: 28 boys spelled יראה, more likely Yir’eh, as in “Adonai Yir’eh” (Genesis 22:14), than yir’ah, awe |  | ⚠️ not counted |
| כ | כֶּתֶר | crown | 55 | כתר 55 (36 girls, 19 boys) |  | ✅ rare name |
| כ | כָּבוֹד | honour |  |  |  | — never given |
| ל | לֶקַח | teaching |  |  |  | — never given |
| ל | לִבּוּב | devotion |  | seen 5: the 5 girls spelled ליבוב are Lyubov, Russian for “love” (ליובוב, 1,957 girls; לובוב, 1,046) |  | ⚠️ not counted |
| מ | מְלוּכָה | kingship |  |  |  | — never given |
| מ | מֶמְשָׁלָה | dominion |  |  |  | — never given |
| נ | נוֹי | beauty | 8,056 | נוי 8,056 (7,408 girls, 648 boys) | נויה Noya 15,250 | ✅ name |
| נ | נֵצַח | eternity | 263 | נצח 263 (24 girls, 239 boys) |  | ✅ name |
| ס | סִגּוּי | exaltation |  |  |  | — never given |
| ס | שֶׂגֶב | loftiness | 1,663 | שגב 1,663 (58 girls, 1,605 boys) | שגיב Sagiv 1,456 | ✅ name |
| ע | עֹז | strength | 6,222 | עוז 6,222 (48 girls, 6,174 boys) | עוזי Uzi 2,056; עז 250 Jewish boys (Izz among Arabs) left out | ✅ name |
| ע | עֲנָוָה | humility | 191 | ענוה 191 (191 girls, 0 boys) |  | ✅ name |
| פ | פְּדוּת | redemption | 165 | פדות 165 (165 girls, 0 boys) |  | ✅ name |
| פ | פְּאֵר | splendour | 1,457 | פאר 1,457 (596 girls, 861 boys) |  | ✅ name |
| צ | צְבִי | beauty, gazelle | 17,060 | צבי 17,060 (9 girls, 17,051 boys) | צביה Tzviya 4,896 | ✅ name |
| צ | צֶדֶק | justice | 21 | צדק 21 (5 girls, 16 boys) | (צדוק Tzadok 906 is a different name) | ✅ rare name |
| ק | קְרִיאָה | proclamation |  |  |  | — never given |
| ק | קְדֻשָּׁה | holiness |  |  |  | — never given |
| ר | רֹן | song of joy | 29,009 | רון 19,196 (2,176 girls, 17,020 boys) · רן 9,813 (57 girls, 9,756 boys) |  | ✅ name |
| ר | רוֹמֵמוּת | exaltedness |  |  |  | — never given |
| ש | שִׁיר | song | 17,372 | שיר 17,372 (16,400 girls, 972 boys) | שירה Shira 40,842; שירי Shiri 5,568 | ✅ name |
| ש | שֶׁבַח | praise | 82 | שבח 82 (6 girls, 76 boys) |  | ✅ rare name |
| ת | תְּהִלָּה | praise | 17,333 | תהילה 16,208 (16,208 girls, 0 boys) · תהלה 1,125 (1,125 girls, 0 boys) | (תהל Tahel 9,845 is a different name) | ✅ name |
| ת | תִּפְאֶרֶת | glory | 1,595 | תפארת 1,595 (1,587 girls, 8 boys) |  | ✅ name |

## The refrain, the Edot HaMizrach reading, and the older Hekhalot Rabbati words

| | Word | Meaning | Counted | Israeli spellings counted (Jewish babies, 1949–2024) | Related forms, not counted | Verdict |
|---|---|---|---|---|---|---|
| refrain | חַי | living (“to the One who lives forever”) | 2,223 | חי 2,223 (60 girls, 2,163 boys) | (חיה Chaya 29,907 is a different name) | ✅ name |
| Edot HaMizrach | זִיו | radiance (Edot HaMizrach) | 12,144 | זיו 12,144 (3,499 girls, 8,645 boys) |  | ✅ name |
| Hekhalot | זְכוּת | merit | 10 | זכות 10 (10 girls, 0 boys) |  | ✅ rare name |
| Hekhalot | זִכָּרוֹן | remembrance |  |  |  | — never given |
| Hekhalot | חֵן | grace | 19,220 | חן 19,220 (13,450 girls, 5,770 boys) |  | ✅ name |
| Hekhalot | חֶסֶד | kindness | 71 | חסד 71 (15 girls, 56 boys) |  | ✅ rare name |
| Hekhalot | טוֹב | goodness | 8,374 | טוב 247 (76 girls, 171 boys) · טובה 8,127 (8,127 girls, 0 boys) | טוביה Tuvia 1,929 is a different name | ✅ name |
| Hekhalot | יְשׁוּעָה | salvation |  | seen 139: 139 babies spelled ישועה, mostly boys in the 1960s: likely Yeshua, the short form of Yehoshua |  | ⚠️ not counted |
| Hekhalot | מַלְכוּת | kingdom | 131 | מלכות 131 (131 girls, 0 boys) |  | ✅ name |
| Hekhalot | פֶּלֶא | wonder | 389 | פלא 389 (81 girls, 308 boys) |  | ✅ name |
| Hekhalot | צָהֳלָה | jubilation | 285 | צהלה 285 (285 girls, 0 boys) |  | ✅ name |
| Hekhalot | רְנָנוֹת | songs of joy | 3,069 | רננה 3,069 (3,069 girls, 0 boys) |  | ✅ name |
| Hekhalot | רַחֲמִים | compassion | 4,565 | רחמים 4,565 (0 girls, 4,565 boys) |  | ✅ name |
| Hekhalot | שֶׁקֶט | quiet |  |  |  | — never given |
| Hekhalot | שַׁאֲנָן | tranquillity | 36 | שאנן 36 (0 girls, 36 boys) |  | ✅ rare name |
| Hekhalot | סוֹד | secret |  |  |  | — never given |
| Hekhalot | שֶׂכֶל | wisdom |  |  |  | — never given |
