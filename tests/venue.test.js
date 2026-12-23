import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOOD_PHOTOS } from "../assets/photos/food.js";
import { imageForStop, photoFigure } from "../src/media.js";
import { originalOf } from "../planner/timing.js";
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

test("all nearby venue cards use unique local photographs with source links", () => {
  for (const [filter, count] of [
    ["food", 9],
    ["massage", 5],
  ]) {
    const html = nearHotelView(filter);
    const cards = [
      ...html.matchAll(/<article class="stay-pick">(.*?)<\/article>/gs),
    ];
    assert.equal(cards.length, count);
    const photos = cards.map(([, card]) => {
      assert.doesNotMatch(card, /Illustration|class="venue-art"/);
      assert.match(card, /<figcaption>.*?href="https:/s);
      return card.match(/<img src="(assets\/photos\/venues\/[^"]+\.webp)"/)[1];
    });
    assert.equal(new Set(photos).size, count);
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

test("all original stops use locally hosted photos; unrelated custom entries do not", () => {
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
  for (const stop of DAYS.flatMap((day) => day.stops)) {
    const photo = imageForStop(stop, originalOf(stop));
    const html = photoFigure(photo, { compact: true });
    assert.match(html, /<img src="assets\/photos\//, stop.id);
    assert.doesNotMatch(html, /Illustration|class="venue-art"/);
  }
  assert.equal(
    imageForStop({ id: "custom", name: "Personal lunch" }, null),
    undefined,
  );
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
  assert.equal(lunch.place, undefined);
  assert.equal(lunch.note, undefined);
  assert.equal(dinner.place, undefined);
  assert.match(dinner.name, /Fei Da Chu/);
  assert.equal(dinner.personalNote, "Meet at 18:30");
  assert.equal(changed.place, 51);
});
