import { esc, ext, placeCity, getPlace } from "./common.js";
import { TRANSPORT_SOURCES, LEG_GUIDES, LEGACY_DAYS } from "../data/archive.js";
export function guideForPlaces(from, to) {
  if (!from || !to) return null;
  for (const day of LEGACY_DAYS) {
    for (let i = 1; i < day.stops.length; i++) {
      const a = day.stops[i - 1],
        b = day.stops[i];
      if (a.place === from.id && b.place === to.id) {
        const g = LEG_GUIDES[`${a.id}>${b.id}`];
        if (
          g &&
          !g.sources?.some((k) =>
            ["qyOut", "qyBack", "ydOut", "ydBack"].includes(k),
          )
        )
          return g;
      }
    }
  }
  return null;
}
export function renderLegGuide(guide) {
  return `<p><strong>${esc(guide.best)}</strong></p><dl class="leg-stats">${[
    ["Distance", guide.distance],
    ["Travel time", guide.time],
    ["Car budget", guide.fare],
  ]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
    .join(
      "",
    )}</dl><p>${esc(guide.transit)}</p>${guide.sources?.length ? `<details><summary>Transport sources</summary><ul>${guide.sources.map((k) => `<li><a href="${esc(TRANSPORT_SOURCES[k][1])}"${ext}>${esc(TRANSPORT_SOURCES[k][0])}</a></li>`).join("")}</ul></details>` : ""}`;
}
export function localFare(m, from, to) {
  const city = placeCity(from),
    km = m / 1000;
  if (city !== placeCity(to) || !["广州", "佛山"].includes(city) || km > 50)
    return "Check a ride quote for this trip";
  const [base, first, rate, extra] =
      city === "广州" ? [12, 3, 2.6, 15] : [10, 2.5, 2.8, 12],
    estimate =
      base +
      Math.max(0, km - first) * rate +
      Math.max(0, Math.min(km, 25) - extra) * rate * 0.2 +
      Math.max(0, km - 25) * rate * 0.5,
    low = Math.max(base, Math.floor(estimate / 5) * 5);
  return `~¥${low}–${Math.max(low + 5, Math.ceil((estimate * 1.28 + 6) / 5) * 5)} per taxi (planning estimate)`;
}
export function archiveMarkup() {
  return `<p>This is the <strong>earlier proposal</strong>, retained for comparison. Its dates, some stops, train examples and departure assumption differ from the group’s current itinerary. Do not use these as current bookings.</p>${LEGACY_DAYS.map(
    (d) =>
      `<details><summary>${esc(d.tab)} · ${esc(d.title)}</summary><p>${esc(d.intro)}</p><ol class="archive-stops">${d.stops
        .map((s, i) => {
          const g = i && LEG_GUIDES[`${d.stops[i - 1].id}>${s.id}`];
          return `<li><strong>${esc(s.time)} · ${esc(s.name || getPlace(s.place)?.name)}</strong><p>${esc(s.note)}</p>${s.leg ? `<p>${esc(s.leg)}</p>` : ""}${g ? `<details><summary>Earlier travel notes</summary>${renderLegGuide(g)}</details>` : ""}</li>`;
        })
        .join("")}</ol><p>${esc(d.returnNote)}</p></details>`,
  ).join("")}`;
}
