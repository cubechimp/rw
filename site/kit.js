/* Ryukyu World: real building pieces hung on the real footprints near you.
   The pieces come from AlleyBits' Japan Street Modular Pack, baked into kit/kit.json. Optional: without that file the game runs as before. */
'use strict';
const KIT = { ready: false, carYaw: Math.PI / 2, m: {}, R: 0, max: MOBILE ? 45 : 85, cap: MOBILE ? 700 : 3000, t: 0, px: 1e9, pz: 1e9, ox: 0, oz: 0, n: 0, built: 0 };
function kitMaterial(tex) {
  return new T.ShaderMaterial({
    uniforms: Object.assign({ map: { value: tex } }, U), side: T.DoubleSide,
    vertexShader: `varying vec3 vN,vW,vTint;varying vec2 vUv;
      void main(){vec4 p=instanceMatrix*vec4(position,1.);vec4 w=modelMatrix*p;vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vUv=uv;vTint=instanceColor;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform sampler2D map;varying vec3 vN,vW,vTint;varying vec2 vUv;${GL_COMMON}
      void main(){
        if(distance(vW.xz,uRing.xy)>uRing.z+45.)discard;
        vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
        vec3 col=texture2D(map,vUv).rgb*vTint;float dl=max(dot(n,uSunDir),0.),hemi=n.y*.5+.5;
        vec3 lt=col*(mix(uAmbGnd,uAmbSky,hemi)+uSunCol*dl);if(vTint.r>1.01&&vTint.r<1.04)lt=mix(lt,vec3(1.3,1.12,.72),uNight*.85*step(col.r*1.35,col.b)*step(col.r,.45));      // lit rooms
        gl_FragColor=vec4(fogged(lt,vW),1.);
      }`,
  });
}
async function loadKit() {
  try {
    const r = await fetch('kit/kit.json'); if (!r.ok) return; const j = await r.json(), L = new T.TextureLoader();
    const tex = (src, nearest) => { const t = L.load(src); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = !nearest; t.magFilter = nearest ? T.NearestFilter : T.LinearFilter; t.minFilter = nearest ? T.NearestFilter : T.LinearMipmapLinearFilter; return t; };
    const mats = [kitMaterial(tex('kit/atlas.png', true)), kitMaterial(tex('kit/signage.png', false))];      // the palette atlas is flat swatches: no blending between them
    const caps = { Pole_Plain: 40, Pole_Transformer: 20, Vending_HD_Red_103: 14, Vending_HD_White_103: 14, Vending_HD_Blue_103: 14, Bicycle_Plain_Silver: 24, Cone: 16, KeiCar_Wagon_White: 16, KeiCar_Truck_White: 8, AcOutdoor: 220 };
    for (const k in j.mods) {
      const d = j.mods[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(d.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(d.u, 2)); g.setIndex(d.i);
      const cap = caps[k] || (MOBILE ? 320 : 700), m = new T.InstancedMesh(g, mats[d.m], cap); m.count = 0; m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); scene.add(m);
      KIT.m[k] = { mesh: m, cap, n: 0, bb: d.bb, tris: d.i.length / 3 };
    }
    KIT.ready = true;
  } catch (e) { /* no kit in this build */ }
}
function kitPut(k, x, y, z, rot) {      // one piece, turned so its front (+z) faces the way rot says
  const M = KIT.m[k]; if (!M || M.n >= M.cap) return; const lit = rot > 50, a = M.mesh.instanceMatrix.array, n = M.n++, o = n * 16; if (lit) rot -= 100; if (!k.startsWith('KeiCar')) M.mesh.instanceColor.array[n * 3] = lit ? 1.02 : 1; const c = Math.cos(rot), s = Math.sin(rot);
  a[o] = c; a[o + 1] = 0; a[o + 2] = -s; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = 1; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = x - OX; a[o + 13] = y; a[o + 14] = z - OZ; a[o + 15] = 1; KIT.n++;
}
/* Work out, once per building, which pieces go where: [piece, x, y, z, rot] in world metres. The rules are the ones the wall shader in
   naha.js paints with, cell for cell, so each piece lands on its own painted twin. two: use the walls of the surveyed 3D model. */
