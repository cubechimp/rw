/* The islanders: our own characters, about three and a half heads tall, built from softly squared shapes, with large painted eyes and plain colour-blocked clothes.
   Everything is modelled in code. Arms and legs are solved from where the hands and feet are, so every pose, ride and emote bends them by itself. */
const LOOKS = [
  { skin: 0xf0b98d, hair: 0x4a2c22, eye: '#6b3f22', style: 0 }, { skin: 0xf8cfae, hair: 0x23212e, eye: '#2f5f8a', style: 1 },
  { skin: 0xd89a68, hair: 0x7a4a2a, eye: '#3f7a4a', style: 2 }, { skin: 0x9c6644, hair: 0x2a1c1a, eye: '#5a3520', style: 3 },
  { skin: 0xf6c9a4, hair: 0x6b3a2e, eye: '#6a4a3a', style: 4 }, { skin: 0xc98656, hair: 0xc9c3bd, eye: '#2f6f78', style: 5 },
];
/* glow doubles as a marker on these models: -1 is shirt cloth (a passer-by's is tinted), -2 is hair, -3 and -4 are the legs of a passer-by */
function charMaterial(inst) {
  return new T.ShaderMaterial({
    uniforms: U, side: T.DoubleSide,
    vertexShader: `attribute vec3 aCol;attribute float aGlow;varying vec3 vCol,vN,vW,vO;varying float vGlow;
      void main(){vec3 q=position,n=normal;vO=position;vGlow=aGlow;vCol=aCol;
        #ifdef USE_INSTANCING
          vec3 o=instanceMatrix[3].xyz;float a=sin((o.x+o.z)*2.6)*.55;      // the legs swing with the ground covered, so they rest when the walker rests
          if(aGlow<-2.5){a*=aGlow<-3.5?1.:-1.;float c=cos(a),s=sin(a);q.y-=.6;q.yz=mat2(c,s,-s,c)*q.yz;q.y+=.6;}
          #ifdef USE_INSTANCING_COLOR
            if(aGlow<-.5&&aGlow>-1.5)vCol*=instanceColor;
          #endif
          vec4 w=modelMatrix*instanceMatrix*vec4(q,1.);n=mat3(instanceMatrix)*n;
        #else
          vec4 w=modelMatrix*vec4(q,1.);
        #endif
        vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vCol,vN,vW,vO;varying float vGlow;${GL_COMMON}
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 V=normalize(cameraPosition-vW),c=vCol;
        float d=dot(n,uSunDir),l=smoothstep(-.30,.42,d),nv=max(dot(n,V),0.),hemi=n.y*.5+.5;
        vec3 light=mix(uAmbGnd,uAmbSky,hemi*.6+.4)*1.08+vec3(.075,.05,.02)*(1.-uNight*.7)+uSunCol*(l*.74+.14);
        vec3 lit=c*light;lit=mix(lit*mix(vec3(1.),c*.4+.72,.5),lit,l);      // warm, soft shadow side
        lit+=pow(1.-nv,3.5)*(.06+.13*l)*uAmbSky;
        if(vGlow<-1.5&&vGlow>-2.5){float b=dot(n,normalize(V+vec3(0.,1.3,0.)));lit+=(c*.6+.10)*smoothstep(.90,.965,b)*.22;}      // a soft band of shine on the hair
        lit+=vCol*max(vGlow,0.)*(.5+uNight*1.3);
        gl_FragColor=vec4(fogged(lit,vW),1.);}`,
  });
}
const charMat = charMaterial(false), walkerMat = charMaterial(true);

