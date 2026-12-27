#!/usr/bin/env python3
"""Real ground heights for every island, and the road bridges that cross the sea.
usage: dem.py <site/world.json> <region.osm.pbf> <outdir>
Heights: elevation tiles of the Geospatial Information Authority of Japan (GSI, dem_png), averaged to a 32 m grid.
Bridges: (c) OpenStreetMap contributors, ODbL."""
import sys, json, math, base64, io, time, urllib.request, os
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
W = json.load(open(sys.argv[1])); OUT = sys.argv[3]; os.makedirs(OUT, exist_ok=True)
R, LON0, LAT0 = W['proj']['R'], W['proj']['lon0'], W['proj']['lat0']; D = math.pi / 180; Z = 14; STEP, N = 32, 64; S = STEP * N
def ll(x, z):
    d = -z / R + LAT0 * D; phi = np.arcsin(np.sin(d) / np.cosh(x / R)); return np.arctan2(np.sinh(x / R), np.cos(d)) / D + LON0, phi / D
def tm(lon, lat):
    lam = math.radians(lon - LON0); phi = math.radians(lat); return (R * math.atanh(math.cos(phi) * math.sin(lam)), -R * (math.atan2(math.tan(phi), math.cos(lam)) - math.radians(LAT0)))
# which 2 km squares hold any land
ras = W['raster']; px = ras['px']; need = set()
for k, v in ras['tiles'].items():
    ti, tj = map(int, k.split('_')); a = np.frombuffer(base64.b64decode(v), np.uint8).reshape(32, 32)
    for j, i in zip(*np.nonzero(a >= 16)):
        x = ras['x0'] + (ti * 32 + i + .5) * px; z = ras['z0'] + (tj * 32 + j + .5) * px
        for dx in (-200, 200):
            for dz in (-200, 200): need.add((math.floor((x + dx) / S), math.floor((z + dz) / S)))
def rings(arr):
    for r in arr:
        x, z = r[0], r[1]; p = [(x, z)]
        for i in range(2, len(r), 2): x += r[i]; z += r[i + 1]; p.append((x, z))
        yield p
for p in rings(W['coast']):
    for x, z in p: need.add((math.floor(x / S), math.floor(z / S)))
print('squares', len(need), flush=True)
cache = {}
def fetch(t):
    u = f'https://cyberjapandata.gsi.go.jp/xyz/dem_png/{Z}/{t[0]}/{t[1]}.png'
    for k in range(4):
        try:
            im = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'ryukyu-world map build (github.com/cubechimp/rw)'}), timeout=40).read())).convert('RGB')).astype(np.int64)
            v = im[..., 0] * 65536 + im[..., 1] * 256 + im[..., 2]; h = np.where(v < 8388608, v * .01, (v - 16777216) * .01); h = h.astype(np.float32); h[v == 8388608] = np.nan; return h
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(2 + 3 * k)
        except Exception: time.sleep(2 + 3 * k)
    print('failed', t, flush=True); return None
def pix(x, z):
    lon, lat = ll(x, z); n = 256 * 2 ** Z; return (lon + 180) / 360 * n, (1 - np.arcsinh(np.tan(lat * D)) / math.pi) / 2 * n
off = np.arange(4) * 8 - 12.0; want = set(); grid = {}
for a, b in sorted(need):
    x = a * S + np.arange(N) * STEP; z = b * S + np.arange(N) * STEP; X, Zz = np.meshgrid((x[:, None] + off).ravel(), (z[:, None] + off).ravel()); u, v = pix(X, Zz); u = np.floor(u).astype(int); v = np.floor(v).astype(int); grid[(a, b)] = (u, v)
    for q in np.unique((u >> 8) * 100000 + (v >> 8)): want.add((int(q // 100000), int(q % 100000)))
print('gsi tiles', len(want), flush=True)
with ThreadPoolExecutor(6) as ex:
    for t, h in zip(sorted(want), ex.map(fetch, sorted(want))): cache[t] = h
print('got', sum(h is not None for h in cache.values()), flush=True)
T = {}; top = 0; raw = 0
import warnings; warnings.simplefilter('ignore')
for (a, b), (u, v) in grid.items():
    h = np.full(u.shape, np.nan); k = (u >> 8) * 100000 + (v >> 8)
    for q in np.unique(k):
        c = cache.get((int(q // 100000), int(q % 100000)))
        if c is not None: m = k == q; h[m] = c[v[m] & 255, u[m] & 255]
    g = np.nanmean(h.reshape(N, 4, N, 4).transpose(0, 2, 1, 3).reshape(N, N, 16), axis=2)
    if np.isnan(g).all(): continue
    g = np.nan_to_num(np.maximum(g, 0), nan=0); m = float(g.max()); top = max(top, m)
    if m < .3: continue
    if m <= 63: d = np.round(g * 4).astype(np.uint8); T[f'{a}_{b}'] = [0, base64.b64encode(d.tobytes()).decode()]
    else: d = np.round(g * 10).astype('<u2'); T[f'{a}_{b}'] = [1, base64.b64encode(np.concatenate([(d & 255).astype(np.uint8).ravel(), (d >> 8).astype(np.uint8).ravel()]).tobytes()).decode()]
json.dump(dict(src='国土地理院 標高タイル (dem_png) を加工して作成', step=STEP, n=N, t=T), open(OUT + '/dem.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('dem squares', len(T), 'highest', round(top, 1), 'bytes', os.path.getsize(OUT + '/dem.json'), flush=True)

import osmium
B = []
for o in osmium.FileProcessor(sys.argv[2]).with_locations():
    if not o.is_way() or 'bridge' not in o.tags or 'highway' not in o.tags: continue
    t = {k.k: k.v for k in o.tags}
    if t['bridge'] == 'no' or t['highway'] not in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'pedestrian', 'footway', 'track'): continue
    p = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
    if len(p) < 2 or not (24 < p[0][1] < 27.1 and 122.9 < p[0][0] < 131.4): continue
    q = [[round(c, 1) for c in tm(*c)] for c in p]; L = sum(math.dist(q[i], q[i + 1]) for i in range(len(q) - 1))
    if L < 20: continue
    B.append(dict(id=o.id, n=t.get('name', '') or t.get('bridge:name', ''), en=t.get('name:en', ''), bn=t.get('bridge:name', ''), h=t['highway'], w=t.get('width', ''), l=t.get('lanes', ''), ly=t.get('layer', ''), one=t.get('oneway', ''), L=round(L), p=q))
json.dump(B, open(OUT + '/bridges.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('bridges', len(B), flush=True)