function kitDeco(t, fi, two) {
  const f = t.foot[fi], walls = two ? f.walls2 : f.walls;let litNow = 0; const S = two ? f.st2 : f.st, out = []; if (!walls || !S) return out;
  const x0 = t.tx * NAHA.size, z0 = t.tz * NAHA.size, back = two ? 0 : f.ins * .6, live = walls.filter((w) => w && w.cls && w.nb);
  const sz = S.wide ? '256' : '165', win = 'Window' + sz + (S.tall ? '20' : '11' + (S.shut ? '_Shutter' : '')), bal = 'BalconyShort' + sz + '20_' + (S.alu ? 'AluPanel' : 'White'), can = 'Canopy' + sz + '11', door = ['Door07423_Black', 'Door08423_WoodBrown', 'Door08423_WoodOrange'][S.door];
  // The pack's windows and doors are made to sit in a hole in the wall. These walls are solid, so they are mounted just proud of the surface instead.
  const proud = (k) => (k.startsWith('Garage') ? .37 : k.startsWith('Window') || k.startsWith('Door') || k.startsWith('ShopFront') ? .1 : .03);
  const inTri = (W, u, y) => { for (const q of W.tris) { const d1 = (u - q[2]) * (q[1] - q[3]) - (q[0] - q[2]) * (y - q[3]), d2 = (u - q[4]) * (q[3] - q[5]) - (q[2] - q[4]) * (y - q[5]), d3 = (u - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (y - q[1]); if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true; } return false; };
  const put = (W, u, y, k, extra) => {
    const M = KIT.m[k]; if (!M) return false;
    if (W.tris && !extra) { const hx = M.bb[3] * .85, lo = y + Math.max(M.bb[1], 0) + .12, hi = y + M.bb[4] - .12; if (!(inTri(W, u - hx, lo) && inTri(W, u + hx, lo) && inTri(W, u - hx, hi) && inTri(W, u + hx, hi))) return false; }      // a surveyed wall can be any shape: the piece must fit on it
    const d = proud(k) - back; out.push(k, x0 + W.ax + W.ux * u + W.nx * d, y, z0 + W.az + W.uz * u + W.nz * d, Math.atan2(W.nx, W.nz) + litNow); return true;
  };
  const fam = S.fam || 0, own = f.own = f.own || {}, cu = own[two ? 1 : 0] = [], cput = (W, u, y, k, sx, sy, tint, extra) => { if (W.tris && !extra) { const hx = sx * .42; if (!(inTri(W, u - hx, y + .1) && inTri(W, u + hx, y + .1) && inTri(W, u - hx, y + sy * .95) && inTri(W, u + hx, y + sy * .95))) return; } const d = .02 - back; cu.push(k, x0 + W.ax + W.ux * u + W.nx * d, y, z0 + W.az + W.uz * u + W.nz * d, Math.atan2(W.nx, W.nz), sx, sy); };      // the game's own pieces
  const sub = (W, u, y, k, extra) => { if (KIT.ready) return put(W, u, y, k, extra); const m = /^Window(\d\d\d)(\d\d)/.exec(k); if (m) cput(W, u, y, 'win', +m[1] / 100, +m[2] / 10 - .04); else if (k.startsWith('Balcony')) cput(W, u, y, 'balc', S.wide ? 3.0 : 2.1, 1, 0, 1); return true; };
  let top = 0; for (const W of live) top = Math.max(top, W.floors);
  for (let k = 0; k < top && out.length < 5 * 90 && cu.length < 7 * 110; k++) for (const W of live) {      // lowest storeys first: a big building that runs out of pieces keeps its upper windows painted
    if (k >= W.floors) continue; const sh = W.hw / W.floors, kk = k + W.upper, us = (W.L - W.nb * W.w) / 2, y = W.base + k * sh, fit = (h) => h <= sh + .02;
    for (let b = 0; b < W.nb; b++) {
      const u = us + (b + .5) * W.w, r = kitRand(b, k, S.sid), xr = (b * 37 + k * 61 + S.sid * 17) % 251; litNow = (xr * 7 + Math.round(r * 127)) % 5 < 1.5 ? 100 : 0;      // the same rooms are lit at night as in the painted version
      if (fam === 2) { const y0 = kk === 0 ? .35 : .95, y1 = Math.min(sh - .42, 2.5); if (y1 > y0 + .3) cput(W, u, y + y0, 'rib', W.w, y1 - y0); continue; }
      if (fam === 3) { cput(W, u, y, 'mull', W.w, sh); continue; }
      if (fam === 4) { if (W.cls >= 2 && kk === 0 && (b + S.sid) % 2 === 0 && sh > 3.3) cput(W, u, y, 'shut', 1, 1); continue; }
      if (fam === 5) { const y1 = Math.min(sh - .45, 2.45); if (y1 > 1.3) cput(W, u, y + .92, 'sch', W.w, y1 - .92); continue; }
      if (fam === 8) { if (W.cls >= 2 && kk === 0) cput(W, u, y, 'kon', W.w, 1); continue; }
      if (fam === 6 && W.cls >= 2 && kk > 0 && W.nb > 1 && b === S.sid % W.nb) { cput(W, u, y + .12, 'hana', 2 * ((S.wide ? 1.3 : .84) + .12), sh - .32); continue; }
      if (kk === 0) {      // street level: one front door, then a shopfront, a garage or windows
        if (W.cls === 3 && b === 0) { if (fit(2.43) && put(W, u, y + .06, door)) put(W, u, y + .06, 'CanopyD08423', 1); }
        else if (W.cls === 3 && S.shop && S.wide && b === 1) { if (fit(2.64)) put(W, u, y, 'ShopFrontS39_SlideR_Silver'); }
        else if (W.cls === 3 && S.wide && r > .7) { if (fit(2.6)) put(W, u, y, 'Garage25_Closed'); }
        else if (W.cls >= 2) { if (r > .25 && fit(2.21)) sub(W, u, y + 1, S.wide ? 'Window25611' : 'Window16511'); }
        else if (r > .55 && fit(2.11)) sub(W, u, y + 1.1, r > .8 ? 'Window06909_Grille' : 'Window11907');
      } else if (W.cls >= 2) {
        if (r >= .12) { if (S.tall) { if (fit(2.19) && sub(W, u, y + .12, win) && r > .3) sub(W, u, y + .12, bal, 1); } else if (fit(2.21) && sub(W, u, y + 1, win) && r > .6) put(W, u, y + 1, can, 1); }
      } else if (r > .45) { if (r > .75) { if (fit(2.56)) put(W, u, y + 1.15, 'Window03613_Black'); } else if (fit(1.96)) sub(W, u, y + 1.15, 'Window11907'); }
    }
  }
  return out;
}
function updateKit(dt) {
  if (!NAHA.idx) return; KIT.t -= dt; const OWN = ['rib', 'mull', 'sch', 'shut', 'kon', 'hana', 'win', 'balc'];
  if (KIT.t > 0 && Math.hypot(P.x - KIT.px, P.z - KIT.pz) < 5 && KIT.ox === OX && KIT.oz === OZ) return;
  KIT.t = .5; KIT.px = P.x; KIT.pz = P.z; KIT.ox = OX; KIT.oz = OZ; KIT.n = 0; for (const k in KIT.m) KIT.m[k].n = 0; for (const k of OWN) ST.n[k] = 0;
  const S = NAHA.size, c = [], off = INSIDE || P.y - (P.gh || 0) > 60;
  if (!off) for (const t of NAHA.tiles.values()) {
    if (t.state !== 3 || !t.foot || !t.cg) continue; const x0 = t.tx * S, z0 = t.tz * S; if (P.x < x0 - KIT.max || P.x > x0 + S + KIT.max || P.z < z0 - KIT.max || P.z > z0 + S + KIT.max) continue;
    for (let i = 0; i < t.foot.length; i++) { const f = t.foot[i]; if (f.hut || !f.walls) continue; const d = Math.hypot(x0 + f.cx - P.x, z0 + f.cz - P.z); if (d < KIT.max) c.push([d, t, i]); }
  }
  c.sort((a, b) => a[0] - b[0]); let R = KIT.max, used = 0, built = 0;
  for (const [d, t, i] of c) {
    const f = t.foot[i], two = !!(f.has2 && t.show2 && f.walls2), key = two ? 'deco2' : 'deco'; if (!f[key]) f[key] = kitDeco(t, i, two); const D = f[key]; if (used + D.length / 5 > KIT.cap) { R = d; break; }
    for (let k = 0; k < D.length; k += 5) kitPut(D[k], D[k + 1], D[k + 2], D[k + 3], D[k + 4]); const E = f.own && f.own[two ? 1 : 0]; if (E) for (let k = 0; k < E.length; k += 7) sPut(E[k], E[k + 1], E[k + 2], E[k + 3], E[k + 4], E[k + 5], E[k + 6]); used += D.length / 5 + (E ? E.length / 7 : 0); built++;
  }
  KIT.R = R; KIT.built = built;
  for (const k of OWN) { const I = INST['s_' + k]; I.mesh.count = ST.n[k]; I.mesh.instanceMatrix.needsUpdate = true; I.mesh.instanceColor.needsUpdate = true; }
  for (const k in KIT.m) { const M = KIT.m[k]; if (k.startsWith('KeiCar')) continue; M.mesh.count = M.n; M.mesh.instanceMatrix.needsUpdate = M.mesh.instanceColor.needsUpdate = true; }
}
loadKit();
