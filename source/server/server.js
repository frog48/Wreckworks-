// Wreckworks game server: gives out the game page and runs the online servers.  PORT  DATA (folder for saved player servers)  PUBLIC (folder with the game)
import http from 'node:http'; import fs from 'node:fs'; import pathm from 'node:path'; import zlib from 'node:zlib'; import { randomInt, randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { BUILD } from '../src/net/build.js';
import * as R from '../src/net/rules.js'; import { Room, EMPTY_MS } from './room.js'; import { ADMINS } from '../src/net/names.js';
import { Accounts, ASK } from './accounts.js';
const PORT = +process.env.PORT || 8080, HERE = pathm.dirname(process.argv[1]), ONE = !fs.existsSync(pathm.join(HERE, 'public')), PUB = process.env.PUBLIC || (ONE ? HERE : pathm.join(HERE, 'public')), DATA = process.env.DATA || process.env.RAILWAY_VOLUME_MOUNT_PATH || pathm.join(HERE, 'data'), TEST = process.env.WW_TEST === '1', SAVE = pathm.join(DATA, 'servers.json'), MAX_ROOMS = 40, log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------- usernames ----------
const accounts = new Accounts(DATA, Object.fromEntries(ADMINS.map(A => [A.id, process.env[A.env]])), log);
/** somebody changed their name: everybody they are playing with sees it at once */
accounts.renamed = a => { for (const r of rooms.values()) { if (r.ownerId === a.id) { r.ownerName = a.name; r.dirty = 1; } for (const p of r.players.values()) if (p.uid === a.id) r.rename(p, a.name); } };
/** a browser that signed out of an account, or into another, cannot go on playing as the old one */
accounts.changed = (a, token) => { for (const r of rooms.values()) for (const p of [...r.players.values()]) if (p.uid === a.id && p.conn?.token === token) { p.send({ t: 'closed', why: 'account' }); r.remove(p, 'left'); } };

// ---------- the servers ----------
const rooms = new Map(), codes = () => new Set([...rooms.values()].map(r => r.code)), newCode = () => { for (;;) { let c = ''; for (let i = 0; i < R.CODE_LEN; i++) c += R.ALPHABET[randomInt(R.ALPHABET.length)]; if (!codes().has(c)) return c; } };
const makeAuto = k => { const r = new Room({ id: 'public-' + (k + 1), k, kind: 'auto', name: 'Public Server ' + (k + 1) }); rooms.set(r.id, r); return r; };
for (let k = 0; k < 3; k++) makeAuto(k);
const makeOwn = o => { const r = new Room({ ...o, newCode }); r.newCode = newCode; if (r.kind === 'private' && !r.code) r.code = newCode(); rooms.set(r.id, r); return r; };
/** player-made servers live through a restart */
function save() { try { fs.mkdirSync(DATA, { recursive: true }); const L = [...rooms.values()].filter(r => !r.auto).map(r => ({ id: r.id, kind: r.kind, name: r.name, cap: r.cap, code: r.code, ownerToken: r.ownerToken, ownerId: r.ownerId, ownerName: r.ownerName, set: { ...r.set, hour: r.world().hour }, banned: [...r.banned] })); fs.writeFileSync(SAVE + '.new', JSON.stringify(L)); fs.renameSync(SAVE + '.new', SAVE); } catch (e) { log('could not save', e.message); } }
try { for (const o of JSON.parse(fs.readFileSync(SAVE, 'utf8'))) makeOwn(o); } catch {}
const ORDER = { auto: 0, public: 1 }, list = () => [...rooms.values()].filter(r => r.kind !== 'private').sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || (a.auto ? a.k - b.k : b.players.size - a.players.size)).map(r => r.info());

let last = Date.now(), owed = 0; setInterval(() => {
  const now = Date.now(); owed = Math.min(5, owed + (now - last) / (1000 / R.RATE)); last = now; for (; owed >= 1; owed--) for (const r of [...rooms.values()]) try { r.tick(now); if (r.dirty) { r.dirty = 0; save(); } if (!r.auto && !r.players.size && now - r.emptyAt > EMPTY_MS) { rooms.delete(r.id); save(); log('closed', r.name); } } catch (e) { restore(r, e); }
}, 1000 / R.RATE / 2);
/** one server fell over: put up a new one under the same name and bring its players across. The others never notice */
function restore(r, e) {
  log('server', r.id, 'crashed:', e.message, '- restoring', String(e.stack).split('\n').slice(1, 4).join(' ').replace(/\s+/g, ' ').slice(0, 260)); let n; if (r.auto) n = makeAuto(r.k); else n = makeOwn({ id: r.id, kind: r.kind, name: r.name, cap: r.cap, code: r.code, ownerToken: r.ownerToken, ownerId: r.ownerId, ownerName: r.ownerName, set: r.set, banned: [...r.banned] }); n.restored = (r.restored || 0) + 1;
  for (const p of r.players.values()) { p.race = 0; p.room = n; n.players.set(p.id, p); } for (const p of n.players.values()) if (p.conn) { p.conn.room = n; n.attach(p, p.conn); }
}

