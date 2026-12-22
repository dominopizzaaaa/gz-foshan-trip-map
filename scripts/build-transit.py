#!/usr/bin/env python3
"""Build a small, directed, offline trip lookup. See data/transit/README.md.
Requires osmium (PyOsmium) at build time only. No API or timetable calls.
"""
import argparse
import heapq
import itertools
import json
import math
import re
from collections import defaultdict
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'data/transit'
ANCHORS = {int(k): v for k, v in json.loads((DIR / 'anchors.json').read_text()).items()}
# A named attraction is NOT a stop. Associate it with the pedestrian network first.
RADIUS = .90  # km, neighbourhood extract around each reviewed venue
WALKABLE = {'footway', 'pedestrian', 'path', 'steps', 'living_street', 'residential',
            'service', 'unclassified', 'tertiary', 'secondary', 'primary', 'road', 'corridor'}


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians((a[0] + b[0]) / 2)))


def centre(way):
    pts = [(n.lat, n.lon) for n in way.nodes]
    return tuple((min(axis) + max(axis)) / 2 for axis in zip(*pts))


def extract(pbf):
    fp = lambda types=osmium.osm.ALL: osmium.FileProcessor(str(pbf), types)
    ids = {int(anchor[0][1:]) for anchor in ANCHORS.values()}
    venues = {}
    for x in fp().with_locations('sparse_mem_array').with_filter(osmium.filter.IdFilter(ids)):
        for i, (obj, name, *_) in ANCHORS.items():
            if obj == x.type_str() + str(x.id):
                if x.tags.get('name') != name:
                    raise ValueError(f'Anchor {i}: recheck {obj} and its name before publishing')
                venues[i] = (x.location.lat, x.location.lon) if x.is_node() else centre(x)
    assert venues.keys() == ANCHORS.keys(), 'A reviewed anchor has gone missing'

    routes, areas, groups = {}, {}, {}
    needed = set()
    for r in fp(osmium.osm.RELATION):
        t = r.tags
        if t.get('public_transport') == 'stop_area_group':
            groups[r.id] = [m.ref for m in r.members if m.type == 'r']
        if t.get('public_transport') == 'stop_area':
            areas[r.id] = [m.ref for m in r.members if m.type == 'n']
            needed.update(areas[r.id])
        mode, ref = t.get('route'), t.get('ref', '')
        metro = t.get('network') in ('广州地铁', '佛山地铁') and (mode == 'subway' or (mode == 'light_rail' and ref == 'APM'))
        # Only ordinary directed daytime buses. Never treat a master, geometry-only
        # relation, national coach, night, express, peak-only or sightseeing route as service.
        bus = mode == 'bus' and re.fullmatch(r'[BKG佛番南]?\d{1,3}(?:路)?', ref) and not re.search(
            '夜|高峰|快线|快车|旅游|观光|节假|定制|短线|专线|区间|临时|学生', t.get('name', ''))
        if t.get('type') != 'route' or not (bus or metro) or t.get('access') in ('private', 'no'):
            continue
        nodes = [(m.ref, m.role) for m in r.members if m.type == 'n']
        kind = 'stop' if metro or not any(role.startswith('platform') for _, role in nodes) else 'platform'
        if any(m.type != 'n' and m.role.startswith(kind) for m in r.members):
            continue  # Don't silently bridge an unsupported type of stop.
        seq = [(n, role) for n, role in nodes if role in (kind, kind + '_entry_only', kind + '_exit_only')]
        # This older Chancheng relation lists the direction in its name rather
        # than roles. Manually audited first/last calls; one extraneous Guicheng
        # node AFTER its named terminus must never become an onward service.
        if r.id == 14632086 and t.get('name') == '140路（桂城员工村-南风古灶）':
            if len(nodes) >= 30 and nodes[0][0] == 10057392547 and nodes[29][0] == 6369744373:
                seq = [(n, 'platform') for n, _ in nodes[:30]]
                routes[r.id] = (False, '140', seq)
                needed.update(n for n, _ in seq)
            continue
        if len(seq) < 2:
            continue
        if bus and not (t.get('from') and t.get('to')) and not re.search('→|->|往', t.get('name', '')):
            continue
        routes[r.id] = (bool(metro), ref.removesuffix('路'), seq)
        needed.update(n for n, _ in seq)

    coords, names, entrances = {}, {}, set()
    for n in fp(osmium.osm.NODE).with_filter(osmium.filter.IdFilter(needed)):
        lat, lon = n.location.lat, n.location.lon
        if not (22.7 <= lat <= 23.4 and 112.96 <= lon <= 113.49):
            continue
        coords[n.id] = (lat, lon)
        if n.tags.get('railway') == 'subway_entrance' or n.tags.get('public_transport') == 'entrance':
            if n.tags.get('access') not in ('no', 'private'):
                entrances.add(n.id)
        names[n.id] = n.tags.get('name:en') or n.tags.get('name')

    # Clip routes in runs, never joining separated fragments of a route or filling
    # absent stops. Service instances and opposite directions remain separate.
    segments = []
    for rid, (rail, ref, seq) in routes.items():
        for valid, group in itertools.groupby(seq, key=lambda nr: bool(names.get(nr[0]))):
            block = list(group)
            if valid and len(block) > 1 and all(.005 < km(coords[a], coords[b]) < (9 if rail else 4)
                                               for (a, _), (b, _) in zip(block, block[1:])):
                segments.append((rid, rail, ref, block))
    railstops = {n for _, rail, _, seq in segments if rail for n, _ in seq}
    busstops = {n for _, rail, _, seq in segments if not rail for n, _ in seq}
    station, entry = {}, defaultdict(set)
    # Change lines only inside mapped stop areas / stop-area groups. A shared
    # name, nearby positions or crossing lines alone are NOT an interchange.
    area_group = {aid: gid for gid, members in groups.items() for aid in members}
    for aid, nodes in areas.items():
        for n in railstops.intersection(nodes):
            station[n] = area_group.get(aid, aid)
            entry[n].update(entrances.intersection(nodes))

    graph, street = defaultdict(list), {}
    # Filter whole ways using neighborhood grid cells. Keeping complete intersecting
    # ways preserves bridge connections; a strict search limit still bounds walks.
    cell = lambda xy: (math.floor(xy[0] * 100), math.floor(xy[1] * 100))
    near = {(x + dx, y + dy) for xy in venues.values() for x, y in [cell(xy)]
            for dx in range(-2, 3) for dy in range(-2, 3)}
    for w in fp(osmium.osm.NODE | osmium.osm.WAY).with_locations('sparse_mem_array').with_filter(osmium.filter.KeyFilter('highway')):
        if not w.is_way() or w.tags.get('highway') not in WALKABLE or w.tags.get('area') == 'yes':
            continue
        if w.tags.get('foot', w.tags.get('access', 'yes')) in ('no', 'private', 'customers', 'permit') or w.tags.get('construction'):
            continue
        if not w.nodes or cell((w.nodes[0].lat, w.nodes[0].lon)) not in near:
            continue
        last = None
        for nd in w.nodes:
            pt = (nd.lat, nd.lon)
            street[nd.ref] = pt
            if last is not None:
                weight = km(street[last], pt)
                graph[last].append((nd.ref, weight))
                graph[nd.ref].append((last, weight))
            last = nd.ref

    buckets = defaultdict(list)
    for n, (lat, lon) in street.items():
        buckets[math.floor(lat * 1000), math.floor(lon * 1000)].append(n)

    def snap(pt, limit):
        x, y = (math.floor(v * 1000) for v in pt)
        d, n = min(((km(pt, street[n]), n) for dx in range(-2, 3) for dy in range(-2, 3)
                    for n in buckets[x + dx, y + dy]), default=(math.inf, None))
        return (n, d) if d <= limit else (None, math.inf)

    def neighbourhood(pt):
        n, initial = snap(pt, .100)  # short venue-to-street connector only
        dist = {n: initial} if n else {}
        queue = [(initial, n)] if n else []
        while queue:
            d, nd = heapq.heappop(queue)
            if d != dist[nd]:
                continue
            for nxt, weight in graph[nd]:
                new = d + weight
                if new <= RADIUS and new < dist.get(nxt, math.inf):
                    dist[nxt] = new
                    heapq.heappush(queue, (new, nxt))
        return dist

    stop_snap = {s: snap(coords[s], .055) for s in busstops | entrances}
    access = {}
    for i, xy in sorted(venues.items()):
        dist = neighbourhood(xy)
        def walk(s):
            nd, d = stop_snap[s]
            return d + dist.get(nd, math.inf)
        bus = {s: walk(s) for s in busstops if km(coords[s], xy) < .5 and walk(s) <= .55}
        rail = {}
        for s in railstops:
            if km(coords[s], xy) > 1.5:
                continue
            d = min((walk(e) for e in entry[s]), default=math.inf)
            if d <= RADIUS:
                rail[s] = d
        access[i] = (bus, rail)
    return venues, names, coords, segments, station, access


