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
export const imageForPlace = (p) => exact.get(p.id);
// Planner day headings use the catalogued thumbnail, not the detail-sized photo.
export const photoSrc = (k) => PHOTOS[k]?.srcset?.split(/\s+/)[0] || PHOTOS[k]?.src || "";
export function photoTag(p, opts = {}) {
  if (!p) return "";
  return `<img src="${esc(p.src)}" ${p.srcset ? `srcset="${esc(p.srcset)}" sizes="${esc(opts.sizes || "(max-width: 700px) 100vw, 420px")}"` : ""} alt="${opts.decorative ? "" : esc(p.alt || p.caption)}" loading="${opts.hero ? "eager" : "lazy"}" decoding="async" ${opts.hero ? 'fetchpriority="high"' : ""}>`;
}
export function photoCredits() {
  return `<p>Near hotel: illustrative <a href="https://images.unsplash.com/photo-1563245372-f21724e3856d"${ext}>dim sum</a> and <a href="https://images.unsplash.com/photo-1544161515-4ab6ce6db874"${ext}>massage</a> photographs · <a href="https://unsplash.com/license"${ext}>Unsplash License</a></p><ol class="credit-list">${Object.values(
    PHOTOS,
  )
    .map(
      (p) =>
        `<li><strong>${esc(p.caption || p.alt)}</strong><br>${p.artistUrl?`<a href="${esc(p.artistUrl)}"${ext}>${esc(p.credit)}</a>`:esc(p.credit)} · <a href="${esc(p.source)}"${ext}>Original photograph</a> · <a href="${esc(p.licenseUrl)}"${ext}>${esc(p.license)}</a></li>`,
    )
    .join("")}</ol>`;
}
export function plate(p) {
  const photo = imageForPlace(p);
  if (photo) return photoTag(photo, { decorative: true });
  const t = placeType(p);
  return `<span class="index-art art-${t}" aria-hidden="true"><span class="index-ring"></span>${icon(CAT[t].icon)}<small>${esc(catLabel(p))} &nbsp; / &nbsp; Nº ${String(p.id + 1).padStart(3, "0")}</small></span>`;
}
