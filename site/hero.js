/* The islanders. The body is a rigged toy figure (kit/body.json, made from Body_Type_34.fbx); its clothes, prints, faces and hair are our own, modelled and painted in code.
   The skeleton is driven from where the torso, head, hands and feet are, so every pose, ride and emote bends it by itself. */
const HR = .240, HEAD_Y = 1.572, TORSO_Y = .84;
const sqr = (x, y, p) => Math.pow(Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p), -1 / p);      // pushes a circle out towards a square
const skull = (x, y, z, k) => { const q = HR * (k || 1) / (Math.hypot(x, y, z) || 1); return [x * q, y * q, z * q]; };
function gridGeo(nu, nv, fn, wrap) {      // a smooth surface from fn(u, v) with u, v in 0..1
  const pos = [], uv = [], ix = [], w = wrap ? nu : nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) { const p = fn(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = j * w + (i + 1) % w, c = a + w, d = b + w; ix.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function hairCap(k, line, wave, nu, nv) {      // a shell of hair; line(a) is how far down it reaches, a being 0 at the face and pi at the back
  return gridGeo(nu, nv, (u, v) => { const a = u * Math.PI * 2, s = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), l = line(s) + (v < .01 ? wave * Math.cos(a * 11) : 0), b = l + (Math.PI / 2 - .001 - l) * v, c = Math.cos(b), r = k * (v < .01 ? .93 : 1 + .022 * Math.cos(a * 11) * (1 - v)); return skull(Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c, r); }, true);
}
function lock(p0, p1, p2, r, flat) {      // one tapered lock of hair along a curve
  const q = (t, i) => (1 - t) * (1 - t) * p0[i] + 2 * t * (1 - t) * p1[i] + t * t * p2[i], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  return gridGeo(6, 6, (u, v) => { const t = v, e = .02; A.set(q(t + e, 0) - q(t - e, 0), q(t + e, 1) - q(t - e, 1), q(t + e, 2) - q(t - e, 2)).normalize(); C.set(q(t, 0), 0, q(t, 2)).normalize(); B.crossVectors(A, C).normalize(); C.crossVectors(B, A); const w = r * Math.pow(Math.max(0, 1 - t), .75) * (.75 + .9 * t), an = u * Math.PI * 2, cx = Math.cos(an) * w, cy = Math.sin(an) * w * (flat || .55); return [q(t, 0) + B.x * cx + C.x * cy, q(t, 1) + B.y * cx + C.y * cy, q(t, 2) + B.z * cx + C.z * cy]; }, true);
}
const ramp = (x, a, b, p, q) => lerp(p, q, smooth(a, b, x));
function rb(w, h, d, p) { return gridGeo(20, 10, (u, v) => { const a = u * Math.PI * 2, b = (v - .5) * Math.PI * .9999, x = Math.sin(a) * Math.cos(b), y = Math.sin(b), z = Math.cos(a) * Math.cos(b), q = Math.pow(Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p) + Math.pow(Math.abs(z), p), -1 / p); return [x * q * w, y * q * h, z * q * d]; }, true); }      // a rounded box, half sizes
function mixCol(a, b, t) { const x = hex3(a), y = hex3(b); return (Math.round(lerp(x[0], y[0], t) * 255) << 16) | (Math.round(lerp(x[1], y[1], t) * 255) << 8) | Math.round(lerp(x[2], y[2], t) * 255); }
function hairParts(style, low) {      // sizes are in head radii; slot 8 is hair, slot 9 a tie or pin
  const h = HR, ps = [], add = (g, o) => ps.push(part(g, 0xffffff, Object.assign({ glow: 8 }, o))), tie = (g, o) => ps.push(part(g, 0xffffff, Object.assign({ glow: 9 }, o))), nu = low ? 20 : 40, nv = low ? 5 : 8, V = (a) => a.map((q) => q * h), L_ = (a, b, c, r, f) => add(lock(V(a), V(b), V(c), r * h, f));
  const bangs = (list) => { for (const [x, tx, ty, r] of list) L_([x * .7, .80, -.40], [x * 1.05, .96, -1.10], [tx, ty, -1.03], r, .42); }, side = (y, r) => { for (const s of [-1, 1]) L_([s * .86, .62, -.50], [s * 1.10, .30, -.62], [s * 1.0, y, -.60], r, .5); };
  if (style === 0) {      // short and swept to one side
    add(hairCap(1.12, (a) => a < 1.2 ? ramp(a, .5, 1.2, .72, .10) : ramp(a, 1.2, 2, .10, -.62), .05, nu, nv)); bangs([[-.70, -.86, .34, .30], [-.30, -.50, .42, .32], [.12, -.02, .50, .32], [.55, .52, .46, .32], [.80, .92, .30, .24]]); side(-.18, .20);
    for (const [x, z, tx, ty, tz] of [[-.35, -.1, -.10, 1.62, .10], [.30, .1, .72, 1.46, .22], [0, .55, .20, 1.36, 1.02], [-.5, .45, -.72, 1.22, .92]]) L_([x, .92, z], [x * 1.2, 1.30, z * 1.1], [tx, ty, tz], .36, .6);
  } else if (style === 1) {      // a bob with a straight fringe
    add(hairCap(1.13, (a) => a < 1.05 ? ramp(a, .70, 1.05, .42, -.66) : -.80, .02, nu, nv)); for (let k = -2; k <= 2; k++) L_([k * .34, .80, -.45], [k * .40, 1.0, -1.10], [k * .38, .34, -1.06], .33, .36);
  } else if (style === 2) {      // tied back
    add(hairCap(1.08, (a) => a < 1.3 ? ramp(a, .4, 1.3, .70, .05) : ramp(a, 1.3, 2.2, .05, -.52), .02, nu, nv)); bangs([[-.55, -.92, .22, .34], [.02, -.40, .48, .30], [.45, .74, .40, .36]]); side(-.42, .19);
    L_([0, .55, .90], [.05, .75, 1.90], [.08, -1.05, 1.42], .44, .62); tie(rb(.07, .07, .045, 3), { p: [0, .60 * h, 1.12 * h] });
  } else if (style === 3) {      // tight curls, cut square
    add(hairCap(1.17, (a) => a < 1.3 ? ramp(a, .55, 1.3, .60, .0) : ramp(a, 1.3, 2.1, .0, -.5), .0, nu, nv));
    const N = low ? 14 : 40; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 1.4, a = i * 2.39996, c = Math.sqrt(Math.max(0, 1 - y * y)), z = -Math.cos(a) * c; if (z < -.15 && y < .55) continue; add(gSph(.058, low ? 5 : 7, low ? 4 : 6), { p: skull(Math.sin(a) * c, y, z, 1.18) }); }
  } else if (style === 4) {      // half up, one bun
    add(hairCap(1.09, (a) => a < 1.2 ? ramp(a, .4, 1.2, .70, -.10) : ramp(a, 1.2, 1.7, -.10, -.84), .02, nu, nv)); bangs([[-.40, -.94, .10, .36], [.0, .40, .48, .34], [.45, .95, .16, .34]]); side(-.62, .20);
    add(rb(.105, .09, .10, 2.6), { p: [0, 1.10 * h, .62 * h] });
  } else if (style === 6) {      // long and straight
    add(hairCap(1.12, (a) => a < 1.05 ? ramp(a, .55, 1.05, .52, -.30) : -.60, .02, nu, nv)); bangs([[-.45, -.94, .02, .40], [.35, .92, .06, .42]]); for (let k = -3; k <= 3; k++) L_([k * .27, .10, .92 - Math.abs(k) * .10], [k * .36, -.7, 1.24 - Math.abs(k) * .13], [k * .33, -2.05, .98 - Math.abs(k) * .07], .42, .5);
  } else if (style === 7) {      // two tails
    add(hairCap(1.09, (a) => a < 1.3 ? ramp(a, .4, 1.3, .66, .05) : ramp(a, 1.3, 2.2, .05, -.52), .02, nu, nv)); bangs([[-.50, -.80, .30, .34], [-.05, -.18, .40, .34], [.42, .66, .34, .34]]);
    for (const s of [-1, 1]) { L_([s * .86, .30, .30], [s * 1.75, .25, .45], [s * 1.42, -1.25, .30], .42, .75); tie(rb(.05, .06, .05, 3), { p: [s * 1.02 * h, .32 * h, .32 * h] }); }
  } else if (style === 8) {      // a big round afro
    add(hairCap(1.42, (a) => a < 1.35 ? ramp(a, .55, 1.35, .60, -.25) : -.52, .0, nu, nv)); const N = low ? 10 : 46; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 1.42, a = i * 2.39996, c = Math.sqrt(Math.max(0, 1 - y * y)), z = -Math.cos(a) * c; if (z < -.25 && y < .62) continue; add(gSph(.075, 7, 6), { p: skull(Math.sin(a) * c, y, z, 1.38) }); }
  } else if (style === 9) {      // kampu: the old Ryukyuan topknot, held with a pin
    add(hairCap(1.07, (a) => a < 1.3 ? ramp(a, .3, 1.3, .66, .05) : ramp(a, 1.3, 2.2, .05, -.54), .0, nu, nv)); add(rb(.115, .075, .10, 2.4), { p: [0, 1.16 * h, .10] }); add(rb(.07, .06, .065, 2.4), { p: [.02, 1.46 * h, .085] }); tie(gCyl(.011, .011, .36, 6), { p: [0, 1.22 * h, .10], r: [0, .3, 1.45] }); tie(gSph(.026, 8, 6), { p: [.178, 1.30 * h, .05] });
  } else if (style === 10) {      // spiky
    add(hairCap(1.10, (a) => a < 1.2 ? ramp(a, .5, 1.2, .68, .10) : ramp(a, 1.2, 2, .10, -.60), .04, nu, nv)); bangs([[-.55, -.62, .36, .30], [-.10, .02, .30, .34], [.40, .66, .40, .30]]);
    for (const [x, y, z] of [[0, 1, -.30], [-.55, .85, -.1], [.55, .85, -.1], [-.3, .95, .4], [.32, .95, .38], [0, .7, .85], [-.75, .5, .5], [.75, .5, .5]]) L_([x * .7, y * .7, z * .7], [x * 1.2, y * 1.25, z * 1.2], [x * 1.55, y * 1.62, z * 1.55 + .15], .40, .85);
  } else if (style === 5) {      // close crop
    add(hairCap(1.085, (a) => a < 1.25 ? ramp(a, .6, 1.25, .66, .16) : ramp(a, 1.25, 2.0, .16, -.46), .0, nu, nv));
  }
  return ps;
}

