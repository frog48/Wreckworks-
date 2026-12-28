// Everybody else on the server: their cars, exactly as they built them, moving as their own games say.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { unpack, F, ENTRY } from '../net/proto.js';
import { bake } from '../race.js';
import { ride as rideOf } from '../bike/remote.js';
import { ORIGIN_Y } from '../car.js';
import { Mate } from '../pilot.js';
import { unpack as harmOf, state as stateOf } from '../net/harm.js';
import { AirMate } from '../plane/flight.js';
import { PLANES } from '../net/rules.js';
import { U } from '../env.js';
import { groups, G_CAR, G_DEB, G_NPC } from '../layers.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), MUD = [.085, .053, .029];

export class Others {
  /** o: scene world race fx debris city env low loadCar redress link me chassis hulls inMud camera onBump sound */
  constructor(o) { for (const k in o) if (!(k in Others.prototype)) this[k] = o[k]; this.map = new Map(); this.busy = false; this.t = 0; this.list = []; this.meV = V(); this.cam = V(); this.beam = this.glowMat(); this.farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1 }); this.farOf = new Map(); }
  glowMat() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(30, 32, 2, 52, 32, 62); q.addColorStop(0, 'rgba(255,240,205,.85)'); q.addColorStop(.4, 'rgba(255,236,196,.34)'); q.addColorStop(1, 'rgba(255,236,196,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, toneMapped: true }); }

  // ---------- who is here ----------
  /** c: {id, name, car:{id,cfg}, dmg, dirt, coat, bot} */
  add(c) { let e = this.map.get(c.id); if (!e) { e = { id: c.id, st: null, r: null, gone: true, want: null, dist: 1e9, warp: true, spin: [0, 0, 0, 0], lights: 0, hist: [], pend: [], skid: [null, null, null, null] }; this.map.set(c.id, e); } e.name = c.name; e.admin = !!c.admin; e.bot = !!c.bot; e.coat = c.coat; e.away = !!c.away; e.harm = null; if (c.harm) this.harm(c.id, c.harm, 1); if (c.dmg) e.pend = c.dmg.hits.map(h => ({ ...h, off: [], old: 1 })), e.pend.length && (e.pend.at(-1).off = c.dmg.off); if (c.dirt) e.dirt = c.dirt; if (c.car) this.car(c.id, c.car, 1); return e; }
  /** they changed car or parts: a new model is made as soon as there is time for it */
  car(id, car, keep) { const e = this.map.get(id); if (!e) return; e.car = car; e.want = car.id + JSON.stringify(car.cfg || null) + (e.coat || ''); if (!keep) { e.pend = []; e.dirt = null; } }
  rename(id, name) { const e = this.map.get(id); if (!e) return; e.name = name; if (e.r) e.r.name = name; if (e.tag) { const t = this.tag(e), was = e.tag; t.visible = was.visible; t.position.copy(was.position); t.scale.copy(was.scale); this.scene.remove(was); was.material.map.dispose(); was.material.dispose(); e.tag = t; this.scene.add(t); } }
  remove(id) { const e = this.map.get(id); if (!e) return; this.map.delete(id); this.strip(e); }
  clear() { for (const id of [...this.map.keys()]) this.remove(id); this.list = []; }
  strip(e) { if (e.air) { e.air.leave(); e.air = null; e.gunM = null; } if (e.r) { this.race.toss(e.r); e.r = null; } if (e.tag) { this.scene.remove(e.tag); e.tag.material.map.dispose(); e.tag.material.dispose(); e.tag = null; } if (e.far) { this.scene.remove(e.far); if (e.farOwn) e.far.geometry.dispose(); e.far = null; } if (e.glow) { this.scene.remove(e.glow); e.glow.geometry.dispose(); e.glow = null; } e.have = null; }
  /** one model at a time, nearest first, so joining a full server never stalls the picture for long */
  async build() {
    if (this.busy) return; let best = null; for (const e of this.map.values()) if (e.st && e.want && e.have !== e.want && !e.hide && (e.dist < (this.low ? 260 : 700) * (PLANES.includes(e.car?.id) ? 4 : 1)) && (!best || e.dist < best.dist)) best = e; if (!best) return; this.busy = true; const e = best, want = e.want;
    try { const b = await bake(e.car.id, this.loadCar, this.redress, this.race.cache, e.car.cfg || null); if (this.map.get(e.id) === e && e.want === want) { this.strip(e); this.fit(e, b); e.have = want; } } catch (x) { console.error('car of', e.name, x); e.have = want; }
    const keep = new Set([...this.map.values()].map(q => q.r?.b)); for (const r of this.race.cars) keep.add(r.b); if (this.race.cache.size > (this.low ? 10 : 34)) for (const [k, b] of this.race.cache) if (!keep.has(b)) { for (const g of Object.values(b.body)) g.dispose(); b.far.dispose(); this.race.cache.delete(k); break; } this.busy = false;
  }
  fit(e, b) {
    const r = e.r = this.race.make(b, 0, { far: 1, name: e.name, coat: e.coat }); r.net = e; e.tag = this.tag(e); this.scene.add(e.tag); e.warp = true; r.hp = 1e9;
    let fg = b.far; if (!b.own) { fg = b.far.clone(); const c = new THREE.Color(e.coat || '#c20d12'), A = fg.attributes.color.array; for (let i = 0; i < A.length; i += 3) if (A[i] < 0) { A[i] = c.r; A[i + 1] = c.g; A[i + 2] = c.b; } e.farOwn = true; } else e.farOwn = false; e.far = new THREE.Mesh(fg, this.farMat); e.far.visible = false; this.scene.add(e.far);
    const pg = new THREE.PlaneGeometry(17, 7).rotateX(-Math.PI / 2).translate(b.hl + 8.2, -ORIGIN_Y + .06, 0); e.glow = new THREE.Mesh(pg, this.beam); e.glow.visible = false; e.glow.renderOrder = 2; this.scene.add(e.glow);
    for (const h of e.pend) this.race.hurt(r, V(...h.p), V(...h.n), h.s, new Set(h.off)); e.pend = []; if (e.dirt) this.soil(e, e.dirt); r.lv0.set(0, 0, 0); r.g.visible = false;
  }
  tag(e) { const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d'); g.font = '700 44px "Saira Semi Condensed",sans-serif'; const w = Math.min(372, g.measureText(e.name).width + 34); g.fillStyle = e.bot ? 'rgba(20,23,27,.55)' : 'rgba(20,23,27,.82)'; g.beginPath(); g.roundRect((384 - w) / 2, 6, w, 60, 8); g.fill(); g.fillStyle = e.bot ? '#c9ced6' : e.admin ? '#7be08a' : '#f5b908'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.name, 192, 38, 350); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 8; s.visible = false; return s; }

  // ---------- what the server says ----------
  packet(D) {
    const now = this.link.now(), u32 = D.getUint32(1, true), at = now - ((Math.floor(now) >>> 0) - u32 | 0), n = D.getUint8(5); let o = 6; this.packs = (this.packs || 0) + 1; for (let i = 0; i < n; i++, o += ENTRY) { const id = D.getUint8(o), e = this.map.get(id); if (!e) { this.strange = id; continue; } const s = unpack(D, o + 3); s.at = at - D.getUint16(o + 1, true); if (e.st && s.at < e.st.at - 5) continue; if (e.st && s.tp !== e.st.tp) e.warp = true; if (e.st) { const dt = (s.at - e.st.at) / 1000; if (dt > .02 && dt < 1) { const a = (Math.hypot(...s.v) - Math.hypot(...e.st.v)) / dt; e.a = (e.a || 0) * .6 + clamp(a, -20, 20) * .4; e.acc = s.v.map((v, i) => clamp((v - e.st.v[i]) / dt, -14, 14) * .5 + (e.acc?.[i] || 0) * .5); } else if (dt >= 1) { e.stale = true; e.acc = null; } } e.st = s; e.got = now; e.hide = !!(s.f & F.hide); }
  }
  hit(id, m) { const e = this.map.get(id); if (!e) return; if (!e.r) { e.pend.push(m); return; } const r = e.r, P = V(...m.p), n = V(...m.n), off = this.race.hurt(r, P, n, m.s, new Set(m.off)); r.q_ ||= new THREE.Quaternion(); const at = P.clone().setY(P.y - ORIGIN_Y).applyQuaternion(r.q_).add(r.pos); this.race.shed(r, off, at, n.clone().applyQuaternion(r.q_), m.s); this.hits = (this.hits || 0) + 1; }
  fix(id) { const e = this.map.get(id); if (!e) return; e.pend = []; this.blood?.forget('p' + e.id); if (e.r) { const r = e.r; r.gone = null; this.race.outline(r); if (r.own) { for (const g of Object.values(r.own)) g.dispose(); r.own = null; r.g.traverse(m => { if (!m.isMesh || !m.userData.k) return; const k = Object.keys(r.b.body).find(k => m.userData.k === k); if (k) m.geometry = r.b.body[k]; }); } if (e.dirt) this.soil(e, e.dirt); } }
  /** how another player is. A sudden drop is a crash: blood in the car, and from a body that was thrown out */
  harm(id, h, old) {
    const e = this.map.get(id); if (!e || !Array.isArray(h) || h.length !== 9) return; const was = e.harm, b = e.harm = harmOf(h), B = this.blood, r = e.r, loss = (was ? was.hp : 1) - b.hp; if (old || loss < .09 || !B?.level || !r?.g.visible || r.dist > 130 || r.b.plane) return;
    const F = r.man?.p.rider || r.rider, k = clamp(loss, 0, 1), out = !!F?.loose, seat = r.g.position.clone().add(V(0, .32, 0));
    if (r.rider || out) { this.blood.spray(out ? F.pos.clone() : seat.clone().add(V(0, .5, 0)), out ? F.vel.clone().add(V(0, 2, 0)) : V(4, 1, 0).applyQuaternion(r.g.quaternion), k, .5); if (out) B.gush(() => F.loose ? F.pos : null, k, 4); } if (!r.rider) B.cabin(this.refOf(e), !out && F?.s?.head ? F.s.head.getWorldPosition(V()) : seat, k, null, 0);
  }
  /** wounds on the figure, every frame */
  ache(e) { const r = e.r, b = e.harm, L = this.blood?.level || 0, F = r.man?.p.rider || r.rider; if (r.man) r.man.p.state = b ? stateOf(b) || 'ok' : 'ok'; F?.soil?.(0, b && L && b.hp < .9 ? clamp((1 - b.hp) * 1.1, .12, 1) * (L > 1 ? 1 : .6) : 0); if (F?.loose && b && b.hp < .6 && L && e.fallen !== F.B) { e.fallen = F.B; if (r.man) this.blood.hood(this.refOf(e), r.g.position.clone().add(V(0, .32, 0))); this.blood.watch({ amt: clamp(1 - b.hp, .2, 1), pos: () => F.loose ? F.pos : null, vel: () => F.vel }); } }
  /** how dirty each brick is: four bits a brick, in the order of the model's bricks */
  soil(e, text) {
    e.dirt = text; const r = e.r; if (!r) return; let b; try { b = atob(text); } catch { return; } const lv = i => { const c = b.charCodeAt(i >> 1); return Number.isNaN(c) ? 0 : (i & 1 ? c >> 4 : c & 15) / 15; }; let any = 0; for (let i = 0; i < b.length; i++) any |= b.charCodeAt(i); if (!any && !r.own) return void r.rider?.soil(0); this.race.ownGeo(r); const mark = new Set();
    for (const p of r.b.pieces) { const k0 = lv(p.src); for (const [k, v0, nv] of p.at) { const g = r.own[k], A = g.attributes.color.array, B = r.b.body[k].attributes.color.array, Q = r.b.body[k].attributes.position.array, tint = k.startsWith('paint') && !r.b.own ? r.paint.color : null; for (let v = v0; v < v0 + nv; v++) { const o = v * 3, h = Math.sin(Q[o] * 91.7 + Q[o + 1] * 57.3 + Q[o + 2] * 133.1) * .5 + .5, m = k0 <= 0 ? 0 : clamp(k0 * 1.35 - .32 * h, 0, .96); for (let c = 0; c < 3; c++) A[o + c] = B[o + c] * (1 - m) + (tint ? MUD[c] / Math.max(.05, [tint.r, tint.g, tint.b][c]) : MUD[c]) * (.75 + .5 * h) * m; } mark.add(k); } } for (const k of mark) r.own[k].attributes.color.needsUpdate = true; e.dirty = any ? 1 : 0; if (r.rider) { let t = 0; for (const p of r.b.pieces) t += lv(p.src); r.rider.soil(Math.round(clamp(t / r.b.pieces.length * 1.3, 0, 1) * 20) / 20); }
  }

  // ---------- one physics step ----------
  /** where they are right now: the last thing heard, carried on for the time it took to get here */
  aim(e, now) { const s = e.st, t = clamp((now - s.at) / 1000, 0, .35), late = clamp(((now - s.at) / 1000 - .35) / .8, 0, 1), w = s.w[1], c = Math.cos(w * t / 2), n = Math.sin(w * t / 2), k = t; e.late = late; const a = e.acc || [0, 0, 0], h = Math.min(t, .2), vx = s.v[0] * c + s.v[2] * n + a[0] * h * .5, vz = -s.v[0] * n + s.v[2] * c + a[2] * h * .5, T = e.T ||= { p: V(), q: new THREE.Quaternion(), v: V() }; T.p.set(s.x + vx * k, s.y + s.v[1] * Math.min(t, PLANES.includes(e.car?.id) ? .35 : .12), s.z + vz * k); T.v.set(vx, s.v[1], vz).multiplyScalar(1 - late); const W = V(...s.w), l = W.length(); T.q.set(...s.q).normalize(); if (l > .01) T.q.premultiply(new THREE.Quaternion().setFromAxisAngle(W.divideScalar(l), l * t)); return T; }
  step(dt) {
    this.t += dt; const now = this.link.now(), C = this.chassis, cv = V().copy(C.linvel()), dv = cv.clone().sub(this.meV); this.meV.copy(cv); this.list.length = 0; this.tick = (this.tick || 0) + 1; const cp = C.translation();
    for (const e of this.map.values()) {
      const r = e.r; if (!e.st) continue; const T = this.aim(e, now); if (!r) { e.dist = Math.hypot(T.p.x - this.cam.x, T.p.z - this.cam.z); continue; } const B = r.B; if (e.hide || e.gone && !e.st) { if (B.isEnabled()) B.setEnabled(false); r.gone_ = true; continue; } if (!B.isEnabled()) { B.setEnabled(true); e.warp = true; } r.gone_ = false; this.touching(e);
      const p = V().copy(B.translation()), v = V().copy(B.linvel()), q = new THREE.Quaternion().copy(B.rotation()); r.p0.copy(p); r.q0.copy(q); const er = T.p.clone().sub(p), d = er.length(), swing = 2 * Math.acos(clamp(Math.abs(q.dot(T.q)), 0, 1));
      // two cars put down on the same spot pass through each other until they are apart
      if ((e.warp || this.meWarp) && Math.hypot(T.p.x - cp.x, T.p.z - cp.z) < 6) this.solid(e, false); else if (e.ghost && Math.hypot(p.x - cp.x, p.z - cp.z) > 6.4) this.solid(e, true);
      if (e.warp || d > (r.b.plane ? 45 + r.v * .5 : 14)) { e.warps = (e.warps || 0) + 1; e.warp = false; B.setTranslation(T.p, true); B.setRotation(T.q, true); B.setLinvel(T.v, true); B.setAngvel({ x: 0, y: 0, z: 0 }, true); p.copy(T.p); q.copy(T.q); r.p0.copy(p); r.q0.copy(q); e.set = T.v.clone(); e.touch = 0; }
      else {
        const near = Math.hypot(p.x - cp.x, p.z - cp.z) < 9; let hitMe = false; if (near) for (const h of r.hull) for (const c of this.hulls) if (!hitMe) this.world.contactPair(h, c, m => { if (m.numSolverContacts() > 0) hitMe = true; }); e.touch = Math.max(0, (e.touch || 0) - dt); if (hitMe) { const rel = e.set ? v.clone().sub(e.set).length() : 0; e.mine = performance.now(); if (rel > .15) e.touch = .55; if (Math.hypot(dv.x, dv.z) > .8 && !(e.cool > this.t)) { e.cool = this.t + .25; const S = r.b.spec, k = clamp((this.mass?.() || 1500) / S.mass, .3, 3); this.onBump?.(e.id, [-dv.x * k, -dv.y * .5 * k, -dv.z * k].map(x => +clamp(x, -55, 55).toFixed(2)), [(p.x + cp.x) / 2, p.y, (p.z + cp.z) / 2].map(x => +x.toFixed(2))); } }
        // drawn in gently: a small error is closed over a few frames, never in one jump. After a knock the shove shows first
        const k = e.touch > 0 ? 1.6 : 8, want = T.v.clone().addScaledVector(er, k * (1 - e.late * .6)), m = e.touch > 0 ? .10 : 1; v.lerp(want, m); B.setLinvel(v, true); e.set = v.clone(); const dq = T.q.clone().multiply(q.clone().invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const ax = V(dq.x, dq.y, dq.z), l = ax.length(), an = 2 * Math.atan2(l, dq.w), w = V(...e.st.w).multiplyScalar(1 - e.late); if (l > 1e-5) w.addScaledVector(ax.divideScalar(l), an * (e.touch > 0 ? 2 : 10)); const aw = V().copy(B.angvel()).lerp(w, m); B.setAngvel(aw, true); void swing;
      }
      r.q_ ||= new THREE.Quaternion(); r.q_.copy(q); r.pos.copy(p); const f = V(1, 0, 0).applyQuaternion(q); r.yaw = Math.atan2(-f.z, f.x); r.v = Math.hypot(T.v.x, T.v.z); r.a = e.a || 0; r.err_ = d; this.list.push(r);
      if (this.tick % 3 === e.id % 3 && r.v > 1.5 && r.dist < 120) this.city.knock({ x: p.x, y: p.y - ORIGIN_Y, z: p.z, vx: T.v.x, vz: T.v.z, yaw: r.yaw, hl: r.b.hl, hw: r.b.hw });
      if (r.dist < (this.low ? 40 : 95) && !r.b.plane) this.effects(e, r, dt);
    }
    this.meWarp = false;
  }
  solid(e, on) { e.ghost = !on; this.touching(e, 1); }
  /** what their car may bump into here. The shared traffic is left to whoever hits it, and a passenger must not push the car he sits in */
  touching(e, now) { const k = (e.ghost ? 1 : 0) | (this.traffic?.share ? 2 : 0) | (this.rideOn?.() === e.id ? 4 : 0); if (!now && e.gk === k && e.gr === e.r) return; e.gk = k; e.gr = e.r; for (const h of e.r.hull) h.setCollisionGroups(groups(G_NPC, (k & 5 ? 0 : G_CAR) | (k & 2 ? 0 : G_NPC) | G_DEB)); }
  /** smoke, spray and water come from what their wheels are doing, and are made here */
  effects(e, r, dt) {
    const s = e.st, S = this.fx.smoke, K = dt * 60 * (r.dist > 45 ? .45 : 1), vel = e.T.v, q = r.q_, fwd = V(1, 0, 0).applyQuaternion(q), side = V(0, 0, 1).applyQuaternion(q), R = r.b.spec.R || .33, mud = !!(s.f & F.spray), wet = !!(s.f & F.water), run = s.f & F.engine;
    for (let i = 0; i < r.b.wheels.length; i++) { if (s.f & F.wheel0 << i) continue; const w = r.b.wheels[i], sl = s.slip[i], at = V(w.p[0], w.p[1] + s.hub[i] - ORIGIN_Y - R * r.b.wk, w.p[2]).applyQuaternion(q).add(r.pos); if (!mud && !wet && s.f & F.burn && sl > 3) { const k = clamp((sl - 3) / 8, 0, 1); if (Math.random() < k * .9 * K) S.add(at.clone().add(V(rand(-.1, .1), .06, rand(-.1, .1))), vel.clone().multiplyScalar(.22).add(V(rand(-.5, .5), rand(.2, .7), rand(-.5, .5))), { life: rand(1.1, 2.4), s0: .35, s1: rand(1.6, 3), a: .12 + .34 * k, c: [.86, .86, .88], drag: 1.7, up: .28 }); this.fx.last[4 + e.id * 4 + i] ??= null; this.fx.skid(4 + e.id * 4 + i, at, side, .22, .7 * k); } else this.fx.last[4 + e.id * 4 + i] = null;
      const go = clamp(sl / 6 + r.v / 26, 0, 1); if (mud && go > .06 && Math.random() < go * .8 * K) { S.add(at.clone().add(V(0, .1, 0)), vel.clone().multiplyScalar(.35).addScaledVector(fwd, -1 - 4 * go).add(V(rand(-1, 1), rand(1.4, 4.6) * go + .4, rand(-1, 1))), { life: rand(.4, .9), s0: .06, s1: rand(.16, .42), a: .85, c: [.16, .105, .06], drag: .5, up: -8.5 }); }
      if (wet && r.v > 1.5 && Math.random() < go * .9 * K) { const o = Math.sign(w.p[2]); S.add(at.clone().add(V(0, .08, 0)), vel.clone().multiplyScalar(.5).addScaledVector(side, o * rand(.6, 3) * go).add(V(0, rand(.8, 3.4) * go, 0)), { life: rand(.35, .8), s0: .10, s1: rand(.4, 1), a: .4, c: [.80, .85, .90], drag: 1, up: -6 }); if (Math.random() < .2) this.city.water?.rip?.push?.(at.x, at.z, .8, -.12 * go, .02); } }
    if (run && r.dist < 40 && Math.random() < .10 * K) { const g = .78, l = s.gas; S.add(V(-r.b.hl + .1, .28 - ORIGIN_Y, (Math.random() < .5 ? -1 : 1) * .45).applyQuaternion(q).add(r.pos), vel.clone().multiplyScalar(.75).addScaledVector(fwd, -.8 - 3 * l), { life: rand(.5, 1), s0: .08, s1: .38 + .4 * l, a: .03 + .06 * l, c: [g, g, g + .04], drag: 2.4, up: .3 }); }
    if (s.f & F.bang && !(e.bangT > this.t)) { e.bangT = this.t + .35; const at = V(-r.b.hl + .02, .28 - ORIGIN_Y, .4).applyQuaternion(q).add(r.pos); this.fx.spark(at, vel, 6); this.sound?.bang?.(Math.min(1, 9 / Math.max(6, r.dist))); }
  }
  /** a car behind a knock from somebody else: used for people and computer drivers */
  near(x, z, d) { return this.list.filter(r => Math.hypot(r.pos.x - x, r.pos.z - z) < d); }

  // ---------- one picture ----------
  frame(dt, blend, cam) {
    this.cam = cam; if ((this.bt = (this.bt || 0) - dt) < 0) { this.bt = .12; this.build(); } const night = U.uNight.value, Q = new THREE.Quaternion(), Fd = this.low ? 32 : 85, now = this.link.now();
    for (const e of this.map.values()) {
      const r = e.r; if (e.riding) { if (r) { r.g.visible = e.tag.visible = e.far.visible = e.glow.visible = false; r.dist = e.dist = 1e9; } continue; } if (!r) { if (e.st) e.dist = Math.hypot(e.st.x - cam.x, e.st.z - cam.z); continue; } const hide = e.hide || !e.st || r.gone_; if (hide) { if (r.rider?.loose) r.rider.mount(r.rigs.inner); r.man?.back(); r.g.visible = e.tag.visible = e.far.visible = e.glow.visible = false; r.dist = e.dist = 1e9; if (e.st) e.dist = Math.hypot(e.st.x - cam.x, e.st.z - cam.z); continue; } const s = e.st, p = r.B.translation(), q = r.B.rotation(); r.g.position.copy(r.p0).lerp(V(p.x, p.y, p.z), blend); r.g.quaternion.copy(r.q0).slerp(Q.set(q.x, q.y, q.z, q.w), blend); const d = r.dist = e.dist = r.g.position.distanceTo(cam), lod = d > Fd * (r.b.plane ? 2.6 : 1) * (e.isFar ? .94 : 1.06); e.isFar = lod; r.g.visible = !lod; e.far.visible = lod && d < (r.b.plane ? 6000 : 1800); if (lod) { e.far.position.copy(r.g.position); e.far.quaternion.copy(r.g.quaternion); }
      if (r.b.plane) { const v = V(p.x - r.p0.x, p.y - r.p0.y, p.z - r.p0.z); void v; if (!e.air || e.air.r_ !== r) { e.air?.leave(); e.air = new AirMate(e, this.scene, this.sound?.core, this.low); e.air.r_ = r; } e.air.frame(dt, s, cam, !lod, F); }
      if (!lod && !r.b.plane) { const k = Math.min(1, dt * 14); r.steer = (r.steer || 0) + (s.steer - (r.steer || 0)) * k; r.stub.wheels.forEach((w, i) => { const m = r.wheels[i]; if (r.rider) { e.spin[i] = (e.spin[i] + s.om[i] * dt * (1 - e.late)) % 6283.18; m.root.visible = !(s.f & F.wheel0 << i); return; } m.y = (m.y ?? s.hub[i]) + (s.hub[i] - (m.y ?? s.hub[i])) * Math.min(1, dt * 18); e.spin[i] = (e.spin[i] + s.om[i] * dt * (1 - e.late)) % 6283.18; m.root.visible = !(s.f & F.wheel0 << i); m.root.position.set(w.home.x, w.home.y + m.y - ORIGIN_Y, w.home.z); m.root.rotation.set(0, w.front ? r.steer : 0, 0, 'YXZ'); m.spin.rotation.z = -e.spin[i]; }); if (r.rider) rideOf(r, s, e.T || { v: new THREE.Vector3(...s.v) }, dt, this.world, this.scene, e.spin, this.fx); } if (r.b.seat) { const near = !lod && d < (this.low ? 26 : 62); if (near || r.man) (r.man ||= new Mate(r)).frame(s, e.T, dt, near, lod, this.world, this.scene); this.ache(e); if (r.cab) r.cab.visible = d < (this.low ? 26 : 85); } if (r.rider?.loose) r.rider.visible = !lod; else if (r.rider) r.rider.visible = true;
      const on = s.f & F.lights ? 1 : 0, br = s.f & F.brake ? 1 : 0; r.tail.emissiveIntensity += ((br ? 2.6 : on ? .9 : .12) - r.tail.emissiveIntensity) * .4; if (r.head) { r.head.emissive.setRGB(1, .93, .78); r.head.emissiveIntensity = on * 2; } e.glow.visible = !!on && night > .2 && d < 220 && Math.abs(s.q[0]) + Math.abs(s.q[2]) < .3; if (e.glow.visible) { e.glow.position.copy(r.g.position); e.glow.quaternion.copy(r.g.quaternion); }
      const T = e.tag, show = d < (r.b.plane ? 700 : 190) && d > 3 && !this.noTags; T.visible = show; if (show) { const k = clamp(d * .040, .34, r.b.plane ? 14 : 3.4); T.scale.set(k * 5.33, k, 1); T.position.copy(r.g.position); T.position.y += (r.b.plane ? 4.6 : 1.25) + k * .7; T.material.opacity = clamp(((r.b.plane ? 700 : 190) - d) / 60, 0, 1) * (now - s.at > 2500 ? .4 : 1); }
      if (this.rideOn?.() === e.id) { r.g.visible = e.far.visible = e.tag.visible = e.glow.visible = false; r.rpm = 0; r.load = 0; r.mind = 'dead'; continue; }
      r.rpm = s.f & F.engine && !r.b.plane ? s.rpm : 0; r.load = s.gas; r.mind = s.f & F.engine ? '' : 'dead';
    }
  }
}