def build(venues, names, coords, segments, station, access):
    # All riding distances follow the ordered route's calls. The model purposely
    # does not purport to know train schedules, real road alignment or traffic.
    def ride(seq, start, rail):
        d = 0
        for end in range(start + 1, len(seq)):
            n, role = seq[end]
            d += km(coords[seq[end - 1][0]], coords[n])
            if role.endswith('entry_only'):
                continue
            count = end - start
            if rail:
                lo, hi = d * 1.05 * 60 / 56 + .30 * count, d * 1.20 * 60 / 37 + .55 * count
            else:
                lo, hi = d * 1.12 * 60 / 25 + .30 * count, d * 1.45 * 60 / 16 + .60 * count
            yield n, d, lo, hi

    # Reverse stop index; bounded two-boardings search. No transfer between buses.
    runs = defaultdict(list)
    for idx, (_, _, _, seq) in enumerate(segments):
        for j, (s, role) in enumerate(seq[:-1]):
            if not role.endswith('exit_only'):
                runs[s].append((idx, j))
    inter = defaultdict(set)
    for s, key in station.items():
        inter[key].add(s)

    table, used_routes, used_names = {}, [], []
    def intern(pool, value):
        if value not in pool:
            pool.append(value)
        return pool.index(value)

    for i, (bus_in, rail_in) in access.items():
        best = {}
        for is_rail, origins in enumerate((bus_in, rail_in)):
            targets = defaultdict(list)
            for k, both in access.items():
                if i == k or km(venues[i], venues[k]) < .65:
                    continue  # neighbouring doors: don't manufacture a transit ride
                for s, walk_out in both[is_rail].items():
                    targets[s].append((k, walk_out))

            # A state is a real boarding on a direction-specific relation. Preserve
            # that relation until alighting; don't merge branches at common stops.
            def leg(board, idx, h, walk_in, prev=None):
                rid, rail, ref, seq = segments[idx]
                if rail != bool(is_rail):
                    return
                for end, ridden, lo, hi in ride(seq, h, rail):
                    if prev:
                        proute, pd, pl, ph = prev
                        route = proute + [(rid, ref, board, end)]
                        ride_km, low, high = pd + ridden, pl + lo + 5, ph + hi + 15
                    else:
                        route = [(rid, ref, board, end)]
                        ride_km, low, high = ridden, lo, hi
                    for dest, walk_out in targets[end]:
                        walk_km = walk_in + walk_out
                        # Include walk access on both ends, a daytime waiting budget
                        # and (rail only) entry, security and exit circulation.
                        l = low + walk_km * 60 / 4.8 + (6 if rail else 3)
                        u = high + walk_km * 60 / 3.3 + (18 if rail else 18)
                        if walk_km > 1.2 * km(venues[i], venues[dest]) or ride_km > 3.1 * km(venues[i], venues[dest]):
                            continue  # endpoint walking dominates or a major detour
                        score = (l + u) / 2
                        key = (dest, is_rail)
                        if key not in best or score < best[key][0]:
                            best[key] = (score, l, u, route)
                    if rail and not prev and end in station and ridden >= .45:
                        for s in sorted(inter[station[end]]):
                            if km(coords[end], coords[s]) > .42:
                                continue
                            for idx2, h2 in runs[s]:
                                if segments[idx2][1] and ref != segments[idx2][2]:
                                    leg(s, idx2, h2, walk_in, (route, ridden, lo, hi))

            for s, d in sorted(origins.items()):
                for idx, h in runs[s]:
                    leg(s, idx, h, d)
        for (dest, rail), (_, lo, hi, path) in sorted(best.items()):
            # Target/mode key is unique and cheap to index even on older phones.
            key = (i * 128 + dest) * 2 + rail
            row = [max(5, 5 * math.floor(lo / 5)), 5 * math.ceil(hi / 5)]
            for rid, ref, a, b in path:
                row.extend([intern(used_routes, [rid, ref]), intern(used_names, names[a]), intern(used_names, names[b])])
            table[key] = row
    return table, used_routes, used_names


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('extract', type=Path)
    args = parser.parse_args()
    venues, names, coords, routes, groups, access = extract(args.extract)
    table, lines, stops = build(venues, names, coords, routes, groups, access)
    js = '// Generated by scripts/build-transit.py. © OpenStreetMap contributors, ODbL 1.0.\n'
    for key, data in [('LINES', lines), ('STOPS', stops), ('MEET', {i: v[2] for i, v in ANCHORS.items() if len(v) > 2}), ('OPTIONS', table)]:
        js += f'export const {key}=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (DIR / 'options.js').write_text(js)
    print(f'{len(venues)} venues, {len(lines)} used directed routes, {len(table)} mode estimates, {len(js.encode()):,} bytes')
    for i in (2, 7, 32, 42, 51, 52, 91, 92, 95, 102, 103, 104):
        print(i, venues[i], len(access[i][0]), 'bus platforms;', len(access[i][1]), 'rail stops within walk limits')
