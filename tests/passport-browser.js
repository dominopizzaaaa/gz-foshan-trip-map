// Run on a disposable local origin only. Leaves test values in local storage.
export async function testPassport({ disposable = false } = {}) {
  if (
    !disposable ||
    !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)
  )
    throw Error("Requires a disposable local test origin.");
  const report = [];
  const q = (selector) => {
    const result = document.querySelector(selector);
    if (!result) throw Error(`Missing element: ${selector}`);
    return result;
  };
  const check = (name, ok) => {
    if (!ok) throw Error(`Failed: ${name}`);
    report.push(name);
  };
  const storage = () => JSON.parse(localStorage.getItem("trip.passport.v1"));
  const tile = (date) => q(`.passport-tile[data-date="${date}"]`);
  const cmd = (id) => q(`[data-passport="${id}"]`).click();
  const input = (selector, value) => {
    q(selector).value = value;
    q(selector).dispatchEvent(new Event("input", { bubbles: true }));
  };
  const waitFor = async (condition) => {
    for (let i = 0; i < 80; i++) {
      if (condition()) return;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    throw Error("Timed out waiting for browser state.");
  };
  const load = async (text) => {
    const file = q("[data-passport-file]");
    const dt = new DataTransfer();
    dt.items.add(
      new File([text], "crew-test.json", { type: "application/json" }),
    );
    file.files = dt.files;
    file.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const stamp = '[data-passport="stamp"]';
  const key = "trip.dayPlans.v2";
  const planBefore = localStorage.getItem(key);

  q('.desktop-nav [data-nav="home"]').click();
  q(".passport-invite").click();
  check(
    "home entry and six chapters",
    !q("#view-passport").hidden &&
      document.querySelectorAll(".passport-tile").length === 6,
  );
  tile("2026-12-29").click();
  check(
    "chapter selection writes a reloadable date link",
    location.hash === "#passport/2026-12-29" &&
      document.activeElement === tile("2026-12-29"),
  );
  check(
    "chapter has a local image",
    q(".passport-scene img").src.startsWith(location.origin),
  );
  q(stamp).click();
  check(
    "stamp saved",
    storage().stamped.includes("2026-12-29") &&
      q(".passport-ledger progress").value === 1,
  );
  q(stamp).click();
  check("stamp is reversible", q(".passport-ledger progress").value === 0);
  q(stamp).click();
  const note = "QA field note: 茶 & <b>stars</b>";
  input("#passport-note", note);
  tile("2026-12-30").click();
  tile("2026-12-29").click();
  check(
    "unsaved text survives switching chapters",
    q("#passport-note").value === note,
  );
  q('[data-passport-form="memory"]').requestSubmit();
  check(
    "note saves as text",
    storage().notes["2026-12-29"] === note &&
      q("#passport-note").value === note,
  );

  cmd("roster");
  input('[data-crew-group="0"]', "Sample A\nSample B");
  input('[data-crew-group="1"]', "Sample C");
  q('[data-passport-form="roster"]').requestSubmit();
  check(
    "manual roster cross-deals families",
    q(".passport-role strong").innerText === "Sample A" &&
      document.querySelectorAll(".passport-role").length === 3,
  );
  cmd("rotate");
  check(
    "rotation advances and persists",
    q(".passport-role strong").innerText === "Sample C" &&
      storage().round === 1,
  );
  cmd("roster");
  await load("{invalid");
  await waitFor(() =>
    q("#announcer").textContent.includes("roster is unchanged"),
  );
  check(
    "bad crew file leaves the current roster intact",
    storage().groups[0].join() === "Sample A,Sample B",
  );
  const untrusted = '<img src=x onerror="0">';
  await load(
    JSON.stringify({
      type: "lingnan-crew",
      version: 1,
      groups: [[untrusted, "Test Two"], ["Test Three"]],
    }),
  );
  await waitFor(() => q("#announcer").textContent.includes("Crew file loaded"));
  check(
    "local crew import escapes markup",
    q(".passport-role strong").textContent === untrusted &&
      !document.querySelector(".passport-role img"),
  );
  check(
    "chapter URL never includes crew or note content",
    location.hash === "#passport/2026-12-29",
  );

  for (const item of [...document.querySelectorAll(".passport-tile")].slice(
    1,
  )) {
    tile(item.dataset.date).click();
    q(stamp).click();
  }
  check(
    "completion after six earned stamps",
    !!q(".passport-complete") && storage().stamped.length === 6,
  );
  tile("2026-12-29").click();
  q('.passport-mission-links a[href^="#itinerary"]').click();
  check(
    "day plan link opens the corresponding itinerary",
    location.hash === "#itinerary/2026-12-29" &&
      q(".pl-day.is-open").dataset.planDate === "2026-12-29",
  );
  q('.pl-day.is-open a[href="#passport/2026-12-29"]').click();
  check(
    "day mission link returns with notes and stamps",
    q("#passport-note").value === note &&
      q(stamp).getAttribute("aria-pressed") === "true",
  );
  q('[data-action="settings"]').click();
  q('dialog [data-action="passport"]').click();
  check(
    "Trip Kit entry closes the dialog",
    !q("dialog").open && !q("#view-passport").hidden,
  );
  check(
    "passport did not modify itinerary storage",
    localStorage.getItem(key) === planBefore,
  );
  return report;
}
