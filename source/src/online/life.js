// The shared traffic and people, seen from one player's side. The server says what is where; this puts it on the road, moves it smoothly between
// two words, and tells the server when this player's vehicle or gun hits something. Whoever hits a car or a person moves it until it lies still.
import * as THREE from 'three';
import * as L from '../net/lifeproto.js';
import { FLEET } from '../fleetspec.js';
import { template, look } from '../npccar.js';
import { dress } from '../people.js';
import { dice, same } from '../net/mix.js';
import { unpack } from '../net/harm.js';
import { groups, G_WORLD, G_CAR, G_DEB, G_NPC } from '../layers.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = q => new THREE.Quaternion(q.x ?? q[0], q.y ?? q[1], q.z ?? q[2], q.w ?? q[3]), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), OY = .5, UP = V(0, 1, 0), turn = a => a - Math.round(a / 6.283185307) * 6.283185307, arr = v => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)], { CF, PF } = L, WHOLE = groups(G_NPC, G_WORLD | G_CAR | G_DEB | G_NPC), GUIDED = groups(G_NPC, G_CAR | G_DEB | G_NPC), seed = () => 1 + (Math.random() * 2147483000 | 0), MINDS = ['drive', 'shock', 'pull', 'parkup', 'dead', 'crewed'];
export class Shared {
  /** o: { traffic, peds, rescuers, link, chassis, others, me(): my number, riding(): am I somebody's passenger, gunner(): with a gun, low, blast(p), blood } */
  constructor(o) { Object.assign(this, o); this.on = false; this.map = new Map(); this.folk_ = new Map(); this.stats = { in: 0, claims: 0, denied: 0, news: 0 }; this.out = 0; this.pend = new Map(); }
  start() { this.on = true; this.traffic.share = this.peds.share = this.rescuers.share = this; this.clear(); this.ask(); }
  ask(off = this.off_) { this.off_ = off; this.clear(); this.link.send({ t: 'life', low: this.low ? 1 : 0, off: off ? 1 : 0 }); }
  stop() { if (!this.on) return; this.on = false; this.clear(); this.traffic.share = this.peds.share = this.rescuers.share = null; this.traffic.fill = true; }
  clear() { const T = this.traffic, was = T.share; T.share = this.peds.share = null; T.wipe(); this.peds.wipe(); T.share = this.peds.share = was; this.map.clear(); this.folk_.clear(); this.pend.clear(); this.rescuers.units = []; T.sirens = []; }
  get now() { return this.link.now(); }
  age(t) { return ((this.now >>> 0) - t | 0) / 1000; }

  // ---------- the news ----------
  packet(D) {
    if (!this.on) return; const t = D.getUint32(1, true), ox = D.getInt16(5, true), oz = D.getInt16(7, true); let o = 9; const n = () => { const v = D.getUint16(o, true); o += 2; return v; }; this.stats.in += D.byteLength; this.stats.news++;
    for (let k = n(); k > 0; k--, o += L.NEWCAR) this.addCar(D.getUint16(o, true), D.getUint8(o + 2), D.getUint32(o + 3, true), D.getUint8(o + 7)); for (let k = n(); k > 0; k--, o += L.CAR) { const s = L.getCar(D, o, ox, oz); s.t = t - s.late; this.carNews(s); } for (let k = n(); k > 0; k--, o += L.LOOSE) { const s = L.getLoose(D, o); s.t = t; this.looseNews(s); } for (let k = n(); k > 0; k--, o += 2) this.dropCar(D.getUint16(o, true));
    for (let k = n(); k > 0; k--, o += L.NEWPED) this.addMan(D.getUint16(o, true), D.getUint32(o + 2, true), L.KINDS[D.getUint8(o + 6)] || ''); for (let k = n(); k > 0; k--, o += L.PED) { const s = L.getPed(D, o, ox, oz); s.t = t; this.manNews(s); } for (let k = n(); k > 0; k--, o += L.BODY) { const s = L.getBody(D, o), p = this.folk_.get(s.id); if (p) p.want = s; } for (let k = n(); k > 0; k--, o += 2) this.dropMan(D.getUint16(o, true));
  }
  hear(m) {
    switch (m.t) {
      case 'nh': return this.heardHit(m); case 'ph': return this.heardMan(m);
      case 'nc': for (const q of m.l) { const c = this.map.get(q.id); if (c) { c.hits = q.hits; c.fit = q.fit; c.made = 0; } } return;
      case 'pb': for (const q of m.l) { const p = this.folk_.get(q.id); if (!p) continue; p.body = unpack(q.b); p.fate = q.f; p.look.blood = q.f === 'down' ? 0 : .25 + .75 * (1 - p.body.hp); if (q.x) { p.x = q.x[0]; p.z = q.x[2]; p.y = q.x[1] - .12; p.yaw = q.yaw; same(q.k, () => this.peds.fling(p, V(), { x: rand(-1.5, 1.5), y: 0, z: rand(-1.5, 1.5) }, 0, {})); p.want = { x: q.x[0], y: q.x[1], z: q.x[2] }; if (p.body.bleed > .002 || p.body.hp <= 0) this.blood()?.pool(p.x, p.z, .8, p.y); } } return;
      case 'nx': { const c = this.map.get(m.id); this.stats.denied++; if (c?.mode === 'mine') { c.mode = 'far'; c.loose = null; } return; } case 'px': this.stats.denied++; return;
      case 'thr': { const c = this.map.get(m.id); if (c) c.off_ = 1; return; }
      case 'towed': for (const i of m.l) this.traffic.parkedState.set(i - L.PARK0, 'gone'); return; case 'back_': for (const i of m.l) if (!this.map.has(i)) this.traffic.parkedState.delete(i - L.PARK0); return;
    }
  }

