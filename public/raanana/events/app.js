const $ = (s) => document.querySelector(s),
  api = "/.netlify/functions/raanana-events";
const he = localStorage.language === "he",
  t = (a, b) => (he ? b : a);
document.documentElement.dir = t("ltr", "rtl");
document.documentElement.lang = t("en", "he");
const paths = {
  bookmark: "M5 3h14v18l-7-5-7 5Z",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6",
  date: "M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4",
  tag: "M3 3h9l10 10-9 9L3 12ZM8 8h.1",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  chat: "M3 21l1.4-5a9.5 9.5 0 1 1 4 4ZM9 7l1 3-1 1q1 3 4 4l1-1 3 1q0 4-5 1T7 9q0-2 2-2",
};
const icon = (name, on = false) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="' +
  (on ? "currentColor" : "none") +
  '"><path d="' +
  paths[name] +
  '"/></svg>';
const esc = (s) =>
  String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const categories = t(
  [
    "All categories",
    "Family",
    "Music",
    "Talks & classes",
    "Stage",
    "Community",
  ],
  ["כל הקטגוריות", "משפחה", "מוזיקה", "הרצאות וחוגים", "במה", "קהילה"],
);
const options = (a) =>
  a.map((v, i) => '<option value="' + i + '">' + v + "</option>").join("");
const day = (n) =>
  new Date(Date.parse(today) + 86400000 * n).toISOString().slice(0, 10);
const today = new Date().toLocaleDateString("sv-SE", {
  timeZone: "Asia/Jerusalem",
});
const fmt = (
  date,
  opt = { weekday: "short", day: "numeric", month: "short" },
) => new Date(date + "T12:00").toLocaleDateString(t("en-GB", "he-IL"), opt);
let rows = [],
  filtered = [],
  limit = 12,
  onlySaved = false;
const saved = new Set(JSON.parse(localStorage.raananaSaved || "[]"));
$("#lang").textContent = t("עברית", "English");
$("#lang").onclick = () => {
  localStorage.language = t("he", "en");
  location.reload();
};
$("#add").textContent = t("＋ Add event", "＋ הוספה");
$("h1").innerHTML = t(
  "What’s on in<br><span>Ra’anana?</span>",
  "מה קורה<br><span>ברעננה?</span>",
);
$("#intro").textContent = t(
  "Local events, all in one place.",
  "כל האירועים בעיר במקום אחד.",
);
$("#search").innerHTML =
  icon("search") +
  '<input type="search" aria-label="Search" placeholder="' +
  t("Search events or venues", "חיפוש אירוע או מקום") +
  '">';
$("#dates").innerHTML =
  icon("date") +
  '<select aria-label="Dates">' +
  options(
    t(
      ["All dates", "Today", "Tomorrow", "This weekend", "Next 7 days"],
      ["כל התאריכים", "היום", "מחר", "סוף השבוע", "שבעת הימים הקרובים"],
    ),
  ) +
  "</select>";
$("#types").innerHTML =
  icon("tag") +
  '<select aria-label="Category">' +
  options(categories) +
  "</select>";
$("#digest").innerHTML = icon("chat") + t("Share this week", "שיתוף השבוע");
$("#more").textContent = t("Show more events", "עוד אירועים");
const modal = $("dialog"),
  article = $("article");
function open(html) {
  article.innerHTML = html;
  modal.showModal();
  modal.scrollTop = 0;
}
$("#close").onclick = () => modal.close();
modal.onclose = () => {
  if (location.hash) history.replaceState(null, "", location.pathname);
};
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
const link = (r) => location.origin + "/raanana/events/#" + r.id;
const whatsapp = (msg) => "https://wa.me/?text=" + encodeURIComponent(msg);
const label = (r) => (he ? r.title : r.en || r.title);
const place = (r) => (he ? r.location : r.enPlace || r.location);
const summary = (r) =>
  [fmt(r.date), r.time, label(r), place(r)].filter(Boolean).join(" · ");
