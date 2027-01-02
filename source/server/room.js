// One server a player can join. Everything that must be fair is decided here: who fits in, who may change what, what the weather is, where the boats are,
// who passed which checkpoint. The players' games only ask.
import { DW, TREE, winner } from '../src/net/dragway.js';
import * as R from '../src/net/rules.js';
import { T_STATE, T_WORLD, T_BOTS, SIZE, ENTRY, F, unpack, sane } from '../src/net/proto.js';
import { T_LOOSE } from '../src/net/lifeproto.js';
import { ROUTES, TYPES, curveOf, stepBoats, KIND, FLEET, path, landingStops, stepTours, zones, at } from '../src/net/boatsim.js';
import { STANDS } from '../src/net/airfield.js';
import { Ruins } from '../src/net/ruin.js';
import { PUMPS } from '../src/net/citytab.js';
import { Care } from './service.js';
import { Life } from './life.js';
import { GUNNED } from '../src/net/service.js';
import { valid as harmOk } from '../src/net/harm.js';
import { randomInt } from 'node:crypto';
const LIFE = /^(life|nh|ph|pr|nr|pl|bad)$/;
const pick = a => a[randomInt(a.length)], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const HOLD_MS = 25000, SILENT_MS = 15000, EMPTY_MS = 5 * 60000;

/** the lake and river traffic, the same boats the game has */
class Harbor {
  constructor() {
    this.env = { S: { storm: 0 } }; this.count = 1; this.L = { env: this.env, count: 1, boats: ROUTES.map((r, i) => { const T = TYPES[r.type], curve = curveOf(r), len = curve.getLength(); return { i, r, T, curve, len, s: len * ((i * .37) % 1), v: T.v * .6, yaw: 0, wait: 0, off: 0, next: r.fish[0] * len, fi: 0, g: {} }; }) };
    const P = [path(0), path(1)]; this.V = { hold: zones(), boats: FLEET.map((r, i) => { const Q = P[r.lake]; return { i, r, T: KIND[r.kind], R: Q, stops: landingStops(r, Q), on: true, s: r.s * Q.len, v: KIND[r.kind].v * .5, wait: 0, next: 0, off: 0, yaw: 0, x: 0, z: 0, t: i * 7 }; }) }; for (const b of this.V.boats) { at(b); const n = b.stops.findIndex(q => q.s > b.s); b.next = n < 0 ? 0 : n; } this.step(.05, []);
  }
  step(dt, swim) { this.L.count = this.V.count = this.count; stepBoats(this.L, dt); const n = Math.ceil(this.V.boats.length * this.count); this.V.boats.forEach((b, i) => { b.on = i < n; }); stepTours(this.V, dt, swim); }
  state() { const r = (v, k = 100) => Math.round(v * k) / k; return [this.L.boats, this.V.boats].map(A => A.map(b => [r(b.s % (b.len || b.R.len)), r(b.v), r(b.wait > 0 ? b.wait : 0, 10), r(b.off), b.fi ?? b.next, r(typeof b.r.fish !== 'undefined' ? b.next : b.gone || 0, 10)])); }
}

