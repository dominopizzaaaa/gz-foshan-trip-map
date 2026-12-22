import test from "node:test";
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { DAYS } from "../data/journey.js";
import { PHOTOS } from "../assets/photos/photos.js";
import {
  CHAPTERS,
  NOTE_LIMIT,
  chapterFor,
  cleanGroups,
  crewLineup,
  normalizePassport,
  readRoster,
  toggleStamp,
  writeNote,
} from "../src/passport-model.js";
import { createPostcard } from "../src/postcard.js";

const [first, second, ...rest] = CHAPTERS;
const state = (patch = {}) => normalizePassport({ version: 1, ...patch });
const roster = (groups) => ({ type: "lingnan-crew", version: 1, groups });

test("each itinerary day has a unique mission and a locally served licensed photo", async () => {
  assert.deepEqual(
    CHAPTERS.map((c) => c.date),
    DAYS.map((d) => d.date),
  );
  assert.equal(new Set(CHAPTERS.map((c) => c.mission)).size, 6);
  for (const [i, chapter] of CHAPTERS.entries()) {
    assert.equal(chapter.index, i);
    if (chapter.place !== undefined)
      assert.ok(DAYS[i].stops.some((stop) => stop.place === chapter.place));
    const photo = PHOTOS[chapter.photo];
    assert.match(photo.licenseUrl, /^https:\/\/creativecommons\.org\//);
    assert.match(photo.src, /^assets\/photos\/[a-z\d-]+\.webp$/);
    assert.ok(
      (await stat(new URL(`../${photo.src}`, import.meta.url))).size > 1024,
    );
  }
});

test("passport deep links and default chapter respect Guangdong day and earned stamps", () => {
  const progress = state({ stamped: [first.date] });
  assert.equal(chapterFor(progress, first.date, 4), first);
  assert.equal(chapterFor(progress, "invalid", 2), rest[0]);
  assert.equal(chapterFor(progress, null, -1), second);
  assert.equal(
    chapterFor(state({ stamped: CHAPTERS.map((c) => c.date) }), null, 6),
    CHAPTERS.at(-1),
  );
});

test("stamps and notes are reversible and reject dates outside the trip", () => {
  const initial = state();
  const stamped = toggleStamp(toggleStamp(initial, second.date), first.date);
  assert.deepEqual(stamped.stamped, [first.date, second.date]);
  assert.deepEqual(initial.stamped, []);
  assert.equal(toggleStamp(stamped, "2026-12-28"), stamped);
  assert.equal(writeNote(stamped, "nope", "Note"), stamped);
  const noted = writeNote(stamped, first.date, "  茶\n was\u202e great!  ");
  assert.equal(noted.notes[first.date], "茶 was great!");
  assert.equal(
    writeNote(noted, second.date, "z".repeat(200)).notes[second.date].length,
    NOTE_LIMIT,
  );
  assert.deepEqual(writeNote(noted, first.date, " ").notes, {});
  assert.deepEqual(toggleStamp(noted, first.date).stamped, [second.date]);
});

test("roster imports require the versioned two-family shape and nonempty nicknames", () => {
  assert.deepEqual(
    readRoster(
      roster([
        [" Lin ", "Méi"],
        ["lin", "海"],
      ]),
    ),
    [["Lin", "Méi"], ["海"]],
  );
  for (const input of [
    null,
    [],
    { ...roster([["Guest"], []]), version: 2 },
    roster([[], []]),
    roster([["  "], ["\t"]]),
    roster([["Guest"]]),
    roster([[5], []]),
    roster([["x".repeat(25)], []]),
    roster([Array.from({ length: 13 }, (_, i) => `Guest ${i}`), []]),
  ])
    assert.throws(() => readRoster(input), /crew file/);
  assert.deepEqual(cleanGroups([[undefined, "É", "E\u0301"], ["  远  "]]), [
    ["É"],
    ["远"],
  ]);
  assert.deepEqual(
    normalizePassport({ version: 9, groups: [["Guest"], []] }),
    state(),
  );
  assert.deepEqual(
    state({
      groups: "garbled",
      stamped: "garbled",
      notes: [],
      round: Infinity,
    }),
    state(),
  );
});

test("crew rotation mixes families and never assigns two roles to one person", () => {
  assert.deepEqual(crewLineup(state(), 0), []);
  const groups = [
    ["One", "Three", "Five"],
    ["Two", "Four"],
  ];
  assert.deepEqual(
    crewLineup(state({ groups }), 0).map((r) => r.name),
    ["One", "Two", "Three"],
  );
  assert.deepEqual(
    crewLineup(state({ groups, round: 1 }), 1).map((r) => r.name),
    ["Three", "Four", "Five"],
  );
  assert.deepEqual(
    crewLineup(state({ groups }), 4).map((r) => r.name),
    ["Five", "One", "Two"],
  );
  assert.deepEqual(
    crewLineup(state({ groups: [[], ["Solo"]] }), 5).map((r) => r.role),
    ["Navigator"],
  );
});

test("postcard loads a same-site photo only, includes attribution and handles no photo", async () => {
  function mockDocument() {
    const drawn = [],
      text = [],
      urls = [];
    const noop = () => {};
    const canvas = {
      getContext: () => ({
        fillRect: noop,
        strokeRect: noop,
        beginPath: noop,
        arc: noop,
        fill: noop,
        stroke: noop,
        moveTo: noop,
        bezierCurveTo: noop,
        fillText: (value) => text.push(value),
        drawImage: (...args) => drawn.push(args),
      }),
      toBlob: (callback, type) => callback(new Blob(["test"], { type })),
    };
    const doc = {
      createElement(tag) {
        if (tag === "canvas") return canvas;
        assert.equal(tag, "img");
        return {
          naturalWidth: 958,
          naturalHeight: 670,
          set src(url) {
            urls.push(url);
            queueMicrotask(() => this.onload());
          },
        };
      },
    };
    return { canvas, doc, drawn, text, urls };
  }
  const actual = mockDocument(),
    photo = PHOTOS[first.photo];
  const png = await createPostcard(first.date, [first.date], photo, actual.doc);
  assert.equal(png.type, "image/png");
  assert.deepEqual([actual.canvas.width, actual.canvas.height], [1200, 920]);
  assert.deepEqual(actual.urls, [photo.src]);
  assert.equal(actual.drawn.length, 1);
  const [, , , drawWidth, drawHeight] = actual.drawn[0];
  assert.equal(actual.drawn[0].length, 5); // Whole image, not a cropped source rectangle.
  assert.ok(Math.abs(drawWidth / drawHeight - 958 / 670) < 0.0001);
  assert.ok(
    actual.text.includes(`${photo.credit} · ${photo.license} · resized`),
  );
  assert.ok(actual.text.some((line) => line.endsWith("/#credits")));

  const offline = mockDocument();
  await createPostcard(
    first.date,
    [],
    { src: "https://example.test/photo.jpg" },
    offline.doc,
  );
  assert.deepEqual(offline.urls, []);
  assert.equal(offline.drawn.length, 0);
  assert.ok(offline.text.includes("Lingnan Atlas · original artwork"));
  await assert.rejects(
    createPostcard("bad date", [], photo, actual.doc),
    /Unknown postcard/,
  );
});
