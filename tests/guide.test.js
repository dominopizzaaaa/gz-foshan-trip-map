import test from "node:test";
import assert from "node:assert/strict";
import { PLACES } from "../data/places.js";
import { DAYS } from "../data/journey.js";
import { LEGACY_DAYS } from "../data/archive.js";
import { OUTINGS } from "../data/catalogue.js";
import {
  getPlace,
  tripDay,
  matches,
  esc,
  kmBetween,
  localPlace,
  placeCity,
} from "../src/common.js";
import { guideForPlaces, localFare } from "../src/travel.js";
import { createDiscovery } from "../src/discovery.js";
import {
  unpackLink,
  packLink,
  envelope,
  unwrap,
  FILE_LIMIT,
} from "../src/handoff.js";
const plan = Object.fromEntries(DAYS.map((d) => [d.date, d.stops]));
test("all 112 original stable IDs, bilingual names, pin coordinates and outing references resolve", () => {
  assert.equal(PLACES.length, 112);
  assert.equal(new Set(PLACES.map((p) => p.id)).size, 112);
  for (const [i, p] of PLACES.entries()) {
    assert.equal(p.id, i);
    assert.ok(p.name && p.name_zh);
    assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lon));
    const active = getPlace(String(i));
    assert.equal(active.id, p.id);
    if (![33, 34].includes(i)) assert.equal(active.name_zh, p.name_zh);
    if (i === 38) {
      assert.equal(active.lat, null);
      assert.equal(active.lon, null);
      assert.match(active.pinNote, /entrance is unconfirmed/);
    } else if (![2, 32, 33, 34, 42, 52, 92, 95].includes(i)) assert.equal(active, p);
    else {
      assert.match(
        active.pinSource,
        /^https:\/\/www\.openstreetmap\.org\/(way|node)\/\d+$/,
      );
      assert.notEqual(active.lon, p.lon);
    }
  }
  for (const outing of Object.values(OUTINGS))
    for (const i of outing.stops) assert.ok(getPlace(i));
  assert.equal(getPlace(0).name, "Canton Tower");
  assert.equal(getPlace(null), undefined);
});
test("all 112 place details open, with sourced links for corrected venues and name search for Xiajiao", () => {
  let html;
  const discovery = createDiscovery({
    getPlan: () => plan,
    getEndpoints: () => ({ from: null, to: null }),
    openDialog: (page, title, body) => { assert.equal(page, "place"); html = body; },
  });
  for (const { id } of PLACES) {
    const p = getPlace(id);
    discovery.openPlace(p);
    assert.ok(html.includes(esc(p.name_zh)));
    if (p.pinSource) assert.ok(html.includes(p.pinSource));
    if (id === 38) {
      assert.match(html, /entrance is unconfirmed/);
      assert.match(html, /Find in Amap/);
      assert.doesNotMatch(html, /Show on map|Places nearby|~20 min/);
    }
  }
});

test("six supplied days, sequence and explicit appointments preserved without assigning missing venues", () => {
  assert.deepEqual(
    DAYS.map((d) => d.title),
    [
      "Foshan",
      "Liwan old town",
      "Haizhu and Tianhe",
      "Qingyuan (Gulong Gorge)",
      "Baiyun, Tianhe and Canton Tower",
      "Haizhu to the airport",
    ],
  );
  assert.deepEqual(
    DAYS.map((d) => d.date),
    LEGACY_DAYS.map((d) => d.date),
  );
  const stops = DAYS.flatMap((d) => d.stops);
  assert.equal(new Set(stops.map((s) => s.id)).size, stops.length);
  for (const s of stops)
    if (s.place !== undefined) assert.ok(getPlace(s.place));
  assert.equal(stops.find((s) => s.id === "perm").place, undefined);
  assert.equal(stops.find((s) => s.id === "van").time, "07:30");
  assert.deepEqual(
    DAYS.at(-1).stops.map((s) => s.time),
    ["06:45", "07:00", "08:45", "10:00", "12:30"],
  );
  assert.match(DAYS.at(-1).stops.at(-1).name, /CZ3039/);
});
test("filters/search and geography keep English and Chinese, do not claim walking distance", () => {
  assert.ok(matches(getPlace(102), "佛山"));
  assert.ok(matches(getPlace(102), "foshan ancestral"));
  assert.equal(kmBetween(getPlace(0), getPlace(0)), 0);
  assert.ok(kmBetween(getPlace(0), getPlace(102)) > 1);
  assert.equal(kmBetween(null, getPlace(0)), Infinity);
  assert.equal(
    new URL(localPlace(getPlace(103))).searchParams.get("city"),
    "佛山",
  );
  assert.equal(esc("<b>\"&'"), "&lt;b&gt;&quot;&amp;&#39;");
});
test("countdown uses Guangdong midnight across December and January", () => {
  assert.equal(tripDay(Date.parse("2026-12-28T15:59:59Z")), -1);
  assert.equal(tripDay(Date.parse("2026-12-28T16:00:00Z")), 0);
  assert.equal(tripDay(Date.parse("2027-01-03T15:59:59Z")), 5);
  assert.equal(tripDay(Date.parse("2027-01-03T16:00:00Z")), 6);
});
test("original travel guide is direction-specific; intercity fares not guessed", () => {
  assert.ok(guideForPlaces(getPlace(102), getPlace(103)));
  assert.equal(guideForPlaces(getPlace(103), getPlace(102)), null);
  assert.equal(guideForPlaces(null, getPlace(1)), null);
  assert.match(
    localFare(22000, getPlace(102), getPlace(0)),
    /Check a ride quote/,
  );
});
test("personal handoff round-trips Chinese, punctuation, notes, dates and order", async () => {
  const copy = structuredClone(plan);
  copy[DAYS[0].date][0].personalNote = '佛山 · "Tea"';
  const code = await packLink(copy);
  assert.match(code, /^[zu][a-zA-Z0-9_-]+$/);
  assert.deepEqual(await unpackLink(code), copy);
  assert.deepEqual(unwrap(envelope(copy)), copy);
});
test("reject malformed, oversized, wrong-version, wrong-trip and decompression-bomb payloads", async () => {
  await assert.rejects(unpackLink("bad"));
  await assert.rejects(unpackLink("u" + "x".repeat(13000)));
  await assert.rejects(packLink({ large: "x".repeat(FILE_LIMIT) }));
  assert.throws(() => unwrap({ ...envelope({}), version: 404 }));
  assert.throws(() => unwrap({ ...envelope({}), trip: "other" }));
  const { gzipSync } = await import("node:zlib");
  await assert.rejects(
    unpackLink(
      "z" + gzipSync("x".repeat(FILE_LIMIT + 1)).toString("base64url"),
    ),
  );
});


test("selected meal pins and navigation searches agree with their city and branch", () => {
  const ids = { 33: ["佛山", "千灯湖环宇城"], 34: ["广州", "海印总店"], 112: ["广州", "海珠合生广场"], 113: ["清远", "金爵美食山庄"] };
  for (const [id, [city, branch]] of Object.entries(ids)) {
    const p = getPlace(id);
    assert.equal(placeCity(p), city);
    assert.match(new URL(localPlace(p)).searchParams.get("keyword"), new RegExp(branch));
    assert.match(p.pinSource, /^https:\/\/www\.openstreetmap\.org\/node\//);
  }
});
