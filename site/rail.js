/* Riding the Yui Rail. Trains run by the clock on the real route, so everyone sees the same ones: go up to a platform, wait, step in, walk about, get off where you like. */
const RAIL_EN = { '那覇空港': 'Naha Airport', '赤嶺': 'Akamine', '小禄': 'Oroku', '奥武山公園': 'Ōnoyama Park', '壺川': 'Tsubogawa', '旭橋': 'Asahibashi', '県庁前': 'Prefectural Office', '美栄橋': 'Miebashi', '牧志': 'Makishi', '安里': 'Asato', 'おもろまち': 'Omoromachi', '古島': 'Furujima', '市立病院前': 'City Hospital', '儀保': 'Gibo', '首里': 'Shuri', '石嶺': 'Ishimine', '経塚': 'Kyōzuka', '浦添前田': 'Urasoe-Maeda', 'てだこ浦西': 'Tedako-Uranishi' };
const DWELL = 16, FLOOR = .80, DOORZ = [-3.24, 3.24];      // seconds at each stop, height of floor and platform above the beam, doors along each car
function railSetup() {
  for (const s of YUI.st) s.en = RAIL_EN[s.name] || s.name || 'Station'; const n = YUI.st.length;
  YUI.line = [0, 1].map((d) => { const st = d ? YUI.st.slice().reverse() : YUI.st.slice(), at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + DWELL + Math.abs(st[i].i - st[i - 1].i) * 12 / 11.5 + 9); return { st, at }; });      // arrival times, about 40 km/h between stops
  YUI.total = YUI.line[0].at[n - 1] + DWELL + 20; YUI.n = Math.max(2, Math.round(YUI.total / 80));
  YUI.car = []; const F = carGeo(true), R = carGeo(false), G = carGlass(), D = [doorGeo(-1), doorGeo(1)];
  for (let i = 0; i < 10; i++) { const m = new T.Mesh(i % 2 ? R : F, objMat); m.visible = false; m.frustumCulled = false; m.rotation.order = 'YXZ'; const g = new T.Mesh(G, paneMat); g.renderOrder = 6; g.frustumCulled = false; m.add(g); m.userData.d = []; for (const s of [-1, 1]) for (const k of [0, 1]) { const d = new T.Mesh(D[k], objMat); d.position.x = s * 1.43; d.frustumCulled = false; m.add(d); m.userData.d.push(d); } scene.add(m); YUI.car.push(m); }
}
function carGeo(front) {      // our own design: pearl body, hibiscus-red band, a driver's window at the far end and an open gangway to the other car
  const w = 0xf4f5f3, wi = 0xe9e6dd, dk = 0x24304a, gy = 0xb9bec3, L = 14, h = L / 2, ps = [], B = (a, b, c, col, x, y, z, o) => ps.push(BX(a, b, c, col, x, y, z, o));
  B(2.9, .16, L, gy, 0, FLOOR - .08, 0); B(2.5, .02, L - .3, 0x8f9aa6, 0, FLOOR + .005, 0); B(2.9, .16, L, w, 0, 3.5, 0); B(2.6, .22, L - .5, 0xc9ced3, 0, 3.68, 0); for (const x of [-1.1, 1.1]) B(.5, 1.3, L - 1, gy, x, .1, 0);
  B(2.92, .62, .1, w, 0, 1.09, -h + .05); B(2.92, .62, .1, w, 0, 3.12, -h + .05); for (const x of [-1.36, 1.36]) B(.18, 2.7, .1, w, x, 2.1, -h + .05); B(2.94, .22, .12, 0xd8284a, 0, 1.0, -h + .04);
  for (const x of [-1, 1]) { B(.62, 2.7, .1, wi, x * 1.14, 2.1, h - .05); B(.34, .16, .06, front ? 0xfff6c8 : 0xff3b5c, x * .9, 1.28, -h - .03, { glow: front ? 1.4 : .9 }); } B(1.7, .5, .1, wi, 0, 3.17, h - .05);
  const seg = [[-h, -3.98], [-2.5, 2.5], [3.98, h]];      // stretches of wall between the doors
  for (const s of [-1, 1]) {
    for (const [a, b] of seg) { const c = (a + b) / 2, l = b - a; B(.08, .95, l, w, s * 1.41, 1.27, c); B(.02, .9, l, wi, s * 1.36, 1.27, c); B(.09, .26, l + .01, 0xd8284a, s * 1.412, 1.02, c); B(.095, .07, l + .01, 0xffb52e, s * 1.412, .84, c); B(.08, .62, l, w, s * 1.41, 3.11, c); const n = Math.max(1, Math.round(l / 1.7)); for (let k = 0; k <= n; k++) B(.09, 1.1, .12, w, s * 1.41, 2.28, clamp(a + l * k / n, a + .06, b - .06)); }
    for (const z of DOORZ) B(.08, .36, 1.5, w, s * 1.41, 3.24, z);
    for (const [a, b] of [[-2.4, 2.4], [4.1, 6.7]]) { const c = (a + b) / 2, l = b - a; B(.46, .10, l, 0x2f8f9a, s * 1.08, FLOOR + .43, c); B(.12, .46, l, 0x2f8f9a, s * 1.29, FLOOR + .72, c); B(.38, .34, l - .1, gy, s * 1.12, FLOOR + .2, c); }      // long benches
    B(.03, .03, L - 1.6, gy, s * .62, 3.18, .4); for (let z = -5.6; z < 6; z += .8) { B(.012, .26, .03, 0xf4f5f3, s * .62, 3.03, z); B(.03, .11, .11, 0xffd24a, s * .62, 2.86, z); }      // straps
    for (const z of [-4.05, -2.45, 2.45, 4.05]) ps.push(part(gCyl(.02, .02, 2.62, 6), 0xffd24a, { p: [s * .80, FLOOR + 1.3, z] })); B(.10, .05, L - 1.4, 0xfff6e0, s * .30, 3.39, .3, { glow: .8 });
    B(.02, .24, 1.1, dk, s * 1.345, 3.12, 0); B(.022, .10, .9, 0x7fe9c8, s * 1.34, 3.12, 0, { glow: .9 });
  }
  B(1.6, .55, .4, 0x3a4458, 0, FLOOR + .55, -h + .5); B(1.4, .06, .3, 0x9fd8e8, 0, FLOOR + .86, -h + .48, { glow: .4 }); B(2.7, .95, .05, wi, 0, FLOOR + .48, -h + 1.35); return merge(ps);
}
function carGlass() { const ps = []; for (const s of [-1, 1]) for (const [a, b] of [[-7, -3.98], [-2.5, 2.5], [3.98, 7]]) ps.push(BX(.02, 1.06, b - a, 0xffffff, s * 1.42, 2.27, (a + b) / 2)); ps.push(BX(2.6, 1.42, .02, 0xffffff, 0, 2.1, -6.98)); return merge(ps); }
function doorGeo(k) { const ps = []; for (const z of DOORZ) { const c = z + (k ? .37 : -.37); ps.push(BX(.05, 1.02, .74, 0xe6e9eb, 0, FLOOR + .50, c), BX(.05, .40, .74, 0xe6e9eb, 0, 2.86, c), BX(.05, 1.3, .10, 0xe6e9eb, 0, 2.05, c - .32), BX(.05, 1.3, .10, 0xe6e9eb, 0, 2.05, c + .32), BX(.055, .2, .74, 0xd8284a, 0, 1.0, c)); } return merge(ps); }
/* where train k going this way is right now */
function trainState(dir, k) {
  const L = YUI.line[dir], n = L.st.length, q = (Date.now() / 1000 + k * YUI.total / YUI.n + dir * 37) % YUI.total; let i = 0; while (i < n - 1 && q >= L.at[i + 1]) i++;
  const into = q - L.at[i]; if (i === n - 1) return { i, s: L.st[i].i * 12, stop: into < DWELL, end: true, doors: clamp(Math.min(into - .8, DWELL - 2 - into) * 1.4, 0, 1), left: DWELL - into, gone: into >= DWELL };
  if (into < DWELL) return { i, s: L.st[i].i * 12, stop: true, doors: clamp(Math.min(into - .8, DWELL - 2 - into) * 1.4, 0, 1), left: DWELL - into };
  const T1 = L.at[i + 1] - L.at[i] - DWELL, u = clamp((into - DWELL) / T1, 0, 1), a = Math.min(.25, 7 / T1), e = u < a ? u * u / (2 * a) : u > 1 - a ? 1 - a - (1 - u) * (1 - u) / (2 * a) : u - a / 2, s0 = L.st[i].i * 12, s1 = L.st[i + 1].i * 12;
  return { i, s: s0 + (s1 - s0) * e / (1 - a), stop: false, doors: 0, left: L.at[i + 1] - q };
}
function carPose(dir, s, o) {      // a car whose middle is o metres ahead of the train's middle: position, heading, pitch. Trains keep left
  const g = dir ? -1 : 1, v = yuiAt(clamp(s + o * g, 1, YUI.len - 1), g); return { x: v.x, y: v.y, z: v.z, h: Math.atan2(v.ux * g, -v.uz * g), p: v.p * g };
}
const _rq = new T.Quaternion(), _rv = new T.Vector3(), _re = new T.Euler(0, 0, 0, 'YXZ');
function railPoint(dir, k, a, lat) {      // a spot inside a train: a metres ahead of its middle, lat metres to the right
  const t = trainState(dir, k); if (t.gone) return null; const o = a >= 0 ? 7.05 : -7.05, c = carPose(dir, t.s, o); _re.set(c.p, -c.h, 0); _rq.setFromEuler(_re); _rv.set(lat, FLOOR + .015, -(a - o)).applyQuaternion(_rq); return { x: c.x + _rv.x, y: c.y + _rv.y, z: c.z + _rv.z, h: c.h, t };
}
function trainsDraw(far) {
  let n = 0; for (const dir of [0, 1]) for (let k = 0; k < YUI.n && n < YUI.car.length - 1; k++) {
    const t = trainState(dir, k); if (t.gone) continue; const f = clamp(t.s / 12, 0, YUI.pts.length - 1) | 0; if (Math.hypot(YUI.pts[f][0] - P.x, YUI.pts[f][1] - P.z) > far) continue;
    for (const o of [7.05, -7.05]) { const m = YUI.car[n++], c = carPose(dir, t.s, o), rear = o < 0; m.visible = true; m.position.set(c.x - OX, c.y, c.z - OZ); m.rotation.set(rear ? -c.p : c.p, -c.h + (rear ? Math.PI : 0), 0); m.userData.d.forEach((d, i) => { const left = i < 2, open = left !== rear ? t.doors : 0; d.position.z = (i % 2 ? 1 : -1) * open * .66; d.position.x = (left ? -1 : 1) * (1.41 + open * .045); }); }
  }
  for (; n < YUI.car.length; n++) YUI.car[n].visible = false;
}

