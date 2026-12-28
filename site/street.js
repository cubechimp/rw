/* Ryukyu World: everything that stands in the street. All models here are the game's own: utility poles and their wires, signals at the real
   junctions, crossings, bus stops, stop signs, ishigantō stones where a lane runs into a wall, shop signs with the real names, trees where the
   aerial photo shows trees, and the Yui Rail. Everything shrinks away softly at the edge of its range instead of popping. */
'use strict';
const RNG = { wall: MOBILE ? 45 : 85, prop: MOBILE ? 80 : 150, tall: MOBILE ? 170 : 300 };
function fadeMat(R, extra) {
  const m = objMaterial(true, R === RNG.tall); m.uniforms = Object.assign({ uR: { value: R } }, U); m.defines.FADE = 1;
  m.vertexShader = m.vertexShader.replace('attribute vec3 aCol;', 'uniform float uR;uniform vec3 uRing;attribute vec3 aCol;').replace('p=instanceMatrix*p;', 'p=instanceMatrix*p;{vec3 o=instanceMatrix[3].xyz;float k=1.-smoothstep(uR*.8,uR*.98,distance(o.xz,uRing.xy));p.xyz=o+(p.xyz-o)*k;}');
  return Object.assign(m, extra || {});
}
const wallMat = fadeMat(RNG.wall), propMat = fadeMat(RNG.prop), tallMat = fadeMat(RNG.tall), paintMat = fadeMat(RNG.prop, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
const BX = (w, h, d, c, x, y, z, o) => part(gBox(w, h, d), c, Object.assign({ p: [x, y, z] }, o || {})), CY = (a, b, h, c, x, y, z, o, s) => part(gCyl(a, b, h, s || 8), c, Object.assign({ p: [x, y, z] }, o || {})), SP = (r, c, x, y, z, o) => part(gSph(r, 8, 6), c, Object.assign({ p: [x, y, z] }, o || {}));
const ST = { n: {}, cap: {}, wallK: new Set(['rib', 'mull', 'sch', 'shut', 'kon', 'hana', 'win', 'balc']) };      // wallK: pieces kit.js places
function stInst(k, geo, cap, mat) { makeInst('s_' + k, geo, cap, mat); ST.cap[k] = cap; ST.n[k] = 0; }
(function models() {
  const M = MOBILE ? .5 : 1, st = 0xc9ced3, dk = 0x3a4048, wh = 0xf6f7f5;
  // pieces that hang on walls, one cell wide and one cell high; the painted wall behind them already shows the glass
  stInst('rib', merge([BX(1, .08, .16, 0xe9ebec, 0, 0, .08), BX(1, .05, .12, 0xe9ebec, 0, 1, .06), ...[-.5, -.25, 0, .25].map((x) => BX(.022, 1, .1, 0xcfd4d8, x, .5, .05))]), 900 * M, wallMat);
  stInst('mull', merge([BX(.028, 1, .12, 0xdfe4e8, -.5, .5, .06), BX(1, .02, .14, 0xdfe4e8, 0, .01, .07), BX(1, .012, .1, 0xdfe4e8, 0, .19, .05)]), 900 * M, wallMat);
  stInst('sch', merge([BX(.86, .07, .16, wh, 0, -.02, .08), BX(1, .07, .5, wh, 0, 1.1, .25), BX(.03, 1, .1, st, 0, .5, .05), BX(.07, 1.1, .2, wh, -.47, .5, .1), BX(.07, 1.1, .2, wh, .47, .5, .1)]), 600 * M, wallMat);
  stInst('shut', merge([BX(3.1, .36, .34, 0x8b9299, 0, 3.12, .17), BX(.12, 3, .16, 0x8b9299, -1.5, 1.5, .08), BX(.12, 3, .16, 0x8b9299, 1.5, 1.5, .08), ...[0, 1, 2, 3, 4, 5].map((i) => BX(2.9, .05, .05, 0xaab0b5, 0, .3 + i * .5, .03))]), 120, wallMat);
  stInst('kon', merge([BX(1, .035, .42, wh, 0, 2.6, .21), BX(1, .035, .42, wh, 0, 3.36, .21), BX(.03, 2.5, .1, 0xaab0b5, -.5, 1.25, .05), BX(1, .14, .1, 0x6b7075, 0, .07, .05)]), 120, wallMat);
  { const ps = [BX(1, .05, .12, 0xf5f1e6, 0, 0, .06), BX(1, .05, .12, 0xf5f1e6, 0, 1, .06)]; for (let i = 0; i <= 6; i++) ps.push(BX(.035, 1, .1, 0xf5f1e6, -.5 + i / 6, .5, .05)); for (let i = 1; i < 7; i++) ps.push(BX(1, .022, .1, 0xf5f1e6, 0, i / 7, .05)); stInst('hana', merge(ps), 160, wallMat); }
  stInst('win', merge([BX(1.04, .06, .14, 0xe4e6e6, 0, 0, .07), BX(1.1, .06, .22, 0xd2d5d6, 0, 1.03, .11), BX(.04, 1, .09, 0xcfd3d6, -.5, .5, .045), BX(.04, 1, .09, 0xcfd3d6, .5, .5, .045), BX(.025, 1, .07, 0xcfd3d6, 0, .5, .035)]), 1200 * M, wallMat);
  stInst('balc', merge([BX(1, 1.02, .06, 0xf3f1ec, 0, .52, .72), BX(1, .1, .76, 0xe6e4de, 0, -.02, .38), BX(.03, 1.02, .7, 0xf3f1ec, -.5, .52, .37), BX(.03, 1.02, .7, 0xf3f1ec, .5, .52, .37), BX(1, .05, .09, 0xc3c7ca, 0, 1.06, .72)]), 500 * M, wallMat);
  stInst('awn', merge([part(gBox(1, .04, 1.05), 0xffffff, { p: [0, 2.72, .48], r: [.36, 0, 0] }), BX(1, .22, .03, 0xffffff, 0, 2.44, .97), BX(.02, .5, .9, 0xe8e8e8, -.49, 2.66, .46, { r: [.36, 0, 0] }), BX(.02, .5, .9, 0xe8e8e8, .49, 2.66, .46, { r: [.36, 0, 0] })]), 140, wallMat);
  stInst('ac', merge([BX(.82, .62, .3, 0xeceeec, 0, .42, .17), CY(.24, .24, .02, 0x4a5058, -.1, .42, .33, { r: [Math.PI / 2, 0, 0] }, 12), BX(.7, .1, .24, 0x777c80, 0, .06, .17), CY(.025, .025, 1.6, 0xe4e2dc, .5, 1.1, .05, 0, 5)]), 320 * M, wallMat);
  stInst('lpg', merge([-.2, .2].flatMap((x) => [CY(.17, .17, 1.05, 0xaeb4b6, x, .58, .24), SP(.17, 0xaeb4b6, x, 1.1, .24, { s: [1, .6, 1] }), CY(.06, .06, .12, 0x59616a, x, 1.24, .24)]).concat([BX(.8, .06, .4, 0x9a9a94, 0, .03, .24)])), 160, wallMat);
  // things on the pavement
  stInst('vend', merge([BX(1.0, 1.83, .7, 0xffffff, 0, .93, .37), BX(.86, .82, .03, 0xeaf6ff, 0, 1.28, .73, { glow: .5 }), ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].map((i) => CY(.055, .055, .17, [0xe8452c, 0x2f9a4a, 0x2f74e0, 0xffc21f, 0xffffff, 0x7a4a2a][(i * 2 + r) % 6], -.32 + i * .16, 1.02 + r * .26, .76, 0, 6))), BX(.6, .2, .03, 0x24304a, -.05, .42, .73), BX(.14, .34, .03, 0x3a4048, .38, .78, .73)]), 40, propMat);
  stInst('post', merge([BX(.46, .74, .42, 0xd8281e, 0, 1.02, 0), BX(.5, .06, .46, 0xb81e16, 0, 1.42, 0), BX(.34, .04, .02, 0x3a1010, 0, 1.24, .215), BX(.24, .18, .02, 0xffffff, 0, .98, .215), CY(.09, .11, .66, 0x8a8f94, 0, .33, 0)]), 12, propMat);
  stInst('bench', merge([BX(1.7, .07, .4, 0x9c6b42, 0, .44, 0), BX(1.7, .34, .05, 0x9c6b42, 0, .72, -.2), BX(.07, .44, .36, 0x59616a, -.7, .22, 0), BX(.07, .44, .36, 0x59616a, .7, .22, 0)]), 30, propMat);
  stInst('bus', merge([CY(.045, .045, 2.5, 0xe8eaec, 0, 1.25, 0, 0, 6), CY(.34, .34, .05, 0x2f74e0, 0, 2.4, .02, { r: [Math.PI / 2, 0, 0] }, 16), CY(.24, .24, .06, 0xffffff, 0, 2.4, .02, { r: [Math.PI / 2, 0, 0], glow: .3 }, 16), BX(.5, .7, .05, 0xffffff, 0, 1.5, .02), BX(.42, .5, .06, 0xbfd8f2, 0, 1.46, .02), CY(.24, .28, .1, 0x9a9a94, 0, .05, 0)]), 24, propMat);
  stInst('stop', merge([CY(.035, .035, 2.6, 0xd9dcde, 0, 1.3, 0, 0, 6), part(new T.CylinderGeometry(.44, .44, .03, 3), 0xffffff, { p: [0, 2.35, .04], r: [Math.PI / 2, Math.PI, 0], o: 'XYZ' }), part(new T.CylinderGeometry(.39, .39, .035, 3), 0xd8281e, { p: [0, 2.35, .045], r: [Math.PI / 2, Math.PI, 0], glow: .15 }), BX(.36, .07, .02, 0xffffff, 0, 2.41, .075, { glow: .3 })]), 60, propMat);
  stInst('mirror', merge([CY(.045, .045, 2.7, 0xff8a1e, 0, 1.35, 0, 0, 6), CY(.42, .42, .05, 0xff8a1e, 0, 2.5, .06, { r: [Math.PI / 2 + .15, 0, 0] }, 18), part(gSph(.38, 14, 8), 0xbfe3f2, { p: [0, 2.5, .07], s: [1, 1, .3], glow: .25 })]), 40, propMat);
  stInst('plant', merge([CY(.24, .18, .34, 0xb5623c, 0, .17, 0), part(gIco(.3), 0x3f9a48, { p: [0, .56, 0] }), SP(.07, 0xff2d55, .16, .7, .14, { glow: .2 }), SP(.07, 0xff2d55, -.14, .62, .2, { glow: .2 }), SP(.06, 0xff7a9c, .02, .82, -.08, { glow: .2 })]), 160 * M, propMat);
  stInst('crate', merge([BX(.44, .3, .34, 0xffc21f, 0, .15, 0), BX(.44, .3, .34, 0xd8452c, .02, .46, .01), BX(.44, .3, .34, 0xffc21f, .48, .15, .03), BX(.38, .03, .28, 0x6b4630, 0, .62, .01)]), 60, propMat);
  stInst('nobori', merge([CY(.018, .018, 2.5, 0xe8eaec, 0, 1.25, 0, 0, 5), BX(.5, .02, .02, 0xe8eaec, .24, 2.45, 0), BX(.46, 1.7, .012, 0xffffff, .26, 1.56, 0), CY(.17, .2, .12, 0x59616a, 0, .06, 0)]), 70, propMat);
  stInst('cone', merge([CY(.03, .15, .62, 0xff5a1e, 0, .35, 0), CY(.085, .11, .14, 0xffffff, 0, .38, 0, { glow: .2 }), BX(.36, .05, .36, 0x24304a, 0, .025, 0)]), 40, propMat);
  { const w = (z) => part(new T.TorusGeometry(.3, .025, 5, 14), 0x24304a, { p: [0, .32, z], r: [0, Math.PI / 2, 0] }); stInst('bike', merge([w(-.5), w(.5), BX(.035, .035, .62, 0xffffff, 0, .62, .05), BX(.035, .5, .035, 0xffffff, 0, .55, .3), BX(.035, .035, .7, 0xffffff, 0, .45, .1, { r: [.7, 0, 0] }), BX(.12, .05, .24, 0x3a2a20, 0, .84, .34), BX(.5, .035, .035, 0xc9ced3, 0, .95, -.36), BX(.035, .5, .035, 0xc9ced3, 0, .7, -.42, { r: [.2, 0, 0] }), BX(.3, .22, .26, 0xb9a27a, 0, .8, -.62)]), 90 * M, propMat); }
  { const w = (z) => CY(.21, .21, .1, 0x1b2233, 0, .21, z, { r: [0, 0, Math.PI / 2] }, 10); stInst('scoot', merge([w(-.55), w(.55), BX(.26, .12, .7, 0x3a4048, 0, .32, .02), BX(.3, .36, .62, 0xffffff, 0, .56, .42), BX(.28, .1, .6, 0x24304a, 0, .8, .38), BX(.34, .62, .1, 0xffffff, 0, .62, -.38, { r: [.25, 0, 0] }), BX(.6, .05, .05, 0x3a4048, 0, .98, -.42), SP(.09, 0xfff6c8, 0, .88, -.5, { glow: .8 }), BX(.2, .1, .02, 0xffffff, 0, .5, .78)]), 80 * M, propMat); }
  stInst('pcar', stripTop(trafficCarGeo(), 2.505), 170 * M, propMat);
  { const ps = []; for (let i = 0; i < 3; i++) ps.push(CY(.06, .06, .85, wh, -2 + i * 2, .42, 0, 0, 6)); ps.push(BX(4, .26, .05, wh, 0, .68, .06), BX(4, .05, .08, 0xd5d8d6, 0, .68, .08)); stInst('rail', merge(ps), 160 * M, propMat); }
  { const net = []; net.push(SP(.5, 0x2f74e0, 0, .1, 0, { s: [1.5, .8, .8] }), SP(.24, 0xf2f2ee, .4, .22, .2), SP(.22, 0xf2f2ee, -.3, .24, .22), SP(.2, 0xe4ecd8, .05, .3, .3)); stInst('net', merge(net), 24, propMat); }
  stInst('lens', merge([part(gCyl(.13, .13, .05, 12), 0xffffff, { r: [Math.PI / 2, 0, 0], glow: 1.6 })]), 90, propMat);
  // tall things, seen from further away
  stInst('sig', merge([CY(.08, .11, 6.2, 0xb9bec3, 0, 3.1, 0), CY(.045, .05, 3.6, 0xb9bec3, 1.75, 5.7, 0, { r: [0, 0, Math.PI / 2] }, 6), BX(1.32, .44, .26, 0x5b636b, 3.0, 5.7, .06), ...[0, 1, 2].map((i) => BX(.4, .04, .3, 0x5b636b, 2.58 + i * .42, 5.94, .3)), BX(.3, .62, .22, 0x5b636b, .28, 2.9, .05)]), 40, tallMat);
  const pole = (extra) => merge([CY(.13, .19, 9.6, 0xa9a79f, 0, 4.4, 0, 0, 7), BX(1.8, .1, .1, 0x8b8f92, 0, 8.75, 0), BX(1.3, .09, .09, 0x8b8f92, 0, 8.05, 0), ...[-.8, 0, .8].map((x) => CY(.045, .06, .2, 0xe9e4da, x, 8.9, 0, 0, 5)), BX(.3, 1.5, .015, 0xf2c21c, 0, 1.1, .185), BX(.3, .16, .02, 0x24304a, 0, .75, .19), BX(.3, .16, .02, 0x24304a, 0, 1.25, .19), BX(.2, .5, .03, 0xffffff, 0, 2.5, .17), ...extra]);
  stInst('pole', pole([CY(.03, .03, 1.2, 0x8b8f92, .6, 5.6, 0, { r: [0, 0, 1.2] }, 5), BX(.5, .09, .2, 0xe8eaec, 1.2, 5.78, 0, { glow: .25 })]), 190 * M, tallMat);
  stInst('polet', pole([CY(.26, .26, .85, 0xb5babd, .42, 7.1, 0), CY(.26, .26, .85, 0xb5babd, -.42, 7.1, 0), BX(1.5, .09, .3, 0x8b8f92, 0, 6.62, 0), BX(.36, .5, .22, 0xc9ced3, 0, 3.6, .2)]), 100 * M, tallMat);
  { const pos = [], nor = [], idx = [], N = 6, W = [[-.8, 8.98, .022, .55], [0, 8.98, .022, .55], [.8, 8.98, .022, .55], [-.35, 6.35, .04, .75], [.1, 5.9, .035, .85]]; let o = 0;
    for (const [x, y, r, sag] of W) { for (let i = 0; i <= N; i++) { const z = i / N, q = y - sag * 4 * z * (1 - z); for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; pos.push(x + Math.cos(a) * r, q + Math.sin(a) * r, z); nor.push(Math.cos(a), Math.sin(a), 0); } } for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = o + i * 3 + k, b = o + i * 3 + (k + 1) % 3; idx.push(a, b, a + 3, b, b + 3, a + 3); } o += (N + 1) * 3; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); stInst('wire', merge([part(g, 0x2b2f36)]), 230 * M, tallMat); }
  stInst('lamp', merge([CY(.07, .1, 7.2, 0xc9ced3, 0, 3.6, 0), CY(.04, .05, 1.8, 0xc9ced3, 0, 7.25, .8, { r: [Math.PI / 2 - .1, 0, 0] }, 6), BX(.3, .1, .7, 0xffffff, 0, 7.36, 1.7, { glow: .8 })]), 60, tallMat);
  const leaf = (r, c, x, y, z, s) => part(gIco(r), c, { p: [x, y, z], s: s || [1, 1, 1] });
  stInst('ctree', merge([part(gTube(.16, .26, 2.4, 5), 0x7d6248, { p: [0, 1.2, 0] }), leaf(1.7, 0xffffff, 0, 3.4, 0, [1.15, .85, 1.15]), leaf(1.25, 0xe9f5dc, 1, 4.1, .4), leaf(1.15, 0xdff0d0, -.9, 3.9, -.5), leaf(.9, 0xf6ffe8, .1, 4.9, .1)]), 4200 * M, tallMat);
  { const ps = []; for (let k = 0; k < 7; k++) ps.push(part(gTube(.05, .09, 2.6, 4), 0x8a7056, { p: [Math.cos(k * .9) * (.3 + k * .1), 1.2, Math.sin(k * .9) * (.3 + k * .1)] })); ps.push(part(gTube(.4, .6, 2.6, 6), 0x7d6248, { p: [0, 1.3, 0] }), leaf(2.9, 0xffffff, 0, 3.9, 0, [1.3, .62, 1.3]), leaf(2, 0xe6f2da, 1.9, 4.5, .8, [1, .7, 1]), leaf(1.9, 0xe9f5dc, -1.7, 4.3, -1, [1, .7, 1])); stInst('banyan', merge(ps), 300 * M, tallMat); }      // gajumaru, with its hanging roots
  stInst('stpalm', palmGeo(), 260 * M, tallMat);
  // paint on the road
  const q = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); stInst('paint', merge([part(q, 0xffffff, { glow: .05 })]), 4200 * M, paintMat);
  stInst('kerb', merge([BX(1, .2, 1, 0xc9c8c2, 0, .02, 0), BX(1, .02, 1, 0xdddcd6, 0, .13, 0)]), 1500 * M, propMat);
})();
function doorClear(P_, x, z) { const far = (e) => Math.hypot(e.x - x, e.z - z) > 5.5; P_.trees = P_.trees.filter(far); P_.items = P_.items.filter((e) => far(e) || e.k === 'bus' || e.k === 'lamp'); }      // nobody plants a tree in a shop door
function stripTop(g, y) {      // the parked cars go without the surfboard
  const p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) if (Math.min(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < y) keep.push(i, i + 1, i + 2); const o = new T.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize, r = new Float32Array(keep.length * n); keep.forEach((v, i) => { for (let j = 0; j < n; j++) r[i * n + j] = a.array[v * n + j]; }); o.setAttribute(k, new T.BufferAttribute(r, n)); } return o;
}
function sPut(k, x, y, z, rot, sx, sy, sz, tint) {
  const I = INST['s_' + k], n = ST.n[k]; if (n >= I.cap || GUARD[k] !== undefined && !roadFree(x, z, GUARD[k] * .5)) return; ST.n[k] = n + 1; const a = I.mesh.instanceMatrix.array, o = n * 16, c = Math.cos(rot), s = Math.sin(rot); sx = sx || 1; sy = sy || 1; sz = sz || 1;
  a[o] = c * sx; a[o + 1] = 0; a[o + 2] = -s * sx; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = sy; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = s * sz; a[o + 9] = 0; a[o + 10] = c * sz; a[o + 11] = 0; a[o + 12] = x - OX; a[o + 13] = y; a[o + 14] = z - OZ; a[o + 15] = 1;
  const C = I.mesh.instanceColor.array; if (tint) { C[n * 3] = tint[0]; C[n * 3 + 1] = tint[1]; C[n * 3 + 2] = tint[2]; } else C[n * 3] = C[n * 3 + 1] = C[n * 3 + 2] = 1;
}
function matPut(I, n, x, y, z, ax, ay, az, bx, by, bz, cx, cy, cz) { const a = I.mesh.instanceMatrix.array, o = n * 16; a[o] = ax; a[o + 1] = ay; a[o + 2] = az; a[o + 3] = 0; a[o + 4] = bx; a[o + 5] = by; a[o + 6] = bz; a[o + 7] = 0; a[o + 8] = cx; a[o + 9] = cy; a[o + 10] = cz; a[o + 11] = 0; a[o + 12] = x - OX; a[o + 13] = y; a[o + 14] = z - OZ; a[o + 15] = 1; }
function layFlat(I, n, x, z, ux, uz, len, wid, lift) {      // a flat mark on the road, tilted with the ground; ux, uz: its long direction
  const h = len / 2, w = wid / 2, a = groundAt(x + ux * h, z + uz * h), b = groundAt(x - ux * h, z - uz * h), c = groundAt(x - uz * w, z + ux * w), d = groundAt(x + uz * w, z - ux * w), y = Math.max((a + b) / 2, (c + d) / 2, groundAt(x, z)) + (lift || .035);
  const dl = (a - b), dw = (c - d); let nx = -(dl / len) * ux + (dw / wid) * uz, nz = -(dl / len) * uz - (dw / wid) * ux; const l = Math.hypot(nx, 1, nz); matPut(I, n, x, y, z, uz * wid, -dw, -ux * wid, nx / l, 1 / l, nz / l, ux * len, dl, uz * len);
}

