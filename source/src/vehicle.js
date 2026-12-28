// Driving physics: engine, clutch, gears, limited-slip differential, slip-based tires, independent suspension, brakes.
// SI units throughout. Every force is applied to the chassis at the tire contact patch, so roll, dive, squat,
// slides and spins come out of the forces rather than being animated.
import { hover } from './plane/hover.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { ORIGIN_Y } from './car.js';
import { ride, rideReset, props } from './bike/ride.js';
import { drive as tankDrive, fresh as tankFresh } from './tank/drive.js';
import { fly, fresh as flyFresh } from './plane/fly.js';
import { tune, BASE, boostAt, boostGain, contact, ROLL, STOCK } from './parts.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// very firm dampers are eased toward what one physics tick can follow, otherwise the wheels would chatter
const damper = (c, stock) => c * (1 + stock / 4200) / (1 + c / 4200);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerpTable = (t, x) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * clamp((x - a) / (b - a), 0, 1); } return t[t.length - 1][1]; };

/** every number the physics uses, for the car as it is built now. Filled from the parts; the object itself never changes */
export const SPEC = {}; Object.assign(SPEC, tune(STOCK));

export class Vehicle {
  /** fit a build: every number the physics uses comes from the parts on the car */
  configure(c) { const was = SPEC.bike; const next = tune(c); for (const k in SPEC) if (!(k in next)) delete SPEC[k]; Object.assign(SPEC, next); const m = SPEC; if (this.w.length !== this.car.wheels.length) { this.w = this.fresh(); this.bikeWas = undefined; } if (m.bike) { this.air = [0, 0]; if (!was) { this.steer = 0; rideReset(this, m, ORIGIN_Y); } else props(this, m, ORIGIN_Y, !this.down); return; } if (!this.air || !SPEC.air) this.air = [0, 0]; this.lift = SPEC.air ? this.lift || 0 : 0; this.chassis.setAdditionalMassProperties(m.mass, { x: m.comX, y: m.comY - ORIGIN_Y, z: 0 }, { x: m.inertia[0], y: m.inertia[1], z: m.inertia[2] }, { x: 0, y: 0, z: 0, w: 1 }, true); }
  constructor(world, chassis, car, groups) {
    this.world = world; this.chassis = chassis; this.car = car; this.groups = groups;
    this.w = this.fresh();
    this.assists = true; this.aid = 1; this.counterSteer = .7; this.assistK = 0; this.reset();
  }
  fresh() {
    return this.car.wheels.map(w => ({ x: 0, px: 0, omega: 0, spin: 0, load: 0, Fx: 0, Fy: 0, sx: 0, sy: 0, rho: 0, slip: 0, on: false, was: false, point: V(), normal: V(0, 1, 0), hub: w.home.y, contactTilt: 0, deflect: .016, bump: 0, steer: 0, hot: 0, tT: 30, tread: 0, discT: 60, lean: 0, inc: 0, cK: 1 }));
  }
  reset() {
    Object.assign(this, { steer: 0, gear: 1, shiftT: 0, engineW: SPEC.idle * Math.PI / 30, throttle: 0, brakeP: 0, handP: 0, speed: 0, tc: 1, burnout: false, handT: 9, heat: 90, boost: 0, vent: 0, steerIn: 0, sIn: 0, sSlow: 0, downshift: 0, misfire: 0, stalled: false, accel: V(), pv: null, latG: 0, longG: 0 });
    for (const s of this.w) Object.assign(s, { x: 0, px: 0, omega: 0, load: 0, slip: 0, rho: 0, hot: 0, tT: 30, tread: 0, discT: 60, on: false, was: false, deflect: .016, Fx: 0, Fy: 0 }); if (SPEC.bike) rideReset(this, SPEC, ORIGIN_Y); if (SPEC.tank) this.tank = tankFresh(); this.fly = SPEC.plane ? flyFresh(SPEC) : null;
  }
  /** transfer case: 0 two-wheel drive (or open center), 1 four high, 2 four low */
  get xf() { return SPEC.four ? this.xfer || 0 : 0; }
  drive() { const m = this.xf; if (!SPEC.four || SPEC.four === 1 && !m) return [SPEC.drv[0], SPEC.drv[1], SPEC.center]; if (SPEC.four === 2) return [.5, .5, m ? 6000 : SPEC.center]; return [.5, .5, 5000 * SPEC.tq4]; }
  driven(i) { const d = this.dv || SPEC.drv; return i < 2 ? d[0] > .02 || d[2] > 100 && this.xf > 0 : d[1] > .02; }
  spinW() { const d = this.dv, w = this.w; return (w[0].omega + w[1].omega) / 2 * d[0] + (w[2].omega + w[3].omega) / 2 * d[1]; }
  get rpm() { return this.engineW * 30 / Math.PI; }
  get gearName() { return this.gear < 0 ? 'R' : this.stalled ? 'N' : String(this.gear); }
  ratio(g = this.gear) { return (g < 0 ? -SPEC.reverse : SPEC.gears[Math.min(g, SPEC.gears.length) - 1]) * SPEC.final * (this.xf === 2 ? SPEC.low : 1); }

  /** hub-to-road radius of a wheel at the angle currently touching the ground */
  radius(w, s) {
    const base = w.tireOff ? SPEC.rimR : SPEC.R;
    let r = base;
    for (const d of w.dents) r -= d.d * Math.max(0, Math.cos(s.spin - Math.PI / 2 - d.a)) ** 8 * (w.tireOff ? 1 : .6);
    return r - (w.tireOff ? 0 : s.deflect);
  }

