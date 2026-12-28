/* Ryukyu World: real Naha from the PLATEAU 3D city model (MLIT). Buildings, measured heights, LOD2 shapes, road surfaces. */
'use strict';
const NAHA = { idx: null, tiles: new Map(), size: 768, sets: [] };
const N_PAL = [0xf4efe6, 0xe9e4da, 0xdfe7ea, 0xf3e3d3, 0xe6d9c8, 0xd9e3d6, 0xf6e9ee, 0xcfd6dc, 0xfff6dc, 0xd8cfc4].map(hex3);
/* Where the windows and doors go. Every outside wall is cut into bays and storeys. The wall shader below paints a window, door or shutter
   in each cell at any distance; close to you kit.js hangs a real piece on the very same cell (kitDeco uses the same rules and the same
   whole-number dice, kitRand), so a building looks the same from across town and from its doorstep. */
const bldMat = new T.ShaderMaterial({
  uniforms: U, side: T.DoubleSide,
  vertexShader: `attribute vec3 aCol;attribute vec4 aInfo,aWall;varying vec3 vCol,vN,vW;varying vec4 vInfo,vWall;
    void main(){vCol=aCol;vInfo=aInfo;vWall=aWall;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vCol,vN,vW;varying vec4 vInfo,vWall;${GL_COMMON}
    const vec3 K_FR=vec3(.76,.73,.72),K_GL=vec3(.21,.36,.5),K_CAN=vec3(.47,.46,.5);
    float imod(float x,float m){return x-m*floor((x+.5)/m);}      // whole-number remainder that survives float rounding
    float kBox(float x,float hw,float y,float y0,float y1){return step(abs(x),hw)*step(y0,y)*step(y,y1);}
    void kWin(inout vec3 col,inout float glow,float x,float y,float hw,float y0,float hh,float lit,float fine){
      float o=kBox(x,hw,y,y0-.02,y0+hh-.04),g=kBox(x,hw-.07,y,y0+.05,y0+hh-.11)*mix(1.,step(.03,abs(x)),fine);
      col=mix(col,K_FR,o);col=mix(col,K_GL,g);glow=max(glow,g*lit);
    }
    vec3 finish(vec3 c,float fam,float u,float v,float hh,float sh,float near,float sid){      // what the wall is made of
      if(fam>6.5&&fam<7.5){float row=floor(v/.22);vec2 q=vec2(fract(u/.46+row*.5),fract(v/.22));float j=1.-step(.06,q.x)*step(.11,q.y);c*=1.-j*.2*near;c*=1.+(hsh(vec2(floor(u/.46+row*.5),row))-.5)*.16*near;}
      else if(fam>3.5&&fam<4.5){c*=.95+.07*sin(u*19.)*near;c*=1.-.12*step(fract(v/2.6),.02);}
      else if(fam>.5&&fam<1.5){c*=mix(1.,.72,step(v,.45));}
      else{c*=1.-.13*step(fract(v/sh+.004),.022)*step(.5,v);}
      float age=fam>8.5?.62:fam>.5&&fam<5.5?.12:.26;      // rain streaks and salt air: concrete darkens from the top down
      float s=vn(vec2(u*1.7+sid,v*.16))*vn(vec2(u*.45+sid*1.7,v*.07+3.));c=mix(c,c*vec3(.56,.56,.52),clamp(s*1.9-.3,0.,1.)*age*smoothstep(-2.,hh,v+1.));
      return c*(1.-.16*(1.-smoothstep(0.,.5,v)));
    }
    void hana(inout vec3 col,float x,float y,float hw,float sh,float fine){      // hana burokku: the pierced concrete screens of Okinawa
      if(abs(x)>hw||y<.12||y>sh-.2)return;vec2 q=abs(fract(vec2(x/.36+.5,y/.36))-.5);float ring=step(.36,max(q.x,q.y))+step(abs(q.x-q.y),.07)*step(.12,max(q.x,q.y));
      col=mix(vec3(.3,.32,.34),vec3(.96,.94,.9),mix(.62,clamp(ring,0.,1.),fine));
    }
    void front(inout vec3 col,inout float glow,float fam,float cls,float kk,float x,float y,float w,float sh,float b,float r,float lit,float fine,float sid){      // offices, glass fronts, halls, schools, convenience stores
      float hw=w*.5;vec3 V=normalize(vW-cameraPosition),sk=mix(vec3(.14,.27,.38),uAmbSky*1.05,.22+.3*clamp(V.y+.3,0.,1.));
      if(fam<2.5){float g=step(kk<.5?.35:.95,y)*step(y,min(sh-.42,2.5));float m=step(abs(abs(x)-hw*.5),.035)+step(hw-.05,abs(x));col=mix(col,mix(sk,K_FR,m*fine),g);glow=max(glow,g*lit);}
      else if(fam<3.5){float sp=step(y,.55),m=max(step(hw-.045,abs(x)),step(y,.05));vec3 g=mix(sk*(1.+.14*(r-.5)),sk*.62,sp);col=mix(g,vec3(.78,.81,.84),m*fine);glow=max(glow,(1.-sp)*lit*(1.-m));}
      else if(fam<4.5){
        if(cls>1.5&&kk<.5&&imod(b+floor(sid),2.)<.5&&sh>3.3){float d=kBox(x,1.45,y,.03,3.05);col=mix(col,mix(vec3(.72,.74,.76),vec3(.55,.57,.6),step(.7,fract(y*5.))*fine),d);}
        else if(r>.45){float g=kBox(x,1.05,y,sh-1.35,sh-.6);col=mix(col,mix(sk,K_FR,step(.95,abs(x))*fine),g);glow=max(glow,g*lit*.6);}
      }else if(fam<5.5){float g=kBox(x,hw-.28,y,.92,min(sh-.45,2.45)),m=step(abs(abs(x)-hw*.42),.03)+step(abs(y-1.95),.03);col=mix(col,mix(sk,K_FR,clamp(m,0.,1.)*fine),g);glow=max(glow,g*lit);col=mix(col,vec3(.97,.96,.93),step(sh-.24,y));}
      else if(cls>1.5&&kk<.5){float g=kBox(x,hw-.04,y,.12,2.45);col=mix(col,mix(vec3(.55,.68,.72),K_FR,step(.52,fract(x/1.1+.5)-.45)*0.+step(hw-.1,abs(x))),g);glow=max(glow,g*max(uNight,.18));
        float bd=step(2.62,y);vec3 c1=.5+.5*cos(6.283*(sid/256.+vec3(0.,.33,.67))),c2=.5+.5*cos(6.283*(sid/256.+.4+vec3(0.,.33,.67)));vec3 st=y<2.86?c1:y<3.04?vec3(1.):y<3.24?c2:vec3(.98);col=mix(col,st,bd);glow=max(glow,bd*uNight*.8);}
    }
    void main(){
      if(distance(vW.xz,uRing.xy)>uRing.z+45.)discard;
      vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
      vec3 col=vCol;float glow=0.;
      if(vWall.w>199.5){float nr=1.-smoothstep(30.,85.,distance(vW,cameraPosition));      // pitched roofs
        if(vWall.w<200.5){float rb=fract(vWall.x/.34),rw=fract(vWall.y/.42);col*=1.+(hsh(floor(vec2(vWall.x/.34,vWall.y/.42)))-.5)*.2*nr;col=mix(col,vec3(.93,.9,.84),(1.-smoothstep(.1,.2,abs(rb-.5)))*.55*nr);col*=1.-.24*step(rw,.12)*nr;}
        else col*=.94+.08*sin(vWall.x*17.)*nr;}
      else if(n.y>.9&&vWall.w<.5)col*=.86+.24*vn(vW.xz*.6)*vn(vW.xz*.17+7.)+.06*vn(vW.xz*2.1);      // weathering on flat roofs
      float code=floor(vWall.z+.5),cls=imod(code,4.),nb=floor((code+.5)/4.);      // 1 side wall, 2 main wall, 3 the front; nb bays
      if(cls>.5){
        float fc=floor(vWall.w+.5),up=floor((fc+.5)/64.),floors=fc-up*64.,st=floor(vInfo.z+.5),sid=floor(vInfo.w+.5);
        float wide=imod(st,2.),tall=imod(floor((st+.5)/2.),2.),shop=imod(floor((st+.5)/4.),2.),alu=imod(floor((st+.5)/8.),2.),door=imod(floor((st+.5)/16.),4.),fam=floor((st+.5)/64.);
        float w=cls>1.5?(wide>.5?3.3:2.5):2.9,v=vW.y-vInfo.x,sh=vInfo.y/floors,k=floor(v/sh),kk=k+up,ub=(vWall.x-(vWall.y-nb*w)*.5)/w,b=floor(ub),wd=distance(vW,cameraPosition),near1=1.-smoothstep(35.,90.,wd);
        col=finish(col,fam,vWall.x,v,vInfo.y,sh,near1,sid);
        if(v>=0.&&k<floors){
          float y=v-k*sh,fine=1.-smoothstep(50.,110.,wd);
          if(kk<.5&&shop>.5&&cls>1.5&&sh>2.95&&(fam<.5||fam>5.5)&&fam!=8.){float band=step(2.72,y)*step(y,sh-.04);col=mix(col,.55+.45*cos(6.283*(sid/256.*3.+vec3(0.,.33,.67))),band*.9);glow=max(glow,band*uNight);}
          if(ub>=0.&&b<nb){
            float x=(ub-b-.5)*w,xr=imod(b*37.+k*61.+sid*17.,251.),ri=imod(xr*xr*3.+xr*11.+5.,127.),r=ri/127.,lit=step(imod(xr*7.+ri,5.),1.5)*uNight,hwm=wide>.5?1.3:.84,top=sh+.02;
            if(fam>1.5&&fam<5.5||fam>7.5&&fam<8.5)front(col,glow,fam,cls,kk,x,y,w,sh,b,r,lit,fine,sid);
            else if(fam>5.5&&fam<6.5&&cls>1.5&&kk>.5&&nb>1.5&&abs(b-imod(sid,nb))<.5)hana(col,x,y,hwm+.12,sh,fine);
            else if(kk<.5){
              if(cls>2.5&&b<.5){if(2.43<=top){col=mix(col,door>1.5?vec3(.77,.47,.2):door>.5?vec3(.59,.36,.19):vec3(.15,.16,.18),kBox(x,door>.5?.45:.38,y,.06,2.4));col=mix(col,K_CAN,kBox(x,.75,y,2.47,2.62));}}
              else if(cls>2.5&&shop>.5&&wide>.5&&abs(b-1.)<.5){if(2.64<=top){float g=kBox(x,1.56,y,.3,2.3)*mix(1.,step(.04,abs(fract(x/.98+.5)-.5)),fine);col=mix(col,K_FR,kBox(x,1.62,y,.16,2.62));col=mix(col,vec3(.36,.4,.46),g);glow=max(glow,g*uNight*.7);}}
              else if(cls>2.5&&wide>.5&&r>.7){if(2.6<=top)col=mix(col,mix(vec3(.6,.58,.64),vec3(.53,.51,.57),step(.75,fract(y*7.))*fine),kBox(x,1.24,y,.05,2.58));}
              else if(cls>1.5){if(r>.25&&2.21<=top)kWin(col,glow,x,y,hwm,1.,1.21,lit,fine);}
              else if(r>.55&&2.11<=top){if(r>.8){kWin(col,glow,x,y,.42,1.1,1.01,lit,0.);col=mix(col,vec3(.52,.49,.5),kBox(x,.35,y,1.15,2.)*step(.5,fract(x*9.))*fine);}else kWin(col,glow,x,y,.63,1.1,.81,lit,fine);}
            }else if(cls>1.5){
              if(r>=.12){
                if(tall>.5){if(2.19<=top){kWin(col,glow,x,y,hwm,.12,2.07,lit,fine);if(r>.3){float bl=kBox(x,hwm+.33,y,0.,1.2);col=mix(col,alu>.5?vec3(.8,.82,.83):vec3(.93,.91,.89),bl);glow*=1.-bl;}}}
                else if(2.21<=top){kWin(col,glow,x,y,hwm,1.,1.21,lit,fine);if(r>.6)col=mix(col,K_CAN,kBox(x,hwm+.08,y,2.25,2.35));}
              }
            }else if(r>.45){
              if(r>.75){if(2.56<=top){col=mix(col,vec3(.24,.25,.28),kBox(x,.21,y,1.15,2.52));float g=kBox(x,.13,y,1.2,2.47);col=mix(col,K_GL,g);glow=max(glow,g*lit);}}
              else if(1.96<=top)kWin(col,glow,x,y,.63,1.15,.81,lit,fine);
            }
          }
        }
      }
      float dl=max(dot(n,uSunDir),0.),hemi=n.y*.5+.5;
      vec3 V=normalize(cameraPosition-vW);
      vec3 lit=col*(mix(uAmbGnd,uAmbSky,hemi)*1.14+vec3(.05,.035,.0)+uSunCol*dl)+pow(1.-max(dot(n,V),0.),3.)*uAmbSky*.1;
      lit=mix(lit,vec3(1.,.86,.55)*1.3,glow*.8);
      gl_FragColor=vec4(fogged(lit,vW),1.);
    }`,
});
function kitRand(b, k, sid) { const x = (b * 37 + k * 61 + sid * 17) % 251; return ((x * x * 3 + x * 11 + 5) % 127) / 127; }      // the same dice the shader rolls
function nahaOther(t, fi, lx, lz) {      // is this spot inside a neighbouring building? Gives the neighbour's roof height, or 0
  let top = 0; const a = t.cg[clamp(Math.floor(lz / 16), 0, 47) * 48 + clamp(Math.floor(lx / 16), 0, 47)];
  if (a) for (const k of a) if (k !== fi) { const o = t.foot[k]; if (lx >= o.a0 && lx <= o.a1 && lz >= o.c0 && lz <= o.c1 && o.top > top && nahaPip(o, lx, lz)) top = o.top; }
  return top;
}
/* A building's look, and which of its walls is the front. Fills in each wall's class, bay width and bay count. */
function nahaStyle(t, fi, walls) {
  const f = t.foot[fi], fam = f.fam || 0, s1 = Math.floor(hash(t.tx * 71 + fi, t.tz * 13 + f.n, 91) * 256), s2 = Math.floor(hash(t.tx * 19 + fi, t.tz * 7, 92) * 256);
  const street = walls.filter((w) => w && (!w.upper || w.lifted)).sort((a, b) => b.L - a.L), front = street[0];
  const S = { sid: s1, wide: s1 >= 128 && front && front.L >= 4.2 ? 1 : 0, tall: s2 > 140 ? 1 : 0, shop: f.h > 7 && s1 > 77 ? 1 : 0, alu: s2 > 204 ? 1 : 0, shut: s2 > 64 ? 1 : 0, door: s1 > 168 ? 2 : s1 > 84 ? 1 : 0 };
  if (fam === FAM.TILE) { S.tall = 0; S.shop = 0; S.door = 2; } if (fam === FAM.HANA) S.shop = f.use ? S.shop : 0; if (fam === FAM.CLAD) S.tall = 1; if (fam >= 2 && fam <= 5 || fam === FAM.KONBINI) { S.wide = fam === FAM.GLASS ? 0 : 1; S.shop = 0; }
  if (f.use === 4 && fam === 0) S.shop = 1; S.fam = fam; S.st = S.wide + S.tall * 2 + S.shop * 4 + S.alu * 8 + S.door * 16 + fam * 64; if (fam === FAM.SHEET) for (const w of walls) if (w) w.floors = clamp(Math.round(w.hw / 4.6), 1, 6); if (fam === FAM.KONBINI) for (const w of walls) if (w) w.floors = clamp(Math.floor(w.hw / 3.4), 1, 4);
  street.forEach((w, i) => { w.cls = i === 0 ? 3 : i === 1 ? 2 : 1; });
  for (const w of walls) if (w) { if (w.upper && !w.lifted) w.cls = front && w.L >= front.L * .6 ? 2 : 1; w.w = w.cls >= 2 ? (S.wide ? 3.3 : 2.5) : 2.9; w.nb = clamp(Math.floor((w.L - .7) / w.w), 0, 200); w.code = w.cls + 4 * w.nb; w.fc = w.floors + 64 * w.upper; }
  return S;
}
function nahaWalls1(t, fi) {      // the walls of a plain extruded outline, one per edge (null where there is nothing to see)
  const f = t.foot[fi], n = f.n, walls = new Array(n).fill(null); let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += f.xs[i] * f.zs[j] - f.xs[j] * f.zs[i]; } const sg = ar > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = f.xs[i], az = f.zs[i], ex = f.xs[j] - ax, ez = f.zs[j] - az, L = Math.hypot(ex, ez); if (L < 1.5) continue;
    const ux = ex / L, uz = ez / L, nx = uz * sg, nz = -ux * sg, o = nahaOther(t, fi, ax + ex / 2 + nx * .8, az + ez / 2 + nz * .8); let base = f.g + (f.lift || 0), upper = f.lift ? 1 : 0; const lifted = upper;
    if (o) { if (o > f.top - 2) continue; base = Math.max(base, o); upper = 1; }      // a wall shared with the neighbour: hidden, or only showing above the neighbour's roof
    const hw = f.top - base; if (hw < 1.6) continue;
    walls[i] = { ax, az, ux, uz, nx, nz, L, base, hw, upper, lifted: lifted && !o, floors: clamp(Math.round(hw / 3), 1, 40), cls: 1 };
  }
  f.walls = walls; f.st = nahaStyle(t, fi, walls);
}
async function loadNaha() {
  try {
    const r = await fetch('naha/index.json'); if (!r.ok) return; const j = await r.json(), d = j.dem;
    const dec = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
    DEMR = { x0: d.x0, z0: d.z0, nx: d.nx, nz: d.nz, step: d.step, q: d.q, h: dec(d.h), w: dec(d.w) };
    NAHA.idx = j.tiles; NAHA.size = j.tile; NAHA.sets = [{ dir: 'naha', idx: j.tiles }];
    for (const k in j.anchors) if (WORLD.places[k]) { const a = j.anchors[k]; WORLD.places[k] = [a[0], a[1], a[0], a[1] + 1]; }
    try { const at = await (await fetch('naha/attrs.json')).json(); NAHA.attrs = at.a || {}; NAHA.names = at.n || {}; } catch (e) { NAHA.attrs = {}; NAHA.names = {}; }
    try { const pr = await fetch('pref/index.json'); if (pr.ok) { const pj = await pr.json(); NAHA.sets.push({ dir: 'pref', idx: pj.tiles, group: pj.group || 0, bundles: new Map() }); NAHA.prefReport = pj.report || null; } } catch (e) { /* prefecture tiles not built yet */ }
  } catch (e) { NAHA.idx = null; }
}
function nahaFetch(set, key) {      // prefecture tiles come in bundles of group x group tiles
  if (!set.group) return fetch(set.dir + '/t_' + key + '.json').then((r) => r.json());
  const q = key.split('_').map(Number), bk = Math.floor(q[0] / set.group) + '_' + Math.floor(q[1] / set.group);
  if (!set.bundles.has(bk)) { if (set.bundles.size > 9) set.bundles.delete(set.bundles.keys().next().value); set.bundles.set(bk, fetch(set.dir + '/b_' + bk + '.json').then((r) => r.json())); }
  return set.bundles.get(bk).catch(() => ({})).then((b) => { if (!b[key]) { if (LCOV.idx && LCOV.idx.has(key)) return {}; throw new Error('no tile'); } return b[key]; });
}
function nahaMatFor(cx, cz) { const k = Math.floor(cx / 2) + '_' + Math.floor(cz / 2), a = NAHA.tiles.get('naha:' + k), b = NAHA.tiles.get('pref:' + k); return a && a.mat ? a.mat : b && b.mat ? b.mat : null; }
function nahaHasReal(cx, cz, buildings) { const k = Math.floor(cx / 2) + '_' + Math.floor(cz / 2); for (const s of NAHA.sets) { const e = s.idx[k]; if (e && (!buildings || e[0] > 0)) return true; } return false; }
function nMesh(g, T_) { const m = new T.Mesh(g, bldMat); m.matrixAutoUpdate = false; m.position.set(T_.tx * NAHA.size - OX, 0, T_.tz * NAHA.size - OZ); m.updateMatrix(); g.computeBoundingSphere(); scene.add(m); return m; }
function nGeo(B) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3));
  g.setAttribute('aCol', new T.Float32BufferAttribute(B.c, 3)); g.setAttribute('aInfo', new T.Float32BufferAttribute(B.i, 4)); g.setAttribute('aWall', new T.Float32BufferAttribute(B.w, 4)); return g;
}
const N_GEN = [[.98, .95, .88], [.95, .9, .84], [.9, .95, .97], [1, .93, .9]];
function coverTex(t) {      // what covers the ground, from the aerial photo: grass, trees, bare earth
  const N = 96, px = new Uint8Array(N * N * 4); if (t.data.g) { const b = bytes(t.data.g), S = NAHA.size; for (let i = 0; i < N * N; i++) { let v = b[i >> 2] >> (i & 3) * 2 & 3; if (!v && MARKS.d && markCover((t.tx + (i % N + .5) / N) * S, (t.tz + (Math.floor(i / N) + .5) / N) * S)) { v = 1; b[i >> 2] |= 1 << (i & 3) * 2; } if (v) px[i * 4 + v - 1] = 255; px[i * 4 + 3] = 255; } t.trees = b; }
  const x = new T.DataTexture(px, N, N, T.RGBAFormat); x.magFilter = x.minFilter = T.LinearFilter; x.needsUpdate = true; return x;
}
function buildNahaTile(t) {
  const S = NAHA.size, b = t.data.b || [], A = { p: [], n: [], c: [], i: [], w: [] }, Bq = { p: [], n: [], c: [], i: [], w: [] }, gr = [], hs = [], sA = [], sB = [], cen = [], est = [], foot = []; let p = 0, bi = 0;
  const x0 = t.tx * S, z0 = t.tz * S, look = t.data.s ? bytes(t.data.s) : null, atr = t.set === 'naha' && NAHA.attrs && NAHA.attrs[t.key] || null;
  const shops = new Map(); for (const q of t.data.q || t.data.p || []) { const k = clamp(Math.floor((q[1] - z0) / 16), 0, 47) * 48 + clamp(Math.floor((q[0] - x0) / 16), 0, 47); if (!shops.has(k)) shops.set(k, []); shops.get(k).push(q); }
  const emit = (xs, zs, n, h, fl) => {
    let cx = 0, cz = 0, ar = 0, a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; cx += xs[i]; cz += zs[i]; ar += xs[i] * zs[j] - xs[j] * zs[i]; if (xs[i] < a0) a0 = xs[i]; if (xs[i] > a1) a1 = xs[i]; if (zs[i] < c0) c0 = zs[i]; if (zs[i] > c1) c1 = zs[i]; }
    cx /= n; cz /= n; const gone = t.set === 'naha' && TOWN.roofs.has(t.key + ':' + bi) || markClearsB(xs, zs, n, cx, cz, x0, z0); if (gone) { n = 4; h = 2; fl &= 4; xs = Float32Array.of(cx - 1, cx + 1, cx + 1, cx - 1); zs = Float32Array.of(cz - 1, cz - 1, cz + 1, cz + 1); a0 = cx - 1; a1 = cx + 1; c0 = cz - 1; c1 = cz + 1; ar = 1; } const kb = gone ? null : landB(t.land, xs, zs, n); if (kb && t.set === 'pref' && kb[2] > 2.4) h = kb[2];      // a landmark of its own stands here: keep the entry, bury the block
    const tiled = !gone && h < 9.5 && tileTown(x0 + cx, z0 + cz), has2 = tiled ? 0 : fl & 3, gen = fl & 8, g = heightAt(x0 + cx, z0 + cz) - (gone ? 60 : 0), y0 = g - 2.5, top = g + h, O = has2 ? Bq : A, sg = ar > 0 ? 1 : -1;
    // Neighbours in the data often overlap by a few centimetres, which makes their walls and roofs flicker. Draw every building a little
    // inside its outline and a little taller or shorter, by an amount of its own, so no two surfaces ever share a plane.
    const ins = .03 + hash(t.tx * 131 + bi, t.tz * 17 + n, 57) * .14, y1 = top + hash(t.tx * 53 + bi, t.tz * 29, 58) * .24, rx = new Float32Array(n), rz = new Float32Array(n);
    for (let i = 0; i < n; i++) { const dx = xs[i] - cx, dz = zs[i] - cz, k = Math.max(.6, 1 - ins / (Math.hypot(dx, dz) || 1)); rx[i] = cx + dx * k; rz[i] = cz + dz * k; }
    const box = obb(xs, zs, n), F = { tiled, xs, zs, n, a0, a1, c0, c1, top, gen, gone, g, h, cx, cz, ins, has2, box }; let use = !gen && look ? look[bi * 3 + 2] || 0 : 0; const seen = []; if (use < 3 || use > 13) use = 0;
    if (!gen) for (let c = clamp(Math.floor(c0 / 16), 0, 47); c <= clamp(Math.floor(c1 / 16), 0, 47); c++) for (let a = clamp(Math.floor(a0 / 16), 0, 47); a <= clamp(Math.floor(a1 / 16), 0, 47); a++) for (const q of shops.get(c * 48 + a) || []) if (nahaPip(F, q[0] - x0, q[1] - z0)) { seen.push(q); const u = useOf(q[3]); if (u && (!use || u === 13 || u === 5)) use = u; }
    if (kb && kb[4] && !use) use = kb[4]; const ar_ = landArch(archOf(t, bi, box, h, use, !gen && look ? roofPhoto(look[bi * 3] << 8 | look[bi * 3 + 1]) : null, atr ? atr[bi * 5 + 2] : 0, has2), kb, h, box, has2), tl_ = tiled && (ar_.fam = FAM.TILE, ar_.lift = 0, ar_.wall = [[.93, .9, .82], [.86, .8, .68], [.96, .95, .92]][bi % 3], ar_.top = [.76, .36, .22]), col = ar_.wall, roof = ar_.top; F.fam = ar_.fam; F.lift = ar_.lift; F.wall = col; F.roof = roof; F.use = use; F.biz = seen.length ? seen : null;
    const pitched = !has2 && box.fill > .72 && (F.fam === FAM.TILE || (F.fam === FAM.SHEET && box.hw < 24)), yb = F.lift ? g + F.lift : y0, yr = pitched ? y1 : y1 - (h > 7 ? .7 : h > 3.6 ? .38 : 0);      // flat roofs sit a little below the wall tops, which makes a parapet
    gr.push(g); hs.push(h); est.push(fl & 12); cen.push(cx, cz); (has2 ? sB : sA).push(O.p.length / 3, bi); foot.push(F); bi++;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = rx[i], az = rz[i], bx = rx[j], bz = rz[j]; let nx = (bz - az) * sg, nz = -(bx - ax) * sg; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      O.p.push(ax, yb, az, bx, yb, bz, bx, y1, bz, ax, yb, az, bx, y1, bz, ax, y1, az);
      for (let k = 0; k < 6; k++) { O.n.push(nx, 0, nz); O.c.push(col[0], col[1], col[2]); O.i.push(g, h, 0, 0); O.w.push(0, 0, 0, 0); }
    }
    const cont = Array.from(rx, (v, i) => new T.Vector2(v, rz[i])); if (sg < 0) cont.reverse();
    for (const f of T.ShapeUtils.triangulateShape(cont, [])) for (const q of f) { O.p.push(cont[q].x, yr, cont[q].y); O.n.push(0, 1, 0); O.c.push(roof[0], roof[1], roof[2]); O.i.push(g, h, 0, 0); O.w.push(0, 0, 0, 0); }
    if (F.lift) pilotis(O, F, rx, rz, g, y0);
    if (pitched) { const yt = pitchedRoof(O, box, y1 - .04, roof, F.fam === FAM.TILE, col); if (F.fam === FAM.TILE && hash(bi, t.tz, 125) < .35) shisaOn(O, box.x, yt + .08, box.z, -box.uz, box.ux); } else F.yr = yr;
  };
  t.foot = foot;
  while (p < b.length) { const n = b[p++], h = b[p++] / 10, fl = b[p++], xs = new Float32Array(n), zs = new Float32Array(n); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += b[p++]; z += b[p++]; xs[i] = x / 5; zs[i] = z / 5; } emit(xs, zs, n, h, fl); }
  const real = bi; let tex = null, img = null; const RN = MOBILE ? 512 : 1024, RK = RN / S; t.roads = [];
  /* The ground mask: red is carriageway, green is pavement. In Naha the survey gives the whole street from wall to wall, so the lanes are laid
     into it from the road lines and what is left over beside a main road is its pavement. */
  if (t.data.r || t.data.v && t.data.v.length || LCOV.idx) {
    const cv = document.createElement('canvas'); cv.width = cv.height = RN; const c = cv.getContext('2d', { willReadFrequently: true }), v = t.data.v || t.data.rv || [], L = []; let q = 0; c.lineCap = c.lineJoin = 'round';
    while (q < v.length) { const w = v[q++], m = v[q++], pts = new Float32Array(m * 2); let x = 0, z = 0; for (let i = 0; i < m; i++) { x += v[q++]; z += v[q++]; pts[i * 2] = x / 2; pts[i * 2 + 1] = z / 2; } L.push({ w, pts }); } if (!t.data.r) t.roads = L;
    const draw = (o, w, col) => { const p = o.pts; c.strokeStyle = col; c.lineWidth = Math.max(1.8, w * RK); c.beginPath(); c.moveTo(p[0] * RK, p[1] * RK); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * RK, p[i + 1] * RK); c.stroke(); }, RED = '#f00', GRN = '#0f0';
    if (t.data.r) {
      const im = document.createElement('canvas'); im.width = im.height = S; const ic = im.getContext('2d'), D = ic.createImageData(S, S), r = t.data.r; let o = 0, on = 0; for (let i = 0; i < r.length; i++) { if (on) for (let k = o; k < o + r[i]; k++) { D.data[k * 4 + 1] = 255; D.data[k * 4 + 3] = 255; } o += r[i]; on ^= 1; } ic.putImageData(D, 0, 0); { const V = t.pav = new Uint8Array(384 * 384); for (let j = 0; j < 384; j++) for (let i = 0; i < 384; i++) V[j * 384 + i] = D.data[(j * 2 * S + i * 2) * 4 + 1] ? 1 : 0; } c.drawImage(im, 0, 0, RN, RN);
      c.globalCompositeOperation = 'source-atop'; for (const o of L) if (o.w > 3 && o.w < 8) draw(o, o.w + 5, RED); for (const o of L) if (o.w >= 8) draw(o, o.w + 9, GRN); c.globalCompositeOperation = 'source-over';
    } else { for (const o of L) if (o.w <= 3) draw(o, o.w + 1, GRN); for (const o of L) if (o.w > 3) draw(o, o.w + (o.w >= 8 ? 5.4 : .9), GRN); }
    for (const o of L) if (o.w > 3) draw(o, o.w, RED); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#000'; c.fillRect(0, 0, RN, RN);
    img = c.getImageData(0, 0, RN, RN).data; tex = new T.CanvasTexture(cv); tex.flipY = false; tex.generateMipmaps = false; tex.magFilter = tex.minFilter = T.LinearFilter;
  }
  // Generated infill: where a street already has real buildings around it, fill the empty frontage so towns feel lived in.
  if (t.set === 'pref' && img && real > 3) {
    const CR = 32, GR = S / CR, cnt = new Uint8Array(GR * GR), OC = 8, GO = S / OC, occ = new Uint8Array(GO * GO); let made = 0;
    for (let i = 0; i < real; i++) { const a = clamp(Math.floor(cen[i * 2] / CR), 0, GR - 1), c = clamp(Math.floor(cen[i * 2 + 1] / CR), 0, GR - 1); if (cnt[c * GR + a] < 250) cnt[c * GR + a]++; }
    for (const f of foot) for (let c = Math.max(0, Math.floor(f.c0 / OC)); c <= Math.min(GO - 1, Math.floor(f.c1 / OC)); c++) for (let a = Math.max(0, Math.floor(f.a0 / OC)); a <= Math.min(GO - 1, Math.floor(f.a1 / OC)); a++) occ[c * GO + a] = 1;
    const around = (x, z) => { const gx = Math.floor(x / CR), gz = Math.floor(z / CR); let s = 0; for (let c = gz - 1; c <= gz + 1; c++) for (let a = gx - 1; a <= gx + 1; a++) if (a >= 0 && c >= 0 && a < GR && c < GR) s += cnt[c * GR + a]; return s; };
    const road = (x, z) => { const u = Math.floor(x * RK), v = Math.floor(z * RK); return u < 0 || v < 0 || u >= RN || v >= RN ? 255 : Math.max(img[(v * RN + u) * 4], img[(v * RN + u) * 4 + 1]); };
    for (const rd of t.roads) {
      if (rd.w < 4 || rd.w > 12) continue; const pts = rd.pts; let carry = 6;
      for (let i = 0; i + 1 < pts.length / 2 && made < 320; i++) {
        const ax = pts[i * 2], az = pts[i * 2 + 1], dx = pts[i * 2 + 2] - ax, dz = pts[i * 2 + 3] - az, L = Math.hypot(dx, dz); if (L < .5) continue; const ux = dx / L, uz = dz / L; let s = carry;
        for (; s < L; s += 12) for (const side of [-1, 1]) {
          const off = rd.w / 2 + 6, x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side; if (x < 7 || z < 7 || x > S - 7 || z > S - 7 || around(x, z) < 3 || markClears(x0 + x, z0 + z)) continue;
          const oa = Math.floor(x / OC), oc = Math.floor(z / OC); let busy = false; for (let c = oc - 1; c <= oc + 1 && !busy; c++) for (let a = oa - 1; a <= oa + 1; a++) if (a >= 0 && c >= 0 && a < GO && c < GO && occ[c * GO + a]) busy = true; if (busy) continue;
          const r1 = hash(t.tx * 131 + Math.floor(x), t.tz * 71 + Math.floor(z), 40), hw = 3.2 + r1 * 1.6, hd = 2.7 + hash(Math.floor(x), Math.floor(z), 41) * 1.3, nx = -uz * side, nz = ux * side;
          if (road(x + ux * hw, z + uz * hw) > 90 || road(x - ux * hw, z - uz * hw) > 90 || road(x + nx * hd, z + nz * hd) > 90 || road(x, z) > 90) continue;
          emit(Float32Array.of(x + ux * hw + nx * hd, x - ux * hw + nx * hd, x - ux * hw - nx * hd, x + ux * hw - nx * hd), Float32Array.of(z + uz * hw + nz * hd, z - uz * hw + nz * hd, z - uz * hw - nz * hd, z + uz * hw - nz * hd), 4, 3.3 + hash(Math.floor(x), Math.floor(z), 42) * (r1 > .78 ? 6 : 2.2), 12);
          occ[oc * GO + oa] = 1; made++;
        }
        carry = s - L;
      }
    }
    t.generated = made;
  }
  t.ground = gr; t.heights = hs; t.est = est; t.foot = foot;
  const cg = new Array(48 * 48);      // collision grid, 16 m cells
  foot.forEach((f, fi) => { for (let c = clamp(Math.floor(f.c0 / 16), 0, 47); c <= clamp(Math.floor(f.c1 / 16), 0, 47); c++) for (let a = clamp(Math.floor(f.a0 / 16), 0, 47); a <= clamp(Math.floor(f.a1 / 16), 0, 47); a++) (cg[c * 48 + a] || (cg[c * 48 + a] = [])).push(fi); }); t.cg = cg;
  t.pois = (t.data.p || []).map((q) => ({ t, x: q[0], z: q[1], id: (Math.imul(q[0], 73856093) ^ Math.imul(q[1], 19349663) ^ String(q[2]).length) >>> 0, full: String(q[2]), name: String(q[2]).slice(0, 28), cat: catWords(q[3]), fine: q[6] || '', web: q[7] || '',
    addr: String(q[4] || '').replace(/\s*〒\s*$/, ''), tel: String(q[5] || ''), sp: null }));
  for (let i = 0; i < t.pois.length; i++) { const q = t.pois[i], k = kitchenOf(q.full, String((t.data.p[i] || [])[3] || ''), q.fine); q.kind = k[0]; q.chain = k[1]; if (q.kind && q.kind !== 'arcade') q.cat = SHOP[q.kind].label.split(' ')[0].toLowerCase(); }      // shops, restaurants and other named places
  if (t.set === 'pref') { konbiniPois(t); townPois(t); }
  t.foot = foot; t.cg = cg;
  for (const [O, s] of [[A, sA], [Bq, sB]]) for (let q = 0; q < s.length; q += 2) {      // now that neighbours are known: tell every wall its bays and storeys
    const v0 = s[q], fi = s[q + 1], f = foot[fi], end = q + 2 < s.length ? s[q + 2] : O.p.length / 3; nahaWalls1(t, fi);
    for (let v = v0; v < end; v++) { O.i[v * 4 + 2] = f.st.st; O.i[v * 4 + 3] = f.st.sid; }
    f.walls.forEach((w, i) => { if (!w) return; for (let k = 0; k < 6; k++) { const o = (v0 + i * 6 + k) * 4; O.w[o] = k === 0 || k === 3 || k === 5 ? 0 : w.L; O.w[o + 1] = w.L; O.w[o + 2] = w.code; O.w[o + 3] = w.fc; O.i[o] = w.base; O.i[o + 1] = w.hw; } });
  }
  if (A.p.length) { t.meshA = nMesh(nGeo(A), t); t.meshA.userData = { t, s: sA }; } if (Bq.p.length) { t.meshB = nMesh(nGeo(Bq), t); t.meshB.userData = { t, s: sB }; }
  const nm = t.set === 'naha' && NAHA.names && NAHA.names[t.key]; t.labels = [];      // names recorded in the city model (schools, stations, post offices...)
  if (nm) for (const k in nm) { const i = +k; if (!(i < gr.length) || foot[i].gone) continue; const sp = textSprite([String(nm[k]).slice(0, 24)], { w: 512, h: 96, stroke: '#ffb23e' }); sp.userData.w = [x0 + cen[i * 2], gr[i] + hs[i] + 5, z0 + cen[i * 2 + 1]]; sp.visible = false; scene.add(sp); t.labels.push(sp); }
  if (tex) {
    t.tex = tex; t.mat = new T.ShaderMaterial({ uniforms: Object.assign({}, nearMat.uniforms, { uRoad: { value: tex }, uRoadRect: { value: new T.Vector3(x0 - OX, z0 - OZ, S) }, uPx: { value: 1 / RN }, uCover: { value: (t.cover = coverTex(t)) }, uLand: { value: (t.landT = landTex(t)) } }), vertexShader: nearMat.vertexShader, fragmentShader: nearMat.fragmentShader, defines: { HAS_ROAD: 1 } });
    for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) { const ch = nearChunks.get((t.tx * 2 + a) + ',' + (t.tz * 2 + c)); if (ch && ch.mesh && (t.set === 'naha' || ch.mesh.material === nearMat)) ch.mesh.material = t.mat; }
  }
  if (!(t.set === 'pref' && NAHA.sets[0].idx[t.key])) t.pond = pondMesh(t);
  t.clq = 0; t.infra = t.data.u || null; t.data = null; t.state = 3; if (t.set === 'pref') instDirty = true;
}
function nahaPip(f, x, z) { let inside = false; const xs = f.xs, zs = f.zs; for (let i = 0, j = f.n - 1; i < f.n; j = i++) if ((zs[i] > z) !== (zs[j] > z) && x < (xs[j] - xs[i]) * (z - zs[i]) / (zs[j] - zs[i]) + xs[i]) inside = !inside; return inside; }
/* is this spot inside a building, below its roof? */
const NB = .6 * PS;      // how much room you need beside a wall
function nahaBlocked(x, z, y, blocksOnly) {      // blocksOnly leaves out the landmarks, which the collider handles
  if (!blocksOnly && MARKS.solids.length && markBlocked(x, z, y)) return true;
  const S = NAHA.size, tx = Math.floor(x / S), tz = Math.floor(z / S), k = tx + '_' + tz, lx = x - tx * S, lz = z - tz * S, ci = Math.floor(lz / 16) * 48 + Math.floor(lx / 16);
  for (const set of NAHA.sets) {
    const t = NAHA.tiles.get(set.dir + ':' + k), a = t && t.cg && t.cg[ci]; if (!a) continue;
    for (const fi of a) { const f = t.foot[fi]; if (lx < f.a0 - NB || lx > f.a1 + NB || lz < f.c0 - NB || lz > f.c1 + NB || y > f.top) continue; if (nahaPip(f, lx, lz) || nahaPip(f, lx + NB, lz) || nahaPip(f, lx - NB, lz) || nahaPip(f, lx, lz + NB) || nahaPip(f, lx, lz - NB)) return true; }
  }
  return false;
}
function buildNahaLod2(t) {
  const O = { p: [], n: [], c: [], i: [], w: [] }, s2 = [];
  for (const e of t.m2) {
    if (t.foot[e.i] && (t.foot[e.i].gone || t.foot[e.i].tiled)) continue;
    const v0 = O.p.length / 3; s2.push(v0, e.i);
    const fi = e.i, f = t.foot[fi], g = t.ground[fi], h = t.heights[fi], v = e.v, pal = f && f.wall || N_PAL[fi % N_PAL.length], groups = [], ups = [];
    for (const pl of e.p) {
      let c = pal; if (pl[0] >= 0) { const q = hex3(pl[0]), m = Math.max(q[0], q[1], q[2], .01), k = Math.min(1.45, .82 / m + .35); c = [Math.min(1, q[0] * k), Math.min(1, q[1] * k), Math.min(1, q[2] * k)]; }
      const cw = pl[0] >= 0 ? [lerp(c[0], pal[0], .72), lerp(c[1], pal[1], .72), lerp(c[2], pal[2], .72)] : c;      // walls: the photographed colour, brightened towards the paint of this kind of building
      for (let k = 1; k + 2 < pl.length + 0; k += 3) {
        const a = pl[k] * 3, b = pl[k + 1] * 3, d = pl[k + 2] * 3;
        const ax = v[a] / 10, ay = g + v[a + 1] / 10, az = v[a + 2] / 10, bx = v[b] / 10, by = g + v[b + 1] / 10, bz = v[b + 2] / 10, dx = v[d] / 10, dy = g + v[d + 1] / 10, dz = v[d + 2] / 10;
        let nx = (by - ay) * (dz - az) - (bz - az) * (dy - ay), ny = (bz - az) * (dx - ax) - (bx - ax) * (dz - az), nz = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); const l = Math.hypot(nx, ny, nz); if (l < 1e-6) continue;
        nx /= l; ny /= l; nz /= l; if (ny < -.5) { nx = -nx; ny = -ny; nz = -nz; }
        const vi = O.p.length / 3; O.p.push(ax, ay, az, bx, by, bz, dx, dy, dz); for (let q = 0; q < 3; q++) { O.n.push(nx, ny, nz); if (Math.abs(ny) < .3) O.c.push(cw[0], cw[1], cw[2]); else O.c.push(c[0], c[1], c[2]); O.i.push(g, h, 0, 0); O.w.push(0, 0, 0, 0); }
        if (ny > .8) ups.push([ax, az, bx, bz, dx, dz, (ay + by + dy) / 3]);
        if (!f || Math.abs(ny) > .3) continue;      // an upright triangle: find the flat wall it belongs to
        const hl = Math.hypot(nx, nz), hx = nx / hl, hz = nz / hl; let G = null;
        for (const q of groups) if (Math.abs(q.hx * hx + q.hz * hz) > .9994 && Math.abs(q.hx * ax + q.hz * az - q.d) < .2) { G = q; break; }
        if (!G) groups.push(G = { hx, hz, d: hx * ax + hz * az, tris: [] });
        const tx = -G.hz, tz = G.hx; G.tris.push([tx * ax + tz * az, ay, tx * bx + tz * bz, by, tx * dx + tz * dz, dy, vi]);
      }
    }
    if (!f) continue; const walls = [];
    for (const G of groups) {
      const tx = -G.hz, tz = G.hx; for (const q of G.tris) { q.lo = Math.min(q[0], q[2], q[4]); q.hi = Math.max(q[0], q[2], q[4]); } G.tris.sort((a, b) => a.lo - b.lo);
      let run = null; const runs = []; for (const q of G.tris) { if (run && q.lo <= run.hi + .4) { run.tris.push(q); run.hi = Math.max(run.hi, q.hi); } else runs.push(run = { lo: q.lo, hi: q.hi, tris: [q] }); }
      for (const r of runs) {      // one stretch of wall
        const L = r.hi - r.lo; if (L < 1.5) continue; let y0 = 1e9, y1 = -1e9; for (const q of r.tris) for (let k = 1; k < 6; k += 2) { if (q[k] < y0) y0 = q[k]; if (q[k] > y1) y1 = q[k]; }
        let top = y1; const mid = (y0 + y1) / 2; for (const q of r.tris) for (let k = 1; k < 6; k += 2) if (q[k] > mid && q[k] < top) top = q[k];      // under a gable, stop at the eaves
        const mu = r.lo + L / 2, px = G.hx * G.d + tx * mu, pz = G.hz * G.d + tz * mu, inA = nahaPip(f, px + G.hx * .6, pz + G.hz * .6), inB = nahaPip(f, px - G.hx * .6, pz - G.hz * .6);
        const sg = inA !== inB ? (inA ? -1 : 1) : ((px - f.cx) * G.hx + (pz - f.cz) * G.hz < 0 ? -1 : 1), nx = G.hx * sg, nz = G.hz * sg;      // which way is outside
        let base = g, upper = 0; if (y0 > g + 1.2) { base = y0; upper = 1; }
        const o = nahaOther(t, fi, px + nx * .8, pz + nz * .8); if (o) { if (o > top - 2) continue; if (o > base) { base = o; upper = 1; } }
        const hw = top - base; if (hw < 1.6) continue;
        walls.push({ ax: G.hx * G.d + tx * r.lo, az: G.hz * G.d + tz * r.lo, ux: tx, uz: tz, nx, nz, L, base, hw, upper, floors: clamp(Math.round(hw / 3), 1, 40), cls: 1, lo: r.lo, tris: r.tris });
      }
    }
    roofClutter(O, t, fi, (x, z) => { let y = null; for (const q of ups) { const a = (x - q[2]) * (q[1] - q[3]) - (q[0] - q[2]) * (z - q[3]), b = (x - q[4]) * (q[3] - q[5]) - (q[2] - q[4]) * (z - q[5]), c = (x - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (z - q[1]); if (!((a < 0 || b < 0 || c < 0) && (a > 0 || b > 0 || c > 0)) && (y === null || q[6] > y)) y = q[6]; } return y !== null && y > g + 2.4 ? y : null; }, 1);
    f.walls2 = walls; f.st2 = nahaStyle(t, fi, walls); f.deco2 = null;
    for (let q = v0, end = O.p.length / 3; q < end; q++) { O.i[q * 4 + 2] = f.st2.st; O.i[q * 4 + 3] = f.st2.sid; }
    for (const w of walls) for (const q of w.tris) { for (let k = 0; k < 3; k++) { const o = (q[6] + k) * 4; q[k * 2] -= w.lo; O.w[o] = q[k * 2]; O.w[o + 1] = w.L; O.w[o + 2] = w.code; O.w[o + 3] = w.fc; O.i[o] = w.base; O.i[o + 1] = w.hw; } }
  }
  t.m2 = null; t.m2s = 3; if (O.p.length) { t.mesh2 = nMesh(nGeo(O), t); t.mesh2.userData = { t, s: s2 }; }
}
/* Rooftop things are added after the tile itself, a few milliseconds a frame, in 256 m squares that hide once the haze has taken them. */
function clutterStep(t) {
  const N = 3, C = NAHA.size / N, t0 = performance.now(); if (!t.clB) t.clB = Array.from({ length: N * N }, () => ({ p: [], n: [], c: [], i: [], w: [] }));
  while (t.clq < t.foot.length && performance.now() - t0 < 3) { const i = t.clq++, f = t.foot[i]; if (f.yr === undefined || f.has2) continue; roofClutter(t.clB[clamp(Math.floor(f.cz / C), 0, N - 1) * N + clamp(Math.floor(f.cx / C), 0, N - 1)], t, i, () => f.yr, 0); }
  if (t.clq >= t.foot.length) { t.cl = []; t.clB.forEach((B, k) => { if (!B.p.length) return; const m = nMesh(nGeo(B), t); m.visible = false; m.userData.at = [(t.tx + (k % N + .5) / N) * NAHA.size, (t.tz + (Math.floor(k / N) + .5) / N) * NAHA.size]; t.cl.push(m); }); t.clB = null; t.clq = -1; }
}
function dropNahaTile(t) { dropStream(t); for (const m of [t.meshA, t.meshB, t.mesh2, ...(t.cl || [])]) if (m) { scene.remove(m); m.geometry.dispose(); } if (t.tex) t.tex.dispose(); if (t.cover) t.cover.dispose(); if (t.landT) t.landT.dispose(); if (t.pond) { scene.remove(t.pond); t.pond.geometry.dispose(); } if (t.mat) t.mat.dispose(); if (t.labels) for (const l of t.labels) { scene.remove(l); l.material.map.dispose(); l.material.dispose(); } if (t.pois) for (const q of t.pois) if (q.sp) { scene.remove(q.sp); q.sp.material.map.dispose(); q.sp.material.dispose(); q.sp = null; } }
function syncNaha() { for (const t of NAHA.tiles.values()) { for (const m of t.stream || []) m.position.set(t.tx * NAHA.size - OX, 0, t.tz * NAHA.size - OZ); for (const m of [t.meshA, t.meshB, t.mesh2, ...(t.cl || [])]) if (m) { m.position.set(t.tx * NAHA.size - OX, 0, t.tz * NAHA.size - OZ); m.updateMatrix(); } if (t.pond) { t.pond.position.set(t.tx * NAHA.size - OX, 0, t.tz * NAHA.size - OZ); t.pond.updateMatrix(); } if (t.mat) t.mat.uniforms.uRoadRect.value.set(t.tx * NAHA.size - OX, t.tz * NAHA.size - OZ, NAHA.size); } NAHA.poiT = 0; }
function dropPoi(q) { if (q.sp) { scene.remove(q.sp); q.sp.material.map.dispose(); q.sp.material.dispose(); q.sp = null; } }
function updateNaha(px, pz, budget) {
  if (!NAHA.idx) return; const S = NAHA.size, R = U.uRing.value.z + 80, L2 = MOBILE ? 190 : 290; let built = 0, slow = 0;
  for (let tz = Math.floor((pz - R) / S); tz <= Math.floor((pz + R) / S); tz++) for (let tx = Math.floor((px - R) / S); tx <= Math.floor((px + R) / S); tx++) {
    const key = tx + '_' + tz;
    for (const set of NAHA.sets) {
      const id = set.dir + ':' + key; if (!set.idx[key] || NAHA.tiles.has(id)) continue;
      const t = { key, set: set.dir, l2: !!set.idx[key][1], tx, tz, state: 1, m2s: 0 }; NAHA.tiles.set(id, t);
      Promise.all([nahaFetch(set, key), set.dir === 'naha' && NAHA.sets[1] && NAHA.sets[1].idx[key] ? nahaFetch(NAHA.sets[1], key).catch(() => null) : null, landFetch(key)]).then(([d, m, L]) => { t.land = L; if (m) d = Object.assign({}, d, { s: m.ns, q: m.p, g: m.g, rv: m.v }); t.data = Object.assign({}, d); t.state = 2; }).catch(() => { t.state = -1; });
    }
  }
  for (const [key, t] of NAHA.tiles) {
    const d = Math.hypot(px - (t.tx + .5) * S, pz - (t.tz + .5) * S);
    if (d > R + 1500) { dropNahaTile(t); NAHA.tiles.delete(key); continue; }
    if (t.state === 2 && built < budget) { buildNahaTile(t); built++; }
    if (t.state !== 3) continue;
    if (t.clq >= 0 && !slow) { clutterStep(t); slow = 1; } if (t.cl) for (const m of t.cl) m.visible = Math.hypot(m.userData.at[0] - px, m.userData.at[1] - pz) < (MOBILE ? 330 : 470);
    if (t.labels) for (const l of t.labels) { const w = l.userData.w, dd = Math.hypot(w[0] - px, w[2] - pz); l.visible = dd < 700; if (l.visible) { const s = clamp(dd * .09, 2.4, 60); l.scale.set(s * l.userData.aspect * .45, s * .45, 1); l.position.set(w[0] - OX, w[1] + s * .3, w[2] - OZ); } }
    const d2 = Math.hypot(Math.max(t.tx * S - px, 0, px - (t.tx + 1) * S), Math.max(t.tz * S - pz, 0, pz - (t.tz + 1) * S));      // 0 while you are inside the tile
    if (t.l2 && t.m2s === 0 && d2 < L2) { t.m2s = 1; fetch(t.set + '/m_' + t.key + '.json').then((r) => r.json()).then((m) => { t.m2 = m; t.m2s = 2; }).catch(() => { t.m2s = -1; }); }
    if (t.m2s === 2 && built < budget) { buildNahaLod2(t); built++; }
    const show2 = !!t.mesh2 && d2 < L2 + (t.show2 ? 150 : 0); t.show2 = show2; if (t.mesh2) t.mesh2.visible = show2; if (t.meshB) t.meshB.visible = !show2;
  }
  // business labels: the nearest ones get a sign, re-chosen a few times a second
  const PR = MOBILE ? 55 : 70, PN_ = MOBILE ? 14 : 24;      // business signs only show when you are right there
  if (!(NAHA.poiT-- > 0)) {
    NAHA.poiT = 18; const c = [], food = [], KR = MOBILE ? 240 : 330;
    for (const t of NAHA.tiles.values()) if (t.pois) for (const q of t.pois) { q.dd = Math.hypot(q.x - px, q.z - pz); if (q.dd < PR && !q.mute) c.push(q); else dropPoi(q); if (q.kind && q.dd < KR) food.push(q); }
    c.sort((a, b) => a.dd - b.dd);
    c.forEach((q, i) => { if (i >= PN_) dropPoi(q); else if (!q.sp) { q.sp = textSprite(q.cat ? [q.name, q.cat] : [q.name], { w: 384, h: q.cat ? 96 : 72, stroke: q.kind ? '#ff4fa3' : '#19c8ff' }); q.sp.userData.q = q; if (q.lx === undefined) q.y = heightAt(q.x, q.z) + 4.2; scene.add(q.sp); } });
    NAHA.poiShown = c.slice(0, PN_); updateShops(food);
  }
  if (NAHA.poiShown) for (const q of NAHA.poiShown) if (q.sp) { const dd = Math.hypot(q.x - px, q.z - pz), s = clamp(dd * .05, 1.2, 14); q.sp.scale.set(s * q.sp.userData.aspect * .5, s * .5, 1); q.sp.position.set((q.lx === undefined ? q.x : q.lx) - OX, q.y + s * .25, (q.lz === undefined ? q.z : q.lz) - OZ); }
}
function nahaReady(px, pz) { if (!NAHA.idx) return true; for (const t of NAHA.tiles.values()) if (t.state === 1 || t.state === 2 || t.m2s === 1 || t.m2s === 2) return false; return true; }