/* ---------- what you can choose ---------- */
const SKINS = [0xfbdcc0, 0xf6c9a2, 0xeab088, 0xd89566, 0xbd7a4e, 0x9a5f3c, 0x774630, 0x533022];
const HAIRC = [0x2a2224, 0x4a2f25, 0x7a4a2c, 0xa8703c, 0xd9a856, 0xf0dcae, 0xb9b6b2, 0xf4f1ec, 0xa83c2c, 0xe88aa0, 0x4f7fb8, 0x4f9a86];
const EYEC = [0x4a2c1c, 0x7a4e26, 0x3d6b3f, 0x2f7f86, 0x2f62a8, 0x6a4a94, 0x5b6470, 0xa8582a];
/* colourways: cloth, then the three inks of the print */
const TOPC = [[0x23466b, 0xf6efe0, 0xe8705c, 0x6fb59a], [0xf4ecd9, 0xd9584a, 0xeaa33c, 0x4d9270], [0xe4685a, 0xfff3de, 0xffc95c, 0x8c2f3c], [0x2c8c8c, 0xf7f0dc, 0xf7b84b, 0x175a63], [0xf0b440, 0xfffaf0, 0xd95a48, 0x2f7a68], [0x8fb89a, 0xfdf6e6, 0xe58a72, 0x3f7258], [0xf2a9b0, 0xfffaf3, 0xd4546a, 0x5c9a82], [0x2a2c38, 0xf3e9d4, 0xd95a50, 0x4f9b8c], [0xfafaf5, 0x2f6ea5, 0x7fc1d4, 0xf0a040], [0x7cc0df, 0xffffff, 0xf7d060, 0x2c6f9e], [0x8a2f3a, 0xf8e6cc, 0xe9a040, 0x4b7a5a], [0x6a5a9c, 0xf6ecf6, 0xf2b84a, 0x9fd0b8]];
const BOTC = [0x35405a, 0xc9b189, 0xf1ead9, 0x5f6b52, 0x7a4a38, 0x3f7fa8, 0x23252d, 0xd8705a, 0x8b93a0, 0xe0b84c], SHOEC = [0xf4f2ec, 0x2a2c34, 0xd9584a, 0x2f6ea5, 0xeaa33c, 0x4d9270, 0x8a5a3a, 0xe88aa0];
const EYES = ['Round', 'Tall', 'Sleepy', 'Lashes', 'Sharp', 'Sparkly', 'Gentle', 'Dots', 'Cat', 'Smiling'], MOUTHS = ['Smile', 'Grin', 'Cat', 'Oh', 'Smirk', 'Tongue', 'Calm'], NOSES = ['Triangle', 'Button', 'Wide', 'Tiny', 'Pointed', 'None'], BROWS = ['Soft', 'Thick', 'Arched', 'Short', 'None'], CHEEKS = ['None', 'Blush', 'Freckles', 'Sunburn'];
const HAIRS = ['Swept', 'Bob', 'Ponytail', 'Curls', 'Bun', 'Crop', 'Long', 'Two tails', 'Afro', 'Kampū', 'Spiky', 'None'], TOPS = ['Island shirt', 'T-shirt', 'Tank top', 'Happi', 'Hoodie'], PRINTS = ['Plain', 'Hibiscus', 'Monstera', 'Bingata', 'Waves', 'Pineapple', 'Sea turtle', 'Shīsā', 'Gōyā', 'Minsā', 'Stripes', 'Reef fish'], BOTS = ['Shorts', 'Trousers', 'Skirt', 'Dungarees'], SHOES = ['Trainers', 'Sandals', 'Boots'];
const AV_KEYS = ['skin', 'eyes', 'eyeC', 'brow', 'nose', 'mouth', 'cheek', 'hair', 'hairC', 'top', 'print', 'topC', 'bot', 'botC', 'shoe', 'shoeC'], AV_MAX = [SKINS, EYES, EYEC, BROWS, NOSES, MOUTHS, CHEEKS, HAIRS, HAIRC, TOPS, PRINTS, TOPC, BOTS, BOTC, SHOES, SHOEC].map((a) => a.length);
const avEnc = (a) => a.map((v) => v.toString(36)).join('');
function avFix(a) { return AV_MAX.map((m, i) => { const v = a && a[i]; return typeof v === 'number' && v >= 0 && v < m ? v | 0 : 0; }); }
const avDec = (s) => typeof s === 'string' && s.length === AV_MAX.length ? avFix([...s].map((c) => parseInt(c, 36))) : null;
const AV_PRESET = ['1000100001100010', '2113050113201011', '3221211320331213', '5531032331443200', '0461140424620103', '4070201570720026'].map(avDec);
function avRandom() {
  const a = AV_MAX.map((m) => Math.floor(Math.random() * m)); if (Math.random() < .7) { a[8] = Math.floor(Math.random() * 6); a[9] = 0; } if (a[7] === 11 && Math.random() < .7) a[7] = 0; if (a[4] === 5) a[4] = 0; if (a[10] === 0 && Math.random() < .6) a[10] = 1; if (Math.random() < .5) a[6] = 0; return a;
}
const AV = (a) => Array.isArray(a) ? avFix(a) : AV_PRESET[(((a | 0) % 6) + 6) % 6];

