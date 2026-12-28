// How the boats move: routes, landings, giving way, stopping to fish. No pictures in here, so the game server runs exactly the same boats as the game does.
import * as THREE from 'three';
import { LAKE, PIER, RIVER } from './shore.js';
import { LANDINGS } from '../landings.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rand = (a, b) => a + Math.random() * (b - a);
// length, beam, side height, draught, how full the bow is
export const TYPES = { fishing: { L: 5.6, B: 2.0, H: .62, D: .34, bow: .48, v: 5.2, seats: [[-1.6, .55, -.35, 'sitfish'], [.55, .55, .3, 'sitfish']] }, runabout: { L: 6.6, B: 2.35, H: .78, D: .42, bow: .55, v: 9.5, seats: [[-.3, .62, .45, 'sit'], [-.3, .62, -.45, 'sit']] }, cruiser: { L: 9.4, B: 3.1, H: 1.15, D: .62, bow: .50, v: 6.6, seats: [[-3.1, .86, .5, 'sitfish'], [-3.1, .86, -.6, 'sit']] }, utility: { L: 8.4, B: 3.0, H: .95, D: .62, bow: .36, v: 4.6, seats: [[-2.7, .72, .8, 'sitfish']] } };
export const ROUTES = [
  { type: 'fishing', c: 0, p: [[770, 1238], [860, 1208], [975, 1212], [1075, 1150], [1062, 1040], [950, 970], [815, 985], [752, 1062], [778, 1150]], fish: [.22, .52, .74] },
  { type: 'cruiser', c: 0, p: [[1010, 1105], [1165, 1010], [1255, 830], [1190, 640], [1010, 560], [845, 640], [790, 800], [865, 965]], fish: [.34, .8] },
  { type: 'runabout', c: 1, p: [[800, 1450], [905, 1428], [1040, 1436], [1135, 1500], [1085, 1600], [975, 1650], [905, 1570], [805, 1530], [745, 1490]], fish: [.6] },
  { type: 'utility', c: 0, p: [[1185, 1190], [1240, 1400], [1190, 1605], [1040, 1770], [890, 1748], [930, 1690], [1030, 1650], [1140, 1500], [1105, 1370], [1125, 1255]], fish: [.45] },
  { type: 'fishing', c: 2, p: [[765, 1700], [860, 1712], [955, 1795], [905, 1905], [790, 1915], [722, 1835], [716, 1755]], fish: [.15, .5, .82] },
  { type: 'runabout', c: 2, p: [[1090, 1290], [1300, 1180], [1440, 950], [1330, 700], [1120, 620], [985, 760], [1080, 960], [1180, 1120]], fish: [.4] },
  { type: 'cruiser', c: 1, p: [[1120, 1440], [1330, 1500], [1420, 1720], [1230, 1880], [1010, 1870], [980, 1760], [1120, 1690], [1200, 1580]], fish: [.3, .7] },
];
export const curveOf = r => { const c = new THREE.CatmullRomCurve3(r.p.map(p => V(p[0], 0, p[1])), true, 'centripetal'); c.arcLengthDivisions = 400; return c; };
export function stepBoats(self, dt) {
    if ((self.away || 0) > 420 * (self.reach || 1)) { self.idle = (self.idle || 0) + dt; if (self.idle < .15) return; dt = self.idle; } self.idle = 0; // nobody near the lake: a few steps a second will do
    const p = V(), q = V(); self.boats.forEach((b, i) => { b.on = i < Math.ceil(self.boats.length * self.count); b.g.visible = b.on; if (!b.on) return; const u = s => ((s % b.len) + b.len) % b.len / b.len; b.curve.getPointAt(u(b.s), p); b.curve.getPointAt(u(b.s + 3), q); const yaw = Math.atan2(-(q.z - p.z), q.x - p.x); b.curve.getPointAt(u(b.s + 26), q); const y2 = Math.atan2(-(q.z - p.z), q.x - p.x); let turn = y2 - yaw; turn -= Math.round(turn / 6.28318) * 6.28318;
      // slow for bends, near docks and other boats, and to stop at a fishing ground
      let v = b.T.v * (1 - .35 * Math.min(1, Math.abs(turn) * 1.1)); const dock = Math.max(0, Math.max(PIER.x0 - 20 - p.x, p.x - PIER.x1 - 10, Math.abs(p.z - PIER.z) - 95)); if (dock < 30) v = Math.min(v, lerp(2.6, b.T.v, dock / 30)); v *= 1 - .35 * self.env.S.storm; let give = 0; for (const o of self.boats) if (o !== b && o.on) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < 46 && (dx * Math.cos(yaw) - dz * Math.sin(yaw)) > 0) { v = Math.min(v, o.i < b.i ? d < 20 ? .4 : 2.2 : 4); give = 5; } } b.off += clamp(give - b.off, -1.1 * dt, 1.1 * dt);
      if (b.wait > 0) { b.wait -= dt; v = 0; if (b.wait <= 0) { b.fi = (b.fi + 1) % b.r.fish.length; if (Math.random() < .35) b.fi = (b.fi + 1) % b.r.fish.length; b.next = b.r.fish[b.fi] * b.len; } } else { let g = b.next - (b.s % b.len); if (g < -2) g += b.len; if (g < 60) v = Math.min(v, Math.sqrt(2 * .32 * Math.max(0, g)) + .15); if (g < .8 && b.v < .5) b.wait = rand(35, 110); }
      b.v += clamp(v - b.v, -.7 * dt, .55 * dt); b.s += b.v * dt; b.yaw = yaw; b.turn = turn; b.x = p.x + Math.sin(yaw) * b.off; b.z = p.z + Math.cos(yaw) * b.off; });
  }

