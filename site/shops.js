/* Ryukyu World: restaurants, bars and cafes. A shopfront on the real building for every one, and a room to walk into. */
'use strict';
const FOOD_KIND = { restaurant: 'eat', casual_eatery: 'eat', food_and_drink: 'eat', food_court: 'eat', food_service: 'eat', bar: 'bar', lounge: 'bar', nightlife_venue: 'bar', brewery: 'bar', winery: 'bar',
  cafe: 'cafe', coffee_shop: 'cafe', smoothie_juice_bar: 'cafe', fast_food_restaurant: 'fast', food_truck_stand: 'fast' };
function foodKind(cat) {
  cat = String(cat || ''); if (cat === 'arcade') return 'arcade'; if (FOOD_KIND[cat]) return FOOD_KIND[cat];
  if (/store|shop$|market|delivery|bank|supplier|barber/.test(cat) && !/coffee|tea|dessert|ice_cream|bakery/.test(cat)) return null;
  if (/fast_food|burger|pizza|food_truck|sandwich/.test(cat)) return 'fast';
  if (/cafe|coffee|tea_room|bakery|dessert|ice_cream|juice/.test(cat)) return 'cafe';
  if (/(^|_)bar($|_)|pub|izakaya|brewery|lounge/.test(cat)) return 'bar';
  if (/restaurant|eatery|diner|ramen|soba|sushi|noodle|steak|grill|bistro/.test(cat)) return 'eat';
  return null;
}
const SHOP = KITCHEN;      // see food.js
SHOP.arcade = { label: 'Game centre ゲームセンター', icon: '🕹️', a: 0xff4fa3, b: 0x19c8ff, sign: 0x6a2bd0, wall: 0x2a2350, noren: 0xffe14a, floor: 0x1d2140, floor2: 0x2a2f5c, in: 0x2b2a55, trim: 0x19c8ff, lamp: 0xff4fa3, menu: [] };      // see arcade.js
const SHOP_KINDS = Object.keys(SHOP), WOOD = 0x6b4630;

