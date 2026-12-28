// Lakeview Mud Park: the lie of the land west of the city. Pure numbers, no drawing: how high the ground is, how deep the soft layer goes, how wet
// it is, where water stands and which way the trails run. The city planner, the tires and the picture all read the same maps.
import { noiseAt } from './env.js';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
import { MXF, PRAC } from './net/mxtrack.js';
export const MP = { x: -1728, z: 948, L: 384 }, inPark = (x, z, m = 0) => x > MP.x - m && x < MP.x + MP.L + m && z > MP.z - m && z < MP.z + MP.L + m;
/** every square of ground that has its own fine map */
export const SQUARES = [MP, PRAC, MXF], inSoil = (x, z, m = 0) => { for (const q of SQUARES) if (x > q.x - m && x < q.x + q.L + m && z > q.z - m && z < q.z + q.L + m) return true; return false; };
/** where cars arrive */
export const PARK_GATE = { x: MP.x + 368, z: MP.z + 172 };
/** routes: [name, difficulty, half width, soft depth, wetness, points, no cut of its own] in metres from the park's corner */
export const ROUTES = [
  ['Shoreline', 'Easy', 3.6, .11, .42, [[350, 160], [340, 124], [302, 100], [250, 92], [204, 95], [150, 98], [104, 118], [70, 156], [52, 206], [54, 262], [72, 316], [118, 352], [176, 366], [240, 362], [292, 338], [326, 300], [343, 254], [348, 212], [352, 186]]],
  ['Twister', 'Medium', 3.2, .26, .52, [[340, 124], [334, 78], [306, 44], [262, 28], [228, 48], [204, 76], [178, 60], [152, 72], [150, 98]]],
  ['Black Bottom', 'Hard', 3.4, .44, .70, [[348, 212], [306, 208], [274, 188], [244, 214], [206, 246], [176, 270], [138, 238], [98, 222], [54, 236]], 1],
  ['Widowmaker', 'Extreme', 3.0, .16, .45, [[150, 98], [126, 72], [98, 62], [70, 52], [44, 70], [28, 104], [24, 150], [32, 184], [52, 206]]],
];
const HILLS = [[70, 52, 11.5, 38], [152, 36, 6.0, 32], [22, 150, 8.0, 30], [26, 300, 6.0, 34], [214, 26, 4.0, 28], [352, 312, 4.6, 34], [298, 72, 3.0, 24], [366, 40, 3.2, 28], [214, 384, 3.4, 26]], CREEK = [[182, 10], [172, 38], [176, 72], [186, 102], [196, 132]];
/** the mud flat: blobs that run together; the slough of deep water mud; the hole of gumbo */
const FLAT = [[200, 208, 104], [128, 254, 72], [268, 158, 62], [256, 272, 66], [160, 168, 58]], SLOUGH = [[262, 226], [236, 240], [214, 214], [190, 202], [164, 216], [150, 196]];
export const GUMBO = [112, 284, 25, 17], FLOOR = 1.25, POOL = .80, SHALLOW = 1.165;
/** ground that stayed above the mud: [u, v, half length, half width, turn, height] */
const ISLES = [[300, 196, 26, 6, .25, .55], [268, 196, 13, 7, -.5, .75], [286, 142, 9, 8, 0, .5], [246, 172, 24, 4.5, .9, .6], [236, 126, 12, 18, .3, .7], [222, 248, 28, 5, -.55, .65], [180, 236, 9, 8, 0, .8], [190, 176, 15, 6, .1, .55], [160, 140, 7, 16, -.4, .6], [136, 176, 10, 9, .4, .9], [100, 196, 24, 5.5, .15, .6], [132, 222, 8, 6, 0, .5], [146, 254, 6, 14, .5, .75], [176, 288, 20, 7, .5, .8], [142, 306, 24, 5, -.2, .55], [216, 306, 8, 8, 0, .55], [252, 298, 7, 17, -.6, .7], [288, 258, 18, 6, 1.0, .6], [262, 250, 6, 5, 0, .45], [312, 230, 6, 5, 0, .45], [204, 336, 8, 16, .1, .6], [84, 252, 9, 7, 0, .65], [120, 326, 5, 12, .3, .5], [210, 150, 5, 5, 0, .4]];
const spline = (P, step = .8) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step); for (let k = 0; k < n; k++) { const t = k / n, q = [0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); o.push(q); } } o.push(P[P.length - 1]); let s = 0; return o.map((p, i) => { if (i) s += Math.hypot(p[0] - o[i - 1][0], p[1] - o[i - 1][1]); return [p[0], p[1], s]; }); };

