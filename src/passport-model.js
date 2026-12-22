import { DAYS } from "../data/journey.js";

export const PASSPORT_KEY = "trip.passport.v1";
export const NOTE_LIMIT = 140;
export const GROUP_LIMIT = 12;
export const NAME_LIMIT = 24;

const chapters = {
  "2026-12-29": [
    "Foshan",
    "佛山",
    "The lion’s eye",
    "Find a detail at the Ancestral Temple that everyone else walked past. Give it a name.",
    "landmark",
    102,
  ],
  "2026-12-30": [
    "Old Canton",
    "荔湾",
    "Dim sum draft",
    "Everyone nominates one bite from Liwan. Agree on the table’s champion.",
    "food",
    32,
  ],
  "2026-12-31": [
    "New Year’s Eve",
    "跨年夜",
    "Time capsule",
    "Each family picks one word for the year ahead. Keep both words in your field note.",
    "spark",
    51,
  ],
  "2027-01-01": [
    "Gulong Gorge",
    "古龙峡",
    "Look up",
    "From a safe stopping point, find the most dramatic view and give it a film title.",
    "tree",
    108,
  ],
  "2027-01-02": [
    "Pearl River",
    "珠江",
    "Chase the glow",
    "Take a group photo with the tower or skyline in the background.",
    "sun",
    0,
    "hero",
  ],
  "2027-01-03": [
    "Homeward",
    "归途",
    "The encore",
    "At the airport, name the one moment you’d replay if the trip had a credits scene.",
    "plane",
  ],
};
export const CHAPTERS = Object.freeze(
  DAYS.filter(({ date }) => Object.hasOwn(chapters, date)).map((day, i) => {
    const [name, zh, mission, prompt, symbol, place, photo = day.photo] =
      chapters[day.date];
    return Object.freeze({
      date: day.date,
      tab: day.tab,
      name,
      zh,
      mission,
      prompt,
      symbol,
      place,
      photo,
      index: i,
    });
  }),
);
const dates = new Set(CHAPTERS.map((chapter) => chapter.date));
const record = (value) =>
  value && typeof value === "object" && !Array.isArray(value);
const tidy = (value, limit) =>
  typeof value === "string"
    ? value
        .normalize("NFC")
        .replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, " ")
        .replace(/\s+/gu, " ")
        .trim()
        .slice(0, limit)
    : "";

export function cleanGroups(value) {
  const seen = new Set();
  return Array.from({ length: 2 }, (_, i) => {
    const names = Array.isArray(value?.[i]) ? value[i] : [];
    return names.slice(0, GROUP_LIMIT).flatMap((item) => {
      const name = tidy(item, NAME_LIMIT);
      const key = name.toLowerCase();
      if (!name || seen.has(key)) return [];
      seen.add(key);
      return [name];
    });
  });
}

export function readRoster(input) {
  if (
    !record(input) ||
    input.type !== "lingnan-crew" ||
    input.version !== 1 ||
    !Array.isArray(input.groups) ||
    input.groups.length !== 2 ||
    input.groups.some(
      (group) =>
        !Array.isArray(group) ||
        group.length > GROUP_LIMIT ||
        group.some(
          (name) => typeof name !== "string" || name.length > NAME_LIMIT,
        ),
    )
  )
    throw new Error("Invalid crew file.");
  const groups = cleanGroups(input.groups);
  if (!groups.flat().length) throw new Error("The crew file is empty.");
  return groups;
}

export function normalizePassport(value) {
  const state = record(value) && value.version === 1 ? value : {};
  return {
    version: 1,
    groups: cleanGroups(state.groups),
    stamped: CHAPTERS.filter(
      ({ date }) =>
        Array.isArray(state.stamped) &&
        state.stamped.slice(0, CHAPTERS.length).includes(date),
    ).map(({ date }) => date),
    notes: Object.fromEntries(
      CHAPTERS.flatMap(({ date }) => {
        const note = tidy(
          record(state.notes) && Object.hasOwn(state.notes, date)
            ? state.notes[date]
            : null,
          NOTE_LIMIT,
        );
        return note ? [[date, note]] : [];
      }),
    ),
    round:
      Number.isSafeInteger(state.round) &&
      state.round >= 0 &&
      state.round <= 1e6
        ? state.round
        : 0,
  };
}

export function toggleStamp(state, date) {
  if (!dates.has(date)) return state;
  return normalizePassport({
    ...state,
    stamped: state.stamped.includes(date)
      ? state.stamped.filter((x) => x !== date)
      : [...state.stamped, date],
  });
}
export function writeNote(state, date, note) {
  return dates.has(date)
    ? normalizePassport({ ...state, notes: { ...state.notes, [date]: note } })
    : state;
}

export function chapterFor(state, date, tripDay) {
  return (
    CHAPTERS.find((chapter) => chapter.date === date) ||
    CHAPTERS[tripDay] ||
    CHAPTERS.find((chapter) => !state.stamped.includes(chapter.date)) ||
    CHAPTERS.at(-1)
  );
}

const roles = [
  ["Navigator", "map"],
  ["Food scout", "food"],
  ["Photo lead", "spark"],
];
export function crewLineup(state, chapterIndex) {
  const [a, b] = state.groups;
  const mixed = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [
    a[i] && { name: a[i], group: 0 },
    b[i] && { name: b[i], group: 1 },
  ])
    .flat()
    .filter(Boolean);
  return roles.slice(0, mixed.length).map(([role, icon], i) => ({
    ...mixed[(chapterIndex + state.round + i) % mixed.length],
    role,
    icon,
  }));
}
