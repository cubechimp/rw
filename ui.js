/* Ryukyu World: player, controls, sound, menus, online presence, main loop. */
'use strict';
const SAVE_KEY = 'ryukyu-world-v1';
const S = { name: [Math.floor(Math.random() * 12), Math.floor(Math.random() * 12)], color: Math.floor(Math.random() * 7), stamps: {}, foods: {}, words: {}, fish: {}, glass: 4, pos: null, craft: 'jetski', muted: false, land: 'bike', gba: true, look: Math.floor(Math.random() * 6) };
try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (j && typeof j === 'object') Object.assign(S, j); } catch (e) { /* no storage: play without saving */ }
function save() { try { S.pos = [Math.round(P.x), Math.round(P.z)]; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

const P = { x: 0, z: 0, y: 0, h: 0, speed: 0, mode: 'land', craft: S.craft, diving: false, jy: 0, vy: 0, air: false, spin: 0, emote: 0, emoteT: 0, buffT: 0, luckT: 0, gh: 0, land: 'bike' };
const cam = { yaw: 0, pitch: .2, dist: 9, lastDrag: -10 };
let me = null, myBubble = null, myBubbleT = 0, started = false, modalOpen = false, chill = false, tNow = 0, ROOM = null, onlineN = 0;
const inp = { jx: 0, jy: 0, boost: false };
const keys = {};

/* ---------------- helpers ---------------- */
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) { if (k === 'class') e.className = props[k]; else if (k === 'on') for (const ev in props.on) e.addEventListener(ev, props.on[ev]); else if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); }
  for (const k of kids) if (k != null) e.append(k); return e;
}
function toast(title, text) {
  const d = el('div', { class: 'glass' }, el('b', null, title), text ? ' ' + text : null); $('#toast').append(d);
  while ($('#toast').children.length > 3) $('#toast').firstChild.remove();
  setTimeout(() => d.remove(), 4200);
}
const fmtDist = (d) => (d *= WS, d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(d < 10000 ? 1 : 0) + ' km');
function regionAt(x, z) { for (let i = 0; i < DATA.regions.length; i++) { const b = DATA.regions[i].b; if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) return i; } return 0; }
function learn(id) { if (!S.words[id]) { S.words[id] = 1; const w = DATA.words[id]; toast('New word: ' + w[0], w[2]); } }

/* ---------------- sound ---------------- */
let AC = null, master = null, engineOsc = null, engineGain = null, plucks = [], musicOn = true;
const NOTES = [261.63, 329.63, 349.23, 392.0, 493.88, 523.25, 659.25, 698.46], KUNKUNSHI = ['合', '老', '四', '上', '尺', '工', '六', '七'], SOLFA = ['C', 'E', 'F', 'G', 'B', 'C', 'E', 'F'];
function initAudio() {
  if (AC) return; const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
  try { AC = new Ctx(); } catch (e) { AC = null; return; }
  master = AC.createGain(); master.gain.value = S.muted ? 0 : .8; master.connect(AC.destination);
  const sr = AC.sampleRate, nb = AC.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
  const og = AC.createGain(); og.gain.value = .11; const lfo = AC.createOscillator(); lfo.frequency.value = .13; const lg = AC.createGain(); lg.gain.value = .06; lfo.connect(lg); lg.connect(og.gain);
  src.connect(lp); lp.connect(og); og.connect(master); src.start(); lfo.start();
  AC._noise = nb;
  for (const f of NOTES) {      // plucked string (Karplus-Strong), bright and short like a sanshin
    const N = Math.round(sr / f), len = Math.floor(sr * 1.3), b = AC.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(N);
    for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1; let k = 0;
    for (let i = 0; i < len; i++) { const nx = (k + 1) % N; d[i] = ring[k] * Math.min(1, i / 40) * Math.min(1, (len - i) / 2000); ring[k] = (ring[k] + ring[nx]) * .5 * .9965; k = nx; }
    plucks.push(b);
  }
  engineOsc = AC.createOscillator(); engineOsc.type = 'sawtooth'; const elp = AC.createBiquadFilter(); elp.type = 'lowpass'; elp.frequency.value = 340;
  engineGain = AC.createGain(); engineGain.gain.value = 0; engineOsc.connect(elp); elp.connect(engineGain); engineGain.connect(master); engineOsc.start();
  setInterval(musicTick, 110);
}
function pluck(i, vol, when) { if (!AC) return; const s = AC.createBufferSource(); s.buffer = plucks[i]; const g = AC.createGain(); g.gain.value = vol == null ? .5 : vol; s.connect(g); g.connect(master); s.start(when || AC.currentTime); }
function ding(a, b) { if (!AC) return; const t = AC.currentTime; for (const [f, v] of [[a || 1320, .16], [b || 1980, .09]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .5); o.connect(g); g.connect(master); o.start(t); o.stop(t + .55); } }
function splashSfx(v) { if (!AC) return; const s = AC.createBufferSource(); s.buffer = AC._noise; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; const g = AC.createGain(), t = AC.currentTime; g.gain.setValueAtTime(v || .25, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + .55); }
let nextBeat = 0, beatN = 0, melIdx = 2;
function musicTick() {
  if (!AC || !musicOn || S.muted || !started || modalOpen) { if (AC) nextBeat = AC.currentTime + .1; return; }
  while (nextBeat < AC.currentTime + .3) {
    const step = beatN % 16;
    if (step % 8 === 0) { const root = step === 0 ? 130.81 : 174.61, t = nextBeat; for (const m of [1, 1.5, 2.005]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = root * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .8); g.gain.linearRampToValueAtTime(0, t + 3.1); o.connect(g); g.connect(master); o.start(t); o.stop(t + 3.2); } }
    if (Math.random() < (step % 2 === 0 ? .62 : .25)) { melIdx = clamp(melIdx + Math.floor(Math.random() * 5) - 2, 0, 7); pluck(melIdx, .12 + Math.random() * .08, nextBeat); }
    nextBeat += .36; beatN++;
  }
}

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  if (e.repeat) return; keys[e.code] = true;
  if (!started) return;
  if (e.code === 'Escape' && modalOpen) closeModal();
  if (modalOpen) return;
  if (e.code === 'KeyE') doAction(); if (e.code === 'KeyM') { miniPin = !miniPin; miniSync(); } if (e.code === 'KeyP') openBag(1); if (e.code === 'KeyI') openBag(); if (e.code === 'KeyQ') useItem(); if (e.code === 'KeyT') toggleEmotes(); if (e.code === 'Space') { e.preventDefault(); jump(); }
  if (INSIDE || P.tow) return;
  if (e.code === 'KeyF') toggleFly();
  if (P.mode === 'land' && !P.fly) { if (e.code === 'KeyB' || e.code === 'Digit1') setLand('bike'); if (e.code === 'KeyC' || e.code === 'Digit2') setLand('kei'); }
  else if (!P.fly) { if (e.code === 'Digit1') setCraft('jetski'); if (e.code === 'Digit2') setCraft('sup'); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; inp.boost = false; });
