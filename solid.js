/* Things you bump into. The shapes come from what is drawn: the part of each model below head height becomes a circle or a box, so a tree stops you at its trunk and a bench where the bench is. */
const SOLID = { list: [], shape: new Map(), x: 1e9, z: 1e9, t: 0, ox: 0, oz: 0 };
const SOFT = new Set(['orb', 'fish', 'grass', 'bloom', 'car', 'ped', 'hut', 's_awn', 's_sign', 's_mark', 's_paint', 's_kerb', 's_wire', 's_lens', 's_shut', 's_rib', 's_mull', 's_sch', 's_kon', 's_hana', 's_win', 's_balc', 's_shrub', 's_bougain', 's_cane', 's_pine', 's_veg', 's_stair', 's_gym', 's_azuma', 's_backstop', 's_mangro', 's_tnet', 's_goal']);
function solidShape(name) {
  if (SOLID.shape.has(name)) return SOLID.shape.get(name); let r = null;
  if (!SOFT.has(name) && !name.startsWith('shop_') && name !== 'lane_shut' && name !== 'lane_win' && name !== 'lane_tees') {
    const p = INST[name].mesh.geometry.attributes.position; let x0 = 9e9, x1 = -9e9, z0 = 9e9, z1 = -9e9, y1 = -9e9, n = 0;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); y1 = Math.max(y1, y); if (y > 1.4) continue; const x = p.getX(i), z = p.getZ(i); n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (n > 2 && y1 > .35) { const hx = (x1 - x0) / 2, hz = (z1 - z0) / 2; r = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx, hz, top: y1, round: Math.max(hx, hz) < .75 && Math.min(hx, hz) > Math.max(hx, hz) * .7 }; }
  }
  SOLID.shape.set(name, r); return r;
}
function solidRefresh() {      // everything solid within reach, looked up a few times a second
  const L = SOLID.list, R = 24, px = P.x - OX, pz = P.z - OZ; L.length = 0; SOLID.x = P.x; SOLID.z = P.z; SOLID.t = tNow; SOLID.ox = OX; SOLID.oz = OZ;
  for (const name in INST) {
    const s = solidShape(name); if (!s) continue; const m = INST[name].mesh, a = m.instanceMatrix.array;
    for (let i = 0, o = 0; i < m.count; i++, o += 16) {
      const dx = a[o + 12] - px, dz = a[o + 14] - pz; if (dx > R || dx < -R || dz > R || dz < -R) continue; const sx = Math.hypot(a[o], a[o + 2]), sz = Math.hypot(a[o + 8], a[o + 10]), sy = Math.hypot(a[o + 4], a[o + 5], a[o + 6]); if (sx < .01 || sy < .01) continue;
      const ux = a[o] / sx, uz = a[o + 2] / sx, x = P.x + dx + a[o] * s.cx + a[o + 8] * s.cz, z = P.z + dz + a[o + 2] * s.cx + a[o + 10] * s.cz; L.push({ x, z, ux, uz, hx: s.hx * sx, hz: s.hz * sz, r: s.round ? Math.max(s.hx * sx, s.hz * sz) : 0, y0: a[o + 13] - 1, y1: a[o + 13] + s.top * sy });
    }
  }
  for (const p of PLACES) if (p.dist < 60) for (const q of p.group.children) { const r = q.userData.st; if (r && q.visible) L.push({ x: p.x + q.position.x, z: p.z + q.position.z, r: r * .8, y0: p.y + q.position.y - 1, y1: p.y + q.position.y + (r > 1 ? 3 : 1.3) }); }
  for (const o of MARKS.solids) { const r = R + o.hx + o.hz; if (Math.abs(o.x - P.x) < r && Math.abs(o.z - P.z) < r) L.push(o); }
  if (YUI.L) {      // the monorail's columns, and the stair towers of its stations
    const N = YUI.pts, dir = (i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    for (let i = 0; i < N.length; i += 2) if (Math.abs(N[i][0] - P.x) < R && Math.abs(N[i][1] - P.z) < R) { const d = dir(i); L.push({ x: N[i][0], z: N[i][1], ux: d[0], uz: d[1], hx: .75, hz: .6, r: 0, y0: YUI.raw[i] - 1, y1: YUI.raw[i] + 30 }); }
    for (const st of YUI.st) { const p = N[st.i]; if (Math.abs(p[0] - P.x) > 45 || Math.abs(p[1] - P.z) > 45) continue; const d = dir(st.i); for (const s of [-1, 1]) L.push({ x: p[0] + d[0] * 12 + d[1] * 9.5 * s, z: p[1] + d[1] * 12 - d[0] * 9.5 * s, ux: d[0], uz: d[1], hx: 5.2, hz: 1.75, r: 0, y0: YUI.raw[st.i] - 1, y1: YUI.raw[st.i] + 20 }); }
  }
}
const _so = { x: 0, z: 0, nx: 0, nz: 0, hit: false };
function pushOut(o, x, z, rad) {      // moves a circle of radius rad out of one solid
  let nx = 0, nz = 0, d = 0;
  if (o.r) { nx = x - o.x; nz = z - o.z; d = Math.hypot(nx, nz); const m = o.r + rad; if (d >= m) return false; if (d < 1e-4) { nx = 1; nz = 0; d = 1; } nx /= d; nz /= d; _so.x = o.x + nx * m; _so.z = o.z + nz * m; }
  else {
    const dx = x - o.x, dz = z - o.z, a = dx * o.ux + dz * o.uz, b = -dx * o.uz + dz * o.ux, ca = clamp(a, -o.hx, o.hx), cb = clamp(b, -o.hz, o.hz); let ea = a - ca, eb = b - cb; d = Math.hypot(ea, eb); if (d >= rad) return false; let na = a, nb = b;
    if (d > 1e-4) { na = ca + ea / d * rad; nb = cb + eb / d * rad; ea /= d; eb /= d; } else if (o.hx - Math.abs(a) < o.hz - Math.abs(b)) { ea = a < 0 ? -1 : 1; eb = 0; na = ea * (o.hx + rad); } else { eb = b < 0 ? -1 : 1; ea = 0; nb = eb * (o.hz + rad); }
    _so.x = o.x + na * o.ux - nb * o.uz; _so.z = o.z + na * o.uz + nb * o.ux; nx = ea * o.ux - eb * o.uz; nz = ea * o.uz + eb * o.ux;
  }
  _so.nx = nx; _so.nz = nz; return true;
}
function solidMove(x, z, nx, nz, rad, y) {      // walks from x, z towards nx, nz in short steps and slides along whatever is in the way
  if (tNow - SOLID.t > .5 || tNow < SOLID.t || Math.abs(P.x - SOLID.x) + Math.abs(P.z - SOLID.z) > 5 || SOLID.ox !== OX || SOLID.oz !== OZ) solidRefresh();
  const dx = nx - x, dz = nz - z, n = Math.min(12, Math.max(1, Math.ceil(Math.hypot(dx, dz) / .3))); let hx = 0, hz = 0, hit = false;
  const test = (o) => { if (y > o.y1 - .06 || y + 1.6 < o.y0) return; if (pushOut(o, x, z, rad)) { x = _so.x; z = _so.z; hx = _so.nx; hz = _so.nz; hit = true; } };
  for (let s = 0; s < n; s++) {
    x += dx / n; z += dz / n;
    for (let k = 0; k < 2; k++) { for (const o of SOLID.list) test(o); for (const e of TRAFFIC.cars) if (e.r && e.h !== null && Math.abs(e.x - x) < 5 && Math.abs(e.z - z) < 5) test({ x: e.x, z: e.z, ux: Math.cos(e.h), uz: Math.sin(e.h), hx: .86, hz: 1.8, r: 0, y0: y - 1, y1: groundAt(e.x, e.z) + 1.9 }); for (const e of TRAFFIC.peds) if (e.r && Math.abs(e.x - x) < 1.5 && Math.abs(e.z - z) < 1.5) test({ x: e.x, z: e.z, r: .24, y0: y - 1, y1: y + 1.5 }); }
  }
  _so.hit = hit; _so.hx = hx; _so.hz = hz; return [x, z];
}
