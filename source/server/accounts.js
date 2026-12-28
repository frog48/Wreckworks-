// Who is who. One list of usernames for the whole game, kept on the server's disk. A browser only holds a long random token; the server keeps that
// token's fingerprint, so neither the file nor anything sent to other players can be used to sign in as somebody else.
import fs from 'node:fs'; import path from 'node:path'; import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { ADMINS, badName, nameKey, TEXT } from '../src/net/names.js';
const sha = s => createHash('sha256').update(String(s)).digest('hex'), TOKEN = /^[\w-]{16,64}$/, CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const no = (why, x) => ({ ok: 0, why, text: TEXT[why] || TEXT.bad, ...x });
export class Accounts {
  /** keys: { frog, keeli }, from the server's own settings. They are never written to the file or to the log */
  constructor(dir, keys, log = () => {}) { this.file = path.join(dir, 'accounts.json'); this.dir = dir; this.log = log; this.keys = new Map(); this.state = {}; for (const A of ADMINS) { const k = typeof keys?.[A.id] === 'string' ? keys[A.id].trim() : '', ok = k.length >= (A.id === 'frog' ? 12 : 20) && !/[{}$]/.test(k) && ![...this.keys.values()].includes(sha(k)); if (ok) this.keys.set(A.id, sha(k)); this.state[A.id] = ok ? 'ready' : k ? 'unusable' : 'nokey'; } this.by = new Map(); this.names = new Map(); this.tokens = new Map(); this.tries = new Map(); this.load(); setInterval(() => { const n = Date.now(); for (const [k, L] of this.tries) if (!L.some(t => n - t < 9e5)) this.tries.delete(k); }, 6e5).unref?.(); }
  load() {
    let L = []; try { L = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { this.log('accounts file unreadable, keeping a copy', e.message); try { fs.copyFileSync(this.file, this.file + '.bad-' + Date.now()); } catch {} } }
    for (const a of Array.isArray(L) ? L : []) if (a?.id && typeof a.name === 'string') this.keep({ id: a.id, name: a.name, role: ADMINS.some(A => A.id === a.id) ? 'admin' : 'player', tokens: Array.isArray(a.tokens) ? a.tokens : [], code: a.code || null, made: a.made || 0, changed: a.changed || 0 });
    // the admins exist from the first start, so nobody can ever get there first. If a player already has the name, it stays theirs and the log says so
    let save = 0; for (const A of ADMINS) {
      if (!this.by.has(A.id)) { const has = this.names.get(nameKey(A.name)); if (has) { this.state[A.id] = 'taken'; this.keys.delete(A.id); this.log(`a player already has the reserved name ${A.name}`); continue; } this.keep({ id: A.id, name: A.name, role: 'admin', tokens: [], code: null, made: Date.now(), changed: 0 }); save = 1; }
      // a new key signs every device out of that account
      const f = this.by.get(A.id), was = (Array.isArray(L) ? L : []).find(a => a?.id === A.id)?.kf || null, h = this.keys.get(A.id); f.kf = h ? sha('kf' + h) : null; if (was !== f.kf && f.tokens.length) { for (const t of f.tokens) this.tokens.delete(t); f.tokens = []; } if (was !== f.kf) save = 1;
    }
    if (save) this.save();
  }
  keep(a) { this.by.set(a.id, a); this.names.set(nameKey(a.name), a.id); for (const t of a.tokens) this.tokens.set(t, a.id); }
  save() { try { fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(this.file + '.new', JSON.stringify([...this.by.values()])); fs.renameSync(this.file + '.new', this.file); return true; } catch (e) { this.log('could not save accounts', e.message); return false; } }
  /** at most n tries of one kind from one address in so many ms */
  slow(kind, ip, n, ms) { const k = kind + ip, now = Date.now(), L = (this.tries.get(k) || []).filter(t => now - t < ms); if (L.length >= n) { this.tries.set(k, L); return true; } L.push(now); this.tries.set(k, L); return false; }
  of(token) { return typeof token === 'string' && TOKEN.test(token) ? this.by.get(this.tokens.get(sha(token))) || null : null; }
  view(a) { return a ? { name: a.name, role: a.role } : null; }
  free(name, me) { const id = this.names.get(nameKey(name)); return !id || id === me?.id; }
  // ---- what a browser may ask ----
  me(q) { const token = typeof q.token === 'string' && TOKEN.test(q.token) ? q.token : randomUUID(); return { ok: 1, token, acct: this.view(this.of(token)) }; }
  check(q, ip) { if (this.slow('check', ip, 90, 6e4)) return no('slow'); const why = badName(q.name); if (why) return no(why); return this.free(q.name, this.of(q.token)) ? { ok: 1 } : no('taken'); }
  /** make a username, or change the one this browser has */
  claim(q, ip) {
    if (typeof q.token !== 'string' || !TOKEN.test(q.token)) return no('bad'); if (this.slow('claim', ip, 40, 6e4)) return no('slow'); const a = this.of(q.token), name = q.name, why = badName(name); if (a?.role === 'admin') return no('fixed'); if (why) return no(why); if (!this.free(name, a)) return no('taken');
    if (a) { if (a.name === name) return { ok: 1, acct: this.view(a) }; if (this.slow('rename', a.id, 12, 36e5)) return no('slow'); this.names.delete(nameKey(a.name)); a.name = name; a.changed = Date.now(); this.names.set(nameKey(name), a.id); this.save(); this.renamed?.(a); return { ok: 1, acct: this.view(a) }; }
    if (this.slow('new', ip, 30, 36e5)) return no('slow'); const b = { id: randomUUID(), name, role: 'player', tokens: [sha(q.token)], code: null, made: Date.now(), changed: 0 }; this.keep(b); this.save(); return { ok: 1, acct: this.view(b) };
  }
  /** an admin signs in with the key that only the server's owner can read. Which key it is decides which account opens; every key is compared, so the time taken tells nothing */
  admin(q, ip) {
    if (typeof q.token !== 'string' || !TOKEN.test(q.token)) return no('bad'); if (!this.keys.size) return no('nokey'); if (this.slow('admin', ip, 5, 9e5) || this.slow('admin', '*', 60, 9e5)) return no('slow');
    const got = Buffer.from(sha(String(q.key ?? '').trim().slice(0, 200)), 'hex'); let id = null; for (const [k, h] of this.keys) if (timingSafeEqual(got, Buffer.from(h, 'hex'))) id = k; if (!id) { this.log('admin key refused'); return no('key'); }
    const f = this.by.get(id); this.move(q.token, f); this.log(f.name + ' signed in'); return { ok: 1, acct: this.view(f) };
  }
  /** this browser now belongs to that account. A username nobody can reach any more is given back */
  move(token, a) { const t = sha(token), was = this.by.get(this.tokens.get(t)); if (was === a) return; if (was) { was.tokens = was.tokens.filter(x => x !== t); if (!was.tokens.length && !was.code && was.role !== 'admin') { this.by.delete(was.id); this.names.delete(nameKey(was.name)); } this.changed?.(was, token); } a.tokens.push(t); if (a.tokens.length > 8) this.tokens.delete(a.tokens.shift()); this.tokens.set(t, a.id); this.save(); }
  signout(q) { const a = this.of(q.token); if (!a) return { ok: 1, acct: null }; const t = sha(q.token); if (a.role !== 'admin' && !a.code) return no('bad'); a.tokens = a.tokens.filter(x => x !== t); this.tokens.delete(t); this.save(); this.changed?.(a, q.token); return { ok: 1, acct: null }; }
  /** a code to bring the username to another phone or computer. Asking again replaces the old one */
  code(q, ip) { const a = this.of(q.token); if (!a) return no('none'); if (a.role === 'admin') return no('fixed'); if (this.slow('code', ip, 10, 6e4)) return no('slow'); const b = randomBytes(12); let c = ''; for (let i = 0; i < 12; i++) c += CODE[b[i] % CODE.length]; a.code = sha(c); this.save(); return { ok: 1, code: c.replace(/(.{4})(?=.)/g, '$1-') }; }
  restore(q, ip) { if (typeof q.token !== 'string' || !TOKEN.test(q.token)) return no('bad'); if (this.slow('restore', ip, 8, 6e5)) return no('slow'); const c = String(q.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), h = sha(c), a = c.length === 12 && [...this.by.values()].find(x => x.code === h); if (!a) return no('code'); this.move(q.token, a); return { ok: 1, acct: this.view(a) }; }
}
export const ASK = ['me', 'check', 'claim', 'admin', 'signout', 'code', 'restore'];
