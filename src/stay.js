import {
  BASE,
  BAIYUN_T2,
  HOTEL,
  KOH_FLIGHTS,
  AIRPORT_ROAD,
} from "../data/stay.js";
import {
  getPlace,
  esc,
  icon,
  link,
  localPlace,
  externalLink,
  kmBetween,
  stopName,
  placeLabel,
  placeCity,
} from "./common.js";
import { navigationLink } from "../atlas/routing.js";

export function flightCards() {
  return `<section class="koh-flights"><p class="eyebrow">KOH FAMILY · CHINA SOUTHERN AIRLINES</p><h3>Singapore ↔ Guangzhou</h3><div class="flight-grid">${KOH_FLIGHTS.map(
    (f) =>
      `<article class="flight-ticket"><header><strong>${f.direction} · ${f.number}</strong><span>${f.date} · ${f.duration}</span></header><div class="flight-endpoints">${[
        [f.depart, f.fromCode, f.from],
        [f.arrive, f.toCode, f.to],
      ]
        .map(
          ([time, code, airport]) =>
            `<div><strong>${time}</strong><span>${code}</span><small>${airport}</small></div>`,
        )
        .join(
          `<span aria-hidden="true">${icon("plane")}</span>`,
        )}</div></article>`,
  ).join(
    "",
  )}</div><p class="fine-print">Local time at both airports (UTC+8). These are the Kohs’ ticket details, not live flight status. Confirm baggage and check-in cutoffs with the airline.</p></section>`;
}

function routeActions(from, to, label = "Compare routes") {
  const nav = navigationLink(from, to, "driving", placeLabel, placeCity);
  return `<div class="actions">${link(label, `directions/${from.id}/${to.id}`, "secondary", "route")}${externalLink("Amap taxi route", nav.url)}</div>`;
}
export const airportRoutes = () =>
  `<div class="actions">${link("Baiyun T2 → Somerset", `directions/${BAIYUN_T2.id}/${BASE.id}`, "secondary", "route")}${link("Somerset → Baiyun T2", `directions/${BASE.id}/${BAIYUN_T2.id}`, "secondary", "route")}</div>`;

const uncertain = new Set([15, 33, 34, 38, 76, 108]);
function edge(stop, returning) {
  const p = getPlace(stop.place);
  const title = returning ? "Back to Somerset" : "From Somerset";
  const name = esc(stopName(stop));
  if (
    !p ||
    uncertain.has(p.id) ||
    !Number.isFinite(p.lat) ||
    !Number.isFinite(p.lon)
  ) {
    return travelCard(
      title,
      returning ? `${name} → Somerset` : `Somerset → ${name}`,
      returning
        ? "Confirm where you’ll finish before routing back to the hotel."
        : "Confirm the branch, entrance or meeting point before routing from the hotel.",
      p && !returning
        ? externalLink("Find stop in Amap", localPlace(p))
        : externalLink("Find Somerset in Amap", localPlace(BASE)),
    );
  }
  const [a, b] = returning ? [p, BASE] : [BASE, p];
  return travelCard(
    title,
    returning ? `${name} → Somerset` : `Somerset → ${name}`,
    "Check live traffic and public transport before leaving.",
    routeActions(a, b),
  );
}
function travelCard(kicker, title, note, actions) {
  return `<section class="stay-leg"><span class="stay-leg-icon">${icon("route")}</span><div><p class="eyebrow">${kicker}</p><h3>${title}</h3><p>${note}</p>${actions}</div></section>`;
}
export function hotelBookends(day, stops) {
  let first = stops[0],
    last = stops.at(-1),
    start = "",
    end = "";
  if (day.date === "2026-12-29") {
    start = travelCard(
      "Arrival · Kohs",
      "Baiyun T2 → Somerset",
      `CZ8490 lands at 07:55. Taxi ${AIRPORT_ROAD.inbound} on the road network, before traffic and pickup. Allow time for immigration, bags and luggage drop.`,
      routeActions(BAIYUN_T2, BASE),
    );
    if (first?.id === "landing") first = stops[1];
    if (last?.id === "landing") last = null;
  }
  if (first && day.date !== "2027-01-03") {
    start +=
      day.date === "2027-01-01" && first.id === "van"
        ? travelCard(
            "Start at Somerset",
            "Hired van pickup",
            "Use Block C, Hopson Plaza South. Confirm the pickup time with the driver.",
            externalLink("Show hotel in Amap", localPlace(BASE)),
          )
        : edge(first, false);
  }
  if (day.date === "2027-01-03") {
    start = travelCard(
      "Departure · Kohs",
      "Somerset → Baiyun T2",
      `Taxi ${AIRPORT_ROAD.outbound} on the road network, before traffic and pickup. Allow time for check-in before CZ3039 at 12:30.`,
      routeActions(BASE, BAIYUN_T2),
    );
  } else if (last) {
    end = edge(last, true);
  }
  return { start, end };
}

