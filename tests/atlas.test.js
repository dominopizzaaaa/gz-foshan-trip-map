import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  amapPoint,
  createRouter,
  fetchRoadRoute,
  formatTime,
  formatDistance,
  navigationLink,
  routeHash,
  validPoint,
} from "../atlas/routing.js";
import { dayEntries, nearby, mapTarget, cityName } from "../atlas/model.js";
import { groupPins } from "../atlas/leaflet.js";
import { DAYS } from "../data/journey.js";
import { OUTINGS } from "../data/catalogue.js";
import { getPlace, placeCity, placeLabel } from "../src/common.js";

const a = getPlace(0),
  b = getPlace(6);
const road = {
  code: "Ok",
  routes: [
    {
      duration: 480,
      distance: 2400,
      geometry: {
        coordinates: [
          [a.lon, a.lat],
          [b.lon, b.lat],
        ],
      },
    },
  ],
  waypoints: [{ distance: 0 }, { distance: 18 }],
};
const response = (data) => ({ ok: true, json: async () => data });

test("day entries preserve actual plan order, gaps, repeat visits, aliases and genuinely empty days", () => {
  const day = DAYS[0],
    plan = {
      [day.date]: [
        { id: "hotel", name: "Check in" },
        { id: "one", place: 0, name: "Sunset" },
        { id: "lunch", name: "Lunch" },
        { id: "two", place: 0, name: "Meet by the tower" },
      ],
    };
  const entries = dayEntries(day, plan, getPlace);
  assert.deepEqual(
    entries.filter((e) => e.p).map((e) => [e.label, e.p.id]),
    [
      [2, 0],
      [4, 0],
    ],
  );
  assert.equal(entries[0].stop.name, "Check in");
  assert.equal(entries[3].stop.name, "Meet by the tower");
  assert.deepEqual(dayEntries(day, { [day.date]: [] }, getPlace), []);
  assert.equal(dayEntries(day, {}, getPlace).length, day.stops.length);
});

test("map paths validate date, outing and road mode; place 0 is not a missing endpoint", () => {
  const target = (parts) =>
    mapTarget(parts, { days: DAYS, outings: OUTINGS, getPlace });
  assert.equal(target(["0"]).place, a);
  assert.equal(target(["day", DAYS[0].date]).day, DAYS[0]);
  assert.equal(target(["outing", "foshan"]).outing, OUTINGS.foshan);
  assert.deepEqual(target(["leg", "0", "6", "walking"]), {
    kind: "leg",
    from: a,
    to: b,
    mode: "walking",
  });
  for (const invalid of [
    ["day", "yesterday"],
    ["outing", "toString"],
    ["leg", "0", "6", "__proto__"],
    ["leg", "0", "6", "transit"],
    ["leg", "0", "0", "driving"],
    ["leg", "-", "6", "walking"],
  ])
    assert.equal(target(invalid).kind, "all");
  assert.equal(routeHash(null, 0), "directions/-/0");
});

test("nearby is straight-line, excludes self and other cities, rejects missing pins, and sorts nearest first", () => {
  const q = { id: 0, lat: 23, lon: 113, city: "a" };
  const list = [
    q,
    { ...q, id: 1, lat: 23.02 },
    { ...q, id: 2, lon: 113.001 },
    { ...q, id: 3, city: "b" },
    { ...q, id: 4, lat: 24 },
    { ...q, id: 5, lat: null },
  ];
  const result = nearby(q, list, (p) => p.city);
  assert.deepEqual(
    result.map((e) => e.p.id),
    [2, 1],
  );
  assert.ok(result[0].km > 0.1 && result[0].km < 0.11);
  assert.equal(cityName("佛山"), "Foshan");
  assert.equal(validPoint({ lon: 113, lat: 91 }), false);
});

test("cluster grid groups screen-near pins; ordered visits only group exact shared coordinates", () => {
  const project = ([x, y]) => ({ x, y });
  const entries = [
    { p: { lat: 1, lon: 1 }, label: 1 },
    { p: { lat: 1, lon: 1 }, label: 3 },
    { p: { lat: 2, lon: 2 }, label: 4 },
    { p: { lat: 50, lon: 1 }, label: 5 },
  ];
  assert.deepEqual(
    [...groupPins(entries, project, true)].map((g) => g.map((e) => e.label)),
    [[1, 3, 4], [5]],
  );
  assert.deepEqual(
    [...groupPins(entries, project, false)].map((g) => g.map((e) => e.label)),
    [[1, 3], [4], [5]],
  );
});

