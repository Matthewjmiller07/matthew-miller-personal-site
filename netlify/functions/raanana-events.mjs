import { getStore } from "@netlify/blobs";
import { refresh } from "../lib/raanana.mjs";
import news from "../../src/data/raanana-events/events.json" with { type: "json" };
const reply = (data, status = 200, cache = false) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": cache ? "public, max-age=60" : "no-store",
      "Netlify-CDN-Cache-Control": cache
        ? "public, s-maxage=900, stale-while-revalidate=3600"
        : "no-store",
    },
  });
export default async (req) => {
  if (req.method === "GET") {
    let community = [],
      offline = false,
      rows = [];
    try {
      const db = getStore("raanana");
      const { blobs } = await db.list({ prefix: "live/" });
      community = (
        await Promise.all(blobs.map((b) => db.get(b.key, { type: "json" })))
      ).filter(Boolean);
    } catch {
      offline = true;
    }
    try {
      rows = await refresh();
    } catch {
      offline = true;
    }
    return reply({ rows, news, community, offline }, 200, !offline);
  }
  if (
    req.method !== "POST" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 405);
  const db = getStore({ name: "raanana", consistency: "strong" });
  const body = await req.json().catch(() => null);
  if (!body) return reply({}, 400);
  if (body.action) {
    const key = await db.get("review-key");
    if (!key || body.key !== key) return reply({}, 403);
    if (
      ["approve", "reject", "remove"].includes(body.action) &&
      /^[a-f0-9-]{36}$/.test(body.id)
    ) {
      const path = "pending/" + body.id;
      if (body.action === "approve") {
        const row = await db.get(path, { type: "json" });
        if (row) await db.setJSON("live/" + body.id, row);
      }
      await db.delete(body.action === "remove" ? "live/" + body.id : path);
    }
    const { blobs } = await db.list();
    return reply(
      await Promise.all(
        blobs
          .filter((b) => /^(pending|live)\//.test(b.key))
          .map(async (b) => ({
            path: b.key,
            row: await db.get(b.key, { type: "json" }),
          })),
      ),
    );
  }
  const { title, date, time, location, category, url } = body;
  if (
    ![title, location].every(
      (x) => typeof x === "string" && x.trim() && x.length <= 120,
    ) ||
    typeof url !== "string" ||
    url.length > 500 ||
    typeof date !== "string" ||
    typeof time !== "string" ||
    /https:\/\/(chat\.whatsapp\.com|wa\.me)\//i.test(url) ||
    (url && !/^https:\/\/[^\s]+$/.test(url)) ||
    !/^20\d\d-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    Date.parse(date) < Date.now() - 86400000 ||
    Date.parse(date) > Date.now() + 370 * 86400000 ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    ![1, 2, 3, 4, 5].includes(category)
  )
    return reply({}, 400);
  if (!(await db.get("review-key")))
    await db.set("review-key", crypto.randomUUID(), { onlyIfNew: true });
  const id = crypto.randomUUID();
  await db.setJSON("pending/" + id, {
    id,
    title,
    date,
    time,
    location,
    category,
    url,
    source: "Community",
  });
  return reply({ ok: true });
};
