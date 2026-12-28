// The two street bridges that open: when they do, and how their halves are drawn into leaves of their own.
import { RIVER } from './infra.js';
const lerp = (a, b, t) => a + (b - a) * t;
export { DRAW, drawState } from './net/shore.js';
export const MID = [RIVER.x0, 120, RIVER.x1];
const RED = [.46, .07, .05], STEEL = [.20, .21, .23];
/** steel under and beside the two halves, and the gates on the banks */
export function drawLeaves(P, e) {
  const z = e.a.z, H = e.C.half, out = H + .68 + e.C.sw, n0 = P.bits.length, w0 = P.walls.length, c0 = P.cubes.length;
  for (const g of [0, 1]) { P.leafOn = P.leafSet(z, g ? 121 : 119); const a = MID[g] + .06, b = MID[g + 1] - .06, m = (a + b) / 2, L = b - a, root = g ? b : a, k = g ? -1 : 1;
    P.box(m, -.30, z, L, .5, out * 2, [.30, .30, .29]); for (let i = 0; i < 5; i++) { const Z = z + (i / 4 - .5) * out * 1.8; P.beam([root, -1.15, Z], [root + k * L * .5, -.95, Z], .3, .9, RED); P.beam([root + k * L * .5, -.95, Z], [root + k * L, -.62, Z], .3, .36, RED); } for (let i = 1; i < 6; i++) P.box(lerp(a, b, i / 6), -.75, z, .22, .42, out * 1.8, RED);
    for (const s of [-1, 1]) { const Z = z + s * (out - .12); for (const y of [.62, 1.0, 1.36]) P.beam([a, y, Z], [b, y, Z], .07, .07, RED); for (let i = 0; i <= 7; i++) P.box(lerp(a, b, i / 7), .76, Z, .11, 1.25, .11, RED); P.beam([a, .05, Z + s * .14], [b, .05, Z + s * .14], .22, .9, RED); const G = z + s * (H + .52), h = u => .35 + 1.5 * (1 - u); for (let i = 0; i < 5; i++) { const u = i / 5, v = (i + 1) / 5, X = t => root + k * L * t; P.beam([X(u), .3 + h(u), G], [X(v), .3 + h(v), G], .34, .22, RED); P.beam([X(u), .3, G], [X(v), .3 + h(v), G], .12, .12, RED); P.beam([X(u), .2, G], [X(u), .3 + h(u), G], .16, .16, RED); } }
    P.box(g ? a : b, -.2, z, .1, .62, out * 2, STEEL); for (const s of [-1, 1]) P.box(g ? a + .2 : b - .2, 1.55, z + s * (out - .12), .18, .3, .18, [2.2, .12, .06]); }
  P.leafOn = null; P.bits.length = n0; P.walls.length = w0; P.cubes.length = c0;
  // fixed: the side spans on the banks, their railings, the lights by the gates
  for (const [a, b] of [[RIVER.w0 - 1, RIVER.x0], [RIVER.x1, RIVER.w1 + 1]]) for (const s of [-1, 1]) { const Z = z + s * (out - .1); for (const y of [.62, 1.0, 1.36]) P.beam([a, y, Z], [b, y, Z], .07, .07, RED); for (let i = 0; i <= 4; i++) P.box(lerp(a, b, i / 4), .76, Z, .11, 1.25, .11, RED); P.walls.push({ a: [a, 0, Z], b: [b, 0, Z], w: .12, h: 1.4 }); }
  for (const g of [-1, 1]) { const x = g < 0 ? 95.6 : 144.6, Z = z + g * -(H + 1.0) * -1; void Z; for (const s of [-1, 1]) { const zz = z + s * (H + 1.05); P.box(x, .9, zz, .5, 1.5, .5, [.75, .74, .7]); P.cyl(x, .2, 3.6, zz, .07, STEEL, 0, 7); P.box(x, 3.3, zz, .16, .3, 1.1, [.03, .03, .03]); P.solid.push([x, zz, .22, 1.7]); } P.sign(x + g * .12, 2.6, z + (H + 1.05), 1.5, .5, g * Math.PI / 2, 'BRIDGE|OPENS', '#e9e8e2', '#111', { lit: .5 }); }
}
