import { CAT } from "../data/catalogue.js";
// The model has no DOM or browser-global dependencies. Pass storage explicitly.
export const PLAN_KEY = "trip.dayPlans.v2";
export const LEGACY_KEY = "trip.dayPlans.v1";
export const LIMIT = Object.freeze({
  stops: 50,
  name: 180,
  note: 2400,
  personalNote: 2400,
  duration: 1440,
  history: 16,
  planChars: 280000,
  storedChars: 1200000,
});
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const plain = (o) =>
  !!o &&
  typeof o === "object" &&
  (Object.getPrototypeOf(o) === Object.prototype ||
    Object.getPrototypeOf(o) === null);
const clone = (o) => JSON.parse(JSON.stringify(o));
const safeKey = (k) => !["__proto__", "prototype", "constructor"].includes(k);
const safeId = (s) =>
  typeof s === "string" && /^[A-Za-z0-9][\w.:-]{0,99}$/.test(s) && safeKey(s);
const clock = (s) =>
  typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const short = (s, n) =>
  typeof s === "string" &&
  s.length <= n &&
  !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(s);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const core = new Set([
  "id",
  "type",
  "name",
  "place",
  "time",
  "timeLabel",
  "duration",
  "note",
  "personalNote",
  "done",
  "food",
  "foodArea",
  "airport",
]);

export function createSchema(days, legacyDays, places) {
  const dates = days.map((d) => d.date),
    ids = new Set(places.map((p) => p.id));
  // Permit additional *published* metadata without letting imports invent fields or values.
  const extras = new Map();
  for (const day of [...days, ...legacyDays])
    for (const stop of day.stops) {
      for (const [k, v] of Object.entries(stop))
        if (!core.has(k) && k !== "leg" && safeKey(k)) {
          if (!extras.has(k)) extras.set(k, new Set());
          extras.get(k).add(JSON.stringify(v));
        }
    }
  function validStop(s) {
    if (
      !plain(s) ||
      !own(s, "id") ||
      !safeId(s.id) ||
      Object.keys(s).some((k) => !safeKey(k))
    )
      return false;
    if (
      !own(s, "place") &&
      !(own(s, "name") && short(s.name, LIMIT.name) && s.name.trim())
    )
      return false;
    for (const [key, v] of Object.entries(s)) {
      switch (key) {
        case "id":
          break;
        case "place":
          if (!Number.isSafeInteger(v) || !ids.has(v)) return false;
          break;
        case "type":
          if (typeof v !== "string" || !Object.hasOwn(CAT, v)) return false;
          break;
        case "time":
          if (!clock(v)) return false;
          break;
        case "duration":
          if (!Number.isInteger(v) || v < 1 || v > LIMIT.duration) return false;
          break;
        case "done":
        case "airport":
          if (typeof v !== "boolean") return false;
          break;
        case "name":
        case "note":
        case "personalNote":
        case "timeLabel":
        case "foodArea":
          if (!short(v, LIMIT[key] ?? (key === "timeLabel" ? 160 : LIMIT.note)))
            return false;
          break;
        case "food":
          if (
            !Array.isArray(v) ||
            v.length > 24 ||
            !Array.from(v).every(
              (id) => Number.isSafeInteger(id) && ids.has(id),
            )
          )
            return false;
          break;
        default:
          if (!extras.get(key)?.has(JSON.stringify(v))) return false;
      }
    }
    return true;
  }
  function validatePlan(p) {
    try {
      if (!plain(p) || Object.keys(p).length !== dates.length) return false;
      const used = new Set();
      for (const date of dates) {
        if (
          !own(p, date) ||
          !Array.isArray(p[date]) ||
          p[date].length > LIMIT.stops
        )
          return false;
        for (const stop of p[date]) {
          if (!validStop(stop) || used.has(stop.id)) return false;
          used.add(stop.id);
        }
      }
      return JSON.stringify(p).length <= LIMIT.planChars;
    } catch {
      return false;
    }
  }
  const master = Object.fromEntries(days.map((d) => [d.date, clone(d.stops)]));
  if (!validatePlan(master))
    throw new TypeError(
      "Invalid published master: check dates, stop IDs, fields and places.",
    );
  return { dates, placeIds: ids, master, validatePlan };
}

