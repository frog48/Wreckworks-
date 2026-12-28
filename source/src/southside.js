// The South Side: a straight grid of streets south of the I-43 loop, with towers of curved glass by the lake that step down to brick
// blocks, houses and yards further west. Roads first (called from the layout), then every block from a small map of letters.
import { F, RIVER, LAKE } from './infra.js';
import { siteBlock } from './stations.js';
import { rampGarage, market, depot, church } from './details.js';
const lerp = (a, b, t) => a + (b - a) * t;
export const SX = [-800, -640, -500, -360, -260, -160, 40, 200, 320, 460, 600], SZ = [1990, 2100, 2210, 2320, 2440, 2560, 2680, 2800, 2920, 3040, 3170, 3300, 3430], BIG = new Set([1990, 2320, 2680, 3040, 3430]);
export const SOUTH = { x0: -812, z0: 1960, x1: 612, z1: 3446 };
const VC = ['st', 'av', 'res', 'av', 'res', 'av', 'av', 'stp', 'av', 'stp', 'av'], VN = ['Stockyard Ave', 'Western Ave', 'Maple St', 'Kinnick Ave', 'Birch St', 'Mitchell St', 'Halstead Ave', 'Canal Ave', 'Wabash Ave', 'State St', 'Lakeshore Dr'];
const HN = ['Harbor St', '21st St', '22nd St', 'Calumet Ave', '24th St', '25th St', 'Garfield Ave', '27th St', '28th St', 'Union Ave', '31st St', '32nd St', 'Dockside Ave'];
export const szone = (x, z) => x > 612 ? 'lake' : z > SOUTH.z1 || x < SOUTH.x0 || z < SOUTH.z0 ? 'country' : x < -640 ? 'industrial' : z > 3170 && x > -160 ? 'industrial' : x > 200 ? z < 2690 ? 'downtown' : 'old' : x > -160 ? 'old' : x > -260 ? 'commercial' : 'residential';

export function southRoads(P, N) {
  const seg = (x0, z0, x1, z1, c, name, o = {}) => P.edge(N(x0, z0), N(x1, z1), c, { name, ...o });
  SX.forEach((x, k) => { const L = k ? SZ : SZ.filter(z => BIG.has(z)); for (let i = 0; i < L.length - 1; i++) seg(x, L[i], x, L[i + 1], VC[k], VN[k]); });
  SZ.forEach((z, j) => { for (let k = BIG.has(z) ? 0 : 1; k < SX.length - 1; k++) { const x = SX[k]; seg(x, z, SX[k + 1], z, BIG.has(z) ? 'av' : x < -160 ? 'res' : x >= 200 && z < 2700 ? 'stp' : 'st', HN[j]); } });
  // three ways in from the north: both avenues that pass under the I-43 loop, and Wabash over the ship canal
  seg(-360, 1874.5, -360, 1990, 'av', 'Kinnick Ave'); seg(40, 1874.5, 40, 1990, 'av', 'Halstead Ave');
  seg(320, 1640, 320, 1990, 'av', 'Wabash Ave', { via: [[315, 1662], [303, 1692], [299, 1730], [299, 1800], [303, 1880], [315, 1948]], canal: 1 });
}
const MAP = [ // A..J from west to east, one line per row of blocks from north to south
  'irrccoodtd', 'irpccoodgP', 'irrrcomtdd', 'ifrcooodPt', 'irrpcoodtd', 'irrccohtgt', 'iprrcooooo', 'irrcoogoco', 'irfrcpoomo', 'irrcaooooP', 'irprcoiiii', 'iirrcoiiii'];
