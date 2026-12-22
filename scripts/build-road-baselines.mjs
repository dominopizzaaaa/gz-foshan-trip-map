// Run manually with Node 22+: no network in CI or in the traveller's day view.
// Default: fill missing profiles only. --refresh: re-check all eligible profiles.
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { fetchRoadRoute, modes, validPoint } from "../atlas/routing.js";
import { DAYS } from "../data/journey.js";
import { GUIDE_PLACES as PLACES } from "../data/guide-places.js";
import { roadBaseline, ROAD_BASELINE_SOURCES } from "../data/road-baselines.js";

const userAgent = "LingnanAtlas-baseline/1.0 (+https://github.com/dominopizzaaaa/gz-foshan-trip-map)";
const profiles = ["driving", "walking"];
const withheld = new Set([
  15, // No agreed mountain gate.
  76, // No verified branch for the catalogue-only Fei Da Chu entry.
  108, // Scenic-area pin, not the glass platform or trailhead.
  ...PLACES.filter(p => !validPoint(p)).map(p => p.id), // Never revive a withdrawn catalogue pin.
]);

const sourcedIds = new Set(PLACES.filter(p => p.pinSource).map(p => p.id));

export function publishedPairs(days = DAYS, places = PLACES) {
  const byId = new Map(places.map((p) => [p.id, p]));
  const pairs = new Map();
  for (const { stops } of days) {
    // Iterate before filtering: never bridge across a gap or between days.
    for (let i = 1; i < stops.length; i++) {
      const from = byId.get(stops[i - 1].place), to = byId.get(stops[i].place);
      if (!validPoint(from) || !validPoint(to) || withheld.has(from.id) || withheld.has(to.id)) continue;
      // Reject original catalogue pins wherever the guide has a sourced meeting point.
      if ([from, to].some(p => sourcedIds.has(p.id) && !p.pinSource)) continue;
      if (from.lon === to.lon && from.lat === to.lat) continue;
      pairs.set(`${from.lon},${from.lat};${to.lon},${to.lat}`, { from, to });
    }
  }
  return pairs;
}

async function main() {
  const { values: { refresh } } = parseArgs({ options: { refresh: { type: "boolean" } } });
  const output = new URL("../data/road-baselines.js", import.meta.url);
  const source = await readFile(output, "utf8");
  const markers = /(?<=  \/\/ BEGIN GENERATED: node scripts\/build-road-baselines\.mjs\n)[\s\S]*?(?=  \/\/ END GENERATED\n)/;
  if (!markers.test(source)) throw new Error("Generated dataset markers missing.");
  for (const mode of profiles) {
    if (modes[mode].profile !== ROAD_BASELINE_SOURCES[mode])
      throw new Error(`Profile changed for ${mode}; review provenance before refreshing.`);
  }

  const rows = [], unavailable = new Set();
  let requests = 0, failures = 0;
  for (const [key, { from, to }] of publishedPairs()) {
    const values = [];
    for (const mode of profiles) {
      let sample = roadBaseline(from, to, mode);
      if (!sample || refresh) {
        const host = new URL(modes[mode].profile).host;
        if (!unavailable.has(host)) {
          // One request at a time, with a gap after completion even across hosts.
          if (requests++) await pause(1150);
          let detail = "invalid or unsnapped route";
          const road = await fetchRoadRoute(from, to, mode, async (url, init) => {
            try {
              const r = await fetch(url, {
                ...init, headers: { Accept: "application/json", "User-Agent": userAgent },
              });
              if (!r.ok) detail = `HTTP ${r.status}`;
              if ([401, 403, 429].includes(r.status) || r.status >= 500) unavailable.add(host);
              return r;
            } catch (e) {
              unavailable.add(host);
              detail = e.cause?.code || e.message;
              throw e;
            }
          });
          if (road) {
            const { duration, distance } = road;
            sample = { duration, distance, asOf: new Date().toISOString().slice(0, 10) };
            console.log(`${from.id} → ${to.id} ${mode}: ${duration}s, ${distance}m`);
          } else {
            failures++;
            console.warn(`${from.id} → ${to.id} ${mode}: ${detail}; ${sample ? "kept dated snapshot" : "omitted"}.`);
          }
        }
      }
      values.push(sample && [sample.duration, sample.distance, sample.asOf]);
    }
    if (values.some(Boolean))
      rows.push(`  ${JSON.stringify(key)}: ${JSON.stringify(values)}, // ${from.id} → ${to.id}\n`);
  }
  const updated = source.replace(markers, rows.join(""));
  if (updated !== source) await writeFile(output, updated);
  console.log(`${rows.length} published pairs; ${requests} network requests. No geometry saved.`);
  if (failures) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
