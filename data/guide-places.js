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
    32,
    [
      23.1160485,
      113.2371243,
      "node/2668683963",
      "Tao Tao Ju on Dishifu Road · 陶陶居（第十甫路店）",
    ],
  ],
  [
    33,
    [
      23.046132,
      113.1510195,
      "node/13033551022",
      "Dian Dou De · Qiandeng Lake UniCity, Foshan",
    ],
  ],
  [
    34,
    [
      23.1081048,
      113.2810218,
      "node/5066962559",
      "BingSheng Pin Wei · Haiyin flagship",
    ],
  ],
  [
    112,
    [
      23.0860259,
      113.3090277,
      "node/9407191513",
      "Haidilao · Hopson Plaza area",
    ],
  ],
  [
    113,
    [
      23.7747029,
      112.9524409,
      "node/13097860000",
      "Jin Jue Farmhouse · near Gulong Gorge",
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
const dining = {
  33: {
    name: "Dian Dou De · Qiandeng Lake UniCity",
    name_zh: "点都德（佛山千灯湖环宇城）",
    city: "佛山",
  },
  34: {
    name: "BingSheng Pin Wei · Haiyin flagship",
    name_zh: "炳胜品味（海印总店）",
    official: "https://www.bingsheng.com/mapOffice_Detail_3/14.html",
    recognition: {
      label: "Michelin Guide selection",
      source: "https://www.bingsheng.com/honor.html",
    },
  },
};
const extra = [
  {
    id: 112,
    name: "Haidilao · Hopson Plaza",
    name_zh: "海底捞火锅（海珠合生广场）",
    category: "Food",
    description: "Group hot pot near Somerset.",
    tags: ["Hot pot"],
  },
  {
    id: 113,
    name: "Jin Jue Farmhouse",
    name_zh: "金爵美食山庄",
    city: "清远",
    category: "Food",
    description: "Local restaurant near Gulong Gorge.",
  },
];
export const GUIDE_PLACES = [...PLACES, ...extra].map((p) => {
  if (p.id === 38) {
    // The trip note describes the metro ride, not the last leg to the market.
    return {
      ...p,
      lat: null,
      lon: null,
      getting_there: null,
      description:
        "A night-market stop in Panyu. The group’s food list includes charcoal-grilled oysters, beef balls, claypot congee and sweet soups. Check the location and opening time before setting out.",
      pinNote:
        "The Xiajiao Night Market entrance is unconfirmed. A route to Xiajiao metro station does not confirm the market entrance. Agree on a meeting point before travelling.",
    };
  }
  const point = points.get(p.id);
  if (!point) return p;
  const [lat, lon, osm, pinLabel] = point;
  return {
    ...p,
    ...dining[p.id],
    lat,
    lon,
    pinLabel,
    pinSource: `https://www.openstreetmap.org/${osm}`,
  };
});
