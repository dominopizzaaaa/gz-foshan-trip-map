import {
  getPlace,
  esc,
  ext,
  icon,
  stopName,
  placeLabel,
  placeCity,
} from "./common.js";
import {
  navigationLink,
  validPoint,
  formatTime,
  formatDistance,
} from "../atlas/routing.js";
import { minutes, originalOf } from "../planner/timing.js";
import { TRANSPORT_SOURCES } from "../data/archive.js";

const modes = [
  ["walking", "Walk", "walk"],
  ["bus", "Bus", "bus"],
  ["train", "Train / metro", "train"],
  ["driving", "Taxi", "car"],
];
const cells = (values, nav, exceeds = {}) =>
  `<dl class="transfer-grid">${modes.map(([key, title, symbol]) => `<div><dt>${icon(symbol)}${title}</dt><dd>${nav && values[key] === "Check in Amap" ? `<a href="${esc(nav.url)}"${ext} aria-label="Check ${title} in Amap">Check in Amap ↗</a>` : esc(values[key] || "Not available")}${exceeds[key] ? "<small>Longer than your gap</small>" : ""}</dd></div>`).join("")}</dl>`;
const conditional = (s, n, date, id, target) =>
  originalOf(s)?.date === date &&
  originalOf(n)?.date === date &&
  s.id === id &&
  n.id === target;
