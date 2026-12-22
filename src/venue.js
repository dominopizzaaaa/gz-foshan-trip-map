import { VENUE_HOURS, TEMPLE_SHOW } from "../data/venue-hours.js";
import { esc, ext, icon, placeType } from "./common.js";

const publicTypes = new Set([
  "food",
  "spa",
  "sights",
  "scenery",
  "hike",
  "shopping",
  "activity",
]);
export function venueHours(place, { linked = false } = {}) {
  if (!place || !publicTypes.has(placeType(place))) return "";
  const [label, source] = VENUE_HOURS[place.id] || ["Hours unverified"];
  return `<small class="venue-hours">${icon("clock")}${linked && source ? `<a href="${esc(source)}"${ext} aria-label="Opening hours source: ${esc(label)}">${esc(label)}</a>` : `<span>${esc(label)}</span>`}</small>`;
}
export function templeShow(place) {
  return place?.id === 102
    ? `<div class="venue-show"><strong>Lion dance &amp; martial arts</strong><span>${esc(TEMPLE_SHOW.times)}</span><small>Usual daily showtimes · weather permitting</small><a href="${esc(TEMPLE_SHOW.source)}"${ext}>Show schedule ↗</a><a href="${esc(TEMPLE_SHOW.corroboration)}"${ext}>Second source ↗</a></div>`
    : "";
}

export function venueRecognition(place) {
  const award = place?.recognition;
  return award
    ? `<small class="venue-hours"><a href="${esc(award.source)}"${ext} aria-label="${esc(award.label)} · operator awards page">${esc(award.label)} ↗</a></small>`
    : "";
}
