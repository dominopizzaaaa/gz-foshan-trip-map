import test from "node:test";
import assert from "node:assert/strict";
import {
  createModel,
  createSchema,
  migrateLegacy,
  scheduleNotes,
  LIMIT,
  PLAN_KEY,
  LEGACY_KEY,
} from "../planner/model.js";
import { DAYS as days } from "../data/journey.js";
import { LEGACY_DAYS as legacyDays } from "../data/archive.js";
import { GUIDE_PLACES as places } from "../data/guide-places.js";

const input = { days, legacyDays, places };
const [a, b, c, d, e, f] = days.map((day) => day.date);
const master = () =>
  Object.fromEntries(days.map((day) => [day.date, structuredClone(day.stops)]));
const orders = () =>
  Object.fromEntries(
    legacyDays.map((day) => [day.date, day.stops.map((s) => s.id)]),
  );
const ids = (day) => day.map((s) => s.id);
const make = (storage, more = {}) =>
  createModel({ ...input, storage, ...more });
function mem(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
}

test("starts from stable master visits; public plans and history are detached", () => {
  const m = make(mem());
  const p = m.getPlan();
  assert.deepEqual(p, master());
  p[a][0].name = "Changed outside";
  p[b].reverse();
  assert.deepEqual(m.getPlan(), master());
  assert.equal(m.validatePlan(master()), true);
  assert.equal(m.getPlan()[e].find((s) => s.place === 0).id, "sunset");
  m.edit(a, p[a][0].id, { personalNote: "Hi" });
  const h = m.history();
  h.past.pop();
  assert.equal(m.history().past.length, 1);
  assert.match(m.saveStatus(), /Saved on this device/);
  assert.equal(m.undo(), true);
  assert.deepEqual(m.getPlan(), master());
});

test("v1: original orders receive the new master; custom, repeated, removed and empty visits survive", () => {
  const old = orders();
  old[a] = ["old-town", "flight-in", "p:0"];
  old[b] = [];
  old[d] = ["lingnan", "p:0"];
  delete old[e];
  const raw = JSON.stringify(old),
    store = mem({ [LEGACY_KEY]: raw }),
    m = make(store),
    p = m.getPlan();
  assert.equal(store.getItem(LEGACY_KEY), raw);
  assert.match(m.notice(), /previous stop order/);
  assert.equal(m.validatePlan(p), true);
  for (const date of [c, e, f]) assert.deepEqual(p[date], master()[date]);
  assert.deepEqual(p[b], []);
  assert.deepEqual(ids(p[a]).slice(0, 2), old[a].slice(0, 2));
  assert.equal(p[a][2].place, 0);
  assert.equal(p[d][1].place, 0);
  assert.notEqual(p[a][2].id, p[d][1].id);
  assert.equal(p[a][0].time, undefined);
  assert.match(p[a][0].timeLabel, /Old suggestion: 13:30/);
  assert.equal("leg" in p[a][0], false);
  assert.deepEqual(p[a][0].food, [58, 68, 40]);
  assert.deepEqual(make(store).getPlan(), p);
});

test("v1 migration distinguishes valid empty days from invalid entries, without modifying inputs", () => {
  const schema = createSchema(days, legacyDays, places),
    old = orders();
  old[a] = ["gulong"];
  old[b] = ["p:not-a-number"];
  old[d] = ["p:0", "p:0"];
  old[e] = [];
  old[f] = ["p:999999"];
  const { plan, changes, skipped } = migrateLegacy(schema, legacyDays, old);
  assert.deepEqual(changes, [e]);
  assert.deepEqual(skipped, [a, b, d, f]);
  assert.deepEqual(plan[e], []);
  for (const date of [a, b, c, d, f])
    assert.deepEqual(plan[date], master()[date]);
  assert.deepEqual(schema.master, master());
  assert.equal(schema.validatePlan(plan), true);
});

test("malformed v1 save is reported and never overwritten", () => {
  for (const bad of ["{", JSON.stringify(false)]) {
    const store = mem({ [LEGACY_KEY]: bad }),
      m = make(store);
    assert.deepEqual(m.getPlan(), master());
    assert.match(m.notice(), /older|legacy/);
    m.add(a, { name: "Breakfast" });
    assert.equal(store.getItem(LEGACY_KEY), bad);
    assert.ok(store.getItem(PLAN_KEY));
  }
});

