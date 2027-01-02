// What happens to buildings: materials, hits, loads, warnings, collapses and what they fall on. No drawing here. The server runs this for everybody
// online; alone, the game runs it itself. Either way the picture only follows what this says, so all players see the same thing.
import { TAB } from './citytab.js';
import { sizeOf, workTime, ARRIVE } from './site.js';
/** the one material table. kJ to break: glass, a piece of wall as wide as a car, a bay with its column; t: weight of a cubic metre of building; sf: how much more than its load a bay carries */
export const MATERIAL = [
  { name: 'wood', glass: 2, wall: 28, bay: 130, t: .09, sf: 1.75 }, { name: 'brick', glass: 3, wall: 150, bay: 520, t: .24, sf: 1.6 }, { name: 'concrete', glass: 3, wall: 340, bay: 1500, t: .32, sf: 1.7 },
  { name: 'steel', glass: 3, wall: 70, bay: 2500, t: .20, sf: 1.85 }, { name: 'metal', glass: 3, wall: 55, bay: 240, t: .06, sf: 2.0 }];
/** what hits: reach of the damage in metres, and of broken glass */
export const HIT = { shot: [.25, .6], car: [1.3, 3], truck: [1.6, 5], bus: [2.1, 8], tank: [2.0, 6], cannon: [2.6, 11], rocket: [2.4, 10], seeker: [3.4, 13], bomb: [8, 34], plane: [4.5, 16], jet: [11, 60], debris: [5.5, 16], fuel: [9, 45], nade: [2.0, 7] };
export const SIDE = [[-1, 0], [1, 0], [0, -1], [0, 1]], TICK = .1;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, len = (x, z) => Math.sqrt(x * x + z * z);

/** a building's grid, worked out once from its line in the table */
const KNOWN = new Map();
/** every building's outline, cheap to walk through: f(id, [x0, z0, x1, z1, y0, y1]) */
export const eachPlot = f => TAB.forEach((r, i) => f(i, r));
export function frame(id) {
  let b = KNOWN.get(id); if (b) return b; const r = TAB[id]; if (!r) return null; const [x0, z0, x1, z1, y0, y1, m, nx, nz, nf, parts, fuel] = r; b = { id, x0, z0, x1, z1, y0, y1, m, M: MATERIAL[m], nx, nz, nf, fuel, dx: (x1 - x0) / nx, dz: (z1 - z0) / nz, dy: (y1 - y0) / nf, n: nx * nz * nf, x: (x0 + x1) / 2, z: (z0 + z1) / 2, h: y1 - y0 };
  const S = b.in = new Uint8Array(b.n); let n = 0; for (let f = 0; f < nf; f++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * b.dx, z = z0 + (k + .5) * b.dz, y = y0 + (f + .5) * b.dy; if (!parts || parts.some(p => x > p[0] - .3 && x < p[2] + .3 && z > p[1] - .3 && z < p[3] + .3 && y > p[4] - .3 && y < p[5] + .3)) { S[(f * nz + k) * nx + i] = 1; n++; } }
  if (!n) S.fill(1); b.cells = n || b.n; b.w = b.dx * b.dy * b.dz * b.M.t;      // tonnes in one bay
  // the load each bay carries while the building is whole decides how strong it was built
  b.load0 = new Float32Array(b.n); spread(b, S, null, b.load0); b.side = [b.dz > 4 ? 2 : 1, b.dz > 4 ? 2 : 1, b.dx > 4 ? 2 : 1, b.dx > 4 ? 2 : 1]; KNOWN.set(id, b); return b;
}
/** weight comes down floor by floor: straight down where there is something below, sideways to the nearest standing bays where there is not */
function spread(b, on, hang, L) {
  const { nx, nz, nf, w } = b, A = nx * nz; L.fill(0); for (let f = nf - 1; f >= 0; f--) for (let a = 0; a < A; a++) { const c = f * A + a; if (!on[c]) continue; const t = L[c] += w; if (!f) continue; const u = c - A; if (on[u]) { L[u] += t; continue; } if (hang === null && !b.in[u]) { continue; }
    const i = a % nx, k = a / nx | 0; let W = 0; const T = []; for (let dk = -2; dk <= 2; dk++) for (let di = -2; di <= 2; di++) { const ii = i + di, kk = k + dk; if ((!di && !dk) || ii < 0 || kk < 0 || ii >= nx || kk >= nz) continue; const s = Math.abs(di) + Math.abs(dk); if (s > 2) continue; const e = f * A + kk * nx + ii; if (!on[e] || !on[e - A]) continue; if (s === 2) { const m1 = f * A + k * nx + ii, m2 = f * A + kk * nx + i, m3 = f * A + (k + (dk >> 1)) * nx + i + (di >> 1); if (!(di && dk ? on[m1] || on[m2] : on[m3])) continue; } const g = 1 / (s * s); W += g; T.push(e - A, g); }
    if (!W) { if (hang) hang.push(c); continue; } for (let q = 0; q < T.length; q += 2) L[T[q]] += t * T[q + 1] / W; }
}
export const cellAt = (b, x, y, z) => { const i = clamp(Math.floor((x - b.x0) / b.dx), 0, b.nx - 1), k = clamp(Math.floor((z - b.z0) / b.dz), 0, b.nz - 1), f = clamp(Math.floor((y - b.y0) / b.dy), 0, b.nf - 1); return (f * b.nz + k) * b.nx + i; };
export const where = (b, c) => { const A = b.nx * b.nz, f = c / A | 0, a = c % A; return [b.x0 + (a % b.nx + .5) * b.dx, b.y0 + (f + .5) * b.dy, b.z0 + ((a / b.nx | 0) + .5) * b.dz]; };
/** wall pieces: bay, side and half. Only where the bay looks outside */
export const outside = (b, c, s) => { const A = b.nx * b.nz, a = c % A, i = a % b.nx + SIDE[s][0], k = (a / b.nx | 0) + SIDE[s][1]; return i < 0 || k < 0 || i >= b.nx || k >= b.nz || !b.in[c - a + k * b.nx + i]; };
export const wallAt = (b, p) => { const c = p >> 3, s = p >> 1 & 3, h = p & 1, q = where(b, c), n = b.side[s], o = n > 1 ? (h ? .25 : -.25) : 0; return s < 2 ? [q[0] + SIDE[s][0] * b.dx / 2, q[1], q[2] + o * b.dz] : [q[0] + o * b.dx, q[1], q[2] + SIDE[s][1] * b.dz / 2]; };

