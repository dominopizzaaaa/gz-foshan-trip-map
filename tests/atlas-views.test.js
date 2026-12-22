import { test } from "node:test";
import assert from "node:assert/strict";
import { setImmediate as nextTurn } from "node:timers/promises";
import { createDirections } from "../atlas/directions.js";
import { createMapView } from "../atlas/map.js";
import { addStreetBase } from "../atlas/leaflet.js";
import * as ui from "../src/common.js";
import { GUIDE_PLACES as places } from "../data/guide-places.js";
import { DAYS as days } from "../data/journey.js";
import { OUTINGS as outings } from "../data/catalogue.js";

// Controller tests use only the view boundary: elements by ID, visibility and
// renderer output. No network request, browser profile or saved plan is needed.
function globals(t, values) {
  for (const [k, v] of Object.entries(values)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, {
      value: v,
      configurable: true,
      writable: true,
    });
    t.after(() =>
      old ? Object.defineProperty(globalThis, k, old) : delete globalThis[k],
    );
  }
}
function fixture(t) {
  const nodes = new Map(),
    history = {
      state: null,
      replaceState(s, t, url) {
        this.url = url;
      },
    };
  const get = (id) => {
    if (!nodes.has(id))
      nodes.set(id, {
        id,
        hidden: false,
        innerHTML: "",
        textContent: "",
        dataset: {},
        attributes: {},
        classList: { toggle() {} },
        setAttribute(k, v) {
          this.attributes[k] = v;
        },
        contains(el) {
          return el.owner === id;
        },
        focus() {
          this.focused = true;
        },
        scrollIntoView() {},
        querySelector() {
          return null;
        },
        closest(s) {
          return s === "dialog" ? get("dialog") : null;
        },
        close() {
          this.open = false;
        },
      });
    return nodes.get(id);
  };
  const doc = {
    getElementById: get,
    createElement: () => ({ remove() {} }),
    head: {
      append(el) {
        queueMicrotask(() => el.onerror());
      },
    },
  };
  globals(t, {
    document: doc,
    history,
    window: { matchMedia: () => ({ matches: false, addEventListener() {} }) },
  });
  const plan = Object.fromEntries(days.map((d) => [d.date, d.stops]));
  const notices = [],
    links = [],
    api = {
      ...ui,
      places,
      days,
      outings,
      getPlan: () => plan,
      dialogBody: get("dialog-body"),
      navigate: (hash) => links.push(hash),
      announce: (msg) => notices.push(msg),
      openPlace() {},
      share: (...parts) => links.push(parts),
      openDialog(kind, title, html) {
        const dialog = get("dialog");
        dialog.open = true;
        dialog.dataset.page = kind;
        get("dialog-body").innerHTML = html;
      },
      guideForPlaces: (a, b) =>
        a.id === 0 && b.id === 6
          ? { transit: "Check the stop", fare: "Guide budget" }
          : null,
      renderLegGuide: () => "<p>Source document for this pair</p>",
      localFare: () => "Estimated taxi fare",
    };
  return { get, api, history, notices, links, plan };
}
const actionEl = (dataset, owner = "view-directions") => ({ dataset, owner });

test("directions reject stale estimates after swap; modes, sources, endpoints and fallback handoffs remain distinct", async (t) => {
  const { api, get, history, notices, links } = fixture(t),
    requests = [];
  const directions = createDirections(
    api,
    (from, to, mode) =>
      new Promise((resolve) => requests.push({ from, to, mode, resolve })),
  );
  directions.show(["0", "6"]);
  assert.deepEqual(directions.endpoints(), { from: 0, to: 6 });
  assert.deepEqual(
    requests.map((r) => r.mode),
    ["driving", "walking", "bicycling"],
  );
  assert.match(get("mode-transit").innerHTML, /No live timetable/);
  assert.match(get("route-results").innerHTML, /Source document for this pair/);
  assert.match(get("mode-transit").innerHTML, /mode=bus/);
  directions.action("swap", actionEl({}));
  assert.deepEqual(directions.endpoints(), { from: 6, to: 0 });
  assert.equal(history.url, "#directions/6/0");
  const blank = get("route-results").innerHTML;
  requests.splice(0).forEach((r) => r.resolve(null));
  await nextTurn();
  assert.equal(get("route-results").innerHTML, blank);
  assert.deepEqual(notices, []);
  directions.action("compare", actionEl({}));
  requests[0].resolve({
    duration: 720,
    distance: 2300,
    coords: [
      [0, 0],
      [1, 1],
    ],
    source: "Road-network estimate",
  });
  requests[1].resolve(null);
  requests[2].resolve(null);
  await nextTurn();
  assert.match(get("mode-driving").innerHTML, /~12 min/);
  assert.match(get("mode-driving").innerHTML, /map\/leg\/6\/0\/driving/);
  assert.match(get("mode-walking").innerHTML, /No route estimate/);
  assert.doesNotMatch(get("mode-walking").innerHTML, /mode-time|Show route/);
  assert.deepEqual(notices, ["Travel options updated."]);
  directions.action("share-route", actionEl({}));
  assert.equal(links[0][0], "directions/6/0");
  directions.action("copy-route", actionEl({}));
  assert.match(get("dialog-body").innerHTML, /花城广场 → 广州塔/);
});

