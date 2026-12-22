import test from "node:test";
import assert from "node:assert/strict";
import { forecast } from "../src/weather.js";
import { DAYS } from "../data/journey.js";
test("does not request forecasts before the window or after the trip", async (t) => {
  t.mock.method(globalThis, "fetch", () => {
    throw Error("unexpected network request");
  });
  assert.match(await forecast(Date.parse("2026-12-01")), /outside/);
  assert.match(await forecast(Date.parse("2027-01-07")), /ended/);
});
test("only reports temperatures and rain supplied for the right date and city", async (t) => {
  const dates = DAYS.map((d) => d.date);
  const data = [0, 1, 2].map((n) => ({
    daily: {
      time: dates,
      temperature_2m_min: dates.map(() => n),
      temperature_2m_max: dates.map(() => n + 3),
      precipitation_probability_max: [20, 0, null, 45, 13, 12],
    },
  }));
  data[0].daily.temperature_2m_min[0] = null;
  const f = t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => data,
  }));
  const html = await forecast(Date.parse("2026-12-22"));
  assert.equal(f.mock.callCount(), 1);
  assert.match(html, /No forecast for this date yet/);
  assert.match(html, /Fri 1 Jan · Gulong Gorge<\/strong><span>2–5 °C · 45%/);
  assert.match(html, /Wed 30 Dec · Guangzhou<\/strong><span>1–4 °C · 0%/);
  assert.doesNotMatch(html, /null%/);
  assert.match(html, /Retrieved/);
});
test("does not substitute invented numbers when service fails", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: false }));
  await assert.rejects(forecast(Date.parse("2026-12-22")), /unavailable/);
});
