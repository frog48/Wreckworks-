import { build } from 'esbuild';
await build({ entryPoints: ['tools/plan.entry.js'], bundle: true, format: 'esm', platform: 'node', outfile: '/tmp/plan.mjs', logLevel: 'error' });
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: [] }), set: () => true }) }) };
export const M = await import("/tmp/plan.mjs"); export const { Plan, structure, meet, trace, inWild } = M;
/** a plan whose blocks remember which function drew them */
export function plan(who) { Error.stackTraceLimit = 7; if (who) for (const k of ['box', 'cyl', 'beam', 'quad']) { const o = Plan.prototype[k]; Plan.prototype[k] = function (...a) { const r = o.apply(this, a); if (this.bits.length) this.bits.at(-1).who = new Error().stack.split('\n').slice(2, 6).map(s => s.match(/at (?:\S+\.)?(\S+)/)?.[1] || '?').filter(s => !/^(box|mass|cyl|beam|B)$/.test(s))[0]; return r; }; } return new Plan(); }
