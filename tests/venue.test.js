import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DAYS, conciseNote } from "../data/journey.js";
import { VENUE_HOURS } from "../data/venue-hours.js";
import { getPlace } from "../src/common.js";
import { templeShow, venueHours } from "../src/venue.js";
import { nearHotelView } from "../src/stay.js";
import { pocketGuide } from "../src/pocket.js";

test("venue hours are compact, branch-specific and source-linked without guessing missing hours", () => {
  for (const [id, [hours, source]] of Object.entries(VENUE_HOURS)) {
    assert.match(source, /^https:\/\//);
    assert.ok(venueHours(getPlace(id), { linked: true }).includes(hours));
    assert.doesNotMatch(venueHours(getPlace(id)), /<a /);
  }
  assert.match(venueHours(getPlace(33), { linked: true }), /Hours unverified/);
  assert.equal(venueHours(getPlace(120)), "");
});

test("Zumiao performance times and source are available in the guide and offline copy", () => {
  const show = templeShow(getPlace(102));
  const plan = Object.fromEntries(DAYS.map((d) => [d.date, d.stops]));
  for (const html of [show, pocketGuide(plan)]) {
    assert.match(html, /10:00–10:40 · 14:15–14:55 · 15:30–16:10/);
    assert.match(html, /weather permitting/);
    assert.match(html, /travelchinaguide\.com/);
  }
  assert.equal(templeShow(getPlace(104)), "");
});

test("nearby tabs show distinct labelled photos and more than one spa with operator links", () => {
  for (const [filter, suffix] of [
    ["food", "food"],
    ["massage", "spa"],
  ]) {
    const f = `assets/photos/near-${suffix}.jpg`;
    const html = nearHotelView(filter);
    assert.ok(html.includes(f));
    assert.match(html, /illustrative photo/);
    assert.deepEqual(
      readFileSync(new URL(`../${f}`, import.meta.url)).subarray(0, 3),
      Buffer.from([255, 216, 255]),
    );
    assert.doesNotMatch(
      html,
      /From the group’s place list|A reset after a long day/,
    );
  }
  const spas = nearHotelView("massage");
  for (const name of [
    "Chuan Spa",
    "The Ritz-Carlton Spa",
    "The Spa · Mandarin Oriental",
  ])
    assert.ok(spas.includes(name));
  assert.equal((spas.match(/Official spa/g) || []).length, 3);
});

test("old boilerplate is hidden on existing saved plans without hiding user-authored notes", () => {
  assert.equal(
    conciseNote(
      "Earlier trip notes include a later traveller arriving at 09:30. Confirm the meetup after baggage claim.",
    ),
    "",
  );
  assert.equal(conciseNote("Meet Mei at the gate."), "Meet Mei at the gate.");
});
