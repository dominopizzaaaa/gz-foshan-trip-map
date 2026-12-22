import { createModel, LIMIT, scheduleNotes } from "./model.js";
import { CAT } from "../data/catalogue.js";
import { categoryBadge } from "../src/common.js";
import {
  applyTiming,
  dayTiming,
  visitType,
  timingCaption,
  originalOf,
} from "./timing.js";

const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const glyphs = {
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  edit: "m15 5 4 4M4 20l4-1 12-12-3-3L5 16z",
  move: "M8 5v14m-3-11 3-3 3 3m5 11V5m-3 11 3 3 3-3",
  map: "m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16",
  undo: "M8 5 3 10l5 5M3 10h10a7 7 0 0 1 7 7v2",
  redo: "m16 5 5 5-5 5m5-5H11a7 7 0 0 0-7 7v2",
  history: "M3 5v5h5m-5 0a9 9 0 1 1 1 7m8-11v6l3 2",
  more: "M4 7h16M4 12h16M4 17h16",
  check: "m5 12 4 4 10-10",
  arrow: "M4 12h15m-5-5 5 5-5 5",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0zM12 8v3",
  note: "M5 3h14v14l-4 4H5zM8 8h8M8 12h6",
  route: "M4 6h12a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h12m-3-3 3 3-3 3",
};
const icon = (k) =>
  glyphs[k]
    ? `<svg class="pl-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg>`
    : "";
const button = (cmd, label, symbol = "", attrs = "", style = "") =>
  `<button type="button" class="pl-button ${style}" data-plan-cmd="${cmd}" ${attrs}>${icon(symbol)}${esc(label)}</button>`;
const link = (hash, label, symbol = "") =>
  `<a class="pl-button" href="#${esc(hash)}">${icon(symbol)}${esc(label)}</a>`;
const submit = (label) =>
  `<button type="submit" class="pl-button pl-primary">${esc(label)}${icon("arrow")}</button>`;
const memoAttrs = (date, id = "") =>
  `data-plan-date="${esc(date)}" ${id ? `data-plan-id="${esc(id)}"` : ""}`;
const hasPin = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon);
const getStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
const safePhoto = (value) => {
  try {
    const u = new URL(value, "https://example.invalid");
    return typeof value === "string" &&
      value.trim() &&
      /^(https?:)$/.test(u.protocol)
      ? value
      : "";
  } catch {
    return "";
  }
};

