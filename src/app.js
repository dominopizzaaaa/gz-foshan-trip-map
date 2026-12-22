import * as ui from "./common.js";
import { GUIDE_PLACES as PLACES } from "../data/guide-places.js";
import { DAYS, refreshTripDetails } from "../data/journey.js";
import { OUTINGS } from "../data/catalogue.js";
import { LEGACY_DAYS } from "../data/archive.js";
import { createPlanner } from "../planner/editor.js";
import { photoSrc } from "./media.js";
import { createHome } from "./home.js";
import { createKit } from "./kit.js";
import { createPassport } from "./passport.js";
import { createDiscovery } from "./discovery.js";
import { guideForPlaces, renderLegGuide, localFare } from "./travel.js";
import { onward } from "./onward.js";
import { createDayCompanion } from "./day-companion.js";
import { createRouter } from "../atlas/routing.js";
import { hotelBookends, nearHotelView } from "./stay.js";
import { visitType } from "../planner/timing.js";
const routeBetween = createRouter();
const { $, $$, esc, icon, button, getPlace, store } = ui,
  dialog = $("#dialog"),
  dialogBody = $("#dialog-body");
const nav = [
  ["home", "Overview", "home"],
  ["itinerary", "Itinerary", "calendar"],
  ["explore", "Explore", "compass"],
  ["near-hotel", "Near hotel", "pin"],
  ["map", "Map", "map"],
  ["directions", "Directions", "route"],
  ["passport", "Passport", "book"],
];
for (const n of $$(".main-nav"))
  n.innerHTML = nav
    .filter(([id]) => id !== "passport" || !n.classList.contains("mobile-nav"))
    .map(
      ([id, label, symbol]) =>
        `<a href="#${id}" data-nav="${id}">${icon(symbol)}<span>${label}</span></a>`,
    )
    .join("");
for (const el of $$("[data-icon]")) el.outerHTML = icon(el.dataset.icon);
document.documentElement.classList.toggle(
  "large",
  store.get("trip.large", false) === true,
);
let page = "home",
  activeHash = null,
  atlas,
  discovery,
  home,
  kit,
  toastTimer,
  planner;