  gearbox(dt, gas, speed) {
    const c = this.car.comp, ground = Math.abs(speed) / SPEC.R;
    if (this.shiftT > 0) { this.shiftT -= dt; return; }
    if (this.gear < 1 || this.burnout) return;
    // judge by road speed when the tires are spinning, so wheelspin does not trigger upshifts
    const rear = this.spinW(), slipping = rear > ground * 1.35 + 6;
    const at = g => (slipping ? ground * 1.15 : Math.abs(rear)) * this.ratio(g) * 30 / Math.PI, now = at(this.gear);
    const top = SPEC.redline, n = SPEC.gears.length, up = top * (.365 + .595 * gas ** 1.3), next = this.gear < n ? SPEC.gears[this.gear] / SPEC.gears[this.gear - 1] : 1, down = Math.min(top * (.183 + .365 * gas ** 2), up * next * .86); this.sinceShift = (this.sinceShift || 0) + dt;
    if (this.gear < n && now > up && (this.w[2].on || this.w[0].on) && this.sinceShift > .25) { this.gear++; this.shiftT = SPEC.shift; this.shifted = 1; this.sinceShift = 0; }
    else if (this.gear > 1 && now < down && at(this.gear - 1) < top * .905 && this.sinceShift > .45) { this.gear--; this.shiftT = SPEC.shift * .75; this.shifted = -1; this.sinceShift = 0; }
    if (c.shaft <= 0) this.shiftT = 0;
  }

  /** what warmth and wear do to a tire's grip: cold rubber is a little hard, too hot and it goes greasy, worn down it holds less, above all in the wet */
  tire(s) { if (!this.aid) return 1.03; const T = s.tT, k = this.aid > 1 ? 1 : .6, wet = s.surf?.film ? 1 : s.surf?.kind === 'wet' ? .5 : 0; return 1 - k * ((T < 55 ? (55 - T) * .0011 : T > 125 ? Math.min(.22, (T - 125) * .0021) : 0) + s.tread * (.09 + .22 * wet)); }
  /** sliding heats the tread, air and water cool it. Heat and sliding take rubber off, and a tire that is worn through or cooked lets go */
  warm(w, s, P, dt, v) {
    if (w.tireOff || w.gone) return; const load = SPEC.mass * 2.45, out = this.airT ?? 20, wet = s.surf?.film || s.surf?.kind === 'wet' ? 2.4 : /snow|ice/.test(s.surf?.kind || '') ? 3 : 1; s.tT += dt * (P * (this.aid > 1 ? 1.15 : 1) / (load * .8) + v * .055 - (s.tT - out) * (.028 + .0011 * v) * wet); s.tT = clamp(s.tT, out - 5, 330);
    if (!this.aid || SPEC.tracks) return; const hard = this.aid > 1 ? 3 : 1; s.tread = Math.min(1, s.tread + dt * hard * P / (load * 9000) * (s.tT > 150 ? 1 + (s.tT - 150) * .03 : 1)); s.cook = s.tT > 285 || s.tread >= 1 ? (s.cook || 0) + dt * hard : 0;
    if (s.cook > 2.2 && w.pressure > .9 && !w.leak) { s.cook = 0; w.leak = 9; this.popped = w; }
  }
  step(dt, inp) {
    if (SPEC.bike) return ride(this, dt, inp, SPEC, ORIGIN_Y); if (SPEC.tank) return tankDrive(this, dt, inp, SPEC, ORIGIN_Y); if (SPEC.plane === 'heli') return hover(this, dt, inp, SPEC, ORIGIN_Y); if (SPEC.plane) return fly(this, dt, inp, SPEC, ORIGIN_Y);
    const { chassis, car } = this, c = car.comp; this.dv = this.drive(); const [DF, DR, DC] = this.dv, two = [0, 1, 2, 3].filter(i => this.driven(i));
    const q = new THREE.Quaternion().copy(chassis.rotation()), pos = V().copy(chassis.translation()), com = V().copy(chassis.worldCom());
    const lin = V().copy(chassis.linvel()), ang = V().copy(chassis.angvel());
    const fwd = V(1, 0, 0).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q), right = V(0, 0, 1).applyQuaternion(q);
    const vF = lin.dot(fwd), vR = lin.dot(right), speed = vF, kmh = Math.abs(vF); this.speed = speed;
    if (this.pv) { const a = lin.clone().sub(this.pv).divideScalar(dt); this.accel.lerp(a, .2); this.longG = this.accel.dot(fwd) / 9.81; this.latG = this.accel.dot(right) / 9.81; }
    this.pv = lin.clone();

    // ---- pedals: they travel, they do not switch ----
    let gas = inp.gas, brake = inp.brake; const still = Math.abs(speed) < 1.2;
    this.burnout = gas > 0 && brake > 0 && this.gear > 0 && Math.abs(speed) < 9;
    if (!this.burnout) {
      if (this.gear > 0 && brake && !gas && still) this.gear = -1;
      else if (this.gear < 0 && gas && !brake && speed > -1.2) this.gear = 1;
      if (this.gear < 0) [gas, brake] = [brake, gas];
    }
    const ease = (v, t, a, b) => v + clamp(t - v, -b * dt, a * dt);
    const snap = SPEC.snap * (SPEC.boost?.tau > .3 ? .8 : 1); this.throttle = ease(this.throttle, gas, 4.5 * snap, 7 * snap); this.brakeP = ease(this.brakeP, brake, 3.6 * SPEC.pedal, 7); this.handP = ease(this.handP, inp.hand, 9, 5);
    this.handT = inp.hand ? 0 : this.handT + dt;
    this.gearbox(dt, this.throttle, speed);

