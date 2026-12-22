import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../data/places.js';
import { LINES, OPTIONS, STOPS } from '../data/transit/options.js';
import { transitOptions } from '../src/transit.js';

const p = id => PLACES.find(place => place.id === id);
const journey = (a, b) => transitOptions(p(a), p(b));
const none = { bus: null, train: null };

test('published Grandview → Canton Tower uses mapped bus 11 and the directed APM', () => {
  const { bus, train } = journey(91, 0);
  assert.match(bus.detail, /Bus 11: Tiyu Dong Lu → Canton Tower West/);
  assert.equal(bus.sourceUrl, 'https://www.openstreetmap.org/relation/6563736');
  assert.match(train.detail, /APM: Tianhenan → Canton Tower/);
  assert.equal(train.sourceUrl, 'https://www.openstreetmap.org/relation/1526269');
  const reverse = journey(0, 91).train;
  assert.match(reverse.detail, /APM: Canton Tower → Tianhenan/);
  assert.notEqual(reverse.sourceUrl, train.sourceUrl);
});

test('Zumiao → kiln offers a verified direct bus and a connected two-line metro ride', () => {
  const { bus, train } = journey(102, 104);
  assert.equal(bus.sourceUrl, 'https://www.openstreetmap.org/relation/14632086');
  assert.match(bus.detail, /Bus 140/);
  assert.match(train.detail, /Guangfo line: Zumiao → Kuiqi Lu; change to Foshan Line 2: Kuiqi Lu → Shiwan/);
  // A legacy relation with an extra node after its terminus is not a return ride.
  assert.equal(journey(104, 102).bus, null);
});

test('street and island meeting points are explicit, not implied venue entrances', () => {
  const { bus, train } = journey(2, 42);
  for (const option of [bus, train]) {
    assert.match(option.detail, /Shamian West Bridge/);
    assert.match(option.detail, /Xihua Road bus stop/);
    assert.match(option.detail, /not an individual stall/);
  }
  assert.match(train.detail, /Huangsha → Ximenkou/);
  assert.match(journey(7, 92).bus.detail, /Shisanhang Plaza, not Baima/);
});

test('Wanguo → Nan Yuan uses real, independently identified venues and bus calls', () => {
  const { bus, train } = journey(95, 52);
  assert.match(bus.detail, /Bus 5: Jilicun → Yunguicun/);
  assert.equal(bus.sourceUrl, 'https://www.openstreetmap.org/relation/6541203');
  assert.equal(train, null);
});

test('does not substitute nearby stops, shared catalogue pins, or the reverse ride', () => {
  for (const pair of [[103, 102], [15, 91], [0, 38], [108, 0], [0, 0], [95, 34], [33, 103]]) {
    assert.deepEqual(journey(...pair), none, `${pair} should not acquire an unsupported estimate`);
  }
  assert.deepEqual(transitOptions({ ...p(91), id: 112 }, p(0)), none);
  for (const bad of [null, {}, { ...p(0), id: '0' }, { ...p(0), lat: NaN }, { ...p(0), lon: Infinity }]) {
    assert.deepEqual(transitOptions(bad, p(91)), none);
  }
});

test('every generated result resolves to catalogue IDs, route relations, calls, and a rounded range', () => {
  for (const [key, row] of Object.entries(OPTIONS)) {
    const pair = Math.floor(Number(key) / 2);
    const a = Math.floor(pair / 128), b = pair % 128, rail = Number(key) % 2;
    assert.ok(p(a) && p(b) && a !== b);
    assert.ok(row.length === 5 || (rail && row.length === 8));
    const [low, high] = row;
    assert.ok(low > 0 && high > low && low % 5 === 0 && high % 5 === 0);
    for (let j = 2; j < row.length; j += 3) {
      const [relation, ref] = LINES[row[j]];
      assert.ok(Number.isSafeInteger(relation) && relation > 0 && ref);
      assert.ok(STOPS[row[j + 1]] && STOPS[row[j + 2]]);
      assert.notEqual(STOPS[row[j + 1]], STOPS[row[j + 2]]);
    }
    const option = journey(a, b)[rail ? 'train' : 'bus'];
    assert.equal(option.time, `~${low}–${high} min`);
    assert.match(option.sourceUrl, /^https:\/\/www\.openstreetmap\.org\/relation\/\d+$/);
    assert.match(option.detail, /walks.*waiting and riding/);
    assert.match(option.detail, /not a timetable.*© OpenStreetMap contributors/);
  }
});
