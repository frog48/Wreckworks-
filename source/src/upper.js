// The drive along the east bank of the river, on two levels: a bright street on top, and below it a dark one between rows of columns, lit orange.
import { RIVER } from './infra.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const UP = { x: 160, z0: 940, z1: 1540, y: 6.5, la: 1040, lb: 1440, half: 7.2 };
export function upperRoads(P, N) {
  const { x, z0, z1, y, la, lb } = UP, L = z1 - z0, R = 84, a0 = 15, up = s => { const t = clamp((s - a0) / R, 0, 1), k = .16, q = t < k ? t * t / (2 * k) : t > 1 - k ? 1 - k - (1 - t) ** 2 / (2 * k) : t - k / 2; return y * q / (1 - k); };
  const e = P.edge(N(x, z0), N(x, z1), 'up', { name: 'Upper River Dr', y: s => Math.min(up(s), up(L - s)), noPier: () => true }); P.upper = e;
  for (let z = la; z < lb; z += 100) P.edge(N(x, z), N(x, z + 100), 'st', { name: 'Lower River Dr', lower: 1 });
}
export function upperFill(P, b) { b.w = b.x1 - b.x0; b.d = b.z1 - b.z0; b.x = (b.x0 + b.x1) / 2; b.z = (b.z0 + b.z1) / 2; P.dt = (P.dt ?? -1) + 1; P.blocks.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, zone: 'downtown' }); const sl = (x0, x1, z0, z1) => P.slab('conc', { x0, x1, z0, z1 }, .165), L0 = UP.x - 7.05, L1 = UP.x + 7.05; sl(b.x0, L0, b.z0, b.z1); sl(L1, b.x1, b.z0, b.z1); if (b.z1 < UP.la + 2) sl(L0 + .3, L1 - .3, UP.z0 + 42, b.z1 - 1); if (b.z0 > UP.lb - 2) sl(L0 + .3, L1 - .3, b.z0 + 1, UP.z1 - 42);
  // the drive takes the strip by the river; what is left of the block is narrow
  const a = UP.x + UP.half + 1.3, w = b.x1 - a, cx = (a + b.x1) / 2, k = P.ub = (P.ub ?? -1) + 1; if (w < 12) return; const mid = b.z0 > UP.la - 5 && b.z1 < UP.lb + 5;
  if (k % 2 === 0) { const n = 4, L = b.d / n; for (let i = 0; i < n; i++) { const H = P.brickBlock(cx, b.z0 + (i + .5) * L, w - .6, L - .25, i % 2 && mid ? -1 : 1, 0, 3 + (P.r() * 4 | 0), true); if (i === 0 || i === n - 1) { const g = i ? 1 : -1, h = Math.min(H * .62, 9.5); P.sign(cx, H - h / 2 - 1.2, g > 0 ? b.z1 - .02 : b.z0 + .02, (w - .6) * .74, h, g > 0 ? 0 : Math.PI, ...P.ad(), { border: 0, fade: 1 }); } } }
  else { for (let i = 0; i < 4; i++) P.tree(cx + (i % 2 ? 3 : -3), b.z0 + 9 + i * (b.d - 18) / 3, .85); P.brickBlock(cx, b.z0 + 11, w - .6, 21, 1, 0, 5, true); for (const [i, t, c] of [[0, 'GYROS', '#1d3f86'], [1, 'HOT DOGS', '#8f2020'], [2, 'TAMALES', '#22594a']]) stand(P, cx - 2, b.z0 + 32 + i * 14, t, c, 1); for (let i = 0; i < 5; i++) P.prop('table', cx + 4.5, b.z0 + 28 + i * 9, 0, { y: .17 }); }
}
/** a food stand: counter, striped awning, lit board */
export function stand(P, x, z, t, col, g = 1, y = 0) { const q = [16, 8, 0].map(k => ((parseInt(col.slice(1), 16) >> k & 255) / 255) ** 2.2); P.box(x, y + 1.4, z, 2.6, 2.44, 4, q); P.box(x + g * 1.32, y + 1.95, z, .06, 1.1, 3.2, [.9, .72, .42]); P.box(x + g * 1.5, y + 1.32, z, .5, .08, 3.5, [.6, .58, .52]); P.awning(x + g * 1.3, z, g, 0, 4, y + 2.4, q); P.sign(x + g * 1.36, y + 3.0, z, 3.6, .55, g * Math.PI / 2, t, col, '#fff', { lit: 1 }); P.cubes.push([x, y + 1.4, z, 1.35, 1.25, 2]); P.lamps.push({ x: x + g * 2.4, z, r: 7, i: .7, y: 2.6, warm: 1 }); (P.stand ||= []).push([x + g * 2.4, z + .4, g > 0 ? Math.PI : 0, 'look', .5], [x + g * 3.3, z - .5, g > 0 ? Math.PI : 0, 'phone', .35]); }