/* ---------- prints: red, green and blue in these pictures stand for the three inks of the colourway ---------- */
const PRINT_TEX = [];
function printCanvas(k) {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), R = '#f00', G = '#0f0', B = '#00f', K = '#000'; c.fillStyle = K; c.fillRect(0, 0, N, N); c.lineCap = c.lineJoin = 'round';
  const at = (x, y, r, s, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (Math.abs(x + dx - N / 2) > N || Math.abs(y + dy - N / 2) > N) continue; c.save(); c.translate(x + dx, y + dy); c.rotate(r); c.scale(s, s); f(); c.restore(); } };
  const E = (x, y, a, b, r, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, 7); c.fill(); }, ln = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); c.stroke(); };
  const leaf = (l, w, col, vein) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w, -l * .45, 0, -l); c.quadraticCurveTo(-w, -l * .45, 0, 0); c.fill(); ln(vein || K, 3, 0, -6, 0, -l * .5, 0, -l * .85); };
  const hib = (col, mid, st) => { for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * 1.2566); c.fillStyle = col; c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-46, -22, -44, -84, -12, -86); c.quadraticCurveTo(0, -78, 10, -88); c.bezierCurveTo(46, -84, 44, -22, 0, 4); c.fill(); ln(K, 2.5, 0, -18, 3, -40, 0, -64); c.restore(); } E(0, 0, 13, 13, 0, mid); ln(st, 7, 0, 0, 22, -24, 40, -56); for (const [x, y] of [[36, -58], [46, -56], [41, -66], [30, -48]]) E(x, y, 5, 5, 0, st); };
  if (k === 1) { for (const [x, y, r] of [[60, 250, .6], [330, 60, 2.2], [240, 400, -1], [470, 330, 3.2], [150, 40, -.5], [420, 480, 1.4]]) at(x, y, r, 1, () => { leaf(120, 44, B); c.rotate(.8); leaf(96, 36, B); }); at(130, 150, .2, 1.05, () => hib(R, G, G)); at(385, 190, 1.1, .92, () => hib(G, R, R)); at(270, 370, -.5, 1, () => hib(R, G, G)); at(20, 440, .7, .78, () => hib(G, R, R)); }
  else if (k === 2) { const mon = (col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-90, 40, -110, -60, -58, -112); c.quadraticCurveTo(-20, -140, 0, -150); c.quadraticCurveTo(20, -140, 58, -112); c.bezierCurveTo(110, -60, 90, 40, 0, 18); c.fill(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.fillStyle = K; c.beginPath(); c.moveTo(s * 110, -8 - i * 33); c.quadraticCurveTo(s * 60, -16 - i * 33, s * 24, -4 - i * 30); c.quadraticCurveTo(s * 60, -30 - i * 33, s * 110, -26 - i * 35); c.fill(); } ln(K, 5, 0, 30, 0, -60, 0, -136); }; at(130, 180, -.3, 1, () => mon(R)); at(390, 330, .5, 1.05, () => mon(B)); at(370, 90, 2.5, .72, () => mon(G)); at(130, 430, -2.4, .74, () => mon(G)); at(255, 260, .2, 1, () => { E(0, 0, 9, 9, 0, R); }); }
  else if (k === 3) { const plum = (a, b) => { for (let i = 0; i < 5; i++) E(Math.cos(i * 1.2566) * 26, Math.sin(i * 1.2566) * 26, 21, 21, 0, a); for (let i = 0; i < 5; i++) ln(K, 2.5, 0, 0, Math.cos(i * 1.2566) * 14, Math.sin(i * 1.2566) * 14, Math.cos(i * 1.2566) * 28, Math.sin(i * 1.2566) * 28); E(0, 0, 9, 9, 0, b); }; for (const [x, y, r] of [[60, 60, 0], [310, 130, 1], [180, 300, 2], [430, 400, 3]]) at(x, y, r, 1, () => { ln(B, 7, -70, 60, -10, 10, 90, -40); for (const [a, b, t] of [[-40, 30, 2], [20, 6, .4], [60, -24, 2.4], [0, 20, 3.6]]) { c.save(); c.translate(a, b); c.rotate(t); leaf(40, 18, B); c.restore(); } }); at(80, 170, 0, 1.1, () => plum(R, G)); at(250, 60, .5, .9, () => plum(G, R)); at(430, 210, .2, 1.15, () => plum(R, G)); at(290, 390, .8, 1, () => plum(G, R)); at(90, 420, .3, .85, () => plum(R, G)); at(450, 30, 1, .7, () => plum(R, G)); for (const [x, y] of [[170, 220], [360, 300], [180, 480], [500, 300], [350, 40]]) at(x, y, 0, 1, () => E(0, 0, 8, 8, 0, G)); }
  else if (k === 4) { const w = 128, h = 40; for (let j = 14; j >= -1; j--) for (let i = -1; i < 5; i++) { } for (let j = -1; j <= 14; j++) for (let i = -1; i < 5; i++) { const x = i * w + (((j % 2) + 2) % 2) * w / 2, y = j * h * (512 / 13 / h) * (13 / 12.8); for (const [r, col] of [[64, K], [59, R], [47, K], [41, (i + j) % 3 ? R : G], [29, K], [23, R], [11, K]]) E(x, y, r, r, 0, col); } }
  else if (k === 5) { const pine = (a, b) => { for (let i = -2; i <= 2; i++) { c.save(); c.translate(0, -34); c.rotate(i * .36); leaf(62 - Math.abs(i) * 8, 17, b); c.restore(); } E(0, 14, 34, 46, 0, a); c.save(); c.beginPath(); c.ellipse(0, 14, 34, 46, 0, 0, 7); c.clip(); for (let i = -5; i < 6; i++) { ln(K, 3, i * 17 - 50, -40, i * 17, 14, i * 17 + 50, 68); ln(K, 3, i * 17 + 50, -40, i * 17, 14, i * 17 - 50, 68); } c.restore(); }; at(110, 130, -.2, 1.05, () => pine(G, B)); at(360, 210, .3, 1.05, () => pine(G, B)); at(200, 390, .1, 1.05, () => pine(R, B)); at(455, 430, -.3, 1, () => pine(R, B)); for (const [x, y] of [[240, 60], [30, 290], [300, 330], [460, 60], [90, 480], [350, 480]]) at(x, y, x, 1, () => { for (let i = 0; i < 6; i++) { c.rotate(1.047); E(0, -14, 5, 9, 0, R); } }); }
  else if (k === 6) { const tur = (a, b) => { for (const s of [-1, 1]) { E(s * 42, -30, 34, 13, s * .7, b); E(s * 30, 40, 20, 9, s * -.8, b); } E(0, -56, 15, 19, 0, b); E(0, 0, 38, 46, 0, a); ln(K, 3.5, 0, -44, 0, 0, 0, 44); for (const s of [-1, 1]) for (const y of [-18, 14]) ln(K, 3.5, 0, y, s * 18, y - 4, s * 36, y - 14); }; at(130, 130, .5, 1.05, () => tur(R, B)); at(380, 240, -.7, 1.1, () => tur(G, B)); at(170, 400, 2.3, 1, () => tur(R, B)); for (const [x, y, s] of [[270, 60, 1], [30, 260, 1.2], [300, 370, .9], [450, 460, 1.3], [470, 80, .8], [60, 470, 1]]) at(x, y, 0, s, () => { c.strokeStyle = R; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.stroke(); E(22, 16, 5, 5, 0, R); }); }
  else if (k === 7) { const shi = (a, b) => { for (let i = 0; i < 11; i++) { const t = i * .571; E(Math.cos(t) * 52, Math.sin(t) * 52, 19, 19, 0, b); } E(0, 0, 53, 51, 0, a); for (const s of [-1, 1]) { E(s * 20, -10, 12, 13, 0, K); E(s * 20, -9, 6, 7, 0, b); ln(K, 7, s * 36, -30, s * 20, -36, s * 9, -24); } E(0, 11, 15, 10, 0, K); c.fillStyle = K; c.beginPath(); c.ellipse(0, 30, 27, 11, 0, 0, 7); c.fill(); for (const x of [-15, -5, 5, 15]) { c.fillStyle = '#f00'; c.fillRect(x - 4, 21, 8, 9); } }; at(130, 130, 0, 1.05, () => shi(R, G)); at(385, 385, 0, 1.05, () => shi(R, B)); for (const [x, y] of [[385, 130], [130, 385]]) at(x, y, 0, 1, () => { c.strokeStyle = G; c.lineWidth = 9; c.beginPath(); for (let t = 0; t < 13; t += .3) c.lineTo(Math.cos(t) * (4 + t * 3), Math.sin(t) * (4 + t * 3)); c.stroke(); }); }
  else if (k === 8) { const goy = (a) => { c.fillStyle = a; c.beginPath(); c.moveTo(-88, 4); c.quadraticCurveTo(0, -58, 92, -6); c.quadraticCurveTo(0, 48, -88, 4); c.fill(); for (let i = -3; i <= 3; i++) for (const j of [-1, 0, 1]) E(i * 22 + j * 6, j * 14 * (1 - Math.abs(i) * .2) - 6, 5.5, 4.5, 0, K); ln(a, 7, 88, -6, 108, -16, 112, -34); }; at(140, 110, -.5, 1, () => goy(B)); at(390, 250, .6, 1.05, () => goy(B)); at(150, 380, .2, 1, () => goy(B)); for (const [x, y, q] of [[330, 80, R], [60, 250, G], [270, 260, R], [420, 420, G], [300, 470, R], [500, 100, G]]) at(x, y, x, 1, () => { for (let i = 0; i < 5; i++) { c.rotate(1.2566); E(0, -15, 9, 14, 0, q); } E(0, 0, 6, 6, 0, K); }); }
  else if (k === 9) { const row = (y, n, col) => { const s = 26, g = 8, w = n * s + (n - 1) * g; for (let m = 0; m < 2; m++) for (let i = 0; i < n; i++) for (let q = 0; q < 2; q++) { c.fillStyle = col; c.fillRect(m * 256 + 128 - w / 2 + i * (s + g), y + q * (s + g), s, s); } }; for (const [y, col] of [[0, R], [256, G]]) { c.fillStyle = col; c.fillRect(0, y + 14, N, 9); c.fillRect(0, y + 232, N, 9); for (let i = 0; i < 32; i++) c.fillRect(i * 16, y + 30, 8, 14); for (let i = 0; i < 32; i++) c.fillRect(i * 16, y + 212, 8, 14); row(y + 60, 5, col); row(y + 138, 4, col); } }      // the five and four squares of minsa weaving
  else if (k === 10) { c.fillStyle = R; for (let i = 0; i < 4; i++) c.fillRect(0, i * 128 + 20, N, 52); }
  else if (k === 11) { const fish = (a, b) => { c.fillStyle = a; c.beginPath(); c.moveTo(-58, 0); c.quadraticCurveTo(-10, -44, 40, 0); c.quadraticCurveTo(-10, 44, -58, 0); c.fill(); c.beginPath(); c.moveTo(32, 0); c.lineTo(72, -28); c.lineTo(62, 0); c.lineTo(72, 28); c.closePath(); c.fill(); for (const x of [-18, 6]) ln(b, 9, x, -24, x + 7, 0, x, 24); E(-40, -5, 6, 6, 0, K); }; at(120, 90, .1, 1.1, () => fish(R, G)); at(370, 170, -.2, 1.05, () => fish(G, R)); at(190, 290, .2, 1.1, () => fish(R, B)); at(420, 380, .05, 1.1, () => fish(R, G)); at(110, 450, -.15, .95, () => fish(G, R)); for (const [x, y] of [[270, 50], [30, 210], [300, 400], [490, 270], [260, 480]]) at(x, y, 0, 1, () => { ln(B, 8, 0, 30, -14, 6, 2, -14); ln(B, 8, 0, 30, 18, 12, 18, -22); ln(B, 7, 0, 30, -26, 20, -26, 0); }); }
  return cv;
}
function printTex(k) { if (!PRINT_TEX[k]) { const t = new T.CanvasTexture(printCanvas(k)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; PRINT_TEX[k] = t; } return PRINT_TEX[k]; }

/* ---------- the one material: every vertex carries a slot, every islander a palette ----------
   0 skin, 1 printed cloth, 4 trim, 5 bottoms, 6 shoes, 7 white, 8 hair, 9 tie or pin, 10 nose */
const GL_TOON = `
  vec3 toon(vec3 c,vec3 n,vec3 V,float shine){
    float d=dot(n,uSunDir),l=smoothstep(-.35,.45,d),nv=max(dot(n,V),0.),hemi=n.y*.5+.5;
    vec3 light=mix(uAmbGnd,uAmbSky,hemi*.55+.45)*1.10+vec3(.085,.055,.03)*(1.-uNight*.7)+uSunCol*(l*.68+.16);
    vec3 lit=c*light;lit=mix(lit*mix(vec3(1.),c*.35+.78,.5),lit,l);lit+=pow(1.-nv,3.)*(.05+.10*l)*uAmbSky*(c*.6+.4);
    if(shine>.5){float b=dot(n,normalize(V+vec3(0.,1.3,0.)));lit+=(c*.6+.08)*smoothstep(.90,.965,b)*.20;}
    return lit;}`;
function avatarMat(a) {
  const C = TOPC[a[11]], skin = SKINS[a[0]], v = (h) => new T.Vector3(...hex3(h)), nose = mixCol(skin, 0xc8443c, .30), P_ = [skin, C[0], C[1], C[2], mixCol(C[0], a[11] === 1 || a[11] === 8 ? 0x40607a : 0xffffff, a[11] === 1 || a[11] === 8 ? .55 : .72), BOTC[a[13]], SHOEC[a[15]], 0xf5f3ec, HAIRC[a[8]], C[2] === HAIRC[a[8]] ? 0xffd24a : 0xe9b949, nose, C[3]].map(v);
  return new T.ShaderMaterial({ uniforms: Object.assign({ uPal: { value: P_ }, uPrint: { value: printTex(a[10]) }, uShoe: { value: a[14] }, uSolid: { value: a[10] === 0 ? 0 : 1 } }, U), side: T.DoubleSide,
    vertexShader: `attribute float aGlow;uniform vec3 uPal[12];varying vec3 vCol,vN,vW,vO;varying vec2 vUv;varying float vSlot;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){vUv=uv;vO=position;vSlot=aGlow;vCol=uPal[int(aGlow+.5)];
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vCol,vN,vW,vO;varying vec2 vUv;varying float vSlot;uniform vec3 uPal[12];uniform sampler2D uPrint;uniform float uShoe,uSolid;${GL_COMMON}${GL_TOON}
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 V=normalize(cameraPosition-vW),c=vCol;
        if(vSlot>.5&&vSlot<1.5){vec3 m=texture2D(uPrint,vUv).rgb*uSolid;c=uPal[1]*max(0.,1.-m.r-m.g-m.b)+uPal[2]*m.r+uPal[3]*m.g+uPal[11]*m.b;if(!gl_FrontFacing)c=uPal[1]*.72;}
        else if(vSlot>5.5&&vSlot<6.5){float y=vO.y,z=vO.z;vec3 up=uPal[6];      // shoes: sole, upper and laces, or sandals, or boots
          if(y<.046)c=uShoe>.5&&uShoe<1.5?up*.62:uPal[7];
          else if(uShoe<.5){c=y>.152?uPal[7]:up;if(z<-.055&&z>-.135&&y>.102&&abs(abs(vO.x)-.128)<.034)c=mix(uPal[7],up*.75,step(.5,fract(z*42.)));if(y<.062)c=up*.8;}
          else if(uShoe<1.5){c=uPal[0];if(y<.062)c=up;if(z<-.075&&z>-.130)c=up;if(y>.10&&y<.128&&z>-.06)c=up;}
          else {c=up;if(y>.172)c=up*.72;if(y<.062)c=up*.55;}}
        gl_FragColor=vec4(fogged(toon(c,n,V,step(7.5,vSlot)*step(vSlot,8.5)),vW),1.);}` });
}

/* ---------- clothes, cut to the body in its rest pose ---------- */
const BONES = ['torso', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'], SHX = .19, SHY = 1.115, ELX = .437, WRX = .669, HIX = .124, HIY = .821, KNY = .538, ANY = .133;
const REST = [[0, TORSO_Y, 0], [0, HEAD_Y, 0], [-SHX, SHY, 0], [-ELX, SHY, 0], [-WRX, SHY, 0], [SHX, SHY, 0], [ELX, SHY, 0], [WRX, SHY, 0], [-HIX, HIY, 0], [-HIX, KNY, 0], [-HIX, ANY, 0], [HIX, HIY, 0], [HIX, KNY, 0], [HIX, ANY, 0]];
let BODY = null;
const wTorso = () => [[0, 1]], wArm = (x) => { const s = x < 0 ? 2 : 5, f = smooth(.36, .51, Math.abs(x)); return [[s, 1 - f], [s + 1, f]]; }, wLeg = (x, y) => { const s = x < 0 ? 8 : 11, f = 1 - smooth(.46, .61, y), t = smooth(.80, .93, y) * .55; return [[s, (1 - f) * (1 - t)], [s + 1, f], [0, t]]; };
function piece(g, slot, wf, uvf) {      // a surface, its slot, its bone weights and its place on the printed cloth
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, N = p.count, o = { p: [...p.array], n: [...n.array], u: [], s: [], bi: [], bw: [], i: [...g.index.array] };
  if (wf !== wArm && wf !== wLeg) { let d = 0; for (let k = 0; k < N; k++) d += n.getX(k) * p.getX(k) + n.getZ(k) * p.getZ(k); if (d < 0) { for (let k = 0; k < o.n.length; k++) o.n[k] = -o.n[k]; for (let k = 0; k < o.i.length; k += 3) { const q = o.i[k]; o.i[k] = o.i[k + 1]; o.i[k + 1] = q; } } }      // cloth faces outwards
  for (let k = 0; k < N; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), w = wf(x, y, z), q = uvf ? uvf(u.getX(k), u.getY(k), x, y, z) : [x / .34, y / .34]; o.u.push(q[0], q[1]); o.s.push(typeof slot === 'function' ? slot(x, y, z) : slot); for (let j = 0; j < 4; j++) { o.bi.push(w[j] ? w[j][0] : 0); o.bw.push(w[j] ? w[j][1] : 0); } } return o;
}
function sew(list) { const g = new T.BufferGeometry(), a = { p: [], n: [], u: [], s: [], bi: [], bw: [], i: [] }; for (const o of list) { const b = a.s.length; for (const k of ['p', 'n', 'u', 's', 'bi', 'bw']) for (const v of o[k]) a[k].push(v); for (const v of o.i) a.i.push(v + b); } const F = (n, k, s) => g.setAttribute(n, new T.Float32BufferAttribute(a[k], s)); F('position', 'p', 3); F('normal', 'n', 3); F('uv', 'u', 2); F('aGlow', 's', 1); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(a.bi, 4)); F('skinWeight', 'bw', 4); g.setIndex(a.i); return g; }
const EGG = [[1.275, .061], [1.25, .117], [1.2, .166], [1.125, .204], [1.075, .227], [1.0, .236], [.925, .228], [.875, .204], [.825, .167], [.8, .118], [.775, .061]];
const lin = (T_, y) => { for (let i = 0; i < T_.length - 1; i++) if (y <= T_[i][0] && y >= T_[i + 1][0]) return lerp(T_[i][1], T_[i + 1][1], (T_[i][0] - y) / (T_[i][0] - T_[i + 1][0])); return y > T_[0][0] ? T_[0][1] : T_[T_.length - 1][1]; };
function wrapFix(g, nu, nv) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g; }
function shell(prof, top, slot, o) {      // cloth round the body: prof is height to radius, top(a) the neckline, a being 0 at the front; o.gap leaves the front open
  o = o || {}; const nu = o.nu || 40, nv = o.nv || 12, gap = o.gap || 0, hem = prof[prof.length - 1][0], g = gridGeo(nu, nv, (u, v) => { const a = gap + u * (Math.PI * 2 - gap * 2), t = Math.min(1, v * nv / (nv - 1)), f = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), y0 = top(f), y = v > .999 ? hem + .028 : lerp(y0, hem, t), r = lin(prof, y) - (v > .999 ? .016 : 0) + (o.fold ? o.fold(a, t) : 0); return [-Math.sin(a) * r, y, -Math.cos(a) * r * (o.dz || 1)]; });
  if (!gap) wrapFix(g, nu, nv); return piece(g, slot, o.w || wTorso, (u, v, x, y) => [(gap + u * (Math.PI * 2 - gap * 2)) / (Math.PI * 2) * 5, y / .32]);
}
function armTube(s, x0, x1, r0, r1, slot, o) { o = o || {}; const nu = o.nu || 18, nv = o.nv || 13; const g = wrapFix(gridGeo(nu, nv, (u, v) => { const a = u * Math.PI * 2 * s, t = Math.min(1, v * nv / (nv - 1)), dm = x0 < .15, th = dm ? Math.min(1, t / .34) * Math.PI / 2 : 2, q = dm ? Math.max(0, (t - .34) / .66) : t; let x = v > .999 ? x1 - .03 : lerp(dm ? SHX : x0, x1, q), r = v > .999 ? r1 - .014 : lerp(r0, r1, q); if (th < 1.57) { x = SHX - r0 * Math.cos(th); r = Math.max(.001, r0 * Math.sin(th)); }      // the shoulder is a dome round the joint, so it stays closed however the arm hangs
     return [s * x, SHY + Math.cos(a) * r, Math.sin(a) * r]; }), nu, nv); return piece(g, slot, wArm, (u, v, x) => [u * 2, x / .32 + .37 * s]); }