export function southFill(P) {
  const r0 = P.r; let s = 777013; P.r = () => (s = (s * 16807) % 2147483647) / 2147483647; const half = (x, z, h) => { let m = 0; for (const e of P.edges) if (!e.via && !e.y && e.a.z > 1900) { if (h ? e.a.z === e.b.z && Math.abs(e.a.z - z) < 1 && Math.min(e.a.x, e.b.x) <= x && Math.max(e.a.x, e.b.x) >= x : e.a.x === e.b.x && Math.abs(e.a.x - x) < 1 && Math.min(e.a.z, e.b.z) <= z && Math.max(e.a.z, e.b.z) >= z) m = Math.max(m, e.C.half + .68 + e.C.sw); } return m; };
  P.lean = 1; for (let j = 0; j < SZ.length - 1; j++) for (let k = 0; k < SX.length - 1; k++) {
    const xm = (SX[k] + SX[k + 1]) / 2, zm = (SZ[j] + SZ[j + 1]) / 2, b = { x0: SX[k] + half(SX[k], zm), x1: SX[k + 1] - half(SX[k + 1], zm), z0: SZ[j] + half(xm, SZ[j], 1), z1: SZ[j + 1] - half(xm, SZ[j + 1], 1) };
    b.w = b.x1 - b.x0; b.d = b.z1 - b.z0; b.x = (b.x0 + b.x1) / 2; b.z = (b.z0 + b.z1) / 2; const c = MAP[j][k]; (P.blocks ||= []).push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, zone: /[pf]/.test(c) ? 'park' : szone(b.x, b.z) }); if (!siteBlock(P, b)) put(P, c, b, j, k);
  }
  P.r = r0; P.lean = 0;
}
function put(P, c, b, j, k) {
  if (c === 'i') return P.bInd(b); if (c === 'r') return P.bRes(b); if (c === 'c') return P.bComm(b); if (c === 'p' || c === 'f') { P.slab('grass', b, .18); return c === 'f' ? ballpark(P, b) : P.parkB(b); }
  if (c === 'P') { P.slab('conc', b); return P.plaza(b); } if (c === 'd' || c === 't') return highBlock(P, b, c, j, k);
  if (c === 'o') return brickStreet(P, b); if (c === 'g') return rampGarage(P, b); if (c === 'm') return market(P, b); if (c === 'a') return depot(P, b); if (c === 'h') return church(P, b);
  return brickStreet(P, b);
}
const brickStreet = (P, b) => { if (b.w < 125) return P.bOld(b); const m = b.x, one = (x0, x1) => { const q = { ...b, x0, x1 }; q.w = x1 - x0; q.x = (x0 + x1) / 2; P.bOld(q); }; one(b.x0, m - 3.2); one(m + 3.2, b.x1); P.flat('road', m - 3.2, b.z0 - .1, m + 3.2, b.z1 + .1, .182); (P.alleys ||= []).push([m, b.z0, b.z1]); P.drives.push([m - 3.2, b.z0 - 7, m + 3.2, b.z0 + 1, 'conc'], [m - 3.2, b.z1 - 1, m + 3.2, b.z1 + 7, 'conc']); };
/** a ball field with a backstop and a stand or two */
function ballpark(P, b) {
  const x = b.x, z = b.z; P.quad('dirt', [[x, .20, z + 20], [x + 20, .20, z], [x, .20, z - 20], [x - 20, .20, z]], [0, 1, 0], null, null, [9, 0, 20, 0]); for (const [a, c] of [[0, 14], [14, 0], [0, -14], [-14, 0]]) P.box(x + a, .23, z + c, .4, .06, .4, [.8, .8, .78]); for (let i = -4; i <= 4; i++) P.prop('fence', x + i * 2.9, z + 25, 0, { y: .18, fix: 1 });
  for (const g of [-1, 1]) { for (let k = 0; k < 4; k++) P.box(x + g * (24 + k * .9), .5 + k * .45, z + 6, .85, .12, 14, [.5, .52, .54]); P.box(x + g * 25.4, .9, z + 6, 3, 1.4, 13.4, [.28, .29, .3]); P.cubes.push([x + g * 25.4, 1, z + 6, 1.8, .9, 7]); P.prop('lotlamp', x + g * 32, z - 14, 0); P.lamps.push({ x: x + g * 32, z: z - 14, r: 20, i: 1, y: 8, warm: 0 }); }
  P.keep.push([x, z, 30, 26]); for (let i = 0; i < 26; i++) { const u = P.R(-.47, .47), v = P.R(-.47, .47); if (Math.abs(u) < .36 && Math.abs(v) < .38) continue; P.tree(x + u * b.w, z + v * b.d, 1.1); }
}
/** a block of the lakeside quarter: one tall glass building, lower brick and stone beside it, an alley between, shops along the pavement */
function highBlock(P, b, c, j, k) {
  P.slab('conc', b); const A = 5.8, wide = b.w > 90, i = P.hb = (P.hb ?? -1) + 1, step = Math.max(.42, 1 - j * .105), KD = [12, 13, 0, 14, 12, 7, 13, 1, 14, 6, 12, 13], KT = [8, 10, 2, 11, 5, 9], kind = c === 'd' ? KD[i % KD.length] : KT[i % KT.length], H = (c === 'd' ? [172, 138, 156, 122][i % 4] : [104, 86, 118][i % 3]) * step, flip = i % 2;
  const W = b.w - A, wa = wide ? W * .46 : W * .56, xs = flip ? [b.x0, b.x0 + W - wa, b.x1 - wa, b.x1] : [b.x0 + wa + A, b.x1, b.x0, b.x0 + wa], ax = flip ? xs[1] + A / 2 : b.x0 + wa + A / 2, cx = (xs[2] + xs[3]) / 2, D = b.d, north = (i >> 1) % 2, d = D * .60, tz = north ? b.z0 + d / 2 : b.z1 - d / 2;
  P.tower(cx, tz, wa * .97, d * .97, kind, H); P.fronts(cx, tz, wa * .97, d * .97, b); const oz = north ? [b.z0 + d + 1, b.z1] : [b.z0, b.z1 - d - 1];
  // the rest of the lot: a small square with trees, or a brick building
  if (i % 3 === 0) { const mz = (oz[0] + oz[1]) / 2, L = oz[1] - oz[0]; for (const g of [-1, 1]) P.flat('grass', cx + g * wa * .25 - wa * .17, mz - L * .3, cx + g * wa * .25 + wa * .17, mz + L * .3, .2); for (let q = 0; q < 8; q++) P.tree(cx + P.R(-.4, .4) * wa, mz + P.R(-.3, .3) * L, .85); for (const u of [-.3, 0, .3]) P.prop('bench', cx + u * wa, mz + (north ? -L * .4 : L * .4), north ? 0 : Math.PI, { y: .18 }); } else P.brickBlock(cx, (oz[0] + oz[1]) / 2, wa * .97, oz[1] - oz[0] - .3, 0, north ? 1 : -1, Math.max(3, Math.round(7 * step)), true);
  const w2 = xs[1] - xs[0], c2 = (xs[0] + xs[1]) / 2, n = 3; for (let q = 0; q < n; q++) { const z0 = lerp(b.z0, b.z1, q / n), z1 = lerp(b.z0, b.z1, (q + 1) / n) - .5, m = (z0 + z1) / 2, t = P.r(); if (t < .45 || step < .55) P.brickBlock(c2, m, w2 - .3, z1 - z0 - .2, q ? 0 : 0, q === 0 ? -1 : 1, 3 + (P.r() * 4 | 0), true); else { P.tower(c2, m, w2 - .3, z1 - z0 - .2, t < .75 ? 8 : t < .9 ? 11 : 10, P.R(26, 58) * step); P.fronts(c2, m, w2 - .3, z1 - z0 - .2, b); } }
  (P.alleys ||= []).push([ax, b.z0, b.z1]); P.drives.push([ax - 3, b.z0 - 7, ax + 3, b.z0 + 1, 'conc'], [ax - 3, b.z1 - 1, ax + 3, b.z1 + 7, 'conc']); P.flat('road', ax - A / 2 + .1, b.z0 - .1, ax + A / 2 - .1, b.z1 + .1, .182); for (const g of [-.32, .06, .30]) P.prop('dumpster', ax + 2.0 * (g > 0 ? 1 : -1), b.z + g * b.d, 0, { y: .18 }); for (let q = 0; q < 4; q++) { const z = b.z0 + (q + .5) * b.d / 4; P.box(ax + (q % 2 ? 2.78 : -2.78), 3.9, z, .6, .22, .22, [1.3, 1.05, .65]); P.lamps.push({ x: ax, z, r: 6, i: .45, y: 3.8, warm: 1 }); }
}
/** towers with no corners: a rounded slab, a lens and a bundle of three drums */
export function curved(P, x, z, w, d, k, H) {
  const glass = [[.42, .56, .64], [.50, .62, .60], [.36, .46, .56]][k - 12], rib = [.70, .72, .73], ring = (cx, cz, a, b, n, y0, y1, st, col, p, o = {}) => { const at = t => { const q = t / n * 6.283185, c = Math.cos(q), s = Math.sin(q); return [cx + Math.sign(c) * Math.abs(c) ** p * a, cz + Math.sign(s) * Math.abs(s) ** p * b]; }; for (let i = 0; i < n; i++) { const u = at(i + 1), v = at(i); if (Math.hypot(u[0] - v[0], u[1] - v[1]) < .3) continue; P.wall(u[0], u[1], v[0], v[1], y0, y1, st, col, { bay: o.bay || 2.6, seed: i * 7 % 200, lit: .5, floor: o.floor || 3.6 }); } }, cap = (cx, cz, a, b, n, y, p, c = [.3, .31, .32]) => { const B = P.buf('solid', cx, cz), i0 = B.i.length, id = []; const m = B.v(cx, y, cz, 0, 1, 0); B.c.push(...c); for (let i = 0; i <= n; i++) { const q = i / n * 6.283185, cs = Math.cos(q), s = Math.sin(q); id.push(B.v(cx + Math.sign(cs) * Math.abs(cs) ** p * a, y, cz + Math.sign(s) * Math.abs(s) ** p * b, 0, 1, 0)); B.c.push(...c); } for (let i = 0; i < n; i++) B.i.push(m, id[i + 1], id[i]); P.bits.push({ k: 6, a: [cx, y - .1, cz, .2], near: 0, B, i0, i1: B.i.length }); };
  const pod = 9, A = w / 2, D = d / 2; ring(x, z, A * .98, D * .98, 28, .17, pod, F.store, [.42, .44, .45], .42, { bay: 4, floor: 8.8 }); cap(x, z, A * .98, D * .98, 28, pod, .42, [.36, .37, .37]); P.cubes.push([x, pod / 2, z, A * .93, pod / 2, D * .93]);
  if (k === 12) { const a = A * .80, b = D * .74, n = 32; ring(x, z, a, b, n, pod, H, F.glassB, glass, .55); cap(x, z, a, b, n, H, .55); P.cubes.push([x, (pod + H) / 2, z, a * .93, (H - pod) / 2, b * .93]); for (let y = pod + 11; y < H; y += 25.2) for (let i = 0; i < 1; i++) ring(x, z, a + .22, b + .22, n, y, y + 1.0, F.conc, rib, .55, { bay: 30, floor: 9 }); P.box(x, H + 2.4, z, a, 4.8, b * .7, [.40, .43, .45]); }
  if (k === 13) { const n = 30; let y0 = pod; for (const [f, s] of [[.42, .82], [.74, .66], [1, .48]]) { const y1 = H * f; ring(x + (1 - s) * A * .4, z, A * s, D * .84 * s ** .5, n, y0, y1, F.glassB, glass, 1); cap(x + (1 - s) * A * .4, z, A * s, D * .84 * s ** .5, n, y1, 1, [.44, .46, .46]); P.cubes.push([x + (1 - s) * A * .4, (y0 + y1) / 2, z, A * s * .80, (y1 - y0) / 2, D * .84 * s ** .5 * .80]); y0 = y1; } P.cyl(x + A * .2, H, H + 24, z, .4, [.7, .7, .7], 0, 8, .08); }
  if (k === 14) { const r = Math.min(A, D) * .50; for (const [i, u, v, f] of [[0, -.46, .30, 1], [1, .46, .34, .80], [2, 0, -.42, .62]]) { const cx = x + u * A, cz = z + v * D, h = pod + (H - pod) * f; ring(cx, cz, r, r, 22, pod, h, F.glassB, glass, 1); cap(cx, cz, r, r, 22, h, 1); P.cubes.push([cx, (pod + h) / 2, cz, r * .82, (h - pod) / 2, r * .82]); P.cyl(cx, h, h + 3.2, cz, r * .5, rib, 0, 14); void i; } P.box(x, (pod + H * .55) / 2, z, A * .5, H * .55 - pod, D * .5, [.30, .33, .36]); P.cubes.push([x, (pod + H * .55) / 2, z, A * .25, (H * .55 - pod) / 2, D * .25]); }
}
/** Wabash Avenue over the ship canal: girders, stone ends and railings */
export function canalBridge(P) {
  const x = 299, h = 11.2, z0 = 1757, z1 = 1793, m = 1775, c = [.10, .19, .17]; P.box(x, -.42, m, h * 2 + .3, .8, z1 - z0 - 5, [.33, .32, .30]); for (let i = 0; i < 7; i++) P.box(x + (i / 6 - .5) * h * 1.9, -1.0, m, .28, .5, z1 - z0 - 5.5, c);
  for (const g of [-1, 1]) { const X = x + g * (h - .1); for (const y of [.62, 1.0, 1.36]) P.beam([X, y, z0], [X, y, z1], .07, .07, c); for (let z = z0; z <= z1; z += 2) P.box(X, .78, z, .1, 1.2, .1, c); P.beam([X + g * .2, .1, z0 + 2], [X + g * .2, .1, z1 - 2], .3, .9, c); P.walls.push({ a: [X, 0, z0], b: [X, 0, z1], w: .12, h: 1.4 }); for (const z of [z0 - .6, z1 + .6]) { P.box(X, 1.6, z, 1.5, 3.2, 1.5, [.45, .415, .34]); P.box(X, 3.3, z, 1.8, .3, 1.8, [.36, .325, .26]); P.box(X, 3.8, z, .7, .7, .7, [1.5, 1.28, .85]); P.lamps.push({ x: X, z, r: 10, i: .8, y: 4, warm: 1 }); P.cubes.push([X, 1.6, z, .75, 1.6, .75]); } }
}
void RIVER; void LAKE;
