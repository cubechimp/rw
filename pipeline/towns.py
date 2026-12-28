"""Three districts built by hand on the real plan: the covered arcades and market behind Kokusai-dori, the street itself, and Mihama's Depot Island.
Adds them to marks.json:  python3 pipeline/towns.py <game dir> <osm bldg.json> <marks.json>
The Naha city model recorded the arcade roofs as if they were buildings. They are taken off here, and what is left on both sides gives the true
width of every lane; the widths, the roof heights and the free wall spots for stalls are worked out from that."""
import json, math, sys, statistics as st
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union
from shapely.prepared import prep
game, bldg, out = sys.argv[1:4]; S = 768; r1 = lambda v: round(v, 1)
def tilejs(tx, tz): return json.load(open(f'{game}/pref/b_{tx//12}_{tz//12}.json')).get(f'{tx}_{tz}') or {}
def roads(tx, tz):
    v = tilejs(tx, tz).get('v') or []; q = 0
    while q < len(v):
        w, m = v[q], v[q + 1]; q += 2; x = z = 0; p = []
        for _ in range(m): x += v[q]; z += v[q + 1]; q += 2; p.append((tx * S + x / 2, tz * S + z / 2))
        if len(p) > 1: yield w, LineString(p)
def city(tx, tz):
    b = json.load(open(f'{game}/naha/t_{tx}_{tz}.json'))['b']; p = i = 0
    while p < len(b):
        n, h, fl = b[p:p + 3]; p += 3; x = z = 0; P = []
        for _ in range(n): x += b[p]; z += b[p + 1]; p += 2; P.append((tx * S + x / 5, tz * S + z / 5))
        g = Polygon(P); yield (f'{tx}_{tz}', i), h / 10, g if g.is_valid else g.buffer(0); i += 1
TILES = [(a, b) for a in (-10, -9, -8) for b in (4, 5)]
B = [q for t in TILES for q in city(*t)]; RD = [q for t in TILES for q in roads(*t)]
ROOF = {('-8_4', 83), ('-8_5', 889), ('-9_4', 255), ('-9_5', 1430), ('-9_4', 240), ('-8_5', 629), ('-8_5', 1087), ('-8_5', 325), ('-8_5', 524), ('-8_5', 995), ('-8_5', 1057), ('-8_5', 18), ('-8_5', 82), ('-8_5', 312)}
ALL = [q for q in B if q[0] not in ROOF]; roofs = [q for q in B if q[0] in ROOF]
market = [q for q in B if q[0] == ('-9_5', 1449)][0][2]
def at(ls, s): a, b, c = ls.interpolate(max(0, s - .5)), ls.interpolate(min(ls.length, s + .5)), ls.interpolate(s); l = math.dist((a.x, a.y), (b.x, b.y)); return c.x, c.y, (b.x - a.x) / l, (b.y - a.y) / l
def free(U, x, z, nx, nz, m=12, d=0):
    while d < m and not U.contains(Point(x + nx * d, z + nz * d)): d += .2
    return d
flat = lambda g: [r1(v) for p in list(g.exterior.coords)[:-1] for v in p]
LANES = [      # name, english, colour, line, does it open on a street at the start / at the end
 ('平和通り', 'Heiwa-dōri', 0, [(-6093, 3731), (-6102, 3765), (-6114, 3800), (-6114, 3818), (-6112, 3838), (-6101, 3894), (-6096, 3917), (-6092, 3932), (-6087, 3944), (-6074, 3964), (-6046, 3980), (-6014, 4004)], 1, 0),
 ('市場本通り', 'Ichiba-hondōri', 1, [(-6181, 3764), (-6162, 3825), (-6155, 3844), (-6147, 3864), (-6133, 3902)], 1, 0),
 ('むつみ橋通り', 'Mutsumibashi-dōri', 2, [(-6165, 3759), (-6162, 3780), (-6153, 3816), (-6123, 3896)], 1, 0),
 ('市場中央通り', 'Ichiba-chūō-dōri', 3, [(-6133, 3902), (-6118, 3961), (-6110, 3990), (-6108, 4002), (-6106, 4026), (-6107, 4040)], 0, 1),
 ('', '', 1, [(-6129, 3900), (-6100, 3889)], 0, 0),
 ('新天地市場本通り', 'Shintenchi-ichiba-hondōri', 4, [(-6108, 4051), (-6111, 4090), (-6103, 4122), (-6090, 4154)], 1, 0),
 ('太平通り', 'Taihei-dōri', 0, [(-6090, 4154), (-6047, 4238)], 0, 1),
 ('', '', 2, [(-6014, 4006), (-6037, 4058)], 0, 1),
 ('', '', 3, [(-6034, 4072), (-6062, 4112), (-6090, 4154)], 1, 0),
 ('', '', 4, [(-6092, 4156), (-6124, 4186), (-6137, 4222), (-6164, 4252)], 0, 1),
 ('', '', 2, [(-6072, 3968), (-6060, 4015), (-6064, 4052)], 0, 1)]