/* ---------- shapes ---------- */
const HR = .272;
const sqr = (x, y, p) => Math.pow(Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p), -1 / p);      // pushes a circle out towards a square
function skull(x, y, z, k) {      // a point on the head in direction (x, y, z): flat cheeks and a flat face, square jaw, small chin
  const p = 2.9, q = Math.pow(Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p) + Math.pow(Math.abs(z), p), -1 / p) * HR * (k || 1); x *= q; y *= q; z *= q;
  const h = HR, j = clamp((-y - h * .28) / (h * .72), 0, 1), w = 1 - .40 * Math.pow(j, 1.5), front = z < 0 ? 1 : 0;
  return [x * w * .97, y * (y < 0 ? 1.0 : .97), z * (front ? .93 - .05 * j : 1 - .30 * j)];
}
function gridGeo(nu, nv, fn, wrap) {      // a smooth surface from fn(u, v) with u, v in 0..1
  const pos = [], uv = [], ix = [], w = wrap ? nu : nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) { const p = fn(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = j * w + (i + 1) % w, c = a + w, d = b + w; ix.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const headGeo = (nu, nv, k) => gridGeo(nu, nv, (u, v) => { const a = u * Math.PI * 2, b = (v - .5) * Math.PI * .9999; return skull(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b), k); }, true);
const faceGeo = gridGeo(14, 10, (u, v) => { const a = (u - .5) * 1.72, b = -.80 + v * 1.34, c = Math.cos(b); return skull(Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c, 1.014); });
function hairCap(k, line, wave, nu, nv) {      // a shell of hair; line(a) is how far down it reaches, a being 0 at the face and pi at the back
  return gridGeo(nu, nv, (u, v) => { const a = u * Math.PI * 2, s = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), l = line(s) + (v < .01 ? wave * Math.cos(a * 11) : 0), b = l + (Math.PI / 2 - .001 - l) * v, c = Math.cos(b), r = k * (v < .01 ? .93 : 1 + .022 * Math.cos(a * 11) * (1 - v)); return skull(Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c, r); }, true);
}
function lock(p0, p1, p2, r, flat) {      // one tapered lock of hair along a curve
  const q = (t, i) => (1 - t) * (1 - t) * p0[i] + 2 * t * (1 - t) * p1[i] + t * t * p2[i], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  return gridGeo(6, 6, (u, v) => { const t = v, e = .02; A.set(q(t + e, 0) - q(t - e, 0), q(t + e, 1) - q(t - e, 1), q(t + e, 2) - q(t - e, 2)).normalize(); C.set(q(t, 0), 0, q(t, 2)).normalize(); B.crossVectors(A, C).normalize(); C.crossVectors(B, A); const w = r * Math.pow(Math.max(0, 1 - t), .75) * (.75 + .9 * t), an = u * Math.PI * 2, cx = Math.cos(an) * w, cy = Math.sin(an) * w * (flat || .55); return [q(t, 0) + B.x * cx + C.x * cy, q(t, 1) + B.y * cx + C.y * cy, q(t, 2) + B.z * cx + C.z * cy]; }, true);
}
const ramp = (x, a, b, p, q) => lerp(p, q, smooth(a, b, x));
function hairParts(style, col, low) {      // sizes are in head radii
  const H_ = { glow: -2 }, h = HR, ps = [], add = (g, o) => ps.push(part(g, col, Object.assign({}, H_, o))), nu = low ? 20 : 40, nv = low ? 5 : 8, V = (a) => a.map((q) => q * h), L_ = (a, b, c, r, f) => add(lock(V(a), V(b), V(c), r * h, f));
  const bangs = (list) => { for (const [x, tx, ty, r] of list) L_([x * .7, .80, -.40], [x * 1.05, .96, -1.10], [tx, ty, -1.03], r, .42); }, side = (y, r) => { for (const s of [-1, 1]) L_([s * .86, .62, -.50], [s * 1.10, .30, -.62], [s * 1.0, y, -.60], r, .5); };
  if (style === 0) {      // short and swept to one side
    add(hairCap(1.12, (a) => a < 1.2 ? ramp(a, .5, 1.2, .72, .10) : ramp(a, 1.2, 2, .10, -.62), .05, nu, nv)); bangs([[-.70, -.86, .34, .30], [-.30, -.50, .42, .32], [.12, -.02, .50, .32], [.55, .52, .46, .32], [.80, .92, .30, .24]]); side(-.18, .20);
    for (const [x, z, tx, ty, tz] of [[-.35, -.1, -.10, 1.62, .10], [.30, .1, .72, 1.46, .22], [0, .55, .20, 1.36, 1.02], [-.5, .45, -.72, 1.22, .92]]) L_([x, .92, z], [x * 1.2, 1.30, z * 1.1], [tx, ty, tz], .36, .6);
  } else if (style === 1) {      // a bob with a straight fringe
    add(hairCap(1.13, (a) => a < 1.05 ? ramp(a, .70, 1.05, .42, -.66) : -.80, .02, nu, nv)); for (let k = -2; k <= 2; k++) L_([k * .34, .80, -.45], [k * .40, 1.0, -1.10], [k * .38, .34, -1.06], .33, .36);
  } else if (style === 2) {      // tied back
    add(hairCap(1.08, (a) => a < 1.3 ? ramp(a, .4, 1.3, .70, .05) : ramp(a, 1.3, 2.2, .05, -.52), .02, nu, nv)); bangs([[-.55, -.92, .22, .34], [.02, -.40, .48, .30], [.45, .74, .40, .36]]); side(-.42, .19);
    L_([0, .55, .90], [.05, .75, 1.90], [.08, -1.05, 1.42], .44, .62); ps.push(part(rb(.075, .075, .05, 3), 0x3a4a6b, { p: [0, .60 * h, 1.12 * h] }));
  } else if (style === 3) {      // tight curls, cut square
    add(hairCap(1.17, (a) => a < 1.3 ? ramp(a, .55, 1.3, .60, .0) : ramp(a, 1.3, 2.1, .0, -.5), .0, nu, nv));
    const N = low ? 14 : 40; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 1.4, a = i * 2.39996, c = Math.sqrt(Math.max(0, 1 - y * y)), z = -Math.cos(a) * c; if (z < -.15 && y < .55) continue; add(gSph(.058, low ? 5 : 7, low ? 4 : 6), { p: skull(Math.sin(a) * c, y, z, 1.18) }); }
  } else if (style === 4) {      // half up, one bun
    add(hairCap(1.09, (a) => a < 1.2 ? ramp(a, .4, 1.2, .70, -.10) : ramp(a, 1.2, 1.7, -.10, -.84), .02, nu, nv)); bangs([[-.40, -.94, .10, .36], [.0, .40, .48, .34], [.45, .95, .16, .34]]); side(-.62, .20);
    add(rb(.105, .09, .10, 2.6), { p: [0, 1.10 * h, .62 * h] });
  } else {      // close crop with a flat top
    add(hairCap(1.085, (a) => a < 1.25 ? ramp(a, .6, 1.25, .66, .16) : ramp(a, 1.25, 2.0, .16, -.46), .0, nu, nv));
  }
  return ps;
}
function rb(w, h, d, p) { return gridGeo(20, 10, (u, v) => { const a = u * Math.PI * 2, b = (v - .5) * Math.PI * .9999, x = Math.sin(a) * Math.cos(b), y = Math.sin(b), z = Math.cos(a) * Math.cos(b), q = Math.pow(Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p) + Math.pow(Math.abs(z), p), -1 / p); return [x * q * w, y * q * h, z * q * d]; }, true); }      // a rounded box, half sizes
function heroHead(L, low) {
  const ps = [part(headGeo(low ? 16 : 32, low ? 10 : 22), L.skin)]; for (const s of [-1, 1]) ps.push(part(rb(.022, .056, .036, 2.6), L.skin, { p: [s * .272, -.035, .02] }));
  ps.push(...hairParts(L.style, L.hair, low)); return ps;
}
function tube(prof, col, o, nu) {      // a squared tube from rows of [y, half width, half depth]
  const n = prof.length - 1; return part(gridGeo(nu || 24, n, (u, v) => { const q = prof[Math.round(v * n)], a = u * Math.PI * 2, c = Math.sin(a), e = Math.cos(a), k = sqr(c, e, 3.4); return [c * k * q[1], q[0], e * k * q[2]]; }, true), col, o);
}
const cloth = (c) => mixCol(mixCol(c, 0x59606e, .27), 0xffffff, .04);
function heroTorso(shirt, skin, look) {
  const c = shirt === 0xffffff ? shirt : cloth(shirt), dk = shirt === 0xffffff ? 0x49546a : mixCol(c, 0x1f2a40, .58), lt = mixCol(c, 0xffffff, .78), zip = look === 0 || look === 3 || look === 5, G = { glow: -1 };
  const ps = [tube([[-.125, .150, .098], [-.10, .156, .104], [.02, .158, .104], [.14, .172, .110], [.225, .180, .108], [.262, .165, .098], [.285, .115, .078], [.30, .055, .05]], c, G), tube([[-.150, .001, .001], [-.150, .150, .099], [-.140, .158, .106], [-.105, .160, .108], [-.095, .150, .10]], dk)];
  ps.push(tube([[-.245, .001, .001], [-.245, .140, .094], [-.20, .154, .104], [-.13, .148, .098]], 0x3b4660), part(rb(.050, .075, .046, 2.6), skin, { p: [0, .325, 0] }));
  if (zip) ps.push(part(rb(.052, .19, .012, 4), dk, { p: [0, .06, -.103] }), part(rb(.010, .185, .008, 4), lt, { p: [0, .06, -.115] }), tube([[.265, .098, .080], [.325, .088, .074], [.330, .070, .058]], dk));      // a zipped jacket with a stand collar
  else ps.push(tube([[.115, .1745, .1155], [.165, .179, .1165]], lt), tube([[.282, .088, .070], [.302, .076, .060], [.300, .060, .048]], dk));      // a tee with one chest stripe
  return ps;
}
const limb = (r0, r1, y0, y1, col, o) => { const n = 5, g = gridGeo(12, n + 4, (u, v) => { const k = v * (n + 4), a = -u * Math.PI * 2; let r = 0, y = y0; if (k < 2) { r = r0 * Math.sin(k / 2 * Math.PI / 2); y = y0 + r0 * .5 * Math.cos(k / 2 * Math.PI / 2); } else if (k > n + 2) { const e = (k - n - 2) / 2; r = r1 * Math.cos(e * Math.PI / 2); y = y1 - r1 * .5 * Math.sin(e * Math.PI / 2); } else { const t = (k - 2) / n; r = lerp(r0, r1, t); y = lerp(y0, y1, t); } const q = sqr(Math.cos(a), Math.sin(a), 3); return [Math.cos(a) * r * q, y, Math.sin(a) * r * q]; }, true); return part(g, col, o); };
function footParts(skin, col, o) {      // chunky trainers
  const at = (p) => (o ? [p[0] + o[0], p[1] + o[1], p[2] + o[2]] : p), gl = o ? { glow: o[3] } : {}, P_ = (g, c, p) => part(g, c, Object.assign({ p: at(p) }, gl));
  return [P_(rb(.070, .022, .128, 3.6), 0xf3f1ea, [0, -.098, -.038]), P_(rb(.064, .044, .118, 3), col, [0, -.052, -.036]), P_(rb(.052, .040, .056, 3), col, [0, -.008, .016]), P_(rb(.040, .012, .040, 3), 0xf3f1ea, [0, -.012, -.050]), P_(rb(.047, .020, .047, 3), 0xf3f1ea, [0, .030, .012])];
}