(() => {
  const st = $('#stick'), kn = $('#knob'); let id = null;
  const mv = (e) => { const r = st.getBoundingClientRect(), R = r.width / 2 - 14; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } inp.jx = dx / R; inp.jy = -dy / R; kn.style.transform = `translate(${dx}px,${dy}px)`; };
  st.addEventListener('pointerdown', (e) => { id = e.pointerId; st.setPointerCapture(id); mv(e); });
  st.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); });
  const up = (e) => { if (e.pointerId !== id) return; id = null; inp.jx = inp.jy = 0; kn.style.transform = ''; };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); cam.yaw += (e.clientX - drag.x) * .006; cam.pitch = clamp(cam.pitch + (e.clientY - drag.y) * .004, -.05, 1.1); drag.x = e.clientX; drag.y = e.clientY; cam.lastDrag = tNow; });
  const cu = (e) => { if (drag && drag.id === e.pointerId) { if (e.type === 'pointerup' && drag.m < 8 && started && !modalOpen && !chill) inspectAt(e.clientX, e.clientY); drag = null; } }; canvas.addEventListener('pointerup', cu); canvas.addEventListener('pointercancel', cu);
  canvas.addEventListener('wheel', (e) => { cam.dist = clamp(cam.dist + e.deltaY * .01, 5, 40); }, { passive: true });
  const bb = $('#bBoost'); bb.addEventListener('pointerdown', (e) => { inp.boost = true; bb.classList.add('on'); bb.setPointerCapture(e.pointerId); });
  for (const ev of ['pointerup', 'pointercancel']) bb.addEventListener(ev, () => { inp.boost = false; bb.classList.remove('on'); });
  { const bj = $('#bJump'), off = () => { inp.drift = false; bj.classList.remove('on'); }; bj.addEventListener('pointerdown', (e) => { if (!canDrift()) return; inp.drift = true; bj.classList.add('on'); bj.setPointerCapture(e.pointerId); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) bj.addEventListener(k, off); addEventListener('blur', off); }      // held, like Boost
  $('#bJump').addEventListener('click', jump); for (const b of document.querySelectorAll('[data-land]')) b.addEventListener('click', () => setLand(b.dataset.land)); $('#bFly').addEventListener('click', toggleFly);
  $('#style').addEventListener('click', () => { S.gba = !S.gba; applyStyle(); save(); }); $('#act').addEventListener('click', doAction);
  $('#bSnd').addEventListener('click', () => { S.muted = !S.muted; if (master) master.gain.value = S.muted ? 0 : .8; $('#sndw').style.display = S.muted ? 'none' : ''; save(); });
  for (const b of document.querySelectorAll('[data-craft]')) b.addEventListener('click', () => setCraft(b.dataset.craft));
  for (const b of document.querySelectorAll('[data-e]')) b.addEventListener('click', () => sayEmote(+b.dataset.e));
  $('#close').addEventListener('click', closeModal); $('#modal').addEventListener('pointerdown', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#chill').addEventListener('click', () => { chill = false; $('#chill').hidden = true; $('#hud').hidden = false; });
})();
function setCraft(c, quiet) { if (c !== 'jetski') c = 'sup';      // two rides on the water: the jet ski and the surfboard
  P.craft = S.craft = c; for (const b of document.querySelectorAll('[data-craft]')) b.classList.toggle('sel', b.dataset.craft === c);
  if (started && !quiet) toast(CRAFT_INFO[c].label, c === 'sup' ? 'Hold Boost to paddle with your arms. When a wave picks you up, you stand up by yourself.' : 'Hold Boost to fly across the bay.');
}
function setLand(v, quiet) {      // tap the ride you are on to get off and walk
  if (!quiet && (!started || modalOpen || chill || INSIDE || P.rail)) return;
  P.land = S.land = !quiet && P.land === v ? 'foot' : v; for (const b of document.querySelectorAll('[data-land]')) b.classList.toggle('sel', b.dataset.land === P.land);
  if (!quiet) { const L = LAND[P.land]; toast(L ? L.label : 'On foot', L ? L.tip : 'Bouncy walking.'); save(); }
}
function toggleBike() { setLand('bike'); }
let rideCtx = '';
function syncRideButtons() {      // land rides and the plane on land, boats on the water
  const ctx = INSIDE || P.rail ? 'in' : P.tow ? 'tow' : P.fly ? 'air' : P.mode === 'sea' ? 'sea' : 'land'; if (ctx === rideCtx) return; rideCtx = ctx;
  const hold = !!P.tow && P.tow.kind === 'banana', bb = $('#bBoost'); bb.firstChild.textContent = hold ? 'Hold on' : 'Boost'; bb.setAttribute('aria-label', hold ? 'Hold on' : 'Boost');
  for (const b of document.querySelectorAll('.crafts [data-ctx]')) b.hidden = !b.dataset.ctx.split(' ').includes(ctx);
}
function toggleFly() {
  if (!started || modalOpen || chill || P.diving || INSIDE || P.tow || P.rail) return;
  if (!P.fly && P.mode !== 'land') { toast('Seaplane', 'It takes off from land. Head for the shore first.'); return; }
  if (!P.fly) { P.fly = true; P.landing = false; P.vy = 12; P.y += 2; P.speed = Math.max(P.speed, 32); P.air = false; P.jy = 0; toast('Seaplane', 'Stick up to climb, down to descend. Touch down gently to land, on sea or land.'); }
  else { P.landing = !P.landing; toast(P.landing ? 'Coming in to land' : 'Climbing again', ''); }
  $('#bFly').classList.toggle('sel', P.fly);
}
function flyStep(dt, ix, iy) {
  const boosting = inp.boost || keys.ShiftLeft || keys.ShiftRight; P.speed += clamp((boosting ? 120 : 62) - P.speed, -30 * dt, 26 * dt);
  P.bank = lerp(P.bank || 0, clamp(ix, -1, 1), dt * 3); P.h += P.bank * 1.05 * dt; P.vy = lerp(P.vy, P.landing ? -22 : clamp(iy, -1, 1) * 24, dt * 2.5);
  const nx = clamp(P.x + Math.sin(P.h) * P.speed * dt, -498000, 365000), nz = clamp(P.z - Math.cos(P.h) * P.speed * dt, -190000, 242000), gh = groundAt(nx, nz), floor = Math.max(gh, 0);
  let y = P.y + P.vy * dt;
  if (nahaBlocked(nx, nz, y - 1)) { y = P.y + 14 * dt; P.vy = 14; }      // too low over a roof: pull up
  if (y <= floor + 1.3 * PS && P.vy < 0 && (P.landing || iy < -.3)) {
    P.fly = false; P.landing = false; P.mode = gh > .3 ? 'land' : 'sea'; P.speed = Math.min(P.speed, 22); P.vy = 0; y = floor; $('#bFly').classList.remove('sel');
    if (P.mode === 'sea') { splash(nx - OX, nz - OZ, 26, 6); splashSfx(.3); } toast('Landed', P.mode === 'sea' ? 'Back on the water.' : 'Back on land.');
  } else y = clamp(y, floor + 1.7 * PS, 1800);
  P.x = nx; P.z = nz; P.gh = gh; P.y = y;
  me.position.set(P.x - OX, P.y, P.z - OZ); me.rotation.order = 'YXZ'; me.rotation.set(clamp(P.vy / 70, -.45, .45), -P.h, -P.bank * .7);
  poseIslander(me, P.fly ? 'air' : P.mode, P.craft, false, tNow, P.speed, { dt });
  if (engineGain) { engineGain.gain.value = lerp(engineGain.gain.value, S.muted ? 0 : .05, .1); engineOsc.frequency.value = 70 + P.speed * .7; }
}
function inspectAt(x, y) { if (INSIDE) return; const r = nahaPick(x, y); if (r && r.poi) openBiz(r.poi); else if (r) toast(r.title, r.text); }
function applyStyle() { document.body.classList.toggle('gba', S.gba !== false); $('#style').textContent = 'Menu style: ' + (S.gba !== false ? 'Pixel' : 'Aero'); }
function sayEmote(i) {
  if (!(i >= 0 && i < EMOTES.length)) return; P.emote = i; P.emoteT = Date.now(); P.emoteAt = tNow; if (myBubble) myBubble.removeFromParent();
  myBubble = textSprite([EMOTES[i]], { w: 384, h: 110, stroke: '#ff4fa3' }); myBubbleT = 4; (INSIDE ? inScene : scene).add(myBubble); if (EMOTE_WORD[i]) learn(EMOTE_WORD[i]); if (i === 7 && AC) [0, 2, 4, 5, 4, 2, 3, 5, 4, 2, 0].forEach((n, k) => pluck(n, .4, AC.currentTime + .3 + k * .45)); else pluck((11 - i) % 6, .3);
}
function canHop() { return P.rail ? P.rail.on === 'train' && started : started && !chill && !INSIDE && !P.fly && !P.diving && !P.tow && (P.mode === 'land' ? P.land !== 'kei' : true); }      // on foot, bicycle and jet ski; not the kei car
function canDrift() { return started && !chill && !INSIDE && !P.fly && !P.rail && !P.tow && P.mode === 'land' && P.land === 'kei'; }      // the kei car slides instead of hopping
function skidSfx(v) { if (!AC || S.muted) return; const s = AC.createBufferSource(); s.buffer = AC._noise; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 500; f.Q.value = 7; const g = AC.createGain(), t = AC.currentTime; g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(v, t + .04); g.gain.exponentialRampToValueAtTime(.0005, t + .24); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .3); s.stop(t + .26); }
function jump() {      // every jump is a full 360: a pirouette on foot, a spin on the ride
  if (P.rail) { if (canHop()) P.rail.out = !P.rail.out; return; }
  if (!canHop() || modalOpen || P.air) return; const foot = P.mode === 'land' && !LAND[P.land], v = (foot ? 7.2 : 8.5) * PS;
  P.air = true; P.vy = v; P.spin = 1; P.airT = 0; P.airDur = 2 * v / (20 * PS); P.jumpStamp = Date.now(); if (foot) pluck(4, .18);
}