/* ---------- shop signs with the real names ---------- */
const SG = { N: 64, cols: 16, W: 64, H: 256, map: new Map(), dirty: false, t: 0 }; SG.cv = document.createElement('canvas'); SG.cv.width = SG.cols * SG.W; SG.cv.height = 4 * SG.H; SG.c = SG.cv.getContext('2d'); SG.c.fillStyle = '#fff'; SG.c.fillRect(0, 0, SG.cv.width, SG.cv.height);
SG.tex = new T.CanvasTexture(SG.cv); SG.tex.flipY = false; SG.tex.colorSpace = T.NoColorSpace; SG.tex.generateMipmaps = true; SG.tex.minFilter = T.LinearMipmapLinearFilter; SG.tex.anisotropy = 4;
const SIGN_COL = { 3: ['#1f4f9a', '#ffffff'], 4: ['#ffffff', '#c8281e'], 5: ['#24304a', '#ffe9a8'], 6: ['#1f7a4a', '#ffffff'], 7: ['#ffffff', '#1f8a5a'], 8: ['#ffc21f', '#24304a'], 12: ['#5a2a2a', '#ffe9c8'], 13: ['#1fa05a', '#ffffff'] }, SIGN_ALT = [['#c8281e', '#ffffff'], ['#ffffff', '#24304a'], ['#ffd21f', '#1b1b1b'], ['#0a7a8a', '#ffffff'], ['#e8641a', '#ffffff'], ['#2a2a30', '#ffcf5a'], ['#f7ead0', '#7a2a1a'], ['#7a2a6a', '#ffffff']];
function drawSlot(i, text, bg, fg, frame) {      // one upright sign: Japanese runs down the sign, Latin names are turned on their side
  const c = SG.c, x = (i % SG.cols) * SG.W, y = Math.floor(i / SG.cols) * SG.H, W = SG.W, H = SG.H; c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.fillStyle = bg; c.fillRect(x, y, W, H); if (frame !== 0) { c.strokeStyle = fg; c.lineWidth = 3; c.strokeRect(x + 4, y + 4, W - 8, H - 8); }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const F = '"M PLUS Rounded 1c","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif';
  if (/[\u3040-\u30ff\u3400-\u9fff]/.test(text)) {
    const s = [...text.replace(/[\s・（(].*$/, (m) => (text.length - m.length >= 2 ? '' : m)).replace(/\s/g, '')].slice(0, 9), z = Math.min(W - 16, (H - 22) / s.length), px = z * .98; c.font = `800 ${px}px ${F}`;
    s.forEach((ch, k) => { const cy = y + H / 2 + (k - (s.length - 1) / 2) * z; if (/[ー－\-〜～|]/.test(ch)) { c.save(); c.translate(x + W / 2, cy); c.rotate(Math.PI / 2); c.fillText(ch, 0, 0); c.restore(); } else c.fillText(ch, x + W / 2 + (/[、。ァィゥェォャュョッぁぃぅぇぉゃゅょっ]/.test(ch) ? px * .1 : 0), cy); });
  } else { const s = text.slice(0, 20); let px = 40; c.font = `800 ${px}px ${F}`; px = Math.min(px, px * (H - 26) / c.measureText(s).width); c.font = `800 ${px}px ${F}`; c.translate(x + W / 2, y + H / 2); c.rotate(Math.PI / 2); c.fillText(s, 0, 2); }
  c.restore(); SG.dirty = true;
}
drawSlot(0, '石敢當', '#a9a498', '#3a362f', 0); drawSlot(1, '止まれ', '#000000', '#ffffff', 0);
const signMat = new T.ShaderMaterial({
  uniforms: Object.assign({ map: { value: SG.tex }, uR: { value: RNG.prop } }, U), side: T.DoubleSide,
  vertexShader: `uniform float uR;uniform vec3 uRing;attribute float aSlot;varying vec3 vN,vW;varying vec2 vUv;varying float vFlat;
    void main(){vec4 p=instanceMatrix*vec4(position,1.);vec3 o=instanceMatrix[3].xyz;float k=1.-smoothstep(uR*.8,uR*.98,distance(o.xz,uRing.xy));p.xyz=o+(p.xyz-o)*k;vec4 w=modelMatrix*p;vW=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);
      vFlat=step(.5,max(abs(normal.z),abs(normal.y)*step(position.y*position.y,.0001)));vec2 u=vec2(uv.x,1.-uv.y);vUv=(vec2(mod(aSlot,16.),floor(aSlot/16.+.001))+clamp(u,.01,.99))/vec2(16.,4.);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform sampler2D map;varying vec3 vN,vW;varying vec2 vUv;varying float vFlat;${GL_COMMON}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 col=mix(vec3(.82,.83,.84),texture2D(map,vUv).rgb,vFlat);
      #ifdef GROUND
        if(col.r<.45)discard;col=vec3(.93);
      #endif
      float dl=max(dot(n,uSunDir),0.);vec3 lit=col*(mix(uAmbGnd,uAmbSky,n.y*.5+.5)+uSunCol*dl);lit=mix(lit,col*1.15,uNight*.8*vFlat);gl_FragColor=vec4(fogged(lit,vW),1.);}`,
});
const signFlat = signMat.clone(); signFlat.uniforms = signMat.uniforms; signFlat.defines = { GROUND: 1 }; signFlat.polygonOffset = true; signFlat.polygonOffsetFactor = -4; signFlat.polygonOffsetUnits = -8;
for (const [k, g, cap, m] of [['sign', new T.BoxGeometry(1, 1, 1), 90, signMat], ['mark', new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 40, signFlat]]) { const s = new T.InstancedBufferAttribute(new Float32Array(cap), 1); g.setAttribute('aSlot', s); makeInst('s_' + k, g, cap, m); INST['s_' + k].slot = s; ST.n[k] = 0; ST.cap[k] = cap; }
function slotFor(key, make) {      // a place in the sign sheet, taking over the one used longest ago
  const e = SG.map.get(key); if (e) { e.t = SG.t; return e.i; } let i = -1; if (SG.map.size < SG.N - 2) i = SG.map.size + 2; else { let old = null; for (const [k, v] of SG.map) if (v.t < SG.t - 3 && (!old || v.t < old[1].t)) old = [k, v]; if (!old) return -1; i = old[1].i; SG.map.delete(old[0]); }
  SG.map.set(key, { i, t: SG.t }); make(i); return i;
}
function signsOf(t, f) {      // where the businesses in a building hang their signs
  if (f.signs && f.sig2 === !!t.show2) return f.signs; f.signs = []; f.sig2 = !!t.show2; const W = (f.walls2 && t.show2 ? f.walls2 : f.walls || []).filter((w) => w && w.cls >= 2 && w.L > 2.4); if (!W.length || !f.biz) { if (!f.walls) f.signs = null; return f.signs || []; }
  const S = NAHA.size, list = f.biz.filter((q) => useOf(q[3]) >= 3 && useOf(q[3]) !== 12).slice(0, 7);
  list.forEach((q, i) => {
    const px = q[0] - t.tx * S, pz = q[1] - t.tz * S; let w = W[0], bd = 1e9; for (const v of W) { const u = clamp((px - v.ax) * v.ux + (pz - v.az) * v.uz, 0, v.L), d = Math.hypot(v.ax + v.ux * u - px, v.az + v.uz * u - pz) + (v.cls === 3 ? 0 : 5); if (d < bd) { bd = d; w = v; } }
    const col = i % 3, row = Math.floor(i / 3), H = Math.min(2.7, f.top - f.g - 3.0), y = f.g + 3.1 + row * 2.9; if (H < 1.1 || y + H > f.top + .6) return; const u = clamp(.7 + col * w.L * .42, .5, w.L - .5), sw = H * .3;
    f.signs.push({ q, x: t.tx * S + w.ax + w.ux * u + w.nx * (sw / 2 + .22), z: t.tz * S + w.az + w.uz * u + w.nz * (sw / 2 + .22), y: y + H / 2, rot: Math.atan2(w.ux, w.uz), w: sw, h: H, id: (q[0] * 31 + q[1] * 17 + String(q[2]).length) | 0 });
  });
  return f.signs;
}

/* ---------- reading the road map: junctions, poles, crossings ---------- */
function roadGrid(t) {      // road pieces by 32 m cell, for quick "what is near here" questions
  if (t.rg) return t.rg; const G = new Map(); (t.roads || []).forEach((r, ri) => { const p = r.pts; for (let i = 0; i + 3 < p.length; i += 2) { const a0 = Math.floor((Math.min(p[i], p[i + 2]) - 9) / 32), a1 = Math.floor((Math.max(p[i], p[i + 2]) + 9) / 32), c0 = Math.floor((Math.min(p[i + 1], p[i + 3]) - 9) / 32), c1 = Math.floor((Math.max(p[i + 1], p[i + 3]) + 9) / 32); for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) { const k = c * 100 + a; let v = G.get(k); if (!v) G.set(k, v = []); v.push(ri, i); } } }); return (t.rg = G);
}
function roadsNear(t, x, z, R, skip) {      // [{r, d, ux, uz, end}] nearest piece of each road within R metres of a spot (tile coordinates)
  const v = roadGrid(t).get(Math.floor(z / 32) * 100 + Math.floor(x / 32)), out = []; if (!v) return out;
  for (let k = 0; k < v.length; k += 2) { if (v[k] === skip) continue; const r = t.roads[v[k]], p = r.pts, i = v[k + 1], ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L2 = dx * dx + dz * dz || 1, u = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), d = Math.hypot(ax + dx * u - x, az + dz * u - z); if (d > R) continue; const l = Math.sqrt(L2); const q = { ri: v[k], r, d, ux: dx / l, uz: dz / l, u, first: i === 0, last: i + 4 >= p.length }, e = out.find((o) => o.ri === q.ri); if (!e) out.push(q); else if (d < e.d) Object.assign(e, q); }
  return out.sort((a, b) => a.d - b.d);
}
function onRoad(t, x, z, m) { for (const q of roadsNear(t, x, z, 12, -1)) if (q.r.w >= 3.5 && q.d < q.r.w / 2 + m) return true; return false; }
/* ---------- the road guard: nothing that stands may stand on a road. Plans are corrected with roadShift (moved to the verge, or dropped), and
   sPut asks roadHit once more before anything is drawn, whoever put it there. The numbers are how far from the kerb each thing has to keep. */