  // ---------- cars ----------
  addCar(id, model, sd, f) {
    const T = this.traffic; if (this.map.has(id)) this.dropCar(id); let c; if (f & 1) { const i = id - L.PARK0; T.parkedState.delete(i); c = T.parked.get(i) || T.parkOne(T.city.plan.parked[i]); if (!c) return; T.parked.delete(i); T.parkedState.set(i, 'gone'); c.pi = i; } else { c = T.make(FLEET[model].id, 'downtown'); c.look = look(FLEET[model].id, dice(sd)); }
    c.id = id; c.net = 1; c.mode = 'net'; c.mind = 'drive'; c.hits = []; c.made = 0; c.s = null; c.loose = null; c.e = V(); c.ey = 0; c.fit = 1; if (f & 2) c.late_ = 1; c.fresh_ = 1; T.cars.push(c); this.map.set(id, c); return c;
  }
  /** a parked car this player has just touched joins the shared ones */
  adopt(c) { const T = this.traffic, id = L.PARK0 + c.pi; if (c.net) return c; T.parked.delete(c.pi); T.parkedState.set(c.pi, 'gone'); c.id = id; c.net = 1; c.mode = 'mine'; c.hits = []; c.made = 0; c.e = V(); c.ey = 0; c.fit = 1; c.s = null; T.cars.push(c); this.map.set(id, c); return c; }
  dropCar(id) { const c = this.map.get(id); if (!c) return; this.map.delete(id); this.traffic.remove(c); }
  carNews(s) {
    const c = this.map.get(s.id); if (!c || c.mode === 'mine' && this.now - c.at < 1500) return; const g = L.guess(s, clamp(this.age(s.t), 0, 1.5), {}), was = c.mode; c.s = s; c.mode = 'net'; c.loose = null; c.mind = MINDS[s.mind] || 'drive'; c.fit = s.fit; c.slack = false;
    if (c.fresh_) { c.fresh_ = 0; c.e.set(0, 0, 0); c.ey = 0; c.pos.set(g.x, g.y, g.z); c.yaw = g.yaw; c.quat.setFromAxisAngle(UP, g.yaw); } else { c.e.set(c.pos.x - g.x, c.pos.y - g.y, c.pos.z - g.z); if (c.e.length() > 7) c.e.set(0, 0, 0); c.ey = turn(c.yaw - g.yaw); if (was !== 'net') { c.q0 = c.quat.clone(); c.qk = 1; } }
    const f = s.f; c.blinkL = f & CF.left ? 1 : 0; c.blinkR = f & CF.right ? 1 : 0; c.hz = f & CF.hazard ? 1 : 0; c.siren = f & CF.siren ? 1 : 0; c.brk = f & CF.brake; c.a = f & CF.brake ? Math.min(s.a, -.6) : s.a; c.work = f & CF.work ? 1 : 0; if (f & CF.horn && !(c.hornT > this.traffic.t)) { c.hornT = this.traffic.t + 1.5; this.traffic.events.push({ t: 'horn', c }); } c.v = g.v; if (/^(police|ambulance|fire)$/.test(c.T.id) && (c.siren || c.work)) { c.duty = { kind: c.T.id, s: c.work ? 'scene' : 'go', I: { x: c.pos.x, z: c.pos.z }, t: 99 }; if (!this.rescuers.units.includes(c)) this.rescuers.units.push(c); } else if (c.duty) c.duty.s = 'leave';
  }
  looseNews(s) { const c = this.map.get(s.id); if (!c || c.mode === 'mine' && this.now - c.at < 1200) return; const p = V(s.x, s.y, s.z), q = Q(s.q), o = V(0, OY, 0).applyQuaternion(q); if (c.fresh_) { c.fresh_ = 0; c.e.set(0, 0, 0); c.pos.copy(p).sub(o); c.quat.copy(q); } else { c.e.copy(c.pos).add(V(0, OY, 0).applyQuaternion(c.quat)).sub(p); if (c.e.length() > 6) c.e.set(0, 0, 0); c.q0 = c.quat.clone(); c.qk = 1; } c.loose = { ...s, p, q }; c.mode = 'far'; c.s = null; c.mind = c.mind === 'dead' ? 'dead' : 'shock'; c.siren = 0; c.hz = 1; c.a = 0; }
  /** the damage so far, laid on in one go: for somebody who was not there */
  catchUp(c) { const T = this.traffic; if (c.made >= c.hits.length) return false; if (!c.car) { if (c.T.S.bike && !c.parked) c.off_ = 1; T.awake(c); } let n = 0; while (c.made < c.hits.length && n++ < 3) this.lay(c, c.hits[c.made++], null); if (c.late_) c.off_ = 1; T.outline(c); return true; }
  /** the same blow falls the same way for everybody. ctx: where it happened, for the pieces that fly; null when it was long ago */
  lay(c, h, ctx) {
    const K = c.car, P = V(...h.p), n = V(...h.n), T = this.traffic; let groups_ = [], glass = []; const add = r => { groups_.push(...r.groups); glass.push(...r.glass); };
    same(h.k, () => { if (h.d === 1) add(K.pierce(P, n, [h.e[0], h.e[1]])); else if (h.d === 2) { for (const [x, y, z] of [[.6, .7, .3], [-.6, .7, -.3], [.1, 1, 0], [.8, .5, -.5], [-.8, .5, .5]]) add(K.impact(V(x * c.HL, y, z), V(.2, .1, .2), V(x * .3, 1, z * .6).normalize(), 21)); for (const p of K.pieces) if (p.on && p.body) K.scratch(p, .35); K.comp.block = K.comp.fuel = 0; } else if (h.s > 0) add(K.impact(P, V(...h.e), n, h.s)); });
    if (ctx) { T.debris.queue(K, groups_, ctx); for (const g of glass) { T.fx.shatter(g, ctx); T.events.push({ t: 'glass', c }); } if (h.d !== 1) T.events.push({ t: 'crash', c, s: h.s, n: groups_.length }); } c.last = { s: h.s, n: h.n, at: h.p, groups: groups_.map(g => g.length), glass: glass.length }; return groups_.length;
  }
  /** pick up the car where it is and let it tumble by itself */
  free(c) { const T = this.traffic; if (!c.B) T.body(c, !!c.parked); c.slack = false; c.calm = 0; c.guided = 0; c.B.setGravityScale(1, true); for (const k of c.cols) k.setCollisionGroups(WHOLE); c.B.wakeUp(); }
  /** something of this player's has hit car c. Returns true if it is ours to decide */
  may(gun) { return this.on && !this.mute && !this.off_ && (!this.riding() || gun && this.gunner()); }
  impact(c, hit, gun) {
    if (!this.may(gun ?? !hit.t) || c.gone) return; const T = this.traffic; if (c.car && T.t - (c.hitT || -9) < 1.5 && hit.mag < (c.mode === 'mine' ? 5 : 2.6) && c.mode === 'mine') return; c.hitT = T.t; const s = Math.min(hit.mag, hit.dv.length() * 1.2 + 2) * 1.45; if (s < 1.6) { if (hit.mag > .9 && c.mode !== 'mine') this.claim(c, { p: [0, 0, 0], e: [0, 0, 0], n: [0, 1, 0], s: 0, k: 1 }, hit); return; }
    const { P, ext, n } = T.measure(c, hit); this.claim(c, { p: P.toArray(), e: ext.toArray(), n: n.toArray(), s, k: seed(), j: Math.min(hit.mag, hit.dv.length()) }, hit, gun);
  }
  claim(c, raw, hit, gun) {
    const T = this.traffic, h = L.blow(raw); if (!c.net) this.adopt(c); while (h.s > 0 && c.hits.length > c.made) if (!this.catchUp(c)) break; if (c.B && c.mode !== 'mine' && hit?.vel) { const v = c.B.linvel(); if (!Number.isFinite(v.x)) return; } this.free(c); c.mode = 'mine'; c.at = this.now; c.still_ = 0; c.loose = null; c.siren = 0; if (c.mind !== 'dead') { c.mind = 'shock'; c.hz = 1; }
    if (h.s > 0) { this.crash(c, h, { vel: hit?.vel || V().copy(c.B.linvel()), ang: hit?.ang || V(), pos: hit?.pos || V().copy(c.B.translation()), q: hit?.q || Q(c.B.rotation()) }, 1); this.stats.claims++; } const t = c.B.translation(), q = Q(c.B.rotation()).normalize(), v = c.B.linvel(), w = c.B.angvel(), lim = (a, k) => a.map(x => +clamp(x, -k, k).toFixed(3)); this.link.send({ t: 'nh', id: c.id, h, x: arr(t), q: [q.x, q.y, q.z, q.w].map(x => +x.toFixed(5)), v: lim([v.x, v.y, v.z], 90), w: lim([w.x, w.y, w.z], 40), fit: +(c.fit ?? 1).toFixed(2), dead: c.mind === 'dead' ? 1 : 0, ...(gun ? { g: 1 } : {}) });
  }
  crash(c, h, w, mine) {
    const T = this.traffic, S = c.T.S; T.stats.crashes++; if (S.bike && !c.parked && !c.off_) { c.off_ = 1; c.mind = 'dead'; if (mine) T.onRider?.(c, { vel: w.vel, dv: V(...h.n).multiplyScalar(h.j || 3).applyQuaternion(w.q) }); } if (!c.car) T.awake(c); if (!c.car) return; const n = V(...h.n), at = V(...h.p).setY(h.p[1] - OY).applyQuaternion(w.q).add(w.pos), hit = { ...w, dv: n.clone().applyQuaternion(w.q).multiplyScalar(h.j || 1) }; c.hits.push(h); c.made = c.hits.length;
    this.lay(c, h, { ...w, point: at, push: hit.dv.clone().normalize(), s: h.s }); T.outline(c); c.fit = c.car.fitness(); if (h.d === 2) { c.fit = 0; c.mind = 'dead'; } if (!c.parked && !S.bike && !c.off_ && h.d !== 1) same(h.k + 1, () => { this.own_ = mine; T.onHurt?.(c, hit, h.j || h.s * .6); this.own_ = 0; }); if (c.parked) c.alarm = 14; if (c.fit < .02) c.mind = 'dead';
  }
  heardHit(m) {
    const c = this.map.get(m.id); this.heardN = (this.heardN || 0) + 1; if (!c) return; const T = this.traffic; if (c.hits.length > c.made) while (this.catchUp(c)); c.made = c.hits.length; const q = Q(m.q), p = V(...m.x); this.looseNews({ id: m.id, x: m.x[0], y: m.x[1], z: m.x[2], q: m.q, v: m.v, w: m.w, t: this.now >>> 0 }); c.mode = 'far'; if (m.h.d === 2) this.blast?.(p.clone()); if (m.h.s > 0) { if (c.dist < 200) this.crash(c, m.h, { vel: V(...m.v), ang: V(...m.w), pos: p, q }, 0); else { c.hits.push(m.h); } } void T;
  }
  /** a bullet */
  pierce(c, P, dir, at, d, w) { if (!this.may(1)) return; const t = performance.now(); if (t - (c.shotT || 0) < 85) { c.shotN = (c.shotN || 0) + 1; return; } c.shotT = t; const k = 1 + Math.min(4, c.shotN || 0) * .6; c.shotN = 0; const u = dir.clone().normalize(); this.claim(c, { p: [clamp(P.x, -11, 11), clamp(P.y, -11, 11), clamp(P.z, -11, 11)], e: [Math.min(8, (w?.[0] ?? 1) * k), Math.min(8, (w?.[1] ?? 1) * k), 0], n: u.toArray(), s: 7, k: seed(), d: 1, j: 1 }, null, 1); c.B?.applyImpulse({ x: d.x * 90, y: 20, z: d.z * 90 }, true); }
  explode(c) { if (!this.may(1)) return; this.claim(c, { p: [0, .6, 0], e: [0, 0, 0], n: [0, 1, 0], s: 22, k: seed(), d: 2, j: 6 }, null, 1); }
  /** how many loose bricks can be shown: the furthest wreck goes back to being a plain car until it is near again */
  tuck() { const T = this.traffic, c = T.wrecks.reduce((a, b) => b.dist > a.dist ? b : a); T.wrecks.splice(T.wrecks.indexOf(c), 1); c.car?.dispose(); c.car = null; c.made = 0; c.reg = null; c.now = null; }
  /** did this touch come from me, or from a car I am moving? Others tell about theirs */
  touch(c, o) { if (c.mode === 'mine') return true; const b = o.parent(); if (!b) return false; if (b.handle === this.chassis.handle) return !this.riding(); return this.traffic.handles.get(o.handle)?.mode === 'mine'; }