function collectFloats() {      // ride through a glowing glass float to pick it up
  const now = performance.now();
  for (const ch of nearChunks.values()) for (const o of ch.orbs) {
    if (Math.abs(o.x - P.x) > 3.4 || Math.abs(o.z - P.z) > 3.4) continue; const t = collected.get(o.id); if (t && now - t < 240000) continue;
    collected.set(o.id, now); instDirty = true; const gain = P.luckT > 0 ? 2 : 1; S.glass += gain; ding(1180 + o.c * 140, 1770 + o.c * 210); splash(o.x - OX, o.z - OZ, 8, 3);
    if (S.glass === 5 || S.glass % 10 === 0) toast(S.glass + ' Ryukyu glass', 'Trade them for food at any island stall.');
  }
}
/* ---------------- player ---------------- */
function nearestPlace(onlyNew) { let best = null; for (const p of PLACES) { if (onlyNew && S.stamps[p.id]) continue; if (!best || p.dist < best.dist) best = p; } return best; }
function currentAction() {
  if (INSIDE) return insideAction();
  if (P.rail) return railAction();
  if (P.tow) return { label: 'Beach', fn: () => endTow('done') };
  if (P.fly) return { label: P.landing ? 'Climb again' : 'Land the plane', fn: toggleFly };
  const tw = townAction(); if (tw) return tw;
  if (P.mode === 'land' && P.speed < 16 * PS) {      // at a restaurant door
    const d = shopsAtDoor();
    if (d.length === 1 || (d.length > 1 && d[1].dr - d[0].dr > 1.2)) return { label: 'Go into ' + (d[0].name.length > 18 ? d[0].name.slice(0, 17) + '…' : d[0].name), fn: () => enterShop(d[0]) };
    if (d.length > 1) return { label: 'Go inside (' + d.length + ' places here)', fn: () => { const l = el('div', { class: 'acts' }); for (const q of d.slice(0, 14)) l.append(el('button', { class: 'act', on: { click: () => enterShop(q) } }, el('span', { class: 'ic' }, SHOP[q.kind].icon), el('span', null, el('b', null, q.full), el('small', null, q.addr || SHOP[q.kind].label)))); openModal(el('div', null, el('h2', { id: 'mTitle' }, 'This doorway', el('small', null, d.length + ' places share it')), l)); } };
  }
  const st = railNear(); if (st && P.mode === 'land' && P.speed < 16 * PS) return { label: 'Yui Rail · ' + st.en, fn: () => openStation(st) };
  if (P.diving) return { label: 'Surface', fn: () => { P.diving = false; turtle.visible = false; splash(P.x - OX, P.z - OZ, 14, 3); splashSfx(.2); } };
  const p = nearestPlace(false); if (p && p.dist < 70) return { label: 'Visit ' + p.en, fn: () => openPlace(p) };
  if (P.mode === 'sea' && P.gh < -1.3 && P.speed < 6 * PS) return { label: 'Snorkel here', fn: startDive };
  if (P.shore && P.speed < 14 * PS) return { label: 'Water sports', fn: openSports };
  return null;
}
function doAction() { if (!started || modalOpen) return; const a = currentAction(); if (a) a.fn(); }
let diveLog = 0;
function startDive() {
  P.diving = true; P.speed = 0; diveLog = 3; splash(P.x - OX, P.z - OZ, 16, 3); splashSfx(.25); learn('ino');
  if (Math.random() < .6) { turtle.visible = true; turtle.userData = { x: P.x + Math.sin(P.h) * 9, z: P.z - Math.cos(P.h) * 9, a: Math.random() * 6 }; }
}
/* Surfing: on the board, a wave that rises under you while you point roughly at the shore picks you up. It carries you in at its own pace; steer along it to race the breaking part. */
function surfStep(dt, nx, nz, mag, iy) {
  const B = breakAt(P.x, P.z, tNow, true); if (P.surf) { const s = Math.atan2(B.x, -B.z), d = Math.atan2(Math.sin(P.h - s), Math.cos(P.h - s)); if (iy > -.5 || Math.abs(d) < 1.3) P.h = s + clamp(d, -1.3, 1.3); }      // the wave keeps you pointing in; pull back to get off
  const fx = Math.sin(P.h), fz = -Math.cos(P.h), to = fx * B.x + fz * B.z, along = fx * -B.z + fz * B.x;
  if (!P.surf) { if (B.A > .65 && B.u > -1.35 && B.u < .15 && to > -.1 && (mag > .05 || P.speed > .6)) { P.surf = { m: 0, off: 0 }; splashSfx(.2); } else return [nx, nz]; }
  const W = P.surf; W.off = iy < -.5 ? W.off + dt : 0;
  if (B.A < .3 || B.u > 1.2 || B.u < -2.4 || B.d < 24 || W.off > .35) {
    P.surf = null; P.speed = Math.min(P.speed, 5); if (W.m > 12) { const m = Math.round(W.m), g = Math.floor(m / 40), best = m > (S.surf || 0); if (best) S.surf = m; S.glass += g; ding(988, 1480); toast('Surfed ' + m + ' m', (best ? 'Your longest wave yet. ' : '') + (g ? '+' + g + ' Ryukyu glass' : '')); save(); } return [nx, nz];
  }
  const boost = inp.boost || keys.ShiftLeft || keys.ShiftRight, want = -.46 + (boost ? .12 : 0), vs = clamp(BRK.C + (B.u - want) * B.w * BRK.L * 2.6, 0, 15), va = along * (4.5 + B.A * 3.2) * (boost ? 1.35 : 1); W.va = lerp(W.va || 0, va, Math.min(1, dt * 2.5));
  P.speed = Math.hypot(vs, W.va); W.m += P.speed * dt; W.lean = lerp(W.lean || 0, clamp(along, -1, 1), dt * 4);
  if (Math.random() < dt * 40) { const s = Math.sign(W.va) || 1; emit(P.x - OX - fx * .9, P.y + .2, P.z - OZ - fz * .9, -B.x * 2 + (Math.random() - .5) * 2 + B.z * s * 1.5, 1.5 + Math.random() * 2.5, -B.z * 2 + (Math.random() - .5) * 2 - B.x * s * 1.5, .5 + Math.random() * .7, .8); }
  return [P.x + (B.x * vs - B.z * W.va) * dt, P.z + (B.z * vs + B.x * W.va) * dt];
}
function surfSpot() {      // the nearest good take-off spot in the water around you, facing the beach
  let best = -1e9, bx = 0, bz = 0; for (let j = 2; j < 118; j++) for (let i = 2; i < 118; i++) { const o = (j * CN + i) * 4, d = -COAST.a[o]; if (d < 118 || d > 150) continue; const x = COAST.x + i * 16, z = COAST.z + j * 16, v = COAST.a[o + 3] * 700 - Math.hypot(x - P.x, z - P.z) + Math.sin(x * .0131) * 0; if (v > best) { best = v; bx = x; bz = z; } }
  if (best > -1e8) setPos(bx, bz); const B = breakAt(P.x, P.z, tNow, true); if (B.x || B.z) P.h = cam.yaw = Math.atan2(B.x, -B.z);
}
let sprayT = 0;
function breakerSpray(dt) {      // spindrift off the lips near you
  if (INSIDE || P.fly && P.y > 90) return; sprayT += dt * 26; while (sprayT > 1) { sprayT--; const a = Math.random() * 6.28, r = 6 + Math.random() * 60, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, B = breakAt(x, z, tNow); if (B.A < 1 || B.u < -.4 || B.u > .3) continue; const k = breakAt(x, z, tNow, true); emit(x - OX, B.h + .5, z - OZ, k.x * 3 + (Math.random() - .5) * 2, 1.5 + Math.random() * 2.6, k.z * 3 + (Math.random() - .5) * 2, 1 + Math.random() * 1.6, 1); }
}
const gmove = (x, z) => started && !chill && (x !== P.x || z !== P.z || tNow - SOLID.t > .5);
function bumpSfx(v) { if (!AC || S.muted) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(150, AC.currentTime); o.frequency.exponentialRampToValueAtTime(48, AC.currentTime + .16); g.gain.setValueAtTime(.22 * v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .2); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + .22); }
function updatePlayer(dt) {
  let ix = inp.jx, iy = inp.jy;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
  if (modalOpen || chill) ix = iy = 0;
  if (INSIDE) { insideStep(dt, ix, iy); return; }
  if (P.rail) { railStep(dt, ix, iy); return; }
  if (P.tow) { towStep(dt, ix, iy); return; }
  if (P.fly) { flyStep(dt, ix, iy); return; }
  const mag = Math.min(1, Math.hypot(ix, iy)), sea = P.mode === 'sea', ci = CRAFT_INFO[P.craft];
  const ride = !sea && !chill ? LAND[P.land] : null, biking = !!ride;
  let maxS = P.diving ? 3.2 : sea ? ci.max : ride ? ride.max : 7.5, turn = P.diving ? 5 : sea ? ci.turn : ride ? ride.turn : 10, acc = P.diving ? 6 : sea ? ci.acc : ride ? ride.acc : 30;
  const drift = (inp.drift || keys.Space) && canDrift() && !P.air && P.speed > 7 * PS; if (drift) { turn *= 2.7; maxS *= .72; } P.drift = drift;      // the nose swings round nearly twice as fast, the wheels let go
  maxS *= PS; acc *= PS;      // half-scale world: you cover real ground twice as fast
  const board = sea && P.craft === 'sup' && !P.diving, held = inp.boost || keys.ShiftLeft || keys.ShiftRight, boosting = held && (mag > .1 || board) && !P.diving;      // no cooldown
  if (boosting && !board) maxS *= sea ? 1.6 : 1.7;
  P.stroke = board && held && !P.surf && !P.air; if (board) { P.strokeT = P.stroke ? (P.strokeT || 0) + dt * 5.2 : 0; maxS = P.stroke ? 7.6 + 1.5 * Math.abs(Math.sin(P.strokeT)) : 1.4; if (P.stroke && Math.floor(P.strokeT / Math.PI) !== P.strokeN) { P.strokeN = Math.floor(P.strokeT / Math.PI); const s = P.strokeN % 2 ? 1 : -1; for (let i = 0; i < 6; i++) emit(P.x + Math.sin(P.h) * .5 + Math.cos(P.h) * s * .62 - OX, P.y + .15, P.z - Math.cos(P.h) * .5 + Math.sin(P.h) * s * .62 - OZ, (Math.random() - .5) * 1.5 - Math.sin(P.h) * 2, 1 + Math.random() * 1.6, (Math.random() - .5) * 1.5 + Math.cos(P.h) * 2, .35 + Math.random() * .4, .6); } }      // lying down you only drift; Boost is the arm stroke that takes you out
  if (P.buffT > 0) { P.buffT -= dt; maxS *= 1.15; } if (P.luckT > 0) P.luckT -= dt;
  if (mag > .05) {
    const want = cam.yaw + Math.atan2(ix, iy); let dh = want - P.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const stepA = turn * dt * ((sea && !P.diving) || biking ? .35 + .65 * Math.min(1, P.speed / 6 + .3) : 1); P.h += clamp(dh, -stepA, stepA);
    P.lean = lerp(P.lean || 0, clamp(dh, -1, 1) * (sea || biking ? .35 : 0), dt * 5);
  } else P.lean = lerp(P.lean || 0, 0, dt * 5);
  P.speed += clamp((board && P.stroke ? 1 : mag) * maxS - P.speed, -acc * dt * 1.6, acc * dt);
  if (P.land !== 'kei' || !ride || P.vh === undefined || P.speed < 1) P.vh = P.h; else { let e = P.h - P.vh; e = Math.atan2(Math.sin(e), Math.cos(e)); P.vh += e * (1 - Math.exp(-dt * (drift ? 7.5 : 13))); P.slip = e; }      // where the car is going, as opposed to where it points
  if (drift && Math.abs(P.slip) > .12) { const k = Math.min(1, Math.abs(P.slip) * 1.6); for (const s of [-1, 1]) if (Math.random() < k * dt * 50) { const bx = P.x - Math.sin(P.h) * 1.35 + Math.cos(P.h) * s * .62 - OX, bz = P.z + Math.cos(P.h) * 1.35 + Math.sin(P.h) * s * .62 - OZ; emit(bx, P.y + .14, bz, (Math.random() - .5) * 1.6, .5 + Math.random() * 1.1, (Math.random() - .5) * 1.6, .45 + Math.random() * .4, .8); } if (tNow - (P.skidT || 0) > .13) { P.skidT = tNow; skidSfx(.02 + .05 * k); } }
  let nx = P.x + Math.sin(P.vh) * P.speed * dt, nz = P.z - Math.cos(P.vh) * P.speed * dt;
  if (sea && P.craft === 'sup' && !P.diving && (!P.air || P.surf)) [nx, nz] = surfStep(dt, nx, nz, mag, iy); else P.surf = null;
  nx = clamp(nx, -498000, 365000); nz = clamp(nz, -190000, 242000);
  if (!sea && !P.diving && gmove(nx, nz)) {      // trees, poles, benches, parked cars: solid too
    [nx, nz] = solidMove(P.x, P.z, nx, nz, ride ? (P.land === 'kei' ? .95 : .42) : .30, P.y);
    if (_so.hit) { const into = -(Math.sin(P.h) * _so.hx - Math.cos(P.h) * _so.hz); if (into > .35) { if (ride && P.speed * into > 7 && tNow - (P.bumpT || 0) > .4) { P.bumpT = tNow; bumpSfx(Math.min(1, P.speed / 24)); } P.speed *= ride ? Math.max(0, 1 - into * Math.min(1, dt * 14)) : Math.max(0, 1 - into * dt * 9); } }
  }
  if (!P.diving && nahaBlocked(nx, nz, P.y + .5, 1) && !nahaBlocked(P.x, P.z, P.y + .5, 1)) {      // buildings are solid: slide along the wall
    if (!nahaBlocked(nx, P.z, P.y + .5, 1)) nz = P.z; else if (!nahaBlocked(P.x, nz, P.y + .5, 1)) nx = P.x; else { nx = P.x; nz = P.z; }
    P.speed *= Math.max(0, 1 - dt * 5);
  }
  let gh = groundAt(nx, nz);
  if (sea) {
    if (P.diving) { if (gh > -1.0) { nx = P.x; nz = P.z; gh = P.gh; P.speed = 0; } }
    else if (gh > .55) { P.mode = 'land'; if (!LAND[P.land]) P.speed = Math.min(P.speed, 5 * PS); splash(nx - OX, nz - OZ, 8, 3); }
  } else if (gh < -.5 && !P.air) { P.mode = 'sea'; splash(nx - OX, nz - OZ, 14, 4); splashSfx(.25); if (!S.launched) { S.launched = 1; toast('On the water', 'Hold Boost and look for glowing Ryukyu glass floats.'); } }
  P.x = nx; P.z = nz; P.gh = gh;
  const surf = waveH(P.x - OX, P.z - OZ, tNow);
  if (P.mode === 'sea' && P.craft === 'jetski' && !P.air && !P.diving && P.speed > 12) { const v = (surf - (P.sy === undefined ? surf : P.sy)) / Math.max(dt, .004); if ((P.sv || 0) > 3.2 && v < .5) { P.air = true; P.vy = Math.min(7.5, P.sv * .9 + 1); P.spin = 0; P.airT = 0; P.airDur = 1; splash(P.x - OX, P.z - OZ, 12, 4); } P.sv = v; } else P.sv = 0; P.sy = surf;      // hit the back of a breaker fast and you fly
  let base;
  if (P.diving) base = lerp(P.y, Math.max(gh + .9, -2.2), dt * 3);
  else if (P.mode === 'sea') base = Math.max(surf, gh + .12);
  else base = gh;
  if (P.air) { P.airT = (P.airT || 0) + dt; P.vy -= 20 * PS * dt; P.jy += P.vy * dt; if (P.jy <= 0) { P.jy = 0; P.air = false; P.spin = 0; if (P.mode === 'sea') { splash(P.x - OX, P.z - OZ, 22, 6); splashSfx(.3); } } }
  P.y = base + P.jy;
  // wake
  if (P.mode === 'sea' && !P.diving && !P.air && P.speed > 5) {
    const n = P.speed > 18 ? 3 : 1, bx = P.x - Math.sin(P.h) * 1.6 - OX, bz = P.z + Math.cos(P.h) * 1.6 - OZ;
    for (let i = 0; i < n; i++) { const sd = (Math.random() - .5) * 2; emit(bx + Math.cos(P.h) * sd, .15, bz + Math.sin(P.h) * sd, -Math.sin(P.h) * P.speed * .25 + (Math.random() - .5) * 2, 1 + Math.random() * P.speed * .14, Math.cos(P.h) * P.speed * .25 + (Math.random() - .5) * 2, .5 + Math.random() * .8, .9); }
  }
  // pose
  me.position.set(P.x - OX, P.y, P.z - OZ); me.rotation.set(0, 0, 0);
  me.rotation.order = 'YXZ'; me.rotation.y = -P.h;
  if (P.mode === 'sea' && !P.diving) {
    const e = 1.2, rx = P.x - OX, rz = P.z - OZ, fwd = waveH(rx + Math.sin(P.h) * e, rz - Math.cos(P.h) * e, tNow) - waveH(rx - Math.sin(P.h) * e, rz + Math.cos(P.h) * e, tNow);
    me.rotation.x = clamp(fwd * .35 + (P.air ? P.vy * .03 : 0) + (boosting ? .08 : 0), -.5, .5); me.rotation.z = -(P.lean || 0);
    if (P.surf) { me.rotation.x = clamp(me.rotation.x, -.25, .12); me.rotation.z = -(P.surf.lean || 0) * .42; }
  }
  const onRide = P.mode === 'land' && !chill && LAND[P.land] ? P.land : null;
  if (onRide) {      // wheels follow the slope; the bicycle leans into a turn, the cars roll out of it
    const e = 1.2 * PS, sl = groundAt(P.x + Math.sin(P.h) * e, P.z - Math.cos(P.h) * e) - groundAt(P.x - Math.sin(P.h) * e, P.z + Math.cos(P.h) * e);
    P.pitch = lerp(P.pitch || 0, P.air ? 0 : clamp(Math.atan2(sl, 2.4 * PS), -.5, .5), dt * 8); me.rotation.x = P.pitch; me.rotation.z = onRide === 'bike' ? -(P.lean || 0) : (P.lean || 0) * (P.drift ? .55 : .3);
  }
  poseIslander(me, chill ? 'sit' : P.mode, P.craft, P.diving, tNow, P.speed / PS, poseOpt({ dt, ride: onRide, surf: P.surf, lean: P.surf ? P.surf.lean : 0, air: P.air, lift: P.jy, stroke: P.stroke ? P.strokeT : 0, spin: P.air && P.spin ? clamp(P.airT / P.airDur, 0, 1) : 0 }));
  if (engineGain) { const car = onRide === 'kei', on = ((P.mode === 'sea' && P.craft === 'jetski' && !P.diving) || (car && P.speed > .5)) && !S.muted; engineGain.gain.value = lerp(engineGain.gain.value, on ? .012 + Math.min(.05, P.speed * .0018) : 0, .1); engineOsc.frequency.value = (P.mode === 'land' && P.land === 'kei' ? 38 : 46) + P.speed / PS * (P.mode === 'land' && P.land === 'kei' ? 2 : 3.2); }
  collectFloats();
  // sea life
  if (P.diving) {
    diveLog -= dt;
    if (turtle.visible) { const u = turtle.userData; u.a += dt * .35; const tx = u.x + Math.cos(u.a) * 6, tz = u.z + Math.sin(u.a) * 6; turtle.position.set(tx - OX, Math.max(P.gh + 1, -2.4), tz - OZ); turtle.rotation.y = -u.a; if (Math.hypot(tx - P.x, tz - P.z) < 7 && !S.fish[5]) logFish(5); }
    if (diveLog <= 0 && schoolsNear > 0) { diveLog = 5; const reg = regionAt(P.x, P.z), cand = []; DATA.fish.forEach((f, i) => { if (i !== 5 && f[3].includes(reg)) cand.push(i); }); const fresh = cand.filter((i) => !S.fish[i]); if (fresh.length) logFish(fresh[Math.floor(Math.random() * fresh.length)]); }
  }
}
function logFish(i) { S.fish[i] = 1; const f = DATA.fish[i]; toast('Sea life: ' + f[0], f[1] + ' · ' + f[2]); ding(880, 1320); save(); }