const GUARD = { stpalm: .5, ctree: .5, banyan: .9, pole: .2, polet: .2, lamp: .2, sig: .2, stop: .1, post: .3, vend: .4, bench: .4, rail: .15, bus: .3, mirror: .1, pcar: .75, shrub: .4, bougain: .4, rock: .5, hedge: .3, bwall: .15, fence: .1, mast: .3, board: .3, bike: .2, scoot: .3, plant: .2, nobori: .2, crate: .2, wc: 1.6, azuma: 2, fount: 1, picnic: .8, gym: .8, wtower: 1.5, mono: .5, kame: 1.5, haka: .6, swing: 1.2, slide: 1.2, hoop: .4, ishi: .1, net: .3 };
const HITS = new Map();
function pavedAt(x, z) { const S = NAHA.size, tx = Math.floor(x / S), tz = Math.floor(z / S), a = NAHA.tiles.get('naha:' + tx + '_' + tz); return !!(a && a.pav && a.pav[Math.min(383, Math.floor((z - tz * S) / 2)) * 384 + Math.min(383, Math.floor((x - tx * S) / 2))]); }      // Naha's surveyed streets, wall to wall
function roadHit(x, z, m) {      // world spot: the road it stands on (or null). Looks across tile borders
  const S = NAHA.size, tx = Math.floor(x / S), tz = Math.floor(z / S), lx = x - tx * S, lz = z - tz * S; let best = null, all = true;
  for (let a = lx < 10 ? -1 : 0; a <= (lx > S - 10 ? 1 : 0); a++) for (let b = lz < 10 ? -1 : 0; b <= (lz > S - 10 ? 1 : 0); b++) {
    const t = NAHA.tiles.get('pref:' + (tx + a) + '_' + (tz + b)); if (!t || t.state !== 3) { if (NAHA.sets.some((s) => s.dir === 'pref' && s.idx[(tx + a) + '_' + (tz + b)])) all = false; continue; } if (!t.roads) continue;
    for (const q of roadsNear(t, lx - a * S, lz - b * S, 14, -1)) { if (q.r.w < 2.5) continue; const over = q.r.w / 2 + (q.r.w > 3 ? m : 0) - q.d; if (over > 0 && (!best || over > best.over)) { best = q; best.over = over; best.t = t; } }
  }
  roadHit.all = all; return best;
}
function roadFree(x, z, m) {      // the same question with a memory, for things drawn again and again
  const k = Math.round(x * 4) * 4194304 + Math.round(z * 4), v = HITS.get(k); if (v !== undefined) return v; const r = !roadHit(x, z, m) && !WET.has(pkey(x, z)); if (roadHit.all) { if (HITS.size > 60000) HITS.clear(); HITS.set(k, r); } return r;
}
function roadShift(x, z, m) {      // the nearest free spot beside the road, or null if there is none close by
  const h = roadHit(x, z, m); if (!h) return [x, z]; const S = NAHA.size, r = h.r, p = r.pts, X = x - h.t.tx * S, Z = z - h.t.tz * S, side = (() => { let b = 1e9, s = 1; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], u = clamp(((X - p[i]) * dx + (Z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(p[i] + dx * u - X, p[i + 1] + dz * u - Z); if (d < b) { b = d; s = (X - p[i]) * -h.uz + (Z - p[i + 1]) * h.ux >= 0 ? 1 : -1; } } return s; })();
  for (const s of [side, -side]) { const d = s === side ? h.over + .1 : r.w + 2 * m - h.over + .1; for (const e of [0, .8, 1.8]) { const nx = x - h.uz * s * (d + e), nz = z + h.ux * s * (d + e); if (!roadHit(nx, nz, m) && !nahaBlocked(nx, nz, -50)) return [nx, nz, s]; } } return null;
}
function guardPlan(t, P_) {
  const X0 = t.tx * NAHA.size, Z0 = t.tz * NAHA.size, MOVE = new Set(['lamp', 'sig', 'stop', 'post', 'vend', 'bench', 'bus', 'mirror', 'pole', 'polet', 'board']);
  const fix = (e, k, mv) => { const m = GUARD[k]; if (m === undefined) return true; if (mv) { const q = roadShift(X0 + e.x, Z0 + e.z, m); if (!q) return false; e.x = q[0] - X0; e.z = q[1] - Z0; return true; } return !roadHit(X0 + e.x, Z0 + e.z, m); };
  P_.trees = P_.trees.filter((e) => fix(e, e.k, !e.wild)); P_.items = P_.items.filter((e) => fix(e, e.k, MOVE.has(e.k))); P_.sig = P_.sig.filter((e) => fix(e, 'sig', 1)); for (const e of P_.poles) if (e.y !== -99 && !fix(e, 'pole', 1)) e.y = -99;
}
function streetPlan(t) {      // once per tile: where everything along its roads belongs. Tile coordinates, heights filled in when you come near
  const S = NAHA.size, P_ = { poles: [], items: [], paint: [], marks: [], sig: [], trees: [], kerb: [] }, H = (x, z, s) => hash(Math.round(x * 2) + t.tx * 1537, Math.round(z * 2) + t.tz * 1537, s), inT = (x, z) => x >= 0 && z >= 0 && x < S && z < S, add = (k, x, z, rot, tint) => { if (inT(x, z)) P_.items.push({ k, x, z, rot, tint }); };
  const roads = t.roads || [];
  roads.forEach((r, ri) => {
    const p = r.pts, n = p.length / 2, w = r.w; if (n < 2) return; let L = 0; for (let i = 1; i < n; i++) L += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    const walk = (start, step, fn) => { let c = start; for (let i = 0; i + 1 < n; i++) { const ax = p[i * 2], az = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dz = p[i * 2 + 3] - az, l = Math.hypot(dx, dz); if (l < .1) continue; const ux = dx / l, uz = dz / l; let s = c; for (; s < l; s += step) fn(ax + ux * s, az + uz * s, ux, uz); c = s - l; } };
    if (w >= 5 && w <= 12 && L > 24) {      // utility poles down one side, wires from each to the next
      const side = H(p[0], p[1], 201) < .5 ? 1 : -1; let prev = -1, k = 0;
      walk(6 + H(p[0], p[1], 202) * 10, 32, (x, z, ux, uz) => { const o = w / 2 + (w >= 8 ? .9 : .5), X = x - uz * o * side, Z = z + ux * o * side; k++; if (!inT(X, Z) || roadsNear(t, X, Z, 14, ri).some((q) => q.r.w >= 3.5 && q.d < q.r.w / 2 + .35)) return; const e = { x: X, z: Z, rot: Math.atan2(ux * side, uz * side), tr: k % 3 === 1, y: null, prev }; prev = P_.poles.length; P_.poles.push(e); });
    }
    if (w >= 8 && L > 14) {      // lane markings
      const yel = w >= 10 && H(p[0], p[1], 203) < .5; walk(3, w >= 14 ? 6 : 9, (x, z, ux, uz) => { if (inT(x, z) && !roadsNear(t, x, z, 9, ri).some((q) => q.r.w >= 6 && q.d < q.r.w / 2 + 1.5 && Math.abs(q.ux * uz - q.uz * ux) > .4)) P_.paint.push([x, z, ux, uz, yel ? 6 : 4.5, .16, yel ? 1 : 0]); });
      walk(3, 6, (x, z, ux, uz) => { for (const s of [-1, 1]) { const X = x - uz * (w / 2 - .45) * s, Z = z + ux * (w / 2 - .45) * s; if (!inT(X, Z)) continue; const nr = roadsNear(t, X, Z, 13, ri); if (!nr.some((q) => q.r.w >= 4 && q.d < q.r.w / 2 + .6)) P_.paint.push([X, Z, ux, uz, 6, .13, 0]); if (!nr.some((q) => q.r.w >= 4 && q.d < q.r.w / 2 + 3.4)) P_.kerb.push([x - uz * (w / 2 + .1) * s, z + ux * (w / 2 + .1) * s, ux, uz]); } });
    }
    if (w >= 10) walk(5, 4.05, (x, z, ux, uz) => { if (H(Math.floor(x / 34), Math.floor(z / 34), 204) > .3) return; const o = w / 2 + .5; for (const s of [-1, 1]) { const X = x - uz * o * s, Z = z + ux * o * s; if (!roadsNear(t, X, Z, 9, ri).some((q) => q.r.w >= 3.5 && q.d < q.r.w / 2 + 3.6)) add('rail', X, Z, Math.atan2(uz * -s, ux * s) + (s > 0 ? Math.PI : 0) + Math.PI / 2 * 0); } });
    if (w >= 12) walk(9, 15, (x, z, ux, uz) => { for (const s of [-1, 1]) { const o = w / 2 + 1.6, X = x - uz * o * s, Z = z + ux * o * s; if (inT(X, Z) && !onRoad(t, X, Z, 1)) P_.trees.push({ x: X, z: Z, k: H(p[0], p[1], 205) < .55 ? 'stpalm' : 'ctree', s: .8 + H(X, Z, 206) * .35, y: null }); } });
    if (w >= 4 && w <= 8) for (const e of [0, 1]) {      // the end of a lane
      const i = e ? n - 1 : 0, j = e ? n - 2 : 1, x = p[i * 2], z = p[i * 2 + 1]; if (!inT(x, z)) continue; const l = Math.hypot(x - p[j * 2], z - p[j * 2 + 1]) || 1, vx = (x - p[j * 2]) / l, vz = (z - p[j * 2 + 1]) / l; if (l < 5 && L < 16) continue;
      const near = roadsNear(t, x, z, 2.5, ri), thru = near.find((q) => Math.abs(q.ux * vz - q.uz * vx) > .6 && !((q.u < .02 && q.first) || (q.u > .98 && q.last)) && q.r.w >= 4); if (!thru) continue;
      const W = thru.r.w, lx = vz, lz = -vx, sx = x - vx * (W / 2 + 1.3), sz = z - vz * (W / 2 + 1.3); P_.paint.push([sx + lx * w * .23, sz + lz * w * .23, lx, lz, w * .44, .4, 0]);      // stop line across the left lane
      if (H(x, z, 207) < .55) { P_.marks.push({ x: sx - vx * 2.6 + lx * w * .23, z: sz - vz * 2.6 + lz * w * .23, ux: vx, uz: vz, l: 3.4, w: Math.min(1.5, w * .3) }); add('stop', sx + lx * (w / 2 + .5), sz + lz * (w / 2 + .5), Math.atan2(-vx, -vz)); }
      const fx = x + vx * (W / 2 + .75), fz = z + vz * (W / 2 + .75), ahead = near.some((q) => q !== thru && q.r.w >= 3.5 && Math.abs(q.ux * vx + q.uz * vz) > .7);
      if (!ahead) { if (H(x, z, 208) < .5) P_.items.push({ k: 'ishi', x: fx, z: fz, rot: Math.atan2(-vx, -vz) }); if (H(x, z, 209) < .42) add('mirror', fx + lx * 1.4, fz + lz * 1.4, Math.atan2(-vx, -vz) + .35); }      // the lane meets a wall: an ishigantō keeps evil spirits from walking straight in
    }
  });
  const U_ = t.infra || [];
  for (let i = 0; i < U_.length; i += 3) {
    const c = U_[i], x = U_[i + 1] / 5, z = U_[i + 2] / 5, nr = roadsNear(t, x, z, 14, -1).filter((q) => q.r.w >= 4), q = nr[0], rot = q ? Math.atan2(q.uz, -q.ux) : H(x, z, 210) * 6.28;
    const edge = (m) => { if (!q) return [x, z, rot]; const k = (H(x, z, 211) < .5 ? 1 : -1), o = q.r.w / 2 + m, cx = x, cz = z, s0 = -q.uz, s1 = q.ux; const d = Math.max(0, o - q.d); return [cx + s0 * d * k, cz + s1 * d * k, Math.atan2(-s0 * k, -s1 * k)]; };
    if (c === 2 && q && q.d < 6) { const m = Math.max(3, Math.round(q.r.w / .9)); for (let k = 0; k < m; k++) { const o = (k + .5) * q.r.w / m - q.r.w / 2; P_.paint.push([x - q.uz * o, z + q.ux * o, q.ux, q.uz, q.r.w >= 8 ? 3.6 : 2.6, .45, 0]); } }
    else if (c === 1) {
      const done = []; for (const e of nr) { if (e.d > 9 || e.r.w < 5) continue; for (const s of [-1, 1]) { const dx = e.ux * s, dz = e.uz * s; if (done.length > 3 || done.some((d) => d[0] * dx + d[1] * dz > .5)) continue; done.push([dx, dz]); const o = Math.max(5, e.r.w * .5 + 2), X = x - dx * o + -dz * (e.r.w / 2 + .8), Z = z - dz * o + dx * (e.r.w / 2 + .8); P_.sig.push({ x: X, z: Z, dx, dz, ew: Math.abs(dx) > Math.abs(dz) ? 1 : 0, ph: H(x, z, 212) * 30, y: null }); } }
    } else if (c === 3) { const e = edge(1.1); add('bus', e[0], e[1], e[2]); if (H(x, z, 213) < .6) add('bench', e[0] + Math.cos(e[2]) * 1.8 - Math.sin(e[2]) * .7, e[1] - Math.sin(e[2]) * 1.8 - Math.cos(e[2]) * .7, e[2]); }
    else if (c === 4) { const e = edge(.75); P_.items.push({ k: 'lamp', x: e[0], z: e[1], rot: e[2], tall: 1 }); } else if (c === 5) add('vend', x, z, rot, CAR_COL[Math.floor(H(x, z, 214) * 6)]); else if (c === 6) add('post', x, z, rot); else if (c === 7) add('bench', x, z, rot); else if (c === 10) { for (let k = 0; k < 4; k++) add('bike', x + Math.cos(rot) * k * .55, z - Math.sin(rot) * k * .55, rot, CAR_COL[(k * 3) % 8]); }
  }
  if (t.trees) { const N = 96, b = t.trees, at = (i, j) => (i < 0 || j < 0 || i > 95 || j > 95 ? 0 : b[(j * N + i) >> 2] >> ((j * N + i) & 3) * 2 & 3); let k = 0;
    for (let j = 0; j < N && k < 2600; j++) for (let i = 0; i < N; i++) { if (at(i, j) !== 2) continue; const full = at(i - 1, j) === 2 && at(i + 1, j) === 2 && at(i, j - 1) === 2 && at(i, j + 1) === 2, r = H(i * 4, j * 4, 215); if (full && r > .62) continue; const x = (i + .15 + H(i, j, 216) * .7) * 8, z = (j + .15 + H(i, j, 217) * .7) * 8; if (onRoad(t, x, z, 1.4) || nahaBlocked(t.tx * S + x, t.tz * S + z, -50)) continue; k++; P_.trees.push({ x, z, k: r < .035 ? 'banyan' : r > .55 && !full ? 'stpalm' : 'ctree', s: (full ? 1.05 : .72) + H(i, j, 218) * .5, y: null, c: H(i, j, 219) }); } }
  // nothing stands inside anything else, and railings leave the crossings, stops and signals open
  const G = new Map(), key = (x, z) => Math.round(x / 2) + ',' + Math.round(z / 2), taken = (x, z, r) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of G.get(key(x + a * 2, z + b * 2)) || []) if (Math.hypot(q[0] - x, q[1] - z) < r) return true; return false; }, take = (x, z) => { const k = key(x, z); if (!G.has(k)) G.set(k, []); G.get(k).push([x, z]); };
  const open = []; for (const s of P_.sig) { take(s.x, s.z); open.push([s.x, s.z, 5]); } for (const e of P_.paint) if (e[5] === .45) open.push([e[0], e[1], 5.5]);
  const rank = { bus: 0, lamp: 1, stop: 2, ishi: 2, post: 3, vend: 3, mirror: 4, bench: 5 }, rails = P_.items.filter((e) => e.k === 'rail'), rest = P_.items.filter((e) => e.k !== 'rail').sort((a, b) => (rank[a.k] || 6) - (rank[b.k] || 6)).filter((e) => { if (e.k !== 'bike' && taken(e.x, e.z, 1.15)) return false; take(e.x, e.z); if (e.k === 'bus') open.push([e.x, e.z, 6]); return true; });
  P_.poles.forEach((e) => { if (taken(e.x, e.z, 1.1)) e.y = -99; else take(e.x, e.z); }); P_.trees = P_.trees.filter((e) => !taken(e.x, e.z, 1.6) && !markCovers(t.tx * S + e.x, t.tz * S + e.z)); const near = (x, z) => open.some((o) => Math.abs(o[0] - x) < o[2] && Math.hypot(o[0] - x, o[1] - z) < o[2]);
  P_.items = rest.concat(rails.filter((e) => !near(e.x, e.z))); P_.kerb = P_.kerb.filter((e) => !open.some((o) => o[2] === 5.5 && Math.hypot(o[0] - e[0], o[1] - e[1]) < 4)); landPlan(t, P_); townTrees(t, P_); guardPlan(t, P_); if (t.doors) for (const d of t.doors) doorClear(P_, d[0], d[1]); return P_;
}
const LEAF = [[.24, .55, .30], [.33, .64, .32], [.20, .48, .34], [.42, .68, .30], [.28, .58, .24]];

