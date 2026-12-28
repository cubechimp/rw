#!/usr/bin/env python3
"""What lies between the buildings: parks, woods, fields, courts, car parks, trees, hedges, fences; and every convenience store.
usage: land.py <site/world.json> <region.osm.pbf> <outdir>    (c) OpenStreetMap contributors, ODbL. Coordinates are game metres."""
import sys, json, math, os, collections
import osmium
W = json.load(open(sys.argv[1])); OUT = sys.argv[3]; os.makedirs(OUT, exist_ok=True); R, LON0, LAT0 = W['proj']['R'], W['proj']['lon0'], W['proj']['lat0']
def tm(p):
    lam = math.radians(p[0] - LON0); phi = math.radians(p[1]); return (R * math.atanh(math.cos(phi) * math.sin(lam)), -R * (math.atan2(math.tan(phi), math.cos(lam)) - math.radians(LAT0)))
def ok(p): return 24 < p[1] < 27.1 and 122.9 < p[0] < 131.4
def cls(t):
    g = t.get
    le, na, lu, am, hw = g('leisure'), g('natural'), g('landuse'), g('amenity'), g('highway')
    if le in ('pitch', 'track', 'playground', 'swimming_pool', 'golf_course', 'park', 'garden', 'nature_reserve', 'dog_park', 'stadium', 'sports_centre', 'marina', 'schoolyard'): return le
    if na in ('wood', 'scrub', 'grassland', 'heath', 'sand', 'bare_rock', 'scree', 'wetland', 'water', 'tree_group', 'shrubbery', 'cliff', 'beach', 'mud', 'shingle', 'rock'): return na
    if lu in ('forest', 'grass', 'meadow', 'farmland', 'farmyard', 'orchard', 'greenhouse_horticulture', 'cemetery', 'recreation_ground', 'village_green', 'construction', 'brownfield', 'greenfield', 'industrial', 'commercial', 'retail', 'residential', 'reservoir', 'basin', 'quarry', 'landfill', 'military', 'plant_nursery', 'flowerbed', 'allotments', 'religious', 'education', 'port', 'railway', 'garages', 'depot'): return lu
    if am in ('parking', 'school', 'kindergarten', 'university', 'college', 'hospital', 'grave_yard', 'place_of_worship', 'fuel', 'marketplace', 'bus_station'): return am
    if hw in ('pedestrian', 'rest_area', 'platform') or (hw and g('area') == 'yes'): return 'plaza'
    if g('man_made') in ('pier', 'breakwater', 'courtyard', 'groyne') and (g('area') == 'yes' or g('man_made') == 'courtyard'): return g('man_made')
    return None
LINE = {'barrier': {'hedge', 'fence', 'wall', 'guard_rail', 'retaining_wall', 'city_wall'}, 'natural': {'tree_row', 'cliff'}, 'man_made': {'breakwater', 'groyne', 'pier', 'embankment'}, 'highway': {'footway', 'path', 'steps', 'pedestrian', 'track', 'cycleway'}, 'waterway': {'river', 'stream', 'canal', 'drain', 'ditch'}}
POINT = {'natural': {'tree', 'shrub', 'rock', 'stone'}, 'amenity': {'bench', 'vending_machine', 'toilets', 'shelter', 'drinking_water', 'fountain', 'bbq', 'waste_basket', 'bicycle_parking', 'clock', 'post_box', 'telephone', 'fuel'}, 'leisure': {'picnic_table', 'playground', 'fitness_station'}, 'highway': {'street_lamp', 'bus_stop', 'traffic_signals', 'crossing'}, 'playground': None, 'man_made': {'flagpole', 'water_tower', 'mast', 'communications_tower', 'water_tank', 'storage_tank'}, 'tourism': {'artwork', 'picnic_site', 'information'}, 'historic': {'memorial', 'monument', 'wayside_shrine', 'tomb'}}
def kind(t, table):
    for k, s in table.items():
        v = t.get(k)
        if v and (s is None or v in s): return v if k != 'playground' else 'pg_' + v
def simp(p, tol):
    if len(p) < 3: return p
    a, b = p[0], p[-1]; dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz); m, k = 0, 0
    for i in range(1, len(p) - 1):
        q = p[i]; d = abs((q[0] - a[0]) * dz - (q[1] - a[1]) * dx) / l if l > 1e-6 else math.dist(q, a)
        if d > m: m, k = d, i
    return [a, b] if m <= tol else simp(p[:k + 1], tol)[:-1] + simp(p[k:], tol)