/** a square of ground with its own maps, one number per metre: h height, M depth of the soft layer, W wetness, G grass, L level of standing water */
export class Soil {
  constructor(id, B, c = 1) { this.id = id; this.c = c; this.X = B.x; this.Z = B.z; this.S = B.L; const N = this.N = B.L / c + 1, Z = () => new Float32Array(N * N); this.h = Z(); this.M = Z().fill(.045); this.W = Z().fill(.3); this.G = Z().fill(1); this.L = Z().fill(-99); this.lines = []; this.rocks = []; this.posts = []; this.puddles = []; }
  each(u0, v0, u1, v1, f) { const N = this.N; for (let j = Math.max(0, Math.floor(v0)); j <= Math.min(N - 1, Math.ceil(v1)); j++) for (let i = Math.max(0, Math.floor(u0)); i <= Math.min(N - 1, Math.ceil(u1)); i++) f(i, j, j * N + i); }
  in(x, z, m = 0) { return x > this.X - m && x < this.X + this.S + m && z > this.Z - m && z < this.Z + this.S + m; }
  sample(A, u, v) { const N = this.N; u = clamp(u / this.c, 0, N - 1.001); v = clamp(v / this.c, 0, N - 1.001); const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + N] * (1 - a) + A[k + N + 1] * a) * b; }
  y(x, z) { return this.sample(this.h, x - this.X, z - this.Z); }
  /** metres to the edge of a mask, positive inside it */
  distance(mask) { const N = this.N, run = on => { const D = new Float32Array(N * N); for (let k = 0; k < N * N; k++) D[k] = mask[k] === on ? 1e4 : 0; const w = Math.SQRT2; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (D[k]) D[k] = Math.min(D[k], D[k - 1] + 1, D[k - N] + 1, D[k - N - 1] + w, D[k - N + 1] + w); } for (let j = N - 2; j > 0; j--) for (let i = N - 2; i > 0; i--) { const k = j * N + i; if (D[k]) D[k] = Math.min(D[k], D[k + 1] + 1, D[k + N] + 1, D[k + N + 1] + w, D[k + N - 1] + w); } return D; }, a = run(1), b = run(0); for (let k = 0; k < N * N; k++) a[k] = mask[k] ? a[k] : -b[k]; return a; }
}

