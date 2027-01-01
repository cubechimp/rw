/* Ryukyu World: architecture. Decides what kind of building stands on each real footprint, from its surveyed size and height, its recorded
   use, the businesses inside it and its real roof colour, and builds the roofs, tanks, pilotis and signs that make it look the part. */
'use strict';
const FAM = { RC: 0, TILE: 1, RIBBON: 2, GLASS: 3, SHEET: 4, SCHOOL: 5, HANA: 6, CLAD: 7, KONBINI: 8, OLD: 9 };
const FAM_NAME = ['Concrete building', 'Red-tile house', 'Office block', 'Glass-fronted building', 'Sheet-metal hall', 'Institution', 'Concrete block-screen house', 'Tile-clad apartments', 'Convenience store', 'Weathered concrete building'];
/* What a recorded business says about the building around it: 3 office, 4 shop, 5 hotel, 6 school, 7 hospital, 8 industry, 12 place of worship, 13 convenience store */
function useOf(cat) {
  cat = String(cat || ''); if (!cat || /^(atm|park|beach|parking)$/.test(cat)) return 0; if (cat === 'convenience_store') return 13;
  if (/hotel|lodging|resort|hostel|inn$/.test(cat)) return 5; if (/school|preschool|college|university|education|place_of_learning/.test(cat)) return 6; if (/hospital|clinic|health_care|medical/.test(cat)) return 7;
  if (/worship|temple|shrine|church/.test(cat)) return 12; if (/automotive|auto_dealer|storage|gas_station|industrial|manufactur|warehouse/.test(cat)) return 8; if (/office|bank|government|professional|real_estate|corporate|insurance/.test(cat)) return 3; return 4;
}
const WALLS = {      // wall paints by family, light and sun-bleached as on the islands
  0: [0xfffaf0, 0xf3ecdd, 0xfbe6c9, 0xf6cfc0, 0xd3ebdf, 0xd6e4f4, 0xfae49c, 0xf0c7a4, 0xb9e0da, 0xf2b7a2, 0xdbe3b4, 0xffffff], 1: [0xfaf3e4, 0xf3ead6, 0xd9b48a, 0xb98a5e, 0xffffff],
  2: [0xe8eaec, 0xd4d8dc, 0xc9bfae, 0xb9a996, 0xf2efe9], 3: [0xb9c6d0, 0xd9dfe3, 0x8d9aa6, 0xc7b9a4], 4: [0xb9cbd6, 0x9fb7a5, 0xe7e2d2, 0xc7ccd1, 0x86a7c4, 0xd8c39a], 5: [0xf7f2e6, 0xf3e4cf, 0xe6ebee],
  6: [0xfffaf0, 0xf6ecda, 0xdcefe6, 0xfad9ca, 0xfff0b8, 0xcfe3f0], 7: [0xb8795a, 0xa65f49, 0xd9b99a, 0x8c6f62, 0xc9a98a, 0xe6d8c6, 0x7f8a8f, 0xcf9a7c], 8: [0xf8f8f6], 9: [0xb9b5a8, 0xa9a79c, 0xc6bfae, 0xb3b9b2, 0xcdbfae] };
