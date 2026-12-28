// How the aircraft are laid in bricks: skins wrapped round a body whose cross-section changes along its length, wings with a real airfoil, and
// the groups of bricks that move (each a "host" with its own hinge).
import * as THREE from 'three';
import { HKit, Qz, Qy, Qx } from '../hero/body.js';
import { curve } from '../brickkit.js';
export { Qz, Qy, Qx, curve };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => h3(p, q, 3); return lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v); };
const pw = (v, p) => Math.sign(v) * Math.abs(v) ** p;
/** a body from stations [x, height of the middle, half width, up, down, squareness], front to back in any order */
export function body(S) {
  const s = [...S].sort((a, b) => a[0] - b[0]), f = [1, 2, 3, 4, 5].map(k => curve(s.map(q => [q[0], q[k] ?? 2]))), at = (x, t) => { const p = 2 / f[4](x), c = Math.cos(t), n = Math.sin(t); return V(x, f[0](x) + pw(n, p) * (n > 0 ? f[2](x) : f[3](x)), pw(c, p) * f[1](x)); };
  return { at, yc: f[0], w: f[1], u: f[2], d: f[3], x0: s[0][0], x1: s.at(-1)[0], inside: (p, k = 1) => { if (p.x < s[0][0] || p.x > s.at(-1)[0]) return false; const dy = p.y - f[0](p.x), q = f[4](p.x); return Math.abs(p.z / f[1](p.x)) ** q + Math.abs(dy / (dy > 0 ? f[2](p.x) : f[3](p.x))) ** q < k; } };
}
export class Air {
  constructor() { this.K = new HKit(); this.n0 = 0; this.host = 'main'; this.paint = () => 'Yellow'; }
  /** bricks laid from here on move with this host */
  as(h) { for (const p of this.K.P.slice(this.n0)) p.bk ||= this.host; this.n0 = this.K.P.length; this.host = h; }
  done() { this.as('main'); for (const p of this.K.P) p.hold0 = 1; return this.K.P; }
  m(m, p) { return m === 'P' || !m ? this.paint(p, this.sur) : m; }
  /** skin round a body in rings of curved bricks, every second ring shifted by half a brick. o: name | f(mid), m | f(mid), skip(mid), th, a0/a1 part of the way round */
  skin(name, B, xs, n, o = {}) {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, full = a1 - a0 > 6.28; for (let i = 0; i < xs.length - 1; i++) { const N = typeof n === 'function' ? n((xs[i] + xs[i + 1]) / 2) : n, off = i & 1 ? .5 : 0, cuts = []; if (full) for (let k = 0; k <= N; k++) cuts.push(a0 + (k + off) / N * (a1 - a0)); else { cuts.push(a0); for (let k = 0; k < N; k++) { const q = a0 + (k + (off || 1)) / N * (a1 - a0); if (q < a1 - .02) cuts.push(q); } cuts.push(a1); }
      for (let k = 0; k < cuts.length - 1; k++) { const row = x => [0, 1, 2, 3].map(j => B.at(x, lerp(cuts[k], cuts[k + 1], j / 3))), r0 = row(xs[i]), r1 = row(xs[i + 1]), mid = r0[1].clone().add(r0[2]).add(r1[1]).add(r1[2]).multiplyScalar(.25); if (o.skip?.(mid, [r0, r1])) continue; const inw = V((r0[1].distanceTo(V(xs[i], B.yc(xs[i]), 0)) - r1[1].distanceTo(V(xs[i + 1], B.yc(xs[i + 1]), 0))) / Math.max(.05, xs[i + 1] - xs[i]) * -.0, B.yc(mid.x) - mid.y, -mid.z); if (inw.lengthSq() < 1e-6) inw.set(-1, 0, 0); this.sur = mid; const q = this.K.brick(typeof name === 'function' ? name(mid) : name, 'brick', '15', this.m(typeof o.m === 'function' ? o.m(mid) : o.m, mid), [r0, r1], inw, { th: o.th || .035, bev: o.bev ?? .007, gap: .0014 }); if (o.tag) o.tag(q, mid); } }
  }
  /** a wing panel. D: {le(s), te(s), th(s) thickness, map(x, s, y) -> point, camber}. Laid between chord shares c0..c1 and span s0..s1, top and bottom */
  wing(name, D, c0, c1, s0, s1, nc, ns, o = {}) {
    const foil = (c, up) => { const t = 5 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4), cm = (D.camber || 0) * 4 * c * (1 - c); return up ? cm + t : cm - t; }, at = (c, s, up) => { const l = D.le(s), e = D.te(s); return D.map(lerp(l, e, c), s, foil(c, up) * (D.t ? D.t(s) : .12) * (l - e)); };
    for (const up of o.faces || [1, 0]) for (let j = 0; j < ns; j++) { const a = lerp(s0, s1, j / ns), b = lerp(s0, s1, (j + 1) / ns), off = j & 1 && nc > 1 && !o.grid ? .5 : 0, cuts = [c0]; for (let i = 0; i < nc; i++) { const c = lerp(c0, c1, (i + 1 - off) / nc); if (c > c0 + .004 && c < c1 - .004) cuts.push(c); } cuts.push(c1);
      for (let i = 0; i < cuts.length - 1; i++) { const row = s => [0, .5, 1].map(t => at(lerp(cuts[i], cuts[i + 1], t), s, up)), r0 = row(a), r1 = row(b), mid = r0[1].clone().add(r1[1]).multiplyScalar(.5); if (o.skip?.(mid, (cuts[i] + cuts[i + 1]) / 2, (a + b) / 2)) continue; const core = at((cuts[i] + cuts[i + 1]) / 2, (a + b) / 2, up ? 0 : 1), inw = core.clone().sub(mid); if (inw.lengthSq() < 1e-7) inw.copy(D.map(0, 0, up ? -1 : 1).sub(D.map(0, 0, 0))); this.sur = mid; this.K.brick(typeof name === 'function' ? name((a + b) / 2) : name, 'brick', '15', this.m(typeof o.m === 'function' ? o.m(mid, (cuts[i] + cuts[i + 1]) / 2, (a + b) / 2, up) : o.m, mid), [r0, r1], inw, { th: Math.min(o.th || .022, Math.max(.006, inw.length() * .48)), bev: .005, gap: .0014 }); } }
    // rounded nose, tail edge and ends
    if (o.nose) for (let j = 0; j < ns; j++) { const a = lerp(s0, s1, j / ns), b = lerp(s0, s1, (j + 1) / ns), row = s => [[c0, 1], [c0 * .45, 1], [c0 * .10, 1], [0, 1], [c0 * .10, 0], [c0 * .45, 0], [c0, 0]].map(([c, u]) => at(c, s, u)), r0 = row(a), r1 = row(b), mid = r0[3].clone().add(r1[3]).multiplyScalar(.5), inw = at(.5, (a + b) / 2, 1).sub(mid).normalize(); this.sur = mid; this.K.brick(typeof name === 'function' ? name((a + b) / 2) : name, 'nose', '15', this.m(o.noseM || o.m, mid), [r0, r1], inw, { th: .012, bev: .004, gap: .0014 }); }
    for (const [on, s, d] of [[o.end0, s0, -1], [o.end1, s1, 1]]) if (on) { const n = 5, L = []; for (let i = 0; i <= n; i++) L.push(lerp(Math.max(c0, .004), c1, i / n)); const r0 = L.map(c => at(c, s, 1)), r1 = L.map(c => at(c, s, 0)), mid = r0[2].clone().add(r1[2]).multiplyScalar(.5); void d; const inw = at(.5, (s0 + s1) / 2, 1).sub(at(.5, s, 1)).normalize(); this.sur = mid; this.K.brick(typeof name === 'function' ? name(s) : name, 'end', '15', this.m(o.m && typeof o.m !== 'function' ? o.m : 'P', mid), [r1, r0], inw, { th: .014, bev: .003 }); }
    return at;
  }
  box(a, n, m, x, y, z, hx, hy, hz, q, o = {}) { return this.K.box(a, n, o.c || '15', this.m(m, V(x, y, z)), x, y, z, hx, hy, hz, { q, ...o }); }
  rod(a, m, p, q, r, o = {}) { return this.K.tube(a, o.n || 'rod', o.c || '15', this.m(m, p), p, q, r, o); }
  can(a, m, p, d, prof, seg = 16, o = {}) { return this.K.lathe(a, o.n || 'round', o.c || '15', this.m(m, p), p, d, prof, { seg, ...o }); }
  cyl(a, m, p, d, r, l, seg = 14, o) { return this.can(a, m, p, d, [[0, 0], [r, 0], [r, l], [0, l]], seg, o); }
  pipe(a, m, pts, r, o = {}) { return this.K.pipe(a, o.n || 'pipe', o.c || '15', m, pts, r, o); }
  ball(a, m, p, r, o = {}) { return this.can(a, m, p.clone().add(V(0, -r, 0)), Y, Array.from({ length: 7 }, (_, i) => [Math.sin(i / 6 * Math.PI) * r, r - Math.cos(i / 6 * Math.PI) * r]), 14, o); }
  /** a flat plate from four corners in a grid of bricks */
  plate(a, p00, p10, p11, p01, nu, nv, inw, o = {}) { for (let j = 0; j < nv; j++) { const off = j & 1 && !o.grid ? .5 : 0, at = (u, v) => p00.clone().lerp(p10, u).lerp(p01.clone().lerp(p11, u), v), cuts = [0]; for (let i = 0; i < nu; i++) { const u = (i + 1 - off) / nu; if (u > .001 && u < .999) cuts.push(u); } cuts.push(1); for (let i = 0; i < cuts.length - 1; i++) { const l = [at(cuts[i], j / nv), at(cuts[i + 1], j / nv)], t = [at(cuts[i], (j + 1) / nv), at(cuts[i + 1], (j + 1) / nv)], mid = l[0].clone().add(l[1]).add(t[0]).add(t[1]).multiplyScalar(.25); if (o.skip?.(mid)) continue; this.sur = mid; this.K.brick(a, o.n || 'brick', o.c || '15', this.m(o.m, mid), [l, t], inw, { th: o.th || .025, bev: .005, an: o.an }); } } }
  /** letters and pictures in small tiles. at(u, v) gives the place on the surface, q how the tile lies */
  art(rows, col, w, at, q, a = 'Markings') { rows.forEach((row, j) => [...row].forEach((c, i) => { const m = col[c]; if (!m) return; const p = at((i - row.length / 2 + .5) * w, (rows.length / 2 - j - .5) * w); this.K.box(a, 'tile', '15', m, p.x, p.y, p.z, w * .49, w * .49, .004, { q }); })); }
  bolts(a, p, q, n, d, m = 'Graphite', r = .010) { for (let i = 0; i < n; i++) this.K.lathe(a, 'rivet', '15', m, p.clone().lerp(q, n > 1 ? i / (n - 1) : .5), d, [[0, 0], [r, 0], [r * .8, r * .5], [0, r * .6]], { seg: 6 }); }
  glass(a, grid, out) { return this.K.sheet(a, 'pane', '06', 'Glass', grid, { out }); }
}
export const FONT = { A: ['.#.', '#.#', '###', '#.#', '#.#'], C: ['###', '#..', '#..', '#..', '###'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'], G: ['###', '#..', '#.#', '#.#', '###'], L: ['#..', '#..', '#..', '#..', '###'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'], O: ['###', '#.#', '#.#', '#.#', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 7: ['###', '..#', '..#', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], ' ': ['..', '..', '..', '..', '..'], '-': ['...', '...', '###', '...', '...'] };
export const word = t => [0, 1, 2, 3, 4].map(j => [...t].map(c => (FONT[c] || FONT[' '])[j]).join('.'));
