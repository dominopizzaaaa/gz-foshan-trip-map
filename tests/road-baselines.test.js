import { test } from "node:test";
import assert from "node:assert/strict";
import { modes } from "../atlas/routing.js";
import { PLACES } from "../data/places.js";
import { roadBaseline, ROAD_BASELINE_SOURCES } from "../data/road-baselines.js";
import { publishedPairs } from "../scripts/build-road-baselines.mjs";
import { getPlace, localPlace } from "../src/common.js";
import { transitOptions } from "../src/transit.js";
import { onward } from "../src/onward.js";

const place = (id) => PLACES.find((p) => p.id === id);
const profiles = ["driving", "walking"];

test("reviewed snapshots remain paired and new legs never borrow old estimates", () => {
  assert.deepEqual(ROAD_BASELINE_SOURCES, {
    driving: modes.driving.profile,
    walking: modes.walking.profile,
  });
  assert.notEqual(ROAD_BASELINE_SOURCES.driving, ROAD_BASELINE_SOURCES.walking);
  const pairs = [...publishedPairs().values()];
  assert.deepEqual(pairs.map(({ from, to }) => [from.id, to.id]), [
    [103, 102], [102, 104], [7, 92], [92, 32], [32, 40], [2, 14], [14, 42], [95, 52], [52, 100], [100, 51], [91, 0],
  ]);
  for (const { from, to } of pairs) {
    for (const mode of profiles) {
      const sample = roadBaseline(from, to, mode);
      if (["32/40", "2/14", "14/42"].includes(`${from.id}/${to.id}`)) {
        assert.equal(sample, null);
        continue;
      }
      assert.ok(sample, `${from.id} → ${to.id} ${mode}`);
      assert.deepEqual(Object.keys(sample).sort(), ["asOf", "distance", "duration"]);
      assert.ok(Number.isFinite(sample.duration) && sample.duration > 0);
      assert.ok(Number.isFinite(sample.distance) && sample.distance > 0);
      assert.match(sample.asOf, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(new Date(sample.asOf).toISOString().slice(0, 10), sample.asOf);
    }
  }
});

test("Shamian to Xihua uses the transit meeting points for roads and map handoffs, never the old pins", () => {
  const a = getPlace(2), b = getPlace(42);
  assert.equal(a.pinSource, "https://www.openstreetmap.org/way/288000930");
  assert.equal(b.pinSource, "https://www.openstreetmap.org/node/4360206757");
  assert.deepEqual([a.lat, a.lon, b.lat, b.lon], [23.1110176, 113.2395434, 23.132144, 113.2469901]);
  assert.equal(new URL(localPlace(a)).searchParams.get("keyword"), "沙面西桥");
  assert.equal(new URL(localPlace(b)).searchParams.get("keyword"), "西华路公交站");
  for (const mode of profiles) {
    assert.ok(roadBaseline(a, b, mode));
    for (const [from, to] of [[place(2), place(42)], [a, place(42)], [place(2), b]])
      assert.equal(roadBaseline(from, to, mode), null);
  }
  assert.equal(publishedPairs([{stops:[{place:2},{place:42}]}], PLACES).size, 0);
  for (const option of Object.values(transitOptions(a, b)))
    assert.match(option.detail, /Shamian West Bridge.*Xihua Road bus stop/);
  assert.match(onward({place:2}, {place:42}, {}, {}, "2026-12-30"), /href="#directions\/2\/42"/);
});

test("Shisanhang routes to the Dishifu restaurant, and no Xiajiao station or market pin is substituted", () => {
  const plaza = getPlace(92), restaurant = getPlace(32), tower = getPlace(0), market = getPlace(38);
  assert.equal(restaurant.pinSource, "https://www.openstreetmap.org/node/2668683963");
  assert.deepEqual([restaurant.lat, restaurant.lon], [23.1160485, 113.2371243]);
  assert.match(restaurant.pinLabel, /Dishifu Road/);
  assert.match(new URL(localPlace(plaza)).searchParams.get("keyword"), /城启十三行广场/);
  for (const mode of profiles) {
    assert.ok(roadBaseline(plaza, restaurant, mode));
    assert.equal(roadBaseline(plaza, place(32), mode), null);
    assert.equal(roadBaseline(tower, place(38), mode), null);
    assert.equal(roadBaseline(tower, market, mode), null);
  }
  const marketLeg = [{ stops: [{ place: 0 }, { place: 38 }] }];
  assert.equal(publishedPairs(marketLeg, PLACES).size, 0);
  assert.deepEqual(transitOptions(tower, market), { bus: null, train: null });
});

test("lookup uses exact requested numeric coordinates, direction, and profile; never IDs or an approximation", () => {
  const a = place(103), b = place(102);
  for (const mode of profiles) {
    const sample = roadBaseline(a, b, mode);
    assert.deepEqual(roadBaseline({ lon: a.lon, lat: a.lat }, { lon: b.lon, lat: b.lat }, mode), sample);
    assert.equal(roadBaseline({ ...a, lon: a.lon + 1e-9 }, b, mode), null);
    assert.equal(roadBaseline(a, { ...b, lat: b.lat + 1e-9 }, mode), null);
    assert.equal(roadBaseline(b, a, mode), null);
    assert.equal(roadBaseline(a, a, mode), null);
    for (const invalid of [null, a.id, { id: a.id }, { ...a, lat: String(a.lat) }, { ...a, lon: NaN }])
      assert.equal(roadBaseline(invalid, b, mode), null);
    sample.duration = -1;
    assert.ok(roadBaseline(a, b, mode).duration > 0);
  }
  for (const mode of ["bicycling", "transit", "__proto__", null])
    assert.equal(roadBaseline(a, b, mode), null);
});

test("unresolved venues, intervening custom stops and day boundaries have no road baseline", () => {
  for (const [a, b] of [[33, 103], [104, 34], [7, 92], [92, 32], [95, 52], [52, 100], [15, 91], [32, 2], [104, 7]])
    for (const mode of profiles) assert.equal(roadBaseline(place(a), place(b), mode), null);
  const days = [
    { stops: [{ place: 91 }, { name: "Unpinned appointment" }, { place: 0 }] },
    { stops: [{ place: 38 }, { place: 76 }, { place: 7 }] },
    { stops: [{ place: 0 }, { place: 0 }, { place: 91 }] },
    { stops: [{ place: 0 }, { place: 91 }] },
  ];
  assert.deepEqual([...publishedPairs(days).values()], [{ from: place(0), to: place(91) }]);
});
