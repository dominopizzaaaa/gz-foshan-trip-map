import test from "node:test";
import assert from "node:assert/strict";
import { createPlanner } from "../planner/editor.js";

// Small DOM boundary spy, not a browser emulator. Exercise the public API, rendered
// contracts, and delegated actions without a server, npm dependencies or user storage.
const a = "2026-12-29",
  b = "2026-12-30";
const days = [
  {
    date: a,
    tab: "Tue 29 Dec",
    title: "Old town",
    intro: "A slow day",
    pace: "Easy",
    tags: ["Walking"],
    photo: "street",
    stops: [
      { id: "first", time: "09:30", place: 0 },
      { id: "next", place: 1 },
      { id: "salon", name: "Unpinned stop" },
    ],
  },
  {
    date: b,
    tab: "Wed 30 Dec",
    title: "Rest",
    intro: "Open afternoon",
    tags: [],
    pace: "Rest",
    stops: [],
  },
];
const legacyDays = [
  {
    date: a,
    stops: [
      { id: "archived", place: 0 },
      { id: "heritage", place: 1 },
    ],
  },
  { date: b, stops: [] },
];
const places = [
  { id: 0, name: "Tower", name_zh: "塔", lat: 23.1, lon: 113.2 },
  { id: 1, name: "Old lane", name_zh: "巷" },
];
function setup() {
  let dialogBody = null,
    opened = null,
    changes = 0;
  const messages = [],
    routes = [],
    foods = [],
    legs = [];
  const node = () => ({
    handlers: {},
    innerHTML: "",
    addEventListener(k, fn) {
      this.handlers[k] = fn;
    },
    querySelectorAll() {
      return [];
    },
    classList: {
      add() {},
      remove() {},
      contains() {
        return false;
      },
    },
  });
  const mount = node();
  mount.ownerDocument = { querySelector: () => dialogBody };
  const api = createPlanner({
    mount,
    days,
    legacyDays,
    places,
    openDialog(page, title, html) {
      if (dialogBody) dialogBody.isConnected = false;
      dialogBody = node();
      dialogBody.isConnected = true;
      dialogBody.contains = () => true;
      opened = { page, title, html };
    },
    closeDialog() {
      if (dialogBody) dialogBody.isConnected = false;
    },
    announce: (msg, show) => messages.push([msg, show]),
    navigate: (hash) => routes.push(hash),
    onChange: () => changes++,
    food: (s) => foods.push(s.id),
    onward: (s, t, time, nextTime, date) => {
      legs.push([s.id, t.id, date]);
      return s.place === 0 && t.place === 1
        ? '<a href="#directions/0/1">Known endpoints</a>'
        : "";
    },
    photo: (key) => (key === "street" ? "./assets/street.jpg" : ""),
  });
  const click = (cmd, date, id, inDialog = false) => {
    const root = inDialog ? dialogBody : mount,
      target = {
        dataset: { planCmd: cmd, planDate: date, planId: id },
        closest: (selector) =>
          selector === "[data-plan-cmd]"
            ? target
            : inDialog
              ? dialogBody
              : null,
      };
    root.handlers.click({ target, currentTarget: root });
  };
  const post = (kind, fields) => {
    const form = {
      dataset: { planForm: kind },
      elements: { namedItem: (k) => ({ value: String(fields[k] ?? "") }) },
      closest: () => form,
    };
    dialogBody.handlers.submit({ target: form, preventDefault() {} });
  };
  api.render(a);
  return {
    api,
    mount,
    click,
    post,
    messages,
    routes,
    foods,
    legs,
    get opened() {
      return opened;
    },
    get changes() {
      return changes;
    },
  };
}