export class Room {
  constructor(o) { Object.assign(this, { kind: 'public', cap: R.AUTO_CAP, ...o }); this.players = new Map(); this.races = new Map(); this.fell = new Map(); this.said = []; this.ruin = new Ruins(m => this.said.push(m)); this.drag = new Strip(this); this.care = new Care(this); this.banned = new Set(o.banned || []); this.made = Date.now(); this.emptyAt = Date.now(); this.set = { ...R.OWNER_START, ...(o.set || {}) }; this.hourAt = Date.now(); this.harbor = new Harbor(); this.n = 0; this.nr = 0; this.wkey = ''; if (this.kind === 'auto') this.cap = R.AUTO_CAP; }
  get auto() { return this.kind === 'auto'; }
  // ---------- the world ----------
  world(now = Date.now()) { if (this.auto) return { ...R.autoWorld(this.k, now), real: this.set.real ? 1 : 0 }; const s = this.set, flow = R.FLOW[s.clock]; return { season: s.season, weather: s.weather, hour: ((s.hour + (now - this.hourAt) / 1000 * flow / 3600) % 24 + 24) % 24, flow, rain: s.rain, snow: s.snow, wind: s.wind, hail: s.hail, change: s.change, boats: s.boats, real: s.real ? 1 : 0 }; }
  /** how long broken things stay broken, in ms. 0: for ever */
  /** do crews put buildings up again, or do they pop back */
  get crewed() { return !this.mendMs && (this.auto || this.set.crew !== 0); }
  get mendFor() { return this.mendMs ?? R.MEND[this.auto ? 2 : this.set.mend ?? 2] * 60000; }
  /** what the buildings have to say goes to everybody at once, in one message */
  tellRuin() { if (this.said.length) this.all({ t: 'ruin', l: this.said.splice(0) }); }
  /** the whole city as new. Only for the admin account, and the account is the server's word, not the player's */
  rebuild(p) { if (!p.admin) { p.refused = (p.refused || 0) + 1; return p.no('admin'); } this.ruin.clear(); this.said = []; this.fell.clear(); this.life?.renew(); this.all({ t: 'rebuilt' }); }
  /** damage a player's game says it did to a building. What it may claim depends on what the server knows: which vehicle, how fast, what it has just fired */
  damage(p, m) {
    const now = Date.now(), v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(v) && Math.abs(v) < k); if (!p.st || !v3(m.p, 1.2e4) || !v3(m.d, 1.01) || !(m.e > 0) || typeof m.k !== 'string') return; const far = Math.hypot(m.p[0] - p.st.x, m.p[1] - p.st.y, m.p[2] - p.st.z), sp = Math.max(p.fast || 0, Math.hypot(...p.st.v)), kin = M => .5 * M * (sp + 5) ** 2 / 1000; p.dn = Math.min(16, (p.dn ?? 16) + (now - (p.dt_ || now)) / 1000 * 9); p.dt_ = now; if (p.dn < 1) return; let E = m.e;
    switch (m.k) {
      case 'shot': if (!p.gun || far > (p.gun.reach || R.GUN.reach) + 160) return; E = Math.min(E, 80); break;
      case 'nade': { const B = p.blows; if (!B || !(B.nade > 0) || far > R.GUNS.gl.reach + 40) return; B.nade--; E = Math.min(E, R.GUNS.gl.e); break; }
      case 'car': if (p.plane || far > 12 + sp * .3) return; E = Math.min(E, kin(p.tank ? 62000 : R.BIKES.includes(p.car?.id) ? 260 : 4600 + Math.max(0, R.armorOf(p.car?.cfg).kg - 1650))); break;
      case 'tank': if (!p.tank || far > 14 + sp * .3) return; E = Math.min(E, kin(70000)); break;
      case 'truck': case 'bus': if (far > 60 || now - (p.shoveAt || 0) < 700) return; p.shoveAt = now; E = Math.min(E, 2600); break;      // a vehicle in the street, thrown by this player
      case 'plane': case 'jet': if (!p.plane || (m.k === 'jet') !== p.jet || far > 60 + sp * .5 || now - (p.wreckAt || 0) < 3500) return; p.wreckAt = now; E = Math.min(E, kin(m.k === 'jet' ? 15500 : 1150) + (p.jet ? 9000 : 500)); break;
      case 'cannon': case 'rocket': case 'seeker': case 'bomb': { const B = p.blows; if (!B || !(B[m.k] > 0) || far > 5200) return; B[m.k]--; E = Math.min(E, { cannon: 5200, rocket: 2600, seeker: 5200, bomb: 24000 }[m.k]); break; }
      case 'fuel': if (far > 900 || !PUMPS.some(q => Math.hypot(q[0] - m.p[0], q[1] - m.p[2]) < 22) || now - (this.pumpAt || 0) < 200) return; this.pumpAt = now; E = Math.min(E, 9000); break;      // a filling station, and only there
      case 'debris': if (far > 40 || now - (p.popAt || 0) < 2500) return; p.popAt = now; E = Math.min(E, 900); break;
      default: return;
    } p.dn--; const l = Math.hypot(...m.d) || 1; this.ruin.hit(m.p[0], m.p[1], m.p[2], m.k, E, m.d.map(v => v / l)); this.tellRuin();
  }
  change(p, k, v) {
    if (k === 'real') { if (!p.owner && !p.admin) { p.refused = (p.refused || 0) + 1; return p.no('owner'); } if (v !== 0 && v !== 1) return p.no('bad'); if (!!this.set.real === !!v) return; this.set.real = v; this.dirty = 1; this.care.turned(); return this.sendWorld(0); }
    if (this.auto || !p.owner || !Object.hasOwn(R.OWNER, k)) return p.no('owner'); if (!R.OWNER[k](v)) return p.no('bad'); const w = this.world(); if (k === 'weather' && !R.allowedWeather(this.set.season, v)) return p.no('bad'); if (k === 'clock') { this.set.hour = w.hour; this.hourAt = Date.now(); } this.set[k] = v; if (k === 'hour') this.hourAt = Date.now(); if (k === 'season' && !R.allowedWeather(v, this.set.weather)) this.set.weather = 'Clear'; this.sendWorld(k === 'season'); this.dirty = 1;
  }
  sendWorld(jump) { const w = this.world(); this.wkey = w.season + w.weather; this.all({ t: 'world', w, at: Date.now(), jump: jump ? 1 : 0 }); this.log?.('world', w.season, w.weather); }
  info() { const w = this.world(), run = [...this.races.values()].filter(r => r.state !== 'over'); return { id: this.id, kind: this.kind, name: this.name, owner: this.auto ? null : this.ownerName, n: this.players.size, cap: this.cap, map: 'Lakeview', season: w.season, weather: w.weather, hour: +w.hour.toFixed(2), day: w.day || 0, race: run.length ? R.COURSES[run[0].course].name : null }; }

  // ---------- people ----------
  /** the vehicle somebody drives is told only to those close enough to see it, and to the owner and the admin */
  shows(v, p) { return v.admin || v.owner || v.riding === p.id || !!(v.st && p.st && Math.hypot(v.st.x - p.st.x, v.st.z - p.st.z) < 850); }
  reveal(p) { if (p.car) for (const v of this.players.values()) if (v !== p && v.ws && !p.seen.has(v.id) && this.shows(v, p)) { p.seen.add(v.id); v.send({ t: 'car', id: p.id, car: p.car, ver: p.ver, ...p.look() }); } }
  seenBy(p, m) { const s = JSON.stringify(m); for (const v of this.players.values()) if (v !== p && v !== this.by && v.ws && p.seen.has(v.id)) v.raw(s); }
  all(m, but) { const s = JSON.stringify(m); for (const p of this.players.values()) if (p !== but && p.ws) p.raw(s); }
  add(c) {
    // the same person coming back after a dropped line takes the place that was kept
    const old = [...this.players.values()].find(p => p.uid === c.uid); if (old) { if (old.ws) return c.no('dup'); this.attach(old, c); this.all({ t: 'back', id: old.id }, old); return old; }
    if (!c.uid || !c.name) return c.no('name'); if (this.banned.has(c.uid)) return c.no('banned'); if (this.players.size >= this.cap) return c.no('full');
    let id = 1; while (this.players.has(id)) id++; const p = new Player(id, c.uid, this); p.name = c.name; p.admin = c.admin; p.owner = !this.auto && c.uid === this.ownerId; if (p.owner) this.ownerName = p.name; this.players.set(id, p); this.attach(p, c); for (const q of this.players.values()) if (q !== p) q.send({ t: 'in', p: p.card(0, q) }); return p;
  }
  rename(p, name) { p.name = name; if (p.owner) this.ownerName = name; for (const r of this.races.values()) { if (r.by === p.id) r.byName = name; const q = r.runners.get(p.id); if (q) q.name = name; } for (const q of [...this.drag.lanes, ...this.drag.run]) if (q && q.id === p.id) q.name = name; this.all({ t: 'name', id: p.id, name }); for (const r of this.races.values()) if (r.state !== 'over') r.tell(); }
  attach(p, c) { p.ws = c.ws; p.conn = c; p.lost = 0; p.heard = Date.now(); c.player = p; c.room = this; p.send({ t: 'joined', ruin: this.ruin.save(), fell: [...this.fell.values()].map(v => v.f), you: p.id, admin: p.admin ? 1 : 0, name: p.name, owner: p.owner ? 1 : 0, room: { ...this.info(), code: this.kind === 'private' ? this.code : null }, w: this.world(), now: Date.now(), set: p.owner ? this.set : null, players: [...this.players.values()].filter(q => q !== p).map(q => { q.seen.delete(p.id); return q.card(1, p); }), boats: this.harbor.state(), races: [...this.races.values()].map(r => r.card()) }); const r = p.race && this.races.get(p.race); if (r) r.back(p);  if (this.drag.lanes.some(Boolean)) p.send(this.drag.card()); }
  /** the line dropped: keep the place for a little while */
  drop(p) { this.care.gone(p); this.life?.drop(p); p.ws = null; p.conn = null; p.lost = Date.now(); this.all({ t: 'away', id: p.id }); }
  remove(p, why) { this.care.gone(p); this.life?.drop(p); if (!this.players.delete(p.id)) return; for (const q of this.players.values()) q.seen.delete(p.id); if (this.auto && !this.players.size) this.set.real = 0; this.drag.off(p); const r = p.race && this.races.get(p.race); if (r) r.leave(p); if (p.conn) { p.conn.player = null; p.conn.room = null; } this.all({ t: 'out', id: p.id, why }); if (!this.players.size) { this.emptyAt = Date.now(); this.life = null; } }
  kick(p, id) { const q = this.players.get(id); if (this.auto || !p.owner) return p.no('owner'); if (!q || q === p) return p.no('bad'); if (q.admin) return p.no('bad'); this.banned.add(q.uid); q.send({ t: 'kicked' }); this.remove(q, 'kick'); this.dirty = 1; }
  edit(p, m) { if (this.auto || !p.owner) return p.no('owner'); if (m.name !== undefined) this.name = R.cleanName(m.name, 28, this.name); if (m.kind === 'public' || m.kind === 'private') { this.kind = m.kind; if (m.kind === 'private' && !this.code) this.code = this.newCode(); } if (Number.isInteger(m.cap) && m.cap >= Math.max(R.CAP_MIN, this.players.size) && m.cap <= R.CAP_MAX) this.cap = m.cap; this.dirty = 1; const i = this.info(); for (const q of this.players.values()) q.send({ t: 'room', room: { ...i, code: this.kind === 'private' ? this.code : null } }); }

  // ---------- what a player's game says ----------
  hear(p, m) {
    p.heard = Date.now(); this.by = null; const D = p.riding && this.players.get(p.riding); if (LIFE.test(m.t)) { if (D && m.t !== 'life' && D.gunner !== p.id && D.gunner2 !== p.id) return; if (m.t === 'life' && !this.life) this.life = new Life(this); return this.life?.hear(p, m); }
    if (D) { const two = D.gunner2 === p.id && D.gun2, g1 = D.gun; if (GUNNED.test(m.t) && (two || D.gunner === p.id && D.gun)) { this.by = p; if (two) D.gun = D.gun2; try { return this.hear_(D, m); } finally { D.gun = g1; this.by = null; } } if (!/^(getout|seat|harm|name|leave|gas|say|mark|lean)$/.test(m.t)) return; }
    else if (p.gunner2 === p.id && p.gun2 && GUNNED.test(m.t)) { const g1 = p.gun; p.gun = p.gun2; try { return this.hear_(p, m); } finally { p.gun = g1; } }
    else if (p.gunner && GUNNED.test(m.t) && !(m.t === 'ruin' && /^(car|tank|truck|bus|debris|fuel|plane|jet)$/.test(m.k))) { p.refused = (p.refused || 0) + 1; return; }
    return this.hear_(p, m);
  }
  hear_(p, m) {
    switch (m.t) {
      case 'svc': case 'gas': case 'say': case 'mark': case 'lean': case 'ride': case 'rideans': case 'getout': case 'putout': case 'noride': case 'seat': case 'gunner': case 'pumps': return this.care.hear(p, m);
      case 'set': return this.change(p, String(m.k), m.v);
      case 'kick': return this.kick(p, m.id);
      case 'fell': { if (!Array.isArray(m.l) || m.l.length > 60 || !p.st) return; const now = Date.now(); if (now - (p.fellAt || 0) > 2000) { p.fellAt = now; p.fells = 0; } const l = []; for (const f of m.l) { if (!Array.isArray(f) || f.length !== 4 || !Number.isInteger(f[0]) || f[0] < 0 || f[0] > 6 || !Number.isInteger(f[1]) || f[1] < 0 || f[1] > (f[0] === 2 ? 400000 : f[0] === 1 || f[0] === 4 ? 2000 : 60000) || !f.slice(2).every(v => Number.isFinite(v) && Math.abs(v) <= 40)) continue; const k = f[0] + ':' + f[1]; if (f[0] === 2 && this.care.guard(f[1])) { p.send({ t: 'rose', l: [f.slice(0, 2)] }); continue; } if (this.fell.has(k) || this.fell.size > 6000 || (p.fells = (p.fells || 0) + 1) > 160) continue; this.fell.set(k, { f, at: now }); l.push(f); if (f[0] === 1) this.life?.mast(p, f[2], f[3]); } if (l.length) this.all({ t: 'fell', l }, p); return; }
      case 'ruin': return this.damage(p, m);
      case 'rebuild': return this.rebuild(p);
      case 'callout': if (!p.admin) { p.refused = (p.refused || 0) + 1; return p.no('admin'); } this.ruin.callout(); return;
      case 'foot': { const n = Date.now(); if (!p.st || n - (p.footAt || 0) < 70 && m.k >= 0) return; p.footAt = n; if (!(m.k >= 0)) { p.walk = null; for (const q of this.players.values()) if (q !== p && q.ws) q.send({ t: 'foot', id: p.id, k: -1 }); return; } if (!Array.isArray(m.p) || m.p.length !== 3 || !m.p.every(v => Number.isFinite(v) && Math.abs(v) < 1.2e4) || !Number.isFinite(m.y) || !Number.isFinite(m.a) || m.k > 3) return; p.walk = m.p; for (const q of this.players.values()) if (q !== p && q.ws) q.send({ t: 'foot', id: p.id, p: m.p, y: m.y, a: Math.min(2, Math.max(0, m.a)), k: m.k | 0 }); return; }
      case 'take': { const n = Date.now(); if (!p.walk || n - (p.takeAt || 0) < 3000 || !Number.isInteger(m.id)) return; p.takeAt = n; return this.life?.take(p, m.id); }
      case 'rig': { const n = Date.now(); if (!p.st || n - (p.rigAt || 0) < 150 || !Number.isFinite(m.y) || !Number.isFinite(m.p)) return; p.rigAt = n; for (const q of this.players.values()) if (q !== p && q.ws) q.send({ t: 'rig', id: p.id, on: m.on ? 1 : 0, y: +m.y.toFixed(2), p: +m.p.toFixed(2) }); return; }
      case 'quick': { const n = Date.now(); if (!Number.isInteger(m.k) || m.k < 0 || m.k > 13 || n - (p.quickAt || 0) < 800) return; p.quickAt = n; for (const q of this.players.values()) if (q !== p && q.ws) q.send({ t: 'quick', id: p.id, k: m.k }); return; }
      case 'score': { const n = Date.now(); if (!Number.isFinite(m.s) || !Number.isFinite(m.f) || n - (p.scoreAt || 0) < 2500) return; p.scoreAt = n; p.score = [Math.max(0, Math.min(5e8, Math.round(m.s))), Math.max(0, Math.min(400, Math.round(m.f)))]; const l = [...this.players.values()].filter(q => q.score).map(q => [q.name, ...q.score]).sort((a, b) => b[1] - a[1]).slice(0, 8); for (const q of this.players.values()) if (q.ws) q.send({ t: 'scores', l }); return; }
      case 'meow': { const n = Date.now(); if (!p.admin || !/^adm/.test(String(p.car?.cfg?.catsnd ?? ''))) { p.refused = (p.refused || 0) + 1; return p.no('admin'); } if (n - (p.meowAt || 0) < 500) return; p.meowAt = n; for (const q of this.players.values()) if (q !== p && q.ws) q.send({ t: 'meow', id: p.id }); return; }
      case 'edit': return this.edit(p, m);
      case 'car': { if (!R.CARS.includes(m.id) || typeof m.cfg !== 'object' || !m.cfg || JSON.stringify(m.cfg).length > 6000) return p.no('bad'); if (R.adminOnly(m.id, m.cfg) && !p.admin) { p.refused = (p.refused || 0) + 1; return p.no('admin'); } if (!this.care.mayTake(p, m.id)) return p.no('fresh'); const same = p.car?.id === m.id; if (!same) { this.care.leave(p); this.care.empty(p, 'car'); } const again = p.plane && p.st && p.car?.id === m.id, armsWas = p.arms; p.shellAt = 0; p.shells = 0; p.tank = p.admin && R.TANKS.includes(m.id); p.plane = R.PLANES.includes(m.id); p.jet = p.plane && p.admin && m.id === 'f16'; p.arms = p.jet ? { left: { rk: 40, sk: 2, dr: 2 }, at: {}, fly: new Map() } : null; if (again) p.arms = armsWas; else if (p.plane) { p.st = null; p.stand = -1; p.standAt = 0; } p.gun = p.jet ? { n: 8, t: Date.now(), rate: 24, reach: 1150 } : p.tank ? { n: 6, t: Date.now(), rate: 21 } : p.admin && R.ARMABLE.includes(m.id) && R.isGun(m.cfg.turret) ? { n: 6, t: Date.now(), k: m.cfg.turret, rate: R.GUNS[m.cfg.turret].rate + 1, reach: R.GUNS[m.cfg.turret].reach } : null; { const k = p.admin && R.ARMABLE.includes(m.id) && R.gun2Of(m.cfg); p.gun2 = k ? { n: 6, t: Date.now(), k, rate: R.GUNS[k].rate + 1, reach: R.GUNS[k].reach, two: 1 } : null; if (!k) p.gunner2 = 0; } p.car = { id: m.id, cfg: m.cfg }; p.ver++; if (!same || !this.care.real || !this.care.mine(p)) this.care.take(p, m.id); p.seen.clear(); this.care.tellSeats(p); return this.reveal(p); }
      case 'hit': { const ok = a => Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(v) && Math.abs(v) < 50); if (!ok(m.p) || !ok(m.n) || !(m.s > 0 && m.s < 200) || !Array.isArray(m.off) || m.off.length > 1500 || !m.off.every(i => Number.isInteger(i) && i >= 0 && i < 9000)) return; const h = { p: m.p, n: m.n, s: m.s, off: m.off }; if (m.e) { const r = p.race && this.races.get(p.race), b = r && r.host === p.id && r.bots.get(m.e); if (!b) return; const d = b.dmg ||= { hits: [], off: new Set() }; d.hits.push({ p: h.p, n: h.n, s: h.s }); if (d.hits.length > 40) d.hits.shift(); for (const i of h.off) d.off.add(i); return this.near(p, { t: 'hit', id: m.e, ...h }, 1e9); } const d = p.dmg ||= { hits: [], off: new Set() }; d.hits.push({ p: h.p, n: h.n, s: h.s }); if (d.hits.length > 40) d.hits.shift(); for (const i of h.off) d.off.add(i); return this.seenBy(p, { t: 'hit', id: p.id, ...h }); }
      // the roof gun: only from a truck the server knows has one, no faster than it can fire
      case 'gun': { const G = p.gun, now = Date.now(); if (!G || !Number.isFinite(m.y) || !Number.isFinite(m.p)) return; G.n = Math.min(Math.max(8, (G.rate || 0) * .5), G.n + (now - G.t) / 1000 * (G.rate || R.GUN.rate + 1)); G.t = now; const s = []; for (const h of Array.isArray(m.s) ? m.s.slice(0, 7) : []) { if (G.n < 1) break; if (!Array.isArray(h) || h.length !== 4 || !h.every(Number.isFinite) || !p.st || Math.hypot(h[0] - p.st.x, h[2] - p.st.z) > (G.reach || R.GUN.reach) + (p.jet ? 160 : 30)) continue; G.n--; if (G.k === 'gl') (p.blows ||= {}).nade = Math.min(4, (p.blows.nade || 0) + 1); G.left = Math.min(G.rate > 20 ? 30 : 12, (G.left || 0) + 1); s.push(h.map(v => +v.toFixed(2))); } G.on = m.on ? 1 : 0; return this.near(p, { t: 'gun', id: p.id, ...(G.two ? { b: 2 } : {}), on: G.on, y: +m.y.toFixed(3), p: +Math.max(R.GUN.p[0], Math.min(R.GUN.p[1], m.p)).toFixed(3), ...(s.length ? { s } : {}) }, p.jet ? 2600 : 900); }
      case 'shell': { // the tank's big gun: fired (e 0), then landed (e 1). Only frog's tank has one, no faster than it reloads, and each landing needs a shot before it
        const v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(v) && Math.abs(v) < k), now = Date.now(); if (!p.tank || !p.st || !v3(m.p, 1e4) || !v3(m.d, 1.01)) return; const far = Math.hypot(m.p[0] - p.st.x, m.p[2] - p.st.z), out = { t: 'shell', id: p.id, e: m.e ? 1 : 0, p: m.p, d: m.d };
        if (!m.e) { if (now - p.shellAt < R.SHELL.gap || far > 14) return; p.shellAt = now; p.shells = 1; return this.near(p, out, 1600); }
        if (!p.shells || now - p.shellAt > 6000 || far > R.SHELL.reach) return; p.shells = 0; (p.blows ||= {}).cannon = 1; out.k = m.k ? 2 : 1; if (m.k !== 2) out.k = 1; const q = m.to !== undefined && this.players.get(m.to); for (const z of this.players.values()) if (z !== p && z.st && Math.hypot(z.st.x - m.p[0], z.st.z - m.p[2]) < 16) z.shotAt = now;
        if (q && q !== p && q.st && v3(m.at, 9) && v3(m.ld, 1.01) && Math.hypot(q.st.x - m.p[0], q.st.z - m.p[2]) < 14) { q.send({ ...out, me: 1, at: m.at, ld: m.ld }); for (const z of this.players.values()) if ((z !== p || this.by) && z !== this.by && z !== q && z.st && Math.hypot(z.st.x - p.st.x, z.st.z - p.st.z) < 1600) z.send(out); return; } return this.near(p, out, 1600); }
      case 'stand': if (!p.plane) return; return this.park(p, Number.isInteger(m.want) ? m.want : -1);
      case 'arms': { // rockets and the rest: only from frog's jet, only as many as it carries, and nothing lands that was not launched
        const A = p.arms, now = Date.now(), v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(v) && Math.abs(v) < k); if (!A || !p.st || !Object.hasOwn(A.left, m.k) || !Number.isInteger(m.n) || m.n < 0 || m.n > 1000 || !v3(m.p, 1.2e4) || !v3(m.d, 1.01)) return; const sp = Math.hypot(...p.st.v), far = Math.hypot(m.p[0] - p.st.x, m.p[2] - p.st.z), out = { t: 'arms', id: p.id, e: m.e ? 1 : 0, k: m.k, n: m.n, p: m.p, d: m.d };
        if (!m.e) { if (!(A.left[m.k] > 0) || now - (A.at[m.k] || 0) < { rk: 75, sk: 800, dr: 550 }[m.k] || far > 30 + sp * .6 || !v3(m.v, 900)) return; A.at[m.k] = now; A.left[m.k]--; A.fly.set(m.n, now); for (const [n, t] of A.fly) if (now - t > 20000) A.fly.delete(n); return this.near(p, { ...out, v: m.v }, 3500); }
        if (!A.fly.delete(m.n) || far > 5000) return; { const k = { rk: 'rocket', sk: 'seeker', dr: 'bomb' }[m.k]; (p.blows ||= {})[k] = (p.blows[k] || 0) + 1; } out.h = m.h === 2 ? 2 : m.h ? 1 : 0; if (out.h) for (const z of this.players.values()) if (z !== p && z.st && Math.hypot(z.st.x - m.p[0], z.st.z - m.p[2]) < 24) z.shotAt = now; const q = m.to !== undefined && this.players.get(m.to); if (out.h && q && q !== p && q.st && v3(m.at, 9) && v3(m.ld, 1.01) && Math.hypot(q.st.x - m.p[0], q.st.z - m.p[2]) < 18 + Math.hypot(...q.st.v) * .5) { q.send({ ...out, me: 1, at: m.at, ld: m.ld }); for (const z of this.players.values()) if (z !== p && z !== q && z.st && Math.hypot(z.st.x - p.st.x, z.st.z - p.st.z) < 3500) z.send(out); return; } return this.near(p, out, 3500); }
      case 'sonic': { const now = Date.now(); if (!p.jet || !p.st || Math.hypot(...p.st.v) < 270 || now - (p.sonicAt || 0) < 4000) return; p.sonicAt = now; return this.near(p, { t: 'sonic', id: p.id }, 4000); }
      case 'shot': { const G = p.gun, v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(v) && Math.abs(v) < k); if (!G || !(G.left >= 1) || !p.st || !v3(m.p, 9) || !v3(m.d, 1.01)) return; let q = this.players.get(m.to), e = 0, st = q?.st; if (!q) for (const r of this.races.values()) { const b = r.bots.get(m.to); if (b && b.st) { e = m.to; st = b.st; q = this.players.get(r.host); } } if (!q || q === p && !e || !st || Math.hypot(p.st.x - st.x, p.st.z - st.z) > (G.reach || R.GUN.reach) + (p.jet ? 160 : 20)) return; const n = Number.isInteger(m.n) ? Math.max(1, Math.min(8, m.n, Math.floor(G.left))) : 1; G.left -= n; if (!e) q.shotAt = Date.now(); p.hitsMade = (p.hitsMade || 0) + n; return q.send({ t: 'shot', id: p.id, p: m.p, d: m.d, w: R.hitPower(G.k, e ? null : R.armorOf(q.car?.cfg), n), ...(e ? { e } : {}) }); }
      // a car says it is burning, or has blown up. Only one that was really shot, or stood beside one that blew up, can
      case 'burn': if (!p.plane && Date.now() - (p.shotAt || 0) > 60000) return; return this.near(p, { t: 'burn', id: p.id, on: m.on ? 1 : 0 }, 900);
      case 'boom': { const now = Date.now(); if (!p.plane && now - (p.shotAt || 0) > 60000 || now - (p.boomAt || 0) < 3000 || !p.st) return; p.boomAt = now; this.care.empty(p, 'boom'); this.care.tellSeats(p); for (const q of this.players.values()) if (q !== p && q.st && Math.hypot(q.st.x - p.st.x, q.st.z - p.st.z) < 14) q.shotAt = now; return this.near(p, { t: 'boom', id: p.id }, 1200); }
      case 'tow': { const q = this.players.get(m.to); if (q && q !== p && p.st && q.st && Math.hypot(p.st.x - q.st.x, p.st.z - q.st.z) < 45) q.send({ t: 'tow', id: p.id, on: m.on ? 1 : 0 }); return; }
      case 'fix': if (!this.care.fix(p, m)) return; p.dmg = null; return this.all({ t: 'fix', id: p.id }, p);
      case 'harm': { const now = Date.now(); if (!harmOk(m.h) || now - (p.harmAt || 0) < 200) return; p.harmAt = now; p.harm = m.h[0] >= 100 && !m.h[1] ? null : m.h; return this.all({ t: 'harm', id: p.id, h: m.h }, p); }      // how the player is: health, bleeding, wounds
      case 'dirt': if (typeof m.d !== 'string' || m.d.length > 9000 || !/^[A-Za-z0-9+/=]*$/.test(m.d)) return; p.dirt = m.d; return this.seenBy(p, { t: 'dirt', id: p.id, d: m.d });
      case 'bump': { let q = this.players.get(m.to), e = 0; if (!q) for (const r of this.races.values()) { const b = r.bots.get(m.to); if (b && b.st && r.host !== p.id) { e = m.to; q = this.players.get(r.host); if (q) q = { st: b.st, send: x => this.players.get(r.host)?.send({ ...x, e }) }; } } if (!q || !p.st || !q.st || Math.hypot(p.st.x - q.st.x, p.st.z - q.st.z) > 25 || !Array.isArray(m.j) || !m.j.every(v => Number.isFinite(v) && Math.abs(v) < 60) || !Array.isArray(m.p) || !m.p.every(Number.isFinite)) return; return q.send({ t: 'bump', id: p.id, j: m.j.slice(0, 3), p: m.p.slice(0, 3) }); }
      case 'drag': return this.drag.hear(p, m);
      case 'race': return this.newRace(p, m);
      case 'rjoin': { const r = this.races.get(m.id); return p.plane ? p.no('plane') : r ? r.join(p) : p.no('racegone'); }
      case 'rleave': { const r = this.races.get(p.race); return r && r.leave(p); }
      case 'rgo': { const r = this.races.get(p.race); return r && r.by === p.id && r.state === 'lobby' && r.fill(); }
      case 'rready': { const r = this.races.get(p.race); return r && r.ready.add(p.id); }
      case 'rout': { const r = this.races.get(p.race), q = r && r.host === p.id && r.runners.get(m.key); if (q && q.eid && !q.done) q.out = 1; return; }
      case 'cp': { const r = this.races.get(p.race); return r && r.pass(p, m); }
    }
  }
  near(p, m, far) { const s = JSON.stringify(m); for (const q of this.players.values()) if ((q !== p || this.by) && q !== this.by && q.ws && (!p.st || !q.st || Math.hypot(p.st.x - q.st.x, p.st.z - q.st.z) < far)) q.raw(s); }
  /** aircraft appear on a stand at the airfield and nowhere else. The server gives them out, one to a player */
  park(p, want, back) {
    const now = Date.now(), busy = STANDS.map((s, i) => [...this.players.values()].some(q => q !== p && (q.plane && q.stand === i && now - q.standAt < 20000 || q.st && q.st.y < 4 && Math.hypot(q.st.x - s.x, q.st.z - s.z) < 11))), taken = busy.flatMap((b, i) => b ? [i] : []); let i = want >= 0 && want < STANDS.length && !busy[want] ? want : busy.indexOf(false); p.stand = i; p.standAt = i < 0 ? 0 : now; p.askAt = now; if (p.arms) p.arms.left = { rk: 40, sk: 2, dr: 2 }; p.send({ t: 'stand', i, busy: taken, ...(back ? { back: 1 } : {}) });
  }
  /** a new place for an aircraft counts only on the stand it was given */
  grounded(p, s) { const q = STANDS[p.stand], now = Date.now(); if (q && now - p.standAt < 25000 && Math.hypot(s.x - q.x, s.z - q.z) < 12 && s.y < 4) return true; p.jump = (p.jump || 0) + 1; if (now - (p.askAt || 0) > 1500) this.park(p, p.stand, 1); return false; }
  binary(p, b) {
    p.heard = Date.now(); if (b[0] === T_LOOSE) return this.life?.moved(p, b); if (p.riding) return; const now = Date.now(), D = new DataView(b.buffer, b.byteOffset, b.byteLength), t = b[0]; if (t === T_STATE && b.length === 5 + SIZE) { const s = unpack(D, 5); if (!sane(s) || !p.plane && (s.y > 900 || Math.hypot(...s.v) > 190 || Math.abs(s.x) > 6000 || Math.abs(s.z) > 6000)) { p.bad = (p.bad || 0) + 1; return; } let age = (now >>> 0) - D.getUint32(1, true) | 0; age = Math.max(0, Math.min(900, age)); s.at = now - age; const o = p.st; if (p.plane && !(o && (s.tp === o.tp || Math.hypot(s.x - o.x, s.y - o.y, s.z - o.z) < 640 * Math.min(25, (now - p.sat) / 1000) + 60)) && !this.grounded(p, s)) return; if (p.arms && Math.hypot(...s.v) < 2 && STANDS.some(q => Math.hypot(q.x - s.x, q.z - s.z) < 11)) p.arms.left = { rk: 40, sk: 2, dr: 2 }; if (o && s.tp === o.tp) { const dt = Math.max(.02, (now - p.sat) / 1000), d = Math.hypot(s.x - o.x, s.z - o.z); if (d > (p.plane ? 640 : 150) * dt + (p.plane ? 90 : 45)) { p.jump = (p.jump || 0) + 1; return; } } else p.warp = now; if (!this.care.drive(p, s, Math.min(.5, (now - (p.sat || now)) / 1000))) return; { const v = Math.hypot(...s.v); p.fast = Math.max(v, (p.fast || 0) - 45 * Math.min(.5, (now - (p.sat || now)) / 1000)); } p.st = s; p.sat = now; p.buf = Buffer.from(b.subarray(5)); p.fresh = 1; }
    else if (t === T_BOTS) { const r = p.race && this.races.get(p.race); if (!r || r.host !== p.id || r.state === 'over') return; const n = b[5]; if (b.length !== 6 + n * (SIZE + 1) || n > 8) return; let age = (now >>> 0) - D.getUint32(1, true) | 0; age = Math.max(0, Math.min(900, age)); for (let i = 0, o = 6; i < n; i++, o += SIZE + 1) { const e = r.bots.get(b[o]); if (!e) continue; const s = unpack(D, o + 1); if (!sane(s)) continue; s.at = now - age; e.st = s; e.buf = Buffer.from(b.subarray(o + 1, o + 1 + SIZE)); e.fresh = 1; } }
  }

  // ---------- races ----------
  newRace(p, m) {
    if (p.plane) return p.no('plane'); if (p.race) return p.no('inrace'); const C = Object.hasOwn(R.COURSES, m.course) && R.COURSES[m.course]; if (!C || !R.RACE_CAPS.includes(m.cap)) return p.no('bad'); if (C.bike && !R.BIKES.includes(p.car?.id)) return p.no('bikes'); if ([...this.races.values()].some(r => r.course === m.course && r.state !== 'over')) return p.no('raceon'); const laps = Number.isInteger(m.laps) ? Math.max(1, Math.min(R.LAPS_MAX, m.laps)) : C.laps; let id = 1; while (this.races.has(id)) id++; const r = new Race(this, id, p, { course: m.course, cap: m.cap, laps, ai: m.ai === false ? 0 : 1 }); this.races.set(id, r); r.join(p);
  }

  // ---------- every tick ----------
  tick(now) {
    if (this.poison) { this.poison = 0; throw new Error('test crash'); }
    this.n++; const dt = 1 / R.RATE; for (const p of [...this.players.values()]) { if (p.ws && now - p.heard > SILENT_MS) { try { p.ws.terminate(); } catch {} this.drop(p); } if (!p.ws && now - p.lost > HOLD_MS) this.remove(p, 'lost'); }
    if (this.n % 2 === 0) { const w = this.world(now); this.harbor.count = w.boats / 100; this.harbor.env.S.storm = w.weather === 'Thunderstorm' ? 1 : w.weather === 'Hail' ? .85 : w.weather === 'Rain' ? .22 : 0; this.harbor.step(dt * 2, [...this.players.values()].filter(p => p.st && p.st.y < -3).map(p => p.st)); if (w.season + w.weather !== this.wkey) this.sendWorld(this.wkey && !this.wkey.startsWith(w.season)); if (this.n % (R.RATE * 30) === 0) this.all({ t: 'world', w, at: now }); }
    if (this.n % (R.RATE * 5) === 0 && this.fell.size) { const l = []; for (const [k, v] of this.fell) if (this.mendFor && now - v.at > this.mendFor) { this.fell.delete(k); l.push(v.f.slice(0, 2)); if (l.length > 300) break; } if (l.length) this.all({ t: 'rose', l }); }
    if (this.n % R.RATE === 0 && this.crewed && this.ruin.S.size) this.ruin.crews(this.mendFor ? this.mendFor / 1000 : 1e9, b => [...this.players.values()].some(p => { const [x, y, z] = p.walk || [p.st?.x, p.st?.y, p.st?.z]; return x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1 && y < b.y1 + 2; }));
    if (this.n % 2 === 0) { this.ruin.step(); if (this.n % (R.RATE * 5) === 0 && this.mendFor && !this.crewed && this.ruin.S.size) this.ruin.mend(this.mendFor / 1000, b => [...this.players.values()].some(p => p.st && p.st.x > b.x0 - 35 && p.st.x < b.x1 + 35 && p.st.z > b.z0 - 35 && p.st.z < b.z1 + 35)); this.tellRuin(); }
    if (this.life && this.n % 2 === 1) this.life.step(now);
    if (this.n % (R.RATE * 2) === 0) this.all({ t: 'boats', b: this.harbor.state(), at: now });
    for (const r of [...this.races.values()]) r.tick(now); this.drag.tick(now);
    if (this.n % 4 === 0) { this.care.step(now); for (const p of this.players.values()) this.reveal(p); if (this.n % (R.RATE * 10) === 0) this.care.mend(now); }
    this.spread(now);
  }
  /** where everybody is. Close by: every tick. Further off: less often; on the far side of town just enough for the map */
  spread(now) {
    const E = []; for (const p of this.players.values()) if (p.st && p.ws && !p.riding && p.buf) E.push([p.id, p, p]); for (const r of this.races.values()) for (const b of r.bots.values()) if (b.st) E.push([b.eid, b, null]);
    for (const p of this.players.values()) { if (!p.ws || p.ws.bufferedAmount > 200000) continue; const L = []; for (const [id, e, who] of E) { if (who === p || !who && this.races.get(e.race)?.host === p.id) continue; const d = p.st ? Math.hypot(p.st.x - e.st.x, p.st.z - e.st.z) : 9e9, air = e.plane || p.plane, every = d < (air ? 900 : 260) ? 1 : d < (air ? 2600 : 700) ? air ? 2 : 4 : air ? 6 : 12; if ((this.n + id) % every) continue; if (!e.fresh && every === 1 && now - e.st.at > 400 && this.n % 10) continue; L.push([id, e]); }
      if (!L.length) { if (this.n % 10 === 0) p.ws.send(head(now, 0)); continue; } const b = Buffer.allocUnsafe(6 + L.length * ENTRY); head(now, L.length, b); let o = 6; for (const [id, e] of L) { b[o] = id; b.writeUInt16LE(Math.max(0, Math.min(65535, now - e.st.at)), o + 1); e.buf.copy(b, o + 3); o += ENTRY; } p.ws.send(b); } for (const [, e] of E) e.fresh = 0;
  }
}
const head = (now, n, b = Buffer.allocUnsafe(6)) => { b[0] = T_WORLD; b.writeUInt32LE(now >>> 0, 1); b[5] = n; return b; };

