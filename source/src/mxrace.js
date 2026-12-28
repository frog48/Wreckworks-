// Motocross racing: what is different from a car race. The riders sit on the same bikes the player rides, moved by the same sums, with nothing to hold
// them on the track; they fall off, lie there for a moment, pick the bike up and carry on. Also the gate that only lets dirt bikes in.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Brain } from './mxbrain.js';
import { ride as poseRider, RIDER } from './bike/remote.js';
import { props } from './bike/ride.js';
import { ORIGIN_Y } from './car.js';
import { groups, G_WORLD, G_CAR, G_NPC } from './layers.js';
import { COURSES, gridOf } from './net/rules.js';
import { MXF, clamp, ss } from './net/mxtrack.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rand = (a, b) => a + Math.random() * (b - a), G = 9.81;
export const MXC = COURSES.motocross, inMX = (x, z, m = 0) => x > MXF.x - m && x < MXF.x + MXF.L + m && z > MXF.z - m && z < MXF.z + MXF.L + m;
/** each kind of rider: skill, nerve, how often it goes wrong, how far out in the bends he likes to run */
const KIND = { pro: [.92, .6, .010, .2], hot: [.88, 1, .032, .5], new: [.38, .2, .05, 0], wild: [.78, .95, .055, .8], lax: [.68, .6, .07, .3], safe: [.66, .2, .012, .1] }, LEVEL = { .84: [.74, 1.4], .95: [.92, 1], 1.03: [1.05, .6] };
export function rider(lv, level = 1) { const [s, n, p, l] = KIND[lv.id] || KIND.lax, [k, q] = [[.74, 1.4], [.92, 1], [1.05, .6]][level] || [1, 1]; return { skill: clamp(s * k + rand(-.04, .04), .25, 1), nerve: clamp(n * (.8 + .2 * k), 0, 1), slip: p * q, lane: l }; } void LEVEL;
/** where the n-th gate stands, and which way it faces */
export const gridSpot = (id, i) => { const g = gridOf(id)[i]; if (g.u === undefined) return null; return { x: MXF.x + g.u, z: MXF.z + g.v, tx: -1, tz: 0 }; };
/** a bot that sits on a motorcycle: give its body the slippery frame and its wheels a memory of their own */
export function mount(R, r, level) { r.stub.geoB = { F: r.b.rig.F }; r.tw = [0, 1, 2, 3].map(() => ({ clog: 0, sink: 0, acc: 0, wet: 0, soft: 0, slip: 0 })); r.brain = new Brain(R.city.plan.mx, MXC.get(), rider(r.lv, level)); r.veh.ground = R.ground; r.veh.surface = (p, i, f, ax, dt) => R.soilTire(r, i, p, r.veh.w[i], r.b.spec, ax, f, dt); r.veh.assists = true; skid(r, .03); r.down = 0; r.falls = 0; }
const skid = (r, f) => { for (const c of r.hull) { c.setFriction(f); c.setFrictionCombineRule(f < .1 ? RAPIER.CoefficientCombineRule.Min : RAPIER.CoefficientCombineRule.Average); } };
/** what he does with his hands this step */
export function think(R, r, dt) {
  const b = r.brain, v = r.veh, go = R.state === 'run' && R.clock > r.react || R.state === 'done'; if (r.down) return { gas: 0, brake: 0, steer: 0, hand: 0 }; if (!go) return { gas: R.state === 'count' && R.goAt - R.cd < 1.6 ? .5 : 0, brake: 0, steer: 0, hand: 1, back: 0 };
  // out of the gate: ten bikes side by side squeeze into the first straight
  const u = r.pos.x - MXF.x, w = r.pos.z - MXF.z; if (!r.joined) { if (u < 226 || Math.abs(w - 322) > 14 || u > 320) r.joined = 1; else { const lane = w - 322, t = clamp((u - 226) / 80, 0, 1), goal = clamp(r.lane0 ?? (r.lane0 = lane), -8, 8) * (.42 + .58 * t), hold = R.field.some(o => o !== r && o.pos && !o.down && o.pos.x < r.pos.x - .3 && r.pos.x - o.pos.x < 2.6 && Math.abs(o.pos.z - r.pos.z) < .75), aim = Math.atan2(-(goal - lane), -12), al = Math.atan2(Math.sin(aim - r.yaw), Math.cos(aim - r.yaw)); return { gas: hold ? .45 : 1, brake: 0, steer: clamp(al * 1.4 - (v.lean || 0) * .6, -.35, .35), hand: 0, back: 0, fore: 0 }; } }
  const early = r.lap <= 1 && r.s < 330 && r.s > 90, cap = r.done ? 9 : early && r.s > 225 ? 8.4 + 1.6 * r.brain.lv.nerve : early && r.s > 175 ? 13.5 : undefined, I = b.think({ s: r.s, lat: r.lat, x: r.pos.x, z: r.pos.z, yaw: r.yaw, v: v.speed, veh: v, r, cap }, R.net ? R.net.near : R.field, dt); r.errs = b.errs || 0;
  // going nowhere: he gets off, turns the bike round and gets on again
  r.stuck = Math.abs(v.speed) < 1.1 ? (r.stuck || 0) + dt : Math.max(0, (r.stuck || 0) - dt * 3); if (r.stuck > 3.4) { r.stuck = 0; r.lost_ = (r.lost_ || 0) + 1; getUp(R, r, r.lost_ > 1); } if (Math.abs(v.speed) > 7) r.lost_ = 0; return I;
}
/** after the step: did he stay on? */
export function after(R, r, dt) {
  const v = r.veh; r.grace = Math.max(0, (r.grace || 0) - dt); if (r.down) { r.down += dt; v.down = true; const slow = r.v < 1.2; if (r.down > r.lie && slow || r.down > 9) getUp(R, r); return; } if (r.grace) { v.fell = null; return; }
  if (v.fell) fall(R, r, v.fell.why);
}
export function fall(R, r, why, vel) { if (r.down) return; const v = r.veh, l = V().copy(r.B.linvel()); r.down = .001; r.lie = rand(2.2, 4.2); r.falls++; r.why = why; (r.log ||= []).push(why + "@" + Math.round(r.s) + (r.lap ? "" : "start")); r.fallV = vel || l.clone(); r.fallW = V().copy(r.B.angvel()); v.down = true; v.dead = true; v.fell = null; props(v, r.b.spec, ORIGIN_Y, false); skid(r, .42); if (R.state === 'run' && r.dist < 260) R.tell(`${r.name} went down`, 2); if (r.dist < 90) for (let i = 0; i < 8; i++) R.fx.smoke.add(r.pos.clone().add(V(rand(-.8, .8), -.2, rand(-.8, .8))), l.clone().multiplyScalar(.3).add(V(0, .8, 0)), { life: 1 + Math.random(), s0: .2, s1: 1.3, a: .24, c: [.34, .26, .18], drag: 1.6, up: .2 }); }
/** the bike is stood up where it lies, or at the edge of the track if it ended far from it */
export function getUp(R, r, back) {
  const L = R.city.plan.mx, w = L.R.w, p = r.B.translation(), far = Math.abs(r.lat) > w + 7 || r.d > 24 || !inMX(p.x, p.z), q = L.spot(r.s + (back ? 4 + 5 * (r.lost_ || 1) : 0), far || back ? clamp(r.lat, -w * .6, w * .6) : r.lat), at = far || back ? q : { x: p.x, z: p.z }, y = (R.ground(at.x, at.z)?.y(at.x, at.z) ?? 0) + .62, yaw = q.yaw, k = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw); if (r.rider?.loose) r.rider.mount(r.rigs.inner);
  r.B.setTranslation({ x: at.x, y, z: at.z }, true); r.B.setRotation(k, true); r.B.setLinvel({ x: 0, y: 0, z: 0 }, true); r.B.setAngvel({ x: 0, y: 0, z: 0 }, true); r.down = 0; r.grace = 1.0; r.veh.dead = false; props(r.veh, r.b.spec, ORIGIN_Y, true); skid(r, .03); R.inSpec(r, () => r.veh.reset()); r.veh.down = false; r.fresh_ = 2; r.lv0.set(0, 0, 0); r.p0.set(at.x, y, at.z); r.q0.copy(k); r.hint = -1; r.joined = r.joined || r.pos.x < MXF.x + 226;
}
/** a knock: hard enough and he is off */
export function knock(R, r, dv, s) { if (dv.y > 1.4) { const l = r.B.linvel(); r.B.setLinvel({ x: l.x, y: l.y - (dv.y - 1.2) * .85, z: l.z }, true); } if (r.down || r.grace) return; const n = dv.clone().applyQuaternion(r.q_.clone().invert()).normalize(), lim = Math.abs(n.y) > .75 ? 11 : Math.abs(n.z) > .6 ? 5.0 : 6.4; if (s > lim) fall(R, r, 'hit', V().copy(r.B.linvel())); }
/** one picture of him */
export function draw(R, r, dt, blend) {
  const v = r.veh, W = v.w, far = r.dist > 230, near = r.dist < 110; r.wheels.forEach(w => { w.root.visible = !far; }); if (far) { if (r.rider.loose) r.rider.mount(r.rigs.inner); r.rider.visible = false; return; } r.rider.visible = !(r.down && !near && !r.rider.loose); if (r.down && !near && !r.rider.loose) return;
  const L = V().copy(r.B.linvel()), was = r.vy_ ?? L.y; r.vy_ = L.y; r.rough = (r.rough || 0) + (Math.min(2, Math.max(Math.abs(W[0].x - W[0].px), Math.abs(W[1].x - W[1].px)) * 60) - (r.rough || 0)) * Math.min(1, dt * 6); void was; void blend; r.steer = v.steer;
  poseRider(r, { hub: [W[0].hub - r.stub.wheels[0].home.y, W[1].hub - r.stub.wheels[1].home.y, v.rx || 0, 0], mud: ((r.down ? RIDER.down : 0) | (v.airT > .08 ? RIDER.air : 0) | (v.wheelie > .15 ? RIDER.wheelie : 0)) / 255, w: r.fallW ? r.fallW.toArray() : [0, 0, 0], slip: [0, 0, r.rough, 0], gas: v.throttle || 0, brake: v.brakeP || 0 }, { v: r.down && r.fallV ? r.fallV : L }, dt, R.world, R.scene, W.map(s => s.spin), R.fx); if (!r.down) r.fallW = null;
}

