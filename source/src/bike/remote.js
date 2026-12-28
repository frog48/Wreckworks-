// Somebody else's motorcycle: its parts move the way theirs do, and their rider sits, stands, leans and falls off as they do.
import * as THREE from 'three';
import { poseBike } from './rig.js';
import { Rider, holds } from './rider.js';
import { ORIGIN_Y } from '../car.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** the groups that a baked bike's meshes hang in */
export function frameFor(b, g) { const inner = new THREE.Group(); inner.position.y = -ORIGIN_Y; g.add(inner); const hosts = {}, F = b.rig.F, P = { fork: F.at(1, 0), slide: F.at(1, 0), arm: F.piv, shock: b.rig.shockT }; for (const k of ['main', 'fork', 'slide', 'arm', 'shock']) { const h = hosts[k] = { pivot: k === 'main' ? V() : V(...P[k]), group: new THREE.Group(), body: new THREE.Group() }; h.group.position.copy(h.pivot); h.body.position.copy(h.pivot).negate(); h.group.add(h.body); inner.add(h.group); } return { inner, hosts }; }
/** r: a car made by race.make. Gives it a rider */
export function crew(r, color) { const b = r.b; r.rider = new Rider(r.rigs.inner, color); r.rig = { geoB: { F: b.rig.F }, hosts: r.rigs.hosts, body: b.rig.body, wheels: r.stub.wheels.map((w, i) => ({ home: w.home, off: V(), root: r.wheels[i].root, camber: 0, toe: 0 })) }; r.mo = { vy: 0, ay: 0, foot: 0 }; }
export const RIDER = { down: 1, air: 2, wheelie: 4 };
/** s: their latest state. T: where they are and how fast */
export function ride(r, s, T, dt, world, scene, spin, fx) {
  const F = r.rig.geoB.F, m = r.mo, k = Math.min(1, dt * 18), hub = m.hub ||= [s.hub[0], s.hub[1]]; for (const i of [0, 1]) hub[i] += (s.hub[i] - hub[i]) * k; poseBike(r.rig, r.steer || 0, hub[0] / F.a[1], hub[1]); r.wheels.forEach((w, i) => { w.spin.rotation.z = -spin[i]; });
  const f = Math.round(s.mud * 255), R = r.rider, q = r.g.quaternion, fwd = V(1, 0, 0).applyQuaternion(q), right = V(0, 0, 1).applyQuaternion(q), lean = Math.asin(clamp(right.y, -1, 1)), pitch = Math.asin(clamp(fwd.y, -1, 1));
  if (f & RIDER.down) { if (!R.loose && r.g.visible) { R.fall(world, scene, T.v.clone(), V(...s.w), r.g.position.clone(), V(0, .8, 0)); } if (R.loose) { m.acc = Math.min(.1, (m.acc || 0) + dt); R.away = R.pos.distanceTo(r.g.position); while (m.acc >= 1 / 60) { m.acc -= 1 / 60; R.step(1 / 60); } R.follow(dt); } return; }
  if (R.loose) R.mount(r.rigs.inner); m.ay = m.ay * .8 + .2 * ((T.v.y - m.vy) / Math.max(.004, dt)); m.vy = T.v.y; const sp = T.v.x * fwd.x + T.v.z * fwd.z; if (Math.abs(sp) > 2 && Math.abs(lean) > .02) m.foot = lean > 0 ? 0 : 1; const dab = clamp(1 - (Math.abs(sp) - .6) / 1.6, 0, 1);
  R.update(Math.min(dt, .05), { ...holds(r.rig.body, F, r.steer || 0, r.b.rig.at.pegs, r.rig.hosts.fork.pivot), seat: r.b.rig.at.seat, steer: r.steer || 0, lean, speed: sp, rx: s.hub[2], air: !!(f & RIDER.air), rough: s.slip[2], gas: s.gas, brake: s.brake, dab, foot: m.foot, wheelie: !!(f & RIDER.wheelie), pitch, ay: m.ay, ground: [0, 0] }); void fx;
}
export function leave(r) { if (!r.rider) return; if (r.rider.loose) r.rider.mount(r.rigs.inner); r.rider.g.parent?.remove(r.rider.g); r.rider = null; }
/** what my own bike says about its rider, in the spare numbers of a packet */
export const extra = (veh, play) => ({ hub2: veh.rx || 0, slip2: Math.min(20, play.rough || 0), mud: ((play.crashed ? RIDER.down : 0) | (veh.airT > .08 ? RIDER.air : 0) | (veh.wheelie > .15 ? RIDER.wheelie : 0)) / 255 });
