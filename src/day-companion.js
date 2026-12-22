import { forecastSummary } from "./weather.js";
import { createTransferLoader } from "./onward.js";
// The planner replaces its markup after edits. Never write a late response to a detached day.
export function createDayCompanion(
  mount,
  routeBetween,
  readWeather = forecastSummary,
) {
  const load = createTransferLoader({
    roadData: () => import("../data/road-baselines.js"),
    transitData: () => import("./transit.js"),
    routeBetween,
  });
  async function weather(node, now) {
    let summary;
    try {
      summary = await readWeather(now, node.dataset.forecastDay);
    } catch {
      summary = "Forecast unavailable";
    }
    if (node.isConnected) node.textContent = summary;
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
    if (e.target.closest("[data-refresh-road]"))
      show(e.target.closest("[data-transfer-from]"), true);
  });
  return () => {
    const now = Date.now();
    for (const day of mount.querySelectorAll("[data-forecast-day]"))
      void weather(day, now);
    observer?.disconnect();
    for (const el of mount.querySelectorAll("[data-transfer-from]"))
      show(el).then((missing) => {
        if (missing && el.isConnected && !el.hasAttribute("data-confirm-pin"))
          observer?.observe(el);
      });
  };
}
