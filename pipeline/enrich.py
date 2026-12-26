"""Extra detail for the game tiles: what each building really looks like from above, what it is used for, what stands in the street.

Roof colours and greenery are sampled from the GSI seamless aerial photo (地理院タイル, 国土地理院), a few numbers per building; no imagery is
published. Street objects and the Yui Rail come from Overture Maps. Every step is optional: if a source is down the base tiles still ship.
"""
import base64, collections, io, json, math, os, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np

R, LON0, LAT0, TILE = 6364600.0, 127.75, 26.25, 768
Z = 17
CLASS = {'house': 1, 'detached': 1, 'residential': 2, 'apartments': 2, 'dormitory': 2, 'terrace': 2, 'semidetached_house': 1, 'office': 3, 'commercial': 3,
         'government': 3, 'public': 3, 'civic': 3, 'retail': 4, 'supermarket': 4, 'kiosk': 4, 'hotel': 5, 'school': 6, 'university': 6, 'college': 6, 'kindergarten': 6,
         'hospital': 7, 'industrial': 8, 'warehouse': 8, 'hangar': 8, 'factory': 8, 'greenhouse': 9, 'farm_auxiliary': 9, 'barn': 9, 'garage': 10, 'garages': 10,
         'parking': 10, 'carport': 10, 'roof': 11, 'church': 12, 'temple': 12, 'shrine': 12, 'religious': 12, 'train_station': 3, 'transportation': 3}
INFRA = {'traffic_signals': 1, 'crossing': 2, 'bus_stop': 3, 'street_lamp': 4, 'vending_machine': 5, 'post_box': 6, 'bench': 7, 'utility_pole': 8, 'power_pole': 8,
         'waste_basket': 9, 'bicycle_parking': 10, 'fire_hydrant': 11, 'power_tower': 12, 'drinking_water': 13, 'information': 14, 'fountain': 15, 'bollard': 16,
         'parking': 17, 'atm': 18, 'recycling': 19, 'toilets': 20, 'communication_tower': 21, 'mobile_phone_tower': 21, 'viewpoint': 22, 'stop': 23, 'give_way': 24}


def inv(x, z):
    """game metres -> lon, lat (same as xz2ll in the game)"""
    D = -np.asarray(z, float) / R + math.radians(LAT0); u = np.asarray(x, float) / R
    return np.degrees(np.arctan2(np.sinh(u), np.cos(D))) + LON0, np.degrees(np.arcsin(np.sin(D) / np.cosh(u)))