    // ---- steering: quick at parking speed, progressively calmer; the front wheels self-centre toward the direction of travel ----
    // the wheel can only be turned as far as the front tires can use at this speed: full lock when parking, a few degrees on the highway
    const W0 = this.w; this.mug = (this.mug ?? 1) + (Math.min(1, W0.reduce((a, s) => a + (s.surf?.g ?? 1), 0) / 4) - (this.mug ?? 1)) * Math.min(1, dt * 3); const L0 = SPEC.L, need = L0 * SPEC.mu * this.mug * 9.81 * .92 / Math.max(1, kmh * kmh), edge = SPEC.peakY * lerpTable([[0, 1.4], [8, .80], [15, .74], [25, .66], [40, .52], [70, .44]], kmh) / SPEC.calm;
    const drift = kmh > 4 ? Math.atan2(-vR - ang.y * SPEC.axR, Math.max(4, Math.abs(vF))) : 0, sliding = Math.abs(drift) > .17 && speed > 5;
    const grip = this.lim = Math.min(SPEC.lockA, (need + edge) * (.7 + .3 * SPEC.sens));
    // hands move smoothly: the input is eased first, then the rack follows at its own speed
    // At parking speed the hands follow at once. The faster the car goes, the smaller the part of the turn that comes straight away and the longer the rest
    // takes to build up: a tap is a nudge, a held key leans the car in all the way to what the tires can hold. A long, heavy or tall car takes its time,
    // a short light one with a quick rack does not. Letting go or turning the other way is always quicker than winding on, and a slide gets the fast hands back
    { const vmax_ = clamp((kmh - 33) / 35, 0, 1), h_ = SPEC.heft ??= clamp((SPEC.mass / 1500) ** .34 * (SPEC.L / 2.62) ** .55 * (SPEC.comY / .50) ** .45 / SPEC.rack ** .35 / SPEC.sens ** .4 * SPEC.calm ** .5, .70, 1.75), z = clamp((kmh - 5) / 28, 0, 1), k = (1 - (1 - z) ** 1.6) * (this.tameS ?? 1), x = Math.sign(inp.steer) * Math.abs(inp.steer) ** (1 + .45 * k), a = 1 - (.57 + .17 * clamp(h_ - .7, 0, 1)) * k - .13 * vmax_, to = x * a, more = x * (1 - a), tq = (.066 + .075 * k) * h_ ** .7, back = !x || Math.sign(x) !== Math.sign(this.sSlow || x);
      this.sIn = (this.sIn || 0) + (to - (this.sIn || 0)) * (1 - Math.exp(-dt / tq)); const S0 = this.sSlow || 0; this.sSlow = back ? Math.abs(S0) < .02 ? 0 : S0 * Math.exp(-dt / (.10 + .07 * k * h_)) : S0 + clamp(more - S0, -dt * 6, dt * (1 - a) / (.05 + (.42 + .42 * k + .5 * vmax_) * k * h_)); this.steerIn = this.sIn + this.sSlow; if (this.direct) { this.dIn = (this.dIn || 0) + (inp.steer - (this.dIn || 0)) * Math.min(1, dt * lerpTable([[0, 14], [15, 11], [35, 9.5], [60, 8.5]], kmh) * SPEC.rack ** .5); this.steerIn = this.dIn; } this.shove = Math.abs(inp.steer) > .95 && k > .3 && !back ? (this.shove || 0) + dt : Math.max(0, (this.shove || 0) - dt * 3); }
    // The wheel always self-centres a little toward the way the car is travelling (castor). Automatic counter-steer is a separate, optional assist:
    // it only wakes up once the car is genuinely sliding, fades in smoothly, never reaches full lock, and a driver who is already
    // steering the right way is never overruled. Level 0 turns it off.
    const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    const cap = SPEC.lockA * .8, want = clamp(drift, -cap, cap), user = this.steerIn * grip, lvl = this.counterSteer ?? .7;
    const live = lvl > 0 && this.gear > 0 && kmh > 5 && Math.abs(drift) < 1.3 ? smooth((Math.abs(drift) - .09) / .17) * smooth((kmh - 5) / 5) * lvl : 0;
    this.assistK += (live - this.assistK) * Math.min(1, dt * (live > this.assistK ? 7 : 4.5)); this.counter = this.assistK;
    let target = user;
    if (speed > 4 && !inp.steer) target += clamp(drift, -SPEC.lockA, SPEC.lockA) * clamp(.05 * SPEC.caster, .12, .62);                    // castor, hands off
    if (this.assistK > .002) { const helps = Math.sign(user) === Math.sign(want) && Math.abs(user) >= Math.abs(want); if (!helps) target = user + (want - user) * this.assistK; }
    // at speed the driver asks for a turn, not for an angle: the input is the share of the cornering the tires can hold here, and the rack finds the angle that gives it.
    // It never turns the front tires past the slip where they grip best, and it takes the swing out when the wheel is let go. In a real slide it steps back
    const tame = smooth((kmh - 7) / 13) * (speed > 0 ? 1 : 0) * (1 - smooth((Math.abs(this.beta || 0) - .17) / .13)) * smooth((this.handT - .5) / .9); this.tame = tame; this.tameS = (this.tameS ?? 1) + ((kmh > 25 ? tame : 1) - (this.tameS ?? 1)) * Math.min(1, dt * 9);
    if (tame > .002) {
      const front = Math.atan2(-vR + ang.y * (SPEC.axF - SPEC.comX), Math.max(4, vF)), half = Math.abs(car.wheels[0].home.z) + SPEC.hw[0] * .5, roof = half / SPEC.comY * .80, hold = 9.81 * Math.min(SPEC.mu * this.mug * (SPEC.latK || 1) * .85, roof), turn = this.steerIn * Math.min(hold / kmh, kmh * SPEC.lockA / L0) * (.85 + .15 * Math.min(1.2, SPEC.sens));
      const u = clamp(Math.abs(turn) * kmh / (9.81 * SPEC.mu * this.mug * (SPEC.latK || 1)), 0, .95), slip = SPEC.peakY * u * (.66 + .30 * u * u) * Math.sign(turn), lead = L0 * turn / kmh + slip * .45, spinUp = this.yawR === undefined ? 0 : clamp((ang.y - this.yawR) / dt, -4, 4); this.yawA = (this.yawA || 0) + (spinUp - (this.yawA || 0)) * Math.min(1, dt * 30); const fix_ = (turn - ang.y - this.yawA * .10) * lerpTable([[11, .20], [25, .21], [45, .21], [75, .20]], kmh) / SPEC.calm;
      const best = SPEC.peakY * (this.assists ? .94 + .5 * smooth((this.shove - 1.5) / 1.5) : 1.55);      // kept hard over for long, the driver winds on more than the front tires can use
      target += (clamp(lead + fix_, front - best, front + best) - target) * tame;
      // the differential and the brakes help the same turn along, gently
      chassis.applyTorqueImpulse(up.clone().multiplyScalar(clamp((turn - ang.y) * 2.6, -.8, .8) * clamp(1.5 - kmh / 60, .35, 1) * SPEC.inertia[1] * tame * (this.assists ? 1 - .75 * smooth((u - .66) / .2) : .3) * Math.min(1, this.mug) * W0.filter(s => s.on).length / 4 * dt), true);
    }
    this.yawR = ang.y;
    const rate = lerpTable([[0, 2.6], [15, 1.55], [30, .85], [60, .5]], kmh) * SPEC.rack * (1 + .9 * tame), quick = this.assistK > .05 ? Math.max(rate, 1.9 * Math.sqrt(SPEC.rack)) : rate;
    this.steer = clamp(ease(this.steer, target, quick, quick), -SPEC.lockA, SPEC.lockA); this.sliding = sliding; this.driftA = drift;

