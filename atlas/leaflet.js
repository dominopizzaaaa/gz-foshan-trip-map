// The lightweight control/marker layer is shipped with the guide. Only basemap
// tiles (and the optional vector renderer) require third-party connections.
const asset = (path) => new URL(path, import.meta.url).href;
const loaded = new Map();
function loadAsset(tag, props) {
  const key = props.src || props.href;
  if (!loaded.has(key)) {
    const promise = new Promise((resolve, reject) => {
      const el = Object.assign(document.createElement(tag), {
        crossOrigin: "anonymous",
        ...props,
      });
      const failed = () => {
        clearTimeout(timer);
        el.remove();
        reject(new Error("Map asset unavailable"));
      };
      const timer = setTimeout(failed, 8000);
      el.onerror = failed;
      el.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      document.head.append(el);
    });
    loaded.set(key, promise);
    promise.catch(() => loaded.delete(key));
  }
  return loaded.get(key);
}
export async function loadLeaflet() {
  await Promise.all([
    loadAsset("link", {
      rel: "stylesheet",
      href: asset("vendor/leaflet/leaflet.css"),
      integrity: "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=",
    }),
    loadAsset("script", {
      src: asset("vendor/leaflet/leaflet.js"),
      integrity: "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=",
    }),
  ]);
  return window.L;
}

const VECTOR_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const COPYRIGHT =
  '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>';
const VECTOR_CREDIT =
  '<a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> · ' +
  COPYRIGHT;
export async function addStreetBase(L, map, setStatus) {
  let vector, raster, timer;
  function fallback() {
    clearTimeout(timer);
    if (raster) return;
    if (vector && map.hasLayer(vector)) map.removeLayer(vector);
    setStatus("Vector map unavailable · loading OpenStreetMap tiles.");
    raster = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: COPYRIGHT,
    });
    let misses = 0,
      hits = 0;
    raster.on("loading", () => {
      misses = 0;
      hits = 0;
    });
    raster.on("tileload", () => {
      hits++;
      if (!misses) setStatus("OpenStreetMap · standard street tiles");
    });
    raster.on("tileerror", () => {
      misses++;
      setStatus(
        "Some street tiles could not load · pins and the place list still work.",
      );
    });
    raster.on("load", () => {
      if (!hits && misses)
        setStatus(
          "Street map unavailable · pins and the place list still work.",
        );
    });
    raster.addTo(map);
  }
  try {
    if (!window.WebGLRenderingContext || navigator.onLine === false)
      throw new Error("Vector renderer unavailable");
    const [, , response] = await Promise.all([
      loadAsset("link", {
        rel: "stylesheet",
        href: "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css",
        integrity: "sha256-V2sIX92Uh6ZaGSFTKMHghsB85b9toJtmazgG09AI2uk=",
      }),
      loadAsset("script", {
        src: "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js",
        integrity: "sha256-vpYzxNhw4m+zfxz+XFp3GBZnEUAD6hYgeseFDY2ordE=",
      }),
      fetch(VECTOR_STYLE, { signal: AbortSignal.timeout(7000) }),
    ]);
    if (!response.ok) throw new Error("Vector style unavailable");
    const style = await response.json();
    style.layers = style.layers.filter((l) => l.type !== "raster");
    for (const k of Object.keys(style.sources))
      if (style.sources[k].type === "raster") delete style.sources[k];
    await loadAsset("script", {
      src: "https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.1/leaflet-maplibre-gl.js",
      integrity: "sha256-x8Cjg/A4b5PItlhNceMiluJQYYh88VyVu1gRLRfbYFg=",
    });
    vector = L.maplibreGL({
      style,
      attribution: VECTOR_CREDIT,
      interactive: false,
    });
    vector.addTo(map);
    const gl = vector.getMaplibreMap();
    timer = setTimeout(fallback, 9000);
    gl.on("webglcontextlost", fallback);
    gl.on("error", (event) => {
      if (event.sourceId === "openmaptiles" || event.error?.status >= 400)
        fallback();
    });
    gl.once("idle", () => {
      clearTimeout(timer);
      if (raster) return;
      if (!gl.getSource("openmaptiles") || !gl.isSourceLoaded("openmaptiles"))
        fallback();
      else setStatus("OpenFreeMap · vector street map");
    });
  } catch {
    fallback();
  }
}