/* ---------- outside: a shopfront kit that goes on the wall of the real building ---------- */
/* Things that say what is cooked here, big enough to read from across the street. (x, y, z) is the middle; they face -z. */
const FOODICON = {
  bowl(p, x, y, z) { p(gCyl(.5, .26, .4, 10), 0xffffff, x, y, z); p(gCyl(.51, .51, .06, 10), 0xd8281e, x, y + .12, z); p(gCyl(.46, .46, .05, 10), 0xf2cf86, x, y + .21, z, 0, .2); p(gSph(.13, 6, 5), 0xa5583a, x - .15, y + .28, z - .1, [1.5, .5, 1]); p(gSph(.09, 6, 4), 0x58b947, x + .2, y + .28, z); for (const s of [-.04, .06]) p(gCyl(.022, .022, 1.1, 4), 0x6b4630, x + .2 + s, y + .62, z, 0, 0, [0, 0, -.35]); },
  fish(p, x, y, z) { p(gSph(.5, 9, 7), 0x3f9ad8, x, y, z, [1.35, .62, .34], .15); p(gCone(.34, .5, 4), 0x2f7ab8, x + .8, y, z, [1, 1, .3], .1, [0, 0, Math.PI / 2]); p(gSph(.4, 8, 6), 0xeaf6ff, x - .06, y - .1, z - .05, [1.2, .42, .32]); p(gSph(.07, 6, 5), 0x15203a, x - .46, y + .08, z - .14); p(gCone(.16, .3, 4), 0x2f7ab8, x, y + .36, z, [1, 1, .3]); },
  flame(p, x, y, z) { p(gCone(.4, .95, 6), 0xff5a1e, x, y + .1, z, 0, 1); p(gCone(.24, .62, 6), 0xffc21f, x, y - .02, z - .14, 0, 1.3); p(gBox(1.3, .1, .5), 0x24304a, x, y - .42, z); for (let i = 0; i < 5; i++) p(gBox(.05, .06, .56), 0x8b929a, x - .5 + i * .25, y - .35, z); },
  steak(p, x, y, z) { p(gCyl(.62, .62, .08, 14), 0x2a2a30, x, y - .1, z, [1, 1, .8], 0, [1.1, 0, 0]); p(gSph(.42, 9, 6), 0x9a3a22, x - .05, y, z - .1, [1.15, .8, .42], .1); for (let i = 0; i < 3; i++) p(gBox(.05, .5, .05), 0x3a1408, x - .3 + i * .22, y, z - .28, 0, 0, [0, 0, .5]); p(gSph(.12, 6, 5), 0x58b947, x + .42, y - .1, z - .2); },
  skewer(p, x, y, z) { for (const s of [-.3, .1, .5]) { p(gCyl(.025, .025, 1.3, 4), 0xd9b98c, x + s, y, z, 0, 0, [0, 0, .25]); for (let i = 0; i < 3; i++) p(gSph(.15, 7, 5), i % 2 ? 0x7fb04a : 0xa85a2a, x + s - (i * .28 - .1) * .25, y - .1 + i * .28, z, [1, .85, 1], .1); } },
  curry(p, x, y, z) { p(gCyl(.66, .5, .12, 14), 0xffffff, x, y, z, 0, 0, [.7, 0, 0]); p(gSph(.34, 8, 6), 0xfffdf2, x - .24, y + .1, z - .04, [1, .7, .7], .2); p(gSph(.34, 8, 6), 0xa8601e, x + .22, y + .04, z - .08, [1.05, .5, .7], .1); p(gSph(.09, 5, 4), 0xff8a1e, x + .2, y + .2, z - .18); },
  pasta(p, x, y, z) { p(gCyl(.62, .46, .12, 14), 0xffffff, x, y - .15, z, 0, 0, [.5, 0, 0]); p(gSph(.36, 9, 6), 0xf7d679, x, y + .08, z, [1, .75, .8], .15); p(gSph(.18, 7, 5), 0xc8281e, x, y + .32, z, 0, .1); p(gSph(.07, 5, 4), 0x3fae3c, x + .1, y + .46, z); p(gCyl(.03, .03, 1, 5), 0xc9ced3, x + .42, y + .4, z, 0, 0, [0, 0, -.5]); },
  pizza(p, x, y, z) { p(gCyl(.68, .68, .12, 16), 0xd9953c, x, y, z, 0, 0, [1.25, 0, 0]); p(gCyl(.57, .57, .13, 16), 0xffd35a, x, y, z - .03, 0, .15, [1.25, 0, 0]); for (let i = 0; i < 6; i++) p(gCyl(.11, .11, .14, 8), i % 3 ? 0xc8281e : 0x3f9a48, x + Math.cos(i * 1.05) * .34, y + Math.sin(i * 1.05) * .32, z - .06, 0, .1, [1.25, 0, 0]); },
  burger(p, x, y, z) { p(gSph(.56, 12, 7), 0xe39a45, x, y + .18, z, [1, .62, 1], .1); p(gCyl(.6, .6, .1, 12), 0x5fc24a, x, y + .08, z); p(gCyl(.56, .56, .12, 12), 0xe8452c, x, y - .02, z); p(gCyl(.58, .58, .16, 12), 0x6b3a20, x, y - .14, z); p(gBox(.9, .05, .9), 0xffc21f, x, y - .05, z, 0, .2, [0, .78, 0]); p(gCyl(.55, .5, .2, 12), 0xe39a45, x, y - .32, z, 0, .1); },
  taco(p, x, y, z) { for (const s of [-1, 1]) p(gCyl(.6, .6, .06, 14), 0xf2bf4a, x, y, z + s * .16, 0, .15, [Math.PI / 2 + s * .18, 0, 0]); p(gSph(.5, 9, 6), 0x5fc24a, x, y + .22, z, [1, .7, .28]); p(gSph(.14, 6, 5), 0xe8452c, x - .2, y + .55, z); p(gSph(.14, 6, 5), 0xe8452c, x + .22, y + .52, z); p(gSph(.12, 6, 5), 0xffe14a, x + .02, y + .6, z, 0, .2); },
  cup(p, x, y, z) { p(gCyl(.4, .3, .55, 12), 0xffffff, x, y, z, 0, .2); p(new T.TorusGeometry(.19, .05, 6, 12), 0xffffff, x + .46, y, z, 0, .2); p(gCyl(.36, .36, .05, 12), 0x6b4226, x, y + .26, z); p(gCyl(.62, .56, .06, 14), 0xffffff, x, y - .32, z, 0, .1); for (const s of [-.14, .12]) p(gSph(.09, 6, 5), 0xffffff, x + s, y + .62 + s, z, [1, 1.7, 1], .5); },
  bread(p, x, y, z) { for (let i = 0; i < 5; i++) { const a = -1 + i * .5; p(gSph(.27 - Math.abs(i - 2) * .055, 8, 6), i % 2 ? 0xd98f3a : 0xe8a850, x + Math.sin(a) * .56, y - Math.cos(a) * .3 + .22, z, [.85, 1.05, .9], .1, [0, 0, a * .7]); } },
  cone(p, x, y, z) { p(gCone(.3, .8, 9), 0xe5a455, x, y - .3, z, 0, .1, [Math.PI, 0, 0]); p(gSph(.35, 9, 7), 0xff9fc8, x, y + .22, z, 0, .25); p(gSph(.29, 9, 7), 0xb48af0, x + .02, y + .56, z, 0, .25); p(gSph(.22, 8, 6), 0xffffff, x, y + .84, z, 0, .3); p(gSph(.08, 6, 5), 0xe8283c, x, y + 1.06, z, 0, .3); },
  pot(p, x, y, z) { p(gCyl(.56, .44, .38, 12), 0x3a3430, x, y - .1, z); p(gCyl(.5, .5, .05, 12), 0xe8642c, x, y + .1, z, 0, .3); for (const s of [-1, 1]) p(gBox(.2, .09, .2), 0x3a3430, x + s * .62, y, z); for (let i = 0; i < 4; i++) p(gSph(.11, 6, 5), [0xffffff, 0x58b947, 0xffffff, 0xffc21f][i], x - .27 + i * .18, y + .15, z + (i % 2 ? .14 : -.14)); for (const s of [-.16, .14]) p(gSph(.09, 6, 5), 0xffffff, x + s, y + .48 + s, z, [1, 1.7, 1], .5); },
  glass(p, x, y, z) { p(gCone(.42, .5, 12), 0x9fe8ff, x, y + .25, z, 0, .6, [Math.PI, 0, 0]); p(gCyl(.03, .03, .5, 5), 0xdff6ff, x, y - .2, z, 0, .5); p(gCyl(.24, .24, .04, 10), 0xdff6ff, x, y - .45, z, 0, .5); p(gSph(.1, 6, 5), 0x8fe01f, x + .18, y + .5, z, 0, .7); },
};
Object.assign(FOODICON, GOODSICON);
function shopGeo(kind) { if (KONB[kind]) return konbiniGeo(kind);      // faces -z, the wall is at z = 0, 5 m wide. Built from the front recipe f: awning, entrance, sign shape, what hangs there
  const C = SHOP[kind], ps = [], [aw, ent, sg, ico] = (C.f || 'none door neon glass').split(' '), dk = 0x24304a, tr = C.trim, B = (w, h, d, c, x, y, z, o) => ps.push(part(gBox(w, h, d), c, Object.assign({ p: [x, y, z] }, o || {}))), icon = (g, c, x, y, z, s, glow, rr) => ps.push(part(g, c, { p: [x, y, z], s: s || [1, 1, 1], glow: glow || 0, r: rr || [0, 0, 0] }));
  B(5, 3.3, .14, C.wall, 0, 1.65, -.05); B(5, 2.6, .18, tr, 0, -.8, -.07);
  if (kind === 'steak' || kind === 'pizza') for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) if ((r + i) % 2) B(.8, .3, .03, 0xa8543a, -2.05 + i * .82, .22 + r * .36, -.13);      // brick
  if (aw === 'slat' || kind === 'bistro') for (let i = 0; i < 17; i++) { const x = -2.4 + i * .3; if (x > -1.5 && x < .3 && aw === 'slat') B(.09, .7, .1, tr, x, 2.75, -.16); else B(.09, 3.1, .1, tr, x, 1.6, -.16); }
  if (kind === 'chinese') for (const x of [-2.3, 2.3]) ps.push(part(gCyl(.16, .16, 3.1, 8), 0xb3161a, { p: [x, 1.55, -.28] }), part(gCyl(.18, .18, .2, 8), 0xffd21f, { p: [x, 2.9, -.28], glow: .3 }));
  // awning
  const N = 9; if (aw === 'stripe' || aw === 'zig' || aw === 'tri') { for (let i = 0; i < N; i++) { const w = 5 / N, x = -2.5 + (i + .5) * w, c = aw === 'tri' ? [0x2f8a4a, 0xffffff, 0xc8281e][Math.floor(i / 3)] : i % 2 ? C.b : C.a; B(w, .07, 1.5, c, x, 2.76, -.74, { r: [-.38, 0, 0] }); if (aw === 'zig') ps.push(part(gCone(w * .52, .34, 3), c, { p: [x, 2.3, -1.44], r: [Math.PI, 0, 0], s: [1, 1, .25] })); else B(w, .22, .05, c, x, 2.4, -1.44); } }
  else if (aw === 'solid') { B(5, .08, 1.35, C.a, 0, 2.78, -.68, { r: [-.42, 0, 0] }); B(5, .3, .05, C.a, 0, 2.36, -1.3); B(5, .06, .06, C.b, 0, 2.24, -1.31, { glow: .2 }); }
  else if (aw === 'tile') { for (let i = 0; i < 13; i++) { ps.push(part(gCyl(.13, .13, 1.5, 6), i % 2 ? 0xc8502c : 0xd8653c, { p: [-2.4 + i * .4, 2.86, -.7], r: [Math.PI / 2 - .4, 0, 0] })); if (i % 3 === 1) B(.1, .05, 1.4, 0xf7efe0, -2.2 + i * .4, 2.92, -.7, { r: [-.4, 0, 0] }); } B(5.2, .14, .14, tr, 0, 2.5, -1.3); for (const x of [-2.4, 2.4]) B(.14, 2.5, .14, tr, x, 1.25, -1.3); }
  else if (aw === 'pagoda') { B(5.4, .12, 1.2, C.a, 0, 2.78, -.6, { r: [-.34, 0, 0] }); for (const x of [-2.6, 2.6]) B(.6, .1, 1.2, C.a, x, 2.9, -.62, { r: [-.34, 0, x > 0 ? .55 : -.55] }); B(5.2, .12, .12, C.b, 0, 2.56, -1.16, { glow: .2 }); }
  else if (aw === 'metal') { B(5, .1, 1.1, 0x3a3f46, 0, 2.75, -.55); for (let i = 0; i < 5; i++) ps.push(part(gSph(.1, 6, 5), 0xffd08a, { p: [-2 + i, 2.62, -.9], glow: 1.3 })); }
  else if (aw === 'slat') { B(5, .12, .9, tr, 0, 2.66, -.5); }
  else if (aw === 'none' ) { B(5, .06, .1, C.b, 0, 2.7, -.16, { glow: 1.3 }); for (const x of [-2.44, 2.44]) B(.06, 2.7, .1, C.b, x, 1.36, -.16, { glow: 1.3 }); }
  // entrance and window
  const win = (x, w, y0, h, c, glow) => { B(w, h, .08, c || 0x9fdcf0, x, y0 + h / 2, -.13, { glow: glow === undefined ? .25 : glow }); B(w + .14, .08, .14, tr, x, y0 + h, -.14); B(w + .14, .08, .14, tr, x, y0, -.14); for (const s of [-.5, 0, .5]) B(.06, h, .12, tr, x + s * w, y0 + h / 2, -.15); };
  if (ent === 'shoji') { B(1.5, 2.2, .08, 0xfff6dc, -.6, 1.1, -.14, { glow: .35 }); for (const x of [-1.4, .2]) B(.09, 2.3, .16, tr, x, 1.15, -.15); B(1.7, .1, .16, tr, -.6, 2.26, -.15); for (let i = 1; i < 6; i++) B(.03, 2.2, .1, tr, -1.35 + i * .25, 1.1, -.17); for (let i = 1; i < 5; i++) B(1.5, .03, .1, tr, -.6, i * .44, -.17); win(1.4, 1.7, 1.0, 1.1, 0xfff0c8, .4); }
  else if (ent === 'noren') { B(1.6, 2.2, .08, 0x5a3a22, -.6, 1.1, -.12); B(1.3, 1.1, .1, 0xffe9b8, -.6, 1.55, -.14, { glow: .5 }); win(1.4, 1.8, .95, 1.2, 0xffe9b8, .5); B(1.8, .07, .5, tr, 1.4, .92, -.36); for (const x of [.9, 1.5, 2.1]) ps.push(part(gCyl(.16, .16, .08, 9), C.a, { p: [x, .5, -.8] }), part(gCyl(.04, .06, .5, 6), dk, { p: [x, .24, -.8] })); }
  else if (ent === 'glass') { B(1.6, 2.3, .06, 0x8fd0e4, -.6, 1.16, -.14, { glow: .3 }); for (const x of [-1.42, -.6, .22]) B(.06, 2.36, .12, 0xe6ecef, x, 1.18, -.15); B(1.7, .08, .12, 0xe6ecef, -.6, 2.34, -.15); for (const s of [-.12, .12]) B(.04, .6, .06, dk, -.6 + s, 1.15, -.21); win(1.4, 1.9, .55, 1.65, 0x9fdcf0, .3); B(.42, .26, .03, 0xfff6e0, -1.0, 1.5, -.19, { glow: .4 }); }
  else if (ent === 'saloon') { B(1.6, 2.3, .06, 0x3a1f12, -.6, 1.16, -.12); for (const s of [-1, 1]) { B(.72, 1.1, .07, 0x9a5a30, -.6 + s * .39, 1.15, -.2); for (let i = 0; i < 4; i++) B(.6, .05, .04, 0x5a3018, -.6 + s * .39, .8 + i * .24, -.25); } for (const x of [-1.45, .25]) B(.12, 2.4, .2, 0x5a3018, x, 1.2, -.17); win(1.4, 1.7, .95, 1.15, 0xffd08a, .5); }
  else if (ent === 'counter') { B(3.6, 1.05, .3, C.b, -.5, .53, -.24); B(3.8, .09, .6, tr, -.5, 1.08, -.36); B(3.5, 1.2, .08, 0x4a3a34, -.5, 1.72, -.12); for (let i = 0; i < 4; i++) B(.62, .42, .05, [0xffe14a, 0xffffff, 0xff9f7a, 0xbfe9ff][i], -1.75 + i * .82, 2.06, -.18, { glow: .6 }); for (let i = 0; i < 5; i++) ps.push(part(gCyl(.1, .08, .24, 8), [0xffffff, 0xe8452c, 0x3fbfa8, 0xffc21f, 0xff8fc0][i], { p: [-1.9 + i * .66, 1.25, -.34] })); B(.9, 2.2, .08, tr, 1.95, 1.1, -.13); B(.6, .8, .06, 0x9fdcf0, 1.95, 1.6, -.17, { glow: .3 }); }
  else { B(1.2, 2.3, .1, 0x15122b, -.6, 1.15, -.14); B(.36, .36, .06, C.lamp, -.6, 1.7, -.2, { glow: 1.2 }); B(.05, .5, .06, 0xd9b98c, -.18, 1.1, -.22); win(1.4, 1.5, 1.2, .8, C.lamp, .5); }
  B(1.5, .04, .8, C.a, -.6, .03, -.62);
  if (ent === 'shoji' || ent === 'noren') { const n = ent === 'noren' ? 5 : 3, w = ent === 'noren' ? .42 : .48; for (let i = 0; i < n; i++) { const x = -.6 + (i - (n - 1) / 2) * (w + .02); B(w, .62, .04, C.noren, x, 1.98, -.3); B(.16, .16, .05, 0xffffff, x, 1.96, -.31); } }
  // sign board: the name is written on it by updateSigns
  if (sg === 'board') { B(4.4, .86, .12, C.sign, 0, 3.6, -.14, { glow: .15 }); B(4.52, .06, .16, tr, 0, 4.05, -.14); B(4.52, .06, .16, tr, 0, 3.15, -.14); }
  else if (sg === 'wood') { B(4.4, .84, .14, C.sign, 0, 3.6, -.14, { glow: .06 }); for (const x of [-2.24, 2.24]) ps.push(part(gCyl(.12, .12, 1.0, 6), tr, { p: [x, 3.6, -.16] })); B(4.8, .1, .34, tr, 0, 4.12, -.2); }
  else if (sg === 'arch') { B(4.4, .84, .12, C.sign, 0, 3.6, -.14, { glow: .15 }); ps.push(part(gCyl(1.5, 1.5, .1, 20, 1), C.sign, { p: [0, 3.95, -.12], r: [Math.PI / 2, 0, 0], s: [1.25, 1, .5], glow: .1 })); for (let i = 0; i < 9; i++) ps.push(part(gSph(.07, 6, 5), 0xfff0b0, { p: [-2.1 + i * .525, 3.1, -.22], glow: 1.4 })); }
  else if (sg === 'round') { B(4.0, .84, .12, C.sign, 0, 3.6, -.14, { glow: .15 }); for (const x of [-2, 2]) ps.push(part(gCyl(.42, .42, .12, 14), C.sign, { p: [x, 3.6, -.14], r: [Math.PI / 2, 0, 0], glow: .15 })); }
  else { B(4.4, .84, .1, C.sign, 0, 3.6, -.12); for (const y of [3.14, 4.06]) B(4.5, .05, .1, C.b, 0, y, -.18, { glow: 1.6 }); for (const x of [-2.24, 2.24]) B(.05, .92, .1, C.lamp, x, 3.6, -.18, { glow: 1.6 }); }
  // the big model of the food, and lanterns
  const id = ico === 'lanterns' ? null : kind === 'curry' ? 'curry' : ico; if (id && FOODICON[id]) { B(.5, .1, .5, dk, 1.75, 4.14, -.3); FOODICON[id](icon, 1.75, 4.72, -.35); }
  const lan = (x, y, c) => ps.push(part(gSph(.24, 8, 6), c, { p: [x, y, -1.05], s: [1, 1.35, 1], glow: .9 }), part(gBox(.2, .07, .2), dk, { p: [x, y + .33, -1.05] }), part(gBox(.2, .07, .2), dk, { p: [x, y - .33, -1.05] }));
  if (ico === 'lanterns' || kind === 'yakitori') { for (let i = 0; i < 6; i++) if (kind !== 'chinese' || i % 2) lan(-2.15 + i * .86, 2.2, i % 3 === 1 && kind !== 'chinese' ? 0xfff0d0 : 0xe8281e); } else if (kind === 'eat' || kind === 'ramen' || kind === 'okisoba' || kind === 'yakiniku') lan(.5, 1.95, 0xe8281e);
  // on the pavement
  if (ent !== 'door') { for (const s of [0, 1]) B(.62, .92, .05, 0x2b3a4a, 2.05, .5, -1.3 + s * .3, { r: [s ? -.2 : .2, 0, 0] }); for (let i = 0; i < 3; i++) B(.4, .05, .02, 0xffffff, 2.05, .72 - i * .18, -1.37 + i * .035, { glow: .5 }); }
  if (C.base === 'cafe') { ps.push(part(gCyl(.36, .36, .05, 12), 0xffffff, { p: [-2.0, .72, -1.0] }), part(gCyl(.04, .16, .7, 6), dk, { p: [-2.0, .36, -1.0] })); for (const s of [-1, 1]) B(.32, .05, .32, C.a, -2.0 + s * .52, .44, -1.05), B(.05, .4, .3, C.a, -2.0 + s * .68, .62, -1.05); }
  else if (kind === 'izakaya' || kind === 'yakitori') { for (const x of [-2.1, -1.75]) B(.44, .34, .36, x < -2 ? 0xffc21f : 0xd8452c, x, .18, -.7); ps.push(part(gCyl(.26, .26, .5, 9), 0xe9dcc3, { p: [-2.0, .6, -.7] })); }
  else if (kind === 'seafood' || kind === 'sushi') { B(1.0, .5, .55, 0xffffff, -2.0, .26, -.8); B(.9, .06, .46, 0xcfefff, -2.0, .54, -.8, { glow: .3 }); for (const x of [-2.25, -1.8]) ps.push(part(gSph(.14, 7, 5), x < -2 ? 0xff7a5a : 0x5fb0e0, { p: [x, .62, -.8], s: [1.9, .6, .9] })); }
  else if (ent !== 'door') ps.push(part(gCyl(.24, .18, .36, 8), 0xc8663a, { p: [-2.1, .18, -.6] }), part(gIco(.34, 0), 0x4fae48, { p: [-2.1, .62, -.6] }));
  return merge(ps);
}
function hutGeo() {      // a small stand-alone eatery under an Okinawan red-tile roof, for places with no building on record
  return merge([part(gBox(6, 5.4, 4.6), 0xf3e9d8, { p: [0, .7, 2.3] }), part(new T.ConeGeometry(1, 1.7, 4, 1, false, Math.PI / 4), 0xd0502c, { p: [0, 4.25, 2.3], s: [4.9, 1, 3.9] }),
    part(gBox(1.7, .16, .34), 0xfff6e6, { p: [0, 5.02, 2.3] }), part(gSph(.26, 6, 5), 0xc8663a, { p: [0, 5.3, 2.3] }), part(gBox(1.1, 1.0, .06), 0x9fdcf0, { p: [-3.02, 1.7, 2.3], r: [0, Math.PI / 2, 0], glow: .2 }), part(gBox(1.1, 1.0, .06), 0x9fdcf0, { p: [3.02, 1.7, 2.3], r: [0, Math.PI / 2, 0], glow: .2 })]);
}
for (const k of SHOP_KINDS) { makeInst('shop_' + k, shopGeo(k), MOBILE ? 50 : 90, scatterMat); INST['shop_' + k].q = []; }
makeInst('hut', hutGeo(), 80, scatterMat); makeInst('khut', konbiniHut(), 20, scatterMat);
const Y_AXIS = new T.Vector3(0, 1, 0);