const unique = (used, base) => {
  let id = base,
    i = 1;
  while (used.has(id)) id = `${base.slice(0, 90)}-${++i}`;
  used.add(id);
  return id;
};

// V1 saved arrays of ordered IDs, not snapshots. In particular [] was a deliberate edit.
export function migrateLegacy(schema, legacyDays, saved) {
  const { master, placeIds, dates } = schema,
    plan = clone(master),
    changes = [],
    skipped = [];
  const replacements = new Map();
  if (!plain(saved))
    return { plan, changes, skipped: ["unreadable legacy data"] };
  for (const date of dates) {
    if (!own(saved, date)) continue;
    const old = legacyDays.find((d) => d.date === date),
      order = saved[date];
    const byId = new Map(old?.stops.map((s) => [s.id, s]));
    const asPlace = (id) =>
      typeof id === "string" &&
      /^p:\d{1,10}$/.test(id) &&
      placeIds.has(Number(id.slice(2)));
    if (
      !old ||
      !Array.isArray(order) ||
      order.length > 20 ||
      new Set(order).size !== order.length ||
      !Array.from(order).every((id) => byId.has(id) || asPlace(id))
    ) {
      skipped.push(date);
      continue;
    }
    if (
      same(
        order,
        old.stops.map((s) => s.id),
      )
    )
      continue;
    let originalPrefix = true;
    const archived = order.map((id, i) => {
      originalPrefix &&= old.stops[i]?.id === id;
      if (!byId.has(id))
        return { id: `v1-${date}-${id.slice(2)}`, place: Number(id.slice(2)) };
      const { time, leg: _retiredLeg, ...fields } = clone(byId.get(id));
      if (time && clock(time) && originalPrefix) fields.time = time;
      else if (time)
        fields.timeLabel = originalPrefix ? time : `Old suggestion: ${time}`;
      return fields;
    });
    replacements.set(date, archived);
    changes.push(date);
  }
  // Keep default IDs on untouched days; disambiguate repeated v1 visits across dates.
  const used = new Set(
    dates
      .filter((d) => !replacements.has(d))
      .flatMap((d) => plan[d].map((s) => s.id)),
  );
  for (const [date, stops] of replacements)
    plan[date] = stops.map((s) => ({ ...s, id: unique(used, s.id) }));
  return { plan, changes, skipped };
}

function bounds(history, future, plan) {
  while (
    history.length + future.length > LIMIT.history ||
    JSON.stringify([history, future, plan]).length > LIMIT.storedChars - 1024
  ) {
    if (history.length >= future.length && history.length) history.shift();
    else if (future.length) future.shift();
    else break;
  }
}

