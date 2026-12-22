import { validPoint } from "../atlas/routing.js";

// OSRM estimates on © OpenStreetMap contributors' road network; not live traffic.
// asOf is the UTC date of retrieval, not the underlying map's publication date.
export const ROAD_BASELINE_SOURCES = Object.freeze({
  driving: "https://router.project-osrm.org/route/v1/driving/",
  walking: "https://routing.openstreetmap.de/routed-foot/route/v1/foot/",
});

// Key: requested WGS84 lon,lat;lon,lat, in travel order. No rounding or ID lookup.
// Values: [driving, walking], each [seconds, metres, retrieval date] or null.
// prettier-ignore
const routes = {
  // BEGIN GENERATED: node scripts/build-road-baselines.mjs
  "113.1510195,23.046132;113.1111,23.0335": [[488.2,6747.1,"2026-12-22"],[4480.9,5593.2,"2026-12-22"]], // 33 → 103
  "113.1111,23.0335;113.10809,23.03163": [[93,990.8,"2026-12-22"],[410.3,510.5,"2026-12-22"]], // 103 → 102
  "113.10809,23.03163;113.07139,23.00696": [[397.3,5595.7,"2026-12-22"],[4378.6,5473.8,"2026-12-22"]], // 102 → 104
  "113.07139,23.00696;113.2810218,23.1081048": [[1656.6,32022.6,"2026-12-22"],[26195.5,32742,"2026-12-22"]], // 104 → 34
  "113.25473,23.1174;113.2464124,23.1133401": [[156.2,1643,"2026-12-22"],[974.6,1218.1,"2026-12-22"]], // 7 → 92
  "113.2464124,23.1133401;113.2371243,23.1160485": [[179.7,2200.2,"2026-12-22"],[995.7,1239.7,"2026-12-22"]], // 92 → 32
  "113.2395434,23.1110176;113.2469901,23.132144": [[328.5,5604.4,"2026-12-22"],[2556.3,3194.9,"2026-12-22"]], // 2 → 42
  "113.2678116,23.10455305;113.2752301,23.1026499": [[60.9,896,"2026-12-22"],[722.4,900.7,"2026-12-22"]], // 95 → 52
  "113.2752301,23.1026499;113.32169,23.14404": [[555.4,8661.8,"2026-12-22"],[7262.1,9071.4,"2026-12-22"]], // 52 → 100
  "113.32169,23.14404;113.32771,23.13719": [[129.8,1658.3,"2026-12-22"],[1163.5,1454.3,"2026-12-22"]], // 100 → 51
  "112.9524409,23.7747029;113.3090277,23.0860259": [[4841.3,102338,"2026-12-22"],[85991.4,106934.5,"2026-12-22"]], // 113 → 112
  "113.3216,23.13464;113.31797,23.10882": [[421.7,6337.9,"2026-12-22"],[3549.7,4434.6,"2026-12-22"]], // 91 → 0
  // END GENERATED
};

export function roadBaseline(from, to, mode) {
  if (!validPoint(from) || !validPoint(to) || (mode !== "driving" && mode !== "walking"))
    return null;
  const pair = routes[`${from.lon},${from.lat};${to.lon},${to.lat}`];
  const sample = pair?.[mode === "driving" ? 0 : 1];
  if (!sample) return null;
  const [duration, distance, asOf] = sample;
  return { duration, distance, asOf };
}