function shopTilesReady(q) { for (const set of NAHA.sets) { if (!set.idx[q.t.key]) continue; const tt = NAHA.tiles.get(set.dir + ':' + q.t.key); if (!tt || (tt.state !== 3 && tt.state !== -1)) return false; } return true; }
/* find the wall this place's front goes on: the building its map point sits in, else the nearest wall, else its own little hut */
function placeShop(q) {
  const t = q.t, S = NAHA.size, lx = q.x - t.tx * S, lz = q.z - t.tz * S, opts = []; q.placed = 1; q.kit = 0; q.dx = q.x; q.dz = q.z; q.nh = 0; if (townShop(q)) return;
  if (heightAt(q.x, q.z) < .35) return;      // on a pier or the sand: just the sign
  const a0 = clamp(Math.floor((lx - 14) / 16), 0, 47), a1 = clamp(Math.floor((lx + 14) / 16), 0, 47), c0 = clamp(Math.floor((lz - 14) / 16), 0, 47), c1 = clamp(Math.floor((lz + 14) / 16), 0, 47);
  for (const set of NAHA.sets) {
    const tt = NAHA.tiles.get(set.dir + ':' + t.key); if (!tt || !tt.cg) continue; const seen = new Set();
    for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) {
      const arr = tt.cg[c * 48 + a]; if (!arr) continue;
      for (const fi of arr) {
        if (seen.has(fi)) continue; seen.add(fi); const f = tt.foot[fi]; if (f.gen || f.hut) continue;
        const inside = lx >= f.a0 && lx <= f.a1 && lz >= f.c0 && lz <= f.c1 && nahaPip(f, lx, lz);
        for (let i = 0; i < f.n; i++) {
          const j = (i + 1) % f.n, ax = f.xs[i], az = f.zs[i], ex = f.xs[j] - ax, ez = f.zs[j] - az, L = Math.hypot(ex, ez); if (L < 2.6) continue;
          const half = Math.min(2.5, L / 2), u = clamp(((lx - ax) * ex + (lz - az) * ez) / L, half, L - half), px = ax + ex / L * u, pz = az + ez / L * u, d = Math.hypot(lx - px, lz - pz);
          if (d > (inside ? 70 : 12)) continue;
          opts.push({ f, px, pz, ux: ex / L, uz: ez / L, L, u, half, s: d + (inside ? 0 : 8) + (L < 4.2 ? 3 : 0) });
        }
      }
    }
  }
  townWalls(t, lx, lz, opts); opts.sort((a, b) => a.s - b.s);
  const doors = t.doors || (t.doors = []), free = (x, z, r) => !doors.some((d) => Math.hypot(d[0] - x, d[1] - z) < r);
  const out = (o) => { let nx = o.uz, nz = -o.ux; if (nahaPip(o.f, o.px + nx * .4, o.pz + nz * .4)) { nx = -nx; nz = -nz; } return [nx, nz]; };
  for (let k = 0; k < Math.min(opts.length, 8); k++) {
    const o = opts[k], n = out(o);
    for (const sl of [0, 5, -5, 10, -10]) {
      const u = o.u + sl; if (u < o.half - .01 || u > o.L - o.half + .01) continue;
      const px = o.px + o.ux * sl, pz = o.pz + o.uz * sl, wx = t.tx * S + px, wz = t.tz * S + pz, fx = wx + n[0] * 1.7, fz = wz + n[1] * 1.7, sy = Math.min(groundAt(fx, fz), groundAt(wx, wz));
      if (sy < .3 || !free(px, pz, 4.8) || nahaBlocked(fx, fz, sy + 1)) continue;
      doors.push([px, pz]); if (t.plan) doorClear(t.plan, px, pz); q.kit = 1; q.kx = wx + n[0] * .06; q.kz = wz + n[1] * .06; q.ky = sy; q.kr = Math.atan2(-n[0], -n[1]); q.ks = clamp(o.L / 5, .56, 1);
      q.dx = fx; q.dz = fz; q.nh = Math.atan2(n[0], -n[1]); q.lx = wx + n[0] * .5; q.lz = wz + n[1] * .5; q.y = sy + 5; return;
    }
  }
  if (opts.length) {      // no frontage left on this building (a mall, a food hall): it shares a doorway
    const o = opts[0], n = out(o), wx = t.tx * S + o.px, wz = t.tz * S + o.pz; q.dx = wx + n[0] * 1.7; q.dz = wz + n[1] * 1.7; q.nh = Math.atan2(n[0], -n[1]);
    q.lx = wx + n[0] * .5; q.lz = wz + n[1] * .5; q.y = groundAt(q.dx, q.dz) + 6 + hash(q.x, q.z, 72) * 5; return;
  }
  if (lx < 9 || lz < 9 || lx > S - 9 || lz > S - 9 || !free(lx, lz, 10)) return;
  const h = hash(Math.floor(q.x), Math.floor(q.z), 71) * 6.283, nx = Math.sin(h), nz = -Math.cos(h), ux = -nz, uz = nx, gy = groundAt(q.x, q.z);
  const xs = new Float32Array(4), zs = new Float32Array(4); let k = 0, a0h = 1e9, a1h = -1e9, c0h = 1e9, c1h = -1e9;
  for (const [su, sn] of [[-3, -2.3], [3, -2.3], [3, 2.3], [-3, 2.3]]) {
    const x = lx + ux * su + nx * sn, z = lz + uz * su + nz * sn, wx = t.tx * S + x, wz = t.tz * S + z; if (heightAt(wx, wz) < .35 || nahaBlocked(wx, wz, gy + 1)) return;
    xs[k] = x; zs[k++] = z; a0h = Math.min(a0h, x); a1h = Math.max(a1h, x); c0h = Math.min(c0h, z); c1h = Math.max(c1h, z);
  }
  if (nahaBlocked(q.x, q.z, gy + 1) || (t.roads && onRoad(t, lx, lz, 2.6))) return;      // no stalls in the middle of a street
  const fi = t.foot.length; t.foot.push({ xs, zs, n: 4, a0: a0h, a1: a1h, c0: c0h, c1: c1h, top: gy + 4.2, hut: 1 });
  for (let c = clamp(Math.floor(c0h / 16), 0, 47); c <= clamp(Math.floor(c1h / 16), 0, 47); c++) for (let a = clamp(Math.floor(a0h / 16), 0, 47); a <= clamp(Math.floor(a1h / 16), 0, 47); a++) (t.cg[c * 48 + a] || (t.cg[c * 48 + a] = [])).push(fi);
  doors.push([lx, lz]); if (t.plan) doorClear(t.plan, lx, lz); q.kit = 1; q.hut = 1; q.kx = q.x + nx * 2.3; q.kz = q.z + nz * 2.3; q.ky = gy; q.kr = Math.atan2(-nx, -nz); q.ks = 1;
  q.dx = q.x + nx * 4; q.dz = q.z + nz * 4; q.nh = Math.atan2(nx, -nz); q.lx = q.kx; q.lz = q.kz; q.y = gy + 6.2;
}
function updateShops(food) {
  food.sort((a, b) => a.dd - b.dd); const KN = MOBILE ? 110 : 240, n = {}; for (const k of SHOP_KINDS) n[k] = 0; let placed = 0, huts = 0; if (food.length > KN) food.length = KN; NAHA.food = food;
  const H = INST.hut, KH = INST.khut; let kh = 0;
  for (const q of food) {
    if (!q.placed) { if (placed >= 30 || !shopTilesReady(q)) continue; placeShop(q); placed++; if (q.sp && q.lx !== undefined) dropPoi(q); }
    if (!q.kit) continue; const I = INST['shop_' + q.kind]; if (n[q.kind] >= I.cap) continue;
    _m.compose(_p.set(q.kx - OX, q.ky, q.kz - OZ), _q.setFromAxisAngle(Y_AXIS, q.kr), _s.set(q.ks, 1, 1)); _m.toArray(I.mesh.instanceMatrix.array, n[q.kind] * 16); { const j = n[q.kind] * 3, C = I.mesh.instanceColor.array, h = q.id % 7; C[j] = [1, .94, 1, .97, .9, 1, .98][h]; C[j + 1] = [1, .97, .95, 1, .93, .97, .9][h]; C[j + 2] = [1, 1, .9, .93, 1, .9, .97][h]; } I.q[n[q.kind]++] = q;
    if (q.hut && KONB[q.kind]) { if (kh < KH.cap) { _m.compose(_p, _q, _s.set(1, 1, 1)); _m.toArray(KH.mesh.instanceMatrix.array, kh++ * 16); } } else if (q.hut && huts < H.cap) { _m.compose(_p, _q, _s.set(1, 1, 1)); _m.toArray(H.mesh.instanceMatrix.array, huts++ * 16); }
  }
  for (const k of SHOP_KINDS) { const M = INST['shop_' + k].mesh; M.count = n[k]; M.visible = n[k] > 0; M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true; M.boundingSphere = null; M.userData.q = INST['shop_' + k].q; }
  KH.mesh.count = kh; KH.mesh.instanceMatrix.needsUpdate = true; H.mesh.count = huts; H.mesh.instanceMatrix.needsUpdate = true;
}
/* The real name on each shopfront's sign board. A small pool of boards follows the nearest fronts; each name is drawn once and kept. */
const BOARDS = { pool: [], n: MOBILE ? 12 : 34, tex: new Map(), t: 0 };
function boardTex(q) {
  let e = BOARDS.tex.get(q.id); if (e) { e.t = tNow; return e.x; } const K = SHOP[q.kind], cv = document.createElement('canvas'); cv.width = 512; cv.height = 92; const c = cv.getContext('2d'); c.fillStyle = '#' + hexs(K.sign); c.fillRect(0, 0, 512, 92); c.fillStyle = K.ink || '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const name = KONB[q.kind] ? KONB[q.kind].chain : q.full, jp = /[\u3040-\u9fff]/.test(name), fam = jp ? (q.id % 3 === 0 ? '"Yuji Syuku","Hiragino Mincho ProN","Yu Mincho",serif' : '"M PLUS Rounded 1c","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif') : ['Georgia,serif', '"M PLUS Rounded 1c",sans-serif', '"Trebuchet MS",sans-serif'][q.id % 3]; c.font = '800 58px ' + fam; c.fillText(name.replace(/\s*[（(].*$/, '') || name, 256, 49, 484);
  const x = new T.CanvasTexture(cv); x.minFilter = T.LinearMipmapLinearFilter; x.anisotropy = 4; BOARDS.tex.set(q.id, { x, t: tNow }); if (BOARDS.tex.size > BOARDS.n * 3) { let old = null; for (const [k, v] of BOARDS.tex) if (v.t < tNow - 2 && (!old || v.t < old[1].t)) old = [k, v]; if (old) { old[1].x.dispose(); BOARDS.tex.delete(old[0]); } } return x;
}
const hexs = (n) => ('000000' + n.toString(16)).slice(-6);
const boardGeo = new T.PlaneGeometry(4.0, .72), boardVert = `varying vec2 vUv;varying vec3 vW,vN;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`, boardFrag = `uniform sampler2D map;varying vec2 vUv;varying vec3 vW,vN;${GL_COMMON}
  void main(){vec3 col=texture2D(map,vUv).rgb;vec3 n=normalize(vN);vec3 lit=col*(mix(uAmbGnd,uAmbSky,.6)+uSunCol*max(dot(n,uSunDir),0.)*.8);lit=mix(lit,col*1.15,uNight*.85);gl_FragColor=vec4(fogged(lit,vW),1.);}`;
