import test from "node:test";
import assert from "node:assert/strict";
import { pocketGuide } from "../src/pocket.js";
import { DAYS } from "../data/journey.js";
test("offline pocket guide preserves all six personal days, safely displays names and omits private notes", () => {
  const p = Object.fromEntries(
    DAYS.map((d) => [d.date, structuredClone(d.stops)]),
  );
  p[DAYS[0].date][0] = {
    id: "custom",
    name: "Meet <friends>",
    note: "<script>no</script>",
    personalNote: "private marker",
  };
  const html = pocketGuide(p);
  assert.equal((html.match(/<article id=/g) || []).length, 6);
  assert.ok(html.includes("Meet &lt;friends&gt;"));
  assert.ok(html.includes("广州塔"));
  assert.ok(html.includes("Xiajiao Night Market entrance is unconfirmed"));
  assert.ok(!html.includes("private marker"));
  assert.doesNotMatch(html, /<script|<img|<link |@import|url\(/i);
});
