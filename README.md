# Lingnan Atlas · Guangzhou & Foshan

[Open the field guide](https://dominopizzaaaa.github.io/gz-foshan-trip-map/). Six days in Guangdong, **29 December 2026 – 3 January 2027**, with a Qingyuan day trip. A static, bilingual-friendly travel companion for the group; no login, build or API keys.

## Start with the trip

- **Overview:** six day previews, a Guangdong-local countdown, completion, saved places and quick access to travel essentials.
- **Itinerary:** expand a day or jump straight to it. Drag a Move handle to another stop or day heading; on touch or with a keyboard, use **Move** to select a day and position. Add your own activities, rename places for your plan, edit times/durations/notes, complete, replace or remove stops. Overlap warnings never change the schedule. Undo, redo and restore are available. Each stop has a category and an editable label. Each expanded day has its forecast point, suggested start times and visit lengths, and an onward comparison for walk, bus, metro/train and taxi. Suggestions are previews, not showtimes or bookings. Review and apply them in one undoable action; your existing times are kept. Transit coverage depends on available route evidence.
- **Explore:** all 112 original IDs and bilingual names, group favourites, name and proximity sorting, filters, saved places, nearby suggestions and day selection. Chinese driver cards use the original branch/entrance hints. Photos are attached only to identified locations; original category artwork covers the rest. Group votes are historical opinions, not public ratings.
- **Map & directions:** clustered catalogue, city and type filters, day/outing views, step numbers matching the personal plan, clickable markers, searchable endpoints, swap and mode comparison. A dotted itinerary line is not a road route. Driver/walking/cycling estimates use road-network data, never claimed as live traffic. Transit is a navigation-app handoff with source notes where available, not a fabricated timetable.
- **Trip kit:** editable packing list, [bilingual hotel delivery address](https://dominopizzaaaa.github.io/gz-foshan-trip-map/#hotel) with copy buttons and China contact number, flight notes, weather when available and source credits. Both the printable itinerary and the offline HTML pocket guide include the hotel card. Recipient phone numbers belong in the shop’s checkout, not in the guide. The **downloaded** pocket guide works without data; the interactive site is not an offline maps app.

## Master, personal edits and group sharing

The six-day master follows the supplied trip image. The earlier proposal is no longer displayed. Its internal reference data remains only for older-save migration and endpoint-matched transport notes. Existing favourites (`trip.saved`) and reading size (`trip.large`) retain their keys. The planner migrates valid customized dates from `trip.dayPlans.v1` without deleting it; unchanged days use the new master. Reset affects the personal copy only.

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

Opening an itinerary day loads Open-Meteo for the named forecast points only inside the forecast window, with retrieval time and a shared 30-minute in-memory cache. No device location is requested. Tile, route, forecast and external navigation services require connectivity and may be unavailable regionally. Use Amap to verify actual routes/branches. No live ratings, hours, reservations or flight statuses are implied. The supplied flight entry is **CZ3039 at 12:30**; travellers must verify their tickets and terminal.

The day planner's [bus and metro methodology and coverage](data/transit/README.md) documents the dated OpenStreetMap data, allowed routes and modeled waits. [Venue pin corrections](data/guide-places.js) for Shamian West Bridge, the Xihua Road bus stop, Shisanhang Plaza, Tao Tao Ju on Dishifu Road, Wanguo and Nan Yuan are used consistently across the guide without rewriting the original catalogue. Xiajiao Night Market remains in the plan and can be searched by name; no pin or travel estimate is offered until its entrance is confirmed. Walking and taxi snapshots can be refreshed with `node scripts/build-road-baselines.mjs`.

See [the original-site audit](AUDIT.md) for the baseline and design decisions, and [the release checks](QA.md) for browser coverage and instructions.
