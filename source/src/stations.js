// Gas stations, repair shops and car washes: where they stand and how they are built. Used by the city plan. What happens in them is in services.js.
// Every site is a list entry; a block of the city that is taken over keeps the random numbers of what stood there, so nothing else in the city moves.
import { F } from './infra.js';
const CONC = [.42, .41, .39], STEEL = [.30, .32, .34], WHITE = [.72, .72, .70];
/** city blocks that are given over to services. key: rounded x0,z0. n: random numbers the old block used, c: its counter, nz: the side the entrances face */
export const SITES = {
  '-150,951': { n: 92, c: 'cb', nz: -1, name: 'Grand Ave', k: 'gas fix wash' }, '-150,627': { n: 9, c: 'ib', nz: -1, name: 'Foundry', k: 'gas fix wash', truck: 1 }, '511,951': { n: 160, c: 'dt', nz: -1, name: 'Lakeshore', k: 'gas fix wash' },
  '331,1350': { n: 224, c: 'ob', nz: -1, name: 'Old Town', k: 'gas fix' }, '-629,1347': { n: 228, c: 'rb', nz: -1, name: 'Westside', k: 'gas fix wash' },
  '-253,2217': { n: 50, c: 'cb', nz: -1, name: 'Mitchell St', k: 'gas fix wash' }, '-253,2927': { n: 49, c: 'cb', nz: -1, name: 'Kinnick Park', k: 'gas fix wash' }, '-349,2107': { n: 74, c: 'cb', nz: -1, name: 'Tire and Auto', k: 'fix wash' }, '-349,2807': { n: 75, c: 'cb', nz: -1, name: 'South Kinnick', k: 'fix wash' },
  '210,3177': { n: 9, c: 'ib', nz: -1, name: 'Dockside', k: 'gas fix wash', truck: 1 }, '331,2807': { n: 90, c: 'cb', nz: -1, name: 'Lakeside', k: 'gas fix wash' }, '-793,2210': { n: 9, c: 'ib', nz: 1, name: 'Stockyards', k: 'gas fix wash', truck: 1 },
};
/** out of town, beside a straight road with room next to it */
export const ROADSIDE = [{ x: -262, z: 330, w: 60, d: 32, nz: -1, name: 'Speedway' }, { x: -730, z: 913, w: 60, d: 32, nz: 1, name: 'Orchard Hills' }];
const own = P => { const r = P.r; let s = 90211 + (P.svcN = (P.svcN || 0) + 1) * 137; P.r = () => (s = (s * 16807) % 2147483647) / 2147483647; return () => { P.r = r; }; };
/** true when the block was one of ours and is now built */
export function siteBlock(P, b) {
  const S = SITES[Math.round(b.x0) + ',' + Math.round(b.z0)]; if (!S || b.w < 40) return false; P[S.c] = (P[S.c] ?? -1) + 1; const back = own(P); center(P, b, S); back(); for (let i = 0; i < S.n; i++) P.r(); return true;
}
export function roadside(P) { for (const S of ROADSIDE) { const back = own(P), b = { x0: S.x - S.w / 2, x1: S.x + S.w / 2, z0: S.z - S.d / 2, z1: S.z + S.d / 2, x: S.x, z: S.z, w: S.w, d: S.d }; center(P, b, { k: 'gas fix wash', ...S, open: 1 }); P.drives.push([b.x0 + 4, S.nz < 0 ? b.z0 - 8 : b.z1 - 1, b.x1 - 4, S.nz < 0 ? b.z0 + 1 : b.z1 + 8, 'conc']); P.flat('road', b.x0 + 4, S.nz < 0 ? b.z0 - 8 : b.z1, b.x1 - 4, S.nz < 0 ? b.z0 : b.z1 + 8, .03); back(); } }
function center(P, b, S) {
  const L = S.k.split(' '), nz = S.nz, W = { gas: Math.min(40, b.w * .46), fix: 22, wash: 8 }, sum = L.reduce((a, k) => a + W[k], 0), gap = (b.w - sum) / (L.length + 1), D = Math.min(b.d, 46), f = nz < 0 ? b.z0 : b.z1, back = f - nz * D, r = { x0: b.x0, x1: b.x1, z0: Math.min(f, back), z1: Math.max(f, back) };
  P.slab('conc', b); P.flat('road', r.x0, r.z0, r.x1, r.z1, .182); if (!S.open) P.drives.push([b.x0 + 3, nz < 0 ? b.z0 - 7 : b.z1 - 1, b.x1 - 3, nz < 0 ? b.z0 + 1 : b.z1 + 7, 'conc']);
  // behind the yard: grass, trees and a few cars that wait
  if (b.d - D > 12) { const g0 = Math.min(back, back - nz * (b.d - D)), g1 = g0 + b.d - D; P.flat('grass', b.x0 + 1, g0 + 1, b.x1 - 1, g1 - 1, .2); for (let i = 0; i < Math.min(16, b.w * (b.d - D) / 260); i++) P.tree(b.x0 + 4 + P.r() * (b.w - 8), g0 + 4 + P.r() * (b.d - D - 8), .95); }
  let x = b.x0 + gap; for (const k of L) { const w = W[k], cx = x + w / 2; if (k === 'gas') gas(P, { x0: x, x1: x + w, z0: r.z0, z1: r.z1, x: cx, z: (r.z0 + r.z1) / 2, w, d: D }, nz, S); if (k === 'fix') fixShop(P, cx, f - nz * (D - 9), nz, S); if (k === 'wash') tunnel(P, cx, f - nz * (D / 2 + 1), nz, S); x += w + gap; }
}
const add = (P, k, S, i0, o) => (P.services ||= []).push({ k, name: S.name, i0, i1: P.bits.length, ...o });
function gas(P, b, nz, S) {
  const i0 = P.bits.length; P.gas(b, nz, 1); const cz = b.z + nz * b.d * .14, a = b.x - nz * 11.6; P.box(a, .62, cz, .5, .9, .42, [.10, .28, .52]); P.box(a, 1.2, cz, .42, .24, .36, WHITE); P.sign(a, 1.2, cz + nz * .19, .38, .2, nz > 0 ? 0 : Math.PI, 'AIR', '#12407c', '#fff');
  add(P, 'gas', S, i0, { x: b.x, z: cz, nz, y: .182, air: [a, cz], pumps: [-7.5, 0, 7.5].flatMap(u => [-1.7, 1.7].map(v => [b.x + u, cz + v])) });
}
/** two bays with roll-up doors, an office at the side, a flat roof. Drive in forwards, back out again */
function fixShop(P, x, z, nz, S) {
  const i0 = P.bits.length, W = 21, D = 13, H = 5.6, y0 = .17, C = [.50, .47, .42], T = [.56, .10, .06], bx = [-5.6, 1.5], dw = 5.4, dh = 4.5, f = z + nz * D / 2, r = z - nz * D / 2, B = (X, Y, Z, w, h, d, c, n) => P.box(X, Y, Z, w, h, d, c, n); P.keep.push([x, z, W / 2 + 1, D / 2 + 1]);
  P.flat('solid', x - W / 2 + .1, z - D / 2 + .1, x + W / 2 - .1, z + D / 2 - .1, .186, [.21, .205, .20]);
  // back and side walls in panels, so that each can break by itself
  for (let i = 0; i < 6; i++) B(x - W / 2 + (i + .5) * W / 6, (H + y0) / 2, r, W / 6 - .01, H - y0, .3, C); for (const g of [-1, 1]) for (let i = 0; i < 4; i++) B(x + g * W / 2, (H + y0) / 2, z - D / 2 + (i + .5) * D / 4, .3, H - y0, D / 4 - .01, C);
  // the front: posts between the doors, a beam above them, the office with its window
  const P0 = x - W / 2, posts = [[P0, x + bx[0] - dw / 2], [x + bx[0] + dw / 2, x + bx[1] - dw / 2], [x + bx[1] + dw / 2, x + bx[1] + dw / 2 + .9]]; for (const [a, c] of posts) B((a + c) / 2, (H + y0) / 2, f, c - a, H - y0, .34, C); for (const u of bx) B(x + u, (H + dh) / 2, f, dw, H - dh, .34, T);
  const ox0 = x + bx[1] + dw / 2 + .9, ox1 = x + W / 2, om = (ox0 + ox1) / 2; B(om, .65, f, ox1 - ox0, .96, .3, C); B(om, (H + 3.1) / 2, f, ox1 - ox0, H - 3.1, .3, C); B(om, 2.1, f, ox1 - ox0 - .2, 1.96, .08, [.30, .40, .46]); B(ox0 - .1, (H + y0) / 2, z - nz * 1.4, .16, H - y0, D - 3.2, WHITE);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) B(x - W / 2 + (i + .5) * W / 6, H + .14, z + (j - .5) * D / 2, W / 6 - .01, .28, D / 2 - .01, [.24, .235, .23]); for (const g of [-1, 1]) B(x, H + .5, z + g * D / 2, W + .4, .5, .3, T); B(x + 6, H + .9, z, 1.8, 1.2, 1.6, STEEL);
  // inside: benches, red tool chests, tires on a rack, lights
  for (const u of bx) { const X = x + u; for (const g of [-1, 1]) { B(X + g * 2.95, .62, r + nz * 1.0, .9, .9, .6, T); for (let i = 0; i < 3; i++) B(X + g * 2.95, .36 + i * .27, r + nz * 1.31, .8, .03, .02, [.7, .7, .7], 1); } B(X, 1.0, r + nz * .62, 3.8, .08, .8, [.32, .22, .12]); for (const g of [-1, 1]) B(X + g * 1.7, .58, r + nz * .62, .1, .8, .6, STEEL); B(X + .7, 1.15, r + nz * .6, .5, .22, .3, [.12, .13, .5], 1); B(X, H - .35, z, .3, .1, 4.5, [1.7, 1.7, 1.6]); for (const g of [-1, 1]) B(X + g * 1.5, .19, z + nz * .5, .16, .014, 8.5, [.62, .5, .06], 1); P.lamps.push({ x: X, z, r: 8, i: .9, y: 4, warm: 0 }); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P.cyl(x - W / 2 + .75, .5 + j * .75, .74 + j * .75, r + nz * (2.6 + i * .8), .34, [.02, .02, .02], 1, 14); P.prop('tires', x + W / 2 + 1.2, z + nz * 2, 0, { y: .18 });
  for (const [u, t] of [[bx[0], '1'], [bx[1], '2']]) P.sign(x + u, (H + dh) / 2 - .02, f + nz * .19, .8, .8, nz > 0 ? 0 : Math.PI, t, '#5a100a', '#fff', { lit: .6 }); P.sign(x - 2, H + 1.7, f + nz * .1, 11, 1.7, nz > 0 ? 0 : Math.PI, 'AUTO REPAIR', '#8f1a10', '#fff', { lit: 1 });
  P.lamps.push({ x, z: f + nz * 4, r: 9, i: .8, y: 5, warm: 0 }); add(P, 'fix', S, i0, { x, z, nz, y: .186, bays: bx.map(u => [x + u, z + nz * .3]), W, D, H, dw, dh, f });
}
/** in at one end, out at the other */
function tunnel(P, x, z, nz, S) {
  const i0 = P.bits.length, L = 24, w = 6.6, H = 4.6, y0 = .17, C = [.16, .36, .52], n = 6, l = L / n, y1 = 1.15, y2 = 3.3; P.keep.push([x, z, w / 2 + 1, L / 2 + 1]); P.flat('solid', x - w / 2, z - L / 2, x + w / 2, z + L / 2, .186, [.15, .155, .16]);
  for (let i = 0; i < n; i++) { const Z = z - L / 2 + (i + .5) * l; for (const g of [-1, 1]) { const X = x + g * w / 2; P.box(X, (y0 + y1) / 2, Z, .24, y1 - y0, l - .01, CONC); P.box(X, (y1 + y2) / 2, Z, .07, y2 - y1, l - .3, [.34, .46, .52]); P.box(X, (y2 + H) / 2, Z, .24, H - y2, l - .01, C); P.box(X, (y1 + y2) / 2, Z - l / 2, .26, y2 - y1, .3, WHITE); } P.box(x, H + .12, Z, w + .3, .24, l - .01, [.62, .64, .64]); P.box(x, H - .1, Z, .3, .1, l * .6, [1.6, 1.65, 1.7]); }
  for (const g of [-1, 1]) { P.box(x, H + .6, z + g * L / 2, w + .5, .9, .4, C); P.sign(x, H + .6, z + g * (L / 2 + .22), w - .4, .74, g > 0 ? 0 : Math.PI, g === nz ? 'CAR WASH' : 'EXIT', '#0d3f6a', '#fff', { lit: 1 }); for (const s of [-1, 1]) P.box(x + s * 1.7, .24, z, .14, .12, L - 2, [.62, .5, .06], 1); }
  for (const f of [-.25, .25]) P.lamps.push({ x, z: z + f * L, r: 7, i: .8, y: 3.6, warm: 0 }); add(P, 'wash', S, i0, { x, z, nz, y: .186, L, w, H });
}
void F;
