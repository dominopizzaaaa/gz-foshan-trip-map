import { $, esc, ext, icon, store, tripDay } from "./common.js";
import { PHOTOS, photoTag } from "./media.js";
import { download } from "./handoff.js";
import { createPostcard } from "./postcard.js";
import {
  CHAPTERS,
  PASSPORT_KEY,
  NOTE_LIMIT,
  GROUP_LIMIT,
  NAME_LIMIT,
  chapterFor,
  cleanGroups,
  crewLineup,
  normalizePassport,
  readRoster,
  toggleStamp,
  writeNote,
} from "./passport-model.js";

const number = (n) => String(n + 1).padStart(2, "0");
const crewLabels = ["The Tans", "The Kohs"];
const defaultCrew = [
  ["Adeline Koh", "Tan Chih Mien", "Jayden Tan", "Kayla Tan"],
  ["Sharon Goh", "Alvin Koh", "Dominic Koh", "Donovan Koh", "Natalie Koh"],
];
const storageFallback =
  "Storage is unavailable. Changes last for this visit only.";
const action = (cmd, label, style = "secondary", attrs = "") =>
  `<button class="button ${style}" type="button" data-passport="${cmd}" ${attrs}>${label}</button>`;

function seal(chapter, stamped) {
  return `<span class="passport-seal${stamped ? " is-inked" : ""}" aria-hidden="true">${icon(stamped ? "check" : chapter.symbol)}<b>${number(chapter.index)}</b></span>`;
}

function stampBook(state, chapter) {
  return `<div class="passport-stamps" role="group" aria-label="Journey chapters">${CHAPTERS.map(
    (item) => {
      const stamped = state.stamped.includes(item.date);
      return `<button type="button" class="passport-tile" data-passport="chapter" data-date="${item.date}" aria-pressed="${chapter === item}" aria-label="Day ${item.index + 1}: ${item.name}${stamped ? ", stamped" : ""}">${seal(item, stamped)}<span>${item.name}</span></button>`;
    },
  ).join("")}</div>`;
}

function chapterScene(state, chapter, draft, exporting) {
  const photo = PHOTOS[chapter.photo];
  const stamped = state.stamped.includes(chapter.date);
  const next = CHAPTERS[chapter.index + 1];
  return `<div class="passport-spread">
    <section class="passport-scene" aria-labelledby="passport-chapter-title">
      ${photoTag(photo, { sizes: "(max-width: 900px) 96vw, 720px" })}
      <div class="passport-scene-copy"><p class="eyebrow">Chapter ${number(chapter.index)} / 06 · ${chapter.tab}</p>
        <span lang="zh-Hans" class="passport-hanzi">${chapter.zh}</span><h2 id="passport-chapter-title">${chapter.name}</h2>
        ${photo ? `<a class="passport-credit" href="${esc(photo.source)}"${ext}>${esc(photo.caption)} · Photo credit ↗</a>` : ""}
      </div>
    </section>
    <section class="passport-mission" aria-labelledby="passport-mission-title">
      <div class="passport-mission-head"><p class="eyebrow">Field mission ${number(chapter.index)}</p>${seal(chapter, stamped)}</div>
      <h3 id="passport-mission-title">${chapter.mission}<span class="period">.</span></h3><p>${chapter.prompt}</p>
      <div class="actions passport-mission-links"><a class="text-link" href="#itinerary/${chapter.date}">Open day plan ${icon("arrow")}</a>${chapter.place !== undefined ? `<a class="text-link" href="#place/${chapter.place}">Featured place ${icon("pin")}</a>` : ""}</div>
      <form class="passport-memory" data-passport-form="memory"><label for="passport-note">Field note</label><textarea class="text-input" id="passport-note" name="note" rows="2" maxlength="${NOTE_LIMIT}" placeholder="One thing worth remembering…">${esc(draft ?? state.notes[chapter.date] ?? "")}</textarea><button class="button quiet" type="submit">Save note</button></form>
      <div class="actions passport-mission-actions">${action("stamp", `${icon("check")} ${stamped ? "Stamped" : "Stamp this chapter"}`, stamped ? "secondary" : "primary", `aria-pressed="${stamped}" aria-label="${stamped ? "Remove stamp" : "Add stamp"} for ${chapter.name}"`)}
      ${action("postcard", `${icon("download")} <span>${exporting ? "Preparing PNG…" : "Save postcard"}</span>`, "secondary", `aria-disabled="${exporting}"`)}</div>
      ${next ? `<button class="button quiet passport-next" data-passport="chapter" data-date="${next.date}" type="button">Next · ${next.name} ${icon("arrow")}</button>` : ""}
    </section>
  </div>`;
}