const lerp = (a, b, t) => a + (b - a) * t;
/** what holds the upper street up and lights the lower one */
export function upperTop(P) {
  const { x, y, z0, z1, half } = UP, e = P.upper, Y = z => e.y(z - z0, e.len), C = [.40, .39, .36], S = [.13, .20, .17], O = [2.6, 1.05, .22], cross = [1040, 1140, 1240, 1340, 1440], clear = (z, m) => cross.every(c => Math.abs(c - z) > m);
  // two rows of columns with wide heads beside the lower street, a third along the river wall, beams from side to side
  for (let z = z0 + 58; z <= z1 - 58; z += 9) { const h = Y(z) - 1.1; if (h < 3) continue; P.box(x, h - .28, z, half * 2 + 1.2, .75, .6, C); if (!clear(z, 12.6)) continue; for (const g of [-1, 1]) { const X = x + g * 5.35; P.cyl(X, .17, h - .6, z, .42, C, 0, 10); P.cyl(X, h - 1.5, h - .6, z, .44, C, 0, 10, .95); P.box(X, .55, z, 1.05, .8, 1.05, [.62, .48, .06]); P.cubes.push([X, h / 2, z, .4, h / 2, .4]); } }
  // orange lamps in pairs under the deck
  for (let z = z0 + 50; z <= z1 - 50; z += 9) { const h = Y(z) - 1.62; if (h < 3.2) continue; for (const g of [-1, 1]) { P.box(x + g * 2.6, h, z + 4.5, .5, .16, 1.5, O); P.box(x + g * 2.6, h + .14, z + 4.5, .7, .14, 1.7, [.1, .1, .1], 1); } if (Math.round((z - z0) / 9) % 2) P.lamps.push({ x, z: z + 4.5, r: 13, i: .5, y: h, warm: 2, under: 1 }); }
  P.lamps = P.lamps.filter(l => l.under || Math.abs(l.x - x) > 9.2 || l.z < 1012 || l.z > 1468); for (const k of ['cobra', 'acorn2']) if (P.props[k]) P.props[k] = P.props[k].filter(o => Math.abs(o.x - x) > 8.6 || o.z < 1012 || o.z > 1468); P.solid = P.solid.filter(o => !(Math.abs(o[0] - x) < 8.6 && o[1] > 1012 && o[1] < 1468 && o[3] > 3.9));
  // the street on top: railings of cast iron on the parapet, twin-headed lamps, flags and flower boxes
  for (const g of [-1, 1]) for (let s = 16; s < e.len - 14; s += 24) { const p = P.at(e, s, {}), X = x + g * (half + .12); P.box(X, p.y + 1.35, p.z, .34, 1.0, .34, S); P.cyl(X, p.y + 1.2, p.y + 5.0, p.z, .09, S, 0, 7); for (const u of [-.6, .6]) { P.box(X, p.y + 4.9, p.z + u, .34, .46, .34, [1.6, 1.4, .95]); P.beam([X, p.y + 4.6, p.z], [X, p.y + 4.7, p.z + u], .07, .07, S); }  if (s + 12 < e.len - 14) { const q = P.at(e, s + 12, {}); P.box(X + g * .3, q.y + .75, q.z, .5, .45, 3.2, S); for (let k = -1; k <= 1; k++) P.bushes.push([X + g * .3, q.z + k * 1.05, .34, q.y + 1.0]); } }
  for (const g of [-1, 1]) for (let s = 14; s < e.len - 14; s += 6) { const p = P.at(e, s, {}), q = P.at(e, Math.min(s + 6, e.len - 14), {}), X = x + g * (half + .1); P.beam([X, p.y + 1.22, p.z], [X, q.y + 1.22, q.z], .07, .07, S); P.beam([X, p.y + .9, p.z], [X, p.y + 1.22, p.z], .06, .06, S, 1); }
  // names at both ends
  for (const [z, d] of [[z0 + 17, 1], [z1 - 17, -1]]) { P.box(x + d * 8.6, 2.2, z, .16, 4.4, .16, S); P.box(x - d * 8.6, 2.2, z, .16, 4.4, .16, S); P.sign(x + d * 8.6, 3.6, z - d * .12, 3.6, 1.5, d > 0 ? Math.PI : 0, 'UPPER|RIVER DR', '#1b3a2e', '#fff', { lit: .6 }); }
  for (const c of [1140, 1240, 1340]) for (const g of [-1, 1]) { const Z = c + g * 11.2; P.sign(x, Y(Z) - 1.35, Z - g * .36, 4.4, .55, g > 0 ? Math.PI : 0, 'LOWER RIVER DR', '#1b3a2e', '#fff', { lit: .9 }); }
}
/** what is left of the block between the drive and Riverside Avenue: small squares, food stands, narrow old buildings */
void lerp; void RIVER;
