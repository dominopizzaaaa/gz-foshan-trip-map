import { forecast } from "./weather.js";
import { createTransferLoader } from "./onward.js";
// The planner replaces its markup after edits. Never write a late response to a detached day.
export function createDayCompanion(mount, routeBetween) {
  const load = createTransferLoader({
    roadData: () => import("../data/road-baselines.js"),
    transitData: () => import("./transit.js"),
    routeBetween,
  });
  async function weather(node) {
    node.setAttribute("aria-busy", "true");
    try {
      const html = await forecast(Date.now(), node.dataset.forecastDay);
      if (node.isConnected) node.innerHTML = html;
    } catch {
      if (node.isConnected)
        node.innerHTML =
          '<p>Weather is unavailable for this day. <button type="button" class="transfer-check" data-weather-retry>Try again</button></p>';
    } finally {
      if (node.isConnected) node.setAttribute("aria-busy", "false");
    }
  }
  function show(el, online = false) {
    return load(el, online).catch(() => {
      if (el.isConnected)
        el.querySelector("[data-transfer-values]").textContent =
          "Travel estimates could not load. Open the route links below.";
    });
  }
  // Only ask the public road services for missing estimates as a leg approaches
  // the viewport. Serialize pairs, skip abandoned days, and don't retry on every edit.
  const attempts = new Map();
  let queue = Promise.resolve();
  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const { target: el, isIntersecting } of entries) {
              if (!isIntersecting) continue;
              observer.unobserve(el);
              queue = queue
                .then(async () => {
                  if (
                    !el.isConnected ||
                    !el.getClientRects().length ||
                    !el.closest(".pl-day.is-open") ||
                    navigator.onLine === false
                  )
                    return;
                  const key =
                    el.dataset.transferFrom + "/" + el.dataset.transferTo;
                  if (Date.now() - (attempts.get(key) || 0) < 600000) return;
                  if (attempts.size >= 64)
                    attempts.delete(attempts.keys().next().value);
                  attempts.set(key, Date.now());
                  await show(el, true);
                  await new Promise((resolve) => setTimeout(resolve, 1200));
                })
                .catch(() => {});
            }
          },
          { rootMargin: "140px" },
        );
  mount.addEventListener("click", (e) => {
    if (e.target.closest("[data-weather-retry]"))
      weather(e.target.closest("[data-forecast-day]"));
    if (e.target.closest("[data-refresh-road]"))
      show(e.target.closest("[data-transfer-from]"), true);
  });
  return () => {
    const panel = mount.querySelector("[data-forecast-day]");
    if (panel) weather(panel);
    observer?.disconnect();
    for (const el of mount.querySelectorAll("[data-transfer-from]"))
      show(el).then((missing) => {
        if (missing && el.isConnected && !el.hasAttribute("data-confirm-pin"))
          observer?.observe(el);
      });
  };
}