const GRID = 60, near = new Map(); for (let id = 0; id < TAB.length; id++) { const r = TAB[id]; for (let i = Math.floor(r[0] / GRID); i <= Math.floor(r[2] / GRID); i++) for (let j = Math.floor(r[1] / GRID); j <= Math.floor(r[3] / GRID); j++) { const k = i * 10007 + j; let l = near.get(k); if (!l) near.set(k, l = []); l.push(id); } }
/** buildings whose walls are within r of a point */
export function around(x, z, r) { const out = new Set(); for (let i = Math.floor((x - r) / GRID); i <= Math.floor((x + r) / GRID); i++) for (let j = Math.floor((z - r) / GRID); j <= Math.floor((z + r) / GRID); j++) for (const id of near.get(i * 10007 + j) || []) { const t = TAB[id], dx = Math.max(t[0] - x, 0, x - t[2]), dz = Math.max(t[1] - z, 0, z - t[3]); if (dx * dx + dz * dz <= r * r) out.add(id); } return [...out]; }

export class Ruins {
  /** tell(m): one thing that happened. { t: 'cut', b, c: [bays gone], p: [wall piece, state, ...] } { t: 'warn', b } { t: 'fall', b, ... } { t: 'crash', ... } { t: 'fuel', ... } */
  constructor(tell) { this.tell = tell; this.S = new Map(); this.falls = []; this.piles = []; this.flat = []; this.n = 0; this.t = 0; this.idle = 1; }
  state(id) { let s = this.S.get(id); if (s) return s; const b = frame(id); if (!b) return null; s = { b, on: b.in.slice(), hp: new Float32Array(b.n).fill(1), wall: new Map(), busy: 0, warn: 0, depth: 0, L: new Float32Array(b.n), left: b.cells }; this.S.set(id, s); return s; }

