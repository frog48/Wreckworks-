// Turns a hurt building into geometry: the drawn pieces of the real building cut along its bays and floors, minus what is gone, plus what
// becomes visible inside: floors, columns, inner walls, broken brick edges, bent bars. Used for standing ruins, falling sections and chunks alike.
import * as THREE from 'three';
import { Buf } from '../streets.js';
import { Plan } from '../cityplan.js';
import { SIDE, outside, where, cellAt, frame, around } from '../net/ruin.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const INNER = [[.46, .36, .25], [.42, .36, .31], [.50, .49, .47], [.44, .45, .46], [.38, .40, .41]], FLOOR = [[.30, .20, .12], [.36, .34, .31], [.44, .43, .41], [.42, .42, .42], [.34, .35, .35]], RAG = [[.34, .23, .14], [.40, .16, .10], [.50, .49, .46], [.16, .15, .14], [.30, .31, .32]], BAR = [.17, .09, .055];
const rnd = s => { let q = (s * 9301 + 49297) % 2147483647 || 7; return () => (q = q * 16807 % 2147483647) / 2147483647; };

/** every drawn piece near a building, found once by place */
/** one shade for a whole piece */
export const tint = k => v => v * k;
export class Pieces {
  constructor(plan) { this.P = plan; this.G = new Map(); plan.bits.forEach((s, i) => { const c = this.mid(s); s.m = c; const k = Math.floor(c[0] / 30) * 10007 + Math.floor(c[2] / 30); let l = this.G.get(k); if (!l) this.G.set(k, l = []); l.push(i); }); this.own = new Map(); this.of = new Map(); }
  mid(s) { const a = s.a; return s.k === 6 ? [...a] : s.k === 0 ? [a[0], a[1], a[2], a[4] / 2] : s.k === 1 ? [(a[0] + a[3]) / 2, (a[1] + a[4]) / 2, (a[2] + a[5]) / 2, Math.abs(a[4] - a[1]) / 2 + a[7] / 2] : s.k === 2 ? [a[0], (a[1] + a[2]) / 2, a[3], (a[2] - a[1]) / 2] : s.k === 4 ? [(a[0] + a[2] + a[6][0] + a[6][2]) / 4, (a[4] + a[5]) / 2, (a[1] + a[3] + a[6][1] + a[6][3]) / 4, (a[5] - a[4]) / 2] : (() => { const p = a[0], ys = p.map(q => q[1]); return [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (ys[0] + ys[1] + ys[2] + ys[3]) / 4, (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4, (Math.max(...ys) - Math.min(...ys)) / 2]; })(); }
  near(x0, z0, x1, z1, fn) { for (let i = Math.floor(x0 / 30); i <= Math.floor(x1 / 30); i++) for (let j = Math.floor(z0 / 30); j <= Math.floor(z1 / 30); j++) for (const k of this.G.get(i * 10007 + j) || []) { const m = this.P.bits[k].m; if (m[0] >= x0 && m[0] <= x1 && m[2] >= z0 && m[2] <= z1) fn(k, this.P.bits[k], m); } }
  /** pieces that belong to a building. A piece between two goes to the closer one */
  claim(id) {
    let L = this.own.get(id); if (L) return L; L = []; const b = frame(id), E = 1.7, gap = (t, m) => { const dx = Math.max(t.x0 - m[0], 0, m[0] - t.x1), dz = Math.max(t.z0 - m[2], 0, m[2] - t.z1); return dx * dx + dz * dz; };
    this.near(b.x0 - E, b.z0 - E, b.x1 + E, b.z1 + E, (k, s, m) => { if (s.deck || this.of.has(k) || m[1] + m[3] < .42 && m[3] < .2 || m[1] - m[3] > b.y1 + 16) return; if (this.track?.(m)) return; const g = gap(b, m); for (const o of around(m[0], m[2], E)) if (o !== id) { const t = frame(o); if (m[1] - m[3] < t.y1 + 12 && gap(t, m) < g - 1e-6 || gap(t, m) === g && o < id && m[1] - m[3] < t.y1 + 6) return; } this.of.set(k, id); L.push(k); }); this.own.set(id, L); return L;
  }
}

/** draws into plain buffers with the same block, bar and post routines the city uses */
export class Pen {
  constructor() { this.solid = new Buf(); this.facade = new Buf(); this.w = { bits: [], hush: 1, buf: () => this.solid }; }
  box(...a) { Plan.prototype.box.apply(this.w, a); } beam(...a) { Plan.prototype.beam.apply(this.w, a); } cyl(...a) { Plan.prototype.cyl.apply(this.w, a); }
  quad(P, n, col) { const B = this.solid, id = P.map(p => { const v = B.v(p[0], p[1], p[2], n[0], n[1], n[2]); B.c.push(...col); return v; }); B.i.push(id[0], id[1], id[2], id[0], id[2], id[3], id[0], id[2], id[1], id[0], id[3], id[2]); }
  wall(P, n, uv, col, x4) { const B = this.facade, id = P.map((p, i) => { const v = B.v(p[0], p[1], p[2], n[0], 0, n[1], uv[i][0], uv[i][1]); B.c.push(...col); B.x.push(...x4); return v; }), [a, b, c] = P, X = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), Z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); X * n[0] + Z * n[1] > 0 ? B.i.push(id[0], id[1], id[2], id[0], id[2], id[3]) : B.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); }
  /** a slanted piece of glass front */
  pane(P, n, uv, col, x4) { const B = this.facade, id = P.map((p, i) => { const v = B.v(p[0], p[1], p[2], n[0], n[1], n[2], uv[i][0], uv[i][1]); B.c.push(...col); B.x.push(...x4); return v; }); B.i.push(id[0], id[1], id[2], id[0], id[2], id[3], id[0], id[2], id[1], id[0], id[3], id[2]); }
  /** triangles that were drawn by hand: taken over as they are */
  copy(s) { const g = s.B?.mesh?.geometry; if (!g || !s.was) return; const T = g.attributes, P = T.position, N = T.normal, U = T.uv, C = T.color, X = T.aRoad, B = X ? this.facade : this.solid; for (const i of s.was) { B.i.push(B.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), U ? U.getX(i) : 0, U ? U.getY(i) : 0)); C ? B.c.push(C.getX(i), C.getY(i), C.getZ(i)) : B.c.push(.5, .5, .5); if (X) B.x.push(X.getX(i), X.getY(i), 0, 0); } }
  meshes(mats, shadow = true) { const out = []; for (const [B, m] of [[this.solid, mats.solid], [this.facade, mats.facade]]) if (B.i.length) { const M = new THREE.Mesh(B.geo(0, 'aRoad'), m); M.castShadow = shadow; M.receiveShadow = true; out.push(M); } return out; }
}

