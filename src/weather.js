import { DAYS } from "../data/journey.js";
import { getPlace, esc, tripDay, ext } from "./common.js";
// One opt-in request for three locations, never requesting device location.
const cities = [
    ["Foshan", 102],
    ["Guangzhou", 0],
    ["Gulong Gorge", 108],
  ],
  cityOfDay = [0, 1, 1, 2, 1, 1];
export async function forecast(now = Date.now()) {
  const delta = tripDay(now);
  if (delta < -15)
    return "The trip is outside the 16-day forecast window. Check back closer to departure.";
  if (delta > 5)
    return "This journey has ended. No current forecast is shown for past travel dates.";
  const params = new URLSearchParams({
    latitude: cities.map((c) => getPlace(c[1]).lat).join(","),
    longitude: cities.map((c) => getPlace(c[1]).lon).join(","),
    timezone: "Asia/Shanghai",
    forecast_days: "16",
    daily:
      "temperature_2m_min,temperature_2m_max,precipitation_probability_max",
  });
  const resp = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: AbortSignal.timeout(7500),
  });
  if (!resp.ok) throw Error("Forecast service unavailable.");
  const data = await resp.json();
  if (!Array.isArray(data) || data.length !== cities.length)
    throw Error("Forecast data unavailable.");
  const rows = DAYS.map((d, i) => {
    const c = cityOfDay[i],
      v = data[c].daily,
      j = v?.time?.indexOf(d.date) ?? -1,
      a = v?.temperature_2m_min?.[j],
      b = v?.temperature_2m_max?.[j],
      r = v?.precipitation_probability_max?.[j];
    return `<li><strong>${d.tab} · ${cities[c][0]}</strong><span>${j < 0 || !Number.isFinite(a) || !Number.isFinite(b) ? "No forecast for this date yet" : `${Math.round(a)}–${Math.round(b)} °C${Number.isFinite(r) ? ` · ${r}% rain probability` : ""}`}</span></li>`;
  }).join("");
  return `<ul class="kit-list weather-list">${rows}</ul><p class="fine-print">Retrieved ${esc(new Date().toLocaleString("en-GB", { timeZone: "Asia/Shanghai" }))} (China time) · <a href="https://open-meteo.com/"${ext}>Open-Meteo</a>. Mountain conditions may differ from the forecast point.</p>`;
}
