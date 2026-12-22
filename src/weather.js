import { DAYS } from "../data/journey.js";
import { getPlace, esc, tripDay, ext } from "./common.js";
const cities = [
  ["Foshan", 102],
  ["Guangzhou", 0],
  ["Gulong Gorge", 108],
];
const cityOfDay = [0, 1, 1, 2, 1, 1];
// Both the itinerary strip and Trip Kit share one request. No device location is used.
export function createWeatherService(
  fetcher = (...args) => fetch(...args),
  timestamp = () => Date.now(),
) {
  let cached = null;
  return async function read(now, date, compact = false) {
    const delta = tripDay(now),
      i = date ? DAYS.findIndex((d) => d.date === date) : -1;
    if (date && i < 0) throw Error("Unknown trip date.");
    const scope = date ? `Forecast point: ${cities[cityOfDay[i]][0]}. ` : "";
    if (compact && (i < 0 || i < delta || i - delta > 15))
      return "Forecast unavailable";
    if (delta > 5)
      return (
        scope +
        "This journey has ended. No current forecast is shown for past travel dates."
      );
    if (delta < -15 || (date && i - delta > 15))
      return (
        scope +
        "The trip is outside the 16-day forecast window. Check back closer to departure."
      );
    if (date && i < delta)
      return scope + "This date has passed. No current forecast is shown.";
    if (
      !cached ||
      timestamp() - cached.at >= 30 * 60 * 1000 ||
      cached.day !== delta
    ) {
      const params = new URLSearchParams({
        latitude: cities.map((c) => getPlace(c[1]).lat).join(","),
        longitude: cities.map((c) => getPlace(c[1]).lon).join(","),
        timezone: "Asia/Shanghai",
        forecast_days: "16",
        daily:
          "temperature_2m_min,temperature_2m_max,precipitation_probability_max",
      });
      const entry = { day: delta, at: timestamp() };
      entry.result = (async () => {
        const resp = await fetcher(
          `https://api.open-meteo.com/v1/forecast?${params}`,
          { signal: AbortSignal.timeout(7500) },
        );
        if (!resp.ok) throw Error("Forecast service unavailable.");
        const data = await resp.json();
        if (!Array.isArray(data) || data.length !== cities.length)
          throw Error("Forecast data unavailable.");
        return data;
      })();
      cached = entry;
      entry.result.catch(() => {
        if (cached === entry) cached = null;
      });
    }
    const entry = cached,
      data = await entry.result;
    const rows = DAYS.map((d, n) => {
      if (date && i !== n) return "";
      const c = cityOfDay[n],
        v = data[c]?.daily,
        j = v?.time?.indexOf(d.date) ?? -1;
      const a = v?.temperature_2m_min?.[j],
        b = v?.temperature_2m_max?.[j],
        r = v?.precipitation_probability_max?.[j];
      const hasForecast = j >= 0 && Number.isFinite(a) && Number.isFinite(b);
      const rain =
        Number.isFinite(r) && r >= 0 && r <= 100
          ? ` · ${r}% ${compact ? "rain" : "rain probability"}`
          : "";
      const summary =
        n < delta
          ? "Past date"
          : !hasForecast
            ? "No forecast for this date yet"
            : `${Math.round(a)}–${Math.round(b)} °C${rain}`;
      if (compact) return hasForecast ? summary : "Forecast unavailable";
      return `<li><strong>${d.tab} · ${cities[c][0]}</strong><span>${summary}</span></li>`;
    }).join("");
    if (compact) return rows;
    return `<ul class="kit-list weather-list">${rows}</ul><p class="fine-print">Retrieved ${esc(new Date(entry.at).toLocaleString("en-GB", { timeZone: "Asia/Shanghai" }))} (China time) · <a href="https://open-meteo.com/"${ext}>Open-Meteo</a>${date ? " · Forecast for this point, not every stop." : ". Mountain conditions may differ from the forecast point."}</p>`;
  };
}
const shared = createWeatherService();
export const forecast = (now = Date.now(), date) => shared(now, date);
export const forecastSummary = (now, date) => shared(now, date, true);
