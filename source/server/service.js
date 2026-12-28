// What the server knows and decides about gas, damage that stays, repair shops, riding along and who holds the guns.
import * as S from '../src/net/service.js';
import * as R from '../src/net/rules.js';
import { F } from '../src/net/proto.js';
import { STANDS } from '../src/net/airfield.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), speed = p => p.st ? Math.hypot(...p.st.v) : 0;
export class Care {
  constructor(room) { this.room = room; this.lots = new Map(); this.asks = new Map(); }
  get real() { return !!this.room.set.real; }
  // ---------- one car at a time, each keeps its gas and its damage ----------
  lot(p) { let l = this.lots.get(p.uid); if (!l) this.lots.set(p.uid, l = { cars: {}, freshAt: 0, can: 0, towAt: 0 }); return l; }
  mine(p) { const id = p.car?.id; return id && this.lot(p).cars[id]; }
  /** may this player switch to that car now? Called before the change. In realistic driving another car that is not already his has to be fetched, and that takes a while */
  mayTake(p, id) { const l = this.lot(p), now = Date.now(); if (!this.real || l.cars[id] || !Object.keys(l.cars).length) return true; return now - l.freshAt >= S.FRESH_MS; }
  leave(p) { const c = this.mine(p); if (c) { c.dmg = p.dmg; c.dirt = p.dirt; } }
  take(p, id) { const l = this.lot(p); let c = l.cars[id]; if (!c || !this.real) { if (this.real && Object.keys(l.cars).length) l.freshAt = Date.now(); c = l.cars[id] = { fuel: S.spec(id).tank, dmg: null, dirt: null }; } p.dmg = this.real ? c.dmg : null; p.dirt = c.dirt; p.dryAt = 0; if (this.real) p.send({ t: 'lot', id, fuel: +c.fuel.toFixed(2), can: l.can, dmg: p.dmg && { hits: p.dmg.hits, off: [...p.dmg.off] }, fresh: Math.max(0, S.FRESH_MS - (Date.now() - l.freshAt)) }); }
  /** switched on: everybody starts with a full tank and the car as it is. Switched off: nothing is kept */
  turned() { this.lots.clear(); for (const p of this.room.players.values()) { p.fixing = null; p.dryAt = 0; if (p.car) this.take(p, p.car.id); } }
  /** gas burns by the same rule the game shows. False: that state cannot be, the tank is dry */
  drive(p, s, dt) {
    if (!this.real || p.plane || !p.car) return true; const c = this.mine(p); if (!c) return true; const v = Math.hypot(s.v[0], s.v[2]), sp = S.spec(p.car.id); if (c.fuel > 0) { c.fuel -= S.burn(sp, { on: s.f & F.engine, gas: s.gas, rpm: s.rpm / 6500, v }) * dt * .88; p.dryAt = 0; if (c.fuel <= 0) { c.fuel = 0; p.send({ t: 'gas', v: 0 }); } return true; }
    if (!p.dryAt) { p.dryAt = Date.now(); p.dryV = v; } if (Date.now() - p.dryAt < 2500) return true; p.dryV = Math.max(5, Math.min(p.dryV, v + 2) - .35 * dt); if (v <= p.dryV + 8) return true; p.jump = (p.jump || 0) + 1; if (Date.now() - (p.dryT || 0) > 900) { p.dryT = Date.now(); p.send({ t: 'gas', v: 0 }); } return false;
  }
  broken(i) { const s = S.SERVICE[i]; let n = 0; for (const k of this.room.fell.keys()) if (k.startsWith('2:')) { const b = +k.slice(2); if (b >= s.i0 && b < s.i1) n++; } return n / (s.i1 - s.i0) > S.BROKEN; }
  /** the last repair shop that still works cannot be knocked down */
  guard(bit) { const i = S.SERVICE.findIndex(s => s.k === 'fix' && bit >= s.i0 && bit < s.i1); return i >= 0 && !S.SERVICE.some((s, j) => j !== i && s.k === 'fix' && !this.broken(j)); }
  /** pieces of a station are put back after ten minutes even where the owner has said that nothing is mended */
  mend(now) { if (this.room.mendFor) return; const l = []; for (const [k, v] of this.room.fell) if (now - v.at > S.REBUILD_MS && (v.f[0] === 0 ? v.pump : v.f[0] === 2 && S.SERVICE.some(s => v.f[1] >= s.i0 && v.f[1] < s.i1))) { this.room.fell.delete(k); l.push(v.f.slice(0, 2)); } if (l.length) this.room.all({ t: 'rose', l }); }
  svc(p, m) {
    const now = Date.now(), c = this.mine(p); if (!this.real || !p.st || !c) return; const at = S.SERVICE[m.s], ok = r => at && at.k === m.k && flat(at, p.st) < r && speed(p) < 1.6;
    if (m.k === 'gas') { if (!ok(17)) return p.send({ t: 'gas', v: c.fuel }); const sp = S.spec(p.car.id), dt = Math.min(1.2, (now - (p.fillAt || now)) / 1000); p.fillAt = now; if (dt < 1.15) c.fuel = Math.min(sp.tank, c.fuel + S.fillRate(sp) * 1.12 * dt); if (Number.isFinite(m.v)) c.fuel = Math.max(0, Math.min(c.fuel, m.v)); p.dryAt = 0; return p.send({ t: 'gas', v: +c.fuel.toFixed(2) }); }
    if (m.k === 'can') { const s = S.near('gas', p.st.x, p.st.z, 24), l = this.lot(p); if (m.use) { if (!l.can) return p.send({ t: 'gas', v: c.fuel }); l.can = 0; c.fuel = Math.min(S.spec(p.car.id).tank, c.fuel + S.CAN); p.dryAt = 0; return p.send({ t: 'gas', v: +c.fuel.toFixed(2), can: 0 }); } if (s < 0) return; l.can = 1; return p.send({ t: 'gas', v: +c.fuel.toFixed(2), can: 1 }); }
    if (m.k === 'fix') { if (!ok(13) || this.broken(m.s)) return p.send({ t: 'nofix' }); p.fixing = { s: m.s, at: now, q: m.q ? 1 : 0 }; return p.send({ t: 'fixing', s: m.s }); }
    if (m.k === 'tow') { const l = this.lot(p); if (now - l.towAt < S.TOW_MS) return p.send({ t: 'notow', ms: S.TOW_MS - (now - l.towAt) }); l.towAt = now; return p.send({ t: 'towok' }); }
    if (m.k === 'fresh') { const l = this.lot(p); if (now - l.freshAt < S.FRESH_MS) return p.no('fresh'); l.freshAt = now; c.fuel = S.spec(p.car.id).tank; c.dmg = p.dmg = null; p.send({ t: 'fresh', fuel: c.fuel }); return this.room.all({ t: 'fix', id: p.id }, p); }
  }
  /** "my car is whole again". True where that can be so */
  fix(p, m) {
    if (!this.real) return true; if (p.plane) return !!p.st && speed(p) < 1.5 && STANDS.some(s => Math.hypot(s.x - p.st.x, s.z - p.st.z) < 12); const f = p.fixing, now = Date.now(), at = f && S.SERVICE[f.s], hurt = p.dmg ? Math.min(1, p.dmg.off.size / 500 + p.dmg.hits.length / 24) : 0; if (f && p.st && flat(at, p.st) < 14 && now - f.at >= S.fixTime(hurt, f.q) * 550 && now - f.at < 90000 && !!m.q === !!f.q) { p.fixing = null; const c = this.mine(p); if (!f.q && c) c.dmg = null; return !f.q; }
    p.refused = (p.refused || 0) + 1; p.send({ t: 'nofix' }); return false;
  }
  gas(p, m) { const c = this.mine(p); if (this.real && c && Number.isFinite(m.v) && m.v >= 0) c.fuel = Math.min(c.fuel, m.v); }