const cuts = (a, b, o, d) => { const L = [a], lo = Math.min(a, b), hi = Math.max(a, b), I = []; for (let k = Math.ceil((lo + .4 - o) / d); o + k * d < hi - .4; k++) I.push(o + k * d); if (a > b) I.reverse(); return [...L, ...I, b]; };
/** nearest bay that belongs to the building */
function bay(b, x, y, z) { let c = cellAt(b, x, y, z); if (b.in[c]) return c; const A = b.nx * b.nz, f = c / A | 0, i = c % b.nx, k = (c % A) / b.nx | 0; for (let g = f; g >= Math.max(0, f - 2); g--) { let best = -1, D = 9; for (let dk = -2; dk <= 2; dk++) for (let di = -2; di <= 2; di++) { const ii = i + di, kk = k + dk; if (ii < 0 || kk < 0 || ii >= b.nx || kk >= b.nz) continue; const e = (g * b.nz + kk) * b.nx + ii, q = di * di + dk * dk; if (b.in[e] && q < D) { D = q; best = e; } } if (best >= 0) return best; } return -1; }

/** on(c): is this bay drawn; hurt(p): state of a wall piece; gone(c): was it part of the building and is missing. open: draw what can be seen inside */
export function build(R, id, pen, on, hurt, open = true) {
  const b = frame(id), bits = R.P.bits, half = b.side; let tint = null;
  for (const k of R.claim(id)) {
    const s = bits[k], a = s.a; if (s.dead) continue;
    if (s.k === 4) {
      const [x0, z0, x1, z1, y0, y1, T, nx, nz, nb, nf, st, sd, lit] = a, alongX = Math.abs(z1 - z0) < .02 && Math.abs(T[3] - T[1]) < .02 && Math.abs(T[0] - x0) < .02, alongZ = Math.abs(x1 - x0) < .02 && Math.abs(T[2] - T[0]) < .02 && Math.abs(T[1] - z0) < .02, L = Math.hypot(x1 - x0, z1 - z0); if (st !== 7) tint ||= s.col;
      const U = alongX ? cuts(x0, x1, b.x0, b.dx / half[2]).map(v => (v - x0) / (x1 - x0)) : alongZ ? cuts(z0, z1, b.z0, b.dz / half[0]).map(v => (v - z0) / (z1 - z0)) : Array.from({ length: Math.max(1, Math.round(L / 2.8)) + 1 }, (_, i, q) => i / Math.max(1, Math.round(L / 2.8))), Y = cuts(y0, y1, b.y0, b.dy), side = Math.abs(nx) > Math.abs(nz) ? (nx < 0 ? 0 : 1) : nz < 0 ? 2 : 3;
      for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < U.length - 1; i++) {
        const u0 = U[i], u1 = U[i + 1], v0 = (Y[j] - y0) / (y1 - y0), v1 = (Y[j + 1] - y0) / (y1 - y0), at = (u, v) => [lerp(lerp(x0, x1, u), lerp(T[0], T[2], u), v), lerp(y0, y1, v), lerp(lerp(z0, z1, u), lerp(T[1], T[3], u), v)], m = at((u0 + u1) / 2, (v0 + v1) / 2), c = bay(b, m[0] - nx * .5, m[1], m[2] - nz * .5); if (c < 0 || !on(c)) continue;
        let w = 0; if (outside(b, c, side)) { const q = where(b, c), h = half[side] > 1 ? +((side < 2 ? m[2] > q[2] : m[0] > q[0])) : 0; w = hurt(c * 8 + side * 2 + h); if (w > 2) continue; pen.at?.(c, side * 2 + h + 1); } else pen.at?.(c);
        pen.wall([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], [nx, nz], [[u0 * nb, v0 * nf], [u1 * nb, v0 * nf], [u1 * nb, v1 * nf], [u0 * nb, v1 * nf]], s.col, [st, sd, w ? 0 : lit, w]);
      }
    } else if (s.k === 0) {
      const [x, y, z, w, h, d, yaw] = a, sq = Math.abs(Math.sin(yaw)) < .01; if (sq && (w > b.dx * 1.15 || d > b.dz * 1.15 || h > b.dy * 1.6)) { const X = w > b.dx * 1.15 ? cuts(x - w / 2, x + w / 2, b.x0, b.dx) : [x - w / 2, x + w / 2], Z = d > b.dz * 1.15 ? cuts(z - d / 2, z + d / 2, b.z0, b.dz) : [z - d / 2, z + d / 2], Y = h > b.dy * 1.6 ? cuts(y - h / 2, y + h / 2, b.y0, b.dy) : [y - h / 2, y + h / 2]; for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) for (let q = 0; q < Y.length - 1; q++) { const mx = (X[i] + X[i + 1]) / 2, mz = (Z[j] + Z[j + 1]) / 2, my = (Y[q] + Y[q + 1]) / 2, c = bay(b, mx, my - .1, mz); if (c >= 0 && on(c)) pen.at?.(c), pen.box(mx, my, mz, X[i + 1] - X[i], Y[q + 1] - Y[q], Z[j + 1] - Z[j], s.col, 0, 0); } }
      else { const c = bay(b, lerp(x, b.x, .04), y - .1, lerp(z, b.z, .04)); if (c >= 0 && on(c)) pen.at?.(c), pen.box(...a.slice(0, 6), s.col, 0, yaw); }
    } else if (s.k === 6) { const c = bay(b, a[0], a[1] - .3, a[2]); if (c >= 0 && on(c)) pen.at?.(c), pen.copy(s); }
    else if (s.k === 1) { const n = Math.max(1, Math.round(Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2]) / 6)); for (let i = 0; i < n; i++) { const P = t => [lerp(a[0], a[3], t), lerp(a[1], a[4], t), lerp(a[2], a[5], t)], p = P(i / n), q = P((i + 1) / n), c = bay(b, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .1, (p[2] + q[2]) / 2); if (c >= 0 && on(c)) pen.at?.(c), pen.beam(p, q, a[6], a[7], s.col); } }
    else if (s.k === 2) { const [x, y0, y1, z, r, r1, n] = a, m = Math.max(1, Math.round((y1 - y0) / (b.dy * 1.5))); for (let i = 0; i < m; i++) { const p = lerp(y0, y1, i / m), q = lerp(y0, y1, (i + 1) / m), c = bay(b, x, (p + q) / 2 - .1, z); if (c >= 0 && on(c)) pen.at?.(c), pen.cyl(x, p, q, z, lerp(r, r1, i / m), s.col, 0, n, lerp(r, r1, (i + 1) / m)); } }
    else if (s.k === 3) { const [P, n] = a, W = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]), H = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]), I = Math.max(1, Math.round(W / 5.5)), J = Math.max(1, Math.round(H / 5.5)), at = (u, v) => [0, 1, 2].map(q => lerp(lerp(P[0][q], P[1][q], u), lerp(P[3][q], P[2][q], u), v)); for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const m = at((i + .5) / I, (j + .5) / J), c = bay(b, m[0], m[1] - .3, m[2]); if (c < 0 || !on(c)) continue; pen.at?.(c); const Q = [[i / I, j / J], [(i + 1) / I, j / J], [(i + 1) / I, (j + 1) / J], [i / I, (j + 1) / J]], q = Q.map(e => at(...e)), uv = a[2]; if (a[3]) pen.pane(q, n, Q.map(([u, v]) => [0, 1].map(o => lerp(lerp(uv[0][o], uv[1][o], u), lerp(uv[3][o], uv[2][o], u), v))), s.col, a[3]); else pen.quad(q, n, s.col || [.2, .2, .2]); } }
  }
  if (open) inside(b, pen, on, hurt, tint || RAG[b.m]);
}