    // ---- suspension ----
    const W = this.w, L = SPEC.L, g = 9.81, xF = SPEC.comX - SPEC.axR, xR = SPEC.axF - SPEC.comX;
    // air bags fill and empty at the speed the compressors manage; a car on bags can be raised while driving
    if (SPEC.air) for (const k of [0, 1]) { const want = this.lift ? Math.max(0, SPEC.drop[k] + (this.lift > 1 ? Math.min(.075, SPEC.air.max) : .012)) : 0; this.air[k] += clamp(want - this.air[k], -SPEC.air.rate * 1.6 * dt, SPEC.air.rate * dt); }
    const give = 1 / (1 + Math.max(0, dt * 4 * (car.wheels[0].home.z ** 2) * (SPEC.bump[0] + SPEC.bump[1]) / 2 / SPEC.inertia[0] - .12) * 3 || 1);
    const roll = Math.asin(clamp(right.y, -1, 1)), D180 = 180 / Math.PI;
    const toWorld = v => v.clone().setY(v.y - ORIGIN_Y).applyQuaternion(q).add(pos);
    car.wheels.forEach((w, i) => {
      const s = W[i], ax = i < 2 ? 0 : 1, drop = SPEC.drop[ax] - this.air[ax], up_ = Math.min(SPEC.upCap || .14, SPEC.travelUp[ax] + this.air[ax] * .6); s.was = s.on; s.on = false; s.px = s.x; s.load = 0; s.bump = 0;
      if (w.gone) { s.omega = 0; s.x = -SPEC.travelDown; return; }
      s.steer = (w.front ? this.steer : SPEC.rsteer ? this.steer * clamp((kmh - 9) / 22, -.35, .22) * .28 : 0) + w.toe + (SPEC.toe ? SPEC.toe[w.front ? 0 : 1] * w.side : 0);
      // lean of the wheel in the car: set camber, what the arms add as the wheel rises, and caster when it is steered. Negative tips the top inward
      const set = SPEC.solid[ax] ? -Math.atan(((W[ax * 2 + 1].x - W[ax * 2].x) || 0) / (Math.abs(w.home.z) * 2)) * D180 * w.side : SPEC.camber[ax] - (s.x + Math.max(drop, -.04)) * 20; s.lean = set - (ax ? 0 : SPEC.caster * Math.sin(s.steer) * w.side); s.inc = s.lean + w.camber * w.side * D180 - roll * w.side * D180; s.cK = contact(s.inc, SPEC.hw[ax]);
      const hx = w.home.x + w.off.x, hy = w.home.y + w.off.y + drop, hz = w.home.z + w.off.z, top = hy + .30, edge = SPEC.hw[ax] * .55 * Math.sin(Math.min(.35, Math.abs(s.inc) / D180)) - SPEC.R * (1 - Math.cos(s.inc / D180));
      const ter = this.ground?.(pos.x, pos.z); const r = this.radius(w, s) + edge, cs = Math.cos(s.steer), sn = Math.sin(s.steer); let best = -1e9;
      for (const o of [0, -.11, .11, -.21, .21]) {
        const from = toWorld(V(hx + o * cs, top, hz - o * sn));
        if (ter) { let L = .30 + SPEC.R, y = null; for (let k = 0; k < 2; k++) { y = ter.under(from.x - up.x * L, from.z - up.z * L, right.x * cs - fwd.x * sn, right.z * cs - fwd.z * sn, SPEC.hw[ax]); if (y === null) break; L = (from.y - y) / Math.max(.3, up.y); } if (y !== null && L < .30 + SPEC.R + SPEC.travelDown + .03 && up.y > .25) { const need = top - L + Math.sqrt(Math.max(0, r * r - o * o)); if (need > best) { best = need; ter.slope(from.x - up.x * L, from.z - up.z * L, s.normal); s.point.copy(from).addScaledVector(up, -L); s.contactTilt = Math.asin(clamp(o / r, -.7, .7)); } } if (o && Math.abs(o) < .2) continue; }
        const hit = this.world.castRayAndGetNormal(new RAPIER.Ray(from, up.clone().negate()), .30 + SPEC.R + SPEC.travelDown + .03, true, undefined, this.groups, undefined, chassis);
        if (!hit) continue; const cut = ter ? 0 : this.rut ? this.rut(from.x - up.x * hit.timeOfImpact, from.z - up.z * hit.timeOfImpact) : 0; if (cut) hit.timeOfImpact -= cut; const n = V().copy(hit.normal); const lean = n.dot(up); if (lean < .35) continue; if (lean < .9) n.lerp(up, .7).normalize();      // a tire rolls up over a small edge instead of being stopped by it
       
        const need = top - hit.timeOfImpact + Math.sqrt(Math.max(0, r * r - o * o));
        if (need > best) { best = need; s.normal.copy(n); s.point.copy(from).addScaledVector(up, -hit.timeOfImpact); s.contactTilt = Math.asin(clamp(o / r, -.7, .7)); }
      }
      const x = best - hy - (this.dips && best > -1e8 ? this.dips(s.point, i, s, kmh) : 0);
      if (x < -SPEC.travelDown) { s.x = Math.max(-SPEC.travelDown, s.x - 1.6 * dt); s.hub = hy + s.x; return; }
      s.on = true; s.x = x;
      const vel = s.was ? clamp((x - s.px) / dt, -4, 4) : clamp(-V().copy(lin).add(V().copy(ang).cross(s.point.clone().sub(com))).dot(up), 0, 4);
      const stiff = 1 - .45 * clamp(w.dmg / 20, 0, 1), F0 = SPEC.mass * g * (ax ? xR : xF) / L / 2;
      let F = F0 * (1 - 4 * w.sag) + SPEC.k[ax] * stiff * x + damper(vel > 0 ? SPEC.bump[ax] : SPEC.rebound[ax], vel > 0 ? BASE.bump[ax] : BASE.rebound[ax]) * stiff * vel * give;
      if (x > up_) { s.bump = x - up_; F += SPEC.stop * s.bump; }               // bump stop
      s.load = clamp(F, 0, 42000);
      if (w.pressure < .5 && !w.tireOff) s.load *= 1 + .16 * Math.sin(s.spin * 2) * (1 - w.pressure);
      s.hub = hy + Math.min(x, up_ + .02); s.r = r;
    });
    for (const [a, b, k] of [[0, 1, SPEC.arb[0]], [2, 3, SPEC.arb[1]]]) {   // anti-roll bars
      if (car.wheels[a].gone || car.wheels[b].gone) continue; const d = k * (W[a].x - W[b].x) / (kmh < 9 ? SPEC.artic : 1);
      if (W[a].on) W[a].load = Math.max(0, W[a].load + d); if (W[b].on) W[b].load = Math.max(0, W[b].load - d);
    }