test("endpoint picker searches Chinese, excludes the other endpoint, restores focus and preserves ID zero", (t) => {
  const { api, get, history } = fixture(t);
  const directions = createDirections(api, () => Promise.resolve(null));
  directions.show(["-", "6"]);
  directions.action("pick", actionEl({ end: "from" }));
  directions.input({ id: "picker-search", value: "广州塔" });
  assert.match(get("picker-results").innerHTML, /data-id="0"/);
  assert.doesNotMatch(get("picker-results").innerHTML, /data-id="6"/);
  directions.action("choose", actionEl({ id: "0" }, "dialog"));
  assert.deepEqual(directions.endpoints(), { from: 0, to: 6 });
  assert.equal(history.url, "#directions/0/6");
  assert.equal(get("from-button").focused, true);
  assert.equal(get("dialog").open, false);
  assert.equal(get("compare-button").disabled, false);
});

test("Somerset and Baiyun T2 resolve from direct routes and searchable endpoint names", async (t) => {
  const { api, get } = fixture(t);
  const seen = [];
  const directions = createDirections(api, async (a, b) => {
    seen.push([a.id, b.id]);
    return null;
  });
  directions.show(["120", "121"]);
  await nextTurn();
  assert.deepEqual(directions.endpoints(), { from: 120, to: 121 });
  assert.ok(seen.length && seen.every(([a, b]) => a === 120 && b === 121));
  assert.match(
    get("route-results").innerHTML,
    /Somerset Haizhu Centre Guangzhou → Guangzhou Baiyun Airport · Terminal 2/,
  );
  directions.action("pick", actionEl({ end: "to" }));
  directions.input({ id: "picker-search", value: "白云国际机场" });
  assert.match(get("picker-results").innerHTML, /data-id="121"/);
});

test("returning to directions renders the current result without announcing or updating a hidden view", async (t) => {
  const { api, get, notices } = fixture(t),
    work = [];
  const directions = createDirections(
    api,
    () => new Promise((done) => work.push(done)),
  );
  directions.show(["0", "6"]);
  get("view-directions").hidden = true;
  const old = get("mode-driving").innerHTML;
  work.forEach((done) => done(null));
  await nextTurn();
  assert.equal(get("mode-driving").innerHTML, old);
  assert.deepEqual(notices, []);
  get("view-directions").hidden = false;
  directions.show([]);
  assert.match(get("mode-driving").innerHTML, /No route estimate/);
  assert.equal(get("route-results").attributes["aria-busy"], "false");
});

test("an unconfirmed Xiajiao entrance stays searchable, without a map pin, nearby ranking or road request", async (t) => {
  const { api, get } = fixture(t);
  let requests = 0;
  const road = async () => {
    requests++;
    return null;
  };
  const directions = createDirections(api, road);
  directions.show(["0", "38"]);
  await nextTurn();
  assert.equal(requests, 0);
  assert.match(get("route-results").innerHTML, /entrance is unconfirmed/);
  assert.match(get("mode-driving").innerHTML, /No route estimate/);
  assert.doesNotMatch(
    get("mode-driving").innerHTML,
    /uri\.amap\.com\/navigation/,
  );
  const map = createMapView(api, road);
  await map.show(["38"]);
  assert.match(get("map-list").innerHTML, /No confirmed pin/);
  assert.match(get("map-list").innerHTML, /Find in Amap/);
  assert.doesNotMatch(get("map-list").innerHTML, /Other pins nearby/);
});

