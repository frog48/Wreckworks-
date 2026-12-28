// The player at the wheel: the same jointed figure that rides the dirt bikes, sitting in the car. How he braces, steers and works the pedals comes from
// the driver's own sums; here those movements are put on the figure. In a crash that is bad enough he goes out through the glass and becomes loose parts.
import * as THREE from 'three';
import { Driver } from './driver.js';
import { Rider, LEN, PARTS } from './bike/rider.js';
import { ORIGIN_Y } from './car.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = r => new THREE.Quaternion().copy(r), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = id => document.getElementById(id), MPH = 2.23694;
const put = (o, at, y, z) => { y = y.normalize(); z = z.clone().addScaledVector(y, -z.dot(y)).normalize(); o.position.copy(at); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };
let WEB = null;
/** a belt over the outer shoulder to the buckle, and one across the lap. side: the door is there */
function belt(side) {
  WEB ||= new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: .85, side: THREE.DoubleSide }); const p = [], ix = [], strip = (A, w) => { const o = p.length / 3; A.forEach(([x, y, z], i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = d.cross(V(1, 0, 0)).normalize().multiplyScalar(w / 2); p.push(x, y + n.y, z + n.z, x, y - n.y, z - n.z); if (i) { const k = o + i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); };
  strip([[-.12, .47, side * .15], [.02, .45, side * .125], [.115, .36, side * .09], [.142, .22, side * .02], [.135, .08, -side * .07], [.06, -.03, -side * .17]], .05); strip([[-.02, -.03, side * .19], [.10, .02, side * .13], [.14, .03, 0], [.10, .02, -side * .13], [-.02, -.03, -side * .19]], .05); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, WEB); m.castShadow = false; return m;
}
export class Pilot extends Driver {
  constructor(parent, color = 'red') { super(parent, true); this.rider = new Rider(this.g, color); const r = this.rider, n = this.neck; this.neck = new Proxy(n, { get: (t, k) => { const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; }, set: (t, k, v) => { t[k] = v; if (k === 'visible') r.headOff(!v); return true; } }); }
  wear(c) { this.rider.wear(c); }
  get loose() { return this.rider?.loose; }
  reset() { super.reset(); if (this.rider?.loose) this.rider.mount(this.g); }
  update(dt, c) {
    const R = this.rider; if (R.loose) { if (this.strap) this.strap.visible = false; R.follow(dt); return; } if (!this.strap) { this.strap = belt(this.g.position.z > 0 ? 1 : -1); R.s.torso.add(this.strap); } this.strap.visible = true; super.update(dt, c); const S = R.s, T = this.torso, tq = T.quaternion, up = V(0, 1, 0).applyQuaternion(tq), side = V(0, 0, 1).applyQuaternion(tq), H = T.position.clone().add(V(.012, -.012, 0));
    put(S.torso, H.clone().addScaledVector(up, .045), up.clone(), side); put(S.pelvis, H, up.clone().multiplyScalar(.6).add(V(.10, .4, 0)), side); const nk = V(.004, LEN.to, 0).applyQuaternion(S.torso.quaternion).add(S.torso.position); S.head.position.copy(nk).addScaledVector(up, -.040).add(V(.012, 0, 0)); S.head.quaternion.copy(tq).multiply(this.neck.quaternion);
    const bend = (a, b, d, f) => { const n = V().crossVectors(b.clone().sub(a), d.clone().sub(b)); return n.lengthSq() < 1e-7 ? V(0, 0, f) : n.normalize(); };
    this.arms.forEach((a, i) => { const L = i ? 'R' : 'L', sh = V(0, .385, a.s * .178).applyQuaternion(S.torso.quaternion).add(S.torso.position), hq = a.hand.quaternion, x = V(1, 0, 0).applyQuaternion(hq), palm = a.hand.position.clone().addScaledVector(x, .038).add(V(0, .012, 0)), w = palm.clone().addScaledVector(x, -.052), [E, W] = R.solve(sh, w, LEN.ua, LEN.fa, V(-.22, -1, a.s * .62)), n = bend(sh, E, W, 1); put(S['ua' + L], sh, sh.clone().sub(E), n); put(S['fa' + L], E, E.clone().sub(W), n); const h = S['ha' + L]; h.position.copy(palm); h.quaternion.copy(hq); });
    this.legs.forEach((l, i) => { const L = i ? 'R' : 'L', hip = V(0, -.022, l.s * .088).applyQuaternion(S.pelvis.quaternion).add(H), ank = l.foot.position.clone().add(V(-.012, .012, 0)), [K, A] = R.solve(hip, ank, LEN.th, LEN.sh, V(-.05, 1, l.s * .10)), n = bend(hip, K, A, -1).negate(); put(S['th' + L], hip, hip.clone().sub(K), n); put(S['sh' + L], K, K.clone().sub(A), n); const t = l.foot.rotation.z * .82, f = S['ft' + L], toe = V(Math.cos(t), Math.sin(t), l.s * .06).normalize(), z = V().crossVectors(toe, V(-Math.sin(t), Math.cos(t), 0)).normalize(); f.position.copy(A); f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(toe, V().crossVectors(z, toe), z)); });
  }
}