// ---------- the page ----------
const files = new Map(), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' }; function file(name) { if (ONE && !process.env.PUBLIC && !/^(index\.html|game\.js|physics\.json|c5\.json|supra\.json|thumbs\.webp)$/.test(name)) return null; const f = pathm.join(PUB, name); if (!f.startsWith(PUB)) return null; let s; try { s = fs.statSync(f); } catch { return null; } if (!s.isFile()) return null; let q = files.get(f); if (!q || q.m !== s.mtimeMs) { const b = fs.readFileSync(f); q = { m: s.mtimeMs, b, z: zlib.gzipSync(b, { level: 6 }), tag: `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"` }; files.set(f, q); } return q; }
const web = http.createServer((q, a) => {
  const u = new URL(q.url, 'http://x'), J = (o, c = 200) => { a.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' }); a.end(JSON.stringify(o)); };
  if (u.pathname === '/health') return J({ ok: 1, admins: accounts.state, servers: rooms.size, players: [...rooms.values()].reduce((n, r) => n + r.players.size, 0), up: Math.round(process.uptime()), mb: Math.round(process.memoryUsage().rss / 1e6) }); if (u.pathname === '/api/servers') return J(list());
  if (u.pathname.startsWith('/api/me/')) { // usernames. Only the game's own page may ask
    const what = u.pathname.slice(8), o = q.headers.origin; if (q.method !== 'POST' || !ASK.includes(what) || !/^application\/json/.test(q.headers['content-type'] || '') || o && o.replace(/^https?:\/\//, '') !== q.headers.host) { a.writeHead(403); return a.end(); }
    let s = '', big = false; q.on('data', d => { if ((s += d).length > 2000) { big = true; q.destroy(); } }); q.on('end', () => { if (big) return; let m; try { m = JSON.parse(s); } catch {} if (!m || typeof m !== 'object') m = {}; let r; try { r = accounts[what](m, ipOf(q)); } catch (e) { log('account', what, e.message); r = { ok: 0, why: 'bad', text: 'That did not work. Try again.' }; } a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); a.end(JSON.stringify(r)); }); return;
  }
  if (TEST && u.pathname === '/test/bomb') { const r = rooms.get(u.searchParams.get('id')), g = k => +u.searchParams.get(k); if (r) { r.ruin.hit(g('x'), g('y'), g('z'), 'bomb', g('e'), [0, 0, -1]); r.tellRuin(); } return J({ ok: !!r }); } if (TEST && u.pathname === '/test/crash') { const r = rooms.get(u.searchParams.get('id')); if (r) r.poison = 1; return J({ ok: !!r }); } if (TEST && u.pathname === '/test/exit') { J({ ok: 1 }); return setTimeout(() => process.exit(7), 50); } if (TEST && u.pathname === '/test/room') { const r = rooms.get(u.searchParams.get('id')); if (r && u.searchParams.get('mend')) r.mendMs = +u.searchParams.get('mend'); return J(r && { ...r.info(), ids: Object.fromEntries([...r.players.values()].map(p => [p.name, p.id])), restored: r.restored || 0, boats: r.harbor.state(), races: [...r.races.values()].map(x => ({ ...x.card(), run: [...x.runners.values()], host: x.host })) }); }
  let p; try { p = decodeURIComponent(u.pathname); } catch { p = '/'; } const f = file(p === '/' ? 'index.html' : p.slice(1)); if (!f) { a.writeHead(404, { 'content-type': 'text/plain' }); return a.end('Not found'); } if (q.headers['if-none-match'] === f.tag) { a.writeHead(304); return a.end(); } const z = /gzip/.test(q.headers['accept-encoding'] || ''); a.writeHead(200, { 'content-type': TYPE[pathm.extname(p === '/' ? '.html' : p)] || (p === '/' ? TYPE['.html'] : 'application/octet-stream'), 'cache-control': 'no-cache', etag: f.tag, 'x-content-type-options': 'nosniff', ...(z ? { 'content-encoding': 'gzip' } : {}) }); a.end(q.method === 'HEAD' ? undefined : z ? f.z : f.b);
});

// ---------- lines to the players ----------
const wss = new WebSocketServer({ server: web, path: '/play', maxPayload: 24000, perMessageDeflate: false }), tries = new Map(), perIp = new Map(); setInterval(() => tries.clear(), 60000);
const ipOf = q => (process.env.RAILWAY_ENVIRONMENT_ID && q.headers['x-real-ip']) || String(q.headers['x-forwarded-for'] || '').split(',')[0].trim() || q.socket.remoteAddress;
wss.on('connection', (ws, req) => {
  const ip = ipOf(req), c = { ws, ip, token: null, uid: null, admin: false, name: '', player: null, room: null, bin: 60, js: 80, t: Date.now(), over: 0, send: m => ws.readyState === 1 && ws.send(JSON.stringify(m)), no: why => c.send({ t: 'no', why, text: R.WHY[why] }) }; perIp.set(ip, (perIp.get(ip) || 0) + 1); if (!TEST && perIp.get(ip) > 40) return ws.close(1013, 'too many'); ws.on('error', () => {});
  ws.on('message', (d, bin) => {
    const now = Date.now(), dt = (now - c.t) / 1000; c.t = now; if (c.player) c.player.heard = now; c.bin = Math.min(60, c.bin + dt * 45); c.js = Math.min(80, c.js + dt * 25); if (bin ? --c.bin < 0 : --c.js < 0) { if (++c.over > 600) ws.close(1008, 'too fast'); return; }
    if (bin) { if (c.player) try { c.room.binary(c.player, d); } catch (e) { log('binary', e.message); } return; } let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    try { talk(c, m); } catch (e) { log('message', m.t, e.message); }
  });
  ws.on('pong', () => { if (c.player) c.player.heard = Date.now(); }); const beat = setInterval(() => { if (ws.readyState === 1) ws.ping(); }, 5000);      // the browser answers these by itself, also while the game is in the background
  ws.on('close', () => { clearInterval(beat); perIp.set(ip, perIp.get(ip) - 1); if (perIp.get(ip) < 1) perIp.delete(ip); if (c.player && c.player.ws === ws) c.room.drop(c.player); });
});
/** the account behind this line, looked up afresh. Name and rights come from here and nowhere else */
function who(c) { const a = accounts.of(c.token); c.uid = a ? a.id : null; c.name = a ? a.name : ''; c.admin = a?.role === 'admin'; return a; }
const ws_ = c => { try { c.ws.close(); } catch { /* gone already */ } };
function talk(c, m) {
  if (m.t === 'ping') return c.send({ t: 'pong', a: m.a, now: Date.now() }); if (m.t === 'hello') { if (m.v !== R.PROTOCOL || m.b !== BUILD) { c.no('version'); log('old page', m.v, m.b || ''); return setTimeout(() => ws_(c), 300); } c.token = typeof m.token === 'string' && /^[\w-]{16,64}$/.test(m.token) ? m.token : randomUUID(); who(c); for (const r of rooms.values()) if (c.uid && !r.ownerId && r.ownerToken === c.token) { r.ownerId = c.uid; r.ownerName = c.name; r.dirty = 1; } return c.send({ t: 'hello', now: Date.now(), token: c.token, name: c.name, role: c.admin ? 'admin' : 'player', list: list() }); } if (!c.token) return;
  if (m.t === 'list') return c.send({ t: 'list', list: list() });
  if ((m.t === 'create' || m.t === 'join') && !who(c)) return c.no('name');      // no username, no multiplayer. What the browser says its name is does not matter
  if (m.t === 'create') { if (c.room) return c.no('bad'); if ([...rooms.values()].some(r => r.ownerId === c.uid)) return c.no('many'); if (rooms.size >= MAX_ROOMS) return c.no('busy'); const cap = Number.isInteger(m.cap) ? Math.max(R.CAP_MIN, Math.min(R.CAP_MAX, m.cap)) : 12, set = { ...R.OWNER_START }; for (const k in R.OWNER) if (m.set && R.OWNER[k](m.set[k])) set[k] = m.set[k]; if (!R.allowedWeather(set.season, set.weather)) set.weather = 'Clear'; const r = makeOwn({ id: 'p-' + randomUUID().slice(0, 8), kind: m.kind === 'private' ? 'private' : 'public', name: R.cleanName(m.name, 28, c.name + "'s server"), cap, ownerId: c.uid, ownerName: c.name, set }); save(); log('created', r.kind, r.name, r.cap); return r.add(c); }
  if (m.t === 'join') { if (c.room) return c.no('bad'); let r; if (m.code !== undefined) { if (tries.get(c.ip) >= 12) return c.no('slow'); const code = R.cleanCode(m.code); r = [...rooms.values()].find(q => q.kind === 'private' && q.code === code); if (!r) { tries.set(c.ip, (tries.get(c.ip) || 0) + 1); return c.no('code'); } } else { r = rooms.get(m.id); if (!r || r.kind === 'private' && !(m.again && [...r.players.values()].some(p => p.uid === c.uid)) && r.ownerId !== c.uid) return c.no('gone'); } return r.add(c); }
  if (m.t === 'close' && c.room && c.player.owner) { const r = c.room; for (const p of [...r.players.values()]) { p.send({ t: 'closed' }); r.remove(p, 'closed'); } rooms.delete(r.id); return save(); }
  if (m.t === 'leave') { if (c.player) { const p = c.player, r = c.room; r.remove(p, 'left'); c.send({ t: 'left', list: list() }); } return; } if (m.t === 'mine') return c.send({ t: 'mine', list: [...rooms.values()].filter(r => c.uid && r.ownerId === c.uid).map(r => ({ ...r.info(), code: r.code || null })) });
  if (c.player) c.room.hear(c.player, m);
}
process.on('uncaughtException', e => { log('uncaught', e.stack); }); process.on('unhandledRejection', e => log('unhandled', e)); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { save(); process.exit(0); });
web.listen(PORT, () => log('Wreckworks is open on port', PORT, '- servers:', [...rooms.keys()].join(' ')));