class Player {
  constructor(id, uid, room) { Object.assign(this, { id, uid, room, admin: false, car: null, dmg: null, dirt: null, st: null, race: 0, ver: 0, seen: new Set() }); }
  raw(s) { if (this.ws && this.ws.readyState === 1) this.ws.send(s); }
  send(m) { this.raw(JSON.stringify(m)); }
  no(why) { this.send({ t: 'no', why, text: R.WHY[why] }); }
  look() { return { dmg: this.dmg && { hits: this.dmg.hits, off: [...this.dmg.off] }, dirt: this.dirt }; }
  /** what another player is told about this one. The vehicle only if that player may know it */
  card(full, v) { const c = this.room.care, k = v && this.car && this.room.shows(v, this); if (k) this.seen.add(v.id); return { id: this.id, name: this.name, admin: this.admin ? 1 : 0, owner: this.owner ? 1 : 0, car: k ? this.car : null, ver: this.ver, race: this.race, away: this.ws ? 0 : 1, free: c.free(this) ? 1 : 0, seats: c.seats(this), g: this.gunner || 0, h: this.gunner2 || 0, on: this.riding || 0, ...(full ? { ...(k ? this.look() : {}), harm: this.harm || null } : {}) }; }
}

/** the drag strip: who is in which lane, one tree of lights for everybody, and the times */
class Strip {
  constructor(room) { this.room = room; this.lanes = [null, null]; this.state = 'idle'; this.run = [null, null]; }
  card() { return { t: 'dlane', lanes: this.lanes.map(q => q && { id: q.id, name: q.name, st: q.st }) }; }
  tell() { this.room.all(this.card()); }
  hear(p, m) {
    const now = Date.now(); if (m.a === 'off') return this.off(p); if (m.a === 'lane') {
      const i = m.lane === -1 ? 0 : m.lane === 1 ? 1 : -1; if (i < 0 || !p.st || ![0, 1, 2].includes(m.st)) return; const dx = p.st.x - DW.x - m.lane * DW.lane, d = p.st.z - DW.z; if (Math.abs(dx) > 6 || d < -8 || d > 40) return; if (this.state !== 'idle') return; const o = this.lanes[1 - i], q = this.lanes[i]; if (q && q.id !== p.id) return; if (o && o.id === p.id) this.lanes[1 - i] = null; if (o && o.ai && o.id !== p.id) return; if (q && q.st === m.st && q.ai === (m.ai ? 1 : 0)) return; this.lanes[i] = { id: p.id, name: p.name, st: m.st, ai: m.ai ? 1 : 0, at: m.st === 2 ? q?.st === 2 ? q.at : now : 0 }; return this.tell(); }
    const i = this.run.findIndex(r => r && r.id === p.id), r = this.run[i]; if (this.state !== 'run' || !r) return; const T = (now - this.at - TREE.green) / 1000;
    if (m.a === 'go') { if (r.gone || !Number.isFinite(m.rt) || m.rt < -2 || m.rt > 30 || m.rt > T + .25 || m.rt < T - 2.5) return; r.gone = 1; r.rt = m.rt; r.foul = m.rt < 0 ? 1 : 0; return this.room.all({ t: 'dgo', id: p.id, lane: i ? 1 : -1, rt: r.rt, foul: r.foul }); }
    if (m.a === 'fin') { if (r.end) return; r.end = now; const ok = Number.isFinite(m.et) && m.et > 4 && m.et < 60 && r.gone && r.rt + m.et < T + .5 && r.rt + m.et > T - 12 && p.st && p.st.z < DW.z - DW.len * .6; r.et = ok && !m.dnf ? m.et : 0; r.mph = ok && Number.isFinite(m.mph) ? Math.max(0, Math.min(400, m.mph)) : 0; r.dnf = r.et ? 0 : 1; if (this.run.every(q => !q || q.end)) this.end(); }
  }
  off(p) { if (this.state === 'run') { const r = this.run.find(r => r && r.id === p.id); if (r && !r.end) { r.end = Date.now(); r.dnf = 1; if (this.run.every(q => !q || q.end)) this.end(); } return; } const i = this.lanes.findIndex(q => q && q.id === p.id); if (i >= 0) { this.lanes[i] = null; this.tell(); } }
  tick(now) {
    if (this.state === 'run') { if (now - this.at > 45000) { for (const r of this.run) if (r && !r.end) { r.end = now; r.dnf = 1; } this.end(); } return; } if (this.state === 'done') { if (now > this.clear) { this.state = 'idle'; this.lanes = [null, null]; this.tell(); } return; }
    const L = this.lanes, on = L.filter(Boolean), held = q => q.st === 2 ? now - q.at : 0; if (!on.length || !on.every(q => held(q) > (on.length === 2 || q.ai ? 1100 : 3500))) return;
    this.state = 'run'; this.at = now + 700 + Math.floor(Math.random() * 1100); this.run = L.map(q => q && { id: q.id, name: q.name, rt: 0, et: 0, mph: 0 }); this.room.all({ t: 'dtree', at: this.at, lanes: L.map(q => q ? q.id : 0), names: L.map(q => q ? q.name : '') });
  }
  end() { const [a, b] = this.run, clean = r => r && { id: r.id, name: r.name, rt: r.rt || 0, et: r.et || 0, mph: r.mph || 0, foul: r.foul ? 1 : 0, dnf: r.dnf ? 1 : 0 }, A = clean(a), B = clean(b), w = winner(A, B); this.state = 'done'; this.clear = Date.now() + 2500; this.room.all({ t: 'dend', res: [A, B], win: !w ? 0 : w === A ? -1 : 1 }); }
}