for (const k in WALLS) WALLS[k] = WALLS[k].map(hex3);
const ROOF_RED = [[.80, .33, .19], [.74, .28, .17], [.86, .41, .24], [.70, .33, .22]], SHEET_ROOF = [[.42, .58, .74], [.50, .64, .55], [.74, .76, .78], [.70, .40, .32], [.86, .84, .78]];
function bytes(s) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function roofPhoto(v) {      // rgb565 from the aerial photo -> a cleaner, sunnier version of the same colour
  if (!v) return null; let r = (v >> 11) / 31, g = (v >> 5 & 63) / 63, b = (v & 31) / 31; const m = Math.max(r, g, b, .02), l = (r + g + b) / 3, k = Math.min(1.7, (.45 + .55 * m) / m);
  const f = (c) => clamp((l + (c - l) * 1.35) * k, .12, .97); return [f(r), f(g), f(b)];
}
const isRed = (c) => c && c[0] > c[1] * 1.22 && c[0] > c[2] * 1.3, isBlueGreen = (c) => c && (c[2] > c[0] * 1.14 || c[1] > c[0] * 1.14);
function obb(xs, zs, n) {      // the tightest rectangle around an outline: centre, long axis, half sizes, and how much of it the building fills
  let best = null, ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += xs[i] * zs[j] - xs[j] * zs[i]; } ar = Math.abs(ar) / 2;
  for (let i = 0; i < Math.min(n, 14); i++) {
    const j = (i + 1) % n, ex = xs[j] - xs[i], ez = zs[j] - zs[i], l = Math.hypot(ex, ez); if (l < .8) continue; const ux = ex / l, uz = ez / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let k = 0; k < n; k++) { const a = xs[k] * ux + zs[k] * uz, b = -xs[k] * uz + zs[k] * ux; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; }
    const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, ux, uz, a0, a1, b0, b1 };
  }
  if (!best) return { x: xs[0], z: zs[0], ux: 1, uz: 0, hl: 1, hw: 1, fill: 0, area: ar };
  let { ux, uz, a0, a1, b0, b1 } = best; const a = (a0 + a1) / 2, b = (b0 + b1) / 2, x = a * ux - b * uz, z = a * uz + b * ux; let hl = (a1 - a0) / 2, hw = (b1 - b0) / 2; if (hw > hl) { [hl, hw] = [hw, hl]; [ux, uz] = [-uz, ux]; }
  return { x, z, ux, uz, hl, hw, fill: ar / (best.A || 1), area: ar };
}
/* The family of a building. use comes from the map (0 = unknown), roof is its photographed colour, struct the surveyed structure code. */
function archOf(t, bi, box, h, use, roof, struct, has2) {
  const r = hash(t.tx * 53 + bi, t.tz * 31, 121), r2 = hash(t.tx * 17 + bi, t.tz * 41, 122), A = box.area; let fam = FAM.RC, lift = 0;
  if (use === 13 && h < 8) fam = FAM.KONBINI;
  else if (use === 6 || use === 7 || (use === 12 && A > 200)) fam = FAM.SCHOOL;
  else if (h > 23 && r < .45) fam = r < .2 || use === 3 ? FAM.GLASS : FAM.CLAD;
  else if (use === 3 && h > 9) fam = r < .3 ? FAM.GLASS : FAM.RIBBON;
  else if (use === 5 && h > 9) fam = r < .3 ? FAM.GLASS : r < .6 ? FAM.CLAD : FAM.RC;
  else if (use !== 4 && h < 11 && (use === 8 || (A > 260 && (struct === 604 || struct === 605)) || (A > 600 && r < .7) || (A > 240 && isBlueGreen(roof)))) fam = FAM.SHEET;
  else if (h < 6.9 && A > 32 && A < 280 && box.fill > .74 && !use && (isRed(roof) || (struct === 601 && r < .55) || (!roof && r < .1))) fam = FAM.TILE;
  else if (h > 11 && A > 260 && r < .3) fam = FAM.RIBBON;
  else if (h > 9.5 && r < .34) fam = FAM.CLAD;
  else if (h < 13 && !use && r < .36) fam = FAM.HANA;
  else if (r2 < .24) fam = FAM.OLD;
  if (!has2 && !use && h > 8.4 && h < 24 && A > 75 && A < 520 && box.hw > 3.6 && r2 > .74 && (fam === FAM.RC || fam === FAM.CLAD || fam === FAM.HANA || fam === FAM.OLD)) lift = 2.8;      // pilotis: flats raised over their own car park
  const pal = WALLS[fam], c = pal[Math.floor(hash(t.tx * 977 + bi, t.tz, 31) * pal.length)], j = .95 + hash(bi, t.tx, 123) * .09, wall = [Math.min(1, c[0] * j), Math.min(1, c[1] * j), Math.min(1, c[2] * j)];
  let top = roof; if (fam === FAM.TILE) top = isRed(roof) ? [lerp(roof[0], .82, .5), lerp(roof[1], .34, .5), lerp(roof[2], .2, .5)] : ROOF_RED[Math.floor(r2 * 4)]; else if (fam === FAM.SHEET) top = roof || SHEET_ROOF[Math.floor(r2 * 5)];
  if (!top) { const g = .62 + r2 * .3; top = r < .12 ? [.42, .62, .5] : r < .2 ? [.72, .42, .34] : [g, g, g * .97]; }      // bare concrete, or the green and rust-red waterproofing paints
  return { fam, lift, wall, top };
}

