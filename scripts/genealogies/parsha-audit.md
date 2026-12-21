# Explore by parsha: name audit

Every name in `public/data/genealogies/parshiot.json` that matches an Israeli birth record (CBS 1949–2024), with the
spellings matched and who carries them. Built by `build-parsha-names.py`; reviewed by hand down to 5 babies.

- ✅ counted. ⚠️ shown on the page struck through and left out of every total.
- Arabic forms of the same biblical name (Yusuf, Musa, Ya'qub, Harun, Nuh, Hajar, Ismail) count: they are the same person.
- Arab-sector records that are a different Arabic name are dropped for: אדיר, איה, אנוש, ארם, גדי, גולן, יכין, יפה, כרם, עדי.
- Words (common nouns) are matched only by reviewed meaning; “the wadi” and “the River” are not names and are skipped.

Still ambiguous, kept because the genealogies page reviewed them as the same name: שרי (Sarai, though some Israeli
שרי are Sherry), אומר (Omar, or Omer spelled with alef), שלה (Shelah, or Shela/Sheila), מילכה (Milcah, or Milka),
שובל (Shobal; Israeli girls named Shoval may be named for the word “trail”).

347 names on record; 59 flagged. 366 more names in the Torah have no Israeli record.

| Name | English | Kind | Spellings matched | Jewish girls | Jewish boys | Arab & Druze | Portions | Verdict |
|---|---|---|---|---|---|---|---|---|
| יוֹסֵף | Joseph | person | יוסוף, יוסף | 18 | 81,958 | 26,055 | Vayetzei, Vayishlach, Vayeshev, Miketz, Vayigash, Vayechi, Shemot, Beshalach, Bamidbar, Sh’lach, Pinchas, Matot, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| מֹשֶׁה | Moses | person | מוישה, מוסא, מושה, משה | 36 | 78,748 | 6,660 | Shemot, Va’era, Bo, Beshalach, Yitro, Mishpatim, Terumah, Ki Tisa, Vayakhel, Pekudei, Vayikra, Tzav, Shemini, Tazria, Metzora, Achrei Mot, Kedoshim, Emor, Behar, Bechukotai, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Korach, Chukat, Balak, Pinchas, Matot, Masei, Devarim, Vaetchanan, Ki Tavo, Vayeilech, Ha’azinu, V’Zot HaBerachah | ✅ |
| אַבְרָהָם | Abraham | person | אברהם | 10 | 70,846 | 122 | Lech Lecha, Vayera, Chayei Sarah, Toldot, Vayetzei, Vayishlach, Vayechi, Shemot, Va’era, Ki Tisa, Bechukotai, Matot, Devarim, Vaetchanan, Eikev, Nitzavim, V’Zot HaBerachah | ✅ |
| יַעֲקֹב | Jacob | person | יעקב, יעקוב | 11 | 65,203 | 1,873 | Toldot, Vayetzei, Vayishlach, Vayeshev, Miketz, Vayigash, Vayechi, Shemot, Va’era, Yitro, Ki Tisa, Bechukotai, Balak, Matot, Devarim, Vaetchanan, Eikev, Nitzavim, Ha’azinu, V’Zot HaBerachah | ✅ |
| שָׂרָה | Sarah | person | שרה | 60,712 | 10 | 4,744 | Lech Lecha, Vayera, Chayei Sarah, Vayechi | ✅ |
| מִרְיָם | Miriam | person | מרים | 46,001 | 11 | 17,434 | Beshalach, Beha’alotcha, Chukat, Pinchas, Ki Teitzei | ✅ |
| יִצְחָק | Isaac | person | איסחאק, איסחק, יסחק, יצחק | 9 | 59,198 | 671 | Lech Lecha, Vayera, Chayei Sarah, Toldot, Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Va’era, Ki Tisa, Bechukotai, Matot, Devarim, Vaetchanan, Eikev, Nitzavim, V’Zot HaBerachah | ✅ |
| רָחֵל | Rachel | person | רוחל, רחל | 59,095 | 11 | 97 | Vayetzei, Vayishlach, Vayigash, Vayechi | ✅ |
| אוּרִי | Uri | person | אורי | 8,350 | 47,687 | 12 | Ki Tisa, Vayakhel, Pekudei | ✅ |
| נֹעָה | Noah | person | נועה | 52,967 | 12 | 27 | Pinchas, Masei | ✅ |
| מִיכָאֵל | Michael | person | מיכאל | 161 | 52,531 | 202 | Sh’lach | ✅ |
| תָּמָר | Tamar / date palm | person/word | תמר | 46,807 | 127 | 403 | Vayeshev, Beshalach, Emor, Masei | ✅ |
| חַיִּים | life | word | חיים | 8 | 45,212 | 13 | Bereshit, Noach, Chayei Sarah, Toldot, Vayigash, Vayechi, Shemot, Va’era, Achrei Mot, Vaetchanan, Re’eh, Shoftim, Ki Tavo, Nitzavim, Ha’azinu | ✅ |
| רִבְקָה | Rebekah | person | רבקה | 42,314 | 7 | 158 | Vayera, Chayei Sarah, Toldot, Vayetzei, Vayishlach, Vayechi | ✅ |
| יִשְׂרָאֵל | Israel | person/place | ישראל | 15 | 41,899 | 12 | Vayishlach, Vayeshev, Miketz, Vayigash, Vayechi, Shemot, Va’era, Bo, Beshalach, Yitro, Mishpatim, Terumah, Tetzaveh, Ki Tisa, Vayakhel, Pekudei, Vayikra, Tzav, Shemini, Tazria, Metzora, Achrei Mot, Kedoshim, Emor, Behar, Bechukotai, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Korach, Chukat, Balak, Pinchas, Matot, Masei, Devarim, Vaetchanan, Eikev, Re’eh, Shoftim, Ki Teitzei, Ki Tavo, Nitzavim, Vayeilech, Ha’azinu, V’Zot HaBerachah | ✅ |
| שִׁירָה | song | word | שירה | 40,836 | 6 | 32 | Beshalach, Chukat, Vayeilech, Ha’azinu | ✅ |
| יוּבָ֑ל | Jubal / ram’s horn, jubilee | person/word | יובל | 17,507 | 23,087 | 5 | Bereshit, Yitro, Behar, Bechukotai, Masei | ✅ |
| עֲדִי | ornament | word | עדי | 32,381 | 7,950 | 0 | Ki Tisa | ✅ Jewish records only (Arab records are a different name) |
| יְהוּדָה | Judah | person/place | יהודה | 6 | 40,061 | 25 | Vayetzei, Vayishlach, Vayeshev, Miketz, Vayigash, Vayechi, Shemot, Ki Tisa, Vayakhel, Pekudei, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| עָמִית | fellow, neighbour | word | עמית | 12,674 | 26,066 | 41 | Vayikra, Achrei Mot, Kedoshim, Emor, Behar | ✅ |
| שְׁמוּאֵל | Shemuel | person | שמואל | 5 | 37,625 | 15 | Masei | ✅ |
| טַל | dew | word | טל | 17,945 | 18,996 | 31 | Toldot, Beshalach, Beha’alotcha, Ha’azinu, V’Zot HaBerachah | ✅ |
| שִׁמְעוֹן | Simeon | person | שימעון, שמעון | 6 | 36,554 | 11 | Vayetzei, Vayishlach, Miketz, Vayigash, Vayechi, Shemot, Va’era, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo | ✅ |
| אוֹר | light | word | אור | 11,621 | 20,649 | 41 | Bereshit, Bo | ✅ |
| אוּר | Ur | place | אור | 11,621 | 20,649 | 41 | Noach, Lech Lecha | ⚠️ homograph, not counted: Ur of the Chaldees has the letters of Or, “light” |
| אַהֲרֹן | Aaron | person | אהרון, הארון | 10 | 30,183 | 499 | Shemot, Va’era, Bo, Beshalach, Yitro, Mishpatim, Tetzaveh, Ki Tisa, Vayakhel, Pekudei, Vayikra, Tzav, Shemini, Tazria, Metzora, Achrei Mot, Emor, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Korach, Chukat, Balak, Pinchas, Masei, Eikev, Ha’azinu | ✅ |
| גַּיְא | valley | word | גיא | 546 | 29,758 | 5 | Chukat, Vaetchanan, V’Zot HaBerachah | ✅ |
| אָדָם | Adam | person | אדם | 18 | 13,769 | 16,324 | Bereshit | ✅ |
| אֵיתָן | steadfast, enduring | word | איתן | 16 | 29,501 | 39 | Vayechi, Beshalach, Balak, Shoftim | ✅ |
| לֵאָה | Leah | person | לאה | 27,989 | 5 | 58 | Vayetzei, Vayishlach, Vayigash, Vayechi | ✅ |
| עֵ֫דֶן | Eden | place | עדן | 18,005 | 4,382 | 5,521 | Bereshit | ✅ |
| שַׁ֫חַר | dawn | word | שחר | 11,405 | 16,075 | 14 | Vayera, Vayishlach | ✅ |
| יָאִיר | Jair | person | יאיר | 5 | 27,382 | 0 | Matot, Devarim | ✅ |
| אֵלוֹן | oak, terebinth | word | אלון | 82 | 26,628 | 17 | Lech Lecha, Vayera, Re’eh | ✅ |
| אֵלוֹן | Elon / oak | person | אלון | 82 | 26,628 | 17 | Toldot, Vayishlach, Vayigash, Pinchas | ⚠️ homograph, not counted: אלון is also Alon, “oak”: nearly all these babies are Alons. |
| אֵלָה | terebinth | person | אלה | 26,407 | 18 | 0 | Vayishlach | ⚠️ homograph, not counted: Israeli Ela is the terebinth tree (or Ella), not the Edomite chief |
| בִּנְיָמִין | Benjamin | person | בנימין | 0 | 24,284 | 84 | Vayishlach, Miketz, Vayigash, Vayechi, Shemot, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| יְהוּדִית | Judith | person | יהודית | 22,659 | 8 | 5 | Toldot | ✅ |
| נְתַנְאֵל | Nethanel | person | נתנאל | 57 | 22,325 | 7 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| אוֹפִיר | Ophir | person | אופיר | 7,697 | 13,958 | 0 | Noach | ✅ |
| אִיתָמָר | Ithamar | person | איתמר, אתמר | 7 | 21,560 | 0 | Va’era, Tetzaveh, Pekudei, Shemini, Bamidbar, Nasso, Pinchas | ✅ |
| חֵן | grace, favour | word | חן | 13,450 | 5,770 | 17 | Bereshit, Vayera, Vayetzei, Vayishlach, Vayeshev, Vayigash, Vayechi, Shemot, Bo, Ki Tisa, Beha’alotcha, Matot, Ki Teitzei | ✅ |
| הֲדַר | Hadar / splendour | person/word | הדר | 16,675 | 2,390 | 6 | Vayishlach, Emor, V’Zot HaBerachah | ✅ |
| דְּבוֹרָה | Deborah | person | דבורה | 19,014 | 0 | 5 | Vayishlach | ✅ |
| קֶ֫רֶן | horn, ray | word | קרן | 18,405 | 64 | 17 | Vayera, Terumah, Tetzaveh, Vayakhel, Vayikra, Tzav, Shemini, Achrei Mot, V’Zot HaBerachah | ✅ |
| אָבִיב | spring, ripe barley | word | אביב | 5,151 | 13,209 | 16 | Va’era, Bo, Mishpatim, Ki Tisa, Vayikra, Re’eh | ✅ |
| נַעֲמָה | Naamah | person | נעמה | 15,681 | 0 | 1,765 | Bereshit | ✅ |
| שִׁיר | song | word | שיר | 16,400 | 972 | 7 | Vayetzei | ✅ |
| צְבִי | gazelle | word | צבי | 9 | 17,051 | 0 | Re’eh | ✅ |
| שָׁלוֹם | peace / wellbeing | word | שלום | 8 | 16,701 | 8 | Lech Lecha, Toldot, Vayetzei, Vayeshev, Miketz, Shemot, Yitro, Bechukotai, Nasso, Pinchas, Devarim, Shoftim, Ki Teitzei, Nitzavim | ✅ |
| נָדָב | Nadab | person | נדב | 0 | 16,702 | 10 | Va’era, Mishpatim, Tetzaveh, Shemini, Bamidbar, Pinchas | ✅ |
| מָאוֹר | light, luminary | word | מאור | 1,838 | 14,745 | 9 | Bereshit, Terumah, Tetzaveh, Vayakhel, Pekudei, Emor, Bamidbar | ✅ |
| מַתָּן | gift | word | מתן | 378 | 16,125 | 5 | Vayishlach, Korach | ✅ |
| אַרְיֵה | lion | word | אריה | 132 | 16,069 | 5 | Vayechi, V’Zot HaBerachah | ✅ |
| שָׁקֵד | almond | word | שקד | 10,567 | 4,836 | 0 | Miketz, Korach | ✅ |
| לָבִיא | lioness, lion | word | לביא | 70 | 15,234 | 0 | Vayechi, Balak, V’Zot HaBerachah | ✅ |
| צִפֹּרָה | Zipporah | person | צפורה, צפרה | 15,161 | 0 | 5 | Shemot, Yitro | ✅ |
| דָּן | Dan | person/place | דן | 30 | 14,638 | 277 | Lech Lecha, Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Ki Tisa, Vayakhel, Pekudei, Emor, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| יַרְדֵּן | Jordan | place | ירדן | 8,094 | 4,889 | 9 | Lech Lecha, Vayishlach, Vayechi, Sh’lach, Chukat, Pinchas, Matot, Masei, Devarim, Vaetchanan, Eikev, Re’eh, Ki Tavo, Nitzavim, Vayeilech, Ha’azinu | ✅ |
| אֲגַם | pool | word | אגם | 12,217 | 758 | 0 | Va’era | ✅ |
| יָפֶה | beautiful | word | יפה | 12,654 | 9 | 0 | Lech Lecha, Vayetzei, Vayeshev, Miketz, Ki Teitzei | ✅ Jewish records only (Arab records are a different name) |
| מֹרִיָּה | Mount Moriah | place | מוריה | 11,611 | 7 | 6 | Vayera | ✅ |
| שִׂמְחָה | joy | word | שמחה | 6,509 | 5,006 | 13 | Vayetzei, Beha’alotcha, Ki Tavo | ✅ |
| רְאוּבֵן | Reuben | person | ראובן | 5 | 11,425 | 6 | Vayetzei, Vayishlach, Vayeshev, Miketz, Vayigash, Vayechi, Shemot, Va’era, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Korach, Pinchas, Matot, Eikev, Ki Tavo, V’Zot HaBerachah | ✅ |
| בְּרָכָה | blessing | word | ברכה | 11,351 | 0 | 40 | Lech Lecha, Toldot, Vayishlach, Vayeshev, Vayechi, Ki Tisa, Behar, Re’eh, Ki Teitzei, Ki Tavo, Nitzavim, V’Zot HaBerachah | ✅ |
| אָשֵׁר | Asher | person | אשר | 0 | 11,307 | 12 | Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| פִּינְחָס | Phinehas | person | פנחס | 0 | 11,294 | 0 | Va’era, Balak, Pinchas, Matot | ✅ |
| אֲרִי | lion | word | ארי | 153 | 11,101 | 0 | Balak | ✅ |
| דִּינָה | Dinah | person | דינה | 11,191 | 0 | 0 | Vayetzei, Vayishlach, Vayigash | ✅ |
| אֶ֫רֶז | cedar | word | ארז | 18 | 10,434 | 669 | Metzora, Chukat, Balak | ✅ |
| סַפִּיר | sapphire | word | ספיר | 10,611 | 443 | 19 | Mishpatim, Tetzaveh, Pekudei | ✅ |
| אֱלִיעֶ֫זֶר | Eliezer | person | אליעזר | 0 | 11,039 | 0 | Lech Lecha, Yitro | ✅ |
| עֵרָן | Eran | person | ערן | 0 | 10,639 | 83 | Pinchas | ✅ |
| חַוָּה | Eve | person | חוה, חווה | 10,495 | 0 | 42 | Bereshit | ✅ |
| עַלְמָה | young woman | word | עלמה | 10,422 | 0 | 21 | Chayei Sarah, Shemot | ✅ |
| רְעוּת | companion | word | רעות | 10,404 | 8 | 0 | Bo | ✅ |
| גִּלְעָד | Gilead | person/place | גלעד | 16 | 9,989 | 0 | Vayetzei, Vayeshev, Pinchas, Matot, Masei, Devarim, Vaetchanan, V’Zot HaBerachah | ✅ |
| אֱלִישֶׁ֫בַע | Elisheba | person | אלישבע | 9,993 | 0 | 0 | Va’era | ✅ |
| אֶפְרַ֫יִם | Ephraim | person | אפרים, אפרם | 0 | 9,803 | 0 | Miketz, Vayigash, Vayechi, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, V’Zot HaBerachah | ✅ |
| דְּרוֹר | liberty | word | דרור | 765 | 7,966 | 0 | Ki Tisa, Behar | ✅ |
| יִגְאָל | Igal | person | יגאל | 0 | 8,635 | 5 | Sh’lach | ✅ |
| טוֹבָה | goodness | word | טובה | 8,127 | 0 | 25 | Miketz, Vayechi, Yitro, Balak, Ki Teitzei, Ki Tavo, Nitzavim | ✅ |
| גֶּ֫פֶן | vine | word | גפן | 6,497 | 1,642 | 0 | Vayeshev, Vayechi, Nasso, Chukat, Eikev, Ha’azinu | ✅ |
| אָֽסְנַת | Asenath | person | אוסנת, אסנת | 7,898 | 0 | 223 | Miketz, Vayigash | ✅ |
| אֹ֫הַד | Ohad | person | אוהד | 7 | 7,607 | 28 | Vayigash, Va’era | ✅ |
| אֶלְעָזָר | Eleazar | person | אלעזר | 0 | 7,386 | 0 | Va’era, Tetzaveh, Shemini, Bamidbar, Korach, Chukat, Balak, Pinchas, Matot, Masei, Eikev | ✅ |
| אַדִּיר | mighty | word | אדיר | 29 | 7,115 | 0 | Beshalach | ✅ Jewish records only (Arab records are a different name) |
| שָׁאוּל | Shaul | person | שאול | 0 | 7,142 | 0 | Vayishlach, Vayigash, Va’era, Pinchas | ✅ |
| זְאֵב | wolf | word | זאב | 0 | 7,027 | 0 | Vayechi | ✅ |
| נַפְתָּלִי | Naphtali | person | נפתלי | 0 | 6,645 | 0 | Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| בָּרָק | lightning | word | ברק | 31 | 6,405 | 16 | Yitro, Ha’azinu | ✅ |
| כַּרְמֶל | orchard, fresh grain | word | כרמל | 3,944 | 1,463 | 976 | Vayikra, Emor | ✅ |
| יוֹכֶ֫בֶד | Jochebed | person | יוכבד | 5,901 | 0 | 0 | Va’era, Pinchas | ✅ |
| שְׁלֹמִית | Shelomith | person | שלומית, שלמית | 5,844 | 0 | 0 | Emor | ✅ |
| שִׁילֹה | Shiloh | person | שילה | 677 | 5,028 | 6 | Vayechi | ✅ |
| שְׁלֹמִי | Shelomi | person | שלומי, שלמי | 6 | 5,454 | 15 | Masei | ✅ |
| לֵוִי | Levi | person | לוי | 8 | 5,209 | 0 | Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Va’era, Ki Tisa, Bamidbar, Korach, Pinchas, Eikev, Shoftim, Ki Tavo, Vayeilech, V’Zot HaBerachah | ✅ |
| בְּאֵרִי | Beeri | person | בארי | 554 | 4,655 | 5 | Toldot | ✅ |
| חַגִּי | Haggi | person | חגי | 10 | 5,202 | 0 | Vayigash, Pinchas | ⚠️ homograph, not counted: Counts for חגי include babies named for the prophet Haggai. |
| נְבוֹ | Mount Nebo / Nebo | place | נבו | 43 | 5,126 | 0 | Matot, Masei, Ha’azinu, V’Zot HaBerachah | ✅ |
| אֱלִיאָב | Eliab | person | אליאב | 0 | 4,789 | 0 | Bamidbar, Nasso, Beha’alotcha, Korach, Pinchas, Eikev | ✅ |
| אֵילַת | Elath | place | אילת | 4,465 | 27 | 0 | Devarim | ✅ |
| שִׁפְרָה | Shiphrah | person | שפרה | 4,362 | 0 | 5 | Shemot | ✅ |
| שׁוֹבָל | Shobal | person | שובל | 3,282 | 726 | 0 | Vayishlach | ✅ |
| פֶּ֫לֶג | Peleg | person | פלג | 843 | 3,158 | 0 | Noach | ✅ |
| מְנַשֶּׁה | Manasseh | person | מנשה | 0 | 3,952 | 0 | Miketz, Vayigash, Vayechi, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Matot, Masei, Devarim, V’Zot HaBerachah | ✅ |
| דִּקְלָה | Diklah | person | דיקלה, דקלה | 3,881 | 0 | 0 | Noach | ✅ |
| הָגָר | Hagar | person | האג'ר, האגר, הג'ר, הגאר, הגר | 2,991 | 0 | 885 | Lech Lecha, Vayera, Chayei Sarah | ✅ |
| גָּד | Gad | person | גד | 0 | 3,813 | 27 | Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Matot, Ki Tavo, V’Zot HaBerachah | ✅ |
| אֹן | On | place | און, אן | 2,567 | 812 | 257 | Miketz, Vayigash | ⚠️ homograph, not counted: On (Heliopolis) has the letters of Ann |
| יִסְכָּה | Iscah | person | יסכה | 3,572 | 0 | 0 | Noach | ✅ |
| נִמְרֹד | Nimrod | person | נמרוד | 0 | 3,455 | 0 | Noach | ✅ |
| אַיָּה | Aiah | person | איה | 3,324 | 0 | 0 | Vayishlach | ✅ Jewish records only (Arab records are a different name) |
| גּוֹלָן | Golan | place | גולן | 96 | 2,835 | 0 | Vaetchanan | ✅ Jewish records only (Arab records are a different name) |
| עַמְרָם | Amram | person | עמרם | 0 | 2,844 | 0 | Va’era, Bamidbar, Pinchas | ✅ |
| נֹחַ | Noah | person | נוח, נח | 0 | 2,096 | 606 | Bereshit, Noach | ✅ |
| שָׂרַי | Sarai | person | שרי | 2,504 | 20 | 33 | Noach, Lech Lecha | ✅ |
| חֲנוֹךְ | Enoch / Hanoch | person | חנוך | 0 | 2,541 | 0 | Bereshit, Chayei Sarah, Vayigash, Va’era, Pinchas | ✅ |
| אֶלְדָּד | Eldad | person | אלדד | 0 | 2,469 | 0 | Beha’alotcha | ✅ |
| שְׂנִיר | Senir | place | שניר | 112 | 2,355 | 0 | Devarim | ✅ |
| צִלָּה | Zillah | person | צילה, צלה | 2,265 | 0 | 6 | Bereshit | ✅ |
| גֵּרְשׁוֹן | Gershon | person | גרשון | 0 | 2,203 | 0 | Vayigash, Va’era, Bamidbar, Nasso, Beha’alotcha, Pinchas | ✅ |
| לִבְנָה | Libnah | place | לבנה | 2,135 | 9 | 41 | Masei | ⚠️ homograph, not counted: Levana is the moon; Libnah is a desert camp |
| בְּצַלְאֵל | Bezalel | person | בצלאל | 0 | 2,153 | 0 | Ki Tisa, Vayakhel, Pekudei | ✅ |
| אֲבִירָם | Abiram | person | אבירם | 0 | 2,009 | 0 | Korach, Pinchas, Eikev | ✅ |
| צוּר | Zur | person | צור | 13 | 1,911 | 0 | Pinchas, Matot | ✅ |
| דֹּתָן | Dathan / Dothan | person/place | דותן, דתן | 58 | 1,616 | 0 | Vayeshev, Korach, Pinchas, Eikev | ✅ |
| אַרְנוֹן | Arnon | place | ארנון | 0 | 1,671 | 0 | Chukat, Balak, Devarim, Vaetchanan | ✅ |
| גּוּנִי | Guni | person | גוני | 1,008 | 514 | 133 | Vayigash, Pinchas | ⚠️ homograph, not counted: גוני is also the modern Goni, and Johnny in Christian Arab families. |
| גַּדִּי | Gaddi | person | גדי | 0 | 1,626 | 0 | Sh’lach | ✅ Jewish records only (Arab records are a different name) |
| יִשָּׂשכָר | Issachar | person | יששכר | 0 | 1,609 | 0 | Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| כַּרְמִי | Carmi | person | כרמי | 621 | 856 | 83 | Vayigash, Va’era, Pinchas | ✅ |
| כִּנֶּ֫רֶת | Sea of Chinnereth | place | כנרת | 1,540 | 0 | 0 | Masei, Devarim | ✅ |
| בֶּ֫כֶר | Becher | person | בכר | 0 | 5 | 1,512 | Vayigash, Pinchas | ⚠️ homograph, not counted: Almost all the babies spelled בכר are Muslim boys: the Arabic Bakr. |
| עָדָה | Adah | person | עדה | 1,393 | 0 | 14 | Bereshit, Vayishlach | ✅ |
| אֶלְקָנָה | Elkanah | person | אלקנה | 0 | 1,375 | 0 | Va’era | ✅ |
| סַלוּא | Salu | person | סלוא | 0 | 0 | 1,369 | Pinchas | ⚠️ homograph, not counted: in Israel סלוא is the Arabic name Salwa |
| סִינַי | Sinai / of Sinai | place | סיני | 244 | 1,027 | 10 | Beshalach, Yitro, Mishpatim, Ki Tisa, Tzav, Behar, Bechukotai, Bamidbar, Beha’alotcha, Pinchas, Masei, V’Zot HaBerachah | ✅ |
| תִּרְצָה | Tirzah | person | תרצה | 1,253 | 0 | 0 | Pinchas, Masei | ✅ |
| אֲבִיהוּא | Abihu | person | אביהו | 0 | 1,177 | 0 | Va’era, Mishpatim, Tetzaveh, Shemini, Bamidbar, Pinchas | ✅ |
| אַרְדְּ | Ard | person | ארד | 82 | 1,040 | 0 | Vayigash, Pinchas | ⚠️ homograph, not counted: ארד is also the modern name Arad: most of these babies are Arads. |
| כֶּרֶם | vineyard | word | כרם | 646 | 455 | 0 | Noach, Mishpatim, Kedoshim, Behar, Korach, Chukat, Balak, Vaetchanan, Shoftim, Ki Teitzei, Ki Tavo | ✅ Jewish records only (Arab records are a different name) |
| סְבָא | Seba | person | סבא | 0 | 8 | 1,081 | Noach | ⚠️ homograph, not counted: Spelled like the Arabic girls’ name Saba (סבא): almost all these births are Sabas, not Sebas. |
| בִּלְהָה | Bilhah | person | בילהה, בלהה | 1,043 | 0 | 0 | Vayetzei, Vayishlach, Vayeshev, Vayigash | ✅ |
| אֶלְיָסָף | Eliasaph | person | אליסף | 0 | 1,002 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| חוּר | Hur | person | חור | 0 | 11 | 926 | Beshalach, Mishpatim, Ki Tisa, Vayakhel, Pekudei, Matot | ⚠️ homograph, not counted: in Israel חור is the Arabic name Hur |
| צוּרִיאֵל | Zuriel | person | צוריאל | 0 | 890 | 0 | Bamidbar | ✅ |
| עֻזִּיאֵל | Uzziel | person | עוזיאל, עזיאל | 0 | 872 | 0 | Va’era, Shemini, Bamidbar | ✅ |
| אוֹן | On | person | און | 15 | 806 | 0 | Korach | ✅ |
| יְאֹר | Nile | place | יאור, יאר | 20 | 783 | 0 | Miketz, Shemot, Va’era, Beshalach | ⚠️ homograph, not counted: the boys spelled יאר are Yair spelled short, not the Nile |
| מִישָׁאֵל | Mishael | person | מישאל, משאל | 37 | 675 | 0 | Va’era, Shemini | ✅ |
| עַמִּיאֵל | Ammiel | person | עמיאל | 7 | 669 | 0 | Sh’lach | ✅ |
| נַחְשׁוֹן | Nahshon | person | נחשון | 0 | 626 | 0 | Va’era, Bamidbar, Nasso, Beha’alotcha | ✅ |
| מִלְכָּה | Milcah | person | מילכה | 620 | 0 | 0 | Noach, Vayera, Chayei Sarah, Pinchas, Masei | ✅ |
| פֶּ֫רֶץ | Perez | person | פרץ | 0 | 617 | 0 | Vayeshev, Vayigash, Pinchas | ✅ |
| לוֹטָן | Lotan | person | לוטן | 205 | 405 | 0 | Vayishlach | ✅ |
| נֶ֫גֶב | Negeb | place | נגב | 72 | 507 | 0 | Lech Lecha, Vayera, Chayei Sarah, Sh’lach, Chukat, Masei, Devarim, V’Zot HaBerachah | ✅ |
| אֲבִידָן | Abidan | person | אבידן | 0 | 507 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| עָנֵר | Aner | person | ענר | 14 | 483 | 0 | Lech Lecha | ✅ |
| בָּֽשְׂמַת | Basemath | person | בוסמת, בושמת, בשמת | 473 | 0 | 0 | Toldot, Vayishlach | ✅ |
| אֲרָן | Aran | person | ארן | 31 | 414 | 0 | Vayishlach | ✅ |
| שֵׁם | Shem | person | שם | 0 | 440 | 0 | Bereshit, Noach | ✅ |
| עֲרָבָה | Arabah / plains | place | ערבה | 439 | 0 | 0 | Chukat, Pinchas, Matot, Masei, Devarim, Vaetchanan, Re’eh, V’Zot HaBerachah | ✅ |
| עֵילָם | Elam | person/place | עילם | 13 | 409 | 0 | Noach, Lech Lecha | ✅ |
| תּוּבַל | Tubal | person | תובל | 96 | 319 | 0 | Noach | ✅ |
| זְבוּלֻן | Zebulun | person | זבולון | 0 | 414 | 0 | Vayetzei, Vayishlach, Vayigash, Vayechi, Shemot, Bamidbar, Nasso, Beha’alotcha, Sh’lach, Pinchas, Masei, Ki Tavo, V’Zot HaBerachah | ✅ |
| קֵדָר | Kedar | person | קדר, קידר | 8 | 24 | 364 | Chayei Sarah | ⚠️ homograph, not counted: Almost all the babies spelled קדר are Muslim girls: a different Arabic name. |
| לָאֵל | Lael | person | לאל | 146 | 244 | 0 | Bamidbar | ✅ |
| קֵינָן | Kenan | person | קינן | 0 | 199 | 184 | Bereshit | ✅ |
| מָרָה | Marah | place | מרה | 322 | 20 | 9 | Beshalach, Masei | ✅ |
| בֻּקִּי | Bukki | person | בוקי, בקי | 323 | 8 | 11 | Masei | ⚠️ homograph, not counted: in Israel בקי is Becky |
| מַלְכִּיאֵל | Malchiel | person | מלכיאל | 0 | 325 | 0 | Vayigash, Pinchas | ✅ |
| גַּמְלִיאֵל | Gamaliel | person | גמליאל | 0 | 307 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| סוּף | Suph | place | סוף | 130 | 164 | 0 | Devarim | ⚠️ homograph, not counted: Sof is not a name from the Sea of Reeds |
| אֱלִיצוּר | Elizur | person | אליצור | 0 | 261 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| חֹבָב | Hobab | person | חבב, חובב | 0 | 247 | 0 | Beha’alotcha | ✅ |
| יֶ֫פֶת | Japheth | person | יפת | 0 | 240 | 0 | Bereshit, Noach | ✅ |
| מֵידָד | Medad | person | מידד | 0 | 233 | 0 | Beha’alotcha | ✅ |
| יָמִין | Jamin | person | ימין | 0 | 202 | 17 | Vayigash, Va’era, Pinchas | ✅ |
| אֱלִישָׁמָע | Elishama | person | אלישמע | 5 | 211 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| רְאוּמָה | Reumah | person | ראומה | 206 | 0 | 0 | Vayera | ✅ |
| שֵׁשַׁי | Sheshai | person | ששי | 6 | 200 | 0 | Sh’lach | ⚠️ homograph, not counted: not clearly Sheshai: ששי is also read Shishi or Sasi |
| עֲרָד | Arad | place | ערד | 25 | 180 | 0 | Chukat, Masei | ✅ |
| עִירָד | Irad | person | עירד | 0 | 202 | 0 | Bereshit | ✅ |
| זִלְפָּה | Zilpah | person | זילפה, זלפה | 188 | 0 | 11 | Vayetzei, Vayishlach, Vayeshev, Vayigash | ✅ |
| שָׁלֵם | Salem / Shillem | person/place | שלם | 26 | 162 | 0 | Lech Lecha, Vayigash, Pinchas | ✅ |
| בְּאֵר | Beer | place | באר | 161 | 24 | 0 | Chukat | ✅ |
| יְשֻׁרוּן | Jeshurun | person | ישורון, ישרון | 0 | 182 | 0 | Ha’azinu, V’Zot HaBerachah | ✅ |
| נַעֲמָן | Naaman | person | נעמן | 0 | 115 | 65 | Vayigash, Pinchas | ✅ |
| עַמִּינָדָב | Amminadab | person | עמינדב | 0 | 178 | 0 | Va’era, Bamidbar, Nasso, Beha’alotcha | ✅ |
| זֶ֫רַח | Zerah | person | זרח | 0 | 176 | 0 | Vayishlach, Vayeshev, Vayigash, Pinchas | ✅ |
| אֲבִיחַ֫יִל | Abihail | person | אביחיל | 53 | 121 | 0 | Bamidbar | ✅ |
| עַצְמוֹן | Azmon | place | עצמון | 0 | 167 | 0 | Masei | ✅ |
| שֵׁלָה | Shelah | person | שלה | 111 | 45 | 0 | Vayeshev, Vayigash, Pinchas | ✅ |
| שֶׂ֫רַח | Serah | person | סרח, שרח | 151 | 0 | 0 | Vayigash, Pinchas | ✅ |
| זִכְרִי | Zichri | person | זכרי | 0 | 142 | 0 | Va’era | ✅ |
| הָרָן | Haran | person | הרן | 0 | 140 | 0 | Noach | ✅ |
| מָדַי | Madai | person | מדי | 128 | 8 | 0 | Noach | ⚠️ homograph, not counted: Madai is spelled like the modern name Maddie (מדי), so most of these births are Maddies. |
| פּוּעָה | Puah | person | פועה | 136 | 0 | 0 | Shemot | ✅ |
| תִּמְנָע | Timna | person | תמנע | 135 | 0 | 0 | Vayishlach | ✅ |
| מַתָּנָה | Mattanah | place | מתנה | 128 | 7 | 0 | Chukat | ✅ |
| מִדְיָן | Midian | person/place | מדיאן, מדין | 0 | 0 | 128 | Chayei Sarah, Vayishlach, Shemot, Yitro, Balak, Pinchas, Matot | ✅ |
| סוּפָה | Suphah | place | סופה | 119 | 0 | 5 | Chukat | ✅ |
| גַּדִּיאֵל | Gaddiel | person | גדיאל | 0 | 121 | 0 | Sh’lach | ✅ |
| חַנִּיאֵל | Hanniel | person | חניאל | 22 | 95 | 0 | Masei | ✅ |
| שִׂרְיֹן | Sirion | place | שרין | 116 | 0 | 0 | Devarim | ⚠️ homograph, not counted: in Israel שרין is Shirin |
| אַבְרָם | Abram | person | אברם | 0 | 105 | 0 | Noach, Lech Lecha | ✅ |
| שִׂיאֹן | Mount Sirion | place | שיאון, שיאן | 21 | 78 | 0 | Vaetchanan | ⚠️ homograph, not counted: not clearly Mount Sion: these are Zion spelled as Sion |
| יִצְהָר | Izhar | person | יצהר | 5 | 91 | 0 | Va’era, Bamidbar, Korach | ✅ |
| פַּלְטִיאֵל | Paltiel | person | פלטיאל | 0 | 92 | 0 | Masei | ✅ |
| עַמִּיהוּד | Ammihud | person | עמיהוד | 0 | 91 | 0 | Bamidbar, Nasso, Beha’alotcha, Masei | ✅ |
| כָּלֵב | Caleb | person | כלב | 0 | 88 | 0 | Sh’lach, Pinchas, Matot, Masei, Devarim | ✅ |
| אֶשְׁכֹּל | Eshcol / of Eshcol | person/place | אשכול | 5 | 81 | 0 | Lech Lecha, Sh’lach, Matot, Devarim | ✅ |
| אׇהֳלִיאָב | Oholiab | person | אהליאב | 0 | 86 | 0 | Ki Tisa, Vayakhel, Pekudei | ✅ |
| אֲרָם | Aram | person/place | ארם | 0 | 84 | 0 | Noach, Vayera | ✅ Jewish records only (Arab records are a different name) |
| שׁוּנִי | Shuni | person | שוני | 20 | 63 | 0 | Vayigash, Pinchas | ✅ |
| יִמְנָה | Imnah | person | ימנה | 64 | 0 | 17 | Vayigash, Pinchas | ⚠️ homograph, not counted: ימנה is also the Arabic girls’ name Yumna. |
| לוּז | Luz | place | לוז | 36 | 6 | 37 | Vayetzei, Vayishlach, Vayechi | ⚠️ homograph, not counted: in Israel לוז is the Spanish name Luz |
| גֵּרְשֹׁם | Gershom | person | גרשום, גרשם | 0 | 79 | 0 | Shemot, Yitro | ✅ |
| אֱנוֹשׁ | Enosh | person | אנוש | 12 | 65 | 0 | Bereshit | ✅ Jewish records only (Arab records are a different name) |
| לָבָן | Laban | person/place | לבן | 0 | 76 | 0 | Chayei Sarah, Toldot, Vayetzei, Vayishlach, Vayigash, Devarim | ✅ |
| עֵינָן | Enan | person | עינן | 5 | 71 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| תִּמְנָה | Timnah | place | תמנה | 74 | 0 | 0 | Vayeshev | ✅ |
| יָוָן | Javan | person | יון | 0 | 69 | 0 | Noach | ✅ |
| קְנַז | Kenaz | person | קנז | 0 | 0 | 69 | Vayishlach | ⚠️ homograph, not counted: The babies spelled קנז are Muslim girls: the Arabic Kanz, “treasure”. |
| אוֹמָר | Omar | person | אומר | 8 | 54 | 7 | Vayishlach | ✅ |
| הוֹשֵׁעַ | Hoshea | person | הושע | 0 | 68 | 0 | Sh’lach, Ha’azinu | ✅ |
| עַזָּה | Gaza | place | עזה | 14 | 0 | 53 | Noach, Devarim | ⚠️ homograph, not counted: in Israel עזה is the Arabic name Azza |
| קְנָת | Kenath | place | קנת | 0 | 66 | 0 | Matot | ⚠️ homograph, not counted: not clearly a name from Kenath |
| כְּנַ֫עַן | Canaan | person/place | כנען | 19 | 38 | 8 | Noach, Lech Lecha, Chayei Sarah, Toldot, Vayetzei, Vayishlach, Vayeshev, Miketz, Vayigash, Vayechi, Va’era, Beshalach, Metzora, Achrei Mot, Behar, Sh’lach, Pinchas, Matot, Masei, Ha’azinu | ✅ |
| יִשְׁמָעֵאל | Ishmael | person | אסמעיל, יסמעיל, ישמעאל, סמאעיל, סמעיל | 0 | 24 | 41 | Lech Lecha, Chayei Sarah, Toldot, Vayishlach | ✅ |
| יוֹבָב | Jobab | person | יובב | 0 | 61 | 0 | Noach, Vayishlach | ✅ |
| אֵחִי | Ehi | person | אחי | 0 | 59 | 0 | Vayigash | ⚠️ homograph, not counted: אחי is also “my brother”. |
| שְׁבָא | Sheba | person | שבא | 38 | 0 | 15 | Noach, Chayei Sarah | ✅ |
| פָּארָן | Mount Paran / Paran | place | פארן | 30 | 23 | 0 | Vayera, Beha’alotcha, Sh’lach, Devarim, V’Zot HaBerachah | ✅ |
| חֶ֫בֶר | Heber | person | חבר | 0 | 50 | 0 | Vayigash, Pinchas | ✅ |
| שֶׁ֫פֶר | Mount Shepher | place | שפר | 7 | 42 | 0 | Masei | ✅ |
| אֱלִישָׁה | Elishah | person | אלישה | 39 | 7 | 0 | Noach | ⚠️ homograph, not counted: the girls spelled אלישה are Alisha |
| רְעוּאֵל | Reuel | person | רעואל | 0 | 45 | 0 | Vayishlach, Shemot, Bamidbar, Beha’alotcha | ✅ |
| אַשְׁבֵּל | Ashbel | person | אשבל | 27 | 18 | 0 | Vayigash, Pinchas | ✅ |
| מַחְלָה | Mahlah | person | מחלה | 45 | 0 | 0 | Pinchas, Masei | ✅ |
| יָכִין | Jachin | person | יכין | 0 | 44 | 0 | Vayigash, Va’era, Pinchas | ✅ Jewish records only (Arab records are a different name) |
| גֵּרָא | Gera | person | גרא | 0 | 43 | 0 | Vayigash | ✅ |
| עֲנָה | Anah | person | ענה | 41 | 0 | 0 | Vayishlach | ⚠️ homograph, not counted: the girls spelled ענה are Ana; Anah is a Horite man |
| חֶבְרוֹן | Hebron / of Hebron | person/place | חברון | 0 | 40 | 0 | Lech Lecha, Chayei Sarah, Vayishlach, Vayeshev, Va’era, Bamidbar, Sh’lach | ✅ |
| סְפָר | Sephar | place | ספר | 32 | 6 | 0 | Noach | ⚠️ homograph, not counted: not a name from Sephar |
| שַׁמָּה | Shammah | person | שמה | 0 | 0 | 38 | Vayishlach | ⚠️ homograph, not counted: The babies spelled שמה are Muslim girls: a different, Arabic name. |
| קְהָת | Kohath | person | קהת | 0 | 36 | 0 | Vayigash, Va’era, Bamidbar, Nasso, Korach, Pinchas | ✅ |
| עֵינָם | Enaim | place | עינם | 14 | 21 | 0 | Vayeshev | ✅ |
| אֲבִידָע | Abida | person | אבידע | 0 | 34 | 0 | Chayei Sarah | ✅ |
| עַלְוָה | Alvah | person | עלוה | 28 | 0 | 6 | Vayishlach | ⚠️ homograph, not counted: the girls spelled עלוה are Alva (foliage), not the Edomite chief Alvah |
| מוֹרֶה | Moreh | place | מורה | 10 | 0 | 23 | Lech Lecha, Re’eh | ⚠️ homograph, not counted: the letters of Mora, not the oak of Moreh |
| מִגְדֹּל | Migdol | place | מגדל | 0 | 0 | 33 | Beshalach, Masei | ⚠️ homograph, not counted: in Israel מגדל is the Arabic name Majdal |
| אַרְאֵלִי | Areli | person | אראלי | 13 | 19 | 0 | Vayigash, Pinchas | ✅ |
| גֹּ֫שֶׁן | Goshen | place | גושן | 9 | 16 | 6 | Vayigash, Vayechi, Va’era | ✅ |
| אַשְׂרִיאֵל | Asriel | person | אשריאל | 0 | 31 | 0 | Pinchas | ✅ |
| אֲבִימֶ֫לֶךְ | Abimelech | person | אבימלך | 0 | 30 | 0 | Vayera, Toldot | ✅ |
| עֵרִי | Eri | person | ערי | 0 | 30 | 0 | Vayigash, Pinchas | ✅ |
| מוּשִׁי | Mushi | person | מושי | 0 | 29 | 0 | Va’era, Bamidbar | ✅ |
| יִתְרוֹ | Jethro | person | יתרו | 0 | 28 | 0 | Shemot, Yitro | ✅ |
| חׇגְלָה | Hoglah | person | חגלה | 8 | 0 | 20 | Pinchas, Masei | ✅ |
| אַדְמָה | Admah | place | אדמה | 12 | 6 | 9 | Noach, Lech Lecha, Nitzavim | ✅ |
| שַׁמּוּעַ | Shammua | person | שמוע | 0 | 0 | 26 | Sh’lach | ⚠️ homograph, not counted: in Israel שמוע is an Arabic name |
| אֲחִיעֶ֫זֶר | Ahiezer | person | אחיעזר | 0 | 25 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| לְבָנוֹן | Lebanon | place | לבנון | 0 | 25 | 0 | Devarim, Vaetchanan, Eikev | ✅ |
| צֹ֫חַר | Zohar | person | צחר | 0 | 13 | 11 | Chayei Sarah, Vayigash, Va’era | ✅ |
| שִׁמְרוֹן | Shimron | person | שמרון | 0 | 24 | 0 | Vayigash, Pinchas | ✅ |
| יֶ֫רַח | Jerah | person | ירח | 5 | 18 | 0 | Noach | ✅ |
| מוֹאָב | Moab / of Moab | person/place | מואב | 0 | 9 | 14 | Vayera, Vayishlach, Beshalach, Chukat, Balak, Pinchas, Matot, Masei, Devarim, Ki Tavo, Ha’azinu, V’Zot HaBerachah | ✅ |
| מְהֵיטַבְאֵל | Mehetabel | person | מהיטבאל | 23 | 0 | 0 | Vayishlach | ✅ |
| תַּלְמַי | Talmai | person | תלמי | 0 | 23 | 0 | Sh’lach | ✅ |
| נַחֲלִיאֵל | Nahaliel | place | נחליאל | 0 | 23 | 0 | Chukat | ✅ |
| סֻכּוֹת | Succoth | place | סכות | 0 | 0 | 22 | Vayishlach, Bo, Beshalach, Masei | ⚠️ homograph, not counted: in Israel סכות is an Arabic name, not Succoth |
| קְטוּרָה | Keturah | person | קטורה | 21 | 0 | 0 | Chayei Sarah | ✅ |
| אֲחִיהוּד | Ahihud | person | אחיהוד | 0 | 21 | 0 | Masei | ✅ |
| מַהֲלַלְאֵל | Mahalalel | person | מהללאל | 0 | 20 | 0 | Bereshit | ✅ |
| רֹדָן | Dedan | person | רדן | 0 | 0 | 20 | Chayei Sarah | ⚠️ homograph, not counted: in Israel רדן is an Arabic name |
| וָהֵב | Waheb | place | והב | 0 | 0 | 20 | Chukat | ⚠️ homograph, not counted: in Israel והב is the Arabic name Wahb |
| יֶ֫רֶד | Jared | person | ירד | 0 | 19 | 0 | Bereshit | ✅ |
| צוּרִישַׁדָּ֑י | Zurishaddai | person | צורישדי | 0 | 19 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| אַסִּיר | Assir | person | אסיר | 0 | 0 | 18 | Va’era | ⚠️ homograph, not counted: אסיר is also the Arabic name Asir. |
| חֶרְמוֹן | Mount Hermon | place | חרמון | 0 | 18 | 0 | Devarim, Vaetchanan | ✅ |
| שֵׁת | Seth | person | שת | 0 | 17 | 0 | Bereshit, Balak | ✅ |
| גְּרָר | Gerar | place | גרר | 0 | 17 | 0 | Noach, Vayera, Toldot | ✅ |
| פְּדָהצוּר | Pedahzur | person | פדהצור | 0 | 17 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| נִמְרָה | Nimrah | place | נמרה | 6 | 0 | 11 | Matot | ⚠️ homograph, not counted: in Israel נמרה is mostly the Arabic name Nimra |
| אֲבִיאָסָף | Abiasaph | person | אביאסף | 0 | 16 | 0 | Va’era | ✅ |
| שֶׁ֫לֶף | Sheleph | person | שלף | 0 | 15 | 0 | Noach | ✅ |
| חֶמְדָּן | Hemdan | person | חמדן | 0 | 0 | 15 | Vayishlach | ⚠️ homograph, not counted: in Israel חמדן is the Arabic name Hamdan |
| שִׁמְעִי | Shimei | person | שמעי | 0 | 15 | 0 | Va’era, Bamidbar | ✅ |
| עַמִּישַׁדָּ֑י | Ammishaddai | person | עמישדי | 0 | 15 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| הֹר | Mount Hor | place | הור, הר | 0 | 9 | 6 | Chukat, Masei, Ha’azinu | ⚠️ homograph, not counted: Har and Hor are not names from Mount Hor |
| בָּשָׁן | Bashan | place | בשן | 0 | 15 | 0 | Chukat, Matot, Devarim, Vaetchanan, Ki Tavo, Ha’azinu, V’Zot HaBerachah | ✅ |
| עַ֫יִן | Ain | place | עין | 15 | 0 | 0 | Masei | ⚠️ homograph, not counted: not clearly a name from Ain |
| פְּרָת | Euphrates | place | פרת | 6 | 8 | 0 | Bereshit, Lech Lecha, Devarim, Eikev | ✅ |
| פְּנוּאֵל | Peniel | place | פנואל | 0 | 14 | 0 | Vayishlach | ✅ |
| אֶפְרָ֫תָה | Ephrath | person/place | אפרתה | 14 | 0 | 0 | Vayishlach, Vayechi | ✅ |
| עֵיבָל | Ebal / Mount Ebal | person/place | עיבל | 7 | 7 | 0 | Vayishlach, Re’eh, Ki Tavo | ✅ |
| שְׂרוּג | Serug | person | שרוג | 0 | 0 | 13 | Noach | ⚠️ homograph, not counted: The 13 babies spelled שרוג are girls in Muslim families: almost certainly the Arabic name Shuruq. |
| הֲדוֹרָם | Hadoram | person | הדורם | 0 | 13 | 0 | Noach | ✅ |
| אֱדוֹם | Edom | person | אדום | 5 | 8 | 0 | Toldot, Vayishlach, Beshalach, Chukat, Balak, Masei | ✅ |
| לִבְנִי | Libni | person | לבני | 0 | 13 | 0 | Va’era, Bamidbar | ✅ |
| דְּעוּאֵל | Deuel | person | דעואל | 0 | 13 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| סוֹדִי | Sodi | person | סודי | 0 | 13 | 0 | Sh’lach | ✅ |
| אֱוִי | Evi | person | אוי | 13 | 0 | 0 | Matot | ⚠️ homograph, not counted: the girls spelled אוי are Evi or Avi, not the Midianite king |
| מוֹסֵרָה | Moserah | place | מוסרה | 0 | 0 | 13 | Eikev | ⚠️ homograph, not counted: in Israel מוסרה is an Arabic name |
| אֱלִיפַז | Eliphaz | person | אליפז | 0 | 12 | 0 | Vayishlach | ✅ |
| בֶּ֫רֶד | Bered | place | ברד | 0 | 11 | 0 | Lech Lecha | ✅ |
| קֵ֑דְמָה | Kedemah | person | קדמה | 11 | 0 | 0 | Chayei Sarah | ✅ |
| שׁוּעַ | Shua | person | שוע | 0 | 11 | 0 | Vayeshev | ✅ |
| אֱלִיצָפָן | Elizaphan | person | אליצפן | 0 | 11 | 0 | Va’era, Shemini, Bamidbar, Masei | ✅ |
| סוּסִי | Susi | person | סוסי | 6 | 0 | 5 | Sh’lach | ⚠️ homograph, not counted: the girls spelled סוסי are Susie |
| הֶ֫בֶל | Abel | person | הבל | 0 | 10 | 0 | Bereshit | ✅ |
| בְּתוּאֵל | Bethuel | person | בתואל | 0 | 10 | 0 | Vayera, Chayei Sarah, Toldot | ✅ |
| מְדָן | Medan | person | מדן | 0 | 10 | 0 | Chayei Sarah | ✅ |
| אֲחִירָם | Ahiram | person | אחירם | 0 | 10 | 0 | Pinchas | ✅ |
| מִתְקָה | Mithkah | place | מתקה | 10 | 0 | 0 | Masei | ✅ |
| עֵ֫בֶר | Eber | person | עבר | 0 | 9 | 0 | Noach, Balak | ✅ |
| גֹּ֫מֶר | Gomer | person | גומר | 0 | 0 | 9 | Noach | ⚠️ homograph, not counted: The 9 babies spelled גומר are all in Muslim families: a different, Arabic name. |
| לוּדִי | Ludim | place | לודי | 0 | 0 | 9 | Noach | ⚠️ homograph, not counted: in Israel לודי is a Christian Arab name |
| מֵשָׁא | Massa / Mesha | person/place | משא | 9 | 0 | 0 | Noach, Chayei Sarah | ⚠️ homograph, not counted: the girls spelled משא are Masha |
| עַלְיָן | Alvan | person | עלין | 9 | 0 | 0 | Vayishlach | ⚠️ homograph, not counted: the girls spelled עלין are Elin or Alin, not the Horite Alvan |
| עִירָם | Iram | person | עירם | 0 | 9 | 0 | Vayishlach | ✅ |
| חֵלֹן | Helon | person | חלן | 9 | 0 | 0 | Bamidbar, Nasso, Beha’alotcha | ⚠️ homograph, not counted: the girls spelled חלן are not Helon, a man of Zebulun |
| קְמוּאֵל | Kemuel | person | קמואל | 0 | 8 | 0 | Vayera, Masei | ✅ |
| עֶפְרוֹן | Ephron | person | עפרון | 0 | 8 | 0 | Chayei Sarah, Vayechi | ✅ |
| יַעְלָם | Jalam | person | יעלם | 8 | 0 | 0 | Vayishlach | ⚠️ homograph, not counted: the girls spelled יעלם are not Jalam, a son of Esau |
| מָכִיר | Machir | person | מכיר | 0 | 8 | 0 | Vayechi, Pinchas, Matot, Masei, Devarim | ✅ |
| דִּיבֹן | Dibon | place | דיבון | 0 | 8 | 0 | Chukat, Matot, Masei | ✅ |
| אַשּׁוּר | Assyria | person/place | אשור | 0 | 7 | 0 | Bereshit, Noach, Chayei Sarah, Balak | ✅ |
| בָּבֶ֫ל | Babylon | place | בבל | 0 | 7 | 0 | Noach | ✅ |
| עֵ֫שֶׂק | Esek | place | עשק | 0 | 0 | 7 | Toldot | ⚠️ homograph, not counted: in Israel עשק is an Arabic name |
| מִזָּה | Mizzah | person | מזה | 7 | 0 | 0 | Vayishlach | ⚠️ homograph, not counted: the girls spelled מזה are not Mizzah, a grandson of Esau |
| אָטָד | Atad | place | אטד | 0 | 7 | 0 | Vayechi | ✅ |
| יֶ֫תֶר | Jethro | person | יתר | 0 | 7 | 0 | Shemot | ✅ |
| יָבָל | Jabal | person | יבל | 0 | 6 | 0 | Bereshit | ✅ |
| סַבְתָּה | Sabtah | person | סבתה | 0 | 0 | 6 | Noach | ⚠️ homograph, not counted: The 6 babies spelled סבתה are in Muslim families: likely a different name. |
| עֲמֹרָה | Gomorrah | place | עמרה | 0 | 0 | 6 | Noach, Lech Lecha, Vayera, Nitzavim, Ha’azinu | ⚠️ homograph, not counted: in Israel עמרה is the Arabic name Amra, not Gomorrah |
| יְמוּאֵל | Jemuel | person | ימואל | 0 | 6 | 0 | Vayigash, Va’era | ✅ |
| חֹרֵב | Horeb | place | חורב | 0 | 6 | 0 | Shemot, Beshalach, Ki Tisa, Devarim, Vaetchanan, Eikev, Shoftim, Ki Tavo | ✅ |
| מַסָּה | Massah | place | מסה | 0 | 0 | 6 | Beshalach, Vaetchanan, Eikev, V’Zot HaBerachah | ⚠️ homograph, not counted: in Israel מסה is an Arabic name |
| דִּבְרִי | Dibri | person | דברי | 6 | 0 | 0 | Emor | ⚠️ homograph, not counted: the girls spelled דברי are Dvori, not Dibri |
| שְׁלֻמִיאֵל | Shelumiel | person | שלומיאל | 0 | 6 | 0 | Bamidbar, Nasso, Beha’alotcha | ✅ |
| מְתוּשֶׁ֫לַח | Methuselah | person | מתושלח | 0 | 5 | 0 | Bereshit | ✅ |
| רִיפַת | Riphath | person | ריפת | 0 | 5 | 0 | Noach | ✅ |
| צִפּוֹר | Zippor | person | צפור | 5 | 0 | 0 | Balak | ✅ |
| אׇזְנִי | Ozni | person | אזני | 5 | 0 | 0 | Pinchas | ⚠️ homograph, not counted: the girls spelled אזני are not Ozni, a son of Gad |