test("migrating overlapping published IDs reserves original IDs on unchanged days", () => {
  const mini = [
    { date: a, stops: [{ id: "new", name: "New" }] },
    { date: b, stops: [{ id: "same", name: "Master" }] },
  ];
  const old = [
    {
      date: a,
      stops: [
        { id: "same", name: "Legacy" },
        { id: "removed", name: "Old" },
      ],
    },
    { date: b, stops: [] },
  ];
  const s = createSchema(mini, old, []);
  const { plan } = migrateLegacy(s, old, { [a]: ["same"] });
  assert.equal(plan[b][0].id, "same");
  assert.notEqual(plan[a][0].id, "same");
  assert.equal(plan[a][0].name, "Legacy");
  assert.equal(s.validatePlan(plan), true);
});

test("validated import is one undoable transaction, including empty days; reject malformed input without mutation", () => {
  const store = mem(),
    m = make(store),
    p = master();
  p[b] = [];
  p[a][0].personalNote = "Personal";
  assert.equal(m.replacePlan(p, "Use shared itinerary"), true);
  p[a][0].personalNote = "Caller changed";
  const before = m.getPlan();
  const raw = store.getItem(PLAN_KEY);
  assert.equal(before[a][0].personalNote, "Personal");
  const invalid = [
    null,
    [],
    { ...before, [a]: null },
    { ...before, other: [] },
    Object.fromEntries(Object.entries(before).slice(1)),
  ];
  for (const fields of [
    { id: "<script>" },
    { id: before[c][0].id },
    { place: -1 },
    { place: "0" },
    { time: "25:60" },
    { time: "9:05" },
    { duration: 0 },
    { duration: 1441 },
    { duration: "5" },
    { duration: 3.5 },
    { done: 1 },
    { name: [] },
    { note: "a".repeat(LIMIT.note + 1) },
    { food: [99999] },
    { link: "javascript:void(0)" },
    { leg: "invented" },
    { personalNote: "no\u0000" },
  ]) {
    const bad = structuredClone(before);
    Object.assign(bad[a][0], fields);
    invalid.push(bad);
  }
  const polluted = structuredClone(before);
  polluted[a][0] = JSON.parse(
    '{"id":"custom","name":"Hi","__proto__":{"unsafe":true}}',
  );
  invalid.push(polluted);
  const sparse = structuredClone(before);
  sparse[a] = new Array(2);
  invalid.push(sparse);
  const tooMany = structuredClone(before);
  tooMany[a] = Array.from({ length: LIMIT.stops + 1 }, (_, i) => ({
    id: `unique-${i}`,
    name: "A",
  }));
  invalid.push(tooMany);
  for (const bad of invalid) {
    assert.equal(m.validatePlan(bad), false);
    assert.equal(m.replacePlan(bad, "Bad import"), false);
  }
  assert.deepEqual(m.getPlan(), before);
  assert.equal(store.getItem(PLAN_KEY), raw);
  assert.deepEqual(
    m.history().past.map((h) => h.label),
    ["Use shared itinerary"],
  );
  const restored = make(store);
  assert.ok(restored.undo());
  assert.deepEqual(restored.getPlan(), master());
  assert.ok(restored.redo());
  assert.deepEqual(restored.getPlan(), before);
});

test("move within and across days atomically; insertion is before an ID or at the end", () => {
  const m = make(mem()),
    start = master(),
    [first, second] = start[a];
  m.edit(a, first.id, {
    time: "04:22",
    duration: 15,
    done: true,
    personalNote: "Keep me",
  });
  const edited = m.getPlan()[a][0],
    n = m.history().past.length;
  assert.equal(m.move(a, first.id, a, first.id), false);
  assert.equal(m.move(a, first.id, a, second.id), false);
  assert.equal(m.history().past.length, n);
  m.move(a, first.id, a);
  assert.deepEqual(m.getPlan()[a].at(-1), edited);
  m.move(a, first.id, b, start[b][1].id);
  assert.deepEqual(m.getPlan()[b][1], edited);
  assert.ok(!ids(m.getPlan()[a]).includes(first.id));
  const snapshot = m.getPlan();
  assert.throws(() => m.move(b, first.id, c, "missing"));
  assert.deepEqual(m.getPlan(), snapshot);
  assert.throws(() => m.move(b, first.id, "__proto__"));
  assert.deepEqual(m.getPlan(), snapshot);
  assert.ok(m.undo());
  assert.deepEqual(m.getPlan()[a].at(-1), edited);
});

