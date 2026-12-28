#!/usr/bin/env python3
"""Cuts the land cover, park detail, building detail and convenience stores into the game's 768 m tiles, bundled 24 x 24.
usage: tiles.py <land.json> <bldg.json> <outdir>    Map data (c) OpenStreetMap contributors, ODbL. Tile-local coordinates in fifths of a metre."""
import sys, json, math, os, collections, re
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
from shapely.validation import make_valid
D = json.load(open(sys.argv[1])); BL = json.load(open(sys.argv[2])); OUT = sys.argv[3]; os.makedirs(OUT, exist_ok=True); S = 768; G = 24
T = collections.defaultdict(lambda: dict(a=[], l=[], p=[], k=[], b=[]))
# ground classes, drawn in this order (big background areas first): see land.js
C = dict(industrial=1, commercial=1, retail=1, port=1, depot=1, garages=1, railway=1, bus_station=1, marketplace=1, pier=1, breakwater=1, hospital=1, fuel=2, parking=2, school=3, kindergarten=3, university=3, college=3, education=3, schoolyard=3, park=4, garden=4, grass=4, village_green=4, recreation_ground=4, grassland=4, meadow=4, dog_park=4, flowerbed=4, sports_centre=4, stadium=4, greenfield=5, brownfield=6, construction=6, landfill=6, quarry=6,
 wood=7, forest=7, nature_reserve=0, scrub=8, heath=8, shrubbery=8, tree_group=7, farmland=9, allotments=9, plant_nursery=9, farmyard=6, orchard=10, greenhouse_horticulture=6, cemetery=11, grave_yard=11, pitch=12, track=13, playground=14, water=15, reservoir=15, basin=15, swimming_pool=16, golf_course=17, sand=18, beach=18, shingle=18, bare_rock=19, rock=19, scree=19, cliff=19, wetland=20, mud=20, plaza=21, courtyard=21, place_of_worship=22, religious=22)
ORDER = [1, 3, 5, 4, 17, 6, 22, 7, 8, 10, 9, 20, 18, 19, 11, 2, 21, 14, 13, 12, 15, 16]
SPORT = dict(tennis=1, basketball=2, soccer=3, futsal=3, american_football=3, baseball=4, softball=4, gateball=5, multi=6, skateboard=7, beachvolleyball=8, volleyball=2, running=9, athletics=9)
LN = dict(hedge=1, wall=2, fence=3, guard_rail=4, tree_row=5, retaining_wall=2, city_wall=2, stream=6, river=6, canal=6, drain=7, ditch=7, steps=8)
PT = {k: i + 1 for i, k in enumerate(['tree', 'shrub', 'rock', 'stone', 'bench', 'vending_machine', 'toilets', 'shelter', 'drinking_water', 'fountain', 'bicycle_parking', 'clock', 'post_box', 'telephone', 'picnic_table', 'playground', 'fitness_station', 'street_lamp', 'flagpole', 'water_tower', 'mast', 'storage_tank', 'artwork', 'memorial', 'monument', 'wayside_shrine', 'tomb', 'pg_swing', 'pg_slide', 'pg_structure', 'pg_climbingframe', 'pg_seesaw', 'pg_springy', 'waste_basket', 'information', 'fuel'])}
def dec(f):
    o = []; x = z = 0
    for i in range(0, len(f), 2): x += f[i]; z += f[i + 1]; o.append((x / 2, z / 2))
    return o
def enc(p, tx, tz):
    o = []; x = z = 0
    for q in p:
        a, b = round((q[0] - tx * S) * 5), round((q[1] - tz * S) * 5)
        if len(o) and a == x and b == z: continue
        o += [a - x, b - z]; x, z = a, b
    return o
def polys(g):
    if g.is_empty: return
    if g.geom_type == 'Polygon': yield g
    elif hasattr(g, 'geoms'):
        for q in g.geoms: yield from polys(q)
