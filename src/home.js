import { DAYS } from "../data/journey.js";
import { $, icon, esc, tripDay, getPlace, button, stopName } from "./common.js";
import { PHOTOS, photoTag } from "./media.js";
const pad = (n) => String(n).padStart(2, "0");
function topo() {
  return `<svg viewBox="0 0 420 220" preserveAspectRatio="xMidYMid slice"><defs><pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0v14" fill="none" stroke="#49775e" stroke-width=".6"/></pattern></defs><rect width="420" height="220" fill="#dce8d8"/><rect width="420" height="220" fill="url(#grid)"/><g fill="none" stroke="#94ae8d" stroke-width="1.4">${Array.from({ length: 9 }, (_, i) => `<path d="M${-30 - i * 5},${15 + i * 7}q80 115 170 35t180 15 170 45"/>`).join("")}</g><g fill="none" stroke="#27634c" stroke-width="2" stroke-dasharray="3 5"><path d="m111 41 71 121 80-19"/></g><g fill="#194e37" stroke="#fff9e9" stroke-width="2"><circle cx="111" cy="41" r="6"/><circle cx="182" cy="162" r="6"/><circle cx="262" cy="143" r="6"/></g><g fill="#183f30" font-family="Georgia,serif" font-size="16" font-style="italic"><text x="123" y="44">Qingyuan</text><text x="123" y="184">Foshan</text><text x="270" y="140">Guangzhou</text></g></svg>`;
}
export function createHome({ getPlan, getSaved, card }) {
  function clock() {
    const d = tripDay();
    $("#trip-clock").innerHTML =
      icon("clock") +
      " " +
      (d < 0
        ? `${-d} ${d === -1 ? "day" : "days"} to go`
        : d < 6
          ? `Day ${d + 1} of 6`
          : "Journey complete");
  }
  function shelf() {
    const ids = [...getSaved()];
    $("#home-shelf").innerHTML = ids.length
      ? `<div class="section-heading"><div><p class="eyebrow">YOUR COLLECTION</p><h2>Saved for later.</h2></div>${button("View saved places", "home-saved", "", "quiet", "bookmark")}</div><div class="place-grid">${ids
          .slice(-3)
          .reverse()
          .map(getPlace)
          .filter(Boolean)
          .map((p) => card(p))
          .join("")}</div>`
      : "";
  }
  let initialized = false;
  function render() {
    if (!initialized) {
      init();
      initialized = true;
    }
    const plan = getPlan();
    clock();
    $("#journey-grid").innerHTML = DAYS.map((d, i) => {
      const stops = plan[d.date],
        done = stops.filter((s) => s.done).length,
        photo = PHOTOS[d.photo];
      return `<a class="journey-card" href="#itinerary/${d.date}"><div class="journey-picture day-art-${i}">${photo ? photoTag(photo, { decorative: true, sizes: "(max-width: 640px) 95vw, (max-width: 980px) 46vw, 365px" }) : `<span class="day-illustration" aria-hidden="true">${icon(["landmark", "landmark", "spark", "tree", "tree", "route"][i])}</span>`}<span class="day-tab">DAY ${pad(i + 1)}</span><span class="day-zh" lang="zh-Hans">${d.zh}</span></div><div class="journey-copy"><p class="eyebrow">${esc(d.tab)} <b>/</b> ${d.region}</p><h3>${esc(d.title)}</h3><p>${esc(
        stops.length
          ? stops
              .filter((s) => s.place !== undefined)
              .slice(0, 3)
              .map(stopName)
              .join(" · ")
          : "No stops yet",
      )}</p><div class="card-tail"><span>${icon("pin")} ${stops.length} stops${done ? ` · ${done} complete` : ""}</span>${icon("arrow")}</div></div></a>`;
    }).join("");
    $("#home-kit").innerHTML = [
      ["packing", "bag", "Packing checklist"],
      ["trip-info", "pin", "Hotel address, deliveries & flights"],
      ["share-site", "share", "Share your itinerary"],
    ]
      .map(
        ([a, i, l]) =>
          `<button class="kit-shortcut" data-action="${a}">${icon(i)}<span>${l}</span>${icon("chevron")}</button>`,
      )
      .join("");
    $("#home-kit").insertAdjacentHTML(
      "beforeend",
      `<a class="kit-shortcut" href="#near-hotel">${icon("pin")}<span>Food &amp; massage near Somerset</span>${icon("chevron")}</a>`,
    );
    shelf();
  }
  function init() {
    if (PHOTOS.hero) {
      $("#cover-art").innerHTML = photoTag(PHOTOS.hero, {
        decorative: true,
        hero: true,
        sizes: "(max-width: 1360px) 100vw, 1280px",
      });
      $("#cover-caption").innerHTML =
        icon("pin") + " " + esc(PHOTOS.hero.caption || "Guangzhou, China");
    }
    $("#pocket-map").innerHTML = topo();
    clock();
    setInterval(clock, 60000);
  }
  return { init, render, shelf };
}