/* ---------- things beside each building ---------- */
function besides(t, f, fi) {
  const out = [], W = f.walls || [], R = (k) => hash(t.tx * 211 + fi * 3, t.tz * 89, 160 + k), S = NAHA.size, x0 = t.tx * S, z0 = t.tz * S, pt = t.set === 'pref' ? t : NAHA.tiles.get('pref:' + t.key); if (!W.length || f.hut) return out;
  const front = W.find((w) => w && w.cls === 3 && !w.upper), side = W.find((w) => w && w.cls === 2 && !w.upper), pal = CAR_COL[Math.floor(R(0) * 8)];
  const put = (k, w, u, d, ry, tint, sx) => { const x = w.ax + w.ux * u + w.nx * d, z = w.az + w.uz * u + w.nz * d; if ((k === 'pcar' || k === 'scoot') && townPaved(x0 + x, z0 + z)) return; if (d > .6 && (nahaBlocked(x0 + x, z0 + z, w.base + 1) || (pt && pt.roads && onRoad(pt, x, z, k === 'pcar' ? .9 : -.1)))) return; out.push([k, x0 + x, z0 + z, Math.atan2(w.nx, w.nz) + (ry || 0), tint || null, sx || 1]); };
  if (f.bays) for (let i = 0; i < f.bays.length; i++) if (R(20 + i) < .6) out.push(['pcar', x0 + f.bays[i][0], z0 + f.bays[i][1], Math.atan2(f.box.ux, f.box.uz) + (R(30 + i) < .5 ? 1.5708 : -1.5708), CAR_COL[Math.floor(R(40 + i) * 8)], 1]);
  if (side && side.L > 2.4) { if (R(1) < .7) put('ac', side, .9, .05); if (R(2) < .5 && side.L > 4) put('lpg', side, 2.4, .05); if (R(3) < .25 && side.L > 7) put('ac', side, side.L - 1.2, .05); }
  if (front) {
    const L = front.L, shop = f.use === 4 || f.use === 13; if (shop && f.fam !== FAM.KONBINI && L > 3.4) { put('awn', front, L / 2, .04, 0, SIGN_TINT[Math.floor(R(4) * SIGN_TINT.length)], Math.min(L - .6, 5.2)); if (R(5) < .5) put('crate', front, L * .12 + .3, .5); if (R(6) < .45) { put('nobori', front, L * .9, 1.0, .5, SIGN_TINT[Math.floor(R(7) * SIGN_TINT.length)]); if (L > 7) put('nobori', front, L * .74, 1.0, .5, SIGN_TINT[Math.floor(R(7) * SIGN_TINT.length)]); } }
    if (R(8) < (shop ? .22 : .1) && L > 4) put('vend', front, L - .9, .06, 0, [[1, .3, .25], [1, 1, 1], [.3, .55, 1], [.35, .8, .5]][Math.floor(R(9) * 4)]);
    if (R(10) < .42) put('plant', front, .5, .5); if (R(11) < .22 && L > 3) put('plant', front, 1.2, .45); if (R(12) < .2) put('bike', front, L * .3, .75, 1.5708, pal); else if (R(12) < .38) put('scoot', front, L * .3, .85, 1.2, pal); if (R(13) < .035) put('net', front, L * .6, 1.2); if (R(14) < .02) { put('cone', front, L * .4, 1.5); put('cone', front, L * .4 + 1.2, 1.6); }
    if (!f.lift && f.fam !== FAM.KONBINI && R(15) < .3 && L > 4.6) put('pcar', front, clamp(L * .62, 2.3, L), 1.35, 1.5708, pal);
  }
  return out;
}
const SIGN_TINT = [[.85, .2, .16], [.16, .42, .75], [.16, .55, .35], [.95, .7, .15], [.95, .95, .92], [.45, .2, .4], [.9, .45, .2]];