function info(r) {
  return (
    '<span class="tag c' +
    r.category +
    '">' +
    categories[r.category] +
    '</span><h3 dir="auto">' +
    esc(label(r)) +
    '</h3><div class="line">' +
    icon("clock") +
    fmt(r.date) +
    (r.time ? " · " + esc(r.time) : "") +
    '</div><div class="line">' +
    icon("pin") +
    "<bdi>" +
    esc(place(r) || "Ra’anana") +
    "</bdi></div>"
  );
}
function details(r) {
  history.replaceState(null, "", "#" + r.id);
  const a = (url, text, cls = "") =>
    '<a class="button ' +
    cls +
    '" target="_blank" rel="noopener noreferrer" href="' +
    esc(url) +
    '">' +
    text +
    " ↗</a>";
  const date =
    r.date.replaceAll("-", "") +
    (r.time ? "T" + r.time.replace(":", "") + "00" : "");
  const end = new Date(
    Date.parse(r.date + "T" + (r.time || "00:00") + ":00Z") +
      (r.time ? 3600000 : 86400000),
  )
    .toISOString()
    .slice(0, r.time ? 19 : 10)
    .replace(/[-:]/g, "");
  const cal =
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: label(r),
      location: place(r),
      details: link(r),
      dates: date + "/" + end,
      ctz: "Asia/Jerusalem",
    });
  open(
    info(r) +
      "<p>" +
      esc(r.description) +
      "</p><small>" +
      t("Source", "מקור") +
      " · " +
      esc(r.source) +
      '</small><div class="actions">' +
      (r.url ? a(r.url, t("Event details", "פרטי האירוע"), "primary") : "") +
      (r.news ? a(r.news, "Ra’anana News") : "") +
      a(cal, t("Google Calendar", "יומן גוגל")) +
      a(whatsapp(summary(r) + "\n" + link(r)), "WhatsApp") +
      "</div>",
  );
}
function render() {
  $("#saved").innerHTML =
    icon("bookmark", onlySaved) +
    "<span>" +
    t("Saved", "שמורים") +
    "</span>" +
    (saved.size || "");
  $("#saved").ariaLabel = t("Saved", "שמורים");
  $("#saved").classList.toggle("active", onlySaved);
  $("h2").textContent = onlySaved
    ? t("Saved events", "אירועים שמורים")
    : t("Upcoming events", "אירועים קרובים");
  const q = $("#search input").value.trim().toLowerCase(),
    d = +$("#dates select").value,
    c = +$("#types select").value;
  const sat = day(6 - new Date(today).getUTCDay());
  filtered = rows.filter(
    (r) =>
      (!onlySaved || saved.has(r.id)) &&
      (!c || r.category === c) &&
      [
        true,
        r.date === today,
        r.date === day(1),
        r.date <= sat && new Date(r.date).getUTCDay() >= 5,
        r.date < day(7),
      ][d] &&
      [
        r.title,
        r.location,
        r.en,
        r.enPlace,
        r.description,
        categories[r.category],
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  $("#grid").innerHTML =
    filtered
      .slice(0, limit)
      .map(
        (r) =>
          '<div class="card" tabindex="0" role="group"><div class="cover">' +
          (r.image
            ? '<img loading="lazy" alt="" src="' + esc(r.image) + '">'
            : "") +
          '<div class="day">' +
          fmt(r.date, { month: "short" }) +
          "<b>" +
          Number(r.date.slice(-2)) +
          '</b></div><button class="save" aria-label="' +
          t("Save event", "שמירה") +
          '" aria-pressed="' +
          saved.has(r.id) +
          '">' +
          icon("bookmark", saved.has(r.id)) +
          '</button></div><div class="info">' +
          info(r) +
          "</div></div>",
      )
      .join("") ||
    "<p>" +
      t(
        "No matching events. Try another date or category.",
        "אין אירועים מתאימים. נסו תאריך או קטגוריה אחרים.",
      ) +
      "</p>";
  document.querySelectorAll(".card").forEach((card, i) => {
    const r = filtered[i];
    card.onclick = () => details(r);
    card.onkeydown = (e) => {
      if (e.target === card && e.key === "Enter") details(r);
    };
    card.querySelector("button").onclick = (e) => {
      e.stopPropagation();
      saved.has(r.id) ? saved.delete(r.id) : saved.add(r.id);
      localStorage.raananaSaved = JSON.stringify([...saved]);
      render();
    };
  });
  $("#more").hidden = limit >= filtered.length;
}
$("nav").oninput = () => {
  limit = 12;
  render();
};
$("#saved").onclick = () => {
  onlySaved = !onlySaved;
  render();
};
$("#more").onclick = () => {
  limit += 12;
  render();
};
$("#digest").onclick = () => {
  const week = rows.filter((r) => r.date < day(7));
  const picks = [
    ...new Map(
      week
        .slice()
        .reverse()
        .map((r) => [r.date, r]),
    ).values(),
  ].reverse();
  const msg = [
    t("This week in Ra’anana", "השבוע ברעננה"),
    ...picks.map(summary),
    location.origin + "/raanana/events/",
  ].join("\n\n");
  open(
    "<h2>" +
      t("This week’s picks", "השבוע ברעננה") +
      '</h2><p style="white-space:pre-line" dir="auto">' +
      esc(msg) +
      '</p><a class="button primary" target="_blank" href="' +
      esc(whatsapp(msg)) +
      '">WhatsApp ↗</a>',
  );
};
async function post(data) {
  const res = await fetch(api, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw Error();
  return res.json();
}
$("#add").onclick = () => {
  open(
    "<h2>" +
      t("Add an event", "הוספת אירוע") +
      "</h2><p>" +
      t(
        "Paste a public WhatsApp announcement or fill in the fields. Only the fields below the message go to review.",
        "הדביקו הודעה ציבורית מוואטסאפ או מלאו פרטים. רק השדות מתחת להודעה יישלחו לבדיקה.",
      ) +
      '</p><form><textarea rows="3" placeholder="' +
      t("Paste announcement (optional)", "הדבקת הודעה (לא חובה)") +
      '"></textarea><input required maxlength="120" name="title" placeholder="' +
      t("Event name", "שם האירוע") +
      '"><input required maxlength="120" name="location" placeholder="' +
      t("Venue in Ra’anana", "מקום ברעננה") +
      '"><input required name="date" type="date" min="' +
      today +
      '" max="' +
      day(365) +
      '"><input required name="time" type="time"><select required name="category"><option value="">' +
      t("Category", "קטגוריה") +
      "</option>" +
      options(categories).replace(/<option.*?<\/option>/, "") +
      '</select><input type="url" name="url" pattern="https://.*" maxlength="500" placeholder="' +
      t("Public event link (optional)", "קישור ציבורי (לא חובה)") +
      '"><label><input type="checkbox" required>' +
      t(
        "These details can be published. No private contact or group links.",
        "הפרטים מותרים לפרסום ואינם כוללים פרטים אישיים או קישורים לקבוצות.",
      ) +
      '</label><small></small><button class="primary">' +
      t("Submit for review", "שליחה לבדיקה") +
      "</button></form>",
  );
  const f = $("form"),
    fields = f.elements;
  $("textarea").oninput = (e) => {
    const s = e.target.value.trim();
    const date = s.match(/\b(\d{1,2})[./-](\d{1,2})(?:[./-](\d{4}|\d{2}))?\b/);
    if (date) {
      const md =
        "-" + date[2].padStart(2, "0") + "-" + date[1].padStart(2, "0");
      const year = Number(today.slice(0, 4));
      fields.date.value =
        (date[3]
          ? date[3].padStart(4, "2020")
          : year + Number(year + md < today)) + md;
    }
    fields.time.value =
      s.match(/\b\d{1,2}:\d{2}\b/)?.[0].padStart(5, "0") || "";
    fields.namedItem("title").value = s
      .split("\n")[0]
      .replace(/[*_]/g, "")
      .slice(0, 120);
    fields.location.value =
      s
        .match(/(?:📍|venue:|location:|מיקום:|מקום:)\s*([^\n]+)/i)?.[1]
        ?.slice(0, 120) || "";
    fields.url.value =
      s.match(/https:\/\/(?!chat.whatsapp.com|wa.me)\S+/i)?.[0] || "";
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector("button");
    btn.disabled = true;
    try {
      await post({
        ...Object.fromEntries(new FormData(f)),
        category: +fields.category.value,
      });
      open("<h2>" + t("Submitted for review", "נשלח לבדיקה") + "</h2>");
    } catch {
      btn.disabled = false;
      f.querySelector("small").textContent = t(
        "Could not submit. Check the details and try again.",
        "השליחה נכשלה. בדקו את הפרטים ונסו שוב.",
      );
    }
  };
};
async function review(key, action = "list", id) {
  try {
    const list = await post({ action, key, id });
    open(
      "<h2>Review events</h2>" +
        list
          .map(
            ({ path, row: r }) =>
              "<p>" +
              esc(summary(r)) +
              "<br>" +
              esc(r.url) +
              (path.startsWith("live")
                ? "<button>remove</button>"
                : "<button>approve</button><button>reject</button>") +
              "</p>",
          )
          .join(""),
    );
    article
      .querySelectorAll("p")
      .forEach((p, i) =>
        p
          .querySelectorAll("button")
          .forEach(
            (b) =>
              (b.onclick = () => review(key, b.textContent, list[i].row.id)),
          ),
      );
  } catch {
    alert("Review unavailable");
  }
}
const translations = {
  dcbfa5efa3734fdd: [
    "Healthy in Style \u00b7 Fashion and the Environment",
    "Sustainability Center",
  ],
  f2a733d51ff7f6e4: [
    "New Year\u2019s Eve Stand-up with Orna Banai",
    "Yad Labanim Cultural Hall",
  ],
  "59e8e4355a4f739a": [
    "New Year\u2019s Eve Wine & Cheese Tasting",
    "Youth Center \u00b7 Deli Plaza",
  ],
  "55c3bb82aae05667": [
    "Friday for Seniors \u00b7 Stories of the Patriarchs in the Negev",
    "Yad Labanim Auditorium",
  ],
  "38b2fd3f8e084ef0": [
    "Little Sea \u00b7 Object Theatre",
    "Mishkan for Music and Arts",
  ],
  a347a1d7c195ef67: [
    "Saturday for Seniors \u00b7 Panama with Yonit Kimhi",
    "Yad Labanim Cultural Hall",
  ],
  fe8ecbb58176e095: [
    "Little Sea \u00b7 Craft Workshop",
    "Mishkan for Music and Arts \u00b7 Round Room",
  ],
  dccdf091424eb3fb: [
    "Vivaldi\u2019s Four Seasons by 1,000 Candles",
    "Yad Labanim Cultural Hall",
  ],
  ffbf7661a73721b2: [
    "Portrait Painting Workshop",
    "Academix Municipal College",
  ],
  "776f03ff88149111": [
    "Community Storytime \u00b7 Neve Zemer",
    "See event details",
  ],
  "23fea1b9aaa72148": [
    "Community Storytime \u00b7 Lev HaPark",
    "See event details",
  ],
  bae3a1ebbeaa78d3: [
    "An Evening of Nathan Alterman\u2019s Songs",
    "Dan Baruch Center \u00b7 City Archives",
  ],
};
function show(data, offline) {
  const all = [...data.rows, ...(data.community || [])];
  for (const r of all)
    if (translations[r.id]) [r.en, r.enPlace] = translations[r.id];
  for (const n of data.news) {
    const existing = all.find(
      (r) =>
        r.date === n.date &&
        r.time === n.time &&
        (r.title === n.title ||
          (n.id === "arik-einstein-evening-2027" &&
            r.title.includes("אריק איינשטיין"))),
    );
    if (existing)
      Object.assign(existing, {
        en: n.title,
        enPlace: n.location,
        news: n.url,
        description: n.description,
        category: n.id === "arik-einstein-evening-2027" ? 2 : existing.category,
      });
    else all.push({ ...n, category: 5 });
  }
  const unique = new Map();
  for (const r of all)
    if (
      r.date > today ||
      (r.date === today &&
        (!r.time ||
          r.time >=
            new Date().toLocaleTimeString("en-GB", {
              timeZone: "Asia/Jerusalem",
              hour: "2-digit",
              minute: "2-digit",
            }) ||
          location.hash === "#" + r.id))
    )
      unique.set(
        [r.date, r.time, r.title.trim().toLowerCase(), r.location].join("|"),
        r,
      );
  rows = [...unique.values()].sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  $("#notice").textContent = offline
    ? t(
        "Some sources are offline. Check dates with the organizer.",
        "חלק מהמקורות אינם זמינים. בדקו את הפרטים מול המארגנים.",
      )
    : "";
  render();
}
$("#notice").textContent = t("Loading events…", "טוען אירועים…");
$("#more").hidden = true;
const snapshot = fetch("/raanana/events/snapshot.json")
  .then((r) => r.json())
  .catch(() => ({ rows: [], news: [] }));
const live = fetch(api)
  .then((r) => r.json())
  .catch(() => null);
show(await snapshot, false);
const data = await live;
if (data?.rows)
  show(
    { ...data, rows: data.rows.length ? data.rows : (await snapshot).rows },
    data.offline,
  );
else show(await snapshot, true);
const selected = rows.find((r) => r.id === location.hash.slice(1));
if (selected && !modal.open) details(selected);
if (location.hash === "#review") review(prompt("Review key"));
