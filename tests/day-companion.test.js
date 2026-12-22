import test from "node:test";
import assert from "node:assert/strict";
import { DAYS } from "../data/journey.js";
import { getPlace, catLabel, filterByType, matches } from "../src/common.js";
import { createDayCompanion } from "../src/day-companion.js";
import { createModel } from "../planner/model.js";
import { GUIDE_PLACES as PLACES } from "../data/guide-places.js";
import {
  dayTiming,
  applyTiming,
  visitType,
  minutes,
} from "../planner/timing.js";
import { onward, createTransferLoader } from "../src/onward.js";

test("all master stops have planned starts and semantic labels, with the five supplied times unchanged", () => {
  let fixed = 0,
    suggested = 0;
  for (const d of DAYS) {
    const rows = dayTiming(d, d.stops);
    let end = 0;
    for (const [i, s] of d.stops.entries()) {
      const r = rows[i];
      assert.ok(r.time, s.id);
      assert.ok(minutes(r.time) >= end, s.id);
      end = minutes(r.time) + (r.duration || 0);
      if (s.time) {
        fixed++;
        assert.equal(r.time, s.time);
        assert.ok(!r.suggestTime);
      } else {
        suggested++;
        assert.ok(r.suggestTime && r.duration > 0);
      }
      assert.notEqual(visitType(s), "custom", s.id);
    }
  }
  assert.equal(fixed, 5);
  assert.equal(suggested, 24);
  assert.equal(visitType(DAYS[4].stops[1]), "food");
  assert.equal(catLabel(getPlace(91)), "Shopping");
  assert.ok(
    filterByType(getPlace(15), "hike") && matches(getPlace(15), "hike"),
  );
});
test("suggestions protect supplied text times, existing personal fields and later fixed appointments", () => {
  const d = DAYS[1],
    original = structuredClone(d.stops),
    stops = structuredClone(d.stops);
  stops[0].time = "09:45";
  stops[0].duration = 90;
  stops[3].time = "11:00";
  stops[4].timeLabel = "Meet after the appointment";
  const p = applyTiming(d, stops);
  assert.deepEqual(d.stops, original);
  assert.equal(stops[1].time, undefined);
  assert.equal(p[0].time, "09:45");
  assert.equal(p[3].time, "11:00");
  assert.equal(p[4].time, undefined);
  assert.ok(minutes(p[1].time) >= minutes("11:45"));
  assert.ok(!applyTiming(d, []).length);
  const moved = [
    { id: "x", name: "Late dinner", time: "23:50", duration: 100 },
    { id: "y", name: "Other" },
  ];
  assert.equal(dayTiming(d, moved)[1].time, null);
});
test("custom labels survive editing, sharing validation and undo, but not unrelated replacements", () => {
  const m = createModel({ days: DAYS, places: PLACES });
  const d = DAYS[0].date,
    id = m.add(d, { name: "Massage", type: "spa" });
  let s = m.getPlan()[d].at(-1);
  assert.equal(visitType(s), "spa");
  m.edit(d, id, { type: "appointment" });
  assert.equal(visitType(m.getPlan()[d].at(-1)), "appointment");
  m.undo();
  m.replace(d, id, { place: 15 });
  assert.equal(visitType(m.getPlan()[d].at(-1)), "hike");
  const p = m.getPlan();
  p[d][0].type = "constructor";
  assert.ok(!m.validatePlan(p));
});
test("onward transfer handling is directed, current, escaped and never guesses missing branches", () => {
  const r = { time: "12:00", duration: 45 },
    n = { time: "13:00" };
  const leg = (s, t, date = DAYS[0].date) => onward(s, t, r, n, date);
  assert.match(leg({ place: 0 }, { place: 91 }), /directions\/0\/91/);
  assert.match(leg({ place: 0 }, { place: 91 }), /data-transfer-gap="15"/);
  assert.doesNotMatch(
    leg({ place: 0 }, { place: 91 }),
    /15 min between|Pin-to-pin estimates/,
  );
  for (const [from, to] of [
    [0, 38],
    [38, 0],
  ]) {
    assert.equal(leg({ place: from }, { place: to }), "");
  }
  assert.equal(leg({ place: 0 }, { name: "<new>" }), "");
  assert.doesNotMatch(
    leg({ name: "Meet" }, { place: 0 }),
    /data-transfer-from=/,
  );
  assert.equal(leg({ place: 0 }, { place: 0 }), "");
  assert.match(
    leg({ place: 92 }, { place: 32 }),
    /data-transfer-from="92" data-transfer-to="32"/,
  );
  assert.match(getPlace(92).pinLabel, /Shisanhang Plaza.*not Baima/);
  const d = DAYS.at(-1);
  assert.equal(leg(d.stops[0], d.stops[1], d.date), "");
  assert.equal(leg(d.stops[1], d.stops[2], d.date), "");
  assert.doesNotMatch(
    leg({ ...d.stops[1], name: "New start" }, d.stops[2], d.date),
    /45–75/,
  );
});
test("refresh retains a dated road result on failure, keeps bus and rail distinct, ignores late replies", async () => {
  const values = {},
    notes = {},
    btn = {};
  const el = {
    isConnected: true,
    dataset: { transferFrom: "0", transferTo: "91", transferGap: "5" },
    querySelector: (q) =>
      q.includes("values") ? values : q.includes("notes") ? notes : btn,
  };
  let complete;
  const load = createTransferLoader({
    roadData: async () => ({
      roadBaseline: (a, b, mode) =>
        mode === "walking"
          ? { duration: 600, distance: 700, asOf: "2026-12-22" }
          : null,
    }),
    transitData: async () => ({
      transitOptions: () => ({
        bus: {
          time: "30–45 min",
          detail: "A to B",
          sourceUrl: "https://example.org/",
        },
        train: null,
      }),
    }),
    routeBetween: async (a, b, mode) =>
      mode === "driving"
        ? new Promise((r) => {
            complete = r;
          })
        : null,
  });
  await load(el);
  assert.match(values.innerHTML, /~10 min/);
  assert.match(values.innerHTML, /30–45 min/);
  assert.match(values.innerHTML, /Longer than your gap/);
  assert.match(values.innerHTML, /Check Train \/ metro in Amap/);
  assert.match(notes.innerHTML, /2026-12-22/);
  const promise = load(el, true);
  complete(null);
  await promise;
  assert.match(notes.innerHTML, /did not return/);
  const old = values.innerHTML;
  const late = load(el, true);
  el.isConnected = false;
  complete({ duration: 6000, distance: 7000 });
  await late;
  assert.equal(values.innerHTML, old);
});

test("the companion populates all six day headers, without writing to detached rows", async () => {
  const nodes = DAYS.map(({ date }) => ({
    dataset: { forecastDay: date },
    isConnected: true,
    textContent: "Checking forecast…",
  }));
  const calls = [];
  const mount = {
    addEventListener() {},
    querySelectorAll: (selector) =>
      selector === "[data-forecast-day]" ? nodes : [],
  };
  const enhance = createDayCompanion(mount, null, async (now, date) => {
    calls.push([now, date]);
    if (date === DAYS[0].date) throw Error("offline");
    return `Forecast ${date}`;
  });
  enhance();
  nodes[1].isConnected = false;
  await Promise.resolve();
  assert.deepEqual(
    calls.map(([, date]) => date),
    DAYS.map((d) => d.date),
  );
  assert.equal(new Set(calls.map(([now]) => now)).size, 1);
  assert.equal(nodes[0].textContent, "Forecast unavailable");
  assert.equal(nodes[1].textContent, "Checking forecast…");
  assert.equal(nodes.at(-1).textContent, `Forecast ${DAYS.at(-1).date}`);
});