/** floors, columns and inner walls wherever something is missing beside, above or below */
export function inside(b, pen, on, hurt, tint) {
  const A = b.nx * b.nz, { dx, dy, dz } = b, wall = INNER[b.m], fl = FLOOR[b.m], rag = RAG[b.m], t = .28, seen = new Set();
  for (let c = 0; c < b.n; c++) {
    if (!b.in[c] || !on(c)) continue; const f = c / A | 0, a = c % A, i = a % b.nx, k = a / b.nx | 0, up = f < b.nf - 1 && b.in[c + A] && !on(c + A), dn = f > 0 && b.in[c - A] && !on(c - A); let show = up || dn; const S = [0, 0, 0, 0]; for (let s = 0; s < 4; s++) { if (outside(b, c, s)) { for (let h = 0; h < b.side[s]; h++) if (hurt(c * 8 + s * 2 + h) > 0) S[s] = 1; } else { const e = c + SIDE[s][0] + SIDE[s][1] * b.nx; if (!on(e)) S[s] = 2; } if (S[s]) show = true; }
    if (!show) continue; const q = where(b, c), y0 = q[1] - dy / 2, y1 = q[1] + dy / 2, r = rnd(c * 31 + b.id * 7 + 5), sl = (y, cc) => { if (!seen.has(cc)) { seen.add(cc); const I = [0, 1, 2, 3].map(s => outside(b, c, s) ? .12 : 0); pen.box(q[0] + (I[0] - I[1]) / 2, y, q[2] + (I[2] - I[3]) / 2, dx - I[0] - I[1], t, dz - I[2] - I[3], fl); } };      // the slab ends behind the skin of the wall
    sl(y0 + (f ? 0 : .02), c); if (f < b.nf - 1 || dn || S.some(v => v)) sl(y1 - t / 2, c + A);
    // columns at the corners of the bay
    const w = b.m === 0 ? .16 : b.m === 4 ? .2 : b.m === 1 ? .34 : .46, col = b.m === 3 ? [.24, .10, .07] : b.m === 0 ? [.36, .24, .14] : fl.map(v => v * .9); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const key = 'k' + (i + (u > 0)) + ',' + (k + (v > 0)) + ',' + f; if (seen.has(key)) continue; seen.add(key); pen.box(q[0] + u * (dx / 2 - w * .7), q[1], q[2] + v * (dz / 2 - w * .7), w, dy, w, col); }
    for (let s = 0; s < 4; s++) {
      const [ux, uz] = SIDE[s], L = ux ? dz : dx, px = q[0] + ux * dx / 2, pz = q[2] + uz * dz / 2, vx = ux ? 0 : 1, vz = ux ? 1 : 0;
      if (S[s] === 2) { // torn edge: rough blocks along the floor, bars sticking out
        const n = Math.max(2, Math.round(L / .75)); for (let j = 0; j < n; j++) { const o = (j + r()) / n * L - L / 2, g = .18 + r() * .5; if (r() < .8) pen.box(px + vx * o + ux * (r() * .3 - .05), y0 + .05 - r() * .16, pz + vz * o + uz * (r() * .3 - .05), .2 + g * (vx ? 1 : .8), .14 + r() * .26, .2 + g * (vz ? 1 : .8), rag.map(tint(.75 + r() * .5)), 0, r() * 3); if (b.m > 1 && r() < .55) { const y = y0 + (r() - .5) * .16, l = .4 + r() * 1.5, d = r() * .9; const p = [px + vx * o, y, pz + vz * o], m = [p[0] + ux * l * .6, y - d * .1, p[2] + uz * l * .6]; pen.beam(p, m, .035, .035, BAR); pen.beam(m, [m[0] + ux * l * .4 + vx * (r() - .5) * .5, m[1] - d * .5, m[2] + uz * l * .4 + vz * (r() - .5) * .5], .035, .035, BAR); } }
        // a tongue of floor hangs out into the hole, sagging on its bars, and the wall beside the hole ends in teeth
        if (r() < .75) { const e = 3 + (r() * 3 | 0), out = .5 + r() * Math.min(2.4, (ux ? b.dx : b.dz) * .45), sag = r() < .4 ? .5 + r() * 1.1 : r() * .25; let p0 = null; const o0 = (r() - .5) * L * .3, wd = L * (.35 + r() * .5); for (let i = 0; i <= e; i++) { const f2 = i / e, len = out * (.35 + .65 * Math.sin((f2 * .8 + .1) * 3.14)) * (.7 + r() * .5), o = o0 + (f2 - .5) * wd, a = [px + vx * o - ux * .1, y0 + .14, pz + vz * o - uz * .1], q2 = [px + vx * o + ux * len, y0 + .14 - sag * len / out, pz + vz * o + uz * len]; if (p0) { const N2 = [0, 1, 0]; pen.quad([p0[0], a, q2, p0[1]], N2, fl.map(v => v * .92)); const D2 = v => [v[0], v[1] - .24, v[2]]; pen.quad([D2(p0[0]), D2(p0[1]), D2(q2), D2(a)], [0, -1, 0], rag); pen.quad([p0[1], q2, D2(q2), D2(p0[1])], [ux, 0, uz], rag); if (b.m > 1) { const l = .3 + r() * .9; pen.beam([q2[0], q2[1] - .1, q2[2]], [q2[0] + ux * l * .7, q2[1] - .15 - r() * .5, q2[2] + uz * l * .7], .035, .035, BAR); } } p0 = [a, q2]; } }
        for (const e of [-1, 1]) { const s2 = ux ? (e < 0 ? 2 : 3) : (e < 0 ? 0 : 1); if (!outside(b, c, s2)) continue; const T = 5, ox = px + vx * e * (L / 2 - .1), oz = pz + vz * e * (L / 2 - .1); let q0 = null; for (let i = 0; i <= T; i++) { const y = y0 + dy * i / T, l = (r() < .3 ? .9 : .35) * r() * Math.min(2, (ux ? b.dx : b.dz) * .4), a = [ox, y, oz], w2 = [ox + ux * l, y, oz + uz * l]; if (q0) { pen.quad([q0[0], q0[1], w2, a], [vx * e, 0, vz * e], tint.map(tint(.85 + r() * .25))); } q0 = [a, w2]; } }
        if (b.m === 1 || b.m === 2) for (let j = 0; j < 4; j++) { const e = r() < .5 ? -1 : 1, h = r() * dy, g = .2 + r() * .5; pen.box(px + vx * e * (L / 2 - g / 2) + ux * .02, y0 + h, pz + vz * e * (L / 2 - g / 2) + uz * .02, vx ? g : .24, .2 + r() * .4, vz ? g : .24, tint.map(tint(.8 + r() * .4))); } }
      else if (S[s] === 1) for (let h = 0; h < b.side[s]; h++) { const st = hurt(c * 8 + s * 2 + h), l = L / b.side[s], o = b.side[s] > 1 ? (h - .5) * l : 0; if (st > 2) { const n = b.m === 1 ? 16 : 9; for (let j = 0; j < n; j++) { const e = r() * 4 | 0, g = .18 + r() * .42, u = e === 0 ? -1 : e === 1 ? 1 : r() * 2 - 1, v = e === 2 ? -1 : e === 3 ? 1 : r() * 2 - 1; pen.box(px + vx * (o + u * (l / 2 - g * .4)) - ux * .1, q[1] + v * (dy / 2 - g * .4), pz + vz * (o + u * (l / 2 - g * .4)) - uz * .1, vx ? g : .22, .14 + r() * .3, vz ? g : .22, tint.map(tint(.8 + r() * .4)), 0, b.m === 0 ? r() - .5 : 0); if (b.m > 1 && r() < .3) { const p = [px + vx * (o + u * l / 2), q[1] + v * dy / 2, pz + vz * (o + u * l / 2)]; pen.beam(p, [p[0] - vx * u * .7 + ux * .4 * r(), p[1] - v * .5, p[2] - vz * u * .7 + uz * .4 * r()], .04, .04, BAR); } } } else { const x = px - ux * .16 + vx * o, z = pz - uz * .16 + vz * o; void x; void z; } }
      else if (!outside(b, c, s)) { const e = c + ux + uz * b.nx; if (on(e) && r() < .8 && f > 0) pen.quad([[px - vx * L / 2, y0, pz - vz * L / 2], [px + vx * L / 2, y0, pz + vz * L / 2], [px + vx * L / 2, y1, pz + vz * L / 2], [px - vx * L / 2, y1, pz - vz * L / 2]], [-ux, 0, -uz], wall.map(v => v * (.9 + .2 * r()))); }
      else pen.quad([[px - vx * L / 2 - ux * .22, y0, pz - vz * L / 2 - uz * .22], [px + vx * L / 2 - ux * .22, y0, pz + vz * L / 2 - uz * .22], [px + vx * L / 2 - ux * .22, y1, pz + vz * L / 2 - uz * .22], [px - vx * L / 2 - ux * .22, y1, pz - vz * L / 2 - uz * .22]], [-ux, 0, -uz], wall);
    }
    // what people left behind: desks, shelves, a sofa
    for (let j = 0; j < 3; j++) if (r() < .62) { const x = q[0] + (r() - .5) * (dx - 1.8), z = q[2] + (r() - .5) * (dz - 1.8), g = r(), y = y0 + t / 2; if (g < .4) { pen.box(x, y + .72, z, 1.4, .06, .7, [.32, .20, .11]); pen.box(x - .6, y + .36, z, .06, .7, .6, [.2, .2, .2]); pen.box(x + .6, y + .36, z, .06, .7, .6, [.2, .2, .2]); if (g < .22) pen.box(x, y + .98, z, .5, .34, .05, [.03, .03, .035]); } else if (g < .7) pen.box(x, y + .95, z, .9, 1.9, .4, [.40, .30, .20]); else { const c2 = [[.25, .08, .07], [.09, .16, .24], [.30, .28, .24]][r() * 3 | 0]; pen.box(x, y + .3, z, 1.8, .44, .8, c2); pen.box(x, y + .62, z - .34, 1.8, .5, .16, c2); } }
  }
}
export { rnd };
void clamp;