export function createModel({
  days,
  legacyDays = [],
  places,
  storage = null,
  now = () => Date.now(),
  refreshTripDetails = (plan) => plan,
}) {
  const schema = createSchema(days, legacyDays, places),
    { dates, master, validatePlan } = schema;
  let plan = clone(master),
    past = [],
    future = [],
    lastRead = null,
    blocked = false,
    notice = "",
    memoryOnly = !storage;
  let status = storage
    ? "Master itinerary · edits save on this device."
    : "Storage unavailable · edits last for this visit only.";
  const validEntry = (e) =>
    plain(e) &&
    short(e.label, 120) &&
    Number.isSafeInteger(e.at) &&
    validatePlan(e.plan);
  const labelOf = (s) => (short(s, 120) && s.trim() ? s : "Update itinerary");
  function persist() {
    bounds(past, future, plan);
    if (blocked) {
      memoryOnly = true;
      return;
    }
    try {
      if (!storage) throw new Error("unavailable");
      const json = JSON.stringify({ version: 2, plan, past, future });
      if (storage.getItem(PLAN_KEY) !== lastRead) {
        blocked = true;
        memoryOnly = true;
        status =
          "A different save exists on this device. Edits are for this visit only; export them before reloading.";
        return;
      }
      storage.setItem(PLAN_KEY, json);
      lastRead = json;
      memoryOnly = false;
      status = "Saved on this device.";
    } catch {
      memoryOnly = true;
      status =
        "Could not save on this device · edits last for this visit only.";
    }
  }
  if (storage) {
    let reading = PLAN_KEY;
    try {
      lastRead = storage.getItem(PLAN_KEY);
      if (lastRead !== null) {
        if (lastRead.length > LIMIT.storedChars) throw new Error("size");
        const saved = JSON.parse(lastRead);
        if (saved?.version !== 2 || !validatePlan(saved.plan))
          throw new Error("invalid plan");
        plan = refreshTripDetails(saved.plan);
        status = "Saved on this device.";
        if (
          Array.isArray(saved.past) &&
          Array.isArray(saved.future) &&
          saved.past.length + saved.future.length <= LIMIT.history &&
          saved.past.every(validEntry) &&
          saved.future.every(validEntry)
        ) {
          past = saved.past.map((e) => ({
            ...e,
            plan: refreshTripDetails(e.plan),
          }));
          future = saved.future.map((e) => ({
            ...e,
            plan: refreshTripDetails(e.plan),
          }));
        } else
          notice =
            "Saved itinerary recovered. Its unreadable history is not available.";
      } else {
        reading = LEGACY_KEY;
        const raw = storage.getItem(LEGACY_KEY);
        if (raw !== null) {
          if (raw.length > 65536) throw new Error("size");
          const {
            plan: migrated,
            changes,
            skipped,
          } = migrateLegacy(schema, legacyDays, JSON.parse(raw));
          if (!validatePlan(migrated)) throw new Error("invalid migration");
          plan = migrated;
          if (changes.length)
            notice = `Kept your previous stop order on ${changes.join(", ")}. Other days use the current master.`;
          if (skipped.length)
            notice += ` Unreadable older entries (${skipped.join(", ")}) use the master. The original save is untouched.`;
          if (changes.length) persist();
        }
      }
    } catch {
      if (reading === PLAN_KEY) {
        blocked = true;
        memoryOnly = true;
        status =
          "Cannot read the device save · edits last for this visit only.";
        notice =
          "Showing the master without overwriting the existing save. Restore the entire master to start a new device save.";
      } else
        notice =
          "Could not read the older itinerary. Showing the current master; the older save is untouched.";
    }
  }
  function record(next, label) {
    if (!validatePlan(next))
      throw new TypeError(
        "Invalid itinerary. Check dates, stop IDs, places, times, durations and size limits.",
      );
    if (same(next, plan)) return false;
    past.push({ plan, label: labelOf(label), at: now() });
    future = [];
    plan = clone(next);
    persist();
    return true;
  }
  function update(label, fn) {
    const p = clone(plan);
    fn(p);
    return record(p, label);
  }
  function dayAt(p, date) {
    if (!dates.includes(date)) throw new Error("Choose a trip day.");
    return p[date];
  }
  function indexAt(day, id) {
    const i = day.findIndex((s) => s.id === id);
    if (i < 0) throw new Error("This stop is no longer on that day.");
    return i;
  }
  function room(day) {
    if (day.length >= LIMIT.stops)
      throw new Error(`Each day can have at most ${LIMIT.stops} stops.`);
  }
  function allIds(p) {
    return new Set(Object.values(p).flatMap((day) => day.map((s) => s.id)));
  }
  const api = {
    getPlan: () => clone(plan),
    validatePlan,
    saveStatus: () => status,
    notice: () => notice.trim(),
    inMemoryOnly: () => memoryOnly,
    needsRecovery: () => blocked,
    history: () => ({
      past: past.map(({ label, at }) => ({ label, at })),
      future: future.map(({ label, at }) => ({ label, at })),
    }),
    replacePlan(next, label) {
      if (!validatePlan(next)) return false;
      record(next, label);
      return true;
    },
    add(date, fields, label = "Add stop") {
      const id = unique(
        allIds(plan),
        `visit-${globalThis.crypto?.randomUUID?.() ?? `${now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`,
      );
      update(label, (p) => {
        const day = dayAt(p, date);
        room(day);
        day.push({ ...fields, id });
      });
      return id;
    },
    edit(date, id, fields, label = "Edit stop") {
      // Null means clear this optional field. Never allow a form to change the visit ID or its pin.
      return update(label, (p) => {
        const day = dayAt(p, date),
          s = day[indexAt(day, id)];
        for (const [k, v] of Object.entries(fields)) {
          if (
            ![
              "name",
              "type",
              "note",
              "personalNote",
              "time",
              "timeLabel",
              "duration",
              "done",
            ].includes(k)
          )
            throw new Error("Unsupported stop field.");
          if (v === null) delete s[k];
          else s[k] = v;
        }
      });
    },
    replace(date, id, fields, { keepDetails = true } = {}) {
      return update("Replace stop", (p) => {
        const day = dayAt(p, date),
          i = indexAt(day, id),
          prev = day[i];
        const kept = keepDetails
          ? Object.fromEntries(
              ["time", "duration", "personalNote"]
                .filter((k) => own(prev, k))
                .map((k) => [k, prev[k]]),
            )
          : {};
        day[i] = { ...kept, ...fields, id };
      });
    },
    remove(date, id) {
      return update("Remove stop", (p) => {
        const day = dayAt(p, date);
        day.splice(indexAt(day, id), 1);
      });
    },
    move(from, id, to, beforeId = null) {
      return update("Move stop", (p) => {
        const source = dayAt(p, from),
          dest = dayAt(p, to),
          index = indexAt(source, id);
        if (from === to && beforeId === id) return;
        if (from !== to) room(dest);
        const [s] = source.splice(index, 1);
        dest.splice(
          beforeId === null ? dest.length : indexAt(dest, beforeId),
          0,
          s,
        );
      });
    },
    resetDay(date) {
      return update("Restore master day", (p) => {
        dayAt(p, date);
        p[date] = [];
        const used = allIds(p);
        p[date] = clone(master[date]).map((s) => ({
          ...s,
          id: unique(used, s.id),
        }));
      });
    },
    resetAll() {
      const changed = record(master, "Restore entire master");
      if (blocked && storage) {
        try {
          lastRead = storage.getItem(PLAN_KEY);
          blocked = false;
          persist();
        } catch {
          status =
            "Could not restore the device save · edits last for this visit only.";
        }
      }
      if (!blocked) notice = "";
      return changed;
    },
    undo() {
      const e = past.pop();
      if (!e) return false;
      future.push({ ...e, plan });
      plan = e.plan;
      persist();
      return true;
    },
    redo() {
      const e = future.pop();
      if (!e) return false;
      past.push({ ...e, plan });
      plan = e.plan;
      persist();
      return true;
    },
  };
  return api;
}

// Keep the authored order. Warnings describe conflicts rather than rescheduling stops silently.
export function scheduleNotes(stops, nameOf = (s) => s.name || s.id) {
  const out = new Map(),
    scheduled = [];
  const add = (id, msg) => out.set(id, [...(out.get(id) || []), msg]);
  for (const s of stops) {
    if (!clock(s.time)) continue;
    const start = Number(s.time.slice(0, 2)) * 60 + Number(s.time.slice(3)),
      end = start + (s.duration || 0);
    if (scheduled.some((p) => p.start > start))
      add(
        s.id,
        "This time is earlier than a preceding stop. Move the stop or change its time.",
      );
    for (const p of scheduled) {
      if (start === p.start || (start < p.end && p.start < end)) {
        add(s.id, `Time overlaps ${nameOf(p.stop)} (${p.stop.time}).`);
        add(p.stop.id, `Time overlaps ${nameOf(s)} (${s.time}).`);
      }
    }
    if (end > 1440)
      add(
        s.id,
        "This visit continues past midnight. Check the next day’s start.",
      );
    scheduled.push({ stop: s, start, end });
  }
  return out;
}