test("add, duplicate visits, edit, clear, replace, complete, remove, and branch history", () => {
  const m = make(mem()),
    visit = m.add(a, { place: 0 });
  const second = m.add(a, { place: 0 });
  assert.notEqual(visit, second);
  m.edit(a, visit, {
    name: "Sunset",
    note: "North bank",
    time: "17:45",
    duration: 55,
    personalNote: "Tickets",
    done: true,
  });
  m.replace(a, visit, { place: 2 });
  let s = m.getPlan()[a].find((s) => s.id === visit);
  assert.deepEqual(s, {
    id: visit,
    place: 2,
    time: "17:45",
    duration: 55,
    personalNote: "Tickets",
  });
  m.edit(a, visit, { time: null, duration: null, personalNote: null });
  assert.deepEqual(
    m.getPlan()[a].find((s) => s.id === visit),
    { id: visit, place: 2 },
  );
  m.replace(a, visit, { name: "Free hour" }, { keepDetails: false });
  m.remove(a, visit);
  assert.equal(
    m.getPlan()[a].some((s) => s.id === visit),
    false,
  );
  m.undo();
  assert.ok(
    m.getPlan()[a].some((s) => s.id === visit && s.name === "Free hour"),
  );
  m.edit(a, visit, { done: true });
  assert.equal(m.redo(), false);
  const before = m.getPlan();
  assert.throws(() => m.edit(a, visit, { place: 0 }));
  assert.throws(() => m.edit(a, visit, { name: null }));
  assert.deepEqual(m.getPlan(), before);
});

test("enforce day cap even for cross-day moves and keep both days intact on failure", () => {
  const m = make(mem()),
    p = master();
  p[a] = Array.from({ length: LIMIT.stops }, (_, i) => ({
    id: `full-${i}`,
    name: "Busy",
  }));
  m.replacePlan(p, "Fill");
  assert.throws(() => m.move(b, p[b][0].id, a), /at most/);
  assert.throws(() => m.add(a, { place: 0 }), /at most/);
  assert.deepEqual(m.getPlan(), p);
});

test("restoring one day keeps visits moved out of it; full reset is independently undoable", () => {
  const m = make(mem()),
    id = master()[a][1].id;
  m.move(a, id, b);
  m.edit(b, id, { note: "Keep this visit" });
  const before = m.getPlan();
  m.resetDay(a);
  const restored = m.getPlan();
  assert.equal(restored[a][1].place, before[b].at(-1).place);
  assert.notEqual(restored[a][1].id, id);
  assert.deepEqual(restored[b], before[b]);
  assert.ok(m.validatePlan(restored));
  m.resetAll();
  assert.deepEqual(m.getPlan(), master());
  assert.ok(m.undo());
  assert.deepEqual(m.getPlan(), restored);
});

test("bounded recent history and redo persist across a reload and after new changes", () => {
  const store = mem(),
    m = make(store),
    id = master()[a][0].id;
  for (let i = 0; i < LIMIT.history + 5; i++)
    m.edit(a, id, { personalNote: `Change ${i}` }, `Edit ${i}`);
  assert.equal(m.history().past.length, LIMIT.history);
  assert.equal(m.history().past[0].label, "Edit 5");
  m.undo();
  m.undo();
  const reloaded = make(store);
  assert.deepEqual(reloaded.history(), m.history());
  assert.deepEqual(reloaded.getPlan(), m.getPlan());
  assert.ok(reloaded.redo());
  reloaded.edit(a, id, { personalNote: "new branch" });
  assert.equal(reloaded.redo(), false);
  assert.ok(store.getItem(PLAN_KEY).length <= LIMIT.storedChars);
});

