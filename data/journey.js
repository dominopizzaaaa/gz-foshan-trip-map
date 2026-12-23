import { KOH_FLIGHTS } from "./stay.js";
import { DON_DETAILS, DON_STOPS } from "./don-plan.js";

// Retained as the baseline for upgrading earlier device saves.
const previousDays = [
  {
    date: "2026-12-29",
    tab: "Tue 29 Dec",
    title: "Foshan",
    photo: "foshan",
    region: "FOSHAN",
    zh: "佛山",
    pace: "Early start · Day trip",
    tags: ["Day trip", "Early start", "Lots of walking"],
    intro:
      "Land, drop bags, then the Foshan day out: lion dance, kung fu and old lanes.",
    stops: [
      {
        id: "landing",
        name: "Kohs land at Guangzhou Baiyun T2",
        time: KOH_FLIGHTS[0].arrive,
        note: "CZ8490 · Singapore Changi T1 03:55 → Baiyun T2 07:55",
      },
      {
        id: "dian",
        place: 33,
        name: "Dian Dou De · Qiandeng Lake UniCity",
      },
      { id: "lanes", place: 103, name: "Lingnan Tiandi" },
      {
        id: "temple-show",
        place: 102,
        name: "Ancestral Temple show",
      },
      { id: "ancient-kiln", place: 104, name: "Nanfeng Kiln" },
      {
        id: "bingsheng",
        place: 34,
        name: "BingSheng Pin Wei · Haiyin flagship",
      },
    ],
  },
  {
    date: "2026-12-30",
    tab: "Wed 30 Dec",
    title: "Liwan old town",
    photo: "liwan",
    region: "GUANGZHOU",
    zh: "荔湾",
    pace: "City day · Old town",
    tags: ["Shopping", "Lots of walking"],
    intro: "Cathedral, dim sum, Nat’s perm and shopping in the old town.",
    stops: [
      { id: "cathedral", place: 7, name: "Sacred Heart Cathedral" },
      {
        id: "fashion",
        place: 92,
        name: "Shisanhang shopping",
        note: "Shisanhang Plaza, not Baima.",
      },
      { id: "taotao", place: 32, name: "Tao Tao Ju" },
      {
        id: "perm",
        name: "Nat’s perm",
        note: "Salon and appointment TBD.",
      },
      { id: "island", place: 2, name: "Shamian" },
      { id: "xihua", place: 42, name: "Xihua Road night market" },
    ],
  },
  {
    date: "2026-12-31",
    tab: "Thu 31 Dec",
    title: "Haizhu and Tianhe",
    photo: "tianhe",
    region: "GUANGZHOU",
    zh: "海珠 · 天河",
    pace: "City day · New Year’s Eve",
    tags: ["Shopping", "Splurge", "Late night"],
    intro: "Outlet shopping, a foot rub, then New Year’s Eve.",
    stops: [
      {
        id: "outlets",
        place: 95,
        name: "Wanguo Outlets",
      },
      { id: "nanyuan", place: 52, name: "Nan Yuan dim sum" },
      { id: "spa", place: 100, name: "Yun Yue Xi Yu foot spa" },
      { id: "jiang", place: 51, name: "Jiang by Chef Fei" },
      {
        id: "nye-vote",
        name: "New Year’s Eve plan (vote)",
        note: "Location TBD.",
      },
    ],
  },
  {
    date: "2027-01-01",
    tab: "Fri 1 Jan",
    title: "Qingyuan (Gulong Gorge)",
    photo: "gulong",
    region: "QINGYUAN",
    zh: "清远 · 古龙峡",
    pace: "Day trip · With Jayden",
    tags: ["Day trip", "Early start", "Holiday crowds", "Book ahead"],
    intro:
      "A day out with Jayden: the glass platform over the gorge and the Nine Waterfalls trail.",
    stops: [
      {
        id: "van",
        name: "Hired van",
        time: "07:30",
        note: "Pickup: Somerset, Block C.",
      },
      {
        id: "glass",
        place: 108,
        name: "Gulong glass platform",
      },
      {
        id: "waterfalls",
        name: "Nine Waterfalls trail",
      },
      {
        id: "qingyuan-lunch",
        place: 113,
        name: "Jin Jue Farmhouse lunch",
      },
      { id: "feidachu", place: 112, name: "Haidilao · Hopson Plaza" },
    ],
  },
  {
    date: "2027-01-02",
    tab: "Sat 2 Jan",
    title: "Baiyun, Tianhe and Canton Tower",
    photo: "baiyun",
    region: "GUANGZHOU",
    zh: "白云 · 天河 · 广州塔",
    pace: "Mountain morning · Riverside evening",
    tags: ["Lots of walking", "Holiday crowds", "Book ahead", "Late night"],
    intro: "Mountain morning, the tower at sunset, then a night market.",
    stops: [
      {
        id: "mountain",
        place: 15,
        name: "Baiyun Mountain",
        note: "Entrance TBD.",
      },
      { id: "grandview", place: 91, name: "Grandview lunch" },
      {
        id: "sunset",
        place: 0,
        name: "Canton Tower",
      },
      { id: "xiajiao", place: 38, name: "Xiajiao night market" },
    ],
  },
  {
    date: "2027-01-03",
    tab: "Sun 3 Jan",
    title: "Haizhu to the airport",
    photo: "airport",
    region: "DEPARTURE",
    zh: "海珠 · 白云机场",
    pace: "Departure day · Early start",
    tags: ["Rest day", "Early start"],
    intro: "A light morning and the flight home.",
    stops: [
      {
        id: "tans",
        name: "Tans leave",
        time: "07:00",
      },
      { id: "kohs", name: "Kohs check out at Somerset", time: "08:45" },
      {
        id: "flight-home",
        name: "CZ3039 · Flight home from Baiyun T2",
        time: KOH_FLIGHTS[1].depart,
        note: "Singapore Changi T1 arrival · 16:45",
      },
    ],
  },
];