/* ---------- small solid shapes, written straight into a tile's building mesh ---------- */
function bVert(O, x, y, z, nx, ny, nz, c, a, b, code) { O.p.push(x, y, z); O.n.push(nx, ny, nz); O.c.push(c[0], c[1], c[2]); O.i.push(0, 1, 0, 0); O.w.push(a || 0, b || 0, 0, code || 0); }
function bQuad(O, P0, P1, P2, P3, N, c) { for (const q of [P0, P1, P2, P0, P2, P3]) bVert(O, q[0], q[1], q[2], N[0], N[1], N[2], c); }
function bBox(O, x, z, ux, uz, hl, hw, y0, y1, c, under) {      // a box turned to face along (ux, uz)
  const px = -uz, pz = ux, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + ux * hl * a + px * hw * b, z + uz * hl * a + pz * hw * b]), N = [[-px, -pz], [ux, uz], [px, pz], [-ux, -uz]];
  for (let k = 0; k < 4; k++) { const a = C[k], b = C[(k + 1) % 4]; bQuad(O, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [N[k][0], 0, N[k][1]], c); }
  bQuad(O, [C[0][0], y1, C[0][1]], [C[1][0], y1, C[1][1]], [C[2][0], y1, C[2][1]], [C[3][0], y1, C[3][1]], [0, 1, 0], c); if (under) bQuad(O, [C[0][0], y0, C[0][1]], [C[1][0], y0, C[1][1]], [C[2][0], y0, C[2][1]], [C[3][0], y0, C[3][1]], [0, -1, 0], c);
}
function bCyl(O, x, z, r, y0, y1, c, n) {
  n = n || 8; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, ax = Math.cos(a), az = Math.sin(a), bx = Math.cos(b), bz = Math.sin(b), m = (a + b) / 2;
    bQuad(O, [x + ax * r, y0, z + az * r], [x + bx * r, y0, z + bz * r], [x + bx * r, y1, z + bz * r], [x + ax * r, y1, z + az * r], [Math.cos(m), 0, Math.sin(m)], c);
    bVert(O, x + ax * r, y1, z + az * r, 0, 1, 0, c); bVert(O, x + bx * r, y1, z + bz * r, 0, 1, 0, c); bVert(O, x, y1 + r * .22, z, 0, 1, 0, c); }
}
/* A pitched roof on the tightest rectangle: hipped for red-tile houses, gabled for halls. code 200 = tiles, 201 = corrugated sheet. */
function pitchedRoof(O, B, y, c, hip, wall) {
  const ov = hip ? .75 : .35, L = B.hl + ov, W = B.hw + ov, H = hip ? clamp(W * .46, 1, 2.6) : clamp(W * .16, .5, 2.4), rl = hip ? Math.max(.25, L - W * .95) : L, px = -B.uz, pz = B.ux, code = hip ? 200 : 201;
  const at = (a, b, yy) => [B.x + B.ux * a + px * b, yy, B.z + B.uz * a + pz * b], s = Math.hypot(W, H), y1 = y + H;
  for (const d of [1, -1]) {      // the long slopes
    const N = [px * d * H / s, W / s, pz * d * H / s], q = [[at(-L, W * d, y), -L, s], [at(L, W * d, y), L, s], [at(rl, 0, y1), rl, 0], [at(-rl, 0, y1), -rl, 0]];
    for (const k of [0, 1, 2, 0, 2, 3]) bVert(O, q[k][0][0], q[k][0][1], q[k][0][2], N[0], N[1], N[2], c, q[k][1], q[k][2], code);
  }
  const e = L - rl, s2 = Math.hypot(e, H);
  for (const d of [1, -1]) {      // the short ends
    const cc = hip ? c : wall, N = hip ? [B.ux * d * H / s2, e / s2, B.uz * d * H / s2] : [B.ux * d, 0, B.uz * d], k = hip ? code : 0;
    bVert(O, ...at(L * d, -W, y), ...N, cc, -W, s2, k); bVert(O, ...at(L * d, W, y), ...N, cc, W, s2, k); bVert(O, ...at(rl * d, 0, y1), ...N, cc, 0, 0, k);
  }
  if (hip) {      // white plaster along the ridge, as the island's red roofs have
    bBox(O, B.x, B.z, B.ux, B.uz, rl + .1, .13, y1 - .06, y1 + .14, [.95, .93, .88]);
  }
  return y1;
}
function shisaOn(O, x, y, z, ux, uz) { const c = [.78, .34, .2]; bBox(O, x, z, ux, uz, .26, .13, y, y + .3, c); bBox(O, x + ux * .22, z + uz * .22, ux, uz, .15, .17, y + .22, y + .56, [.84, .4, .24]); bBox(O, x - ux * .26, z - uz * .26, ux, uz, .06, .06, y + .2, y + .55, c); }

