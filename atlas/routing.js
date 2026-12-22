// Leaflet and the public OSRM profiles use WGS84. Do not convert stored pins.
export const modes = Object.freeze({
  driving: {
    label: "Car or taxi",
    icon: "car",
    amap: "car",
    profile: "https://router.project-osrm.org/route/v1/driving/",
  },
  transit: { label: "Public transport", icon: "train", amap: "bus" },
  walking: {
    label: "Walking",
    icon: "walk",
    amap: "walk",
    profile: "https://routing.openstreetmap.de/routed-foot/route/v1/foot/",
  },
  bicycling: {
    label: "Cycling",
    icon: "bike",
    amap: "ride",
    profile: "https://routing.openstreetmap.de/routed-bike/route/v1/bike/",
  },
});

export const routeHash = (from, to) => `directions/${from ?? "-"}/${to ?? "-"}`;
export const validPoint = (p) =>
  !!p &&
  Number.isFinite(p.lat) &&
  Math.abs(p.lat) <= 90 &&
  Number.isFinite(p.lon) &&
  Math.abs(p.lon) <= 180;
export function formatTime(seconds) {
  const mins = Math.max(1, Math.round(seconds / 60));
  return mins < 60
    ? `${mins} min`
    : `${Math.floor(mins / 60)} hr${mins % 60 ? ` ${mins % 60} min` : ""}`;
}
export const formatDistance = (m) =>
  m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;

// Convert only the coordinate handoff to Amap (GCJ-02 coordinates); passing a
// WGS84 pin directly can target a different street in mainland China.
export function amapPoint({ lon, lat }) {
  if (lon < 72.004 || lon > 137.8347 || lat < 0.8293 || lat > 55.8271)
    return [lon, lat];
  const x = lon - 105,
    y = lat - 35,
    pi = Math.PI;
  const wave = (value, period) => Math.sin((value * pi) / period);
  const ripple = ((20 * wave(x, 1 / 6) + 20 * wave(x, 1 / 2)) * 2) / 3;
  const dy =
    -100 +
    2 * x +
    3 * y +
    0.2 * y * y +
    0.1 * x * y +
    0.2 * Math.sqrt(Math.abs(x)) +
    ripple +
    ((20 * wave(y, 1) +
      40 * wave(y, 3) +
      160 * wave(y, 12) +
      320 * wave(y, 30)) *
      2) /
      3;
  const dx =
    300 +
    x +
    2 * y +
    0.1 * x * x +
    0.1 * x * y +
    0.1 * Math.sqrt(Math.abs(x)) +
    ripple +
    ((20 * wave(x, 1) +
      40 * wave(x, 3) +
      150 * wave(x, 12) +
      300 * wave(x, 30)) *
      2) /
      3;
  const axis = 6378245,
    eccentricity = 0.006693421622965943,
    rad = (lat * pi) / 180;
  const magic = 1 - eccentricity * Math.sin(rad) ** 2,
    root = Math.sqrt(magic);
  return [
    lon + (dx * 180) / ((axis / root) * Math.cos(rad) * pi),
    lat + (dy * 180) / (((axis * (1 - eccentricity)) / (magic * root)) * pi),
  ];
}

// https://lbs.amap.com/api/uri-api/guide/travel/route (ride: mobile only).
export function navigationLink(from, to, mode, placeLabel, placeCity) {
  if (!from || !to || !Object.hasOwn(modes, mode)) return null;
  if (validPoint(from) && validPoint(to)) {
    const pin = (p) =>
      [
        ...amapPoint(p).map((n) => n.toFixed(6)),
        String(placeLabel(p)).replaceAll(",", "，"),
      ].join(",");
    const params = new URLSearchParams({
      from: pin(from),
      to: pin(to),
      mode: modes[mode].amap,
      src: "lingnan-field-guide",
    });
    return {
      label: mode === "bicycling" ? "Cycle in Amap (mobile)" : "Route in Amap",
      url: `https://uri.amap.com/navigation?${params}`,
    };
  }
  // Do not let a missing coordinate silently default to the user's location.
  const address = (p) => `${placeLabel(p)}, ${placeCity(p)}, China`;
  const params = new URLSearchParams({
    api: "1",
    origin: address(from),
    destination: address(to),
    travelmode: mode,
  });
  return {
    label: "Route by name in Google Maps",
    url: `https://www.google.com/maps/dir/?${params}`,
  };
}

export async function fetchRoadRoute(
  from,
  to,
  mode,
  fetcher = globalThis.fetch,
) {
  if (
    !Object.hasOwn(modes, mode) ||
    !modes[mode].profile ||
    !validPoint(from) ||
    !validPoint(to)
  )
    return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7500);
  try {
    const url = `${modes[mode].profile}${from.lon},${from.lat};${to.lon},${to.lat}?overview=simplified&geometries=geojson`;
    const response = await fetcher(url, { signal: controller.signal });
    if (!response.ok) return null;
    const data = await response.json(),
      road = data?.routes?.[0],
      coords = road?.geometry?.coordinates;
    if (
      data?.code !== "Ok" ||
      !Number.isFinite(road?.duration) ||
      road.duration <= 0 ||
      !Number.isFinite(road.distance) ||
      road.distance <= 0
    )
      return null;
    if (
      !Array.isArray(coords) ||
      coords.length < 2 ||
      !coords.every(
        (pt) => Array.isArray(pt) && validPoint({ lon: pt[0], lat: pt[1] }),
      )
    )
      return null;
    if (
      data.waypoints?.some(
        (p) => p.distance > (mode === "driving" ? 1500 : 650),
      )
    )
      return null;
    return {
      duration: road.duration,
      distance: road.distance,
      coords,
      source: "Road-network estimate",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Share in-flight requests across directions and map/leg. No negative caching:
// someone who failed offline can compare again after reconnecting.
export function createRouter(fetcher = globalThis.fetch) {
  const cache = new Map();
  return function routeBetween(from, to, mode) {
    if (
      !validPoint(from) ||
      !validPoint(to) ||
      !Object.hasOwn(modes, mode) ||
      !modes[mode].profile
    )
      return Promise.resolve(null);
    const key = `${from.lon},${from.lat}/${to.lon},${to.lat}/${mode}`;
    const entry = cache.get(key);
    if (entry && Date.now() - entry.at < 600000) return entry.promise;
    const promise = fetchRoadRoute(from, to, mode, fetcher);
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    cache.set(key, { at: Date.now(), promise });
    promise.then((result) => {
      if (!result && cache.get(key)?.promise === promise) cache.delete(key);
    });
    return promise;
  };
}