function updateCamera(dt) {
  if (INSIDE) { insideCam(); return; }
  if (P.rail) { railCam(dt); return; }
  if (camera.near !== 1) { camera.near = 1; camera.updateProjectionMatrix(); me.visible = true; }
  const moving = P.speed > 1.5;
  if (!started) { cam.yaw = P.h + Math.PI + Math.sin(tNow * .3) * .35; cam.pitch = .1; cam.dist = 5; }
  else if (chill) { cam.yaw = lerp(cam.yaw, -Math.PI / 2 + Math.sin(tNow * .1) * .25, dt); cam.pitch = lerp(cam.pitch, .08, dt); cam.dist = lerp(cam.dist, 7, dt); }
  else if (moving && tNow - cam.lastDrag > 2.2) { let d = P.h - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 1.6); }
  const dist = P.diving ? Math.min(cam.dist, 5.5) * PS : P.fly ? (cam.dist + 9) * PS + P.speed * .05 : cam.dist * PS + (started ? P.speed * .13 : 0), pitch = P.diving ? Math.min(cam.pitch, .12) : cam.pitch;
  const tx = P.x - OX, ty = P.y + (P.diving ? .4 : 2.1) * PS, tz = P.z - OZ, cp = Math.cos(pitch);
  let cx = tx - Math.sin(cam.yaw) * dist * cp, cz = tz + Math.cos(cam.yaw) * dist * cp, cy = ty + dist * Math.sin(pitch) + .4;
  if (MARKS.solids.length && started && !P.fly && !P.diving) { const f = markSight(P.x, ty, P.z, cx + OX, cy, cz + OZ); cam.clear = f < (cam.clear || 1) ? f : lerp(cam.clear || 1, f, Math.min(1, dt * 4)); cx = lerp(tx, cx, cam.clear); cy = lerp(ty, cy, cam.clear); cz = lerp(tz, cz, cam.clear); const hid = cam.clear * dist < 1.5; if (hid !== !!cam.hid) { cam.hid = hid; me.visible = !hid; } } else if (cam.hid) { cam.hid = false; me.visible = true; }
  if (MARKS.ceil && !P.fly) cy = Math.min(cy, MARKS.ceil);
  const g = groundAt(cx + OX, cz + OZ);
  if (P.diving) cy = Math.min(Math.max(cy, g + .5), -.45); else cy = Math.max(cy, Math.max(g, 0) + 1.1);
  camera.position.set(cx, cy, cz); camera.lookAt(tx, ty, tz);
  const want = 62 + clamp((P.speed / PS - 22) * .7, 0, 14); if (Math.abs(camera.fov - want) > .1) { camera.fov = lerp(camera.fov, want, dt * 3); camera.updateProjectionMatrix(); }
}

