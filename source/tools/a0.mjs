import { build } from 'esbuild'; import fs from 'fs';
await build({ entryPoints: ['tools/plan.entry.js'], bundle: true, format: 'esm', platform: 'node', outfile: '/tmp/plan.mjs', logLevel: 'error', loader: {'.js':'js'} });
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: [] }), set: () => true }) }) };
const { Plan } = await import('/tmp/plan.mjs'); const N = { box: 0, cyl: 0, beam: 0 }, S = [];
for (const k of ['box', 'cyl', 'beam']) { const o = Plan.prototype[k]; Plan.prototype[k] = function (...a) { N[k]++; S.push([k, ...a]); return o.apply(this, a); }; }
const t = performance.now(), P = new Plan(); console.log('ms', (performance.now() - t) | 0, N, 'cubes', P.cubes.length, 'walls', P.walls.length, 'solid', P.solid.length, 'faces', P.faces?.length, 'quadsolid?');
console.log(Object.entries(P.props).map(([k, l]) => k + ':' + l.length).join(' '));
