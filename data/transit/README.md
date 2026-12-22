# Where the bus and metro estimates come from

These are **daytime planning ranges**, not departures, operator journey times, live traffic, or a guarantee that a service will run on the travel date. Always confirm the stop, direction, operating hours and last service in a current local planner. Heavy traffic, disruption, security queues, or the holiday crowd can take a journey outside the range. Attraction admission, indoor sightseeing, restaurant queues and waiting for other travellers are not included.

**Route and access data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).** The OSM-derived database in this directory (`anchors.json` and `options.js`) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Source: [Geofabrik Guangdong](https://download.geofabrik.de/asia/china/guangdong.html), [dated regional PBF](https://download.geofabrik.de/asia/china/guangdong/guangdong-261221.osm.pbf), OSM replication timestamp **2026-12-21 21:22:51 UTC**, SHA-256 `7d0c4925e198e8f4190f475f230063c8e6a7d3be08527be80bed9b8958dcaad2`. Geofabrik may retire a dated URL as newer extracts become available. The full imported dataset is not required to run the website.

## What qualifies for an estimate?

1. **Named endpoints.** `anchors.json` records the source feature for each supported original catalogue ID. `n123` means `https://www.openstreetmap.org/node/123`, `w123` means `https://www.openstreetmap.org/way/123`. A large site's street connector starts at the bounding-box centre of its mapped feature. Where a selected meeting point matters (such as Shisanhang rather than Baima, or a specific point on Xihua Road), the description names it. We do not use the catalogue's generic pins as if they were the doors of particular venues. For example [Wanguo Outlets](https://www.openstreetmap.org/way/361833719) and [Nan Yuan](https://www.openstreetmap.org/node/4110728489) are verified separately.
2. **Walkable access.** Search the local mapped foot/street graph, including paths, steps, crossings and connected bridges, not an unrestricted radius to a station across a river. Use bounded nearest-node connectors (≤100 m at a venue, ≤55 m at a stop/entrance). Bus platform walks must be ≤550 m and rail entrance walks ≤900 m. Rail must have a mapped **entrance** belonging to the train's stop area. Graph walks are approximate; connectors, indoor routes and crossings are not surveyed or step-free directions.
3. **A directed service.** Look for a regular numbered bus with an ordered sequence of mapped stops/platforms, or a Guangzhou/Foshan metro or APM relation. Ride only downstream and honour entry-/exit-only roles. Do not infer reverse service. Geometry-only relations, night/special buses and long-distance trains are outside coverage. Foshan [bus 140's older relation](https://www.openstreetmap.org/relation/14632086) has been individually checked: only the sequence from the named origin through the named kiln terminus is usable; an extra node after that terminus is *not* an onward service.
4. **Bounded search.** Direct buses only. Metro can be direct or have **one change** inside an explicit mapped stop-area/group (≤420 m between platform positions). Do not join services merely because names match or lines cross. Broken/gapped routes cannot jump across unknown stops; no loop closure is assumed. Nearby venues (<650 m apart), large detours and walking-dominated options can be omitted. Among supported options, choose the lowest modelled range midpoint, not a claimed fastest journey. This intentionally leaves gaps, including unresolved branch, trailhead, airport and market entrances. **No estimate does not mean no service.**

## How the ranges are calculated

Published values are **model assumptions**, not measured travel times or frequencies. Add the following components and round the lower bound down and the upper bound up to five minutes. No transit time is inferred by dividing the straight-line distance between two attractions by a speed.

| Component | Daytime allowance |
| --- | --- |
| Walk at origin and destination | Computed street distance including short connectors; 4.8–3.3 km/h |
| Initial wait | Bus: 3–18 minutes; metro: 6–18 minutes **including** initial wait, station entry/security and exit circulation |
| Riding | Sum the distances between **each successive call on the selected service**, not just the boarding/alighting points. Bus: ×1.12–1.45 alignment allowance at 25–16 km/h, plus 0.30–0.60 min per stop interval. Metro: ×1.05–1.20 at 56–37 km/h, plus 0.30–0.55 min per stop interval. Curves, dwell and vehicle movement are modelled, not measured from a timetable. |
| One rail change, if used | Additional 5–15 minutes for transfer walking and the second wait |

The traveller receives only a sparse static lookup, interned labels and OSM relation IDs. Roads, regional geometry, Python dependencies and graph searches are **not** transferred to the phone. The app returns `{bus: null, train: null}` when there is insufficient evidence. `sourceUrl` points to the first directed route; all segment relation IDs (including second rides) are in `LINES` in the public lookup.

## Rebuild / audit (maintainer only)

```sh
python3 -m venv /tmp/transit-build
/tmp/transit-build/bin/pip install osmium==4.4.0
# Download the cited Guangdong PBF outside the repository, then:
/tmp/transit-build/bin/python scripts/build-transit.py /path/to/guangdong-261221.osm.pbf
node --test tests/transit.test.js
```

Requires Python 3.9+ and PyOsmium. To refresh, review the matched venues, entrances, relation IDs, route directions and any renamed/relocated stops against the new snapshot. Update date/hash/expectations together. Normal app use, tests and deployment need no keys, network request, package install or build step for transit.