/* ---------------- world placement ---------------- */
function rebase(x, z) {
  OX = Math.round(x / 4096) * 4096; OZ = Math.round(z / 4096) * 4096; clearChunks(); lastCK = ''; syncPlaces(); updateShore(x, z, true); shoreRectSync();
  planChunks(x, z); pumpChunks(1e9); rebuildInstances(); syncNaha(); syncMarks();
  for (let i = 0; i < PN; i++) pLife[i] = 0;
}
function setPos(x, z) { if (INSIDE) { INSIDE = null; scene.add(me); me.scale.setScalar(PS); } P.tow = null; P.rail = null; P.surf = null; towHide(); P.fly = false; P.landing = false; $('#bFly').classList.remove('sel'); P.x = x; P.z = z; P.speed = 0; P.diving = false; P.air = false; P.jy = 0; turtle.visible = false; const h = heightAt(x, z); P.gh = h; P.mode = h > .3 ? 'land' : 'sea'; P.y = Math.max(h, 0); rebase(x, z); }
function travelTo(x, z, label, look) {      // look: something to face on arrival
  closeModal(); loadShow(label);
  setTimeout(() => { setPos(x, z); if (look) { P.h = Math.atan2(look.x - x, -(look.z - z)); MARKS.nudge = tNow + 9; } cam.yaw = P.h; LOAD.t0 = performance.now(); LOAD.stage = 0; save(); }, 420); LOAD.stage = 1;
}

/* ---------------- modals ---------------- */
function openModal(node) { const b = $('#mBody'); b.textContent = ''; b.append(node); $('#modal').hidden = false; modalOpen = true; inp.boost = false; }
function closeModal() { $('#modal').hidden = true; modalOpen = false; }
const SEAL = { chatan: '北谷', naha: '波の上', kokusai: '国際通り', shuri: '首里城', zanpa: '残波岬', maeda: '青の洞窟', manzamo: '万座毛', nago: '名護湾', sesoko: '瀬底', churaumi: '美ら海', ie: '伊江島', kouri: '古宇利島', ogimi: '大宜味', hedo: '辺戸岬', katsuren: '勝連城', sefa: '斎場御嶽', peace: '平和祈念', itoman: '糸満', zamami: '座間味', tokashiki: '阿波連', kume: '久米島', miyako: '前浜', irabu: '伊良部', ishigaki: '石垣港', kabira: '川平湾', taketomi: '竹富島', iriomote: '西表島', hateruma: '波照間', yonaguni: '西崎' };
function seal(p, on) { return el('div', { class: 'seal' + (on ? '' : ' off') }, el('span', null, SEAL[p.id] || p.jp.slice(0, 4)), el('small', null, on ? 'RYUKYU WORLD' : '?')); }
function wordCard(id) { const w = DATA.words[id]; return el('div', { class: 'word' }, el('b', null, w[0] + '  ' + w[1]), w[2]); }
function openPlace(p) {
  const first = !S.stamps[p.id];
  if (first) { S.stamps[p.id] = Date.now(); ding(660, 990); pluck(0, .4); pluck(3, .4, AC ? AC.currentTime + .12 : 0); pluck(5, .4, AC ? AC.currentTime + .24 : 0); }
  S.words[p.word] = 1; save();
  const acts = el('div', { class: 'acts' });
  if (p.cat === 'beach' || atShore()) acts.append(el('button', { class: 'act', on: { click: openSports } }, el('span', { class: 'ic' }, '🚤'), el('span', null, el('b', null, 'Water sports マリンスポーツ'), el('small', null, 'Water ski, wakeboard, banana boat or parasail, from this beach.'))));
  if (p.food) {
    const f = DATA.foods[p.food], price = 2;
    const btn = el('button', { class: 'act', on: { click: () => {
      if (S.glass < price) { info.textContent = 'You need ' + price + ' Ryukyu glass. They float on the lagoon just offshore: ride through them.'; return; }
      S.glass -= price; S.foods[p.food] = 1; P.buffT = 150; S.words.kwatchi = 1; S.words.nuchigusui = 1; bagGive(p.food, 1); save();
      info.textContent = ''; info.append(el('b', null, 'Kwatchī sabira! '), f[3] + ' You ride 15% faster for a while, and a second portion is in your bag.'); ding(990, 1485); btn.disabled = true;
    } } }, el('span', { class: 'ic' }, f[0]), el('span', null, el('b', null, 'Eat ' + f[1] + ' ' + f[2]), el('small', null, price + ' Ryukyu glass · you have ' + S.glass)));
    acts.append(btn);
  }
  if (p.sanshin) acts.append(el('button', { class: 'act', on: { click: openSanshin } }, el('span', { class: 'ic' }, '🪕'), el('span', null, el('b', null, 'Play the sanshin 三線'), el('small', null, 'Someone left one on the bench.'))));
  if (!p.quiet) acts.append(el('button', { class: 'act', on: { click: (e) => { P.luckT = 150; info.textContent = 'The shisa pair guards the island: one mouth open to scare off bad spirits, one closed to keep the good in. Glass floats count double for a while.'; ding(784, 1175); e.currentTarget.disabled = true; } } }, el('span', { class: 'ic' }, '🦁'), el('span', null, el('b', null, 'Pat the shisa シーサー'), el('small', null, 'For a little luck.'))));
  acts.append(el('button', { class: 'act', on: { click: () => { closeModal(); chill = true; $('#hud').hidden = true; $('#chill').hidden = false; S.words.yuntaku = 1; } } }, el('span', { class: 'ic' }, '🌅'), el('span', null, el('b', null, p.quiet ? 'Sit quietly' : 'Sit and watch the sea'), el('small', null, 'No goals. Just the west sky.'))));
  const info = el('p', { 'aria-live': 'polite' });
  openModal(el('div', null,
    el('div', { class: 'head' }, seal(p, true), el('div', null, el('h2', { id: 'mTitle' }, p.en, el('small', null, p.jp)), first ? el('small', { style: 'color:#d8322a;font-weight:800' }, 'Stamp collected · ' + Object.keys(S.stamps).length + ' of ' + PLACES.length) : null)),
    el('p', null, p.note), acts, info, wordCard(p.word)));
}
function openSanshin() {
  let played = 0; const msg = el('p', null, 'Three strings, a snakeskin body, and the Ryukyu scale: C E F G B. Tap the pads. The characters are kunkunshi, the old sanshin notation.');
  const pads = el('div', { class: 'pads' });
  NOTES.forEach((f, i) => pads.append(el('button', { class: 'pad', on: { pointerdown: (e) => { pluck(i, .6); played++; e.currentTarget.classList.add('hit'); const b = e.currentTarget; setTimeout(() => b.classList.remove('hit'), 120); if (played === 12) { msg.textContent = 'That is a song. When the tempo rises, everyone stands up for kachāshī.'; S.words.kachashi = 1; S.sanshin = 1; save(); } } } }, KUNKUNSHI[i], el('small', null, SOLFA[i] + (i > 4 ? '′' : '')))));
  openModal(el('div', null, el('h2', { id: 'mTitle' }, 'Sanshin', el('small', null, '三線')), msg, pads));
}
function passportBody(tab) {      // stamps, food, words and sea life: shown under Activities in the bag
  const body = el('div');
  const names = ['Stamps ' + Object.keys(S.stamps).length + '/' + PLACES.length, 'Food ' + Object.keys(S.foods).length + '/' + Object.keys(DATA.foods).length, 'Words ' + Object.keys(S.words).length + '/' + Object.keys(DATA.words).length, 'Sea life ' + Object.keys(S.fish).length + '/' + DATA.fish.length];
  const tabs = el('div', { class: 'tabs', role: 'tablist' }); names.forEach((n, i) => tabs.append(el('button', { role: 'tab', 'aria-selected': String(i === tab), on: { click: () => openBag(1, i) } }, n)));
  if (tab === 0) { const g = el('div', { class: 'grid' }); for (const p of PLACES) g.append(el('div', { style: 'text-align:center;font-size:11px' }, seal(p, !!S.stamps[p.id]), el('div', { style: 'margin-top:4px' }, S.stamps[p.id] ? p.en : DATA.regions[p.region].name))); body.append(g); }
  if (tab === 1) { const l = el('div', { class: 'list' }); for (const k in DATA.foods) { const f = DATA.foods[k], on = S.foods[k]; l.append(el('div', { class: 'item' + (on ? '' : ' off') }, el('span', { class: 'ic' }, on ? f[0] : '🍽'), el('span', null, el('b', null, on ? f[1] + ' ' + f[2] : 'Not tasted yet'), on ? el('div', null, f[3]) : null))); } body.append(l); }
  if (tab === 2) { const l = el('div', { class: 'list' }); for (const k in DATA.words) { const w = DATA.words[k], on = S.words[k]; l.append(el('div', { class: 'item' + (on ? '' : ' off') }, el('span', null, el('b', null, on ? w[0] + '  ' + w[1] : '· · ·'), on ? el('div', null, w[2]) : null))); } body.append(l); }
  if (tab === 3) { const l = el('div', { class: 'list' }); DATA.fish.forEach((f, i) => { const on = S.fish[i]; l.append(el('div', { class: 'item' + (on ? '' : ' off') }, el('span', { class: 'ic' }, on ? (i === 5 ? '🐢' : i === 7 ? '🐍' : '🐠') : '🌊'), el('span', null, el('b', null, on ? f[0] + ' ' + f[1] : 'Not met yet'), on ? el('div', null, f[2]) : el('div', null, 'Stop over a reef and snorkel.')))); }); body.append(l); }
  return el('div', null, tabs, body);
}

