// Every solid thing in the city, in one list. What is drawn as a block, a post or a bar becomes a block or a post here, so what stops a car,
// a bullet or a person is what can be seen. The city keeps the ones near the player in the physics world; rays may ask about any distance.
//   t: 0 block, 1 turned block, 2 upright cylinder, 3 ball   x y z: middle   a b c: half sizes   soft: knocked over by vehicles instead of stopping them
import * as THREE from 'three';
export const CELL = 60;

/** street furniture whose outline is not simply the box around it. Blocks: x y z and half sizes; posts: radius and height */
export const SHAPE = {
  none: /^(track|drain|branches|leafpile|rock3|leaf)/,      // flat on the ground or loose twigs
  post: { cobra: [.13, 7.4], acorn: [.10, 3.9], acorn2: [.13, 4.6], lotlamp: [.18, 8], hwlamp: [.13, 8.4], pole: [.17, 9.6], quaylamp: [.10, 3.8], stop: [.05, 2.8], names: [.04, 2.9], limit: [.04, 2.6], flag: [.05, 6], meter: [.08, 1.4], bollard: [.08, 1], hydrant: [.14, .75], trash: [.31, 1.05], barrel: [.29, .95], stake: [.05, 1], stump: [.27, .48], tires: [.33, .9] },
  parts: {
    guard: [[0, .45, 0, 2, .45, .10]], jersey: [[0, .16, 0, 1.5, .16, .28], [0, .62, 0, 1.5, .30, .14]], brickwall: [[0, 1.02, 0, 2.1, 1.02, .17], [-2, 1.15, 0, .27, 1.15, .27]],
    shelter: [[-.88, 1.2, 0, .04, 1.2, 1.95], [-.15, 1.2, -1.9, .75, 1.2, .04], [-.15, 1.2, 1.9, .75, 1.2, .04], [-.12, 2.48, 0, .95, .06, 2.1], [-.6, .3, 0, .25, .22, 1.4]],
    bench: [[0, .24, -.05, .85, .26, .26], [0, .75, -.33, .85, .26, .06]], mailbox: [[0, .66, 0, .27, .62, .29]], xfmr: [[0, .72, 0, .62, .70, .44]],
    boxcar: [[0, 2.35, 0, 7.9, 1.75, 1.5], [0, .5, 0, 7.4, .5, 1.1]], tankcar: [[0, 2.2, 0, 7.1, 1.3, 1.3], [0, .55, 0, 7.6, .5, 1.1]], fence2: [[0, .6, 0, 1.52, .6, .07]],
    digger: [[-.1, .45, 0, 1.75, .45, 1.3], [-.2, 1.75, 0, 1.4, .95, 1.1], [2.2, 2.4, .5, 1.5, .8, .2]],
  },
  soft: /^(parasol)/,
};

const V = a => new THREE.Vector3(...a);
/** plain records for the blocks, bars and round posts the plan was drawn with */
export function structure(P) {
  const G = 20, cubes = new Map(); for (const c of P.cubes) for (let i = Math.floor((c[0] - c[3]) / G); i <= Math.floor((c[0] + c[3]) / G); i++) for (let j = Math.floor((c[2] - c[5]) / G); j <= Math.floor((c[2] + c[5]) / G); j++) { const k = i * 10007 + j; let l = cubes.get(k); if (!l) cubes.set(k, l = []); l.push(c); }
  const out = [], e = new THREE.Euler(), n = { flat: 0, small: 0, inside: 0, kept: 0 };
  for (let bi = 0; bi < P.bits.length; bi++) {
    const s = P.bits[bi], nr = s.near; if (s.k === 6) continue; let o, hx, hy, hz, near, D; if (s.k === 4) { const [x0, z0, x1, z1, y0, y1, T, nx, nz] = s.a; s.q = [[x0, y0, z0], [x1, y0, z1], [T[2], y1, T[3]], [T[0], y1, T[1]]]; void nx; void nz; }
    if (s.k === 0) { const [x, y, z, w, h, d, yaw] = s.a, c = Math.abs(Math.cos(yaw)), q = Math.abs(Math.sin(yaw)); near = nr; hx = (w * c + d * q) / 2; hy = h / 2; hz = (w * q + d * c) / 2; D = [w, h, d]; const sq = Math.min(c, q) < .002; o = sq ? { t: 0, x, y, z, a: hx, b: hy, c: hz } : { t: 1, x, y, z, a: w / 2, b: h / 2, c: d / 2, q: new THREE.Quaternion().setFromEuler(e.set(0, yaw, 0)) }; }
    else if (s.k === 2) { const [x, y0, y1, z, r, r1] = s.a, R = Math.max(r1, r * .5, r1 * .5 + r * .5); near = nr; hx = hz = R; hy = (y1 - y0) / 2; D = [2 * R, 2 * hy, 2 * R]; o = { t: 2, x, y: (y0 + y1) / 2, z, a: R, b: hy }; }
    else if (s.k > 2) { const p = s.k === 4 ? s.q : s.a[0], A = V(p[0]), B = V(p[1]), C = V(p[2]), E = V(p[3]), u = B.clone().sub(A).add(C).sub(E).multiplyScalar(.5), v = E.clone().sub(A).add(C).sub(B).multiplyScalar(.5), W = u.length(), H = v.length(); near = nr; if (W * H < .2) { n.small++; continue; } u.divideScalar(W); v.addScaledVector(u, -v.dot(u)).normalize(); const w = u.clone().cross(v), m = A.add(B).add(C).add(E).multiplyScalar(.25), T = .06; hx = Math.abs(u.x) * W / 2 + Math.abs(v.x) * H / 2 + Math.abs(w.x) * T; hy = Math.abs(u.y) * W / 2 + Math.abs(v.y) * H / 2 + Math.abs(w.y) * T; hz = Math.abs(u.z) * W / 2 + Math.abs(v.z) * H / 2 + Math.abs(w.z) * T; D = [W, H, .12]; o = { t: 1, x: m.x, y: m.y, z: m.z, a: W / 2, b: H / 2, c: T, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, w)), sheet: 1 }; if (Math.abs(w.y) > .9 && m.y < .45) { n.flat++; continue; } }
    else { const [x0, y0, z0, x1, y1, z1, w, h] = s.a, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, H = Math.hypot(dx, dz), L = Math.hypot(H, dy); near = nr; hx = Math.abs(dx) / 2 + w / 2; hy = Math.abs(dy) / 2 + h / 2 * (H / (L || 1)); hz = Math.abs(dz) / 2 + w / 2; D = [L, w, h]; o = { t: 1, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, a: L / 2, b: h / 2, c: w / 2, q: new THREE.Quaternion().setFromEuler(e.set(0, -Math.atan2(dz, dx), Math.atan2(dy, H), 'YXZ')) }; e.order = 'XYZ'; }
    if (!(hy > 0)) continue; if (o.y + hy < .34 && hy < .17) { n.flat++; continue; }      // paving, kerb strips and painted boards: the ground has those already
    const d = D.sort((p, q) => q - p); if (d[0] < .35 || d[1] < .05 && (o.y > 3 || d[0] < .8)) { n.small++; continue; }
    let inside = false; const m = near ? .20 : .14; for (const c of cubes.get(Math.floor(o.x / G) * 10007 + Math.floor(o.z / G)) || []) if (o.x - hx > c[0] - c[3] - m && o.x + hx < c[0] + c[3] + m && o.y - hy > c[1] - c[4] - .3 && o.y + hy < c[1] + c[4] + m && o.z - hz > c[2] - c[5] - m && o.z + hz < c[2] + c[5] + m) { inside = true; break; }
    if (inside) { n.inside++; continue; } o.near = near ? 1 : 0; o.bit = bi; n.kept++; out.push(o);
  }
  return Object.assign(out, { n });
}

