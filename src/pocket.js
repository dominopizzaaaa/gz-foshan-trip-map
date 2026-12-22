import { DAYS, conciseNote } from "../data/journey.js";
import { venueHours, templeShow } from "./venue.js";
import { flightCards } from "./stay.js";
import { hotelCard } from "./hotel.js";
import { dayTiming, timingCaption } from "../planner/timing.js";
import {
  getPlace,
  esc,
  stopName,
  localPlace,
  placeLabel,
  ext,
} from "./common.js";
// A standalone, script-free edition: useful when roaming, on hotel Wi-Fi or in a taxi.
export function pocketGuide(plan) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline pocket guide · Guangzhou &amp; Foshan</title><style>*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0 auto;max-width:48rem;padding:1.2rem;background:#faf8f1;color:#1c392e;font:1rem/1.5 system-ui,sans-serif}header{background:#244d3e;color:#fff9e6;padding:1.4rem;border-radius:12px}h1,h2{font:normal 2rem/1.15 Georgia,serif;margin:.5rem 0}h1 em{color:#ecd19b}h2{font-size:1.7rem}h3{margin:0}p{margin:.4rem 0}small,summary{font-weight:600}a{color:#194d39;text-underline-offset:.18em}nav{display:flex;flex-wrap:wrap;gap:.4rem;margin:1.3rem 0}nav a,summary,.top{min-height:44px;display:inline-flex;align-items:center;padding:.4rem .6rem}nav a{border:1px solid #a4b0a4;border-radius:8px}article{margin:1.5rem 0}ol{padding-left:1.75rem}li{padding:.6rem .3rem;border-bottom:1px solid #d2dbce}details{background:#e7ede2;border-radius:7px}details p,details a{margin:.2rem .7rem}.venue-hours .icon{display:none}.venue-show{display:flex;flex-wrap:wrap;gap:.3rem .6rem;margin:.3rem 0}.han{font-size:clamp(1.6rem,5vw,3rem);font-weight:650}small{color:inherit}.tip{font-size:.9rem;color:#536452}@media print{nav,.top{display:none}li{break-inside:avoid}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}</style></head><body id="top"><header><small>LINGNAN ATLAS / OFFLINE EDITION</small><h1>Guangzhou <em>&amp; Foshan</em></h1><p>29 Dec 2026 – 3 Jan 2027 · China local time (UTC+8)</p></header><p class="tip">This is a snapshot of your personal itinerary, not a live booking. Expand a driver card to show a Chinese name. Map links need internet; this guide does not.</p><nav aria-label="Jump to day">${DAYS.map((d, i) => `<a href="#day-${i + 1}">${d.tab}</a>`).join("")}</nav>${hotelCard()}${flightCards()}${DAYS.map(
    (d, i) => {
      const timings = dayTiming(d, plan[d.date]);
      return `<article id="day-${i + 1}"><small>DAY 0${i + 1} · ${d.tab.toUpperCase()}</small><h2>${esc(d.title)}</h2>${
        plan[d.date].length
          ? `<ol>${plan[d.date]
              .map((s, j) => {
                const p = getPlace(s.place);
                return `<li><small>${esc(timingCaption(s, timings[j]))}${s.done ? " · Complete" : ""}</small><h3>${esc(stopName(s))}</h3>${venueHours(p, { linked: true })}${templeShow(p)}${conciseNote(s.note) ? `<p>${esc(conciseNote(s.note))}</p>` : ""}${p ? `<details><summary>Show driver card · 中文</summary><p class="han" lang="zh-Hans">${esc(placeLabel(p))}</p><p>${esc(p.name)}</p><p class="tip">${esc(p.pinNote || "Confirm the exact branch or entrance.")}</p><a href="${esc(localPlace(p))}"${ext}>Find in Amap (online)</a></details>` : ""}</li>`;
              })
              .join("")}</ol>`
          : "<p>No stops planned.</p>"
      }<a href="#top" class="top">Back to days ↑</a></article>`;
    },
  ).join(
    "",
  )}<p class="tip">Personal notes, packing and saves are not included. Check your hotel address, flight terminal, opening hours and bookings directly.</p></body></html>`;
}
