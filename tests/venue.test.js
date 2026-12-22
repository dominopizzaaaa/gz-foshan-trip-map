import test from "node:test";
import assert from "node:assert/strict";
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

test("nearby venue cards each have an exact photo or a shop-specific photo search", () => {
  for (const [filter, count, photoCount] of [
    ["food", 9, 1],
    ["massage", 5, 4],
  ]) {
    const html = nearHotelView(filter);
    const cards = [
      ...html.matchAll(/<article class="stay-pick">(.*?)<\/article>/gs),
    ];
    assert.equal(cards.length, count);
    assert.doesNotMatch(html, /illustrative photo|near-(food|spa)\.jpg/);
    const images = [];
    const searches = [];
    for (const [, card] of cards) {
      assert.match(card, /<figure class="venue-visual">/);
      assert.match(card, /<svg class="venue-art"/);
      assert.match(card, /Illustration/);
      assert.match(card, /aria-label="Find photos of .* in Amap"/);
      searches.push(card.match(/class="venue-visual-base" href="([^"]+)"/)[1]);
      if (card.includes("<img")) {
        images.push(card.match(/<img src="([^"]+)"/)[1]);
        assert.match(card, /Venue photo ↗/);
        assert.match(card, /loading="lazy"/);
      } else assert.doesNotMatch(card, /Venue photo ↗/);
    }
    assert.equal(new Set(searches).size, count);
    assert.equal(images.length, photoCount);
    assert.equal(new Set(images).size, photoCount);
  }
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