function updateBoards() {
  if (!NAHA.food) return; BOARDS.t -= 1; if (BOARDS.t > 0) return; BOARDS.t = 12; let k = 0, made = 0;
  for (const q of NAHA.food) {
    if (k >= BOARDS.n) break; if (!q.kit || q.kind === 'arcade' || q.dd > 130) continue; if (!BOARDS.tex.has(q.id) && made++ > 2) continue;
    let m = BOARDS.pool[k]; if (!m) { m = new T.Mesh(boardGeo, new T.ShaderMaterial({ uniforms: Object.assign({ map: { value: null } }, U), vertexShader: boardVert, fragmentShader: boardFrag })); scene.add(m); BOARDS.pool.push(m); }
    m.material.uniforms.map.value = boardTex(q); const s = Math.sin(q.kr), c = Math.cos(q.kr); const zo = KONB[q.kind] ? .49 : .225; m.position.set(q.kx - s * zo - OX, q.ky + 3.6, q.kz - c * zo - OZ); m.rotation.y = q.kr + Math.PI; m.scale.x = q.ks; m.visible = true; k++;
  }
  for (; k < BOARDS.pool.length; k++) BOARDS.pool[k].visible = false;
}
function shopsAtDoor() {      // restaurants whose door you are standing at
  const r = []; if (!NAHA.food) return r;
  for (const q of NAHA.food) { if (!q.placed || q.fl !== undefined && Math.abs(q.fl - P.y) > 2.4 || q.fl === undefined && MARKS.ceil) continue; const d = Math.hypot(q.dx - P.x, q.dz - P.z); if (d < (q.fl === undefined ? 5.5 : 3)) { q.dr = d; r.push(q); } }
  return r.sort((a, b) => a.dr - b.dr);
}