function legTube(s, y0, y1, r0, r1, slot, o) { o = o || {}; const nu = o.nu || 18, nv = o.nv || 10; const g = wrapFix(gridGeo(nu, nv, (u, v) => { const a = -u * Math.PI * 2, t = Math.min(1, v * nv / (nv - 1)), y = v > .999 ? y1 + .025 : lerp(y0, y1, t), r = v > .999 ? r1 - .013 : lerp(r0, r1, t); return [s * HIX + Math.sin(a) * r, y, Math.cos(a) * r]; }), nu, nv); return piece(g, slot, wLeg); }
const solid = (g, slot, wf) => { if (!g.index) { const a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(i); g.setIndex(a); } return piece(g, slot, wf || wTorso); }, put = (g, x, y, z, rx, ry, rz) => { if (rx || ry || rz) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0))); return g.translate(x, y, z); };
function dress(top, bot, low) {
  const L = [], S_ = [-1, 1], lo = low ? { nu: 12, nv: 5 } : {}, loA = low ? { nu: 8, nv: 6 } : {}, hemOut = bot === 3 ? .006 : 0;
  if (top === 0) {      // the island shirt: boxy, worn loose, open camp collar
    const prof = [[1.275, .086], [1.25, .136], [1.2, .186], [1.15, .216], [1.08, .243], [1.0, .256], [.92, .260], [.84, .262], [.752, .268]], nk = (f) => 1.268 - .105 * Math.exp(-Math.pow(f / .30, 2)); L.push(shell(prof, nk, 1, lo));
    for (const s of S_) L.push(armTube(s, .10, .405, .112, .134, 1, loA));
    if (!low) {
      for (const s of S_) L.push(piece(gridGeo(16, 4, (u, v) => { const a = lerp(3.14, .16, u), y0 = nk(a) + .010, wd = lerp(.055, .092, smooth(.55, .95, u)) * (1 - .55 * smooth(.93, 1, u)), y = y0 + .014 * Math.sin(Math.min(1, v * 1.6) * 3.14) - v * wd * .92, r = lin(prof, clamp(y, .8, 1.27)) + .013 + .010 * Math.sin(v * 3.14); return [-s * Math.sin(a) * r, y, -Math.cos(a) * r]; }), 1, wTorso, (u, v) => [u * 2.2, v * .28 + .1]));
      L.push(piece(gridGeo(2, 10, (u, v) => { const a = (u - .5) * .10, y = lerp(1.158, .756, v), r = lin(prof, y) + .005; return [-Math.sin(a) * r, y, -Math.cos(a) * r]; }), 1, wTorso, (u, v, x, y) => [x / .32 + .02, y / .32])); for (let k = 0; k < 4; k++) { const y = 1.12 - k * .092; L.push(solid(put(gSph(.0125, 8, 6), 0, y, -lin(prof, y) - .010), 7)); }
      L.push(piece(gridGeo(6, 5, (u, v) => { const a = -.62 + (u - .5) * .36, y = 1.085 - v * .105 + (v > .9 ? -.012 * (1 - Math.abs(u - .5) * 2) : 0), r = lin(prof, y) + .007; return [-Math.sin(a) * r, y, -Math.cos(a) * r]; }), 1, wTorso, (u, v, x, y) => [x / .32 + .5, y / .32 + .4]));      // chest pocket
    }
  } else if (top === 1) {
    const prof = [[1.275, .080], [1.25, .130], [1.2, .180], [1.15, .210], [1.08, .238], [1.0, .249], [.92, .248], [.80, .243]]; L.push(shell(prof, (f) => 1.262 - .030 * Math.exp(-Math.pow(f / .7, 2)), 1, lo)); for (const s of S_) L.push(armTube(s, .10, .375, .110, .124, 1, loA));
    L.push(piece(gridGeo(28, 3, (u, v) => { const a = u * Math.PI * 2, f = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), y = 1.262 - .030 * Math.exp(-Math.pow(f / .7, 2)) + .012 - v * .030, r = lin(prof, y) + .006 * Math.sin(v * 3.14) + .002; return [-Math.sin(a) * r, y, -Math.cos(a) * r]; }), 4, wTorso));
  } else if (top === 2) {
    const prof = [[1.25, .128], [1.2, .176], [1.15, .207], [1.08, .235], [1.0, .245], [.92, .244], [.80, .240]], nk = (f) => 1.135 + .040 * Math.exp(-Math.pow((f - .62) / .26, 2)) + .045 * Math.exp(-Math.pow((f - 2.5) / .35, 2)) - .035 * Math.exp(-Math.pow((f - 1.55) / .35, 2)); L.push(shell(prof, nk, 1, lo));
    for (const s of S_) L.push(piece(gridGeo(3, 12, (u, v) => { const th = lerp(-.98, .98, v), y = 1.158 + .118 * Math.cos(th * 1.45), z = th * .172, x = lerp(.095, .150, u), r = 1.05; return [s * x * (1 - .10 * Math.cos(th)), Math.min(y, 1.02 + .24 * Math.cos(th * .9)) * 1 + .008 * r, z]; }), 4, wTorso));
  } else if (top === 3) {      // a happi over a white tee
    const inn = [[1.275, .076], [1.25, .127], [1.2, .176], [1.15, .207], [1.08, .234], [1.0, .243], [.92, .242], [.80, .238]]; L.push(shell(inn, () => 1.262, 7, lo)); const prof = [[1.275, .100], [1.25, .146], [1.2, .194], [1.15, .224], [1.08, .250], [1.0, .262], [.9, .268], [.8, .276], [.69, .290]]; L.push(shell(prof, () => 1.268, 1, Object.assign({ gap: .36 }, lo)));
    for (const s of S_) { L.push(armTube(s, .10, .46, .120, .158, 1, loA)); L.push(armTube(s, .445, .468, .162, .163, 4, loA)); L.push(piece(gridGeo(3, low ? 6 : 16, (u, v) => { const q = v < .3 ? lerp(3.14, .36, v / .3) : .36 - (u - .5) * .0, y = v < .3 ? 1.275 - (u - .5) * .02 : lerp(1.27, .688, (v - .3) / .7), a = v < .3 ? q : .36 + (u - .5) * .20, r = lin(prof, clamp(y + (v < .3 ? (u - .5) * .07 : 0), .69, 1.275)) + .010; return [-s * Math.sin(a) * r, y + (v < .3 ? (u - .5) * -.055 : 0), -Math.cos(a) * r]; }), 4, wTorso)); }
  } else {      // hoodie
    const prof = [[1.275, .100], [1.25, .142], [1.2, .192], [1.15, .222], [1.08, .250], [1.0, .264], [.92, .268], [.85, .262], [.79, .246]]; L.push(shell(prof, () => 1.262, 1, lo)); L.push(shell([[.815, .262], [.79, .256], [.755, .246]], () => .815, 4, Object.assign({}, lo, { nv: 3 }))); for (const s of S_) { L.push(armTube(s, .10, .60, .116, .112, 1, Object.assign({ nv: 15 }, low ? loA : {}))); L.push(armTube(s, .585, .645, .104, .100, 4, loA)); }
    if (!low) { L.push(piece(gridGeo(28, 8, (u, v) => { const a = u * Math.PI * 2, bk = .5 - .5 * Math.cos(a), t = v * 5.2, r0 = .122 + bk * .030, w = .034 + bk * .040; return [-Math.sin(a) * (r0 + Math.cos(t) * w), 1.268 + Math.sin(t) * w * .75 - bk * .012, -Math.cos(a) * (r0 + Math.cos(t) * w)]; }), 1, wTorso, (u, v) => [u * 3, v * .4])); L.push(piece(gridGeo(8, 5, (u, v) => { const w = lerp(.42, .58, smooth(0, .6, v)), a = (u - .5) * 2 * w, y = lerp(.985, .835, v), r = lin(prof, y) + .010 * (1 - Math.pow(Math.abs(u - .5) * 2, 6)); return [-Math.sin(a) * r, y, -Math.cos(a) * r]; }), 1, wTorso)); for (const s of S_) L.push(solid(put(gCyl(.006, .006, .10, 5), s * .045, 1.165, -.226, -.42, 0, 0), 7)); }
  }
  // below the waist
  const seat = (slot, up) => L.push(shell(EGG.map(([y, r]) => [y, r + .010]).filter(([y]) => y < up + .06), () => up, slot, Object.assign({}, lo, { nv: 6 })));
  if (bot === 0) { seat(5, .93); for (const s of S_) L.push(legTube(s, .93, .475, .108, .127, 5, loA)); }
  else if (bot === 1) { seat(5, .93); for (const s of S_) L.push(legTube(s, .93, .190, .107, .104, 5, Object.assign({ nv: 14 }, low ? loA : {}))); }
  else if (bot === 2) { L.push(shell([[.95, .240], [.88, .244], [.80, .256], [.68, .282], [.545, .322]], () => .93, 5, { nu: low ? 14 : 48, nv: low ? 5 : 11, fold: (a, t) => .013 * Math.cos(a * 14) * t * t, w: (x, y) => { const t = smooth(.86, .58, y) || clamp((.86 - y) / .28, 0, 1), q = clamp(x / .16 * .5 + .5, 0, 1); const m = clamp((.86 - y) / .28, 0, 1) * .72; return [[0, 1 - m], [8, m * (1 - q)], [11, m * q]]; } })); seat(5, .90); }
  else { seat(5, .93); for (const s of S_) L.push(legTube(s, .93, .190, .110, .110, 5, Object.assign({ nv: 14 }, low ? loA : {}))); const pr = [[1.12, .262], [1.0, .278], [.9, .280], [.8, .272], [.74, .240], [.72, .20]]; L.push(shell(pr, (f) => .925, 5, lo)); L.push(piece(gridGeo(10, 8, (u, v) => { const a = (u - .5) * 1.16, y = lerp(1.105, .915, v), r = lin(pr, y) + .006; return [-Math.sin(a) * r, y, -Math.cos(a) * r]; }), 5, wTorso)); if (!low) { L.push(piece(gridGeo(6, 5, (u, v) => { const a = (u - .5) * .56, y = lerp(1.06, .965, v), r = lin(pr, y) + .014; return [-Math.sin(a) * r, y, -Math.cos(a) * r]; }), 5, wTorso)); for (const s of S_) { L.push(piece(gridGeo(2, 16, (u, v) => { const th = lerp(-1.02, 1.55, v), r = .283; const y = v < .5 ? lerp(1.09, 1.262, Math.sin(v / .5 * 1.57)) : lerp(1.262, .925, (v - .5) / .5), rr = lin([[1.275, .118], [1.25, .152], [1.2, .200], [1.15, .230], [1.08, .258], [1, .272], [.92, .284]], y) + .008, a = v < .5 ? lerp(.50, 1.35, smooth(.25, .5, v)) : lerp(1.35, 2.75, smooth(.5, .72, v)); return [-s * Math.sin(a + (u - .5) * .15) * rr, y, -Math.cos(a + (u - .5) * .15) * rr]; }), 5, wTorso)); L.push(solid(put(gSph(.017, 8, 6), s * .125, 1.075, -.248), 9)); } } }
  return L;
}
function bodyPart(low, hideLeg) {      // the figure itself: arms and legs slimmed a little so that sleeves have room
  const D = low ? BODY.lo : BODY.hi, p = [], N = D.k.length; for (let i = 0; i < N; i++) { let x = D.p[i * 3] / 1e4, y = D.p[i * 3 + 1] / 1e4, z = D.p[i * 3 + 2] / 1e4; const k = D.k[i], a = Math.abs(x); if (k === 2 && a < .655) { const dx = clamp((SHX - a) / .099, 0, 1), f = lerp(.86, .80, smooth(.2, .62, a)) * Math.sqrt(1 - dx * dx * .98); y = SHY + (y - SHY) * f; z *= f; } else if (k === 1) { const f = lerp(.74, .90, smooth(.2, .7, y)), c = x < 0 ? -HIX : HIX; x = c + (x - c) * f; z *= f; } else if (k === 5) { z *= 1.5; } p.push(x, y, z); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(D.i.slice()); g.computeVertexNormals(); const o = { p, n: [...g.attributes.normal.array], u: new Array(N * 2).fill(0), s: [], bi: [], bw: [], i: D.i.slice() }; for (let i = 0; i < N; i++) { o.s.push(D.k[i] === 3 ? 6 : 0); for (let j = 0; j < 3; j++) { o.bi.push(D.bi[i * 3 + j]); o.bw.push(D.bw[i * 3 + j] / 100); } o.bi.push(0); o.bw.push(0); } return o;
}
function standInBody() {      // used only when kit/body.json is missing: a plain figure with the same joints
  const mk = (q) => { const o = { p: [], k: [], bi: [], bw: [], i: [] }, add = (g, k, wf) => { const b = o.k.length, a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), w = wf(x, y); o.p.push(x * 1e4, y * 1e4, z * 1e4); o.k.push(k); for (let j = 0; j < 3; j++) { o.bi.push(w[j] ? w[j][0] : 0); o.bw.push(w[j] ? w[j][1] * 100 : 0); } } for (const v of g.index.array) o.i.push(v + b); }, n = q ? 10 : 22, ball = (x, y, z, a, b, c, p) => put(gridGeo(n, n >> 1, (u, v) => { const A = u * 6.2832, B = (v - .5) * 3.1414; return [Math.sin(A) * Math.cos(B) * a, Math.sin(B) * b, Math.cos(A) * Math.cos(B) * c]; }, true), x, y, z), tubeX = (s) => gridGeo(n, 9, (u, v) => { const A = u * 6.2832 * s; return [s * lerp(.1, .70, v), SHY + Math.cos(A) * .094, Math.sin(A) * .094]; }, true), tubeY = (s) => gridGeo(n, 9, (u, v) => { const A = -u * 6.2832; return [s * HIX + Math.sin(A) * .094, lerp(.94, .18, v), Math.cos(A) * .094]; }, true);
    add(gridGeo(n, 14, (u, v) => { const y = lerp(1.34, .776, v), r = y > 1.275 ? .06 : lin(EGG, y), A = -u * 6.2832; return [Math.sin(A) * r, y, Math.cos(A) * r]; }, true), 0, () => [[0, 1]]); add(ball(0, HEAD_Y, 0, HR, HR, HR), 4, () => [[1, 1]]);
    for (const s of [-1, 1]) { add(ball(s * .235, 1.535, 0, .05, .06, .02), 5, () => [[1, 1]]); add(tubeX(s), 2, (x) => wArm(x)); add(ball(s * .79, 1.10, -.02, .13, .055, .095), 2, () => [[s < 0 ? 4 : 7, 1]]); add(tubeY(s), 1, wLeg); add(ball(s * .128, .07, -.065, .10, .07, .155), 3, () => [[s < 0 ? 10 : 13, 1]]); } return o; };
  return { hi: mk(false), lo: mk(true) };
}
async function loadBody() { try { const r = await fetch('kit/body.json'); if (!r.ok) throw 0; BODY = await r.json(); } catch (e) { BODY = standInBody(); } INST.ped.mesh.geometry = walkerGeo(); }

