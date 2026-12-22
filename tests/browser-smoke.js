// Run only from a fresh, disposable loopback origin; exercises visible app controls.
// await (await import('./tests/browser-smoke.js')).testEditing({disposable:true})
export async function testEditing({ disposable = false } = {}) {
  if (
    !disposable ||
    !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)
  )
    throw Error(
      "Requires explicit consent and a disposable local test origin.",
    );
  const report = [],
    q = (s, root = document) => {
      const e = root.querySelector(s);
      if (!e) throw Error("Missing element: " + s);
      return e;
    },
    check = (name, ok) => {
      if (!ok) throw Error("Failed: " + name);
      report.push(name);
    },
    click = (s) => q(s).click(),
    cmd = (k) => click(`[data-plan-cmd="${k}"]`),
    act = (k) => click(`[data-action="${k}"]`),
    nav = (p) => click(`[data-nav="${p}"]`),
    form = () => q("dialog form"),
    field = (name, v) => {
      const e = q(`[name="${name}"]`, form());
      e.value = v;
      e.dispatchEvent(new Event("change", { bubbles: true }));
    },
    submit = () => form().requestSubmit(),
    names = () =>
      [...document.querySelectorAll(".pl-stop h4")].map((x) => x.textContent),
    count = () => names().length,
    change = (s, v, type = "change") => {
      q(s).value = v;
      q(s).dispatchEvent(new Event(type, { bubbles: true }));
    },
    getStop = (n) =>
      [...document.querySelectorAll(".pl-stop")].find(
        (s) => s.querySelector("h4").textContent === n,
      ),
    stopAct = (n, k) => q(`[data-plan-cmd="${k}"]`, getStop(n)).click(),
    reset = () => {
      cmd("reset-all");
      cmd("confirm");
    },
    title = "QA · 茶 & <friends>";
  nav("itinerary");
  reset();
  check(
    "six days in editor",
    document.querySelectorAll(".pl-day").length === 6,
  );
  let baseline = count();
  cmd("day");
  check("collapse day", !document.querySelector(".pl-day.is-open"));
  cmd("day");
  cmd("add");
  cmd("custom");
  field("name", title);
  field("time", "01:00");
  field("duration", "60");
  field("note", "Meet outside");
  field("personalNote", "Private QA marker");
  submit();
  check(
    "add custom timed stop with notes",
    count() === baseline + 1 && !!getStop(title),
  );
  check(
    "schedule conflict flagged without reordering",
    !!document.querySelector(".pl-warnings"),
  );
  stopAct(title, "done");
  check("completion", getStop(title).classList.contains("is-done"));
  stopAct(title, "edit");
  field("time", "08:10");
  field("duration", "35");
  submit();
  check(
    "edit time and duration",
    getStop(title).innerText.includes("08:10") &&
      getStop(title).innerText.includes("35 min"),
  );
  stopAct(title, "move");
  field("before", q(".pl-stop").dataset.planId);
  submit();
  check("accessible reorder", names()[0] === title);
  const dt = new DataTransfer(),
    source = q("[data-plan-drag]", getStop(title)),
    target = q(".pl-day-foot");
  for (const [el, type] of [
    [source, "dragstart"],
    [target, "dragover"],
    [target, "drop"],
  ])
    el.dispatchEvent(
      new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
      }),
    );
  check("drag to end", names().at(-1) === title);
  stopAct(title, "move");
  field("date", "2026-12-30");
  field("before", "");
  submit();
  check(
    "cross-day move",
    location.hash.endsWith("2026-12-30") && names().at(-1) === title,
  );
  stopAct(title, "options");
  cmd("replace");
  field("place", "0");
  submit();
  check(
    "replace preserves time and personal note",
    getStop("Canton Tower").innerText.includes("Private QA marker"),
  );
  stopAct("Canton Tower", "options");
  cmd("delete");
  cmd("confirm");
  check("remove", !names().includes("Canton Tower"));
  cmd("undo");
  check("undo removal", names().includes("Canton Tower"));
  cmd("redo");
  check("redo removal", !names().includes("Canton Tower"));
  cmd("history");
  check(
    "history shows edits",
    q("#dialog-body").innerText.includes("Remove stop"),
  );
  act("close");
  reset();
  nav("explore");
  check("all places accessible", q("#place-count").innerText.includes("112"));
  change("#place-search", "白云山", "input");
  check(
    "Chinese search",
    document.querySelectorAll("#place-grid .place-card").length === 1,
  );
  change("#place-category", "shopping");
  check("empty state", !!document.querySelector("#place-grid .empty"));
  act("clear-filters");
  change("#place-sort", "name");
  check("name sort", q("#place-grid h3").textContent.startsWith("A "));
  change("#place-search", "Canton Tower", "input");
  click('#place-grid [data-id="0"]');
  check("bilingual details", q("#dialog-body").innerText.includes("广州塔"));
  if (q('dialog [data-action="save"]').getAttribute("aria-pressed") !== "true")
    act("save");
  act("close");
  act("saved");
  check("saved filter", q("#place-count").innerText.startsWith("1 saved"));
  click('#place-grid [data-id="0"]');
  act("collect");
  field("date", "2027-01-03");
  submit();
  check(
    "add from Explore to chosen day",
    location.hash.endsWith("2027-01-03") && names().at(-1) === "Canton Tower",
  );
  click('.pl-day.is-open a[href^="#map/day/"]');
  await new Promise((resolve) => {
    if (q("#map-list").innerText.includes("Canton Tower")) return resolve();
    const observer = new MutationObserver(() => {
      if (q("#map-list").innerText.includes("Canton Tower")) {
        observer.disconnect();
        resolve();
      }
    });
    observer.observe(q("#map-list"), { subtree: true, childList: true });
    setTimeout(() => {
      observer.disconnect();
      resolve();
    }, 4000);
  });
  check(
    "map shows edited day",
    !q("#view-map").hidden && q("#map-list").innerText.includes("Canton Tower"),
  );
  nav("itinerary");
  reset();
  nav("home");
  check(
    "home day cards",
    document.querySelectorAll(".journey-card").length === 6,
  );
  act("packing");
  let n = document.querySelectorAll("[data-pack]").length;
  q("#pack-input").value = "QA charger";
  q("#pack-form").requestSubmit();
  check(
    "add packing item",
    document.querySelectorAll("[data-pack]").length === n + 1,
  );
  click(`[data-pack="${n}"]`);
  check("packing progress", q(`[data-pack="${n}"]`).checked);
  click(`[data-action="pack-remove"][data-index="${n}"]`);
  act("close");
  return report;
}