test("size-aware history cap keeps the current valid plan and the nearest undo", () => {
  const store = mem(),
    m = make(store),
    p = master();
  p[a] = Array.from({ length: LIMIT.stops }, (_, i) => ({
    id: `large-${i}`,
    name: "Large",
    note: "n".repeat(1800),
    personalNote: "p".repeat(1800),
  }));
  m.replacePlan(p, "Large import");
  for (let i = 1; i <= 12; i++)
    m.edit(b, p[b][0].id, { personalNote: `edit ${i}` });
  assert.ok(m.history().past.length < LIMIT.history);
  assert.ok(store.getItem(PLAN_KEY).length <= LIMIT.storedChars);
  const reload = make(store);
  assert.deepEqual(reload.getPlan(), m.getPlan());
  reload.undo();
  assert.equal(reload.getPlan()[b][0].personalNote, "edit 11");
});

test("corrupt v2 kept intact until explicitly restoring entire master; corrupt history can recover a valid plan", () => {
  const store = mem({ [PLAN_KEY]: "{bad" }),
    m = make(store);
  assert.match(m.notice(), /without overwriting/);
  assert.equal(m.inMemoryOnly(), true);
  m.add(a, { name: "In-memory visit" });
  assert.equal(store.getItem(PLAN_KEY), "{bad");
  m.resetAll();
  assert.match(m.saveStatus(), /Saved/);
  assert.deepEqual(make(store).getPlan(), master());
  const p = master();
  p[a] = [];
  const broken = mem({
      [PLAN_KEY]: JSON.stringify({
        version: 2,
        plan: p,
        past: [{ plan: {} }],
        future: [],
      }),
    }),
    safe = make(broken);
  assert.deepEqual(safe.getPlan(), p);
  assert.equal(safe.undo(), false);
  assert.match(safe.notice(), /unreadable history/);
});

test("storage failures and conflicting tabs retain local edits without clobbering a different save", () => {
  const storage = mem(),
    m = make(storage),
    m2 = make(storage);
  m.edit(a, master()[a][0].id, { done: true });
  const original = storage.getItem(PLAN_KEY);
  m2.add(b, { name: "Other edit" });
  assert.match(m2.saveStatus(), /different save/);
  assert.equal(storage.getItem(PLAN_KEY), original);
  assert.equal(m2.getPlan()[b].at(-1).name, "Other edit");
  for (const store of [
    null,
    {
      getItem: () => null,
      setItem: () => {
        throw Error("quota");
      },
    },
    {
      getItem: () => {
        throw Error("denied");
      },
      setItem: () => {
        throw Error("denied");
      },
    },
  ]) {
    const local = make(store);
    local.edit(a, master()[a][0].id, { note: "Works" });
    assert.equal(local.getPlan()[a][0].note, "Works");
    assert.equal(local.inMemoryOnly(), true);
    assert.match(local.saveStatus(), /visit only/);
    assert.ok(local.undo());
    assert.deepEqual(local.getPlan(), master());
  }
});

test("overlap includes nonadjacent visits, out-of-order times, unknown durations and midnight; touching ends do not clash", () => {
  const stops = [
    { id: "a", name: "Museum", time: "10:00", duration: 60 },
    { id: "b", name: "Unknown time" },
    { id: "c", name: "Meet", time: "10:30" },
    { id: "d", name: "Next", time: "11:00", duration: 20 },
    { id: "e", name: "Other", time: "11:00" },
    { id: "f", time: "07:00" },
    { id: "g", time: "23:55", duration: 10 },
  ];
  const before = structuredClone(stops),
    w = scheduleNotes(stops);
  assert.equal(w.has("b"), false);
  assert.ok(w.get("a").every((x) => !x.includes("Next")));
  assert.match(w.get("c").join(" "), /Museum/);
  assert.match(w.get("e").join(" "), /Next/);
  assert.match(w.get("f").join(" "), /earlier/);
  assert.match(w.get("g").join(" "), /midnight/);
  assert.deepEqual(stops, before);
});
