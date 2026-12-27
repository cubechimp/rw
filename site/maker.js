/* The islander maker: choose a face, hair and clothes before you set off, or later from the bag. */
const MK = { on: false, from: '', tab: 0, me: null, scene: null, cam: null, yaw: Math.PI + .35, zoom: 0, t: 0, drag: null, queue: [], act: 0 };
const mkHex = (c) => '#' + c.toString(16).padStart(6, '0');
const MK_TABS = [['Face', [['Skin', 0, SKINS], ['Eyes', 1, EYES], ['Eye colour', 2, EYEC], ['Eyebrows', 3, BROWS], ['Nose', 4, NOSES], ['Mouth', 5, MOUTHS], ['Cheeks', 6, CHEEKS]]], ['Hair', [['Style', 7, HAIRS], ['Colour', 8, HAIRC]]], ['Top', [['Style', 9, TOPS], ['Print', 10, PRINTS], ['Colours', 11, TOPC]]], ['Bottoms', [['Style', 12, BOTS], ['Colour', 13, BOTC], ['Shoes', 14, SHOES], ['Shoe colour', 15, SHOEC]]], ['Rides', []]];
function makerScene() {
  if (MK.scene) return; const s = MK.scene = new T.Scene(); MK.cam = new T.PerspectiveCamera(24, 1, .1, 60);
  const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 v;void main(){float d=distance(v,vec2(.32,.55));vec3 c=mix(vec3(.99,.95,.84),vec3(.55,.84,.87),smoothstep(.0,.95,d));gl_FragColor=vec4(c,1.);}' })); bg.frustumCulled = false; bg.renderOrder = -10; s.add(bg);
  const fl = new T.Mesh(merge([part(gCyl(1.05, 1.05, .08, 48), 0xf3e2b8, { p: [0, -.04, 0] }), part(gCyl(1.16, 1.20, .07, 48), 0xe08a6a, { p: [0, -.09, 0] })]), objMat); s.add(fl);
}
function makerSwap() { const old = MK.me, ph = old ? old.userData.a.ph : 0; MK.me = makeIslander(S.color, S.av); MK.me.scale.setScalar(1); MK.scene.add(MK.me); MK.me.rotation.order = 'YXZ'; MK.me.userData.a.ph = ph; setGear(MK.me, [0, 0, 0]); dropIslander(old); }
function openMaker(from) {
  makerScene(); MK.from = from; MK.on = true; MK.back = S.av; if (!S.av) S.av = AV(S.look).slice(); S.av = avFix(S.av); MK.yaw = Math.PI + .35; MK.t = 0; MK.tab = 0;
  $('#maker').hidden = false; $('#title').hidden = true; $('#hud').hidden = true; $('#mkDone').textContent = from === 'start' ? 'Start playing' : 'Done'; modalOpen = true; makerSwap(); makerTabs(); makerName();
}
function closeMaker() {
  MK.on = false; MK.queue.length = 0; $('#maker').hidden = true; modalOpen = false; dropIslander(MK.me); MK.me = null; camera.clearViewOffset(); rebuildMe(); U.uSunDir.value.copy(MK.sun); save(); lastFrame = performance.now(); renderer.setViewport(0, 0, innerWidth, innerHeight);
  if (MK.from === 'start') { startGame(); } else if (MK.from === 'title') { $('#title').hidden = false; refreshTitle(); } else $('#hud').hidden = false;
}
function makerName() { $('#mkName').firstChild.textContent = nickOf(S.name); }
function makerTabs() {
  const t = $('#mkTabs'); t.textContent = ''; MK_TABS.forEach(([n], i) => t.append(el('button', { role: 'tab', 'aria-selected': String(i === MK.tab), on: { click: () => { MK.tab = i; makerTabs(); $('#mkBody').scrollTop = 0; } } }, n))); makerBody();
}
function mkSet(k, i) { S.av[k] = i; if (k >= 9 && k <= 11) MK.act = 1.2; makerSwap(); makerBody(); }
function makerBody() {
  const b = $('#mkBody'), top = b.scrollTop; b.textContent = ''; MK.queue.length = 0;
  if (MK.tab === 4) { b.append(el('h3', null, 'Colour of your bike, boat, kart, car and plane')); const row = el('div', { class: 'mkCols' }); DATA.shirts.forEach((c, i) => row.append(el('button', { class: 'mkCol', style: 'background:' + mkHex(c), 'aria-label': 'Ride colour ' + (i + 1), 'aria-pressed': String(i === S.color), on: { click: () => { S.color = i; makerSwap(); makerBody(); } } }))); b.append(row); return; }
  for (const [name, k, L] of MK_TABS[MK.tab][1]) {
    if (k === 11 && 0) continue; b.append(el('h3', null, name)); const colour = typeof L[0] !== 'string', row = el('div', { class: colour ? 'mkCols' : 'mkGrid' });
    L.forEach((v, i) => {
      const on = String(S.av[k] === i), click = () => mkSet(k, i);
      if (colour) { const c = Array.isArray(v) ? `radial-gradient(circle at 50% 50%,${mkHex(v[1])} 0 22%,${mkHex(v[2])} 23% 38%,${mkHex(v[0])} 40%)` : mkHex(v); row.append(el('button', { class: 'mkCol', style: 'background:' + c, 'aria-label': name + ' ' + (i + 1), 'aria-pressed': on, on: { click } })); return; }
      const cv = document.createElement('canvas'); cv.width = cv.height = 96; row.append(el('button', { class: 'mkOpt', 'aria-pressed': on, on: { click } }, cv, v)); MK.queue.push([cv, k, i]);
    }); b.append(row);
  }
  b.scrollTop = top;
}
/* little pictures of every choice, on your own islander */
let mkRT = null, mkBuf = null, mkThumb = null;
function makerThumb([cv, k, i]) {
  const a = S.av.slice(); a[k] = i; const c = cv.getContext('2d');
  if (k === 10) { const im = PRINT_SMALL[i] || (PRINT_SMALL[i] = (() => { const q = document.createElement('canvas'); q.width = q.height = 96; const d = q.getContext('2d'); d.drawImage(printTex(i).image, 0, 0, 512, 512, 0, 0, 96, 96); return d.getImageData(0, 0, 96, 96); })()), o = c.createImageData(96, 96), C = TOPC[a[11]].map(hex3); for (let p = 0; p < o.data.length; p += 4) { const r = im.data[p] / 255, g = im.data[p + 1] / 255, b = im.data[p + 2] / 255, z = Math.max(0, 1 - r - g - b); for (let q = 0; q < 3; q++) o.data[p + q] = (C[0][q] * z + C[1][q] * r + C[2][q] * g + C[3][q] * b) * 255; o.data[p + 3] = 255; } c.putImageData(o, 0, 0); return; }
  if (!mkRT) { mkRT = new T.WebGLRenderTarget(192, 192); mkBuf = new Uint8Array(192 * 192 * 4); mkThumb = { s: new T.Scene(), c: new T.PerspectiveCamera(20, 1, .1, 30), cv: document.createElement('canvas') }; mkThumb.s.background = new T.Color(0xdff0f2); mkThumb.cv.width = mkThumb.cv.height = 192; }
  const g = makeIslander(S.color, a); g.scale.setScalar(1); mkThumb.s.add(g); g.rotation.order = 'YXZ'; for (let q = 0; q < 2; q++) poseIslander(g, 'land', 'jetski', false, 1, 0, { dt: .05 }); g.userData.parts.face.material.uniforms.uFace.value = 0; g.userData.parts.blob.visible = false; g.rotation.y = k === 7 ? Math.PI + .75 : k < 7 ? Math.PI + (k === 4 ? .5 : 0) : Math.PI + .4;
  const V = k < 7 ? [1.56, k === 5 || k === 4 ? .32 : .44] : k === 7 ? [1.56, .82] : k === 9 ? [1.03, .92] : k === 12 ? [.55, 1.0] : [.12, .55]; if (k === 4) V[0] = 1.53; if (k === 5) V[0] = 1.49; const cam2 = mkThumb.c, d = V[1] / 2 / Math.tan(10 * Math.PI / 180); cam2.position.set(0, V[0] + (k === 14 ? .5 : .03), d); cam2.lookAt(0, V[0], 0);
  renderer.setRenderTarget(mkRT); renderer.render(mkThumb.s, cam2); renderer.readRenderTargetPixels(mkRT, 0, 0, 192, 192, mkBuf); renderer.setRenderTarget(null); dropIslander(g);
  const x = mkThumb.cv.getContext('2d'), im = x.createImageData(192, 192); for (let y = 0; y < 192; y++) im.data.set(mkBuf.subarray((191 - y) * 768, (192 - y) * 768), y * 768); for (let p = 3; p < im.data.length; p += 4) im.data[p] = 255; x.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(mkThumb.cv, 0, 0, 96, 96);
}
const PRINT_SMALL = [];
function makerLight() { if (!MK.sun) MK.sun = new T.Vector3(); MK.keep = [U.uFogDist.value, U.uNight.value]; U.uFogDist.value = 1e6; U.uNight.value = 0; U.uAmbSky.value.set(.60, .63, .68); U.uAmbGnd.value.set(.50, .46, .44); U.uSunCol.value.set(.50, .47, .42); }
function makerFrame(dt) {
  MK.t += dt; MK.act = Math.max(0, MK.act - dt); if (!MK.sunSaved) { MK.sun = U.uSunDir.value.clone(); MK.sunSaved = true; } makerLight(); U.uSunDir.value.set(-.45, .62, .64).normalize();
  const face = MK.tab < 2, z = MK.zoom = lerp(MK.zoom, face ? 1 : 0, Math.min(1, dt * 6)), g = MK.me; if (!MK.drag) MK.yaw += Math.sin(MK.t * .7) * .0; g.position.set(0, 0, 0); g.rotation.y = MK.yaw; poseIslander(g, 'land', 'jetski', false, MK.t, 0, { dt, emote: MK.act > 0 ? [3, 1.2 - MK.act] : null }); g.rotation.y = MK.yaw + (g.rotation.y - MK.yaw) * .4;
  const r = $('#mkView').getBoundingClientRect(), w = Math.max(80, r.width), h = Math.max(80, r.height), c = MK.cam, ty = lerp(.94, 1.52, z), span = lerp(2.45, 1.12, z) * Math.max(1, h / w * .62), d = span / 2 / Math.tan(12 * Math.PI / 180); c.aspect = innerWidth / innerHeight; c.fov = 24 * 1; const full = 2 * Math.atan(Math.tan(12 * Math.PI / 180) * innerHeight / h) * 180 / Math.PI; c.fov = full; c.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (r.left + w / 2), innerHeight / 2 - (r.top + h / 2), innerWidth, innerHeight); c.position.set(0, ty + d * .06, d); c.lookAt(0, ty, 0); c.updateProjectionMatrix();
  if (MK.queue.length) { const t0 = performance.now(); do makerThumb(MK.queue.shift()); while (MK.queue.length && performance.now() - t0 < 9); }
  renderer.render(MK.scene, c); U.uFogDist.value = MK.keep[0]; U.uNight.value = MK.keep[1];
}
(function () {
  const v = $('#mkView'); v.addEventListener('pointerdown', (e) => { MK.drag = { id: e.pointerId, x: e.clientX, y: MK.yaw }; v.setPointerCapture(e.pointerId); }); v.addEventListener('pointermove', (e) => { if (MK.drag && MK.drag.id === e.pointerId) MK.yaw = MK.drag.y + (e.clientX - MK.drag.x) * .012; }); for (const n of ['pointerup', 'pointercancel']) v.addEventListener(n, () => { MK.drag = null; });
  $('#mkName').addEventListener('click', () => { S.name = [Math.floor(Math.random() * 12), Math.floor(Math.random() * 12)]; makerName(); });
  $('#mkRand').addEventListener('click', () => { S.av = avRandom(); MK.act = 1.2; makerSwap(); makerBody(); }); $('#mkDone').addEventListener('click', closeMaker);
})();
