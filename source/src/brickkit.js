// Brick construction for the traffic: the same method as the C5. Every visible part is a solid bevelled brick laid on a lofted body
// surface, with a studded plate behind it, brackets to a real frame, and bonds between touching neighbours.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** smooth curve through points that never overshoots (monotone cubic). points: [[x, y], ...] in rising x */
export function curve(P) {
  const n = P.length; if (n === 1) return () => P[0][1]; const d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / Math.max(1e-6, P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}

// name: [colour, roughness, metalness, emissive when lit]. "Paint" takes the colour of the individual vehicle, "Paint2" its second colour.
export const MATS = {
  Paint: [0xffffff, .42, 0], Paint2: [0xffffff, .45, 0], InnerPlate: [0x33363c, .6, 0], Trim: [0x16181b, .62, 0], Black: [0x0b0c0e, .55, 0], Chrome: [0xc3c8cf, .2, .85], Alu: [0xa8adb5, .38, .6], Grille: [0x08090a, .7, .1],
  Glass: [0x0d1214, .05, .1], HeadLens: [0xc4ccd3, .08, .25, 1], Amber: [0xd9700c, .2, 0, 1], TailRed: [0xa50d0a, .18, 0, 1], RevLens: [0xe4e6ea, .15, 0, 1], Sign: [0xfff1c4, .3, 0, 1], Under: [0x23262b, .8, .1], Frame: [0x2a2d31, .6, .4], Mech: [0x6b7077, .5, .5], Seat: [0x4b4740, .85, 0], Dash: [0x25272b, .8, 0],
  Rubber: [0x141415, .92, 0], Rim: [0x9ea3aa, .38, .55], RimDark: [0x35383d, .5, .5], Steel: [0xb9bcc0, .45, .45], Disc: [0x7d7f83, .35, .7], Plate: [0xe9ebe6, .5, 0], Rust: [0x5a3a26, .85, .3], Skin: [0xb98a68, .8, 0], Cloth: [0x31425c, .9, 0], White: [0xe6e7e5, .5, 0], Orange: [0xd2561a, .5, 0], Blue: [0x17468c, .45, 0], Box: [0xdfe1e0, .5, 0],
  Tan: [0x9a7b52, .75, 0], Red: [0x8a1f1a, .6, 0], Beige: [0xcfc6b0, .7, 0], BeaconR: [0xb01210, .2, 0, 1], BeaconB: [0x1236b8, .2, 0, 1],
};
export const MAT_NAMES = Object.keys(MATS), MI = Object.fromEntries(MAT_NAMES.map((n, i) => [n, i]));
export const LAMP = { HeadLens: 1, TailRed: 2, Amber: 3, RevLens: 5, Sign: 6, BeaconR: 7, BeaconB: 8 };

const e1 = V(), e2 = V(), n0 = V();
export class Kit {
  constructor() { this.P = []; }
  mi(m) { return MI[m]; }
  /** register a finished piece. o: { an: held by the frame, f: part of the frame, vis: drawn on the undamaged car, front: index count of the outer face, raw: outline for the distant version } */
  put(a, n, c, sub, box, o = {}) { const p = { a, n, c, f: o.f ? 1 : 0, an: o.an ? 1 : 0, subs: [sub], h: box.h, q: box.q, p: box.p, vis: o.vis !== false, front: o.front || 0, raw: o.raw || null, lamp: o.lamp || LAMP[MAT_NAMES[sub.m]] || 0, side: o.side || 0 }; this.P.push(p); return p; }

  /** one solid brick. rows: two rows of points along its length on the outer surface (bottom, top), inw: direction into the car */
  brick(a, n, c, m, rows, inw, o = {}) {
    const th = o.th ?? .036, bev = o.bev ?? .006, gap = o.gap ?? .0018, N = rows[0].length, pts = [...rows[0], ...[...rows[1]].reverse()], M = pts.length, mid = V(); for (const p of pts) mid.add(p); mid.divideScalar(M);
    const I = inw.clone().normalize(), eu = V().subVectors(rows[0][N - 1], rows[0][0]).add(V().subVectors(rows[1][N - 1], rows[1][0])).normalize(), ev = V().crossVectors(I, eu).normalize(); if (ev.dot(V().subVectors(rows[1][0], rows[0][0])) < 0) ev.negate();
    const shift = (d, dep) => pts.map((p, k) => { const bottom = k < N, i = bottom ? k : M - 1 - k; return p.clone().addScaledVector(eu, i === 0 ? d : i === N - 1 ? -d : 0).addScaledVector(ev, bottom ? d : -d).addScaledVector(I, dep); });
    const lenU = rows[0][0].distanceTo(rows[0][N - 1]), lenV = rows[0][0].distanceTo(rows[1][0]), sm = Math.min(1, Math.max(lenV, .001) / .03, Math.max(lenU, .001) / .03), F = shift(gap + bev * sm, 0), E = shift(gap, bev * .8), B = shift(gap + .002, th), pos = [], idx = [], flip = V().crossVectors(eu, ev).dot(I) > 0;
    const tri = (x, y, z) => flip ? idx.push(x, z, y) : idx.push(x, y, z), at = i => i, top = i => M - 1 - i;
    for (const p of [...F, ...E, ...E, ...B]) pos.push(p.x, p.y, p.z);
    for (let i = 0; i < N - 1; i++) { tri(at(i), at(i + 1), top(i + 1)); tri(at(i), top(i + 1), top(i)); } const face = idx.length;
    for (let k = 0; k < M; k++) { const j = (k + 1) % M; tri(M + k, M + j, j); tri(M + k, j, k); } const front = idx.length;
    for (let k = 0; k < M; k++) { const j = (k + 1) % M; tri(3 * M + k, 3 * M + j, 2 * M + j); tri(3 * M + k, 2 * M + j, 2 * M + k); }
    for (let i = 0; i < N - 1; i++) { tri(3 * M + at(i + 1), 3 * M + at(i), 3 * M + top(i)); tri(3 * M + at(i + 1), 3 * M + top(i), 3 * M + top(i + 1)); }
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(eu, ev, V().crossVectors(eu, ev))), box = { p: mid.clone().addScaledVector(I, th / 2).toArray(), h: [Math.max(.012, lenU / 2 - gap), Math.max(.012, lenV / 2 - gap), Math.max(.012, th / 2)], q: q.toArray() };
    const piece = this.put(a, n, c, { m: this.mi(m), pos: new Float32Array(pos), idx: new Uint16Array(idx) }, box, { ...o, front, raw: o.raw === false ? null : rows }); piece.face = face;
    if (o.plate && !this.coarse) this.plate(a, c, rows, I, eu, ev, th, lenU, lenV, flip, o);
    return piece;
  }
  /** the dark studded plate a brick is pressed on to */
  plate(a, c, rows, I, eu, ev, th, lenU, lenV, flip, o) {
    const N = rows[0].length, A = [rows[0][0], rows[0][N - 1], rows[1][N - 1], rows[1][0]], s = .004, d0 = th + .002, d1 = d0 + Math.min(.016, th * 1.4), tall = Math.min(.012, th * .5), Q = (dep, k) => A[k].clone().addScaledVector(eu, k === 0 || k === 3 ? s : -s).addScaledVector(ev, k < 2 ? s : -s).addScaledVector(I, dep), F = [0, 1, 2, 3].map(k => Q(d0, k)), B = [0, 1, 2, 3].map(k => Q(d1, k)), pos = [], idx = [], tri = (x, y, z) => flip ? idx.push(x, z, y) : idx.push(x, y, z);
    for (const p of [...F, ...F, ...B]) pos.push(p.x, p.y, p.z); tri(0, 1, 2); tri(0, 2, 3); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; tri(8 + k, 8 + j, 4 + j); tri(8 + k, 4 + j, 4 + k); } tri(9, 8, 11); tri(9, 11, 10);
    const nu = clamp(Math.round(lenU / .13), 1, 4), nv = clamp(Math.round(lenV / .13), 1, 2), r = Math.min(.021, lenU / nu * .3, lenV / nv * .3); if (r > .006) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = (i + .5) / nu, v = (j + .5) / nv, ce = F[0].clone().lerp(F[1], u).lerp(F[3].clone().lerp(F[2], u), v), b = pos.length / 3; for (const h of [0, tall]) for (let k = 0; k < 6; k++) { const an = k / 6 * 6.2832, p = ce.clone().addScaledVector(eu, Math.cos(an) * r).addScaledVector(ev, Math.sin(an) * r).addScaledVector(I, -h); pos.push(p.x, p.y, p.z); } for (let k = 0; k < 6; k++) { const l = (k + 1) % 6; tri(b + k, b + l, b + 6 + l); tri(b + k, b + 6 + l, b + 6 + k); } for (let k = 1; k < 5; k++) tri(b + 6, b + 6 + k, b + 7 + k); }
    const mid = V(); A.forEach(p => mid.add(p)); mid.divideScalar(4).addScaledVector(I, d0 + .008); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(eu, ev, V().crossVectors(eu, ev)));
    const p = this.put(a, 'inner_plate', c, { m: this.mi("InnerPlate"), pos: new Float32Array(pos), idx: new Uint16Array(idx) }, { p: mid.toArray(), h: [lenU / 2 - s, lenV / 2 - s, .012], q: q.toArray() }, { an: o.hold, front: 6 }); p.face = 6; p.liner = true;
  }
  /** plain block, turned by q if given */
  box(a, n, c, m, x, y, z, hx, hy, hz, o = {}) {
    const g = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), q = o.q || new THREE.Quaternion(); g.applyQuaternion(q); g.translate(x, y, z); return this.put(a, n, c, { m: this.mi(m), pos: new Float32Array(g.attributes.position.array), idx: new Uint16Array(g.index.array) }, { p: [x, y, z], h: [Math.max(.012, hx), Math.max(.012, hy), Math.max(.012, hz)], q: q.toArray() }, o);
  }
  bar(a, n, c, m, p, q, w, h, o = {}) { const d = V().subVectors(q, p), L = d.length(), Q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d.normalize()), k = p.clone().add(q).multiplyScalar(.5); return this.box(a, n, c, m, k.x, k.y, k.z, L / 2, h / 2, w / 2, { ...o, q: Q }); }
  /** round part from p to q */
  tube(a, n, c, m, p, q, r, o = {}) {
    const d = V().subVectors(q, p), L = d.length(), Q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), g = new THREE.CylinderGeometry(o.r1 ?? r, r, L, o.seg || 10, 1), k = p.clone().add(q).multiplyScalar(.5); g.applyQuaternion(Q); g.translate(k.x, k.y, k.z);
    return this.put(a, n, c, { m: this.mi(m), pos: new Float32Array(g.attributes.position.array), idx: new Uint16Array(g.index.array) }, { p: k.toArray(), h: [r, L / 2, r].map(v => Math.max(.012, v)), q: Q.toArray() }, o);
  }
  /** curved sheet from a grid of points: window panes, wheel wells */
  sheet(a, n, c, m, grid, o = {}) {
    const R = grid.length, C = grid[0].length, pos = [], idx = []; for (const r of grid) for (const p of r) pos.push(p.x, p.y, p.z); for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const b = i * C + j; idx.push(b, b + 1, b + C + 1, b, b + C + 1, b + C); }
    e1.subVectors(grid[0][C - 1], grid[0][0]); e2.subVectors(grid[R - 1][0], grid[0][0]); n0.crossVectors(e1, e2); const ce = V(); let k = 0; for (const r of grid) for (const p of r) { ce.add(p); k++; } ce.divideScalar(k); if (o.out && n0.dot(o.out) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e1.clone().normalize(), V().crossVectors(n0, e1).normalize(), n0.clone().normalize())); return this.put(a, n, c, { m: this.mi(m), pos: new Float32Array(pos), idx: new Uint16Array(idx) }, { p: ce.toArray(), h: [Math.max(.012, e1.length() / 2), Math.max(.012, e2.length() / 2), .012], q: q.toArray() }, { ...o, front: idx.length });
  }

  /** bonds: every pair of pieces that really touch */
  bonds() {
    const B = this.P.map(p => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], a = p.subs[0].pos; for (let i = 0; i < a.length; i++) { const k = i % 3; if (a[i] < lo[k]) lo[k] = a[i]; if (a[i] > hi[k]) hi[k] = a[i]; } return [lo, hi]; }), grid = new Map(), cs = .4, out = [], done = new Set(), n = this.P.length, e = .006;
    B.forEach(([lo, hi], i) => { for (let x = Math.floor((lo[0] - e) / cs); x <= Math.floor((hi[0] + e) / cs); x++) for (let y = Math.floor((lo[1] - e) / cs); y <= Math.floor((hi[1] + e) / cs); y++) for (let z = Math.floor((lo[2] - e) / cs); z <= Math.floor((hi[2] + e) / cs); z++) { const k = x * 73856 + y * 1931 + z, l = grid.get(k); l ? l.push(i) : grid.set(k, [i]); } });
    for (const l of grid.values()) for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) { const i = Math.min(l[x], l[y]), j = Math.max(l[x], l[y]), k = i * n + j; if (done.has(k)) continue; done.add(k); const A = B[i], C = B[j]; let ov = 0, ok = true; for (let q = 0; q < 3; q++) { const d = Math.min(A[1][q], C[1][q]) - Math.max(A[0][q], C[0][q]); if (d < -e) { ok = false; break; } if (d > .012) ov++; } if (ok && ov >= 1) out.push([i, j]); }
    return out;
  }
}
