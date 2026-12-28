// The line to the game server: messages, the shared clock, and getting back in after the line drops.
import { PROTOCOL } from '../net/rules.js';
import { BUILD } from '../net/build.js';
import { account } from '../account.js';
export class Link {
  /** hear(m): a message; bin(D): where everybody is; state(s): idle, opening, open, lost, down */
  constructor(o) { Object.assign(this, o); this.ws = null; this.state_ = 'idle';  this.off = 0; this.rtt = 999; this.lag = 0; this.tries = 0; this.room = null; this.wait = new Map(); setInterval(() => this.beat(), 1500); addEventListener('online', () => { if (this.state_ === 'lost') this.open_(); }); }
  /** the name is whatever the server says it is */
  get name() { return account.name; } get token() { return account.token; }
  /** where the server is: the page came from it, unless the page says otherwise */
  static url() { const near = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname), o = globalThis.WW_SERVER || (near && new URLSearchParams(location.search).get('server')); if (!o && Link.solo()) return null; if (o) return o.replace(/^http/, 'ws').replace(/\/+$/, '') + '/play'; if (!/^https?:$/.test(location.protocol)) return null; return location.protocol.replace('http', 'ws') + '//' + location.host + '/play'; }
  /** the preview on claude.ai cannot reach any game server */
  static solo() { return /claude/.test(location.hostname + (window.top !== window ? document.referrer.split('/')[2] : '')); }
  set(s, why) { if (this.state_ === s) return; this.state_ = s; this.state?.(s, why); }
  /** ms of the server's clock, kept steady */
  now() { return Date.now() + this.off; }
  /** a server nobody has used for a while is asleep and needs up to a minute to start, so keep trying */
  open(slow) {
    this.want = true; if (this.busy) return this.busy; if (this.state_ === 'open') return this.ready; this.tries = 0; const t0 = performance.now();
    const go = async () => { for (;;) try { return await this.open_(); } catch (e) { const s = performance.now() - t0; if (!this.want || /noserver|version/.test(e.message) || !navigator.onLine || s > 80000) throw e; slow?.(s); await new Promise(r => setTimeout(r, 2000)); if (!this.want) throw e; } };
    this.busy = go().finally(() => { this.busy = null; }); this.busy.catch(() => {}); return this.busy;
  }
  open_() {
    const u = Link.url(); this.set(this.state_ === 'lost' ? 'lost' : 'opening'); clearTimeout(this.rt); this.ready = new Promise((ok, no) => {
      if (!u) return no(new Error('noserver')); let ws; try { ws = new WebSocket(u); } catch { return no(new Error('noserver')); } ws.binaryType = 'arraybuffer'; this.ws?.close?.(); this.ws = ws; let done = false; const t = setTimeout(() => { if (!done) ws.close(); }, 9000);
      ws.onopen = () => { this.heard = performance.now(); this.send({ t: 'hello', v: PROTOCOL, b: BUILD, token: this.token }); this.rtt = 999; for (const k of [0, 120, 300, 600, 1000]) setTimeout(() => this.ping(), k); };
      ws.onmessage = e => { this.heard = performance.now(); if (typeof e.data !== 'string') return this.bin?.(new DataView(e.data)); let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t === 'no' && m.why === 'version') { done = true; clearTimeout(t); const id = this.room; this.want = false; this.room = null; this.stale?.(id, m.text); return no(new Error('version')); }
        if (m.t === 'hello') { done = true; clearTimeout(t); account.token = m.token; account.set(m.name ? { name: m.name, role: m.role } : null); this.off = m.now - Date.now(); this.tries = 0; const back = this.state_ === 'lost' && this.room; this.set('open'); this.hear?.(m); if (back) this.send({ t: 'join', id: this.room, again: 1 }); return ok(m); }
        if (m.t === 'pong') { const r = Date.now() - m.a; if (r < this.rtt * 1.15 + 2 || r < 60) { const o = m.now + r / 2 - Date.now(); this.off = this.rtt > 900 ? o : this.off + (o - this.off) * .25; this.rtt = Math.min(this.rtt, r); } this.rtt += .5; this.lag = this.lag ? this.lag * .7 + r * .3 : r; return; } this.hear?.(m); };
      ws.onerror = () => {}; ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; clearTimeout(t); if (!done) no(new Error('closed')); if (!this.want) return this.set('idle'); if (this.room) { this.set('lost'); this.rt = setTimeout(() => this.open_().catch(() => {}), Math.min(8000, 400 * 1.7 ** this.tries++)); if (this.tries > 14) { this.want = false; this.set('down'); } } else this.set('idle'); };
    }); this.ready.catch(() => {}); return this.ready;
  }
  close() { this.want = false; this.room = null; clearTimeout(this.rt); this.ws?.close(); this.ws = null; this.set('idle'); }
  ping() { this.send({ t: 'ping', a: Date.now() }); }
  beat() { if (this.ws?.readyState !== 1) return; this.ping(); if (performance.now() - this.heard > 12000 && this.state_ === 'open') { const w = this.ws; this.ws = null; w.onclose = null; w.close(); this.ws = w; this.state_ = 'open'; this.set('lost'); this.open_().catch(() => {}); } }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  raw(b) { if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(b); }
}