    const ax_ = i => i < 2 ? 0 : 1; for (const s of W) s.vx = s.on ? speed : 0;
    // ---- tire contact velocities ----
    const T = car.wheels.map((w, i) => {
      const s = W[i]; if (w.gone) return null;
      const f = fwd.clone().applyAxisAngle(up, s.steer); if (s.on) f.addScaledVector(s.normal, -f.dot(s.normal)).normalize();
      const side = V().crossVectors(f, s.on ? s.normal : up).normalize();
      const v = lin.clone().add(ang.clone().cross(s.point.clone().sub(com)));
      const F0 = SPEC.mass * g / 4, feel = this.tire(s), wear = w.tireOff ? .38 : w.pressure < .6 ? .62 - .12 * w.wear : 1 - .05 * w.wear;
      let mu = SPEC.mu * (1 - .07 * clamp(s.load / F0 - 1, -1, 2.5)) * wear * feel * (w.front ? 1 : 1.12 * SPEC.rearMu) * (s.cK || 1); if (!w.front && this.handP > .1) mu *= .90; if (s.on && this.surface) { s.surf = this.surface(s.point, i, f, ax_(i), dt); mu *= s.surf.g; if (s.surf.road === 3) mu = SPEC.mudMu * s.surf.g * wear * (w.front ? 1 : 1.03); } else s.surf = null;
      return { w, s, f, side, vx: s.on ? v.dot(f) : 0, vy: s.on ? v.dot(side) : 0, mu, r: this.radius(w, s) + (w.tireOff ? 0 : .010), Fx: 0, Fy: 0 };
    });

