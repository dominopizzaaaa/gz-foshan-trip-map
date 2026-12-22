# Personal itinerary

The planner is a local, editable copy of the published trip. It uses browser ES modules, with no build step, server storage, account, or runtime dependencies. Include `planner/planner.css` alongside the host styles.

## Host interface

`createPlanner({ days, legacyDays, places, mount, navigate, openDialog, closeDialog, announce, photo, onChange, food, onward, enhance })` from `planner/editor.js` returns:

| Method                                  | Contract                                                                                                                                                                                                                                                                                 |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render(date?)`                         | Paint all day headers and expand the requested date. Without a known date, expand the last selected day (initially the first). Call this from the itinerary route.                                                                                                                       |
| `getPlan()`                             | Return a detached, JSON-serializable object: the six exact dates → ordered arrays of visit objects. Changing the returned copy does not change the plan.                                                                                                                                 |
| `addPlaceDialog(placeId, defaultDate?)` | Open a day chooser for a known guide place. A confirmed addition appends a new visit and navigates to that day. Returns `false` for an unknown place.                                                                                                                                    |
| `validatePlan(plain)`                   | Check a parsed JSON plan against the current trip schema without altering anything. It expects the date-keyed plan, not a share envelope.                                                                                                                                                |
| `replacePlan(plan, label)`              | Validate again, replace the entire plan as one undoable edit, repaint, then notify. Return `false` and announce an error for an invalid copy. An identical copy returns `true` without adding history. The host must preview the copy and obtain consent **before** calling this method. |
| `saveStatus()`                          | Return a human-readable device persistence status (including visit-only mode).                                                                                                                                                                                                           |

Pass the six published day objects and the original, unmodified v1 day objects from the archive. Keep published stop IDs stable. The guide place array uses numerical IDs (including **0**); pin coordinates are finite `lat`/`lon` values. Day objects may include `region` in addition to `date`, `tab`, `title`, `intro`, `pace`, `tags`, `photo`, and `stops`.

The host supplies the mount element and synchronous `openDialog(page, title, html)` / `closeDialog()` adapters. `openDialog` must insert the HTML in the same document as `mount` before returning. The host owns dialog labeling, native modal behavior, Escape and focus management. The editor delegates commands to the mount or its specific dialog content, not to the document. All planner commands use `data-plan-*`.

`navigate` takes a route **without** the leading `#`. Place, day-map, and directions links also work as normal hash anchors. `photo(day.photo)` returns a relative or HTTP(S) image URL, or an empty string. `onChange()` invalidates host views after mutations. `announce(message, true)` communicates results. `food(stop)` handles a catalogue-linked stop and explains when no recommendations exist. `onward(stop, next, timing, nextTiming, date)` renders the outgoing comparison from the current personal order. `enhance()` fills the expanded day's weather and comparison slots after paint. Imported strings are never interpreted as guidance or markup.

## Editing and data

- Drag the **Move** control onto another stop to insert before it, or onto any day header / the current day footer to append. **Move** also opens ordinary day and position selects; no dragging is needed on touch or with a keyboard.
- Each visit has its own globally unique `id`, independent of its `place`. Repeated visits to a place are valid. Moving or replacing a visit keeps its ID. A guide-place replacement retains time, duration and personal note, while resetting content and completion. Custom replacements let the user change or clear those retained details.
- A custom stop requires a nonblank name. A catalogue stop can omit `name` to use the catalogue name. `time` is local `HH:MM`, `duration` an integer number of minutes (1–1440); either can be absent. `note` is the description, `personalNote` a separate field. `done` is boolean. Optional `airport`, `food`, `foodArea` and archived `timeLabel` are supported. `timeLabel` is display text, **not** a scheduled time. Additional published metadata can only take known published values. Do not interpret any stop string as markup.
- Restore-day and restore-all require confirmation. Restoring one day does **not** remove a stop previously moved to another day: if needed, the restored copy receives a distinct ID. Restore-all recreates the published IDs and fields exactly. The master data is never mutated.
- Published trip times are never changed by a suggestion and no stops automatically reorder. `timing.js` previews editorial starts and duration allowances; acceptance fills missing fields once, and supports undo/redo. An optional `type` is validated against the activity taxonomy. Conflicts compare scheduled and proposed times and durations on each day, identify out-of-order times, and flag visits extending past midnight. Missing durations are treated as point-in-time commitments. Times do not include travel/buffer time; overnight warning does not attempt multi-day scheduling. No pin is invented for a custom activity or unlocated branch.

## Persistence and migration

The current storage key is `trip.dayPlans.v2`: `{version: 2, plan, past, future}`. Undo/redo snapshots carry a label and timestamp. A new edit discards redo. Limits: 50 stops/day; name 180 characters; description and personal note 2,400 each; plan 280,000 serialized UTF-16 code units; up to 16 combined history entries, shortened as necessary to keep the saved envelope under 1,200,000 code units. Undo/redo survives a reload if storage succeeds. Older history is not a permanent backup. Personal notes are plain device-local data, not encrypted or synchronized.

On first use, `trip.dayPlans.v1` is **read only**. Each stored day is compared with its actual **old** IDs and order:

1. Absent / unchanged days receive the new master.
2. Valid customized days keep the old stop data in their saved order, including removed stops, `p:ID` additions, and explicitly empty days. A v1 generic `p:ID` visit gets a date-specific ID, so the same place can appear on two days. Free-form timing is preserved as a label; old suggestions past a changed prefix are labeled rather than assumed to be clock appointments.
3. A malformed day falls back independently to the new master, with a visible notice. The original key is never changed. A customized migration is persisted to v2 when possible.

The editor still works in memory if access is denied or quota is exceeded. An unreadable v2 save is **not** silently replaced; an explicit full-master restore can start a new save. Valid plans with unreadable history retain the plan, reporting the lost history. The storage writer checks for an intervening write before saving, rather than knowingly overwriting a different tab’s work. This is not distributed locking or a merge system. Export unsaved work before closing or reloading the tab; browser storage can be cleared.

## Tests

From the repository root, run `node --test tests/planner*.test.js`. Tests cover the real master / legacy catalogues, migration, stable IDs, field edits, moves, capacity, corruption, history bounds, cross-tab conflicts, reset, imports, rendering/escaping and delegated UI contracts. These Node tests do not simulate browser focus, actual drag hardware, or layout.
