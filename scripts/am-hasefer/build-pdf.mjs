// Builds the two-page PDF (public/am-hasefer/am-hasefer-two-pager.pdf) and the share image
// (public/og/am-hasefer.jpg) for /am-hasefer, from src/data/am-hasefer/trail.json.
// Run: node scripts/am-hasefer/build-pdf.mjs   (uses the preinstalled Playwright Chromium)
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const logo = 'data:image/png;base64,' + readFileSync(join(root, 'public/images/logo.png')).toString('base64');
const data = JSON.parse(readFileSync(join(root, 'src/data/am-hasefer/trail.json'), 'utf8'));

// Short lines for the PDF timeline, in trail order (keyed by year label).
const short = {
  'Tannaitic': ['Vayikra Rabbah 35:6', 'הַסַּיִּף וְהַסֵּפֶר: the sword and the book came down bound together. The idea without the label.'],
  'c. 610–632': ['Qur’an 3:64, 29:46', 'أهل الكتاب, ahl al-kitāb, about thirty times: Jews and Christians (and Sabians) as scriptured communities. A category, not praise.'],
  '933': ['Saadia, Emunot ve-De’ot III:7', 'אין אומתנו אומה אלא בתורותיה: “our nation is a nation only by its Torahs.” Written in Arabic, under Islam.'],
  'Middle Ages': ['Judeo-Arabic; Hottinger 1651', 'Jews writing Arabic use אהל אלכתאב for Jews and Christians alike: the Muslims’ term, not a Hebrew name.'],
  '1840 / 1854': ['Heine, Ludwig Börne (1840); Geständnisse (1854)', '“Wenn ich nicht irre, war es Mahomet, welcher die Juden »das Volk des Buches« nannte”: if I am not mistaken, it was Muhammad who called the Jews the people of the book. Later: the Bible as their “portatives Vaterland.”'],
  '1864–1893': ['Before Ahad Ha’am', 'Google Books lists עם הספר in 1860s–90s Hebrew press volumes, but Ma’agarim has no name-use before 1890.'],
  '1885–1890': ['English', 'Hughes’ Dictionary of Islam (1885); Rabbi Maurice Harris, The People of the Book: A Bible History (NY, 1890).'],
  '1894': ['Ahad Ha’am, “Torah she-ba-Lev”', '“Our misfortune is that we are not a literary people but a people of the book.” The first Hebrew use in Ma’agarim.'],
  '1896–1904': ['Rav Kook, LeNevukhei HaDor 48', '“Israel, the people of the book, is truly great in ideas.” The earliest rabbinic use in Sefaria.'],
  '1899': ['Berdyczewski, “Zikna u-Vaḥrut”', 'The “terrible fossilization of the people of the book”: Ahad Ha’am’s diagnosis, turned on him.'],
  '1903': ['Ahad Ha’am, Al Parashat Derakhim II', '“I too complained of our being ‘the people of the book.’” The phrase now carries his name.'],
  '1912': ['Mendele, Ha-Avot ve-ha-Banim', 'Hebrew made Israel, after exile, “a people: the people of the book.” Praise.'],
  '1912–1928': ['Rav Amiel, Darkah shel Torah 6:11', '“The people does not hold the book; the book holds the people.”'],
  '1938–1942': ['Rav Amiel, LeNevukhei HaTekufah 2:13', 'Quotes the “spiritual nationalists”: be not a “people of the book” enslaved to dead letters, but a people of a living literature. His answer: “Not one bit of it!”'],
  'written 1910–1950, pub. 1953': ['Rav Uziel, Hegyonei Uziel VIII 3:5', '“I do not agree with Ahad Ha’am … we are and always will be the people of the book and of a literature.”'],
  '1943': ['Rav Teichtal, Em HaBanim Semecha', '“The Arab sage called us the people of the book” (והחכם הערבי כינה אותנו בשם עם הספר).'],
  '1950s–2000s': ['Brand and badge', 'Am HaSefer, the Tel Aviv publisher; Rabbi Sacks: “the alphabet gave birth to the book, and so to the people of the book.”'],
  '6 Dec 2026': ['Rav Asher Weiss', '“I think it comes from an Islamic source, but it is a definitive definition of the Jewish people.”'],
};
const kindColor = { pun: '#78716c', idea: '#b45309', islam: '#047857', europe: '#0369a1', hebrew: '#6d28d9', claim: '#b91c1c' };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rtlWrap = (s) => esc(s).replace(/([֐-ۿ][֐-ۿ\s״׳"'’,.:\-]*[֐-ۿ״])/g, '<span class="he" dir="rtl">$1</span>');

const rows = data.trail.map((t) => {
  const [who, line] = short[t.year] || [t.ref, t.title];
  return `<tr><td class="yr" style="border-left:3px solid ${kindColor[t.kind]}">${esc(t.year.replace('written 1910–1950, pub. 1953', '1953'))}</td><td><b>${esc(who)}</b>${t.status === 'lead' ? ' <span class="lead">lead</span>' : ''}<br>${rtlWrap(line)}</td></tr>`;
}).join('');


const css = `
@page { size: A4; margin: 13mm 14mm 12mm; }
* { box-sizing: border-box; }
body { font-family: 'Liberation Serif', 'FreeSerif', serif; color: #1c1917; font-size: 9pt; line-height: 1.3; margin: 0; }
.he { font-family: 'FreeSerif', serif; font-size: 1.08em; unicode-bidi: isolate; }
h1 { font-size: 21pt; line-height: 1.1; margin: 0 0 3pt; }
.kick { font: 7.5pt 'Liberation Sans', sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #78716c; margin-bottom: 4pt; }
h2 { break-after: avoid; font: bold 11pt 'Liberation Sans', sans-serif; margin: 9pt 0 4pt; color: #7f1d1d; text-transform: uppercase; letter-spacing: .05em; }
.quote { border-left: 3pt solid #b91c1c; padding: 4pt 8pt; background: #fef2f2; margin: 6pt 0; font-style: italic; }
.verdict { border: 1pt solid #d6d3d1; border-radius: 6pt; padding: 6pt 9pt; margin: 6pt 0; }
.verdict p { margin: 3pt 0; }
table { width: 100%; border-collapse: collapse; }
td { vertical-align: top; padding: 1.8pt 5pt; border-bottom: .5pt solid #e7e5e4; }
td.yr { width: 22mm; font: bold 8pt 'Liberation Sans', sans-serif; white-space: nowrap; }
.lead { font: 6.5pt 'Liberation Sans', sans-serif; border: .6pt dashed #78716c; border-radius: 6pt; padding: 0 3pt; color: #57534e; }
.cols3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6pt; }
.q { font-size: 10.5pt; text-align: right; margin: 2pt 0; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; }
.box { break-inside: avoid; border: 1pt solid #d6d3d1; border-radius: 6pt; padding: 6pt 8pt; }
.big { font-size: 17pt; font-family: 'FreeSerif', serif; }
.pull { font-family: 'FreeSerif', serif; font-size: 15pt; text-align: center; margin: 4pt 0 2pt; }
.small { font-size: 8.2pt; color: #44403c; }
.tr { font-size: 9pt; font-style: italic; color: #1c1917; margin: 3pt 0 0; }
.note { font-size: 7.8pt; color: #57534e; margin: 4pt 0 0; padding-top: 3pt; border-top: 1px dashed #d6d3d1; }
.lbl { font: 700 6.5pt 'Liberation Sans',sans-serif; letter-spacing: .12em; text-transform: uppercase; color: #991b1b; font-style: normal; margin-right: 3pt; }
ul { margin: 3pt 0; padding-left: 13pt; } li { margin: 1.5pt 0; }
.foot { font: 7.5pt 'Liberation Sans', sans-serif; color: #78716c; margin-top: 6pt; border-top: .5pt solid #d6d3d1; padding-top: 4pt; display: flex; gap: 6pt; align-items: center; }
.foot img { width: 18pt; height: 18pt; }
.head { display: flex; justify-content: space-between; align-items: center; gap: 10pt; }
.logo { width: 46pt; height: 46pt; flex: none; }
.page2 { }
`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="head"><div>
<div class="kick">A word history · theothermatthewmiller.com/am-hasefer · 10 December 2026</div>
<h1>Am HaSefer: Did “People of the Book” Come from Islam?</h1>
</div><img class="logo" src="${logo}" alt="The Other Matthew Miller"></div>
<div class="quote">“So yes, we are the people of the book, <i>am ha-sefer</i>. I don’t know where this description comes from; I think it comes from an Islamic source, but it is a definitive definition of the Jewish people.”<br><span style="font-style:normal" class="small">Rav Asher Weiss, <i>When to Light Neiros Chanukah</i>, first night of Chanukah, 6 December 2026 (TorahAnytime 497162, 28:12)</span></div>
<div class="verdict">
<p><b>The words are Islamic.</b> The Qur’an’s <i>ahl al-kitāb</i>, “people of the scripture,” about thirty times over, names Jews and Christians (and Sabians) as communities with a revealed book. It is a category and later a legal status, not praise for one nation.</p>
<p><b>Hebrew took the name late, and first as a complaint.</b> Ma’agarim, the Academy of the Hebrew Language’s corpus, has no use of <span class="he" dir="rtl">עם הספר</span> as a name for the Jews before 1890. Its earliest is Ahad Ha’am, 1894: “our misfortune is that we are not a literary people but a people of the book.” The phrase was already current in Europe: Heine wrote in 1840, “if I am not mistaken, it was Muhammad who called the Jews ‘the people of the book’” (English Jewish titles followed by 1890). Berdyczewski turned it on him; Rav Kook (1896–1904), Mendele (1912) and Rav Amiel (1912–28) claimed it back as praise.</p>
<p><b>The idea is older and Jewish.</b> “The sword and the book came down bound together” (Midrash); “our nation is a nation only by its Torahs” (Saadia, 933). Rav Weiss is right on both counts. In 1943 Rav Teichtal had already written it down: <span class="he" dir="rtl">״והחכם הערבי כינה אותנו בשם עם הספר״</span>, “the Arab sage called us the people of the book.”</p>
</div>
<h2>The trail</h2>
<table>${rows}</table>

<div class="page2">
<h2>The rabbi who said it first</h2>
<div class="box">
<div class="pull" dir="rtl">והחכם הערבי כינה אותנו בשם ״עם הספר״<br>וחכמי שאר האומות קוראים אותנו בשם ״עם הרוח״</div>
<p style="text-align:center;margin:2pt 0" class="small">“The Arab sage called us ‘the people of the book,’ and the sages of the other nations call us ‘the people of the spirit.’”<br>Rabbi Yisachar Shlomo Teichtal, <i>Em HaBanim Semecha</i>, preface (Budapest, 1943)</p>
<p class="small" style="margin:4pt 0 0">Teichtal is arguing against a purely national Jewish identity: “our people is not built on nationality alone … only through the Torah do we become a people.” He knew the name was Muhammad’s, and he used it because it was true, which is Rav Weiss’s point eighty-three years later. His pairing is Heine’s from 1840: Muhammad’s “people of the book” beside Hegel’s “people of the spirit.”</p>
</div>
<h2>Heine, 1840: he credits Muhammad too</h2>
<div class="box">
<p style="margin:0 0 3pt;font-style:italic">„Wenn ich nicht irre, war es Mahomet, welcher die Juden »das Volk des Buches« nannte, ein Name, der ihnen bis heutigen Tag im Oriente verblieben und tiefsinnig bezeichnend ist.“</p>
<p class="small" style="margin:0 0 3pt">“If I am not mistaken, it was Muhammad who called the Jews ‘the people of the book,’ a name that has stayed with them in the East to this day and is profoundly apt.” Heinrich Heine, <i>Ludwig Börne. Eine Denkschrift</i> (Hamburg, 1840), Book II.</p>
<p class="small" style="margin:0">The writer who made the phrase European already said where it came from. He sets it beside Hegel, “the prophet of the West,” who called the Jews the people of the spirit. In <i>Geständnisse</i> (1854) he adds that the Jews carried the Bible out of the burning Temple and through exile “gleichsam wie ein portatives Vaterland,” like a portable fatherland. Most 19th-century German uses of <i>Volk des Buches</i> are reprints of these two books.</p>
</div>
<h2>The Ahad Ha’am fight: glory or chains?</h2>
<div class="cols3">
<div class="box"><b>The charge · Ahad Ha’am, “Torah she-ba-Lev” (1894)</b><div class="he q" dir="rtl">אסוננו הוא מה שאין אנו עם ספרותי, כי אם – עם הספר</div><p class="tr"><span class="lbl">Translation</span>“Our misfortune is that we are not a literary people, but a people of the book.”</p><p class="note"><span class="lbl">Note</span>He goes on: the people of the book is “the book’s slave,” its soul gone wholly into written words, for two thousand years, not from ancient times. Revival means a living literature.</p></div>
<div class="box"><b>Rav Amiel, LeNevukhei HaTekufah 2:13</b><div class="he q" dir="rtl">לא ״עם הספר״ המשועבד לאותיות מתות, אלא עם ספרות המתפתח לפי רוחו ולבבו – כי לא מינה ולא מקצתה!</div><p class="tr"><span class="lbl">Translation</span>“… not a ‘people of the book’ enslaved to dead letters, but a people of a literature that develops by its own spirit and heart. Not one bit of it!”</p><p class="note"><span class="lbl">Note</span>Everything before “Not one bit of it!” is the slogan of the “spiritual nationalists,” which he quotes in order to reject. They cited the Sages’ enactments, like Hillel’s prozbul, as proof.</p></div>
<div class="box"><b>Rav Uziel, Hegyonei Uziel VIII 3:5</b><div class="he q" dir="rtl">אין אני מודה לדברי אחד העם … עם הספר ועם הספרות</div><p class="tr"><span class="lbl">Translation</span>“I do not agree with Ahad Ha’am’s words … [we are] the people of the book <i>and</i> of a literature.”</p><p class="note"><span class="lbl">Note</span>For Rav Uziel, Jewish literature grows out of the book through interpretation and tradition, which he calls “the key to the Torah of the heart.”</p></div>
</div>
<h2>What changed in translation</h2>
<div class="cols">
<div class="box"><div class="big" dir="rtl">أَهْلُ الْكِتَابِ</div><b>ahl al-kitāb</b><p class="small" style="margin:2pt 0 0"><i>Ahl</i> is household or folk, not nation. It is plural across religions (Jews and Christians), a boundary against the pagans, and in law the basis of protected (dhimmi) status.</p></div>
<div class="box"><div class="big" dir="rtl">עַם הַסֵּפֶר</div><b>am ha-sefer</b><p class="small" style="margin:2pt 0 0"><i>Am</i> is a nation: Jews alone, and the book is the Torah. A classification became a compliment. Rav Amiel turns it once more: “the people does not hold the book; the book holds the people. The Ark carries its carriers.”</p></div>
</div>
<div class="foot"><img src="${logo}" alt=""><span>Full trail, sources and links: theothermatthewmiller.com/am-hasefer · Companion piece: “Does the Taz Mostly Disagree with the Bach?” (/taz-bach) · Texts from Sefaria; dates from Google Books; Ma’agarim; secondary: Ynet, “איך נולד הביטוי עם הספר?”; M. Halbertal, <i>People of the Book</i> (1997).</span></div>
</div>
</body></html>`;

const ogHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;width:1200px;height:630px;background:#1c1917;color:#f5f5f4;font-family:'Liberation Serif',serif;display:flex;flex-direction:column;justify-content:center;padding:0 80px;box-sizing:border-box}
.k{font:22px 'Liberation Sans',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#a8a29e}
h1{font-size:64px;line-height:1.05;margin:14px 0 26px}
.row{display:flex;align-items:center;gap:36px;font-family:'FreeSerif',serif;font-size:64px}
.arr{font-size:44px;color:#f87171} .s{font:26px 'Liberation Sans',sans-serif;color:#d6d3d1;margin-top:28px}
</style></head><body><img src="${logo}" style="position:absolute;top:48px;right:64px;width:120px;height:120px"><div class="k">A word history · after Rav Asher Weiss</div>
<h1>Did “People of the Book”<br>come from Islam?</h1>
<div class="row"><span dir="rtl" style="color:#6ee7b7">أهل الكتاب</span><span class="arr">→</span><span style="font-size:48px;color:#93c5fd">Volk des Buches</span><span class="arr">→</span><span dir="rtl" style="color:#fca5a5">עם הספר</span></div>
<div class="s" style="margin-bottom:0">theothermatthewmiller.com/am-hasefer</div><div class="s" style="margin-top:8px">Qur’an → Heine → Ahad Ha’am, Rav Kook, Rav Amiel · “The Arab sage called us the people of the book” (Teichtal, 1943)</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
mkdirSync(join(root, 'public/am-hasefer'), { recursive: true });
const pdfPath = join(root, 'public/am-hasefer/am-hasefer-two-pager.pdf');
await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, preferCSSPageSize: true });
writeFileSync(join(root, 'scripts/am-hasefer/two-pager.html'), html);
const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await og.setContent(ogHtml, { waitUntil: 'load' });
await og.screenshot({ path: join(root, 'public/og/am-hasefer.jpg'), type: 'jpeg', quality: 88 });
await browser.close();
console.log('wrote', pdfPath, 'and public/og/am-hasefer.jpg');
