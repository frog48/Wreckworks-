// Riding in the game: ties the bike's physics to what is drawn, keeps the rider on it, and handles the moment he comes off.
import * as THREE from 'three';
import { poseBike, feel } from './rig.js';
import { Rider, holds } from './rider.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = r => new THREE.Quaternion().copy(r), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = id => document.getElementById(id), MPH = 2.23694;
const WHY = { side: 'The front washed out and the bike went down.', loop: 'Too much throttle and the bike flipped over backwards.', nose: 'The bike went over the front wheel.', sideways: 'Landed sideways.', hard: 'Landed too hard.', hit: 'Knocked off the bike.', water: 'Into deep water.', wheel: 'A wheel came off.' };
/** pegs and seat of the build that is on the bike */
export function seatOf(CAR, SPEC) { const S = CAR.S, b = CAR.body, o = CAR.opt(b.cfgNow || CAR.STOCK, 'pegs') || {}, y = (S.peg?.[1] ?? .398) - (o.low || 0) / 1000, x = (S.peg?.[0] ?? -.15) - (o.back || 0) / 1000; return { pegs: [[x, y, -.178], [x, y, .178]], seat: [-.13, (S.seat.y[3]?.[1] ?? .932) + (SPEC.seatUp || 0)] }; }
const SUIT = { crf450r: 'red', yz450f: 'blue', kx450: 'green', ktm450: 'orange', rmz450: 'yellow' };
export const riderColor = (p = '', id, cat) => cat ? 'pinkcat' : /pink|blush|petal|rose/.test(p) ? 'pink' : /red|crimson/.test(p) ? 'red' : /blue|navy|sky|teal/.test(p) ? 'blue' : /green|lime|olive/.test(p) ? 'green' : /orange|copper|sunset/.test(p) ? 'orange' : /yellow|gold/.test(p) ? 'yellow' : SUIT[id] || 'red';
export class BikePlay {
  /** o: scene world chassis veh SPEC parts car sound fx state peds warn tell place ORIGIN_Y */
  constructor(o) { Object.assign(this, o); this.rider = null; this.t = 0; this.rough = 0; this.dabT = 0; this.crashed = false; $('cBack').onclick = () => this.again(); $('cFix').onclick = () => this.again(true); $('cRoad').onclick = () => this.again(true, true); }
  get on() { return !!this.SPEC.bike; }
  /** the figure in the colours of the bike */
  dress() { const { parts, car } = this; if (!this.on) { this.skid(.38); if (this.rider) { this.rider.mount(car.inner); this.rider.visible = false; } this.clear(); return; } const c = this.color(); this.rider ||= new Rider(car.inner, c); this.rider.wear(c); this.rider.visible = this.state.mode === 'drive'; this.at = seatOf(parts.CAR, this.SPEC); }
  color() { return riderColor(this.cfg()?.paint, this.parts.CAR.id, this.parts.CAR.bike && this.cfg()?.catlook === 'admears'); }
  /** what the figure is told each frame */
  figure(steer, seen) { const { car, veh, SPEC } = this, h = holds(car.body, car.geoB.F, steer, this.at.pegs, car.hosts.fork?.pivot || V(0, 1, 0)), t = car.hosts.slide ? 0 : 0; void t; return { ...h, seat: this.at.seat, steer, lean: veh.lean || 0, speed: veh.speed || 0, rx: veh.rx || 0, air: veh.airT > .08, rough: this.rough, gas: veh.throttle || 0, brake: veh.brakeP || 0, dab: veh.dab ?? 1, foot: this.foot || 0, wheelie: veh.wheelie > .15, pitch: veh.pitch || 0, ay: this.ay || 0, ground: this.floor, ...seen, SPEC }; }
  pose(dt) {
    const { car, veh, rider } = this, F = car.geoB.F, [f, r] = veh.w, a = f.hub - car.wheels[0].home.y, b = r.hub - car.wheels[1].home.y; poseBike(car, (veh.steer || 0) + car.wheels[0].toe * .5 + car.health.bend * .5, a / F.a[1], b);
    car.wheels.forEach((w, i) => { const s = veh.w[i], U = w.U; w.spin.rotation.z = -s.spin; U.uSpin.value = s.spin; U.uTilt.value = 0; U.uCam.value = 0; U.uFlat.value = 9; U.uBulge.value = 0; }); if (!rider) return; if (rider.loose) { rider.follow(dt); return; }
    rider.update(Math.min(dt, .05), this.figure(veh.steer || 0));
  }
  /** each physics step: what the rider feels, and whether he is still on */
  step(dt) {
    const { veh, rider, chassis, car } = this; if (!this.on || !rider) return; this.t += dt; if ((this.soilT = (this.soilT || 0) - dt) < 0) { this.soilT = 1.2; rider.soil(this.dirty()); } if (rider.loose) { rider.away = rider.pos.distanceTo(V().copy(chassis.translation())); rider.step(dt); { const p = rider.pos, y = this.water(p.x, p.z); if (y > p.y - .3) rider.float(y, dt); } this.downFor += dt; this.freeze(); return; }
    const v = V().copy(chassis.linvel()), [f, r] = veh.w, rate = Math.max(Math.abs(f.x - f.px), Math.abs(r.x - r.px)) / dt; this.rough += (Math.min(2, rate) - this.rough) * Math.min(1, dt * (rate > this.rough ? 9 : 1.6)); this.ay = (this.ay || 0) * .7 + .3 * ((v.y - (this.vy0 ?? v.y)) / dt); this.vy0 = v.y;
    if (Math.abs(veh.speed) > 2) this.foot = veh.lean > .02 ? 0 : veh.lean < -.02 ? 1 : this.foot || 0; const y0 = f.on && r.on ? (f.hub - this.SPEC.Ra[0] + r.hub - this.SPEC.Ra[1]) / 2 : 0, tl = Math.tan(veh.lean || 0); this.floor = [y0 + .29 * -tl * -1 * -1, y0 + .29 * tl * -1].map(y => clamp(y, -.12, .12)); if (this.grace > 0) this.grace -= dt;
    if (veh.fell && !(this.grace > 0)) this.off(veh.fell.why); else if (veh.fell) veh.fell = null; if (!rider.loose && car.wheels.some(w => w.gone)) this.off('wheel');
  }
  /** a knock hard enough to throw him */
  hit(s, n, vel) { if (!this.on || !this.rider || this.rider.loose || this.grace > 0 && s < 9) return; const lim = Math.abs(n.y) > .75 ? 9 : Math.abs(n.z) > .6 ? 4.2 : 5.2; if (s > lim) this.off('hit', s, n, vel); }
  off(why, s = 0, n = null, vel = null) { void n;
    const { chassis, veh, rider, scene, world, state, sound, fx } = this; if (!rider || rider.loose) return; const v = V().copy(chassis.linvel()), w = V().copy(chassis.angvel()), sp = Math.max(v.length(), state.speed0 || 0, vel?.length() || 0), keep = vel ? vel.clone().multiplyScalar(.88) : state.vel0 && state.vel0.length() > v.length() ? state.vel0.clone().multiplyScalar(why === 'hit' ? .86 : 1) : v.clone(); this.crashed = true; this.downFor = 0; this.told = false; this.why = why; this.v0 = Math.max(sp, keep.length());
    rider.headOff(false); rider.fall(world, scene, keep, w, V().copy(chassis.worldCom()), V(0, why === 'hit' ? clamp(s * .10, .6, 2.2) : why === 'loop' ? -.2 : .5, 0)); veh.down = true; veh.fell = null; veh.dead = true; this.unload(); this.harm?.(this.v0, why); if (sound) { sound.burst('lowpass', 170, 60, 1, .5, .16); sound.burst('bandpass', 900, 300, 1.2, .2, .10, .03); } if (fx && v.length() > 3) for (let i = 0; i < 10; i++) fx.smoke.add(V().copy(chassis.translation()).add(V((Math.random() - .5) * 1.6, -.2, (Math.random() - .5) * 1.6)), v.clone().multiplyScalar(.3).add(V(0, .8, 0)), { life: 1 + Math.random(), s0: .2, s1: 1.2, a: .22, c: [.55, .48, .40], drag: 1.6, up: .2 });
    if (state.view !== 'chase') this.viewWas = state.view, state.view = 'chase'; this.onOff?.();
  }
  /** the message comes when he has hit the ground */
  freeze() { this.grind(); if (this.told || this.downFor < .75) return; this.told = true; const c = this.car, dead = c.wheels.some(w => w.gone) || c.comp.block <= .08 || !c.health.chain; $('cWhy').textContent = `${WHY[this.why] || ''} ${Math.round(this.v0 * MPH)} mph.`; const wet = this.why === 'water' || !!this.state.sub; const lost = this.lost?.(); $('cT').textContent = lost ? 'YOU DIED' : 'YOU CRASHED'; $('cBack').hidden = dead || wet || lost; $('cFix').textContent = lost ? 'Respawn' : 'Repair and get back on'; $('cFix').hidden = wet; $('crash').hidden = false; document.body.classList.add('fallen'); }
  /** sliding down the road: what touches the ground is scratched, bent and torn off, faster at speed */
  grind() {
    const { chassis, car } = this, v = V().copy(chassis.linvel()), sp = v.length(); this.gr = (this.gr || 0) - 1 / 60; if (sp < 2.5 || this.gr > 0) return; if (Math.abs(this.veh.lean) < .8 && this.veh.w.some(w => w.on)) return; const q0 = Q(chassis.rotation()), g = car.body.grip, S = this.parts.CAR.S, L = [[...g[0], 1], [...g[1], 1], [this.at.pegs[0][0], this.at.pegs[0][1], -.22, 1], [this.at.pegs[1][0], this.at.pegs[1][1], .22, 1], [.42, .72, -.19, .8], [.42, .72, .19, .8], [-1, .96, -.05, .7], [-1, .96, .05, .7], [-.55, .77, .15, .8], [-.40, .82, -.12, .8], [.74, .35, -.13, .6], [.74, .35, .13, .6], [-.74, .34, -.11, .6], [-.74, .34, .11, .6]].map(c => [V(c[0], c[1] - .5, c[2]).applyQuaternion(q0).add(chassis.translation()), c[3]]), low = Math.min(...L.map(c => c[0].y)), pts = L.filter(c => c[0].y < low + .16 && Math.random() < c[1]).map(c => c[0]); void S; if (!pts.length || Math.abs(v.y) > 2.4) return; const first = this.downFor < .9 && !this.slam, s = first ? clamp(4.5 + sp * .32, 4.5, 15) : clamp(1.7 + sp * .11, 1.8, 5) * (.7 + Math.random() * .6); this.slam = true; this.gr = first ? .22 : .16 + Math.random() * .2;
    const p = [pts[Math.random() * pts.length | 0]], t = V().copy(chassis.translation()); this.impact({ mag: s, dv: V(-v.x, sp * .9 + 1, -v.z).normalize().multiplyScalar(s), pts: p, vel: v, ang: V().copy(chassis.angvel()), pos: t, q: q0 }); if (car.health.lost < .2) this.gr = 9;
  }
  clear() { this.slam = false; this.gr = 0; this.crashed = false; $('crash').hidden = true; document.body.classList.remove('fallen'); }
  unload() { this.propsOf(false); this.skid(.42); }
  /** how much the frame drags on what it touches */
  skid(f) { const c = this.chassis; for (let i = 0; i < c.numColliders(); i++) { const k = c.collider(i); k.setFriction(f); k.setFrictionCombineRule(f < .1 ? 1 : 0); } }
  /** back on, at the last safe spot, upright. fix: with a repaired bike */
  again(fix, road) { if (!this.on) return; if (this.state.sub) return this.repair(); if (fix || $('cBack').hidden) this.repair(); if (road) this.toRoad(); else this.upright(); }
  /** called whenever the bike has been put down somewhere */
  mount() { if (!this.on || !this.rider) return; this.rider.mount(this.car.inner); this.rider.visible = true; this.veh.down = false; this.veh.dead = false; this.veh.fell = null; this.grace = .8; this.rough = 0; this.vy0 = undefined; this.skid(.03); this.clear(); feel(this.car); if (this.viewWas) { this.state.view = this.viewWas; this.viewWas = null; } this.rider.headOff(this.state.view !== 'chase'); }
  /** on the stand in the garage: hanging a little, bars turned when the view asks for it. Returns how high to put the bike */
  static stand(car, S, steer, lift) { const F = car.geoB.F, f = -.045, dr = S.drop; poseBike(car, steer, (f + dr[0]) / F.a[1], f + dr[1]); car.wheels.forEach(w => { const U = w.U; w.spin.rotation.z = 0; U.uSpin.value = 0; U.uTilt.value = U.uCam.value = U.uBulge.value = 0; U.uFlat.value = 9; }); return .5 - Math.min(car.wheels[0].home.y + f + dr[0] - S.Ra[0], car.wheels[1].home.y + f + dr[1] - S.Ra[1]) + .012 + lift; }
  /** where the camera should look: between the bike and the man once they have parted */
  focus(p) { if (!this.on || !this.rider?.loose) return p; const r = this.rider.pos; return p.clone().lerp(r, clamp(1 - p.distanceTo(r) / 30, .25, .6)); }
  eye() { const h = this.rider.s.head, g = this.car.body.grip; return V(.05, .10, 0).applyQuaternion(h.quaternion).add(h.position).lerp(V(g[0][0] - .46, g[0][1] + .44, 0), .72); }
}
