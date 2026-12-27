#!/usr/bin/env python3
"""Raw OpenStreetMap detail for the places that matter most (ODbL, (c) OpenStreetMap contributors).
usage: landmarks.py <out.json>   Coordinates are in the game's metres."""
import sys, json, time, math, urllib.request, urllib.parse
R, LON0, LAT0 = 6364600.0, 127.75, 26.25
def tm(lon, lat):
    lam = math.radians(lon - LON0); phi = math.radians(lat)
    return [round(R * math.atanh(math.cos(phi) * math.sin(lam)), 1), round(-R * (math.atan2(math.tan(phi), math.cos(lam)) - math.radians(LAT0)), 1)]
HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
def ask(q):
    for k in range(6):
        try:
            r = urllib.request.Request(HOSTS[k % 3], data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'ryukyu-world map build (github.com/cubechimp/rw)'})
            return json.load(urllib.request.urlopen(r, timeout=240))['elements']
        except Exception as e:
            print('retry', k, e, flush=True); time.sleep(12 + 10 * k)
    return []
KEEP = ('name', 'name:en', 'name:ja', 'building', 'building:part', 'height', 'min_height', 'building:levels', 'building:min_level', 'roof:shape', 'roof:height', 'roof:levels', 'roof:colour', 'building:colour', 'building:material', 'roof:material',
        'historic', 'tourism', 'natural', 'aeroway', 'barrier', 'man_made', 'leisure', 'amenity', 'wikidata', 'wikipedia', 'iata', 'ref', 'castle_type', 'surface', 'width', 'bridge', 'highway', 'layer', 'attraction', 'shop', 'start_date', 'disused', 'ruins', 'roof:direction', 'roof:orientation')
def pack(e):
    t = {k: v for k, v in e.get('tags', {}).items() if k in KEEP}; o = {'t': e['type'][0], 'id': e['id'], 'g': t}
    if 'lat' in e: o['p'] = tm(e['lon'], e['lat'])
    if 'geometry' in e: o['w'] = [tm(q['lon'], q['lat']) for q in e['geometry'] if q]
    if 'members' in e: o['m'] = [[m.get('role', ''), [tm(q['lon'], q['lat']) for q in m['geometry'] if q]] for m in e['members'] if m.get('geometry')]
    if 'center' in e: o['c'] = tm(e['center']['lon'], e['center']['lat'])
    return o
BOX = '(24.0,122.9,27.1,131.4)'; out = {}
def add(name, body, geom='geom', bbox=BOX):
    es = ask(f'[out:json][timeout:200];({body.replace("BOX", bbox)});out tags {geom};' if geom == 'center' else f'[out:json][timeout:200];({body.replace("BOX", bbox)});out {geom};')
    out[name] = [pack(e) for e in es]; print(name, len(es), flush=True); time.sleep(6)
add('beach', 'nwr["natural"="beach"]["name"]BOX;nwr["leisure"="beach_resort"]["name"]BOX;', 'center')
add('sights', 'nwr["wikidata"]["tourism"~"attraction|museum|aquarium|zoo|theme_park|viewpoint"]BOX;nwr["historic"~"castle|city_gate|monument|ruins|archaeological_site|tomb"]["name"]BOX;nwr["man_made"="lighthouse"]BOX;nwr["amenity"~"ferry_terminal"]["name"]BOX;nwr["leisure"~"stadium"]["name"]BOX;nwr["amenity"="place_of_worship"]["wikidata"]BOX;nwr["shop"="mall"]["name"]BOX;nwr["leisure"="park"]["wikidata"]BOX;nwr["man_made"="bridge"]["name"]BOX;nwr["tourism"="aquarium"]BOX;nwr["leisure"="marina"]["name"]BOX;', 'center')
add('aero', 'nwr["aeroway"~"aerodrome|terminal|runway|control_tower|apron|taxiway|jet_bridge|hangar"]BOX;')
add('towers', 'nwr["man_made"~"tower|water_tower|observatory"]["name"]BOX;nwr["tower:type"="observation"]BOX;')
Z = {'shuri': (26.2140, 127.7135, 26.2215, 127.7225), 'churaumi': (26.690, 127.873, 26.698, 127.882), 'naminoue': (26.2195, 127.6695, 26.2225, 127.6725), 'kencho': (26.2105, 127.6785, 26.2150, 127.6830), 'airport': (26.188, 127.638, 26.215, 127.660), 'mihama': (26.311, 127.752, 26.319, 127.761), 'arena': (26.330, 127.780, 26.338, 127.795),
     'shikina': (26.2025, 127.7125, 26.2060, 127.7180), 'katsuren': (26.3285, 127.8770, 26.3320, 127.8815), 'nakagusuku': (26.2820, 127.7990, 26.2870, 127.8050), 'nakijin': (26.6890, 127.9260, 26.6940, 127.9330), 'zakimi': (26.4065, 127.7400, 26.4095, 127.7435), 'peace': (26.0920, 127.7200, 26.0985, 127.7290), 'zanpa': (26.4385, 127.7110, 26.4430, 127.7190), 'okiworld': (26.1385, 127.7460, 26.1430, 127.7520)}
for k, b in Z.items():
    add('z_' + k, 'nwr["building"]BOX;nwr["building:part"]BOX;nwr["barrier"]BOX;nwr["historic"]BOX;nwr["man_made"]BOX;nwr["tourism"]BOX;nwr["leisure"]BOX;way["highway"~"steps|pedestrian"]BOX;', 'geom', str(b))
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items()})