/* ---------- stations ---------- */
function stationBuild(O, st, ox, oz, n) {
  const p = YUI.pts[st.i], y = yuiY(st.i), g = YUI.raw[st.i], X = p[0] - ox, Z = p[1] - oz, sx = n[1], sz = -n[0], C = (al, la, hl, hw, y0, y1, col, cap) => bBox(O, X + n[0] * al + sx * la, Z + n[1] * al + sz * la, n[0], n[1], hl, hw, y0, y1, col, cap), F = y + FLOOR;
  const con = [.80, .80, .77], wh = [.93, .94, .94], red = [.80, .20, .28], glassy = [.66, .82, .88], wood = [.62, .44, .30], yel = [1, .80, .18], dk = [.20, .25, .36];
  for (const s of [-1, 1]) {
    C(0, s * 5.65, 21, 2.15, F - .55, F, con, 1); C(0, s * 3.75, 20.6, .16, F, F + .012, yel, 1); C(0, s * 7.72, 21, .06, F, F + 1.15, wh, 1); C(0, s * 7.72, 21, .03, F + 1.2, F + 2.7, glassy);
    for (const [a, b] of [[-20.5, -11.4], [-9.7, -4.9], [-3.2, 3.2], [4.9, 9.7], [11.4, 20.5]]) { C((a + b) / 2, s * 3.62, (b - a) / 2, .06, F, F + 1.15, wh, 1); C((a + b) / 2, s * 3.62, (b - a) / 2, .065, F + .95, F + 1.06, red); }      // platform gates, open where the doors stop
    for (let k = -2; k <= 2; k++) { C(k * 9.4, s * 7.4, .18, .18, g - 1, F + 4.5, wh); C(k * 9.4, s * 5.6, .08, 2.0, F + 4.3, F + 4.5, wh, 1); }
    for (const a of [-14.5, -1.8, 14.5]) { C(a, s * 7.1, 1.3, .24, F + .40, F + .48, wood, 1); C(a, s * 7.36, 1.3, .04, F + .5, F + .95, wood, 1); for (const q of [-1, 1]) C(a + q, s * 7.1, .05, .2, F, F + .40, dk); }
    C(5.4, s * 7.2, .55, .36, F, F + 1.9, [.85, .30, .30], 1); C(5.4, s * 6.83, .45, .01, F + .9, F + 1.75, glassy); C(7.0, s * 7.2, .55, .36, F, F + 1.9, [.30, .55, .80], 1); C(7.0, s * 6.83, .45, .01, F + .9, F + 1.75, glassy);
    C(12, s * 9.5, 5.2, 1.75, g - 1, F + 3.2, wh, 1); C(12, s * 11.28, 2.0, .04, g, g + 2.5, dk); C(12, s * 11.34, 4.6, .05, g + 2.9, g + 3.7, red); for (let k = 0; k < 4; k++) C(12, s * 11.27, 4.7, .02, g + 4.6 + k * 1.5, g + 5.5 + k * 1.5, glassy);      // the stairs and lift, with the way in at street level
  }
  C(0, 0, 21.8, 8.2, F + 4.5, F + 4.72, wh, 1); C(0, 0, 21.9, 8.3, F + 4.45, F + 4.6, red); for (let k = -3; k <= 3; k++) C(k * 6.4, 0, .12, 8.25, F + 4.72, F + 4.95, [.78, .3, .2], 1); C(0, 0, 21, .5, F + 4.35, F + 4.45, [1, .97, .85]);
  if (!st.boards) {
    st.boards = []; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d'), k = YUI.st.indexOf(st), a = YUI.st[k - 1], b = YUI.st[k + 1], F_ = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif'; c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 256); c.fillStyle = '#d8284a'; c.fillRect(0, 170, 1024, 26); c.fillStyle = '#24304a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 84px ' + F_; c.fillText(st.name, 512, 66, 640); c.font = '700 38px ' + F_; c.fillText(st.en, 512, 136, 560); c.font = '700 30px ' + F_; c.textAlign = 'left'; if (a) c.fillText('◀ ' + a.name + ' ' + a.en, 24, 226, 470); c.textAlign = 'right'; if (b) c.fillText(b.name + ' ' + b.en + ' ▶', 1000, 226, 470);
    const cv2 = document.createElement('canvas'); cv2.width = 1024; cv2.height = 256; const d = cv2.getContext('2d'); d.drawImage(cv, 0, 0); d.fillStyle = '#fff'; d.fillRect(0, 197, 1024, 59); d.fillStyle = '#24304a'; d.textBaseline = 'middle'; d.font = '700 30px ' + F_; d.textAlign = 'left'; if (b) d.fillText('◀ ' + b.name + ' ' + b.en, 24, 226, 470); d.textAlign = 'right'; if (a) d.fillText(a.name + ' ' + a.en + ' ▶', 1000, 226, 470);
    for (const s of [-1, 1]) { const t = new T.CanvasTexture(s < 0 ? cv2 : cv), pl = new T.Mesh(new T.PlaneGeometry(4.4, 1.1), new T.MeshBasicMaterial({ map: t, side: T.FrontSide })); pl.userData.w = [p[0] - n[0] * 7.6 + sx * 7.62 * s, F + 2.35, p[1] - n[1] * 7.6 + sz * 7.62 * s]; pl.rotation.y = Math.atan2(-sx * s, -sz * s); scene.add(pl); st.boards.push(pl); }
  }
  if (st.name && !st.sp) { st.sp = textSprite([st.name + ' ' + st.en, 'ゆいレール Yui Rail'], { w: 512, h: 100, stroke: '#d8284a' }); st.sp.userData.w = [p[0], F + 7.2, p[1]]; st.sp.scale.set(10, 2, 1); scene.add(st.sp); }
}
function railNear() { if (!YUI.L || P.fly) return null; for (const s of YUI.st) { const p = YUI.pts[s.i]; if (Math.hypot(p[0] - P.x, p[1] - P.z) < 34 && P.y < yuiY(s.i) + 2) return s; } return null; }
function nextTrain(st, dir) {      // seconds until the next one opens its doors here; 0 if it is standing here now
  const L = YUI.line[dir], i = L.st.indexOf(st); let best = null; for (let k = 0; k < YUI.n; k++) { const q = (Date.now() / 1000 + k * YUI.total / YUI.n + dir * 37) % YUI.total, w = ((L.at[i] - q) % YUI.total + YUI.total) % YUI.total, here = q - L.at[i]; const v = here >= 0 && here < DWELL - 3 ? 0 : w; if (!best || v < best.w) best = { w: v, k }; } return best;
}
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function openStation(st) {
  const acts = el('div', { class: 'acts' }); for (const dir of [0, 1]) { const L = YUI.line[dir], end = L.st[L.st.length - 1], i = L.st.indexOf(st); if (i === L.st.length - 1) continue; const w = nextTrain(st, dir).w; acts.append(el('button', { class: 'act', on: { click: () => { closeModal(); goPlatform(st, dir); } } }, el('span', { class: 'ic' }, '🚝'), el('span', null, el('b', null, 'Towards ' + end.en + ' ' + end.name), el('small', null, 'Next stop ' + L.st[i + 1].en + ' · ' + (w < 1 ? 'train at the platform' : 'next train in ' + mmss(w)))))); }
  openModal(el('div', null, el('h2', { id: 'mTitle' }, st.en + ' station', el('small', null, st.name + '駅 · ゆいレール')), acts));
}
function goPlatform(st, dir) {
  const f = $('#fade'); f.textContent = st.en + ' ' + st.name; f.classList.add('on'); setTimeout(() => {
    P.rail = { on: 'wait', st, dir, a: -8 + Math.random() * 6, lat: 5.6, land: P.rail ? P.rail.land : P.land }; P.surf = null; P.air = false; P.jy = 0; P.speed = 0; P.land = 'foot'; for (const b of document.querySelectorAll('[data-land]')) b.classList.remove('sel');
    railStep(0, 0, 0); const h = stFrame(st, dir).h; P.h = cam.yaw = h + 1.2; cam.pitch = .12; f.classList.remove('on'); toast('Platform for ' + YUI.line[dir].st[YUI.line[dir].st.length - 1].en, 'The train stops at the open gates.'); }, 420);
}
function stFrame(st, dir) { const g = dir ? -1 : 1, a = YUI.pts[Math.max(0, st.i - 1)], b = YUI.pts[Math.min(YUI.pts.length - 1, st.i + 1)], dx = (b[0] - a[0]) * g, dz = (b[1] - a[1]) * g, l = Math.hypot(dx, dz) || 1; return { ux: dx / l, uz: dz / l, h: Math.atan2(dx, -dz) }; }      // the way this platform's trains leave
function railAction() {
  const R = P.rail; if (R.on === 'wait') { const n = nextTrain(R.st, R.dir), t = trainState(R.dir, n.k); if (t.stop && t.doors > .6 && YUI.line[R.dir].st[t.i] === R.st) return { label: 'Board the train', fn: () => { const z = [10.29, 3.81, -3.81, -10.29].sort((p, q) => Math.abs(p - R.a) - Math.abs(q - R.a))[0]; P.rail = { on: 'train', dir: R.dir, k: n.k, a: z, lat: -.7, land: R.land, seen: t.i, h: null }; ding(660, 880); } }; return { label: 'Leave the station', fn: leaveStation }; }
  const t = trainState(R.dir, R.k); if (t.stop && t.doors > .5) { const st = YUI.line[R.dir].st[t.i]; return { label: 'Get off at ' + st.en, fn: () => alight(st) }; } return null;
}
function alight(st) { const R = P.rail; P.rail = { on: 'wait', st, dir: R.dir, a: R.a, lat: 4.7, land: R.land }; P.speed = 0; railStep(0, 0, 0); }
function leaveStation() {
  const st = P.rail.st, land = P.rail.land, p = YUI.pts[st.i], f = stFrame(st, 0); let bx = p[0], bz = p[1], bd = 1e9; for (let i = 0; i < 320; i++) { const a = i * 2.4, r = 8 + i * .1, x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r, al = (x - p[0]) * f.ux + (z - p[1]) * f.uz, la = Math.abs(-(x - p[0]) * f.uz + (z - p[1]) * f.ux), d = Math.abs(al - 20) + Math.abs(la - 13.4); if (d < bd && la > 12.2 && heightAt(x, z) > .4 && !nahaBlocked(x, z, groundAt(x, z) + 1)) { bd = d; bx = x; bz = z; } }
  const fd = $('#fade'); fd.textContent = st.en; fd.classList.add('on'); setTimeout(() => { P.rail = null; P.x = bx; P.z = bz; P.mode = 'land'; P.speed = 0; P.y = P.gh = groundAt(bx, bz); P.h = cam.yaw = f.h; setLand(LAND[land] ? land : 'foot', true); cam.pitch = .18; save(); fd.classList.remove('on'); }, 420);
}
function railTitle() { const R = P.rail; if (R.on === 'wait') return R.st.en + ' ' + R.st.name; const t = trainState(R.dir, R.k), L = YUI.line[R.dir].st; return t.stop ? L[t.i].en + ' ' + L[t.i].name : 'Next: ' + L[Math.min(t.i + 1, L.length - 1)].en; }
function railSub() { const R = P.rail; if (R.on === 'wait') { const w = nextTrain(R.st, R.dir).w; return w < 1 ? 'Train at the platform' : 'Next train ' + mmss(w); } const t = trainState(R.dir, R.k), L = YUI.line[R.dir].st; return t.end ? 'Last stop' : t.stop ? 'Leaves in ' + mmss(Math.max(0, t.left)) : 'Arrives in ' + mmss(t.left) + ' · to ' + L[L.length - 1].en; }
function railStep(dt, ix, iy) {
  const R = P.rail, mag = Math.min(1, Math.hypot(ix, iy)); let hd = null; if (mag > .05) { const want = cam.yaw + Math.atan2(ix, iy); let dh = want - P.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); P.h += clamp(dh, -10 * dt, 10 * dt); } P.speed += clamp(mag * (R.on === 'wait' ? 4.2 : 2.6) - P.speed, -22 * dt, 12 * dt);
  if (R.on === 'wait') {
    const f = stFrame(R.st, R.dir), p = YUI.pts[R.st.i], vx = Math.sin(P.h) * P.speed * dt, vz = -Math.cos(P.h) * P.speed * dt; R.a = clamp(R.a + vx * f.ux + vz * f.uz, -19.6, 19.6); R.lat = clamp(R.lat + vx * f.uz - vz * f.ux, 4.0, 6.75);      // lat: metres to the left of the track, where the platform is
    P.x = p[0] + f.ux * R.a + f.uz * R.lat; P.z = p[1] + f.uz * R.a - f.ux * R.lat; P.y = yuiY(R.st.i) + FLOOR + .012;
  } else {
    let t = trainState(R.dir, R.k); if (t.gone || (t.end && t.left < 2.5)) { alight(YUI.line[R.dir].st[t.i]); toast('Last stop', YUI.line[R.dir].st[t.i].en + '. Everyone off, please.'); return; }
    const q0 = railPoint(R.dir, R.k, R.a, R.lat), sh = Math.sin(P.h - q0.h), ch = Math.cos(P.h - q0.h); R.a = clamp(R.a + ch * P.speed * dt, -12.2, 12.2); R.lat += sh * P.speed * dt; const lim = Math.abs(Math.abs(R.a) - 7.05) > 2.7 && Math.abs(Math.abs(R.a) - 7.05) < 3.9 ? 1.05 : Math.abs(R.a) < .6 ? .5 : .72; R.lat = clamp(R.lat, -lim, lim);
    const q = railPoint(R.dir, R.k, R.a, R.lat); if (R.h !== null) { let d = q.h - R.h; d = Math.atan2(Math.sin(d), Math.cos(d)); P.h += d; cam.yaw += d; } R.h = q.h; P.x = q.x; P.y = q.y; P.z = q.z;      // the view turns with the train
    const L = YUI.line[R.dir].st; if (!t.stop && t.left < 14 && R.call !== t.i) { R.call = t.i; const n = L[t.i + 1]; [0, 2, 4, 5, 4].forEach((v, i) => AC && pluck(v, .3, AC.currentTime + i * .16)); toast('Next stop: ' + n.en, n.name + (t.i + 1 === L.length - 1 ? ' · last stop' : '')); }
  }
  P.mode = 'land'; P.gh = groundAt(P.x, P.z); P.air = false; me.position.set(P.x - OX, P.y, P.z - OZ); me.rotation.order = 'YXZ'; me.rotation.set(0, -P.h, 0); if (dt) poseIslander(me, 'land', P.craft, false, tNow, P.speed, poseOpt({ dt, ride: null })); if (engineGain) engineGain.gain.value = 0;
}
function railCam(dt) {
  const R = P.rail; if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); } const cp = Math.cos(cam.pitch), px = P.x - OX, pz = P.z - OZ;
  if (R.on === 'train' && !R.out) {      // over the shoulder, kept inside the car
    const q = railPoint(R.dir, R.k, R.a, R.lat), rel = cam.yaw - q.h; let d = 2.6; const da = -Math.cos(rel) * cp, dl = -Math.sin(rel) * cp; d = Math.min(d, da > 0 ? (12.4 - R.a) / da : da < 0 ? (-12.4 - R.a) / da : d, dl > 0 ? (1.18 - R.lat) / dl : dl < 0 ? (-1.18 - R.lat) / dl : d); d = clamp(d, .35, 2.6);
    const p = railPoint(R.dir, R.k, clamp(R.a + da * d, -12.4, 12.4), clamp(R.lat + dl * d, -1.18, 1.18)), y = clamp(P.y + 1.72 + d * Math.sin(cam.pitch), P.y + 1.1, P.y + 2.42); me.visible = d > .95;
    camera.near = .12; camera.updateProjectionMatrix(); R.near = 1; camera.position.set(p.x - OX, y, p.z - OZ); camera.lookAt(p.x - OX + Math.sin(cam.yaw) * 10 * cp, y - Math.sin(cam.pitch) * 10 + .2, p.z - OZ - Math.cos(cam.yaw) * 10 * cp); return;
  }
  me.visible = true; if (camera.near !== 1) { camera.near = 1; camera.updateProjectionMatrix(); }
  let d = R.on === 'train' ? 26 : 4.6; if (R.on === 'wait') { const f = stFrame(R.st, R.dir), rel = cam.yaw - f.h, dl = Math.sin(rel) * cp; d = Math.max(1.5, Math.min(d, dl > 0 ? (7.35 - R.lat) / dl : dl < 0 ? (3.72 - R.lat) / dl : d)); me.visible = d > 1.2; }      // stay between the gates and the back wall
  const pt = R.on === 'train' ? Math.max(cam.pitch, .18) : cam.pitch, y = P.y + 1.9 + d * Math.sin(pt); camera.position.set(px - Math.sin(cam.yaw) * d * Math.cos(pt), R.on === 'train' ? y + 2 : Math.min(y, P.y + 3.9), pz + Math.cos(cam.yaw) * d * Math.cos(pt)); camera.lookAt(px, P.y + (R.on === 'train' ? 2 : 1.7), pz);
}
function goPlatformFrom(st) { closeModal(); const p = YUI.pts[st.i]; loadShow('Off to ' + st.en + ' station…'); LOAD.stage = 1; setTimeout(() => { LOAD.stage = 0; LOAD.t0 = performance.now(); setPos(p[0], p[1]); P.rail = { on: 'wait', st, dir: 0, a: 0, lat: 5.6, land: P.land }; leaveStation(); setTimeout(() => openStation(st), 900); }, 520); }      // from the bag: arrive at the street entrance with the departures open