// ---- tour boats on the river
export const KIND = { deck: { L: 19.4, B: 5.2, H: 1.25, D: .72, bow: .34, v: 2.9, top: 2.62 }, glass: { L: 17.6, B: 4.7, H: 1.05, D: .62, bow: .30, v: 2.5, top: 2.5 }, taxi: { L: 11.6, B: 3.7, H: 1.0, D: .55, bow: .36, v: 4.5, top: 2.4 } };
const S = 113.1, NL = 126.9, EB = 1781.4, WB = 1768.6;
export const path = lake => { const P = [], line = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2); for (let i = 0; i < n; i++) P.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); }, arc = (cx, cz, r, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * r / 1.2); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n); P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } }, pi = Math.PI; line(S, 926, S, lake ? 1767.4 : 1768); if (lake) { arc(127.1, 1767.4, 14, pi, pi / 2); line(127.1, EB, 588, EB); arc(588, 1775, 6.4, pi / 2, -pi / 2); line(588, WB, 136, WB); arc(136, 1759.5, 9.1, pi / 2, pi); line(NL, 1759.5, NL, 926); } else { arc(120, 1768, 6.9, pi, 0); line(NL, 1768, NL, 926); } arc(120, 926, 6.9, 0, -pi); const n = P.length, D = [0]; for (let i = 1; i <= n; i++) { const a = P[i - 1], b = P[i % n]; D.push(D[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return { P, D, len: D[n] }; };
export const FLEET = [
  { kind: 'deck', lake: 0, s: .115, name: 'CITY OF BRICKS', c: [.04, .11, .30], c2: [.03, .07, .18], stops: [0, 3], wait: [26, 44] }, { kind: 'taxi', lake: 0, s: .40, name: 'RIVER TAXI', c: [.78, .50, .02], c2: [.04, .05, .06], stops: [0, 1, 2, 3, 4], wait: [8, 15] },
  { kind: 'glass', lake: 1, s: .24, name: 'SKYLINE QUEEN', c: [.30, .03, .04], c2: [.24, .03, .04], stops: [1, 4], wait: [22, 38] }, { kind: 'deck', lake: 1, s: .72, name: 'LADY LAKEVIEW', c: [.03, .22, .16], c2: [.02, .13, .10], stops: [2, 3], wait: [26, 40] }, { kind: 'taxi', lake: 0, s: .86, name: 'RIVER TAXI', c: [.78, .50, .02], c2: [.04, .05, .06], stops: [4, 0, 2], wait: [8, 15] },
];
const ZONES = [[90, 900, 150, 948], [90, 1738, 158, 1800], [566, 1750, 625, 1800]];
export const zones = () => ZONES.map(() => null);
export function landingStops(r, R) { return r.stops.map(k => { const q = LANDINGS[k], x = q.side < 0 ? S : NL; let b = 0, d = 1e9; R.P.forEach((p, j) => { const e = Math.hypot(p[0] - x, p[1] - q.z); if (e < d) { d = e; b = j; } }); return { s: R.D[b], k, side: q.side }; }).sort((a, b) => a.s - b.s); }
export function pt(R, s, o) { s = ((s % R.len) + R.len) % R.len; let a = 0, b = R.D.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (R.D[m] <= s) a = m; else b = m - 1; } const p = R.P[a], q = R.P[(a + 1) % R.P.length], t = (s - R.D[a]) / (R.D[a + 1] - R.D[a]); o[0] = lerp(p[0], q[0], t); o[1] = lerp(p[1], q[1], t); return o; }
export function at(b) { const p = pt(b.R, b.s, [0, 0]), q = pt(b.R, b.s + b.T.L * .28, [0, 0]), r = pt(b.R, b.s - b.T.L * .28, [0, 0]); let yaw = Math.atan2(-(q[1] - r[1]), q[0] - r[0]), d = yaw - b.yaw; d -= Math.round(d / 6.28318) * 6.28318; b.turn = d; b.yaw = yaw; b.x = p[0] + Math.sin(yaw) * b.off; b.z = p[1] + Math.cos(yaw) * b.off; }
export function stepTours(self, dt, swimmers) {
    for (const b of self.boats) { if (!b.on) continue; b.t += dt; const L = b.R.len, s = ((b.s % L) + L) % L; let v = b.T.v; const st = b.stops[b.next]; let g = st.s - s; if (g < -4) g += L; const c = Math.cos(b.yaw), n = Math.sin(b.yaw);
      // tie up, load, cast off
      let off = 0; if (b.wait > 0) { b.wait -= dt; v = 0; off = 1.12; if (b.wait <= 0) { b.next = (b.next + 1) % b.stops.length; b.gone = 6; } } else { if (g < 70) v = Math.min(v, Math.sqrt(2 * .10 * Math.max(0, g)) + .10); if (g < 46) off = 1.12 * ss(46, 16, g); if (g < .5) { b.wait = rand(...b.r.wait); b.v = 0; } if (b.gone > 0) { b.gone -= dt; v = Math.min(v, .8); } } b.off += clamp(off - b.off, -.16 * dt, .16 * dt);
      // others: never closer than a boat length to the one in front, one at a time in the basins; and never over a car in the water
      for (const o of self.boats) if (o !== b && o.on) { const dx = o.x - b.x, dz = o.z - b.z, u = dx * c - dz * n, w = Math.abs(dx * n + dz * c), gap = u - (b.T.L + o.T.L) / 2; if (u > 0 && w < 4.4 && gap < 34 && Math.cos(o.yaw - b.yaw) > -.2) v = Math.min(v, Math.max(0, (gap - 7) * .16 + Math.min(o.v, .4))); }
      for (const me of swimmers) if (me && me.y < RIVER.y + 1.2) { const dx = me.x - b.x, dz = me.z - b.z, u = dx * c - dz * n, w = Math.abs(dx * n + dz * c); if (u > 0 && w < b.T.B && u < b.T.L / 2 + 26) v = Math.min(v, Math.max(0, (u - b.T.L / 2 - 5) * .14)); }
      ZONES.forEach((z, i) => { const inn = (x, q, m) => x > z[0] - m && x < z[2] + m && q > z[1] - m && q < z[3] + m, p = pt(b.R, b.s + b.T.L / 2 + 16, [0, 0]), here = inn(b.x, b.z, b.T.L / 2), soon = inn(p[0], p[1], 0); if (self.hold[i] === b && !here && !soon) self.hold[i] = null; if (soon || here) { if (!self.hold[i]) self.hold[i] = b; if (self.hold[i] !== b && !inn(b.x, b.z, 0)) v = Math.min(v, 0); } });
      const bend = pt(b.R, b.s + 10, [0, 0]), y2 = Math.atan2(-(bend[1] - b.z), bend[0] - b.x); let tw = y2 - b.yaw; tw -= Math.round(tw / 6.28318) * 6.28318; v = Math.min(v, b.T.v * (1 - .62 * Math.min(1, Math.abs(tw) * 1.4))); b.v += clamp(v - b.v, -(v < b.v - 1.5 ? .7 : .34) * dt, .22 * dt); b.v = Math.max(0, b.v); b.s += b.v * dt; at(b);
    }
  }
