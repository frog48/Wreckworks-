// Brick kit for motorcycles: the same bevelled bricks, studded plates and turned parts as the cars, plus which moving part each piece rides on.
import * as THREE from 'three';
import { HKit, Qz, Qx, Qy } from '../hero/body.js';
import { curve, clamp, lerp, V } from '../brickkit.js';
export { curve, clamp, lerp, V, Qz, Qx, Qy, THREE };
export const Z = V(0, 0, 1);
export class BKit extends HKit {
  constructor() { super(); this.host = 'main'; this.hold = 1; this.cat = '04'; }
  /** the parts that follow ride on this: main frame, fork (turns), slide (turns and rises with the front wheel), arm (swings), shock */
  on(host, hold = 1, cat = '04') { this.host = host; this.hold = hold; this.cat = cat; return this; }
  put(a, n, c, sub, box, o = {}) { const p = super.put(a, n, c || this.cat, sub, box, o); p.bk = o.host || this.host; p.hold0 = o.hold0 ?? this.hold; return p; }
  /** a curved panel made of bricks. P(u, v) gives the outer face; inw points into the bike */
  skin(a, m, P, nu, nv, inw, o = {}) {
    const us = o.us || Array.from({ length: nu + 1 }, (_, i) => i / nu), vs = o.vs || Array.from({ length: nv + 1 }, (_, i) => i / nv), k = o.k || 3;
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < us.length - 1; i++) { if (o.skip?.(i, j)) continue; const sh = o.bond && j % 2 ? (us[1] - us[0]) / 2 : 0, u0 = clamp(us[i] + (i ? sh : 0), 0, 1), u1 = clamp(us[i + 1] + (i < us.length - 2 ? sh : 0), 0, 1); if (u1 - u0 < .01) continue; const row = v => Array.from({ length: k }, (_, q) => P(lerp(u0, u1, q / (k - 1)), v)), mm = typeof m === 'function' ? m(i, j, (u0 + u1) / 2, (vs[j] + vs[j + 1]) / 2) : m, iv = typeof inw === 'function' ? inw((u0 + u1) / 2, (vs[j] + vs[j + 1]) / 2) : inw; if (!mm) continue; this.brick(a, o.n || 'brick', null, mm, [row(vs[j]), row(vs[j + 1])], iv, { th: o.th ?? .014, bev: o.bev ?? .0025, gap: o.gap ?? .0009, plate: o.plate !== false && (i + j) % (o.every || 2) === 0, hold: o.an, an: o.an && (i + j) % 3 === 0 }); }
  }
  /** mirror image on both sides */
  both(f) { for (const s of [-1, 1]) f(s); }
  /** hexagon bolt */
  bolt(a, p, d, r = .006, m = 'Disc') { return this.tube(a, 'bolt', null, m, p, p.clone().addScaledVector(d, .006), r, { seg: 6 }); }
  /** coil spring from p to q */
  coil(a, n, m, p, q, R, r, turns, o = {}) { const d = q.clone().sub(p), L = d.length(), e = d.clone().normalize(), x = V(1, 0, 0).addScaledVector(e, -e.x).normalize(), y = V().crossVectors(e, x), pts = []; for (let i = 0; i <= turns * 10; i++) { const t = i / (turns * 10), an = t * turns * Math.PI * 2; pts.push(p.clone().addScaledVector(e, t * L).addScaledVector(x, Math.cos(an) * R).addScaledVector(y, Math.sin(an) * R)); } return this.pipe(a, n, null, m, pts, r, { n: turns * 12, seg: 6, ...o }); }
  /** a flat plate with an outline, thickness t along z */
  slab(a, n, m, pts, z0, z1, o = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of o.holes || []) { const q = new THREE.Path(); q.absarc(h[0], h[1], h[2], 0, 6.2832, true); s.holes.push(q); } const b = o.bev ?? .003, g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, Math.abs(z1 - z0) - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, Math.min(z0, z1) + b); return this.geo(a, n, m, g, o); }
  geo(a, n, m, g, o = {}) { if (!g.index) { const c = g.attributes.position.count; g.setIndex([...Array(c).keys()]); } if (o.m4) g.applyMatrix4(o.m4); g.computeBoundingBox(); const B = g.boundingBox, c = B.getCenter(V()), h = B.getSize(V()).multiplyScalar(.5); return this.put(a, n, null, { m: this.mi(m), pos: new Float32Array(g.attributes.position.array), idx: new Uint16Array(g.index.array) }, { p: c.toArray(), h: h.toArray().map(v => Math.max(.008, v)), q: [0, 0, 0, 1] }, o); }
}