/* ---------- what stands on a flat roof ---------- */
const TANK_C = [[.93, .94, .95], [.86, .88, .9], [.93, .89, .78], [.8, .87, .92]], CLOTH = [[1, .55, .6], [.5, .75, 1], [1, .95, .7], [.7, .95, .75], [1, 1, 1], [.75, .6, .95]];
function roofClutter(O, t, fi, yAt, two) {
  const f = t.foot[fi], B = f.box, R = (k) => hash(t.tx * 311 + fi * 7, t.tz * 97, 130 + k); if (!B || f.gen && MOBILE) return; const fam = f.fam;
  const spot = (a, b, m) => {      // a place on the roof, m metres from any edge
    const x = B.x + B.ux * B.hl * a - B.uz * B.hw * b, z = B.z + B.uz * B.hl * a + B.ux * B.hw * b; for (const [i, j] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) if (!nahaPip(f, x + i, z + j)) return null;
    const y = yAt(x, z); return y === null ? null : [x, y, z];
  };
  if (fam === FAM.TILE || fam === FAM.SHEET) return; const house = f.h < 9, big = B.area > 220, wall = f.wall; let q;
  if (!two && f.h >= 9 && B.area > 70 && B.hw > 3 && (q = spot(R(0) < .5 ? -.55 : .55, R(1) < .5 ? -.4 : .4, 1.9))) {      // the stair tower that comes out on the roof
    bBox(O, q[0], q[2], B.ux, B.uz, 1.7, 1.3, q[1] - .1, q[1] + 2.5, wall); bBox(O, q[0], q[2], B.ux, B.uz, 1.85, 1.45, q[1] + 2.5, q[1] + 2.66, [wall[0] * .9, wall[1] * .9, wall[2] * .9]);
    if (f.h > 14) bBox(O, q[0], q[2], B.ux, B.uz, .9, .7, q[1] + 2.66, q[1] + 3.9, TANK_C[2]);
  }
  if (R(2) < (house ? .5 : .72) && (q = spot(R(3) * 1.1 - .55, R(4) * .9 - .45, 1.1))) {      // the water tank every Okinawan roof has, against dry summers
    const c = TANK_C[Math.floor(R(5) * 4)], leg = [.55, .57, .6];
    if (house || R(6) < .45) { const r = house ? .62 : .8, k = house ? 1 : 1 + Math.floor(R(7) * 2.4); for (let i = 0; i < k; i++) { const x = q[0] + B.ux * i * r * 2.3, z = q[2] + B.uz * i * r * 2.3; if (i && !nahaPip(f, x, z)) break; bBox(O, x, z, B.ux, B.uz, r * .8, r * .8, q[1] - .1, q[1] + .55, leg); bCyl(O, x, z, r, q[1] + .55, q[1] + 1.95, c, MOBILE ? 6 : 8); } }
    else { const hl = big ? 1.7 : 1.1; bBox(O, q[0], q[2], B.ux, B.uz, hl * .85, .7, q[1] - .1, q[1] + .6, leg); bBox(O, q[0], q[2], B.ux, B.uz, hl, .95, q[1] + .6, q[1] + 2.3, c); }
  }
  if (!house && R(8) < .6 && (q = spot(R(9) * 1.2 - .6, R(10) < .5 ? -.62 : .62, .7))) { const k = 1 + Math.floor(R(11) * (big ? 4 : 2)); for (let i = 0; i < k; i++) { const x = q[0] + B.ux * i * 1.25, z = q[2] + B.uz * i * 1.25; if (!nahaPip(f, x, z)) break; bBox(O, x, z, B.ux, B.uz, .45, .2, q[1], q[1] + (big ? 1.5 : .85), [.86, .87, .86]); } }
  if (R(12) < .34 && (q = spot(R(13) * 1.4 - .7, R(14) * 1.2 - .6, .4))) { const H = 1.8 + R(15) * 1.8, c = [.6, .62, .65]; bBox(O, q[0], q[2], B.ux, B.uz, .035, .035, q[1], q[1] + H, c); for (const [y, l] of [[H * .98, .5], [H * .86, .62], [H * .74, .42]]) bBox(O, q[0], q[2], -B.uz, B.ux, l, .025, q[1] + y - .025, q[1] + y + .025, c); }
  if (f.h < 16 && !f.use && R(16) < .26 && (q = spot(R(17) * .8 - .4, R(18) * .8 - .4, 1.2))) {      // washing out to dry
    const n = 4, c = [.7, .72, .75]; for (const s of [-1, 1]) bBox(O, q[0] + B.ux * s * 1.5, q[2] + B.uz * s * 1.5, B.ux, B.uz, .035, .035, q[1], q[1] + 1.75, c); bBox(O, q[0], q[2], B.ux, B.uz, 1.55, .02, q[1] + 1.68, q[1] + 1.72, c);
    for (let i = 0; i < n; i++) { const u = -1.1 + i * .72, x = q[0] + B.ux * u, z = q[2] + B.uz * u, w = .26, H = .55 + R(19 + i) * .45, k = CLOTH[Math.floor(R(24 + i) * 6)]; bQuad(O, [x - B.ux * w, q[1] + 1.68 - H, z - B.uz * w], [x + B.ux * w, q[1] + 1.68 - H, z + B.uz * w], [x + B.ux * w, q[1] + 1.68, z + B.uz * w], [x - B.ux * w, q[1] + 1.68, z - B.uz * w], [-B.uz, 0, B.ux], k); }
  }
  if (R(30) < (house ? .1 : .07) && (q = spot(-.2, 0, 1.3))) for (let i = 0; i < 2; i++) { const o = (i - .5) * 1.5, x = q[0] - B.uz * o, z = q[2] + B.ux * o, y = q[1]; bQuad(O, [x - B.ux * 1.3 + B.uz * .55, y + .15, z - B.uz * 1.3 - B.ux * .55], [x + B.ux * 1.3 + B.uz * .55, y + .15, z + B.uz * 1.3 - B.ux * .55], [x + B.ux * 1.3 - B.uz * .55, y + .6, z + B.uz * 1.3 + B.ux * .55], [x - B.ux * 1.3 - B.uz * .55, y + .6, z - B.uz * 1.3 + B.ux * .55], [B.uz * .35, .93, -B.ux * .35], [.12, .17, .34]); }
}
/* The open ground floor under raised flats: columns, a stair core and the slab you see from below. */
function pilotis(O, f, xs, zs, g, y0) {
  const B = f.box, top = g + f.lift, c = [f.wall[0] * .93, f.wall[1] * .93, f.wall[2] * .93], slab = [.55, .55, .56]; f.bays = [];
  bBox(O, B.x - B.ux * B.hl * .62, B.z - B.uz * B.hl * .62, B.ux, B.uz, Math.min(1.6, B.hl * .25), Math.min(1.5, B.hw * .5), y0, top, c);
  for (const s of [-1, 1]) { const n = Math.max(2, Math.round(B.hl * 2 / 5) + 1); for (let i = 0; i < n; i++) { const u = (i / (n - 1) * 2 - 1) * (B.hl - .35), v = s * (B.hw - .35), x = B.x + B.ux * u - B.uz * v, z = B.z + B.uz * u + B.ux * v; if (nahaPip(f, x, z)) bBox(O, x, z, B.ux, B.uz, .22, .22, y0, top, c); } }
  const cont = []; for (let i = 0; i < f.n; i++) cont.push(new T.Vector2(xs[i], zs[i])); if (T.ShapeUtils.isClockWise(cont)) cont.reverse();
  for (const q of T.ShapeUtils.triangulateShape(cont, [])) for (const k of q) bVert(O, cont[k].x, top, cont[k].y, 0, -1, 0, slab);
  const n = Math.floor((B.hl * 1.5) / 2.6); for (let i = 0; i < n; i++) { const u = B.hl - 1.6 - i * 2.6; if (u < -B.hl * .3) break; const x = B.x + B.ux * u, z = B.z + B.uz * u; if (nahaPip(f, x, z)) f.bays.push([x, z]); }
}
