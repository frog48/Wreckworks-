// Things that move by themselves and are still solid: trains on the elevated line, boats on the lake, the big wheel on the pier.
// Each has a body the physics world pushes along its own path while the player is near enough to touch it.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { G_WORLD, G_WALL, G_VIEW, groups } from './layers.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class Movers {
  constructor(world, city, boats) {
    this.w = world; this.L = []; const M = new THREE.Matrix4(), S = V(), P = city.plan;
    for (let i = 0; i < 8; i++) this.add([[1.4, 1.42, 7.12, 0, 1.55, 0]], 260, (p, q) => { city.train.getMatrixAt(i, M); M.decompose(p, q, S); return S.x > .5; });
    { const [x, y, z] = P.wheel, parts = []; for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 6.28318; parts.push([1.2, 3.0, 1.6, Math.cos(a) * 21.9, Math.sin(a) * 21.9, 0, a]); } this.add(parts, 320, (p, q) => { p.set(x, y, z); q.setFromAxisAngle(V(0, 0, 1), city.ang); return true; }); }
    for (const b of boats.boats) this.add(null, 220, (p, q) => { if (!b.on || b.x === undefined) return false; b.g.updateMatrixWorld(); b.g.matrixWorld.decompose(p, q, S); return b.g.visible; }, () => { const g = b.g, inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), B = new THREE.Box3(); b.a.updateWorldMatrix(true, true); b.a.traverse(m => { if (!m.isMesh || m.isInstancedMesh || !m.geometry?.attributes.position || m.material?.transparent) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const k = m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (!k.isEmpty()) B.union(k); }); if (B.isEmpty()) return [[1.1, .5, 2.6, 0, .4, 0]]; const c = B.getCenter(V()), s = B.getSize(V()).multiplyScalar(.5), top = Math.min(B.max.y, B.min.y + 1.7); return [[s.x * .94, (top - B.min.y) / 2, s.z * .94, c.x, (top + B.min.y) / 2, c.z]]; });
  }
  add(parts, reach, pose, make) { this.L.push({ parts, reach, pose, make, p: V(), q: new THREE.Quaternion(), B: null }); }
  step(me) {
    for (const m of this.L) {
      const ok = m.pose(m.p, m.q), near = ok && Math.hypot(m.p.x - me.x, m.p.z - me.z) < m.reach; if (!near) { if (m.B) { this.w.removeRigidBody(m.B); m.B = null; } continue; }
      if (!m.B) { m.parts ||= m.make(); m.B = this.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(m.p.x, m.p.y, m.p.z).setRotation(m.q)); for (const [a, b, c, x, y, z, r] of m.parts) { const d = RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setFriction(.5).setCollisionGroups(groups(G_WORLD | G_WALL | G_VIEW, 0xffff)); if (r !== undefined) d.setRotation(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), r)); this.w.createCollider(d, m.B); } continue; }
      { const t = m.B.translation(); if (Math.hypot(t.x - m.p.x, t.y - m.p.y, t.z - m.p.z) > 6) { m.B.setTranslation(m.p, true); m.B.setRotation(m.q, true); continue; } }
      m.B.setNextKinematicTranslation(m.p); m.B.setNextKinematicRotation(m.q);
    }
  }
}
