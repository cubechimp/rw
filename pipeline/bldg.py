#!/usr/bin/env python3
"""What OpenStreetMap knows about buildings beyond their outline (3D parts, roofs, colours, storeys, use), and which PLATEAU 3D city sets exist for Okinawa.
usage: bldg.py <site/world.json> <region.osm.pbf> <outdir>    (c) OpenStreetMap contributors, ODbL."""
import sys, json, math, os, collections, urllib.request, urllib.parse
W = json.load(open(sys.argv[1])); OUT = sys.argv[3]; os.makedirs(OUT, exist_ok=True); R, LON0, LAT0 = W['proj']['R'], W['proj']['lon0'], W['proj']['lat0']
def get(u):
    try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 ryukyu-world map build'}), timeout=60).read()
    except Exception as e: print('!', u, e); return b''
for u in ('https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets',):
    try:
        d = json.loads(get(u) or b'{}'); L = d.get('datasets', d if isinstance(d, list) else []); O = [q for q in L if str(q.get('pref_code', q.get('city_code', ''))).startswith('47') or '沖縄' in str(q.get('pref', ''))]; print('plateau datasets', len(L), 'okinawa', len(O), list(L[0].keys()) if L else '')
        for q in O: print('  ', q.get('year'), q.get('registration_year'), q.get('city'), q.get('ward'), q.get('type'), q.get('type_en'), q.get('lod'), q.get('texture'), q.get('format'), q.get('url'))
    except Exception as e: print('plateau', e)
for q in ('3D都市モデル 沖縄', 'plateau 沖縄県', 'plateau-47'):
    try:
        d = json.loads(get('https://www.geospatial.jp/ckan/api/3/action/package_search?rows=60&q=' + urllib.parse.quote(q)) or b'{}'); print('ckan', q, d.get('result', {}).get('count'))
        for r in d.get('result', {}).get('results', []): print('  ', r['name'], r['title'], [(x['name'], x['format'], x['url'][-90:]) for x in r['resources']][:8] if 'plateau' in r['name'] else '')
    except Exception as e: print('ckan', e)
import osmium
def tm(p):
    lam = math.radians(p[0] - LON0); phi = math.radians(p[1]); return (R * math.atanh(math.cos(phi) * math.sin(lam)), -R * (math.atan2(math.tan(phi), math.cos(lam)) - math.radians(LAT0)))
KEEP = ('building', 'building:part', 'height', 'min_height', 'building:levels', 'building:min_level', 'roof:shape', 'roof:height', 'roof:levels', 'roof:colour', 'roof:material', 'roof:direction', 'roof:orientation', 'roof:angle', 'building:colour', 'building:material', 'building:architecture', 'name', 'name:en', 'amenity', 'shop', 'tourism', 'start_date', 'layer', 'office', 'leisure', 'religion')
C = collections.defaultdict(collections.Counter); out = []; n = 0
for o in osmium.FileProcessor(sys.argv[2]).with_locations():
    if not o.is_way() or not ('building' in o.tags or 'building:part' in o.tags): continue
    p = [(q.lon, q.lat) for q in o.nodes if q.location.valid()]
    if len(p) < 4 or not (24 < p[0][1] < 27.1 and 122.9 < p[0][0] < 131.4): continue
    n += 1; t = {k.k: k.v for k in o.tags if k.k in KEEP}
    for k, v in t.items(): C[k][v] += 1
    if t.get('building') == 'yes' and len(t) == 1: continue
    q = [[round(c, 1) for c in tm(c)] for c in p[:-1]]; out.append([t, q])
print('osm buildings', n, 'with detail', len(out))
for k in C: print(k, sum(C[k].values()), C[k].most_common(14) if k not in ('name', 'name:en', 'start_date') else '')
json.dump(out, open(OUT + '/bldg.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('bytes', os.path.getsize(OUT + '/bldg.json'))