const mobileNav = $(".mobile-nav");
const measure = () => {
  if (mobileNav.offsetHeight)
    document.documentElement.style.setProperty(
      "--nav-height",
      `${mobileNav.offsetHeight}px`,
    );
};
measure();
new ResizeObserver(measure).observe(mobileNav);
// Keep keyboard focus above fixed navigation, including with enlarged text.
document.addEventListener("focusin", ({ target }) => {
  if (
    !(target instanceof HTMLElement) ||
    dialog.open ||
    !mobileNav.offsetHeight ||
    mobileNav.contains(target)
  )
    return;
  requestAnimationFrame(() => {
    const rect = target.getBoundingClientRect(),
      edge = mobileNav.getBoundingClientRect().top;
    if (
      document.activeElement === target &&
      rect.top < innerHeight &&
      rect.bottom > edge
    )
      window.scrollBy(0, rect.bottom - edge + 8);
  });
});
function announce(message, show = false) {
  $("#announcer").textContent = message;
  if (!show) return;
  const t = $("#toast");
  t.textContent = message;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3400);
}
function openDialog(kind, title, html, focus = true) {
  dialog.dataset.page = kind;
  $("#dialog-title").textContent = title;
  dialogBody.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialogBody.scrollTop = 0;
  if (focus) $("#dialog-title").focus({ preventScroll: true });
}
function closeDialog() {
  if (dialog.open) dialog.close();
}
function share(hash, title) {
  const url = location.origin + location.pathname + "#" + hash;
  openDialog(
    "share",
    "Share a link",
    `<p>${esc(title)}</p><label for="share-url">Link to send</label><input class="text-input" id="share-url" readonly value="${esc(url)}"><div class="actions">${button("Copy link", "copy-link", "", "primary", "copy")}${typeof navigator.share === "function" ? button("Share…", "native-share", "", "secondary", "share") : ""}</div>`,
  );
}
function navigate(hash) {
  if (hash == null) return;
  const value = String(hash).replace(/^#/, "");
  if (location.hash !== "#" + value) history.pushState(null, "", "#" + value);
  route(true);
}
const dependencies = {
  ...ui,
  places: PLACES,
  days: DAYS,
  outings: OUTINGS,
  openDialog,
  closeDialog,
  dialogBody,
  announce,
  navigate,
  share,
};
const getPlan = () => planner.getPlan();
planner = createPlanner({
  ...dependencies,
  legacyDays: LEGACY_DAYS,
  mount: $("#planner"),
  photo: photoSrc,
  food: (s) => discovery.food(s),
  onward,
  bookends: hotelBookends,
  refreshTripDetails,
  enhance: createDayCompanion($("#planner"), routeBetween),
  onChange() {
    if (page === "map") atlas?.refresh();
    if (page === "home") home?.render();
    if (page === "explore") discovery?.render();
  },
});
discovery = createDiscovery({
  ...dependencies,
  getPlan,
  getEndpoints: () => atlas?.endpoints() ?? { from: null, to: null },
  addPlace: (id) => planner.addPlaceDialog(id),
  homeChanged: () => {
    if (page === "home") home.shelf();
  },
});
let atlasLoad;
async function openAtlas(view, parts, hash) {
  if (!atlas) {
    try {
      atlasLoad ??= import("../atlas/atlas.js").then(({ createAtlas }) =>
        createAtlas({
          ...dependencies,
          getPlan,
          routeBetween,
          visitType,
          stopBadge: (s) => ui.categoryBadge(visitType(s)),
          openPlace: discovery.openPlace,
          guideForPlaces,
          renderLegGuide,
          localFare,
        }),
      );
      atlas = await atlasLoad;
    } catch {
      atlasLoad = null;
      if (activeHash === hash) {
        const target = view === "map" ? $("#map-overlay") : $("#route-results");
        target.hidden = false;
        target.innerHTML =
          "<p>The route tools could not load. Check your connection and try opening this section again.</p>";
      }
      return;
    }
  }
  if (activeHash === hash)
    view === "map" ? atlas.showMap(parts) : atlas.showDirections(parts);
}
home = createHome({
  getPlan,
  getSaved: () => discovery.saved,
  card: discovery.card,
});
kit = createKit({ ...dependencies, planner, resize: () => atlas?.resize() });
const passport = createPassport({
  mount: $("#passport-content"),
  announce,
  onChapterChange(date) {
    activeHash = `passport/${date}`;
    history.replaceState(null, "", `#${activeHash}`);
  },
});
function route(force = false, first = false) {
  const hash = location.hash.slice(1);
  if (!force && activeHash === hash) return;
  activeHash = hash;
  const [p, ...parts] = hash.split("/");
  if (p === "main") return;
  closeDialog();
  page = nav.some(([id]) => p === id)
    ? p
    : ["places", "place", "outing"].includes(p)
      ? "explore"
      : "home";
  for (const [id] of nav) $(`#view-${id}`).hidden = id !== page;
  for (const n of $$("[data-nav]")) {
    if (n.dataset.nav === page) n.setAttribute("aria-current", "page");
    else n.removeAttribute("aria-current");
  }
  if (!first) {
    window.scrollTo({ top: 0, behavior: "instant" });
    $("#" + page + "-title")?.focus({ preventScroll: true });
  }
  if (page === "home") home.render();
  if (page === "itinerary") {
    planner.render(parts[0]);
    if (DAYS.some((d) => d.date === parts[0]))
      document
        .getElementById("pl-title-" + parts[0])
        ?.scrollIntoView({ block: "start" });
  }
  if (page === "explore") discovery.render();
  if (page === "passport") passport.show(parts[0]);
  if (page === "near-hotel") {
    $("#stay-content").innerHTML = nearHotelView(parts[0]);
    if (parts[0] && !first)
      $(".stay-filters [aria-current]")?.focus({ preventScroll: true });
  }
  if (page === "map" || page === "directions") openAtlas(page, parts, hash);
  if (p === "place") discovery.openPlace(getPlace(parts[0]));
  if (p === "outing") discovery.openOuting(parts[0]);
  if (p === "places") $("#places-title").focus({ preventScroll: true });
  if (p === "copy") kit.shared(parts[0]);
  if (p === "master") kit.action("master");
  if (p === "hotel") kit.action("trip-info");
  if (p === "credits") kit.action("credits");
  document.title = `${page === "home" ? "Guangzhou & Foshan" : nav.find(([id]) => id === page)[1] + " · Guangzhou & Foshan"} — Lingnan Atlas`;
}
// Only reveal a venue photo once decoded enough to fire load. The independent
// artwork layer stays visible during loading and if the remote host is blocked.
for (const event of ["load", "error"]) {
  document.addEventListener(
    event,
    ({ target }) => {
      if (!(target instanceof HTMLImageElement)) return;
      const layer = target.closest(".venue-visual-photo");
      if (!layer) return;
      const ready = event === "load" && target.naturalWidth > 0;
      layer.classList.toggle("is-ready", ready);
      layer.inert = !ready;
      layer.previousElementSibling.inert = ready;
    },
    true,
  );
}
document.addEventListener("click", async (event) => {
  const t = event.target.closest('[data-action],a[href^="#"]');
  if (!t || event.defaultPrevented) return;
  if (
    t.tagName === "A" &&
    (event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0)
  )
    return;
  const a = t.dataset.action;
  if (a) {
    if (t.tagName === "A") event.preventDefault();
    if (discovery.action(a, t) || kit.action(a, t)) return;
    switch (a) {
      case "close":
        closeDialog();
        return;
      case "home-saved":
        discovery.showSaved();
        return;
      case "copy-link": {
        const input = $("#share-url");
        if (input)
          try {
            await navigator.clipboard.writeText(input.value);
            t.textContent = "Copied";
            announce("Copied.", true);
          } catch {
            input.focus();
            input.select();
            announce("Link selected. Use your device’s copy action.", true);
          }
        return;
      }
      case "native-share": {
        const url = $("#share-url")?.value;
        if (url && navigator.share)
          try {
            await navigator.share({ title: document.title, url });
          } catch {}
        return;
      }
      default:
        return;
    }
  }
  if (t.tagName === "A" && t.hash && t.hash !== "#main") {
    event.preventDefault();
    navigate(t.hash.slice(1));
  }
});
window.addEventListener("hashchange", () => route());
window.addEventListener("popstate", () => route());
discovery.init();
route(true, true);
