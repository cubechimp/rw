/* The islanders: our own characters, toy-like with a big head, large painted eyes, a kariyushi shirt and island sandals.
   Everything is modelled in code. Arms and legs are solved from where the hands and feet are, so every pose, ride and emote bends them by itself. */
const LOOKS = [
  { skin: 0xf0b98d, hair: 0x4a2c22, eye: '#6b3f22', style: 0 }, { skin: 0xf8cfae, hair: 0x23212e, eye: '#2f5f8a', style: 1 },
  { skin: 0xd89a68, hair: 0x7a4a2a, eye: '#3f7a4a', style: 2 }, { skin: 0x9c6644, hair: 0x2a1c1a, eye: '#5a3520', style: 3 },
  { skin: 0xf6c9a4, hair: 0x5b2f4f, eye: '#7a4a9a', style: 4 }, { skin: 0xc98656, hair: 0xc9c3bd, eye: '#2f6f78', style: 5 },
];
/* glow doubles as a marker on these models: -1 is shirt cloth (printed with flowers), -2 is hair, -3 and -4 are the legs of a passer-by */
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
      float bloom(vec2 p){vec2 i=floor(p),f=fract(p)-.5;f+=(vec2(hsh(i),hsh(i+9.))-.5)*.3;float r=length(f),a=atan(f.y,f.x)+hsh(i+4.)*6.;return smoothstep(.03,-.03,r-.24-.10*cos(a*5.));}
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 V=normalize(cameraPosition-vW),c=vCol;
        if(vGlow<-.5&&vGlow>-1.5){vec2 q=vec2(atan(vO.x,-vO.z)*1.25,vO.y*5.4);c=mix(c,mix(c,vec3(1.),.72),bloom(q));c=mix(c,c*.72,bloom(q*1.27+3.5)*.7);}
        float d=dot(n,uSunDir),l=smoothstep(-.30,.42,d),nv=max(dot(n,V),0.),hemi=n.y*.5+.5;
        vec3 light=mix(uAmbGnd,uAmbSky,hemi*.6+.4)*1.2+vec3(.075,.05,.02)*(1.-uNight*.7)+uSunCol*(l*.74+.14);
        vec3 lit=c*light;lit=mix(lit*mix(vec3(1.),c*.4+.72,.5),lit,l);      // warm, soft shadow side
        lit+=pow(1.-nv,3.)*(.10+.22*l)*uAmbSky;
        if(vGlow<-1.5&&vGlow>-2.5){float b=dot(n,normalize(V+vec3(0.,1.3,0.)));lit+=(c*.6+.10)*smoothstep(.90,.965,b)*.55;}      // a band of shine on the hair
        lit+=vCol*max(vGlow,0.)*(.5+uNight*1.3);
        gl_FragColor=vec4(fogged(lit,vW),1.);}`,
  });
}
const charMat = charMaterial(false), walkerMat = charMaterial(true);

/* ---------- shapes ---------- */
const HR = .365;
function skull(x, y, z, k) {      // a point on the head in direction (x, y, z): round on top, soft cheeks, a small chin
  const j = Math.max(0, -y), w = 1.03 - .34 * j * j * j - .05 * j + .05 * Math.exp(-Math.pow((y + .32) / .22, 2)), f = z < 0 ? .95 - .05 * j : 1.02; k = HR * (k || 1);
  return [x * w * k, y * k * (y < 0 ? .93 : .99), z * w * k * f];
}
function gridGeo(nu, nv, fn, wrap) {      // a smooth surface from fn(u, v) with u, v in 0..1
  const pos = [], uv = [], ix = [], w = wrap ? nu : nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) { const p = fn(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = j * w + (i + 1) % w, c = a + w, d = b + w; ix.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const headGeo = (nu, nv, k) => gridGeo(nu, nv, (u, v) => { const a = u * Math.PI * 2, b = (v - .5) * Math.PI * .9999; return skull(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b), k); }, true);
const faceGeo = gridGeo(14, 10, (u, v) => { const a = (u - .5) * 1.9, b = -.78 + v * 1.36, c = Math.cos(b); return skull(Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c, 1.013); });
function hairCap(k, line, wave, nu, nv) {      // a shell of hair; line(a) is how far down it reaches, a being 0 at the face and pi at the back
  return gridGeo(nu, nv, (u, v) => { const a = u * Math.PI * 2, s = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), l = line(s) + (v < .01 ? wave * Math.cos(a * 11) : 0), b = l + (Math.PI / 2 - .001 - l) * v, c = Math.cos(b), r = k * (v < .01 ? .93 : 1 + .022 * Math.cos(a * 11) * (1 - v)); return skull(Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c, r); }, true);
}
function lock(p0, p1, p2, r, flat) {      // one tapered lock of hair along a curve
  const q = (t, i) => (1 - t) * (1 - t) * p0[i] + 2 * t * (1 - t) * p1[i] + t * t * p2[i], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  return gridGeo(6, 6, (u, v) => { const t = v, e = .02; A.set(q(t + e, 0) - q(t - e, 0), q(t + e, 1) - q(t - e, 1), q(t + e, 2) - q(t - e, 2)).normalize(); C.set(q(t, 0), 0, q(t, 2)).normalize(); B.crossVectors(A, C).normalize(); C.crossVectors(B, A); const w = r * Math.pow(Math.max(0, 1 - t), .75) * (.75 + .9 * t), an = u * Math.PI * 2, cx = Math.cos(an) * w, cy = Math.sin(an) * w * (flat || .55); return [q(t, 0) + B.x * cx + C.x * cy, q(t, 1) + B.y * cx + C.y * cy, q(t, 2) + B.z * cx + C.z * cy]; }, true);
}
const ramp = (x, a, b, p, q) => lerp(p, q, smooth(a, b, x));
function hairParts(style, col, low) {
  const H_ = { glow: -2 }, ps = [], add = (g, o) => ps.push(part(g, col, Object.assign({}, H_, o))), nu = low ? 22 : 44, nv = low ? 5 : 9;
  const bangs = (list) => { for (const [x, tx, ty, r] of list) add(lock([x * .55, .37, -.16], [x * 1.05, .33, -.41], [tx, ty, -.375], r)); }, side = (y, r) => { for (const s of [-1, 1]) add(lock([s * .30, .22, -.20], [s * .43, .06, -.24], [s * .345, y, -.20], r)); };
  if (style === 0) {      // windswept
    add(hairCap(1.13, (a) => a < 1.2 ? ramp(a, .5, 1.2, .62, .1) : ramp(a, 1.2, 2, .1, -.62), .09, nu, nv)); bangs([[-.24, -.27, .10, .085], [-.10, -.13, .13, .085], [.05, .02, .15, .08], [.19, .19, .12, .085], [.28, .30, .09, .07]]); side(-.09, .06);
    for (const [x, z, tx, ty, tz] of [[0, .05, .10, .60, .10], [-.14, .10, -.20, .55, .22], [.16, .12, .30, .50, .22], [-.05, .22, -.04, .46, .46], [.18, .26, .28, .26, .44], [-.20, .24, -.32, .28, .42]]) add(lock([x, .33, z], [x * 1.3, .46, z * 1.2], [tx, ty, tz], .10, .7));
  } else if (style === 1) {      // a bob with a straight fringe
    add(hairCap(1.15, (a) => a < 1.0 ? ramp(a, .62, 1.0, .33, -.55) : -.74, .05, nu, nv)); for (let k = -3; k <= 3; k++) add(lock([k * .075, .36, -.18], [k * .098, .34, -.42], [k * .092, .115, -.385], .062, .5));
  } else if (style === 2) {      // a high tail
    add(hairCap(1.10, (a) => a < 1.3 ? ramp(a, .4, 1.3, .60, .05) : ramp(a, 1.3, 2.2, .05, -.50), .03, nu, nv)); bangs([[-.20, -.30, .05, .09], [-.06, -.17, .14, .08], [.10, .26, .12, .095], [.22, .33, .03, .07]]); side(-.17, .05);
    add(lock([0, .26, .28], [.02, .42, .72], [.04, -.34, .58], .15, .8)); ps.push(part(gSph(.075, 8, 6), 0xff4f7a, { p: [0, .27, .36], s: [1.2, 1.2, .7] }));
  } else if (style === 3) {      // curls
    add(hairCap(1.12, (a) => a < 1.3 ? ramp(a, .5, 1.3, .58, .0) : ramp(a, 1.3, 2.1, .0, -.5), .02, nu, nv));
    const N = low ? 16 : 34; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 1.45, a = i * 2.39996, c = Math.sqrt(Math.max(0, 1 - y * y)), z = -Math.cos(a) * c; if (z < -.2 && y < .52) continue; const p = skull(Math.sin(a) * c, y, z, 1.15); add(gSph(.115, low ? 6 : 9, low ? 5 : 7), { p }); }
  } else if (style === 4) {      // two buns
    add(hairCap(1.10, (a) => a < 1.3 ? ramp(a, .35, 1.3, .62, .0) : ramp(a, 1.3, 2.2, .0, -.58), .02, nu, nv)); bangs([[-.16, -.31, .02, .10], [-.03, -.19, .13, .08], [.04, .17, .14, .08], [.17, .31, .02, .10]]); side(-.24, .055);
    for (const s of [-1, 1]) { add(gSph(.135, 12, 9), { p: [s * .235, .375, .10], s: [1, .94, 1] }); ps.push(part(new T.TorusGeometry(.085, .026, 6, 14), 0xffd24a, { p: [s * .185, .30, .08], r: [Math.PI / 2, s * .55, 0] })); }
  } else {      // close crop
    add(hairCap(1.055, (a) => a < 1.25 ? ramp(a, .55, 1.25, .56, .16) : ramp(a, 1.25, 2.0, .16, -.42), .02, nu, nv)); for (let k = -3; k <= 3; k++) add(lock([k * .08, .30, -.17], [k * .09, .44, -.33], [k * .085 + .03, .335, -.40], .06, .7));
  }
  return ps;
}
function heroHead(L, low) {
  const ps = [part(headGeo(low ? 14 : 28, low ? 10 : 20), L.skin)]; for (const s of [-1, 1]) ps.push(part(gSph(.07, 8, 6), L.skin, { p: [s * .372, -.045, .03], s: [.55, 1.05, .8] }));
  ps.push(...hairParts(L.style, L.hair, low));
  if (!low && (L.style === 1 || L.style === 2 || L.style === 4)) { const c = [.33, .19, -.21]; for (let k = 0; k < 5; k++) ps.push(part(gSph(.058, 8, 6), 0xff3355, { p: [c[0] + Math.cos(k * 1.257) * .035, c[1] + Math.sin(k * 1.257) * .062, c[2] - Math.cos(k * 1.257) * .05], s: [.8, 1, .8] })); ps.push(part(gSph(.026, 6, 5), 0xffe14a, { p: [c[0] + .04, c[1], c[2] - .035], glow: .3 })); }      // a hibiscus tucked behind the ear
  return ps;
}
function heroTorso(shirt, skin) {
  const prof = [[.001, -.215], [.155, -.215], [.196, -.19], [.202, -.12], [.184, .02], [.186, .13], [.172, .215], [.118, .275], [.06, .295]].map((p) => new T.Vector2(p[0], p[1])), g = new T.LatheGeometry(prof, 20);
  const ps = [part(g, shirt, { s: [1, 1, .76], glow: -1 }), part(gSph(.19, 14, 8), 0x3a4a6b, { p: [0, -.185, 0], s: [1, .52, .78] }), part(gCyl(.062, .07, .12, 10), skin, { p: [0, .315, 0] })];
  for (const s of [-1, 1]) ps.push(part(gBox(.085, .022, .10), 0xfffaf0, { p: [s * .062, .268, -.088], r: [.75, s * .55, s * -.45] }));      // open collar
  for (let k = 0; k < 3; k++) ps.push(part(gSph(.011, 5, 4), 0xfffaf0, { p: [0, .13 - k * .09, -.146] })); return ps;
}
const limb = (r0, r1, y0, y1, col, o) => { const n = 5, g = gridGeo(10, n + 4, (u, v) => { const k = v * (n + 4), a = -u * Math.PI * 2; let r = 0, y = y0; if (k < 2) { r = r0 * Math.sin(k / 2 * Math.PI / 2); y = y0 + r0 * .8 * Math.cos(k / 2 * Math.PI / 2); } else if (k > n + 2) { const e = (k - n - 2) / 2; r = r1 * Math.cos(e * Math.PI / 2); y = y1 - r1 * .8 * Math.sin(e * Math.PI / 2); } else { const t = (k - 2) / n; r = lerp(r0, r1, t); y = lerp(y0, y1, t); } return [Math.cos(a) * r, y, Math.sin(a) * r]; }, true); return part(g, col, o); };
function footParts(skin, col, o) {
  const at = (p) => (o ? [p[0] + o[0], p[1] + o[1], p[2] + o[2]] : p), gl = o ? { glow: o[3] } : {};
  return [part(gSph(.1, 12, 8), 0xf6efe0, Object.assign({ p: at([0, -.097, -.035]), s: [.86, .26, 1.5] }, gl)), part(gSph(.1, 12, 8), col, Object.assign({ p: at([0, -.085, -.035]), s: [.82, .20, 1.44] }, gl)), part(gSph(.085, 12, 8), skin, Object.assign({ p: at([0, -.045, -.03]), s: [.84, .62, 1.42] }, gl)), part(gSph(.075, 10, 7), col, Object.assign({ p: at([0, -.028, -.045]), s: [1.0, .60, .55] }, gl))];
}

/* ---------- the painted face: open eyes, a blink, a happy face and a surprised one ---------- */
const FACE_TEX = new Map();
function faceTex(li) {
  if (FACE_TEX.has(li)) return FACE_TEX.get(li); const L = LOOKS[li], W = 512, H = 384, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const c = cv.getContext('2d'), brow = '#' + mixCol(L.hair, L.style === 5 ? 0x4a4038 : 0x1a1010, L.style === 5 ? .75 : .35).toString(16).padStart(6, '0'), skinD = '#' + mixCol(L.skin, 0x8a3a20, .5).toString(16).padStart(6, '0'), line = '#2a1a1c';
  const lash = L.style === 1 || L.style === 2 || L.style === 4;
  for (let f = 0; f < 4; f++) {
    c.save(); c.translate(f % 2 * W, Math.floor(f / 2) * H); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 100, y = 172; const bl = c.createRadialGradient(x + s * 42, y + 82, 4, x + s * 42, y + 82, 44); bl.addColorStop(0, 'rgba(240,96,84,.42)'); bl.addColorStop(1, 'rgba(240,96,84,0)'); c.fillStyle = bl; c.fillRect(x + s * 42 - 46, y + 36, 92, 92);
      c.strokeStyle = brow; c.lineWidth = 11; c.beginPath(); c.moveTo(x - s * 38, y - (f === 3 ? 92 : 74)); c.quadraticCurveTo(x + s * 4, y - (f === 3 ? 112 : f === 2 ? 98 : 88), x + s * 42, y - (f === 3 ? 90 : 68)); c.stroke();
      if (f === 1 || f === 2) { c.strokeStyle = line; c.lineWidth = 11; c.beginPath(); if (f === 1) { c.moveTo(x - 40, y + 8); c.quadraticCurveTo(x, y + 30, x + 40, y + 8); } else { c.moveTo(x - 38, y + 20); c.quadraticCurveTo(x, y - 34, x + 38, y + 20); } c.stroke(); continue; }
      const ew = 38, eh = f === 3 ? 62 : 56; c.save(); c.beginPath(); c.ellipse(x, y, ew, eh, 0, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.clip();
      const sh = c.createLinearGradient(0, y - eh, 0, y); sh.addColorStop(0, 'rgba(90,90,140,.45)'); sh.addColorStop(1, 'rgba(90,90,140,0)'); c.fillStyle = sh; c.fillRect(x - ew, y - eh, ew * 2, eh);
      const ix = x - s * 5, iy = y + 5, ir = c.createLinearGradient(0, iy - 46, 0, iy + 46); ir.addColorStop(0, '#1c1216'); ir.addColorStop(.42, L.eye); ir.addColorStop(1, '#' + mixCol(parseInt(L.eye.slice(1), 16), 0xffffff, .42).toString(16).padStart(6, '0')); c.fillStyle = ir; c.beginPath(); c.ellipse(ix, iy, 29, f === 3 ? 38 : 45, 0, 0, 7); c.fill();
      c.fillStyle = '#140c10'; c.beginPath(); c.ellipse(ix, iy - 3, 13, 22, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ix - 11, iy - 22, 10, 13, 0, 0, 7); c.fill(); c.globalAlpha = .8; c.beginPath(); c.ellipse(ix + 12, iy + 22, 6, 7, 0, 0, 7); c.fill(); c.restore();
      c.strokeStyle = line; c.lineWidth = 12; c.beginPath(); c.ellipse(x, y + 3, ew + 2, eh + 1, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); if (lash) { c.lineWidth = 8; c.beginPath(); c.moveTo(x + s * 36, y - 22); c.quadraticCurveTo(x + s * 46, y - 28, x + s * 53, y - 40); c.stroke(); }
      c.strokeStyle = skinD; c.globalAlpha = .55; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y + 1, ew - 3, eh + 1, 0, Math.PI * .3, Math.PI * .7); c.stroke(); c.globalAlpha = 1;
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
    const trim = mixCol(shirt, 0x202840, .35), hand = [part(gSph(.062, 10, 8), L.skin, { s: [.9, 1.12, 1] })];
    G = { torso: merge(heroTorso(shirt, L.skin)), head: merge(heroHead(L)), handL: merge(hand.concat(part(gSph(.027, 6, 5), L.skin, { p: [.045, .01, -.035], s: [1, 1.4, 1] }))), handR: merge([part(gSph(.062, 10, 8), L.skin, { s: [.9, 1.12, 1] }), part(gSph(.027, 6, 5), L.skin, { p: [-.045, .01, -.035], s: [1, 1.4, 1] })]), foot: merge(footParts(L.skin, trim)),
      arm0: merge([limb(.074, .086, 0, -.62, shirt, { glow: -1 }), limb(.044, .042, -.5, -1, L.skin)]), arm1: merge([limb(.043, .040, 0, -1, L.skin)]), leg0: merge([limb(.092, .108, 0, -.80, 0x3a4a6b), limb(.06, .056, -.6, -1, L.skin)]), leg1: merge([limb(.057, .045, 0, -1, L.skin)]) };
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
  const h = p.head; _hA.set(0, .30, 0).multiply(p.torso.scale).applyQuaternion(p.torso.quaternion).add(p.torso.position); _hD.subVectors(h.position, _hA); const nd = _hD.length(); if (nd > .355) h.position.copy(_hA).addScaledVector(_hD, .355 / nd);      // the head never leaves the neck
  const r = foot ? 1.12 : 0; solveLimb(p, p.armAL, p.armBL, p.handL, -.175, .215, .54, r, -.7, -.35, .75); solveLimb(p, p.armAR, p.armBR, p.handR, .175, .215, .54, r, .7, -.35, .75);
  solveLimb(p, p.legAL, p.legBL, p.footL, -.095, -.17, .56, r, -.22, .1, -1); solveLimb(p, p.legAR, p.legBR, p.footR, .095, -.17, .56, r, .22, .1, -1);
  const bl = (t + seed) % 3.9; p.face.material.uniforms.uFace.value = face ? face : bl < .13 || (bl > .3 && bl < .38) ? 1 : 0;
}
/* People on the pavement: the same islanders in one piece, with fewer triangles. Their legs are swung by the shader. */
function walkerGeo() {
  const L = { skin: 0xe9b184, hair: 0x35241f, style: 5 }, up = (list, y) => { for (const q of list) q.g.translate(0, y, 0); return list; }, ps = [];
  ps.push(...up(heroHead(L, true), 1.44), ...up(heroTorso(0xffffff, L.skin), .8));
  for (const s of [-1, 1]) {
    ps.push(part(gSph(.052, 7, 6), 0x2a1a1c, { p: [s * .135, 1.45, -.335], s: [.8, 1.35, .4] }), part(gSph(.014, 5, 4), 0xffffff, { p: [s * .135 - .012, 1.478, -.36], glow: .6 }));
    const a = limb(.07, .05, 0, -.26, 0xffffff, { glow: -1 }), b = limb(.043, .04, -.2, -.5, L.skin); for (const q of [a, b]) { q.g.rotateZ(s * .3); q.g.translate(s * .19, 1.02, 0); } ps.push(a, b);
    const gl = s < 0 ? -3 : -4, c = limb(.09, .1, 0, -.26, 0x3a4a6b, { glow: gl }), d = limb(.055, .045, -.2, -.5, L.skin, { glow: gl }); for (const q of [c, d]) q.g.translate(s * .095, .62, 0); ps.push(c, d, ...footParts(L.skin, 0x3a4a6b, [s * .095, .12, 0, gl]));
  }
  ps.push(part(gCone(.52, .2, 14), 0xe9cf92, { p: [0, 1.80, .02] }), part(gCyl(.24, .27, .16, 12), 0xe9cf92, { p: [0, 1.88, .02] })); return merge(ps);
}