  // ---------- riding along ----------
  seats(p) { const n = p.car ? S.spec(p.car.id).seats : 1; if (!p.seats || p.seats.length !== n) { p.seats = Array(n).fill(0); p.seats[0] = p.id; } return p.seats; }
  free(p) { return !!(p.ws && p.car && !p.noRide && !p.riding && !p.race && this.seats(p).includes(0)); }
  tellFree(p) { const v = this.free(p) ? 1 : 0; if (v !== p.freeWas) { p.freeWas = v; this.room.all({ t: 'free', id: p.id, v }); } }
  tellSeats(p) { this.room.all({ t: 'seats', id: p.id, s: this.seats(p), g: p.gunner || 0, h: p.gunner2 || 0 }); this.tellFree(p); }
  ask(p, m) {
    const q = this.room.players.get(m.to), now = Date.now(), no = why => p.send({ t: 'rideno', id: m.to, why }); if (!q || q === p) return no('none'); if (p.riding || p.race || [...this.asks.values()].some(a => a.p === p)) return no('busy'); if (p.seats?.some((s, i) => i && s)) return no('busy'); if (now - (p.askedAt || 0) < 2000 || now - (p.asked?.[q.uid] || 0) < S.ASK_AGAIN_MS) return no('wait'); if (!this.free(q)) return no('none');
    p.askedAt = now; (p.asked ||= {})[q.uid] = now; const n = this.an = (this.an || 0) + 1; this.asks.set(n, { n, p, q, at: now }); q.send({ t: 'rideask', n, id: p.id, name: p.name, ms: S.ASK_MS }); p.send({ t: 'ridewait', id: q.id, ms: S.ASK_MS });
  }
  answer(q, m) {
    const a = this.asks.get(m.n); if (!a || a.q !== q || a.seat) return; if (!m.ok) { this.asks.delete(a.n); return a.p.send({ t: 'rideno', id: q.id, why: 'no' }); } const s = this.seats(q), i = s.indexOf(0); if (!this.free(q) || i < 0 || !a.p.ws || a.p.riding) { this.asks.delete(a.n); q.send({ t: 'ridefull', name: a.p.name }); return a.p.send({ t: 'rideno', id: q.id, why: 'none' }); }
    s[i] = a.p.id; a.seat = i; a.ok = Date.now(); this.tellFree(q); a.p.send({ t: 'rideyes', id: q.id }); q.send({ t: 'rideset', name: a.p.name }); this.step(Date.now());
  }
  /** the seat was kept when the driver said yes. The passenger gets in as soon as the car is slow enough */
  board(a) { this.asks.delete(a.n); const { p, q } = a; p.riding = q.id; p.seat = a.seat; this.leave(p); this.tellSeats(q); p.send({ t: 'ride', id: q.id, seat: a.seat, car: q.car, dmg: q.dmg && { hits: q.dmg.hits, off: [...q.dmg.off] }, dirt: q.dirt }); this.room.all({ t: 'rider', id: p.id, on: q.id }); }
  /** out of the car, whatever the reason. The seat is free at once */
  off(p, why) { const q = this.room.players.get(p.riding); p.riding = 0; p.seat = 0; p.st = null; if (q) { const i = this.seats(q).indexOf(p.id); if (i > 0) q.seats[i] = 0; if (q.gunner === p.id) q.gunner = 0; if (q.gunner2 === p.id) q.gunner2 = 0; this.tellSeats(q); } if (p.ws) { p.send({ t: 'rideoff', why }); } this.room.all({ t: 'rider', id: p.id, on: 0 }); this.tellFree(p); }
  /** the driver has left: the first passenger who may drive this vehicle takes the wheel, where it is and as it is */
  wheel(q) { if (!q.st || !q.car || q.plane || q.tank) return; const p = (q.seats || []).slice(1).map(id => id && this.room.players.get(id)).find(p => p && p.ws && p.riding === q.id && (p.admin || !R.adminOnly(q.car.id, q.car.cfg))); if (!p) return; q.seats[q.seats.indexOf(p.id)] = 0; const l = this.lot(p), was = this.mine(q); p.riding = 0; p.seat = 0; this.leave(p); p.car = { id: q.car.id, cfg: q.car.cfg }; p.ver++; p.dmg = q.dmg && { hits: [...q.dmg.hits], off: new Set(q.dmg.off) }; p.dirt = q.dirt; if (this.real) l.cars[p.car.id] = { fuel: was?.fuel ?? S.spec(p.car.id).tank, dmg: p.dmg, dirt: p.dirt }; p.seats = null; p.gunner = 0; p.gun = null; p.tank = p.plane = p.jet = false; p.arms = null; p.st = { ...q.st }; p.sat = Date.now(); p.seen.clear(); p.send({ t: 'wheel', car: p.car }); this.room.all({ t: 'rider', id: p.id, on: 0 }); this.tellSeats(p); this.room.reveal(p); }
  empty(q, why) { if (why === 'left') this.wheel(q); for (const [n, a] of this.asks) if (a.q === q || a.p === q) { this.asks.delete(n); if (a.q === q) a.p.send({ t: 'rideno', id: q.id, why: why === 'left' ? 'left' : 'none' }); } for (const id of (q.seats || []).slice(1)) { const p = id && this.room.players.get(id); if (p && p.riding === q.id) this.off(p, why); } q.seats = null; q.gunner = q.gunner2 = 0; }
  gone(p) { if (p.riding) this.off(p, 'you'); this.empty(p, 'left'); }
  hear(p, m) {
    const D = p.riding ? this.room.players.get(p.riding) : null;
    switch (m.t) {
      case 'svc': return D ? undefined : this.svc(p, m); case 'gas': return this.gas(p, m); case 'ride': return this.ask(p, m); case 'rideans': return this.answer(p, m);
      case 'getout': if (D) return this.off(p, 'you'); for (const [n, a] of this.asks) if (a.p === p) { this.asks.delete(n); if (a.seat) { this.seats(a.q)[a.seat] = 0; this.tellFree(a.q); } } return;
      case 'pumps': if (Array.isArray(m.l)) for (const i of m.l.slice(0, 20)) { const v = this.room.fell.get('0:' + i); if (v) v.pump = 1; } return;
      case 'say': { const Q = D || p, now = Date.now(); if (!Number.isInteger(m.k) || m.k < 0 || m.k > 7 || now - (p.saidAt || 0) < 600) return; p.saidAt = now; for (const id of this.seats(Q)) { const v = id && id !== p.id && this.room.players.get(id); if (v) v.send({ t: 'say', id: p.id, k: m.k }); } return; }
      case 'lean': if (!D) return; p.lean = m.on ? 1 : 0; D.send({ t: 'lean', id: p.id, on: p.lean }); return this.room.near(D, { t: 'lean', id: p.id, on: p.lean }, 300);
      case 'mark': { const now = Date.now(); if (!D || now - (p.markAt || 0) < 400) return; p.markAt = now; const ok = Number.isFinite(m.x) && Number.isFinite(m.z) && Math.abs(m.x) < 6000 && Math.abs(m.z) < 6000, t = { t: 'mark', id: p.id, ...(ok ? { x: m.x, z: m.z, n: String(m.n || '').replace(/[^\w ,.'&-]/g, '').slice(0, 40) } : {}) }; for (const id of this.seats(D)) { const v = id && id !== p.id && this.room.players.get(id); if (v) v.send(t); } return; }
      case 'putout': { const q = this.room.players.get(m.id); if (q && q.riding === p.id) this.off(q, 'out'); return; }
      case 'noride': p.noRide = !!m.on; if (p.noRide) for (const [n, a] of this.asks) if (a.q === p && !a.seat) { this.asks.delete(n); a.p.send({ t: 'rideno', id: p.id, why: 'none' }); } p.send({ t: 'noride', on: p.noRide ? 1 : 0 }); return this.tellFree(p);
      case 'seat': { if (!D || !Number.isInteger(m.i)) return; const s = this.seats(D); if (!(m.i > 0 && m.i < s.length) || s[m.i]) return p.send({ t: 'seatno' }); s[s.indexOf(p.id)] = 0; s[m.i] = p.id; p.seat = m.i; return this.tellSeats(D); }
      case 'gunner': { const two = m.b === 2, G = two ? p.gun2 : p.gun; if (!G) return; const q = this.room.players.get(m.id); if (m.id && (!q || q.riding !== p.id && !(two && q === p))) return; if (two && q === p && p.gunner2 && p.gunner2 !== p.id) return this.tellSeats(p); const id = m.id ? q.id : 0; if (two) { p.gunner2 = id; if (id && p.gunner === id) p.gunner = 0; } else { p.gunner = id; if (id && p.gunner2 === id) p.gunner2 = 0; } G.on = 0; return this.tellSeats(p); }
    }
  }
  step(now) {
    for (const [n, a] of this.asks) { if (!a.seat) { if (now - a.at > S.ASK_MS) { this.asks.delete(n); a.p.send({ t: 'rideno', id: a.q.id, why: 'late' }); a.q.send({ t: 'ridedrop', n }); } continue; } if (!a.p.ws || !a.q.ws || now - a.ok > 90000) { this.asks.delete(n); this.seats(a.q)[a.seat] = 0; this.tellFree(a.q); if (a.p.ws) a.p.send({ t: 'rideno', id: a.q.id, why: 'left' }); continue; } if (a.q.st && speed(a.q) < S.SLOW && a.q.st.y < 40) this.board(a); }
    for (const p of this.room.players.values()) { if (p.riding) { const q = this.room.players.get(p.riding); if (!q || !q.ws) this.off(p, 'left'); else if (!p.ws) this.off(p, 'you'); else if (q.st) { p.st = { ...q.st }; p.sat = now; } } if (p.race && p.seats?.some((s, i) => i && s)) this.empty(p, 'race'); this.tellFree(p); }
  }
}
void R;