  /** energy in kJ let loose at a point. d: the way it was going */
  hit(x, y, z, kind, E, d = [0, 0, 0], depth = 0, only = null) {
    const [R, G] = HIT[kind]; let any = false; for (const id of only !== null ? [only] : around(x, z, Math.max(R, G * .7) + .6)) {
      const b = frame(id); if (y > b.y1 + R || y < b.y0 - R - 1) continue; const s = this.state(id); if (!s.left) continue; s.at = this.t; const M = b.M, cut = [], pan = []; let e = E; if (depth) s.depth = Math.max(s.depth, depth);
      // the walls take it first: near ones break, farther ones lose their glass
      const P = []; { const c0 = cellAt(b, x - G, y - G, z - G), c1 = cellAt(b, x + G, y + G, z + G), A = b.nx * b.nz, i0 = c0 % b.nx, i1 = c1 % b.nx, k0 = (c0 % A) / b.nx | 0, k1 = (c1 % A) / b.nx | 0, f0 = c0 / A | 0, f1 = c1 / A | 0; for (let f = f0; f <= f1; f++) for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { if (i > i0 + 1 && i < i1 - 1 && k > k0 + 1 && k < k1 - 1 && i > 0 && k > 0 && i < b.nx - 1 && k < b.nz - 1) continue; const c = (f * b.nz + k) * b.nx + i; if (!s.on[c]) continue; for (let q = 0; q < 4; q++) { if (!outside(b, c, q)) continue; for (let h = 0; h < b.side[q]; h++) { const p = c * 8 + q * 2 + h, w = wallAt(b, p), lx = q < 2 ? 0 : b.dx / b.side[q] / 2, lz = q < 2 ? b.dz / b.side[q] / 2 : 0, dx = Math.max(0, Math.abs(x - w[0]) - lx), dy = Math.max(0, Math.abs(y - w[1]) - b.dy / 2), dz = Math.max(0, Math.abs(z - w[2]) - lz), D = Math.sqrt(dx * dx + dy * dy + dz * dz); if (D < G) P.push([D, p]); } } } }
      P.sort((a, q) => a[0] - q[0] || a[1] - q[1]); let first = true; for (const [D, p] of P) {
        let w = s.wall.get(p); if (w && w.s > 2) continue; w ||= { hp: 1, s: 0 }; const was = w.s; if (D < R || first && D < R + .8) { const k = first ? 1 : 1 - .55 * D / (R + .01), use = Math.min(e * (kind === 'shot' || first ? 1 : .8), M.wall * w.hp / k); w.hp -= use * k / M.wall; if (kind !== 'shot') e -= use; if (w.hp <= .08) w.s = 3; else if (w.hp < .62) w.s = Math.max(w.s, 2); } if (w.s < 1 && E * .5 > M.glass && (D < R + .4 || D < G * (.35 + .65 * ((p * 7919 >>> 0) % 97 / 97)))) w.s = 1; first = false; if (w.hp < 1 || w.s) s.wall.set(p, w); if (w.s !== was) pan.push(p, w.s); }
      // what is left goes into the bays behind, nearest first
      if (kind !== 'shot' && e > M.bay * .02) { const Q = [], c0 = cellAt(b, x - R - b.dx, y - R, z - R - b.dz), c1 = cellAt(b, x + R + b.dx, y + R, z + R + b.dz), A = b.nx * b.nz; for (let f = c0 / A | 0; f <= (c1 / A | 0); f++) for (let k = (c0 % A) / b.nx | 0; k <= ((c1 % A) / b.nx | 0); k++) for (let i = c0 % b.nx; i <= c1 % b.nx; i++) { const c = (f * b.nz + k) * b.nx + i; if (!s.on[c]) continue; const w = where(b, c), dx = Math.max(0, Math.abs(x + d[0] * 1.5 - w[0]) - b.dx / 2), dy = Math.max(0, Math.abs(y - w[1]) - b.dy / 2), dz = Math.max(0, Math.abs(z + d[2] * 1.5 - w[2]) - b.dz / 2), D = Math.sqrt(dx * dx + dy * dy + dz * dz); if (D < R + .5) Q.push([D + Math.sqrt((x - w[0]) ** 2 + (y - w[1]) ** 2 + (z - w[2]) ** 2) * .01, c]); } Q.sort((a, q) => a[0] - q[0] || a[1] - q[1]);
        for (const [, c] of Q) { if (e < M.bay * .01) break; const use = Math.min(e * (Q.length > 1 ? .62 : 1), M.bay * s.hp[c]); s.hp[c] -= use / M.bay; e -= use; if (s.hp[c] < .04) { this.kill(s, c); cut.push(c); } } }
      if (cut.length || pan.length) { any = true; this.tell({ t: 'cut', b: id, c: cut, p: pan, k: kind, x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1) }); } if (cut.length || kind !== 'shot') s.busy = Math.max(s.busy, 1); if (cut.length > 1 && b.h > 7 && !s.slow && (s.aft || 0) < 3) { s.slow = 1; s.aft = (s.aft || 0) + 1; this.later(7 + Math.random() * 16, () => this.after(id, s)); } if (b.fuel && kind !== 'shot' && E > 250 && !s.blown && y < 7) { s.blown = 1; this.later(.5, () => { this.tell({ t: 'fuel', x: b.x, y: 2, z: b.z }); this.hit(b.x, 2, b.z, 'fuel', 26000, [0, 0, 0], depth + 1); }); }
    } if (any) this.idle = 0; return any;
  }
  /** some time later: cracks have run on along the walls, and a bay at the edge of the hole lets go */
  after(id, s) {
    s.slow = 0; if (!s.left || this.S.get(id) !== s) return; const b = s.b, A = b.nx * b.nz, edge = [], P = []; for (let c = 0; c < b.n; c++) { if (!s.on[c]) continue; const i = c % b.nx, k = (c % A) / b.nx | 0, gone = [i > 0 ? c - 1 : -1, i < b.nx - 1 ? c + 1 : -1, k > 0 ? c - b.nx : -1, k < b.nz - 1 ? c + b.nx : -1, c - A].filter(q => q >= 0 && b.in[q] && !s.on[q]).length; if (!gone) continue; edge.push([gone + (1 - s.hp[c]) * 2 + (c * 7919 >>> 0) % 97 / 97, c]); for (let q = 0; q < 4 && P.length < 60; q++) if (outside(b, c, q)) for (let h = 0; h < b.side[q]; h++) { const p = c * 8 + q * 2 + h, w = s.wall.get(p) || { hp: 1, s: 0 }; if (w.s < 2) { w.s = 2; w.hp = Math.min(w.hp, .5); s.wall.set(p, w); P.push(p, 2); } } }
    if (!edge.length) return; edge.sort((a, q) => q[0] - a[0] || a[1] - q[1]); const L = edge.slice(0, Math.min(4, 1 + edge.length / 8 | 0)).map(e => e[1]); if (P.length) { const w = where(b, L[0]); this.tell({ t: 'cut', b: id, c: [], p: P, k: 'creak', x: +w[0].toFixed(1), y: +w[1].toFixed(1), z: +w[2].toFixed(1) }); }
    this.later(1.2, () => { if (this.S.get(id) !== s) return; const D = L.filter(c => s.on[c]); if (!D.length) return; for (const c of D) this.kill(s, c); this.tell({ t: 'drop', b: id, c: D, f: 1 }); s.busy = 1; if ((s.aft || 0) < 3 && Math.random() < .5) { s.slow = 1; s.aft++; this.later(10 + Math.random() * 25, () => this.after(id, s)); } });
  }
  kill(s, c) { s.on[c] = 0; s.hp[c] = 0; s.left--; for (let q = 0; q < 8; q++) s.wall.delete(c * 8 + q); }
  later(dt, fn) { (this.Q ||= []).push([this.t + dt, fn]); this.idle = 0; }

  /** called ten times a second. Only buildings that were just hurt cost anything */
  step() {
    this.t += TICK; if (this.Q?.length) { const due = this.Q.filter(q => q[0] <= this.t); if (due.length) { this.Q = this.Q.filter(q => q[0] > this.t); for (const q of due) q[1](); } } if (this.idle) return; let any = !!this.Q?.length;
    for (const [id, s] of this.S) { if (!s.busy) continue; any = true; if (s.wait > this.t) continue; s.wait = this.t + .3; this.settle(id, s); } if (!any) this.idle = 1;
  }
  settle(id, s) {
    const b = s.b, A = b.nx * b.nz, M = b.M, hang = []; if (!s.left) { s.busy = 0; return; } spread(b, s.on, hang, s.L); let worst = 0, over = []; for (let c = 0; c < b.n; c++) { if (!s.on[c]) continue; const cap = (b.load0[c] * M.sf + b.w * 1.2) * Math.max(.05, s.hp[c]), q = s.L[c] / cap; if (q > worst) worst = q; if (q > 1) over.push([q, c]); }
    // floor by floor: is there still enough holding up what is above, and is it under the middle of the weight?
    let fail = null, W = 0, mx = 0, mz = 0; const need = []; for (let f = b.nf - 1; f >= 0; f--) { let cap = 0, sx = 0, sz = 0, n = 0, full = 0; for (let a = 0; a < A; a++) { const c = f * A + a; if (b.in[c]) full++; if (!s.on[c]) continue; const x = a % b.nx + .5, z = (a / b.nx | 0) + .5; W += b.w; mx += x * b.w; mz += z * b.w; const k = (b.load0[c] * M.sf + b.w * 1.2) * s.hp[c]; cap += k; sx += x * k; sz += z * k; n++; } if (W && full) need[f] = { f, W, mx: mx / W, mz: mz / W, cap, sx: cap ? sx / cap : 0, sz: cap ? sz / cap : 0, n, full }; }
    for (let f = 0; f < b.nf; f++) { const q = need[f]; if (!q || q.n === q.full && q.cap > q.W * 1.3) continue; const ox = (q.mx - q.sx) * b.dx, oz = (q.mz - q.sz) * b.dz, off = len(ox, oz), lim = .30 * Math.min(b.nx * b.dx, b.nz * b.dz), up = q.W > b.w * 1.5, edge = q.cap ? q.W / q.cap * (1 + 6 * Math.abs(ox) / (b.nx * b.dx) + 6 * Math.abs(oz) / (b.nz * b.dz)) : 9; if (up && (q.cap < q.W * 1.02 || q.n < q.full && b.h > 14 && edge > 1 || q.n < q.full * .72 && off > lim || q.n < q.full * .34)) { fail = { ...q, ox, oz, off }; break; } }
    if (fail) { if (!s.warn) { s.warn = this.t; s.dread = clamp(1.2 + b.h * .022, 1.4, 4.5); this.tell({ t: 'warn', b: id, f: fail.f, s: +s.dread.toFixed(1) }); } if (this.t - s.warn < s.dread) return; s.warn = 0; return this.collapse(id, s, fail); }
    // no floor has failed as a whole: overloaded bays go one group at a time, and whatever hangs on nothing drops
    const drop = new Set(hang); if (over.length) { if (!s.warn && b.h > 9) { s.warn = this.t; this.tell({ t: 'warn', b: id, f: over[0][1] / A | 0, s: 1 }); } if (this.t - s.warn > .9 || b.h <= 9) { over.sort((a, q) => q[0] - a[0] || a[1] - q[1]); for (const [, c] of over.slice(0, Math.max(1, Math.ceil(over.length * .4)))) drop.add(c); } } else s.warn = 0;
    if (drop.size) { const L = [...drop]; for (const c of L) if (s.on[c]) this.kill(s, c); this.tell({ t: 'drop', b: id, c: L, f: 1 }); const w = where(b, L[0]); this.pile(b, w[0], w[2], Math.min(8, 1.5 + L.length * .5), Math.min(8, 1.5 + L.length * .5), Math.min(1.6, .25 + L.length * .06)); s.busy = 1; } else if (!over.length) s.busy = 0;
  }

  /** the section above floor q.f comes down. How depends on where the support went */
  collapse(id, s, q) {
    const b = s.b, A = b.nx * b.nz, H = b.y1 - (b.y0 + q.f * b.dy), yb = b.y0 + q.f * b.dy; let top = q.f; for (let c = b.n - 1; c >= 0; c--) if (s.on[c]) { top = c / A | 0; break; } const h = (top + 1 - q.f) * b.dy, wide = Math.min(b.nx * b.dx, b.nz * b.dz), lean = q.off / wide, high = q.f / b.nf; let kind = h < 5 || h < wide * .45 ? 'pancake' : lean > .07 && h > wide * .5 ? high > .5 ? 'top' : 'tip' : 'pancake'; let dx = 1, dz = 0; if (q.off > .01) { dx = q.ox / q.off; dz = q.oz / q.off; } void H;
    let n = 0; const base = q.f * A; for (let c = base; c < b.n; c++) if (s.on[c]) n++; const tons = n * b.w; if (Math.min(Math.abs(dx), Math.abs(dz)) < .5) { dx = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0; dz = dx ? 0 : Math.sign(dz) || 1; }      // it goes over one of its sides, or over a corner
    const half = Math.abs(dx) * (b.x1 - b.x0) / 2 + Math.abs(dz) * (b.z1 - b.z0) / 2, across = Math.abs(dz) * (b.x1 - b.x0) + Math.abs(dx) * (b.z1 - b.z0), hx = b.x + dx * half, hz = b.z + dz * half; let met = [], stop = null, end = 1.5708;
    if (kind !== 'pancake') { // it leans over like a felled tree. Find the first building it meets on the way
      for (const o of around(b.x + dx * h * .55, b.z + dz * h * .55, h * .62 + across)) { if (o === id) continue; const t = frame(o), S = this.S.get(o); if (S && !S.left) continue; let t1 = 1e9, t0 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, z] of [[t.x0, t.z0], [t.x1, t.z0], [t.x0, t.z1], [t.x1, t.z1]]) { const u = (x - hx) * dx + (z - hz) * dz, v = -(x - hx) * dz + (z - hz) * dx; t1 = Math.min(t1, u); t0 = Math.max(t0, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const lap = Math.min(across / 2, v1) - Math.max(-across / 2, v0); if (t0 < 1 || t1 < -4 || t1 > h || lap < Math.min(2, across * .3)) continue; const near = Math.max(.5, t1); let ty = 0; if (S) { for (let c = t.n - 1; c >= 0; c--) if (S.on[c]) { ty = t.y0 + ((c / (t.nx * t.nz) | 0) + 1) * t.dy; break; } } else ty = t.y1; const rise = ty - yb; const ang = rise > 0 ? Math.atan2(near, rise) : 1.5708 + Math.atan2(-rise, near); if (rise > 0 && len(near, rise) > h + 1) continue; met.push({ o, t, near, far: t0, ang, lap, ty, v: (Math.max(v0, -across / 2) + Math.min(v1, across / 2)) / 2, big: t.cells * t.w }); }
      met.sort((a, q) => a.ang - q.ang || a.o - q.o); stop = met.find(e => e.big > tons * .22 && e.ang < 1.45) || null; end = stop ? stop.ang : 1.5708 + (yb > 3 ? Math.min(.5, Math.atan2(yb, h)) : 0); if (end < .16) kind = 'pancake'; }      // no room to fall over: it goes straight down
    const no = ++this.n, T = kind === 'pancake' ? Math.sqrt(2 * h / 6.4) + .4 : timeTo(h, end); this.tell({ t: 'fall', b: id, n: no, k: kind, f: q.f, d: [+dx.toFixed(3), +dz.toFixed(3)], h: +h.toFixed(1), T: +T.toFixed(2), a: +end.toFixed(3) }); for (let c = base; c < b.n; c++) if (s.on[c]) this.kill(s, c); s.busy = 1; s.at = this.t; s.depth++; const D = s.depth;
    if (kind === 'pancake') { // floors drop onto each other; neighbours are hit by what is thrown out sideways
      this.later(T, () => { s.at = this.t; this.under(no, kind, id, [b.x, b.z, (b.x1 - b.x0) / 2 + 3, (b.z1 - b.z0) / 2 + 3, 0]); this.pile(b, b.x, b.z, (b.x1 - b.x0) / 2 + 2.5, (b.z1 - b.z0) / 2 + 2.5, clamp(h * .10, .5, 7)); if (D < 7) for (const o of around(b.x, b.z, len(b.x1 - b.x0, b.z1 - b.z0) / 2 + 5)) if (o !== id) { const t = frame(o), px = clamp(b.x, t.x0, t.x1), pz = clamp(b.z, t.z0, t.z1); this.hit(px, clamp(h * .16, 1.5, t.y1 - 1), pz, 'debris', clamp(tons * .12, 60, 5200), [0, 0, 0], D, o); } if (q.f > 0) this.crushBelow(id, s, q.f, tons); }); return; }
    const Tc = T; let left = clamp(tons * 1.1 * h * (1 - Math.cos(end)) * .5, 80, 600000); for (const e of met) { if (stop && e.ang > stop.ang + .5) { left *= .45; if (left < 200) break; } const E = Math.min(left * (e === stop ? .8 : .45), e.t.cells * e.t.M.bay * .5); left -= E * .6; const at = timeTo(h, Math.min(e.ang, end)) + (e.ang > end ? .7 : 0), y = clamp(e.ty - 1.5, 1, e.ty), px = hx + dx * (e.near + .5) - dz * e.v, pz = hz + dz * (e.near + .5) + dx * e.v; if (D < 7) this.later(at, () => { const n = Math.max(1, Math.min(4, Math.round(e.lap / 7))); for (let i = 0; i < n; i++) { const v = n > 1 ? (i / (n - 1) - .5) * e.lap * .8 : 0; const k = e.ty > 12 ? 3 : 1; for (let j = 0; j < k; j++) this.hit(px - dz * v, y * [1, .6, .25][j], pz + dx * v, 'debris', E / n / k, [dx, -.3, dz], D, e.o); } }); }      // it scrapes down the whole face
    this.later(Tc, () => { s.at = this.t; const far = stop ? stop.near : h * .92; this.under(no, kind, id, [hx + dx * far / 2, hz + dz * far / 2, Math.max(2, far / 2), across / 2, Math.atan2(-dz, dx)]); const n = Math.max(1, Math.round(far / 14)), y = clamp(h * .045 + across * .03, .5, 6); for (let i = 0; i < n; i++) { const u = (i + .5) / n * far; this.pile(b, hx + dx * u, hz + dz * u, Math.abs(dx) * far / n * .55 + Math.abs(dz) * across * .5, Math.abs(dz) * far / n * .55 + Math.abs(dx) * across * .5, y * (.75 + .5 * ((i * 37 + no * 11) % 10 / 10))); } this.pile(b, b.x, b.z, (b.x1 - b.x0) / 2, (b.z1 - b.z0) / 2, q.f ? 0 : clamp(h * .02, .5, 2)); });
  }
  /** a falling top hammers on the floors that still stand */
  crushBelow(id, s, f, tons) { if (!s.left) return; const b = s.b, A = b.nx * b.nz, L = []; const deep = Math.max(1, Math.min(f, Math.round(tons / Math.max(1, b.w * A) * .5))); for (let g = f - 1; g >= f - deep; g--) for (let a = 0; a < A; a++) { const c = g * A + a; if (s.on[c]) { this.kill(s, c); L.push(c); } } if (L.length) this.tell({ t: 'drop', b: id, c: L }); s.busy = 1; }
  /** the ground that is hit: whatever stands there is flattened, now and for those who join later */
  under(n, k, b, s) { s = s.map(v => +v.toFixed(2)); this.flat.push([...s, b]); if (this.flat.length > 200) this.flat.shift(); this.tell({ t: 'crash', n, k, b, s }); }
  /** rubble that stays: middle, half length and width, height */
  pile(b, x, z, a, c, h) { if (h < .15) return; const p = [+x.toFixed(1), +z.toFixed(1), +a.toFixed(1), +c.toFixed(1), +h.toFixed(2), b.m, ++this.n, b.id]; this.piles.push(p); if (this.piles.length > 260) this.piles.shift(); this.tell({ t: 'pile', p }); }

  /** everything a newcomer needs: which bays stand, which walls are hurt, where the rubble lies */
  save() { const B = []; for (const [id, s] of this.S) { if (s.left === s.b.cells && !s.wall.size) continue; const bits = new Uint8Array(Math.ceil(s.b.n / 8)); for (let c = 0; c < s.b.n; c++) if (s.on[c]) bits[c >> 3] |= 1 << (c & 7); const w = []; for (const [p, v] of s.wall) if (v.s) w.push(p, v.s); B.push([id, s.left === s.b.cells ? 0 : s.left ? b64(bits) : '-', w]); } const J = []; for (const [id, s] of this.S) if (s.job) J.push([id, s.job.T, s.job.k, +(this.t - s.job.at).toFixed(1)]); return { B, P: this.piles, F: this.flat, J }; }
  /** buildings nobody has touched for so many seconds are whole again. busy(b): somebody is in the way */
  mend(age, busy) { const L = []; for (const [id, s] of this.S) if (!s.busy && this.t - (s.at || 0) > age && !busy?.(s.b)) L.push(id); if (L.length) this.whole(L); }
  /** the other way: a crew comes, clears the rubble and builds floor by floor. Called about once a second. inside(b): somebody stands where the walls go */
  crews(age, inside) {
    let busy = 0; for (const s of this.S.values()) if (s.job) busy++; for (const [id, s] of this.S) {
      const b = s.b, J = s.job; if (!J) { if (busy >= 5 || s.busy || !s.due && this.t - (s.at || 0) < age || s.left === b.cells && !s.wall.size || this.crowded(b)) continue; const lost = b.cells - s.left; if (!lost) { this.whole([id]); continue; } this.hire(id, s); busy++; continue; }
      if (s.at > J.at) { s.job = null; this.tell({ t: 'quit', b: id }); continue; }      // hit again: everybody runs, and the wait starts over
      const u = this.t - J.at - ARRIVE; if (u < 0) continue; const k = Math.min(1, u / J.T), mine = this.piles.filter(p => p[7] === id); if (J.piles === undefined) J.piles = mine.length; const keep = Math.ceil(J.piles * (1 - Math.min(1, k / .3))); if (mine.length > keep) { const n = mine.slice(keep).map(p => p[6]); this.piles = this.piles.filter(p => !n.includes(p[6])); this.tell({ t: 'clear', b: id, n }); }
      if (k > .3 && J.i < J.order.length) { if (inside?.(b)) { J.at += 1; s.at = Math.min(s.at, J.at); continue; } const want = Math.ceil(J.order.length * Math.min(1, (k - .3) / .66) * 24 / 24), step = Math.max(1, Math.ceil(J.order.length / 26)); if (want - J.i < step && want < J.order.length) continue; const c = J.order.slice(J.i, want).filter(q => !s.on[q]); J.i = want; for (const q of c) { s.on[q] = 1; s.hp[q] = 1; s.left++; } if (c.length) this.tell({ t: 'raise', b: id, c }); }
      if (k >= 1 && J.i >= J.order.length) { this.flat = this.flat.filter(p => p[5] !== id); this.whole([id]); }
    }
  }
  hire(id, s) { s.due = 0; const order = []; for (let c = 0; c < s.b.n; c++) if (s.b.in[c] && !s.on[c]) order.push(c); const lost = order.length; s.job = { at: this.t, T: workTime(s.b, lost), k: sizeOf(s.b, lost), order, i: 0 }; this.tell({ t: 'site', b: id, T: s.job.T, k: s.job.k, a: 0 }); }
  /** send somebody to every broken building right now */
  callout() { let n = 0; for (const [id, s] of [...this.S]) if (!s.job && s.left < s.b.cells) { s.due = 1; n++; } this.crews(1e9); return n; }
  /** one crew at a time in front of neighbouring buildings: their trucks need the curb */
  crowded(b) { for (const s of this.S.values()) if (s.job && Math.max(s.b.x0 - b.x1, b.x0 - s.b.x1, 0) + Math.max(s.b.z0 - b.z1, b.z0 - s.b.z1, 0) < 55) return true; return false; }
  whole(L) { for (const id of L) this.S.delete(id); this.piles = this.piles.filter(p => !L.includes(p[7])); this.flat = this.flat.filter(p => !L.includes(p[5])); this.tell({ t: 'mend', b: L }); }
  clear() { this.S.clear(); this.falls = []; this.piles = []; this.flat = []; this.Q = []; this.idle = 1; }
}
/** a tall thing falling over from a slight lean: seconds until it has turned by a */
export function timeTo(h, a) { let q = .035, w = 0, t = 0; const k = 1.5 * 9.81 / Math.max(3, h) * 1.7; while (q < a && t < 20) { w += k * Math.sin(q) * .02; q += w * .02; t += .02; } return t; }
export const fallTime = h => timeTo(h, 1.5708);
export function angleAt(h, T) { let q = .035, w = 0; const k = 1.5 * 9.81 / Math.max(3, h) * 1.7; for (let t = 0; t < T; t += .02) { w += k * Math.sin(q) * .02; q += w * .02; } return q; }
const b64 = u => { let s = ''; for (const v of u) s += String.fromCharCode(v); return btoa(s); };
export const bitsOf = (text, n) => { const on = new Uint8Array(n); if (text === '-') return on; const s = atob(text); for (let c = 0; c < n; c++) on[c] = s.charCodeAt(c >> 3) >> (c & 7) & 1; return on; };
