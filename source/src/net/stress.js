// A building under load. Every bay is a real part of the structure: its columns carry what stands on it, its beams hold on to the bays beside it, its floor
// can be sat on. Loads are worked out again ten times a second while anything gives. What carries too much cracks, then bends, then is crushed between what is
// above and what is below; its neighbours take over its load and may follow. Bays that lose their footing drop and hit the floor underneath. When the weight is no
// longer over the supports the whole frame leans, its low side is crushed, and it stops, goes on, or meets the next building. There is no list of ways to
// collapse: pancake, partial, lean, roof, facade and the rest are what comes out. No drawing, no dice that differ: the server and a player alone run the same.
import { HIT, MATERIAL, SIDE, frame, around, cellAt, outside, wallAt } from './ruin.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, G = 9.81, abs = Math.abs, sqrt = Math.sqrt;
/** per material: how fast an overloaded column gives way, how often a crushed storey stays as a flat slab, how far beams can hand on a load, what a beam holds (in bays), how hard it is to shake */
const RATE = [1.5, 1.9, 1.15, .8, 1.5], STACK = [.15, .10, .55, .45, .12], REACH = [2, 1, 2, 3, 2], HOLD = [2.8, 1.2, 2.3, 4.5, 3]; export const SQ = .17;
const dice = (c, k) => { let h = (c * 374761393 + k * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** numbers a building needs once it has been hurt */
export function ready(s) {
  if (s.dr) return s; const b = s.b, n = b.n, A = b.nx * b.nz; s.dr = new Float32Array(n); s.vy = new Float32Array(n); s.ht = new Float32Array(n).fill(1); s.ex = new Float32Array(n); s.md = new Uint8Array(n); s.lv = new Uint8Array(n); s.sup = new Int32Array(n).fill(-2); s.lk = new Uint8Array(n); s.hold = new Uint8Array(n); s.heap = new Map(); s.le = null; s.push = [0, 0]; s.calm = 0;
  // how far off its middle each floor carried its load when it was built
  s.e0 = new Float32Array(b.nf * 2); let W = 0, X = 0, Z = 0; for (let f = b.nf - 1; f >= 0; f--) { let n0 = 0, sx = 0, sz = 0; for (let a = 0; a < A; a++) if (b.in[f * A + a]) { const x = (a % b.nx + .5) * b.dx, z = ((a / b.nx | 0) + .5) * b.dz; W++; X += x; Z += z; n0++; sx += x; sz += z; } if (n0) { s.e0[f * 2] = X / W - sx / n0; s.e0[f * 2 + 1] = Z / W - sz / n0; } } return s;
}
/** where the middle of a bay is now, in the world */
export function spot(s, c, out = [0, 0, 0]) {
  const b = s.b, A = b.nx * b.nz, f = c / A | 0, a = c % A; let x = b.x0 + (a % b.nx + .5) * b.dx, z = b.z0 + ((a / b.nx | 0) + .5) * b.dz, y = b.y0 + f * b.dy - (s.dr ? s.dr[c] : 0) + (s.ht ? s.ht[c] : 1) * b.dy / 2; const e = s.le;
  if (e && e.a && f >= e.f) { const u = (x - e.x) * e.dx + (z - e.z) * e.dz, h = y - e.y, C = Math.cos(e.a), S = Math.sin(e.a), v = u * C + h * S; x += e.dx * (v - u); z += e.dz * (v - u); y = e.y + h * C - u * S; } out[0] = x; out[1] = y; out[2] = z; return out;
}
const P = [0, 0, 0];
/** one tick. R: the rules (tell, hit, pile...), s: the building. Returns true while something moves */
export function solve(R, id, s, dt) {
  const b = ready(s).b, { nx, nz, nf, dx, dy, dz } = b, A = nx * nz, M = b.M, m = b.m, { on, hp, dr, vy, ht, ex, md, sup, lk } = s, L = s.L, go = { x: [], f: [], l: [], d: [], q: [], k: [], o: [], s: [] }, pan = []; let act = 0;
  const grade = (c, l) => { if (s.lv[c] >= l) return; s.lv[c] = l; go.k.push(c, l); act++; for (let q = 0; q < 4; q++) if (outside(b, c, q)) for (let h = 0; h < b.side[q]; h++) { const p = c * 8 + q * 2 + h, w = s.wall.get(p) || { hp: 1, s: 0 }, t = l > 2 && dice(p, 3) < .34 ? 3 : l > 1 ? 2 : dice(p, 5) < .5 ? 1 : 0; if (t > w.s) { w.s = t; w.hp = Math.min(w.hp, t > 2 ? .05 : .5); s.wall.set(p, w); pan.push(p, t); } } };
  const gone = (c, list) => { if (!on[c]) return; if (on[c] === 1) s.left--; on[c] = 0; hp[c] = 0; md[c] = 0; for (let q = 0; q < 8; q++) s.wall.delete(c * 8 + q); list.push(c); act++; };
  const heap = (c, k) => { spot(s, c, P); rubble(R, id, s, P[0], P[2], k); };
  const die = c => { const u = sup[c]; if (u >= 0 && on[u]) { const r = b.w * .5; ex[u] = Math.min(b.w * 2.6, ex[u] + r + ex[c] * .5); heap(c, .5); } else heap(c, 1); gone(c, go.d); };
  const crush = (c, v = 0) => { if (md[c] === 2 || !on[c] || on[c] === 2) return; md[c] = 2; vy[c] = Math.max(.4, v); go.x.push(c, Math.round(vy[c] * 10)); act++; };
  const hurt = (c, k) => { if (!on[c] || on[c] === 2 || k <= 0) return; hp[c] -= k; if (hp[c] <= .03) { hp[c] = .03; return true; } grade(c, hp[c] < .35 ? 3 : hp[c] < .62 ? 2 : 1); return false; };
  const fall = c => { if (md[c] === 1) return; md[c] = 1; vy[c] = 0; go.f.push(c); act++; };

  // ---- who stands on what
  for (let a = 0; a < A; a++) { let top = 0, prev = -1; for (let c = a, f = 0; f < nf; f++, c += A) { if (!on[c]) continue; const bot = f * dy - dr[c]; sup[c] = bot - top < .08 ? prev : -2; top = bot + ht[c] * dy; prev = c; } }
  // ---- where the weight goes, floor by floor from the top
  L.fill(0); let W = 0, MX = 0, MZ = 0, WY = 0; const e = s.le, lean = e ? e.a : 0; let worst = null; const W0 = [dx * nx / 2, dz * nz / 2];
  for (let f = nf - 1; f >= 0; f--) {
    const loose = []; for (let a = 0, c = f * A; a < A; a++, c++) { if (!on[c]) continue; const w = b.w * (on[c] === 2 ? .7 : 1) + ex[c]; L[c] += w; if (md[c] !== 1) { W += w; MX += w * (a % nx + .5) * dx; MZ += w * ((a / nx | 0) + .5) * dz; WY += w * (f * dy - dr[c] + dy / 2); } if (sup[c] === -2 && md[c] !== 1) loose.push(c); }
    for (const c of loose) { // nothing under it: the beams hand its load to the nearest bays that still stand
      const a = c % A, i = a % nx, k = a / nx | 0, born = f > 0 && !b.in[c - A], r = Math.min(6, REACH[m] + Math.min(2, (nf - 1 - f) / 6 | 0) + (born ? 2 : 0)), T = []; let w = 0, adj = 0; for (let dk = -r; dk <= r; dk++) for (let di = -r; di <= r; di++) { const n = abs(di) + abs(dk), ii = i + di, kk = k + dk; if (!n || n > r || ii < 0 || kk < 0 || ii >= nx || kk >= nz) continue; const q = f * A + kk * nx + ii; if (!on[q] || sup[q] === -2 || md[q] || abs(dr[q] - dr[c]) > dy * .4) continue; if (n > 1) { const t1 = f * A + k * nx + i + (di ? Math.sign(di) : 0), t2 = f * A + (k + (dk ? Math.sign(dk) : 0)) * nx + i; if (!(di && on[t1] || dk && on[t2])) continue; } const g = 1 / (n * n); w += g; if (n < 3) adj += n === 1 ? 1 : .4; T.push(q, g); }
      if (!w) { fall(c); continue; } const t = L[c], can = b.w * HOLD[m] * Math.max(.4, adj) * (born ? 6 : 1) * (.5 + .5 * hp[c]) * Math.max(1, (nf - f) * .35); for (let q = 0; q < T.length; q += 2) L[T[q]] += t * T[q + 1] / w; if (t > can) { dr[c] += dt * .5 * Math.min(3, t / can); s.hold[c] = 1; act++; if (dr[c] - dr[T[0]] > dy * .34) { hurt(c, .25); fall(c); for (let q = 0; q < T.length; q += 2) if (T[q + 1] === 1 && hurt(T[q], .16)) crush(T[q]); } else grade(c, 2); } }
    // is the weight above still over what carries it?
    let K = 0, sx = 0, sz = 0, cap = 0, full = 0, feet = 0, al = 0; for (let a = 0, c = f * A; a < A; a++, c++) { if (b.in[c]) full++; if (!on[c]) continue; al++; if (sup[c] === -2 || md[c] === 1) continue; feet++; const h = md[c] === 2 ? .12 : on[c] === 2 ? 1 : hp[c]; K += h; sx += h * (a % nx + .5) * dx; sz += h * ((a / nx | 0) + .5) * dz; cap += (b.load0[c] * M.sf + b.w * 1.2) * h; }
    let gx = 0, gz = 0, rx = 1, rz = 1, sX = 0, sZ = 0; if (K && W > b.w * 1.5) { sX = sx / K; sZ = sz / K; let qx = 0, qz = 0; for (let a = 0, c = f * A; a < A; a++, c++) if (on[c] && sup[c] !== -2 && md[c] !== 1) { const h = md[c] === 2 ? .12 : on[c] === 2 ? 1 : hp[c]; qx += h * ((a % nx + .5) * dx - sX) ** 2; qz += h * (((a / nx | 0) + .5) * dz - sZ) ** 2; } rx = qx / K + dx * dx / 12; rz = qz / K + dz * dz / 12; gx = MX / W - sX - s.e0[f * 2]; gz = MZ / W - sZ - s.e0[f * 2 + 1]; if (e && f >= e.f - 1) { const arm = Math.tan(Math.min(1.1, lean)) * Math.max(0, WY / W - f * dy); gx += e.dx * arm; gz += e.dz * arm; } gx += s.push[0] / W; gz += s.push[1] / W; const H = (nf - f) * dy, hx = W0[0], hz = W0[1], g2 = sqrt(gx * gx + gz * gz), half = g2 ? sqrt((gx * hx) ** 2 + (gz * hz) ** 2) / g2 : hx, hold = half * (e && e.w > .02 ? .30 : .40) * clamp(cap / (W * 1.45), .25, 1) * (H < half * 1.4 ? 1.5 : 1), over = (g2 - hold) * clamp(K / al * 1.7 - .2, 0, 1); if (feet > al * .3 && g2 > half * .10 && (!worst || over > worst.over) && H > dy * 1.5) worst = { f, gx, gz, g2, half, over, H, W, sX, sZ }; }
    const ecc = abs(gx) > W0[0] * .04 || abs(gz) > W0[1] * .04;
    for (let a = 0, c = f * A; a < A; a++, c++) {
      if (!on[c] || sup[c] === -2 || md[c] === 1) continue; const t = L[c], u = sup[c]; if (md[c] === 2) { // it is being crushed: what it no longer carries goes to the bays beside it
        const N = []; for (let q = 0; q < 4; q++) { const i = a % nx + SIDE[q][0], k = (a / nx | 0) + SIDE[q][1]; if (i < 0 || k < 0 || i >= nx || k >= nz) continue; const n = f * A + k * nx + i; if (on[n] === 1 && !md[n] && sup[n] !== -2 && abs(dr[n] - dr[c]) < dy * .4) N.push(n); } const p = N.length ? Math.min(.55, .2 * N.length) : 0; for (const n of N) hp[n] -= dt * .05 * RATE[m] * Math.min(2, t / b.w / 8); if (u >= 0) L[u] += t * (1 - p); for (const n of N) if (u >= 0 && f) { const un = sup[n]; if (un >= 0) L[un] += t * p / N.length; } continue; }
      if (u >= 0) L[u] += t; if (on[c] === 2) continue; let k = 1; if (ecc) k = clamp(1 + gx * ((a % nx + .5) * dx - sX) / rx + gz * (((a / nx | 0) + .5) * dz - sZ) / rz, .2, 4.5); const q = t * k / ((b.load0[c] * M.sf + b.w * 1.2) * hp[c]);
      if (q > 1) { act++; if (hurt(c, dt * RATE[m] * Math.min(2.4, (q - 1) * 1.1 + .10) * (.75 + .5 * dice(c, 1)))) crush(c, Math.min(3, q - 1)); } else if (q > .86) grade(c, 1);
    }
  }
  s.push[0] *= .9; s.push[1] *= .9;

  // ---- what moves, moves: each stack of bays from the ground up
  for (let a = 0; a < A; a++) { let top = 0, prev = -1, ride = 0, lost = 0; for (let c = a, f = 0; f < nf; f++, c += A) {
    if (!on[c]) continue; const bot = f * dy - dr[c];
    if (md[c] === 1) { act++; vy[c] = Math.min(34, vy[c] + G * dt); const nb = bot - vy[c] * dt; if (nb > top) dr[c] += vy[c] * dt; else { // it lands on what is below
      dr[c] = f * dy - top; const v = vy[c], E = .5 * (b.w + ex[c]) * 1.6 * v * v, k = E / M.bay; md[c] = 0; vy[c] = 0; go.l.push(c, Math.round(dr[c] * 20)); if (prev >= 0 && hurt(prev, k * .75)) crush(prev, v * .6); if (hurt(c, k * (prev >= 0 ? .5 : .8))) crush(c, v * .55); else if (v > 5 && dice(c, 9) < .5) grade(c, 3); ride = 0; } }
    else if (sup[c] !== -2) { if (top < bot - .001) dr[c] = f * dy - top; if (lost) go.s.push(c, Math.round(dr[c] * 20), Math.round(ht[c] * 50)); } lost = 0;
    if (md[c] === 2) { act++; const load = L[c] / ((b.load0[c] * M.sf + b.w * 1.2)); vy[c] = Math.min(26, vy[c] + G * dt * clamp(.25 + .55 * load, .3, .82)); ht[c] -= vy[c] * dt / dy; if (ht[c] <= SQ) { ht[c] = SQ; const v = vy[c], E = .5 * Math.min(L[c], b.w * 14) * v * v * .2, k = E / M.bay, up = c + A < b.n && on[c + A] && sup[c + A] === c ? c + A : -1; if (prev >= 0 && hurt(prev, k)) crush(prev, v * .8); else if (prev < 0 && up >= 0 && hurt(up, k * .9)) crush(up, v * .75); if (up >= 0 && md[up] !== 2 && hurt(up, k * .35)) crush(up, v * .6); vy[c] = 0; if (on[c] === 1 && dice(c, 7) < STACK[m] * (f < nf - 1 ? 1 : .6)) { on[c] = 2; s.left--; md[c] = 0; hp[c] = 1; go.q.push(c); } else { die(c); lost = 1; continue; } } ride = 1; }
    top = f * dy - dr[c] + ht[c] * dy; prev = c; } }
  // ---- beams between bays that have moved apart tear
  if (act) for (let f = 0; f < nf; f++) for (let a = 0, c = f * A; a < A; a++, c++) { if (!on[c]) continue; for (let q = 1; q < 4; q += 2) { const bit = q === 1 ? 1 : 2; if (lk[c] & bit || (q === 1 ? a % nx === nx - 1 : a >= A - nx)) continue; const n = c + (q === 1 ? 1 : nx); if (on[n] && abs(dr[n] - dr[c]) > dy * .36) { lk[c] |= bit; for (const k of [c, n]) if (!md[k] && hurt(k, .10 + .10 * dice(k, 11))) crush(k); } } }

  // ---- the frame leans when its weight is no longer over its feet
  if (worst) { const w = worst, k = w.g2 / w.half; if (!s.le && (k > .16 || w.over > 0) && w.H > dy * 2) { const x = w.gx / w.g2, z = w.gz / w.g2; s.le = { a: 0, w: 0, f: w.f, dx: x, dz: z, x: b.x0 + clamp(w.sX + x * w.half * .55, 0, nx * dx), z: b.z0 + clamp(w.sZ + z * w.half * .55, 0, nz * dz), y: b.y0 + w.f * dy, n: 0 }; }
    const l = s.le; if (l && l.a < .05 && w.f !== l.f) { l.f = w.f; l.y = b.y0 + w.f * dy; } if (l) { const I = w.H * w.H / 3 + w.half * w.half / 3, over = w.g2 - (w.g2 - w.over) * (1 + (l.gr || 0)); if (over > 0) l.w = Math.min(.95, l.w + Math.min(.16, over * G / I) * dt * (1 + l.a * 2.2)); else { const t = Math.min(.05, .045 * k); l.w = l.a < t ? Math.max(l.w * .8, (t - l.a) * .35) : l.w * .72; } } }
  else if (s.le) s.le.w *= .7;
  if (s.le) { const l = s.le; if (l.w < .0015) l.w = 0; l.a = Math.min(1.62, l.a + l.w * dt); if (l.w || s.left < b.cells * .10 && l.a > .3 && s.on.some(v => v)) act++; if (l.a > .012) tilt(R, id, s, dt, { die, crush, hurt, gone, go }); }

  // ---- loose panels: a cracked wall beside a hole comes away by and by
  if (s.peel > 0) { s.peel -= dt; let n = 0; for (const [p, w] of s.wall) { if (w.s !== 2 || n > 3) continue; if (dice(p, (R.t * 10 | 0)) > dt * .5) continue; const c = p >> 3; let open = lkOpen(s, p, c); if (open) { w.s = 3; w.hp = .05; pan.push(p, 3); n++; } } act++; }
  // ---- tell
  // floors that sag on their beams are reported as they go, and once everything rests the exact state is told, so that every screen ends up the same
  s.sd ||= new Float32Array(b.n); s.tk = (s.tk || 0) + 1; if (s.tk % 4 === 0) for (let c = 0; c < b.n; c++) if (on[c] && s.hold[c] && !md[c] && abs(dr[c] - s.sd[c]) > .1) { s.sd[c] = dr[c]; go.s.push(c, Math.round(dr[c] * 20), Math.round(ht[c] * 50)); }
  const rest = !act && s.calm + dt > .5 && !s.fin; if (act) s.fin = 0; if (rest) { s.fin = 1; go.s.length = 0; for (let c = 0; c < b.n; c++) if (on[c] && (dr[c] > .04 || ht[c] < .98)) go.s.push(c, Math.round(dr[c] * 20), Math.round(ht[c] * 50)); }
  const msg = { t: 'go', b: id }; let any = 0; for (const k in go) if (go[k].length) { msg[k] = go[k]; any = 1; } const l = s.le; if (rest && go.s.length) msg.z = 1; if (l && (l.w || l.said !== l.a || l.sw !== l.w || msg.z)) { msg.a = Math.round(l.a * 1e4); msg.w = Math.round(l.w * 1e4); if (!l.told || l.ff !== l.f) { l.told = 1; l.ff = l.f; msg.e = [+l.dx.toFixed(3), +l.dz.toFixed(3), l.f, +l.x.toFixed(2), +l.z.toFixed(2), +l.y.toFixed(2)]; } if (l.said !== l.a || l.sw !== l.w) any = 1; l.said = l.a; l.sw = l.w; }
  if (any) R.tell(msg); if (pan.length) { spot(s, pan[0] >> 3, P); R.tell({ t: 'cut', b: id, c: [], p: pan, k: 'creak', x: +P[0].toFixed(1), y: +P[1].toFixed(1), z: +P[2].toFixed(1) }); }
  // a large part is on its way down: the street hears of it once
  if (!s.big) { let n = go.x.length / 2; s.cr = (s.cr || 0) * .97 + n; if (s.cr > Math.max(3, b.cells * .10) || l && l.a > .09 && l.w > .01) { s.big = 1; s.depth++; R.n++; R.tell({ t: 'fall', b: id, n: R.n, k: l && l.a > .06 ? 'lean' : 'crush', f: l ? l.f : 0, d: l ? [+l.dx.toFixed(2), +l.dz.toFixed(2)] : [0, 0], h: +b.h.toFixed(1) }); } }
  s.calm = act ? 0 : s.calm + dt; if (act) s.at = R.t; return s.calm < 1.2;
}
const W0 = s => s.left;
/** is there a hole next to this wall piece? */
function lkOpen(s, p, c) { const b = s.b, A = b.nx * b.nz, q = p & 7; for (const e of [c * 8 + (q ^ 1), (c + A) * 8 + q, (c - A) * 8 + q]) { const w = s.wall.get(e); if (w && w.s > 2) return true; } return c - A >= 0 && b.in[c - A] && !s.on[c - A] || c + A < b.n && b.in[c + A] && !s.on[c + A]; }
/** a leaning frame: what touches the ground or another building is crushed there, what bends too far comes apart */
function tilt(R, id, s, dt, { die, crush, hurt, gone, go }) {
  const b = s.b, A = b.nx * b.nz, l = s.le, { on, md, hp, dr } = s, m = b.m; let low = 0, W = 0, hit = []; l.n++; const tear = Math.max(0, l.a - (m < 2 ? .16 : .32)) * 1.1 * RATE[m], rest = W0(s) < b.cells * .10 && l.a > .3 || l.a > 1.25, fx = abs(l.dx) >= abs(l.dz) ? Math.sign(l.dx) : 0, fz = fx ? 0 : Math.sign(l.dz);
  const off = (c, v) => { const y = Math.max(0, P[1] - b.y0), t = sqrt(2 * y / G), x = P[0] + l.dx * v * t * .7, z = P[2] + l.dz * v * t * .7; gone(c, go.o); R.later(t, () => { rubble(R, id, s, x, z, 1); if (y > 6 && s.depth < 7) for (const o of around(x, z, 1)) if (o !== id) { const q = frame(o); R.hit(x, Math.min(y, q.y1 - .6), z, 'debris', clamp(b.w * 9.81 * Math.max(3, y - q.h) * .35, 40, 1600), [l.dx * .5, -.8, l.dz * .5], s.depth, o); } }); };
  for (let c = l.f * A; c < b.n; c++) { if (!on[c]) continue; W++; spot(s, c, P); const h = on[c] === 2 ? .3 : b.dy * .5, far = Math.hypot(P[0] - l.x, P[1] - l.y, P[2] - l.z), v = l.w * far;
    if (P[1] < b.y0 + h * Math.cos(l.a) * .35 && l.a > .03) { low++; if (v > 1.2 || P[1] < b.y0 - .4) { if (hurt(c, (.5 * b.w * v * v * .5) / b.M.bay + .25) || P[1] < b.y0 - 1) die(c); } continue; }
    if (rest && dice(c, l.n) < dt * 1.6) { if (P[1] > b.y0 + 7) off(c, v); else die(c); continue; }
    if (tear && on[c] === 1 && !md[c]) { const k = dice(c, 13); if (hurt(c, dt * tear * k * k * 1.5)) { const a = c % A, i = a % b.nx, j = a / b.nx | 0, edge = !i || !j || i === b.nx - 1 || j === b.nz - 1; if (edge && dice(c, 17) < .6) { // torn off: it falls by itself and lands somewhere ahead
          off(c, v); } else crush(c, 1.5); } }
    if ((l.n + c) % 2 && v > .15 || l.contact) { const a = c % A, i = a % b.nx + fx, j = (a / b.nx | 0) + fz, n = c - a + j * b.nx + i; if (!(i >= 0 && j >= 0 && i < b.nx && j < b.nz && on[n])) { const x = P[0] + l.dx * b.dx * .5, z = P[2] + l.dz * b.dz * .5; for (const o of around(x, z, .5)) { if (o === id) continue; const t = frame(o); if (P[1] > t.y1 + .5 || P[1] < t.y0) continue; const S = R.S.get(o), q = cellAt(t, x, P[1], z); if (S ? !S.on[q] : !t.in[q]) continue; hit.push([v, c, o, x, P[1], z]); } } } }
  l.contact = hit.length; l.gr = clamp(low / Math.max(1, W) * 5, 0, 4) + clamp(hit.length / Math.max(1, W) * 9, 0, 3); if (low) l.w *= 1 - clamp(low / Math.max(1, W), 0, .4);
  if (hit.length) { hit.sort((a, q) => q[0] - a[0] || a[1] - q[1]); const n = Math.min(4, hit.length), T = new Set(); for (let i = 0; i < n; i++) { const [v, c, o, x, y, z] = hit[(i * hit.length / n) | 0]; T.add(o); const E = clamp(.5 * b.w * v * v * 2.2 + b.w * G * .25, 20, b.M.bay * 2 + 800) * dt * 5; if (s.depth < 9) R.hit(x, y, z, 'debris', E, [l.dx, -.15, l.dz], s.depth, o); if (on[c] && hurt(c, clamp(E / b.M.bay, .02, .5))) crush(c, 1); }
    for (const o of T) { const S = R.S.get(o); if (!S || !S.left) continue; ready(S); const k = W * b.w * Math.sin(Math.min(1, l.a + .08)) * b.h * .10; S.push[0] = clamp(S.push[0] + l.dx * k * .3, -2e5, 2e5); S.push[1] = clamp(S.push[1] + l.dz * k * .3, -2e5, 2e5); S.busy = 1; R.idle = 0; S.depth = Math.max(S.depth, s.depth); } l.w *= .86; }
}
/** what has broken off piles up in heaps, which grow */
export function rubble(R, id, s, x, z, k) {
  const b = s.b, cx = b.x, cz = b.z, q = s.hn = (s.hn || 0) + 1, r1 = dice(q, id), r2 = dice(q, id + 7), out = r1 < .45 ? 2 + r2 * (3 + Math.min(9, b.h * .12)) : 0, l = Math.max(1, Math.hypot(x - cx, z - cz)); x += (x - cx) / l * out + (r2 - .5) * 3; z += (z - cz) / l * out + (r1 - .5) * 3; const D = 7, i = Math.round(x / D), j = Math.round(z / D), key = i * 10007 + j; let h = s.heap.get(key); if (!h) s.heap.set(key, h = { n: ++R.n, x: 0, z: 0, v: 0, t: 0, h: 0 }); h.x += x; h.z += z; h.t++; h.v += k * b.dx * b.dy * b.dz * (b.m === 3 || b.m === 4 ? .13 : .20);
  const H = clamp(h.v / (D * D * .62), 0, 3.2 + b.h * .045); if (H < .4 || H < h.h + Math.max(.45, h.h * .4)) return; const grew = H - h.h; h.h = H; const X = lerp(i * D, h.x / h.t, .5), Z = lerp(j * D, h.z / h.t, .5), a = D * .5 + 1.1 + Math.min(2.4, H * .5); const p = [+X.toFixed(1), +Z.toFixed(1), +a.toFixed(1), +a.toFixed(1), +H.toFixed(2), b.m, h.n, b.id]; const o = R.piles.findIndex(e => e[6] === h.n); if (o >= 0) R.piles[o] = p; else { R.piles.push(p); if (R.piles.length > 320) R.piles.shift(); R.under(h.n, 'heap', id, [X, Z, a, a, 0]); } R.tell({ t: 'pile', p });
  if (s.depth < 8) for (const o of around(X, Z, 2.5)) if (o !== id) { const t = frame(o); R.hit(clamp(X, t.x0, t.x1), clamp(H * .6, .8, t.h - .5), clamp(Z, t.z0, t.z1), 'debris', clamp(grew * 160 * MATERIAL[b.m].t * 3, 30, 900), [(t.x - X) / 20, 0, (t.z - Z) / 20], s.depth + 1, o); }
}
const lerp = (a, b, k) => a + (b - a) * k; void HIT; void wallAt;
/** for somebody who joins: every bay that is not where it was built */
export const odd = s => { if (!s.dr) return null; const L = []; for (let c = 0; c < s.b.n; c++) if (s.on[c] && (s.on[c] === 2 || s.dr[c] > .04 || s.ht[c] < .98 || s.md[c])) L.push(c, s.on[c], Math.round(s.dr[c] * 20), Math.round(s.ht[c] * 50)); const l = s.le; return L.length || l && l.a > .002 ? [L, l ? [+l.a.toFixed(4), +l.dx.toFixed(3), +l.dz.toFixed(3), l.f, +l.x.toFixed(2), +l.z.toFixed(2), +l.y.toFixed(2)] : 0] : null; };