test("all navigation modes carry both GCJ-02 endpoints and local names (cycling is marked mobile-only)", () => {
  const shifted = amapPoint(a);
  assert.ok(
    Math.abs(shifted[0] - a.lon) > 0.0005 &&
      Math.abs(shifted[0] - a.lon) < 0.01,
  );
  assert.deepEqual(amapPoint({ lat: 51.5, lon: -0.1 }), [-0.1, 51.5]);
  for (const [mode, expected] of Object.entries({
    walking: "walk",
    driving: "car",
    transit: "bus",
    bicycling: "ride",
  })) {
    const { label, url } = navigationLink(a, b, mode, placeLabel, placeCity),
      u = new URL(url);
    assert.equal(u.origin + u.pathname, "https://uri.amap.com/navigation");
    assert.equal(u.searchParams.get("mode"), expected);
    assert.equal(
      u.searchParams.get("from"),
      [...shifted.map((v) => v.toFixed(6)), placeLabel(a)].join(","),
    );
    assert.equal(
      u.searchParams.get("to"),
      [...amapPoint(b).map((v) => v.toFixed(6)), placeLabel(b)].join(","),
    );
    if (mode === "bicycling") assert.match(label, /mobile/);
  }
  const unpinned = { ...a, lat: null },
    byName = new URL(
      navigationLink(unpinned, b, "walking", placeLabel, placeCity).url,
    );
  assert.ok(byName.searchParams.get("origin").includes(placeLabel(a)));
  assert.ok(byName.searchParams.get("destination").includes(placeLabel(b)));
  assert.equal(byName.searchParams.get("travelmode"), "walking");
});

test("road service uses a distinct profile per mode, validates live results and never infers a transit time", async () => {
  const urls = [],
    fetcher = async (url) => {
      urls.push(url);
      return response(road);
    };
  const results = await Promise.all(
    ["driving", "walking", "bicycling", "transit", "constructor"].map((m) =>
      fetchRoadRoute(a, b, m, fetcher),
    ),
  );
  assert.equal(urls.length, 3);
  assert.match(
    urls[0],
    /^https:\/\/router\.project-osrm\.org\/route\/v1\/driving\//,
  );
  assert.match(urls[1], /routed-foot\/route\/v1\/foot\//);
  assert.match(urls[2], /routed-bike\/route\/v1\/bike\//);
  assert.ok(
    urls.every((s) => s.includes(`${a.lon},${a.lat};${b.lon},${b.lat}`)),
  );
  assert.equal(results[0].distance, 2400);
  assert.deepEqual(results.slice(3), [null, null]);
  for (const data of [
    { code: "NoRoute" },
    { ...road, waypoints: [{ distance: 651 }] },
    { ...road, routes: [{ ...road.routes[0], duration: 0 }] },
    {
      ...road,
      routes: [
        {
          ...road.routes[0],
          geometry: {
            coordinates: [
              [10, 100],
              [1, 1],
            ],
          },
        },
      ],
    },
  ]) {
    assert.equal(
      await fetchRoadRoute(a, b, "walking", async () => response(data)),
      null,
    );
  }
  assert.equal(
    await fetchRoadRoute(a, b, "walking", async () => {
      throw Error("offline");
    }),
    null,
  );
  assert.equal(formatTime(3660), "1 hr 1 min");
  assert.equal(formatDistance(2180), "2.2 km");
});

test("map/leg and directions share in-flight results but a failed request can be retried immediately", async () => {
  let calls = 0;
  const route = createRouter(async () =>
    ++calls === 1 ? { ok: false } : response(road),
  );
  assert.equal(await route(a, b, "driving"), null);
  const req = route(a, b, "driving");
  assert.equal(route(a, b, "driving"), req);
  assert.ok(await req);
  assert.equal(await req, await route(a, b, "driving"));
  assert.equal(calls, 2);
  await route(b, a, "driving");
  assert.equal(calls, 3);
});

test("vendored Leaflet files match the audited distribution integrity pins", async () => {
  for (const [file, expected] of [
    ["leaflet.js", "20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="],
    ["leaflet.css", "p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="],
  ]) {
    const bytes = await readFile(
      new URL(`../atlas/vendor/leaflet/${file}`, import.meta.url),
    );
    assert.equal(createHash("sha256").update(bytes).digest("base64"), expected);
  }
});