export function createPlanner({
  days,
  legacyDays = [],
  places,
  mount,
  navigate,
  openDialog,
  closeDialog,
  announce = () => {},
  photo = () => "",
  onChange = () => {},
  food,
  onward = () => "",
  enhance = () => {},
}) {
  const model = createModel({
      days,
      legacyDays,
      places,
      storage: getStorage(),
    }),
    byPlace = new Map(places.map((p) => [p.id, p]));
  const byDate = new Map(days.map((d) => [d.date, d]));
  const nameOf = (s) => s.name || byPlace.get(s.place)?.name || "Custom stop";
  const doc = mount.ownerDocument;
  let active = days[0].date,
    expanded = true,
    drag = null,
    dialogRoot = null,
    context = null;
  const tell = (s) => announce(s, true);
  const placeByValue = (v) =>
    typeof v === "number" || (typeof v === "string" && /^\d+$/.test(v))
      ? byPlace.get(Number(v))
      : undefined;
  const opt = (value, title, selected = false) =>
    `<option value="${esc(value)}"${selected ? " selected" : ""}>${esc(title)}</option>`;
  const datesMenu = (date) =>
    days
      .map((d, i) =>
        opt(
          d.date,
          `${String(i + 1).padStart(2, "0")} · ${d.tab} — ${d.title}`,
          d.date === date,
        ),
      )
      .join("");
  const stopNow = (date, id) => model.getPlan()[date]?.find((s) => s.id === id);
  const focusCmd = (cmd, date, id) => {
    const el = [...mount.querySelectorAll("[data-plan-cmd]")].find(
      (b) =>
        b.dataset.planCmd === cmd &&
        (!date || b.dataset.planDate === date) &&
        (!id || b.dataset.planId === id),
    );
    el?.focus({ preventScroll: true });
    return el;
  };
  function close() {
    closeDialog();
    dialogRoot = null;
    context = null;
  }
  function dialog(type, title, html, ctx = {}) {
    context = { type, ...ctx };
    openDialog(
      `planner-${type}`,
      title,
      `<div data-plan-dialog class="pl-dialog">${html}<p class="pl-error" role="alert" data-plan-error hidden></p></div>`,
    );
    dialogRoot = doc.querySelector("[data-plan-dialog]");
    if (!dialogRoot) return;
    dialogRoot.addEventListener("click", handleClick);
    dialogRoot.addEventListener("submit", handleSubmit);
    dialogRoot.addEventListener("input", handleInput);
    dialogRoot.addEventListener("change", handleChange);
  }
  function failure(error) {
    const msg = error instanceof Error ? error.message : String(error);
    const p =
      dialogRoot?.isConnected && dialogRoot.querySelector("[data-plan-error]");
    if (p) {
      p.hidden = false;
      p.textContent = msg;
    }
    tell(msg);
  }
  function visit(date, focus = true) {
    if (!byDate.has(date)) return;
    active = date;
    expanded = true;
    paint();
    navigate?.(`itinerary/${date}`);
    if (focus) focusCmd("day", date)?.scrollIntoView?.({ block: "nearest" });
  }
  function changed(
    label,
    {
      date = active,
      id = "",
      focus = "day",
      go = false,
      modal = true,
      mutated = true,
    } = {},
  ) {
    if (modal && dialogRoot?.isConnected) close();
    active = date;
    expanded = true;
    paint();
    if (mutated) onChange();
    if (go) navigate?.(`itinerary/${date}`);
    const focused = focusCmd(focus, date, id) || focusCmd(focus);
    focused?.scrollIntoView?.({ block: "nearest" });
    tell(`${label} ${model.saveStatus()}`);
  }
  function renderStop(day, s, i, next, timing, nextTiming, warnings) {
    const p = byPlace.get(s.place),
      name = nameOf(s),
      attrs = memoAttrs(day.date, s.id);
    const source = timing.suggestTime
      ? "Suggested"
      : originalOf(s)?.stop.time && originalOf(s).stop.time === s.time
        ? "Trip time"
        : s.time
          ? "Your time"
          : "";
    return `<li class="pl-stop${s.done ? " is-done" : ""}" ${attrs} data-plan-drop="before">
      <div class="pl-time"><span class="pl-seq">STOP ${String(i + 1).padStart(2, "0")}</span><span>${esc(timing.time || s.timeLabel || "Flexible")}</span>${source ? `<small class="pl-time-source">${source}</small>` : ""}${timing.duration ? `<small>${timing.duration} min${timing.suggestDuration ? " suggested" : ""}</small>` : ""}</div>
      <div class="pl-stop-main"><div class="pl-stop-top"><div class="pl-stop-name"><div class="pl-type">${categoryBadge(visitType(s))}</div><h4>${p ? `<a href="#place/${p.id}">${esc(name)}</a>` : esc(name)}</h4>${p?.name_zh ? `<span lang="zh-Hans">${esc(p.name_zh)}</span>` : ""}</div>
      ${button("done", "", s.done ? "check" : "", `${attrs} aria-pressed="${!!s.done}" aria-label="${esc(`${s.done ? "Mark not complete" : "Mark complete"}: ${name}`)}" title="${s.done ? "Completed" : "Mark complete"}"`, "pl-complete")}</div>
      ${s.note ? `<p class="pl-description">${esc(s.note)}</p>` : ""}
      ${s.personalNote ? `<p class="pl-personal">${icon("note")}<span><b>My note</b> ${esc(s.personalNote)}</span></p>` : ""}
      ${!hasPin(p) ? `<p class="pl-pin-note">${icon("pin")}${p ? "No confirmed map pin. Check the exact branch or meeting point." : "No linked place. This stop won’t appear as a pin on the day map."}</p>` : ""}
      ${warnings?.length ? `<ul class="pl-warnings">${warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
      <div class="pl-actions pl-stop-actions">${button("edit", "Edit", "edit", `${attrs} aria-label="Edit ${esc(name)}"`)}${button("move", "Move", "move", `${attrs} draggable="true" data-plan-drag aria-label="Move ${esc(name)}" title="Move to a position or day; drag on desktop"`)}${button("options", "More", "more", `${attrs} aria-label="More options for ${esc(name)}"`)}</div>
      </div>${next ? onward(s, next, timing, nextTiming, day.date) : ""}</li>`;
  }
  function daySection(day, i, stops) {
    const open = active === day.date && expanded,
      num = String(i + 1).padStart(2, "0"),
      thumb = safePhoto(photo(day.photo));
    const complete = stops.filter((s) => s.done).length,
      customized = JSON.stringify(stops) !== JSON.stringify(day.stops);
    const routeChanged =
      stops.length !== day.stops.length ||
      stops.some(
        (s, j) => s.id !== day.stops[j].id || s.place !== day.stops[j].place,
      );
    const outline = `<p>${esc(day.intro)}</p><div class="pl-tags">${(day.tags || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div>`;
    const intro = routeChanged
      ? `<p class="pl-kicker">Personal route</p><details class="pl-master-outline"><summary>Master outline: ${esc(day.title)}</summary>${outline}</details>`
      : `<p class="pl-kicker">${esc(day.pace)}${customized ? " · Your version" : ""}</p>${outline}`;
    const titleId = `pl-title-${day.date}`,
      panelId = `pl-body-${day.date}`,
      timings = open ? dayTiming(day, stops) : [],
      warnings = open ? scheduleNotes(applyTiming(day, stops), nameOf) : null;
    return `<article class="pl-day ${open ? "is-open" : ""}" data-plan-date="${esc(day.date)}">
      <h2 class="pl-day-heading"><button id="${titleId}" type="button" class="pl-day-toggle" data-plan-cmd="day" ${memoAttrs(day.date)} data-plan-drop="end" aria-expanded="${open}" aria-controls="${panelId}">
        <span class="pl-day-num"><small>DAY</small>${num}</span><span class="pl-day-title"><small>${esc(day.tab)}${routeChanged ? " <i> / </i> PERSONAL ROUTE" : day.region ? ` <i> / </i> ${esc(day.region)}` : ""}</small><strong>${routeChanged ? "Your day plan" : esc(day.title)}</strong></span>
        <span class="pl-count">${complete ? `${complete}/${stops.length} done` : `${stops.length} stops`}</span>${thumb && !routeChanged ? `<img class="pl-thumb" src="${esc(thumb)}" loading="lazy" alt="">` : ""}<span class="pl-expand">${icon(open ? "minus" : "plus")}</span></button></h2>
      <div id="${panelId}" role="region" aria-labelledby="${titleId}"${!open ? " hidden" : ""}>${
        open
          ? `<div class="pl-day-intro"><div>${intro}</div><div class="pl-actions">${link(`map/day/${day.date}`, "Day map", "map")}${button("add", "Add stop", "plus", memoAttrs(day.date), "pl-primary")}</div></div>
        <div class="pl-day-brief"><section class="pl-weather"><h3>Day weather</h3><div data-forecast-day="${esc(day.date)}" role="status">Checking the forecast…</div></section>${stops.length ? `<section class="pl-timing-brief"><h3>Day timing</h3><p>${timings.some((t) => t.suggestTime || t.suggestDuration) ? "Suggested starts and visit lengths are planning allowances, not reservations or showtimes. Your own times take priority." : "Times below follow your itinerary. Check bookings and allow time for transfers."}</p>${timings.some((t) => t.suggestTime || t.suggestDuration) ? button("timing", "Review suggested times", "note", memoAttrs(day.date)) : ""}</section>` : ""}</div>
        ${stops.length ? `<ol class="pl-timeline">${stops.map((s, j) => renderStop(day, s, j, stops[j + 1], timings[j], timings[j + 1], warnings.get(s.id))).join("")}</ol>` : '<p class="pl-empty">An open day. Add a place from the guide or make a custom stop.</p>'}
        <div class="pl-day-foot" ${memoAttrs(day.date)} data-plan-drop="end"><span>${complete} of ${stops.length} complete</span>${button("reset-day", "Restore master day", "undo", `${memoAttrs(day.date)} ${!customized ? "disabled" : ""}`)}</div>`
          : ""
      }</div></article>`;
  }
  function paint() {
    const plan = model.getPlan(),
      h = model.history();
    mount.innerHTML = `<div class="pl-editor"><div class="pl-toolbar"><label class="pl-jump"><span class="pl-kicker">JUMP TO DAY</span><select data-plan-jump aria-label="Jump to day">${datesMenu(active)}</select></label><div class="pl-actions">${button("undo", "Undo", "undo", !h.past.length ? "disabled" : "")}${button("redo", "Redo", "redo", !h.future.length ? "disabled" : "")}${button("history", "History", "history")}</div></div>
      <div class="pl-status"><span class="pl-status-dot${model.inMemoryOnly() ? " is-warn" : ""}"></span>${esc(model.saveStatus())}</div>${model.notice() ? `<p class="pl-notice">${esc(model.notice())}</p>` : ""}
      <div class="pl-days">${days.map((d, i) => daySection(d, i, plan[d.date])).join("")}</div><div class="pl-footer"><p>Times are local. Move stops without changing their times; check travel and opening hours after an edit.</p>${button("reset-all", "Restore entire master", "undo")}</div></div>`;
    enhance();
  }
  function stopFields(s, p) {
    return `<div class="pl-fields"><label>Stop name<input name="name" maxlength="${LIMIT.name}" ${p ? "" : "required"} value="${esc(s.name || "")}" placeholder="${esc(p?.name || "e.g. A slow dim sum lunch")}"></label><label>Activity type<select name="type">${opt("", `Automatic · ${CAT[visitType({ ...s, type: undefined })].label}`, !s.type)}${Object.entries(
      CAT,
    )
      .map(([k, v]) => opt(k, v.label, s.type === k))
      .join(
        "",
      )}</select></label><div class="pl-field-pair"><label>Start time<input type="time" step="60" name="time" value="${esc(s.time || "")}"></label><label>Duration (minutes)<input type="number" inputmode="numeric" min="1" max="${LIMIT.duration}" step="1" name="duration" value="${esc(s.duration ?? "")}" placeholder="Optional"></label></div>
      ${s.timeLabel ? `<p class="pl-hint">Earlier timing: ${esc(s.timeLabel)}. Setting a clock time replaces this label.</p>` : ""}
      <label>Description<textarea name="note" rows="3" maxlength="${LIMIT.note}" placeholder="Meeting point, booking details, or what to see">${esc(s.note || "")}</textarea></label><label>Personal note<textarea name="personalNote" rows="2" maxlength="${LIMIT.personalNote}" placeholder="Something to remember">${esc(s.personalNote || "")}</textarea></label></div>`;
  }
  function editDialog(date, s = null, replacing = null) {
    const p = s && byPlace.get(s.place),
      custom = !s;
    const stops = model.getPlan()[date],
      at = s ? stops.findIndex((v) => v.id === s.id) : -1;
    const proposed = at < 0 ? null : dayTiming(byDate.get(date), stops)[at];
    const offer =
      proposed && (proposed.suggestTime || proposed.suggestDuration)
        ? `<p class="pl-hint">Suggested: ${esc(timingCaption(s, proposed))}.</p>${button("fill-timing", "Fill suggested timing", "note")}`
        : "";
    const source = replacing
      ? {
          time: replacing.time,
          duration: replacing.duration,
          personalNote: replacing.personalNote,
        }
      : {};
    dialog(
      "fields",
      custom
        ? replacing
          ? "Replace with a custom stop"
          : "Add a custom stop"
        : "Edit stop",
      `<p class="pl-kicker">${esc(byDate.get(date).tab)} · ${custom ? "Custom stop" : esc(nameOf(s))}</p><form data-plan-form="fields">${stopFields(s || source, p)}${offer}<p class="pl-hint">Leave time and duration blank if undecided. ${custom ? "Custom stops have no map pin." : p ? "Leave the name blank to use the guide name." : ""}</p><div class="pl-actions">${submit(replacing ? "Replace stop" : custom ? "Add custom stop" : "Save changes")}${button("cancel", "Cancel")}</div></form>`,
      { date, id: s?.id, replaceId: replacing?.id },
    );
  }
  const placeOptions = (q = "") => {
    const words = q.normalize("NFKC").toLowerCase().trim().split(/\s+/),
      matched = places.filter((p) => {
        const txt = [p.name, p.name_zh, p.category]
          .join(" ")
          .normalize("NFKC")
          .toLowerCase();
        return words.every((w) => txt.includes(w));
      });
    return (
      opt(
        "",
        matched.length
          ? `Choose a place (${matched.length})`
          : "No matching places",
        true,
      ) +
      matched
        .map((p) => opt(p.id, `${p.name}${p.name_zh ? " · " + p.name_zh : ""}`))
        .join("")
    );
  };
  function pickerDialog(date, s = null) {
    dialog(
      "picker",
      s ? "Replace this stop" : "Add a stop",
      `<p class="pl-kicker">${esc(byDate.get(date).tab)}</p><p>${s ? `Replace <strong>${esc(nameOf(s))}</strong>. Keep its time, duration and personal note; clear its old description and completion.` : "Choose a place from the guide or write in a custom stop."}</p>
      <form data-plan-form="picker"><div class="pl-fields"><label>Find a guide place<input type="search" data-plan-find autocomplete="off" placeholder="Search English or Chinese"></label><label>Guide place<select name="place" required data-plan-picker>${placeOptions()}</select></label></div><div class="pl-actions">${submit(s ? "Replace with place" : "Add guide place")}${button("cancel", "Cancel")}</div></form><div class="pl-dialog-divider">${button("custom", s ? "Replace with custom stop" : "Add custom stop", "plus")}</div>`,
      { date, id: s?.id },
    );
  }
  function positions(to, from, id) {
    const list = model.getPlan()[to],
      idx = list.findIndex((s) => s.id === id),
      before = from === to && idx >= 0 ? list[idx + 1]?.id : "";
    return (
      list
        .filter((s) => s.id !== id)
        .map((s) => opt(s.id, `Before ${nameOf(s)}`, s.id === before))
        .join("") + opt("", "At the end", !before)
    );
  }
  function moveDialog(date, s) {
    dialog(
      "move",
      "Move stop",
      `<p class="pl-kicker">${esc(byDate.get(date).tab)} · ${esc(nameOf(s))}</p><p>Choose a day, then a position. The stop keeps its time, notes and completion.</p><form data-plan-form="move"><div class="pl-fields"><label>Destination day<select name="date" data-plan-move-day>${datesMenu(date)}</select></label><label>Position<select name="before" data-plan-position>${positions(date, date, s.id)}</select></label></div><div class="pl-actions">${submit("Move stop")}${button("cancel", "Cancel")}</div></form>`,
      { date, id: s.id },
    );
  }
  function optionsDialog(date, s) {
    dialog(
      "options",
      "Stop options",
      `<p class="pl-kicker">${esc(byDate.get(date).tab)}</p><p><strong>${esc(nameOf(s))}</strong></p><div class="pl-dialog-options">${byPlace.has(s.place) && food ? button("food", "Food nearby", "pin") : ""}${button("replace", "Replace stop", "edit")}${button("delete", "Remove stop", "minus", "", "pl-danger")}</div>`,
      { date, id: s.id },
    );
  }
  function confirmDialog(kind, date, id) {
    const day = byDate.get(date),
      s = id && stopNow(date, id);
    const [title, text, yes] =
      kind === "delete"
        ? [
            "Remove stop?",
            `Remove ${nameOf(s)} from ${day.tab}? Other stops are unchanged.`,
            "Remove stop",
          ]
        : kind === "reset-day"
          ? [
              "Restore this master day?",
              `Replace all stops and edits on ${day.tab} with the published master. Other days, including visits moved to them, stay unchanged.`,
              "Restore this day",
            ]
          : [
              "Restore the entire master?",
              "Replace every day, including personal notes and completed stops, with the published master. This also replaces any unreadable or conflicting device save.",
              "Restore all days",
            ];
    dialog(
      "confirm",
      title,
      `<p>${esc(text)}</p><p class="pl-hint">Undo is available in recent history for changes made here.</p><div class="pl-actions">${button("confirm", yes, "", "", "pl-primary")}${button("cancel", "Keep current plan")}</div>`,
      { kind, date, id },
    );
  }
  function historyDialog() {
    const { past, future } = model.history();
    const list = (entries) =>
      `<ol class="pl-history">${entries
        .slice()
        .reverse()
        .map(
          (e) =>
            `<li><span>${esc(e.label)}</span><small>${esc(new Date(e.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }))}</small></li>`,
        )
        .join("")}</ol>`;
    dialog(
      "history",
      "Edit history",
      `<p>${esc(model.saveStatus())}</p><p class="pl-hint">Newest first. Up to ${LIMIT.history} changes are kept within the device size limit. Making a new edit clears Redo.</p><h3>Recent changes</h3>${past.length ? list(past) : '<p class="pl-hint">Nothing to undo yet.</p>'}${future.length ? `<h3>Available to redo</h3>${list(future)}` : ""}<div class="pl-actions">${button("undo", "Undo last edit", "undo", past.length ? "" : "disabled")}${button("redo", "Redo edit", "redo", future.length ? "" : "disabled")}${button("cancel", "Close")}</div>`,
    );
  }
  function addPlaceDialog(placeId, defaultDate = active) {
    const p = placeByValue(placeId);
    if (!p) {
      tell("That place is not in the trip guide.");
      return false;
    }
    const date = byDate.has(defaultDate) ? defaultDate : active;
    dialog(
      "explorer",
      "Add place to itinerary",
      `<p class="pl-kicker">FROM THE PLACE GUIDE</p><p><strong>${esc(p.name)}</strong>${p.name_zh ? ` · <span lang="zh-Hans">${esc(p.name_zh)}</span>` : ""}</p><form data-plan-form="explorer"><div class="pl-fields"><label>Choose a day<select name="date">${datesMenu(date)}</select></label></div><p class="pl-hint">Add at the end of this day. You can move the stop or set a time afterward.</p><div class="pl-actions">${submit("Add and open day")}${button("cancel", "Cancel")}</div></form>`,
      { place: p.id, date },
    );
    return true;
  }
  function handleSubmit(event) {
    const form = event.target.closest("[data-plan-form]");
    if (!form || !context || !dialogRoot?.contains(form)) return;
    event.preventDefault();
    const ctx = context,
      { date, id } = ctx,
      value = (k) => form.elements.namedItem(k).value;
    try {
      switch (form.dataset.planForm) {
        case "fields": {
          const fields = {};
          for (const k of [
            "name",
            "type",
            "note",
            "personalNote",
            "time",
            "duration",
          ]) {
            const raw = value(k).trim();
            fields[k] = raw ? (k === "duration" ? Number(raw) : raw) : null;
          }
          const nonNull = Object.fromEntries(
            Object.entries(fields).filter(([, v]) => v !== null),
          );
          if (id) {
            if (fields.time) fields.timeLabel = null;
            const mutated = model.edit(date, id, fields);
            changed(mutated ? "Stop updated." : "No changes to save.", {
              date,
              id,
              focus: "edit",
              mutated,
            });
          } else if (ctx.replaceId) {
            const mutated = model.replace(date, ctx.replaceId, nonNull, {
              keepDetails: false,
            });
            changed(mutated ? "Stop replaced." : "No changes to save.", {
              date,
              id: ctx.replaceId,
              focus: "edit",
              mutated,
            });
          } else {
            const added = model.add(date, nonNull, "Add custom stop");
            changed("Custom stop added.", { date, id: added, focus: "edit" });
          }
          break;
        }
        case "picker": {
          const p = placeByValue(value("place"));
          if (!p) throw new Error("Choose a guide place.");
          if (id) {
            model.replace(date, id, { place: p.id });
            changed("Stop replaced.", { date, id, focus: "edit" });
          } else {
            const added = model.add(date, { place: p.id }, "Add guide place");
            changed("Place added.", { date, id: added, focus: "edit" });
          }
          break;
        }
        case "explorer": {
          const to = value("date"),
            added = model.add(to, { place: ctx.place }, "Add guide place");
          changed("Place added.", {
            date: to,
            id: added,
            focus: "edit",
            go: true,
          });
          break;
        }
        case "move": {
          const to = value("date"),
            moved = model.move(date, id, to, value("before") || null);
          changed(moved ? "Stop moved." : "Stop already in that position.", {
            date: to,
            id,
            focus: "move",
            go: to !== date,
            mutated: moved,
          });
          break;
        }
      }
    } catch (e) {
      failure(e);
    }
  }
  function handleClick(event) {
    const target = event.target.closest("[data-plan-cmd]");
    if (!target || target.disabled) return;
    // One owner per event, even if the host chooses to mount the dialog inside the planner.
    if (event.currentTarget === mount && target.closest("[data-plan-dialog]"))
      return;
    const inDialog =
      target.closest("[data-plan-dialog]") === dialogRoot && !!dialogRoot;
    const cmd = target.dataset.planCmd,
      date = target.dataset.planDate || (inDialog && context?.date) || active,
      id = target.dataset.planId || (inDialog && context?.id);
    const s = id && stopNow(date, id);
    if (id && !s) {
      failure("This stop has changed. Reopen it from the itinerary.");
      return;
    }
    try {
      switch (cmd) {
        case "day":
          if (date === active && expanded) {
            expanded = false;
            paint();
            focusCmd("day", date);
          } else visit(date);
          break;
        case "timing": {
          const day = byDate.get(date),
            stops = model.getPlan()[date],
            rows = dayTiming(day, stops);
          dialog(
            "timing",
            "Review day timing",
            `<p class="pl-kicker">${esc(day.tab)} · China local time</p><p>Fill only missing starts and visit lengths. Your existing entries and stop order stay unchanged. These are planning allowances, not reservations, transport schedules or opening hours.</p><ol class="pl-review">${stops.map((v, i) => `<li><strong>${esc(nameOf(v))}</strong><br>${esc(timingCaption(v, rows[i]))}</li>`).join("")}</ol><div class="pl-actions">${button("apply-timing", "Apply to my day", "", "", "pl-primary")}${button("cancel", "Keep as suggestions")}</div>`,
            { date },
          );
          break;
        }
        case "apply-timing": {
          if (!inDialog || context.type !== "timing") break;
          const plan = model.getPlan();
          plan[date] = applyTiming(byDate.get(date), plan[date]);
          model.replacePlan(plan, "Apply suggested day timing");
          changed("Day timing applied. You can undo this.", { date });
          break;
        }
        case "add":
          pickerDialog(date);
          break;
        case "fill-timing": {
          if (!inDialog || context.type !== "fields" || !s) break;
          const stops = model.getPlan()[date],
            row = dayTiming(byDate.get(date), stops)[
              stops.findIndex((v) => v.id === id)
            ],
            form = dialogRoot.querySelector("form");
          if (row.suggestTime && !form.elements.time.value)
            form.elements.time.value = row.time;
          if (row.suggestDuration && !form.elements.duration.value)
            form.elements.duration.value = row.duration;
          target.textContent = "Timing filled — save to keep";
          break;
        }
        case "edit":
          editDialog(date, s);
          break;
        case "options":
          optionsDialog(date, s);
          break;
        case "done":
          model.edit(
            date,
            id,
            { done: !s.done },
            s.done ? "Mark stop not complete" : "Complete stop",
          );
          changed(
            s.done ? "Stop marked not complete." : "Stop marked complete.",
            { date, id, focus: "done", modal: false },
          );
          break;
        case "move":
          moveDialog(date, s);
          break;
        case "replace":
          pickerDialog(date, s);
          break;
        case "custom":
          editDialog(date, null, s);
          break;
        case "food":
          if (food && s && byPlace.has(s.place)) {
            food(s);
          }
          break;
        case "delete":
        case "reset-day":
        case "reset-all":
          confirmDialog(cmd, date, id);
          break;
        case "confirm": {
          if (context?.kind === "delete") {
            model.remove(date, id);
            changed("Stop removed.", { date, focus: "add" });
          } else if (context?.kind === "reset-day") {
            model.resetDay(date);
            changed("Master day restored.", { date });
          } else if (context?.kind === "reset-all") {
            model.resetAll();
            changed("Master itinerary restored.", { date });
          }
          break;
        }
        case "cancel": {
          const restore = context;
          close();
          if (restore?.id) focusCmd("options", date, restore.id);
          break;
        }
        case "history":
          historyDialog();
          break;
        case "undo":
        case "redo":
          if (model[cmd]()) {
            changed(cmd === "undo" ? "Edit undone." : "Edit restored.", {
              modal: inDialog,
              focus: cmd === "undo" ? "redo" : "undo",
            });
            if (inDialog) historyDialog();
          }
          break;
      }
    } catch (e) {
      failure(e);
    }
  }
  function handleInput(event) {
    if (event.target.matches("[data-plan-find]"))
      dialogRoot.querySelector("[data-plan-picker]").innerHTML = placeOptions(
        event.target.value,
      );
  }
  function handleChange(event) {
    if (event.target.matches("[data-plan-jump]")) visit(event.target.value);
    if (
      event.target.matches("[data-plan-move-day]") &&
      context?.type === "move"
    )
      dialogRoot.querySelector("[data-plan-position]").innerHTML = positions(
        event.target.value,
        context.date,
        context.id,
      );
  }
  function clearDrag() {
    drag = null;
    mount.classList.remove("pl-dragging");
    mount
      .querySelectorAll(".pl-over")
      .forEach((el) => el.classList.remove("pl-over"));
  }
  mount.addEventListener("click", handleClick);
  mount.addEventListener("change", handleChange);
  mount.addEventListener("dragstart", (e) => {
    const grip = e.target.closest("[data-plan-drag]");
    if (!grip || !e.dataTransfer) return;
    drag = { date: grip.dataset.planDate, id: grip.dataset.planId };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", drag.id);
    mount.classList.add("pl-dragging");
  });
  mount.addEventListener("dragover", (e) => {
    const zone = e.target.closest("[data-plan-drop]");
    if (!drag || !zone) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    if (!zone.classList.contains("pl-over")) {
      mount
        .querySelectorAll(".pl-over")
        .forEach((el) => el.classList.remove("pl-over"));
      zone.classList.add("pl-over");
    }
  });
  mount.addEventListener("drop", (e) => {
    const zone = e.target.closest("[data-plan-drop]");
    if (!drag || !zone) return;
    e.preventDefault();
    const { date, id } = drag,
      to = zone.dataset.planDate,
      before = zone.dataset.planDrop === "before" ? zone.dataset.planId : null;
    clearDrag();
    try {
      if (model.move(date, id, to, before))
        changed("Stop moved.", {
          date: to,
          id,
          focus: "move",
          go: to !== date,
          modal: false,
        });
      else tell("Stop already in that position.");
    } catch (err) {
      failure(err);
    }
  });
  mount.addEventListener("dragend", clearDrag);
  function render(date) {
    if (byDate.has(date)) active = date;
    expanded = true;
    paint();
  }
  function replacePlan(plan, label = "Import itinerary") {
    if (!model.validatePlan(plan)) {
      tell("Itinerary rejected. No changes were made.");
      return false;
    }
    const before = JSON.stringify(model.getPlan());
    model.replacePlan(plan, label);
    paint();
    if (before !== JSON.stringify(plan)) {
      onChange();
      tell(`Itinerary updated. ${model.saveStatus()}`);
    } else tell("This itinerary already matches your plan.");
    return true;
  }
  return {
    render,
    getPlan: model.getPlan,
    addPlaceDialog,
    replacePlan,
    validatePlan: model.validatePlan,
    saveStatus: model.saveStatus,
  };
}
