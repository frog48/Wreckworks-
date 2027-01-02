// Puts a car together from a configuration: stock pieces that stay, optional pieces that come in, the bonds between them,
// and the wheels. The result has the same shape as the stock model, so the destruction system treats every part alike.
import * as THREE from 'three';
import { swaps, looks, PANEL_LIST, PAINTS, SLOT, CARS, opt } from './parts.js';
import { buildWheels, tireTexture } from './wheels.js';
import { sixGap } from './hero/rear.js';
import { tint } from './tint.js';
import { ARMFIN } from './hero/armor.js';
import { Hero } from './hero/hero.js';
import { HKit } from './hero/body.js';
import { EXTRA as BITS } from './hero/extras.js';
import { bikeBuilder } from './bike/builder.js';
import { tankBuilder } from './tank/builder.js';
import { wearCat, catWheels, catMats, CATCOL } from './cat.js';
import { planeBuilder } from './plane/builder.js';

const EXTRA = ['Stripe', 'PaintLow', 'PaintHood', 'RimLip', 'Caliper', 'DiscDark', 'TireX', 'PlateBase', 'PlateInk', 'PlateLine'];
// finishes the shop can put on any part: colour, metalness, roughness
const FINISH = { ...CATCOL, Disc: ['#808286', .68, .3], Grey: ['#a8aab0', .28, .42], Graphite: ['#46484e', .24, .45], GlossBlack: ['#0b0c0e', 0, .16], SatinBlack: ['#1a1b1e', .2, .42], WhiteCoat: ['#e4e4e0', 0, .55], Wrap: ['#a08a62', 0, .95], RedAno: ['#a8101a', .85, .27], BlueAno: ['#1446b4', .85, .27], PurpleAno: ['#6a20b0', .85, .27], GreenAno: ['#2c9a2a', .7, .3], Gold: ['#c0903a', .85, .27], Copper: ['#b8683c', .9, .25], Titanium: ['#6f6296', .85, .27], Stainless: ['#a08c74', .85, .27], Polished: ['#d2d6dc', 1, .13], Silicone: ['#1640a8', 0, .45], Braided: ['#7a7c80', .6, .5], BlockOrange: ['#c84414', .05, .45], CastIron: ['#544a42', .4, .7], CoolerCore: ['#969aa0', .6, .45], Alu: ['#b0b2b6', .7, .38], RedLeather: ['#7c1016', 0, .62], BlueLeather: ['#1a2f66', 0, .62], TanLeather: ['#a27848', 0, .62], WhiteLeather: ['#cfc8b8', 0, .62], HaloLED: ['#ecf4ff', 0, .2], Screen: ['#0a101a', 0, .12], ScreenLit: ['#40beff', 0, .4], ScreenRed: ['#ff3c28', 0, .4], Carbon: ['#1e1f23', .1, .3], InnerPlate: ['#3a3c42', 0, .55], Armor: ['#3d4147', .30, .62], Chassis: ['#24272c', .25, .6], SoftTop: ['#131314', 0, .95], Silver2: ['#a4a8ad', .4, .4], RedLed: ['#c01010', 0, .3] };
const PLATES = { lake: ['#e9eef0', '#12386b', '#2c7fb8', 'LAKEVIEW'], black: ['#101113', '#e8b52a', '#e8b52a', 'LAKEVIEW'], white: ['#eceeed', '#141516', '#141516', ''], blue: ['#12315f', '#f0c132', '#f0c132', 'LAKE STATE'], green: ['#1d5a3a', '#eef0ea', '#eef0ea', 'MOUNTAIN'], sunset: ['#e88a3a', '#3a1530', '#8c2a3a', 'LAKE SHORE'], race: ['#c81018', '#f6f6f4', '#f6f6f4', ''] };      // materials that belong to the shop rather than to the model file
const lin = css => new THREE.Color(css);

function carbonTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = (x + y) % 4 < 2; const r = g.createLinearGradient(x * 8, y * 8, x * 8 + (a ? 8 : 0), y * 8 + (a ? 0 : 8)); const k = a ? [62, 40] : [34, 20]; r.addColorStop(0, `rgb(${k[0]},${k[0]},${k[0] + 3})`); r.addColorStop(1, `rgb(${k[1]},${k[1]},${k[1] + 2})`); g.fillStyle = r; g.fillRect(x * 8, y * 8, 8, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Builder {
  constructor(base, pack, fancy, id, shared) {
    this.base = base; this.pack = pack; this.fancy = fancy; this.car = id; this.def = CARS[id]; this.cache = new Map(); this.scaled = new Map(); this.ids = Object.fromEntries(pack.head.options.map((o, i) => [o.id, i]));
    this.mi = Object.fromEntries(base.materials.map((m, i) => [m.name, i])); const first = !shared.has('Stripe');
    const add = n => { let e = shared.get(n); if (!e) { const Kind = /^(Stripe|PaintLow|PaintHood)$/.test(n) && fancy ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, m = new Kind({ vertexColors: true, side: THREE.DoubleSide }), F = FINISH[n]; m.name = n; if (F) { m.color.set(F[0]); m.metalness = F[1]; m.roughness = F[2]; } m.userData.c0 = m.color.clone(); m.userData.op = 1; shared.set(n, e = [m, m]); } this.mi[n] = base.materials.length; base.materials.push(e[0]); base.dead.push(e[1]); };
    for (const n of [...EXTRA, ...Object.keys(FINISH)]) if (this.mi[n] === undefined) add(n);
    const M = this.M = Object.fromEntries(base.materials.map(m => [m.name, m]));
    for (const n of ['Polished', 'RedAno', 'BlueAno', 'PurpleAno', 'GreenAno', 'Gold', 'Copper', 'Titanium', 'Stainless']) { const m = M[n]; if (m) { m.metalness = n === 'Polished' ? 1 : .85; m.roughness = n === 'Polished' ? .13 : .27; m.envMapIntensity = 1.25; } }
    // carbon weave without texture coordinates: the pattern is laid on by position
    if (!M.Carbon.userData.weave) { const tex = M.Carbon.userData.weave = carbonTexture(); M.Carbon.color.set(0xffffff); M.Carbon.userData.flat = new THREE.Color('#232428'); M.Carbon.roughness = .28; M.Carbon.metalness = .15;
    M.Carbon.onBeforeCompile = s => { s.uniforms.uWeave = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCf,vCn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCf=position;vCn=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCf,vCn;uniform sampler2D uWeave;').replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 a=abs(vCn);vec2 q=a.y>a.x&&a.y>a.z?vCf.xz:a.x>a.z?vCf.yz:vCf.xy;diffuseColor.rgb*=texture2D(uWeave,q*14.).rgb;}'); }; M.Carbon.customProgramCacheKey = () => 'carbon'; } void first;
    catMats(M); { const d0 = this.dress; this.dress = c => { d0.call(this, c); tint(this.M, c); }; }
    this.stock = Object.fromEntries(['Yellow', 'RoofPaint', 'Glass'].map(n => [n, M[n].userData.c0]));
    M.RimLip.color.set('#d7dade'); M.RimLip.metalness = 1; M.RimLip.roughness = .14; M.DiscDark.color.set('#3a3b40'); M.DiscDark.metalness = .35; M.DiscDark.roughness = .5; M.TireX.color.set(0xffffff); M.TireX.metalness = 0;
    base.pieces.forEach(p => { p.id = p.a + ':' + p.n; p.key = p.i; }); this.tires = {};
    // bonds of optional parts, grouped by option so only fitted ones are looked at
    this.edges = pack.head.options.map(() => []); for (const [a, b] of pack.head.edges) for (const e of [a, b]) if (Array.isArray(e)) { this.edges[e[0]].push([a, b]); break; }
  }
  /** decode one option the first time it is wanted */
  option(id) {
    const i = this.ids[id]; if (i === undefined) return null; let r = this.cache.get(i); if (r) return r;
    const { head, bin } = this.pack, sc = head.scale; r = head.options[i].pieces.map((p, n) => ({ a: p.a, n: p.n, id: p.a + ':' + p.n, key: i + '/' + n, opt: id, cat: p.c, fixed: !!p.f, anchorBase: 0, p0: p.p, half: p.h, quat: p.q, subs: p.parts.map(([m, off, nv, ni]) => { const q = new Int16Array(bin.buffer, off, nv * 3), pos = new Float32Array(nv * 3); for (let k = 0; k < pos.length; k++) pos[k] = q[k] / sc; return { m, pos, idx: new Uint16Array(bin.buffer, off + nv * 6, ni) }; }) }));
    this.cache.set(i, r); return r;
  }

  /** license plate: raised letters cut from the text, one small piece on the bumper */
  plate(c) {
    if (c.plate === 'none') return null; const [PX, PY, PZ = 0] = this.def.body.plate, W = .300, H = .128, sub = { PlateBase: [[], []], PlateInk: [[], []], PlateLine: [[], []] }, quad = (m, z0, y0, z1, y1, x) => { const [p, i] = sub[m], b = p.length / 3; p.push(...[[y0, z0], [y0, z1], [y1, z1], [y1, z0]].flatMap(([y, z]) => [x + PX, y + PY, z + PZ])); i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    quad('PlateBase', -W / 2, -H / 2, W / 2, H / 2, -.002); for (const [a, b, d, e] of [[-W / 2, H / 2 - .004, W / 2, H / 2], [-W / 2, -H / 2, W / 2, -H / 2 + .004], [-W / 2, -H / 2, -W / 2 + .004, H / 2], [W / 2 - .004, -H / 2, W / 2, H / 2]]) quad('PlateLine', a, b, d, e, -.0035);
    const cut = (text, m, h, cy, wide) => { if (!text.trim()) return; const N = 30, k = document.createElement('canvas'), g = k.getContext('2d', { willReadFrequently: true }); k.width = 360; k.height = N; g.font = `800 ${N * 1.32}px "Saira Condensed","Arial Narrow",system-ui,sans-serif`; g.textBaseline = 'alphabetic'; g.fillText(text, 4, N - 1); const D = g.getImageData(0, 0, 360, N).data; let x1 = 0; for (let y = 0; y < N; y++) for (let x = 0; x < 360; x++) if (D[(y * 360 + x) * 4 + 3] > 120) x1 = Math.max(x1, x); const s = Math.min(h / N, wide / (x1 - 3)), z0 = -(x1 - 3) * s / 2; for (let y = 0; y < N; y++) for (let x = 0; x <= x1; x++) if (D[(y * 360 + x) * 4 + 3] > 120) { let e = x; while (e <= x1 && D[(y * 360 + e) * 4 + 3] > 120) e++; quad(m, z0 + (x - 4) * s, cy + h / 2 - (y + 1) * h / N, z0 + (e - 4) * s, cy + h / 2 - y * h / N, -.0045); x = e; } };
    const P = PLATES[c.plate]; cut(P[3], 'PlateLine', .017, H / 2 - .018, .16); cut(c.plateText, 'PlateInk', P[3] ? .062 : .076, P[3] ? -.012 : 0, .27);
    return { a: 'Rear_Bumper', n: 'license', id: 'Rear_Bumper:license', key: 'plate', cat: '04', fixed: false, anchorBase: 0, p0: [PX, PY, PZ], half: [.012, H / 2, W / 2], quat: [0, 0, 0, 1], subs: Object.entries(sub).filter(([, v]) => v[0].length).map(([m, [p, i]]) => ({ m: this.mi[m], pos: new Float32Array(p), idx: new Uint16Array(i) })) };
  }

  /** paint, finishes and tint are only materials: no rebuild needed */
  dress(c) {
    const M = this.M, css = PAINTS[c.paint][1], Y = M.Yellow, R = M.RoofPaint; Y.color.copy(css ? lin(css) : this.stock.Yellow); R.color.copy({ black: 1, white: 1, silver: 1 }[c.roof] ? lin({ black: '#0c0d10', white: '#eceeed', silver: '#a4a8ad' }[c.roof]) : css ? lin(css) : this.stock.RoofPaint);
    const st = SLOT.stripe.opts.find(x => x.id === c.stripe)?.css; M.Stripe.color.copy(lin(st || '#000'));
    const F = { gloss: [.42, 0, .55, .16], metallic: [.34, .55, .8, .08], pearl: [.30, .28, 1, .05], satin: [.55, .1, .25, .45], matte: [.85, 0, 0, .6], candy: [.22, .7, 1, .02], chrome: [.07, 1, .3, .02] }[c.finish];
    for (const m of [Y, R, M.Stripe]) { m.roughness = F[0]; m.metalness = F[1]; if (m.isMeshPhysicalMaterial) { const was = m.clearcoat > 0, wasI = m.iridescence > 0; m.clearcoat = F[2]; m.clearcoatRoughness = F[3]; m.iridescence = c.finish === 'pearl' ? .85 : 0; m.iridescenceIOR = 1.5; if (was !== m.clearcoat > 0 || wasI !== m.iridescence > 0) m.needsUpdate = true; } }
    if (c.roof === 'black') { R.roughness = .3; R.metalness = 0; }
    const rim = { silver: ['#868789', .36, .42], chrome: ['#e9ecef', 1, .07], graphite: ['#45484d', .5, .38], black: ['#131416', .25, .32], gold: ['#b8893a', .8, .28], bronze: ['#7a5130', .75, .32], rosegold: ['#b9737a', .85, .25], white: ['#eef0ef', 0, .35], red: ['#b01014', .2, .3], body: [null, F[1], .32], brushed: ['#aeb1b5', .85, .42], copper: ['#b06a3e', .85, .28], blue: ['#1646a8', .4, .3], purple: ['#5b2a9a', .4, .3], green: ['#1a7a3a', .3, .32], orange: ['#dd5a10', .1, .3], pink: ['#df5f96', .1, .3] }[c.rimfin], rm = M.Rim; this.rim0 = rm.userData.c0; if (c.rimfin === 'silver') { rm.color.copy(this.rim0); rm.metalness = .36; rm.roughness = .42; } else { rm.color.copy(rim[0] ? lin(rim[0]) : Y.color); rm.metalness = rim[1]; rm.roughness = rim[2]; }
    if (M.Armor) M.Armor.color.set(ARMFIN[c.armfin] || ARMFIN.graphite);
    const cal = SLOT.calcol.opts.find(x => x.id === c.calcol).css; M.Caliper.color.copy(lin(cal)); M.Caliper.roughness = .35; M.Caliper.metalness = .15;
    const P = PLATES[c.plate] || PLATES.white; M.PlateBase.color.copy(lin(P[0])); M.PlateInk.color.copy(lin(P[1])); M.PlateLine.color.copy(lin(P[2])); for (const n of ['PlateBase', 'PlateInk', 'PlateLine']) { M[n].roughness = .45; M[n].metalness = 0; }
    this.was ||= Object.fromEntries(['LampCover', 'HeadLens', 'TailRed', 'DarkRed', 'Leather', 'Trim', 'Gauge'].map(n => [n, M[n].userData.c0])); this.coverA = M.LampCover.userData.op;
    M.LampCover.color.copy(c.lights === 'smoked' ? lin('#050607') : c.lights === 'yellow' ? lin('#ffc21a') : c.lights === 'blue' ? lin('#6f9cff') : c.lights === 'green' ? lin('#5dd86a') : this.was.LampCover); M.LampCover.opacity = c.lights === 'smoked' ? .62 : /yellow|green/.test(c.lights) ? .5 : c.lights === 'blue' ? .3 : this.coverA; M.HeadLens.color.copy(/white|halo/.test(c.lights) ? lin('#eef4ff') : this.was.HeadLens); this.beam ||= new THREE.Color(); this.beam.setRGB(...{ white: [.90, .95, 1], halo: [.90, .95, 1], yellow: [1, .80, .30], blue: [.72, .84, 1], green: [.62, 1, .66] }[c.lights] || [1, .941, .824]);
    M.TailRed.color.copy(c.tails === 'smoked' || c.tails === 'black' ? lin(c.tails === 'black' ? '#120102' : '#2a0204') : c.tails === 'amber' ? lin('#c24a08') : c.tails === 'led' ? lin('#d0060a') : this.was.TailRed); M.DarkRed.color.copy(c.tails === 'smoked' || c.tails === 'black' ? lin('#0b0506') : c.tails === 'clear' ? lin('#b9bdc2') : c.tails === 'led' ? lin('#5a0508') : this.was.DarkRed); this.tailK = { smoked: .7, black: .5, led: 1.7, clear: 1.2 }[c.tails] || 1;
    const tr = SLOT.trim.opts.find(x => x.id === c.trim); for (const [n, k] of [['Leather', 1], ['Trim', .62]]) M[n].color.copy(c.trim === 'black' ? this.was[n] : lin(tr.css).multiplyScalar(k)); for (const [n, h, i] of [['ScreenLit', '#40beff', 1.1], ['ScreenRed', '#ff3c28', 1.1], ['Screen', '#04080e', .3], ['HaloLED', '#eaf2ff', .15]]) if (M[n]) { M[n].emissive.set(h); if (n !== 'HaloLED') M[n].emissiveIntensity = i; }
    { const g = SLOT.gaugecol.opts.find(x => x.id === c.gaugecol)?.css; M.Gauge.color.copy(g ? lin(g) : this.was.Gauge); M.Gauge.emissive.copy(M.Gauge.color); }
    this.glass = { stock: [this.stock.Glass, .42], clear: [lin('#9fb0b8'), .16], dark: [lin('#07090b'), .68], limo: [lin('#020303'), .90], blue: [lin('#0d2c6a'), .55], gold: [lin('#7a5a18'), .55] }[c.tint];
  }

  /** a piece at another size, grown about the middle of the group it belongs to */
  sized(p, k, C) {
    const K = Array.isArray(k) ? k : [k, k, k], id = p.key + '|' + K + '|' + C.map(v => v.toFixed(3)); let q = this.scaled.get(id); if (q) return q; if (this.scaled.size > 600) this.scaled.clear();
    q = { ...p, p0: p.p0.map((v, i) => C[i] + (v - C[i]) * K[i]), half: p.half.map(h => h * Math.max(...K)), subs: p.subs.map(s => { const pos = new Float32Array(s.pos.length); for (let i = 0; i < pos.length; i++) pos[i] = C[i % 3] + (s.pos[i] - C[i % 3]) * K[i % 3]; return { m: s.m, pos, idx: s.idx }; }) }; this.scaled.set(id, q); return q;
  }
  /** every piece this build is made of, before finishes */
  gather(c) {
    let pool = this.base.pieces.slice(); for (const s of swaps(c)) { const got = s.keys.map(k => this.option(k)).find(Boolean); if (!got && s.look) continue; if (s.keys.length && !got) { if (c.splitter !== 'none' || s.slot !== 'splitter') { if (!/^(splitter|spoiler|boost)$/.test(s.slot)) { console.warn('no model for', s.keys.join(' or ')); continue; } } } if (s.rm) pool = pool.filter(p => !s.rm.test(p.id)); if (got) pool.push(...got); }
    if (c.tow && c.tow !== 'none') { const K = new HKit(), b = this.def.body, q = b.plate; BITS.tow(K, { front: (f, v, o = 0) => new THREE.Vector3(b.nose - .15 + o, .235, f * .95), rear: (f, v, o = 0) => new THREE.Vector3(q[0] - o, .27, f * .95) }, c.tow); pool.push(...this.named(K.P, 'tow' + c.tow)); }
    return pool;
  }
  /** pieces fresh from the brick kit carry material names; the rest of the game uses numbers */
  named(L, key) { L.forEach((p, i) => { if (typeof p.subs[0]?.m === 'number') return; p.key ??= key + '/' + i; for (const s of p.subs) { const m = this.mi[s.m]; if (m === undefined) { console.warn('no material', s.m, p.id); s.m = this.mi.Trim; } else s.m = m; } }); return L; }
  assemble(c) {
    if (c.duals === 'admfour' && c.rearx === 'none') c = { ...c, rearx: 'admdual' }; this.dress(c); const list = [], out = new Map(), L = looks(c); let pool = this.gather(c);
    for (const re of L.drop) pool = pool.filter(p => !re.test(p.id));
    for (const [re, k] of L.scale) { const hit = pool.filter(p => re.test(p.id)); if (!hit.length) continue; const C = [0, 1, 2].map(i => hit.reduce((a, p) => a + p.p0[i], 0) / hit.length); pool = pool.map(p => re.test(p.id) ? this.sized(p, k, C) : p); }
    const pl = this.plate(c); if (pl) pool.push(pl);
    for (const P of PANEL_LIST) if (c.off.includes(P.id)) pool = pool.filter(p => !(P.re.test(p.a) || (P.trim === p.a && p.p0[0] > -.95)));
    const names = this.base.materials, Yi = this.mi.Yellow, Ri = this.mi.RoofPaint, Ci = this.mi.Carbon, Si = this.mi.Stripe, swap = (subs, from, to) => subs.map(s => s.m === from ? { ...s, m: to } : s), rules = L.mat.filter(r => this.mi[r[1]] !== undefined), rail = this.car !== 'c5';
    for (const p of pool) {
      let subs = p.subs.map(s => ({ ...s, src: s }));
      for (const [re, to, from] of rules) if (re.test(p.id)) subs = subs.map(s => { const n = names[s.m].name; return n === to || (from ? !from.test(n) : /^(InnerPlate|Glass|GrilleDark)$/.test(n)) ? s : { ...s, m: this.mi[to] }; });
      if (c.roof === 'carbon' && (p.a === 'Roof')) subs = swap(subs, Ri, Ci); if (rail && c.roof !== 'body' && /_Roof_Rail$/.test(p.a)) subs = swap(subs, Yi, c.roof === 'carbon' ? Ci : Ri);
      if (c.stripe !== 'none' && !this.def.gen && Math.abs(p.p0[2]) < .03 && p.half.every(h => h < .42)) { if (/^(Hood|Rear_Deck|Front_Bumper|Rear_Bumper|Spoiler)$/.test(p.a)) subs = swap(subs, Yi, Si); if (p.a === 'Roof' && c.roof !== 'carbon') subs = swap(subs, Ri, Si); }
      const q = { ...p, i: list.length, subs }; out.set(p.key, q.i); list.push(q);
    }
    wearCat(this, list, c, 'car');
    if (this.def.gen) { this.longer(list, c); const bonds = touching(list); this.bridge(list, bonds); return { materials: this.base.materials, dead: this.base.dead, pieces: list, bonds, wheels: catWheels(this, buildWheels(this, c), c), body: this.bodyNow(c), open: c.off.some(k => k !== 'skirtL' && k !== 'glassR') || /^(open|shaker)$/.test(c.hood) }; }
    const bonds = [], link = (a, b) => { const A = out.get(a), B = out.get(b); if (A === undefined || B === undefined) return; const x = list[A], y = list[B]; if (x.fixed && y.fixed) return; if (x.fixed) y.anchorBase = 1; else if (y.fixed) x.anchorBase = 1; else bonds.push([A, B]); };
    for (const [a, b] of this.base.bonds) link(a, b); const key = e => Array.isArray(e) ? e[0] + '/' + e[1] : e, used = new Set(list.filter(p => p.opt).map(p => this.ids[p.opt])); for (const i of used) for (const [a, b] of this.edges[i]) link(key(a), key(b));
    this.bridge(list, bonds);
    return { materials: this.base.materials, dead: this.base.dead, pieces: list, bonds, wheels: catWheels(this, buildWheels(this, c), c), body: this.def.body, open: c.off.some(k => k !== 'skirtL' && k !== 'glassR') || c.hood === 'open' };
  }

  /** a part whose usual mounting has been taken off is bolted to the nearest thing that still holds */
  bridge(list, bonds) {
    const adj = list.map(() => []); for (const [a, b] of bonds) { adj[a].push(b); adj[b].push(a); } const seen = new Uint8Array(list.length), st = [], solid = p => p.fixed || /^(Roof|Roof_Rail|Left_Roof_Rail|Right_Roof_Rail)$/.test(p.a) || /_Headlight$/.test(p.a);
    const go = () => { while (st.length) for (const j of adj[st.pop()]) if (!seen[j]) { seen[j] = 1; st.push(j); } };
    for (const p of list) if (p.anchorBase || solid(p)) { seen[p.i] = 1; st.push(p.i); } go();
    for (;;) { let best = 1e9, a = -1, b = -1; const loose = list.filter(p => !seen[p.i]); if (!loose.length) break;
      const p = loose[0]; const grp = [p], g = new Set([p.i]); for (let k = 0; k < grp.length; k++) for (const j of adj[grp[k].i]) if (!g.has(j)) { g.add(j); grp.push(list[j]); }
      for (const q of grp) for (const r of list) { if (!seen[r.i]) continue; const d = Math.hypot(q.p0[0] - r.p0[0], q.p0[1] - r.p0[1], q.p0[2] - r.p0[2]) - Math.min(...r.half) * .5; if (d < best) { best = d; a = q.i; b = r.i; } }
      if (a < 0) break; if (solid(list[b])) list[a].anchorBase = 1; else { bonds.push([a, b]); adj[a].push(b); adj[b].push(a); } seen[a] = 1; st.push(a); go(); }
  }
  tireMat(kind, low) { return this.tires[kind] ||= tireTexture(kind, low); }
}

/** pairs of pieces that touch. Parts held by the frame only need a tie to body bricks */
const BODYCAT = /^(01|02|03|04|05|15)$/;
export function touching(list) {
  const n = list.length, B = new Float32Array(n * 6), grid = new Map(), cs = .42, e = .006, out = []; for (let i = 0; i < n; i++) { const p = list[i]; let b = p.subs.length === 1 && p.subs[0].src?.bb || null; if (!b) { b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const s of p.subs) { const a = s.pos; for (let k = 0; k < a.length; k += 3) { if (a[k] < b[0]) b[0] = a[k]; if (a[k + 1] < b[1]) b[1] = a[k + 1]; if (a[k + 2] < b[2]) b[2] = a[k + 2]; if (a[k] > b[3]) b[3] = a[k]; if (a[k + 1] > b[4]) b[4] = a[k + 1]; if (a[k + 2] > b[5]) b[5] = a[k + 2]; } } const src = p.subs[0].src; if (src && p.subs.length === 1) src.bb = b; } B.set(b, i * 6);
    if (p.fixed) continue; for (let x = Math.floor((b[0] - e) / cs); x <= Math.floor((b[3] + e) / cs); x++) for (let y = Math.floor((b[1] - e) / cs); y <= Math.floor((b[4] + e) / cs); y++) for (let z = Math.floor((b[2] - e) / cs); z <= Math.floor((b[5] + e) / cs); z++) { const k = (x + 64) * 65536 + (y + 64) * 256 + z + 64, l = grid.get(k); l ? l.push(i) : grid.set(k, [i]); } }
  const seen = new Set(); for (const l of grid.values()) for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) { const i = Math.min(l[x], l[y]), j = Math.max(l[x], l[y]), P = list[i], Q = list[j]; if (P.anchorBase && Q.anchorBase && !BODYCAT.test(P.cat) && !BODYCAT.test(Q.cat)) continue; const k = i * n + j; if (seen.has(k)) continue; seen.add(k); let ov = 0, ok = true; for (let q = 0; q < 3; q++) { const d = Math.min(B[i * 6 + 3 + q], B[j * 6 + 3 + q]) - Math.max(B[i * 6 + q], B[j * 6 + q]); if (d < -e) { ok = false; break; } if (d > .012) ov++; } if (ok && ov) out.push([i, j]); }
  return out;
}
export const BikeBuilder = bikeBuilder(Builder, touching, tireTexture);
/** a car laid out from its description instead of from a stored model. Paint, glass, metals and the cabin parts are the C5's */
export class GenBuilder extends Builder {
  constructor(id, c5, fancy, shared) {
    const D = CARS[id]; super({ materials: c5.base.materials, dead: c5.base.dead, pieces: [], bonds: [], wheels: [['FL', D.base.axF, -1], ['FR', D.base.axF, 1], ['RL', D.base.axR, -1], ['RR', D.base.axR, 1]].map(([n, x, g]) => ({ name: 'Wheel_' + n, p: [x, D.base.R, g * D.body.zw], parts: [] })) }, { head: { options: [], edges: [], scale: 1 }, bin: null }, fancy, id, shared); this.c5 = c5; this.hero = new Hero(D); this.nm = new WeakSet();
  }
  gather(c) { const L = this.hero.pieces(c, k => k === null ? this.c5.base.pieces : this.c5.option(k)); const fresh = L.filter(p => !this.nm.has(p)); this.named(fresh, 'g'); fresh.forEach(p => this.nm.add(p)); return L.slice(); }
  /** hinge points that move with the parts fitted */
  /** room for a second rear axle: all that lies behind the first one moves back, and what crosses it is drawn out, wheel arches, bed and shell alike */
  longer(L, c) {
    const D = this.def, G = sixGap(c, D.S, D.slots.find(s => s.id === 'wall')?.opts.find(q => q.id === c.wall)?.dR), x0 = D.base.axR; if (!G) return; const cap = D.body.turretCap, more = [];
    const moved = (p, f) => { p.p0 = [f(p.p0[0]), p.p0[1], p.p0[2]]; p.subs = p.subs.map(s => { const pos = new Float32Array(s.pos); for (let i = 0; i < pos.length; i += 3) pos[i] = f(pos[i]); const k = { m: s.m, pos, idx: s.idx }; k.src = { m: s.src?.m ?? s.m, pos, idx: s.idx }; return k; }); };
    for (const p of L) { if (/^(Turret|Gun)/.test(p.a)) { if (p.a === 'Turret_Ring' && c.bedacc === 'cap' && c.turret2 && c.turret2 !== 'none') { const q = { ...p, a: 'Rear_Turret_Ring', key: p.key + '~2', p0: p.p0.slice() }; moved(q, x => x - G); more.push(q); } continue; } const h = p.half; if (/Axle|Susp|Differ|Brake|Hub/.test(p.a) && !/Front/.test(p.a) && Math.abs(p.p0[0] - x0) < .42 && h[0] < .30) { const q = { ...p, key: p.key + '~2', p0: p.p0.slice() }; moved(q, x => x - G); more.push(q); continue; } let lo = 9, hi = -9; for (const s of p.subs) for (let i = 0; i < s.pos.length; i += 3) { lo = Math.min(lo, s.pos[i]); hi = Math.max(hi, s.pos[i]); } if (lo >= x0) continue; if (hi <= x0) { moved(p, x => x - G); continue; } const a = p.p0[0]; moved(p, x => x < x0 ? x - G : x); p.p0[0] = a - G / 2; p.half = [h[0] + G / 2, h[1], h[2]]; }
    if (cap && c.bedacc === 'cap' && c.turret && c.turret !== 'none' && Math.abs(cap[0] - x0) < .34) { const K = new HKit(), a = cap[0] - .33, b = cap[0] - G + (c.turret2 && c.turret2 !== 'none' ? .33 : -.33); if (a > b) K.box('Shell_Roof', 'bridge', '15', 'Yellow', (a + b) / 2, cap[1] - .10, 0, (a - b) / 2, .016, .345, { an: 1 }); more.push(...this.named(K.P, 'six')); }
    for (const q of more) { q.i = L.length; q.subs = q.subs.map(s => ({ ...s, src: s.src || s })); L.push(q); }
  }
  bodyNow(c) { const b = this.def.body, O = this.def.body0 ||= { ...b }; this.tips_(b); const D = this.def, G = sixGap(c, D.S, D.slots.find(s => s.id === 'wall')?.opts.find(q => q.id === c.wall)?.dR), x0 = D.base.axR; if (!D.S) return b; const f = x => x < x0 + .01 ? x - G : x, arr = a => Array.isArray(a) ? [f(a[0]), ...a.slice(1)] : a;
    const T = b.tips; Object.assign(b, { six: G, hulls: Object.fromEntries(Object.entries(O.hulls).map(([k, h]) => { const a = f(h[3] - h[0]), z = f(h[3] + h[0]); return [k, [(z - a) / 2, h[1], h[2], (z + a) / 2, h[4]]]; })), geo: { ...O.geo, tail: O.geo.tail - G, tailHit: O.geo.tailHit - G }, clampX: [O.clampX[0] - G, O.clampX[1]], tailX: O.tailX - G, plate: arr(O.plate), tips: G ? arr(T) : T, hl: O.hl + G / 2, cars: O.cars + G, blob: [O.blob[0] + G * 1.08, O.blob[1]], comp: { ...O.comp, exhaust: arr(O.comp.exhaust) }, panels: Object.fromEntries(Object.entries(O.panels).map(([k, p]) => [k, { ...p, mounts: p.mounts.map(m => [f(m[0]), ...m.slice(1)]) }])), gun2: O.turretCap && [O.turretCap[0] - G, O.turretCap[1], 0] }); return b; }
  tips_() { const b = this.def.body, f = this.hero.fans, D = this.def; if (D.tipAt) b.tips = [D.tipAt[0], D.tipAt[1], D.tipAt[2].length > 1 ? D.tipAt[2] : [D.tipAt[2][0], D.tipAt[2][0]]]; if (f) { b.piv.fanL = [f[0], f[1], -f[2]]; b.piv.fanR = [f[0], f[1], f[2]]; } return b; }
}
export const TankBuilder = tankBuilder(Builder, touching), PlaneBuilder = planeBuilder(Builder, touching);