bad = 0; fill = []
for k, e, o, inn in D['a']:
    c = C.get(k)
    if not c: continue
    s = 0
    if c == 12: s = SPORT.get((e.get('sport') or '').split(';')[0], 0); s += 10 if re.search('grass|turf', e.get('surface', '')) else 20 if re.search('clay|dirt|earth|sand|ground|compacted|fine_gravel', e.get('surface', '')) else 0
    if c == 2: s = 1 if e.get('parking') in ('multi-storey', 'underground', 'rooftop') else 0
    if s == 1 and c == 2: continue
    if c == 9: s = {'sugarcane': 1, 'sugar_cane': 1, 'pineapple': 2, 'rice': 3}.get(e.get('crop', ''), 0)
    if c == 20: s = 1 if e.get('wetland') == 'mangrove' else 0
    for r in o:
        r = dec(r)
        if len(r) < 3: continue
        g = Polygon(r)
        if not g.is_valid: g = make_valid(g)
        for h in inn:
            h = dec(h)
            if len(h) > 2:
                H = Polygon(h); H = H if H.is_valid else make_valid(H)
                if g.intersects(H): g = g.difference(H)
        if g.area < 6: continue
        if g.area > 4e7 and c in (7, 4): pass
        x0, z0, x1, z1 = g.bounds; whole = round(g.area)
        for tx in range(math.floor(x0 / S), math.floor(x1 / S) + 1):
            for tz in range(math.floor(z0 / S), math.floor(z1 / S) + 1):
                q = g if tx * S <= x0 and tz * S <= z0 and x1 <= (tx + 1) * S and z1 <= (tz + 1) * S else g.intersection(box(tx * S, tz * S, (tx + 1) * S, (tz + 1) * S))
                for w in polys(q):
                    if w.area < 4: continue
                    T[(tx, tz)]['a'].append((ORDER.index(c), -whole, [c, s, enc(list(w.exterior.coords)[:-1], tx, tz)] + [enc(list(i.coords)[:-1], tx, tz) for i in w.interiors if Polygon(i).area > 12]))
hid = 0
for k, e, f in D['l']:
    c = LN.get(k)
    if not c: continue
    if c in (6, 7) and (e.get('tunnel', 'no') != 'no' or e.get('covered', 'no') != 'no' or str(e.get('layer', '0')).startswith('-')): hid += 1; continue      # underground: nothing to see
    r = dec(f)
    if len(r) < 2: continue
    try: h = float(re.sub('[^0-9.]', '', e.get('height', '')) or 0)
    except ValueError: h = 0
    if k == 'retaining_wall': h = h or 1.2
    w = {'river': 8, 'canal': 5, 'stream': 2.5}.get(k, 0)
    try: w = float(e.get('width', w)) if c == 6 else w
    except ValueError: pass
    g = LineString(r); x0, z0, x1, z1 = g.bounds
    for tx in range(math.floor(x0 / S), math.floor(x1 / S) + 1):
        for tz in range(math.floor(z0 / S), math.floor(z1 / S) + 1):
            q = g.intersection(box(tx * S, tz * S, (tx + 1) * S, (tz + 1) * S))
            for ln in ([q] if q.geom_type == 'LineString' else getattr(q, 'geoms', [])):
                if ln.geom_type == 'LineString' and ln.length > .8: T[(tx, tz)]['l'].append([c, round((w if c == 6 else h) * 10)] + enc(ln.coords, tx, tz))
key = lambda x, z: (math.floor(x / S), math.floor(z / S))
for k, x, z, sp in D['p']:
    c = PT.get(k)
    if c: a = key(x, z); s = 1 if re.search('palm|Roystonea|Livistona|Cocos|Washingtonia|Phoenix', sp, re.I) else 2 if re.search('Ficus', sp, re.I) else 0; T[a]['p'].append([c, round((x - a[0] * S) * 5), round((z - a[1] * S) * 5)] + ([s] if s else []))
seen = []; nk = 0
for b, x, z, n, br, ad, ph in sorted(D['k'], key=lambda q: -len(q[3])):
    if any(abs(q[0] - x) < 45 and abs(q[1] - z) < 45 and q[2] == b for q in seen): continue
    seen.append((x, z, b)); a = key(x, z); nk += 1; T[a]['k'].append(['F7L'.index(b), round(x - a[0] * S, 1), round(z - a[1] * S, 1), n, ph])
