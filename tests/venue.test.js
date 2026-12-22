import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOOD_PHOTOS } from "../assets/photos/food.js";
import { visitType } from "../planner/timing.js";
import { dishForPlace, imageForPlace, venueVisual } from "../src/media.js";
import { DAYS, conciseNote, refreshTripDetails } from "../data/journey.js";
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
      assert.match(
        card,
        filter === "food" ? /Example dish · not the venue/ : /Illustration/,
      );
      searches.push(
        card.match(
          /href="([^"]+)"[^>]*aria-label="Find photos of [^"]+" class="venue-visual-base"/,
        )[1],
      );
      const photo = card.match(
        /class="venue-visual-photo"[^>]*><img src="([^"]+)"/,
      );
      if (photo) {
        images.push(photo[1]);
        assert.match(card, /Venue photo ↗/);
        assert.match(card, /loading="lazy"/);
      }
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

test("every itinerary food stop has a real local dish image, with operator photos on top where available", () => {
  for (const photo of Object.values(FOOD_PHOTOS)) {
    assert.deepEqual(
      [
        ...readFileSync(new URL(`../${photo.src}`, import.meta.url)).subarray(
          0,
          3,
        ),
      ],
      [255, 216, 255],
    );
    assert.match(photo.licenseUrl, /^https:\/\//);
  }
  for (const s of DAYS.flatMap((d) => d.stops).filter(
    (s) => visitType(s) === "food",
  )) {
    const p = getPlace(s.place);
    const html = venueVisual({
      type: "food",
      photo: p && imageForPlace(p),
      dish: dishForPlace(p),
      compact: true,
    });
    assert.match(html, /assets\/photos\/food-[a-z]+\.jpg/);
    assert.match(html, /Example dish · not the venue/);
  }
  assert.match(imageForPlace(getPlace(34)).label, /menu photo/);
  assert.match(imageForPlace(getPlace(42)).label, /archival photo/);
});

test("old unchanged meal choices refresh without overwriting another branch or a personal note", () => {
  const day = {
    "2027-01-01": [
      {
        id: "qingyuan-lunch",
        name: "Qingyuan chicken lunch",
        note: "Restaurant TBD.",
      },
      {
        id: "feidachu",
        name: "Fei Da Chu dinner",
        place: 76,
        personalNote: "Meet at 18:30",
      },
      { id: "bingsheng", name: "BingSheng dinner", place: 51 },
    ],
  };
  const [lunch, dinner, changed] = refreshTripDetails(day)["2027-01-01"];
  assert.equal(lunch.place, 113);
  assert.equal(lunch.note, undefined);
  assert.equal(dinner.place, 112);
  assert.equal(dinner.personalNote, "Meet at 18:30");
  assert.equal(changed.place, 51);
});
