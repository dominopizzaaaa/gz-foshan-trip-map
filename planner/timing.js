import { DAYS } from "../data/journey.js";
import { CAT } from "../data/catalogue.js";
import { getPlace, kmBetween, placeType } from "../src/common.js";

// Editorial allocations, not venue hours, journey times, reservations or showtimes.
// Keep outside the published master and the user's saved plan until accepted.
const slots = {
  dian: ["10:00", 75],
  lanes: ["12:30", 60],
  "temple-show": ["14:00", 90, "activity"],
  "ancient-kiln": ["16:15", 75],
  bingsheng: ["19:30", 90],
  cathedral: ["09:00", 45],
  fashion: ["10:15", 75],
  taotao: ["12:00", 75],
  perm: ["14:00", 120, "appointment"],
  island: ["16:45", 75],
  xihua: ["18:45", 75],
  outlets: ["11:30", 75],
  nanyuan: ["13:15", 75],
  spa: ["15:45", 90],
  jiang: ["18:30", 120],
  "nye-vote": ["21:30", 120, "activity"],
  glass: ["10:15", 75],
  waterfalls: ["12:00", 75, "hike"],
  "qingyuan-lunch": ["14:00", 60, "food"],
  feidachu: ["18:30", 90],
  mountain: ["08:30", 165],
  grandview: ["12:30", 90, "food"],
  sunset: ["16:00", 135],
  xiajiao: ["19:30", 75],
  landing: [null, null, "flight"],
  van: [null, null, "transfer"],
  tans: [null, null, "transfer"],
  kohs: [null, null, "transfer"],
  "flight-home": [null, null, "flight"],
};
const master = new Map(
  DAYS.flatMap((day) =>
    day.stops.map((stop) => [stop.id, { stop, date: day.date }]),
  ),
);
export function originalOf(s) {
  const ref = master.get(s.id);
  return ref &&
    ref.stop.place === s.place &&
    (s.place !== undefined || s.name === ref.stop.name)
    ? ref
    : null;
}
export function visitType(s) {
  if (s.type && Object.hasOwn(CAT, s.type)) return s.type;
  const ref = originalOf(s),
    p = getPlace(s.place);
  return (
    (ref && slots[ref.stop.id]?.[2]) ||
    (p ? placeType(p) : s.airport ? "transfer" : "custom")
  );
}
export const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const clock = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const defaultVisit = {
  food: 60,
  scenery: 75,
  sights: 60,
  activity: 60,
  spa: 90,
  shopping: 60,
  hike: 120,
  appointment: 60,
  custom: 60,
};
const gap = (a, b) => {
  const km = kmBetween(getPlace(a?.place), getPlace(b?.place));
  return Number.isFinite(km)
    ? km > 60
      ? 150
      : km > 15
        ? 90
        : km < 0.7
          ? 15
          : 40
    : 45;
};
export function dayTiming(day, stops) {
  let previousEnd = 0;
  const chronological = stops.every(
    (s, i) => s.id === day.stops[i]?.id && s.place === day.stops[i]?.place,
  );
  return stops.map((s, i) => {
    const ref = originalOf(s),
      slot = ref && slots[ref.stop.id],
      type = visitType(s);
    const duration =
      s.duration ?? (slot ? slot[1] : defaultVisit[type]) ?? null;
    let time = s.time || null;
    if (!time && !s.timeLabel) {
      const namedStart = chronological && ref?.date === day.date && slot?.[0];
      // Never advance a fixed time. Preserve the rest after landing if a traveller edits day one.
      const morning = day.date === DAYS[0].date ? 600 : 540;
      const prevRef = i && originalOf(stops[i - 1]);
      const prevSlot = prevRef && slots[prevRef.stop.id];
      const editorialGap =
        namedStart && prevSlot?.[0] && prevSlot[1]
          ? Math.max(
              0,
              minutes(namedStart) - minutes(prevSlot[0]) - prevSlot[1],
            )
          : null;
      const earliest = i
        ? previousEnd + (editorialGap ?? gap(stops[i - 1], s))
        : 0;
      const proposed =
        Math.ceil(
          Math.max(earliest, namedStart ? minutes(namedStart) : morning) / 5,
        ) * 5;
      if (
        proposed < 1440 &&
        !(slot && !slot[0]) &&
        !["flight", "transfer"].includes(type)
      )
        time = clock(proposed);
    }
    if (time) previousEnd = minutes(time) + (duration || 0);
    const suggestTime = !!time && !s.time,
      suggestDuration = !!duration && !s.duration;
    return { time, duration, suggestTime, suggestDuration };
  });
}
export function applyTiming(day, stops) {
  const rows = dayTiming(day, stops);
  return stops.map((s, i) => ({
    ...s,
    ...(rows[i].suggestTime ? { time: rows[i].time } : {}),
    ...(rows[i].suggestDuration ? { duration: rows[i].duration } : {}),
  }));
}
export function timingCaption(s, row) {
  return [
    row.time || s.timeLabel || "Flexible",
    row.suggestTime ? "suggested start" : "",
    row.duration
      ? `${row.duration} min${row.suggestDuration ? " suggested" : " planned"}`
      : "",
    CAT[visitType(s)].label,
  ]
    .filter(Boolean)
    .join(" · ");
}