# what is known about single buildings
USE = lambda t: 13 if t.get('shop') == 'convenience' else 5 if t.get('building') in ('apartments', 'hotel') or t.get('tourism') in ('hotel', 'motel', 'hostel') else 6 if t.get('building') in ('school', 'university', 'kindergarten', 'college') or t.get('amenity') in ('school', 'kindergarten') else 7 if t.get('building') == 'hospital' or t.get('amenity') in ('hospital', 'townhall', 'community_centre', 'library') else 8 if t.get('building') in ('warehouse', 'industrial', 'hangar', 'garage', 'garages', 'barn', 'farm_auxiliary', 'shed') or t.get('leisure') == 'sports_hall' else 3 if t.get('building') in ('office', 'commercial', 'public', 'government') or t.get('office') else 4 if t.get('building') in ('retail', 'supermarket') or t.get('shop') else 0
COL = dict(white=0xffffff, gray=0x9a9a9a, grey=0x9a9a9a, black=0x2a2a2a, red=0xc8402c, pink=0xf2b6bc, brown=0x8a5a3c, beige=0xe8dcc0, blue=0x4a78b8, green=0x5a9a5a, yellow=0xf0d060, orange=0xe88a3a)
def col(v): return -1 if not v else int(v[1:], 16) if re.fullmatch('#[0-9a-fA-F]{6}', v) else COL.get(v.lower(), -1)
SH = dict(hipped=1, pyramidal=1, gabled=1, skillion=0, flat=2); parts = 0
for t, p in BL:
    x = sum(q[0] for q in p) / len(p); z = sum(q[1] for q in p) / len(p); g = Polygon(p)
    if g.is_valid and not g.contains(g.centroid): c = g.representative_point(); x, z = c.x, c.y
    f = lambda k: float(re.sub('[^0-9.]', '', (t.get(k) or '').split(';')[0]) or 0) if re.search('[0-9]', t.get(k) or '') else 0
    h = f('height') or f('building:levels') * 3.2 + (.6 if f('building:levels') else 0); a = key(x, z); ty = {'greenhouse': 1, 'roof': 2, 'carport': 2, 'canopy': 2}.get(t.get('building'), 0) or (3 if t.get('building') in ('house', 'detached') else 4 if t.get('building') in ('temple', 'shrine') or t.get('amenity') == 'place_of_worship' and t.get('religion') in ('shinto', 'buddhist', 'ryukyuan', 'taoist') else 5 if t.get('building') in ('church', 'chapel') or t.get('religion') == 'christian' else 0)
    u = USE(t); r = SH.get(t.get('roof:shape'), 0); rc, wc = col(t.get('roof:colour')), col(t.get('building:colour'))
    if t.get('roof:material') == 'roof_tiles' and rc < 0: rc = 0xc8603a
    if h or ty or u or r or rc >= 0 or wc >= 0: T[a]['b'].append([round((x - a[0] * S) * 5), round((z - a[1] * S) * 5), round(h * 10), ty, u, r, rc, wc])
