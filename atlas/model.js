import { modes, validPoint } from "./routing.js";

export const cityName = (city) =>
  Object.hasOwn(CITY_NAMES, city) ? CITY_NAMES[city] : city;
const CITY_NAMES = {
  广州: "Guangzhou",
  佛山: "Foshan",
  清远: "Qingyuan",
  江门: "Jiangmen",
};

export function mapTarget(parts, { days, outings, getPlace }) {
  const [kind, key, dest, mode] = parts;
  if (kind === "day") {
    const day = days.find((d) => d.date === key);
    if (day) return { kind, day };
  } else if (kind === "outing" && Object.hasOwn(outings, key)) {
    return { kind, id: key, outing: outings[key] };
  } else if (kind === "leg") {
    const from = getPlace(key),
      to = getPlace(dest);
    if (
      from &&
      to &&
      from.id !== to.id &&
      Object.hasOwn(modes, mode) &&
      modes[mode].profile
    )
      return { kind, from, to, mode };
  } else {
    const place = getPlace(kind);
    if (place) return { kind: "place", place };
  }
  return { kind: "all" };
}

export function dayEntries(day, plan, getPlace) {
  // Never renumber by the filtered pin index. Unpinned (and repeated) stops
  // belong to the traveller's sequence, and a deliberately empty day stays empty.
  const stops = plan?.[day.date] ?? day.stops;
  return stops.map((stop, i) => ({
    stop,
    p: getPlace(stop.place),
    label: i + 1,
  }));
}

export function nearby(place, places, placeCity, limit = 3, maxKm = 3) {
  if (!validPoint(place)) return [];
  const rads = Math.PI / 180;
  return places
    .filter(
      (p) =>
        p.id !== place.id && validPoint(p) && placeCity(p) === placeCity(place),
    )
    .map((p) => {
      const dLat = (p.lat - place.lat) * rads,
        dLon = (p.lon - place.lon) * rads;
      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(place.lat * rads) *
          Math.cos(p.lat * rads) *
          Math.sin(dLon / 2) ** 2;
      return { p, km: 12742 * Math.asin(Math.min(1, Math.sqrt(h))) };
    })
    .filter((item) => item.km <= maxKm)
    .sort((a, b) => a.km - b.km || a.p.id - b.p.id)
    .slice(0, limit);
}
