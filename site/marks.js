/* Landmarks: the places people know, built on their real outlines instead of as ordinary blocks. Castles with their gates and limestone walls,
   airports with runways and terminals, shrines, the aquarium, lighthouses. Outlines come from OpenStreetMap (marks.json, see pipeline/marks.py). */
const MARKS = { d: null, live: new Map(), pads: [], pcell: new Map(), clear: [], foot: [], solids: [], floors: [], pins: [], t: 0 };
const C_TILE = 0xb8553a, C_RED = 0x9a2a20, C_POST = 0xb23a28, C_STONE = 0xcdc3a8, C_WHITE = 0xf2ede0, C_GOLD = 0xe2b23c, C_WOOD = 0x8a6242, C_DARK = 0x4a2a22;
/* the pattern number in aGlow: 1 cut stone, 2 roof tiles, 3 timber boards, 4 glass front, 5 metal fins, 6 courtyard stripes, 7 asphalt, 8 slate and plaster */
const markMat = (() => {
  const m = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: objMat.vertexShader.replace('varying float vGlow;', 'varying float vGlow;varying vec3 vL;').replace('vCol=aCol;', 'vCol=aCol;vL=position;'),
    fragmentShader: objMat.fragmentShader.replace('varying float vGlow;', 'varying float vGlow;varying vec3 vL;')
      .replace('vec3 V=normalize', `vec3 base=vCol;float gl=0.;int k=int(vGlow+.5);vec3 an=normalize(vN);vec2 h2=abs(an.x)+abs(an.z)<.02?vec2(1.,0.):normalize(an.xz);vec2 q=vec2(dot(vL.xz,vec2(-h2.y,h2.x)),vL.y);float far=smoothstep(60.,220.,distance(cameraPosition,vW));
        if(k==1){float r=floor(q.y/.62);vec2 b=vec2(q.x/1.05+hsh(vec2(r,3.))*.8,q.y/.62);vec2 f=fract(b),c=floor(b);float e=min(min(f.x,1.-f.x)*1.05,min(f.y,1.-f.y)*.62);float s=hsh(c);if(abs(an.y)>.7){base*=.94+.1*vn(vL.xz*1.3);}else base*=mix((.86+.2*s)*mix(.68,1.,smoothstep(.015,.06,e)),.94,far);base*=.9+.18*vn(vL.xz*.35+vL.y*.4);}
        else if(k==2){float a=abs(fract(q.x/.46)-.5)*2.,c=fract(q.y/.34);float t=mix(.72,1.14,smoothstep(.2,.75,a))*mix(1.,.86,smoothstep(.8,1.,c));base*=mix(t,.96,far);base=mix(base,vec3(.95,.92,.86),smoothstep(.82,.95,a)*step(.72,c)*.6*(1.-far));base*=.92+.16*hsh(floor(vec2(q.x/.46,q.y/.34)));}
        else if(k==3){float a=fract(q.x/.32);base*=mix(mix(.74,1.,smoothstep(0.,.1,a)),.97,far)*(.95+.08*hsh(vec2(floor(q.x/.32),1.)));}
        else if(k==4){vec2 b=vec2(q.x/2.4,q.y/2.6),f=fract(b);float fr=max(step(f.x,.05),step(f.y,.07));vec3 gls=mix(vec3(.16,.36,.5),vec3(.55,.8,.92),clamp(.35+.5*vn(vec2(b.x*.35,b.y*.8)+cameraPosition.xz*.012),0.,1.));base=mix(gls,vec3(.93,.95,.96),fr*(1.-far*.6));gl=(1.-fr)*uNight*.7;if(gl>0.)base=mix(base,vec3(1.,.86,.55),uNight*.7);}
        else if(k==5){float a=fract(q.x/1.1);base*=mix(mix(.62,1.1,smoothstep(.1,.5,a)),.9,far);}
        else if(k==9){vec2 t=abs(fract(vL.xz/3.)-.5);base*=mix(.8,1.,smoothstep(.46,.49,max(t.x,t.y)));gl=.55;}
        else if(k==7){base*=.93+.12*vn(vL.xz*.6);}
        else if(k==8){base*=.95+.07*vn(vL.xz*.8);}
        vec3 V=normalize`).replace('vec3 lit=vCol*', 'vec3 lit=base*').replace('lit+=vCol*vGlow*(.5+uNight*1.3);', 'lit+=base*gl;') });
  return m;
})();
const markFlat = markMat.clone(); markFlat.uniforms = U; markFlat.polygonOffset = true; markFlat.polygonOffsetFactor = -3; markFlat.polygonOffsetUnits = -6;

/* ---- a small mesh builder. A frame is a spot with its own axes: x to the right, z to the front. */
class Mk {
  constructor(ox, oz) { this.ox = ox; this.oz = oz; this.p = []; this.n = []; this.c = []; this.g = []; this.f = [0, 0, 0, 1, 0]; }
  at(x, y, z, fx, fz) { if (!fx && !fz) fz = 1; const l = Math.hypot(fx, fz); this.f = [x, y, z, fz / l, -fx / l]; return this; }      // facing (fx, fz)
  v(x, y, z) { const f = this.f; return [f[0] + x * f[3] - z * f[4] - this.ox, f[1] + y, f[2] + x * f[4] + z * f[3] - this.oz]; }
  tri(a, b, c, col, k) {
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const l = Math.hypot(nx, ny, nz); if (l < 1e-7) return; nx /= l; ny /= l; nz /= l;
    const h = typeof col === 'number' ? hex3(col) : col; for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(h[0], h[1], h[2]); this.g.push(k || 0); }
  }
  quad(a, b, c, d, col, k) { this.tri(a, b, c, col, k); this.tri(a, c, d, col, k); }
  box(x, y, z, w, h, d, col, k, tp) {      // y is the foot; tp tapers the top
    const t = tp === undefined ? 1 : tp, a = w / 2, b = d / 2, A = this.v(x - a, y, z + b), B = this.v(x + a, y, z + b), C = this.v(x + a, y, z - b), D = this.v(x - a, y, z - b), E = this.v(x - a * t, y + h, z + b * t), F = this.v(x + a * t, y + h, z + b * t), G = this.v(x + a * t, y + h, z - b * t), H = this.v(x - a * t, y + h, z - b * t);
    this.quad(A, B, F, E, col, k); this.quad(B, C, G, F, col, k); this.quad(C, D, H, G, col, k); this.quad(D, A, E, H, col, k); this.quad(E, F, G, H, col, k);
  }
  cyl(x, y, z, r0, r1, h, col, k, s) { s = s || 10; for (let i = 0; i < s; i++) { const a = i / s * 6.2832, b = (i + 1) / s * 6.2832, A = this.v(x + Math.cos(a) * r0, y, z + Math.sin(a) * r0), B = this.v(x + Math.cos(b) * r0, y, z + Math.sin(b) * r0), C = this.v(x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1), D = this.v(x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1); this.quad(B, A, D, C, col, k); this.tri(D, this.v(x, y + h, z), C, col, k); } }
  ball(x, y, z, r, col, sy) { const N = 8, M = 5; sy = sy || 1; const q = (i, j) => { const a = i / N * 6.2832, b = j / M * Math.PI; return this.v(x + Math.cos(a) * Math.sin(b) * r, y + Math.cos(b) * r * sy, z + Math.sin(a) * Math.sin(b) * r); }; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) this.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), col); }
  prism(xs, zs, y0, y1, col, k, top, tk) {      // world outline, walls and lid
    const n = xs.length; let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += xs[i] * zs[j] - xs[j] * zs[i]; } const w = (i, y) => [xs[i] - this.ox, y, zs[i] - this.oz];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (ar < 0) this.quad(w(i, y0), w(j, y0), w(j, y1), w(i, y1), col, k); else this.quad(w(j, y0), w(i, y0), w(i, y1), w(j, y1), col, k); }
    if (top !== null) this.lid(xs, zs, y1, top === undefined ? col : top, tk);
  }
  lid(xs, zs, y, col, k) { let ar = 0; const n = xs.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += xs[i] * zs[j] - xs[j] * zs[i]; } const v = xs.map((x, i) => new T.Vector2(x, zs[i])); if (ar < 0) v.reverse(); for (const f of T.ShapeUtils.triangulateShape(v, [])) this.tri(...[f[0], f[2], f[1]].map((i) => [v[i].x - this.ox, y, v[i].y - this.oz]), col, k); }
  /* a Ryukyu roof: hipped with a small gable, hollow slopes, lifted corners, red tiles set in white plaster */
  roof(w, d, y, h, o) {
    o = o || {}; const col = o.col || C_TILE, N = 5, W = w / 2, D = d / 2, R = Math.max(w > d ? (w - d) / 2 : .4, W * .32) + (o.gable === 0 ? 0 : D * .25), tg = o.gable === 0 ? 1 : .62, lift = o.lift === undefined ? .35 : o.lift, z0 = o.z || 0, x0 = o.x || 0;
    const hw = (t) => t >= tg ? R : W - (W - R) * t / tg, hd = (t) => D * (1 - t) + .12, yy = (t) => y + h * (.62 * t + .38 * t * t), corner = (t) => lift * Math.pow(1 - t, 3), pt = (x, yq, z) => this.v(x0 + x, yq, z0 + z);
    for (const s of [1, -1]) for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N, M = 6; for (let j = 0; j < M; j++) { const u = j / M * 2 - 1, v = (j + 1) / M * 2 - 1, cu = (u_, t) => corner(t) * Math.pow(Math.abs(u_), 6), p = [pt(u * hw(a), yy(a) + cu(u, a), s * hd(a)), pt(v * hw(a), yy(a) + cu(v, a), s * hd(a)), pt(v * hw(b), yy(b) + cu(v, b), s * hd(b)), pt(u * hw(b), yy(b) + cu(u, b), s * hd(b))]; if (s > 0) this.quad(p[0], p[1], p[2], p[3], col, 2); else this.quad(p[1], p[0], p[3], p[2], col, 2); }
    }
    for (const s of [1, -1]) {
      const M = 4; for (let i = 0; i < N; i++) { const a = i / N * tg, b = (i + 1) / N * tg; for (let j = 0; j < M; j++) { const u = j / M * 2 - 1, v = (j + 1) / M * 2 - 1, cu = (u_, t) => corner(t) * Math.pow(Math.abs(u_), 6), p = [pt(s * hw(a), yy(a) + cu(u, a), u * hd(a)), pt(s * hw(a), yy(a) + cu(v, a), v * hd(a)), pt(s * hw(b), yy(b) + cu(v, b), v * hd(b)), pt(s * hw(b), yy(b) + cu(u, b), u * hd(b))]; if (s > 0) this.quad(p[1], p[0], p[3], p[2], col, 2); else this.quad(p[0], p[1], p[2], p[3], col, 2); } }
      if (tg < 1) { const x = s * (R - .25), a = pt(x, yy(tg), hd(tg)), b = pt(x, yy(tg), -hd(tg)), c = pt(x, yy(1), 0); if (s > 0) this.tri(a, b, c, o.gcol || C_RED, 3); else this.tri(b, a, c, o.gcol || C_RED, 3); }
    }
    const f = this.f.slice(), rh = Math.max(.3, h * .1), rx = this.v(x0, 0, z0); this.box(x0, yy(1) - .08, z0, R * 2 + .3, rh, .5, C_WHITE); this.box(x0, yy(1) + rh - .08, z0, R * 2 + .5, .16, .36, col);      // the ridge
    for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i < N; i++) { const a = i / N * tg, b = (i + 1) / N * tg, e = .16, A = pt(sx * hw(a), yy(a) + corner(a) + .16, sz * hd(a)), B = pt(sx * hw(b), yy(b) + corner(b) + .16, sz * hd(b)), dir = [B[2] - A[2], -(B[0] - A[0])], l = Math.hypot(dir[0], dir[1]) || 1, q = (P_, s, dy) => [P_[0] + dir[0] / l * e * s, P_[1] + dy, P_[2] + dir[1] / l * e * s]; this.quad(q(A, -1, 0), q(A, 1, 0), q(B, 1, 0), q(B, -1, 0), C_WHITE); this.quad(q(A, 1, 0), q(A, 1, -.2), q(B, 1, -.2), q(B, 1, 0), C_WHITE); this.quad(q(A, -1, 0), q(A, -1, -.2), q(B, -1, -.2), q(B, -1, 0), C_WHITE); }
    const th = .22, ft = o.trim || C_DARK; for (const s of [1, -1]) { this.box(x0, y - th, z0 + s * (D - .1), w - .2, th, .22, ft); this.box(x0 + s * (W - .1), y - th, z0, .22, th, d - .2, ft); } const A = pt(-W + .1, y - th * .5, -D + .1), B = pt(W - .1, y - th * .5, -D + .1), C = pt(W - .1, y - th * .5, D - .1), E = pt(-W + .1, y - th * .5, D - .1); this.quad(A, B, C, E, o.soffit || 0x6a2a20, 3);
    if (o.shisa) for (const s of [1, -1]) dragonHead(this, x0 + s * (R + .05), yy(1) + rh, z0, s, o.shisa); this.f = f; return yy(1) + rh;
  }
  mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aGlow', new T.Float32BufferAttribute(this.g, 1)); g.computeBoundingSphere(); const m = new T.Mesh(g, mat || markMat); m.userData.o = [this.ox, this.oz]; return m; }
}
function dragonHead(M, x, y, z, s, k) {      // a glazed dragon at the end of a ridge: neck, open jaw, horns, mane
  const g = 0x4f8f72, r = 0xb23a28; M.box(x, y - .1, z, .62 * k, 1 * k, .5 * k, g, 0, .8); M.box(x + s * .3 * k, y + .75 * k, z, 1 * k, .34 * k, .5 * k, g, 0, .85); M.box(x + s * .24 * k, y + .45 * k, z, .74 * k, .2 * k, .4 * k, r); M.box(x + s * .82 * k, y + .95 * k, z, .22 * k, .22 * k, .5 * k, C_GOLD);
  for (const q of [-1, 1]) { M.box(x - s * .12 * k, y + 1.05 * k, z + q * .17 * k, .12 * k, .62 * k, .1 * k, C_GOLD, 0, .4); M.ball(x + s * .3 * k, y + 1.12 * k, z + q * .2 * k, .11 * k, 0xffffff); } M.box(x - s * .42 * k, y + .1 * k, z, .3 * k, .9 * k, .3 * k, C_GOLD, 0, .3);
}
const isle = (p) => { const xs = [], zs = []; for (let i = 0; i < p.length; i += 2) { xs.push(p[i]); zs.push(p[i + 1]); } return [xs, zs]; };
const pip2 = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
function minRect(p) {      // the tightest box round an outline: centre, long direction, half sizes
  const [xs, zs] = isle(p), n = xs.length; let best = null;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; let ux = xs[j] - xs[i], uz = zs[j] - zs[i]; const l = Math.hypot(ux, uz); if (l < .4) continue; ux /= l; uz /= l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < n; k++) { const a = xs[k] * ux + zs[k] * uz, b = -xs[k] * uz + zs[k] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A - .01) best = { A, ux, uz, a0, a1, b0, b1 }; }
  let { ux, uz, a0, a1, b0, b1 } = best; const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, x = ca * ux - cb * uz, z = ca * uz + cb * ux; let hl = (a1 - a0) / 2, hw = (b1 - b0) / 2; if (hw > hl) { [hl, hw] = [hw, hl]; [ux, uz] = [-uz, ux]; } return { x, z, ux, uz, hl, hw };
}

