import { BASE, BAIYUN_T2 } from "../data/stay.js";
import { ICONS } from "./icons.js";
import {
  CAT,
  PLACE_TYPES,
  TYPE_OVERRIDES,
  GROUP_PINS,
} from "../data/catalogue.js";
import { GUIDE_PLACES as PLACES } from "../data/guide-places.js";
const paths = {
  bus: '<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 12h16M8 3v9m8 4h1m-10 0h1M6 20v1m12-1v1"/>',
  plane: '<path d="m2 13 8-3 6-7c1-1 3-1 3 1l-4 7 6 6-1 2-8-5-5 4-3-1 4-4z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  home: '<path d="m3 11 9-8 9 8m-15-1v11h12V10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  book: '<path d="M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3zm9 2v15"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/>',
};
export const $ = (q, root = document) => root.querySelector(q),
  $$ = (q, root = document) => [...root.querySelectorAll(q)];
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const icon = (n) =>
  Object.hasOwn(ICONS, n)
    ? ICONS[n]
    : Object.hasOwn(paths, n)
      ? `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths[n]}</svg>`
      : "";
export const ext = ' target="_blank" rel="noopener noreferrer"';
export const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
};
const ids = new Map([...PLACES, BASE, BAIYUN_T2].map((p) => [p.id, p]));
export const getPlace = (id) =>
  /^\d+$/.test(String(id ?? "")) ? ids.get(Number(id)) : undefined;
export const placeType = (p) =>
    p
      ? p.type || TYPE_OVERRIDES[p.id] || PLACE_TYPES[p.category] || "sights"
      : "transfer",
  catLabel = (p) => CAT[placeType(p)].label;
export const categoryBadge = (t) =>
  `<span class="category-badge" data-type="${t}" style="--type-color:${CAT[t].color};--type-tint:${CAT[t].tint}">${icon(CAT[t].icon)} ${CAT[t].label}</span>`;
export const coordinates = (p) =>
  p && Number.isFinite(p.lat) && Number.isFinite(p.lon);
export const kmBetween = (a, b) =>
  !coordinates(a) || !coordinates(b)
    ? Infinity
    : Math.hypot(
        (a.lat - b.lat) * 111.2,
        (a.lon - b.lon) * 111.2 * Math.cos(((a.lat + b.lat) * Math.PI) / 360),
      );
export const placeCity = (p) =>
  p.city ||
  (p.id >= 102 && p.id <= 106
    ? "佛山"
    : p.id === 107
      ? "江门"
      : [108, 109].includes(p.id)
        ? "清远"
        : "广州");
export const cityEn = (p) =>
  ({ 佛山: "Foshan", 江门: "Jiangmen", 清远: "Qingyuan", 广州: "Guangzhou" })[
    placeCity(p)
  ];
export const placeLabel = (p) =>
  p.id === 109
    ? "英德市九龙镇洞天仙境景区"
    : GROUP_PINS[p.id] || p.name_zh || p.name;
export const localPlace = (p) =>
  "https://uri.amap.com/search?" +
  new URLSearchParams({
    keyword: placeLabel(p),
    city: placeCity(p),
    view: "map",
    src: "lingnan-atlas",
  });
export const button = (
  label,
  action,
  attrs = "",
  style = "secondary",
  symbol = "",
) =>
  `<button type="button" class="button ${style}" data-action="${action}" ${attrs}>${icon(symbol)}<span>${esc(label)}</span></button>`;
export const link = (
  label,
  hash,
  style = "secondary",
  symbol = "",
  attrs = "",
) =>
  `<a class="button ${style}" href="#${esc(hash)}" ${attrs}>${icon(symbol)}<span>${esc(label)}</span></a>`;
export const externalLink = (label, url, style = "secondary") =>
  `<a class="button ${style}" href="${esc(url)}"${ext}>${esc(label)} ${icon("external")}</a>`;
export const formName = (p, type = placeType(p)) =>
  `<span class="place-name">${categoryBadge(type)}<strong>${esc(p.name)}</strong><small lang="zh-Hans">${esc(p.name_zh)}</small></span>`;
export const placeCard = (
  p,
  cls = "place-row",
  index = null,
  current = false,
  type = placeType(p),
) =>
  `<a class="${cls}" data-action="details" data-id="${p.id}" href="#place/${p.id}" ${current ? 'aria-current="step"' : ""}>${index === null ? "" : `<b class="index">${esc(index)}</b>`}${formName(p, type)}${icon("chevron")}</a>`;
export const categories = (current) =>
  [
    ["", "All categories"],
    ...Object.entries(CAT)
      .filter(([k]) => PLACES.some((p) => placeType(p) === k))
      .map(([k, v]) => [k, v.label]),
    ["day-trip", "Day trips"],
  ]
    .map(
      ([k, v]) =>
        `<option value="${k}" ${current === k ? "selected" : ""}>${v}</option>`,
    )
    .join("");
export const filterByType = (p, f) =>
  !f || (f === "day-trip" ? p.category === "Day trips" : placeType(p) === f);
const texts = new Map(
  [...ids.values()].map((p) => [
    p.id,
    [
      p.name,
      p.name_zh,
      catLabel(p),
      p.category,
      p.description,
      cityEn(p),
      placeCity(p),
      ...(p.tags || []),
    ]
      .join(" ")
      .normalize("NFKC")
      .toLowerCase(),
  ]),
);
export const matches = (p, q) =>
  q
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((w) => texts.get(p.id)?.includes(w));
export const ranked = (list) =>
  [...list].sort(
    (a, b) =>
      Number(Boolean(b.must)) - Number(Boolean(a.must)) ||
      b.yes - a.yes ||
      a.id - b.id,
  );
export const prefersLess = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export const stopName = (s) =>
  s.name || getPlace(s.place)?.name || "Custom activity";
export function tripDay(now = Date.now()) {
  const today = Math.floor((Number(now) + 8 * 3600000) / 86400000),
    first = Date.UTC(2026, 11, 29) / 86400000;
  return today - first;
}
