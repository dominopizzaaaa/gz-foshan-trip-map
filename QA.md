# Release checks · Winter field guide

## Local acceptance

- Ran `npm test`: validated reference dates, all 112 legacy place IDs and outing links, original appointments, place matching, responsive image files and credits. Compared the new catalogue against the published records after JSON serialization.
- Exercised the actual interface in a disposable browser profile with `tests/browser-smoke.js`: 25 assertions covering day expansion, custom activity, clash detection, time/duration, completion, reordering, cross-day moves, replace/remove/undo/redo, search in Chinese, empty results, sorting, saves, place details, adding to a chosen day, updated map list, home cards and packing.
- Dragged stops within a day and onto a different day. Confirmed that changing the personal itinerary did not alter the six-day master, and that the original could be restored.
- Tested a shared copy with Chinese text and personal notes: omission by default, recipient preview, cancel, confirm, undo, redo and persistence after reload. Downloaded and re-imported a JSON file. Checked offline HTML export and six sections for print. Simultaneous edits in separate tabs produced a conflict warning rather than silently overwriting the first save.
- Opened the real map, filtered Foshan by category, selected a pin, opened a suggested outing and checked numbered stops on a day with an unpinned first stop. Requested a walking route using real endpoints. Simulated a routing outage: road estimates were not invented and external navigation links remained available.
- Loaded the actual Open-Meteo forecast for the trip and checked a simulated outage and retry UI. Live estimates and forecasts are necessarily point-in-time checks, not guarantees about the future.
- Checked responsive browser viewports at 320, 390, 768 and 1440 CSS pixels and enlarged text. Fixed the tablet masthead and rechecked it. Verified that all 28 default photo sources decoded. These are browser viewport tests, not physical-device or on-location navigation tests.

## Day-planner update

- Checked suggested timing for all 29 original stops, preservation of the five supplied times, single-stop fill, per-day review/apply/undo, custom category editing, export and the protected master.
- In the actual interface, switched between Foshan, Guangzhou and Gulong forecast points, reviewed the four onward modes, verified the Hike filter and removed menu entries, and checked that the timeline fits 320, 768 and 1440 px viewports.
- Compared corrected venue locations to their named OpenStreetMap records. Road samples are directional and coordinate-matched, not estimates copied from a different leg. Bus and metro coverage and modeling are documented under `data/transit/`. Unresolved stops, independent family departures and unavailable routes have explicit states.

## Crew Passport update

- Tested all six date-linked chapters, reversible stamps, the completion mark, saving notes and preserving drafts, rotating roles, valid and malformed crew imports, and escaping markup in local text. Checked that itinerary storage is unchanged and that stamps, notes and roster survive a reload.
- Checked headless Chrome at 320, 390, 568, 768, 820, 1001, 1121 and 1440 CSS pixels, with normal and enlarged text. All six locally served chapter photos decoded. Verified a real 1200 × 920 PNG download and an illustrated export after intentionally blocking a chapter photo. Checked the credit link, unavailable-storage message and absence of uncaught page errors.
- In a fresh disposable local session, run `await (await import('./tests/passport-browser.js')).testPassport({ disposable: true });`. Use the original smoke test below for the itinerary, discovery, map and packing flows.

## Complete photography update

- Decoded all 114 Explore images, all 114 corresponding place-detail images, all 29 original itinerary-stop images, and all 14 food and spa card images at 390 px and 1440 px. The test also covers the hotel, overview hero, day cards, and outings. The audit blocked external hosts and confirmed the photos load from the site itself.
- Verified intrinsic image ratios or contained frames, non-overlapping Explore cards, Wanguo’s direct link and visible source credits. Checked layouts at 320, 560, 768, 980, 1280 and 1440 px with enlarged text.
- To repeat the photo audit, use a fresh local browser session and run `await (await import('./tests/photo-browser.js')).testPhotography()`. It does not edit the saved trip.

## Repeat without touching someone's trip

Serve the repository root with `npm start`, open a **fresh private tab** at `http://127.0.0.1:4173/`, and run:

```js
await (await import('./tests/browser-smoke.js')).testEditing({ disposable: true });
```

The routine intentionally edits the plan, favourites and packing list on that local origin. It refuses public origins. For the published site, check the Pages deployment commit, then load the home page, master itinerary, place search and day map in a fresh profile instead.