/* ---------------- HUD ---------------- */
let hudT = 0, curMuni = '';
const mini = $('#mini'), mc = mini.getContext('2d');
function updateHud(dt) {
  hudT -= dt; const a = currentAction(), ab = $('#act'); ab.hidden = !a; if (a && ab.textContent !== a.label) ab.textContent = a.label; syncRideButtons(); const hb = $('#bJump'), ch = canHop() || canDrift(); if (hb.hidden === ch) hb.hidden = !ch; const jl = P.rail ? P.rail.out ? 'Inside' : 'Outside' : P.mode === 'land' && !LAND[P.land] ? 'Jump' : canDrift() ? 'Drift' : 'Hop'; if (!P.tow) { const bl = P.mode === 'land' && !LAND[P.land] && !P.fly ? 'Run' : 'Boost', bs = $('#bBoost').firstChild; if (bs.textContent !== bl) { bs.textContent = bl; bs.parentNode.setAttribute('aria-label', bl); } } if (hb.firstChild.textContent !== jl) { hb.firstChild.textContent = jl; hb.setAttribute('aria-label', jl); }
  if (hudT > 0) return; hudT = .25; P.shore = !INSIDE && !P.fly && !P.tow && atShore();
  let code = ''; for (const r of muniRings) { if (P.x < r.bb[0] || P.x > r.bb[2] || P.z < r.bb[1] || P.z > r.bb[3]) continue; if (inRing(r, P.x, P.z)) { code = r.code; break; } }
  const loc = $('#loc'), m = DATA.muni[code];
  loc.firstChild.textContent = P.rail ? railTitle() : INSIDE ? INSIDE.q.name : P.tow ? P.tow.K.label + ' ' + P.tow.K.jp : m ? m[1] + ' ' + m[0] : 'On the water 海上'; loc.lastChild.textContent = P.rail ? railSub() : INSIDE ? (INSIDE.q.addr || SHOP[INSIDE.q.kind].label).slice(0, 44) : P.tow ? towHud() : P.fly ? 'Altitude ' + Math.round(P.y * WS) + ' m · ' + Math.round(P.speed * WS * 3.6) + ' km/h' : P.surf ? 'Surfing ' + Math.round(P.surf.m) + ' m' : '';
  if (code !== curMuni) { curMuni = code; }
  const tg = $('#target');      // only there while you follow a place picked on the map
  if (guide) { guide.dist = Math.hypot(guide.x - P.x, guide.z - P.z); if (guide.dist < 60) { toast('You made it!', guide.en); guide = null; } }
  tg.hidden = !guide; if (guide) { tg.firstChild.style.transform = `rotate(${Math.atan2(guide.x - P.x, -(guide.z - P.z)) - cam.yaw}rad)`; tg.lastChild.textContent = guide.en + ' · ' + fmtDist(guide.dist); }
  $('#glass').textContent = S.glass;
  $('#buff').textContent = (P.buffT > 0 ? 'Māsan boost ' : '') + (P.luckT > 0 ? 'Shisa luck ×2' : '');
  $('#online').hidden = !(ROOM && onlineN > 1); $('#online').textContent = onlineN + ' islanders online';
  drawMini();
}
/* Minimap, north up. Small by default; hovering or tapping it makes it big. Then: drag to look around, slider or wheel to zoom, tap a place for its card. */
let miniPin = false, miniHover = false, miniX = 0, miniZ = 0, miniSel = null, miniHits = [], miniDrag = null, guide = null;
const miniBox = $('#miniBox'), miniZoom = $('#miniZoom'), miniCard = $('#miniCard');
const miniV = () => S.mapZ === undefined ? 67 : clamp(+S.mapZ || 0, 0, 100);
function miniRadius(big) { const R = 260000 * Math.pow(400 / 260000, miniV() / 100); return big ? R : Math.min(R, 20000); }      // the whole prefecture zoomed right out, 400 m right in
const MINI_GAP = 25, PIN_ICON = { shop: '🏪', beach: '🏖️', rail: '🚝', air: '✈️', sight: '📍' };
function drawMini() {
  const S2 = mini.width, big = S2 > 300, R = miniRadius(big), k = S2 / 2 / R, CX = P.x + (big ? miniX : 0), CZ = P.z + (big ? miniZ : 0), sx = (x) => (x - CX) * k + S2 / 2, sy = (z) => (z - CZ) * k + S2 / 2;
  mc.fillStyle = '#1b8fee'; mc.fillRect(0, 0, S2, S2); mc.beginPath();
  for (const r of R > 15000 ? coarseRings : coastRings) { if (r.bb[2] < CX - R || r.bb[0] > CX + R || r.bb[3] < CZ - R || r.bb[1] > CZ + R) continue; for (let i = 0; i < r.n; i++) { const x = sx(r.xs[i]), y = sy(r.zs[i]); if (i) mc.lineTo(x, y); else mc.moveTo(x, y); } mc.closePath(); }
  mc.lineWidth = R > 60000 ? 4 : 9; mc.strokeStyle = 'rgba(110,245,225,.6)'; mc.lineJoin = 'round'; mc.stroke(); mc.fillStyle = '#8fe01f'; mc.fill(); mc.lineWidth = 1.5; mc.strokeStyle = '#fff6d8'; mc.stroke();
  miniHits = [];
  for (const p of PLACES) { if (Math.abs(p.x - CX) > R || Math.abs(p.z - CZ) > R) continue; miniHits.push({ x: sx(p.x), y: sy(p.z), p }); }
  if (big && R < 60000 || !big && R < 3000) {      // beaches, stations, airports and sights: small marks that give way to each other until there is room
    const near = MINI_GAP, taken = miniHits.slice(); for (const p of MARKS.pins) {
      if (Math.abs(p.x - CX) > R || Math.abs(p.z - CZ) > R || p.kind === 'rail' && R > 9000 || p.kind === 'shop' && R > 1700) continue; const q = { x: sx(p.x), y: sy(p.z), p }, on = miniSel && miniSel.p === p; if (!on && taken.some((o) => Math.abs(o.x - q.x) < near && Math.abs(o.y - q.y) < near)) continue; taken.push(q); miniHits.push(q);
    }
  }
  for (const [id, r] of remotes) { if (Math.abs(r.x - CX) > R || Math.abs(r.z - CZ) > R) continue; miniHits.push({ x: sx(r.x), y: sy(r.z), peer: id }); }
  const isSel = (q) => miniSel && (q.p ? miniSel.p === q.p : miniSel.peer === q.peer), far = R > 60000 ? .72 : 1;
  miniHits.sort((a, b) => isSel(a) - isSel(b));      // the picked one goes on top
  for (const q of miniHits) {
    if (q.p && q.p.pin) {
      if (!big) { mc.beginPath(); mc.arc(q.x, q.y, 3, 0, 6.3); mc.fillStyle = '#fff'; mc.fill(); mc.lineWidth = 1.5; mc.strokeStyle = '#0b3f9e'; mc.stroke(); continue; }
      const on = isSel(q); mc.beginPath(); mc.arc(q.x, q.y, on ? 17 : 12.5, 0, 6.3); mc.fillStyle = on ? '#ffd23c' : '#fff'; mc.fill(); mc.lineWidth = 2.5; mc.strokeStyle = '#0b3f9e'; mc.stroke(); mc.font = (on ? 21 : 15) + 'px sans-serif'; mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.fillStyle = '#0b3f9e'; mc.fillText(PIN_ICON[q.p.kind], q.x, q.y + 1); continue;
    }
    const on = big && isSel(q), r = (big ? 13 * far : 6) * (on ? 1.35 : 1); mc.beginPath(); mc.arc(q.x, q.y, r, 0, 6.3); mc.fillStyle = on ? '#ffd23c' : q.peer ? '#eaff7a' : S.stamps[q.p.id] ? '#19c8ff' : '#ff4fa3'; mc.fill(); mc.lineWidth = big ? 4 * far : 2; mc.strokeStyle = q.peer ? '#2c9a14' : '#fff'; mc.stroke();
  }
  if (big) {      // room for names, a scale bar and a north mark
    mc.font = '800 21px ' + getComputedStyle(document.body).fontFamily; mc.textAlign = 'center'; mc.textBaseline = 'bottom'; mc.lineJoin = 'round';
    let bar = 100; for (const m of [200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000]) if (m * k < S2 * .3) bar = m;
    const bw = bar * k, bx = S2 / 2 - bw / 2, by = S2 - 24, lab = bar >= 1000 ? bar / 1000 + ' km' : bar + ' m', used = [[S2 / 2 - 80, by - 36, S2 / 2 + 80, S2], [0, 0, 44, 40]];
    const ink = (t, x, y) => { mc.lineWidth = 5; mc.strokeStyle = 'rgba(255,255,255,.92)'; mc.strokeText(t, x, y); mc.fillStyle = '#0b3f9e'; mc.fillText(t, x, y); };
    const order = miniHits.filter((q) => q.p).sort((a, b) => isSel(b) - isSel(a) || (a.p.pin || 0) - (b.p.pin || 0) || Math.hypot(a.x - S2 / 2, a.y - S2 / 2) - Math.hypot(b.x - S2 / 2, b.y - S2 / 2));
    for (const q of order) {      // names that would sit on another name are left out until you zoom in
      const t = q.p.en.length > 24 ? q.p.en.slice(0, 23) + '…' : q.p.en, w = mc.measureText(t).width / 2 + 5, x = clamp(q.x, w, S2 - w), below = q.y < 44, y = below ? q.y + 40 : q.y - 15, box = [x - w, y - 24, x + w, y + 2];
      if (used.some((o) => o[0] < box[2] && o[2] > box[0] && o[1] < box[3] && o[3] > box[1])) continue; used.push(box); ink(t, x, y);
    }
    mc.lineCap = 'round'; mc.beginPath(); mc.moveTo(bx, by); mc.lineTo(bx + bw, by); mc.lineWidth = 9; mc.strokeStyle = '#fff'; mc.stroke(); mc.lineWidth = 4; mc.strokeStyle = '#0b3f9e'; mc.stroke(); mc.lineCap = 'butt'; ink(lab, S2 / 2, by - 8); ink('N', 24, 34);
  }
  const px = sx(P.x), py = sy(P.z), f = !big ? 1 : miniHits.some((q) => Math.hypot(q.x - px, q.y - py) < 16) ? .95 : 1.6; mc.save(); mc.translate(px, py);      // smaller on top of a dot, so the dot still shows
  mc.scale(f, f); mc.rotate(P.h); mc.beginPath(); mc.moveTo(0, -11); mc.lineTo(7, 8); mc.lineTo(0, 4); mc.lineTo(-7, 8); mc.closePath(); mc.fillStyle = '#fff'; mc.fill(); mc.lineWidth = 2; mc.strokeStyle = '#0a56d8'; mc.stroke(); mc.restore();
}
function miniPick(q) {      // the card under the map
  miniSel = q ? (q.p ? { p: q.p } : { peer: q.peer }) : null; miniCard.hidden = !q; miniCard.textContent = '';
  if (q) {
    const r = q.peer ? remotes.get(q.peer) : null, t = q.p || r; if (!t) { miniSel = null; miniCard.hidden = true; return; }
    const shut = () => { miniPin = miniHover = false; miniSync(); }, d = fmtDist(Math.hypot(t.x - P.x, t.z - P.z)) + ' away', off = r ? 6 : 0;
    miniCard.append(el('b', null, r ? r.name : t.en + ' ' + t.jp), el('small', null, r ? d : d + (t.pin ? '' : S.stamps[t.id] ? ' · stamp collected' : ' · no stamp yet')),
      el('div', null, el('button', { class: 'main', on: { click: () => { shut(); guide = null; if (t.st) goPlatformFrom(t.st); else { const at = t.pin ? pinSpot(t) : [t.x + off, t.z + off]; travelTo(at[0], at[1], r ? 'Going to say haisai…' : 'Sailing to ' + t.en + '…', t.pin ? t : null); } } } }, r ? 'Join' : t.st ? 'Go to the platform' : 'Go there now'),
        r ? null : el('button', { on: { click: () => { guide = guide === t ? null : t; shut(); } } }, guide === t ? 'Stop guiding' : 'Guide me')));
  }
  drawMini();
}
function miniSync() {
  const big = miniPin || miniHover || !!miniDrag; if (miniBox.classList.contains('big') === big) return;
  miniBox.classList.toggle('big', big); miniBox.parentNode.classList.toggle('front', big); $('#miniZoomRow').hidden = !big; miniZoom.value = miniV(); mini.width = mini.height = big ? 600 : 208; miniX = miniZ = 0; miniSel = null; miniCard.hidden = true; drawMini();
}
function miniSetZoom(v, keep) { S.mapZ = clamp(Math.round(v), 0, 100); miniZoom.value = S.mapZ; drawMini(); if (keep) save(); }
miniBox.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { miniHover = true; miniSync(); } });
miniBox.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { miniHover = false; miniSync(); } });
mini.addEventListener('pointerdown', (e) => { miniDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: miniX, oz: miniZ, big: miniBox.classList.contains('big'), moved: false }; mini.setPointerCapture(e.pointerId); });
mini.addEventListener('pointermove', (e) => {
  const c = mini.getBoundingClientRect(), g = miniDrag;
  if (!g) { if (mini.width > 300) mini.style.cursor = miniAt(e, c) ? 'pointer' : 'grab'; return; }
  if (g.id !== e.pointerId || !g.big) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.moved && Math.hypot(dx, dy) < 7) return;
  g.moved = true; const m = 2 * miniRadius(true) / c.width; miniX = g.ox - dx * m; miniZ = g.oz - dy * m; drawMini();
});
function miniAt(e, c) { const f = mini.width / c.width, x = (e.clientX - c.left) * f, y = (e.clientY - c.top) * f; let best = null, bd = 22 * f; for (const q of miniHits) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } } return best; }      // a finger-sized target around each dot
mini.addEventListener('pointerup', (e) => {
  const g = miniDrag; if (!g || g.id !== e.pointerId) return; miniDrag = null; if (g.moved) { miniSync(); return; }
  if (!g.big) { miniPin = true; miniSync(); return; }      // first tap opens it
  const q = miniAt(e, mini.getBoundingClientRect()); if (q) { miniPin = true; miniPick(q); } else if (miniSel) miniPick(null); else { miniPin = !miniPin; miniSync(); }      // then: a place, or an empty spot to close
});
mini.addEventListener('pointercancel', () => { miniDrag = null; miniSync(); });
canvas.addEventListener('pointerdown', () => { if (miniPin) { miniPin = false; miniSync(); } });      // touching the game closes it
miniBox.addEventListener('wheel', (e) => { e.preventDefault(); miniSetZoom(miniV() - Math.sign(e.deltaY) * 4, true); }, { passive: false });
miniZoom.addEventListener('input', () => miniSetZoom(+miniZoom.value));
miniZoom.addEventListener('change', () => { miniSetZoom(+miniZoom.value, true); miniZoom.blur(); });      // give the arrow keys back to the game

