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
import { venueHours } from "./venue.js";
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
      "Exact stop TBD",
      p && !returning
        ? externalLink("Find stop in Amap", localPlace(p))
        : externalLink("Find Somerset in Amap", localPlace(BASE)),
    );
  }
  const [a, b] = returning ? [p, BASE] : [BASE, p];
  return travelCard(
    title,
    returning ? `${name} → Somerset` : `Somerset → ${name}`,
    "",
    routeActions(a, b),
  );
}
function travelCard(kicker, title, note, actions) {
  return `<section class="stay-leg"><span class="stay-leg-icon">${icon("route")}</span><div><p class="eyebrow">${kicker}</p><h3>${title}</h3>${note ? `<p>${note}</p>` : ""}${actions}</div></section>`;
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
      `07:55 · CZ8490 · taxi ${AIRPORT_ROAD.inbound} (no traffic)`,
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
            "Block C, Hopson Plaza South",
            externalLink("Show hotel in Amap", localPlace(BASE)),
          )
        : edge(first, false);
  }
  if (day.date === "2027-01-03") {
    start = travelCard(
      "Departure · Kohs",
      "Somerset → Baiyun T2",
      `12:30 · CZ3039 · taxi ${AIRPORT_ROAD.outbound} (no traffic)`,
      routeActions(BASE, BAIYUN_T2),
    );
  } else if (last) {
    end = edge(last, true);
  }
  return { start, end };
}

const picks = {
  food: {
    title: "Food",
    photo: "near-food.jpg",
    caption: "Dim sum · illustrative photo",
    search: "广州海珠合生广场 美食",
    cards: [70, 75, 54, 52],
  },
  massage: {
    title: "Massage & spa",
    photo: "near-spa.jpg",
    caption: "Massage · illustrative photo",
    search: "广州海珠合生广场 足疗按摩",
    cards: [101],
  },
};
const spas = [
  {
    name: "Chuan Spa · Langham Place",
    zh: "广州南丰朗豪酒店 川水疗",
    area: "Pazhou, Haizhu · Level 4",
    hours: "Daily · call for treatment times",
    phone: "+862089163538",
    url: "https://www.langhamhotels.com/en/the-langham/guangzhou/wellness/chuan-spa/",
  },
  {
    name: "The Ritz-Carlton Spa",
    zh: "广州富力丽思卡尔顿酒店 水疗中心",
    area: "Across the river · Zhujiang New Town · Level 4",
    hours: "Daily 10:00–23:00",
    phone: "+862038136668",
    url: "https://www.ritzcarlton.com/en/hotels/canrz-the-ritz-carlton-guangzhou/spa/",
  },
  {
    name: "The Spa · Mandarin Oriental",
    zh: "广州文华东方酒店 水疗中心",
    area: "Across the river · Taikoo Hui, Tianhe",
    hours: "Facilities 10:00–23:00",
    url: "https://www.mandarinoriental.com/en/guangzhou/tianhe/wellness",
  },
];
const mingCourt = {
  name: "Ming Court · Langham Place",
  zh: "广州南丰朗豪酒店 明阁",
  area: "Pazhou, Haizhu · Cantonese",
  hours: "Lunch 11:00–14:30 · dinner daily 17:30–22:00",
  url: "https://www.langhamhotels.com/en/the-langham/guangzhou/dine/ming-court/",
  siteLabel: "Restaurant website",
};
function sourcedCard(spa) {
  return `<article class="stay-pick"><h3>${esc(spa.name)}</h3><p lang="zh-Hans">${esc(spa.zh)}</p><small>${esc(spa.area)}</small><small class="venue-hours">${icon("clock")}${esc(spa.hours)}</small><div class="actions">${externalLink(spa.siteLabel || "Official spa", spa.url)}${externalLink("Amap", localPlace({ name_zh: spa.zh }))}${spa.phone ? `<a class="button secondary" href="tel:${spa.phone}">Call</a>` : ""}</div></article>`;
}
export function nearHotelView(filter = "food") {
  const active = Object.hasOwn(picks, filter) ? filter : "food";
  const { title, photo, caption, search, cards } = picks[active];
  const searchUrl = localPlace({ name_zh: search });
  return `<section class="stay-hero"><div><p class="eyebrow">HAIZHU · YOUR HOTEL</p><h2>Somerset Haizhu Centre</h2><p lang="zh-Hans">${esc(HOTEL.addressZh)}</p><div class="actions">${link("Hotel & flights", "hotel", "secondary", "home")}${externalLink("Hotel in Amap", localPlace(BASE))}</div></div><span class="stay-emblem" aria-hidden="true">${icon("home")}</span></section><nav class="stay-filters" aria-label="Near hotel categories">${Object.entries(
    { food: "Food", massage: "Massage & spa" },
  )
    .map(
      ([id, label]) =>
        `<a class="button ${id === active ? "primary" : "secondary"}" href="#near-hotel/${id}"${id === active ? ' aria-current="page"' : ""}>${label}</a>`,
    )
    .join(
      "",
    )}</nav><figure class="stay-photo"><img src="assets/photos/${photo}" alt="" width="720" height="${active === "food" ? 435 : 480}" loading="lazy"><figcaption>${caption}</figcaption></figure><div class="section-heading"><h2>${title}</h2>${externalLink(active === "food" ? "Search nearby food in Amap" : "Search nearby massage in Amap", searchUrl)}</div><div class="stay-picks">${cards
    .map((id) => {
      const p = getPlace(id),
        km = kmBetween(BASE, p);
      return `<article class="stay-pick"><h3>${esc(p.name)}</h3><p lang="zh-Hans">${esc(p.name_zh)}</p>${venueHours(p, { linked: true })}${p.src !== "override" && Number.isFinite(km) ? `<small>~${km.toFixed(1)} km straight-line</small>` : id === 101 ? "<small>Branch location to confirm</small>" : ""}<div class="actions">${link("View place", `place/${id}`, "secondary", "", `data-action="details" data-id="${id}"`)}${externalLink("Amap", localPlace(p))}</div></article>`;
    })
    .join(
      "",
    )}${active === "massage" ? spas.map(sourcedCard).join("") : sourcedCard(mingCourt)}</div>`;
}
