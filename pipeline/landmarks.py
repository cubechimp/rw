#!/usr/bin/env python3
"""Raw OpenStreetMap detail for the places that matter most (ODbL, (c) OpenStreetMap contributors).
usage: landmarks.py <out.json> <region.osm.pbf>   Coordinates are in the game's metres."""
import sys, json, math
import osmium
R, LON0, LAT0 = 6364600.0, 127.75, 26.25
def tm(lon, lat):
    lam = math.radians(lon - LON0); phi = math.radians(lat)
    return [round(R * math.atanh(math.cos(phi) * math.sin(lam)), 1), round(-R * (math.atan2(math.tan(phi), math.cos(lam)) - math.radians(LAT0)), 1)]
KEEP = ('name', 'name:en', 'name:ja', 'building', 'building:part', 'height', 'min_height', 'building:levels', 'building:min_level', 'roof:shape', 'roof:height', 'roof:levels', 'roof:colour', 'building:colour', 'building:material', 'roof:material',
        'historic', 'tourism', 'natural', 'aeroway', 'barrier', 'man_made', 'leisure', 'amenity', 'wikidata', 'wikipedia', 'iata', 'ref', 'castle_type', 'surface', 'width', 'bridge', 'highway', 'layer', 'attraction', 'shop', 'start_date', 'disused', 'ruins', 'roof:direction', 'roof:orientation')
Z = {'shuri': (26.2140, 127.7135, 26.2215, 127.7225), 'churaumi': (26.690, 127.873, 26.698, 127.882), 'naminoue': (26.2195, 127.6695, 26.2225, 127.6725), 'kencho': (26.2105, 127.6785, 26.2150, 127.6830), 'airport': (26.188, 127.638, 26.215, 127.660), 'mihama': (26.311, 127.752, 26.319, 127.761), 'arena': (26.330, 127.780, 26.338, 127.795),
     'shikina': (26.2025, 127.7125, 26.2060, 127.7180), 'katsuren': (26.3285, 127.8770, 26.3320, 127.8815), 'nakagusuku': (26.2820, 127.7990, 26.2870, 127.8050), 'nakijin': (26.6890, 127.9260, 26.6940, 127.9330), 'zakimi': (26.4065, 127.7400, 26.4095, 127.7435), 'peace': (26.0920, 127.7200, 26.0985, 127.7290), 'zanpa': (26.4385, 127.7110, 26.4430, 127.7190), 'okiworld': (26.1385, 127.7460, 26.1430, 127.7520)}

out = {k: [] for k in ['beach', 'sights', 'aero', 'towers'] + ['z_' + k for k in Z]}
SIGHT = {'tourism': {'attraction', 'museum', 'aquarium', 'zoo', 'theme_park', 'viewpoint'}, 'historic': {'castle', 'city_gate', 'monument', 'ruins', 'archaeological_site', 'tomb'}, 'man_made': {'lighthouse', 'bridge'}, 'amenity': {'ferry_terminal', 'place_of_worship'}, 'leisure': {'stadium', 'park', 'marina'}, 'shop': {'mall'}}
AERO = {'aerodrome', 'terminal', 'runway', 'control_tower', 'apron', 'taxiway', 'jet_bridge', 'hangar'}
def zone(t): return any(k in t for k in ('building', 'building:part', 'barrier', 'historic', 'man_made', 'tourism', 'leisure')) or t.get('highway') in ('steps', 'pedestrian')
def groups(t, lon, lat):
    g = []
    if 'name' in t and (t.get('natural') == 'beach' or t.get('leisure') == 'beach_resort'): g.append('beach')
    if ('name' in t or t.get('man_made') == 'lighthouse') and any(t.get(k) in v for k, v in SIGHT.items()) and (t.get('amenity') != 'place_of_worship' and t.get('leisure') != 'park' or 'wikidata' in t): g.append('sights')
    if t.get('aeroway') in AERO: g.append('aero')
    if 'name' in t and (t.get('man_made') in ('tower', 'water_tower', 'observatory') or t.get('tower:type') == 'observation'): g.append('towers')
    if zone(t):
        for k, b in Z.items():
            if b[0] <= lat <= b[2] and b[1] <= lon <= b[3]: g.append('z_' + k)
    return g
def put(kind, o, lonlat, parts=None):
    t = dict((x.k, x.v) for x in o.tags); lon = sum(p[0] for p in lonlat) / len(lonlat); lat = sum(p[1] for p in lonlat) / len(lonlat)
    if not (24.0 < lat < 27.1 and 122.9 < lon < 131.4): return
    g = groups(t, lon, lat)
    if not g: return
    e = {'t': kind, 'id': o.id, 'g': {k: v for k, v in t.items() if k in KEEP}, 'c': tm(lon, lat)}
    if kind == 'w': e['w'] = [tm(*p) for p in lonlat]
    if parts: e['m'] = parts
    for k in g:
        q = e if k[0] == 'z' or k == 'aero' else {a: v for a, v in e.items() if a not in ('w', 'm')}; out[k].append(q)
src = sys.argv[2]; ways = {}; rels = []
for o in osmium.FileProcessor(src, osmium.osm.RELATION).with_filter(osmium.filter.EmptyTagFilter()):
    t = dict((x.k, x.v) for x in o.tags)
    if zone(t) or 'aeroway' in t or t.get('natural') == 'beach': rels.append((o.id, [(m.ref, m.role) for m in o.members if m.type == 'w'], t)); ways.update({m.ref: None for m in o.members if m.type == 'w'})
class Fake:
    def __init__(s, i, t): s.id = i; s.tags = [type('K', (), {'k': k, 'v': v}) for k, v in t.items()]
for o in osmium.FileProcessor(src).with_locations():
    if o.is_node():
        if len(o.tags): put('n', o, [(o.lon, o.lat)])
    elif o.is_way():
        need = o.id in ways
        if not need and not len(o.tags): continue
        P = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
        if not P: continue
        if need: ways[o.id] = P
        if len(o.tags): put('w', o, P)
for i, ms, t in rels:
    P = [(r, ways[w]) for w, r in ms if ways.get(w)]; al = [q for _, w in P for q in w]
    if al: put('r', Fake(i, t), al, [[r, [tm(*q) for q in w]] for r, w in P])
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items()})
