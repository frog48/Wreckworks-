// Potholes: broken spots in city streets. The same spots for everybody, worked out from the street plan. Seen as dark, ragged dips and felt through the suspension.
import * as THREE from 'three';
const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, C = 12;
export class Potholes {
  constructor(net, scene) {
    this.grid = new Map(); this.L = []; const o = {};
    for (const s of net.spots) { const e = s.L.e; if (!s.L.lane || e.C.deck || /hwy|dirt|ramp/.test(e.cls)) continue; const q = h(s.L.id, s.d), rate = /down|river/.test(s.zone) ? .018 : /ind|south|port/.test(s.zone) ? .10 : .045; if (q > rate) continue; const side = h(s.d, s.L.id + 3) < .5 ? -.78 : .78, p = net.pos(s.L, s.d + 5 * h(s.L.id, 9), side, o); this.add(p.x, p.z, p.y || 0, .24 + .30 * h(s.d, 7), .025 + .045 * h(s.d, 11)); }
    const P = [], I = [], col = []; for (const t of this.L) { const n = 11, b = P.length / 3, seed = t.x * 3.1 + t.z, y = t.y + .014; P.push(t.x, y, t.z); col.push(.006, .006, .006, .97); for (const [k, c, a] of [[.72, .009, .95], [1, .026, .8], [1.28, .034, 0]]) for (let i = 0; i < n; i++) { const w = i / n * 6.2832, r = t.r * k * (.78 + .42 * h(i, seed)); P.push(t.x + Math.cos(w) * r * 1.25, y, t.z + Math.sin(w) * r); col.push(c, c * .96, c * .9, a); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(b, b + 1 + j, b + 1 + i); for (let q = 0; q < 2; q++) { const u = b + 1 + q * n, v = u + n; I.push(u + i, u + j, v + i, u + j, v + j, v + i); } } }
    if (!this.L.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); g.computeBoundingSphere();
    const m = this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  }
  add(x, z, y, r, d) { const t = { x, z, y, r, d }, k = Math.floor(x / C) * 9973 + Math.floor(z / C); this.L.push(t); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(t); }
  /** how far the wheel drops here */
  at(x, z, y) { const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = this.grid.get((i + a) * 9973 + j + b); if (L) for (const t of L) { const d = Math.hypot((t.x - x) / 1.25, t.z - z) / t.r; if (d < 1 && Math.abs(y - t.y) < .5) return t.d * Math.min(1, (1 - d) * 3); } } return 0; }
}
