// Broken pieces, used again and again: a few dozen jagged slabs, wall pieces, bent frames and splintered boards per material, drawn many at a time.
import * as THREE from 'three';
import { shard, skinOf } from './shatter.js';
import { rnd } from './shape.js';
const KIND = [.12, .30, .46, .60, .80, .86, .95, .99], M = new THREE.Matrix4(), S = new THREE.Vector3(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
export class Pool {
  constructor(R) { this.R = R; this.V = new Map(); this.cap = R.low ? 14 : 56; }
  /** a piece of building b: where it is drawn and how big it is */
  take(b, kind, r) {
    const st = skinOf(this.R, b.id)?.st ?? 0, i = kind === undefined ? r() * KIND.length | 0 : KIND.reduce((a, k, j) => Math.abs(k - kind) < Math.abs(KIND[a] - kind) ? j : a, 0), key = b.m * 1000 + (i > 1 && i < 6 ? st * 10 : 0) + i; let v = this.V.get(key);
    if (!v) { const s = shard(this.R, b, rnd(key * 13 + 5), 1, KIND[i]); v = { H: s.H, L: s.pen.meshes(this.R.city.mats, !this.R.low).map(m => { const I = new THREE.InstancedMesh(m.geometry, m.material, this.cap); I.count = 0; I.frustumCulled = false; I.castShadow = m.castShadow; I.receiveShadow = true; this.R.scene.add(I); return I; }), free: [], n: 0 }; this.V.set(key, v); }
    const k = v.free.length ? v.free.pop() : v.n < this.cap ? v.n++ : -1; if (k < 0) return null; for (const I of v.L) I.count = v.n; return { v, k, H: v.H, s: 1 };
  }
  set(t, p, q) { M.compose(p, q, S.setScalar(t.s)); for (const I of t.v.L) { I.setMatrixAt(t.k, M); I.instanceMatrix.needsUpdate = true; } }
  hide(t) { for (const I of t.v.L) { I.setMatrixAt(t.k, NONE); I.instanceMatrix.needsUpdate = true; } }
  give(t) { for (const I of t.v.L) { I.setMatrixAt(t.k, NONE); I.instanceMatrix.needsUpdate = true; } t.v.free.push(t.k); }
}