    // a tire works best sideways when it leans a couple of degrees into the corner; upright it gives up a little, leaning out a lot
    this.tilt = W.map((s, i) => { const w = car.wheels[i], into = s.inc * -Math.sign(s.Fy || 1) * w.side * -1; return clamp(1 + .034 * (1 - ((into - 2.4) / 4.6) ** 2) - .024, .82, 1.012); });
    // ---- driveline, solved in small sub-steps together with wheel spin ----
    const gripK = Math.min(.75, .92 / (1 + SPEC.mass * SPEC.comY ** 2 / SPEC.inertia[0]));       // a tall car answers a sideways push at the ground by rolling too, so the tire may ask for less in one step
    const n = 8, h = dt / n, ratio = this.ratio(), drivable = c.shaft > 0 && c.diff > 0;
    const hot = clamp(1 - (this.heat - 118) / 40, .25, 1); this.misfire = c.block < .7 ? (Math.random() < (.75 - c.block) * .5 ? 1 : 0) : 0;
    const power = this.dead || c.block <= .08 || this.heat > 175 ? 0 : (.35 + .65 * c.block) * hot * (c.intake < .4 ? .75 : 1) * (this.misfire ? .15 : 1);
    this.power = power; this.stalled = power === 0;
    // discs heat up with the energy they take in and the pads fade; race pads want some heat first
    for (const [i, s] of W.entries()) { const Q = this.brakeP * SPEC.brake[i < 2 ? 0 : 1] * Math.abs(s.omega); s.discT += dt * (Q / (9000 * SPEC.brakeHeat) - (s.discT - 25) * (.012 + .0011 * kmh)); s.bite = (SPEC.cold < 1 ? SPEC.cold + (1 - SPEC.cold) * clamp((s.discT - 60) / 120, 0, 1) : 1) * (1 - clamp((s.discT - 420 * SPEC.fade ** .35) / 520, 0, .45)); }
    const rearSlip = Math.max(...two.map(i => T[i] && T[i].s.on ? (T[i].s.omega * SPEC.R - T[i].vx) * Math.sign(ratio) / Math.max(3, Math.abs(T[i].vx)) : 0));
    const mudding = SPEC.mudK > 1.8 && W.some(s => s.surf?.road === 3), tcOn = this.assists && this.xf !== 2 && !mudding && !this.burnout && this.handT > 1.4 && Math.abs(this.steer - drift) < 1;
    this.tc += ((tcOn ? clamp(1 - (rearSlip - .15 * Math.min(W[2].cK, W[3].cK) ** 2.5 * (1 - .75 * clamp(Math.abs(this.latG) / (SPEC.mu * this.mug) - .15, 0, 1))) * 5.5, .12, 1) * (this.mug < .9 ? clamp(1 - smooth((Math.abs(drift) - .035) / .16) * (1.05 - this.mug) * 2.2, .10, 1) : 1) : 1) - this.tc) * Math.min(1, dt * 22);
    const thr = this.throttle * this.tc * (this.shiftT > 0 ? .1 : 1);
    // forced induction: a turbo has to spool up on exhaust flow, a belt-driven blower follows the crank
    const B = SPEC.boost, kit = !B ? 0 : c.boost ?? 1, goal = kit * (B ? boostAt(SPEC, this.rpm) : 0) * (B?.tau > .1 ? clamp(Math.max(thr, this.throttle * .85) * 1.25 - .12, 0, 1) : clamp(thr * 1.2, 0, 1)), wasB = this.boost;
    this.boost += (goal - this.boost) * Math.min(1, dt / (B ? goal > this.boost ? B.tau : .09 : .1)); if (B?.tau > .1 && wasB > 2.5 && goal < wasB * .35 && !this.vented) { this.vented = true; this.vent = wasB; } if (goal > this.boost * .8) this.vented = false;
    const away = this.gear === 1 ? clamp(1 - kmh / 9, 0, 1) : 0, slow = Math.min(1, SPEC.redline / 5400), bite = (slow < 1 ? Math.max(700 * slow, SPEC.idle * .95) : 700) + 1700 * slow * thr ** 2 * away, hooked = this.engineW - this.spinW() * ratio < 12, feather = this.assists && this.gear === 1 && !hooked && !this.burnout && !mudding ? (SPEC.muX || 1) * SPEC.mu * 1.12 * SPEC.rearMu * two.reduce((a, i) => a + W[i].load, 0) * SPEC.R / (Math.abs(ratio) * SPEC.eff) * (this.xf === 2 ? 2.3 : 1) : 1e9, gain = boostGain(SPEC, this.boost), shiftCut = this.shiftT > 0;
    for (let k = 0; k < n; k++) {
      const wl = T[2] ? W[2].omega : 0, wr = T[3] ? W[3].omega : 0, fl_ = T[0] ? W[0].omega : 0, fr_ = T[1] ? W[1].omega : 0, wF = (fl_ + fr_) / 2, wR = (wl + wr) / 2, rpm = this.rpm, wd = (wF * DF + wR * DR) * ratio;
      // engine
      let Te = lerpTable(SPEC.torque, Math.max(600, rpm)) * gain - (B?.drag || 0) * (rpm / SPEC.redline) ** 1.2 * (this.boost / (B?.psi || 1)); Te = Math.min(Te, SPEC.fuelW / Math.max(60, this.engineW)) * power * thr * (feather < 1e8 ? clamp((Math.max(SPEC.stall || 0, Math.min(3700, SPEC.redline * .6)) - rpm) / 500, 0, 1) : 1); if (rpm > SPEC.redline) Te = -60;
      Te -= (18 + 42 * (rpm / 6000)) * (1 - thr) * SPEC.liters / 5.7; if (rpm < SPEC.idle && power) Te += (SPEC.idle - rpm) * .9;
      if (!power) Te = -40 * Math.sign(rpm);
      const open = this.shiftT > 0 || this.handP > .3 || !drivable;
      const cap = open ? 0 : Math.min(feather, SPEC.clutch) * (this.assists ? 1 : 1.35) * (SPEC.stall && this.gear === 1 && wd * 9.55 < SPEC.stall * .9 ? clamp((rpm - SPEC.stall + 900 * slow) / (700 * slow), 0, 1) : clamp((rpm - bite) / ((SPEC.soft ? 2300 : 1500) * slow * slow) + .02, 0, 1));
      const raw = (this.engineW - wd) * 42, Tc = clamp(raw, -Math.min(cap, 260), cap), kcl = Math.abs(raw) < cap ? 42 * ratio * ratio / 2 : Math.abs(ratio) > 30 ? Math.abs(Tc / Math.max(1, Math.abs(this.engineW - wd))) * ratio * ratio / 2 : 0;    // crawler gears: ease into step instead of overshooting
      this.engineW = clamp(this.engineW + h * (Te - Tc) / SPEC.engineJ, power ? 45 : 0, Math.max(900, SPEC.redline * .1072));
      const Ta = Tc * ratio * SPEC.eff, cc = DC ? clamp((wR - wF) * 160, -DC * 3, DC * 3) : 0, Tf = (Ta * DF + cc) / 2, Td = (Ta * DR - cc) / 2, flk = SPEC.lockF && !this.lockOff && (this.xf > 1 || SPEC.four !== 2 || SPEC.lockF && this.xf) || !DR ? DR ? clamp((fl_ - fr_) * 160 * SPEC.lockF, -2600 * SPEC.lockF, 2600 * SPEC.lockF) : clamp((fl_ - fr_) * SPEC.lock[2], -1, 1) * Math.min(Math.abs(fl_ - fr_) * SPEC.lock[2], Math.min(900, SPEC.lock[0] + SPEC.lock[1] * Math.abs(Tf))) : 0, lock = SPEC.crawlock && (this.lockOff || kmh > 14) ? clamp((wl - wr) * 60, -260, 260) : clamp((wl - wr) * SPEC.lock[2], -1, 1) * Math.min(Math.abs(wl - wr) * SPEC.lock[2], SPEC.lock[0] + SPEC.lock[1] * Math.abs(Td)) * (c.diff > .5 ? 1 : 0);
      T.forEach((t, i) => {
        if (!t) return; const { w, s } = t, R = t.r;
        const vs = s.omega * R - t.vx, ref = Math.max(Math.abs(t.vx), Math.abs(s.omega * R) * .6, 3);
        const lat = this.tilt[i], sx = vs / ref, sy = -t.vy / Math.max(Math.abs(t.vx), SPEC.comY > .58 ? 4.6 : 3), a = sx / SPEC.peakX, b = sy / SPEC.peakY, rho = Math.hypot(a, b);
        const mf = rho < 1 ? rho * (1.5 - .5 * rho * rho) : SPEC.fall + (1 - SPEC.fall) * Math.exp(-(rho - 1) * .55), F = t.mu * s.load * mf / Math.max(rho, 1e-6);
        const Fx = s.on ? F * a * (i > 1 ? SPEC.muX || 1 : 1) : 0; let Fy = s.on ? F * b * lat * SPEC.latK : 0;
        const most = s.load / g * Math.abs(t.vy) / dt * gripK; Fy = clamp(Fy, -most, most) + (s.on ? clamp(s.inc, -14, 14) * w.side * .0085 * s.load * s.cK * clamp(kmh / 5, 0, 1) : 0);
        const C = Math.abs(vs) > 1e-4 ? Math.abs(Fx / vs) : 0;
        const drv = i > 1 ? DR || DC ? Td + (i === 2 ? -lock : lock) : 0 : DF || DC ? Tf + (i === 0 ? -flk : flk) : 0, share = i > 1 ? DR : DF;
        const den = SPEC.wheelI + h * (C * R * R + kcl * share + (DC ? 80 : 0));
        let om = s.omega + h * (drv - Fx * R) / den;
        // brakes: ABS eases a wheel that is about to lock, a damaged caliper holds less
        const front = i < 2; let bt = this.brakeP * SPEC.brake[front ? 0 : 1] * w.brake * s.bite; if (this.burnout && two.includes(i) && (DF * DR < .02 || !front)) bt = 0;
        if (this.assists && kmh > 2.5 && sx < -.13) bt *= .25;
        if (!front) bt += this.handP * SPEC.hand * Math.max(.3, w.brake);
        bt += ROLL(kmh) * s.load * R * (w.tireOff ? 7 : 1 + 13 * (1 - w.pressure)) + (w.dmg > 12 ? 60 : 0) + (!inp.gas && !inp.brake && kmh < .6 ? 160 : 0);
        const cut = h * bt / den; om = Math.abs(om) < cut ? 0 : om - Math.sign(om) * cut;
        s.omega = clamp(om, -400, 400); t.Fx += (Fx - (s.on && s.surf?.drag ? s.surf.drag * s.load * clamp(t.vx / 2, -1, 1) : 0)) / n; t.Fy += Fy / n; s.sx = sx; s.sy = sy; s.rho = rho; s.slip = Math.hypot(vs, t.vy);
      });
    }

