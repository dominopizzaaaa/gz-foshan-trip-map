import { test } from "node:test";
import assert from "node:assert/strict";
import { modes } from "../atlas/routing.js";
import { PLACES } from "../data/places.js";
import { roadBaseline, ROAD_BASELINE_SOURCES } from "../data/road-baselines.js";
import { publishedPairs } from "../scripts/build-road-baselines.mjs";

const place = (id) => PLACES.find((p) => p.id === id);
const profiles = ["driving", "walking"];

test("both independently profiled snapshots exist offline for every eligible published leg", () => {
  assert.deepEqual(ROAD_BASELINE_SOURCES, {
    driving: modes.driving.profile,
    walking: modes.walking.profile,
  });
  assert.notEqual(ROAD_BASELINE_SOURCES.driving, ROAD_BASELINE_SOURCES.walking);
  const pairs = [...publishedPairs().values()];
  assert.deepEqual(pairs.map(({ from, to }) => [from.id, to.id]), [
    [103, 102], [102, 104], [7, 92], [92, 32], [2, 42], [95, 52], [52, 100], [100, 51], [91, 0], [0, 38],
  ]);
  for (const { from, to } of pairs) {
    for (const mode of profiles) {
      const sample = roadBaseline(from, to, mode);
      assert.ok(sample, `${from.id} → ${to.id} ${mode}`);
      assert.deepEqual(Object.keys(sample).sort(), ["asOf", "distance", "duration"]);
      assert.ok(Number.isFinite(sample.duration) && sample.duration > 0);
      assert.ok(Number.isFinite(sample.distance) && sample.distance > 0);
      assert.match(sample.asOf, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(new Date(sample.asOf).toISOString().slice(0, 10), sample.asOf);
    }
  }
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
    { stops: [{ place: 38 }, { place: 34 }, { place: 7 }] },
    { stops: [{ place: 0 }, { place: 0 }, { place: 38 }] },
    { stops: [{ place: 0 }, { place: 38 }] },
  ];
  assert.deepEqual([...publishedPairs(days).values()], [{ from: place(0), to: place(38) }]);
});