/* ---------- the painted face: open eyes, a blink, a happy face and a surprised one ---------- */
const FACE_TEX = new Map();
function eyeShape(c, x, y, w, h) { for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, k = sqr(Math.cos(a), Math.sin(a), 2.7); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k * w, y + Math.sin(a) * k * h); } c.closePath(); }
function faceTex(li) {
  if (FACE_TEX.has(li)) return FACE_TEX.get(li); const L = LOOKS[li], W = 512, H = 384, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const c = cv.getContext('2d'), brow = '#' + mixCol(L.hair, L.style === 5 ? 0x4a4038 : 0x1a1010, L.style === 5 ? .75 : .35).toString(16).padStart(6, '0'), skinD = '#' + mixCol(L.skin, 0x8a3a20, .5).toString(16).padStart(6, '0'), line = '#2a1a1c';
  const lash = L.style === 1 || L.style === 2 || L.style === 4;
  for (let f = 0; f < 4; f++) {
    c.save(); c.translate(f % 2 * W, Math.floor(f / 2) * H); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 100, y = 172; const bl = c.createRadialGradient(x + s * 42, y + 82, 4, x + s * 42, y + 82, 44); bl.addColorStop(0, 'rgba(240,110,90,.17)'); bl.addColorStop(1, 'rgba(240,96,84,0)'); c.fillStyle = bl; c.fillRect(x + s * 42 - 46, y + 36, 92, 92);
      c.strokeStyle = brow; c.lineWidth = 13; c.beginPath(); c.moveTo(x - s * 38, y - (f === 3 ? 92 : 72)); c.quadraticCurveTo(x + s * 4, y - (f === 3 ? 112 : f === 2 ? 98 : 88), x + s * 42, y - (f === 3 ? 90 : 68)); c.stroke();
      if (f === 1 || f === 2) { c.strokeStyle = line; c.lineWidth = 11; c.beginPath(); if (f === 1) { c.moveTo(x - 40, y + 8); c.quadraticCurveTo(x, y + 30, x + 40, y + 8); } else { c.moveTo(x - 38, y + 20); c.quadraticCurveTo(x, y - 34, x + 38, y + 20); } c.stroke(); continue; }
      const ew = 38, eh = f === 3 ? 58 : 51; c.save(); c.beginPath(); eyeShape(c, x, y, ew, eh); c.fillStyle = '#ffffff'; c.fill(); c.clip();
      const sh = c.createLinearGradient(0, y - eh, 0, y); sh.addColorStop(0, 'rgba(90,90,140,.45)'); sh.addColorStop(1, 'rgba(90,90,140,0)'); c.fillStyle = sh; c.fillRect(x - ew, y - eh, ew * 2, eh);
      const ix = x - s * 5, iy = y + 5, ir = c.createLinearGradient(0, iy - 46, 0, iy + 46); ir.addColorStop(0, '#1c1216'); ir.addColorStop(.42, L.eye); ir.addColorStop(1, '#' + mixCol(parseInt(L.eye.slice(1), 16), 0xffffff, .42).toString(16).padStart(6, '0')); c.fillStyle = ir; c.beginPath(); c.ellipse(ix, iy, 28, f === 3 ? 36 : 42, 0, 0, 7); c.fill();
      c.fillStyle = '#140c10'; c.beginPath(); c.ellipse(ix, iy - 3, 13, 22, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ix - 11, iy - 22, 10, 13, 0, 0, 7); c.fill(); c.globalAlpha = .8; c.beginPath(); c.ellipse(ix + 12, iy + 22, 6, 7, 0, 0, 7); c.fill(); c.restore();
      c.strokeStyle = line; c.lineWidth = 12; c.beginPath(); c.moveTo(x - s * (ew - 2), y - eh * .55); c.quadraticCurveTo(x - s * ew * .7, y - eh - 1, x, y - eh - 1); c.quadraticCurveTo(x + s * ew * .95, y - eh, x + s * (ew + 5), y - eh * (lash ? .52 : .38)); c.stroke();
      c.strokeStyle = skinD; c.globalAlpha = .35; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y + 1, ew - 3, eh + 1, 0, Math.PI * .3, Math.PI * .7); c.stroke(); c.globalAlpha = 1;
    }
    c.strokeStyle = skinD; c.globalAlpha = .6; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2 - 5, 232); c.quadraticCurveTo(W / 2 + 1, 238, W / 2 + 7, 232); c.stroke(); c.globalAlpha = 1;      // the nose is only a hint
    if (f === 2 || f === 3) { c.fillStyle = '#7a1f26'; c.beginPath(); if (f === 2) { c.moveTo(W / 2 - 32, 268); c.quadraticCurveTo(W / 2, 276, W / 2 + 32, 268); c.quadraticCurveTo(W / 2 + 20, 312, W / 2, 312); c.quadraticCurveTo(W / 2 - 20, 312, W / 2 - 32, 268); } else c.ellipse(W / 2, 284, 13, 17, 0, 0, 7); c.fill(); if (f === 2) { c.fillStyle = '#ff8f92'; c.beginPath(); c.ellipse(W / 2, 303, 13, 8, 0, 0, 7); c.fill(); } }
    else { c.strokeStyle = '#8a3530'; c.lineWidth = 7; c.beginPath(); c.moveTo(W / 2 - 22, 272); c.quadraticCurveTo(W / 2, 288, W / 2 + 22, 272); c.stroke(); }
    c.restore();
  }
  const t = new T.CanvasTexture(cv); t.anisotropy = 4; t.colorSpace = T.NoColorSpace; FACE_TEX.set(li, t); return t;
}
function mixCol(a, b, t) { const x = hex3(a), y = hex3(b); return (Math.round(lerp(x[0], y[0], t) * 255) << 16) | (Math.round(lerp(x[1], y[1], t) * 255) << 8) | Math.round(lerp(x[2], y[2], t) * 255); }
function faceMat(li) {
  return new T.ShaderMaterial({ uniforms: Object.assign({ uMap: { value: faceTex(li) }, uFace: { value: 0 } }, U), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: T.DoubleSide,
    vertexShader: 'varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 vUv;varying vec3 vN,vW;uniform sampler2D uMap;uniform float uFace;${GL_COMMON}
      void main(){vec2 q=vec2(clamp(vUv.x,.004,.996),clamp(vUv.y,.004,.996))*.5+vec2(mod(uFace,2.)*.5,uFace<1.5?.5:0.);vec4 c=texture2D(uMap,q);if(c.a<.02)discard;
        vec3 n=normalize(vN);float l=smoothstep(-.30,.42,dot(n,uSunDir));vec3 light=mix(uAmbGnd,uAmbSky,.75)*1.12+uSunCol*(.25+l*.55);gl_FragColor=vec4(fogged(c.rgb*min(light,vec3(1.12)),vW),c.a);}` });
}

/* ---------- putting one together ---------- */
const HERO_GEO = new Map();
const blobTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(18,24,48,.62)'); g.addColorStop(.55, 'rgba(18,24,48,.42)'); g.addColorStop(1, 'rgba(18,24,48,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new T.CanvasTexture(cv); })();
const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat = new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
function heroParts(g, shirt, li) {      // adds the body to g and returns its moving parts
  li = ((li | 0) % LOOKS.length + LOOKS.length) % LOOKS.length; const key = shirt + ':' + li, L = LOOKS[li]; let G = HERO_GEO.get(key);
  if (!G) {
    const c = cloth(shirt), dk = mixCol(c, 0x1f2a40, .58), pant = 0x3b4660, zip = li === 0 || li === 3 || li === 5, hand = (s) => merge([part(rb(.040, .058, .050, 2.8), L.skin), part(rb(.016, .034, .018, 2.6), L.skin, { p: [s * .036, .006, -.038], r: [0, 0, s * .3] })]);
    G = { torso: merge(heroTorso(shirt, L.skin, li)), head: merge(heroHead(L)), handL: hand(1), handR: hand(-1), foot: merge(footParts(L.skin, dk)),
      arm0: merge([limb(.064, .070, .02, -.66, zip ? dk : c, { glow: -1 }), limb(.071, .072, -.60, -.70, zip ? c : dk), limb(.043, .041, -.5, -1, L.skin)]), arm1: merge([limb(.042, .038, 0, -1, L.skin)]), leg0: merge([limb(.076, .084, .02, -.86, pant), limb(.052, .050, -.7, -1, L.skin)]), leg1: merge([limb(.051, .043, 0, -1, L.skin)]) };
    HERO_GEO.set(key, G);
  }
  const parts = {}, add = (n, geo, mat) => { const m = new T.Mesh(geo, mat || charMat); m.frustumCulled = false; g.add(m); parts[n] = m; return m; };
  add('torso', G.torso); add('head', G.head); add('handL', G.handL); add('handR', G.handR); add('footL', G.foot); add('footR', G.foot);
  for (const s of ['L', 'R']) { add('armA' + s, G.arm0); add('armB' + s, G.arm1); add('legA' + s, G.leg0); add('legB' + s, G.leg1); }
  const f = new T.Mesh(faceGeo, faceMat(li)); f.frustumCulled = false; f.renderOrder = 4; parts.head.add(f); parts.face = f;
  const b = add('blob', blobGeo, blobMat); b.renderOrder = 2; return parts;
}
const _hA = new T.Vector3(), _hB = new T.Vector3(), _hD = new T.Vector3(), _hP = new T.Vector3(), _hM = new T.Vector3(), _DOWN = new T.Vector3(0, -1, 0);
function bone(m, a, b) { _hD.subVectors(b, a); const l = _hD.length() || 1e-4; m.position.copy(a); m.quaternion.setFromUnitVectors(_DOWN, _hD.multiplyScalar(1 / l)); m.scale.set(1, l, 1); }
function solveLimb(p, A, B, end, ox, oy, L, reach, px, py, pz) {      // from a joint on the torso to a hand or foot, bending towards (px, py, pz)
  const t = p.torso; _hA.set(ox, oy, 0).multiply(t.scale).applyQuaternion(t.quaternion).add(t.position); _hB.copy(end.position); _hD.subVectors(_hB, _hA); let d = _hD.length();
  if (reach && d > L * reach) { _hB.copy(_hA).addScaledVector(_hD, L * reach / d); end.position.copy(_hB); d = L * reach; }
  const h = Math.sqrt(Math.max(0, L * L - d * d)) / 2; _hP.set(px, py, pz); _hD.subVectors(_hB, _hA).normalize(); _hP.addScaledVector(_hD, -_hP.dot(_hD)).normalize();
  _hM.addVectors(_hA, _hB).multiplyScalar(.5).addScaledVector(_hP, h); bone(A, _hA, _hM); bone(B, _hM, _hB);
}
function solveBody(p, foot, t, seed, face) {
  const h = p.head; _hA.set(0, .33, 0).multiply(p.torso.scale).applyQuaternion(p.torso.quaternion).add(p.torso.position); _hD.subVectors(h.position, _hA); const nd = _hD.length(); if (nd > .318) h.position.copy(_hA).addScaledVector(_hD, .318 / nd);      // the head never leaves the neck
  const r = foot ? 1.12 : 0; solveLimb(p, p.armAL, p.armBL, p.handL, -.196, .235, .54, r, -.7, -.35, .75); solveLimb(p, p.armAR, p.armBR, p.handR, .196, .235, .54, r, .7, -.35, .75);
  solveLimb(p, p.legAL, p.legBL, p.footL, -.082, -.175, .58, r, -.22, .1, -1); solveLimb(p, p.legAR, p.legBR, p.footR, .082, -.175, .58, r, .22, .1, -1);
  const bl = (t + seed) % 3.9; p.face.material.uniforms.uFace.value = face ? face : bl < .13 || (bl > .3 && bl < .38) ? 1 : 0;
}
/* People on the pavement: the same islanders in one piece, with fewer triangles. Their legs are swung by the shader. */
function walkerGeo() {
  const L = { skin: 0xe9b184, hair: 0x35241f, style: 5 }, up = (list, y) => { for (const q of list) q.g.translate(0, y, 0); return list; }, ps = [];
  ps.push(...up(heroHead(L, true), 1.44), ...up(heroTorso(0xffffff, L.skin, 1), .84));
  for (const s of [-1, 1]) {
    ps.push(part(rb(.034, .050, .010, 2.7), 0x2a1a1c, { p: [s * .098, 1.445, -.252] }), part(gSph(.010, 5, 4), 0xffffff, { p: [s * .098 - .010, 1.465, -.264], glow: .6 }));
    const a = limb(.064, .068, 0, -.20, 0xffffff, { glow: -1 }), b = limb(.042, .038, -.16, -.46, L.skin), h = part(rb(.038, .054, .046, 2.8), L.skin, { p: [0, -.51, 0] }); for (const q of [a, b, h]) { q.g.rotateZ(s * .16); q.g.translate(s * .20, 1.075, 0); } ps.push(a, b, h);
    const gl = s < 0 ? -3 : -4, c = limb(.076, .082, 0, -.28, 0x3b4660, { glow: gl }), d = limb(.05, .043, -.22, -.55, L.skin, { glow: gl }); for (const q of [c, d]) q.g.translate(s * .082, .665, 0); ps.push(c, d, ...footParts(L.skin, 0x3b4660, [s * .082, .12, 0, gl]));
  }
  ps.push(part(gCone(.42, .15, 14), 0xdcc79a, { p: [0, 1.72, .01] }), part(gCyl(.19, .21, .12, 12), 0xdcc79a, { p: [0, 1.78, .01] })); return merge(ps);
}