/* ---- flat ground under courtyards and runways, and floors you can stand on */
function padAt(x, z, h) {
  const L = MARKS.pcell.get(Math.floor(x / 1024) + ',' + Math.floor(z / 1024)); if (!L) return h;
  for (const p of L) { const dx = x - p.x, dz = z - p.z, a = Math.abs(dx * p.ux + dz * p.uz) - p.hx, b = Math.abs(-dx * p.uz + dz * p.ux) - p.hz, d = Math.hypot(Math.max(a, 0), Math.max(b, 0)); if (d < p.f) h = lerp(h, p.y, 1 - smooth(0, p.f, d)); } return h;
}
function onField(x, z) { const L = MARKS.pcell.get(Math.floor(x / 1024) + ',' + Math.floor(z / 1024)); if (L) for (const p of L) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.ux + dz * p.uz) < p.hx && Math.abs(-dx * p.uz + dz * p.ux) < p.hz) return true; } return false; }
function addPad(p) { const r = Math.hypot(p.hx, p.hz) + p.f; p.ph = p.y; for (let a = Math.floor((p.x - r) / 1024); a <= Math.floor((p.x + r) / 1024); a++) for (let b = Math.floor((p.z - r) / 1024); b <= Math.floor((p.z + r) / 1024); b++) { const k = a + ',' + b; if (!MARKS.pcell.has(k)) MARKS.pcell.set(k, []); MARKS.pcell.get(k).push(p); } MARKS.pads.push(p); }
function markFloor(x, z, h) { if (onField(x, z)) h += .1; for (const f of MARKS.floors) { const dx = x - f.x, dz = z - f.z, a = dx * f.ux + dz * f.uz, b = -dx * f.uz + dz * f.ux; if (Math.abs(a) > f.hx || Math.abs(b) > f.hz) continue; const y = f.y1 === undefined ? f.y : lerp(f.y, f.y1, (b + f.hz) / (2 * f.hz)); if (y > h) h = y; } return h; }
function markClears(x, z) { for (const c of MARKS.clear) if (x > c.a0 && x < c.a1 && z > c.b0 && z < c.b1 && pip2(c.p, x, z)) return true; return false; }
function markCovers(x, z) { if (onField(x, z)) return true; for (const f of MARKS.foot) if (x > f.a0 - 2 && x < f.a1 + 2 && z > f.b0 - 2 && z < f.b1 + 2 && [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some((o) => pip2(f.p, x + o[0], z + o[1]))) return true; return false; }      // no trees through a roof
function markClearsB(xs, zs, n, cx, cz, x0, z0) {      // does an ordinary block stand on a landmark? By its middle, or by how much the two outlines share
  if (markClears(x0 + cx, z0 + cz)) return true; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let i = 0; i < n; i++) { a0 = Math.min(a0, xs[i]); a1 = Math.max(a1, xs[i]); b0 = Math.min(b0, zs[i]); b1 = Math.max(b1, zs[i]); } a0 += x0; a1 += x0; b0 += z0; b1 += z0;
  for (const c of MARKS.clear) { if (a0 > c.a1 || a1 < c.a0 || b0 > c.b1 || b1 < c.b0) continue; let k = 0; for (let i = 0; i < n; i++) if (pip2(c.p, x0 + xs[i], z0 + zs[i])) k++; if (k > n * .3) return true; const q = []; for (let i = 0; i < n; i++) q.push(x0 + xs[i], z0 + zs[i]); k = 0; for (let i = 0; i < c.p.length; i += 2) if (pip2(q, c.p[i], c.p[i + 1])) k++; if (k > c.p.length / 2 * .3) return true; } return false;
}
function markBlocked(x, z, y) { for (const o of MARKS.solids) { if (y > o.y1 || y + 2 < o.y0) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.ux + dz * o.uz) < o.hx + .5 && Math.abs(-dx * o.uz + dz * o.ux) < o.hz + .5) return true; } return false; }

async function loadMarks() {
  let d; try { const r = await fetch('marks.json'); if (!r.ok) return; d = await r.json(); } catch (e) { return; }
  for (const g of d.g) for (const p of g.clear || []) { const [xs, zs] = isle(p); MARKS.clear.push({ p, a0: Math.min(...xs), a1: Math.max(...xs), b0: Math.min(...zs), b1: Math.max(...zs) }); }
  for (const g of d.g) for (const q of g.b) if (q.p.length > 5) { const [xs, zs] = isle(q.p); MARKS.foot.push({ p: q.p, a0: Math.min(...xs), a1: Math.max(...xs), b0: Math.min(...zs), b1: Math.max(...zs) }); }
  for (const a of d.air) {
    for (const t of a.t || []) { const [xs, zs] = isle(t.p); MARKS.clear.push({ p: t.p, a0: Math.min(...xs), a1: Math.max(...xs), b0: Math.min(...zs), b1: Math.max(...zs) }); }
    if (a.id === 'OKA') { const [xs, zs] = isle(a.t[0].p), x0 = Math.min(...xs) - 6, x1 = Math.max(...xs) + 19, z0 = Math.min(...zs) - 6, z1 = Math.max(...zs) + 6; MARKS.clear.push({ p: [x0, z0, x1, z0, x1, z1, x0, z1], a0: x0, a1: x1, b0: z0, b1: z1 }); }
    let s = 0, n = 0; for (const r of a.rw) for (let i = 2; i < r.length; i += 2) { s += heightAt(r[i], r[i + 1]); n++; } a.y = Math.max(2.2, s / n);      // one level for the whole airfield
    const P_ = [], pad = (x, z, ux, uz, hx, hz, f) => P_.push({ x, z, ux, uz, hx, hz, f, y: a.y });
    for (const r of a.rw) { const n2 = r.length, dx = r[n2 - 2] - r[2], dz = r[n2 - 1] - r[3], l = Math.hypot(dx, dz); pad((r[2] + r[n2 - 2]) / 2, (r[3] + r[n2 - 1]) / 2, dx / l, dz / l, l / 2 + 40, r[0] / 2 + 30, 90); }
    if (a.id !== 'DNA') for (const q of [...a.ap, ...(a.t || []).map((t) => t.p)]) { const b = minRect(q); pad(b.x, b.z, b.ux, b.uz, b.hl + 8, b.hw + 8, 50); }
    if (a.id !== 'DNA') for (const r of a.tw) for (let i = 1; i + 3 < r.length; i += 2) { const dx = r[i + 2] - r[i], dz = r[i + 3] - r[i + 1], l = Math.hypot(dx, dz); if (l > 1) pad(r[i] + dx / 2, r[i + 1] + dz / 2, dx / l, dz / l, l / 2 + 8, r[0] / 2 + 8, 40); }
    for (const p of P_) addPad(p); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P_) { x0 = Math.min(x0, p.x - p.hx); x1 = Math.max(x1, p.x + p.hx); z0 = Math.min(z0, p.z - p.hx); z1 = Math.max(z1, p.z + p.hx); } a.c = [(x0 + x1) / 2, (z0 + z1) / 2]; a.r = Math.hypot(x1 - x0, z1 - z0) / 2;
  }
  for (const g of d.g) if (g.pad) { const [x, z, hx, hz, f] = g.pad; let s = 0, n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { s += heightAt(x + i * hx / 2.5, z + j * hz / 2.5); n++; } addPad({ x, z, ux: 1, uz: 0, hx, hz, f, y: s / n + .4 }); }
  for (const p of d.pins) MARKS.pins.push({ id: 'pin:' + p[1], kind: p[0], en: p[1], jp: p[2], x: p[3], z: p[4], pin: 1 });
  MARKS.d = d;
}
function markStations() { if (MARKS.st || !YUI.L) return; MARKS.st = 1; for (const s of YUI.st) { const p = YUI.pts[s.i]; MARKS.pins.push({ id: 'st:' + s.i, kind: 'rail', en: s.en + ' Station', jp: (s.name || '').replace(/駅$/, '') + '駅', x: p[0], z: p[1], pin: 1, st: s }); } }

