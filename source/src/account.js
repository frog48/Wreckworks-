// Who is playing. The username and what it may do come from the game server; this file asks, remembers the answer for this visit, and shows the screens.
// Nothing here can make anybody an administrator: the server looks the account up itself every time it matters.
import { NAME_MIN, NAME_MAX, badName, TEXT } from './net/names.js';
import { ADMIN_CARS, ADMIN_SLOTS } from './net/rules.js';
import { HOME } from './online/home.js';
const KEY = 'wreckworks.driver.1', $ = id => document.getElementById(id), read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const d0 = read();
export const account = {
  name: '', role: 'player', token: d0.token || '', old: d0.name || '', state: 'wait', url: null, on: [],
  get admin() { return this.role === 'admin'; },
  save() { try { localStorage.setItem(KEY, JSON.stringify({ name: this.name || this.old, token: this.token })); } catch {} },
  set(a) { const was = this.name + this.role; this.name = a?.name || ''; this.role = a?.role === 'admin' ? 'admin' : 'player'; if (this.name) this.old = this.name; this.save(); if (was !== this.name + this.role) for (const f of this.on) f(); },
  async ask(what, body = {}, ms = 7000) {
    if (!this.url) return { ok: 0, why: 'down', text: TEXT.down }; const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(this.url + '/api/me/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: this.token, ...body }), signal: c.signal }); if (!r.ok) throw 0; const j = await r.json(); this.state = 'ok'; return j; } catch { return { ok: 0, why: 'down', text: TEXT.down }; } finally { clearTimeout(t); }
  },
  /** at the start: does this browser already have a username? */
  async boot(url, ms = 5000) { this.url = url; if (!url) { this.state = 'none'; return false; } const r = await this.ask('me', {}, ms); if (!r.ok) { this.state = 'none'; return false; } this.token = r.token; this.set(r.acct); return true; },
  async claim(name) { const why = badName(name); if (why) return { ok: 0, why, text: TEXT[why] }; const r = await this.ask('claim', { name }); if (r.ok) this.set(r.acct); return r; },
  async admin_(key) { const r = await this.ask('admin', { key }); if (r.ok) this.set(r.acct); return r; },
  async restore(code) { const r = await this.ask('restore', { code }); if (r.ok) this.set(r.acct); return r; },
  async signout() { const r = await this.ask('signout'); if (r.ok) this.set(null); return r; },
  mayDrive(id) { return this.admin || !ADMIN_CARS.includes(id); }, maySlot(id, v) { return this.admin || !/^adm/i.test(String(v ?? '')) && (!ADMIN_SLOTS.includes(id) && id !== 'armorkit'); },

  /** the username screen. first: it stays until there is a name. then: what to do once there is one */
  open(o = {}) { this.o = o; this.page = 'name'; $('who').hidden = false; this.typing?.(true); this.draw(); }, close() { if ($('who').hidden) return; $('who').hidden = true; this.typing?.(false); document.activeElement?.blur?.(); },
  need(then) { if (this.name) return true; this.open({ then, join: 1 }); return false; },
  done() { const f = this.o?.then; this.close(); f?.(); },
  draw() {
    const E = $('who'), o = this.o, box = (t, p, body, foot) => { E.innerHTML = `<form class="rbox whoBox" novalidate><div class="ch"><h2 id="whoT">${t}</h2></div><div class="rbody2"><p>${p}</p>${body}<p id="whoMsg" role="status"></p></div><div class="rfoot">${foot}</div></form>`; }, say = (t, bad) => { const m = $('whoMsg'); m.textContent = t; m.className = bad ? 'bad' : 'ok'; }, busy = on => E.querySelectorAll('button').forEach(b => { b.disabled = on; });
    E.onkeydown = e => { if (e.key === 'Escape') { if (this.page !== 'name') { this.page = 'name'; this.draw(); } else if (!o.first) this.close(); e.preventDefault(); } e.stopPropagation(); };
    if (this.page === 'name') {
      box('Pick a username', o.join ? 'You need a username to play with other people. It is how they will know you, on every server.' : 'This is your name in Wreckworks, on every server. Nobody else can have it, and you can change it later in Settings.', `<label class="whoIn">Username<input id="whoI" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="whoMsg" value="${esc(this.old && !badName(this.old) ? this.old : '')}"></label><p class="mpHint">${NAME_MIN} to ${NAME_MAX} letters and numbers. You can also use _ and - in the middle.</p>`, `<button class="go" id="whoGo">Save username</button>${o.first ? '' : '<button type="button" id="whoNo">Not now</button>'}<button type="button" id="whoCode">I already have one</button>`);
      const I = $('whoI'); let t = 0, n = 0; const look = () => { clearTimeout(t); const v = I.value.trim(), k = ++n; if (!v) return say(''); const why = badName(v); if (why) return say(TEXT[why], why !== 'short'); say('Checking…'); t = setTimeout(async () => { const r = await this.ask('check', { name: v }); if (k === n) say(r.ok ? `${v} is available.` : r.text, !r.ok); }, 260); }; I.oninput = look; if (I.value) look();
      E.firstChild.onsubmit = async e => { e.preventDefault(); clearTimeout(t); n++; busy(true); const r = await this.claim(I.value.trim()); busy(false); if (r.ok) return this.done(); say(r.text, true); I.focus(); }; if ($('whoNo')) $('whoNo').onclick = () => this.close(); $('whoCode').onclick = () => { this.page = 'code'; this.draw(); };
    } else {
      box('Use a username you already have', 'On the device that has it, open Settings, then Username, and make a recovery code. Type that code here.', '<label class="whoIn">Recovery code<input id="whoI" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH-JKMN" aria-describedby="whoMsg"></label><p class="mpHint">An admin account uses its admin key here instead.</p>', '<button class="go" id="whoGo">Use this username</button><button type="button" id="whoBack">Back</button>');
      E.firstChild.onsubmit = async e => { e.preventDefault(); const v = $('whoI').value.trim(); if (!v) return; busy(true); const code = v.toUpperCase().replace(/[^A-Z0-9]/g, '').length === 12 && !/^(?:frog|keeli)-/i.test(v), r = await (code ? this.restore(v) : this.admin_(v)); busy(false); if (r.ok) { $('whoI').value = ''; return this.done(); } say(r.text, true); }; $('whoBack').onclick = () => { this.page = 'name'; this.draw(); };
    }
    $('whoI').focus({ preventScroll: true });
  },
  /** the Username section of Settings */
  row(el) {
    const e = el('<div class="srow uname"><div class="slab"><b>Username</b><output></output><span class="shint"></span></div><form class="acts" novalidate><input aria-label="New username" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="go">Save username</button></form><p role="status"></p><div class="acts more"></div></div>'), I = e.querySelector('input'), msg = e.querySelector('p'), more = e.querySelector('.more'), F = e.querySelector('form'), say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'bad' : 'ok'; }, btn = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; more.append(b); return b; }; I.maxLength = NAME_MAX; let shown = null;
    F.onsubmit = async ev => { ev.preventDefault(); const v = I.value.trim(); if (v === this.name) return say('That is your username already.'); F.lastChild.disabled = true; say('Checking…'); const r = await this.claim(v); F.lastChild.disabled = false; say(r.ok ? `Saved. You are ${this.name} on every server now.` : r.text, !r.ok); };
    const sync = () => {
      const k = this.state + this.name + this.role; if (k === shown) return; shown = k; e.querySelector('output').textContent = this.name || 'None yet'; more.replaceChildren(); const off = !this.url || this.state === 'none'; F.hidden = off || this.admin; if (document.activeElement !== I) I.value = this.name;
      e.querySelector('.shint').textContent = off ? (this.url ? 'The game server is not answering, so your username cannot be changed right now.' : `Usernames belong to the online game at ${HOME.replace('https://', '')}. This copy can only be played alone.`) : this.admin ? 'Administrator. This name is reserved for you and cannot be changed. The Regera Ghost is under All vehicles, and the armored package is in the mod shop of every truck.' : `${NAME_MIN} to ${NAME_MAX} letters and numbers. When you change it, somebody else may take the old one.`;
      if (off) return; if (this.admin) btn(`Sign out of ${this.name} on this device`, async () => { const r = await this.signout(); if (!r.ok) say(r.text, true); }); else { if (this.name) btn('Make a recovery code', async () => { const r = await this.ask('code'); say(r.ok ? `Your code is ${r.code}. Write it down and keep it to yourself: it brings ${this.name} to another device. Making a new code cancels this one.` : r.text, !r.ok); }); btn('Use a recovery code', () => { this.open({}); this.page = 'code'; this.draw(); }); }
    }; this.on.push(sync); return [e, sync];
  },
};
