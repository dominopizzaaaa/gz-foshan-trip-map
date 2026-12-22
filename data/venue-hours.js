// Branch-level listings checked 2026-12-22. Ordinary schedules, not holiday guarantees.
const tcg = "https://www.travelchinaguide.com/attraction/guangdong/";
const osm = "https://www.openstreetmap.org/";
export const TEMPLE_GUIDE = `${tcg}foshan/ancestors-temple/`;
export const TEMPLE_SHOW = Object.freeze({
  times: "10:00–10:40 · 14:15–14:55 · 15:30–16:10",
  source: TEMPLE_GUIDE,
  corroboration: "https://www.chinahighlights.com/foshan/",
});
export const VENUE_HOURS = Object.freeze({
  0: ["09:30–22:30 · tower", `${tcg}guangzhou/canton-tower.htm`],
  1: [
    "09:00–17:30 · winter; last Mon closed",
    "https://www.chinahighlights.com/guangzhou/attraction/chen-ancestral-shrine.htm",
  ],
  7: [
    "08:00–17:30 · visitor listing",
    `${tcg}guangzhou/sacred-heart-cathedral.htm`,
  ],
  8: ["Tue–Sun 09:00–17:00", `${osm}way/240896442`],
  10: ["Tue–Sun 09:00–17:30", `${osm}way/298795705`],
  24: ["Tue–Sun 09:00–16:00 · OSM listing", `${osm}way/965382977`],
  34: ["Daily 11:00–23:00 · map listing", `${osm}node/5066962559`],
  40: ["Daily 09:30–23:00 · OSM listing", `${osm}node/4590296305`],
  51: [
    "Lunch: Mon–Fri 11:30–14:30 · weekends/holidays 10:00–15:00; dinner 17:30–22:00",
    "https://www.mandarinoriental.com/en/guangzhou/tianhe/dine/jiang-by-chef-fei",
  ],
  102: ["Daily 08:30–18:00 · last entry 17:30", TEMPLE_GUIDE],
  104: ["08:00–17:00", `${tcg}foshan/ancient-nanfeng-kiln.htm`],
  105: ["08:00–17:30 · winter", `${tcg}foshan/qinghui-garden.htm`],
});
