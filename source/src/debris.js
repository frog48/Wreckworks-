// Detached bricks and clumps: rigid bodies built from the car's own geometry, with limits.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { groups, G_WORLD, G_CAR, G_DEB, G_PROP } from './layers.js';
import { ORIGIN_Y } from './car.js';

const rand = (a, b) => a + Math.random() * (b - a);
const MUD = new THREE.Color(.075, .046, .026), DENSITY = 240, LIFETIME = 180;     // seconds on the ground before clean-up

export class Debris {
  constructor(scene, world, low) {
    this.low = low; this.maxLive = low ? 80 : 220; this.maxMeshes = low ? 170 : 700; this.perStep = low ? 26 : 90; this.base = [this.maxLive, this.maxMeshes]; this.wait = [];
    if (low) this.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide });
    this.scene = scene; this.world = world; this.list = []; this.handles = new Set(); this.onHit = null; }

  /** big pieces first; the rest follow over the next few frames, carried along to where they would have been */
  queue(car, groups, ctx) { groups.sort((a, b) => b.length - a.length).forEach(g => this.wait.push({ car, g, ctx, t: 0 })); }
  flush(bricks = 1e9) { let n = 0; for (let used = 0; n < this.wait.length && (used += this.wait[n].g.length, n === 0 || used <= bricks); ) n++; for (const w of this.wait.splice(0, n)) this.spawn(w.car, w.g, w.t ? { ...w.ctx, pos: w.ctx.pos.clone().addScaledVector(w.ctx.vel, w.t * .5) } : w.ctx); }

  spawn(car, group, ctx) {
    // bake where the part is right now (an open door, a raised lamp) into its shape
    const still = new THREE.Matrix4(), v3 = new THREE.Vector3();
    group = group.map(p => {
      if (!p.pose || p.pose.equals(still)) return p; const cur = p.cur.map(a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { v3.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(p.pose); o[i] = v3.x; o[i + 1] = v3.y; o[i + 2] = v3.z; } return o; });
      const r = new THREE.Quaternion().setFromRotationMatrix(p.pose).multiply(new THREE.Quaternion(...p.quat)); return { ...p, cur, c: p.c.clone().applyMatrix4(p.pose), quat: [r.x, r.y, r.z, r.w] };
    });
    const mud = car.dirt?.car === car ? car.dirt : null, slot = new Map(); if (mud?.on && !this.low) for (const p of group) slot.set(p.i, mud.drop(p));
    const c = new THREE.Vector3(); group.forEach(p => c.add(p.c)); c.divideScalar(group.length);
    const root = new THREE.Group(), by = new Map();
    for (const p of group) p.subs.forEach((s, k) => { if (!by.has(s.m)) by.set(s.m, []); by.get(s.m).push([p, p.cur[k], s.idx, null, s]); });
    if (this.low) { const all = [...by.entries()].flatMap(([m, l]) => l.map(x => { const q = car.model.dead[m].userData.flat || car.model.dead[m].color, v = mud?.on ? mud.level(x[0].i) : 0; return [x[0], x[1], x[2], v > .1 ? q.clone().lerp(MUD, Math.min(1, v * 1.1)) : q]; })); by.clear(); by.set(-1, all); }
    for (const [m, list] of by) {
      let nv = 0, ni = 0; for (const [, pos, idx] of list) { nv += pos.length / 3; ni += idx.length; }
      const P = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni), Q = slot.size && m >= 0 ? new Float32Array(nv * 2) : null; let v = 0, i = 0;
      for (const [p, pos, idx, col, s] of list) {
        if (Q) { const a = car.hosts[p.hk].bufs.get(s.m).g.attributes.aDb.array, id = slot.get(p.i); for (let k = 0; k < pos.length / 3; k++) { Q[(v + k) * 2] = id; Q[(v + k) * 2 + 1] = a[(s.v0 + k) * 2 + 1]; } }
        for (let k = 0; k < pos.length; k += 3) { P[v * 3 + k] = pos[k] - c.x; P[v * 3 + k + 1] = pos[k + 1] - c.y; P[v * 3 + k + 2] = pos[k + 2] - c.z; }
        const f = p.tint * (p.shade || 1); if (col) for (let k = 0; k < pos.length; k += 3) { C[v * 3 + k] = col.r * f; C[v * 3 + k + 1] = col.g * f; C[v * 3 + k + 2] = col.b * f; } else C.fill(f, v * 3, v * 3 + pos.length);
        for (let k = 0; k < idx.length; k++) I[i++] = idx[k] + v;
        v += pos.length / 3;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); if (Q) g.setAttribute('aDb', new THREE.BufferAttribute(Q, 2)); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, m < 0 ? this.paint : car.model.dead[m]); mesh.castShadow = !this.low || group.length > 5; mesh.receiveShadow = true; root.add(mesh);
    }
    // colliders: the brick boxes themselves for small clumps, merged cells for big ones
    let boxes;
    if (group.length <= (this.low ? 6 : 14)) boxes = group.map(p => ({ h: p.half, p: p.c.clone().sub(c), q: { x: p.quat[0], y: p.quat[1], z: p.quat[2], w: p.quat[3] } }));
    else {
      let cell = .3, cells;
      do {
        cells = new Map();
        for (const p of group) {
          const key = [p.c.x, p.c.y, p.c.z].map(v => Math.floor(v / cell)).join();
          let b = cells.get(key); if (!b) cells.set(key, b = new THREE.Box3());
          const r = Math.max(p.half[0], p.half[1], p.half[2]) * .55;
          b.expandByPoint(p.c.clone().addScalar(r)); b.expandByPoint(p.c.clone().addScalar(-r));
        }
        cell *= 1.35;
      } while (cells.size > (this.low ? 8 : 18));
      boxes = [...cells.values()].map(b => { const s = b.getSize(new THREE.Vector3()).multiplyScalar(.5); return { h: [s.x, s.y, s.z], p: b.getCenter(new THREE.Vector3()).sub(c) }; });
    }
    const world = c.clone(); world.y -= ORIGIN_Y; world.applyQuaternion(ctx.q).add(ctx.pos);
    world.y = Math.max(world.y, .08);
    // carry the car's momentum at that point, plus a kick away from the hit
    const r = world.clone().sub(ctx.pos), vel = ctx.ang.clone().cross(r).add(ctx.vel);
    const away = world.clone().sub(ctx.point); if (away.lengthSq() < 1e-4) away.set(0, 1, 0); away.normalize();
    const kick = Math.min(4.2, ctx.s * .15) / Math.sqrt(Math.sqrt(group.length));
    vel.multiplyScalar(rand(.75, 1.05)).addScaledVector(away, kick * rand(.5, 1.2)).addScaledVector(ctx.push, -kick * .25);
    vel.y += kick * rand(.15, .6);
    const spin = Math.min(11, ctx.s * .5) / group.length ** .4;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(world.x, world.y, world.z).setRotation(ctx.q)
      .setLinvel(vel.x, vel.y, vel.z).setAngvel({ x: rand(-spin, spin), y: rand(-spin, spin), z: rand(-spin, spin) })
      .setAngularDamping(.25).setLinearDamping(.05).setCcdEnabled(Math.abs(vel.length()) > 18));
    const colliders = boxes.map(b => {
      const d = RAPIER.ColliderDesc.cuboid(Math.max(.015, b.h[0]), Math.max(.015, b.h[1]), Math.max(.015, b.h[2])).setTranslation(b.p.x, b.p.y, b.p.z)
        .setFriction(.75).setRestitution(.28).setDensity(DENSITY).setCollisionGroups(groups(G_DEB, this.low ? G_WORLD | G_PROP : G_WORLD | G_PROP | G_DEB));
      if (b.q) d.setRotation(b.q);
      const col = this.world.createCollider(d, body); this.handles.add(col.handle); return col;
    });
    root.position.copy(world); root.quaternion.copy(ctx.q); this.scene.add(root);
    this.list.push({ root, body, colliders, n: group.length, age: 0, rest: 0, vy: 0, mass: body.mass(), ghost: true, pieces: group, c, car, plan: car.plan_, v: vel.clone(), gen: ctx.gen || 0 });
  }

  /** a landed or struck chunk comes apart along its own brick connections */
  split(d, hit) {
    if (d.whole || d.plan !== d.car.plan_) return false;      // broken off a car that has been swapped since: its plan is gone
    const B = d.car.bonds, inside = new Map(d.pieces.map(p => [p.i, p])), nm = new THREE.Vector3().randomDirection(), k = Math.min(.6, hit * .035), seen = new Set(), out = [];
    d.cut ||= new Set(); for (const p of d.pieces) for (const b of d.car.adj[p.i]) { const o = inside.get(B[b].a === p.i ? B[b].b : B[b].a); if (!o || !B[b].ok) continue; if ((p.c.clone().sub(d.c).dot(nm) > 0) !== (o.c.clone().sub(d.c).dot(nm) > 0) || (p.i < o.i && Math.random() < k)) d.cut.add(b); }
    for (const p of d.pieces) { if (seen.has(p.i)) continue; const g = [], st = [p]; seen.add(p.i); while (st.length) { const x = st.pop(); g.push(x); for (const b of d.car.adj[x.i]) { if (!B[b].ok || d.cut.has(b)) continue; const o = inside.get(B[b].a === x.i ? B[b].b : B[b].a); if (o && !seen.has(o.i)) { seen.add(o.i); st.push(o); } } } out.push(g); }
    if (out.length < 2) return false; const t = new THREE.Vector3().copy(d.body.translation()), q = new THREE.Quaternion().copy(d.body.rotation()), v = new THREE.Vector3().copy(d.body.linvel()), w = new THREE.Vector3().copy(d.body.angvel()), pos = t.clone().sub(d.c.clone().setY(d.c.y - ORIGIN_Y).applyQuaternion(q));
    const ctx = { pos, q, ang: w, vel: v.sub(w.clone().cross(t.clone().sub(pos))), point: t.clone().setY(t.y - .2), push: new THREE.Vector3(0, -1, 0), s: Math.min(9, hit), gen: d.gen + 1 }; d.dead = true; out.sort((a, b) => b.length - a.length).slice(0, 14).forEach(g => this.spawn(d.car, g.map(p => ({ ...p, pose: null })), ctx)); this.splits = (this.splits || 0) + 1; return true;
  }

  freeze(d) { if (!d.body) return; d.colliders.forEach(c => this.handles.delete(c.handle)); this.world.removeRigidBody(d.body); d.body = null; }
  remove(d) { this.freeze(d); this.scene.remove(d.root); if (!d.shared) d.root.traverse(m => m.geometry?.dispose()); }

  /** bricks in the water: plastic, foam and tires ride the waves, steel goes down */
  float(d, t, v, dt) {
    if (d.buoy === undefined) { const P = d.pieces || [], iron = P.filter(p => /engine|frame|trans|suspen|brake|exhaust|axle|drive|mech|diff|radiator|skid|bumper_bar|winch/i.test(p.a + p.n)).length; d.buoy = P.length ? iron / P.length > .4 ? .16 : 1.5 + Math.random() * .7 : d.mass < 16 ? 1.9 : 1.35; this.water.rip.push(t.x, t.z, 1.1, -Math.min(6, Math.abs(v.y)) * .28, .15); d.body.setGravityScale(1, true); d.spin = (Math.random() - .5) * .5; }
    if (!d.body.isEnabled()) d.body.setEnabled(true); const S = this.slope ||= {}, y = this.water.heightAt(t.x, t.z, S), r = .16 + Math.min(.3, Math.cbrt(d.n) * .05), dip = Math.max(0, Math.min(1, (y - t.y + r) / (2 * r))); d.wetT = (d.wetT || 0) + dt; const soak = d.wetT > 45 ? Math.max(.3, 1 - (d.wetT - 45) / 40) : 1, h = Math.min(dt, .05), k = Math.exp(-h * 2.6 * dip), a = 9.81 * dip * d.buoy * soak;
    d.body.setLinvel({ x: (v.x - S.x * 9.81 * dip * h * .6) * k, y: Math.max(-1.4 - 6 * (1 - dip), v.y + a * h) * Math.exp(-h * 3.2 * dip), z: (v.z - S.z * 9.81 * dip * h * .6) * k }, true); if (dip > .1) { const w = d.body.angvel(), q = Math.exp(-h * 1.8); d.body.setAngvel({ x: w.x * q - S.z * h * 2, y: w.y * q + d.spin * h, z: w.z * q + S.x * h * 2 }, true); } if (y - t.y > 9) d.rest = LIFETIME + 1; else d.rest = 0;
  }
  update(dt, carPos, camPos) {
    for (const w of this.wait) w.t += dt; if (this.wait.length) this.flush(this.perStep);
    const broken = [];
    for (const d of this.list) {
      d.age += dt; if (!d.body) { d.rest += dt; continue; }
      const t = d.body.translation(), v = d.body.linvel(), from = d.spot ||= { x: t.x, y: t.y, z: t.z }, moving = Math.hypot(t.x - from.x, t.y - from.y, t.z - from.z) > (d.rest > 15 ? .8 : .08); if (moving) d.spot = { x: t.x, y: t.y, z: t.z };
      if (d.pieces && d.n > 1 && d.v && d.age > .12) { const j = Math.hypot(v.x - d.v.x, v.y - d.v.y, v.z - d.v.z); if (j > 4.6 + d.gen * 1.3 && Math.random() < .7) broken.push([d, j]); } if (d.v) d.v.copy(v);
      if (!d.calm && d.age > 9) { d.calm = true; d.body.setLinearDamping(1.2); d.body.setAngularDamping(3); }      // heaps stop fidgeting
      if (d.rest > (d.n < 4 ? .6 : 1.5) && !d.body.isSleeping() && Math.hypot(v.x, v.y, v.z) < .4) d.body.sleep();
      // the clean-up clock only runs while a piece is lying still
      d.rest = moving ? 0 : d.rest + dt; if (d.vy < -1.3 && v.y > d.vy * .45 && this.onHit) this.onHit(d.mass, -d.vy, t); d.vy = v.y;
      if (t.y < -.06 && this.water && this.water.toShore(t.x, t.z) > .1) { if (t.y < this.water.heightAt(t.x, t.z) + .5) this.float(d, t, v, dt); d.root.position.copy(d.body.translation()); d.root.quaternion.copy(d.body.rotation()); continue; }
      if (t.y < -.06) { d.body.setTranslation({ x: t.x, y: .06, z: t.z }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
      const far = Math.min(Math.hypot(t.x - carPos.x, t.z - carPos.z), Math.hypot(t.x - camPos.x, t.z - camPos.z));
      const enabled = far < 45 || !d.body.isSleeping(); if (d.body.isEnabled() !== enabled) d.body.setEnabled(enabled);
      // once clear of the car, debris can be run over and pushed around
      if (d.ghost && d.age > .5 && Math.hypot(t.x - carPos.x, t.z - carPos.z) > 3.1) { d.ghost = false; d.colliders.forEach(c => c.setCollisionGroups(groups(G_DEB, this.low ? G_WORLD | G_PROP | G_CAR : G_WORLD | G_PROP | G_DEB | G_CAR))); }
      d.root.position.copy(t); d.root.quaternion.copy(d.body.rotation());
    }
    let done = 0; for (const [d, j] of broken.sort((a, b) => b[0].n - a[0].n)) if (done < 4 && this.split(d, j)) done++; if (done) { this.list.filter(d => d.dead).forEach(d => this.remove(d)); this.list = this.list.filter(d => !d.dead); }
    // performance limits: oldest settled single bricks lose physics first, then disappear
    let live = this.list.reduce((n, d) => n + (d.body ? 1 : 0), 0);
    if (live > this.maxLive) for (const d of this.list) { if (live <= this.maxLive) break; if (d.body && d.n < 4 && d.rest > .5) { this.freeze(d); live--; } }
    const old = this.list.filter(d => d.rest > LIFETIME); if (old.length) { old.forEach(d => this.remove(d)); this.list = this.list.filter(d => d.rest <= LIFETIME); }
    while (this.list.length > this.maxMeshes) { let k = this.list.findIndex(d => d.n === 1); this.remove(this.list.splice(k < 0 ? 0 : k, 1)[0]); }
  }

  clear() { this.wait = []; this.list.forEach(d => this.remove(d)); this.list = []; }
}