sys.setrecursionlimit(20000)
def enc(p):      # half-metre steps, first point absolute
    o = []; x = z = 0
    for q in p:
        a, b = round(q[0] * 2), round(q[1] * 2)
        if o and a == x and b == z: continue
        o += [a - x, b - z]; x, z = a, b
    return o
A, L, P, K = [], [], [], []; src = sys.argv[2]; rel = []; need = {}
for o in osmium.FileProcessor(src, osmium.osm.RELATION).with_filter(osmium.filter.EmptyTagFilter()):
    t = {k.k: k.v for k in o.tags}
    if t.get('type') == 'multipolygon' and cls(t): m = [(x.ref, x.role) for x in o.members if x.type == 'w']; rel.append((t, m)); need.update({q[0]: None for q in m})
def extra(t): return {k: t[k] for k in ('sport', 'surface', 'name', 'crop', 'trees', 'leaf_type', 'height', 'access', 'wetland', 'water', 'parking', 'fence_type', 'width', 'religion', 'building', 'tunnel', 'covered', 'layer', 'intermittent') if k in t}
def konbini(t, c):
    n = ' '.join(t.get(k, '') for k in ('brand', 'brand:en', 'name', 'name:en', 'operator')); l = n.lower(); b = 'L' if 'lawson' in l or 'ローソン' in n else '7' if '7-eleven' in l or 'seven' in l or 'セブン' in n or '7-11' in l else 'F' if 'family' in l or 'ファミリーマート' in n else ''
    if b and t.get('amenity') != 'atm': K.append([b, round(c[0], 1), round(c[1], 1), t.get('name', ''), t.get('branch', ''), t.get('addr:full', ''), t.get('phone', '')])
for o in osmium.FileProcessor(src).with_locations():
    if o.is_node():
        if not len(o.tags) or not ok((o.lon, o.lat)): continue
        t = {k.k: k.v for k in o.tags}
        if t.get('shop') == 'convenience': konbini(t, tm((o.lon, o.lat)))
        k = kind(t, POINT)
        if k: c = tm((o.lon, o.lat)); P.append([k, round(c[0], 1), round(c[1], 1), t.get('species', '') or t.get('genus', '') or t.get('leaf_type', '')])
    elif o.is_way():
        nd = o.id in need
        if not nd and not len(o.tags): continue
        p = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
        if len(p) < 2 or not ok(p[0]): continue
        q = [tm(c) for c in p]
        if nd: need[o.id] = q
        t = {k.k: k.v for k in o.tags}
        if not t: continue
        if t.get('shop') == 'convenience': konbini(t, (sum(c[0] for c in q) / len(q), sum(c[1] for c in q) / len(q)))
        c = cls(t) if p[0] == p[-1] and len(p) > 3 else None
        if c: A.append((c, extra(t), [q[:-1]], []))
        k = kind(t, LINE)
        if k and not (c == 'plaza'): L.append((k, extra(t), q))
for t, m in rel:
    def rings(role):
        seg = [list(need[r]) for r, ro in m if need.get(r) and (ro == 'inner') == (role == 'inner')]; out = []
        while seg:
            r = seg.pop(0); go = True
            while go and r[0] != r[-1]:
                go = False
                for i, s in enumerate(seg):
                    if s[0] == r[-1]: r += s[1:]
                    elif s[-1] == r[-1]: r += s[::-1][1:]
                    else: continue
                    seg.pop(i); go = True; break
            if len(r) > 3: out.append(r[:-1] if r[0] == r[-1] else r)
        return out
    o = rings('outer')
    if o: A.append((cls(t), extra(t), o, rings('inner')))
C = collections.Counter(a[0] for a in A); print('areas', len(A), C.most_common(90)); print('lines', len(L), collections.Counter(a[0] for a in L)); print('points', len(P), collections.Counter(a[0] for a in P)); print('sports', collections.Counter(a[1].get('sport') for a in A if a[0] == 'pitch').most_common(40)); print('konbini', len(K), collections.Counter(k[0] for k in K))
json.dump(dict(a=[[k, e, [enc(simp(r + [r[0]], .6)[:-1]) for r in o], [enc(simp(r + [r[0]], .6)[:-1]) for r in i]] for k, e, o, i in A], l=[[k, e, enc(simp(q, .4))] for k, e, q in L], p=P, k=K), open(OUT + '/land.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('bytes', os.path.getsize(OUT + '/land.json'))