function crewBoard(state, chapter, draft, status) {
  const lineup = crewLineup(state, chapter.index);
  const editing = draft !== null;
  return `<section class="passport-crew" aria-labelledby="passport-crew-title">
    <div class="passport-crew-summary"><p class="eyebrow">Two families · one expedition</p><h2 id="passport-crew-title" tabindex="-1">The crew room<span class="period">.</span></h2>
      <p>Deal three roles to share the navigating, ordering and photo-taking.</p>
      <div class="actions">${action("roster", `${icon("edit")} ${editing ? "Close crew editor" : lineup.length ? "Edit crew" : "Add your crew"}`, "secondary", `aria-expanded="${editing}" aria-controls="passport-roster"`)}${action("rotate", `${icon("spark")} Rotate roles`, "secondary", lineup.length < 2 ? "disabled" : "")}</div>
      ${!editing ? state.groups.map((group, i) => group.length ? `<p class="fine-print"><strong>${crewLabels[i]}:</strong> ${group.map(esc).join(" · ")}</p>` : "").join("") : ""}
      <p class="fine-print">The default roster is public. Your edits and notes stay in this browser. Postcards omit the roster and notes.${status ? ` ${esc(status)}` : ""}</p>
    </div>
    <div class="passport-roles">${
      lineup.length
        ? lineup
            .map(
              ({ name, group, role, icon: symbol }) =>
                `<div class="passport-role" data-family="${group}"><span aria-hidden="true">${icon(symbol)}</span><div><small>${role} · ${crewLabels[group]}</small><strong>${esc(name)}</strong></div></div>`,
            )
            .join("")
        : `<div class="passport-role"><span aria-hidden="true">${icon("compass")}</span><div><small>Navigator · Food scout · Photo lead</small><strong>Ready when you are</strong></div></div>`
    }</div>
    <div id="passport-roster" class="passport-roster"${editing ? "" : " hidden"}>
      ${editing ? `<form data-passport-form="roster"><p class="fine-print">One nickname per line, up to ${GROUP_LIMIT} per family. Use nicknames only.</p><div class="passport-roster-fields">${draft.map((value, i) => `<label>${crewLabels[i]}<textarea class="text-input" data-crew-group="${i}" name="family${i}" rows="5" maxlength="${(NAME_LIMIT + 1) * GROUP_LIMIT}" spellcheck="false">${esc(value)}</textarea></label>`).join("")}</div><button class="button primary" type="submit">Save crew on this device</button></form><label class="passport-import">Or load a private crew file <input class="text-input" type="file" data-passport-file accept=".json,application/json"></label>` : ""}
    </div>
  </section>`;
}