const picks = {
  food: {
    title: "Something good to eat",
    icon: "food",
    search: "广州海珠合生广场 美食",
    cards: [
      [
        70,
        "Sizzling Cantonese claypots. Confirm the Haizhu branch before heading out.",
      ],
      [
        75,
        "Chaoshan cooking around Dunhe Road. Check the restaurant name and address in Amap.",
      ],
      [
        54,
        "Cantonese dim sum in the Canton Tower area. A short outing rather than a hotel-floor option.",
      ],
    ],
  },
  massage: {
    title: "A reset after a long day",
    icon: "spa",
    search: "广州海珠合生广场 足疗按摩",
    cards: [
      [
        101,
        "Foot massage and spa option from the group list. The catalogue pin is approximate; check the Haizhu branch and opening hours.",
      ],
    ],
  },
};
export function nearHotelView(filter = "food") {
  const active = Object.hasOwn(picks, filter) ? filter : "food";
  const { title, icon: symbol, search, cards } = picks[active];
  const searchUrl = localPlace({ name_zh: search });
  return `<section class="stay-hero"><div><p class="eyebrow">YOUR BASE · HAIZHU, GUANGZHOU</p><h2>Somerset Haizhu Centre</h2><p lang="zh-Hans">${esc(HOTEL.addressZh)}</p><div class="actions">${link("Hotel, deliveries & flights", "hotel", "secondary", "home")}${link("Hotel pin", `map/${BASE.id}`, "secondary", "map")}${externalLink("Find hotel in Amap", localPlace(BASE))}</div></div><span class="stay-emblem" aria-hidden="true">${icon("home")}</span></section><nav class="stay-filters" aria-label="Near hotel categories">${Object.entries(
    { food: "Food", massage: "Massage & spa" },
  )
    .map(
      ([id, label]) =>
        `<a class="button ${id === active ? "primary" : "secondary"}" href="#near-hotel/${id}"${id === active ? ' aria-current="page"' : ""}>${label}</a>`,
    )
    .join(
      "",
    )}</nav><div class="section-heading"><h2>${title}</h2>${externalLink(active === "food" ? "Search nearby food in Amap" : "Search nearby massage in Amap", searchUrl)}</div><p class="fine-print">From the group’s place list. Distances are straight-line from Somerset to catalogue pins, not walking routes. Check the branch, hours and prices in Amap.</p><div class="stay-picks">${cards
    .map(([id, note]) => {
      const p = getPlace(id),
        km = kmBetween(BASE, p);
      return `<article class="stay-pick"><span class="stay-leg-icon">${icon(symbol)}</span><h3>${esc(p.name)}</h3><p lang="zh-Hans">${esc(p.name_zh)}</p><p>${esc(note)}</p>${p.src !== "override" && Number.isFinite(km) ? `<small>~${km.toFixed(1)} km straight-line</small>` : "<small>Branch location to confirm</small>"}<div class="actions">${link("View place", `place/${id}`, "secondary", "", `data-action="details" data-id="${id}"`)}${externalLink("Amap", localPlace(p))}</div></article>`;
    })
    .join("")}</div>`;
}
