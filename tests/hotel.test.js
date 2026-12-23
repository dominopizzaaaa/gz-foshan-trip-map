import { BASE, BAIYUN_T2 } from "../data/stay.js";
import { refreshTripDetails } from "../data/journey.js";
import { hotelBookends, nearHotelView } from "../src/stay.js";
import test from "node:test";
import assert from "node:assert/strict";
import { DAYS } from "../data/journey.js";
import { copyHotelAddress, hotelCard } from "../src/hotel.js";
import { createKit } from "../src/kit.js";
import { pocketGuide } from "../src/pocket.js";

const chinese = "广州市海珠区叠景路164号合生广场南区C栋";
const name = "广州海珠盛捷服务中心公寓";
const english =
  "Somerset Haizhu Centre Guangzhou, Block C, South Tower, Hopson Plaza, 164 Diejing Road, Haizhu District, Guangzhou";
const plan = Object.fromEntries(DAYS.map((d) => [d.date, d.stops]));

function assertAddress(html) {
  for (const part of [
    chinese,
    name,
    english,
    "tel:+864006366878",
    "+86 4006 366 878",
    "Taobao / Pinduoduo",
    "your own or Mum’s mobile number",
  ]) {
    assert.ok(html.includes(part), part);
  }
}
function clipboardFixture() {
  const zh = { innerText: `${chinese}\n${name}`, isConnected: true };
  const en = { innerText: english, isConnected: true };
  const feedback = { textContent: "" };
  const elements = {
    "hotel-address-zh": zh,
    "hotel-address-en": en,
    "hotel-copy-status": feedback,
  };
  const selection = {
    ranges: [],
    removeAllRanges() {
      this.ranges = [];
    },
    addRange(range) {
      this.ranges.push(range);
    },
  };
  const doc = {
    getElementById: (id) => elements[id],
    getSelection: () => selection,
    createRange: () => ({
      selectNodeContents(node) {
        this.node = node;
      },
    }),
  };
  return { doc, selection, zh, en, feedback };
}

test("live card and offline pocket guide include the supplied bilingual delivery details", () => {
  const live = hotelCard(true);
  const pocket = pocketGuide(plan);
  for (const html of [live, pocket]) assertAddress(html);
  assert.equal((live.match(/data-action="copy-hotel"/g) || []).length, 2);
  assert.match(live, /data-lang="zh"/);
  assert.match(live, /data-lang="en"/);
  assert.doesNotMatch(
    pocket,
    /copy-hotel|id="hotel-address-|id="hotel-copy-status"|<script/,
  );
});

test("copying produces only the chosen address, on one line", async () => {
  const { doc, feedback } = clipboardFixture();
  const values = [];
  const nav = { clipboard: { writeText: async (text) => values.push(text) } };
  await copyHotelAddress("zh", doc, nav);
  assert.equal(feedback.textContent, "Chinese address copied.");
  await copyHotelAddress("en", doc, nav);
  assert.equal(feedback.textContent, "English address copied.");
  await copyHotelAddress("invalid", doc, nav);
  assert.deepEqual(values, [`${chinese} ${name}`, english]);
});

test("a blocked or missing clipboard selects the requested address for manual copying", async () => {
  for (const nav of [
    {},
    {
      clipboard: {
        writeText: async () => {
          throw new Error("Denied");
        },
      },
    },
  ]) {
    const { doc, feedback, selection, zh } = clipboardFixture();
    await copyHotelAddress("zh", doc, nav);
    assert.equal(selection.ranges[0].node, zh);
    assert.match(feedback.textContent, /device’s Copy action/);
  }
});

test("Trip Kit opens the live hotel card, retains flight notes and prints noninteractive details", (t) => {
  const printRoot = {};
  const doc = new EventTarget();
  doc.querySelector = (s) => (s === "#print-guide" ? printRoot : null);
  const win = new EventTarget();
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });
  globalThis.document = doc;
  globalThis.window = win;
  let opened;
  const kit = createKit({
    planner: { getPlan: () => plan },
    openDialog: (...args) => {
      opened = args;
    },
  });
  assert.equal(kit.action("trip-info"), true);
  assert.equal(opened[0], "trip-info");
  assertAddress(opened[2]);
  for (const detail of [
    "CZ8490",
    "CZ3039",
    "03:55",
    "07:55",
    "12:30",
    "16:45",
    "SIN · T1",
    "CAN · T2",
  ])
    assert.ok(opened[2].includes(detail), detail);
  assert.doesNotMatch(opened[2], /01:00/);
  assert.doesNotMatch(opened[2], /No hotel address/);
  win.dispatchEvent(new Event("beforeprint"));
  assertAddress(printRoot.innerHTML);
  assert.doesNotMatch(printRoot.innerHTML, /copy-hotel|id="hotel-address-/);
});

test("the day bookends follow Somerset, the correct terminal, and the personal stop order", () => {
  const [arrival, city, , gorge, , departure] = DAYS;
  const inbound = hotelBookends(arrival, arrival.stops);
  assert.match(
    inbound.start,
    new RegExp(`directions/${BAIYUN_T2.id}/${BASE.id}`),
  );
  assert.match(inbound.start, /Somerset · drop bags/);
  assert.match(inbound.end, /BingSheng Pin Wei · Dongxiao Road \/ Haiyin → Somerset/);
  assert.match(inbound.end, /directions\/34\/120/);
  assert.doesNotMatch(inbound.start, /directions\/120\/33/);
  assert.doesNotMatch(hotelBookends(gorge, gorge.stops).end, /directions\/112\/120/);
  const reverse = hotelBookends(city, [...city.stops].reverse());
  assert.match(reverse.start, new RegExp(`directions/${BASE.id}/42`));
  assert.match(reverse.end, new RegExp(`directions/7/${BASE.id}`));
  assert.match(hotelBookends(gorge, gorge.stops).start, /Hired van pickup/);
  const outbound = hotelBookends(departure, departure.stops);
  assert.match(
    outbound.start,
    new RegExp(`directions/${BASE.id}/${BAIYUN_T2.id}`),
  );
  assert.doesNotMatch(outbound.start, /45–75|Canton Tower/);
  assert.equal(outbound.end, "");
});

test("hotel hub filters the group list and uses local search for unverified massage branches", () => {
  assert.match(nearHotelView(), /Ze 8/);
  assert.match(nearHotelView(), /#near-hotel\/food" aria-current/);
  const massage = nearHotelView("massage");
  assert.match(massage, /Osotto Nanmei/);
  assert.match(massage, /Branch location to confirm/);
  assert.match(massage, /Search nearby massage in Amap/);
  assert.doesNotMatch(massage, /Ze 8| km straight-line/);
});

test("older saved plans get corrected ticket facts without undoing edits or moving stops", () => {
  const day = DAYS[0].date;
  const stale = {
    id: "landing",
    name: "Land in Guangzhou & drop bags",
    time: "01:00",
    personalNote: "Ask family",
    done: true,
  };
  const edited = { ...stale, time: "06:00" };
  const unrelated = { ...stale, name: "Meet at the airport" };
  const plan = { [day]: [stale, edited, unrelated], "2027-01-01": [] };
  const result = refreshTripDetails(plan);
  assert.equal(result[day][0].time, "07:55");
  assert.equal(result[day][0].personalNote, "Ask family");
  assert.equal(result[day][0].done, true);
  assert.equal(result[day][1].time, "06:00");
  assert.equal(result[day][2], unrelated);
  assert.equal(plan[day][0].time, "01:00");
  assert.deepEqual(result["2027-01-01"], []);
});
