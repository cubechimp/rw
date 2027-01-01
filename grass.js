/* Grass you walk through: tufts and flowers on a grid that follows you. Every spot always grows the same tuft, and they rise out of the ground at the edge, so nothing pops. */
const GRASS = { N: MOBILE ? 40 : 76, C: MOBILE ? .85 : .72, cx: null, cz: null, ptr: 0, ox: null, oz: null, last: [1e9, 1e9] };
GRASS.R = GRASS.N * GRASS.C / 2 - 1;
const grassMat = new T.ShaderMaterial({
  uniforms: Object.assign({ uR: { value: GRASS.R } }, U), side: T.DoubleSide,
  vertexShader: `uniform float uR,uTime;uniform vec3 uRing;uniform sampler2D uWT;attribute vec3 aCol;varying vec3 vCol,vW;
    void main(){vec3 o=instanceMatrix[3].xyz;float d=distance(o.xz,uRing.xy),k=1.-smoothstep(uR*.62,uR,d);vec4 w=instanceMatrix*vec4(position,1.);w.xyz=o+(w.xyz-o)*vec3(1.,k,1.);
      float h=position.y*k,g=texture2DLodEXT_(o.xz*.018+uTime*vec2(.035,.02));w.xz+=vec2(.8,.45)*h*h*(g*1.1-.25+.12*sin(uTime*3.+o.x*1.7+o.z));
      vec2 a=o.xz-uRing.xy;float p=1.-smoothstep(.2,1.1,d);w.xz+=normalize(a+1e-3)*p*h*.8;w.y-=p*h*.45;
      vCol=aCol*instanceColor*(.9+.22*g*position.y);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`.replace('texture2DLodEXT_(', 'gust(').replace('void main(){', 'float gust(vec2 p){return texture2D(uWT,p).b;}\n    void main(){'),
  fragmentShader: `varying vec3 vCol,vW;${GL_COMMON}void main(){gl_FragColor=vec4(fogged(vCol*(mix(uAmbGnd,uAmbSky,.95)+uSunCol*max(uSunDir.y,0.)),vW),1.);}`,
});
(function () {
  const p = [], c = [], n = [], gl = [], tri = (a, b, d, ca, cb, cd) => { p.push(...a, ...b, ...d); c.push(...ca, ...cb, ...cd); for (let i = 0; i < 3; i++) { n.push(0, 1, 0); gl.push(0); } }, B = MOBILE ? 6 : 9;
  for (let k = 0; k < B; k++) {      // one tuft: tapered blades leaning outwards, dark at the root
    const a = k * 2.4, r = .05 + (k * 7 % 5) * .045, h = .30 + (k * 5 % 4) * .075, l = .10 + (k % 3) * .06, dx = Math.cos(a), dz = Math.sin(a), sx = -dz * .032, sz = dx * .032, x = dx * r, z = dz * r, R = [.66, .80, .60], M = [.95, 1, .85], Tt = [1.28, 1.20, .95], mx = x + dx * l * .35, mz = z + dz * l * .35, my = h * .55;
    tri([x - sx, -.03, z - sz], [x + sx, -.03, z + sz], [mx + sx * .8, my, mz + sz * .8], R, R, M); tri([x - sx, -.03, z - sz], [mx + sx * .8, my, mz + sz * .8], [mx - sx * .8, my, mz - sz * .8], R, M, M); tri([mx - sx * .8, my, mz - sz * .8], [mx + sx * .8, my, mz + sz * .8], [x + dx * l, h, z + dz * l], M, M, Tt);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('aGlow', new T.Float32BufferAttribute(gl, 1));
  makeInst('grass', g, GRASS.N * GRASS.N, grassMat); makeInst('bloom', merge([part(gCyl(.012, .016, .34, 4), 0x5aa045, { p: [0, .16, 0] }), ...[0, 1, 2, 3, 4].map((k) => part(gSph(.052, 5, 4), 0xffffff, { p: [Math.cos(k * 1.257) * .055, .345, Math.sin(k * 1.257) * .055], s: [1, .45, 1] })), part(gSph(.032, 5, 4), 0xffc93c, { p: [0, .365, 0] })]), 260, grassMat);
  const m = INST.grass.mesh; m.count = GRASS.N * GRASS.N; m.instanceMatrix.array.fill(0); GRASS.key = new Int32Array(m.count * 2).fill(-2e9); GRASS.fl = new Map();
})();
const FLOWER_COL = [[1, .45, .58], [1, 1, 1], [1, .85, .3], [.78, .62, 1]];
function scrubAt(x, z) {      // the same weedy patches the ground shader paints on bare lots
  const d = RW_TEX.ground.image.data, u = Math.floor(((((z - OZ) * .021 + .3) % 1) + 1) % 1 * 256) & 255, v = Math.floor(((((x - OX) * .021 + .3) % 1) + 1) % 1 * 256) & 255; return smooth(.64, .78, d[(v * 256 + u) * 4 + 3] / 255) * .8;
}
function grassAt(x, z) {      // how lush the ground is here: 0 none, 1 lawn, .6 woodland floor or scrub
  const S = NAHA.size, tx = Math.floor(x / S), tz = Math.floor(z / S), k = tx + '_' + tz, a = NAHA.tiles.get('naha:' + k), b = NAHA.tiles.get('pref:' + k), t = b && b.state === 3 ? b : null, lx = x - tx * S, lz = z - tz * S;
  if (townPaved(x, z) || pavedAt(x, z) || WET.has(pkey(x, z))) return 0; const cx = Math.floor(x / CS), cz = Math.floor(z / CS), ch = nearChunks.get(cx + ',' + cz); if (!ch || !ch.mix || onField(x, z)) return 0; const NS = ch.n;
  const i = Math.min(NS - 1, Math.floor((x - cx * CS) / CS * NS + .5)), j = Math.min(NS - 1, Math.floor((z - cz * CS) / CS * NS + .5)), m = ch.mix[(j * (NS + 1) + i) * 3]; if (m < .02 && ch.mix[(j * (NS + 1) + i) * 3 + 1] > .5) return 0;
  { const L = landAt(x, z); if (L) { if ((t && t.roads || a && a.roads) && onRoad(t || a, lx, lz, 1.2)) return 0; if (L[3] > .5) return Math.min(L[0], L[1]) > .75 || L[2] > .5 ? 0 : L[0] > .85 ? 1 : L[0] > .5 ? .6 : 0; const c = t && t.trees ? (() => { const u = clamp(Math.floor(lx / 8), 0, 95), w = clamp(Math.floor(lz / 8), 0, 95), q = w * 96 + u; return t.trees[q >> 2] >> (q & 3) * 2 & 3; })() : 0; return c === 1 ? .95 : c === 2 ? .6 : c === 3 ? .12 : .4; } }
  let v = m; if ((b && b.state !== 3) || (a && a.state !== 3)) return 0;
  if (t) {
    if (t.trees) { const u = clamp(Math.floor(lx / 8), 0, 95), w = clamp(Math.floor(lz / 8), 0, 95), q = w * 96 + u, y = t.trees[q >> 2] >> (q & 3) * 2 & 3; v = y === 1 ? 1 : y === 2 ? .6 : y === 3 ? 0 : scrubAt(x, z); }
    if (v && t.roads && onRoad(t, lx, lz, 2.4)) return 0;
  }
  return v;
}
function updateGrass() {
  const G = GRASS, N = G.N, C = G.C, I = INST.grass, M = I.mesh.instanceMatrix, K = I.mesh.instanceColor; if (INSIDE || P.fly && P.y - P.gh > 60) { I.mesh.visible = INST.bloom.mesh.visible = false; return; } I.mesh.visible = INST.bloom.mesh.visible = true;
  if (G.ox !== OX || G.oz !== OZ) { G.ox = OX; G.oz = OZ; G.key.fill(-2e9); G.fl.clear(); }
  const pcx = Math.floor(P.x / C), pcz = Math.floor(P.z / C), h2 = N >> 1; let left = 420, n = N * N, dirty = false, stale = 40;      // new cells first, then look again at a few old ones: the map may have loaded since
  const t0 = performance.now(), moved = G.cx !== pcx || G.cz !== pcz || G.more; G.cx = pcx; G.cz = pcz; G.more = false;
  const plant = (s, ci, cj) => {
    const r = hash(ci, cj, 301), x = (ci + .1 + hash(ci, cj, 302) * .8) * C, z = (cj + .1 + hash(ci, cj, 303) * .8) * C; let v = grassAt(x, z), y = 0; if (v && r > v * .95) v = 0; if (v) { y = groundAt(x, z); if (y < .7 || nahaBlocked(x, z, y + .5)) v = 0; }
    dirty = true; G.key[s * 2] = ci; G.key[s * 2 + 1] = cj; G.fl.delete(s); if (!v) { M.array.fill(0, s * 16, s * 16 + 16); return; }
    const q = hash(ci, cj, 304), patch = vnoise(x / 9, z / 9), sc = (.62 + q * .55) * (.75 + patch * .6); _e.set(0, q * 6.28, 0); _q.setFromEuler(_e); _m.compose(_p.set(x - OX, y, z - OZ), _q, _s.set(sc * 1.25, sc, sc * 1.25)); _m.toArray(M.array, s * 16);
    const d = v < .9 ? .90 : 1, f = patch * .22 - .06; K.array[s * 3] = (.40 + f + q * .07) * d; K.array[s * 3 + 1] = (.69 + f * .7 + q * .05) * d; K.array[s * 3 + 2] = (.27 + q * .04) * d;
    if (v > .9 && patch > .5 && hash(ci, cj, 305) > .93) G.fl.set(s, [x, y, z, .8 + q * .5, Math.floor(vnoise(x / 23, z / 23) * 3.99)]);
  };
  if (moved) for (let j = 0; j < N && left > 0; j++) for (let i = 0; i < N; i++) { const ci = pcx - h2 + ((i - pcx + h2) % N + N) % N, cj = pcz - h2 + ((j - pcz + h2) % N + N) % N, s = j * N + i; if (G.key[s * 2] === ci && G.key[s * 2 + 1] === cj) continue; plant(s, ci, cj); if (--left <= 0 || (left & 31) === 0 && performance.now() - t0 > 4) { left = 0; G.more = true; break; } }
  else while (stale-- > 0) { const s = G.ptr = (G.ptr + 1) % n; if (G.key[s * 2] > -2e9) plant(s, G.key[s * 2], G.key[s * 2 + 1]); }
  if (!dirty) return; M.needsUpdate = K.needsUpdate = true;
  const F = INST.bloom; let k = 0; for (const f of G.fl.values()) { if (k >= F.cap) break; _m.compose(_p.set(f[0] - OX, f[1], f[2] - OZ), _q.identity(), _s.set(f[3], f[3], f[3])); _m.toArray(F.mesh.instanceMatrix.array, k * 16); F.mesh.instanceColor.array.set(FLOWER_COL[f[4]], k * 3); k++; } F.mesh.count = k; F.mesh.instanceMatrix.needsUpdate = F.mesh.instanceColor.needsUpdate = true;
}
