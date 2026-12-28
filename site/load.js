/* The loading screen: nothing of the world shows until the ground, streets, buildings and landmarks around you are all standing. */
const LOAD = { on: true, t0: 0, cb: null, p: 0, boot: true, ok: 0 };
const LOAD_TIPS = ['Haisai (men) and haitai (women) both mean hello.', 'Tap the map to open it, then tap a place to go there.', 'Glass floats drift on the lagoon: ride through them to collect money for food.', 'Lanes that end at a wall have a small stone, the ishigantō. It stops evil spirits, who can only walk straight.', 'Shisa come in pairs: one mouth open to scare off bad luck, one shut to keep the good in.', 'Hold Shift to run. On the bicycle, Space does a bunny hop.', 'Purple ice cream is beni-imo, the local sweet potato. Try it at a convenience store.', 'Turtleback tombs are family tombs. In April whole families picnic in front of them.', 'The red tiles are set in white plaster so typhoons cannot lift them.'];
function loadShow(text) { LOAD.on = true; LOAD.p = 0; LOAD.ok = 0; LOAD.t0 = performance.now(); const e = $('#load'); e.classList.remove('out'); e.hidden = false; $('#loadT').textContent = text || 'Loading…'; $('#loadTip').textContent = LOAD_TIPS[Math.floor(Math.random() * LOAD_TIPS.length)]; $('#loadB').style.transform = 'scaleX(0)'; }
function loadBar(p) { LOAD.p = Math.max(LOAD.p, p); $('#loadB').style.transform = 'scaleX(' + LOAD.p.toFixed(3) + ')'; }
function loadHide() { LOAD.on = false; LOAD.boot = false; const e = $('#load'); e.classList.add('out'); setTimeout(() => { if (!LOAD.on) e.hidden = true; }, 520); const cb = LOAD.cb; LOAD.cb = null; if (cb) cb(); }
function worldParts() {      // [done, all]: what still has to be built around the player
  let n = 0, d = 0; const c = (ok, w) => { n += w; if (ok) d += w; }, S = NAHA.size, R = VIEW * .95; c(!pendNear.length, 3); if (!NAHA.idx) return [d, n];
  for (const s of NAHA.sets) for (let tz = Math.floor((P.z - R) / S); tz <= Math.floor((P.z + R) / S); tz++) for (let tx = Math.floor((P.x - R) / S); tx <= Math.floor((P.x + R) / S); tx++) { const k = tx + '_' + tz; if (!s.idx[k]) continue; const t = NAHA.tiles.get(s.dir + ':' + k), near = Math.hypot(Math.max(tx * S - P.x, 0, P.x - (tx + 1) * S), Math.max(tz * S - P.z, 0, P.z - (tz + 1) * S)) < RNG.tall; c(t && (t.state === 3 || t.state === -1), 2); if (near) { c(t && (t.state === -1 || t.clq === -1), 1); c(t && t.m2s !== 1 && t.m2s !== 2, 1); if (s.dir === 'pref') c(t && (t.state === -1 || !t.roads || t.plan), 1); } }
  c(!streamNext(), 2);
  if (NAHA.food) { let w = 0; for (const q of NAHA.food) if (!q.placed && q.dd < 160) w++; c(!w, 1); } if (MARKS.all) for (const e of MARKS.all) if (Math.hypot(e.x - P.x, e.z - P.z) - e.r < VIEW) c(MARKS.live.has(e.k), 1); return [d, n];
}
function loadStep() {      // every frame while the screen is up
  if (LOAD.stage) return; const [d, n] = worldParts(), late = performance.now() - LOAD.t0; loadBar((LOAD.boot ? .35 : 0) + (LOAD.boot ? .65 : 1) * d / n); if (d >= n) LOAD.ok++; else LOAD.ok = 0;
  if (LOAD.ok > 6 || late > 45000) loadHide();
}