test("map list renders even without Leaflet: exact personal stop numbers, escaped notes, day switch, filters and selected pin details", async (t) => {
  const { api, get, links, plan } = fixture(t);
  const map = createMapView(api, () => Promise.resolve(null));
  const date = days[0].date;
  plan[date] = [
    { id: "unconfirmed", name: "Train <booking>" },
    { id: "pinned", place: 0 },
  ];
  await map.show(["day", date]);
  assert.match(get("map-list").innerHTML, /Train &lt;booking&gt;/);
  assert.match(get("map-list").innerHTML, /class="index">2<\/b>/);
  assert.match(get("map-list").innerHTML, /1 of 2 stops pinned/);
  assert.match(get("map-overlay").innerHTML, /map could not load/);
  assert.match(get("map-toolbar").innerHTML, new RegExp(days.at(-1).date));
  map.change({ id: "map-day", value: `map/day/${days[1].date}` });
  assert.equal(links.pop(), `map/day/${days[1].date}`);
  plan[date] = [];
  await map.refresh();
  assert.match(get("map-list").innerHTML, /No stops on this day/);
  await map.show([]);
  map.change({ id: "map-city", value: "佛山" });
  assert.match(get("map-list").innerHTML, /5 places/);
  map.input({ id: "map-search", value: "佛山祖庙" });
  assert.match(get("map-list").innerHTML, /1 place</);
  map.input({ id: "map-search", value: "abcxyz" });
  assert.match(get("map-list").innerHTML, /No places match/);
  await map.show(["0"]);
  assert.match(get("map-list").innerHTML, /Selected pin/);
  assert.match(get("map-list").innerHTML, /directions\/-\/0/);
  assert.match(get("map-list").innerHTML, /Other pins nearby/);
  await map.show(["outing", "foshan"]);
  map.action("tour-step", actionEl({ step: "1" }, "view-map"));
  assert.match(get("map-list").innerHTML, /Stop 2 of 3/);
  assert.match(get("map-list").innerHTML, /directions\/103\/104/);
});

test("OSM fallback displays tile failures without removing place pins and recovers status on a later load", async (t) => {
  globals(t, { window: { WebGLRenderingContext: null } });
  const handlers = {},
    status = [];
  const layer = {
    on(event, fn) {
      handlers[event] = fn;
    },
    addTo() {
      this.added = true;
    },
  };
  const L = {
    tileLayer(template, options) {
      assert.ok(template.startsWith("https://tile.openstreetmap.org/"));
      assert.match(options.attribution, /OpenStreetMap/);
      return layer;
    },
  };
  await addStreetBase(L, {}, (s) => status.push(s));
  assert.equal(layer.added, true);
  handlers.loading();
  handlers.tileerror();
  handlers.load();
  assert.match(
    status.at(-1),
    /Street map unavailable.*pins and the place list still work/,
  );
  handlers.loading();
  handlers.tileload();
  handlers.load();
  assert.match(status.at(-1), /standard street tiles/);
});

test("map draws ordered day pins as a schematic, never substitutes one for an unavailable or stale road route", async (t) => {
  const { api, get, plan } = fixture(t);
  document.head.append = (el) => queueMicrotask(() => el.onload());
  const traces = [],
    requests = [],
    layers = () => ({
      addTo() {
        return this;
      },
      clearLayers() {},
      on() {},
      getElement() {
        return null;
      },
    });
  window.L = {
    control: { zoom: layers, scale: layers },
    tileLayer: layers,
    marker: layers,
    layerGroup: layers,
    divIcon: (options) => options,
    polyline(pts, options) {
      traces.push({ pts, options });
      return layers();
    },
    map: () => ({
      ...layers(),
      setView() {
        return this;
      },
      fitBounds() {},
      invalidateSize() {},
      project: ([x, y]) => ({ x, y }),
    }),
  };
  const map = createMapView(
    api,
    () => new Promise((done) => requests.push(done)),
  );
  const a = ui.getPlace(0),
    b = ui.getPlace(6),
    date = days[0].date;
  plan[date] = [
    { id: "first", place: a.id },
    { id: "gap" },
    { id: "third", place: b.id },
  ];
  const delayed = map.show(["leg", "0", "6", "driving"]);
  await nextTurn();
  assert.equal(traces.length, 0);
  await map.show(["day", date]);
  assert.deepEqual(traces[0].pts, [
    [a.lat, a.lon],
    [b.lat, b.lon],
  ]);
  assert.ok(traces[0].options.dashArray);
  const service = {
    coords: [
      [a.lon, a.lat],
      [113.3, 23.11],
      [b.lon, b.lat],
    ],
    distance: 2300,
    duration: 720,
  };
  requests.shift()(service);
  await delayed;
  assert.equal(traces.length, 1);
  const unavailable = map.show(["leg", "0", "6", "walking"]);
  requests.shift()(null);
  await unavailable;
  assert.equal(traces.length, 1);
  assert.match(get("map-overlay").innerHTML, /No road route found/);
  const routed = map.show(["leg", "0", "6", "driving"]);
  requests.shift()(service);
  await routed;
  assert.deepEqual(
    traces[1].pts,
    service.coords.map(([lon, lat]) => [lat, lon]),
  );
  assert.equal(traces[1].options.dashArray, null);
  assert.match(
    get("map-route-summary").textContent,
    /Road route · 2.3 km · ~12 min/,
  );
});
