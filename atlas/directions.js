import { BASE, BAIYUN_T2 } from "../data/stay.js";
import {
  modes,
  navigationLink,
  routeHash,
  formatDistance,
  formatTime,
  validPoint,
} from "./routing.js";

export function createDirections(api, routeBetween) {
  const {
    places,
    getPlace,
    icon,
    esc,
    formName,
    catLabel,
    matches,
    ranked,
    openDialog,
    dialogBody,
    announce,
    share,
    button,
    link,
    externalLink,
    placeLabel,
    placeCity,
    guideForPlaces,
    renderLegGuide,
    localFare,
  } = api;
  const $ = (id) => document.getElementById(id);
  const view = $("view-directions"),
    resultsNode = $("route-results");
  const dialog = dialogBody.closest("dialog");
  let from = null,
    to = null,
    picker = null,
    results = null,
    busy = false,
    revision = 0;
  const endpoints = () => ({ from, to });
  function setEndpoints(a, b) {
    if (from === a && to === b) return;
    from = a;
    to = b;
    results = null;
    busy = false;
    ++revision;
  }
  function syncURL() {
    history.replaceState(history.state, "", `#${routeHash(from, to)}`);
  }
  function updateForm() {
    for (const [end, p] of [
      ["from", getPlace(from)],
      ["to", getPlace(to)],
    ]) {
      const node = $(`${end}-button`),
        role = end === "from" ? "starting point" : "destination";
      node.innerHTML =
        (p ? formName(p) : `<span>Choose ${role}</span>`) + icon("chevron");
      node.setAttribute(
        "aria-label",
        p ? `${p.name} · ${catLabel(p)} · Change ${role}` : `Choose ${role}`,
      );
    }
    const incomplete = !getPlace(from) || !getPlace(to);
    $("swap-button").disabled = from === null && to === null;
    $("compare-button").disabled = incomplete || from === to || busy;
    $("route-hint").textContent = incomplete
      ? "Choose two places from the guide. Search by English or Chinese name."
      : from === to
        ? "Choose two different places."
        : "Travel times are estimates, not live traffic or timetables.";
  }
  function renderPicker(q) {
    const other = picker === "from" ? to : from;
    const pool = q.trim() ? [...places, BASE, BAIYUN_T2] : places;
    const list = ranked(pool.filter((p) => p.id !== other && matches(p, q)));
    const limit = q.trim() ? 20 : 8;
    $("picker-count").textContent = q.trim()
      ? `${Math.min(list.length, limit)} of ${list.length} matches`
      : "Popular places · search to find any stop";
    $("picker-results").innerHTML = list.length
      ? list
          .slice(0, limit)
          .map(
            (p) =>
              `<button type="button" class="button place-row" data-action="choose" data-id="${esc(p.id)}">${formName(p)}${icon("chevron")}</button>`,
          )
          .join("")
      : '<p class="empty">No matches. Try a shorter name or another spelling.</p>';
  }
  function pick(end) {
    if (end !== "from" && end !== "to") return;
    picker = end;
    openDialog(
      "picker",
      end === "from" ? "Choose a starting point" : "Choose a destination",
      `<label for="picker-search">Search the trip list</label><div class="search-box">${icon("search")}<input id="picker-search" type="search" autocomplete="off" placeholder="English or Chinese place name"></div><p class="fine-print" id="picker-count" role="status"></p><div id="picker-results"></div>`,
    );
    renderPicker("");
  }
  function renderMode(mode, a, b, guide) {
    const node = $(`mode-${mode}`);
    if (!node) return;
    const r = results?.[mode];
    let body;
    if (mode === "transit") {
      body = `<p><strong>No live timetable</strong></p><p>${esc(guide?.transit || "Check the current bus or metro route, transfers, fares and last departure in Amap before you leave.")}</p>`;
    } else if (r) {
      body = `<p class="mode-time">~${formatTime(r.duration)}</p><p class="fine-print">${formatDistance(r.distance)} · ${esc(r.source)}</p>${mode === "driving" ? `<p class="fare-note">${esc(guide?.fare || localFare(r.distance, a, b))}</p>` : ""}`;
    } else if (!Object.hasOwn(results || {}, mode)) {
      body = '<p class="fine-print">Checking the road network…</p>';
    } else {
      body = `<p><strong>No route estimate</strong></p><p class="fine-print">${validPoint(a) && validPoint(b) ? "The routing service is unavailable or could not confirm a suitable path between these pins." : "One or both places have no confirmed pin. Check the exact address in your navigation app."}</p>`;
    }
    const nav = navigationLink(a, b, mode, placeLabel, placeCity);
    node.innerHTML = `${body}<div class="mode-actions">${r ? link("Show route", `map/leg/${a.id}/${b.id}/${mode}`, "secondary", "map") : ""}${externalLink(nav.label, nav.url, "quiet")}</div>`;
  }
  function renderResults() {
    resultsNode.setAttribute("aria-busy", String(busy));
    const a = getPlace(from),
      b = getPlace(to);
    if (!a || !b || a.id === b.id || !results) {
      resultsNode.innerHTML = `<div class="empty atlas-route-empty">${icon("route")}<p class="eyebrow">Route comparison</p><h2>Ways to get there</h2><p>Compare a pair of places by car, public transport, walking and cycling. Where a road route is available, you can see its path on the map.</p></div>`;
      return;
    }
    const guide = guideForPlaces(a, b);
    resultsNode.innerHTML = `<div class="result-heading"><p class="eyebrow">A → B</p><h2 id="results-heading" tabindex="-1">Travel options</h2><p>${esc(a.name)} → ${esc(b.name)}</p>${[
      a,
      b,
    ]
      .filter((p) => p.pinNote)
      .map((p) => `<p class="fine-print">${esc(p.pinNote)}</p>`)
      .join("")}</div>
      <div class="mode-grid">${Object.entries(modes)
        .map(
          ([id, m]) =>
            `<article class="mode-card"><h3>${icon(m.icon)} ${m.label}</h3><div id="mode-${id}" class="mode-body"></div></article>`,
        )
        .join("")}</div>
      ${guide ? `<details class="atlas-leg-guide"><summary>Planning notes &amp; transport sources</summary><p class="fine-print">From the trip guide · estimates, not bookings or live services.</p>${renderLegGuide(guide)}</details>` : ""}
      <div class="actions result-footer">${button("Copy both place names", "copy-route", "", "secondary", "copy")}${button("Share these directions", "share-route", "", "secondary", "share")}</div>
      <p class="fine-print">Road estimates exclude live traffic. Taxi budgets exclude tolls and vary by time and vehicle size. Check the branch or entrance in your navigation app.</p>`;
    for (const id of Object.keys(modes)) renderMode(id, a, b, guide);
  }
  async function compare(focusResults) {
    const a = getPlace(from),
      b = getPlace(to);
    if (view.hidden || !a || !b || a.id === b.id || busy) return;
    const job = ++revision,
      guide = guideForPlaces(a, b);
    results = {};
    busy = true;
    updateForm();
    renderResults();
    if (focusResults) {
      $("results-heading")?.focus({ preventScroll: true });
      $("results-heading")?.scrollIntoView({ block: "nearest" });
    }
    await Promise.all(
      Object.keys(modes)
        .filter((m) => modes[m].profile)
        .map(async (m) => {
          const result =
            validPoint(a) && validPoint(b) ? await routeBetween(a, b, m) : null;
          if (job !== revision) return;
          results[m] = result;
          if (!view.hidden) renderMode(m, a, b, guide);
        }),
    );
    if (job !== revision) return;
    busy = false;
    if (!view.hidden) {
      updateForm();
      resultsNode.setAttribute("aria-busy", "false");
      announce("Travel options updated.");
    }
  }
  function show(parts = []) {
    if (parts.length)
      setEndpoints(
        getPlace(parts[0])?.id ?? null,
        getPlace(parts[1])?.id ?? null,
      );
    updateForm();
    renderResults();
    if (parts.length && !results) compare(false);
  }
  function action(name, target) {
    if (view.hidden) return false;
    if (name === "choose") {
      if (
        !dialog.open ||
        dialog.dataset.page !== "picker" ||
        !dialog.contains(target)
      )
        return false;
      const p = getPlace(target.dataset.id),
        end = picker;
      if (
        p &&
        (end === "from" || end === "to") &&
        p.id !== (end === "from" ? to : from)
      ) {
        setEndpoints(end === "from" ? p.id : from, end === "to" ? p.id : to);
        syncURL();
        updateForm();
        renderResults();
        picker = null;
        dialog.close();
        $(`${end}-button`).focus();
      }
      return true;
    }
    if (!view.contains(target)) return false;
    switch (name) {
      case "pick":
        pick(target.dataset.end);
        break;
      case "swap":
        setEndpoints(to, from);
        syncURL();
        updateForm();
        renderResults();
        break;
      case "compare":
        compare(true);
        break;
      case "share-route":
        share(routeHash(from, to), "Directions for the next stop");
        break;
      case "copy-route": {
        const a = getPlace(from),
          b = getPlace(to);
        if (!a || !b) break;
        const names = `${placeLabel(a)} → ${placeLabel(b)}`,
          nav = navigationLink(a, b, "transit", placeLabel, placeCity);
        openDialog(
          "local-route",
          "Copy both place names",
          `<p>Use these names to confirm the exact branch, stop or entrance.</p><label for="share-url">Starting point → destination</label><input id="share-url" class="text-input" value="${esc(names)}" readonly lang="zh-Hans"><div class="actions">${button("Copy names", "copy-link", "", "primary", "copy")}${externalLink("Check public transport", nav.url)}</div>`,
        );
        break;
      }
      default:
        return false;
    }
    return true;
  }
  return {
    show,
    action,
    endpoints,
    input(target) {
      if (
        !view.hidden &&
        dialog.open &&
        dialog.dataset.page === "picker" &&
        target.id === "picker-search"
      )
        renderPicker(target.value);
    },
  };
}