class Race {
  constructor(room, id, p, o) { Object.assign(this, { room, id, by: p.id, byName: p.name, state: 'lobby', runners: new Map(), bots: new Map(), ready: new Set(), born: Date.now(), ...o }); this.C = R.COURSES[o.course]; this.T = this.C.get(); this.endLobby = this.born + R.LOBBY_MS; }
  get humans() { return [...this.runners.values()].filter(r => r.pid); }
  card() { return { id: this.id, by: this.by, byName: this.byName, course: this.course, name: this.C.name, type: this.C.type, place: this.C.place, laps: this.laps, cap: this.cap, n: this.humans.length, open: this.state === 'lobby' ? this.cap - this.humans.length : 0, ai: this.ai, state: this.state, left: Math.max(0, this.endLobby - Date.now()), who: this.humans.map(r => r.pid), bots: /lobby|over/.test(this.state) ? [] : [...this.bots.values()].map(b => ({ ...b.card, dmg: b.dmg && { hits: b.dmg.hits, off: [...b.dmg.off] } })) }; }
  tell() { this.room.all({ t: 'race', r: this.card() }); }
  join(p) { if (p.race) return p.no('inrace'); if (this.C.bike && !R.BIKES.includes(p.car?.id)) return p.no('bikes'); if (this.state !== 'lobby') return p.no('racegone'); if (this.humans.length >= this.cap) return p.no('racefull'); p.race = this.id; this.runners.set(p.id, { key: p.id, pid: p.id, name: p.name, cp: R.CHECKS - 1, lap: 0, n: 0, done: 0, laps: [] }); this.tell(); if (this.humans.length >= this.cap) this.endLobby = Math.min(this.endLobby, Date.now() + 3000); }
  leave(p) {
    p.race = 0; const r = this.runners.get(p.id); if (!r) return; if (this.state === 'lobby') { this.runners.delete(p.id); if (!this.humans.length) return this.over('empty'); if (this.by === p.id) { const n = this.humans[0]; this.by = n.pid; this.byName = n.name; } return this.tell(); } if (this.state === 'over') return;
    if (!r.done) r.out = 1; r.gone = 1; if (!this.humans.some(q => !q.gone)) return this.over('empty'); if (this.host === p.id) this.newHost(); this.tell();
  }
  /** somebody whose line dropped is back. If nobody was left to drive the computer cars, that job is theirs again */
  back(p) { if (this.state === 'lobby' || this.state === 'over') return; const alone = !this.host || this.host === p.id; if (alone) this.host = 0; p.send({ t: 'rstart', r: this.card(), ...this.setup(p.id), again: 1, goAt: this.goAt || 0 }); if (alone) this.newHost(); }
  newHost() { const n = this.humans.find(q => !q.gone && this.room.players.get(q.pid)?.ws); this.host = n ? n.pid : 0; if (n) this.to(n.pid, { t: 'rhost', id: this.id, bots: [...this.bots.values()].map(b => ({ ...b.card, at: b.st && { x: b.st.x, y: b.st.y, z: b.st.z, q: b.st.q, v: b.st.v }, prog: this.where(this.runners.get(b.eid)) })) }); for (const q of this.humans) if (!q.gone && q.pid !== this.host) this.to(q.pid, { t: 'rhostis', host: this.host }); }
  to(id, m) { this.room.players.get(id)?.send(m); }
  racers(m) { const s = JSON.stringify(m); for (const q of this.humans) if (!q.gone) this.room.players.get(q.pid)?.raw(s); }
  /** the lobby closes: computers take the places nobody took, never more than the race was made for */
  fill() {
    const names = shuffle(R.RACERS), cars = shuffle(this.C.bike ? R.BIKES : R.RACE_CARS), coats = shuffle(R.COATS), need = this.ai ? this.cap - this.humans.length : 0, kinds = shuffle(R.PEOPLE), used = new Set(); for (const r of this.room.races.values()) for (const e of r.bots.keys()) used.add(e); let e = 100;
    for (let i = 0; i < need; i++) { while (used.has(e)) e++; used.add(e); const k = kinds[i % kinds.length], card = { eid: e, name: names[i], car: cars[i % cars.length], coat: coats[i % coats.length], kind: k.id, seed: randomInt(1e6) }; this.bots.set(e, { eid: e, race: this.id, card, st: null }); this.runners.set(e, { key: e, eid: e, name: card.name, cp: R.CHECKS - 1, lap: 0, n: 0, done: 0, laps: [] }); }
    if (this.runners.size < 2 && !this.ai) { /* alone against the clock is allowed */ } const G = R.gridOf(this.course), order = [...shuffle([...this.bots.keys()]), ...shuffle(this.humans.map(q => q.key))]; order.forEach((k, i) => { this.runners.get(k).grid = i; }); void G; this.host = this.humans[0].pid; this.state = 'load'; this.loadAt = Date.now(); for (const q of this.humans) this.to(q.pid, { t: 'rstart', r: this.card(), ...this.setup(q.pid) }); this.tell();
  }
  setup() { return { host: this.host, grid: [...this.runners.values()].map(r => ({ key: r.key, pid: r.pid || 0, name: r.name, g: r.grid })), bots: [...this.bots.values()].map(b => b.card) }; }
  where(r) { return { lap: r.lap, cp: r.cp, n: r.n, done: r.done }; }
  /** somebody says they crossed a checkpoint. It has to be the next one, they have to be there, and they cannot have flown */
  pass(p, m) {
    if (this.state !== 'run') return; const r = this.runners.get(m.key), now = Date.now(); if (!r || r.done || r.out || m.key !== p.id && !(this.host === p.id && r.eid)) return; const st = r.eid ? this.bots.get(r.eid).st : p.st, next = (r.cp + 1) % R.CHECKS; if (m.c !== next || !st) return this.refuse(r, 'order'); const q = this.T.on(st.x, st.z), gap = this.T.len / R.CHECKS, ahead = ((q.s - next * gap) % this.T.len + this.T.len * 1.5) % this.T.len - this.T.len / 2; if (q.d > this.T.half + 22 || Math.abs(ahead) > (!r.n && this.C.chute ? 150 : 60)) return this.refuse(r, 'place'); if (r.n && now - r.at < gap / 110 * 1000) return this.refuse(r, 'fast');
    r.cp = next; r.n++; r.at = now; if (next === 0) { if (r.lap > 0) { const l = now - r.lapAt; r.laps.push(l); if (!r.best || l < r.best) r.best = l; } r.lap++; r.lapAt = now; if (r.lap > this.laps) this.finish(r, now); } if (r.pid) this.to(r.pid, { t: 'cpok', c: next, lap: r.lap, n: r.n });
  }
  refuse(r, why) { r.refused = (r.refused || 0) + 1; r.why = why; if (r.pid) this.to(r.pid, { t: 'cpno', why, cp: r.cp, lap: r.lap }); else if (this.host) this.to(this.host, { t: 'cpno', key: r.key, why, cp: r.cp, lap: r.lap }); }
  finish(r, now) { r.done = now - this.goAt; r.place = [...this.runners.values()].filter(q => q.done).length; this.room.all({ t: 'rfin', id: this.id, key: r.key, name: r.name, place: r.place, time: r.done }); if (!this.closeAt && r.pid) this.closeAt = now + 90000; }
  order() { const prog = r => { if (r.done) return 1e9 - r.done; const st = r.eid ? this.bots.get(r.eid)?.st : this.room.players.get(r.pid)?.st; let f = 0; if (st) { const q = this.T.on(st.x, st.z), g = this.T.len / R.CHECKS, a = ((q.s - r.cp * g) % this.T.len + this.T.len * 1.5) % this.T.len - this.T.len / 2; f = Math.max(-.5, Math.min(1.5, a / g)); } return r.n + f - (r.out ? 1e5 : 0); }; return [...this.runners.values()].map(r => [r, prog(r)]).sort((a, b) => b[1] - a[1]); }
  tick(now) {
    if (this.state === 'lobby') { if (now > this.endLobby) this.fill(); else if (this.room.n % (R.RATE * 5) === 0) this.tell(); return; }
    if (this.host && !this.room.players.get(this.host)?.ws) this.newHost();
    if (this.state === 'load') { const need = this.humans.filter(q => !q.gone); if (need.every(q => this.ready.has(q.pid)) || now - this.loadAt > 40000) { this.state = 'count'; this.goAt = now + 6000; this.racers({ t: 'rcount', id: this.id, goAt: this.goAt }); this.tell(); } return; }
    if (this.state === 'count') { if (now >= this.goAt) { this.state = 'run'; this.tell(); } return; }
    if (this.state === 'run') { if (this.room.n % 10 === 0) this.racers({ t: 'rpos', id: this.id, now, o: this.order().map(([r]) => [r.key, r.lap, r.done || 0, r.out ? 1 : 0]) }); const people = this.humans.filter(q => !q.gone); if (people.every(q => q.done || q.out) && [...this.runners.values()].every(q => q.done || q.out || q.gone) || this.closeAt && now > this.closeAt || now - this.goAt > 30 * 60000) this.over('done'); return; }
    if (this.state === 'over' && now - this.overAt > 8000) this.room.races.delete(this.id);
  }
  over(why) { if (this.state === 'over') return; const res = this.order().map(([r], i) => ({ key: r.key, name: r.name, human: r.pid ? 1 : 0, place: i + 1, time: r.done || 0, best: r.best || 0, laps: r.laps.length, out: r.done ? 0 : 1 })); this.state = 'over'; this.overAt = Date.now(); if (why === 'done') this.room.all({ t: 'rend', id: this.id, name: this.C.name, res, who: this.humans.filter(q => !q.gone).map(q => q.pid) }); for (const q of this.humans) { const p = this.room.players.get(q.pid); if (p && p.race === this.id) p.race = 0; } this.bots.clear(); this.tell(); }
}