/** which way out, and how the glass there is called */
const PANE = { front: [/Windshield/, V(1, .34, 0)], rear: [/Rear_Glass/, V(-1, .30, 0)], left: [/Left.*Glass/, V(.1, .22, -1)], right: [/Right.*Glass/, V(.1, .22, 1)] };
export class Eject {
  /** o: pilot car chassis veh world scene state SPEC cfg sound fx water repair upright toRoad play say send */
  constructor(o) { Object.assign(this, o); this.t = 0; this.out = false; this.spin = 0; for (const [id, f] of [['cBack', () => this.again()], ['cFix', () => this.again(true)], ['cRoad', () => this.again(true, true)]]) { const was = $(id).onclick; $(id).onclick = e => this.out ? f() : was?.(e); } }
  /** each step, before the crash is worked out: how far the car has rolled over */
  step(dt) {
    const q = Q(this.chassis.rotation()), up = V(0, 1, 0).applyQuaternion(q), w = V().copy(this.chassis.angvel()), roll = Math.abs(w.dot(V(1, 0, 0).applyQuaternion(q))); this.spin = up.y < .55 || this.spin > .6 ? this.spin + roll * dt : 0; if (up.y > .9 && roll < .6) this.spin = Math.max(0, this.spin - dt * 3);
    if (!this.out) return; const r = this.pilot.rider; this.t += dt; if (!r.loose) return; const p = r.pos; r.away = p.distanceTo(V().copy(this.chassis.translation())); r.step(dt); const y = this.water(p.x, p.z); if (y > p.y - .3) r.float(y, dt); const v = r.vel.length(); this.still = v < .7 ? (this.still || 0) + dt : 0; this.dist = Math.max(this.dist, Math.hypot(p.x - this.from.x, p.z - this.from.z));
    if (p.y < this.from.y - 60) { this.again(true, true); return; } if (!this.told && (this.still > .5 && this.t > 1.2 || this.t > 6)) this.tell();
  }
  /** could this blow throw him out? Speed, which way it came from, whether the car is rolling, how far the cabin gave way, open windows and the belts all count */
  judge(n, P, s, cabin, vel) {
    if (this.out || this.off_?.() || this.SPEC.bike) return; const sp = vel.length(), rolled = this.spin > 1.9, kind = rolled || P.y > 1.02 && Math.abs(n.y) > .5 || Math.abs(n.y) > .8 && this.spin > .8 ? 'rollover' : Math.abs(n.z) > .65 ? 'side' : n.x < 0 ? 'front' : 'rear'; if (sp < (kind === 'rollover' ? 8 : 13)) return;
    const c = this.cfg() || {}, belts = c.harness && c.harness !== 'none' ? 1.35 : 1, cage = c.rollbar && /cage|full|half/.test(c.rollbar) ? 1.12 : 1; let need = { front: 19.5, side: 14.5, rollover: rolled ? 6.5 : 11, rear: 25 }[kind] * belts * cage - Math.min(3.5, cabin * 11); const way = kind === 'front' || kind === 'rear' ? kind : kind === 'side' ? n.z > 0 ? 'left' : 'right' : Math.abs(n.z) > .3 ? n.z > 0 ? 'left' : 'right' : 'left'; const host = this.pane(way); if (host && host.gone) need *= .86; this.last = { kind, s: +s.toFixed(1), need: +need.toFixed(1), rolled }; (this.seen ||= []).push(this.last); if (s > need) this.throw(way, kind, s, vel, n, host);
  }
  pane(way) { return Object.values(this.car.hosts).find(h => h.key.startsWith('pane_') && PANE[way][0].test(h.key)); }
  throw(way, kind, s, vel, n, host) {
    const { chassis, car, pilot, state } = this, q = Q(chassis.rotation()), at = V().copy(chassis.translation()), out = PANE[way][1].clone().applyQuaternion(q).normalize(), w = V().copy(chassis.angvel()); if (host && !host.gone) { const g = car.shatter(host, null, 8); this.fx.shatter(g, { pos: at, q, vel, ang: w, point: at.clone().add(out), push: out, s }); this.sound.glass?.(true); }
    // he keeps the speed the car had; the glass and its frame take a little and turn him over
    const v = vel.clone().multiplyScalar(.80).addScaledVector(out, clamp(s * .10, 1.2, 3.5)); v.y = Math.max(v.y, 0) + (kind === 'rollover' ? 2.2 : 1.2 + s * .05); const spin = V().crossVectors(V(0, 1, 0), out).multiplyScalar(2.2 + s * .10).add(V((Math.random() - .5) * 2, (Math.random() - .5) * 3, (Math.random() - .5) * 2)); const r = pilot.rider; r.headOff(false);
    car.group.position.copy(at); car.group.quaternion.copy(q); pilot.update(1 / 60, { ax: 0, az: 0, wheel: state.wheelTurn || 0, gas: 0, brake: 0, gear: 1, speed: 1 }); this.pilot.g.updateWorldMatrix(true, true); r.fall(this.world, this.scene, v, spin, at, V()); for (const o of Object.values(r.B)) { const p = o.b.translation(); o.b.setTranslation({ x: p.x + out.x * .75, y: p.y + .25, z: p.z + out.z * .75 }, true); } r.away = 0; r.from = Array.from({ length: chassis.numColliders() }, (_, i) => chassis.collider(i)); r.top = Math.max(14, v.length() * 1.25);
    this.hurt?.(vel.length(), kind); Object.assign(this, { out: true, t: 0, told: false, still: 0, dist: 0, from: at.clone(), v0: vel.length(), why: kind }); this.veh.dead = true; state.outcome = null; $('over').hidden = true; if (state.view !== 'chase') { this.viewWas = state.view; state.view = 'chase'; pilot.neck.visible = true; } this.sound.burst?.('lowpass', 160, 60, 1, .5, .16); this.send?.({ v: v.toArray().map(x => +x.toFixed(1)), w: spin.toArray().map(x => +x.toFixed(1)) }); this.fresh?.();
  }
  tell() {
    this.told = true; const c = this.car, dead = c.wheels.some(w => w.gone) || this.veh.heat > 175 || c.comp.block <= .08 || c.comp.shaft <= 0, wet = !!this.state.sub; const lost = this.pilot.health <= 0; $('cT').textContent = lost ? 'YOU DIED' : 'THROWN FROM THE CAR'; $('cWhy').textContent = `${{ front: 'Out through the windshield', side: 'Out through the side window', rear: 'Out through the back glass', rollover: 'Thrown clear as the car rolled' }[this.why]} at ${Math.round(this.v0 * MPH)} mph, ${Math.round(this.dist * 3.28)} feet from the car.`; $('cBack').textContent = 'Get back in'; $('cFix').textContent = 'Repair and get back in'; $('cBack').hidden = dead || wet || lost; if (lost) $('cFix').textContent = 'Respawn'; $('cFix').hidden = wet; $('crash').hidden = false; document.body.classList.add('fallen');
  }
  /** back behind the wheel, with or without a repair */
  again(fix, road) { if (!this.out) return; if (fix || $('cBack').hidden) { this.repair(); if (road) this.toRoad(); else this.upright(); return; } this.clear(); if (this.pilot.health < .34) this.pilot.health = .34; this.upright(); }
  clear() { if (!this.out) return; this.out = false; this.spin = 0; const l = V(); void l; this.pilot.rider.mount(this.pilot.g); this.send?.(null); $('crash').hidden = true; document.body.classList.remove('fallen'); $('cT').textContent = 'YOU CRASHED'; $('cBack').textContent = 'Get back on'; $('cFix').textContent = 'Repair and get back on'; if (this.viewWas) { this.state.view = this.viewWas; this.viewWas = null; this.pilot.neck.visible = false; } this.fresh?.(); }
  /** the camera keeps both the car and the man in the picture, then settles on him */
  focus(p) { if (!this.out || !this.pilot.rider.loose) return p; return p.clone().lerp(this.pilot.rider.pos, clamp(.25 + this.t * .7, .25, .95)); }
}
/** the man in somebody else's car: he does what their car says, and leaves it when theirs did */
export class Mate {
  constructor(r) { this.r = r; const g = this.g = new THREE.Group(); g.position.y = -ORIGIN_Y; r.g.add(g); this.p = new Pilot(g, r.b.wear || 'red'); this.p.g.position.set(...r.b.seat); this.v = V(); this.a = V(); this.fast = V(); this.acc = 0; }
  frame(s, T, dt, near, lod, world, scene) {
    const p = this.p, R = p.rider, r = this.r, v = T ? T.v : V(...s.v), q = r.g.quaternion, k = Math.max(.004, dt); if (v.lengthSq() > this.fast.lengthSq()) this.fast.copy(v); else this.fast.lerp(v, Math.min(1, dt * 2.2));
    if (Math.round(s.mud * 255) & 1) { if (!R.loose && near) { p.g.visible = true; r.g.updateWorldMatrix(true, true); const f = this.fast.clone().multiplyScalar(.8), d = f.clone().setY(0); f.y = Math.max(f.y, 0) + 1.6; if (d.lengthSq() < 1) d.set(1, 0, 0).applyQuaternion(q); d.normalize(); R.fall(world, scene, f, V().crossVectors(V(0, 1, 0), d).multiplyScalar(3.5), r.g.position.clone(), V()); for (const o of Object.values(R.B)) { const t = o.b.translation(); o.b.setTranslation({ x: t.x + d.x * .75, y: t.y + .25, z: t.z + d.z * .75 }, true); } R.from = r.hull; R.top = Math.max(14, f.length() * 1.25); } if (R.loose) { R.visible = !lod; this.acc = Math.min(.1, this.acc + dt); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; R.away = 9; R.step(1 / 60); } R.follow(dt); } else p.g.visible = false; return; }
    if (R.loose) R.mount(p.g); R.visible = true; p.g.visible = near; if (!near) { this.v.copy(v); return; } const a = v.clone().sub(this.v).divideScalar(k * 9.81).applyQuaternion(q.clone().invert()); this.v.copy(v); this.a.lerp(a, Math.min(1, dt * 7)); const sp = v.dot(V(1, 0, 0).applyQuaternion(q));
    p.update(Math.min(dt, .05), { ax: clamp(this.a.x, -3, 3), az: clamp(this.a.z, -3, 3), wheel: (s.steer || 0) * 5, gas: s.gas, brake: s.brake, gear: s.f & 4 ? -1 : 1, shifting: false, speed: sp, jolt: 0 });
  }
  back() { if (this.p.rider.loose) this.p.rider.mount(this.p.g); this.p.g.visible = false; }
  leave() { this.back(); this.g.parent?.remove(this.g); }
}
void PARTS;
