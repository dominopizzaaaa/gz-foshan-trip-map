# Lingnan Atlas · Guangzhou & Foshan

[Open the field guide](https://dominopizzaaaa.github.io/gz-foshan-trip-map/). Six days in Guangdong, **29 December 2026 – 3 January 2027**, with a Qingyuan day trip. A static, bilingual-friendly travel companion for the group; no login, build or API keys.

## Start with the trip

- **Overview:** six day previews, a Guangdong-local countdown, completion, saved places and quick access to travel essentials.
- **Itinerary:** expand a day or jump straight to it. Drag a Move handle to another stop or day heading; on touch or with a keyboard, use **Move** to select a day and position. Add your own activities, rename places for your plan, edit times/durations/notes, complete, replace or remove stops. Overlap warnings never change the schedule. Undo, redo and restore are available. Each stop has a category and an editable label. Each day header shows the forecast when available, even when collapsed. Expanded days show planned times and visit lengths, and travel comparisons for stops with map pins. Times you edit take priority. Transit coverage depends on available route evidence.
- **Explore:** all 112 original IDs and bilingual names, group favourites, name and proximity sorting, filters, saved places, nearby suggestions and day selection. Chinese driver cards use the original branch/entrance hints. All 114 catalogue cards and detail pages show real photographs. Captions distinguish branch-level evidence from a related dish, nearby street view, or another branch where needed. Group votes are historical opinions, not public ratings.
- **Map & directions:** clustered catalogue, city and type filters, day/outing views, step numbers matching the personal plan, clickable markers, searchable endpoints, swap and mode comparison. A dotted itinerary line is not a road route. Driver/walking/cycling estimates use road-network data, never claimed as live traffic. Transit is a navigation-app handoff with source notes where available, not a fabricated timetable.
- **Near hotel:** the trip uses Somerset Haizhu Centre as its sole base. The neighbourhood tab separates food and massage, links to Amap, and distinguishes catalogue pin distances from unconfirmed branches. Arrival and departure transfers use Baiyun T2; other days use the first and last stops of the personal itinerary.
- **Crew Passport:** [six photo-led missions](https://dominopizzaaaa.github.io/gz-foshan-trip-map/#passport) linked to the day plans, collectible stamps, field notes, and a rotating navigator, food scout and photo lead. Save a 1200 × 920 PNG postcard with the chapter’s destination image and earned stamps.
- **Trip kit:** editable packing list, [bilingual hotel delivery address](https://dominopizzaaaa.github.io/gz-foshan-trip-map/#hotel) with copy buttons and China contact number, flight notes, weather when available and source credits. Both the printable itinerary and the offline HTML pocket guide include the hotel card. Recipient phone numbers belong in the shop’s checkout, not in the guide. The **downloaded** pocket guide works without data; the interactive site is not an offline maps app.

## Crew Passport privacy

Open the Passport from the overview or Trip Kit, or open a day's **Field mission** from the itinerary. The Tans and Kohs are preloaded; no import is needed. In **Edit crew**, enter nicknames or load a local `.json` file with this format: `{"type":"lingnan-crew","version":1,"groups":[["Guest One"],["Guest Two"]]}`. The two lists allow up to twelve entries each. Saving or importing changes only this browser’s roster. Save both lists blank to hide the roster in this browser.

The default names are public. Roster edits, notes, stamps and role rotation stay in this browser (`trip.passport.v1`), not in itinerary exports, share links or on a server. Browser storage is not encrypted; avoid sensitive details on shared devices. Clearing site data removes progress and restores the default roster. The postcard contains only the public destination, photo credits and earned chapter stamps. Postcard artwork is [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); photos are credited separately.

## Master, personal edits and group sharing

The six-day master follows Don’s itinerary, with his visit times, point-to-point transport estimates, booking targets, budgets and rain backups. The six New Year’s Eve ideas are a reference; votes still belong on the original voting page. Unspecified venues remain unpinned. The earlier plan is retained for device-save migration. Existing favourites (`trip.saved`) and reading size (`trip.large`) retain their keys. The planner migrates valid customized dates from `trip.dayPlans.v1` without deleting it; unchanged days use the new master. Reset affects the personal copy only.

**Share trip → Create trip link** embeds a snapshot in the URL fragment; no itinerary upload or server-side account. Personal notes are excluded by default; activity names and descriptions are included. Anyone with the link or file can read it. **Recipients preview first** and explicitly choose whether to replace their own itinerary. The master never changes. JSON export/import is the fallback for a large plan or an app that truncates a link. PDF via the browser print dialog and script-free offline HTML cover read-only sharing. Separate browser tabs/devices are not collaborators; the planner detects a conflicting on-device save rather than silently overwriting it.

There is deliberately no pretend shared state or writable public database. Live collaborative editing would need authenticated group membership, per-trip access controls, versioned mutations and conflict handling; it should be a separate deployment with an owner for that service. None is required for this release.

## Run, test, publish

Use Node 22+ for the tests, Python 3 for a local static server:

```sh
npm test
npm start
# http://127.0.0.1:4173
```

No `npm install` is needed. Serve over HTTP(S), not `file://`, for the module-based application. For manual QA, use a **fresh private local browser session**. `tests/browser-smoke.js` exports an explicit opt-in routine exercising the real DOM; it refuses non-loopback origins and **modifies** the test profile. Do not run it against someone's personal plan.

GitHub Pages serves the repository root on `main` with `.nojekyll`. A normal push deploys the static files. Verify Pages' reported deployment commit and open the public URL after deployment; a successful push alone doesn't verify the site.

## Architecture and data provenance

| Directory        | Responsibility                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `data/`          | New reference journey; unchanged original place catalogue, outing/category metadata, earlier itinerary and transport-source archive |
| `planner/`       | Validated personal stop model, migration, bounded change history, editor and planner styles                                         |
| `atlas/`         | Browser map, road-route adapters, map/route models, failure handling and vendored Leaflet                                           |
| `src/`           | Routing/shell, reusable catalogue tools, discovery, photography, shared copies, offline pocket guide and trip kit                   |
| `styles/`        | Shared accessible controls and responsive field-guide design                                                                        |
| `assets/photos/` | Locally served destination photographs, media manifest and linked credits                                                           |
| `tests/`         | Model, integration, error-state and repeatable browser checks                                                                       |

The itinerary loads compact daily forecasts from Open-Meteo inside the forecast window. Trip Kit has source and retrieval details and shares the 30-minute in-memory cache. No device location is requested. Tile, route, forecast and external navigation services require connectivity and may be unavailable regionally. Use Amap to verify actual routes/branches. No live ratings, hours, reservations or flight statuses are implied. The Kohs’ supplied tickets are **CZ8490** (29 December, SIN T1 03:55 → CAN T2 07:55) and **CZ3039** (3 January, CAN T2 12:30 → SIN T1 16:45). Airport road estimates are dated OSRM snapshots, not traffic forecasts or check-in allowances.

The day planner's [bus and metro methodology and coverage](data/transit/README.md) documents the dated OpenStreetMap data, allowed routes and modeled waits. [Venue pin corrections](data/guide-places.js) for Shamian West Bridge, the Xihua Road bus stop, Shisanhang Plaza, Tao Tao Ju on Dishifu Road, Wanguo and Nan Yuan are used consistently across the guide without rewriting the original catalogue. Xiajiao Night Market remains in the plan and can be searched by name; no pin or travel estimate is offered until its entrance is confirmed. Walking and taxi snapshots can be refreshed with `node scripts/build-road-baselines.mjs`.

See [the original-site audit](AUDIT.md) for the baseline and design decisions, and [the release checks](QA.md) for browser coverage and instructions.

### Venue hours

The guide displays compact source-linked opening times where a branch-level source was available. Unverified hours are not guessed. Venue hours are ordinary listings, not live or holiday schedules. The Foshan Ancestral Temple performance windows are corroborated by TravelChinaGuide and China Highlights; no date-specific operator confirmation was available. Near-hotel image credits are in `assets/photos/CREDITS.md`.

### Selected meal branches

Dian Dou De uses the mapped [Qiandeng Lake UniCity branch in Foshan](https://www.openstreetmap.org/node/13033551022), on the way into Foshan from Haizhu. BingSheng uses its [Haiyin flagship](https://www.bingsheng.com/mapOffice_Detail_3/14.html) on the return to Somerset. The New Year’s Day lunch uses the [mapped Jin Jue Farmhouse near Gulong Gorge](https://www.openstreetmap.org/node/13097860000); the planned Haizhu dinner uses [Haidilao near Hopson Plaza](https://www.openstreetmap.org/node/9407191513) rather than a generic, unverified Fei Da Chu pin. Route fit determines the picks. The operator’s awards page also identifies the Haiyin flagship as a Michelin Guide selection; no unverified branch review scores are displayed. Existing personal changes are preserved.
