import { PLACES } from "./places.js";
// The original group catalogue is unchanged. These named OSM venue features fix
// neighbourhood/multi-market pins for directions, Explore, day maps and route snapshots.
// Checked 2026-12-22 via api.openstreetmap.org/api/0.6. Ways use the bounds centre,
// not a guaranteed door. Coordinates: © OpenStreetMap contributors (ODbL 1.0).
const points = new Map([
  [
    2,
    [
      23.1110176,
      113.2395434,
      "way/288000930",
      "Shamian West Bridge · 沙面西桥 (pedestrian bridge; meet taxis on a nearby road)",
    ],
  ],
  [
    42,
    [
      23.132144,
      113.2469901,
      "node/4360206757",
      "Xihua Road bus stop · 西华路公交站 (food street meeting point, not a market entrance)",
    ],
  ],
  [
    52,
    [
      23.1026499,
      113.2752301,
      "node/4110728489",
      "Nan Yuan Restaurant · 南园酒家",
    ],
  ],
  [
    92,
    [
      23.1133401,
      113.2464124,
      "way/449702982",
      "Shisanhang Plaza · 城启十三行广场 (not Baima)",
    ],
  ],
  [
    95,
    [
      23.10455305,
      113.2678116,
      "way/361833719",
      "Wanguo Outlets · 万国奥特莱斯",
    ],
  ],
]);
export const GUIDE_PLACES = PLACES.map((p) => {
  const point = points.get(p.id);
  if (!point) return p;
  const [lat, lon, osm, pinLabel] = point;
  return {
    ...p,
    lat,
    lon,
    pinLabel,
    pinSource: `https://www.openstreetmap.org/${osm}`,
  };
});