export class MudLand extends Soil {
  constructor(r) {
    super('mud', MP); const N = this.N, Z = () => new Float32Array(N * N), { h, M, W, G, L } = this, each = (...a) => this.each(...a), near = Z().fill(1e3), sAt = Z(), lat = Z(), rt = new Int8Array(N * N).fill(-1), n1 = (u, v, f, c) => noiseAt(u * f + .13, v * f + .37, c) - .5, E = MP.L; this.r = r; this.lines = ROUTES.map(q => spline(q[5])); this.creek = spline(CREEK); this.isles = ISLES;
    // the shape of the land
    each(0, 0, N, N, (u, v, k) => { const e = Math.min(u, v, E - u, E - v), edge = ss(1, 34, e); let y = 1.9 + 1.5 * n1(u, v, .011, 0) + .7 * n1(u, v, .037, 1) + .14 * n1(u, v, .16, 2); for (const [a, b, H, R] of HILLS) { const d = Math.hypot(u - a, (v - b) * 1.08) / R; if (d < 2) y += H * Math.exp(-(d ** 2.4) * 1.5) * (1 + .22 * n1(u, v, .03, 1)); } h[k] = y * edge - .03 * (1 - edge); M[k] = .045; W[k] = .30 + .16 * n1(u, v, .02, 0); });
    // arrival yard: level and gravelled
    each(334, 136, E, 208, (u, v, k) => { const t = ss(334, 346, u) * ss(136, 146, v) * ss(208, 198, v); h[k] = lerp(h[k], u > E - 3 ? -.02 : .06, t); M[k] = lerp(M[k], .015, t); W[k] = lerp(W[k], .12, t); G[k] = Math.min(G[k], 1 - t * .96); });
    // trails: nearest point, how far along, and which side
    this.lines.forEach((P, q) => { if (ROUTES[q][6]) return; const w = ROUTES[q][2]; P.forEach(([a, b, s], i) => { const o = P[Math.min(P.length - 1, i + 1)], p = P[Math.max(0, i - 1)], tx = o[0] - p[0], tz = o[1] - p[1], l = Math.hypot(tx, tz) || 1; each(a - w - 12, b - w - 12, a + w + 12, b + w + 12, (u, v, k) => { const d = Math.hypot(u - a, v - b); if (d < near[k]) { near[k] = d; sAt[k] = s; lat[k] = ((u - a) * -tz + (v - b) * tx) / l; rt[k] = q; } }); }); });

    // ---- the mud flat ----
    // its outline: blobs that run together, frayed by noise, never across a trail
    const mask = new Uint8Array(N * N); each(2, 2, N - 3, N - 3, (u, v, k) => { let f = 0; const a = u + 26 * n1(u, v, .013, 1) + 9 * n1(u, v, .05, 0), b = v + 26 * n1(u + 90, v, .013, 0) + 9 * n1(u, v + 70, .05, 1); for (const [x, z, R] of FLAT) f += Math.exp(-((a - x) ** 2 + (b - z) ** 2) / (R * R) * 1.35); mask[k] = f > .46 && near[k] > 10 && u < 338 && v > 104 ? 1 : 0; });
    const sd = this.shore = this.distance(mask), slough = Z().fill(99); for (const [a, b] of spline(SLOUGH)) each(a - 34, b - 34, a + 34, b + 34, (u, v, k) => { slough[k] = Math.min(slough[k], Math.hypot(u - a, v - b)); });
    each(1, 1, N - 2, N - 2, (u, v, k) => {
      const s = sd[k] + 5 * n1(u, v, .045, 2) * ss(0, 14, sd[k]) + 1.6 * n1(u, v, .17, 1); if (s < -16) return; const n2 = noiseAt(u * .033 + .3, v * .033, 1), n3 = noiseAt(u * .11, v * .11 + .2, 2), n4 = noiseAt(u * .29, v * .29, 1);
      // the ground slopes down to the flat, and what covers it goes from grass through dirt to ever deeper mud
      h[k] = lerp(h[k], FLOOR + .38 * (1 - ss(0, 20, s)), ss(-16, 5, s)); G[k] = Math.min(G[k], 1 - ss(-3.5, 3.5, s + 5 * (n3 - .5))); W[k] = lerp(W[k], .46, ss(-14, 0, s)); if (s < 0) return;
      let m = lerp(.05, .075, ss(0, 4, s)); m = lerp(m, .14, ss(4, 10, s)); m = lerp(m, .23, ss(10, 17, s)); m = lerp(m, .26 + .24 * n2, ss(17, 27, s)); let w = lerp(.46, .56, ss(0, 7, s)); w = lerp(w, .62, ss(7, 15, s)); w = lerp(w, .60 + .20 * n2, ss(15, 26, s));
      const p = slough[k] + 5 * (n3 - .5), g = Math.hypot((u - GUMBO[0]) / GUMBO[2], (v - GUMBO[1]) / GUMBO[3]) + .5 * (noiseAt(u * .05, v * .05, 0) - .5), inn = ss(8, 20, s), pd = ss(24, 9, p) * inn, pc = ss(10, 4.5, p) * inn, gd = ss(1.75, 1.08, g) * inn, gc = ss(1.08, .78, g) * inn, open = (1 - pd) * (1 - gd);
      // hollows hold a little water, old wheel marks and lumps break up the rest
      const low = ss(.46, .30, noiseAt(u * .061 + .7, v * .061 + .1, 0)) * ss(14, 24, s) * open; h[k] += (.16 * (n3 - .5) + .10 * (n4 - .5)) * ss(4, 18, s) - .16 * low;
      m = lerp(m, .72, Math.max(pd, gd)); w = lerp(w, .92, pd); w = lerp(w, .80, gd); h[k] -= .16 * Math.max(pd, gd); m = lerp(m, 1.05, pc); w = lerp(w, 1, pc); h[k] = lerp(h[k], .30 + .08 * (n3 - .5), pc); m = lerp(m, 1.55, gc); w = lerp(w, .84, gc); h[k] = lerp(h[k], FLOOR - .22 + .26 * (n4 - .5) + .10 * (n3 - .5), gc);
      M[k] = m; W[k] = clamp(w, 0, 1); L[k] = pd > .02 ? POOL : low > .2 && gd < .05 ? SHALLOW : -99;
    });
    // old wheel marks wandering over the flat
    for (let q = 0; q < 46; q++) { let a = 60 + r() * 270, b = 110 + r() * 250, t = r() * 6.28; for (let i = 0; i < 70; i++) { t += (r() - .5) * .22; a += Math.cos(t); b += Math.sin(t); const k = Math.round(b) * N + Math.round(a); if (!(sd[k] > 13)) continue; for (const s of [-.85, .85]) { const x = Math.round(a - Math.sin(t) * s), y = Math.round(b + Math.cos(t) * s), j = y * N + x; if (M[j] > .2 && M[j] < .6) h[j] -= .035 + .05 * r(); } } }
    // islands: patches of the old ground, higher than the mud, with grass and soil on them
    this.high = Z(); for (const [a, b, rx, rz, tn, H] of ISLES) { const c = Math.cos(tn), s = Math.sin(tn), R = Math.max(rx, rz) * 1.7; each(a - R, b - R, a + R, b + R, (u, v, k) => { if (sd[k] < -4) return; const x = ((u - a) * c + (v - b) * s) / rx, z = ((v - b) * c - (u - a) * s) / rz, e = Math.hypot(x, z) + .75 * n1(u, v, .075, 1) + .30 * n1(u, v, .22, 2), t = ss(1.34, .62, e); if (t <= 0) return; const y = FLOOR + H * (.72 + .5 * noiseAt(u * .09, v * .09, 0)) * ss(1.12, .42, e) + .10; h[k] = lerp(h[k], Math.max(h[k], y), t); M[k] = lerp(M[k], .05, ss(.10, .85, t)); W[k] = lerp(W[k], .47, ss(.2, .95, t)); if (t > .35) L[k] = -99; const gr = ss(.62, .92, t + .5 * n1(u, v, .13, 2)); G[k] = Math.max(G[k], gr); this.high[k] = Math.max(this.high[k], t); }); }

    each(0, 0, N, N, (u, v, k) => { const q = rt[k]; if (q < 0) return; const R = ROUTES[q], w = R[2] + .7 * n1(u, v, .09, 1), t = ss(w + 1.1, w - .5, near[k]); if (t <= 0) return; const s = sAt[k], g = Math.sign(lat[k]) || 1; let c = -.16 + .10 * n1(u, v, .11, 1); const twin = Math.exp(-(((Math.abs(lat[k]) - .85) / .42) ** 2));
      c -= twin * (.05 + R[3] * .32); if (q === 1) { const a = ss(52, 60, s) * ss(112, 104, s), b = ss(122, 130, s) * ss(184, 176, s); c += a * .34 * Math.sin(s * 6.283 / 5.2 + (g > 0 ? 3.1416 : 0)) * ss(.2, .8, Math.abs(lat[k])) + b * .40 * Math.sin(s * 6.283 / 9.5); } if (q === 3) c += .10 * n1(u, v, .3, 2) + ss(150, 160, s) * ss(215, 205, s) * lat[k] * .30;
      h[k] += c * t; M[k] = lerp(M[k], R[3] * (.75 + 1.0 * noiseAt(u * .05, v * .05, 1) - .25), t); W[k] = lerp(W[k], clamp(R[4] + .30 * n1(u, v, .045, 1), 0, 1), t); G[k] = Math.min(G[k], 1 - t); });
    // the creek runs downhill to the flat over a gravel bed
    { let lv = 1e9; const C = this.creek.map(p => { const y = this.sample(h, p[0], p[1]); lv = Math.min(lv, y - .42); return [...p, Math.max(lv, SHALLOW)]; }); this.creekL = C; const best = new Map(); C.forEach(([a, b, , y]) => each(a - 18, b - 18, a + 18, b + 18, (u, v, k) => { const d = Math.hypot(u - a, v - b), q = best.get(k); if (!q || d < q[0]) best.set(k, [d, y]); })); for (const [k, [d, y]] of best) { const u = k % N, v = k / N | 0, w = 2.3 + 1.0 * n1(u, v, .06, 1), bed = y - .34, t = ss(w + 3.2 + 3.6 * Math.max(0, h[k] - bed - .6), w - .6, d) * ss(16, 6, sd[k]), nr = ss(w + 3.2, w - .6, d); if (t <= 0) continue; if (h[k] > bed) h[k] = lerp(h[k], bed + .08 * n1(u, v, .3, 2), t); if (d < w + 2) { L[k] = Math.max(L[k], y); M[k] = lerp(M[k], .07, ss(w + 1, w - .5, d) * t); W[k] = lerp(W[k], .55, nr); G[k] = Math.min(G[k], 1 - nr); } } }
    // puddles in the low places of every trail
    this.lines.forEach((P, q) => { if (ROUTES[q][6]) return; for (let i = 10; i < P.length - 10; i += 9 + (r() * 16 | 0)) { if (r() < .28 || q === 3 && r() < .6) continue; const g = r() < .5 ? -1 : 1, a = P[i][0] + g * r() * 1.2, b = P[i][1] + r() * 1.2, R = 1.1 + r() * 1.9, d = .10 + r() * .16, y = this.sample(h, a, b); if (this.sample(L, a, b) > -98 || a > 338 && b > 134 && b < 210 || Math.abs(this.sample(h, a + 1.5, b) - this.sample(h, a - 1.5, b)) > .5) continue; this.puddles.push([a, b, R]); each(a - R - 1, b - R - 1, a + R + 1, b + R + 1, (u, v, k) => { const e = Math.hypot(u - a, v - b) / R, t = ss(1.1, .3, e); h[k] = lerp(h[k], Math.min(h[k], y - d), t); W[k] = Math.max(W[k], lerp(W[k], .92, t)); if (e < 1.35) L[k] = Math.max(L[k], y - d * .45); }); } });
    // rocks to climb on the hardest trail, loose ones about, and big ones on the islands: solid enough to winch from
    const T = this.lines[3], put = (a, b, R, sink = .28) => { const y = this.sample(h, a, b); this.rocks.push([a, b, R, y - R * sink]); }; for (let i = 0; i < 120; i++) { const k = 118 + (r() * 72 | 0); if (T[k]) put(T[k][0] + (r() - .5) * 6.4, T[k][1] + (r() - .5) * 3, .22 + r() ** 2 * .55); } for (let i = 0; i < 90; i++) { const a = 8 + r() * 368, b = 8 + r() * 368, k = Math.round(b) * N + Math.round(a); if (near[k] < 5.5 || L[k] > -50 || sd[k] > -7 || a > 326 && b > 128 && b < 216) continue; put(a, b, .4 + r() * 1.0); }
    const K = this.anchors = []; for (const [a, b, rx, rz, tn, H] of ISLES) { if (Math.max(rx, rz) < 7) continue; const g = K.length % 2 ? -1 : 1, x = a + Math.cos(tn) * rx * .42 * g, z = b + Math.sin(tn) * rx * .42 * g; if (this.sample(this.high, x, z) < .7) continue; K.push([x, z]); put(x, z, .62 + H * .25, .36); }
    // nowhere on the flat should be out of a winch rope's reach of something solid
    each(20, 100, 340, 370, (u, v, k) => { if (u % 5 || v % 5 || M[k] < .22 || sd[k] < 14 || K.some(q => Math.hypot(q[0] - u, q[1] - v) < 27)) return; let a = u, b = v; for (let i = 0; i < 40 && M[Math.round(b) * N + Math.round(a)] > .6; i++) { a = u + (r() - .5) * 24; b = v + (r() - .5) * 24; } K.push([a, b]); const y = Math.max(this.sample(h, a, b), FLOOR - .1); each(a - 3, b - 3, a + 3, b + 3, (p, q, j) => { const t = ss(2.9, .8, Math.hypot(p - a, q - b)); h[j] = lerp(h[j], Math.max(h[j], y + .16), t); M[j] = lerp(M[j], .06, t); if (t > .3) L[j] = -99; }); put(a, b, .85, .40); });
    // the truck wash stands on level, firm ground
    each(350, 176, 379, 194, (u, v, k) => { const t = ss(350, 353, u) * ss(379, 376, u) * ss(176, 178.6, v) * ss(194, 191.4, v); h[k] = lerp(h[k], .10, t); M[k] = lerp(M[k], 0, t); W[k] = lerp(W[k], .1, t); G[k] = Math.min(G[k], 1 - t); if (t > .4) L[k] = -99; });
    for (let k = 0; k < N * N; k++) if (L[k] < -50) L[k] = -99; this.near = near;
  }
  free(u, v, m) { const k = Math.round(clamp(v, 0, MP.L)) * this.N + Math.round(clamp(u, 0, MP.L)); return this.near[k] > m && this.L[k] < -50 && this.shore[k] < -10 && !(u > 326 && v > 128 && v < 214); }
}
