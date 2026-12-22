// Family-supplied delivery details, not a booking record or a verified front-desk line.
export const HOTEL = Object.freeze({
  zh: "广州海珠盛捷服务中心公寓",
  en: "Somerset Haizhu Centre Guangzhou",
  addressZh: "广州市海珠区叠景路164号合生广场南区C栋",
  addressEn:
    "Block C, South Tower, Hopson Plaza, 164 Diejing Road, Haizhu District, Guangzhou",
  // OSM node 12717268018 matches the hotel name and 164 Diejing Road.
  lat: 23.0871061,
  lon: 113.3084599,
  pinSource: "https://www.openstreetmap.org/node/12717268018",
  phone: "+86 4006 366 878",
});

// Navigation endpoint only. Keep it out of the 112-place discovery catalogue.
export const BASE = Object.freeze({
  id: 120,
  name: HOTEL.en,
  name_zh: HOTEL.zh,
  lat: HOTEL.lat,
  lon: HOTEL.lon,
  type: "transfer",
  description: "The only hotel for this trip, at 164 Diejing Road in Haizhu.",
  pinSource: HOTEL.pinSource,
  pinLabel: "Somerset Haizhu Centre · Block C, Hopson Plaza South",
});

// Terminal reference (not a specific pickup door): OSM way 469913790.
export const BAIYUN_T2 = Object.freeze({
  id: 121,
  name: "Guangzhou Baiyun Airport · Terminal 2",
  name_zh: "白云国际机场T2航站楼",
  lat: 23.3982418,
  lon: 113.3018089,
  type: "flight",
  pinSource: "https://www.openstreetmap.org/way/469913790",
  pinLabel: "Baiyun Terminal 2 · confirm the pickup or drop-off door",
});

export const KOH_FLIGHTS = Object.freeze([
  Object.freeze({
    direction: "Outbound",
    date: "Tue 29 Dec 2026",
    number: "CZ8490",
    duration: "4 hr",
    from: "Singapore Changi",
    fromCode: "SIN · T1",
    depart: "03:55",
    to: "Guangzhou Baiyun",
    toCode: "CAN · T2",
    arrive: "07:55",
  }),
  Object.freeze({
    direction: "Return",
    date: "Sun 3 Jan 2027",
    number: "CZ3039",
    duration: "4 hr 15 min",
    from: "Guangzhou Baiyun",
    fromCode: "CAN · T2",
    depart: "12:30",
    to: "Singapore Changi",
    toCode: "SIN · T1",
    arrive: "16:45",
  }),
]);

// Public OSRM driving network snapshot, 2026-12-22, pin-to-pin.
// No traffic, terminal formalities, or pickup buffer. © OpenStreetMap contributors.
export const AIRPORT_ROAD = Object.freeze({
  inbound: "~32 min · 41 km",
  outbound: "~31 min · 41 km",
});