export function createPassport({
  mount,
  announce,
  onChapterChange = () => {},
  storage = store,
  exportCard = createPostcard,
  saveFile = download,
}) {
  const saved = storage.get(PASSPORT_KEY, null);
  let state = normalizePassport(saved);
  // Backfill older passports that saved progress but never set up a crew.
  if (!state.groups.some((group) => group.length) && saved?.rosterInitialized !== true)
    state.groups = cleanGroups(defaultCrew);
  let chapter,
    exporting = false,
    writeFailed = false,
    draftCrew = null,
    revision = 0;
  const drafts = new Map();
  function render(focus) {
    const completed = state.stamped.length;
    mount.innerHTML = `<div class="passport-ledger"><div class="passport-ledger-head"><div><p class="eyebrow">Guangdong · 29 Dec — 03 Jan</p><p><strong>${completed} of ${CHAPTERS.length}</strong> chapters stamped</p></div><progress aria-label="Chapters stamped" max="${CHAPTERS.length}" value="${completed}"></progress>${completed === CHAPTERS.length ? '<span class="passport-complete">Expedition complete</span>' : ""}</div>${stampBook(state, chapter)}</div>${chapterScene(state, chapter, drafts.get(chapter.date), exporting)}${crewBoard(state, chapter, draftCrew, writeFailed ? storageFallback : "")}`;
    if (focus) $(focus, mount)?.focus({ preventScroll: true });
  }
  function save(next, message, focus) {
    state = next;
    writeFailed = !storage.set(PASSPORT_KEY, { ...state, rosterInitialized: true });
    render(focus);
    announce(writeFailed ? `${message} ${storageFallback}` : message, true);
  }
  function setExporting(value) {
    exporting = value;
    const control = $('[data-passport="postcard"]', mount);
    if (control) {
      control.setAttribute("aria-disabled", String(value));
      $("span", control).textContent = value
        ? "Preparing PNG…"
        : "Save postcard";
    }
  }
  mount.addEventListener(
    "error",
    ({ target }) => {
      if (target.matches(".passport-scene img")) {
        target.hidden = true;
        const credit = $(".passport-credit", mount);
        if (credit) credit.hidden = true;
      }
    },
    true,
  );
  mount.addEventListener("click", async (event) => {
    const cmd = event.target.closest("[data-passport]");
    if (!cmd || cmd.disabled || !chapter) return;
    const target = `[data-passport="${cmd.dataset.passport}"]`;
    switch (cmd.dataset.passport) {
      case "chapter": {
        const selected = CHAPTERS.find(({ date }) => date === cmd.dataset.date);
        if (!selected) return;
        chapter = selected;
        onChapterChange(chapter.date);
        const fromNext = cmd.classList.contains("passport-next");
        render(`.passport-tile[data-date="${chapter.date}"]`);
        if (fromNext)
          $(".passport-ledger", mount).scrollIntoView({ block: "nearest" });
        announce(`${chapter.name}. ${chapter.mission}.`);
        break;
      }
      case "stamp": {
        const next = toggleStamp(state, chapter.date);
        const earned = next.stamped.includes(chapter.date);
        const complete = next.stamped.length === CHAPTERS.length;
        save(
          next,
          earned
            ? `${chapter.name} stamped.${complete ? " Expedition complete!" : ""}`
            : "Stamp removed.",
          target,
        );
        if (earned)
          $('.passport-tile[aria-pressed="true"]', mount)?.classList.add(
            "is-fresh",
          );
        break;
      }
      case "roster":
        revision++;
        draftCrew = draftCrew
          ? null
          : state.groups.map((group) => group.join("\n"));
        render(draftCrew ? '[data-crew-group="0"]' : target);
        if (draftCrew)
          $("#passport-roster", mount).scrollIntoView({ block: "nearest" });
        break;
      case "rotate":
        save(
          { ...state, round: (state.round + 1) % 1e6 },
          "Crew roles rotated.",
          target,
        );
        break;
      case "postcard": {
        if (exporting) return;
        const { date, photo, index } = chapter;
        const stamps = [...state.stamped];
        setExporting(true);
        try {
          const blob = await exportCard(date, stamps, PHOTOS[photo]);
          saveFile(`lingnan-postcard-${number(index)}.png`, blob, "image/png");
          announce("Postcard ready. No crew names or notes included.", true);
        } catch {
          announce(
            "Couldn’t make a postcard in this browser. Try again.",
            true,
          );
        } finally {
          setExporting(false);
        }
        break;
      }
    }
  });
  mount.addEventListener("input", ({ target }) => {
    if (target.id === "passport-note") drafts.set(chapter.date, target.value);
    if (draftCrew && target.matches("[data-crew-group]"))
      draftCrew[Number(target.dataset.crewGroup)] = target.value;
  });
  mount.addEventListener("submit", (event) => {
    const type = event.target.dataset.passportForm;
    if (!type) return;
    event.preventDefault();
    const form = new FormData(event.target);
    if (type === "memory") {
      drafts.delete(chapter.date);
      save(
        writeNote(state, chapter.date, form.get("note")),
        "Field note saved.",
        "#passport-note",
      );
    } else if (type === "roster") {
      revision++;
      const groups = cleanGroups(
        crewLabels.map((_, i) =>
          String(form.get(`family${i}`) ?? "").split(/\r?\n/),
        ),
      );
      draftCrew = null;
      save(
        { ...state, groups, round: 0 },
        "Crew updated.",
        '[data-passport="roster"]',
      );
    }
  });
  mount.addEventListener("change", async ({ target }) => {
    if (!target.matches("[data-passport-file]") || !target.files?.length)
      return;
    const id = ++revision;
    try {
      const file = target.files[0];
      if (file.size > 8192) throw new Error("Crew file too large.");
      const groups = readRoster(JSON.parse(await file.text()));
      if (id !== revision || !draftCrew) return;
      draftCrew = null;
      save(
        { ...state, groups, round: 0 },
        "Crew file loaded on this device.",
        '[data-passport="roster"]',
      );
    } catch {
      if (id === revision) {
        target.value = "";
        announce(
          "That crew file couldn’t be loaded. Your roster is unchanged.",
          true,
        );
      }
    }
  });
  return {
    show(date) {
      chapter = chapterFor(state, date || chapter?.date, tripDay());
      render();
    },
  };
}
