import { FOOD_PHOTOS } from "../assets/photos/food.js";
// Media is an enhancement: a blocked asset must never strand travellers outside their plan.
const { PHOTOS } = await import("../assets/photos/photos.js").catch(() => ({
  PHOTOS: {},
}));
import { esc, ext, icon, catLabel, placeType } from "./common.js";
import { CAT } from "../data/catalogue.js";
export { PHOTOS };
const exact = new Map();
for (const p of Object.values(PHOTOS))
  for (const id of p.places || []) if (!exact.has(id)) exact.set(id, p);
const operatorPhotos = {
  34: {
    src: "https://omo-oss-image1.thefastimg.com/portal-saas/pg2024112520471771789/cms/image/4b667470-12a8-403e-8c4c-5f26121dd8b6.jpg?vf=B7gH3s",
    alt: "Dish from BingSheng’s own menu gallery",
    source: "https://www.bingsheng.com/product_detail_1_1/2.html",
    label: "BingSheng menu photo",
  },
  51: {
    src: "https://media.ffycdn.net/eu/mandarin-oriental-hotel-group/43weRscvEUREpwkq5sjA.jpg?width=720",
    alt: "Jiang by Chef Fei, Mandarin Oriental Guangzhou",
    source:
      "https://www.mandarinoriental.com/en/guangzhou/tianhe/dine/jiang-by-chef-fei",
  },
  42: { ...FOOD_PHOTOS.xihua, label: "Xihua Road · archival photo" },
};
export const imageForPlace = (p) => exact.get(p.id) || operatorPhotos[p.id];
const dishByPlace = {
  34: "pork",
  51: "pork",
  70: "claypot",
  75: "pork",
  76: "pork",
  112: "hotpot",
  113: "chicken",
};
export const dishForPlace = (place) => dishByPlace[place?.id] || "dim";
// Planner day headings use the catalogued thumbnail, not the detail-sized photo.
export const photoSrc = (k) =>
  PHOTOS[k]?.srcset?.split(/\s+/)[0] || PHOTOS[k]?.src || "";
export function photoTag(p, opts = {}) {
  if (!p) return "";
  return `<img src="${esc(p.src)}" ${p.srcset ? `srcset="${esc(p.srcset)}" sizes="${esc(opts.sizes || "(max-width: 700px) 100vw, 420px")}"` : ""} alt="${opts.decorative ? "" : esc(p.alt || p.caption)}" loading="${opts.hero ? "eager" : "lazy"}" decoding="async" ${opts.hero ? 'fetchpriority="high"' : ""}>`;
}
export function photoCredits() {
  return `<p>Near-hotel venue photos link to the original operator galleries on each card.</p><ol class="credit-list">${Object.values(
    { ...PHOTOS, ...FOOD_PHOTOS },
  )
    .map(
      (p) =>
        `<li><strong>${esc(p.caption || p.alt)}</strong><br>${p.artistUrl ? `<a href="${esc(p.artistUrl)}"${ext}>${esc(p.credit)}</a>` : esc(p.credit)} · <a href="${esc(p.source)}"${ext}>Original photograph</a> · <a href="${esc(p.licenseUrl)}"${ext}>${esc(p.license)}</a></li>`,
    )
    .join("")}</ol>`;
}
export function plate(p) {
  const photo = imageForPlace(p);
  if (photo) return photoTag(photo, { decorative: true });
  const t = placeType(p);
  return `<span class="index-art art-${t}" aria-hidden="true"><span class="index-ring"></span>${icon(CAT[t].icon)}<small>${esc(catLabel(p))} &nbsp; / &nbsp; Nº ${String(p.id + 1).padStart(3, "0")}</small></span>`;
}

// Original illustrations: always available even when a venue CDN is blocked.
const motifs = {
  food: '<path d="M29 52h102Q124 84 80 84T29 52Z" fill="currentColor"/><path d="M48 46q-10-9 1-17m24 17q-10-9 1-17m24 17q-10-9 1-17M82 50l45-26m-30 26 40-18"/>',
  spa: '<path d="M80 76c-27 0-42-14-43-29 21-1 40 10 43 29Zm0 0c27 0 42-14 43-29-21-1-40 10-43 29Zm0-3c-17-16-14-33 0-48 14 15 17 32 0 48Z" fill="currentColor"/><path d="M48 86h64"/>',
  scenery:
    '<path d="M18 83l35-43 21 23 24-36 44 56Z" fill="currentColor"/><circle cx="53" cy="28" r="8" fill="currentColor"/>',
  shopping:
    '<path d="M47 44h66l7 42H40Z" fill="currentColor"/><path d="M66 47v-9a14 14 0 0 1 28 0v9"/>',
  flight:
    '<path d="M29 61l31 19 66-32q8-4 9-12l-2-4-32 10-39-11-8 5 24 17-24 10-17-7Z" fill="currentColor"/>',
  sights:
    '<path d="M24 50 80 24l56 26ZM35 77h90v8H35Z" fill="currentColor"/><path d="M46 52v25m23-25v25m22-25v25m23-25v25" stroke-width="7"/>',
};
function illustration(type) {
  const motif =
    motifs[type] ||
    {
      hike: motifs.scenery,
      activity: motifs.sights,
      transfer: motifs.flight,
      appointment: motifs.spa,
    }[type] ||
    motifs.sights;
  return `<svg class="venue-art" viewBox="0 0 160 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="--art-ink:${CAT[type]?.color || CAT.sights.color};--art-paper:${CAT[type]?.tint || CAT.sights.tint}"><rect width="160" height="104" fill="var(--art-paper)"/><circle cx="80" cy="54" r="43" fill="none" stroke="currentColor" opacity=".22"/><path d="M0 91q40-10 80 0t80 0M0 96q40-10 80 0t80 0" fill="none" stroke="currentColor" opacity=".22"/><g stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round">${motif}</g></svg>`;
}
export function venueVisual({
  photo,
  type,
  mapUrl,
  dish,
  name = "this stop",
  compact = false,
}) {
  const basePhoto = FOOD_PHOTOS[dish || (type === "food" ? "dim" : "")];
  const art = illustration(type);
  const sourceLabel = compact ? "Illustration" : "Illustration · find photos ↗";
  const base = `<${mapUrl ? `a href="${esc(mapUrl)}"${ext} aria-label="Find photos of ${esc(name)} in Amap"` : "div"} class="venue-visual-base">${art}${basePhoto ? photoTag(basePhoto) : ""}<small>${basePhoto ? "Example dish · not the venue" : sourceLabel}</small></${mapUrl ? "a" : "div"}>`;
  return `<figure class="venue-visual${compact ? " venue-visual-compact" : ""}">${base}${photo ? `<a class="venue-visual-photo" href="${esc(photo.source)}"${ext} aria-label="Photo source for ${esc(name)}" inert>${photoTag(photo, { sizes: compact ? "(max-width: 550px) 100vw, 450px" : "(max-width: 550px) 100vw, 360px" })}<small>${esc(photo.label || "Venue photo")} ↗</small></a>` : ""}</figure>`;
}