/** hit shapes of one kind of street furniture, from the table above or from its own geometry */
export function shapeOf(k, g, mass) {
  if (SHAPE.none.test(k)) return null; const soft = mass > 0 ? 1 : 0; if (SHAPE.post[k]) { const [r, h] = SHAPE.post[k]; return { soft, L: [{ t: 2, x: 0, y: h / 2, z: 0, a: r, b: h / 2 }] }; }
  if (SHAPE.parts[k]) return { soft, L: SHAPE.parts[k].map(([x, y, z, a, b, c]) => ({ t: 1, x, y, z, a, b, c })) };
  g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).multiplyScalar(.5); if (s.y < .06 && c.y < .2) return null; return { soft, L: [{ t: 1, x: c.x, y: c.y, z: c.z, a: Math.max(.02, s.x), b: Math.max(.02, s.y), c: Math.max(.02, s.z) }] };
}

/** where a ray meets one record: the distance, or -1 */
const Oi = new THREE.Vector3(), Di = new THREE.Vector3(), Qi = new THREE.Quaternion();
export function meet(o, p, d, max) {
  Oi.set(p.x - o.x, p.y - o.y, p.z - o.z); Di.copy(d); if (o.q) { Qi.copy(o.q).conjugate(); Oi.applyQuaternion(Qi); Di.applyQuaternion(Qi); }
  if (o.t === 3) { const b = Oi.dot(Di), c = Oi.lengthSq() - o.a * o.a, h = b * b - c; if (h < 0) return -1; const s = -b - Math.sqrt(h); return s > 0 && s < max ? s : -1; }
  let n = 0, f = max; const slab = (q, v, h) => { if (Math.abs(v) < 1e-9) return Math.abs(q) <= h; const i = (-h - q) / v, j = (h - q) / v; n = Math.max(n, Math.min(i, j)); f = Math.min(f, Math.max(i, j)); return n <= f; };
  if (!slab(Oi.y, Di.y, o.b)) return -1; if (o.t === 2) { const A = Di.x * Di.x + Di.z * Di.z, B = Oi.x * Di.x + Oi.z * Di.z, C = Oi.x * Oi.x + Oi.z * Oi.z - o.a * o.a; if (A < 1e-9) return C <= 0 && n > 0 ? n : -1; const h = B * B - A * C; if (h < 0) return -1; const r = Math.sqrt(h); n = Math.max(n, (-B - r) / A); f = Math.min(f, (-B + r) / A); return n <= f && n > 0 ? n : -1; }
  return slab(Oi.x, Di.x, o.a) && slab(Oi.z, Di.z, o.c) && n > 0 ? n : -1;
}
/** the first solid along a ray, over any distance, walking from cell to cell of the city's list */
export function trace(cells, p, d, len, skipSoft) {
  let i = Math.floor(p.x / CELL), j = Math.floor(p.z / CELL), best = len, hit = null; const si = Math.sign(d.x), sj = Math.sign(d.z), ti = si ? CELL / Math.abs(d.x) : 1e9, tj = sj ? CELL / Math.abs(d.z) : 1e9; let a = si ? ((i + (si > 0)) * CELL - p.x) / d.x : 1e9, b = sj ? ((j + (sj > 0)) * CELL - p.z) / d.z : 1e9, at = 0;
  for (let n = 0; n < 200 && at < best; n++) { for (const o of cells.get(i + ',' + j) || []) { if (o.dead || skipSoft && o.soft) continue; const l = meet(o, p, d, best); if (l >= 0 && l < best) { best = l; hit = o; } } if (a < b) { at = a; a += ti; i += si; } else { at = b; b += tj; j += sj; } }
  return hit ? { l: best, o: hit } : null;
}
