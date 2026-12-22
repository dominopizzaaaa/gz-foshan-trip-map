import { LINES, MEET, OPTIONS, STOPS } from '../data/transit/options.js';

const valid = p => Number.isInteger(p?.id) && p.id >= 0 && p.id < 128 &&
  Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lon) && Math.abs(p.lon) <= 180;

function lineName(rail, ref) {
  if (!rail) return `Bus ${ref}`;
  if (ref === 'APM') return 'APM';
  if (ref === 'GF') return 'Guangfo line';
  return ref.startsWith('F') ? `Foshan Line ${ref.slice(1)}` : `Line ${ref}`;
}

function lookup(from, to, rail) {
  // Sparse, directed lookup built from named venues, not the separation of the
  // catalogue pins. Only pre-reviewed catalogue IDs are present in the data.
  const row = OPTIONS[(from.id * 128 + to.id) * 2 + Number(rail)];
  if (!row) return null;
  const [low, high, ...legs] = row;
  const steps = [];
  for (let j = 0; j < legs.length; j += 3) {
    const [, ref] = LINES[legs[j]];
    steps.push(`${lineName(rail, ref)}: ${STOPS[legs[j + 1]]} → ${STOPS[legs[j + 2]]}`);
  }
  const points = [MEET[from.id] && `from ${MEET[from.id]}`, MEET[to.id] && `to ${MEET[to.id]}`].filter(Boolean);
  const budget = rail ? 'walks, station access, waiting and riding' : 'walks, waiting and riding';
  return {
    time: `~${low}–${high} min`,
    detail: `${steps.join('; change to ')}.${points.length ? ` Estimate ${points.join(' ')}.` : ''} Daytime planning range for ${budget}${steps.length > 1 ? ', including the change' : ''}; not a timetable. Mapped route: © OpenStreetMap contributors.`,
    sourceUrl: `https://www.openstreetmap.org/relation/${LINES[legs[0]][0]}`,
  };
}

export function transitOptions(fromPlace, toPlace) {
  if (!valid(fromPlace) || !valid(toPlace) || fromPlace.id === toPlace.id) return { bus: null, train: null };
  return { bus: lookup(fromPlace, toPlace, false), train: lookup(fromPlace, toPlace, true) };
}