/* ---------------- online presence ---------------- */
let lastSent = '';
function readPeer(pr) {
  const s = pr.presence || {}, num = (v) => typeof v === 'number' && isFinite(v); if (!num(s.x) || !num(s.z)) return null;
  const n = Array.isArray(s.n) ? [s.n[0] | 0, s.n[1] | 0] : [0, 0], c = num(s.c) ? clamp(Math.round(s.c), 0, 7) : 0;
  return { x: clamp(s.x, -6e5, 6e5), z: clamp(s.z, -6e5, 6e5), y: num(s.y) ? clamp(s.y, -10, 600) : 0, h: num(s.h) ? s.h : 0, m: num(s.m) ? clamp(Math.round(s.m), 0, 13) : 0, i: num(s.i) ? s.i >>> 0 : 0, ix: num(s.ix) ? clamp(s.ix, -14, 14) : 0, iz: num(s.iz) ? clamp(s.iz, -5, 5) : 0, d: s.d ? 1 : 0, n, c, e: num(s.e) ? clamp(Math.round(s.e), 0, EMOTES.length - 1) : 0, j: num(s.j) ? s.j : 0, u: num(s.u) ? s.u : 0, uk: num(s.uk) ? clamp(Math.round(s.uk), 0, 3) : 0, q: Array.isArray(s.q) ? [clamp(s.q[0] | 0, 0, 15), clamp(s.q[1] | 0, 0, 2), s.q[2] ? 1 : 0] : [0, 0, 0], et: num(s.et) ? s.et : 0, a: avDec(s.a) || (s.l | 0), nk: n.join('_') + '_' + c + '_' + String(s.a).slice(0, 20) };
}
async function initRoom() {
  let room = null; try { room = window.claude && window.claude.use ? await window.claude.use('room') : null; } catch (e) { room = null; }
  if (!room) return; ROOM = room;
  try {
    room.onPeers((ch) => {
      const seen = new Set(); let n = 0;
      for (const pr of ch.peers) { if (pr.kind !== 'viewer') continue; n++; if (pr.isMe && pr.sameTab) continue; const s = readPeer(pr); if (!s) continue; seen.add(pr.peer); upsertRemote(pr.peer, s); }
      for (const id of [...remotes.keys()]) if (!seen.has(id)) dropRemote(id);
      if (n > onlineN && started && n > 1) toast('Mensōre!', 'Another islander arrived.'); onlineN = n;
    }, () => { ROOM = null; for (const id of [...remotes.keys()]) dropRemote(id); });
  } catch (e) { ROOM = null; return; }
  setInterval(() => {
    if (!ROOM || !started) return;
    const st = { x: Math.round(P.x * 10) / 10, z: Math.round(P.z * 10) / 10, y: Math.round(P.y * 10) / 10, h: Math.round(P.h * 100) / 100, m: INSIDE ? 8 : P.rail && P.rail.on === 'train' ? 13 : P.tow ? P.tow.K.m : P.fly ? 5 : P.mode === 'land' ? (LAND[P.land] ? LAND[P.land].m : 0) : CRAFTS.indexOf(P.craft) + 1, d: P.diving ? 1 : 0, n: S.name, c: S.color, a: avEnc(AV(S.av || S.look)), e: P.emote, et: P.emoteT, j: P.jumpStamp || 0, u: P.useStamp || 0, uk: P.use || 0, q: gearCodes() }; if (P.mode === 'sea' && P.craft === 'sup') st.b = P.surf ? 2 : P.stroke ? 1 : 0; if (INSIDE) { st.i = INSIDE.id; st.ix = Math.round(INSIDE.x * 10) / 10; st.iz = Math.round(INSIDE.z * 10) / 10; }
    if (P.rail && P.rail.on === 'train') { st.i = P.rail.dir * 100 + P.rail.k; st.ix = Math.round(P.rail.a * 10) / 10; st.iz = Math.round(P.rail.lat * 10) / 10; } const js = JSON.stringify(st); if (js === lastSent) return; lastSent = js; ROOM.presence(st).catch(() => {});
  }, 150);
}

