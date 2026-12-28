// Riding along in somebody else's car. The driver is asked, the server gives out the seats, and the passenger sees the ride from inside: his own game
// puts the driver's vehicle, exactly as it is, in the place of his own and lets it follow where the driver goes.
import * as THREE from 'three';
import { Pilot } from './pilot.js';
import { spec, RIDE_WHY, ASK_MS } from './net/service.js';
import { ORIGIN_Y } from './car.js';
import { state as stateOf } from './net/harm.js';
export const SAY = ['Turn left', 'Turn right', 'Stop here', 'Look out!', 'Go faster', 'Slow down', 'Nice!', 'Thanks'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const WEAR = ['blue', 'white', 'black', 'orange'];
/** where somebody sits: next to the driver, or behind */
export const seatAt = (seat, i) => i === 0 ? seat : i === 1 ? [seat[0], seat[1], -seat[2]] : [seat[0] - .84, seat[1] + .05, i === 2 ? seat[2] : -seat[2]];
class Sitter {
  constructor(parent, seat, i, low) { this.p = new Pilot(parent, WEAR[i % 4]); this.p.g.position.set(...seat); this.low = low; this.hold = { L: [.10, .30, -.17], R: [.10, .30, .17] }; }
  frame(dt, a, v, wheel, body) { this.p.state = body ? stateOf(body) || 'ok' : 'ok'; this.p.rider.soil?.(0, body && body.hp < .9 ? clamp((1 - body.hp) * 1.1, .12, 1) : 0); this.p.update(Math.min(dt, .05), { ax: clamp(a.x, -3, 3), az: clamp(a.z, -3, 3), wheel: wheel || 0, gas: 0, brake: 0, gear: 1, shifting: false, speed: v, jolt: clamp(((a.y || 0) - (this.ay || 0)) * .12, -.06, .06), ...(wheel === undefined ? { grip: this.hold } : {}) }); }
  leave() { this.p.g.parent?.remove(this.p.g); }
}
export class Rides {
  /** o: online tell ghost(id) enter(m) leave(why) car() seat() inner() veh acc() low guns() named sound */
  constructor(o) { Object.assign(this, o); this.asks = new Map(); this.mine = new Map(); this.wait = null; this.seats = []; this.gunner = 0; this.no = false; this.on = 0; this.seen = new Map(); $('rideY').onclick = e => { this.answer(1); e.currentTarget.blur(); }; $('rideN').onclick = e => { this.answer(0); e.currentTarget.blur(); }; addEventListener('keydown', e => { if (e.key !== '4' && e.key !== '5' || !this.asks.size || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); this.answer(e.key === '4' ? 1 : 0); }, true); $('rideOut').onclick = e => { this.out(); e.currentTarget.blur(); }; $('rideSeat').onclick = e => { this.shift(); e.currentTarget.blur(); }; $('rideLean').onclick = e => { this.lean(); e.currentTarget.blur(); }; $('sayBtn').onclick = e => { this.talk(); e.currentTarget.blur(); }; $('sayL').innerHTML = SAY.map((t, i) => `<button type="button" data-i="${i}">${esc(t)} <kbd>${i + 1}</kbd></button>`).join(''); $('sayL').onclick = e => { const b = e.target.closest('button'); if (b) this.say(+b.dataset.i); }; addEventListener('keydown', e => { if ($('sayL').hidden || !/^[1-8]$/.test(e.key) || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); this.say(+e.key - 1); }, true); this.leans = new Map(); $('rideGun').onclick = e => { this.guns().use(); e.currentTarget.blur(); }; }
  send(m) { this.online().link.send(m); }
  name(id) { const O = this.online(); return id === O.me_ ? 'you' : O.people.get(id)?.name || 'Somebody'; }
  // ---------- what the server says ----------
  hear(m) {
    const O = this.online(); switch (m.t) {
      case 'free': { const p = O.people.get(m.id); if (p) p.free = m.v; return O.redraw(); }
      case 'seats': { if (m.id === O.me_) { this.seats = m.s; { const bk = !!m.h && m.h === O.me_; if (this.back && !bk && this.guns().on) this.guns().leave(true); this.back = bk; } if (this.gunner !== m.g) { this.gunner = m.g; if (m.g && !this.back) this.guns().leave(true); this.tell(m.g ? `${this.name(m.g)} has the guns now` : 'You have the guns', 3); } if ((this.gunner2 || 0) !== (m.h || 0)) { this.gunner2 = m.h || 0; if (m.h && m.h !== O.me_) this.tell(`${this.name(m.h)} has the back gun now`, 3); } } else { const p = O.people.get(m.id); if (p) { p.seats = m.s; p.g = m.g; p.h = m.h; } if (m.id === this.on) { const was = this.gun, wb = this.gunB; this.gunB = m.h === O.me_; this.gun = m.g === O.me_ || this.gunB; if (was && this.gun && wb !== this.gunB) this.guns().leave(true); const i = m.s.indexOf(O.me_); if (i > 0) this.seat = i; if (this.gun && !was) this.tell(`The driver gave you the ${this.gunB ? 'back gun' : 'guns'}. Press O to aim`, 4); if (!this.gun && was) this.guns().leave(true); this.moved?.(this.seat); } } this.bar(); return O.redraw(); }
      case 'rider': { const p = O.people.get(m.id); if (p) p.on = m.on; const e = O.others.map.get(m.id); if (e) { e.riding = m.on; if (m.on) e.st = null; } return O.redraw(); }
      case 'rideask': this.asks.set(m.n, { ...m, end: performance.now() + m.ms }); this.sound?.(); this.toast(); return O.redraw();
      case 'ridedrop': this.asks.delete(m.n); return this.toast();
      case 'ridewait': this.wait = { id: m.id, end: performance.now() + m.ms }; return O.redraw();
      case 'rideno': if (this.wait?.id === m.id) this.wait = null; this.cool ||= new Map(); this.cool.set(m.id, performance.now() + 15000); O.note(RIDE_WHY[m.why] || RIDE_WHY.none); this.tell(`${this.name(m.id)}: ${RIDE_WHY[m.why] || RIDE_WHY.none}`, 3); return O.redraw();
      case 'rideyes': this.wait = { id: m.id, yes: 1, end: performance.now() + 90000 }; this.tell(`${this.name(m.id)} said yes. You get in as soon as the car is slow enough`, 5); return O.redraw();
      case 'rideset': return this.tell(`Slow down so ${m.name} can get in`, 4); case 'ridefull': return this.tell('There is no free seat left', 3);
      case 'ride': this.wait = null; this.on = m.id; this.seat = m.seat; this.gun = this.gunB = false; O.close(); this.tell(`You are riding with ${this.name(m.id)}`, 3); this.enter(m); return this.bar();
      case 'rideoff': { const was = this.on; this.on = 0; this.gun = this.gunB = false; if (was) { this.guns().leave(true); this.leave(m.why); this.tell(RIDE_WHY[m.why] || 'You got out', 3); } this.bar(); return O.redraw(); }
      case 'say': if (SAY[m.k]) { this.tell(`${this.name(m.id)}: ${SAY[m.k]}`, 3); this.sound?.(m.k === 3 ? 1 : 0); } return; case 'lean': if (m.on) this.leans.set(m.id, 1); else this.leans.delete(m.id); return; case 'mark': return this.marked?.(m.x === undefined ? null : m, this.name(m.id)); case 'wheel': this.on = 0; this.gun = this.gunB = false; this.leaning = 0; this.guns().leave(true); this.wheelMine?.(m); this.tell('The driver left. You have the wheel now', 5); this.bar(); return O.redraw();
      case 'noride': this.no = !!m.on; return O.redraw(); case 'seatno': return this.tell('That seat is taken', 2);
    }
  }
  /** is anybody else in this car? */
  get company() { return !!this.on || this.seats.some((s, i) => i && s); }
  talk(v = $('sayL').hidden) { if (!this.company) v = false; $('sayL').hidden = !v; }
  say(k) { this.talk(false); const t = performance.now(); if (t - (this.saidT || 0) < 700) return; this.saidT = t; this.send({ t: 'say', k }); this.tell(`You: ${SAY[k]}`, 1.6); }
  lean() { if (!this.on) return; this.leaning = this.leaning ? 0 : 1; this.send({ t: 'lean', on: this.leaning }); this.bar(); }
  ask(id) { this.send({ t: 'ride', to: id }); }
  answer(ok, id) { const L = [...this.asks.values()], a = id ? L.find(q => q.id === id) : L[0]; if (!a) return; this.asks.delete(a.n); this.send({ t: 'rideans', n: a.n, ok }); this.toast(); this.online().redraw(); }
  out() { if (this.on) this.send({ t: 'getout' }); else if (this.wait) { this.send({ t: 'getout' }); this.wait = null; } }
  shift() { const p = this.online().people.get(this.on), s = p?.seats || []; for (let k = 1; k < s.length; k++) { const i = (this.seat - 1 + k) % (s.length - 1) + 1; if (!s[i]) return this.send({ t: 'seat', i }); } this.tell('No other seat is free', 2); }
  clear() { this.asks.clear(); this.wait = null; this.seats = []; this.back = false; this.gunner = this.gunner2 = 0; const was = this.on; this.on = 0; this.gun = this.gunB = false; if (was) { this.guns().leave(true); this.leave('left'); } this.toast(); this.bar(); for (const L of this.seen.values()) for (const s of L.values()) s.leave(); this.seen.clear(); }
  // ---------- on the screen ----------
  toast() { const a = [...this.asks.values()][0], E = $('rideAsk'); E.hidden = !a; if (a) $('rideT').textContent = `${a.name} wants to ride with you`; }
  bar() { const E = $('rideBar'); $('sayBar').hidden = !this.company; if (!this.company) $('sayL').hidden = true; if (!this.on) this.leaning = 0; $('rideLean').firstChild.textContent = this.leaning ? 'Sit back ' : 'Lean out '; E.hidden = !this.on; if (!this.on) return; const p = this.online().people.get(this.on); $('rideW').textContent = `Riding with ${p?.name || 'a friend'}`; $('rideSeat').hidden = (p?.seats?.length || 2) < 3; $('rideGun').hidden = !this.gun; }
  /** the driver climbs over to the other gun, as long as nobody is on it */
  swap() {
    const U = this.guns(), O = this.online(), me = O.on ? O.me_ : -1; if (this.on || !U.mineB || U.tk) return; const to = !this.back, by = to ? this.gunner2 : this.gunner; if (by && by !== me) return this.tell(`${this.name(by)} has the ${to ? 'back' : 'front'} gun`, 3);
    if (U.on) U.leave(true); this.back = to; this.gunner2 = to ? me : 0; if (O.on) this.send({ t: 'gunner', b: 2, id: to ? me : 0 }); U.fit(); U.use(); this.tell(to ? 'Back gun' : 'Front gun', 2);
  }
  /** the part of the player list that is about riding. p: a player, me: this is the reader's own line */
  cell(p, me) {
    const O = this.online(), now = performance.now(); if (me) return `<button type="button" data-f="noride" data-ride="block">${this.no ? 'Allow ride requests' : 'Block ride requests'}</button>`; if (p.id === this.on) return `<button type="button" data-f="r${p.id}" data-ride="out">Get out</button>`; if ([...this.asks.values()].some(a => a.id === p.id)) return `<button type="button" class="go" data-f="y${p.id}" data-ride="yes" data-id2="${p.id}">Accept ride</button><button type="button" data-f="n${p.id}" data-ride="no" data-id2="${p.id}">Decline</button>`; const i = this.seats.indexOf(p.id);
    if (i > 0) return `${this.guns().armedCar ? `<button type="button" data-f="g${p.id}" data-ride="gun" data-id2="${p.id}">${this.guns().mineB ? this.gunner === p.id ? 'Take back the front gun' : 'Give the front gun' : this.gunner === p.id ? 'Take back the guns' : 'Give the guns'}</button>` : ''}${this.guns().mineB ? `<button type="button" data-f="h${p.id}" data-ride="gun2" data-id2="${p.id}">${this.gunner2 === p.id ? 'Take back the back gun' : 'Give the back gun'}</button>` : ''}<button type="button" data-f="r${p.id}" data-ride="put" data-id2="${p.id}">Ask to get out</button>`;
    if (this.wait?.id === p.id) return `<button type="button" disabled>${this.wait.yes ? 'Getting in' : `Asking, ${Math.max(0, Math.ceil((this.wait.end - now) / 1000))}`}</button>`; const cool = (this.cool?.get(p.id) || 0) - now, ok = p.free && !this.on && !this.wait && cool <= 0 && !this.seats.some((s, k) => k && s); void O; return `<button type="button" data-f="r${p.id}" ${ok ? `class="go" data-ride="ask" data-id2="${p.id}"` : 'disabled'}>${!p.free ? 'Not available' : cool > 0 ? `Ask again in ${Math.ceil(cool / 1000)}` : 'Request to ride'}</button>`;
  }
  wire(M) { M.querySelectorAll('[data-ride]').forEach(b => { b.onclick = () => { const id = +b.dataset.id2; switch (b.dataset.ride) { case 'ask': return this.ask(id); case 'yes': return this.answer(1, id); case 'no': return this.answer(0, id); case 'out': return this.out(); case 'put': return this.send({ t: 'putout', id }); case 'gun': return this.send({ t: 'gunner', id: this.gunner === id ? 0 : id }); case 'gun2': return this.send({ t: 'gunner', b: 2, id: this.gunner2 === id ? 0 : id }); case 'block': return this.send({ t: 'noride', on: this.no ? 0 : 1 }); } }; }); }
  // ---------- who sits where ----------
  put(key, parent, seat, list, skip, dt, a, v, wheel, gun) { let L = this.seen.get(key); if (!L) this.seen.set(key, L = new Map()); if (L.parent !== parent) { for (const s of L.values()) s.leave(); L.clear(); L.parent = parent; } for (const [i, s] of L) if (!list[i] || i === skip) { s.leave(); L.delete(i); } list.forEach((id, i) => { if (!id || i === skip) return; let s = L.get(i); if (!s) L.set(i, s = new Sitter(parent, seatAt(seat, i), i, this.low)); s.frame(dt, a, v, i === 0 ? wheel : undefined, this.body(id)); const Q = gun?.find(g => g.id === id); if (Q) this.guns().man(s.p.g, Q.at, Q.y); else { const at = seatAt(seat, i), out = Math.sign(at[2]) || 1; s.ln = (s.ln || 0) + ((this.leans.has(id) || id === this.online().me_ && this.leaning ? 1 : 0) - (s.ln || 0)) * Math.min(1, dt * 6); s.p.g.rotation.set(out * s.ln * .42, 0, 0); s.p.g.position.set(at[0], at[1] + s.ln * .10, at[2] + out * s.ln * .26); } }); }
  /** how that person is: health and wounds, as the server passes them on */
  body(id) { const O = this.online(); return id === O.me_ ? this.own?.() : O.others.map.get(id)?.harm; }
  frame(dt) {
    const O = this.online(); if ((this.tt = (this.tt || 0) - dt) < 0) { this.tt = .5; const now = performance.now(); let d = 0; for (const [n, a] of this.asks) if (now > a.end) { this.asks.delete(n); d = 1; } if (d) this.toast(); if (this.wait && now > this.wait.end + 1500) this.wait = null; const a = [...this.asks.values()][0]; if (a) $('rideC').textContent = `${Math.max(0, Math.ceil((a.end - now) / 1000))} s`; if (!$('mp').hidden && (this.wait || this.cool?.size)) O.redraw(); }
    if (!O?.on) return; const seat = this.seat0(), A = this.acc(), sp = this.veh.speed || 0, U = this.guns(), A_ = U.tk ? null : U.slot ? U.mineB : U.mine, B_ = U.tk ? null : U.slot ? U.mine : U.mineB, crew = (a, b) => [a && A_ && { id: a, at: A_.at, y: A_.y }, b && B_ && { id: b, at: B_.at, y: B_.y }].filter(Boolean); if (seat) { if (this.on) { const p = O.people.get(this.on); this.put('me', this.inner(), seat, p?.seats || [this.on], this.seat, dt, A, sp, this.wheel?.() || 0, crew(p?.g, p?.h)); } else if (this.seats.some((s, i) => i && s) || this.seen.has('me')) this.put('me', this.inner(), seat, this.seats, 0, dt, A, sp, undefined, crew(this.gunner, this.gunner2)); }
    for (const e of O.others.map.values()) { const p = O.people.get(e.id), r = e.r, any = p?.seats?.some((s, i) => i && s); if (!any && !this.seen.has(e.id)) continue; if (!r || !r.b.seat || !r.g.visible || r.dist > (this.low ? 24 : 55) || e.id === this.on) { const L = this.seen.get(e.id); if (L) { for (const s of L.values()) s.leave(); this.seen.delete(e.id); } continue; } this.put(e.id, r.man?.g || r.g, r.b.seat, p.seats || [], 0, dt, r.man?.a || V(), r.v || 0, undefined, e.tk ? null : [[p.g, e.gunM], [p.h, e.gunN]].filter(q => q[0] && q[1]).map(([id, M]) => ({ id, at: [M.at[0], M.at[1] + ORIGIN_Y, M.at[2]], y: M.y }))); }
  }
}
void spec; void ASK_MS; void ORIGIN_Y; void esc;