def pix(x, z):
    lon, lat = inv(x, z); n = 256 * 2 ** Z; s = np.sin(np.radians(lat))
    return (lon + 180) / 360 * n, (0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * n


class Photo:
    """aerial photo tiles, fetched gently (about 15 a second) and kept on disk so a rebuild does not ask for them again"""
    def __init__(self, folder):
        from PIL import Image
        self.Image = Image; self.dir = folder; os.makedirs(folder, exist_ok=True); self.mem = collections.OrderedDict(); self.stat = collections.Counter(); self.lock = threading.Lock(); self.next = 0.0

    def path(self, k): return f'{self.dir}/{k[0]}_{k[1]}.jpg'

    def get(self, k):
        p = self.path(k)
        if os.path.exists(p): self.stat['cached'] += 1; return
        for attempt in range(3):
            with self.lock:
                now = time.time(); self.next = max(self.next + 1 / 15, now); wait = self.next - now
            time.sleep(wait)
            try:
                rq = urllib.request.Request(f'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{Z}/{k[0]}/{k[1]}.jpg', headers={'User-Agent': 'ryukyu-world map build (github.com/cubechimp/rw)'})
                with urllib.request.urlopen(rq, timeout=30) as f: data = f.read()
                open(p, 'wb').write(data); self.stat['fetched'] += 1; return
            except urllib.error.HTTPError as e:
                if e.code == 404: open(p, 'wb').close(); self.stat['none'] += 1; return
                time.sleep(2 * (attempt + 1))
            except Exception:
                time.sleep(2 * (attempt + 1))
        self.stat['failed'] += 1

    def fetch(self, keys):
        with ThreadPoolExecutor(6) as ex: list(ex.map(self.get, sorted(keys)))

    def arr(self, k):
        if k in self.mem: self.mem.move_to_end(k); return self.mem[k]
        a = None
        try:
            if os.path.getsize(self.path(k)) > 0: a = np.asarray(self.Image.open(self.path(k)).convert('RGB'))
        except Exception: a = None
        self.mem[k] = a
        if len(self.mem) > 160: self.mem.popitem(last=False)
        return a

    def sample(self, x, z):
        """colours at game positions: (n,3) uint8 and a validity mask"""
        px, py = pix(x, z); px = np.floor(px).astype(np.int64); py = np.floor(py).astype(np.int64); tx, ty = px >> 8, py >> 8
        out = np.zeros((len(px), 3), np.uint8); ok = np.zeros(len(px), bool); key = tx * 1000000 + ty
        for u in np.unique(key):
            m = key == u; a = self.arr((int(u // 1000000), int(u % 1000000)))
            if a is None or a.shape[0] != 256: continue
            out[m] = a[py[m] & 255, px[m] & 255]; ok[m] = True
        return out, ok


def need(keys):
    """photo tiles that cover these game tiles"""
    s = set()
    for tx, tz in keys:
        gx, gz = np.meshgrid(np.linspace(tx * TILE, (tx + 1) * TILE, 7), np.linspace(tz * TILE, (tz + 1) * TILE, 7)); px, py = pix(gx.ravel(), gz.ravel())
        for a, b in zip((px // 256).astype(int), (py // 256).astype(int)): s.add((int(a), int(b)))
    return s


def foots(b):
    """decode a tile's building list -> [(points Nx2 in tile metres, height, flag, offset of the height in b)]"""
    out = []; p = 0
    while p < len(b):
        n, h, fl = b[p], b[p + 1], b[p + 2]; q = np.cumsum(np.asarray(b[p + 3:p + 3 + 2 * n], float).reshape(-1, 2), axis=0) / 5; out.append((q, h / 10, fl, p + 1)); p += 3 + 2 * n
    return out


def area(q):
    x, y = q[:, 0], q[:, 1]; return abs(float(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))) / 2


def roofs(ph, key, F):
    """one real colour per roof: the median of a few pixels well inside each outline. rgb565 per building, 0 = unknown"""
    if not F: return np.zeros(0, np.uint16)
    xs, zs, ids = [], [], []
    for i, (q, *_r) in enumerate(F):
        c = q.mean(0); k = max(1, len(q) // 8); pts = np.vstack([c[None], c + (q[::k] - c) * .55, c + (q[::k] - c) * .3])
        xs.append(pts[:, 0]); zs.append(pts[:, 1]); ids.append(np.full(len(pts), i))
    col, ok = ph.sample(np.concatenate(xs) + key[0] * TILE, np.concatenate(zs) + key[1] * TILE); ids = np.concatenate(ids); out = np.zeros(len(F), np.uint16)
    cut = np.searchsorted(ids, np.arange(len(F) + 1))
    for i in range(len(F)):
        a, b = cut[i], cut[i + 1]
        if not ok[a:b].any(): continue
        r, g, bl = np.median(col[a:b][ok[a:b]], axis=0).astype(int); v = (r >> 3) << 11 | (g >> 2) << 5 | bl >> 3; out[i] = max(1, v)
    return out


def green(ph, key):
    """land cover in 8 m cells: 0 built or paved, 1 grass or field, 2 trees, 3 bare earth"""
    N, S = 96, 4; t = (np.arange(N * S) + .5) * 8 / S; gx, gz = np.meshgrid(t + key[0] * TILE, t + key[1] * TILE); col, ok = ph.sample(gx.ravel(), gz.ravel())
    if ok.mean() < .3: return None
    c = col.reshape(N * S, N * S, 3).astype(np.float32); r, g, b = c[..., 0], c[..., 1], c[..., 2]; lum = (r + 2 * g + b) / 4
    veg = (g > r * 1.02) & (g > b * 1.06) & (2 * g - r - b > 9); f = lambda a: a.reshape(N, S, N, S).transpose(0, 2, 1, 3).reshape(N, N, -1)
    v = f(veg).mean(-1); L = f(lum); m, sd = L.mean(-1), L.std(-1); earth = f((r > b * 1.22) & (r > g * 1.02) & (lum > 80)).mean(-1)
    out = np.zeros((N, N), np.uint8); out[(earth > .6) & (v < .3)] = 3; out[v > .45] = 1; out[(v > .45) & ((m < 92) | (sd > 21))] = 2; out[(v > .3) & (m < 70)] = 2
    return out


def pack2(a):
    a = a.reshape(-1, 4); return base64.b64encode((a[:, 0] | a[:, 1] << 2 | a[:, 2] << 4 | a[:, 3] << 6).astype(np.uint8).tobytes()).decode()


def b64(col, cls): return base64.b64encode(np.column_stack([col >> 8, col & 255, cls]).astype(np.uint8).tobytes()).decode()


def heights(tiles, naha_tiles, rep):
    """Outside Naha almost no building has a recorded height. Give each one a height drawn from surveyed Naha buildings of the same footprint
    size in equally dense surroundings, so streets get a believable skyline instead of three standard heights. Still flagged as estimated."""
    def feats(F):
        c = np.array([q.mean(0) for q, *_ in F]); a = np.array([area(q) for q, *_ in F]); g = collections.Counter(map(tuple, (c // 48).astype(int)))
        dens = np.array([sum(g.get((int(i) + dx, int(j) + dz), 0) for dx in (-1, 0, 1) for dz in (-1, 0, 1)) for i, j in (c // 48)])
        return np.digitize(a, [25, 45, 70, 100, 140, 200, 300, 500, 900, 2000]), np.digitize(dens, [6, 14, 26, 40]), c
    pool = collections.defaultdict(list)
    for F in naha_tiles.values():
        if len(F) < 3: continue
        A, D, _ = feats(F)
        for (q, h, *_r), a, d in zip(F, A, D): pool[(a, d)].append(h); pool[(a, -1)].append(h)
    pool = {k: np.sort(v) for k, v in pool.items() if len(v) >= 40}
    if not pool: return
    for k, T in tiles.items():
        F = foots(T['b'])
        if not F: continue
        A, D, c = feats(F)
        for (q, h, fl, off), a, d, (x, z) in zip(F, A, D, c):
            if not fl & 4: continue
            p = pool.get((a, d)); p = pool.get((a, -1)) if p is None else p
            if p is None: continue
            s = math.sin((k[0] * TILE + x) * 12.9898 + (k[1] * TILE + z) * 78.233) * 43758.5453; u = s - math.floor(s)
            v = p[int((.04 + u * .9) * (len(p) - 1))]                      # leave out the extremes: the few real towers stay in Naha
            T['b'][off] = int(round(min(v, 26 if d < 2 else 34) * 10)); rep['height_from_naha_statistics'] += 1


def enrich(tiles, naha_dir, work, rep, classes, naha_classes):
    """tiles: {(tx,tz): {...}} from build_pref; classes: {(tx,tz): [class per building]}; naha_classes: list of (x, z, class)"""
    naha = {}
    for fn in os.listdir(naha_dir):
        if fn.startswith('t_'):
            try: naha[tuple(map(int, fn[2:-5].split('_')))] = foots(json.load(open(f'{naha_dir}/{fn}'))['b'])
            except Exception as e: print('naha tile', fn, e)
    try: heights(tiles, naha, rep)
    except Exception as e: print('ERROR heights', repr(e)); rep['errors'] += 1
    nc = collections.defaultdict(list)
    for x, z, c in naha_classes: nc[(int(x // TILE), int(z // TILE))].append((x, z, c))
    full = [k for k, T in tiles.items() if T['n'] >= 25] + [k for k, F in naha.items() if len(F) >= 10]
    ph = Photo(f'{work}/photo'); t0 = time.time(); ks = need(set(full)); print('photo tiles needed', len(ks), flush=True); ph.fetch(ks); print('photo', dict(ph.stat), round(time.time() - t0), 's', flush=True)
    for k in set(full):
        F = foots(tiles[k]['b']) if k in tiles else []
        try:
            if F: cl = classes.get(k, [0] * len(F)); r = roofs(ph, k, F); tiles[k]['s'] = b64(r, np.asarray(cl, np.uint16)); rep['roofs_coloured'] += int((r > 0).sum())
            if naha.get(k):
                G = naha[k]; r = roofs(ph, k, G); cl = np.zeros(len(G), np.uint16); cen = np.array([q.mean(0) for q, *_ in G]) + [k[0] * TILE, k[1] * TILE]
                for x, z, c in nc.get(k, []):
                    d = np.hypot(cen[:, 0] - x, cen[:, 1] - z); i = int(d.argmin())
                    if d[i] < 9: cl[i] = c; rep['naha_classes'] += 1
                tiles[k]['ns'] = b64(r, cl); rep['roofs_coloured'] += int((r > 0).sum())
            g = green(ph, k)
            if g is not None: tiles[k]['g'] = pack2(g); rep['green_tiles'] += 1; rep['tree_cells'] += int((g == 2).sum())
        except Exception as e:
            print('ERROR photo', k, repr(e)); rep['errors'] += 1
