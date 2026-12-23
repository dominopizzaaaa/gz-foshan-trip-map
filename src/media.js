import { FOOD_PHOTOS } from "../assets/photos/food.js";
import { PHOTOS } from "../assets/photos/photos.js";
import { CATALOGUE_PHOTOS, EXTRA_PHOTOS } from "../assets/photos/venues.js";
import { esc, ext, icon } from "./common.js";

export { PHOTOS, EXTRA_PHOTOS };
const exact = new Map();
for (const photo of Object.values(PHOTOS))
  for (const id of photo.places || []) if (!exact.has(id)) exact.set(id, photo);

export const imageForPlace = (p) =>
  p &&
  (CATALOGUE_PHOTOS[p.id] ||
    exact.get(p.id) ||
    (p.id === 121
      ? PHOTOS.airport
      : p.id === 42
        ? FOOD_PHOTOS.xihua
        : undefined));
const originalStopPhotos = {
  landing: PHOTOS.airport,
  "flight-home": PHOTOS.airport,
  tans: CATALOGUE_PHOTOS[120],
  kohs: CATALOGUE_PHOTOS[120],
  van: CATALOGUE_PHOTOS[120],
  "bag-drop": CATALOGUE_PHOTOS[120],
  "hotel-checkin": CATALOGUE_PHOTOS[120],
  "gorge-return": CATALOGUE_PHOTOS[120],
  "gorge-finish": CATALOGUE_PHOTOS[120],
  "departure-breakfast": CATALOGUE_PHOTOS[120],
  "departures-t2": PHOTOS.airport,
  dian: { ...FOOD_PHOTOS.dim, scope: "Example dish · venue not pictured" },
  "qingyuan-lunch": CATALOGUE_PHOTOS[113],
  feidachu: CATALOGUE_PHOTOS[76],
  perm: { ...PHOTOS.liwan, scope: "Area photo · salon not set" },
  "nye-vote": CATALOGUE_PHOTOS[31],
  waterfalls: EXTRA_PHOTOS.waterfalls,
};
export const imageForStop = (stop, original) =>
  imageForPlace({ id: stop.place }) ||
  (original ? originalStopPhotos[stop.id] : undefined);

export const photoSrc = (k) =>
  PHOTOS[k]?.srcset?.split(/\s+/)[0] || PHOTOS[k]?.src || "";

export function photoTag(
  photo,
  { sizes = "(max-width: 700px) 100vw, 420px", decorative, hero, eager } = {},
) {
  if (!photo) return "";
  const dimensions =
    photo.width > 0 && photo.height > 0
      ? ` width="${Number(photo.width)}" height="${Number(photo.height)}"`
      : "";
  return `<img src="${esc(photo.src)}"${dimensions}${photo.srcset ? ` srcset="${esc(photo.srcset)}" sizes="${esc(sizes)}"` : ""} alt="${decorative ? "" : esc(photo.alt || photo.caption)}" loading="${hero || eager ? "eager" : "lazy"}" decoding="async"${hero ? ' fetchpriority="high"' : ""}>`;
}

export function photoFigure(photo, { detail = false, compact = false } = {}) {
  if (!photo) return "";
  const classes = detail
    ? "detail-photo"
    : `venue-visual${compact ? " venue-visual-compact" : ""}`;
  const picture = photoTag(photo, {
    sizes: detail
      ? "(max-width: 650px) 95vw, 640px"
      : compact
        ? "(max-width: 550px) 88vw, 470px"
        : "(max-width: 600px) 95vw, 370px",
    eager: detail,
  });
  return `<figure class="${classes}"><a class="photo-open" href="${esc(photo.src)}"${ext} aria-label="Open full photograph: ${esc(photo.alt || photo.caption)}">${picture}${detail ? `<span aria-hidden="true">${icon("external")}</span>` : ""}</a><figcaption>${esc(photo.caption || photo.alt)} <span aria-hidden="true">·</span> <a href="${esc(photo.source)}"${ext}>${esc(photo.credit || "Photo source")}${icon("external")}</a>${photo.scope ? `<span class="photo-scope">${esc(photo.scope)}</span>` : ""}</figcaption></figure>`;
}

export function photoCredits() {
  const photos = new Map(
    [
      ...Object.values(PHOTOS),
      ...Object.values(FOOD_PHOTOS),
      ...Object.values(CATALOGUE_PHOTOS),
      ...Object.values(EXTRA_PHOTOS),
    ].map((p) => [p.source, p]),
  );
  return `<p>Photo captions identify the venue, dish or area shown. Branch and event photos are labelled when they show a different location or an earlier occasion.</p><ol class="credit-list">${[...photos.values()].map((p) => `<li><strong>${esc(p.caption || p.alt)}</strong><br>${p.artistUrl ? `<a href="${esc(p.artistUrl)}"${ext}>${esc(p.credit)}</a>` : esc(p.credit)} · <a href="${esc(p.source)}"${ext}>Original publication</a>${p.licenseUrl ? ` · <a href="${esc(p.licenseUrl)}"${ext}>${esc(p.license)}</a>` : ""}</li>`).join("")}</ol>`;
}