  // ---------- one step ----------
  step(dt, P) {
    const T = this.traffic, now = this.now; T.t += dt; T.signals.step(dt, P); T.tick = (T.tick || 0) + 1; const H = T.hazards = [{ player: 1, x: P.x, z: P.z, vx: P.vx, vz: P.vz, fx: Math.cos(P.yaw), fz: -Math.sin(P.yaw), hl: 2.3, hw: .95 }]; const near = this.near_ ||= []; near.length = 0; for (const c of T.cars) { c.dist = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); near.push(c); if (c.mode !== 'net' && c.dist < 200) H.push({ ref: c, x: c.pos.x, z: c.pos.z, vx: 0, vz: 0, fx: Math.cos(c.yaw), fz: -Math.sin(c.yaw), hl: c.HL, hw: c.T.HW }); } near.sort((a, b) => a.dist - b.dist); let phys = 0, built = 0;
    for (const c of near) {
      if (c.gone) continue; if (c.made < c.hits.length && c.dist < (this.low ? 70 : 150) && !built && (T.wrecks.length < T.maxLive || c.car || T.wrecks.some(w => w.dist > c.dist + 15))) built = this.catchUp(c) ? 1 : 0;
      if (c.mode === 'mine') { if (!c.B) this.free(c); T.phys(c, dt); phys++; c.hz = 1; const v = c.B.linvel(), s = Math.hypot(v.x, v.y, v.z); c.still_ = s < .16 || c.slack ? (c.still_ || 0) + dt : 0; if ((c.still_ > .9 || now - c.at > 25000) && c.at && now - c.at > 700) this.settleOne(c); continue; }
      const p = c.want ||= V(), q = c.wantQ ||= new THREE.Quaternion(), k = Math.exp(-dt * (c.dist < 60 ? 6 : 4)); c.e.multiplyScalar(k); let v = 0;
      if (c.mode === 'net' && c.s) {
        const a = clamp((now - this.long(c.s.t)) / 1000, 0, 3), g = L.guess(c.s, a, c.g ||= {}); c.ey *= k; v = g.v; const yaw = g.yaw + c.ey, w = c.s.w, st = clamp(Math.atan(w * c.T.S.wb / Math.max(2.5, v)), -.55, .55); c.steer += (st - c.steer) * Math.min(1, dt * 6); c.pitch += (clamp(-c.s.a * .008, -.03, .035) + Math.atan(c.s.s) - c.pitch) * Math.min(1, dt * 5); c.roll += ((c.T.S.bike ? clamp(-v * w * 1.1 / 9.8, -.6, .6) : clamp(v * w * .012, -.05, .05)) - c.roll) * Math.min(1, dt * 4); (this.eu ||= new THREE.Euler()).set(c.roll, yaw, c.pitch, 'YZX'); q.setFromEuler(this.eu); p.set(g.x + c.e.x, g.y + c.e.y, g.z + c.e.z); c.yaw = yaw; if (c.qk > 0) { c.qk = Math.max(0, c.qk - dt * 1.6); q.slerp(c.q0, c.qk * c.qk); } c.v = v; for (const u of c.wheels) { u.spin += v * dt / c.T.S.R; u.y = c.T.S.R; } c.wheels[0].steer = c.wheels[1].steer = c.steer;
      } else if (c.loose) { const s = c.loose, a = clamp((now - this.long(s.t)) / 1000, 0, .3), wl = Math.hypot(...s.w); q.copy(s.q); if (wl > .05) q.premultiply(new THREE.Quaternion().setFromAxisAngle(V(...s.w).divideScalar(wl), wl * a)); if (c.qk > 0) { c.qk = Math.max(0, c.qk - dt * 6); q.slerp(c.q0, c.qk); } const o = V(0, OY, 0).applyQuaternion(q); p.set(s.x + s.v[0] * a + c.e.x - o.x, s.y + s.v[1] * a + c.e.y - o.y, s.z + s.v[2] * a + c.e.z - o.z); const f = V(1, 0, 0).applyQuaternion(q); c.v = s.v[0] * f.x + s.v[2] * f.z; c.yaw = Math.atan2(-f.z, f.x); for (const u of c.wheels) u.spin += c.v * dt / c.T.S.R; } else { p.copy(c.pos); q.copy(c.quat); }
      // near this player it is solid: a body is led along the same way, so that it can be hit
      const inR = c.dist < (c.B ? 58 : 44) && phys < T.maxPhys; if (inR && !c.B) { c.pos.copy(p); c.quat.copy(q); T.body(c); c.B.setGravityScale(0, true); c.guided = 1; for (const o of c.cols) o.setCollisionGroups(GUIDED); } else if (!inR && c.B && !c.hit) T.unbody(c); if (c.B) { phys++; if (!c.guided) { c.guided = 1; c.B.setGravityScale(0, true); for (const o of c.cols) o.setCollisionGroups(GUIDED); } if (!c.hit) this.lead(c, p, q, dt); } c.pos.copy(p); c.quat.copy(q);
    }
    for (const c of [...T.parked.values()]) { c.dist = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (c.dist < 30 && !c.B) T.body(c, true); else if (c.dist > 42 && c.B && !c.car && c.slack) T.unbody(c); if (c.B) T.phys(c, dt); if (c.alarm > 0) c.alarm -= dt; } if ((this.st = (this.st || 0) + dt) > .1) { this.st = 0; this.stream(); }
  }
  /** a time from the wire next to the clock we have */
  long(t) { const n = this.now; return n - ((n >>> 0) - t | 0); }
  lead(c, p, q, dt) { const B = c.B, t = B.translation(), o = V(0, OY, 0).applyQuaternion(q), vx = (p.x + o.x - t.x) / dt, vy = (p.y + o.y - t.y) / dt, vz = (p.z + o.z - t.z) / dt; if (Math.hypot(vx, vy, vz) > 75 || !B.isDynamic()) { B.setTranslation({ x: p.x + o.x, y: p.y + o.y, z: p.z + o.z }, true); B.setRotation(q, true); const f = V(c.v, 0, 0).applyQuaternion(q); B.setLinvel(f, true); B.setAngvel({ x: 0, y: 0, z: 0 }, true); } else { B.setLinvel({ x: vx, y: vy, z: vz }, true); const d = q.clone().multiply(Q(B.rotation()).invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); const s = Math.hypot(d.x, d.y, d.z), a = 2 * Math.atan2(s, d.w) / dt; B.setAngvel(s > 1e-5 ? { x: d.x / s * a, y: d.y / s * a, z: d.z / s * a } : { x: 0, y: 0, z: 0 }, true); } c.pre = V().copy(B.linvel()); c.prew = V().copy(B.angvel()); c.pp = V().copy(B.translation()); c.pq = Q(B.rotation()); c.up = 1; }
  settle(dt, P) {
    const T = this.traffic; for (const c of T.cars) { if (!c.B) continue; T.after(c); if (c.mode === 'mine') T.read(c); else if (c.hit && c.guided) { c.guided = 0; c.B.setGravityScale(1, true); } } for (const c of [...T.parked.values()]) { if (!c.B) continue; T.after(c); if (!c.slack) { T.read(c); c.home_ ||= c.pos.clone(); if (c.home_.distanceTo(c.pos) > .12 && !c.hit && T.t - (c.hitT || -9) > .3) { const by = c.touched && T.t - c.touched < 1.5; c.hitT = T.t; if (by && this.may()) this.claim(c, { p: [0, 0, 0], e: [0, 0, 0], n: [0, 1, 0], s: 0, k: 1 }, null); } } else c.home_ = null; }
    let n = 0; while (T.queue.length && n++ < (this.low ? 1 : 3)) T.impact(...T.queue.shift()); void dt; void P;
  }
  /** it lies still: the server decides whether its driver can go on */
  settleOne(c) { const t = c.B.translation(), q = Q(c.B.rotation()).normalize(); c.mode = 'far'; c.at = 0; c.e.set(0, 0, 0); c.loose = { x: t.x, y: t.y, z: t.z, v: [0, 0, 0], w: [0, 0, 0], q, t: this.now >>> 0 }; this.stream([c]); this.link.send({ t: 'nr', id: c.id, fit: +(c.fit ?? 1).toFixed(2), dead: c.mind === 'dead' || c.parked ? 1 : 0 }); }
  /** ten times a second: where the cars and people are that this player's game is moving */
  stream(only) {
    const C = [], M = []; if (only) C.push(...only); else { for (const c of this.map.values()) if (c.mode === 'mine' && c.B && C.length < 24) C.push(c); for (const p of this.folk_.values()) if (p.own === this.me() && p.doll && M.length < 40) M.push(p); } if (!C.length && !M.length) return; const D = new DataView(new ArrayBuffer(3 + C.length * L.LOOSE + M.length * L.BODY)); D.setUint8(0, L.T_LOOSE); D.setUint8(1, C.length); D.setUint8(2, M.length); let o = 3; for (const c of C) { const t = c.B.translation(), q = Q(c.B.rotation()).normalize(), v = only ? { x: 0, y: 0, z: 0 } : c.B.linvel(), w = only ? { x: 0, y: 0, z: 0 } : c.B.angvel(); L.putLoose(D, o, c.id, { x: t.x, y: t.y, z: t.z, q: [q.x, q.y, q.z, q.w], v: [v.x, v.y, v.z], w: [w.x, w.y, w.z] }); o += L.LOOSE; } for (const p of M) { L.putBody(D, o, p.id, p); o += L.BODY; } this.link.raw(D.buffer);
    if (!only) for (const p of M) if (!p.doll.B) { p.own = 0; this.link.send({ t: 'pl', id: p.id }); }
  }

  // ---------- people ----------
  addMan(id, sd, kind) { this.dropMan(id); const P = this.peds, p = same(sd, () => { const r = Math.random; const q = P.make({ kind: '' }); void r; q.look = dress(P.env.season, kind === 'rider' || kind === 'driver' ? '' : kind); q.seed = Math.random(); return q; }); Object.assign(p, { id, net: 1, kind, s: null, e: V(), post: kind === 'fish' ? { rod: 1 } : null, x: 0, z: 0, y: 0, fresh_: 1, dist: 99 }); if (kind === 'rider') p.look.o = 16 | 128; this.folk_.set(id, p); P.list.push(p); return p; }
  dropMan(id) { const p = this.folk_.get(id); if (!p) return; this.folk_.delete(id); p.doll?.free(); p.doll = null; const i = this.peds.list.indexOf(p); if (i >= 0) this.peds.list.splice(i, 1); }
  manNews(s) {
    const p = this.folk_.get(s.id); if (!p) return; if (p.doll && p.at && this.now - p.at < 900) return; const g = L.step(s, clamp(this.age(s.t), 0, 1), {}); if (p.doll) { p.doll.free(); p.doll = null; p.want = null; p.own = 0; } if (p.fresh_) { p.fresh_ = 0; p.x = g.x; p.z = g.z; p.y = s.y; p.yaw = s.yaw; p.e.set(0, 0, 0); } else { p.e.set(p.x - g.x, 0, p.z - g.z); if (p.e.length() > 5) p.e.set(0, 0, 0); } p.s = s; p.flee = s.f & PF.flee ? 1 : 0; p.limp = s.f & PF.limp ? 1 : 0; p.saved = s.f & PF.saved ? 1 : 0; p.bleeds = s.f & PF.bleed; p.pose = L.POSES[s.pose]; p.mind = /crawl|help/.test(p.pose) ? p.pose : 'walk';
  }
  /** a blow to somebody: decided by whoever did it, felt the same by all */
  man(p, h, c) { if (!this.may(h.o?.kind !== 'car')) return; if (p.at && this.now - p.at < 250) return; p.at = this.now; const r = v => +(+v).toFixed(2), m = { o: h.o ? { ...h.o, mph: r(h.o.mph || 0), kg: Math.round(h.o.kg || 1500), high: h.o.high ? 1 : 0 } : null, v: [r(h.v.x), r(h.v.y), r(h.v.z)], w: [r(h.w.x), r(h.w.y), r(h.w.z)], amt: 0, k: seed(), s: r(h.s || 0), tip: h.tip ?? .5 }; p.own = this.me(); this.stats.claims++; this.link.send({ t: 'ph', id: p.id, h: m, x: [r(p.x), r(p.y), r(p.z)], yaw: r(p.yaw) }); this.fell(p, m, c); }
  fell(p, h, c) { const P = this.peds; p.want = null; same(h.k, () => P.land(p, { ...h, v: V(...h.v), w: { x: h.w[0], y: h.w[1], z: h.w[2] } }, c)); }
  heardMan(m) { const p = this.folk_.get(m.id); this.heardP = (this.heardP || 0) + 1; if (!p) return; if (p.doll && !p.doll.B) { p.doll = null; } if (!p.doll) { p.x = m.x[0]; p.y = m.x[1]; p.z = m.x[2]; p.yaw = m.yaw; } p.fresh_ = 0; p.at = this.now; p.own = m.own; const e = m.c && this.others.map.get(m.c), c = e?.r ? { mate: e, hl: e.r.b.hl, hw: e.r.b.hw, vx: m.h.v[0], vz: m.h.v[2], v: m.h.s } : null; this.fell(p, m.h, c); p.body = unpack(m.b); p.fate = m.f; }
  /** a rider or a driver leaves the vehicle through the air: the server makes the person */
  thrown(c, h) { if (!this.own_ && c.mode !== 'mine') return; if (c.threw) return; c.threw = 1; const r = v => +(+v).toFixed(2); this.link.send({ t: 'pr', id: c.id, bike: h.bike ? 1 : 0, x: h.x.map(r), h: { o: { mph: r(h.mph), kind: 'car' }, v: h.v.map(r), w: h.w.map(r), amt: r(Math.min(2, h.amt)), k: seed(), s: r(h.s) } }); }
  folk(dt, me, cam) {
    const P = this.peds, now = this.now; P.t += dt; P.me_ = me; P.tick = (P.tick || 0) + 1; const mine = !this.riding() && { x: me.x, z: me.z, vx: me.vx, vz: me.vz, v: Math.hypot(me.vx, me.vz), yaw: me.yaw, hl: me.hl, hw: me.hw, y: me.y || 0, player: 1 }, T = mine ? [mine] : []; for (const q of P.mates?.() || []) if (q.train) T.push(q);
    for (const p of P.list) {
      p.dist = Math.hypot(p.x - cam.x, p.z - cam.z); if (p.doll) { const d = p.doll; if (d.B) { const w = p.want; if (w && p.own !== this.me()) { const b = d.B[0].translation(), k = Math.min(1, dt * 4), x = (w.x - b.x) * k, z = (w.z - b.z) * k; if (Math.abs(x) + Math.abs(z) > .001) for (const o of d.B) { const t = o.translation(); o.setTranslation({ x: t.x + x, y: t.y, z: t.z + z }, true); } } d.step(dt); d.pull(); p.x = d.x; p.z = d.z; p.y = d.y; const H = p.by; if (H?.ref && P.t - H.t < 1.8 && d.B) P.onCar(p, d, H); } continue; }
      const far = p.dist > 50; if (far && (P.tick + p.id) % 3 || !p.s) continue; const D = far ? dt * 3 : dt; p.t += D; p.e.multiplyScalar(Math.exp(-D * 5)); const s = p.s, a = clamp((now - this.long(s.t)) / 1000, 0, 5), g = L.step(s, a, p.g ||= {}); p.x = g.x + p.e.x; p.z = g.z + p.e.z; p.y += (s.y - p.y) * Math.min(1, D * 8); p.yaw += clamp(turn(s.yaw - p.yaw), -7 * D, 7 * D); p.v = s.v; if (p.pose === 'crouch' || s.pose === 9) { p.pose = 'crouch'; p.k = 1; } const run = p.flee || s.v > 3; p.amt = (p.amt || 0) + (clamp(s.v / 1.35, 0, run ? 1.65 : 1.2) - (p.amt || 0)) * Math.min(1, D * 7); p.ph += p.pose === 'crawl' ? D * 2.3 : run && !p.limp ? D * s.v * 2.6 : D * s.v * 4.9 / p.look.h; if (p.pose === 'fish') { const c = (p.t * .055 + p.seed) % 1; p.cast = c < .025 ? Math.sin(c / .025 * Math.PI) : 0; }
      if (p.bleeds && p.dist < 60) { if ((p.dr = (p.dr || 0) - D) < 0) { p.dr = rand(.5, 1.1); P.drip(p); } if ((p.cry = (p.cry ?? rand(.5, 3)) - D) < 0) { p.cry = rand(4, 9); P.onCry?.(p); } if (p.pose === 'help' && !p.pooled) { p.pooled = 1; this.blood()?.pool(p.x, p.z, .9, p.y); } } if (P.gv && p.pose === 'walk' && p.dist < 45) { const h = Math.floor(p.ph / Math.PI); if (h !== p.h_) { p.h_ = h; P.gv.shoe(p, h & 1 ? 1 : -1); } }
      for (const c of T) { if (c.v < .25) continue; const dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 70 || Math.abs(c.y - p.y) > 1.7) continue; const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), u = dx * cs - dz * sn, v = dx * sn + dz * cs; if (Math.abs(u) < c.hl + .18 && Math.abs(v) < c.hw + .20) { P.struck(p, c, u, v); break; } }
    } this.traffic.onFoot = [];
  }
  /** what frightens people: the server knows about crashes and wounds itself, the rest it is told */
  report(kind, x, z, w) { if (kind === 'crash' || kind === 'hurt' || this.mute || this.riding() && !this.gunner()) return; const k = kind + (x / 30 | 0), t = this.now; if (t - (this.pend.get(k) || 0) < 400) return; this.pend.set(k, t); if (this.pend.size > 60) this.pend.clear(); this.link.send({ t: 'bad', k: kind, x: +x.toFixed(1), z: +z.toFixed(1), w: +clamp(w || 1, .05, 3).toFixed(2) }); }
  rescue(dt, cam) { const R = this.rescuers, T = this.traffic; R.t += dt; R.units = R.units.filter(c => !c.gone && c.duty && c.duty.s !== 'leave' && c.net); T.sirens = R.units.filter(c => c.siren); for (const c of R.units) if (c.duty.s === 'scene' && c.duty.kind === 'fire') R.hose(c, dt); R.siren(cam.position); }
}
void template;