export const DAYS = previousDays.map((day, i) => ({
  ...day,
  stops: DON_STOPS[i],
  details: DON_DETAILS[i],
}));

// Refresh only fields that still match the previous master. Keep moved/deleted
// stops, personal edits, notes and completion state intact in existing saves.
const previousTravel = {
  landing: {
    name: "Land in Guangzhou & drop bags",
    time: "01:00",
    note: "Arrival time from the earlier trip notes. Confirm the terminal and hotel arrangements for the night of 28 December.",
  },
  van: {
    note: "Confirm pickup, luggage capacity, return arrangements and the booking.",
  },
  kohs: { name: "Kohs check out" },
  "flight-home": {
    name: "CZ3039 · Flight home",
    note: "Time from the supplied itinerary. Confirm the airline booking, terminal and check-in deadline.",
  },
};
const conciseNotes = new Map(
  Object.entries({
    "CZ8490 departs Singapore Changi T1 at 03:55. Allow time for immigration, bags and the ride to Somerset before the Foshan outing. Confirm luggage drop with the hotel.":
      "CZ8490 · Singapore Changi T1 03:55 → Baiyun T2 07:55",
    "Check the branch before leaving for dim sum.": "",
    "Branch undecided.": "",
    "Check the lion dance and kung fu performance times with the temple.": "",
    "Use Shisanhang, not the Baima market also mentioned in the catalogue.":
      "Shisanhang Plaza, not Baima.",
    "Add the salon and appointment time when confirmed.":
      "Salon and appointment TBD.",
    "Earlier trip notes include a later traveller arriving at 09:30. Confirm the meetup after baggage claim.":
      "",
    "Agree on the plan and a meeting point. No public countdown, fireworks or extended metro service is confirmed.":
      "Location TBD.",
    "Use Somerset as the pickup point. Confirm the van booking, passenger capacity and the return arrangements.":
      "Pickup: Somerset, Block C.",
    "The pin is for the scenic area. Confirm walkway access and weather; do not assume winter rafting.":
      "",
    "Within the Gulong Gorge outing; the exact trailhead is not pinned.": "",
    "The group plan does not specify a restaurant.": "Restaurant TBD.",
    "Agree on a mountain entrance and meeting point.": "Entrance TBD.",
    "Aim for sunset. Confirm tickets and entry time before leaving.": "",
    "About 07:00 in the group itinerary; confirm pickup.": "",
    "Kohs arrive at Singapore Changi T1 at 16:45. Confirm the check-in deadline and leave enough time for traffic and terminal formalities.":
      "Singapore Changi T1 arrival · 16:45",
  }),
);
export const conciseNote = (note) => conciseNotes.get(note) ?? note;
const oldRestaurantStops = {
  dian: [33, "Dian Dou De"],
  bingsheng: [34, "BingSheng dinner"],
  feidachu: [76, "Fei Da Chu dinner"],
  "qingyuan-lunch": [undefined, "Qingyuan chicken lunch"],
};
const previousTravelStops = new Map(
  previousDays.flatMap((day) => day.stops.map((stop) => [stop.id, stop])),
);
const currentTravel = new Map(
  DAYS.flatMap((d) => d.stops.map((s) => [s.id, s])),
);
function unchangedDay(date, stops) {
  const former = previousDays.find((day) => day.date === date)?.stops;
  return (
    former?.length === stops.length &&
    former.every((s, i) => {
      const saved = stops[i];
      return (
        new Set([...Object.keys(s), ...Object.keys(saved)]).size ===
          Object.keys(s).length &&
        Object.entries(s).every(([field, value]) => saved[field] === value)
      );
    })
  );
}
function adoptUneditedFields(saved, baseline, revised) {
  const result = { ...saved };
  for (const field of [
    "place",
    "name",
    "time",
    "timeLabel",
    "note",
    "duration",
    "type",
  ]) {
    if (
      saved[field] !== baseline[field] ||
      (field === "timeLabel" && saved.time)
    )
      continue;
    if (revised[field] === undefined) delete result[field];
    else result[field] = revised[field];
  }
  return result;
}
export function refreshTripDetails(plan) {
  return Object.fromEntries(
    Object.entries(plan).map(([date, stops]) => [
      date,
      unchangedDay(date, stops)
        ? DAYS.find((day) => day.date === date).stops.map((s) => ({ ...s }))
        : stops.map((s) => {
            const baseline = previousTravelStops.get(s.id);
            const revised = currentTravel.get(s.id);
            if (
              baseline &&
              revised &&
              s.place === baseline.place &&
              s.name === baseline.name
            ) {
              return adoptUneditedFields(s, baseline, revised);
            }
            const previous =
              Object.hasOwn(oldRestaurantStops, s.id) &&
              oldRestaurantStops[s.id];
            if (previous && s.place === previous[0] && s.name === previous[1]) {
              const { place, name } = currentTravel.get(s.id);
              const updated = { ...s, place, name };
              if (
                (s.id === "dian" && conciseNote(s.note) === "") ||
                (s.id === "qingyuan-lunch" &&
                  conciseNote(s.note) === "Restaurant TBD.")
              )
                delete updated.note;
              return updated;
            }
            if (!Object.hasOwn(previousTravel, s.id) || s.place !== undefined)
              return s;
            const old = previousTravel[s.id];
            // A renamed or replaced visit is personal, not a stale copy of the master.
            if (
              old.name &&
              s.name !== old.name &&
              s.name !== currentTravel.get(s.id).name
            )
              return s;
            const update = Object.fromEntries(
              Object.entries(old)
                .filter(([key, value]) => s[key] === value)
                .map(([key]) => [key, currentTravel.get(s.id)[key]]),
            );
            return { ...s, ...update };
          }),
    ]),
  );
}
