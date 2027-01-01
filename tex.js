/* Small tiling textures drawn in code when the page loads: ripples, foam lace, grass, grain and cracks. Nothing to download. */
const RW_TEX = (function () {
  const H = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const md = (a, n) => ((a % n) + n) % n, sm = (t) => t * t * (3 - 2 * t), cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ss = (a, b, x) => sm(cl((x - a) / (b - a)));
  const noise = (u, v, fx, fy, s) => { const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j), h = (p, q) => H(md(p, fx), md(q, fy), s); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  const fbm = (u, v, f, o, s) => { let r = 0, a = .5, t = 0; for (let k = 0; k < o; k++) { r += a * noise(u, v, f << k, f << k, s + k); t += a; a *= .5; } return r / t; };
  const cells = (u, v, f, s) => { const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const m = md(i + p, f), n = md(j + q, f), d = Math.hypot(i + p + .15 + H(m, n, s) * .7 - x, j + q + .15 + H(m, n, s + 7) * .7 - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
  function tex(N, fill) {
    const d = new Uint8Array(N * N * 4); fill(d, N); const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  const by = (v) => Math.round(cl(v) * 255);
  return {
    water: tex(256, (d, N) => {      // rg: slope of the ripples, b: soft billows, a: foam lace
      const h = new Float32Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, w = fbm(u, v, 4, 2, 90) * .12; let r = 0, a = .55; for (let k = 0; k < 4; k++) { r += a * (1 - Math.abs(2 * noise(u + w, v - w, 5 << k, 7 << k, 20 + k) - 1)); a *= .5; } h[j * N + i] = r; }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const o = (j * N + i) * 4, u = i / N, v = j / N, dx = h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N], dy = h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i], q = fbm(u, v, 5, 3, 40) * .1;
        d[o] = by(.5 + dx * 3.2); d[o + 1] = by(.5 + dy * 3.2); d[o + 2] = by(ss(.2, .8, fbm(u, v, 4, 5, 50)));
        const l1 = 1 - ss(0, .2, cells(u + q, v + q * .7, 7, 60)), l2 = 1 - ss(0, .26, cells(u - q, v + q, 17, 70)); d[o + 3] = by(l1 * .72 + l2 * .4 * (.4 + l1));
      }
    }),
    ground: tex(256, (d, N) => {      // r: blades, g: grain, b: cracks between stones, a: soft patches
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const o = (j * N + i) * 4, u = i / N, v = j / N, w = (fbm(u, v, 5, 2, 11) - .5) * .09;
        d[o] = by(ss(.22, .78, noise(u + w, v, 88, 22, 1) * .55 + noise(u - w, v + w, 48, 15, 2) * .45)); d[o + 1] = by(H(i, j, 3) * .55 + noise(u, v, 90, 90, 4) * .45);
        d[o + 2] = by(ss(.0, .16, cells(u + w, v + w * 1.4, 8, 5))); d[o + 3] = by(ss(.22, .78, fbm(u, v, 3, 5, 6)));
      }
    }),
  };
})();