/** the same, for the other players' screens */
export const wire = r => { const W = r.veh.w, h = r.stub.wheels; return { hub: [W[0].hub - h[0].home.y, W[1].hub - h[1].home.y, r.veh.rx || 0, 0], om: [W[0].omega, W[1].omega, 0, 0], slip: [W[0].slip || 0, W[1].slip || 0, r.rough || 0, 0], mud: ((r.down ? RIDER.down : 0) | (r.veh.airT > .08 ? RIDER.air : 0) | (r.veh.wheelie > .15 ? RIDER.wheelie : 0)) / 255 }; };

/** the starting gate and the barrier at the entrance */
export class MXGate {
  /** o: scene world plan city soilY tell sound inBike() place car() */
  constructor(o) {
    Object.assign(this, o); const S = this.plan.mxStart, g = this.group = new THREE.Group(); this.scene.add(g); const m = new THREE.MeshStandardMaterial({ color: 0xd9d6c8, roughness: .5, metalness: .3 }), n = new THREE.MeshStandardMaterial({ color: 0xc8480a, roughness: .55 }); this.bars = Array.from({ length: S.n }, (_, i) => { const p = new THREE.Group(); p.position.set(S.x, S.y + .04, S.z + (i - (S.n - 1) / 2) * S.w); for (const y of [.12, .34, .56]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .06, S.w - .16), y > .5 ? n : m); b.position.y = y; b.castShadow = true; p.add(b); } for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .6, .05), m); b.position.set(0, .3, s * (S.w / 2 - .1)); p.add(b); } g.add(p); return p; }); this.a = 1;
    // a boom across the entrance. It is solid only for cars, and it lifts for a bike
    const E = this.plan.mxGate; this.boom = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(E.x, .95, E.z + s * 7.7); for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.09, .14, 1), k % 2 ? n : m); b.position.set(0, 0, -s * (k + .5)); b.castShadow = true; p.add(b); } this.scene.add(p); return { p, s }; }); this.open = 0; this.body = this.world.createCollider(RAPIER.ColliderDesc.cuboid(.25, 1.6, 7.6).setTranslation(E.x, 1.4, E.z).setCollisionGroups(groups(G_WORLD, G_CAR | G_NPC))); this.t = 0;
  }
  /** me: where the player is. bike: is he on a dirt bike */
  step(dt, me, bike, state) {
    const E = this.plan.mxGate, d = Math.hypot(me.x - E.x, me.z - E.z); this.body.setEnabled(!bike); const want = bike && d < 34 ? 1 : 0; this.open += clamp(want - this.open, -dt * .9, dt * 1.5); const s = $('mxOnly'), show = !bike && (d < 34 || inMX(me.x, me.z, 4)); if (s.hidden === show) { s.hidden = !show; if (show) this.sound?.tone?.(300, .25); }
    // however a car got inside, it is put back outside the gate
    if (!bike && inMX(me.x, me.z, -4)) { this.t += dt; if (this.t > .25 && state === 'drive') { this.t = 0; this.place(E.x + 26, .72, E.z + 1, 0); this.tell('Hollow Creek MX is for dirt bikes only', 5); } } else this.t = 0;
  }
  frame(dt, race) { const up = race.mx && /count|grid|load/.test(race.state) ? 1 : 0; this.a += (up - this.a) * Math.min(1, dt * (up ? 4 : 20)); for (const b of this.bars) b.rotation.z = (1 - this.a) * 1.5; for (const q of this.boom) q.p.rotation.x = q.s * ss(0, 1, this.open) * 1.35; }
}
const $ = id => document.getElementById(id); void G;