near = [q for q in ALL if q[2].distance(Point(-6110, 3980)) < 330]; U = unary_union([q[2] for q in near]); PU = prep(U); axes = [LineString(l[3]) for l in LANES]; bs, slots = [], []
class W:      # quick point test
    contains = staticmethod(lambda p: PU.contains(p))
for k, (jp, en, col, line, o0, o1) in enumerate(LANES):
    ls = axes[k]; n = max(2, round(ls.length / 4)); raw = []
    for i in range(n + 1):
        x, z, ux, uz = at(ls, ls.length * i / n); raw.append((x, z, ux, uz, free(W, x, z, uz, -ux), free(W, x, z, -uz, ux)))      # left hand is (uz, -ux)
    def side(i, j):
        v = [q[j] for q in raw[max(0, i - 7):i + 8] if q[j] < 7.5]; return min(5.6, max(2.4, st.median(v))) if len(v) > 3 else 3.6
    L = [side(i, 4) for i in range(n + 1)]; R = [side(i, 5) for i in range(n + 1)]; sm = lambda a, i: sum(a[max(0, i - 2):i + 3]) / len(a[max(0, i - 2):i + 3])
    hs = [q[1] for q in roofs if q[2].distance(ls) < 1 and q[2].intersection(ls).length > ls.length * .2]; h = min(8.2, max(6.6, max(hs or [7])))
    P = [r1(v) for q in raw for v in q[:2]]; bs.append(dict(s='arcade', p=P, w=[[r1(sm(L, i)), r1(sm(R, i))] for i in range(n + 1)], h=r1(h), n=jp, en=en, k=col, o=[o0, o1]))
    m = int(ls.length / 3.5)
    for i in range(m):
        x, z, ux, uz = at(ls, (i + .5) * ls.length / m); j = min(n, round((i + .5) / m * n))
        for sg, a in ((1, L), (-1, R)):
            nx, nz = uz * sg, -ux * sg; w = sm(a, j); d = free(W, x, z, nx, nz)
            if d > w + 1.6 and w != 3.6 and d < 11.9 or d < 1.7: continue
            wide = sum(1 for q in raw[max(0, j - 7):j + 8] if q[4 if sg > 0 else 5] < 7.5)
            if d >= 11.9 and wide > 3: continue      # a side alley opens here
            f = min(d, w + .3); wx, wz = x + nx * f, z + nz * f
            if any(kk != k and axes[kk].distance(Point(wx, wz)) < 3.6 for kk in range(len(LANES))): continue
            if any(r.distance(Point(wx - nx, wz - nz)) < w_ / 2 + .5 for w_, r in RD if w_ >= 5): continue
            if market.distance(Point(wx, wz)) < 1.4: continue
            slots.append([r1(wx), r1(wz), round(-nx, 2), round(-nz, 2), 0])
mk = dict(s='market', p=flat(market), h=11.7); bs.append(mk)
G = []
def group(id, en, jp, clear, b, **k):
    X = [v for q in b for v in q['p'][::2]]; Z = [v for q in b for v in q['p'][1::2]]
    G.append(dict(id=id, en=en, jp=jp, c=[round((min(X) + max(X)) / 2), round((min(Z) + max(Z)) / 2)], r=round(math.hypot(max(X) - min(X), max(Z) - min(Z)) / 2), clear=clear, b=b, w=[], **k))
c = market.centroid; group('machigwa', 'Makishi Public Market', '第一牧志公設市場', [flat(market)], bs, roofs=sorted([*map(int, k.split('_')), i] for k, i in ROOF))
# ---- the street
KD = LineString([(-7022, 4072), (-6935, 4037), (-6926, 4034), (-6900, 4024), (-6874, 4014), (-6787, 3980), (-6716, 3952), (-6657, 3929), (-6600, 3907), (-6530, 3880), (-6486, 3862), (-6386, 3826), (-6176, 3750), (-6145, 3740), (-6074, 3714), (-6033, 3698), (-5976, 3678), (-5942, 3665), (-5874, 3640), (-5780, 3604), (-5742, 3588), (-5722, 3580)])
cross = []
for w, r in RD:
    if w < 4 or r.distance(KD) > 9: continue
    if max(KD.distance(Point(p)) for p in r.coords) > 9: cross.append((w, r))
HK = [q for q in ALL if q[2].distance(KD) < 30]
UK = prep(unary_union([q[2] for q in ALL if q[2].distance(KD) < 30]))
class K: contains = staticmethod(lambda p: UK.contains(p))
def openat(x, z, m): return any(r.distance(Point(x, z)) < w / 2 + m for w, r in cross) or any(a.distance(Point(x, z)) < 4.5 for a in axes)
n = round(KD.length / 4); T = []
for i in range(n + 1):
    x, z, ux, uz = at(KD, KD.length * i / n); f = [min(11, free(K, x, z, uz * s, -ux * s, 12, 5)) for s in (1, -1)]; o = [int(openat(x + uz * s * 7, z - ux * s * 7, .4)) for s in (1, -1)]; T.append([r1(x), r1(z), r1(f[0]), r1(f[1]), o[0], o[1]])
