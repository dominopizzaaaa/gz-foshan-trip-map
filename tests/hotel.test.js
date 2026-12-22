import test from "node:test";
import assert from "node:assert/strict";
import { DAYS } from "../data/journey.js";
import { copyHotelAddress, hotelCard } from "../src/hotel.js";
import { createKit } from "../src/kit.js";
import { onward } from "../src/onward.js";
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
  assert.match(opened[2], /CZ3039/);
  assert.doesNotMatch(opened[2], /No hotel address/);
  win.dispatchEvent(new Event("beforeprint"));
  assertAddress(printRoot.innerHTML);
  assert.doesNotMatch(printRoot.innerHTML, /copy-hotel|id="hotel-address-/);
});

test("airport transfer does not present the old Canton Tower estimate as a Somerset route", () => {
  const day = DAYS.at(-1);
  const [from, to] = ["kohs", "flight-home"].map((id) =>
    day.stops.find((s) => s.id === id),
  );
  const leg = onward(from, to, {}, {}, day.date);
  assert.match(leg, /<dd>Check from hotel<\/dd>/);
  assert.match(leg, /href="#hotel"/);
  assert.match(leg, /from the Canton Tower area, not from Somerset/);
});
