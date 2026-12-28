// Builds the two-page PDF for /shechalak (public/shechalak/shechalak-two-pager.pdf) from
// src/data/shechalak/blessings.json. Run: node scripts/shechalak/build-pdf.mjs
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const logo = 'data:image/png;base64,' + readFileSync(join(root, 'public/images/logo.png')).toString('base64');
const D = JSON.parse(readFileSync(join(root, 'src/data/shechalak/blessings.json'), 'utf8'));
const acts = D.blessings.filter((b) => b.is_act), N = acts.length;
const R = new Map(D.rabbis.map((r) => [r.id, r])), nm = (i) => R.get(i).short;
const eras = [['Talmudic', 'Talmud'], ['19th century', '19th century'], ['Early 20th century', '1900–1939'], ['War and upheaval', '1940s'], ['1948-1967', '1948–1967'], ['Jet age', '1967–1990s'], ['Digital age', '2000 on'], ['Unknown', 'Undated']];
const threads = acts.map((_, i) => { const x = 14 + (i / (N - 1)) * 772, y = 62 + ((i * 37) % 22); return `<path d="M400 0C400 ${26 + ((i * 53) % 16)} ${x} 22 ${x} ${y}"/><circle cx="${x}" cy="${y}" r="3.2"/>`; }).join('');
const count = (k) => acts.reduce((m, e) => m.set(e[k], (m.get(e[k]) ?? 0) + 1), new Map());
const said = count('sayer_id'), got = count('recipient_id');
const top = [...new Set([...said.keys(), ...got.keys()])].filter((i) => !/crowd|unnamed/.test(i) && (said.get(i) ?? 0) + (got.get(i) ?? 0) > 1)
  .sort((a, b) => ((said.get(b) ?? 0) + (got.get(b) ?? 0)) - ((said.get(a) ?? 0) + (got.get(a) ?? 0))).slice(0, 9);