/* ---------- every frame ---------- */
function updateStreet(dt) {
  if (!NAHA.idx) return; ST.t = (ST.t || 0) - dt; if (ST.lensT !== Math.floor(tNow * 2) && ST.sig) { ST.lensT = Math.floor(tNow * 2); lights(); }
  if (ST.t > 0 && Math.hypot(P.x - (ST.px || 1e9), P.z - ST.pz) < 7 && ST.ox === OX && ST.oz === OZ) return;
  ST.t = .6; ST.px = P.x; ST.pz = P.z; ST.ox = OX; ST.oz = OZ; SG.t++; for (const k in ST.n) if (!ST.wallK.has(k)) ST.n[k] = 0; const S = NAHA.size, high = P.y - (P.gh || 0) > 90, sig = ST.sig = [], sgn = []; let planned = 0;
  if (!INSIDE) for (const t of NAHA.tiles.values()) {
    if (t.state !== 3) continue; const x0 = t.tx * S, z0 = t.tz * S, d = Math.hypot(Math.max(x0 - P.x, 0, P.x - x0 - S), Math.max(z0 - P.z, 0, P.z - z0 - S)); if (d > RNG.tall) continue;
    if (d < RNG.prop && t.foot && !high && !P.diving) t.foot.forEach((f, i) => { if (!f.walls || f.cx === undefined) return; const dd = Math.hypot(x0 + f.cx - P.x, z0 + f.cz - P.z); if (dd > RNG.prop + 10) return; if (!f.by) f.by = besides(t, f, i); for (const e of f.by) { const y = groundAt(e[1], e[2]); if (y > .3) sPut(e[0], e[1], y, e[2], e[3], e[5], 1, 1, e[4]); } if (f.biz) for (const s of signsOf(t, f)) sgn.push([Math.hypot(s.x - P.x, s.z - P.z), s, f]); });
    if (t.set !== 'pref' || !t.roads) continue; if (!t.plan) { if (planned++) continue; const nk = NAHA.sets[0] && NAHA.sets[0].idx[t.key], nt = NAHA.tiles.get('naha:' + t.key); if (nk && !(nt && nt.state === 3)) continue; t.plan = streetPlan(t); }
    const Q = t.plan, near = (e, R) => { const a = x0 + e.x - P.x, b = z0 + e.z - P.z; return a * a + b * b < R * R; }, gy = (e) => { if (e.y === null || e.y === undefined) { const X = x0 + e.x, Z = z0 + e.z, y = groundAt(X, Z); if (nearChunks.get(Math.floor(X / CS) + ',' + Math.floor(Z / CS)) === undefined) return -99; e.y = y < .4 && !e.wet ? -99 : y; } return e.y; };
    for (const e of Q.trees) if (near(e, RNG.tall)) { const y = gy(e); if (y > -50) { const c = e.k === 'stpalm' ? null : LEAF[Math.floor((e.c || .3) * 5)]; sPut(e.k, x0 + e.x, y - .1, z0 + e.z, e.s * 40, e.s, e.s, e.s, c); } }
    for (const e of Q.poles) if (near(e, RNG.tall)) {
      if (e.y === null) { gy(e); if (e.y !== null && e.y > -50 && nahaBlocked(x0 + e.x, z0 + e.z, e.y + 1)) e.y = -99; } if (e.y === null || e.y < -50) continue; sPut(e.tr ? 'polet' : 'pole', x0 + e.x, e.y - .3, z0 + e.z, e.rot);
      let j = e.prev, hop = 0; while (j >= 0 && hop < 2) { const o = Q.poles[j]; gy(o); if (o.y !== null && o.y > -50) { if (ST.n.wire < ST.cap.wire) { const dx = o.x - e.x, dz = o.z - e.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; if (L < 70) matPut(INST.s_wire, ST.n.wire++, x0 + e.x, e.y - .3, z0 + e.z, uz, 0, -ux, 0, 1, 0, dx, o.y - e.y, dz); } break; } j = o.prev; hop++; }
    }
    if (high) continue;
    for (const e of Q.items) if (near(e, e.tall ? RNG.tall : RNG.prop)) { const y = gy(e); if (y < -50) continue; if (e.bad === undefined) e.bad = e.k !== 'ishi' && nahaBlocked(x0 + e.x, z0 + e.z, y + 1); if (e.bad) continue; if (e.k === 'ishi') signPut('sign', x0 + e.x, y + .42, z0 + e.z, e.rot, .42, .95, .16, 0); else sPut(e.k, x0 + e.x, y, z0 + e.z, e.rot, e.sx || 1, e.sy || 1, e.sz || 1, e.tint); }
    if (t.fields && t.fields.length) fieldStep(t, x0, z0);
    for (const e of Q.paint) if (ST.n.paint < ST.cap.paint) { const a = x0 + e[0] - P.x, b = z0 + e[1] - P.z; if (a * a + b * b > RNG.prop * RNG.prop) continue; const n = ST.n.paint++; layFlat(INST.s_paint, n, x0 + e[0], z0 + e[1], e[2], e[3], e[4], e[5]); INST.s_paint.mesh.instanceColor.array.set(e[6] ? [1, .8, .25] : [.95, .95, .93], n * 3); }
    for (const e of Q.kerb) if (ST.n.kerb < ST.cap.kerb) { const a = x0 + e[0] - P.x, b = z0 + e[1] - P.z; if (a * a + b * b < RNG.prop * RNG.prop * .5) layFlat(INST.s_kerb, ST.n.kerb++, x0 + e[0], z0 + e[1], e[2], e[3], 6.02, .2, .01); }
    for (const e of Q.marks) if (near(e, 70) && ST.n.mark < ST.cap.mark) { const n = ST.n.mark++; layFlat(INST.s_mark, n, x0 + e.x, z0 + e.z, e.ux, e.uz, e.l, e.w, .05); INST.s_mark.slot.array[n] = 1; }
    for (const e of Q.sig) if (near(e, RNG.tall)) { const y = gy(e); if (y < -50) continue; sPut('sig', x0 + e.x, y, z0 + e.z, Math.atan2(e.dx, e.dz)); if (near(e, RNG.prop)) sig.push({ x: x0 + e.x, y, z: z0 + e.z, e }); }
  }
  sgn.sort((a, b) => a[0] - b[0]); for (const [, s] of sgn.slice(0, MOBILE ? 24 : 56)) { const u = useOf(s.q[3]), h = hash(s.id, 3, 220), k = slotFor(s.id, (i) => { const c = h < .35 && SIGN_COL[u] ? SIGN_COL[u] : SIGN_ALT[Math.floor(hash(s.id, 5, 221) * SIGN_ALT.length)]; drawSlot(i, String(s.q[2]), c[0], c[1]); }); if (k >= 0) signPut('sign', s.x, s.y, s.z, s.rot, s.w, s.h, .16, k); }
  if (SG.dirty) { SG.tex.needsUpdate = true; SG.dirty = false; }
  for (const k in ST.n) { if (k === 'lens' || ST.wallK.has(k)) continue; const I = INST['s_' + k]; I.mesh.count = ST.n[k]; I.mesh.instanceMatrix.needsUpdate = true; I.mesh.instanceColor.needsUpdate = true; if (I.slot) I.slot.needsUpdate = true; } lights();
}
function signPut(k, x, y, z, rot, w, h, d, slot) { const I = INST['s_' + k], n = ST.n[k]; if (n >= I.cap) return; I.slot.array[n] = slot; ST.n[k] = n; const a = Math.cos(rot), s = Math.sin(rot); matPut(I, n, x, y, z, a * w, 0, -s * w, 0, h, 0, s * d, 0, a * d); ST.n[k] = n + 1; }
function lights() {      // green, amber, red, by the clock, so every player sees the same light
  ST.n.lens = 0; const T0 = Date.now() / 1000; for (const s of ST.sig || []) { const c = (T0 + s.e.ph) % 60, mine = s.e.ew ? c < 30 : c >= 30, k = c % 30, on = !mine ? 2 : k < 23 ? 0 : k < 27 ? 1 : 2, r = Math.atan2(s.e.dx, s.e.dz), ca = Math.cos(r), sa = Math.sin(r);
    for (let i = 0; i < 3; i++) { const u = 2.58 + i * .42, v = .2, col = i === on ? [[.2, 1, .75], [1, .8, .15], [1, .22, .18]][i] : [[.05, .2, .16], [.22, .17, .05], [.24, .06, .05]][i]; sPut('lens', s.x + ca * u + sa * v, s.y + 5.7, s.z - sa * u + ca * v, r, 1, 1, 1, col); } }
  const I = INST.s_lens; I.mesh.count = ST.n.lens; I.mesh.instanceMatrix.needsUpdate = true; I.mesh.instanceColor.needsUpdate = true;
}

