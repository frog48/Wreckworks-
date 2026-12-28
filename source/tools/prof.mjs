import { plan } from './lib.mjs'; 
const P = plan(1); const m = {}; for (const b of P.bits) { const z = b.a[0]?.[2] ?? b.a[2] , k = (b.who||'?') ; const South = (Array.isArray(b.a[0]) ? (Array.isArray(b.a[0][0]) ? b.a[0][0][2] : b.a[0][2]) : b.k===4 ? b.a[1] : b.a[2]) > 1960; const q = (South?'S ':'N ')+k; (m[q] ||= [0,0]); m[q][0]++; m[q][1] += (b.i1-b.i0)/6*4; }
console.log(Object.entries(m).sort((a,b)=>b[1][1]-a[1][1]).slice(0,28).map(([k,v])=>k+' '+v.map(q=>q|0)).join('\n'));
