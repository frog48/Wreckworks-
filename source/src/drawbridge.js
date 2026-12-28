// Two street bridges over the river that open. Each half of the deck is a leaf of its own, hinged at the bank; when it goes up is read off the
// clock everybody shares, so all players see the same thing. Cars stop at the gates, people wait, and a bold driver can still jump the gap.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RIVER } from './infra.js';
import { groups, G_WORLD, G_VIEW, G_CAR, G_NPC, G_DEB } from './layers.js';
const ALL = G_CAR | G_DEB | G_WORLD | G_NPC; const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
import { DRAW, MID, drawState } from './drawplan.js';
export { DRAW };
const TOP = 1.13, PY = -.55;
/** the moving parts in the running game */
export class Draws {
  constructor(city) {
    this.city = city; this.L = []; const P = city.plan; for (const z of Object.keys(P.leaves || {}).map(Number)) { const e = P.edges.find(q => q.draw && q.a.z === z), H = e.C.half, out = H + .68 + e.C.sw, D = { z, e, H, out, leaf: [], arm: [], st: { up: 0 } };
      P.leaves[z].forEach((set, g) => { const px = MID[g ? 2 : 0], G = new THREE.Group(); G.position.set(px, PY, z); const p = [], ix = []; for (const [k, b] of Object.entries(set)) { if (!b.i.length) continue; const q = b.geo(0, 'aRoad'); q.translate(-px, -PY, -z); q.computeBoundingSphere(); const m = new THREE.Mesh(q, city.mats[k]); m.receiveShadow = true; m.castShadow = k === 'solid'; if (k === 'mark') m.renderOrder = 1; G.add(m); if (/^(road|curb|conc)$/.test(k)) { const o = p.length / 3; for (const v of q.attributes.position.array) p.push(v); for (const v of b.i) ix.push(v + o); } } city.group.add(G);
        const B = city.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(px, PY, z)), add = d => city.world.createCollider(d.setCollisionGroups(groups(G_WORLD | G_VIEW, ALL)).setFriction(.7), B); add(RAPIER.ColliderDesc.trimesh(new Float32Array(p), new Uint32Array(ix), 8)); add(RAPIER.ColliderDesc.cuboid(6.9, .22, out).setTranslation(g ? -7 : 7, -PY - .26, 0)); for (const s of [-1, 1]) { add(RAPIER.ColliderDesc.cuboid(6.9, .75, .1).setTranslation(g ? -7 : 7, -PY + .72, s * (out - .1))); add(RAPIER.ColliderDesc.cuboid(6.9, .6, .15).setTranslation(g ? -7 : 7, -PY + .8, s * (H + .52))); } D.leaf.push({ G, B, g }); });
      // gates: striped arms across the lanes that lead on to the bridge, with lamps that blink in turn
      const w = H + .7, geo = new THREE.BoxGeometry(.12, .14, w); geo.translate(0, 0, -w / 2); const N = 8, stripes = []; for (let i = 0; i < N; i++) { const b = new THREE.BoxGeometry(.13, .15, w / N * .98); b.translate(0, 0, -(i + .5) * w / N); stripes.push([b, i % 2 ? 0xe8e6e0 : 0xb01512]); } for (const s of [-1, 1]) for (const d of [-1, 1]) { const x = s < 0 ? 95.6 : 144.6, G = new THREE.Group(); G.position.set(x, 1.45, z + d * (H + 1.05)); const I = new THREE.Group(); I.scale.z = d; for (const [b, c] of stripes) { const m = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); m.castShadow = true; I.add(m); } G.add(I); city.group.add(G); D.arm.push({ I, d }); }
      D.lamps = []; for (const s of [-1, 1]) for (const d of [-1, 1]) for (const u of [-.36, .36]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0x300404 })); m.position.set((s < 0 ? 95.6 : 144.6) + s * .12, 3.3, z + d * (H + 1.05) + u); city.group.add(m); D.lamps.push([m, u > 0]); } this.L.push(D); }
  }
  at(z) { return this.L.find(d => d.z === z); }
  /** may a car or somebody on foot go on to the bridge now? */
  shut(z) { return !!this.at(z)?.st.stop; }
  step(dt, now) { for (const D of this.L) { const s = D.st = drawState(D.z, now); for (const l of D.leaf) { const a = s.up * TOP * (l.g ? -1 : 1), q = l.q ||= new THREE.Quaternion(); q.setFromAxisAngle(V(0, 0, 1), a); l.G.quaternion.copy(q); if (l.a !== a) { l.B.setNextKinematicRotation(q); l.a = a; } } const g = (1 - s.gate) * 1.38; for (const r of D.arm) if (r.a !== g) { r.a = g; r.I.rotation.x = g * r.d; } const blink = Math.floor(now * 2) % 2; for (const [m, u] of D.lamps) m.material.color.setHex(s.warn && u === !!blink ? 0xff2a18 : 0x300404); D.bell = s.warn && s.gate < 1; D.motor = s.up > 0 && s.up < 1; } void dt; }
  sound(S, cam, dt) { this.bt = (this.bt || 0) - dt; if (this.bt > 0) return; this.bt = .42; for (const D of this.L) { const d = Math.hypot(cam.x - 120, cam.z - D.z); if (d > 170) continue; const k = clamp(1 - d / 170, 0, 1) ** 2; if (D.bell) S.burst?.('bandpass', 1650, 1600, 22, .5 * k, .32); if (D.motor) S.burst?.('lowpass', 190, 120, 2, .5 * k, .4); } }
}