/* ---------- the Yui Rail: real route and stations, trains by the clock ---------- */
const YUI = { L: null, chunks: new Map(), trains: [], st: [] };
function yuiRoute(j) {      // the map has the line in pieces, split at every switch: the longest shortest path from the airport is the main track
  const key = (x, z) => Math.round(x) + ',' + Math.round(z), G = new Map(), go = (from) => { const D = new Map([[from, 0]]), via = new Map(), Q = [from]; while (Q.length) { Q.sort((a, b) => D.get(b) - D.get(a)); const k = Q.pop(); for (const e of G.get(k)) { const d = D.get(k) + e.l; if (!D.has(e.to) || d < D.get(e.to) - 1e-6) { D.set(e.to, d); via.set(e.to, [k, e]); if (!Q.includes(e.to)) Q.push(e.to); } } } let far = from; for (const [k, d] of D) if (d > D.get(far)) far = k; return { far, d: D.get(far), via }; };
  for (const a of j.lines) { let l = 0; const n = a.length; for (let i = 2; i < n; i += 2) l += Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]); const p = key(a[0], a[1]), q = key(a[n - 2], a[n - 1]), back = []; for (let i = n - 2; i >= 0; i -= 2) back.push(a[i], a[i + 1]); for (const [f, t, pts] of [[p, q, a], [q, p, back]]) { if (!G.has(f)) G.set(f, []); G.get(f).push({ to: t, l, pts }); } }
  let best = null; for (const k of G.keys()) { const g = go(k); if (!best || g.d > best.d) best = Object.assign(g, { from: k }); } if (!best || best.d < 800) return null;
  const legs = []; for (let k = best.far; k !== best.from;) { const [p, e] = best.via.get(k); legs.unshift(e.pts); k = p; } const out = []; for (const q of legs) for (let i = 0; i < q.length; i += 2) out.push(q[i], q[i + 1]); return out;
}
async function loadRail() {
  try {
    const r = await fetch('pref/rail.json'); if (!r.ok) return; const j = await r.json(), best = yuiRoute(j); if (!best) return; j.stations = j.stations.filter((q) => q[2] === 'railway_station' || q[2] === 'stop_position');
    const pts = []; let c = 0; for (let i = 0; i + 3 < best.length; i += 2) { const dx = best[i + 2] - best[i], dz = best[i + 3] - best[i + 1], l = Math.hypot(dx, dz); if (l < .01) continue; let s = c; for (; s < l; s += 12) pts.push([best[i] + dx * s / l, best[i + 1] + dz * s / l]); c = s - l; }
    YUI.pts = pts; YUI.raw = new Float32Array(pts.length).fill(NaN); YUI.yy = new Float32Array(pts.length).fill(NaN); YUI.len = (pts.length - 1) * 12; const seen = new Map();
    for (const q of j.stations) { let bi = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; bi = i; } }); const k = [...seen.keys()].find((k) => Math.abs(k - bi) < 22); if (k === undefined) seen.set(bi, q[3]); else if (!seen.get(k) && q[3]) seen.set(k, q[3]); }
    YUI.st = [...seen].map(([i, name]) => ({ i, name: name || '' })).sort((a, b) => a.i - b.i);
    railSetup(); YUI.L = best;
  } catch (e) { /* no rail data in this build */ }
}
function yuiY(i) {      // height of the top of the beam: well clear of the streets, and smooth however the ground rolls
  i = clamp(i, 0, YUI.pts.length - 1); if (!isNaN(YUI.yy[i])) return YUI.yy[i]; let s = 0, n = 0, m = 0; for (let k = -14; k <= 14; k++) { const j = clamp(i + k, 0, YUI.pts.length - 1); if (isNaN(YUI.raw[j])) YUI.raw[j] = Math.max(0, heightAt(YUI.pts[j][0], YUI.pts[j][1])); s += YUI.raw[j]; n++; if (Math.abs(k) < 5) m = Math.max(m, YUI.raw[j]); } return (YUI.yy[i] = Math.max(s / n + 9.2, m * .5 + s / n * .5 + 8.8));
}
function yuiAt(s, side) { const f = clamp(s / 12, 0, YUI.pts.length - 1.001), i = Math.floor(f), u = f - i, a = YUI.pts[i], b = YUI.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, y0 = yuiY(i), y1 = yuiY(i + 1); return { x: a[0] + dx * u + dz / l * 1.9 * side, z: a[1] + dz * u - dx / l * 1.9 * side, y: y0 + (y1 - y0) * u, ux: dx / l, uz: dz / l, p: Math.atan2(y1 - y0, l) }; }
function yuiChunk(c) {      // 600 m of track
  const O = { p: [], n: [], c: [], i: [], w: [] }, N = YUI.pts.length, i0 = c * 50, i1 = Math.min(N - 1, i0 + 50), ox = YUI.pts[i0][0], oz = YUI.pts[i0][1], con = [.80, .80, .77], conD = [.70, .70, .68], roof = [.93, .95, .96]; if (i0 >= N - 1) return null;
  const nrm = (i) => { const a = YUI.pts[Math.max(0, i - 1)], b = YUI.pts[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  for (let i = i0; i < i1; i++) {
    const a = YUI.pts[i], b = YUI.pts[i + 1], na = nrm(i), nb = nrm(i + 1), ya = yuiY(i), yb = yuiY(i + 1);
    for (const s of [-1.9, 1.9]) { const V = (p, n, y, o, h) => [p[0] - ox + n[1] * (s + o), y + h, p[1] - oz - n[0] * (s + o)], q = [[-.43, 0], [.43, 0], [.43, -1.4], [-.43, -1.4]]; const NN = [[0, 1, 0], [na[1], 0, -na[0]], [0, -1, 0], [-na[1], 0, na[0]]]; for (let k = 0; k < 4; k++) { const e = q[k], f = q[(k + 1) % 4]; bQuad(O, V(a, na, ya, e[0], e[1]), V(b, nb, yb, e[0], e[1]), V(b, nb, yb, f[0], f[1]), V(a, na, ya, f[0], f[1]), NN[k], k === 2 ? conD : con); } }
    if (i % 2 === 0) { const g = YUI.raw[i]; bBox(O, a[0] - ox, a[1] - oz, na[0], na[1], .75, .6, g - 1, ya - 2.6, con); bBox(O, a[0] - ox, a[1] - oz, na[0], na[1], .8, 2.6, ya - 2.7, ya - 1.4, con, 1); }
  }
  const lit = []; for (const st of YUI.st) if (st.i >= i0 && st.i < i0 + 50) { const v = O.p.length / 3; stationBuild(O, st, ox, oz, nrm(st.i)); lit.push([v, O.p.length / 3]); }
  const glow = new Float32Array(O.p.length / 3); for (const [a, b] of lit) glow.fill(.42, a, b);      // station lights
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(O.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(O.n, 3)); geo.setAttribute('aCol', new T.Float32BufferAttribute(O.c, 3)); geo.setAttribute('aGlow', new T.Float32BufferAttribute(glow, 1)); const m = new T.Mesh(geo, scatterMat); m.userData.o = [ox, oz]; scene.add(m); return m;
}
function updateRail() {
  if (!YUI.L) return; const N = YUI.pts.length, far = VIEW + 340; let made = 0;
  for (let c = 0; c * 50 < N - 1; c++) { const p = YUI.pts[Math.min(N - 1, c * 50 + 25)], d = Math.hypot(p[0] - P.x, p[1] - P.z); let m = YUI.chunks.get(c); if (d < far + 60 && m === undefined && !made) { YUI.chunks.set(c, m = yuiChunk(c)); made = 1; } if (m) { m.visible = d < far + 60; m.position.set(m.userData.o[0] - OX, 0, m.userData.o[1] - OZ); } }
  for (const s of YUI.st) if (s.boards) for (const b of s.boards) { const w = b.userData.w; b.visible = Math.hypot(w[0] - P.x, w[2] - P.z) < 180; b.position.set(w[0] - OX, w[1], w[2] - OZ); }
  for (const s of YUI.st) if (s.sp) { const w = s.sp.userData.w; s.sp.visible = Math.hypot(w[0] - P.x, w[2] - P.z) < 260; s.sp.position.set(w[0] - OX, w[1], w[2] - OZ); }
  trainsDraw(far);
}