/* ---------- faces: painted, with a small nose of their own ---------- */
const FACE_TEX = new Map(), FA = .98, FB0 = -.86, FB1 = .60;
const faceGeo = gridGeo(20, 16, (u, v) => { const a = (u - .5) * 2 * FA, b = lerp(FB0, FB1, v), c = Math.cos(b); return skull(Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c, 1.010); });
function faceCanvas(a, only) {      // four expressions side by side: open, blink, happy, surprised
  const W = 512, H = 384, cv = document.createElement('canvas'), n = only ? 1 : 2; cv.width = W * n; cv.height = H * n; const c = cv.getContext('2d'), hx = (v) => '#' + v.toString(16).padStart(6, '0'), skin = SKINS[a[0]], ink = '#2b1c1e', E = a[1], M = a[5], Bw = a[3], Ck = a[6], hc = HAIRC[a[8]], lum = (hc >> 16 & 255) + (hc >> 8 & 255) + (hc & 255), bro = hx(mixCol(hc, 0x3a2620, lum > 420 ? .45 : .25)), warm = hx(mixCol(skin, 0xd8483c, .45)), iris = hx(EYEC[a[2]]), irisL = hx(mixCol(EYEC[a[2]], 0xffffff, .38)), X = (r) => W / 2 + r / FA * W / 2, Y = (b) => (FB1 - b) / (FB1 - FB0) * H;
  const el = (x, y, p, q, r) => { c.beginPath(); c.ellipse(x, y, p, q, r || 0, 0, 7); }, cur = (w, col, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); c.stroke(); };
  /* width, height, white of the eye, iris size, upper lid, tilt, lashes */
  const T_ = [[27, 35, 1, .80, 0, 0, 0], [24, 45, 1, .84, 0, 0, 0], [31, 32, 1, .80, .42, .02, 0], [28, 38, 1, .82, 0, 0, 3], [33, 27, 1, .74, .20, .20, 0], [35, 43, 1, .88, 0, 0, 1], [30, 34, 1, .80, .16, -.20, 0], [13, 18, 0, 1, 0, 0, 0], [32, 31, 1, .78, .14, .24, 2], [0, 0, 0, 0, 0, 0, 0]][E];
  for (let f = 0; f < n * n; f++) {
    c.save(); c.translate(f % 2 * W, (f >> 1) * H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.lineCap = c.lineJoin = 'round'; const ey = Y(-.02), my = Y(-.45), up = f === 3 ? 10 : f === 2 ? 5 : 0;
    for (const s of [-1, 1]) {
      const x = X(s * .41); c.save(); c.translate(x, ey); c.scale(s * 1.14, 1.14);      // drawn once, mirrored; +x is outwards
      if (Ck === 1 || Ck === 3) { const g = c.createRadialGradient(28, 66, 2, 28, 66, Ck === 3 ? 48 : 32); g.addColorStop(0, Ck === 3 ? 'rgba(222,84,66,.42)' : 'rgba(240,112,104,.55)'); g.addColorStop(Ck === 3 ? .5 : .75, Ck === 3 ? 'rgba(222,84,66,.24)' : 'rgba(240,112,104,.42)'); g.addColorStop(1, 'rgba(240,112,104,0)'); c.fillStyle = g; c.fillRect(-24, 14, 104, 104); } else if (Ck === 2) { c.fillStyle = hx(mixCol(skin, 0x7a3a20, .45)); for (const [p, q] of [[6, 56], [22, 50], [38, 58], [14, 68], [30, 70]]) { el(p, q, 3.6, 3.2); c.fill(); } }
      if (Bw < 4) { const y = -62 - up * 1.4; if (Bw === 0) cur(9, bro, -24, y + 6, 2, y - 8, 30, y + 6); else if (Bw === 1) cur(16, bro, -26, y + 4, 0, y - 7, 32, y + 5); else if (Bw === 2) cur(9, bro, -26, y + 10, 10, y - 20, 36, y + 8); else cur(13, bro, -10, y + 1, 4, y - 4, 16, y + 1); }
      if (E === 9 || f === 2) { cur(E === 7 ? 8 : 10, ink, -26, 8, 0, -28, 26, 8); if (T_[6]) cur(6, ink, 24, 4, 32, 2, 38, -8); }
      else if (f === 1) { cur(E === 7 ? 7 : 10, ink, -26, 2, 0, 16, 26, 2); if (T_[6]) for (let k = 0; k < T_[6]; k++) cur(5, ink, 24 - k * 11, 4 + k * 3, 30 - k * 10, 10 + k * 3, 34 - k * 9, 15 + k * 3); }
      else if (E === 7) { c.fillStyle = ink; el(0, 0, 14, 20); c.fill(); c.fillStyle = '#fff'; el(-4, -8, 4.5, 5.5); c.fill(); }
      else {
        const [w, h0, , ir, lid, tilt, lash] = T_, h = h0 * (f === 3 ? 1.12 : 1); c.rotate(-tilt); c.save(); el(0, 0, w, h); c.fillStyle = '#fffdfa'; c.fill(); c.clip();
        const g = c.createLinearGradient(0, -h * ir, 0, h * ir); g.addColorStop(0, hx(mixCol(EYEC[a[2]], 0x100808, .55))); g.addColorStop(.55, iris); g.addColorStop(1, irisL); c.fillStyle = g; el(-3, 3, w * ir, h * ir * .92); c.fill(); c.fillStyle = '#1b1114'; el(-3, 2, w * ir * .52, h * ir * .56); c.fill();
        c.fillStyle = '#fff'; el(-w * .36, -h * .36, w * .24, h * .21); c.fill(); if (E === 5) { el(w * .30, h * .34, w * .17, h * .14); c.fill(); el(w * .28, -h * .42, w * .10, h * .08); c.fill(); } else { c.globalAlpha = .55; el(w * .25, h * .42, w * .14, h * .11); c.fill(); c.globalAlpha = 1; }
        if (lid) { c.fillStyle = hx(mixCol(skin, 0x9a4a30, .16)); c.fillRect(-w - 4, -h - 4, w * 2 + 8, h * 2 * lid + 4); } c.restore();
        const ly = lid ? -h + h * 2 * lid : -h; if (lid) { const e = w * Math.sqrt(Math.max(0, 1 - ly * ly / h / h)); cur(9, ink, -e, ly + 2, 0, ly - 4, e + 3, ly + 1); } else { c.strokeStyle = ink; c.lineWidth = 8.5; c.beginPath(); c.ellipse(0, 0, w, h, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); } c.lineWidth = 3.2; c.strokeStyle = ink; c.globalAlpha = .55; c.beginPath(); c.ellipse(0, 0, w, h, 0, Math.PI * .12, Math.PI * .88); c.stroke(); c.globalAlpha = 1;
        for (let k = 0; k < lash; k++) { const t = -.30 - k * .36, px = Math.cos(t) * w, py = Math.sin(t) * h; cur(6.5, ink, px, py, px + 8, py - 3, px + 14 - k * 3, py - 9 - k * 3); }
      }
      c.restore();
    }
    const m = W / 2; if (f === 2 || (f === 0 && (M === 1 || M === 5))) { const w = f === 2 ? 30 : 26; c.fillStyle = '#7e2529'; c.beginPath(); c.moveTo(m - w, my - 6); c.quadraticCurveTo(m, my + 2, m + w, my - 6); c.quadraticCurveTo(m + w * .8, my + 28, m, my + 29); c.quadraticCurveTo(m - w * .8, my + 28, m - w, my - 6); c.fill(); if (M === 5 && f === 0) { c.fillStyle = '#f2878c'; el(m + 2, my + 25, 13, 15); c.fill(); } else { c.save(); c.clip(); c.fillStyle = '#f2878c'; el(m, my + 28, 17, 12); c.fill(); c.fillStyle = '#fff'; if (M === 1) c.fillRect(m - w, my - 12, w * 2, 13); c.restore(); } cur(5, ink, m - w - 2, my - 7, m, my + 1, m + w + 2, my - 7); }
    else if (f === 3 || M === 3) { c.fillStyle = '#7e2529'; el(m, my + 6, f === 3 ? 12 : 9, f === 3 ? 15 : 10); c.fill(); }
    else if (M === 2) { cur(6, ink, m - 24, my - 3, m - 20, my + 11, m - 10, my + 9, m - 2, my + 8, m, my - 1); cur(6, ink, m, my - 1, m + 2, my + 8, m + 10, my + 9, m + 20, my + 11, m + 24, my - 3); }
    else if (M === 4) { cur(6.5, ink, m - 16, my + 4, m + 8, my + 12, m + 24, my - 7); } else if (M === 6) cur(6.5, ink, m - 13, my + 2, m, my + 4, m + 13, my + 2); else cur(6.5, ink, m - 22, my - 4, m, my + 16, m + 22, my - 4);
    c.restore();
  }
  return cv;
}
const faceKey = (a) => [a[0], a[1], a[2], a[3], a[5], a[6], a[8]].join();
function faceTex(a) { const k = faceKey(a); let t = FACE_TEX.get(k); if (!t) { t = new T.CanvasTexture(faceCanvas(a)); t.anisotropy = 4; t.colorSpace = T.NoColorSpace; FACE_TEX.set(k, t); if (FACE_TEX.size > 60) { const o = FACE_TEX.keys().next().value; if (o !== k) { FACE_TEX.get(o).dispose(); FACE_TEX.delete(o); } } } return t; }
function faceMat(a) {
  return new T.ShaderMaterial({ uniforms: Object.assign({ uMap: { value: faceTex(a) }, uFace: { value: 0 } }, U), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,  side: T.DoubleSide,
    vertexShader: 'varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normalize(position));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 vUv;varying vec3 vN,vW;uniform sampler2D uMap;uniform float uFace;${GL_COMMON}
      void main(){vec2 q=vec2(clamp(vUv.x,.004,.996),clamp(vUv.y,.004,.996))*.5+vec2(mod(uFace,2.)*.5,uFace<1.5?.5:0.);vec4 c=texture2D(uMap,q);if(c.a<.02)discard;
        vec3 n=normalize(vN);float l=smoothstep(-.35,.45,dot(n,uSunDir));vec3 light=mix(uAmbGnd,uAmbSky,.75)*1.12+uSunCol*(.25+l*.5);gl_FragColor=vec4(fogged(c.rgb*min(light,vec3(1.08)),vW),c.a);}` });
}
function headBits(hair, nose, low) {      // hair and nose, around the middle of the head
  const ps = hair === 11 ? [] : hairParts(hair, low), N = (g, y, o) => ps.push(part(g, 0xffffff, Object.assign({ glow: 10, p: skull(0, Math.sin(y), -Math.cos(y), 1.0) }, o)));
  if (nose === 0) N(gCone(.030, .040, 3), -.17, { r: [-.35, Math.PI, 0], s: [1.1, 1, .8] }); else if (nose === 1) N(gSph(.026, 12, 9), -.18); else if (nose === 2) N(gSph(.026, 12, 9), -.19, { s: [1.75, .85, .8] }); else if (nose === 3) N(gSph(.014, 9, 7), -.17); else if (nose === 4) N(gCone(.027, .066, 10), -.17, { r: [-1.35, 0, 0] });
  return ps.length ? merge(ps) : null;
}

/* ---------- putting one together ---------- */
const HERO_GEO = new Map(), memo = (k, f) => { if (!HERO_GEO.has(k)) HERO_GEO.set(k, f()); return HERO_GEO.get(k); };
const blobTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(18,24,48,.62)'); g.addColorStop(.55, 'rgba(18,24,48,.42)'); g.addColorStop(1, 'rgba(18,24,48,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new T.CanvasTexture(cv); })();
const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat = new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
function heroParts(g, av) {      // adds the body to g and returns its moving parts
  const a = AV(av), parts = {}, add = (n) => { const m = new T.Object3D(); g.add(m); parts[n] = m; return m; }; for (const n of ['torso', 'head', 'handL', 'handR', 'footL', 'footR']) add(n);
  const mat = avatarMat(a), bones = REST.map(() => { const b = new T.Bone(); g.add(b); return b; }), inv = REST.map((r) => new T.Matrix4().makeTranslation(-r[0], -r[1], -r[2]));
  const m = new T.SkinnedMesh(memo('b' + a[9] + '_' + a[12], () => sew([bodyPart(false), ...dress(a[9], a[12])])), mat); m.frustumCulled = false; g.add(m); m.bind(new T.Skeleton(bones, inv), new T.Matrix4()); parts.skin = m; parts.bones = bones;
  const hg = memo('h' + a[7] + '_' + a[4], () => headBits(a[7], a[4])); if (hg) { const h = new T.Mesh(hg, mat); h.frustumCulled = false; parts.head.add(h); parts.hair = h; }
  const f = new T.Mesh(faceGeo, faceMat(a)); f.frustumCulled = false; f.renderOrder = 4; parts.head.add(f); parts.face = f;
  const b = new T.Mesh(blobGeo, blobMat); b.frustumCulled = false; b.renderOrder = 2; g.add(b); parts.blob = b; return parts;
}
function dropIslander(g) { if (!g) return; g.removeFromParent(); const p = g.userData.parts; if (p) { p.skin.skeleton.dispose(); p.skin.material.dispose(); p.face.material.dispose(); } }
const _hA = new T.Vector3(), _hB = new T.Vector3(), _hD = new T.Vector3(), _hP = new T.Vector3(), _hM = new T.Vector3(), _AX = [new T.Vector3(-1, 0, 0), new T.Vector3(1, 0, 0), new T.Vector3(0, -1, 0)];
function bone(m, a, b, ax, len) { _hD.subVectors(b, a); const l = _hD.length() || 1e-4; m.position.copy(a); m.quaternion.setFromUnitVectors(_AX[ax], _hD.multiplyScalar(1 / l)); const k = l / len; m.scale.set(ax < 2 ? k : 1, ax < 2 ? 1 : k, 1); }
function solveLimb(p, i, end, ox, oy, ax, L1, L2, tip, reach, px, py, pz) {      // from a joint on the torso to a hand or foot, bending towards (px, py, pz)
  const t = p.torso, B = p.bones, L = L1 + L2; _hA.set(ox, oy, 0).multiply(t.scale).applyQuaternion(t.quaternion).add(t.position); _hB.copy(end.position); if (ax === 2) _hB.y += tip; _hD.subVectors(_hB, _hA); let d = _hD.length();
  if (ax < 2) { const q = Math.min(tip, d * .4); if (reach && d - q > L * reach) { end.position.copy(_hA).addScaledVector(_hD, (L * reach + q) / d); _hB.copy(end.position); _hD.subVectors(_hB, _hA); d = _hD.length(); } _hB.addScaledVector(_hD, -q / d); d -= q; }
  else if (reach && d > L * reach) { _hB.copy(_hA).addScaledVector(_hD, L * reach / d); end.position.copy(_hB); end.position.y -= tip; d = L * reach; }
  _hD.subVectors(_hB, _hA).normalize(); let along = d * L1 / L, h = 0; if (d < L) { along = clamp((d * d + L1 * L1 - L2 * L2) / (2 * d), -L1, L1); h = Math.sqrt(Math.max(0, L1 * L1 - along * along)); }
  _hP.set(px, py, pz); _hP.addScaledVector(_hD, -_hP.dot(_hD)).normalize(); _hM.copy(_hA).addScaledVector(_hD, along).addScaledVector(_hP, h);
  bone(B[i], _hA, _hM, ax, L1); bone(B[i + 1], _hM, _hB, ax, L2); const e = B[i + 2]; e.position.copy(_hB); if (ax < 2) e.scale.setScalar(.82); if (ax < 2) e.quaternion.copy(B[i + 1].quaternion); else e.quaternion.copy(end.quaternion);
}
function solveBody(p, foot, t, seed, face) {
  const T_ = p.torso, h = p.head, B = p.bones; _hA.set(0, .46, 0).multiply(T_.scale).applyQuaternion(T_.quaternion).add(T_.position); _hD.copy(h.position); _hD.y += .10; _hD.sub(_hA); h.position.copy(_hA).addScaledVector(_hD, .272 / (_hD.length() || 1));      // the head sits on the neck
  B[0].position.copy(T_.position); B[0].quaternion.copy(T_.quaternion); B[0].scale.copy(T_.scale); B[1].position.copy(h.position); B[1].quaternion.copy(h.quaternion);
  const r = foot ? 1.03 : 0; solveLimb(p, 2, p.handL, -SHX, .275, 0, .247, .232, .115, r, -.6, -.5, .7); solveLimb(p, 5, p.handR, SHX, .275, 1, .247, .232, .115, r, .6, -.5, .7);
  solveLimb(p, 8, p.footL, -HIX, -.019, 2, .283, .405, .013, foot ? 1.10 : 0, -.25, .1, -1); solveLimb(p, 11, p.footR, HIX, -.019, 2, .283, .405, .013, foot ? 1.10 : 0, .25, .1, -1);
  const bl = (t + seed) % 3.9; p.face.material.uniforms.uFace.value = face ? face : bl < .13 || (bl > .3 && bl < .38) ? 1 : 0;
}

/* ---------- people on the pavement: the same figure in one piece, with fewer triangles. The shader swings their legs and gives each a print ---------- */
const walkerMat = new T.ShaderMaterial({ uniforms: Object.assign({ uPrint: { value: printTex(1) } }, U), side: T.DoubleSide,
  vertexShader: `attribute vec3 aCol;attribute float aGlow;varying vec3 vCol,vN,vW;varying vec2 vUv;varying float vGlow;
    float h1(float x){return fract(sin(x*91.7)*4375.5);}
    void main(){vec3 q=position,n=normal;vUv=uv;vGlow=aGlow;vCol=aCol;vec3 o=instanceMatrix[3].xyz;float id=1.;
      #ifdef USE_INSTANCING_COLOR
        id=dot(instanceColor,vec3(3.1,5.7,9.3));if(aGlow<-.5&&aGlow>-1.5)vCol=instanceColor;
      #endif
      if(aGlow<-1.5&&aGlow>-2.5)vCol=mix(vec3(.13,.10,.11),vec3(.48,.30,.19),h1(id));
      if(aGlow<-4.5&&h1(id+3.)<.62)q=vec3(0.,1.55,0.);      // only some wear the straw hat
      float a=sin((o.x+o.z)*2.6)*.5;      // the legs swing with the ground covered, so they rest when the walker rests
      if(aGlow<-2.5&&aGlow>-4.5){a*=aGlow<-3.5?1.:-1.;float c=cos(a),s=sin(a);q.y-=.82;q.yz=mat2(c,s,-s,c)*q.yz;q.y+=.82;}
      vec4 w=modelMatrix*instanceMatrix*vec4(q,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vCol,vN,vW;varying vec2 vUv;varying float vGlow;uniform sampler2D uPrint;${GL_COMMON}${GL_TOON}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vCol;if(vGlow<-.5&&vGlow>-1.5){vec3 m=texture2D(uPrint,vUv).rgb;c=mix(c,vec3(.98,.95,.88),m.r);c=mix(c,c*.62,m.b);c=mix(c,vec3(.98,.86,.62),m.g);}
      gl_FragColor=vec4(fogged(toon(c,n,normalize(cameraPosition-vW),0.),vW),1.);}` });
function walkerGeo() {
  if (!BODY) return part(gBox(.01, .01, .01), 0xffffff).g ? merge([part(gBox(.01, .01, .01), 0xffffff)]) : null;
  const g = sew([bodyPart(true), ...dress(0, 0, true)]).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, s = g.attributes.aGlow, bi = g.attributes.skinIndex, bw = g.attributes.skinWeight, N = p.count, col = new Float32Array(N * 3), M = REST.map((r) => new T.Matrix4()), v = new T.Vector3(), q = new T.Vector3(), w = new T.Vector3(), z = new T.Vector3();
  for (const k of [2, 5]) { const sd = k === 2 ? -1 : 1, t = -sd * 1.20, A = new T.Matrix4().makeTranslation(sd * SHX, SHY, 0).multiply(new T.Matrix4().makeRotationZ(t)).multiply(new T.Matrix4().makeTranslation(-sd * SHX, -SHY, 0)); for (let j = 0; j < 3; j++) M[k + j] = A; }
  const cc = { 0: hex3(0xe4a87c), 1: [1, 1, 1], 5: hex3(0x3d4864), 6: hex3(0xf0ece2), 7: [1, 1, 1] };
  for (let i = 0; i < N; i++) {
    v.fromBufferAttribute(p, i); q.fromBufferAttribute(n, i); w.set(0, 0, 0); z.set(0, 0, 0); let leg = 0; for (let j = 0; j < 4; j++) { const f = bw.getComponent(i, j); if (!f) continue; const b = bi.getComponent(i, j); w.addScaledVector(_hA.copy(v).applyMatrix4(M[b]), f); z.addScaledVector(_hB.copy(q).transformDirection(M[b]), f); if (b >= 8) leg += b < 11 ? -f : f; }
    p.setXYZ(i, w.x, w.y, w.z); z.normalize(); n.setXYZ(i, z.x, z.y, z.z); const sl = Math.round(s.getX(i)), c = cc[sl] || cc[7]; col.set(c, i * 3); s.setX(i, sl === 1 ? -1 : leg < -.4 ? -3 : leg > .4 ? -4 : 0);
  }
  for (const a of ['skinIndex', 'skinWeight']) g.deleteAttribute(a); g.setAttribute('aCol', new T.Float32BufferAttribute(col, 3));
  const ps = hairParts(5, true); for (const q2 of ps) q2.g.translate(0, HEAD_Y, 0); const hs = merge(ps); hs.attributes.aGlow.array.fill(-2);
  const ex = [part(gCone(.40, .15, 14), 0xdcc79a, { p: [0, 1.80, .01], glow: -5 }), part(gCyl(.17, .19, .12, 12), 0xdcc79a, { p: [0, 1.85, .01], glow: -5 })]; for (const e of [-1, 1]) { const f = skull(Math.sin(e * .41), -.02, -Math.cos(.41), 1); ex.push(part(gSph(.030, 7, 6), 0x2b1c1e, { p: [f[0], f[1] + HEAD_Y, f[2]], s: [.75, 1.15, .5] })); } ex.push(part(gSph(.018, 6, 5), 0xd08a68, { p: [0, HEAD_Y - .04, -.238] }));
  const all = [g, hs, merge(ex)], out = new T.BufferGeometry(); for (const [k, sz] of [['position', 3], ['normal', 3], ['aCol', 3], ['aGlow', 1], ['uv', 2]]) { const a = []; for (const h of all) { const G2 = h.index ? h.toNonIndexed() : h, at = G2.attributes[k], c = G2.attributes.position.count; for (let i = 0; i < c * sz; i++) a.push(at ? at.array[i] : 0); } out.setAttribute(k, new T.Float32BufferAttribute(a, sz)); } return out;
}
