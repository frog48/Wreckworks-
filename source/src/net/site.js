// A building site: who comes to put a broken building up again, where they stop, and the way they drive in and out. The server and every game work it out the same.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = (x, z) => Math.sqrt(x * x + z * z);
/** how big a job it is: 0 a few hands and a digger, 1 a crane and a mixer, 2 a tower crane */
export const sizeOf = (b, lost) => b.h > 34 || lost > 260 ? 2 : b.h > 11 || lost > 40 ? 1 : 0;
/** seconds of work */
export const workTime = (b, lost) => Math.round(clamp(40 + lost ** .6 * 6, 55, 260));
export const ARRIVE = 15, LEAVE = 16;
const LIST = (size, m) => [['pickup', 'dumper', m === 0 ? 'lumber' : 'mixer'], ['pickup', 'dumper', 'crane', m === 0 ? 'lumber' : m >= 3 ? 'steel' : 'mixer', 'dumper'], ['pickup', 'dumper', 'steel', 'mixer', 'crane', 'dumper', 'mixer']][size], YARD = [['digger'], ['digger', 'dozer'], ['tower', 'digger', 'dozer']];
const before = net => { if (net.pre_) return net.pre_; const m = net.pre_ = new Map(); for (const L of net.lanes) for (const n of L.next || []) { const to = n.to || n; if (to?.lane && !m.has(to)) m.set(to, L); } return m; };
/** everything about the site of building b, or null when no street passes it */
export function site(net, b, size) {
  let best = null, D = 30; for (const s of net.spots) { if (s.x < b.x0 - 32 || s.x > b.x1 + 32 || s.z < b.z0 - 32 || s.z > b.z1 + 32 || s.L.e.C.deck || /hwy|ramp/.test(s.L.e.cls) || s.L.len < 26) continue; const dx = Math.max(b.x0 - s.x, 0, s.x - b.x1), dz = Math.max(b.z0 - s.z, 0, s.z - b.z1), d = hyp(dx, dz) + Math.max(0, 50 - s.L.len) * .1 + .02 * hyp(s.x - b.x, s.z - b.z); if (d < D) { D = d; best = s; } } if (!best) return null;
  const L = best.L, p0 = net.pos(L, best.d, 0, {}), cx = clamp(p0.x, b.x0, b.x1), cz = clamp(p0.z, b.z0, b.z1), side = Math.sign((cx - p0.x) * -p0.tz + (cz - p0.z) * p0.tx) || 1, lat = side * .9, T = [], pre = before(net); let d = clamp(best.d + 10, 12, L.len - 7);
  const way = (L, d, lat) => { const back = [], fore = []; let l = L, q = d; for (let i = 0; i < 46; i++) { q -= 3; if (q < 0) { const k = pre.get(l); if (!k) break; q += k.len; l = k; } const p = net.pos(l, q, l === L && i < 8 ? lat * (1 - i / 8) : 0, {}); back.push([p.x, p.y ?? .09, p.z]); } l = L; q = d; for (let i = 0; i < 46; i++) { q += 3; if (q > l.len) { const n = (l.next || [])[0], k = n && (n.to || n); if (!k?.lane) break; q -= l.len; l = k; } const p = net.pos(l, q, l === L && i < 8 ? lat * (1 - i / 8) : 0, {}); fore.push([p.x, p.y ?? .09, p.z]); } return [back.reverse(), fore]; };
  for (const k of LIST(size, b.m)) { if (d < 5) break; const p = net.pos(L, d, lat, {}), [inn, out] = way(L, d, lat), at = [p.x, p.y ?? .09, p.z]; T.push({ k, x: p.x, y: at[1], z: p.z, yaw: Math.atan2(-p.tz, p.tx), in: [...inn, at], out: [at, ...out], hl: k === 'pickup' ? 2.7 : 3.7, road: 1 }); d -= k === 'pickup' ? 8 : 10; }
  // what runs on tracks waits on the pavement in front of the walls; the tower crane stands at their foot
  const alongX = b.z0 > p0.z || b.z1 < p0.z, wall = alongX ? (b.z0 > p0.z ? b.z0 : b.z1) : (b.x0 > p0.x ? b.x0 : b.x1), out = alongX ? (b.z0 > p0.z ? -1 : 1) : (b.x0 > p0.x ? -1 : 1), gap = Math.abs(wall - (alongX ? p0.z : p0.x)), o = Math.min(2.6, Math.max(1.7, gap * .45)), lo = alongX ? b.x0 : b.z0, hi = alongX ? b.x1 : b.z1, Y = [];
  YARD[size].forEach((k, i) => { const u = k === 'tower' ? clamp((alongX ? p0.x : p0.z) + 9, lo + 1.5, hi - 1.5) : clamp((alongX ? p0.x : p0.z) + (i % 2 ? 7 : -5), lo - 1, hi + 1), v = wall + out * (k === 'tower' ? 1.6 : o); Y.push({ k, x: alongX ? u : v, z: alongX ? v : u, y: .17, yaw: alongX ? 0 : Math.PI / 2, in: T[0] ? [...T[0].in.slice(0, -3)] : [], hl: 2.1 }); });
  return { T, Y, L, d: best.d, lat, front: { alongX, wall, out, gap, lo, hi }, tx: p0.tx, tz: p0.tz };
}
/** the vehicles that stand in the street, for other drivers to go round */
export const inRoad = S => S.T.map(t => ({ x: t.x, z: t.z, vx: 0, vz: 0, fx: Math.cos(t.yaw), fz: -Math.sin(t.yaw), hl: t.hl + .3, hw: 1.15, mast: 1 }));