/* ---------- what is on record about a place ---------- */
function fmtTel(p) {
  let d = String(p || '').replace(/[^\d+]/g, ''); if (!d) return ''; if (d.startsWith('+81')) d = '0' + d.slice(3); else if (d.startsWith('+')) return d;
  if (/^0120\d{6}$/.test(d)) return d.replace(/(\d{4})(\d{3})(\d{3})/, '$1-$2-$3');
  if (/^0[5789]0\d{8}$/.test(d)) return d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
  if (/^0980\d{6}$/.test(d)) return d.replace(/(\d{4})(\d{2})(\d{4})/, '$1-$2-$3');
  if (/^098\d{7}$/.test(d)) return d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
  return d;
}
function copyText(text, btn) {      // to the clipboard, with a fallback for pages that are not allowed to use it
  const done = (ok) => { const o = btn.textContent; btn.textContent = ok ? 'Copied ✓' : 'Could not copy'; setTimeout(() => { btn.textContent = o; }, 1600); };
  const old = () => { let ok = false; try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; document.body.append(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) { ok = false; } done(ok); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), old); else old(); } catch (e) { old(); }
}
function bizRows(q) {
  const tel = fmtTel(q.tel), dial = String(q.tel || '').replace(/[^\d+]/g, ''), ll = xz2ll(q.x, q.z), at = ll[1].toFixed(6) + ',' + ll[0].toFixed(6), ext = { target: '_blank', rel: 'noopener noreferrer' };
  const gmap = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q.addr ? q.full + ' ' + q.addr : at);
  const amap = 'https://maps.apple.com/?q=' + encodeURIComponent(q.full) + (q.addr ? '&address=' + encodeURIComponent(q.addr) : '&ll=' + at);
  const copy = (label, text) => { const b = el('button', { type: 'button' }, label); b.addEventListener('click', () => copyText(text, b)); return b; };
  return el('div', { class: 'list' },
    el('div', { class: 'item' }, el('span', { class: 'ic' }, '📍'), el('span', null, el('b', null, 'Address 住所'), el('div', null, q.addr || 'No address on record for this place.'),
      el('div', { class: 'links' }, q.addr ? copy('Copy address', q.addr) : null, el('a', Object.assign({ href: gmap }, ext), 'Google Maps ↗'), el('a', Object.assign({ href: amap }, ext), 'Apple Maps ↗')))),
    el('div', { class: 'item' }, el('span', { class: 'ic' }, '☎️'), el('span', null, el('b', null, 'Phone 電話'), el('div', null, tel || 'No phone number on record for this place.'),
      tel ? el('div', { class: 'links' }, copy('Copy number', tel), el('a', { href: 'tel:' + dial }, 'Dial 📞')) : null)));
}
const BIZ_SRC = 'Name, address and phone number are from Overture Maps open data, and can be out of date.';
function openBiz(q) {      // tap a sign: the card for any shop, office, hotel or restaurant
  const K = q.kind && SHOP[q.kind];
  openModal(el('div', null, el('h2', { id: 'mTitle' }, q.full, el('small', null, K ? K.label : q.cat || 'Place')), q.made ? null : bizRows(q),
    K && q.kind !== 'arcade' ? el('p', null, el('b', null, q.chain >= 0 ? 'Known for: ' : 'Typically here: '), shopMenu(q).slice(0, 4).map((d) => DATA.foods[d.id][1]).join(', ') + '.') : null, K && q.kind !== 'arcade' && !K.goods ? realMenu(q) : null,
    K ? el('p', null, q.kind === 'arcade' ? 'Walk up to its door and you can go inside: a claw game and gachapon are waiting.' : 'Walk up to its door and you can go inside.') : null, el('p', { class: 'src' }, q.made ? 'A made-up shop in a real street.' : BIZ_SRC)));
}
function shopMenu(q) {      // a chain's known items, else this kind of kitchen's dishes: the first two always, the rest by the shop
  if (q.chain >= 0) return CHAIN[q.chain][3]; const m = SHOP[q.kind].d || [], out = m.slice(0, 2), rest = m.slice(2); let s = q.id; while (out.length < 6 && rest.length) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; out.push(rest.splice((s >>> 8) % rest.length, 1)[0]); } return out;
}
const yen = (y) => '¥' + String(y).replace(/\B(?=(\d{3})+$)/g, ',');
function realMenu(q) { const ext = { target: '_blank', rel: 'noopener noreferrer' }; return el('div', { class: 'links' }, q.web ? el('a', Object.assign({ href: q.web }, ext), 'Their website ↗') : null, el('a', Object.assign({ href: 'https://www.google.com/search?q=' + encodeURIComponent(q.full + ' ' + (q.addr ? q.addr.replace(/〒.*/, '').slice(0, 24) : '沖縄') + ' メニュー') }, ext), 'Look up today\'s real menu ↗')); }
function openShop(q) {      // at the counter
  const K = SHOP[q.kind], acts = el('div', { class: 'acts' }), info = el('p', { 'aria-live': 'polite' }), price = 2, subs = [];
  for (const it of shopMenu(q)) {
    const id = it.id, f = DATA.foods[id]; if (!f) continue; const small = el('small', null, '');
    const label = () => { small.textContent = (it.y ? 'usually about ' + yen(it.y) + ' · ' : '') + 'in the game ' + price + ' glass, you have ' + S.glass; }; subs.push(label); label();
    const btn = el('button', { class: 'act', on: { click: () => {
      if (S.glass < price) { info.textContent = 'You need ' + price + ' Ryukyu glass. They float on the lagoon just offshore: ride through them.'; return; }
      S.glass -= price; tasted(id); P.buffT = 150; S.words.kwatchi = 1; S.words.nuchigusui = 1; bagGive(id, 1); save(); chefSay('Kwatchī sabira!');
      info.textContent = ''; info.append(el('b', null, 'Kwatchī sabira! '), f[3] + ' You move 15% faster for a while, and a second portion is in your bag.'); ding(990, 1485); btn.disabled = true; for (const l of subs) l();
    } } }, el('span', { class: 'ic' }, f[0]), el('span', null, el('b', null, f[1] + ' ' + f[2]), small));
    acts.append(btn);
  }
  openModal(el('div', null, el('div', { class: 'head' }, el('div', { class: 'seal' }, el('span', null, K.icon), el('small', null, 'MENU')), el('div', null, el('h2', { id: 'mTitle' }, q.full, el('small', null, K.label)))),
    acts, info, realMenu(q), bizRows(q), el('p', { class: 'src' }, (q.chain >= 0 ? 'Things ' + CHAIN[q.chain][2] + ' is known for; what is on sale changes. ' : 'Dishes and everyday prices typical of this kind of place in Okinawa, not this kitchen\'s own list. ') + BIZ_SRC)));
}

/* ---------- inside: one room, dressed for the kind of place ---------- */
let INSIDE = null;
const inScene = new T.Scene(); inScene.background = new T.Color(0x191320);
const IN = { mesh: null, pane: null, board: null, chef: null, bubble: null, bubbleT: 0, busy: false };
const ROOM4 = {      // the four basic rooms
  eat: { floor: 0xc89a66, floor2: 0xb98856, in: 0xf6ead2 }, bar: { floor: 0x5a4050, floor2: 0x4c3444, in: 0x4a3a6a }, cafe: { floor: 0xe6cfa8, floor2: 0xdcc296, in: 0xfdf6ea }, fast: { floor: 0xfff6e6, floor2: 0xe8452c, in: 0xfff1c9 } };
const ROOMX = {      // and how each kitchen paints them
  okisoba: { in: 0xf3e6c8, floor: 0xb98856, floor2: 0xa87848 }, izakaya: { in: 0x7a5236, floor: 0x5a3a24, floor2: 0x4c3020 }, sushi: { in: 0xefe2c6, floor: 0x9aa3a8, floor2: 0x8a949a }, ramen: { in: 0xfff0d0, floor: 0x8a8f94, floor2: 0x7a7f84 }, yakiniku: { in: 0x5a443a, floor: 0x3a302c, floor2: 0x2f2724 }, steak: { in: 0xc98a5a, floor: 0x8a5a38, floor2: 0x7a4c2e }, yakitori: { in: 0x8a6040, floor: 0x5a3a24, floor2: 0x4c3020 }, curry: { in: 0xffd98a, floor: 0xd8a45a, floor2: 0xc87a2e }, italian: { in: 0xf6dcb4, floor: 0xc8704a, floor2: 0xb8603c }, pizza: { in: 0xf6dcb4, floor: 0xf3e9dc, floor2: 0x2f8a4a }, burger: { floor: 0xffffff, floor2: 0x24304a }, taco: { in: 0xffc86a, floor: 0xd8794a, floor2: 0xc86a3c }, seafood: { in: 0xcfe9f4, floor: 0x9ab8c4, floor2: 0x8aa8b4 }, bakery: { in: 0xfbe3bc }, sweets: { in: 0xffe0ee, floor: 0xffffff, floor2: 0xffd0e4 }, chinese: { in: 0xd8453a, floor: 0x8a3a2a, floor2: 0x7a3022 }, korean: { in: 0xf0e4d2, floor: 0xa88a6a, floor2: 0x987a5c }, asian: { in: 0xf7d68a, floor: 0xa87848, floor2: 0x98683c }, shabu: { in: 0xead9b8 }, washoku: { in: 0xe6d8bc, floor: 0xa8a878, floor2: 0x98986a }, bistro: { in: 0xe3dccf, floor: 0x7a5a40, floor2: 0x6c4e36 }, parlor: { in: 0xe3f6ff, floor: 0xffffff, floor2: 0x7fd8f0 }, bar: { in: 0x2f2852, floor: 0x2a2440, floor2: 0x241e38 } };