    // ---- apply everything to the body ----
    for (const t of T) {
      if (!t) continue; const { w, s } = t; s.spin += s.omega * dt; { const P = s.on ? s.slip * Math.hypot(t.Fx, t.Fy) : 0; s.hot = clamp(s.hot + dt * (P / 42000 - .55 * s.hot), 0, 1.5); this.warm(w, s, P, dt, kmh); } s.Fx = t.Fx; s.Fy = t.Fy;
      if (!s.on) { s.slip = 0; s.rho = 0; continue; }
      const J = s.normal.clone().multiplyScalar(s.load).addScaledVector(t.f, t.Fx).addScaledVector(t.side, t.Fy).multiplyScalar(dt);
      chassis.applyImpulseAtPoint(J, s.point, true);
      const kt = 14000 + 212000 * w.pressure; s.deflect += (clamp(s.load / kt, .004, .082) - s.deflect) * .35;
      // running on a flat tears it up; hard bottoming hurts the corner
      const roll = Math.abs(s.omega) * SPEC.R * dt;
      if (w.leak && w.pressure > 0) w.pressure = Math.max(0, w.pressure - w.leak * dt);
      if (w.pressure < .3 && !w.tireOff) { w.wear += roll * (.0011 + .00012 * kmh) + s.slip * dt * .003; if (w.wear >= 1) w.tireOff = w.shed = true; }
      const tall = car.tall = Math.max(0, SPEC.R - .34) * 1.5; if (s.bump > .035 + tall && !(tall > .05)) { w.dmg += (s.bump - .035) * 40; w.dents.length < 4 && s.bump > .07 && w.dents.push({ a: s.spin - Math.PI / 2, d: Math.min(.03, s.bump * .15) }), w.dentsDirty = true; }
    }
    chassis.applyImpulse(lin.clone().multiplyScalar(-.5 * 1.2 * SPEC.cdA * lin.length() * dt), true);
    if ((SPEC.dfF || SPEC.dfR) && up.y > .3) for (const [k, x] of [[SPEC.dfF, SPEC.axF + .36], [SPEC.dfR, SPEC.axR - .45]]) if (k) chassis.applyImpulseAtPoint(up.clone().multiplyScalar(-.6 * k * vF * vF * dt), toWorld(V(x, .5, 0)), true);       // splitter and wing press the car down