/* ---------------- title + boot ---------------- */
function refreshTitle() { $('#nick').textContent = nickOf(S.name); $('#change').hidden = !S.av; }
function rebuildMe() { dropIslander(me); me = makeIslander(S.color, S.av || S.look); me.position.set(P.x - OX, P.y, P.z - OZ); me.rotation.order = 'YXZ'; me.rotation.y = -P.h; poseIslander(me, P.mode, P.craft, false, 0, 0); }
$('#change').addEventListener('click', () => openMaker('title'));
$('#go').addEventListener('click', () => { if (S.av) startGame(); else openMaker('start'); });      // the first time, you make your islander before setting off
function startGame() {
  if (started) return; initAudio(); started = true; $('#title').hidden = true; $('#hud').hidden = false; cam.dist = 7.5; cam.pitch = .18; cam.yaw = P.h; cam.lastDrag = -10; save();
  $('#sndw').style.display = S.muted ? 'none' : ''; setCraft(P.craft, true);
  toast('Haisai, ' + nickOf(S.name) + '!', 'Pink signs are places to eat: walk up to the door to go in. Tap any sign for its address and phone number.'); learn('mensore');
}

let lastFrame = performance.now(), frameCount = 0, fpsT = 0, fpsN = 0, pxr = renderer.getPixelRatio();
const PXR_MAX = pxr;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - lastFrame) / 1000); lastFrame = now; tNow += dt; U.uTime.value = tNow; frameCount++;
  if (moodAuto) moodT = (moodT + dt / 170) % 3;
  fpsT += (now - (frame.prev || now)) / 1000; frame.prev = now; fpsN++;
  if (fpsT > 2.5) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (started && !document.hidden) { if (fps < 27 && pxr > .7) { pxr = Math.max(.7, pxr * .85); renderer.setPixelRatio(pxr); resize(); } else if (fps > 56 && pxr < PXR_MAX) { pxr = Math.min(PXR_MAX, pxr * 1.1); renderer.setPixelRatio(pxr); resize(); } } }
  if (MK.on) { makerFrame(dt); return; }
  if (LOAD.on) loadStep(); if (started && !LOAD.on) updatePlayer(dt); else if (!started) { me.position.set(P.x - OX, P.y, P.z - OZ); }
  if (Math.abs(P.x - OX) > 9000 || Math.abs(P.z - OZ) > 9000) rebase(P.x, P.z);
  planChunks(P.x, P.z); pumpChunks(LOAD.on ? 40 : MOBILE ? 5 : 7); if (instDirty) rebuildInstances();
  updateNaha(P.x, P.z, LOAD.on ? 3 : 1); if (LOAD.on) { ST.t = 0; for (const t of NAHA.tiles.values()) if (t.state === 3 && t.clq >= 0) for (let i = 0; i < 6 && t.clq >= 0; i++) clutterStep(t); } updateKit(dt); updateStreet(dt); updateGrass(); updateBoards(); updateRail(); updateTraffic(dt);
  updateShore(P.x, P.z, false); shoreRectSync();
  updateCamera(dt);
  const under = camera.position.y < waveH(camera.position.x, camera.position.z, tNow) - .05 && P.diving;
  applyMood(under);
  U.uRing.value.x = P.x - OX; U.uRing.value.y = P.z - OZ;
  water.position.set(P.x - OX, 0, P.z - OZ); deepPlane.position.x = P.x - OX; deepPlane.position.z = P.z - OZ; sky.position.copy(camera.position);
  updatePlaces(tNow, P.x, P.z, S.stamps); updateMarks(P.x, P.z); updateTowns(dt); updateStreams(); updateTags(dt); updateFish(tNow, P.x, P.z); updateRemotes(dt, tNow); bagStep(dt); breakerSpray(dt); updateParticles(dt);
  if (myBubble) { myBubbleT -= dt; myBubble.position.set(me.position.x, me.position.y + 3.6 * me.scale.y, me.position.z); myBubble.scale.set(3.2 * me.scale.y, .92 * me.scale.y, 1); if (myBubbleT <= 0) { myBubble.removeFromParent(); myBubble = null; } }
  if (started && !chill) updateHud(dt);
  if (!LOAD.on || frameCount % 5 === 0 || LOAD.ok > 2) renderer.render(INSIDE ? inScene : scene, camera);
}
async function boot(data) {
  if (data && data.stamps) Object.assign(S, data);
  refreshTitle(); applyStyle(); setLand(LAND[S.land] || S.land === 'foot' ? S.land : S.bike === false ? 'foot' : 'bike', true);
  LOAD.stage = 1; loadShow('Drawing the coastline…'); LOAD.boot = true;
  try { await loadWorld(); } catch (e) { $('#loadT').textContent = $('#go').textContent = 'Could not load the islands. Reload to retry.'; return; }
  loadBar(.08); $('#loadT').textContent = 'Raising the hills…'; await loadHeights(); loadBar(.16); $('#loadT').textContent = 'Laying out the towns…'; await loadNaha(); await loadLand(); loadBar(.24); $('#loadT').textContent = 'Building the castles…'; await loadMarks(); loadBar(.3); loadRail();
  initPlaces();
  const start = PLACES.find((p) => p.id === 'chatan') || PLACES[0];
  const sp = Array.isArray(S.pos) && isFinite(S.pos[0]) && isFinite(S.pos[1]) ? S.pos : [start.x, start.z];
  P.craft = S.craft = S.craft === 'sup' || S.craft === 'sabani' ? 'sup' : 'jetski'; await loadBody(); me = makeIslander(S.color, S.av || S.look); me.rotation.order = 'YXZ';
  setPos(sp[0], sp[1]); P.h = Math.atan2(start.cx - start.x, -(start.cz - start.z)); cam.yaw = P.h + 2.4; rebuildMe();
  LOAD.t0 = performance.now(); LOAD.stage = 0; $('#loadT').textContent = 'Opening the shops…'; applyMood(false); requestAnimationFrame(frame);
  const go = $('#go'); go.disabled = false; go.textContent = 'Haisai! Dive in';
  initRoom(); setInterval(() => { if (started) save(); }, 6000);
  window.__rw = { MARKS, P, S, cam, camera, renderer, NAHA, nahaReady, nahaPick, nahaBlocked, toggleBike, toggleFly, setLand, TRAFFIC, KIT, INST, ST, YUI, YUIAT: yuiAt, startTow, endTow, openSports, atShore, seaNear, enterShop, leaveShop, openShop, openBiz, shopsAtDoor, currentAction, get inside() { return INSIDE; }, INST, startDive, setMood: (m) => { moodAuto = false; moodT = m; }, travelTo, setPos, openPlace, openBag, mini: { sync: miniSync, pin(v) { miniPin = v; miniSync(); }, places: () => miniHits, get guide() { return guide; } }, PLACES, get frames() { return frameCount; } };
}
const HOT = window.claude && window.claude.hot;
if (HOT && HOT.snapshot) HOT.snapshot(() => JSON.parse(JSON.stringify(S)));
if (HOT && HOT.ready) HOT.ready(boot); else boot((HOT && HOT.data) || {});
