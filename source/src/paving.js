// Asphalt and concrete, painted once at start-up.
const HALF = 3.9, J = 10, LEN = 20;                         // half asphalt width, junction half-size, texture length
const CROWN = .10, EDGE = .03;
const CONC = [[3.9, .03], [4.33, .012], [4.352, .13], [4.40, .158], [4.60, .165], [4.60, .165], [6.98, .195]].map(p => [...p]);
{ let u = 0; CONC.forEach((p, i) => { if (i) u += Math.hypot(p[0] - CONC[i - 1][0], p[1] - CONC[i - 1][1]); p.push(u); }); }
const CW = CONC[CONC.length - 1][2], VERGE = [[6.98, .195], [7.6, .125], [8.6, -.02]], ASPH = [0, .5, 1, 1.6, 2.2, 2.8, 3.3, 3.6, 3.9];

// ---------- textures, painted from the reference: charcoal asphalt, worn wheel tracks, patches, alligator cracks, chunky double yellow ----------
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function noise(r, nx, ny) { const g = Float32Array.from({ length: nx * ny }, r); return (u, v) => { const x = (u - Math.floor(u)) * nx, y = (v - Math.floor(v)) * ny, i = x | 0, j = y | 0, a = x - i, b = y - j, fa = a * a * (3 - 2 * a), fb = b * b * (3 - 2 * b), I = (i + 1) % nx, K = (j + 1) % ny; return (g[j * nx + i] * (1 - fa) + g[j * nx + I] * fa) * (1 - fb) + (g[K * nx + i] * (1 - fa) + g[K * nx + I] * fa) * fb; }; }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function crackPath(g, r, x, y, a, len, w, wander = .5) { g.beginPath(); g.moveTo(x, y); for (let k = 0; k < len; k++) { a += (r() - .5) * wander; x += Math.cos(a) * (4 + r() * 9); y += Math.sin(a) * (4 + r() * 9); g.lineTo(x, y); } g.lineWidth = w; g.stroke(); return [x, y]; }
function alligator(g, h, r, cx, cy, rx, ry, S) {
  const n = 8 + r() * 7 | 0, P = Array.from({ length: n * 3 }, () => { const a = r() * 6.28, q = Math.sqrt(r()); return [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]; });
  for (const c of [g, h]) { c.save(); c.globalAlpha = c === g ? .5 : .55; const d = c.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry)); d.addColorStop(0, c === g ? 'rgba(22,22,24,.75)' : 'rgba(60,60,60,.6)'); d.addColorStop(1, 'rgba(22,22,24,0)'); c.fillStyle = d; c.fillRect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8); c.restore(); }
  for (const p of P) { const N = P.filter(q => q !== p).sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1])).slice(0, 2); for (const q of N) for (const [c, col, w] of [[g, 'rgba(20,20,22,.7)', 1.3 * S], [h, '#202020', 2 * S]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo((p[0] + q[0]) / 2 + (r() - .5) * 9 * S, (p[1] + q[1]) / 2 + (r() - .5) * 9 * S); c.lineTo(q[0], q[1]); c.stroke(); } }
}
export function asphalt(seed, W, H, lines) {
  const r = rng(seed), c = canvas(W, H), g = c.getContext('2d'), hc = canvas(W, H), h = hc.getContext('2d'), S = W / 1024, px = W / (HALF * 2), im = g.createImageData(W, H), hm = h.createImageData(W, H), a = noise(r, 5, 12), b = noise(r, 17, 43), m = noise(r, 60, 150), f = noise(r, 3, 7);
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) {
    const u = x / W, v = y / H, d = Math.abs(u - .5) * 2 * HALF, track = Math.exp(-(((d - 1.15) / .42) ** 2)) + Math.exp(-(((d - 2.75) / .42) ** 2)), edge = Math.max(0, (d - 3.35) / .55), wear = Math.max(0, a(u, v) * .34 + b(u, v) * .34 + m(u, v) * .30 + f(u, v) * .28 - .50), g1 = Math.random(), grit = (g1 - .5) * 20 + (g1 > .985 ? 26 : 0);
    let q = 47 + (b(u, v) - .5) * 7 + (m(u, v) - .5) * 7 + wear * (14 + 30 * track) + grit * (1 + wear * 1.5) - edge * 9 * b(v * 2, u);
    im.data[k] = q + 1; im.data[k + 1] = q; im.data[k + 2] = q; im.data[k + 3] = 255; const z = 128 + grit * 2.6 + (m(u, v) - .5) * 26; hm.data[k] = hm.data[k + 1] = hm.data[k + 2] = z; hm.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); h.putImageData(hm, 0, 0);
  // rectangular utility patches with sealed edges
  for (let i = 0; i < (lines ? 5 : 1); i++) { const side = i % 2 ? 1 : -1, pw = (1.0 + r() * 1.0) * px, ph = (.7 + r() * .8) * H / LEN, x = W / 2 + side * (1.0 + r() * .7) * px - (side < 0 ? pw : 0), y = H * (.08 + .84 * (i + r() * .6) / 4); const L = r() > .35; for (const [q, col] of [[g, L ? `rgba(${88 + r() * 14},${84 + r() * 12},${82 + r() * 12},.30)` : 'rgba(26,26,28,.42)'], [h, L ? 'rgba(150,150,150,.35)' : 'rgba(110,110,110,.35)']]) { q.fillStyle = col; q.fillRect(x, y, pw, ph); } for (const [q, col, w] of [[g, 'rgba(19,19,21,.75)', 2.4], [h, '#1c1c1c', 3]]) { q.strokeStyle = col; q.lineWidth = w * S; q.beginPath(); for (let s = 0; s < 4; s++) { const A = [[x, y], [x + pw, y], [x + pw, y + ph], [x, y + ph], [x, y]]; for (let t = 0; t <= 9; t++) { const X = A[s][0] + (A[s + 1][0] - A[s][0]) * t / 9 + (r() - .5) * 3 * S, Y = A[s][1] + (A[s + 1][1] - A[s][1]) * t / 9 + (r() - .5) * 3 * S; s || t ? q.lineTo(X, Y) : q.moveTo(X, Y); } } q.stroke(); } }
  if (lines) for (const o of [-1, 1]) {                                         // two solid yellow lines, chipped and cracked
    const x0 = W / 2 + o * .175 * px - .0975 * px, w = .195 * px; const n1 = noise(r, 9, 160), n2 = noise(r, 26, 900), D = g.getImageData(x0 | 0, 0, Math.ceil(w), H), HD = h.getImageData(x0 | 0, 0, Math.ceil(w), H), w2 = D.width;
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < w2; x++, k += 4) { const q = n1(x / w2, y / H) * .55 + n2(x / w2, y / H) * .45 + Math.random() * .10, rim = Math.min(x, w2 - 1 - x) / w2, cover = q > (rim < .07 ? .52 : .27) ? 1 : .12, t = .82 + q * .34; D.data[k] = D.data[k] * (1 - cover) + 208 * t * cover; D.data[k + 1] = D.data[k + 1] * (1 - cover) + 156 * t * cover; D.data[k + 2] = D.data[k + 2] * (1 - cover) + 62 * t * cover; HD.data[k] = HD.data[k + 1] = HD.data[k + 2] = HD.data[k] + 18 * cover; }
    g.putImageData(D, x0 | 0, 0); h.putImageData(HD, x0 | 0, 0);
    for (let i = 0; i < 46; i++) { g.strokeStyle = 'rgba(48,40,26,.75)'; crackPath(g, r, x0 + r() * w, H * (.02 + .96 * r()), (r() - .5) * 1.4 + (r() > .5 ? 0 : Math.PI), 2 + r() * 3, 1.2 * S, 1.1); }
  }
  const cr = (x, y, a, n, w) => { const s = r; g.strokeStyle = 'rgba(17,17,19,.72)'; h.strokeStyle = '#161616'; const q = rng(1 + r() * 1e6 | 0), q2 = rng(1); void s; const seed2 = 1 + r() * 1e6 | 0; crackPath(g, rng(seed2), x, y, a, n, w * S, .55); crackPath(h, rng(seed2), x, y, a, n, (w + 1.2) * S, .55); void q; void q2; };
  for (let i = 0; i < 5; i++) cr(W * r(), H * (.06 + .84 * r()), r() > .5 ? .05 : Math.PI, 24 + r() * 50, 1.2 + r());      // transverse
  for (let i = 0; i < 6; i++) cr(W * (r() > .5 ? .03 + .1 * r() : .87 + .1 * r()), H * (.05 + .6 * r()), Math.PI / 2, 26 + r() * 46, 1.4 + r()); // along the edges
  for (let i = 0; i < 6; i++) { const L = r() > .5; alligator(g, h, r, W * (L ? .04 + .17 * r() : .79 + .17 * r()), H * (.08 + .82 * r()), (38 + r() * 40) * S, (30 + r() * 46) * S, S); }
  return [c, hc];
}
export function concrete(W, H) {                                                       // u: gutter | curb | sidewalk (developed width), v: 5 m
  const r = rng(77), c = canvas(W, H), g = c.getContext('2d'), hc = canvas(W, H), h = hc.getContext('2d'), im = g.createImageData(W, H), hm = h.createImageData(W, H), n1 = noise(r, 9, 14), n2 = noise(r, 40, 70), n3 = noise(r, 3, 24), U = CONC.map(p => p[2] / CW * W), slab = noise(r, 2, 4);
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) { const u = x / W, v = y / H, e = (Math.random() - .5) * 13; let R, G, B; const z = (n1(u, v) - .5) * 20 + (n2(u, v) - .5) * 14 + e;
    if (x < U[1]) { const s = x / U[1], dirt = Math.max(0, s * 1.25 - .35 + (n3(s, v) - .5) * .9); R = 143 + z - dirt * 46; G = 134 + z - dirt * 48; B = 125 + z - dirt * 52; } else if (x < U[4]) { const dk = x < U[2] ? -14 - 16 * (1 - (x - U[1]) / (U[2] - U[1])) : 4; R = 154 + z + dk; G = 146 + z + dk; B = 139 + z + dk; } else { const t = (slab((u - .45) * 1.8, v) - .5) * 16; R = 124 + z * .8 + t; G = 119 + z * .8 + t; B = 117 + z * .8 + t; }
    im.data[k] = R; im.data[k + 1] = G; im.data[k + 2] = B; im.data[k + 3] = 255; hm.data[k] = hm.data[k + 1] = hm.data[k + 2] = 150 + e * 1.6 + (n2(u, v) - .5) * 20; hm.data[k + 3] = 255; }
  g.putImageData(im, 0, 0); h.putImageData(hm, 0, 0);
  const line = (x0, y0, x1, y1, w) => { for (const [q, col, k] of [[g, 'rgba(52,48,45,.85)', 1], [h, '#101010', 1.6]]) { q.strokeStyle = col; q.lineWidth = w * k; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke(); } }, w = W / 420;
  for (let i = 0; i <= 4; i++) { const y = H * i / 4; line(0, y, U[1], y, w * 1.4); line(U[4], y, W, y, w * 1.3); } for (let i = 0; i <= 6; i++) line(U[1], H * i / 6, U[4], H * i / 6, w * 1.3);
  line(U[1], 0, U[1], H, w * 1.6); line(U[4], 0, U[4], H, w * 1.5); line((U[4] + W) / 2, 0, (U[4] + W) / 2, H, w * 1.3);
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(60,55,52,.55)'; crackPath(g, r, U[4] + (W - U[4]) * r(), H * r(), r() * 6.28, 6 + r() * 12, 1); }
  return [c, hc];
}
