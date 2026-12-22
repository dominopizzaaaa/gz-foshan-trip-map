import { BASE, BAIYUN_T2 } from "../data/stay.js";
import { GUIDE_PLACES as PLACES } from "../data/guide-places.js";
import { DAYS } from "../data/journey.js";
import { OUTINGS, ROUTE_TIPS } from "../data/catalogue.js";
import {
  $,
  $$,
  button,
  link,
  externalLink,
  ext,
  icon,
  esc,
  categoryBadge,
  placeType,
  cityEn,
  getPlace,
  localPlace,
  placeLabel,
  placeCard,
  categories,
  coordinates,
  kmBetween,
  filterByType,
  matches,
  ranked,
  store,
} from "./common.js";
import { plate, imageForPlace, photoTag } from "./media.js";
import { download } from "./handoff.js";
export function createDiscovery({
  getPlan,
  getEndpoints,
  openDialog,
  closeDialog,
  navigate,
  share,
  announce,
  addPlace,
  homeChanged,
}) {
  const savedList = store.get("trip.saved", []),
    saved = new Set(
      (Array.isArray(savedList) ? savedList : []).filter((id) => getPlace(id)),
    );
  let only = false,
    limit = 12,
    origin = 0,
    activeId = null,
    needsRefresh = false;
  const onDays = (id, plan = getPlan()) =>
    DAYS.filter((d) => plan[d.date].some((s) => s.place === id));
  function card(p, plan = getPlan()) {
    const days = onDays(p.id, plan);
    return `<a class="place-card editorial-card" href="#place/${p.id}" data-action="details" data-id="${p.id}"><div class="card-plate">${plate(p)}${saved.has(p.id) ? `<span class="saved-flag" aria-label="Saved">${icon("bookmark")}</span>` : ""}</div><div class="card-copy"><div class="card-metadata">${categoryBadge(placeType(p))}<span class="eyebrow">${esc(cityEn(p))}</span></div><h3>${esc(p.name)}</h3><p class="chinese" lang="zh-Hans">${esc(p.name_zh)}</p><p class="card-excerpt">${esc(p.description)}</p><div class="card-tail">${days.length ? `<span>${icon("calendar")} ${days.map((d) => esc(d.tab)).join(" · ")}</span>` : "<span>Place details</span>"}${icon("arrow")}</div></div></a>`;
  }
  function render() {
    const query = $("#place-search").value,
      cat = $("#place-category").value,
      sort = $("#place-sort").value,
      anchor = getPlace(origin);
    let list = ranked(
      PLACES.filter(
        (p) =>
          matches(p, query) &&
          filterByType(p, cat) &&
          (!only || saved.has(p.id)),
      ),
    );
    if (sort === "name")
      list.sort((a, b) => a.name.localeCompare(b.name, "en"));
    if (sort === "near")
      list = list
        .filter((p) => coordinates(p) && p.id !== origin)
        .sort((a, b) => kmBetween(anchor, a) - kmBetween(anchor, b));
    $("#place-count").textContent =
      `${list.length} ${only ? "saved " : ""}${list.length === 1 ? "place" : "places"}${sort === "near" ? ` · Nearest to ${anchor.name} by straight-line distance, not walking distance` : ""}`;
    const plan = getPlan();
    $("#place-grid").innerHTML = list.length
      ? list
          .slice(0, limit)
          .map((p) => card(p, plan))
          .join("")
      : `<div class="empty"><h3>${only && !saved.size ? "Your collection starts here." : "No matching places."}</h3><p>${only && !saved.size ? "Open a place and choose Save place to keep it on this device." : "Try a shorter name or clear the current filters."}</p>${button("Show all places", "clear-filters")}</div>`;
    $('[data-action="saved"]').setAttribute("aria-pressed", only);
    $('[data-action="more"]').hidden = limit >= list.length;
    needsRefresh = false;
  }
  function reset() {
    only = false;
    origin = 0;
    $("#place-search").value = "";
    $("#place-category").value = "";
    $("#place-sort").value = "group";
    $('#place-sort option[value="near"]').textContent = "Near Canton Tower";
    limit = 12;
    render();
  }
  function openPlace(p) {
    if (!p) return;
    if (p.id === BASE.id || p.id === BAIYUN_T2.id) {
      openDialog(
        "route-point",
        p.name,
        `<p lang="zh-Hans">${esc(p.name_zh)}</p><p>${esc(p.pinLabel)}</p><div class="actions">${p.id === BASE.id ? link("Hotel, deliveries & flights", "hotel", "primary", "home") : link("Koh family flights", "hotel", "primary", "plane")}${externalLink("Find in Amap", localPlace(p))}</div>`,
      );
      return;
    }
    activeId = p.id;
    const d = onDays(p.id),
      img = imageForPlace(p),
      ends = getEndpoints(),
      hint =
        p.pinNote ||
        ROUTE_TIPS[p.id] ||
        (p.src === "override"
          ? "This pin is approximate. Verify the branch or entrance."
          : "Confirm the branch or entrance before leaving.");
    openDialog(
      "place",
      p.name,
      `${img ? `<figure class="detail-photo">${photoTag(img, { sizes: "(max-width: 650px) 95vw, 560px" })}<figcaption>${esc(img.caption)} · ${esc(img.credit)}</figcaption></figure>` : ""}<div class="place-meta">${categoryBadge(placeType(p))}<span class="fine-print">${cityEn(p)}</span></div><p class="place-chinese" lang="zh-Hans">${esc(p.name_zh)}</p><p>${esc(p.description)}</p><div class="actions">${button("Add to itinerary", "collect", `data-id="${p.id}"`, "primary", "calendar")}${button(saved.has(p.id) ? "Saved" : "Save place", "save", `data-id="${p.id}" aria-pressed="${saved.has(p.id)}"`, "secondary", "bookmark")}</div>${d.length ? `<p class="fine-print">In your plan: ${d.map((x) => `<a href="#itinerary/${x.date}">${x.tab}</a>`).join(" · ")}</p>` : ""}<dl class="place-facts">${[
        [
          "From the group list",
          [
            p.must ? "Must-do" : "",
            p.yes ? `${p.yes} yes votes` : "",
            ...(p.tags || []),
          ]
            .filter(Boolean)
            .join(" · "),
        ],
        ["Booking note", p.booking],
        ["Listed price (trip notes, not a live quote)", p.cost],
        ["Getting there (original trip note)", p.getting_there],
      ]
        .filter(([, v]) => v)
        .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
        .join(
          "",
        )}</dl><p class="fine-print">${p.pinSource ? `<a href="${esc(p.pinSource)}"${ext}>Map reference: ${esc(p.pinLabel)}</a> · ` : ""}${esc(hint)} Opening hours and current prices are not verified.</p><div class="actions">${link("Directions to here", `directions/${ends.from === p.id ? "-" : (ends.from ?? "-")}/${p.id}`, "secondary", "route")}${coordinates(p) ? link("Show on map", `map/${p.id}`, "secondary", "map") + button("Places nearby", "nearby", `data-id="${p.id}"`, "secondary", "compass") : ""}${link("Start from here", `directions/${p.id}/${ends.to === p.id ? "-" : (ends.to ?? "-")}`, "quiet", "pin")}${externalLink("Find in Amap", localPlace(p), "quiet")}</div><div class="actions">${button("Show in Chinese", "chinese", `data-id="${p.id}"`, "quiet", "language")}${button("Share place", "share-place", `data-id="${p.id}"`, "quiet", "share")}</div>`,
    );
  }
  function food(s) {
    const p = getPlace(s.place);
    if (!p) return;
    const nearby = s.food?.length
      ? s.food.map(getPlace).filter(Boolean)
      : ranked(
          PLACES.filter(
            (q) =>
              q.category === "Food" && q.id !== p.id && kmBetween(p, q) <= 2.2,
          ),
        )
          .sort((a, b) => kmBetween(p, a) - kmBetween(p, b))
          .slice(0, 4);
    openDialog(
      "food",
      "Food nearby",
      `<p class="eyebrow">${esc(p.name)}</p><p>${esc(s.foodArea || (!nearby.length ? "No named restaurant from the trip list has a nearby pin. Choose a branch locally." : "Suggestions from the group list. Approximate pins are not walking distances."))}</p>${nearby.map((q) => placeCard(q)).join("")}`,
    );
  }
  function openOuting(id) {
    if (!Object.hasOwn(OUTINGS, id)) return;
    const o = OUTINGS[id],
      stops = o.stops.map(getPlace);
    openDialog(
      "outing",
      o.title,
      `<p class="eyebrow">${esc(o.meta)}</p><p>${esc(o.description)}</p><div class="actions">${link("Follow on map", `map/outing/${id}`, "primary", "map")}${button("Share outing", "share-outing", `data-outing="${id}"`, "secondary", "share")}${button("Download notes", "download-outing", `data-outing="${id}"`, "quiet", "download")}</div><ol class="timeline">${stops.map((p, i) => `<li>${placeCard(p, "place-row", i + 1)}${stops[i + 1] ? link("Directions to next stop", `directions/${p.id}/${stops[i + 1].id}`, "quiet", "route") : ""}</li>`).join("")}</ol><p>${esc(o.tip)}</p>`,
    );
  }
  function init() {
    $("#place-category").innerHTML = categories("");
    $("#place-suggestions").innerHTML = PLACES.flatMap((p) => [
      p.name,
      p.name_zh,
    ])
      .map((n) => `<option value="${esc(n)}"></option>`)
      .join("");
    $("#outing-grid").innerHTML = Object.entries(OUTINGS)
      .map(
        ([id, o], i) =>
          `<article class="outing-card"><p class="eyebrow">OUTING Nº 0${i + 1}</p><h3>${esc(o.title)}</h3><p>${esc(o.description)}</p><a class="text-link" href="#outing/${id}">${esc(o.meta)} ${icon("arrow")}</a></article>`,
      )
      .join("");
    for (const [id, event] of [
      ["place-search", "input"],
      ["place-category", "change"],
      ["place-sort", "change"],
    ])
      $("#" + id).addEventListener(event, () => {
        limit = 12;
        render();
      });
    $("#dialog").addEventListener("close", () => {
      if (!needsRefresh || $("#dialog").open) return;
      render();
      if (!$("#view-explore").hidden)
        (
          $('#place-grid [data-id="' + activeId + '"]') ||
          $('[data-action="saved"]')
        ).focus({ preventScroll: true });
    });
  }
  function action(act, t) {
    const p = getPlace(t.dataset.id);
    switch (act) {
      case "details":
        openPlace(p);
        break;
      case "collect":
        if (p) addPlace(p.id);
        break;
      case "save":
        if (p) {
          const remove = saved.delete(p.id);
          if (!remove) saved.add(p.id);
          const ok = store.set("trip.saved", [...saved]);
          t.setAttribute("aria-pressed", String(!remove));
          t.querySelector("span").textContent = remove ? "Save place" : "Saved";
          needsRefresh = true;
          homeChanged();
          announce(
            ok
              ? remove
                ? "Removed from saved places."
                : "Place saved on this device."
              : "Updated for this visit only.",
            true,
          );
        }
        break;
      case "saved":
        only = !only;
        limit = 12;
        render();
        break;
      case "clear-filters":
        reset();
        break;
      case "more": {
        const n = limit;
        limit += 12;
        render();
        $$("#place-grid .place-card")[n]?.focus();
        break;
      }
      case "nearby":
        if (coordinates(p)) {
          reset();
          origin = p.id;
          $('#place-sort option[value="near"]').textContent = `Near ${p.name}`;
          $("#place-sort").value = "near";
          navigate("places");
          render();
        }
        break;
      case "chinese":
        if (p)
          openDialog(
            "chinese",
            "Show this name",
            `<p>Show this name to your driver or copy it into a maps app.</p><p lang="zh-Hans" class="driver-name">${esc(placeLabel(p))}</p>${button("Copy name", "copy-name", `data-id="${p.id}"`, "primary", "copy")} ${button("Back to place", "details", `data-id="${p.id}"`)}`,
          );
        break;
      case "copy-name":
        if (p)
          navigator.clipboard
            ?.writeText(placeLabel(p))
            .then(() => announce("Name copied.", true))
            .catch(() => announce("Select the Chinese name to copy it.", true));
        break;
      case "share-place":
        if (p) share(`place/${p.id}`, p.name);
        break;
      case "share-outing":
      case "download-outing": {
        const id = t.dataset.outing,
          o = Object.hasOwn(OUTINGS, id) && OUTINGS[id];
        if (o) {
          if (act === "share-outing") share(`outing/${id}`, o.title);
          else
            download(
              `${id}-outing.txt`,
              [
                o.title,
                o.description,
                o.tip,
                ...o.stops.map((id, i) => {
                  const p = getPlace(id);
                  return `${i + 1}. ${p.name} · ${placeLabel(p)}\n${p.description}\n${[p.booking, p.cost, ROUTE_TIPS[id], localPlace(p)].filter(Boolean).join("\n")}`;
                }),
              ].join("\n\n"),
            );
        }
        break;
      }
      default:
        return false;
    }
    return true;
  }
  return {
    init,
    render,
    food,
    card,
    openPlace,
    openOuting,
    action,
    saved,
    showSaved() {
      reset();
      only = true;
      render();
      navigate("places");
    },
  };
}