/* ---- one landmark at a time */
function solidBox(L, M, x, z, hx, hz, y0, y1) { const f = M.f; L.solids.push({ x: f[0] + x * f[3] - z * f[4], z: f[2] + x * f[4] + z * f[3], ux: f[3], uz: f[4], hx, hz, r: 0, y0: f[1] + y0 - 3, y1: f[1] + y1 }); }
function floorBox(L, M, x, z, hx, hz, y, y1) { const f = M.f; L.floors.push({ x: f[0] + x * f[3] - z * f[4], z: f[2] + x * f[4] + z * f[3], ux: f[3], uz: f[4], hx, hz, y: f[1] + y, y1: y1 === undefined ? undefined : f[1] + y1 }); }
function plaque(L, M, x, y, z, w, h, text, o) {      // a painted name board facing the front
  o = o || {}; const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const c = cv.getContext('2d'); c.fillStyle = o.bg || '#7d1f18'; c.fillRect(0, 0, 512, cv.height); if (!o.plain) { c.lineWidth = 14; c.strokeStyle = o.rim || '#e2b23c'; c.strokeRect(9, 9, 494, cv.height - 18); }
  c.fillStyle = o.ink || '#f0c95a'; c.textAlign = 'center'; c.textBaseline = 'middle'; const fs = Math.min(cv.height * .62, 460 / text.length * 1.0 * (o.k || 1)); c.font = '800 ' + fs + 'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'; if (o.sans) c.font = '800 ' + fs + 'px "M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif'; c.fillText(text, 256, cv.height / 2, 470);
  const t = new T.CanvasTexture(cv); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ uniforms: Object.assign({ uMap: { value: t } }, U), vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform sampler2D uMap;varying vec2 vU;varying vec3 vW;${GL_COMMON}void main(){vec4 q=texture2D(uMap,vU);if(q.a<.4)discard;gl_FragColor=vec4(fogged(q.rgb*mix(1.,.55,uNight),vW),1.);}`, side: T.DoubleSide }));
  const p = M.v(x, y, z), f = M.f; m.position.set(p[0], p[1], p[2]); m.rotation.y = Math.atan2(-f[4], f[3]); L.extra.push(m);
}
function openSide(b, W) {      // which way a gate runs: the way with the fewest walls across it
  const block = (dx, dz) => { let n = 0; for (const s of [-1, 1]) for (const off of [-1, 0, 1]) { const x0 = b.x - dz * off, z0 = b.z + dx * off, x1 = x0 + dx * s * 9, z1 = z0 + dz * s * 9; for (const w of W) for (let i = 1; i + 3 < w.length; i += 2) { const ax = w[i], az = w[i + 1], bx = w[i + 2], bz = w[i + 3], c = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px); if (c(x0, z0, x1, z1, ax, az) * c(x0, z0, x1, z1, bx, bz) < 0 && c(ax, az, bx, bz, x0, z0) * c(ax, az, bx, bz, x1, z1) < 0) n++; } } return n; };
  const a = block(b.ux, b.uz), c = block(-b.uz, b.ux); return a < c ? [b.ux, b.uz, b.hw, b.hl] : [-b.uz, b.ux, b.hl, b.hw];      // direction, half width across, half depth along
}
function timberWalls(M, w, d, y, h, col, post, o) {      // panelled walls with posts, a pale band under the eaves and lattice windows
  o = o || {}; M.box(0, y, 0, w, h, d, col, 3); const n = Math.max(2, Math.round(w / 2.7)), m = Math.max(2, Math.round(d / 2.7));
  for (let i = 0; i <= n; i++) for (const s of [1, -1]) M.box(-w / 2 + i * w / n, y, s * d / 2, .26, h, .26, post); for (let i = 1; i < m; i++) for (const s of [1, -1]) M.box(s * w / 2, y, -d / 2 + i * d / m, .26, h, .26, post);
  for (const s of [1, -1]) { M.box(0, y + h - .55, s * d / 2, w, .3, .34, post); M.box(s * w / 2, y + h - .55, 0, .34, .3, d, post); M.box(0, y + .1, s * d / 2, w, .24, .34, post); }
  if (o.win !== 0) for (let i = 0; i < n; i++) for (const s of [1, -1]) { if (o.door && s > 0 && Math.abs(i - (n - 1) / 2) < .6) { M.box(-w / 2 + (i + .5) * w / n, y, s * (d / 2 + .04), w / n - .5, h * .72, .1, C_DARK, 3); continue; } M.box(-w / 2 + (i + .5) * w / n, y + h * .3, s * (d / 2 + .03), w / n - .62, h * .42, .1, 0x2c211d, 0); for (let k = 1; k < 5; k++) M.box(-w / 2 + (i + .5) * w / n + (k / 5 - .5) * (w / n - .62), y + h * .3, s * (d / 2 + .1), .07, h * .42, .06, post); }
}
const MARK_B = {
  seiden(L, M, q, G) {      // the main hall: two roofs, the curved gable over the stairs, dragon pillars
    const b = minRect(q.p), una = G.b.find((e) => e.s === 'una'), [ux_, uz_] = isle(una.p), cx = ux_.reduce((a, v) => a + v, 0) / ux_.length, cz = uz_.reduce((a, v) => a + v, 0) / uz_.length; let fx = -b.uz, fz = b.ux; if ((cx - b.x) * fx + (cz - b.z) * fz < 0) { fx = -fx; fz = -fz; } const y = heightAt(b.x, b.z), W = b.hl * 2, D = b.hw * 2;
    M.at(b.x, y, b.z, fx, fz); const T_ = 1.5, tw = W - 1, tz = -1.6, td = D - 4.2, zf = tz + td / 2, back = tz - 1.2, hd = td - 5.5;
    M.box(0, -3, tz, tw, 3 + T_, td, C_STONE, 1); floorBox(L, M, 0, tz, tw / 2, td / 2, T_);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const x = s * (4.6 + i * (tw / 2 - 5) / 7); M.box(x, T_, zf - .3, .34, .95, .34, C_STONE); if (i < 7) M.box(x + s * (tw / 2 - 5) / 14, T_ + .6, zf - .3, (tw / 2 - 5) / 7, .24, .2, C_STONE); }
    solidBox(L, M, (tw / 2 + 4.4) / 2, zf - .3, (tw / 2 - 4.4) / 2, .25, 0, T_ + 1); solidBox(L, M, -(tw / 2 + 4.4) / 2, zf - .3, (tw / 2 - 4.4) / 2, .25, 0, T_ + 1);
    for (let i = 0; i < 6; i++) { const w = 6.4 + (5 - i) * .42, h = T_ * (i + 1) / 6; M.box(0, -1, zf + (5 - i) * .52 + .26, w, 1 + h, .52, C_STONE, 1); } floorBox(L, M, 0, zf + 1.56, 3.6, 1.56, T_ + .02, 0);      // flared stairs
    for (const s of [-1, 1]) { M.box(s * 5, -1, zf + 3.4, 1.3, 1.5, 1.3, C_STONE, 1); M.cyl(s * 5, .5, zf + 3.4, .36, .3, 2.5, 0xb9b09a, 1, 9); for (let k = 0; k < 9; k++) { const a = k * 1.05; M.ball(s * 5 + Math.cos(a) * .32, .75 + k * .26, zf + 3.4 + Math.sin(a) * .32, .19, 0xa9a08a); } M.box(s * 5, 2.9, zf + 3.62, .62, .55, .9, 0xb9b09a, 0, .8); M.box(s * 5, 3.02, zf + 4.15, .46, .3, .4, 0xa9a08a); for (const e of [-1, 1]) M.box(s * 5 + e * .18, 3.4, zf + 3.4, .1, .5, .1, 0xa9a08a, 0, .4); solidBox(L, M, s * 5, zf + 3.4, .65, .65, 0, 3); }
    const w1 = tw - 3.4, h1 = 4.5; M.at(b.x + fx * back, y + T_, b.z + fz * back, fx, fz); timberWalls(M, w1, hd, 0, h1, C_RED, C_POST, { door: 1 }); solidBox(L, M, 0, 0, w1 / 2, hd / 2, 0, 14);
    for (let i = 0; i < 8; i++) { const x = -w1 / 2 + .3 + i * (w1 - .6) / 7; if (Math.abs(x) < 3) continue; M.cyl(x, 0, hd / 2 + 1.9, .2, .19, h1, C_POST, 0, 8); }
    M.roof(w1 + 5.4, hd + 5.6, h1 + .1, 2.6, { gable: 0, lift: .3 }); const w2 = w1 - 3.2, d2 = hd - 2.4, y2 = h1 + 1.5; M.at(b.x + fx * back, y + T_ + y2, b.z + fz * back, fx, fz); timberWalls(M, w2, d2, 0, 3.4, C_RED, C_POST); const top = M.roof(w2 + 4.6, d2 + 4.8, 3.5, 4.1, { lift: .5, shisa: 1.35 });
    M.at(b.x + fx * back, y + T_, b.z + fz * back, fx, fz);      // the karahafu: a curved gable carried by four posts
    const kz = hd / 2 + .2, kd = 4.4, kw = 4.6, ky = 6.35, curve = (u) => ky + 2.15 * (.5 + .5 * Math.cos(Math.PI * Math.min(1, Math.abs(u) / .86))) + .28 * Math.pow(Math.abs(u), 5), K = 18;
    for (let i = 0; i < K; i++) { const u = i / K * 2 - 1, v = (i + 1) / K * 2 - 1, a = curve(u), c = curve(v), z0 = kz - 2.4, z1 = kz + kd; M.quad(M.v(u * kw, a + .34, z1), M.v(v * kw, c + .34, z1), M.v(v * kw, c + .34, z0), M.v(u * kw, a + .34, z0), C_TILE, 0); M.quad(M.v(u * kw, a, z1 + .05), M.v(v * kw, c, z1 + .05), M.v(v * kw, c + .36, z1 + .05), M.v(u * kw, a + .36, z1 + .05), i % 2 ? C_WHITE : C_TILE); M.quad(M.v(u * kw, a - .42, z1 - .12), M.v(v * kw, c - .42, z1 - .12), M.v(v * kw, c, z1 - .12), M.v(u * kw, a, z1 - .12), C_POST); M.quad(M.v(u * kw, a - .04, z0), M.v(v * kw, c - .04, z0), M.v(v * kw, c - .04, z1), M.v(u * kw, a - .04, z1), 0x6a2a20); if (Math.abs(u + v) / 2 < .82) M.quad(M.v(u * kw, ky - .25, z1 - .5), M.v(v * kw, ky - .25, z1 - .5), M.v(v * kw, c - .38, z1 - .5), M.v(u * kw, a - .38, z1 - .5), 0x7d1f18); if (i % 2) M.box((u + v) / 2 * kw, (a + c) / 2 + .32, (z0 + z1) / 2, .14, .1, z1 - z0, C_WHITE); }
    for (const x of [-3.3, -1.45, 1.45, 3.3]) M.cyl(x, 0, kz + kd - .75, .24, .22, ky - .3, C_POST, 0, 9); M.box(0, ky - .75, kz + kd - .75, 7.6, .55, .4, 0x2f6f62); M.box(0, ky - 1.05, kz + kd - .75, 7.6, .2, .44, C_GOLD); for (const x of [-3.3, 3.3]) solidBox(L, M, x, kz + kd - .75, .24, .24, 0, 5);
    M.ball(0, ky + .85, kz + kd - .42, .34, C_GOLD); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) M.ball(s * (.65 + i * .36), ky + .62 + Math.sin(i * 1.5) * .2 - i * .05, kz + kd - .42, .2 - i * .015, C_GOLD);      // two golden dragons and the jewel
    M.f[1] = y + T_; dragonHead(M, .0, curve(0) + .36, kz + kd - .4, 1, .9); plaque(L, M, 0, h1 - .2, hd / 2 + .3, 2.6, 1, '中山世土', {});
  },
  una(L, M, q) {      // the forecourt: red and pale stripes, a raised path to the hall
    const [xs, zs] = isle(q.p), y = heightAt(-3070, 3666) + .06, F = L.flat, b = minRect(q.p); const fx = .986, fz = -.165;      // across, towards the hall
    F.at(-3066, y - .03, 3667, .986, -.165); F.quad(F.v(-23, 0, 30), F.v(23, 0, 30), F.v(23, 0, -30), F.v(-23, 0, -30), 0xa39a86, 8); F.lid(xs, zs, y, 0x9f988b, 8); F.at(-3074, y, 3667.2, fx, fz);
    for (let i = -9; i <= 9; i++) for (let j = -16; j < 16; j++) { const o = i * 2.35, A = [[o - .58, j * 1.25], [o + .58, j * 1.25], [o + .58, j * 1.25 + 1.25], [o - .58, j * 1.25 + 1.25]]; if (!A.every((p) => { const v = F.v(p[0], 0, p[1]); return pip2(q.p, v[0] + F.ox, v[2] + F.oz); })) continue; F.quad(...A.map((p) => F.v(p[0], .03, p[1])), i === 0 ? 0xb9b09c : 0x8f4436, 8); }
  },
  court(L, M, q) { const [xs, zs] = isle(q.p); for (let i = 0; i < 1; i++) { L.drape.push({ p: q.p, col: 0xa59d8a }); } },
  gatehall(L, M, q, G) {      // a long hall with doorways through its middle
    const b = minRect(q.p), y = Math.max(heightAt(b.x, b.z), heightAt(b.x + b.uz * b.hw, b.z - b.ux * b.hw), heightAt(b.x - b.uz * b.hw, b.z + b.ux * b.hw)), [fx, fz] = [-b.uz, b.ux], sg = fx < 0 ? 1 : -1, W = b.hl * 2 - 1.6, D = b.hw * 2 - 2.6, H = (q.h || 9) * .5, gw = q.gate === 3 ? 5.4 : 2.6, half = (W - gw * 2) / 2;
    M.at(b.x, y, b.z, fx * sg, fz * sg); M.box(0, -4, 0, W + 1, 4.12, D + 1.4, C_STONE, 1); floorBox(L, M, 0, 0, W / 2 + .5, D / 2 + .7, .12);
    for (const s of [-1, 1]) { M.at(b.x + b.ux * 0, y + .12, b.z, fx * sg, fz * sg); const cx = s * (gw + half / 2), v = M.v(cx, 0, 0); M.at(v[0] + M.ox, y + .12, v[2] + M.oz, fx * sg, fz * sg); timberWalls(M, half, D, 0, H, C_RED, C_POST); solidBox(L, M, 0, 0, half / 2, D / 2, 0, H + 3); }
    M.at(b.x, y + .12, b.z, fx * sg, fz * sg); if (q.gate === 3) for (const x of [-1.9, 1.9]) { M.box(x, 0, 0, .7, H, D, C_RED, 3); solidBox(L, M, x, 0, .35, D / 2, 0, H); } M.box(0, H - .7, D / 2, gw * 2, .7, .3, C_POST); M.box(0, H - .7, -D / 2, gw * 2, .7, .3, C_POST);
    const t = M.roof(W + 3, D + 3.6, H + .1, (q.h || 9) * .34, { lift: .35, shisa: q.gate === 3 ? .8 : .6 }); if (q.gate === 3) { M.roof(gw * 2 + 5, D + 4.4, H + 1.1, (q.h || 9) * .36, { lift: .4, shisa: .9 }); plaque(L, M, 0, H + .55, D / 2 + 1.7, 2.6, .95, '奉神門'); } else plaque(L, M, 0, H - .35, D / 2 + .22, 2, .75, '廣福門');
  },
  shurei(L, M, q) {      // Shureimon: four red posts, two roofs, the words on the board
    const b = minRect(q.p), y = heightAt(b.x, b.z); let fx = -b.uz, fz = b.ux; if (fx > 0) { fx = -fx; fz = -fz; } M.at(b.x, y, b.z, fx, fz); const W = 7.94;
    for (const x of [-W / 2, -W / 6 * 1.05, W / 6 * 1.05, W / 2]) { for (const z of [-1.15, 1.15]) M.box(x, -1, z, .5, 1.25, .9, C_STONE, 1); M.cyl(x, .1, 0, .24, .22, 4.6, C_POST, 0, 10); for (const z of [-1.05, 1.05]) { M.at(b.x, y, b.z, fx, fz); M.cyl(x, .1, z, .15, .14, 3, C_POST, 0, 8); } solidBox(L, M, x, 0, .28, 1.1, 0, 4); }
    M.box(0, 3.2, 0, W + .5, .34, .3, C_POST); M.box(0, 4.3, 0, W + .9, .4, .4, C_POST); M.box(0, 3.54, 0, W, .76, .12, C_RED, 3); M.box(0, 4.7, 0, W + .4, .25, 1, 0x2f6f62);
    M.roof(W + 3.4, 4.2, 5, 1.05, { gable: 0, lift: .3 }); M.box(0, 5.5, 0, W * .74, 1.1, 1.2, C_RED, 3); for (const x of [-2.9, -1, 1, 2.9]) M.box(x, 5.5, 0, .22, 1.1, 1.36, C_POST); M.roof(W + 1.2, 4, 6.55, 1.5, { lift: .4, shisa: .5 }); plaque(L, M, 0, 5.95, .9, 2.5, .82, '守禮之邦', { bg: '#1d2a52', ink: '#f4dc92' });
  },
  arch(L, M, q, G) {      // an arched gateway through the wall with a timber turret on it
    const b = minRect(q.p), [dx, dz, hw, hd] = openSide(b, G.w), y = heightAt(b.x, b.z), W = Math.max(hw * 2, 6.6), D = Math.max(3.4, hd * 1.7), H = 4.3, g = 1.5; M.at(b.x, y, b.z, -dx, -dz); const pw = W / 2 - g + .6;
    for (const s of [-1, 1]) { M.box(s * (g + pw / 2), -3, 0, pw, 3 + H, D, C_STONE, 1); solidBox(L, M, s * (g + pw / 2), 0, pw / 2, D / 2, 0, 9); }
    const K = 10, ar = (u) => 2.1 + 1.35 * Math.sqrt(Math.max(0, 1 - u * u)); for (let i = 0; i < K; i++) { const u = i / K * 2 - 1, v = (i + 1) / K * 2 - 1; for (const s of [1, -1]) M.quad(M.v(u * g, ar(u), s * D / 2), M.v(v * g, ar(v), s * D / 2), M.v(v * g, H, s * D / 2), M.v(u * g, H, s * D / 2), C_STONE, 1); M.quad(M.v(u * g, ar(u), -D / 2), M.v(v * g, ar(v), -D / 2), M.v(v * g, ar(v), D / 2), M.v(u * g, ar(u), D / 2), 0xa89f88, 0); } M.quad(M.v(-g, H, D / 2), M.v(g, H, D / 2), M.v(g, H, -D / 2), M.v(-g, H, -D / 2), C_STONE, 1);
    M.f[1] = y + H; const top = Math.max(1.9, (q.h || 8) - H - 2); timberWalls(M, W - .8, D - .6, 0, 1.9, C_WOOD, 0x6d4a32, { win: 1 }); M.roof(W + 1.8, D + 2.2, 2, 1.7, { lift: .25, shisa: .5, gcol: C_WOOD }); plaque(L, M, 0, .95, D / 2 - .1, 1.7, .64, q.n);
    for (const s of [-1, 1]) { M.f[1] = y; const x = s * (g + 1.5), z = D / 2 + 1.4; M.box(x, -1, z, .9, 1.6, .9, C_STONE, 1); M.box(x, .6, z - .1, .5, .7, .75, 0xb5ac96, 0, .75); M.box(x, 1.2, z + .2, .52, .5, .5, 0xb5ac96, 0, .85); solidBox(L, M, x, z, .45, .45, 0, 1.8); }
  },
  tower(L, M, q, G) {      // a red turret gate standing on two stone shoulders
    const b = minRect(q.p), [dx, dz, hw, hd] = openSide(b, G.w), y = heightAt(b.x, b.z), W = Math.max(hw * 2, 5.6), D = Math.max(3, hd * 1.6), H = 3.3, g = 1.45; M.at(b.x, y, b.z, -dx, -dz); const pw = W / 2 - g + .8;
    for (const s of [-1, 1]) { M.box(s * (g + pw / 2), -3, 0, pw, 3 + H, D, C_STONE, 1); solidBox(L, M, s * (g + pw / 2), 0, pw / 2, D / 2, 0, 8); } M.box(0, H - .3, 0, W + 1.4, .4, D + .3, C_POST); M.f[1] = y + H + .1; timberWalls(M, W - .2, D - .5, 0, 2, C_RED, C_POST); M.roof(W + 2.4, D + 2.4, 2.1, 1.8, { lift: .3, shisa: .5 }); plaque(L, M, 0, 1, D / 2 - .05, 1.7, .64, q.n);
  },
  stonegate(L, M, q) { const b = minRect(q.p), y = heightAt(b.x, b.z), fx = -b.uz, fz = b.ux, h = 3; M.at(b.x, y, b.z, fx, fz); const W = Math.max(4, b.hl * 2), D = Math.max(1.6, b.hw * 2); M.box(0, -2, 0, W, 2 + h, D, C_STONE, 1); M.box(0, h, 0, W + .9, .3, D + .8, C_STONE, 1); M.box(0, h + .3, 0, W * .8, .5, D * .7, C_STONE, 1, .7); for (const s of [-1, 1]) M.box(0, 0, s * (D / 2 + .02), 1.5, 2.1, .08, 0x5a3b2a, 3); solidBox(L, M, 0, 0, W / 2, D / 2, 0, h + 1); },
  hall(L, M, q) {
    const b = minRect(q.p), y = heightAt(b.x, b.z), H = (q.h || 7), [xs, zs] = isle(q.p), fill = Math.abs(arOf(xs, zs)) / (4 * b.hl * b.hw), W = b.hl * 2 - 1.2, D = Math.max(4, b.hw * 2 * (fill < .75 ? fill : 1) - 1.2), wh = H * .5, wood = q.wood || q.s === 'hall'; M.at(b.x, y, b.z, -b.uz, b.ux); M.box(0, -3, 0, W + .8, 3.4, D + .8, C_STONE, 1); M.f[1] = y + .4; timberWalls(M, W, D, 0, wh, wood ? C_WOOD : C_RED, wood ? 0x6d4a32 : C_POST, { door: 1 }); M.roof(W + 2.8, D + 2.8, wh + .1, H * .42, { lift: .2, gcol: wood ? C_WOOD : C_RED, trim: 0x4d3425, soffit: 0x5f4430, shisa: 0 }); solidBox(L, M, 0, 0, W / 2, D / 2, 0, H);
  },
  shrine(L, M, q) { const b = minRect(q.p), y = heightAt(b.x, b.z), H = q.h || 8, W = Math.min(b.hl * 2, 20) - 2, D = Math.min(b.hw * 2, 17) - 2, wh = H * .48; let fx = -b.uz, fz = b.ux; if (fz < 0) { fx = -fx; fz = -fz; } M.at(b.x, y, b.z, fx, fz); M.box(0, -3, 0, W + 1.2, 3.7, D + 1.2, 0xd8d4c8, 1); M.f[1] = y + .7; timberWalls(M, W, D, 0, wh, C_WHITE, 0xc4392b, { door: 1 }); M.roof(W + 3.6, D + 3.8, wh + .1, H * .5, { lift: .55, gcol: 0xc4392b, trim: 0xc4392b, soffit: 0xc4392b, shisa: .7 }); solidBox(L, M, 0, 0, W / 2 + .4, D / 2 + .4, 0, H); },
  wgate(L, M, q) { const b = minRect(q.p), y = heightAt(b.x, b.z); M.at(b.x, y, b.z, -b.uz, b.ux); const W = b.hl * 2, D = Math.max(3, b.hw * 1.4); for (const s of [-1, 1]) { M.box(s * W * .32, -1, 0, W * .3, 4, D * .5, C_WOOD, 3); solidBox(L, M, s * W * .32, 0, W * .15, D * .25, 0, 3); } M.box(0, 2.7, 0, W, .4, .5, 0x6d4a32); M.roof(W + 1.8, D + 2.4, 3.2, 2, { gcol: C_WOOD, trim: 0x4d3425, soffit: 0x5f4430 }); },
  pavilion(L, M, q) { const b = minRect(q.p), y = heightAt(b.x, b.z), H = q.h || 6, W = b.hl * 2 - 1, D = b.hw * 2 - 1; M.at(b.x, y, b.z, -b.uz, b.ux); M.box(0, -2, 0, W + .8, 2.25, D + .8, C_STONE, 1); for (const s of [-1, 1]) for (const t of [-1, 1]) { M.cyl(s * W / 2, .2, t * D / 2, .17, .16, H * .5, C_POST, 0, 8); solidBox(L, M, s * W / 2, t * D / 2, .2, .2, 0, 3); } M.roof(W + 2, D + 2, H * .5 + .2, H * .34, { gable: 0 }); if (H > 6) { M.cyl(0, 1.3, 0, .5, .42, 1.2, 0x4f6f62, 0, 12); M.box(0, 2.5, 0, .2, 1.2, .2, C_DARK); } },
  hut(L, M, q) { const b = minRect(q.p), y = heightAt(b.x, b.z), H = q.h || 4, W = b.hl * 2, D = b.hw * 2; M.at(b.x, y, b.z, -b.uz, b.ux); M.box(0, -3, 0, W, 3 + H * .62, D, 0xe6dfcf, 8); for (const s of [-1, 1]) M.box(0, .9, s * D / 2, W * .7, 1.1, .08, 0x3a4a52); M.roof(W + 1.2, D + 1.2, H * .62, H * .42, { gable: 0, lift: .1, trim: 0x7a5a42, soffit: 0x7a5a42 }); solidBox(L, M, 0, 0, W / 2, D / 2, 0, H); },
  site(L, M, q) {      // halls still to be rebuilt after the 2019 fire: their footings, fenced off
    const [xs, zs] = isle(q.p), n = xs.length; let y = -1e9; for (let i = 0; i < n; i++) y = Math.max(y, heightAt(xs[i], zs[i])); M.prism(xs, zs, y - 3, y + .4, C_STONE, 1, 0xb7ab92, 8);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], l = Math.hypot(dx, dz); if (l < 1) continue; M.at((xs[i] + xs[j]) / 2, y, (zs[i] + zs[j]) / 2, -dz, dx); M.box(0, .4, 0, l, 1.9, .07, 0xf4f1ea, 5); M.box(0, 2.05, 0, l, .3, .09, 0xc8452f); solidBox(L, M, 0, 0, l / 2, .2, 0, 2.3); }
    const b = minRect(q.p), kx = b.hl * .4; M.at(b.x, y + .4, b.z, -b.uz, b.ux); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) M.box(s * kx, k * .36, 0, 5.2, .3, .3 + (3 - k) * .5, 0xc9a26a, 3);
  },
  torii(L, M, q, G) { const x = q.p[0], z = q.p[1], y = heightAt(x, z), s = G.b.find((e) => e.s === 'shrine'), b = minRect(s.p); M.at(x, y, z, x - b.x, z - b.z); for (const k of [-1, 1]) { M.cyl(k * 2.5, -1, 0, .3, .24, 6.4, 0xd9d5cb, 0, 10); solidBox(L, M, k * 2.5, 0, .3, .3, 0, 5); } M.box(0, 4.2, 0, 6.2, .36, .3, 0xd9d5cb); M.box(0, 5.3, 0, 7.6, .4, .5, 0xd9d5cb); M.box(0, 5.7, 0, 8.4, .22, .66, 0xc9c5bb); M.box(0, 4.56, 0, .5, .76, .2, 0xc9c5bb); },
  aquarium(L, M, q) {      // pale terraces behind tall stone frames
    const [xs, zs] = isle(q.p), n = xs.length, y = lowHigh(q.p), H = q.h, A = arOf(xs, zs); M.prism(xs, zs, y[0] - 3, y[1] + H * .62, 0xe2dccb, 8, 0xb0aa98, 8); const k = shrink(xs, zs, 16); M.prism(k[0], k[1], y[1] + H * .62, y[1] + H, 0xb9d3da, 4, 0xaaa594, 8);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], l = Math.hypot(dx, dz); if (l < 6) continue; const s = A > 0 ? 1 : -1; M.at((xs[i] + xs[j]) / 2, y[1], (zs[i] + zs[j]) / 2, dz * s, -dx * s); const m = Math.max(1, Math.round(l / 6)); M.box(0, 0, .12, l - 1, H * .42, .2, 0xffffff, 4); for (let e = 0; e <= m; e++) M.box(-l / 2 + e * l / m, y[0] - y[1] - 2, 1.2, .9, H * .62 + y[1] - y[0] + 2.8, 1.6, 0xd2c8ae, 1); M.box(0, H * .62 + .2, 1.1, l + 1, .8, 2.4, 0xeae4d4, 8); }
    polySolid(L, q.p, y[0], y[1] + H); whale(L, M, 12742, -49300); const r = minRect(q.p);
  },
  arena(L, M, q) { const [xs, zs] = isle(q.p), y = lowHigh(q.p), H = q.h, a = shrink(xs, zs, 5), b = shrink(xs, zs, -1.5), c = shrink(xs, zs, 9); M.prism(a[0], a[1], y[0] - 3, y[1] + 7, 0xffffff, 4, null); M.prism(b[0], b[1], y[1] + 7, y[1] + H * .82, 0x5b4d45, 5, 0x6a5c52, 8); M.lid(b[0], b[1], y[1] + 7, 0xd9d2c4); M.prism(c[0], c[1], y[1] + H * .82, y[1] + H, 0x7a6a5e, 5, 0x857468, 8); for (let i = 0; i < xs.length; i++) M.at(xs[i], y[1], zs[i], 0, 1).cyl(0, -3, 0, .7, .7, 10, 0xe6e0d4); polySolid(L, q.p, y[0], y[1] + H); const r = minRect(q.p); for (const s of [1, -1]) { M.at(r.x - r.uz * s * (r.hw + 2), y[1] + H * .55, r.z + r.ux * s * (r.hw + 2), -r.uz * s, r.ux * s); plaque(L, M, 0, 0, .1, 30, 4.4, 'OKINAWA ARENA', { bg: '#3a302b', ink: '#ffffff', plain: 1, sans: 1, k: 1.7 }); } },
  peacehall(L, M, q) { const b = minRect(q.p), y = heightAt(b.x, b.z), [xs, zs] = isle(q.p); M.prism(xs, zs, y - 3, y + 6, 0xf4f1ea, 8, 0xe9e5db, 8); M.at(b.x, y + 6, b.z, 0, 1); const N = 7, R = Math.min(b.hw * .72, 14); M.cyl(0, 0, 0, R, 1.1, q.h - 6, 0xfbf9f4, 0, N); for (let i = 0; i < N; i++) { const a = (i + .5) / N * 6.283; M.box(Math.cos(a) * R * .9, 0, Math.sin(a) * R * .9, 2, 4.5, 2, 0x7fb2cc); } polySolid(L, q.p, y, y + q.h); },
  museum(L, M, q) { const [xs, zs] = isle(q.p), y = lowHigh(q.p), a = shrink(xs, zs, 1.6), b = shrink(xs, zs, -1.2), c = shrink(xs, zs, 7); M.prism(a[0], a[1], y[0] - 3, y[1] + q.h * .6, 0xffffff, 4, null); const n = xs.length, A = arOf(xs, zs); for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = (o, k, yy) => [o[0][k] - M.ox, yy, o[1][k] - M.oz], y0 = y[1] + q.h * .6, y1 = y[1] + q.h; if (A < 0) M.quad(p(b, i, y0), p(b, j, y0), p(c, j, y1), p(c, i, y1), C_TILE, 2); else M.quad(p(b, j, y0), p(b, i, y0), p(c, i, y1), p(c, j, y1), C_TILE, 2); M.at(a[0][i], y[1], a[1][i], 0, 1).cyl(0, -3, 0, .4, .4, 3 + q.h * .6, 0xe9e3d3); } M.lid(b[0], b[1], y[1] + q.h * .6, 0xcfc6b0); M.lid(c[0], c[1], y[1] + q.h, 0xd8cfba, 8); polySolid(L, q.p, y[0], y[1] + q.h); },
};
const arOf = (xs, zs) => { let a = 0; for (let i = 0; i < xs.length; i++) { const j = (i + 1) % xs.length; a += xs[i] * zs[j] - xs[j] * zs[i]; } return a / 2; };
function lowHigh(p) { let a = 1e9, b = -1e9; for (let i = 0; i < p.length; i += 2) { const h = heightAt(p[i], p[i + 1]); a = Math.min(a, h); b = Math.max(b, h); } return [a, Math.min(b, a + 7)]; }
function shrink(xs, zs, d) {      // moves every edge inwards by d
  const n = xs.length, s = arOf(xs, zs) > 0 ? 1 : -1, X = [], Z = []; for (let i = 0; i < n; i++) { const h = (i + n - 1) % n, j = (i + 1) % n; let ax = xs[i] - xs[h], az = zs[i] - zs[h], bx = xs[j] - xs[i], bz = zs[j] - zs[i]; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; ax /= la; az /= la; bx /= lb; bz /= lb; let nx = -az - bz, nz = ax + bx; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const k = Math.max(.5, -az * nx + ax * nz), m = Math.sign(d) * Math.min(Math.abs(d) / k, Math.abs(d) * 1.5); X.push(xs[i] + nx * m * s); Z.push(zs[i] + nz * m * s); } return [X, Z];
}
function polySolid(L, p, y0, y1) { const n = p.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], l = Math.hypot(dx, dz); if (l < .3) continue; L.solids.push({ x: p[i] + dx / 2, z: p[i + 1] + dz / 2, ux: dx / l, uz: dz / l, hx: l / 2, hz: .5, r: 0, y0: y0 - 3, y1 }); } }
function whale(L, M, x, z) {      // a whale shark on a plinth in front of the aquarium
  const y = heightAt(x, z); M.at(x, y, z, .6, .8); M.box(0, -2, 0, 7, 2.7, 3, C_STONE, 1); solidBox(L, M, 0, 0, 3.5, 1.5, 0, 3); const N = 12, r = (t) => 1.35 * Math.pow(Math.sin(Math.min(1, t * 1.15 + .18) * Math.PI * .5), .8) * (t > .35 ? 1 - Math.pow((t - .35) / .65, 1.5) * .94 : 1), c = 0x4c6f8e;
  for (let i = 0; i < N; i++) for (let k = 0; k < 10; k++) { const p = (t, a) => M.v(-4.6 + t * 9.4, 2.6 + Math.sin(a) * r(t) * .8 + t * 1.1, Math.cos(a) * r(t) * 1.15), a0 = k / 10 * 6.283, a1 = (k + 1) / 10 * 6.283; M.quad(p(i / N, a0), p((i + 1) / N, a0), p((i + 1) / N, a1), p(i / N, a1), k > 4 ? 0xe9eef0 : c); if (i % 2 && k < 5 && k % 2 === 0 && i < 10) { const q = p((i + .5) / N, (a0 + a1) / 2); M.f && M.ball(-4.6 + (i + .5) / N * 9.4, 2.66 + Math.sin((a0 + a1) / 2) * r((i + .5) / N) * .8 + (i + .5) / N * 1.1, Math.cos((a0 + a1) / 2) * r((i + .5) / N) * 1.15, .13, 0xf2f6f7); } }
  M.box(4.9, 3.1, 0, .9, 2.6, .16, c, 0, .4); M.box(4.7, 2.2, 0, .7, 1.4, .14, c, 0, .7); M.box(1, 4, 0, .9, 1, .16, c, 0, .4); for (const s of [-1, 1]) M.box(-1.6, 2, s * 2, .9, .16, 2, c, 0, .7);
}

/* ---- limestone walls. They hold back the hill, so each stretch is as tall as the ground is higher on its upper side. */
function buildWalls(L, M, W) {
  for (const w of W) {
    const big = w[0], pts = []; for (let i = 1; i + 1 < w.length; i += 2) { const x = w[i], z = w[i + 1], k = pts.length; if (k) { const p = pts[k - 1], l = Math.hypot(x - p[0], z - p[1]), n = Math.ceil(l / 9); for (let s = 1; s < n; s++) pts.push([lerp(p[0], x, s / n), lerp(p[1], z, s / n)]); if (l < .05) continue; } pts.push([x, z]); }
    if (pts.length < 2) continue; const T_ = big ? 1.1 : .55, n = pts.length; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, p = pts[i]; let lo = 1e9, hi = -1e9; for (const d of big ? [-9, -4, 0, 4, 9] : [-2, 0, 2]) { const h = heightAt(p[0] + nx * d, p[1] + nz * d); lo = Math.min(lo, h); hi = Math.max(hi, h); } p.push(nx, nz, heightAt(p[0], p[1]), hi); }
    const top = pts.map((p, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { s += pts[j][5]; k++; } return Math.max(p[4] + (big ? 2.7 : 1.5), s / k + (big ? 1.3 : 1.2)); });
    for (let i = 0; i < n; i++) { const p = pts[i], bt = big ? .32 : .06; p.L = [p[0] + p[2] * (T_ / 2 + bt), p[1] + p[3] * (T_ / 2 + bt), p[0] + p[2] * T_ / 2, p[1] + p[3] * T_ / 2]; p.R = [p[0] - p[2] * (T_ / 2 + bt), p[1] - p[3] * (T_ / 2 + bt), p[0] - p[2] * T_ / 2, p[1] - p[3] * T_ / 2]; }
    const o = (x, y, z) => [x - M.ox, y, z - M.oz];
    for (let i = 0; i + 1 < n; i++) {
      const a = pts[i], b = pts[i + 1], ya = a[4] - 5, yb = b[4] - 5, ta = top[i], tb = top[i + 1]; M.quad(o(b.L[0], yb, b.L[1]), o(a.L[0], ya, a.L[1]), o(a.L[2], ta, a.L[3]), o(b.L[2], tb, b.L[3]), C_STONE, 1); M.quad(o(a.R[0], ya, a.R[1]), o(b.R[0], yb, b.R[1]), o(b.R[2], tb, b.R[3]), o(a.R[2], ta, a.R[3]), C_STONE, 1); M.quad(o(a.L[2], ta, a.L[3]), o(a.R[2], ta, a.R[3]), o(b.R[2], tb, b.R[3]), o(b.L[2], tb, b.L[3]), 0xd8cfb6, 1);
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; L.solids.push({ x: a[0] + dx / 2, z: a[1] + dz / 2, ux: dx / l, uz: dz / l, hx: l / 2, hz: T_ / 2 + .15, r: 0, y0: Math.min(ya, yb), y1: Math.min(ta, tb) });
    }
    for (const [e, s] of [[0, 1], [n - 1, -1]]) { const p = pts[e], q = [o(p.L[0], p[4] - 5, p.L[1]), o(p.R[0], p[4] - 5, p.R[1]), o(p.R[2], top[e], p.R[3]), o(p.L[2], top[e], p.L[3])]; if (s > 0) M.quad(q[0], q[1], q[2], q[3], C_STONE, 1); else M.quad(q[1], q[0], q[3], q[2], C_STONE, 1); }
  }
}

/* ---- airports */
function ribbon(F, pts, w, y, col, k, o0) { let u = 0; for (let i = 0; i + 3 < pts.length + 1 - 0 && i + 3 <= pts.length; i += 2) { const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3], l = Math.hypot(bx - ax, bz - az); if (l < .2) continue; F.at((ax + bx) / 2, y, (az + bz) / 2, bx - ax, bz - az); const e = l / 2 + (o0 || 0); F.quad(F.v(-w / 2, 0, e), F.v(w / 2, 0, e), F.v(w / 2, 0, -e), F.v(-w / 2, 0, -e), col, k); u += l; } }
const DIG = { 0: '1110111', 1: '0010010', 2: '1011101', 3: '1011011', 4: '0111010', 5: '1101011', 6: '1101111', 7: '1010010', 8: '1111111', 9: '1111011' };
function runwayPaint(F, r, y) {
  const w = r[0], n = r.length, ax = r[2], az = r[3], bx = r[n - 2], bz = r[n - 1], l = Math.hypot(bx - ax, bz - az), W = 0xf4f4ee, q = (x, z, a, b) => F.quad(F.v(x - a, 0, z + b), F.v(x + a, 0, z + b), F.v(x + a, 0, z - b), F.v(x - a, 0, z - b), W), names = String(r[1] || '').split('/'); F.at((ax + bx) / 2, y, (az + bz) / 2, bx - ax, bz - az);
  for (let z = -l / 2 + 110; z < l / 2 - 110; z += 50) q(0, z, .45, 15); for (const s of [-1, 1]) q(s * (w / 2 - 1), 0, .45, l / 2 - 6);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) for (const t of [-1, 1]) q(t * (3 + i * w * .11), s * (l / 2 - 24), w * .03, 15); for (const t of [-1, 1]) q(t * w * .2, s * (l / 2 - 320), 3, 22);
    // the number you read when landing: its heading in tens of degrees
    const hd = Math.round(((Math.atan2(-(bx - ax) * s, (bz - az) * s) * 180 / Math.PI + 360) % 360) / 10) || 36, tx = String(hd).padStart(2, '0'), cz = s * (l / 2 - 62); [...tx].forEach((ch, i) => { const g = DIG[ch], ox = (i ? 1 : -1) * 3.6 * s, S = (px, pz, a, b) => q(ox + px * s, cz + pz * s, a, b); if (g[0] === '1') S(0, -8, 2.2, .7); if (g[1] === '1') S(-1.8, -4, .5, 4); if (g[2] === '1') S(1.8, -4, .5, 4); if (g[3] === '1') S(0, 0, 2.2, .7); if (g[4] === '1') S(-1.8, 4, .5, 4); if (g[5] === '1') S(1.8, 4, .5, 4); if (g[6] === '1') S(0, 8, 2.2, .7); });
  }
}
const LIVERY = [[0x2f7fd0, 0xf6b83c], [0xd8453a, 0xffffff], [0x1f9e8f, 0xffe08a], [0xf08a2c, 0x2b4a8c], [0x6a57b8, 0xffffff]];
function airliner(L, M, x, y, z, fx, fz, k, i) {      // an invented airline each: body, swept wings, two engines
  const [a, b] = LIVERY[i % LIVERY.length], W = 0xf7f8f8; M.at(x, y, z, fx, fz); const N = 14, len = 34 * k, r = (t) => 1.95 * k * (t < .14 ? Math.sqrt(1 - Math.pow(1 - t / .14, 2)) : t > .68 ? 1 - Math.pow((t - .68) / .32, 1.4) * .86 : 1), cy = 3.7 * k, up = (t) => t > .68 ? (t - .68) * 4 * k : 0;
  for (let s = 0; s < N; s++) for (let q = 0; q < 12; q++) { const p = (t, e) => M.v(Math.cos(e) * r(t), cy + up(t) + Math.sin(e) * r(t), len * (.5 - t)), t0 = s / N, t1 = (s + 1) / N, e0 = q / 12 * 6.283, e1 = (q + 1) / 12 * 6.283; M.quad(p(t0, e0), p(t0, e1), p(t1, e1), p(t1, e0), s > 10 ? a : q === 0 || q === 5 ? a : W); }
  for (const s of [-1, 1]) { M.quad(M.v(s * 1.2 * k, cy - .9 * k, 4 * k), M.v(s * 16 * k, cy + .5 * k, -4.6 * k), M.v(s * 16 * k, cy + .5 * k, -6.4 * k), M.v(s * 1.2 * k, cy - .9 * k, -2.6 * k), 0xd9dee2); M.quad(M.v(s * 16 * k, cy + .5 * k, -4.6 * k), M.v(s * 16.5 * k, cy + 2.4 * k, -6.2 * k), M.v(s * 16.5 * k, cy + 2.4 * k, -7 * k), M.v(s * 16 * k, cy + .5 * k, -6.4 * k), a); M.quad(M.v(s * .5 * k, cy + 1.7 * k, -12.6 * k), M.v(s * 6 * k, cy + 2.2 * k, -15.8 * k), M.v(s * 6 * k, cy + 2.2 * k, -17 * k), M.v(s * .5 * k, cy + 1.7 * k, -15.8 * k), 0xd9dee2);
    for (let e = 0; e < 10; e++) { const g = (zz, R, an) => M.v(s * 5.4 * k + Math.cos(an) * R, cy - 1.9 * k + Math.sin(an) * R, zz), a0 = e / 10 * 6.283, a1 = (e + 1) / 10 * 6.283; M.quad(g(3.4 * k, 1.05 * k, a0), g(3.4 * k, 1.05 * k, a1), g(-.6 * k, .75 * k, a1), g(-.6 * k, .75 * k, a0), b === 0xffffff ? a : b); M.tri(g(3.2 * k, 0, 0), g(3.2 * k, 1 * k, a0), g(3.2 * k, 1 * k, a1), 0x3a4148); }
    M.box(s * 2.3 * k, 0, -1.6 * k, .7 * k, 1.1 * k, 1.1 * k, 0x2b2f33); M.box(s * 1.9 * k, 1 * k, -1.6 * k, .24 * k, 1.8 * k, .24 * k, 0x9aa3aa); }
  M.quad(M.v(0, cy + 2 * k, -11.6 * k), M.v(0, cy + 8 * k, -16.4 * k), M.v(0, cy + 8 * k, -18.2 * k), M.v(0, cy + 2.2 * k, -17 * k), a); M.box(0, cy + 4.6 * k, -15.6 * k, .1, 1.3 * k, 2 * k, b); M.box(0, 0, 12.6 * k, .5 * k, .8 * k, .8 * k, 0x2b2f33); M.box(0, .7 * k, 12.6 * k, .2 * k, 1.8 * k, .2 * k, 0x9aa3aa); M.box(0, cy + .55 * k, 15.35 * k, 1.9 * k, .5 * k, .8 * k, 0x24303a);
  solidBox(L, M, 0, 0, 1.9 * k, len / 2 - 1, 0, 6 * k); for (const s of [-1, 1]) solidBox(L, M, s * 5.4 * k, 1.4 * k, 1 * k, 2 * k, 0, 4 * k);
}
function terminalWalls(L, M, xs, zs, y, h, rx, rz) {      // glass all round, with doorways every so often on the side away from the runway
  const n = xs.length, s = arOf(xs, zs) > 0 ? 1 : -1; for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, dx = xs[j] - xs[k], dz = zs[j] - zs[k], l = Math.hypot(dx, dz); if (l < .1) continue; const nx = dz / l * s, nz = -dx / l * s, mx = (xs[k] + xs[j]) / 2, mz = (zs[k] + zs[j]) / 2, away = nx * (mx - rx) + nz * (mz - rz) > 0, H = h - 1.4; M.at(mx, y, mz, nx, nz);
    const wall = (a, b, y0, y1, solid) => { if (b - a < .05) return; M.quad(M.v(a, y0, 0), M.v(b, y0, 0), M.v(b, y1, 0), M.v(a, y1, 0), 0xffffff, 4); if (solid) solidBox(L, M, (a + b) / 2, 0, (b - a) / 2, .3, 0, h + 2); };
    if (!away || l < 9) { wall(-l / 2, l / 2, -3, H, 1); continue; } const m = Math.max(1, Math.round(l / 42)), dw = 3; let a = -l / 2; for (let i = 0; i < m; i++) { const c = -l / 2 + (i + .5) * l / m; wall(a, c - dw, -3, H, 1); wall(c - dw, c + dw, 3.6, H, 0); M.box(c, 3.4, 1.6, dw * 2 + 2, .25, 3.6, 0xf3f5f5); M.box(c - dw, 0, 0, .3, 3.6, .4, 0xe0e5e8); M.box(c + dw, 0, 0, .3, 3.6, .4, 0xe0e5e8); a = c + dw; } wall(a, l / 2, -3, H, 1);
  }
  const b = minRect(xs.flatMap((x, i) => [x, zs[i]])), p = xs.flatMap((x, i) => [x, zs[i]]); for (let u = -b.hl + 12; u < b.hl - 8; u += 24) for (let v = -b.hw + 10; v < b.hw - 6; v += 18) { const x = b.x + b.ux * u - b.uz * v, z = b.z + b.uz * u + b.ux * v; if (![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every((o) => pip2(p, x + o[0], z + o[1]))) continue; M.at(x, y, z, 0, 1); M.cyl(0, 0, 0, .55, .55, h - 1.4, 0xf0f1ee, 0, 10); solidBox(L, M, 0, 0, .5, .5, 0, h); if (Math.round(u / 24) % 2) { for (const s2 of [-1, 1]) { M.box(0, .45, s2 * 2.4, 5, .14, .7, 0x2f7fd0); M.box(0, .6, s2 * 2.75, 5, .55, .1, 0x2f7fd0); M.box(-2.2, 0, s2 * 2.4, .1, .45, .6, 0x8b949a); M.box(2.2, 0, s2 * 2.4, .1, .45, .6, 0x8b949a); solidBox(L, M, 0, s2 * 2.5, 2.5, .4, 0, 1); } } }
}
function buildAir(L, M, a) {
  const F = L.flat, y = a.y; for (const p of a.ap) { const [xs, zs] = isle(p); F.lid(xs, zs, y + .05, 0x9b9e9c, 8); } for (const r of a.tw) { ribbon(F, r.slice(1), r[0], y + .08, 0x8f9294, 7, 3); } for (const r of a.rw) { ribbon(F, r.slice(2), r[0] + 14, y + .1, 0x83888a, 7, 30); ribbon(F, r.slice(2), r[0], y + .13, 0x5c6165, 7, 0); } for (const r of a.tw) ribbon(F, r.slice(1), .5, y + .15, 0xf0c22e, 0, .1); for (const r of a.rw) runwayPaint(F, r, y + .17);
  const rc = a.rw[0], rx = (rc[2] + rc[rc.length - 2]) / 2, rz = (rc[3] + rc[rc.length - 1]) / 2; let i = 0;
  for (const t of a.t || []) {
    const [xs, zs] = isle(t.p), h = t.h, b = shrink(xs, zs, -2.4), c = shrink(xs, zs, Math.min(9, Math.sqrt(Math.abs(arOf(xs, zs))) * .12)); terminalWalls(L, M, xs, zs, y, h, rx, rz); F.lid(xs, zs, y + .1, 0xa8a59c, 8); M.prism(b[0], b[1], y + h - 1.4, y + h - .5, 0xf3f5f5, 0, 0xb4b8b8, 8); M.lid(b[0], b[1], y + h - 1.4, 0xffffff, 9); M.prism(c[0], c[1], y + h - .5, y + h + 2.2, 0xdfe6e9, 5, 0xb4b8b8, 8);
    // name boards on the longest front away from the runway
    const n = xs.length; let best = null; for (let k = 0; k < n; k++) { const j = (k + 1) % n, dx = xs[j] - xs[k], dz = zs[j] - zs[k], l = Math.hypot(dx, dz), s = arOf(xs, zs) > 0 ? 1 : -1, nx = dz / l * s, nz = -dx / l * s, mx = (xs[k] + xs[j]) / 2, mz = (zs[k] + zs[j]) / 2, away = nx * (mx - rx) + nz * (mz - rz) > 0; if (away && (!best || l > best.l)) best = { l, nx, nz, mx, mz }; }
    if (best) { M.at(best.mx + best.nx * 2.7, y + h + .6, best.mz + best.nz * 2.7, best.nx, best.nz); const w = clamp(best.l * .6, 14, 46); plaque(L, M, 0, 0, 0, w, w * .13, a.jp + '  ' + a.en, { bg: '#1f5fa8', ink: '#ffffff', plain: 1, sans: 1, k: 1.75 }); M.box(0, -w * .065 - .1, -.2, w + .4, w * .13 + .2, .3, 0xffffff); }
  }
  if (a.tower) { M.at(a.tower[0], y, a.tower[1], 0, 1); M.cyl(0, -2, 0, 4.2, 3, 60, 0xe9ecec, 5, 12); M.cyl(0, 58, 0, 3, 6.4, 3, 0xd5dadd, 0, 12); M.cyl(0, 61, 0, 6, 7, 5, 0xffffff, 4, 12); M.cyl(0, 66, 0, 7.4, 6.6, 1.2, 0xf3f5f5, 0, 12); M.cyl(0, 67, 0, .2, .1, 9, 0xd8453a); solidBox(L, M, 0, 0, 4.2, 4.2, 0, 60); }
  else if ((a.t || []).length) { const b = minRect(a.t[0].p), s = Math.sign((rx - b.x) * b.ux + (rz - b.z) * b.uz) || 1, X = b.x + b.ux * (b.hl + 16) * s, Z = b.z + b.uz * (b.hl + 16) * s; M.at(X, y, Z, 0, 1); M.box(0, -2, 0, 5, 20, 5, 0xe9ecec, 5); M.cyl(0, 18, 0, 4, 4.6, 3.4, 0xffffff, 4, 8); M.cyl(0, 21.4, 0, 5, 4.4, .8, 0xf3f5f5, 0, 8); solidBox(L, M, 0, 0, 2.5, 2.5, 0, 20); }
  const used = []; for (const j of a.jb) { const d0 = Math.hypot(j[0] - rx, j[1] - rz), d1 = Math.hypot(j[2] - rx, j[3] - rz), [ex, ez, sx, sz] = d0 < d1 ? j : [j[2], j[3], j[0], j[1]], l = Math.hypot(ex - sx, ez - sz); if (l < 4) continue; M.at((ex + sx) / 2, y, (ez + sz) / 2, ex - sx, ez - sz); M.box(0, 3.4, 0, 2.6, 2.8, l, 0xe3e8ea, 5); M.box(0, 0, l * .36, 1, 3.4, 1, 0x8b949a); solidBox(L, M, 0, l * .36, .5, .5, 0, 3.4);
    if (used.some((u) => Math.hypot(u[0] - ex, u[1] - ez) < 38) || i > 13) continue; used.push([ex, ez]); let tx = 0, tz = 0, bd = 1e9; for (const t of a.t) for (let k = 0; k < t.p.length; k += 2) { const kk = (k + 2) % t.p.length, ax = t.p[k], az = t.p[k + 1], bx = t.p[kk], bz = t.p[kk + 1], L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, u = clamp(((ex - ax) * (bx - ax) + (ez - az) * (bz - az)) / L2, 0, 1), qx = ax + (bx - ax) * u, qz = az + (bz - az) * u, d = Math.hypot(ex - qx, ez - qz); if (d < bd) { bd = d; tx = qx; tz = qz; } }
    let dx = tx - ex, dz = tz - ez; if (Math.hypot(dx, dz) < 3) { dx = sx - ex; dz = sz - ez; } const dl = Math.hypot(dx, dz) || 1, nx = dx / dl, nz = dz / dl, side = 3.4; airliner(L, M, ex - nx * 11 - nz * side, y + .1, ez - nz * 11 + nx * side, nx, nz, 1, i++); }
  if (!i && a.ap.length && (a.t || []).length) { const b = minRect(a.ap.slice().sort((p, q) => minRect(q).hl * minRect(q).hw - minRect(p).hl * minRect(p).hw)[0]), t = minRect(a.t[0].p); for (const s of [-.45, .45]) { const x = b.x + b.ux * b.hl * s, z = b.z + b.uz * b.hl * s; airliner(L, M, x, y + .1, z, t.x - b.x, t.z - b.z, b.hw > 40 ? .95 : .7, i++ + a.id.charCodeAt(0)); } }
}
function buildLight(L, M, q) { const [x, z, h] = q, y = Math.max(.2, heightAt(x, z)), r = Math.max(.9, h * .085), red = h < 12 && hash(Math.floor(x), Math.floor(z), 7) < .5 ? 0xd8322a : 0xfafafa; M.at(x, y, z, 0, 1); M.cyl(0, -3, 0, r * 1.7, r * 1.6, 3.7, 0xdcd8cc, 0, 12); M.cyl(0, .5, 0, r * 1.15, r * .8, h * .82, red, 0, 14); M.cyl(0, h * .82, 0, r * 1.2, r * 1.2, .4, 0xe6eaec, 0, 14); M.cyl(0, h * .86, 0, r * .62, r * .62, h * .09 + .5, 0xffffff, 4, 8); M.cyl(0, h * .95 + .5, 0, r * .85, .08, h * .06 + .4, red === 0xfafafa ? 0xc8d0d4 : red, 0, 10); solidBox(L, M, 0, 0, r * 1.3, r * 1.3, 0, h); }

/* ---- building them as you come near, dropping them when you leave */
function drapeTo(F, q) {      // paving that follows the ground, cut into small squares
  const [xs, zs] = isle(q.p), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), s = 2.4, o = (x, z) => [x - F.ox, heightAt(x, z) + .1, z - F.oz]; for (let x = x0; x < x1; x += s) for (let z = z0; z < z1; z += s) if (pip2(q.p, x + s / 2, z + s / 2)) F.quad(o(x, z + s), o(x + s, z + s), o(x + s, z), o(x, z), q.col, 8);
}
function buildMark(e) {
  const L = { solids: [], floors: [], extra: [], drape: [], flat: null, meshes: [] }, M = new Mk(e.x, e.z); L.flat = new Mk(e.x, e.z);
  if (e.g) { for (const q of e.g.b) { try { MARK_B[q.s](L, M, q, e.g); } catch (er) { console.warn('landmark', e.g.id, q.s, er.message); } } buildWalls(L, M, e.g.w); } else if (e.a) buildAir(L, M, e.a); else buildLight(L, M, e.l); for (const q of L.drape) drapeTo(L.flat, q);
  if (M.p.length) L.meshes.push(M.mesh()); if (L.flat.p.length) L.meshes.push(L.flat.mesh(markFlat)); L.g = new T.Group(); for (const m of [...L.meshes, ...L.extra]) L.g.add(m); L.g.position.set(e.x - OX, 0, e.z - OZ); scene.add(L.g); L.e = e; return L;
}
function dropMark(L) { scene.remove(L.g); L.g.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material !== markMat && m.material !== markFlat) { if (m.material.uniforms.uMap) m.material.uniforms.uMap.value.dispose(); m.material.dispose(); } }); }
function markLists() { MARKS.solids = []; MARKS.floors = []; for (const L of MARKS.live.values()) { for (const s of L.solids) MARKS.solids.push(s); for (const f of L.floors) MARKS.floors.push(f); } SOLID.t = -9; }
function updateMarks(px, pz) {
  if (!MARKS.d) return; markStations(); if (!MARKS.all) MARKS.all = [...MARKS.d.g.map((g) => ({ k: 'g' + g.id, x: g.c[0], z: g.c[1], r: g.r, g })), ...MARKS.d.air.map((a) => ({ k: 'a' + a.id, x: a.c[0], z: a.c[1], r: a.r, a })), ...MARKS.d.lh.map((l, i) => ({ k: 'l' + i, x: l[0], z: l[1], r: 10, l }))];
  let ch = false; for (const e of MARKS.all) { const d = Math.hypot(e.x - px, e.z - pz) - e.r, L = MARKS.live.get(e.k); if (!L && d < VIEW * 1.35) { MARKS.live.set(e.k, buildMark(e)); ch = true; } else if (L && d > VIEW * 1.35 + 400) { dropMark(L); MARKS.live.delete(e.k); ch = true; } } if (ch) markLists();
  if (!(MARKS.t-- > 0)) { MARKS.t = 20; if (MARKS.nudge > tNow) markNudge(); const near = MARKS.pins.filter((p) => p.kind !== 'rail' && (p.dist = Math.hypot(p.x - px, p.z - pz)) < 170 && !P.fly).sort((a, b) => a.dist - b.dist).slice(0, 2); for (const p of MARKS.pins) if (p.sp && !near.includes(p)) { scene.remove(p.sp); p.sp.material.map.dispose(); p.sp.material.dispose(); p.sp = null; } for (const p of near) if (!p.sp && !PLACES.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 160)) { p.sp = textSprite([p.jp, p.en], { w: 640, h: 150 }); p.y = Math.max(.3, heightAt(p.x, p.z)) + (p.kind === 'beach' ? 7 : 12); scene.add(p.sp); } }
  for (const p of MARKS.pins) if (p.sp) { const d = Math.hypot(p.x - px, p.z - pz), s = clamp(d * .1, 3, 16); p.sp.scale.set(s * p.sp.userData.aspect * .5, s * .5, 1); p.sp.position.set(p.x - OX, p.y, p.z - OZ); }
}
function markCover(x, z) { return onField(x, z) || markClears(x, z) || MARKS.d && MARKS.d.g.some((g) => g.w.length && Math.hypot(x - g.c[0], z - g.c[1]) < g.r); }      // castle hills and airfields are grass, not city paving
function markSight(x, y, z, cx, cy, cz) {      // how much of the way from the player to the camera is free of landmark walls (0 to 1)
  const l = Math.hypot(cx - x, cz - z), n = Math.min(40, Math.ceil(l / .5)); if (n < 2) return 1; const L = SOLID.list, r = .25;
  for (let i = 2; i <= n; i++) { const t = i / n, px = x + (cx - x) * t, pz = z + (cz - z) * t, py = y + (cy - y) * t; for (const o of L) { if (o.r || py > o.y1 || py < o.y0 || o.hx + o.hz < 1.2) continue; const dx = px - o.x, dz = pz - o.z; if (Math.abs(dx * o.ux + dz * o.uz) < o.hx + r && Math.abs(-dx * o.uz + dz * o.ux) < o.hz + r) return Math.max(.12, (i - 1.2) / n); } } return 1;
}
function syncMarks() { for (const L of MARKS.live.values()) L.g.position.set(L.e.x - OX, 0, L.e.z - OZ); }
function doorSpot(a) {      // in front of the terminal, on the side away from the runway
  const t = (a.t || [])[0]; if (!t) return null; const [xs, zs] = isle(t.p), r = a.rw[0], rx = (r[2] + r[r.length - 2]) / 2, rz = (r[3] + r[r.length - 1]) / 2, n = xs.length, s = arOf(xs, zs) > 0 ? 1 : -1; let best = null;
  for (let k = 0; k < n; k++) { const j = (k + 1) % n, dx = xs[j] - xs[k], dz = zs[j] - zs[k], l = Math.hypot(dx, dz), nx = dz / l * s, nz = -dx / l * s, mx = (xs[k] + xs[j]) / 2, mz = (zs[k] + zs[j]) / 2; if (nx * (mx - rx) + nz * (mz - rz) > 0 && (!best || l > best[2])) best = [mx + nx * 11, mz + nz * 11, l]; } return best;
}
function markNudge() {      // the buildings load after you land: step out of one if you came down inside it
  if (P.fly || P.rail || INSIDE || !nahaBlocked(P.x, P.z, P.y + .5)) return; for (let i = 1; i < 400; i++) { const a = i * 2.4, r = Math.sqrt(i) * 2.2, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (heightAt(x, z) > .3 && !nahaBlocked(x, z, groundAt(x, z) + .5)) { P.x = x; P.z = z; P.y = groundAt(x, z); return; } }
}
function pinSpot(p) {
  if (p.kind === 'air') { const s = doorSpot(MARKS.d.air.find((a) => a.en === p.en)); if (s) return s; }      // somewhere dry and open to stand near a place on the map
  let best = null; for (let i = 0; i < 260; i++) { const a = i * 2.4, r = (p.kind === 'beach' ? 0 : 12) + Math.sqrt(i) * (p.kind === 'air' ? 13 : 7), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = heightAt(x, z); if (h < .35 || markClears(x, z) && p.en !== 'Shureimon Gate') continue; if (p.kind === 'beach' && h > 3) { best = best || [x, z]; continue; } return [x, z]; } return best || [p.x, p.z];
}
