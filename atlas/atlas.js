import { createRouter } from "./routing.js";
import { createMapView } from "./map.js";
import { createDirections } from "./directions.js";

// Instantiate once, after the two view sections and the shared dialog exist.
// Parent controls page visibility and hash navigation; atlas handles only its
// map/directions controls. Other data actions and ordinary links pass through.
export function createAtlas(api) {
  const routeBetween = api.routeBetween ?? createRouter();
  const map = createMapView(api, routeBetween),
    directions = createDirections(api, routeBetween);
  document.addEventListener(
    "click",
    (event) => {
      const el = event.target.closest?.("[data-action]");
      if (
        !el ||
        el.disabled ||
        (el.tagName === "A" &&
          (event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            event.shiftKey))
      )
        return;
      const name = el.dataset.action;
      if (map.action(name, el) || directions.action(name, el)) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );
  document.addEventListener("input", (event) => {
    map.input(event.target);
    directions.input(event.target);
  });
  document.addEventListener("change", (event) => map.change(event.target));
  return {
    showMap: map.show,
    showDirections: directions.show,
    endpoints: directions.endpoints,
    resize: map.resize,
    refresh: () => map.refresh(true),
  };
}
