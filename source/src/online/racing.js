// A race with other people in it. The server decides who starts, who passed which checkpoint and who won; this puts it on the road.
// One player's game drives the computer cars with the real vehicle physics, everybody else sees them as they see each other.
import * as THREE from 'three';
import { COURSES, CHECKS, gridOf, PEOPLE } from '../net/rules.js';
import { bake } from '../race.js';
import { pack, SIZE, T_BOTS, F, unpack } from '../net/proto.js';
import * as MX from '../mxrace.js';
import { ORIGIN_Y } from '../car.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a);

export class NetRace {
  /** o: race link others traffic scene city me you(): my id, place, repair, tell, show(results), quiet(on) */
  constructor(o) { Object.assign(this, o); this.on = false; this.near = []; this.ghosts = new Map(); this.out = new Set(); this.marks(); }
  get R() { return this.race; }

  // ---------- setting it up ----------
  async start(m) {
    const R = this.R, C = COURSES[m.r.course].get(); this.end(); this.on = true; this.id = m.r.id; this.r = m.r; this.host = m.host === this.you(); this.grid = m.grid; this.bots = m.bots; this.goAt = m.goAt || 0; this.pos = m.grid.slice().sort((a, b) => a.g - b.g).map(g => [g.key, 0, 0, 0]); this.names = new Map(m.grid.map(g => [g.key, g.name])); this.C = C; this.fin = new Map(); this.out.clear(); this.res = null; this.shown = 3e9;
    R.quit(); R.net = this; R.course(C); R.laps = m.r.laps; R.state = 'load'; R.clock = 0; R.shut = 0; R.lamps = 0; this.quiet(true); this.repair(); Object.assign(R.me_, R.fresh('You')); R.me_.ride = this.ride(); const G = gridOf(m.r.course), mine = m.grid.find(g => g.key === this.you()), run = this.id;
    this.ghosts.clear(); for (const g of m.grid) if (g.key !== this.you()) this.ghosts.set(g.key, { ...R.fresh(g.name), key: g.key, v: 0 });
    if (!m.again) { const p = R.slot(m.r.course, mine.g, G), y = R.high(p.x, p.z); this.place(p.x, y === null ? .7 : y + .62, p.z, Math.atan2(-p.tz, p.tx)); }
    if (this.host) { R.say(m.bots.length ? 'Getting the grid ready' : ''); const cars = await this.makeBots(m.bots); if (!this.on || this.id !== run) { for (const r of cars) R.toss(r); return; } R.cars = cars; for (const r of cars) { const k = m.grid.find(q => q.key === r.key).g; R.put(r, 0, 0, R.slot(m.r.course, k, G)); } } else this.cards(m.bots); R.say('');
    if (m.again && this.goAt) { R.state = 'run'; this.count(this.goAt); } else { R.state = 'grid'; this.link.send({ t: 'rready' }); if (this.goAt) this.count(this.goAt); } this.lay();
  }
  async makeBots(list) {
    const R = this.R, out = [], wet = R.wet_ = R.wet(); for (const b of list) { const k = await bake(b.car, R.loadCar, R.redress, R.cache), r = R.make(k, 0, { name: b.name, coat: b.coat }); r.key = b.eid; r.lv = R.person(PEOPLE.some(p => p.id === b.kind) ? b.kind : 'lax', 1); r.lv.k *= .975 + (b.seed % 35) / 1000; r.react = rand(...r.lv.react); if (k.rig) { MX.mount(R, r, 1); r.react = rand(.10, .42); r.joined = 0; } else R.pace(r, wet); if (b.dmg) for (const h of b.dmg.hits) R.hurt(r, V(...h.p), V(...h.n), h.s, new Set(b.dmg.off)); out.push(r); await new Promise(f => setTimeout(f, 0)); } return out;
  }
  /** computer cars another player's game is driving */
  cards(L) { for (const b of L) this.others.add({ id: b.eid, name: b.name, car: { id: b.car, cfg: null }, coat: b.coat, bot: 1, dmg: b.dmg }); }
  /** the player who was driving the computer cars has left: carry on from where they are */
  async take(m) {
    if (!this.on || m.id !== this.id) return; this.host = true; const R = this.R, cars = await this.makeBots(m.bots), G = gridOf(this.r.course); if (!this.on) { for (const r of cars) R.toss(r); return; } cars.forEach((r, i) => { const b = m.bots[i], e = this.others.map.get(b.eid), s = e?.st || b.at, g = this.grid.find(q => q.key === b.eid); if (s) { const p = e?.r ? e.r.B.translation() : s, q = s.q, v = s.v; R.put(r, 0, 0); r.B.setTranslation({ x: p.x, y: p.y + .02, z: p.z }, true); r.B.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true); r.B.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); const sp = Math.hypot(v[0], v[2]); r.joined = 1; r.veh.w.forEach((w, i) => { w.omega = sp / (r.b.spec.Ra?.[i] || r.b.spec.R || .33); }); r.p0.set(p.x, p.y, p.z); r.q0.set(...q); r.lv0.set(...v); const on = this.C.on(p.x, p.z); r.o = clamp(on.lat, -4, 4); } else R.put(r, 0, 0, R.slot(this.r.course, g.g, G)); if (b.prog) { r.lap = b.prog.lap; r.cp = b.prog.cp; r.done = b.prog.done ? 1 : 0; } this.others.remove(b.eid); }); R.cars = cars;
  }
  count(goAt) { this.goAt = goAt; const R = this.R, left = (goAt - this.link.now()) / 1000; if (left < -.2) { R.state = 'run'; R.clock = -left; R.lamps = -1; return; } R.state = 'count'; R.goAt = 5 * .85 + 1; R.cd = R.goAt - left; R.lamps = 0; this.shown = 3e9; }

  // ---------- while it runs ----------
  step(dt) {
    const R = this.R, now = this.link.now(); if (R.state === 'count') { R.cd = R.goAt - (this.goAt - now) / 1000 - dt; } if (R.state === 'run') { R.clock = (now - this.goAt) / 1000; if (!this.gone) { this.gone = 1; for (const r of R.cars) { r.lap = 0; r.cp = CHECKS - 1; } } }
    // where the others are along the road, so that computer drivers can see them
    this.near.length = 0; this.near.push(R.me_); for (const r of R.cars) this.near.push(r); for (const [k, g] of this.ghosts) { const e = this.others.map.get(k); if (!e?.r || e.hide) { g.far = 1; continue; } const q = this.C.on(e.r.pos.x, e.r.pos.z, g.hint ?? -1); g.hint = q.d < 40 ? q.i : -1; g.s = q.s; g.lat = q.lat; g.v = e.r.v; g.done = 0; if (q.d < 14) this.near.push(g); } for (const r of this.others.list) if (!this.ghosts.has(r.net.id) && this.R.cars.length) { const g = r.lane ||= { hint: -1 }; if ((g.t = (g.t || 0) - dt) < 0) { g.t = .1; const q = this.C.on(r.pos.x, r.pos.z, g.hint); g.hint = q.d < 40 ? q.i : -1; Object.assign(g, q, { v: r.v, done: 0 }); } if (g.d < 9) this.near.push(g); }
    if (this.host && R.cars.length && (this.n = (this.n || 0) + 1) % 3 === 0) this.sendBots();
  }
  sendBots() { const L = this.R.cars, b = new ArrayBuffer(6 + L.length * (SIZE + 1)), D = new DataView(b); D.setUint8(0, T_BOTS); D.setUint32(1, Math.floor(this.link.now()) >>> 0, true); D.setUint8(5, L.length); L.forEach((r, i) => { const o = 6 + i * (SIZE + 1); D.setUint8(o, r.key); const p = r.B.translation(), q = r.B.rotation(), v = r.B.linvel(), w = r.B.angvel(), W = r.veh.w; let f = F.engine | (r.veh.brakeP > .05 ? F.brake : 0) | (r.veh.gear < 0 ? F.reverse : 0) | (W.some(s => s.on && s.slip > 3.4 && s.rho > 1.6) ? F.burn : 0) | (this.night() ? F.lights : 0); if (this.puddles() && r.v > 3) f |= F.water; pack(D, o + 1, { x: p.x, y: p.y, z: p.z, q: [q.x, q.y, q.z, q.w], v: [v.x, v.y, v.z], w: [w.x, w.y, w.z], steer: W[0].steer, gas: r.veh.throttle || 0, brake: r.veh.brakeP || 0, rpm: r.veh.rpm || 900, f, hub: W.map((s, j) => (s.hub ?? r.stub.wheels[j].home.y) - r.stub.wheels[j].home.y), om: W.map(s => s.omega), slip: W.map(s => s.slip || 0), boost: 0, mud: 0, ...(r.brain ? MX.wire(r) : {}), tp: r.fresh_ ? 1 : 0 }); }); this.link.raw(b); }
  passed(r, c) { this.link.send({ t: 'cp', key: r === this.R.me_ ? this.you() : r.key, c }); if (r === this.R.me_) { this.flashT = .5; this.lay(); } }
  botHit(r, P, n, s, off) { if (this.host && (s > 5 || off.length)) this.link.send({ t: 'hit', e: r.key, p: P.toArray().map(x => +x.toFixed(3)), n: n.toArray().map(x => +x.toFixed(3)), s: +Math.min(199, s).toFixed(1), off: off.map(p => p.src) }); }
  botOut(r) { this.link.send({ t: 'rout', key: r.key }); }
  /** the server does not agree about a checkpoint: go back to what it knows and try again */
  refused(m) { if (m.key && m.key !== this.you()) { const r = this.R.cars.find(r => r.key === m.key); if (r && !r.done) { r.cp = m.cp; r.lap = m.lap; r.wait_ = this.R.t + .4; } return; } const M = this.R.me_; M.cp = m.cp; M.lap = m.lap; M.done = 0; M.wait_ = this.R.t + .35; this.no = (this.no || 0) + 1; }
  confirmed(m) { const M = this.R.me_; if (M.cp === m.c) M.lap = m.lap; }
  places(o) { if (this.on) { this.pos = o; for (const [k, , , out] of o) if (out) this.out.add(k); } }
  finished(m) { if (!this.on || m.id !== this.id) return; this.fin.set(m.key, m); if (m.key === this.you()) { this.R.me_.done = m.time / 1000; this.tell(m.place === 1 ? 'You won! Slow down, the others are still racing' : `You finished ${nth(m.place)}. The others are still racing`, 5); } else this.tell(`${m.name} finished ${nth(m.place)}`, 3); }
  order() { const R = this.R, by = new Map(R.cars.map(r => [r.key, r])); return this.pos.map(([k, lap, done, out]) => { if (k === this.you()) return R.me_; const r = by.get(k) || this.ghosts.get(k) || { name: this.names.get(k), key: k }; r.done = by.has(k) ? r.done : done ? done / 1000 : 0; if (!by.has(k)) { r.lap = lap; r.out = out; } return r; }); }
  leave() { if (!this.on) return; this.link.send({ t: 'rleave' }); this.end(); }
  finish(m) { if (!this.on || m.id !== this.id) return; this.res = m.res; this.show(m); this.end(); }
  end() {
    if (!this.on) { this.arrows.visible = this.gate.visible = false; return; } this.on = false; const R = this.R; for (const b of this.bots) this.others.remove(b.eid); R.net = null; R.drop(); R.state = 'idle'; R.lamps = -1; R.course(); Object.assign(R.me_, R.fresh('You')); R.field_(); R.say(''); this.arrows.visible = this.gate.visible = false; this.quiet(false); this.big(''); this.gone = 0; this.goAt = 0;
  }

  // ---------- what shows the way ----------
  marks() {
    const s = new THREE.Shape(); s.moveTo(1.5, 0); s.lineTo(-.3, 2.3); s.lineTo(-1.3, 2.3); s.lineTo(.3, 0); s.lineTo(-1.3, -2.3); s.lineTo(-.3, -2.3); s.closePath(); const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); this.arrows = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, side: THREE.DoubleSide }), 14); this.arrows.frustumCulled = false; this.arrows.visible = false; this.arrows.renderOrder = 3; this.arrows.setColorAt(0, new THREE.Color(1, 1, 1)); this.scene.add(this.arrows);
    const G = this.gate = new THREE.Group(), post = new THREE.CylinderGeometry(.14, .14, 5.4, 10), pm = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: .5, metalness: .4 }), c = document.createElement('canvas'); c.width = 1024; c.height = 96; this.gc = c; this.gt = new THREE.CanvasTexture(c); this.gt.colorSpace = THREE.SRGBColorSpace; for (const z of [-1, 1]) { const m = new THREE.Mesh(post, pm); m.position.set(0, 2.7, z); m.castShadow = true; G.add(m); } const bn = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.15, 2), [0, 1, 2, 3, 4, 5].map(i => i === 0 || i === 1 ? new THREE.MeshBasicMaterial({ map: this.gt }) : pm)); bn.position.y = 5; G.add(bn); G.visible = false; this.bn = bn; this.scene.add(G);
  }
  /** the next checkpoint, and arrows along the road towards it */
  lay() {
    if (!this.on) return; if (this.R.mx) { this.gate.visible = false; return; } const M = this.R.me_, C = this.C, n = (M.cp + 1) % CHECKS, last = n === 0 && M.lap >= this.R.laps, p = C.at(n * C.len / CHECKS, 0), w = C.half + .9; this.gate.position.set(p.x, 0, p.z); this.gate.rotation.y = Math.atan2(-p.tz, p.tx); this.gate.children[0].position.z = -w; this.gate.children[1].position.z = w; this.bn.scale.z = w; this.gate.visible = true; const g = this.gc.getContext('2d'); g.fillStyle = '#f5b908'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#17181b'; if (n === 0) for (let i = 0; i < 32; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.font = '700 78px "Saira Extra Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = n === 0 ? last ? 'FINISH' : M.lap ? `LAP ${M.lap + 1}` : 'START' : `CHECKPOINT ${n}`; if (n === 0) { g.fillStyle = '#f5b908'; g.fillRect(332, 0, 360, 96); g.fillStyle = '#17181b'; } g.fillText(t, 512, 52); this.gt.needsUpdate = true;
  }
  frame(dt) {
    if (!this.on) return; const R = this.R, M = R.me_; { const left = R.state === 'count' ? (this.goAt - this.link.now()) / 1000 : 9, n = Math.ceil(left); if (R.state === 'count' && n <= 3 && n > 0 && n !== this.shown) { this.shown = n; this.big(String(n)); } if (R.state === 'grid') this.big('Waiting for the other drivers', 1); if (R.state === 'count' && n > 3) this.big('Get ready', 1); if (R.state === 'run' && this.shown !== 0) { this.shown = 0; this.big('GO'); setTimeout(() => this.big(''), 900); } }
    // arrows: white where you can stay on the gas, amber to red where the corner needs the brakes
    const C = this.C, A = this.arrows, m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), s0 = M.d < 45 ? M.s : null; A.visible = s0 !== null && !M.done && !R.mx; if (!A.visible) return; const b = Math.floor((s0 + 9) / 13) * 13, v = Math.max(M.v || 0, 6); for (let i = 0; i < 14; i++) { const s = b + i * 13, k = Math.floor((((s % C.len) + C.len) % C.len) / C.step) % C.N, p = C.at(s, C.off[k] * .8); let need = 0; for (let j = 0; j < 9; j++) { const c = Math.abs(C.KL[(k + j) % C.N]), u = Math.min(90, Math.sqrt(9 / Math.max(c, 1e-4))), d = s - s0 + j * C.step; need = Math.max(need, (v * v - u * u) / 2 / Math.max(4, d)); } q.setFromAxisAngle(V(0, 1, 0), Math.atan2(-p.tz, p.tx)); m.compose(V(p.x, .075, p.z), q, V(1, 1, 1).multiplyScalar(i < 1 ? .7 : 1)); A.setMatrixAt(i, m); const t = clamp(need / 8, 0, 1); col.setRGB(1, 1 - .85 * t, .9 * (1 - t) ** 2); A.setColorAt(i, col); } A.instanceMatrix.needsUpdate = true; A.instanceColor.needsUpdate = true;
  }
}
export const nth = n => ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n] || n + 'th';
void unpack; void ORIGIN_Y;