export function onward(s, n, timing, nextTiming, date) {
  const a = getPlace(s.place),
    b = getPlace(n.place);
  const gap =
    timing.time && timing.duration && nextTiming.time
      ? minutes(nextTiming.time) - minutes(timing.time) - timing.duration
      : null;
  const wrap = (html, attrs = "") =>
    `<section class="transfer" aria-label="Travel to next stop" ${attrs}><p class="transfer-heading">${icon("route")} <span>Next stop</span> <strong>${esc(stopName(n))}</strong></p>${html}</section>`;
  if (a && b && a.id === b.id) return "";
  if (conditional(s, n, date, "van", "glass")) {
    const [label, url] = TRANSPORT_SOURCES.gulong;
    return wrap(
      `<a class="fine-print" href="${esc(url)}"${ext}>Hired van · ${esc(label)} ↗</a>`,
    );
  }
  if (!validPoint(a) || !validPoint(b)) return "";
  const nav = navigationLink(a, b, "transit", placeLabel, placeCity);
  const provisional = [a, b].some((p) => [15, 33, 34, 76, 108].includes(p.id));
  return wrap(
    `<div data-transfer-values>${cells({ walking: "Checking…", bus: "Checking…", train: "Checking…", driving: "Checking…" })}</div>${provisional ? '<small class="transfer-note">Approximate pin</small>' : ""}<details class="transfer-detail"><summary>Routes &amp; sources</summary><div data-transfer-notes></div><div class="transfer-links"><a href="#directions/${a.id}/${b.id}">Full directions</a><a href="${esc(nav.url)}"${ext}>Bus &amp; metro in Amap ↗</a></div></details>`,
    `data-transfer-from="${a.id}" data-transfer-to="${b.id}"${provisional ? " data-confirm-pin" : ""}${gap === null ? "" : ` data-transfer-gap="${gap}"`}`,
  );
}
const httpLink = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" ? esc(u.href) : "";
  } catch {
    return "";
  }
};
export function createTransferLoader({ roadData, transitData, routeBetween }) {
  const refreshed = new Map();
  async function load(el, online = false) {
    const a = getPlace(el.dataset.transferFrom),
      b = getPlace(el.dataset.transferTo);
    if (!validPoint(a) || !validPoint(b)) return;
    const token = Symbol();
    el._request = token;
    if (online) {
      const btn = el.querySelector("[data-refresh-road]");
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Checking routes…";
      }
    }
    const key = `${a.id}/${b.id}`;
    const [lookups, transit, fresh] = await Promise.all([
      roadData().catch(() => null),
      transitData()
        .then((m) => m.transitOptions(a, b))
        .catch(() => null),
      online
        ? Promise.all(
            ["walking", "driving"].map((mode) =>
              routeBetween(a, b, mode).catch(() => null),
            ),
          )
        : null,
    ]);
    if (!el.isConnected || el._request !== token) return;
    const values = {},
      notes = [a, b]
        .filter((p) => p.pinSource)
        .map(
          (p) =>
            `Meeting point: <a href="${esc(p.pinSource)}"${ext}>${esc(p.pinLabel)}</a> · © OpenStreetMap contributors.`,
        );
    const missingRoad = [],
      exceeds = {},
      gap =
        el.dataset.transferGap === undefined
          ? NaN
          : Number(el.dataset.transferGap);
    if (fresh?.some(Boolean)) {
      if (refreshed.size >= 64) refreshed.delete(refreshed.keys().next().value);
      refreshed.set(key, { roads: fresh, at: Date.now() });
    }
    const entry = refreshed.get(key),
      roads = entry && Date.now() - entry.at < 600000 ? entry.roads : null;
    for (const [i, mode] of ["walking", "driving"].entries()) {
      const live = roads?.[i],
        snapshot = lookups?.roadBaseline(a, b, mode),
        r = live || snapshot,
        title = i ? "Taxi" : "Walk";
      if (r) {
        values[mode] = `~${formatTime(r.duration)}`;
        exceeds[mode] =
          Number.isFinite(gap) && Math.round(r.duration / 60) > gap;
        notes.push(
          `${title}: ${formatDistance(r.distance)} · ${live ? "checked this visit" : `road snapshot ${esc(r.asOf)}`} · ${i ? "OSRM driving profile, no traffic or pickup wait" : "OSRM walking profile"}.`,
        );
      } else {
        values[mode] = online ? "Unavailable" : "Check route";
        missingRoad.push(mode);
      }
    }
    for (const [k, label] of [
      ["bus", "Bus"],
      ["train", "Train / metro"],
    ]) {
      const t = transit?.[k];
      values[k] = t?.time || "Check in Amap";
      if (t) {
        const url = httpLink(t.sourceUrl);
        notes.push(
          `${label}: ${esc(t.detail)}${url ? ` <a href="${url}"${ext}>Route source ↗</a>` : ""}`,
        );
      }
    }
    if (values.walking.startsWith("~") || values.driving.startsWith("~"))
      notes.push(
        `Road network © <a href="https://www.openstreetmap.org/copyright"${ext}>OpenStreetMap contributors</a>.`,
      );
    if (transit?.bus || transit?.train)
      notes.push(
        `Daytime ranges include walking access, waiting and riding on a mapped route. <a href="https://github.com/dominopizzaaaa/gz-foshan-trip-map/blob/main/data/transit/README.md"${ext}>Estimation method ↗</a>.`,
      );
    if (!transit?.bus || !transit?.train)
      notes.push(
        "Where no supported public-transport estimate is available, check Amap for services and departures.",
      );
    if (online && fresh?.some((x) => !x))
      notes.push(
        "A road service did not return a usable route; any dated snapshot above is retained.",
      );
    const nav = navigationLink(a, b, "transit", placeLabel, placeCity);
    el.querySelector("[data-transfer-values]").innerHTML = cells(
      values,
      nav,
      exceeds,
    );
    el.querySelector("[data-transfer-notes]").innerHTML =
      `<ul>${notes.map((t) => `<li>${t}</li>`).join("")}</ul>`;
    let btn = el.querySelector("[data-refresh-road]");
    if (!btn) {
      btn = el.ownerDocument.createElement("button");
      btn.type = "button";
      btn.className = "transfer-check";
      btn.dataset.refreshRoad = "";
      el.querySelector(".transfer-detail").before(btn);
    }
    btn.disabled = false;
    btn.textContent =
      !values.walking.startsWith("~") || !values.driving.startsWith("~")
        ? "Check walking & taxi times"
        : "Refresh road times";
    return missingRoad.length > 0;
  }
  return load;
}
