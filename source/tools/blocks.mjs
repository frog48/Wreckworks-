// every block of the city: which function fills it, where it is, and how many random numbers it uses (needed when a block is replaced without moving anything else)
import { Plan } from './lib.mjs'; const out = []; let cur = null;
for (const k of ['bDown', 'bOld', 'bComm', 'bRes', 'bInd', 'parkB', 'plaza']) { const f = Plan.prototype[k]; Plan.prototype[k] = function (b) { if (cur) return f.call(this, b); const r0 = this.r; let n = 0; this.r = () => (n++, r0()); cur = 1; const i = { cb: this.cb, ob: this.ob }; f.call(this, b); cur = null; this.r = r0; out.push([k, k === 'bComm' ? (this.cb % 8) : '', b.x0, b.x1, b.z0, b.z1].map(v => typeof v === 'number' ? +v.toFixed(1) : v).concat(n)); }; }
new Plan(); for (const o of out) console.log(o.join(' '));