B = collections.defaultdict(dict); idx = {}
for (tx, tz), v in T.items():
    v['a'] = [q[2] for q in sorted(v['a'], key=lambda q: (q[0], q[1]))]; v = {k: q for k, q in v.items() if q}
    B[(tx // G, tz // G)][f'{tx}_{tz}'] = v; idx[f'{tx}_{tz}'] = 1
for f in os.listdir(OUT): os.remove(OUT + '/' + f)
tot = 0
for (a, b), v in B.items(): fn = f'{OUT}/l_{a}_{b}.json'; json.dump(v, open(fn, 'w'), ensure_ascii=False, separators=(',', ':')); tot += os.path.getsize(fn)
allk = [[q[2], round(q[0]), round(q[1])] for q in seen]
json.dump(dict(src='© OpenStreetMap contributors, ODbL', group=G, tiles=sorted(idx), k=[['F7L'.index(k), x, z] for k, x, z in allk]), open(OUT + '/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('tiles', len(idx), 'bundles', len(B), 'bytes', tot, 'biggest', max(os.path.getsize(OUT + '/' + f) for f in os.listdir(OUT)), 'konbini', nk, 'buildings', sum(len(v['b']) for v in T.values()))
# ---- heights, packed to a byte each, and the road bridges that cross the sea (needs dem.json, bridges.json and world.json)
if len(sys.argv) > 6:
    import base64
    import numpy as np
    d = json.load(open(sys.argv[4])); o = {}
    for k, (w, b) in d['t'].items():
        a = np.frombuffer(base64.b64decode(b), np.uint8); h = a / 4 if not w else (a[:4096].astype(float) + a[4096:].astype(float) * 256) / 10
        lo, hi = float(h.min()), float(h.max()); q = max(.25, (hi - lo) / 255); o[k] = [round(lo, 2), round(q, 4), base64.b64encode(np.round((h - lo) / q).astype(np.uint8).tobytes()).decode()]
    json.dump(dict(src=d['src'], step=d['step'], n=d['n'], t=o), open(OUT + '/dem.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('dem', len(o), os.path.getsize(OUT + '/dem.json'))
    from shapely.ops import linemerge
    from shapely.strtree import STRtree
    W = json.load(open(sys.argv[6])); R = []
    for r in W['coast']:
        x, z = r[0], r[1]; p = [(x, z)]
        for i in range(2, len(r), 2): x += r[i]; z += r[i + 1]; p.append((x, z))
        if len(p) > 2: g = Polygon(p); R.append(g if g.is_valid else make_valid(g))
    tr = STRtree(R); WD = dict(motorway=11, trunk=12, primary=11, secondary=10, tertiary=9, unclassified=6.5, residential=6, service=5, pedestrian=5, footway=3.4, track=4, motorway_link=7, trunk_link=7, primary_link=7, secondary_link=7); L = []
    for b in json.load(open(sys.argv[5])):
        g = LineString(b['p']); land = [R[i] for i in tr.query(g.buffer(5))]; sea = g.difference(unary_union(land)).length if land else g.length
        if sea < 22 or b['h'] == 'footway' and g.length < 90: continue
        L.append((b, g, sea))
    used = set(); B2 = []
    for i, (b, g, s) in enumerate(L):
        if i in used: continue
        used.add(i); grp = [i]; go = True; nm = b['bn'] or b['n']
        while go:
            go = False
            for j, (c, h, _) in enumerate(L):
                if j in used or c['h'] != b['h'] or (c['bn'] or c['n']) != nm: continue
                if any(L[k][1].distance(h) < .3 for k in grp): used.add(j); grp.append(j); go = True
        m = linemerge([L[k][1] for k in grp]); W_ = WD.get(b['h'], 7)
        try: W_ = max(W_, float(b['w'] or 0), float(b['l'] or 0) * 3.3 + 1.5)
        except ValueError: pass
        for ln in ([m] if m.geom_type == 'LineString' else m.geoms):
            if ln.length > 25: q = ln.simplify(.4); B2.append(dict(n=nm, en=b['en'] if not b['bn'] else '', w=round(min(W_, 24), 1), L=round(ln.length), p=[round(v, 1) for c in q.coords for v in c]))
    big = [LineString(list(zip(b['p'][::2], b['p'][1::2]))) for b in B2 if b['w'] > 4]; B2 = [b for b in B2 if b['w'] > 4 or not any(LineString(list(zip(b['p'][::2], b['p'][1::2]))).interpolate(.5, normalized=True).distance(g) < 16 for g in big)]      # pavements belong to their road bridge
    # one-way pairs that run side by side stay two bridges, as they are
    B2.sort(key=lambda b: -b['L']); json.dump(B2, open(OUT + '/bridges.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('sea bridges', len(B2), [(b['n'], b['L'], b['w']) for b in B2[:24]])