test("renderer scopes actions, uses real hashes, and distinguishes missing places from missing coordinates", () => {
  const { mount, api, legs } = setup();
  assert.match(mount.innerHTML, /src="\.\/assets\/street.jpg"/);
  assert.equal(
    (mount.innerHTML.match(/class="venue-visual venue-visual-compact"/g) || [])
      .length,
    3,
  );
  assert.equal((mount.innerHTML.match(/class="venue-art"/g) || []).length, 3);
  assert.doesNotMatch(mount.innerHTML, /data-action=/);
  assert.match(mount.innerHTML, /#place\/0/);
  assert.match(mount.innerHTML, /#directions\/0\/1/);
  assert.match(mount.innerHTML, /#map\/day\/2026-12-29/);
  assert.match(mount.innerHTML, /Entrance unconfirmed/);
  assert.doesNotMatch(mount.innerHTML, /No linked place/);
  assert.deepEqual(legs[0], ["first", "next", a]);
  assert.match(mount.innerHTML, /Known endpoints/);
  api.render(b);
  assert.match(mount.innerHTML, /An open day/);
  assert.doesNotMatch(mount.innerHTML, /data-plan-cmd="done"/);
  api.render();
  assert.match(mount.innerHTML, /An open day/);
});

test("renders imported names/notes as text and does not change state on failed import", () => {
  const h = setup(),
    p = h.api.getPlan();
  p[a][0].name = '<strong>Untrusted & "title"</strong>';
  p[a][0].personalNote = "</p><x-unsafe>";
  assert.ok(h.api.replacePlan(p, "Import"));
  assert.match(h.mount.innerHTML, /&lt;strong&gt;Untrusted &amp; &quot;title/);
  assert.match(h.mount.innerHTML, /&lt;\/p&gt;&lt;x-unsafe&gt;/);
  assert.doesNotMatch(h.mount.innerHTML, /<x-unsafe>/);
  assert.equal(h.changes, 1);
  assert.equal(h.api.replacePlan({ [a]: [] }, "Bad"), false);
  assert.deepEqual(h.api.getPlan(), p);
  assert.equal(h.changes, 1);
  assert.deepEqual(h.messages.at(-1), [
    "Itinerary rejected. No changes were made.",
    true,
  ]);
  assert.ok(h.api.replacePlan(p, "Identical"));
  assert.equal(h.changes, 1);
});

test("delegated edits, move, completion, nearby food and both reset confirmations operate on stable visit IDs", () => {
  const h = setup();
  h.click("options", a, "first");
  h.click("food", undefined, undefined, true);
  assert.deepEqual(h.foods, ["first"]);
  h.click("edit", a, "first");
  assert.equal(h.opened.title, "Edit stop");
  h.post("fields", {
    name: "Tower visit",
    time: "13:00",
    duration: "60",
    personalNote: "Meet here",
  });
  h.click("done", a, "first");
  h.click("move", a, "first");
  h.post("move", { date: b, before: "" });
  const visit = h.api.getPlan()[b][0];
  assert.equal(visit.id, "first");
  assert.equal(visit.done, true);
  assert.equal(visit.duration, 60);
  assert.equal(visit.personalNote, "Meet here");
  assert.equal(h.routes.at(-1), `itinerary/${b}`);
  h.click("options", b, "first");
  h.click("delete", undefined, undefined, true);
  assert.equal(h.api.getPlan()[b].length, 1);
  h.click("confirm", undefined, undefined, true);
  assert.deepEqual(h.api.getPlan()[b], []);
  h.click("undo");
  assert.equal(h.api.getPlan()[b][0].id, "first");
  h.click("reset-day", b);
  assert.equal(h.api.getPlan()[b].length, 1);
  h.click("confirm", undefined, undefined, true);
  assert.deepEqual(h.api.getPlan()[b], []);
  h.click("reset-all");
  h.click("confirm", undefined, undefined, true);
  assert.deepEqual(h.api.getPlan()[a], days[0].stops);
});

test("explorer add waits for an explicit day and the custom replacement form can clear kept fields", () => {
  const h = setup();
  assert.equal(h.api.addPlaceDialog(999), false);
  assert.ok(h.api.addPlaceDialog(0, b));
  assert.match(h.opened.html, /<option value="2026-12-30" selected>/);
  assert.equal(h.api.getPlan()[b].length, 0);
  h.post("explorer", { date: b });
  const id = h.api.getPlan()[b][0].id;
  assert.equal(h.api.getPlan()[b][0].place, 0);
  h.click("edit", b, id);
  h.post("fields", {
    time: "17:30",
    duration: "45",
    personalNote: "Clear these",
  });
  h.click("options", b, id);
  h.click("replace", undefined, undefined, true);
  h.click("custom", undefined, undefined, true);
  h.post("fields", { name: "Pack bags" });
  assert.deepEqual(h.api.getPlan()[b][0], { id, name: "Pack bags" });
});

test("outgoing transfers follow the actual consecutive stops after date or endpoint changes", () => {
  const h = setup(),
    p = h.api.getPlan();
  p[a] = [];
  p[b] = legacyDays[0].stops;
  assert.ok(h.api.replacePlan(p));
  h.legs.length = 0;
  h.api.render(b);
  assert.deepEqual(h.legs, [["archived", "heritage", b]]);
  p[a] = [
    { id: "archived", place: 1 },
    { id: "heritage", place: 1 },
  ];
  p[b] = [];
  h.api.replacePlan(p);
  h.legs.length = 0;
  h.api.render(a);
  assert.deepEqual(h.legs, [["archived", "heritage", a]]);
  assert.doesNotMatch(h.mount.innerHTML, /#directions\/0\/1/);
});

test("weather is in every day header, with no timing suggestion controls", () => {
  const h = setup();
  const before = h.api.getPlan();
  h.api.render(a);
  const headers = [
    ...h.mount.innerHTML.matchAll(/<h2 class="pl-day-heading">.*?<\/h2>/gs),
  ];
  assert.equal(headers.length, Object.keys(before).length);
  assert.ok(headers.every(([html]) => html.includes("data-forecast-day")));
  assert.match(
    h.mount.innerHTML,
    /aria-expanded="false"[^]*?data-forecast-day/,
  );
  assert.match(h.mount.innerHTML, /09:30/);
  assert.doesNotMatch(h.mount.innerHTML, /Day weather|Day timing|suggested/i);
  h.click("edit", a, before[a][0].id);
  assert.equal(h.opened.title, "Edit stop");
  assert.doesNotMatch(h.opened.html, /suggested|fill-timing/i);
  assert.deepEqual(h.api.getPlan(), before);
});
