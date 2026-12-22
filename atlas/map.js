import { venueHours } from "../src/venue.js";
import { createDriver, loadLeaflet } from "./leaflet.js";
import { mapTarget, dayEntries, cityName, nearby } from "./model.js";
import {
  modes,
  formatDistance,
  formatTime,
  navigationLink,
  routeHash,
} from "./routing.js";

export function createMapView(api, routeBetween) {
  const {
    places,
    days,
    getPlan,
    outings,
    getPlace,
    coordinates,
    categoryBadge,
    placeType,
    catLabel,
    placeCard,
    formName,
    icon,
    esc,
    button,
    link,
    externalLink,
    localPlace,
    placeLabel,
    placeCity,
    filterByType,
    matches,
    ranked,
    categories,
    navigate,
    announce,
    openPlace,
    openDialog,
    prefersLess,
  } = api;
  const $ = (id) => document.getElementById(id);
  const view = $("view-map"),
    element = $("map"),
    toolbar = $("map-toolbar"),
    list = $("map-list"),
    overlay = $("map-overlay"),
    legend = $("map-legend"),
    status = $("map-style");
  const cities = [...new Set(places.map(placeCity))].sort((a, b) =>
    cityName(a).localeCompare(cityName(b)),
  );
  const touch = window.matchMedia("(pointer: coarse)");
  const filter = { city: "", category: "", query: "", limit: 12 };
  let target = { kind: "all" },
    tourIndex = 0,
    job = 0,
    driver,
    gestures = false,
    members = [];
  const valid = (item) => !!coordinates(item.p);
  const option = (val, text, selected) =>
    `<option value="${esc(val)}"${selected ? " selected" : ""}>${esc(text)}</option>`;
  const nameOf = (entry) =>
    entry.stop?.name || entry.p?.name || "Custom activity";
  function setStatus(text) {
    if (status.textContent !== text) status.textContent = text;
  }
  function setOverlay(message, retry = false) {
    overlay.hidden = !message;
    overlay.innerHTML = message
      ? `<span>${esc(message)}</span>${retry ? button("Retry", "map-retry", "", "quiet") : ""}`
      : "";
  }
  function syncGestures() {
    const locked = touch.matches && !gestures;
    element.classList.toggle("touch-locked", locked);
    driver?.gestures(!locked);
    const btn = view.querySelector('[data-action="map-gestures"]');
    if (btn) {
      btn.hidden = !touch.matches || !driver;
      btn.setAttribute("aria-pressed", String(gestures));
    }
  }
  touch.addEventListener?.("change", syncGestures);
  // The original template placed the status after the entire mobile place list.
  // Keep tile failure and attribution context beside the map controls instead.
  view.querySelector(".map-access")?.append(status);
  function rows() {
    switch (target.kind) {
      case "day":
        return dayEntries(target.day, getPlan(), getPlace);
      case "outing":
        return target.outing.stops.map((id, i) => ({
          p: getPlace(id),
          label: i + 1,
        }));
      case "leg":
        return [
          { p: target.from, label: "A" },
          { p: target.to, label: "B" },
        ];
      case "place":
        return [{ p: target.place, label: null }];
      default:
        return ranked(
          places.filter(
            (p) =>
              (!filter.city || placeCity(p) === filter.city) &&
              filterByType(p, filter.category) &&
              matches(p, filter.query),
          ),
        ).map((p) => ({ p, label: null }));
    }
  }
  function renderToolbar() {
    const { kind, day, outing, from, to, mode } = target;
    const context =
      kind === "day"
        ? day.title
        : kind === "outing"
          ? outing.title
          : kind === "leg"
            ? `${modes[mode].label}: ${from.name} → ${to.name}`
            : kind === "place"
              ? target.place.name
              : "";
    const back =
      kind === "day"
        ? link("Day plan", `itinerary/${day.date}`, "quiet", "calendar")
        : kind === "outing"
          ? link("Outing details", `outing/${target.id}`, "quiet", "compass")
          : kind === "leg"
            ? link(
                "Travel options",
                routeHash(from.id, to.id),
                "quiet",
                "route",
              )
            : "";
    const selector = `<label class="select-control" for="map-day">Map view<select id="map-day">${option("map", "All places", kind === "all")}${kind === "leg" || kind === "place" ? option("", kind === "leg" ? "Selected route" : "Selected place", true) : ""}<optgroup label="Your day plan">${days.map((d, i) => option(`map/day/${d.date}`, `${i + 1} · ${d.tab} · ${d.title}`, kind === "day" && d.date === day.date)).join("")}</optgroup><optgroup label="Curated outings">${Object.entries(
      outings,
    )
      .map(([id, o]) =>
        option(
          `map/outing/${id}`,
          o.title,
          kind === "outing" && target.id === id,
        ),
      )
      .join("")}</optgroup></select></label>`;
    const catalogue = `<label class="select-control" for="map-city">City<select id="map-city">${option("", "All cities", !filter.city)}${cities.map((c) => option(c, cityName(c), c === filter.city)).join("")}</select></label><label class="select-control" for="map-category">Category<select id="map-category">${categories(filter.category)}</select></label><label class="atlas-search" for="map-search">Find a pin<span class="search-box">${icon("search")}<input id="map-search" type="search" autocomplete="off" placeholder="English or Chinese name" value="${esc(filter.query)}"></span></label>`;
    toolbar.innerHTML = `<div class="atlas-filters">${selector}${kind === "all" ? catalogue : ""}</div><div class="atlas-context">${context ? `<p class="map-context">${esc(context)}</p>` : ""}${back}${button(kind === "all" ? "Reset map" : "All pins", "map-reset", "", "secondary", "map")}</div>`;
  }
  function renderLegend(entries) {
    const types = [
      ...new Set(entries.filter(valid).map((e) => placeType(e.p))),
    ];
    legend.hidden = !types.length;
    legend.innerHTML = types
      .map((type) => `<li>${categoryBadge(type)}</li>`)
      .join("");
  }
  const mappedRow = (p, after = "") =>
    `<a class="place-row atlas-row" href="#map/${esc(p.id)}">${formName(p)}${after}${icon("chevron")}</a>`;
  function planRow(entry, next) {
    const { p, label } = entry;
    if (!valid(entry))
      return `<li class="atlas-unpinned"><b class="index">${label}</b><div>${api.stopBadge?.(entry.stop) || ""}<strong>${esc(nameOf(entry))}</strong><small>No map pin</small></div></li>`;
    const alias =
      nameOf(entry) !== p.name
        ? `<p class="atlas-alias">${esc(nameOf(entry))}</p>`
        : "";
    const leg =
      next && valid(next) && next.p.id !== p.id
        ? link(
            `Directions to stop ${next.label}`,
            routeHash(p.id, next.p.id),
            "quiet",
            "route",
          )
        : "";
    return `<li>${alias}${placeCard(p, "place-row", label, false, api.visitType?.(entry.stop))}${leg}</li>`;
  }
  function renderList(entries) {
    switch (target.kind) {
      case "day": {
        const pinned = entries.filter(valid);
        list.innerHTML = `<p class="eyebrow">Your plan · ${esc(target.day.tab)}</p><h2>Stops on this day</h2><p class="fine-print">${pinned.length} of ${entries.length} stops pinned. Numbers match your day plan. Dotted lines connect pins in order, not by road.</p>${entries.length ? `<ol class="timeline">${entries.map((entry, i) => planRow(entry, entries[i + 1])).join("")}</ol>` : '<p class="empty">No stops on this day yet. Add one in the day plan.</p>'}`;
        break;
      }
      case "outing": {
        const { outing } = target,
          p = entries[tourIndex]?.p,
          next = entries[tourIndex + 1]?.p;
        list.innerHTML = `<p class="eyebrow">Guided outing</p><h2>Stop ${tourIndex + 1} of ${entries.length}</h2><p class="atlas-stop-name">${esc(p?.name)}</p><p class="fine-print">Dotted lines show the order of stops, not a road route.</p><div class="actions atlas-tour">${button("Previous stop", "tour-step", `data-step="-1"${tourIndex === 0 ? " disabled" : ""}`)}${button("Next stop", "tour-step", `data-step="1"${tourIndex >= entries.length - 1 ? " disabled" : ""}`, "primary", "chevron")}</div><ol class="timeline">${entries
          .filter((e) => e.p)
          .map(
            (e) =>
              `<li>${placeCard(e.p, "place-row", e.label, e.label === tourIndex + 1)}</li>`,
          )
          .join(
            "",
          )}</ol>${p && next ? link("Directions to next stop", routeHash(p.id, next.id), "secondary", "route") : ""}<p class="fine-print atlas-map-tip">${esc(outing.tip)}</p>`;
        break;
      }
      case "leg": {
        const { from: a, to: b, mode } = target,
          nav = navigationLink(a, b, mode, placeLabel, placeCity);
        list.innerHTML = `<p class="eyebrow">${esc(modes[mode].label)}</p><h2>Route stops</h2><p class="fine-print" id="map-route-summary" role="status">Checking the road network…</p><ol class="timeline">${entries.map((e) => `<li>${placeCard(e.p, "place-row", e.label)}</li>`).join("")}</ol><div class="actions">${externalLink(nav.label, nav.url, "primary")}${link("Compare options", routeHash(a.id, b.id), "secondary", "route")}</div>`;
        break;
      }
      case "place": {
        const p = target.place,
          near = nearby(p, places, placeCity);
        list.innerHTML = `<p class="eyebrow">${coordinates(p) ? "Selected pin" : "No confirmed pin"} · ${esc(cityName(placeCity(p)))}</p><h2>${esc(p.name)}</h2>${p.name_zh ? `<p class="atlas-pin-name" lang="zh-Hans">${esc(p.name_zh)}</p>` : ""}${categoryBadge(placeType(p))}${venueHours(p, { linked: true })}${p.pinNote ? `<p class="fine-print">${esc(p.pinNote)}</p>` : ""}<div class="actions">${button("Place details", "details", `data-id="${esc(p.id)}"`, "secondary", "book")}${link("Directions here", routeHash(null, p.id), "primary", "route")}${externalLink("Find in Amap", localPlace(p), "quiet")}</div>${near.length ? `<h3 class="atlas-nearby-title">Other pins nearby</h3><p class="fine-print">Straight-line distances, not walking routes.</p>${near.map(({ p: q, km }) => mappedRow(q, `<small class="atlas-distance">~${esc(formatDistance(km * 1000))}</small>`)).join("")}` : ""}`;
        break;
      }
      default: {
        const label = filter.city ? cityName(filter.city) : "All cities";
        list.innerHTML = `<p class="eyebrow">${esc(label)}</p><h2>${entries.length} ${entries.length === 1 ? "place" : "places"}</h2><p class="fine-print">Choose a place to see its pin and nearby stops.</p>${
          entries.length
            ? entries
                .slice(0, filter.limit)
                .map((e) => mappedRow(e.p))
                .join("")
            : `<p class="empty">No places match these filters. Try another city, category or name.</p>`
        }${entries.length > filter.limit ? button("Show more places", "map-more") : ""}`;
      }
    }
  }
  function pickGroup(group) {
    members = group;
    openDialog(
      "cluster",
      "Places at this pin",
      group
        .map(
          (e, i) =>
            `<button type="button" class="button place-row" data-action="map-member" data-index="${i}">${e.label !== null ? `<b class="index">${esc(e.label)}</b>` : ""}${formName(e.p)}${icon("chevron")}</button>`,
        )
        .join(""),
    );
  }
  const markerHTML = ({ p, label }) =>
    `<span class="pin-symbol" data-type="${esc(placeType(p))}" aria-hidden="true">${categoryBadge(placeType(p))}${label === null ? "" : `<span class="pin-index">${esc(label)}</span>`}</span>`;
  const markerTitle = ({ p, label }) =>
    `${label === null ? "" : `${label}. `}${p.name} · ${catLabel(p)}`;
  async function refresh(recenter = true, toolbarToo = true) {
    if (view.hidden) return;
    const revision = ++job,
      entries = rows();
    if (toolbarToo) renderToolbar();
    renderList(entries);
    renderLegend(entries);
    const current = () => !view.hidden && revision === job;
    try {
      if (!driver) {
        setOverlay("Loading map controls…");
        const L = await loadLeaflet();
        if (!current()) return;
        setStatus("Loading street map · place pins are ready.");
        driver = createDriver(L, {
          element,
          unlocked: !touch.matches || gestures,
          validPoint: coordinates,
          markerHTML,
          markerTitle,
          pickGroup,
          setStatus,
          prefersLess,
        });
        syncGestures();
      }
      if (!current()) return;
      driver.resize();
      const pins = entries.filter(valid);
      driver.markers(
        pins.map((e) => ({
          ...e,
          choose: () => {
            if (target.kind === "outing") {
              tourIndex = e.label - 1;
              renderList(entries);
            }
            openPlace(e.p);
          },
        })),
        target.kind === "all",
      );
      const schematic = target.kind === "day" || target.kind === "outing";
      driver.line(
        schematic ? pins.map(({ p }) => [p.lon, p.lat]) : null,
        schematic,
      );
      if (recenter)
        driver.fit(
          pins.map((e) => e.p),
          target.kind === "place" ? 15 : 14,
        );
      setOverlay(
        !pins.length
          ? entries.length
            ? "These stops have no map pins. Their order is shown in the list."
            : "No places to show on this map."
          : "",
      );
      if (target.kind === "leg") {
        const { from, to, mode } = target;
        setOverlay("Loading road route…");
        const road = await routeBetween(from, to, mode);
        if (!current()) return;
        if (road) {
          driver.line(road.coords, false);
          if (recenter)
            driver.fit(road.coords.map(([lon, lat]) => ({ lon, lat })));
          $("map-route-summary").textContent =
            `Road route · ${formatDistance(road.distance)} · ~${formatTime(road.duration)} (excluding live traffic).`;
          setOverlay("");
        } else {
          $("map-route-summary").textContent =
            "No road route is available. Check the route in your navigation app.";
          setOverlay(
            "No road route found. Only the two endpoint pins are shown.",
            true,
          );
        }
      }
    } catch {
      if (!current()) return;
      setStatus("Interactive map unavailable · the place list still works.");
      setOverlay(
        "The map could not load. Use the list to browse places or open Amap.",
        true,
      );
      if (target.kind === "leg")
        $("map-route-summary").textContent =
          "Map unavailable. Open this route in your navigation app below.";
    }
  }
  function step(offset) {
    if (target.kind !== "outing" || (offset !== -1 && offset !== 1)) return;
    const entries = rows(),
      n = tourIndex + offset;
    if (!entries[n]?.p) return;
    tourIndex = n;
    renderList(entries);
    driver?.center(entries[n].p);
    (
      list.querySelector(`[data-step="${offset}"]:not(:disabled)`) ||
      list.querySelector("[data-step]:not(:disabled)")
    )?.focus({ preventScroll: true });
    announce(`Stop ${n + 1} of ${entries.length}: ${entries[n].p.name}`);
  }
  return {
    show(parts = []) {
      target = mapTarget(parts, { days, outings, getPlace });
      tourIndex = 0;
      members = [];
      filter.limit = 12;
      return refresh(true);
    },
    refresh,
    resize() {
      if (!view.hidden) driver?.resize();
    },
    action(name, el) {
      if (view.hidden) return false;
      if (
        name === "map-member" &&
        el.closest('dialog[open][data-page="cluster"]')
      ) {
        members[Number(el.dataset.index)]?.choose();
        return true;
      }
      if (!view.contains(el)) return false;
      switch (name) {
        case "map-list":
          list.focus();
          break;
        case "map-gestures":
          gestures = !gestures;
          syncGestures();
          break;
        case "map-retry":
          refresh();
          break;
        case "map-reset":
          Object.assign(filter, {
            city: "",
            category: "",
            query: "",
            limit: 12,
          });
          navigate("map");
          break;
        case "map-more": {
          const n = filter.limit;
          filter.limit += 12;
          renderList(rows());
          list.querySelectorAll(".atlas-row")[n]?.focus();
          break;
        }
        case "tour-step":
          step(Number(el.dataset.step));
          break;
        default:
          return false;
      }
      return true;
    },
    input(el) {
      if (!view.hidden && target.kind === "all" && el.id === "map-search") {
        filter.query = el.value;
        filter.limit = 12;
        refresh(true, false);
      }
    },
    change(el) {
      if (view.hidden) return;
      if (el.id === "map-day" && el.value) {
        navigate(el.value);
        return;
      }
      if (
        target.kind !== "all" ||
        (el.id !== "map-city" && el.id !== "map-category")
      )
        return;
      filter[el.id === "map-city" ? "city" : "category"] = el.value;
      filter.limit = 12;
      refresh(true, false);
    },
  };
}