const tr2 = 0x8a5a34;
const DECOR = {      // something in the front left corner that belongs to this kitchen
  okisoba(B, o, bl) { B(1.9, .3, 1.7, 0xc8b870, [-2.7, .15, 1.2]); B(1.9, .04, 1.7, 0xd9cc8a, [-2.7, .31, 1.2]); B(1.0, .1, .7, tr2, [-2.7, .62, 1.2]); o(gCyl(.2, .12, .14, 9), 0xffffff, -2.9, .74, 1.2); o(gCyl(.2, .12, .14, 9), 0xffffff, -2.45, .74, 1.3); bl.push([-3.75, .35, -1.7, 2.1]); },      // a tatami platform
  izakaya(B, o, bl) { for (const [x, y, z] of [[-3.3, .4, 1.4], [-2.6, .4, 1.4], [-2.95, 1.1, 1.4]]) { o(gCyl(.36, .36, .7, 12), 0xe9dcc3, x, y, z); o(gCyl(.37, .37, .08, 12), 0x8a2a1c, x, y, z); } for (let i = 0; i < 4; i++) o(gSph(.24, 8, 6), i % 2 ? 0xfff0d0 : 0xe8281e, -3.6 + i * .7, 2.6, 2.4, [1, 1.35, 1], 1); bl.push([-3.75, .9, -2.15, 1.85]); },      // sake casks and lanterns
  sushi(B, o, bl) { B(2.6, .85, .9, 0xdfe3e6, [-2.45, .43, 1.2]); B(2.7, .05, 1.0, 0x24304a, [-2.45, .88, 1.2]); for (let i = 0; i < 6; i++) { const x = -3.5 + i * .42; o(gCyl(.17, .15, .04, 10), [0xe8452c, 0x2f74e0, 0xffc21f][i % 3], x, .93, 1.2); B(.18, .06, .1, 0xffffff, [x, .98, 1.2], { glow: .3 }); B(.2, .05, .11, [0xff8a6a, 0xe8283c, 0xfff0e0][i % 3], [x, 1.03, 1.2], { glow: .2 }); } bl.push([-3.75, .65, -1.1, 1.75]); },      // plates going round
  ramen(B, o, bl) { for (const z of [.7, 1.6]) { o(gCyl(.42, .42, .75, 12), 0xc9ced3, -3.2, .95, z, 0, .15); o(gCyl(.38, .38, .04, 12), 0xf2dfb0, -3.2, 1.33, z, 0, .3); } B(1.0, .6, 2.1, 0x8b929a, [-3.2, .3, 1.15]); bl.push([-3.75, .05, -2.6, 2.25]); },      // stock pots
  yakiniku(B, o, bl) { B(1.5, .08, 1.0, 0x2a2a30, [-2.6, .72, 1.3]); B(.14, .72, .14, 0x2a2a30, [-2.6, .36, 1.3]); o(gCyl(.3, .3, .05, 12), 0xff5a1e, -2.6, .77, 1.3, 0, 1.2); o(gCyl(.1, .32, .4, 10), 0xc9ced3, -2.6, 1.9, 1.3); o(gCyl(.1, .1, 1.5, 8), 0xc9ced3, -2.6, 2.8, 1.3); for (const s of [-1, 1]) B(.44, .44, .9, 0x8a1a1a, [-2.6 + s * 1.08, .22, 1.3]); bl.push([-3.75, .6, -1.1, 2.0]); },      // a grill with its own chimney
  steak(B, o, bl) { B(1.5, .06, 1.0, 0xffffff, [-2.6, .75, 1.3], { glow: .2 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) B(.3, .02, .33, 0xd8281e, [-3.2 + i * .3, .79, .97 + j * .33]); B(.12, .72, .12, tr2, [-2.6, .36, 1.3]); o(gCyl(.24, .24, .04, 12), 0x2a2a30, -2.6, .82, 1.3); o(gSph(.17, 8, 5), 0x9a3a22, -2.6, .87, 1.3, [1.2, .5, .9]); for (const s of [-1, 1]) B(.44, .5, .9, 0x7a1414, [-2.6 + s * 1.08, .25, 1.3]); B(.05, .5, 1.1, 0x5a3018, [-4.1, 2.3, 1.2]); o(gSph(.2, 8, 6), 0xf3ead8, -4.0, 2.3, 1.2, [.5, 1.2, 1]); for (const s of [-1, 1]) o(gCone(.07, .6, 6), 0xf3ead8, -4.0, 2.55, 1.2 + s * .42, 0, .1, [s * 1.1, 0, 0]); bl.push([-3.75, .6, -1.1, 2.0]); },
  yakitori(B, o, bl) { B(2.0, .9, .8, 0x5a3a24, [-2.7, .45, 1.2]); B(1.8, .1, .5, 0x2a2a30, [-2.7, .94, 1.2]); B(1.7, .03, .36, 0xff5a1e, [-2.7, .99, 1.2], { glow: 1.2 }); for (let i = 0; i < 6; i++) { B(.05, .03, .7, 0xd9b98c, [-3.4 + i * .28, 1.05, 1.2]); o(gSph(.07, 6, 5), 0xa85a2a, -3.4 + i * .28, 1.08, 1.1, [1, .8, 2]); } bl.push([-3.75, .7, -1.6, 1.7]); },
  curry(B, o, bl) { o(gCyl(.55, .7, 1.2, 14), 0xb5623c, -3.0, .6, 1.3); o(gCyl(.3, .3, .06, 12), 0xff8a2c, -3.0, 1.21, 1.3, 0, 1.1); for (let i = 0; i < 3; i++) o(gCyl(.2, .2, .28, 9), 0xd9a03a, -2.0 + i * .02, .2 + i * .3, 1.0, 0, .2); bl.push([-3.75, .55, -1.8, 2.0]); },      // a tandoor
  italian(B, o, bl) { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) o(gCyl(.13, .13, .7, 8), 0x3a5a2a, -3.4 + i * .3 + r * .15, .2 + r * .26, 1.3, 0, .1, [Math.PI / 2, 0, 0]); B(1.5, .1, .9, tr2, [-2.95, .04, 1.3]); for (let i = 0; i < 3; i++) o(gSph(.12, 7, 5), 0xe8c06a, -3.5 + i * .4, 2.7 - (i % 2) * .2, 1.6, [1, 1.8, 1]); bl.push([-3.75, .75, -2.1, 1.85]); },
  pizza(B, o, bl) { o(gSph(1.0, 14, 9), 0xc87a50, -2.9, .85, 1.35, [1, .95, 1]); B(2.0, .8, 1.9, 0xa8583a, [-2.9, .4, 1.35]); o(gCyl(.36, .36, .3, 12), 0x2a1a14, -2.0, 1.15, 1.35, 0, 0, [0, 0, Math.PI / 2]); o(gSph(.2, 7, 5), 0xff6a1e, -2.0, 1.1, 1.35, 0, 1.4); o(gCyl(.16, .16, 1.8, 8), 0xa8583a, -3.2, 2.4, 1.35); bl.push([-3.75, .35, -1.75, 2.35]); },      // a wood-fired oven
  burger(B, o, bl) { B(1.1, 1.5, .7, 0xe8283c, [-3.1, .75, 1.3], { glow: .2 }); o(gCyl(.55, .55, .7, 16), 0xffd21f, -3.1, 1.5, 1.3, 0, .6, [Math.PI / 2, 0, 0]); o(gCyl(.4, .4, .72, 16), 0xe8283c, -3.1, 1.5, 1.3, 0, .6, [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) B(.24, .3, .04, [0x7fe9ff, 0xffe14a, 0xff8fc0][i], [-3.4 + i * .3, .85, 1.66], { glow: .9 }); bl.push([-3.75, .8, -2.45, 1.8]); },      // a jukebox
  taco(B, o, bl) { for (const [x, z, h] of [[-3.3, 1.6, 1.5], [-2.5, 1.2, 1.0]]) { o(gCyl(.3, .22, .4, 8), 0xc8663a, x, .2, z); o(gCyl(.2, .22, h, 8), 0x3f9a48, x, .4 + h / 2, z); o(gSph(.2, 8, 6), 0x3f9a48, x, .4 + h, z); o(gCyl(.1, .1, .4, 7), 0x3f9a48, x + .32, .4 + h * .7, z); o(gSph(.07, 6, 5), 0xff4fa3, x, .62 + h, z, 0, .5); } for (let i = 0; i < 7; i++) B(.4, .3, .02, [0xff4fa3, 0x19c8ff, 0xffe14a, 0x8fe01f][i % 4], [-3.8 + i * 1.1, 2.95 - Math.abs(i - 3) * -.05, 2.6], { glow: .5 }); bl.push([-3.75, .85, -2.1, 1.95]); },
  seafood(B, o, bl) { B(2.2, 1.0, .9, 0x3a6a8a, [-2.6, .5, 1.2]); B(2.0, .7, .8, 0x5fd0f0, [-2.6, 1.34, 1.2], { glow: .7 }); for (let i = 0; i < 4; i++) o(gSph(.13, 7, 5), [0xff7a3c, 0xffe14a, 0x2f74e0, 0xff5a7a][i], -3.3 + i * .45, 1.25 + (i % 2) * .2, 1.64, [1.6, .8, .4], .6); bl.push([-3.75, .65, -1.4, 1.75]); },      // a live tank
  cafe(B, o, bl) { B(1.6, 1.9, .4, tr2, [-3.0, .95, 1.6]); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) B(.14, .32, .26, [0xe8452c, 0x2f74e0, 0x3f9a48, 0xffc21f, 0xb07cff, 0xffffff][(i * 2 + r) % 6], [-3.62 + i * .24, .3 + r * .45, 1.34], { glow: .1 }); bl.push([-3.75, 1.15, -2.1, 1.95]); },
  bakery(B, o, bl) { for (const [y, w] of [[.5, .9], [1.0, .75], [1.5, .6]]) { B(2.0, .06, w, tr2, [-2.8, y, 1.4]); for (let i = 0; i < 5; i++) o(gSph(.15, 7, 5), i % 2 ? 0xd98f3a : 0xe8b060, -3.55 + i * .38, y + .12, 1.3, [1.2, .75, 1]); } for (const x of [-3.7, -1.9]) B(.07, 1.7, .7, tr2, [x, .85, 1.45]); bl.push([-3.75, .85, -1.7, 1.95]); },
  sweets(B, o, bl) { B(2.4, .95, .9, 0xffffff, [-2.5, .48, 1.2], { glow: .3 }); B(2.3, .3, .8, 0xbfeaff, [-2.5, 1.1, 1.2], { glow: .4 }); for (let i = 0; i < 6; i++) o(gSph(.16, 8, 6), [0xff9fc8, 0xb48af0, 0xfff0c0, 0x8fe0c0, 0x7a4a2a, 0x7fd0ff][i], -3.4 + i * .36, 1.18, 1.2, 0, .4); bl.push([-3.75, .65, -1.2, 1.75]); },
  chinese(B, o, bl) { o(gCyl(.8, .8, .07, 18), 0xb3161a, -2.6, .74, 1.3); o(gCyl(.46, .46, .07, 16), 0xffd21f, -2.6, .82, 1.3, 0, .3); o(gCyl(.08, .3, .72, 8), 0x5a1010, -2.6, .36, 1.3); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78; o(gCyl(.24, .24, .46, 9), 0x8a1414, -2.6 + Math.cos(a) * 1.1, .23, 1.3 + Math.sin(a) * .85); o(gCyl(.13, .1, .07, 9), 0xffffff, -2.6 + Math.cos(a) * .3, .89, 1.3 + Math.sin(a) * .3); } bl.push([-3.75, .3, -1.2, 2.3]); },
  korean(B, o, bl) { B(1.5, .08, 1.0, 0xc9ced3, [-2.6, .72, 1.3]); B(.12, .72, .12, 0x8b929a, [-2.6, .36, 1.3]); o(gCyl(.26, .2, .2, 10), 0x2a2a30, -2.6, .86, 1.3); o(gCyl(.23, .23, .03, 10), 0xe8452c, -2.6, .96, 1.3, 0, .6); for (let i = 0; i < 4; i++) o(gCyl(.1, .08, .05, 8), [0xe8452c, 0x5fc24a, 0xffffff, 0xffc21f][i], -3.15 + (i % 2) * 1.1, .79, 1.0 + Math.floor(i / 2) * .6); for (const s of [-1, 1]) o(gCyl(.22, .22, .45, 10), 0xe8452c, -2.6 + s * 1.05, .23, 1.3); bl.push([-3.75, .6, -1.2, 2.0]); },
  asian(B, o, bl) { o(gCyl(.4, .3, .5, 9), 0xd9a03a, -3.1, .25, 1.6, 0, .2); for (let i = 0; i < 7; i++) o(gBox(.12, 1.5, .03), 0x3f9a48, -3.1 + Math.cos(i * .9) * .35, 1.2, 1.6 + Math.sin(i * .9) * .35, 0, .1, [Math.sin(i * .9) * .5, 0, -Math.cos(i * .9) * .5]); for (let i = 0; i < 4; i++) o(gSph(.26, 8, 6), [0xff8a1e, 0xffe14a, 0xff4fa3, 0x8fe01f][i], -3.5 + i * .8, 2.7, 2.2, [1, .7, 1], .9); bl.push([-3.65, 1.1, -2.55, 2.1]); },
  bistro(B, o, bl) { B(1.9, 2.2, .4, 0x5a3a24, [-2.9, 1.1, 1.6]); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) o(gCyl(.1, .1, .1, 7), (i + r) % 3 ? 0x2f4a2a : 0x7a1f3a, -3.65 + i * .3, .4 + r * .5, 1.38, 0, .15, [Math.PI / 2, 0, 0]); bl.push([-3.75, 1.2, -1.9, 1.95]); },      // a wall of wine
  bar(B, o, bl) { B(1.5, .8, 2.0, 0x15122b, [-3.0, .4, 1.4]); B(1.3, .05, 1.8, 0x2f9a6a, [-3.0, .83, 1.4], { glow: .5 }); for (let i = 0; i < 5; i++) o(gSph(.07, 7, 5), [0xffffff, 0xffc21f, 0xe8452c, 0x2f74e0, 0xb07cff][i], -3.4 + i * .2, .9, 1.0 + (i % 3) * .35, 0, .5); bl.push([-3.75, .35, -2.2, 2.45]); },      // a small pool table
};
function roomGeo(kind, seed) {
  if (kind === 'arcade') return arcadeRoomGeo(seed); if (KONB[kind]) return konbiniRoom(kind, seed);
  const C0 = SHOP[kind], cui = kind, C = Object.assign({}, ROOM4[C0.base], { a: C0.a, b: C0.b === 0xffffff ? 0xf3ead8 : C0.b, trim: C0.trim, lamp: C0.lamp, noren: C0.noren }, ROOMX[cui] || {}); kind = C0.base; const ps = [], blocks = [], dark = 0x24304a, r = (k) => hash(seed % 9973, k, 77);
  const B = (w, h, d, c, p, o) => ps.push(part(gBox(w, h, d), c, Object.assign({ p }, o || {})));
  B(8.4, .3, 6.8, C.floor, [0, -.15, 0], { glow: .12 });
  if (kind === 'fast') { for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) B(1, .02, 1, C.floor2, [-3.5 + i, .01, -2.5 + j], { glow: .12 }); }
  else for (let i = 0; i < 5; i++) B(.8, .02, 6.4, C.floor2, [-3.2 + i * 1.6, .01, 0], { glow: .12 });
  B(8.8, 3.6, .2, C.in, [0, 1.8, -3.3], { glow: .2 }); B(.2, 3.6, 6.8, C.in, [-4.3, 1.8, 0], { glow: .2 }); B(.2, 3.6, 6.8, C.in, [4.3, 1.8, 0], { glow: .2 });
  B(8.4, 1, .06, C.trim, [0, .5, -3.18], { glow: .12 }); B(.06, 1, 6.6, C.trim, [-4.18, .5, 0], { glow: .12 }); B(.06, 1, 6.6, C.trim, [4.18, .5, 0], { glow: .12 }); B(8.8, .34, .2, WOOD, [0, -.17, 3.4]);
  // counter along the back, with stools
  B(4.4, 1.0, .8, kind === 'cafe' ? 0xf1e4cf : kind === 'fast' ? 0xffffff : WOOD, [-1.6, .5, -1.9], { glow: .1 }); B(4.6, .08, 1.0, kind === 'bar' ? 0x1b1530 : 0xd9b98c, [-1.6, 1.04, -1.9], { glow: .12 }); B(4.4, .1, .82, C.a, [-1.6, .08, -1.9], { glow: .2 });
  blocks.push([-4.2, -2.6, .95, -1.2]);
  if (!C0.goods) for (let i = 0; i < 4; i++) { const x = -3.2 + i * 1.05; ps.push(part(gCyl(.27, .27, .1, 10), C.a, { p: [x, .64, -1.0], glow: .15 }), part(gCyl(.05, .08, .6, 6), dark, { p: [x, .3, -1.0] })); }
  blocks.push([-3.6, -1.3, .3, -.75]);
  // shelves of jars and bottles behind it
  for (const y of [1.95, 2.55]) { B(4.2, .07, .34, WOOD, [-1.6, y, -3.05]); for (let i = 0; i < 9; i++) { const c = [0x7fe9ff, 0xffe14a, 0xff7a59, 0x8fe01f, 0xffffff, 0xb07cff][Math.floor(r(i * 7 + y * 10) * 6)], h = .26 + r(i + y * 31) * .2; ps.push(part(gCyl(.09, .11, h, 7), c, { p: [-3.45 + i * .46, y + .04 + h / 2, -3.05], glow: kind === 'bar' ? .7 : .25 })); } }
  // things on the counter
  if (kind === 'cafe') { B(.7, .6, .5, 0xc8ced6, [-3.3, 1.38, -1.95], { glow: .15 }); B(.5, .3, .4, 0xffffff, [.1, 1.24, -1.95], { glow: .2 }); }
  else if (kind === 'fast') { B(.5, .34, .4, dark, [-.1, 1.25, -1.9]); B(.9, .5, .06, 0xffffff, [-2.2, 1.5, -2.15], { glow: .8 }); }
  for (let i = 0; i < 3; i++) ps.push(part(gCyl(.2, .12, .12, 9), kind === 'bar' ? 0x7fe9ff : 0xffffff, { p: [-2.9 + i * 1.1, 1.14, -1.7], glow: .25 }));
  // window frame on the back wall (the pane itself shows the sky outside)
  B(2.2, .1, .1, WOOD, [2.3, 2.72, -3.17]); B(2.2, .1, .1, WOOD, [2.3, 1.38, -3.17]); B(.1, 1.44, .1, WOOD, [1.2, 2.05, -3.17]); B(.1, 1.44, .1, WOOD, [3.4, 2.05, -3.17]); B(.06, 1.3, .08, WOOD, [2.3, 2.05, -3.16]);
  // tables
  const table = (x, z) => {
    if (kind === 'bar') { ps.push(part(gCyl(.5, .5, .07, 12), 0x1b1530, { p: [x, 1.02, z], glow: .1 }), part(gCyl(.06, .2, 1.0, 6), dark, { p: [x, .5, z] }), part(gCyl(.12, .1, .2, 8), 0xff4fa3, { p: [x, 1.16, z], glow: .9 })); blocks.push([x - .7, z - .7, x + .7, z + .7]); return; }
    if (kind === 'cafe') { ps.push(part(gCyl(.62, .62, .07, 14), 0xffffff, { p: [x, .74, z], glow: .2 }), part(gCyl(.06, .22, .74, 6), C.a, { p: [x, .37, z] })); for (const s of [-1, 1]) { B(.46, .08, .46, C.a, [x + s * .98, .46, z], { glow: .15 }); B(.08, .5, .46, C.a, [x + s * 1.2, .72, z], { glow: .15 }); B(.06, .46, .06, dark, [x + s * .98, .23, z]); } blocks.push([x - 1.5, z - .8, x + 1.5, z + .8]); return; }
    B(1.5, .08, 1.0, kind === 'fast' ? 0xffffff : 0xd9b98c, [x, .72, z], { glow: .15 }); B(.12, .72, .12, kind === 'fast' ? C.b : WOOD, [x, .36, z]);
    for (const s of [-1, 1]) { if (kind === 'fast') { B(.42, .5, 1.0, C.b, [x + s * 1.12, .25, z], { glow: .15 }); B(.1, .5, 1.0, C.b, [x + s * 1.3, .74, z], { glow: .15 }); } else for (const q of [-.28, .28]) B(.42, .16, .42, q * s > 0 ? 0xe8452c : 0x1d3f8f, [x + s * 1.1, .36, z + q], { glow: .15 }), B(.3, .3, .3, WOOD, [x + s * 1.1, .15, z + q]); }
    for (let i = 0; i < 2; i++) ps.push(part(gCyl(.16, .1, .1, 8), 0xffffff, { p: [x - .35 + i * .7, .81, z + (i ? .15 : -.15)], glow: .25 }));
    blocks.push([x - 1.65, z - .85, x + 1.65, z + .85]);
  };
  if (cui === 'ramen') { B(.7, .95, 4.2, tr2, [2.9, .48, .2]); B(.9, .07, 4.3, 0xe9c48a, [2.9, .98, .2]); for (let i = 0; i < 5; i++) ps.push(part(gCyl(.24, .24, .1, 10), C.a, { p: [2.05, .62, -1.5 + i * .85], glow: .15 }), part(gCyl(.05, .08, .6, 6), dark, { p: [2.05, .3, -1.5 + i * .85] })); blocks.push([1.8, -1.95, 3.75, 2.35]); }      // a long counter facing the wall
  else if (!C0.goods) { table(2.45, -1.25); table(2.45, 1.15); }
  if (C0.goods) goodsRoom(cui, B, (g, c, x, y, z, s, glow, rr) => ps.push(part(g, c, { p: [x, y, z], s: s || [1, 1, 1], glow: glow || .1, r: rr || [0, 0, 0] })), blocks, r);
  if (kind !== 'cafe' && !DECOR[cui]) table(-2.5, 1.35);
  if (DECOR[cui] && !C0.goods) DECOR[cui](B, (g, c, x, y, z, s, glow, rr) => ps.push(part(g, c, { p: [x, y, z], s: s || [1, 1, 1], glow: glow || .1, r: rr || [0, 0, 0] })), blocks, C);
  // hanging lamps
  for (let i = 0; i < 4; i++) { const x = -3 + i * 2, z = i % 2 ? -.2 : -1.1; B(.03, .7, .03, dark, [x, 3.25, z]); ps.push(part(gSph(.28, 8, 6), i % 2 && kind === 'bar' ? 0x7fe9ff : C.lamp, { p: [x, 2.75, z], s: [1, kind === 'cafe' ? .7 : 1.2, 1], glow: 1.1 })); }
  // a plant, a shisa pair by the way out, and the exit mat
  ps.push(part(gCyl(.3, .22, .5, 8), 0xc8663a, { p: [-3.5, .25, 2.6] }), part(gSph(.5, 7, 6), 0x3fae3c, { p: [-3.5, .95, 2.6], s: [1, 1.3, 1], glow: .1 }), part(gSph(.34, 6, 5), 0x58c947, { p: [-3.3, 1.5, 2.7], glow: .1 }));
  for (const s of [-1, 1]) ps.push(part(shisaGeo(), 0xc8663a, { p: [s * 1.55, 0, 2.95], s: [.55, .55, .55], r: [0, s > 0 ? -.5 : .5, 0], glow: .1 }));
  B(1.9, .03, 1.0, C.a, [0, .02, 2.8], { glow: .5 }); B(1.5, .035, .12, 0xffffff, [0, .03, 3.1], { glow: .9 });
  return { geo: merge(ps), blocks };
}
function chefSay(text) { if (IN.bubble) { IN.bubble.removeFromParent(); IN.bubble.material.map.dispose(); IN.bubble.material.dispose(); } IN.bubble = textSprite([text], { w: 384, h: 110, stroke: '#ff4fa3' }); IN.bubble.position.set(IN.chef.position.x + 1.95, 2.0, IN.chef.position.z + .3); IN.bubble.scale.set(2.5, .72, 1); IN.bubbleT = 4; inScene.add(IN.bubble); }
function buildRoom(q) {
  const R = roomGeo(q.kind, q.id); if (IN.mesh) { inScene.remove(IN.mesh); IN.mesh.geometry.dispose(); } IN.mesh = new T.Mesh(R.geo, objMat); IN.mesh.frustumCulled = false; inScene.add(IN.mesh);
  if (!IN.pane) { IN.pane = new T.Mesh(new T.PlaneGeometry(2.1, 1.26), new T.MeshBasicMaterial({ color: 0x8fd8ff })); IN.pane.position.set(2.3, 2.05, -3.19); inScene.add(IN.pane); }
  if (IN.board) { inScene.remove(IN.board); IN.board.material.map.dispose(); IN.board.material.dispose(); IN.board.geometry.dispose(); }
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 150; const c = cv.getContext('2d'); c.fillStyle = '#3a2618'; c.fillRect(0, 0, 768, 150); c.fillStyle = '#f7e7c4'; c.fillRect(8, 8, 752, 134);
  c.fillStyle = '#2a1a10'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 64px "M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif'; c.fillText(KONB[q.kind] ? KONB[q.kind].chain : q.full, 384, 80, 720);
  const tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; IN.board = new T.Mesh(new T.PlaneGeometry(2.6, .51), new T.MeshBasicMaterial({ map: tex })); IN.board.position.set(2.3, 3.14, -3.18); inScene.add(IN.board);
  if (IN.menu) { inScene.remove(IN.menu); IN.menu.material.map.dispose(); IN.menu.material.dispose(); IN.menu.geometry.dispose(); IN.menu = null; }
  IN.pane.visible = !KONB[q.kind];
  if (q.kind !== 'arcade' && !KONB[q.kind]) {      // the menu, written up over the counter
    const K = SHOP[q.kind], list = shopMenu(q), mv = document.createElement('canvas'); mv.width = 1024; mv.height = 200; const m = mv.getContext('2d'), F = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif', dark = K.base === 'cafe' || K.base === 'bar', slips = K.base === 'eat'; m.fillStyle = slips ? '#8a5a3c' : dark ? '#26332f' : '#fff3c8'; m.fillRect(0, 0, 1024, 200); m.textBaseline = 'middle';
    list.slice(0, 6).forEach((d, i) => { const f = DATA.foods[d.id]; if (slips) { const x = 14 + i * 168; m.fillStyle = '#fffaf0'; m.fillRect(x, 12, 156, 176); m.fillStyle = '#2a1a10'; m.textAlign = 'center'; m.font = '46px ' + F; m.fillText(f[0], x + 78, 48); m.font = '800 25px ' + F; m.fillText(f[2], x + 78, 102, 146); m.fillStyle = '#c8281e'; m.font = '800 30px ' + F; m.fillText(d.y ? yen(d.y) : '★', x + 78, 152); } else { const x = 24 + (i % 2) * 506, y = 38 + Math.floor(i / 2) * 62; m.fillStyle = dark ? '#ffffff' : '#7a1f10'; m.textAlign = 'left'; m.font = '800 31px ' + F; m.fillText(f[0] + ' ' + f[2], x, y, 360); m.textAlign = 'right'; m.fillStyle = dark ? '#ffe14a' : '#d8281e'; m.fillText(d.y ? yen(d.y) : '★', x + 478, y); } });
    const mt = new T.CanvasTexture(mv); mt.minFilter = T.LinearFilter; IN.menu = new T.Mesh(new T.PlaneGeometry(4.0, .78), new T.MeshBasicMaterial({ map: mt })); IN.menu.position.set(-1.75, 3.14, -3.16); inScene.add(IN.menu);
  }
  if (!IN.chef) {
    IN.chef = makeIslander(3, 5); const hat = new T.Mesh(merge([part(gCyl(.3, .26, .36, 10), 0xffffff, { p: [0, .46, 0], glow: .3 }), part(gSph(.33, 8, 6), 0xffffff, { p: [0, .72, 0], s: [1, .6, 1], glow: .3 })]), objMat); hat.frustumCulled = false; hat.scale.setScalar(.70); hat.position.y = -.06; IN.chef.userData.parts.head.add(hat); IN.hat = hat;
    IN.chef.position.set(-1.6, 0, -2.72); IN.chef.rotation.y = Math.PI; IN.chef.scale.setScalar(1);
  }
  IN.hat.visible = !(SHOP[q.kind] || {}).goods;
  if (KONB[q.kind]) { IN.chef.position.set(3.5, 0, -.1); IN.chef.rotation.y = Math.PI / 2; } else if (q.kind === 'arcade') { IN.chef.position.set(-3.25, 0, 1.6); IN.chef.rotation.y = -Math.PI / 2; } else { IN.chef.position.set(-1.6, 0, -2.72); IN.chef.rotation.y = Math.PI; }      // behind the counter, or behind the prize desk
  inScene.add(IN.chef); return R;
}
function enterShop(q) {
  if (INSIDE || IN.busy || P.fly || P.diving || !q || !SHOP[q.kind]) return; closeModal(); IN.busy = true;
  const f = $('#fade'); f.textContent = q.full; f.classList.add('on');
  setTimeout(() => {
    const R = buildRoom(q); INSIDE = { q, id: q.id, x: 0, z: 2.3, blocks: R.blocks }; inScene.add(me); me.scale.setScalar(1); P.speed = 0; P.h = 0; P.air = false; P.jy = 0; P.x = q.dx; P.z = q.dz; me.rotation.set(0, 0, 0);
    chefSay('Mensōre! いらっしゃい'); learn('mensore'); if (KONB[q.kind] && AC) [4, 2, 5, 4].forEach((n, i) => pluck(n, .35, AC.currentTime + .1 + i * .17)); toast(KONB[q.kind] ? KONB[q.kind].en + ' ' + KONB[q.kind].chain : q.full, q.addr || SHOP[q.kind].label); IN.busy = false;
    setTimeout(() => f.classList.remove('on'), 150);
  }, 380);
}
function leaveShop() {
  if (!INSIDE || IN.busy) return; const q = INSIDE.q, f = $('#fade'); IN.busy = true; closeModal(); f.textContent = 'Nifē dēbiru!'; f.classList.add('on');
  setTimeout(() => {
    INSIDE = null; scene.add(me); me.scale.setScalar(PS); if (IN.bubble) { IN.bubble.removeFromParent(); IN.bubbleT = 0; } P.x = q.dx; P.z = q.dz; P.h = q.nh; P.speed = 0; P.air = false; P.jy = 0; if (q.fl !== undefined) P.y = q.fl; P.gh = groundAt(P.x, P.z); P.y = P.gh; cam.yaw = P.h + 2.5; cam.pitch = .22; cam.lastDrag = tNow; IN.busy = false;
    setTimeout(() => f.classList.remove('on'), 150);
  }, 300);
}
function insideAction() {
  const I = INSIDE; if (I.q.kind === 'arcade') { const a = arcadeSpot(I.x, I.z); if (a) return a; } else if (KONB[I.q.kind]) { const a = konbiniSpot(I.x, I.z); if (a) return a; } else if (I.z < -.2 && I.x < 1.4) return SHOP[I.q.kind].goods ? { label: 'Look through the shop', fn: () => openGoods(I.q) } : { label: 'Order at the counter', fn: () => openShop(I.q) };
  return { label: 'Leave ' + (I.q.full.length > 16 ? 'this place' : I.q.full), fn: leaveShop };
}
function insideStep(dt, ix, iy) {
  const I = INSIDE, mag = Math.min(1, Math.hypot(ix, iy));
  if (mag > .05) { let dh = Math.atan2(ix, iy) - P.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); P.h += clamp(dh, -12 * dt, 12 * dt); }
  P.speed += clamp(mag * 4.8 - P.speed, -40 * dt, 30 * dt);
  let nx = I.x + Math.sin(P.h) * P.speed * dt, nz = I.z - Math.cos(P.h) * P.speed * dt;
  const hit = (x, z) => x < -3.75 || x > 3.75 || z < -2.9 || (z > 3.05 && Math.abs(x) > 1.2) || z > 3.9 || I.blocks.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
  if (hit(nx, nz)) { if (!hit(nx, I.z)) nz = I.z; else if (!hit(I.x, nz)) nx = I.x; else { nx = I.x; nz = I.z; } }
  I.x = nx; I.z = nz;
  if (P.air) { P.vy -= 20 * dt; P.jy += P.vy * dt; if (P.jy <= 0) { P.jy = 0; P.air = false; } }
  me.position.set(I.x, P.jy, I.z); me.rotation.set(0, -P.h, 0); poseIslander(me, 'land', P.craft, false, tNow, P.speed, poseOpt({ dt, air: P.air }));
  poseIslander(IN.chef, 'land', 'jetski', false, tNow + 1.3, IN.bubbleT > 3.2 ? 4 : 0, { dt });
  if (IN.bubble && (IN.bubbleT -= dt) <= 0) { IN.bubble.removeFromParent(); IN.bubble.material.map.dispose(); IN.bubble.material.dispose(); IN.bubble = null; }
  const sk = skyU.uMid.value; IN.pane.material.color.setRGB(Math.min(1, sk.x), Math.min(1, sk.y), Math.min(1, sk.z));
  if (I.z > 3.3) leaveShop();
}
function insideCam() {      // looking in through the open front, like a doll's house
  const fov = 46; if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const tanH = Math.tan(fov * Math.PI / 360) * camera.aspect, vis = clamp(9.6 * camera.aspect / 1.15, 6.6, 9.6), dist = Math.max(11.2, vis / 2 / tanH), off = Math.max(0, (9 - vis) / 2), cx = clamp(INSIDE.x * .85, -off, off);
  camera.position.set(cx, 1.5 + dist * .53, .1 + dist * .848); camera.lookAt(cx, 1.5, .1);
}
