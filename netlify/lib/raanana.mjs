import { parse } from "node-html-parser";
import { createHash } from "node:crypto";
const base = "https://raanana.smarticket.co.il/";
const months =
  "ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר".split(
    " ",
  );
export function tickets(html) {
  const rows = [];
  for (const item of parse(html).querySelectorAll(".show_cube")) {
    const read = (s) =>
      item.querySelector(s)?.text.replace(/\s+/g, " ").trim() || "";
    const title = read(".details .h2"),
      location = read(".theater_name").replace(/ - חדש$/, "");
    const m = read(".show_date").match(/(\d+) ב([א-ת]+) (\d{4})/),
      time = read(".event-time")
        .match(/\d{1,2}:\d\d/)?.[0]
        .padStart(5, "0");
    const path = item.querySelector("a")?.getAttribute("href");
    if (!title || !path || !time || !m || !months.includes(m[2])) continue;
    const date = [
      m[3],
      String(1 + months.indexOf(m[2])).padStart(2, "0"),
      m[1].padStart(2, "0"),
    ].join("-");
    const url = new URL(path, base);
    if (url.origin !== new URL(base).origin) continue;
    const img = item.querySelector("img")?.getAttribute("data-src");
    const image = img?.startsWith("/uploads/") ? new URL(img, base).href : "";
    const tags = read(".pages") + " " + title;
    const category = /ילדים|משפחה|קטנטנים/.test(tags)
      ? 1
      : /מוזיקה|קונצרט|מופע מוסיק|מוסיקה/.test(tags)
        ? 2
        : /סדנ|חוג|הרצא|מרצה|ספרות/.test(tags)
          ? 3
          : /בידור|הצגה|סטנדאפ/.test(tags)
            ? 4
            : 5;
    rows.push({
      title,
      location,
      date,
      time,
      category,
      url: url.href,
      image,
      source: "Smarticket",
      id: createHash("sha256")
        .update(title + date + time + location)
        .digest("hex")
        .slice(0, 16),
    });
  }
  return [...new Map(rows.map((r) => [r.id, r])).values()];
}
export async function refresh() {
  const response = await fetch(base, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw Error("Unavailable");
  const rows = tickets(await response.text());
  if (!rows.length) throw Error("No dates");
  return rows;
}