    if (SPEC.tracks && W.some(s => s.on)) { const v = Math.hypot(vF, vR); chassis.applyImpulse(lin.clone().multiplyScalar(-dt * SPEC.mass * (.10 + Math.max(0, v - 29) * 3.2 / Math.max(1, v))), true); }       // steel links cost effort to bend and will not go faster than about 75 mph
    // ---- stability control: brakes one side to stop the tail coming round. Lets a handbrake slide hang out further, weakens with speed, off with the assists ----
    const beta = Math.atan2(vR, Math.max(3, Math.abs(vF))), hold = this.handT < 2.6 || (this.beta > .42 && inp.gas); this.beta = Math.abs(beta); this.betaS = beta; this.esc = 0;
    if (this.assists && kmh > 3 && W.filter(s => s.on).length > 2 && ang.y * beta > 0) {
      const lim = (hold ? .40 + .25 * (SPEC.lockA - .5) : .085 + .045 * (this.tame || 0)) * (this.aid ? 1 : .7), over = clamp((Math.abs(beta) - lim) / .22, 0, 1), fade = clamp(1.25 - (kmh - 30) / 22, .22, 1); this.esc = over * fade;
      chassis.applyTorqueImpulse(up.clone().multiplyScalar(-Math.sign(ang.y) * Math.min(Math.abs(ang.y) * 11000, hold ? 15000 : 8200) * this.esc * dt), true);
    }

    if (SPEC.ayc && kmh > 6) chassis.applyTorqueImpulse(up.clone().multiplyScalar(this.steerIn * (.35 + .65 * thr) * SPEC.ayc * 1500 * dt), true);
    // ---- temperature ----
    const flow = .25 + clamp(kmh / 25, 0, 1), make = power ? .35 + thr * this.rpm / 2600 * (gain * lerpTable(SPEC.torque, this.rpm) / 460) ** .7 : 0;
    this.heat += dt * (make * 2.1 - (this.heat - 88) * .10 * SPEC.cool * flow * (.04 + .96 * c.radiator * c.coolant) - (this.heat - 20) * .002);
    if (c.radiator < .85 && c.coolant > 0) c.coolant = Math.max(0, c.coolant - dt * (1 - c.radiator) * .05);
    if (this.heat > 135 && power) c.block = Math.max(0, c.block - dt * .012);
  }
}