export function groupPins(entries, project, cluster) {
  const groups = new Map();
  for (const entry of entries) {
    const { lat, lon } = entry.p;
    const { x, y } = project([lat, lon]);
    const key = cluster
      ? `${Math.floor(x / 49)}:${Math.floor(y / 49)}`
      : `${lat}:${lon}`;
    const group = groups.get(key) || [];
    group.push(entry);
    groups.set(key, group);
  }
  return groups.values();
}

export function createDriver(
  L,
  {
    element,
    unlocked,
    validPoint,
    markerHTML,
    markerTitle,
    pickGroup,
    setStatus,
    prefersLess,
  },
) {
  const map = L.map(element, {
    scrollWheelZoom: false,
    zoomControl: false,
    maxZoom: 19,
    tapTolerance: 20,
    dragging: unlocked,
    touchZoom: unlocked,
  }).setView([23.122, 113.27], 11);
  L.control.zoom({ position: "topright" }).addTo(map);
  L.control.scale({ imperial: false, maxWidth: 90 }).addTo(map);
  addStreetBase(L, map, setStatus);
  const marks = L.layerGroup().addTo(map),
    lines = L.layerGroup().addTo(map);
  let pins = [],
    cluster = false;
  function fit(places, zoom = 14) {
    const pts = places.filter(validPoint).map((p) => [p.lat, p.lon]);
    if (!pts.length) return;
    if (pts.every(([x, y]) => x === pts[0][0] && y === pts[0][1]))
      map.setView(pts[0], zoom, { animate: false });
    else
      map.fitBounds(pts, { padding: [35, 34], maxZoom: zoom, animate: false });
  }
  function marker(latlng, html, title, choose, grouped) {
    const m = L.marker(latlng, {
      title,
      alt: title,
      keyboard: true,
      riseOnHover: true,
      icon: L.divIcon({
        className: `map-dot${grouped ? " cluster" : ""}`,
        html,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      }),
    }).addTo(marks);
    m.getElement()?.setAttribute("aria-label", title);
    m.on("click", choose);
  }
  function redraw() {
    marks.clearLayers();
    for (const group of groupPins(pins, (pt) => map.project(pt), cluster)) {
      const [d] = group;
      if (group.length === 1) {
        marker(
          [d.p.lat, d.p.lon],
          markerHTML(d),
          markerTitle(d),
          d.choose,
          false,
        );
        continue;
      }
      const lat = group.reduce((n, d) => n + d.p.lat, 0) / group.length,
        lon = group.reduce((n, d) => n + d.p.lon, 0) / group.length;
      const title = cluster
        ? `${group.length} places. Zoom in or choose a place.`
        : `Stops ${group.map((d) => d.label).join(", ")} at this pin. Choose a stop.`;
      const html = cluster
        ? `<span class="pin-count" aria-hidden="true">${group.length}</span>`
        : markerHTML({ ...d, label: group.map((d) => d.label).join("·") });
      marker(
        [lat, lon],
        html,
        title,
        () => {
          if (cluster && map.getZoom() < 15) {
            const before = map.getZoom();
            fit(
              group.map((d) => d.p),
              Math.min(before + 2, 16),
            );
            if (map.getZoom() > before) return;
          }
          pickGroup(group);
        },
        true,
      );
    }
  }
  map.on("zoomend", redraw);
  return {
    fit,
    resize: () => map.invalidateSize({ pan: false }),
    gestures(on) {
      for (const handler of [map.dragging, map.touchZoom])
        handler?.[on ? "enable" : "disable"]();
    },
    center(p, zoom = 15) {
      if (!validPoint(p)) return;
      if (prefersLess()) map.setView([p.lat, p.lon], zoom, { animate: false });
      else map.flyTo([p.lat, p.lon], zoom, { duration: 0.42 });
    },
    markers(entries, clustered) {
      pins = entries.filter((d) => validPoint(d.p));
      cluster = clustered;
      redraw();
    },
    line(coords, schematic) {
      lines.clearLayers();
      if (coords?.length > 1)
        L.polyline(
          coords.map(([lng, lat]) => [lat, lng]),
          {
            color: schematic ? "#8a512b" : "#195646",
            weight: schematic ? 3 : 6,
            dashArray: schematic ? "4 8" : null,
            interactive: false,
          },
        ).addTo(lines);
    },
  };
}
