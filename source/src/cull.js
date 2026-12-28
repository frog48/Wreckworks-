// What cannot be seen is not drawn. The big buildings nearby are painted into a small depth picture, and everything in the city, every car and
// everybody on foot is held against it. Only the drawing stops: hitboxes, traffic, people and damage go on. What is hidden still throws its
// shadow, because the shadow pass and the mirrors look at layer HID as well.
import * as THREE from 'three';
import { TAB } from './net/citytab.js';
export const HID = 5, SMALL = 6; const W = 192, H = 108, N = .4;
const EDGE = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
export class Cull {
  constructor(city, renderer, damaged) {
    this.city = city; this.damaged = damaged; this.on = true; this.buf = new Float32Array(W * H); this.m = new Float32Array(16); this.fr = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.sp = new THREE.Sphere(); this.stats = { blockers: 0, tested: 0, hid: 0 }; this.n = 0; const L = this.L = [], sh = renderer.shadowMap, was = sh.render;
    sh.render = (a, s, c) => { const m = c.layers.mask; c.layers.enable(HID); was.call(sh, a, s, c); c.layers.mask = m; };
    TAB.forEach((r, id) => { for (const p of r[10] || [r]) { const [x0, z0, x1, z1, y0, y1] = p; if (y1 - y0 < 5 || Math.max(x1 - x0, z1 - z0) < 7 || y0 > 3) continue; const e = .35; L.push({ id, x0: x0 + e, y0: Math.min(y0, 0), z0: z0 + e, x1: x1 - e, y1: y1 - .5, z1: z1 - e, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, a: (y1 - y0) * Math.max(x1 - x0, z1 - z0) }); } });
    this.grid = new Map(); for (const b of L) { const k = Math.floor(b.x / 120) * 4096 + Math.floor(b.z / 120); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(b); }
  }
  /** look from here: paint the buildings that hide the most */
  begin(cam) {
    cam.updateMatrixWorld(); this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pv); this.m.set(this.pv.elements); this.cam = cam; const C = cam.position, B = this.buf; B.fill(0); this.n++; if (!this.on) return; const c = [], R = C.y > 150 ? 0 : 4, ci = Math.floor(C.x / 120), cj = Math.floor(C.z / 120), sp = this.sp;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const b of this.grid.get((ci + i) * 4096 + cj + j) || []) { if (C.x > b.x0 - .6 && C.x < b.x1 + .6 && C.z > b.z0 - .6 && C.z < b.z1 + .6 && C.y < b.y1 + 1) continue; const d = Math.max(6, Math.hypot(b.x - C.x, b.z - C.z) - b.r * .7), s = b.a / (d * d); if (s < .02) continue; sp.center.set(b.x, b.y1 / 2, b.z); sp.radius = Math.hypot(b.r, b.y1 / 2); if (!this.fr.intersectsSphere(sp) || this.damaged(b.id)) continue; c.push([s, b]); }
    c.sort((a, b) => b[0] - a[0]); const n = Math.min(c.length, 56); for (let i = 0; i < n; i++) this.paint(c[i][1], C); this.stats.blockers = n;
  }
  /** one box: its outline is filled with how near its front is, taking the furthest point of every little square */
  paint(b, C) {
    const m = this.m, X = this.vx ||= new Float64Array(8), Yy = this.vy ||= new Float64Array(8), Ww = this.vw ||= new Float64Array(8), P = []; for (let k = 0; k < 8; k++) { const x = k & 1 ? b.x1 : b.x0, y = k & 2 ? b.y1 : b.y0, z = k & 4 ? b.z1 : b.z0; X[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; Yy[k] = m[1] * x + m[5] * y + m[9] * z + m[13]; Ww[k] = m[3] * x + m[7] * y + m[11] * z + m[15]; }
    const add = (x, y, w) => P.push([(x / w * .5 + .5) * W, (.5 - y / w * .5) * H]); for (let k = 0; k < 8; k++) if (Ww[k] >= N) add(X[k], Yy[k], Ww[k]); if (P.length < 8) for (const [p, q] of EDGE) if (Ww[p] >= N !== Ww[q] >= N) { const t = (N - Ww[p]) / (Ww[q] - Ww[p]); add(X[p] + (X[q] - X[p]) * t, Yy[p] + (Yy[q] - Yy[p]) * t, N); } if (P.length < 3) return;
    // the outline
    P.sort((a, q) => a[0] - q[0] || a[1] - q[1]); const cr = (o, a, q) => (a[0] - o[0]) * (q[1] - o[1]) - (a[1] - o[1]) * (q[0] - o[0]), lo = [], hi = []; for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); } lo.pop(); hi.pop(); const h = lo.concat(hi); if (h.length < 3) return;
    // 1/w over the screen for each side that faces us: for the plane n.p = d the view ray hits at t = (d - n.C) / n.dir, and 1/w is linear in x and y
    const F = []; const inv = this.inv ||= new THREE.Matrix4(); if (this.invN !== this.n) { this.invN = this.n; inv.copy(this.pv).invert(); const e = this.cam.matrixWorld.elements; this.fw = [-e[8], -e[9], -e[10]]; const a = 1 / this.cam.projectionMatrix.elements[0], q = 1 / this.cam.projectionMatrix.elements[5]; this.rx = [e[0] * a, e[1] * a, e[2] * a]; this.ry = [e[4] * q, e[5] * q, e[6] * q]; }
    const side = (ax, d) => { const c = ax === 0 ? C.x : ax === 1 ? C.y : C.z, g = d - c; if (Math.abs(g) < .02) return; const kx = this.rx[ax] / g, ky = this.ry[ax] / g, k0 = this.fw[ax] / g; const A = kx * 2 / W, Bb = -ky * 2 / H; F.push(A, Bb, k0 - kx + ky - (Math.abs(A) + Math.abs(Bb)) * .5); }; if (C.x < b.x0) side(0, b.x0); else if (C.x > b.x1) side(0, b.x1); if (C.y > b.y1) side(1, b.y1); if (C.z < b.z0) side(2, b.z0); else if (C.z > b.z1) side(2, b.z1); if (!F.length) return;
    let y0 = 1e9, y1 = -1e9; for (const p of h) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } y0 = Math.max(0, Math.ceil(y0)); y1 = Math.min(H - 1, Math.floor(y1) - 1); const n = h.length, buf = this.buf;
    for (let y = y0; y <= y1; y++) { let a = -1e9, c = 1e9; for (const Y of [y, y + 1]) { let l = 1e9, r = -1e9; for (let i = 0; i < n; i++) { const p = h[i], q = h[(i + 1) % n]; if (p[1] <= Y && q[1] >= Y || q[1] <= Y && p[1] >= Y) { const d = q[1] - p[1], x = Math.abs(d) < 1e-9 ? p[0] : p[0] + (q[0] - p[0]) * (Y - p[1]) / d; if (x < l) l = x; if (x > r) r = x; if (Math.abs(d) < 1e-9) { if (q[0] < l) l = q[0]; if (q[0] > r) r = q[0]; } } } if (l > a) a = l; if (r < c) c = r; } const x0 = Math.max(0, Math.ceil(a)), x1 = Math.min(W - 1, Math.floor(c) - 1); for (let x = x0, o = y * W + x0; x <= x1; x++, o++) { let v = 1e9; for (let i = 0; i < F.length; i += 3) { const q = F[i] * (x + .5) + F[i + 1] * (y + .5) + F[i + 2]; if (q < v) v = q; } if (v > buf[o]) buf[o] = v; } }
  }
  /** is this box behind something? */
  box(x0, y0, z0, x1, y1, z1) {
    const m = this.m; let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9, w0 = 1e9; for (let k = 0; k < 8; k++) { const x = k & 1 ? x1 : x0, y = k & 2 ? y1 : y0, z = k & 4 ? z1 : z0, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < N) return false; const i = 1 / w, u = (m[0] * x + m[4] * y + m[8] * z + m[12]) * i, v = (m[1] * x + m[5] * y + m[9] * z + m[13]) * i; if (u < sx0) sx0 = u; if (u > sx1) sx1 = u; if (v < sy0) sy0 = v; if (v > sy1) sy1 = v; if (w < w0) w0 = w; }
    if (sx1 < -1 || sx0 > 1 || sy1 < -1 || sy0 > 1) return false; const a = Math.max(0, Math.floor((sx0 * .5 + .5) * W - 1)), b = Math.min(W - 1, Math.floor((sx1 * .5 + .5) * W + 1)), c = Math.max(0, Math.floor((.5 - sy1 * .5) * H - 1)), d = Math.min(H - 1, Math.floor((.5 - sy0 * .5) * H + 1)), q = 1 / w0, B = this.buf; const mx = (a + b) >> 1, my = (c + d) >> 1; if (B[my * W + mx] < q || B[c * W + a] < q || B[c * W + b] < q || B[d * W + a] < q || B[d * W + b] < q) return false; for (let y = c; y <= d; y++) for (let x = a, o = y * W + a; x <= b; x++, o++) if (B[o] < q) return false; return true;
  }
  /** a car or a person: x, z, foot y, half width, height. Near ones stay for the sake of their shadows */
  unseen(x, y, z, r, h, near) { if (near) return false; const s = this.sp; s.center.set(x, y + h / 2, z); s.radius = r + h * .5; if (!this.fr.intersectsSphere(s)) return true; return this.on && this.box(x - r, y, z - r, x + r, y + h, z + r); }
  /** the parts of the city: every mesh goes to the hidden layer or comes back from it */
  apply(tiles, others = []) {
    let t = 0, hid = 0; const bx = this.bx ||= new THREE.Box3(), one = o => { if (!o.visible) return; let b = o.userData.wb; if (b === undefined) { if (o.isInstancedMesh) { o.computeBoundingBox(); bx.copy(o.boundingBox); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.copy(o.geometry.boundingBox); } o.updateMatrixWorld(); bx.applyMatrix4(o.matrixWorld); b = o.userData.wb = bx.isEmpty() || !Number.isFinite(bx.min.x) ? null : [bx.min.x, bx.min.y, bx.min.z, bx.max.x, bx.max.y, bx.max.z]; } if (!b) return; t++; const h = this.on && this.box(...b); if (h || o.userData.shade) { o.layers.mask = 1 << HID; hid++; } else o.layers.mask = 1; };
    for (const T of tiles) { const M = T.all ||= [...T.base, ...(T.lite ? [T.lite] : []), ...T.near, ...(T.mid || []), ...(T.trees || []).flatMap(q => [q[0], q[1]]), ...(T.dots || [])]; for (const o of M) if (o) one(o); } for (const o of others) one(o); this.stats.tested = t; this.stats.hid = hid;
  }
}
