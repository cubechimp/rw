#!/usr/bin/env python3
"""Turns the raw OpenStreetMap landmark detail (landmarks.py) into the small file the game reads.
usage: marks.py <osm.json> <site/marks.json>   Map data (c) OpenStreetMap contributors, ODbL."""
import json, sys, math
D = json.load(open(sys.argv[1])); G = []; cen = lambda e: e['c']; byid = {}
for z in D:
    for e in D[z]: byid[e['id']] = e
def flat(w):
    w = w[:-1] if len(w) > 2 and w[0] == w[-1] else w; return [round(v, 1) for p in w for v in p]
def ring(e):
    if e.get('w'): return e['w']
    seg = [list(m[1]) for m in e.get('m', []) if m[0] != 'inner' and len(m[1]) > 1]
    if not seg: return []
    best = []
    while seg:
        r = seg.pop(0); go = True
        while go and r[0] != r[-1]:
            go = False
            for i, s in enumerate(seg):
                if s[0] == r[-1]: r += s[1:]
                elif s[-1] == r[-1]: r += s[::-1][1:]
                else: continue
                seg.pop(i); go = True; break
        if len(r) > len(best): best = r
    return best
def inside(p, poly):
    r = False
    for i in range(len(poly)):
        a, b = poly[i], poly[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: r = not r
    return r
def walls(z, poly, castle):
    out = []
    for e in D[z]:
        k = e['g'].get('barrier')
        if k not in ('wall', 'retaining_wall', 'city_wall') or not e.get('w') or not inside(e['c'], poly): continue
        w = e['w']; L = sum(math.dist(w[i], w[i + 1]) for i in range(len(w) - 1))
        if L > 3: out.append([1 if k != 'wall' and castle else 0] + [round(v, 1) for p in w for v in p])
    return out
def group(id, en, jp, clear, b, w=(), **k):
    X = [v for q in b for v in q['p'][::2]] + [v for q in w for v in q[1::2]]; Z = [v for q in b for v in q['p'][1::2]] + [v for q in w for v in q[2::2]]
    c = [round((min(X) + max(X)) / 2), round((min(Z) + max(Z)) / 2)]; r = round(math.hypot(max(X) - min(X), max(Z) - min(Z)) / 2)
    G.append(dict(id=id, en=en, jp=jp, c=c, r=r, clear=[flat(p) for p in clear], b=b, w=list(w), **k))
def B(id, s, h=None, **k):
    e = byid[id]; r = dict(s=s, p=flat(ring(e))); h = h or float(e['g'].get('height', 0) or 0)
    if h: r['h'] = h
    r.update(k); return r
def box(x0, z0, x1, z1): return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

# ---- Shuri Castle: main hall, every gate, the courtyards and all the limestone walls
CASTLE = [[-3240, 3545], [-3190, 3556], [-3130, 3556], [-3060, 3550], [-2985, 3548], [-2935, 3560], [-2915, 3610], [-2915, 3690], [-2935, 3735], [-3010, 3775], [-3110, 3770], [-3190, 3750], [-3285, 3735], [-3290, 3640], [-3250, 3600]]
FRONT = [[-3335, 3515], [-3190, 3490], [-3040, 3480], [-3000, 3550], [-3240, 3560], [-3330, 3560]]
sb = [B(380508031, 'seiden'), B(1020010106, 'una'), B(1020010095, 'court'), B(380508025, 'gatehall', gate=3), B(132615929, 'gatehall', gate=1), B(168580058, 'shurei', 7.6)]
for i, nm in ((1466919025, '歓会門'), (168659868, '久慶門'), (536609966, '継世門')): sb.append(B(i, 'arch', n=nm))
for i, nm in ((168659885, '瑞泉門'), (168659883, '漏刻門'), (168659870, '右掖門'), (168659881, '淑順門'), (914900753, '美福門')): sb.append(B(i, 'tower', n=nm))
sb.append(B(1447332819, 'stonegate')); sb += [B(i, 'hall') for i in (132615930, 914900739, 914900740)] + [B(168659879, 'pavilion'), B(380511035, 'hall', 6.5), B(1018231178, 'wgate', 6.4), B(168580057, 'stonegate', 3.6)]
sb += [B(i, 'site') for i in (380508022, 380508023, 132615932, 168659875, 380508044)]
used = {380508031, 380508025, 132615929, 168580058, 1466919025, 168659868, 536609966, 168659885, 168659883, 168659870, 168659881, 914900753, 1447332819, 132615930, 914900739, 914900740, 168659879, 380511035, 1018231178, 168580057}
for e in D['z_shuri']:
    if e['g'].get('building') and e['id'] not in used and e['t'] == 'w' and (inside(e['c'], CASTLE) or inside(e['c'], FRONT)) and len(e['w']) > 3:
        r = ring(e); a = abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2
        if a > 12: sb.append(dict(s='hut', p=flat(r), h=4 if a < 80 else 5))
FULL = CASTLE + []
sw = walls('z_shuri', CASTLE, True) + walls('z_shuri', FRONT, False)
group('shuri', 'Shuri Castle', '首里城', [CASTLE, FRONT], sb, sw, pad=[-3070, 3666, 46, 42, 22])

# ---- the other castles: walls on their real lines
for id, z, en, jp, hull in (('katsuren', 'z_katsuren', 'Katsuren Castle', '勝連城跡', box(12700, -9080, 13100, -8820)), ('nakagusuku', 'z_nakagusuku', 'Nakagusuku Castle', '中城城跡', box(4880, -4000, 5400, -3500)),
                            ('nakijin', 'z_nakijin', 'Nakijin Castle', '今帰仁城跡', box(17660, -49300, 18150, -48880)), ('zakimi', 'z_zakimi', 'Zakimi Castle', '座喜味城跡', box(-960, -17700, -700, -17500))):
    w = walls(z, hull, True); print(id, len(w)); group(id, en, jp, [], [], w)

# ---- shrines, museums and the arena
torii = [dict(s='torii', p=[round(v, 1) for v in e['c']]) for e in D['z_naminoue'] if e['g'].get('man_made') == 'ceremonial_gate']
group('naminoue', 'Naminoue Shrine', '波上宮', [ring(byid[i]) for i in (169954332, 1337981789, 1337981782, 1337981788)], [B(169954332, 'shrine', 9), B(1337981789, 'shrine', 8), B(1337981782, 'hall', 6), B(1337981788, 'pavilion', 4)] + torii)
group('churaumi', 'Churaumi Aquarium', '沖縄美ら海水族館', [ring(byid[378128429])], [B(378128429, 'aquarium', 15)])
group('arena', 'Okinawa Arena', '沖縄アリーナ', [ring(byid[731931802])], [B(731931802, 'arena', 27)])
group('shikina', 'Shikina-en', '識名園', [ring(byid[166091979])], [B(166091979, 'hall', 6.5, wood=1)])
group('peace', 'Peace Memorial Park', '平和祈念公園', [ring(byid[169102645]), ring(byid[401702031])], [B(169102645, 'peacehall', 45), B(401702031, 'museum', 9)])

# ---- airports: runways, taxiways, aprons, terminals
AP = [dict(e, c=e['c']) for e in D['aero'] if e['g']['aeroway'] == 'aerodrome']; air = {}
EN = {'DNA': 'Kadena Air Base'}
for e in AP:
    code = e['g'].get('iata') or {'普天間飛行場': 'FTM', '米軍伊江島補助飛行場': '', '航空自衛隊 那覇基地': ''}.get(e['g'].get('name'), '')
    if code and code not in air: air[code] = dict(id=code, en=e['g'].get('name:en', ''), jp=e['g'].get('name', ''), c=e['c'], rw=[], tw=[], ap=[], t=[], jb=[])
def near(c):
    k = min(air, key=lambda a: math.dist(air[a]['c'], c)); return air[k] if math.dist(air[k]['c'], c) < 4200 else None
for e in D['aero']:
    k = e['g']['aeroway']; a = near(e['c']); r = ring(e)
    if not a or not r: continue
    try: w = float(e['g'].get('width', 0))
    except ValueError: w = 0
    if k == 'runway' and r[0] != r[-1]: a['rw'].append([w or 45, e['g'].get('ref', '')] + flat(r))
    elif k == 'taxiway' and r[0] != r[-1]: a['tw'].append([min(w or 20, 30)] + flat(r))
    elif k == 'apron' and len(r) > 3: a['ap'].append(flat(r))
    elif k == 'jet_bridge': a['jb'].append([round(v, 1) for v in (*r[0], *r[-1])])
    elif k == 'terminal' and e['g'].get('name:en', '').startswith('Gate') is False and len(r) > 3 and a['id'] not in ('DNA', 'FTM'): a['t'].append(dict(p=flat(r), h=float(e['g'].get('building:levels', 0) or 0) * 5.2 or 10))
air['OKA']['t'] = [dict(p=flat(ring(byid[20229945])), h=20)] if ring(byid[20229945]) else air['OKA']['t']
air['OKA']['tower'] = [round(v, 1) for v in byid[854285301]['c']]
AIR = [a for a in air.values() if a['rw']]
for a in AIR: print(a['id'], a['en'], len(a['rw']), len(a['tw']), len(a['ap']), [(len(t['p']) // 2, t['h']) for t in a['t']], len(a['jb']))

# ---- lighthouses
LH = []
for e in D['sights']:
    if e['g'].get('man_made') == 'lighthouse' and not any(math.dist(e['c'], q[:2]) < 60 for q in LH):
        try: h = float(e['g'].get('height', 0))
        except ValueError: h = 0
        LH.append([*[round(v, 1) for v in e['c']], h or (31 if '残波' in e['g'].get('name', '') else 15 if e['g'].get('name') else 9)])

# ---- places for the map
BEACH = {'アラハビーチ': 'Araha Beach', 'トロピカルビーチ': 'Tropical Beach, Ginowan', '砂辺ビーチ': 'Sunabe Beach', '残波ビーチ': 'Zanpa Beach', 'ニライビーチ': 'Nirai Beach', '渡具知ビーチ': 'Toguchi Beach', 'ムーンビーチ': 'Moon Beach', 'ルネッサンスビーチ': 'Renaissance Beach', '万座ビーチ': 'Manza Beach',
 'ナビービーチ': 'Nabee Beach', 'みゆきビーチ': 'Miyuki Beach', 'ミッションビーチ': 'Mission Beach', '幸喜ビーチ': 'Kōki Beach', 'かりゆしビーチ': 'Kariyushi Beach', '部瀬名ビーチ': 'Busena Beach', '21世紀の森ビーチ': '21st Century Forest Beach', 'カヌチャビーチ': 'Kanucha Beach', '水納ビーチ': 'Minna Beach', '伊江ビーチ': 'Ie Beach', '古宇利ビーチ': 'Kouri Beach',
 'トケイ浜': 'Tokei Beach', '宇佐浜': 'Uzahama Beach', '伊計ビーチ': 'Ikei Beach', '浜比嘉ビーチ': 'Hamahiga Beach', '宇堅ビーチ': 'Uken Beach', '漢那ビーチ': 'Kanna Beach', '宜野座ビーチ': 'Ginoza Beach', 'あざまサンサンビーチ': 'Azama Sun Sun Beach', '新原ビーチ': 'Mībaru Beach', '百名ビーチ': 'Hyakuna Beach', '大度浜海岸': 'Ōdo Beach', '美々ビーチいとまん': 'Bibi Beach, Itoman',
 'オリオンECO美らSUNビーチ': 'Chura SUN Beach, Toyosaki', '西原きらきらビーチ': 'Nishihara Kirakira Beach', '北名城ビーチ': 'Kita-Nashiro Beach', '古座間味ビーチ': 'Furuzamami Beach', '阿真ビーチ': 'Ama Beach', '北浜ビーチ': 'Nishibama Beach, Aka', '渡嘉志久ビーチ': 'Tokashiku Beach', 'イーフビーチ': 'Eef Beach', 'ハテノ浜': 'Hatenohama', 'シンリ浜': 'Shinri Beach', '砂山ビーチ': 'Sunayama Beach',
 'パイナガマビーチ': 'Painagama Beach', '古野海岸': 'Yoshino Coast', '新城海岸': 'Aragusuku Coast', 'シギラビーチ': 'Shigira Beach', 'イムギャーマリンガーデン': 'Imgya Marine Garden', '渡口の浜': 'Toguchi-no-hama, Irabu', '佐和田の浜': 'Sawada-no-hama', '中の島海岸': 'Nakanoshima Coast', '底地ビーチ': 'Sukuji Beach', '米原ビーチ': 'Yonehara Beach', 'フサキビーチ': 'Fusaki Beach', '明石ビーチ': 'Akaishi Beach', 'コンドイビーチ': 'Kondoi Beach',
 '皆治浜': 'Kaiji Beach (star sand)', 'はいむるぶしビーチ': 'Haimurubushi Beach', 'トゥドゥマリの浜': 'Tsukigahama', 'イダの浜': 'Ida Beach', 'ナンタ浜': 'Nanta Beach', 'ナーマ浜': 'Nāma Beach', '比川浜': 'Higawa Beach', 'アイヤル浜': 'Aiyaru Beach', '谷茶浜': 'Tancha Beach', 'サンマリナビーチ': 'Sun Marina Beach', 'りざんシーパークビーチ': 'Rizzan Sea Park Beach', '石川ビーチ': 'Ishikawa Beach', 'トゥマイ浜': 'Tumai Beach, Tsuken', '南浜': 'Hae-no-hama, Hateruma', '長浜ビーチ': 'Nagahama Beach', 'アンチ浜': 'Anchi Beach, Sesoko'}
NEWJP = {'古野海岸': '吉野海岸', '北浜ビーチ': '北浜(ニシハマ)ビーチ', 'トゥドゥマリの浜': 'トゥドゥマリの浜(月ヶ浜)'}
SIGHT = {'ひめゆり平和祈念資料館': 'Himeyuri Peace Museum', '沖縄県平和祈念資料館': 'Peace Memorial Museum', '浦添市美術館': 'Urasoe Art Museum', '東平安名岬': 'Cape Higashi-Hennazaki', '西平安名岬': 'Cape Nishi-Hennazaki', '畳石': 'Tatami-ishi', '沖縄こどもの国': 'Okinawa Zoo & Museum', '東崎灯台': 'Cape Agarizaki', '下地島の通り池': 'Tōri-ike Ponds', '本部港': 'Motobu Port', '久米孔子廟': 'Kume Confucius Temple',
 '石垣鐘乳石洞': 'Ishigaki Limestone Cave', '金武観音寺': 'Kin Kannonji', 'アメリカンビレッジ': 'American Village', '茅打ちバンタ': 'Kayauchi Banta Cliff', '出雲大社 沖縄分社': 'Izumo Taisha Okinawa', '玉陵': 'Tamaudun Mausoleum', '末吉公園': 'Sueyoshi Park', '沖縄県立博物館・美術館 (おきみゅー)': 'Okinawa Prefectural Museum', '那覇メインプレイス': 'Naha Main Place', '守礼門': 'Shureimon Gate', '与儀公園': 'Yogi Park',
 '奥武山公園': 'Ōnoyama Park', '沖縄セルラースタジアム那覇': 'Cellular Stadium Naha', '今帰仁城': 'Nakijin Castle', '座喜味城': 'Zakimi Castle', '中城城跡': 'Nakagusuku Castle', '沖縄アリーナ': 'Okinawa Arena', '沖縄美ら海水族館': 'Churaumi Aquarium', '琉球村': 'Ryukyu Mura', '壺屋焼物博物館': 'Tsuboya Pottery Museum', 'ネオパークオキナワ': 'Neo Park Okinawa', '普天満宮': 'Futenma Shrine', 'DMMかりゆし水族館': 'DMM Kariyushi Aquarium',
 '瀬底大橋': 'Sesoko Bridge', '宇江城城跡': 'Uegusuku Castle, Kume', 'ジャングリア沖縄': 'JUNGLIA Okinawa', '宮古神社': 'Miyako Shrine', '石垣やいま村': 'Ishigaki Yaima Village', '波上宮': 'Naminoue Shrine', '石垣島離島ターミナル': 'Ishigaki Ferry Terminal', '栄町市場': 'Sakaemachi Market', '海洋博公園': 'Ocean Expo Park', 'おきなわTOWER': 'Okinawa Tower',
 '御神崎灯台': 'Cape Uganzaki', '平久保灯台': 'Cape Hirakubo', 'トロピカル王国 OKINAWAフルーツらんど': 'Okinawa Fruits Land', '海底地形': 'Yonaguni Monument', 'うえのドイツ文化村': 'Ueno German Village', '宮古島市総合博物館': 'Miyakojima City Museum', 'イオンタウン豊見城': 'AEON Town Tomigusuku', 'iias沖縄豊崎': 'iias Okinawa Toyosaki', '泊大橋': 'Tomari Bridge', '識名園': 'Shikina-en Garden', '喜屋武埼灯台': 'Cape Kyan', 
 '比地大滝': 'Hiji Falls', '体験王国むら咲むら': 'Murasaki Mura', '宮古島海中公園': 'Miyakojima Marine Park', '国際通り': None, '玉城城跡': 'Tamagusuku Castle', '知念城跡': 'Chinen Castle', '桃林寺': 'Tōrinji Temple', '識名宮': 'Shikinagū Shrine', '沖宮': 'Okinogū Shrine', '名護博物館': 'Nago Museum', '本部町立博物館': 'Motobu Museum', 'エイサー会館': 'Eisa Museum, Koza', '沖縄県総合運動公園': 'Okinawa Comprehensive Park', '海中道路': 'Kaichū Dōro', 'ビオスの丘': 'Bios no Oka', 'おきなわワールド': 'Okinawa World', '人面岩': None}
REN = {'沖縄県立博物館・美術館 (おきみゅー)': '沖縄県立博物館・美術館', 'おきなわTOWER': 'おきなわタワー', '今帰仁城': '今帰仁城跡', '座喜味城': '座喜味城跡', '海底地形': '与那国島海底地形', '御神崎灯台': '御神崎', '平久保灯台': '平久保崎', '喜屋武埼灯台': '喜屋武岬', '東崎灯台': '東崎', 'トロピカル王国 OKINAWAフルーツらんど': 'OKINAWAフルーツらんど'}
MISC = [e for z in D if z != 'beach' for e in D[z]]; P = []; miss = []
for jp, en in BEACH.items():
    q = [e for e in D['beach'] if e['g'].get('name') == jp]
    if q: P.append(['beach', en, NEWJP.get(jp, jp), *[round(v) for v in q[0]['c']]])
    else: miss.append(jp)
q = [e for e in D['beach'] if e['g'].get('name') == 'サンセットビーチ' and e['c'][0] < -3e5]
if q: P.append(['beach', 'Sunset Beach, Ishigaki', 'サンセットビーチ', *[round(v) for v in q[0]['c']]])
for jp, en in SIGHT.items():
    if not en: continue
    q = sorted([e for e in MISC if e['g'].get('name') == jp], key=lambda e: 'wikidata' not in e['g'])
    if q: P.append(['sight', en, REN.get(jp, jp), *([12744, -49302] if en == 'Churaumi Aquarium' else [round(v) for v in q[0]['c']])])      # the aquarium: at its upper entrance
    else: miss.append(jp)
P.append(['sight', 'Makishi Public Market', '第一牧志公設市場', -6119, 3964])      # 26.2143 N, 127.6886 E
APN = {'OKA': 'Naha Airport', 'ISG': 'New Ishigaki Airport', 'MMY': 'Miyako Airport', 'SHI': 'Shimojishima Airport', 'UEO': 'Kumejima Airport', 'OGN': 'Yonaguni Airport', 'HTR': 'Hateruma Airport', 'KTD': 'Kitadaitō Airport', 'MMD': 'Minamidaitō Airport', 'AGJ': 'Aguni Airport', 'IEJ': 'Iejima Airport', 'TRA': 'Tarama Airport', 'KJP': 'Kerama Airport'}
for a in AIR:
    if a['id'] in APN:
        a['en'] = APN[a['id']]; t = a['t'][0]['p'] if a['t'] else None; c = [sum(t[::2]) / (len(t) // 2), sum(t[1::2]) / (len(t) // 2)] if t else a['c']; P.append(['air', a['en'], a['jp'], round(c[0]), round(c[1])])
print('pins', len(P), 'missing', miss)
json.dump(dict(src='© OpenStreetMap contributors, ODbL', g=G, air=AIR, lh=LH, pins=P), open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
