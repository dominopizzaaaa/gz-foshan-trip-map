# Release checks · Winter field guide

## Local acceptance

- Ran `npm test`: validated reference dates, all 112 legacy place IDs and outing links, original appointments, place matching, responsive image files and credits. Compared the new catalogue against the published records after JSON serialization.
- Exercised the actual interface in a disposable browser profile with `tests/browser-smoke.js`: 25 assertions covering day expansion, custom activity, clash detection, time/duration, completion, reordering, cross-day moves, replace/remove/undo/redo, search in Chinese, empty results, sorting, saves, place details, adding to a chosen day, updated map list, home cards and packing.
- Dragged stops within a day and onto a different day. Confirmed that changing the personal itinerary did not alter the six-day master, and that the original could be restored.
- Tested a shared copy with Chinese text and personal notes: omission by default, recipient preview, cancel, confirm, undo, redo and persistence after reload. Downloaded and re-imported a JSON file. Checked offline HTML export and six sections for print. Simultaneous edits in separate tabs produced a conflict warning rather than silently overwriting the first save.
- Opened the real map, filtered Foshan by category, selected a pin, opened a suggested outing and checked numbered stops on a day with an unpinned first stop. Requested a walking route using real endpoints. Simulated a routing outage: road estimates were not invented and external navigation links remained available.
- Loaded the actual Open-Meteo forecast for the trip and checked a simulated outage and retry UI. Live estimates and forecasts are necessarily point-in-time checks, not guarantees about the future.
- Checked responsive browser viewports at 320, 390, 768 and 1440 CSS pixels and enlarged text. Fixed the tablet masthead and rechecked it. Verified that all 28 default photo sources decoded. These are browser viewport tests, not physical-device or on-location navigation tests.

## Repeat without touching someone's trip

Serve the repository root with `npm start`, open a **fresh private tab** at `http://127.0.0.1:4173/`, and run:

```js
await (await import('./tests/browser-smoke.js')).testEditing({ disposable: true });
```

The routine intentionally edits the plan, favourites and packing list on that local origin. It refuses public origins. For the published site, check the Pages deployment commit, then load the home page, master itinerary, place search and day map in a fresh profile instead.