/* tap a building: what the survey recorded about it */
const _ray = new T.Raycaster(), _nd = new T.Vector2();
const N_STRUCT = { 601: 'wood', 602: 'steel-reinforced concrete', 603: 'reinforced concrete', 604: 'steel frame', 605: 'light steel frame', 606: 'brick, block or stone', 610: 'non-wood' };
function nahaPick(cx, cy) {
  if (!NAHA.idx) return null; _nd.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); _ray.setFromCamera(_nd, camera); _ray.far = 900;
  const sps = []; if (NAHA.poiShown) for (const q of NAHA.poiShown) if (q.sp) sps.push(q.sp);      // a sign: the place card
  const sh = _ray.intersectObjects(sps, false)[0]; if (sh && sh.object.userData.q) return { poi: sh.object.userData.q };
  const ms = []; for (const t of NAHA.tiles.values()) for (const m of [t.meshA, t.meshB, t.mesh2]) if (m && m.visible) ms.push(m);
  for (const k of SHOP_KINDS) if (INST['shop_' + k].mesh.count) ms.push(INST['shop_' + k].mesh);
  const hit = _ray.intersectObjects(ms, false)[0]; if (hit && hit.object.isInstancedMesh) { const q = hit.object.userData.q && hit.object.userData.q[hit.instanceId]; return q ? { poi: q } : null; }
  if (!hit || !hit.object.userData.s) return null;
  const ud = hit.object.userData, s = ud.s, v = hit.faceIndex * 3; let lo = 0, hi = s.length / 2 - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (s[mid * 2] <= v) lo = mid; else hi = mid - 1; }
  const bi = s[lo * 2 + 1], t = ud.t;
  if (t.est[bi] & 8) return { title: 'Filler house', text: 'Generated to fill an empty street front. No real building is recorded here.' };
  const ff = t.foot[bi], kind = ff && !ff.hut && FAM_NAME[ff.fam] || 'Building';
  if (t.set !== 'naha') return { title: kind, text: t.heights[bi].toFixed(1) + ' m tall' + (t.est[bi] ? ' (estimated: no height on record)' : '') + '. Source: Overture Maps.' };
  const a = (NAHA.attrs && NAHA.attrs[t.key]) || [], o = bi * 5, name = NAHA.names && NAHA.names[t.key] && NAHA.names[t.key][bi];
  const bits = [t.heights[bi].toFixed(1) + ' m tall'];
  if (a[o + 1] > 0) bits.push(a[o + 1] + ' floors'); if (N_STRUCT[a[o + 2]]) bits.push(N_STRUCT[a[o + 2]]); if (a[o + 3] > 0) bits.push('floor area ' + a[o + 3].toLocaleString('en') + ' m²'); if (a[o + 4] > 0) bits.push('surveyed ' + a[o + 4]);
  return { title: name ? String(name) : kind, text: bits.join(' · ') + '. Source: Project PLATEAU.' };
}

function catWords(c) { c = String(c || '').replace(/_/g, ' ').replace(/^b2b /, ''); if (c.length > 26) c = c.split(/ (?:and|or) /)[0]; return c; }
