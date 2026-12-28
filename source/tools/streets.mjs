// writes server/streettab.js: streets, junctions, pavements, places where cars park and people sit, and the size of every vehicle. The server runs
// the shared traffic and the people with it. Run it again whenever the plan changes.
import fs from 'fs'; import { plan, M } from './lib.mjs'; const P = plan(), { Peds, template, FLEET, Net } = M;
const r2 = v => +(+v).toFixed(2), r3 = v => +(+v).toFixed(3), C = [], ci = new Map(), cls = c => { const k = JSON.stringify(c); if (!ci.has(k)) { ci.set(k, C.length); C.push(c); } return ci.get(k); };
P.nodes.forEach((n, i) => { n.ix = i; }); P.edges.forEach((e, i) => { e.ix = i; });
const E = P.edges.map(e => { let y = 0; if (e.y) { const n = Math.max(1, Math.ceil(e.len / 6)); y = Array.from({ length: n + 1 }, (_, i) => r2(e.y(e.len * i / n, e.len))); } return [e.a.ix, e.b.ix, e.cls, cls(e.C), e.via ? 1 : 0, e.P.map(p => [r3(p[0]), r3(p[1])]), r3(e.s0), r3(e.s1), y, e.draw ? 1 : 0, e.ramp ? [e.on ? 1 : 0, e.side, e.hw.ix, r3(e.sx)] : 0, e.lower ? 1 : 0]; });
const p = Object.assign(Object.create(Peds.prototype), { city: { plan: P } }); new Net(P); p.graph(); p.posts(); const N = p.N, L = p.L; N.forEach((n, i) => { n.ix = i; }); L.forEach((l, i) => { l.ix = i; });
const nodes = P.nodes.map(n => [r3(n.x), r3(n.z), n.ctl || 0, n.merge ? 1 : 0, n.free ? 1 : 0, n.bulb || 0, n.arms.map(a => [a.e.ix, a.end ? 1 : 0, r3(a.dx ?? 0), r3(a.dz ?? 0), a.stop ? 1 : 0])]);
const Z = ['downtown', 'commercial', 'old', 'lake', 'residential', 'suburb', 'industrial', 'highway', 'country'], KIND = ['walk', 'cross', 'path', 'low', 'stair'];
const arm = new Map(); P.nodes.forEach(n => n.arms.forEach((a, i) => arm.set(a, [n.ix, i])));
const links = L.map(l => [l.a.ix, l.b.ix, KIND.indexOf(l.kind), l.P.map(q => [r2(q[0]), r2(q[1])]), l.arm ? arm.get(l.arm) : 0, l.draw || 0, l.y ? [...l.y].map(r2) : 0]);
const zi = z => Math.max(0, Z.indexOf(z)), spots = p.S.map(s => [s.l.ix, r2(s.d), r2(s.w), zi(P.zone(s.x, s.z))]);
const POSE = [...new Set(p.fixed.map(q => q.pose))], posts = p.fixed.map(q => [r2(q.x), r2(q.z), r2(q.yaw), POSE.indexOf(q.pose), q.w, r2(q.y ?? P.height?.(q.x, q.z) ?? .19), q.rod ? 1 : 0, zi(P.zone(q.x, q.z)), q.x > 600 && q.y === undefined ? 1 : 0]);
const lanes = new Net(P).spots.map(s => zi(s.zone));
const T = FLEET.map(f => { const t = template(f.id), S = f; return [f.id, r3(t.xF), r3(t.xR), r3(t.xN), r3(t.xT), r3(t.H), r3(t.HL), r3(t.cx), r3(t.HW), S.kind, S.mass, S.W, S.wb, S.R, S.bike ? 1 : 0]; });
const parked = P.parked.map(q => [r2(q.x), r2(q.z), r2(q.p), r3(q.r), zi(q.zone)]);
fs.writeFileSync('server/streettab.js', '// made by tools/streets.mjs from the city plan. Run it again whenever the plan changes.\nexport const Z = ' + JSON.stringify(Z) + ', KIND = ' + JSON.stringify(KIND) + ', POSE = ' + JSON.stringify(POSE) + ';\n' + Object.entries({ CLS: C, EDGES: E, NODES: nodes, SPOTZ: lanes, WALKN: N.map(n => [r2(n.x), r2(n.z)]), WALKS: links, SPOTS: spots, POSTS: posts, CARS: T, PARKED: parked }).map(([k, v]) => { const s = JSON.stringify(v); console.log(k, v.length, (s.length / 1024 | 0) + ' KB'); return `export const ${k} = ${s};`; }).join('\n') + '\n');