m = round(KD.length / 5.4)
for i in range(m):
    x, z, ux, uz = at(KD, (i + .5) * KD.length / m)
    for s in (1, -1):
        nx, nz = uz * s, -ux * s; d = free(K, x, z, nx, nz, 13, 5)
        if d > 12 or d < 6.6 or openat(x + nx * 7, z + nz * 7, 1.6): continue
        slots.append([r1(x + nx * d), r1(z + nz * d), round(-nx, 2), round(-nz, 2), 1, next((round(q[1]) for q in HK if q[2].distance(Point(x + nx * (d + .3), z + nz * (d + .3))) < .3), 0)])
N = 4
for q in range(N):      # in four stretches, so only the near ones are drawn
    seg = T[len(T) * q // N:len(T) * (q + 1) // N + 1]; group('kokusai%d' % q, 'Kokusai-dōri', '国際通り', [], [dict(s='avenue', p=[v for t in seg for v in t[:2]], t=[t[2:] for t in seg], q=q)] + ([dict(s='bigshisa', p=[-7032.6, 4119.7], h=3.2, d=[.35, -.94])] if q == 0 else [dict(s='bigshisa', p=[-5711.6, 3592.7], h=3.4, d=[-.94, .35])] if q == N - 1 else []))
# ---- Mihama: Depot Island and its neighbours, on their outlines from the map
M = json.load(open(bldg))
def find(x, z, r=14):
    q = [(math.dist((x, z), (Polygon(p).centroid.x, Polygon(p).centroid.y)), t, p) for t, p in M if abs(p[0][0] - x) < 150 and abs(p[0][1] - z) < 150 and len(p) > 3]; d, t, p = min(q, key=lambda v: v[0]); assert d < r, (x, z, d, t); return Polygon(p)
D = [(452, -7302, 2, 0, 1), (448, -7331, 3, 1, 1), (471, -7326, 3, 2, 1), (492, -7331, 2, 3, 1), (483, -7296, 2, 4, 1), (485, -7419, 2, 1, 1), (481, -7353, 2, 2, 1), (482, -7381, 2, 0, 1), (399, -7350, 3, 3, 1), (394, -7298, 3, 4, 1), (665, -7363, 2, 5, 1), (577, -7307, 2, 2, 1), (555, -7430, 2, 5, 1), (685, -7271, 3, 6, 0), (771, -7345, 3, 1, 1), (611, -7340, 1.3, 3, 1)]
ds, polys = [], []
for x, z, fl, pal, shop in D:
    try: g = find(x, z, 24)
    except AssertionError as e: print('no outline', e); continue
    g = g.simplify(.4); polys.append(g); ds.append(dict(s='depot', p=flat(g), h=r1(fl * 4.3 + .8), k=pal, shop=shop))
sea = LineString([(352, -7203), (330, -7272), (366, -7427), (398, -7466)]); wk = []
for i in range(int(sea.length / 4) + 1):
    x, z, ux, uz = at(sea, i * 4); wk += [r1(x), r1(z)]
ds.append(dict(s='boardwalk', p=wk)); ds.append(dict(s='clocktower', p=[474.7, -7330.7])); ds.append(dict(s='plaza', p=[r1(v) for v in (372, -7272, 392, -7385, 455, -7400, 500, -7372, 520, -7300, 505, -7270, 440, -7268)], r=[[w, [r1(v) for q in r.coords for v in q]] for w, r in roads(0, -10) if w >= 5 and r.distance(Point(440, -7330)) < 130]))
group('mihama', 'Depot Island', 'デポアイランド', [flat(g.buffer(.6).simplify(.3)) for g in polys] + [[395, -7268, 395, -7420, 470, -7405, 522, -7375, 527, -7268]], ds)
d = json.load(open(out)); ids = {g['id'] for g in G}; d['g'] = [g for g in d['g'] if g['id'] not in ids] + G; d['slots'] = slots
d['pins'] = [p for p in d['pins'] if p[1] not in ('Makishi Public Market', 'Heiwa-dōri Arcade', 'Depot Island')] + [['sight', 'Makishi Public Market', '第一牧志公設市場', round(c.x), round(c.y)], ['sight', 'Heiwa-dōri Arcade', '平和通り', -6113, 3805], ['sight', 'Depot Island', 'デポアイランド', 466, -7345]]
json.dump(d, open(out, 'w'), ensure_ascii=False, separators=(',', ':')); print({g['id']: (g['c'], g['r'], len(g['b'])) for g in G}, 'slots', len(slots), sum(s[4] for s in slots))
