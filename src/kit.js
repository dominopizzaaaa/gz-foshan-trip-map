import { DAYS } from "../data/journey.js";
import {
  $,
  button,
  icon,
  esc,
  ext,
  getPlace,
  stopName,
  store,
  localPlace,
} from "./common.js";
import {
  packLink,
  unpackLink,
  download,
  unwrap,
  envelope,
  FILE_LIMIT,
} from "./handoff.js";
import { archiveMarkup } from "./travel.js";
import { forecast } from "./weather.js";
import { pocketGuide } from "./pocket.js";
import { photoCredits } from "./media.js";
const initial = [
  "Passport & travel documents",
  "Flight and hotel confirmations",
  "Payment cards",
  "Phone, charger & power bank",
  "Walking shoes",
  "A warm layer",
];
export function createKit({
  planner,
  openDialog,
  closeDialog,
  navigate,
  announce,
  share,
  resize,
}) {
  let pending = null,
    epoch = 0,
    check = store.get("lingnan.packing.v1", null);
  if (
    !Array.isArray(check) ||
    check.length > 100 ||
    !check.every(
      (x) =>
        x &&
        typeof x.text === "string" &&
        x.text.length <= 100 &&
        typeof x.done === "boolean",
    )
  )
    check = initial.map((text) => ({ text, done: false }));
  const persist = () =>
    announce(
      store.set("lingnan.packing.v1", check)
        ? "Checklist saved on this device."
        : "Checklist updated for this visit only.",
      true,
    );
  function packing() {
    const count = check.filter((x) => x.done).length;
    openDialog(
      "packing",
      "Packing checklist",
      `<p class="eyebrow">BEFORE DEPARTURE</p><p>${count} of ${check.length} packed · Personal to this device</p><progress class="packing-progress" max="${check.length || 1}" value="${count}" aria-label="Packed items"></progress><ul class="kit-list">${check.map((x, i) => `<li><label class="pack-item"><input type="checkbox" data-pack="${i}" ${x.done ? "checked" : ""}><span>${esc(x.text)}</span></label>${button("Remove", "pack-remove", `data-index="${i}" aria-label="Remove ${esc(x.text)}"`, "quiet")}</li>`).join("")}</ul><form id="pack-form"><label for="pack-input">Another essential</label><div class="inline-form"><input class="text-input" id="pack-input" name="item" required maxlength="100" placeholder="Add a packing item"><button class="button primary">Add</button></div></form>`,
    );
  }
  function settings() {
    const large = document.documentElement.classList.contains("large");
    openDialog(
      "settings",
      "Trip kit",
      `<p class="eyebrow">YOUR POCKET COMPANION</p><div class="kit-menu">${[
        ["packing", "bag", "Packing checklist"],
        ["trip-info", "book", "Flight & hotel notes"],
        ["weather", "sun", "Trip weather"],
        ["share-site", "share", "Share or import itinerary"],
        ["pocket", "book", "Download offline pocket guide"],
        ["print", "download", "Print / save PDF"],
        ["master", "calendar", "Original six-day master"],
        ["archive", "book", "Earlier trip proposal"],
        ["credits", "compass", "Photo credits"],
      ]
        .map(
          ([a, i, n]) =>
            `<button class="kit-shortcut" data-action="${a}">${icon(i)}<span>${n}</span>${icon("chevron")}</button>`,
        )
        .join(
          "",
        )}</div><div class="settings-row"><span>Reading size</span>${button(large ? "Larger text on" : "Use larger text", "text-size", `aria-pressed="${large}"`)}</div><details><summary>About this guide</summary><p>Saved places, packing and itinerary edits stay in this browser. Sharing makes an independent snapshot, not a group edit. Map tiles, routes and forecasts need an internet connection. No location permission or account is required.</p></details>`,
    );
  }
  function printGuide() {
    const plan = planner.getPlan();
    $("#print-guide").innerHTML =
      `<header><p>LINGNAN ATLAS · WINTER FIELD GUIDE</p><h1>Guangzhou &amp; Foshan</h1><p>29 Dec 2026 – 3 Jan 2027 · Personal copy · China local time</p></header>${DAYS.map(
        (d) =>
          `<article><h2>${d.tab} · ${esc(d.title)}</h2><ol>${plan[d.date]
            .map((s) => {
              const p = getPlace(s.place);
              return `<li><strong>${esc(s.time || "Flexible")} · ${esc(stopName(s))}${s.done ? " ✓" : ""}</strong>${p?.name_zh ? ` <span lang="zh-Hans">${esc(p.name_zh)}</span>` : ""}${s.duration ? ` · ${esc(s.duration)} min planned` : ""}${s.note ? `<p>${esc(s.note)}</p>` : ""}${s.personalNote ? `<p>Personal: ${esc(s.personalNote)}</p>` : ""}</li>`;
            })
            .join(
              "",
            )}</ol>${plan[d.date].length ? "" : "<p>No stops planned.</p>"}</article>`,
      ).join(
        "",
      )}<p>Confirm hotel, terminal, bookings and current service before leaving.</p>`;
  }
  function sharing() {
    openDialog(
      "share-kit",
      "Share your itinerary",
      `<p class="eyebrow">A COPY FOR THE GROUP</p><p>Send the six days as they look now. The recipient can preview them before using a copy. Later edits won’t sync.</p><p class="fine-print">Includes activity names, descriptions, times and completion marks. Review anything private before sharing. Saved places and packing items are never included.</p><label class="check-line"><input id="share-notes" type="checkbox"> Include personal activity notes</label><div class="actions">${button("Create trip link", "snapshot-link", "", "primary", "share")}${button("Download trip file", "snapshot-file", "", "secondary", "download")}</div><div id="share-feedback" role="status"></div><hr><p><strong>Received a trip file?</strong></p><label for="import-file">Preview an exported JSON copy</label><input id="import-file" type="file" accept="application/json,.json"><div class="actions">${button("Share master guide instead", "master-link", "", "quiet", "book")}${button("Print / save PDF", "print", "", "quiet", "download")}</div>`,
    );
  }
  function sharePlan() {
    const plan = structuredClone(planner.getPlan());
    if (!$("#share-notes")?.checked)
      for (const day of Object.values(plan))
        for (const s of day) {
          delete s.personalNote;
        }
    return plan;
  }
  function preview(plan) {
    if (!planner.validatePlan(plan))
      throw Error("This copy is invalid or not for these six dates.");
    pending = plan;
    openDialog(
      "preview-copy",
      "Preview shared itinerary",
      `<p>This is a separate copy. <strong>Nothing has been changed on this device.</strong> Using it will replace your personal itinerary, not the master. You can undo this in the planner.</p>${DAYS.map((d) => `<details><summary>${esc(d.tab)} · ${plan[d.date].length} stops</summary><ol>${plan[d.date].map((s) => `<li>${esc(s.time)} ${esc(stopName(s))}${s.duration ? ` · ${esc(s.duration)} min` : ""}${s.note ? `<p>${esc(s.note)}</p>` : ""}${s.personalNote ? `<p>Personal: ${esc(s.personalNote)}</p>` : ""}</li>`).join("")}</ol></details>`).join("")}<div class="actions">${button("Use this copy", "import-confirm", "", "primary")}${button("Keep my itinerary", "import-cancel")}</div>`,
    );
  }
  async function shared(code) {
    pending = null;
    const rev = ++epoch;
    openDialog(
      "loading-copy",
      "Opening trip copy",
      "<p>Checking the shared itinerary…</p>",
    );
    try {
      const plan = await unpackLink(code);
      if (
        rev === epoch &&
        $("#dialog").open &&
        $("#dialog").dataset.page === "loading-copy"
      )
        preview(plan);
    } catch {
      if (
        rev === epoch &&
        $("#dialog").open &&
        $("#dialog").dataset.page === "loading-copy"
      )
        openDialog(
          "invalid",
          "Trip copy unavailable",
          `<p>The link may be incomplete or unsupported in this browser. Ask for an exported trip file instead. Your itinerary is unchanged.</p>${button("Open sharing tools", "share-site")}`,
        );
    }
  }
  document.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.matches("[data-pack]")) {
      const i = Number(t.dataset.pack);
      if (check[i]) {
        check[i].done = t.checked;
        persist();
        packing();
        $(`[data-pack="${i}"]`)?.focus();
      }
    }
    if (t.id === "import-file" && t.files?.length) {
      try {
        const file = t.files[0];
        if (file.size > FILE_LIMIT) throw Error();
        const plan = unwrap(JSON.parse(await file.text()));
        if (t.isConnected && $("#dialog").open) preview(plan);
      } catch {
        if (t.isConnected)
          $("#share-feedback").textContent =
            "Invalid, oversized or incompatible trip file. Your plan has not changed.";
      }
    }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "pack-form") return;
    e.preventDefault();
    const text = $("#pack-input").value.trim();
    if (!text) return;
    if (check.length >= 100) {
      announce("The checklist can hold 100 items.", true);
      return;
    }
    check.push({ text, done: false });
    persist();
    packing();
    $("#pack-input").focus();
  });
  window.addEventListener("beforeprint", printGuide);
  function action(act, t) {
    switch (act) {
      case "settings":
        settings();
        break;
      case "packing":
        packing();
        break;
      case "pack-remove": {
        const i = Number(t.dataset.index);
        if (check[i]) {
          check.splice(i, 1);
          persist();
          packing();
          (
            $(`[data-pack="${Math.min(i, check.length - 1)}"]`) ||
            $("#pack-input")
          ).focus();
        }
        break;
      }
      case "pocket":
        download(
          "Guangzhou-Foshan-pocket-guide.html",
          pocketGuide(planner.getPlan()),
          "text/html;charset=utf-8",
        );
        openDialog(
          "offline",
          "Your offline pocket guide",
          "<p>Open the downloaded HTML file in a browser for your six days and Chinese driver cards, even without a connection. Map links need internet. This is a snapshot; download again after editing. Personal notes are not included.</p>",
        );
        break;
      case "trip-info":
        openDialog(
          "trip-info",
          "Flight & hotel notes",
          `<p class="eyebrow">PRACTICAL INFORMATION</p><dl class="place-facts"><div><dt>Base · Haizhu</dt><dd>The original estimates assume a hotel near Canton Tower. No hotel address or booking reference has been confirmed here.</dd></div><div><dt>Arrival · Baiyun Airport</dt><dd>The earlier trip notes list a 01:00 arrival on 29 December and a later traveller at 09:30 on 31 December. Check everyone’s tickets and terminals.</dd></div><div><dt>Sunday, 3 January · Going home</dt><dd>Tans leave about 07:00. Kohs check out at 08:45. The supplied itinerary lists CZ3039 at 12:30. Confirm timing and baggage cutoffs with the airline.</dd></div><div><dt>Local time</dt><dd>China Standard Time · UTC+8 (the same time as Singapore).</dd></div></dl><div class="actions">${button("Earlier proposal & travel notes", "archive")}${button("Packing checklist", "packing")}</div>`,
        );
        break;
      case "master": {
        const personal = planner.getPlan();
        openDialog(
          "master",
          "Original six-day master",
          `<p class="eyebrow">READ-ONLY REFERENCE</p><p>The itinerary supplied by the group. Viewing this does not change your personal plan.</p>${DAYS.map((d) => `<details><summary>${esc(d.tab)} · ${esc(d.title)}</summary><p>${esc(d.intro)}</p><ol>${d.stops.map((s) => `<li>${s.time ? `<strong>${esc(s.time)}</strong> · ` : ""}${esc(stopName(s))}</li>`).join("")}</ol><p class="fine-print">${JSON.stringify(personal[d.date]) === JSON.stringify(d.stops) ? "Your day matches the master." : "Your personal version differs."}</p></details>`).join("")}<div class="actions">${button("Share master link", "master-link", "", "primary", "share")}${button("Open my itinerary", "open-personal")}</div>`,
        );
        break;
      }
      case "open-personal":
        navigate("itinerary");
        break;
      case "archive":
        openDialog("archive", "Earlier trip proposal", archiveMarkup());
        break;
      case "credits":
        openDialog("credits", "Photography credits", photoCredits());
        break;
      case "text-size": {
        const l = document.documentElement.classList.toggle("large");
        const ok = store.set("trip.large", l);
        settings();
        $('[data-action="text-size"]').focus();
        if (!ok) announce("Text size updated for this visit only.", true);
        resize();
        break;
      }
      case "weather": {
        openDialog(
          "weather",
          "Weather along the way",
          '<p role="status">Checking the trip dates with Open-Meteo…</p>',
        );
        const node = $("#dialog-body").firstElementChild;
        forecast()
          .then((html) => {
            if (node.isConnected) node.outerHTML = `<div>${html}</div>`;
          })
          .catch(() => {
            if (node.isConnected)
              node.outerHTML = `<div><p>The forecast service isn’t available. No forecast has been substituted.</p>${button("Try again", "weather")}</div>`;
          });
        break;
      }
      case "share-site":
        sharing();
        break;
      case "master-link":
        share(
          "master",
          "The original six-day Guangzhou & Foshan itinerary (read-only)",
        );
        break;
      case "snapshot-file":
        download(
          "lingnan-personal-itinerary.json",
          JSON.stringify(envelope(sharePlan())),
          "application/json",
        );
        announce("Trip file ready to download.", true);
        break;
      case "snapshot-link": {
        const host = $("#share-feedback"),
          plan = sharePlan();
        if (!host) break;
        t.disabled = true;
        packLink(plan)
          .then((code) => {
            if (host.isConnected && $("#dialog").open)
              share(`copy/${code}`, "A snapshot of your six-day itinerary");
          })
          .catch(() => {
            if (host.isConnected)
              host.textContent =
                "This plan could not fit in a share link. Download the trip file instead.";
          })
          .finally(() => {
            t.disabled = false;
          });
        break;
      }
      case "import-confirm":
        if (pending) {
          const copy = pending;
          pending = null;
          planner.replacePlan(copy, "Use shared itinerary");
          closeDialog();
          navigate("itinerary");
          announce(planner.saveStatus(), true);
        }
        break;
      case "import-cancel":
        pending = null;
        closeDialog();
        navigate("home");
        break;
      case "print":
        closeDialog();
        printGuide();
        window.print();
        break;
      default:
        return false;
    }
    return true;
  }
  return { action, shared };
}