const u = (n) => `<i style="width:${n * 9}px"></i>`;
const views = [
  ['Say it', 'y', [['Rav Ovadia Yosef', 'on one outstanding in Torah and fear of Heaven (Yechaveh Daat 4:16)'], ['Rav Shmuel Wosner', 'if everyone recognises him, like the Rogatchover (Shevet HaLevi 10:13)'], ['Rav Moshe Feinstein', 'on one proficient in all of Shas (reported)'], ['Rav Hershel Schachter', 'on Rav Asher Weiss, for example']]],
  ['Without God’s name', 'h', [['Ben Ish Chai, Kaf HaChaim', '(224:19)'], ['Tzitz Eliezer', '14:37'], ['Peninei Halakhah', 'only when in doubt; otherwise in full (Berakhot 15:18)']]],
  ['Hold back', 'n', [['Arukh HaShulchan', 'nobody defined how great he must be, “therefore people now refrain” (224:6)'], ['Rav Asher Weiss', 'optional, and today “every circle has its own gadol” (Minchat Asher, Corona 53)']]],
];
const css = `@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:9.6pt/1.42 Inter,'Liberation Sans',sans-serif;color:#10253b;-webkit-print-color-adjust:exact}
.p{width:210mm;height:297mm;padding:0 15mm 12mm;position:relative;overflow:hidden;break-after:page}.p:last-child{break-after:auto}
h1,h2,h3,.f{font-family:'Frank Ruhl Libre','Liberation Serif',serif}h1,h2,h3,p{margin:0}h2{font-size:17pt;line-height:1.12;margin:0 0 5pt;color:#03182f}h3{font-size:12.5pt;margin-bottom:3pt;color:#03182f}p{margin-bottom:5pt}
[dir=rtl]{font-family:'Frank Ruhl Libre',FreeSerif,serif}
.hero{background:#03182f;color:#fff;margin:0 -15mm 7mm;padding:9mm 15mm 5mm;text-align:center;position:relative}.hero img{position:absolute;right:13mm;top:8mm;width:21mm}.hero .b{font-size:12pt;color:#a9bfd4}.hero h1{font-size:34pt;line-height:1.15}.hero .s{font-size:15pt;color:#ff9a7a;margin-bottom:3mm}
.hero svg{display:block;width:100%;height:23mm}.hero path{fill:none;stroke:#ff5a2b;stroke-width:.8;opacity:.75}.hero circle{fill:#ffd9c9}
.lead{font-size:11.4pt;margin-bottom:8mm}
.chain{display:grid;grid-template-columns:1fr .85fr 1.15fr .85fr 1fr;align-items:center;margin:3mm 0 5mm;text-align:center;font-size:8.4pt;line-height:1.3}.face{background:#e4edf5;border-radius:6pt;padding:7pt 4pt}.face b{display:block;font:700 11.5pt/1.15 'Frank Ruhl Libre',serif;margin-bottom:2pt}.face.m{background:#d93c10;color:#fff}.ar{padding:0 5pt}.ar b{display:block}.ar svg{width:100%;height:9pt;display:block;margin-bottom:2pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:9mm;margin-bottom:5mm}.three{display:grid;grid-template-columns:repeat(3,1fr);gap:7mm}.two>div,.three>div{border-top:2pt solid #d93c10;padding-top:5pt}.three>div{border-top:1pt solid #a9bfd4}.q{font-size:15pt;line-height:1.3;margin-bottom:3pt;color:#03182f}
table{width:100%;border-collapse:collapse;margin:2mm 0 2mm}th,td{text-align:left;padding:4pt 8pt 4pt 0;border-bottom:.5pt solid #b9c9d8;vertical-align:top}thead th{color:#b8300a}tbody th{font-weight:600;width:34%}.hl th,.hl td{background:#ffe6dd}.hl th{padding-left:6pt}
.n{font-size:7.9pt;color:#4a6078}.bar{display:flex;justify-content:space-between;align-items:center;background:#03182f;color:#fff;margin:0 -15mm 5mm;padding:3mm 15mm}.bar img{width:12mm}.bar .f{font-size:14pt}
.dots{display:grid;grid-template-columns:23mm 1fr;row-gap:3.1pt;font-size:8.8pt;align-items:center}.dots span:nth-child(even){display:flex;gap:2.4pt}.dots i{width:8.4pt;height:8.4pt;border-radius:50%;background:#e8491a}
.tb{display:grid;grid-template-columns:1fr auto 1fr;gap:3pt 7pt;font-size:8.8pt;align-items:center;text-align:center}.tb span{display:flex;gap:4pt;align-items:center}.tb .l{justify-content:flex-end}.tb i{height:7pt;background:#3f86bd;display:block}.tb .r i{background:#e8491a}
.v>div{border-top-width:2.5pt}.v .y{border-color:#d93c10}.v .h{border-color:#d9a514}.v .nn{border-color:#3f6f99}.v p{font-size:8.9pt;margin-bottom:4pt;line-height:1.35}.sec{margin-bottom:4mm}
.ft{position:absolute;left:15mm;right:15mm;bottom:8mm;font-size:7.6pt;color:#4a6078;display:flex;justify-content:space-between;border-top:.5pt solid #b9c9d8;padding-top:4pt}`;
const arrow = (l, dash) => `<svg viewBox="0 0 100 12" preserveAspectRatio="none"><g ${l ? 'transform="translate(100 0) scale(-1 1)"' : ''}><path d="M0 6H92" stroke="#d93c10" stroke-width="2.2" ${dash ? 'stroke-dasharray="6 4"' : ''}/><path d="M90 0L100 6L90 12z" fill="#d93c10"/></g></svg>`;
const foot = (n) => `<div class="ft"><span>theothermatthewmiller.com/shechalak: every source, the network and the map</span><span>A study, not a ruling · ${n} of 2</span></div>`;
const html = `<!doctype html><html><head><meta charset="utf-8"><title>Who Said Shechalak on Whom?</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Frank+Ruhl+Libre:wght@400;700&display=swap" rel="stylesheet"><style>${css}</style></head><body>
<div class="p"><div class="hero"><img src="${logo}" alt=""><div class="b" dir="rtl">ברוך אתה ה׳ אלקינו מלך העולם</div><h1 dir="rtl">שחלק מחכמתו ליראיו</h1><div class="s f">Who said it on whom?</div><svg viewBox="0 0 800 90" preserveAspectRatio="none">${threads}</svg></div>
<p class="lead">On seeing a great Torah scholar, you bless God “who shared His wisdom with those who fear Him” (Berakhot 58a; Orach Chaim 224:6). I collected every recorded time someone did: <b>${N} sayings, ${D.designations.length} rulings, ${D.refusals.length} refusals.</b> The best question in the pile is about someone living.</p>
<h2>Do you say it on Rav Asher Weiss?</h2><p>Rav Hershel Schachter’s son asked him. He gave two answers in what reads as a single conversation.</p>
<div class="chain"><div class="face"><b>The Rav</b>Rav Yosef Dov Soloveitchik</div><div class="ar">${arrow(1)}<b>Said it</b>each year, after the summer</div><div class="face m"><b>Rav Hershel Schachter</b>Rosh yeshiva, RIETS</div><div class="ar">${arrow(0, 1)}<b>Ruled: say it</b>“one should bless”</div><div class="face"><b>Rav Asher Weiss</b>Author of Minchat Asher</div></div>
<div class="two"><div><h3>First: say it</h3><div class="q" dir="rtl">יש לברך</div><p>Rav Shlomo Aviner reports this in the name of the son, Rav Shay Schachter. Rabbi Aryeh Lebowitz independently recalls Rav Schachter telling students to say it on Rav Weiss after not seeing him for a long time.</p></div><div><h3>Then: if so, don’t</h3><div class="q" dir="rtl">אם כן, נראה שאין לברך, כי ספק ברכות להקל</div><p>But the asker talks Torah with Rav Weiss every week or two, and is not so moved when he arrives. “<b>If so</b>, it seems one should not bless, because in doubt about blessings we are lenient.”</p></div></div>
<h3>What kind of blessing is it?</h3>
<table><thead><tr><th></th><th>Honor for the Torah</th><th>Praise at being moved</th></tr></thead><tbody><tr><th>You can’t tell how great he is</th><td>Say it. Honor is still due.</td><td>Perhaps not.</td></tr><tr><th>He has forgotten his learning</th><td>Honor him still.</td><td>No blessing.</td></tr><tr><th>Out loud?</th><td>Yes. Honor should be visible.</td><td>Not required.</td></tr><tr class="hl"><th>“I’m not so moved that he’s coming”</th><td>Makes no difference.</td><td><b>Then don’t: Rav Schachter’s answer</b></td></tr></tbody></table>
<p class="n">The two sides are from Rabbi Lebowitz’s shiur (YUTorah 980926, 2020). Applying them to Rav Schachter’s two answers is my inference. Rav Aviner’s report is hearsay (“I heard”), read in search excerpts; check the original before quoting. I found no source for anyone saying it on Rav Schachter himself.</p>${foot(1)}</div>
<div class="p"><div class="bar"><span class="f">Who said it on whom?</span><img src="${logo}" alt=""></div>
<div class="two sec"><div><h2>${N} sayings</h2><div class="dots">${eras.map(([k, l]) => `<span>${l}</span><span>${'<i></i>'.repeat(acts.filter((e) => e.era === k).length)}</span>`).join('')}</div><p class="n" style="margin-top:5pt">More recent cases may only mean more was written down.</p></div>
<div><h2>Said and received</h2><div class="tb"><span class="l n">said it</span><b></b><span class="r n">received it</span>${top.map((i) => `<span class="l">${said.get(i) ? said.get(i) + u(said.get(i)) : ''}</span><b>${nm(i)}</b><span class="r">${got.get(i) ? u(got.get(i)) + got.get(i) : ''}</span>`).join('')}</div></div></div>
<div class="sec"><h2>Do we still say it?</h2><div class="three v">${views.map(([t, c, l]) => `<div class="${c === 'n' ? 'nn' : c}"><h3>${t}</h3>${l.map(([a, b]) => `<p><b>${a}</b> ${b}</p>`).join('')}</div>`).join('')}</div></div>
<div class="sec"><h2>How they took it</h2><div class="three"><div><div class="q" dir="rtl">״שחלק מחכמתו״, מילא, אבל ״ליראיו״?</div><p><b>Rav Elyashiv:</b> “His wisdom, fine. But ‘those who fear Him’?”</p></div><div><div class="q" dir="rtl">זו ברכה לבטלה ולא עניתי עליה אמן</div><p><b>Rav Avraham Shapira:</b> “A blessing in vain, and I did not answer Amen.” Rav Mordechai Eliyahu, beside him, called “Amen v’Amen.”</p></div><div><div class="q f">Amen, and not in vain</div><p><b>The Chazon Ish</b> to a stranger, in paraphrase: he believed it could be said, so it could.</p></div></div></div>
<div class="sec"><h2>Shared, not given</h2><div class="two" style="margin:0"><div><div class="q" dir="rtl">כל שאתה אומר חלק צריך אתה לדעת ממי נחלק</div><p><b>Taz</b> (224:1): “Whenever you say ‘a share,’ you have to know what it was shared from.” On the wise of the nations God <i>gave</i>; a gift leaves the giver. A share still belongs to the whole.</p></div><div><div class="q" dir="rtl">שישבח ויתן תודה לה׳ שיש צדיק כזה בדור</div><p><b>Tiferet Shlomo</b> (Ki Tavo): thank God “that there is such a tzaddik in the generation.” The Seer of Lublin, he says, spent an hour a day for sixteen years thanking God for Rav Levi Yitzchak of Berditchev.</p></div></div></div>
<h2>Talk about it</h2><p>On whom would you say it today? Would you say it on someone your friends don’t revere? If you feel nothing, is that a fact about him or about you?</p>${foot(2)}</div></body></html>`;
const b = await chromium.launch(), p = await b.newPage();
await p.setContent(html, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
mkdirSync(join(root, 'public/shechalak'), { recursive: true });
await p.pdf({ path: join(root, 'public/shechalak/shechalak-two-pager.pdf'), printBackground: true, preferCSSPageSize: true });
console.log('content bottoms (must be under footers):', await p.evaluate(() => [...document.querySelectorAll('.p')].map((x) => { const f = x.querySelector('.ft').getBoundingClientRect().top; return Math.round(f - x.children[x.children.length - 2].getBoundingClientRect().bottom); })));
await b.close();
