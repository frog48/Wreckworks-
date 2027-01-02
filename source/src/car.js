// The C5: bricks, bonds, large panels on real mounts, hinges, permanent deformation, glass, mechanical damage.
import { ARMOR_AT } from './net/rules.js';
import { twin, addBelt } from './hero/rear.js';
import * as THREE from 'three';
import { wheelSlots, WHEEL_SLOTS } from './dirt.js';
import { BIKE_AREAS, knock, feel, fit } from './bike/rig.js';

export const ORIGIN_Y = 0.5;               // chassis body origin, in car-model space
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tri = x => 4 * Math.abs(x - Math.floor(x + .5)) - 1;     // sharp fold, -1..1
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// The roof is the one large assembly; pop-up lamps ride on hinges. Every other part of the body is individual bricks. Which is which comes with the car (cars.js).
// groups used only for damage read-outs
const P0 = new THREE.Vector3();
const AREAS = [['hood', /^Hood/], ['front bumper', /^(Front_Bumper|Lower_Grille|Front_Signal|Front_Splitter)/], ['rear bumper', /^(Rear_Bumper|Rear_Diffuser|Third_Brake|Exhaust_Surround)/], ['trunk', /^Rear_Deck/], ['left door', /^Left_Door:(brick|inner_plate)/], ['right door', /^Right_Door:(brick|inner_plate)/], ['left fender', /^Left_Front_(Fender|Arch)/], ['right fender', /^Right_Front_(Fender|Arch)/], ['left rear quarter', /^Left_Rear_(Quarter|Arch)/], ['right rear quarter', /^Right_Rear_(Quarter|Arch)/]];
// how firmly each part of the body is held. Above 1 it clings on through ordinary hits, below 1 it drops off readily, usually in one lump
const HOLD = [[/Lower_Grille|Front_Signal|Splitter|Canards|Spoiler|Diffuser|Exhaust_(Surround|Tips)|Mirror|Taillight|Headlight|Reverse|Marker|Third_Brake|Side_Vent/, .66], [/^(Front|Rear)_Bumper/, 1], [/^Rear_Deck/, 1.25], [/^Hood/, 1.25], [/_Door/, 1.3], [/Front_Fender/, 1.25], [/Rear_Quarter|_Arch|_Flare/, 1.3], [/Pillar|Glass_Frame|Rocker|Underbody|Cowl|Window_Trim/, 1.4]];
const GLASS = { Windshield: [3.4, 15], Rear_Glass: [4, 11], Left_Side_Glass: [3.6, 8.5], Right_Side_Glass: [3.6, 8.5], Left_Quarter_Glass: [4, 9.5], Right_Quarter_Glass: [4, 9.5], Left_Shell_Glass: [3.6, 8.5], Right_Shell_Glass: [3.6, 8.5], Shell_Rear_Glass: [3.8, 9] };

/** materials are shared by name between the cars, so paint, glass and lamps are set up once */
export function unpackModel(head, bin, fancy = true, shared = null) {
  const sc = head.scale;
  const read = ([m, off, nv, ni]) => {
    const q = new Int16Array(bin.buffer, off, nv * 3), pos = new Float32Array(nv * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = q[i] / sc;
    return { m, pos, idx: new Uint16Array(bin.buffer, off + nv * 6, ni) };
  };
  for (const d of head.mats) d.n = d.n.replace(/\.\d+$/, '');
  const materials = head.mats.map(d => {
    if (shared?.has(d.n)) return shared.get(d.n)[0];
    const paint = d.n === 'Yellow' || d.n === 'RoofPaint', clear = d.n === 'Glass' || d.n === 'LampCover';
    const Kind = paint && fancy ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const m = new Kind({ roughness: paint ? .42 : d.n === 'Rubber' ? .92 : d.rough, metalness: d.metal * .8, vertexColors: true, side: THREE.DoubleSide,
      transparent: clear, opacity: d.n === 'Glass' ? .42 : clear ? .16 : 1, depthWrite: !clear });
    m.color.setRGB(...d.color); if (paint && fancy) { m.clearcoat = .55; m.clearcoatRoughness = .16; } if (d.n === 'Glass') { m.roughness = .03; m.metalness = .1; m.envMapIntensity = 1.5; }
    if (d.emit) { m.emissive.setRGB(...d.color); m.emissiveIntensity = d.emit * .5; }
    m.name = d.n; m.userData.c0 = m.color.clone(); m.userData.op = m.opacity; return m;
  });
  const dead = materials.map(m => { if (shared?.has(m.name)) return shared.get(m.name)[1]; if (!m.emissiveIntensity || !m.emissive.getHex()) return m; const n = m.clone(); n.emissive.setHex(0); n.color.multiplyScalar(.5); return n; });
  if (shared) materials.forEach((m, i) => { if (!shared.has(m.name)) shared.set(m.name, [m, dead[i]]); });
  const pieces = head.pieces.map((p, i) => ({ i, a: p.a, n: p.n, cat: p.c, fixed: !!p.f, anchorBase: p.an, p0: p.p, half: p.h, quat: p.q, subs: p.parts.map(read) }));
  const wheels = head.wheels.map(w => ({ name: w.name, p: w.p, parts: w.parts.map(a => ({ kind: a[0], ...read(a.slice(1)) })) }));
  return { materials, dead, pieces, bonds: head.edges, wheels };
}

function normals(pos, idx, out) {              // area-weighted, so flat faces win over thin bevels
  out.fill(0);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { out[k] += x; out[k + 1] += y; out[k + 2] += z; }
  }
  for (let i = 0; i < out.length; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; }
  return out;
}

const WHEEL_VERT = `
uniform float uSpin, uFlat, uBulge, uTilt, uHub, uCam;
vec3 tireShape(vec3 p){
  float s=sin(uSpin), c=cos(uSpin); vec3 q=vec3(p.x*c+p.y*s, -p.x*s+p.y*c, p.z);       // turn with the wheel
  float ts=sin(uTilt), tc=cos(uTilt); q.xy=vec2(q.x*tc-q.y*ts, q.x*ts+q.y*tc);           // face the road surface
  float r=length(q.xy), side=smoothstep(.26,.35,r);
  vec2 up=vec2(cos(uCam),-sin(uCam)); float h=dot(q.yz,up);                              // height above the hub, square to the road even when the wheel leans
  float near=smoothstep(-uFlat+.10,-uFlat,h);
  q.z*=1.+uBulge*near*side*(1.-smoothstep(.355,.36,r)*.4);                               // sidewall squeezes out
  h=dot(q.yz,up); if(h<-uFlat && r>.262) q.yz+=up*(-uFlat-h)*.98;                                    // tread lies flat on the road
  q.xy=vec2(q.x*tc+q.y*ts, -q.x*ts+q.y*tc);
  return q;
}`;

export class Car {
  constructor(model, low, tireMat, dirt = null) {
    this.model = model; this.low = low; this.tireMat = tireMat; this.dirt = dirt;
    this.group = new THREE.Group();          // follows the chassis body
    this.inner = new THREE.Group(); this.inner.position.y = -ORIGIN_Y; this.group.add(this.inner);
    this.load(model);
  }

  /** Take on a (new) set of parts: everything drawn for the old set is thrown away, the car itself stays where it is. */
  load(model) {
    this.dirt?.leave();
    this.plan_ = (this.plan_ || 0) + 1; if (this.hosts) { for (const h of Object.values(this.hosts)) { this.inner.remove(h.group); h.bufs.forEach(b => { b.g.dispose(); if (h.uniforms) b.mesh.material.dispose(); }); } for (const w of this.wheels) { this.inner.remove(w.root); for (const l of Object.values(w.meshes)) for (const m of l) { m.mesh.geometry.dispose(); if (m.own) m.mesh.material.dispose(); } } }
    this.model = model; this.body = model.body || { panels: model.panels, geo: model.geo, piv: {} }; this.PD = this.body.panels; this.GD = model.glass || GLASS; this.geo = this.body.geo; this.areaTotal = this.breakable = null; this.dirty = null; this.bike = !!model.bike; this.geoB = model.geoB; this.AR = this.bike ? BIKE_AREAS : AREAS;
    this.pieces = model.pieces; this.mats = Object.fromEntries(model.materials.map(m => [m.name, m]));
    for (const p of this.pieces) { const id = p.a + ':' + p.n; p.panel = Object.keys(this.PD).find(k => this.PD[k].match.test(id)) || null; if (p.cat === '07' || p.a === 'Axle_Shafts') p.panel = null; }
    // every brick is held by its real neighbours: studs to the plate behind it, plate to plate, and weaker side contact
    this.adj = this.pieces.map(() => []); this.bonds = [];
    for (const p of this.pieces) { p.body = !p.fixed && !p.panel && /^(01|02|03|04|05|15)$/.test(p.cat) && !this.GD[p.a]; p.plate = p.n === 'inner_plate'; p.hold = p.body ? (HOLD.find(h => h[0].test(p.a)) || [0, 1])[1] : 1; if (this.bike) p.hold = p.hold0 || 1; if (p.arm) { p.hold = 1.7; p.body = true; } p.area = this.AR.findIndex(a => a[1].test(p.a + ':' + p.n) && (!a[2] || p.p0[2] * a[2] > 0)); }
    for (const [a, b] of model.bonds) {
      const A = this.pieces[a], B = this.pieces[b]; if (A.panel !== B.panel) { if (!(A.panel === 'roof' && B.a.includes('Pillar')) && !(B.panel === 'roof' && A.a.includes('Pillar'))) continue; if (A.panel || B.panel) continue; }
      const plates = A.plate + B.plate; let s = A.panel === 'roof' ? 15 * this.PD.roof.tough : plates === 2 ? 12.5 : plates === 1 ? 7.5 : A.a === B.a ? 5.2 : 4.4;
      if (/lens|cover|marker|reflector|core|ring|rib|badge/.test(A.n + B.n)) s = Math.min(s, 5.5); if (/Pillar|Glass_Frame|Cowl/.test(A.a + B.a)) s = 13;
      s *= (A.hold + B.hold) / 2;
      this.adj[a].push(this.bonds.length); this.adj[b].push(this.bonds.length); this.bonds.push({ a, b, s, hp: 0, ok: true });
    }
    this.panels = Object.fromEntries(Object.entries(this.PD).map(([k, d]) => [k, { key: k, ...d, mounts: d.mounts.map(m => ({ p: V(m[0], m[1], m[2]), role: m[3], hp: d.hold })), pieces: this.pieces.filter(p => p.panel === k) }]));
    for (const p of Object.values(this.panels)) for (const m of p.mounts) {
      const pool = p.pieces.filter(q => q.n === 'roof_core'), c = (pool.length ? pool : p.pieces).map(q => [V(...q.p0).distanceTo(m.p), q]).sort((a, b) => a[0] - b[0]);
      m.holds = c.slice(0, pool.length ? 1 : 2).map(x => x[1]);
    }
    this.buildHosts(); { const T = this.pieces.find(p => /^Suspension_F/.test(p.a) && p.n === 'tie_rod'); this.rodLever = T ? -(T.p0[0] - (model.wheels.find(w => w.p[0] > 0)?.p[0] ?? 1.24)) : 0; }
    this.wheels = model.wheels.map(w => this.buildWheel(w)).sort((a, b) => (b.front - a.front) || (a.side - b.side));   // FL FR RL RR
    this.reset(); this.dirt?.bind(this, this.dirt.carId());
  }

  // ---- render hosts: the body is merged per material; anything that moves on its own gets its own small host ----
  hostKey(p) {
    if (p.bk) return p.bk;
    if (this.GD[p.a]) return 'pane_' + p.a;
    if (p.fk === 'shaft') return p.a === 'Driveshaft' ? 'susp3' : 'susp1'; if (p.cat === '07' || (p.a === 'Axle_Shafts')) { const front = p.p0[0] > 0, right = p.p0[2] > 0; return 'susp' + ((front ? 0 : 2) + (right ? 1 : 0)); }
    if (this.body.gen && this.body.mid && /^(Rear_Deck|Spoiler|Rear_Louvers)$/.test(p.a)) return 'deck'; if (p.a === 'Steering_Wheel') return 'steer'; if (p.a === 'Pedal_Gas') return 'gas'; if (p.a === 'Pedal_Brake') return 'brake'; if (p.a === 'Shifter') return 'shift';
    if (p.a === 'Cooling_Fans' && p.n === 'blade') return p.p0[2] > 0 ? 'fanR' : 'fanL';
    if (/^lamp/.test(p.panel || '')) return p.panel; if (p.a === 'Hood' || this.body.gen && p.a === 'Intake_Scoop' && 0) return 'hood'; if (p.a.startsWith('Underbody_')) return 'belly';
    return 'main';
  }
  buildHosts() {
    this.hosts = {};
const PIV = this.body.piv;
    for (const p of this.pieces) (this.hosts[p.hk = this.hostKey(p)] ||= { size: new Map(), bufs: new Map(), pieces: [], key: p.hk }).pieces.push(p);
    for (const h of Object.values(this.hosts)) {
      h.pivot = V(...(PIV[h.key] || this.PD[h.key]?.open?.p || [0, 0, 0])); h.group = new THREE.Group(); h.group.position.copy(h.pivot); h.body = new THREE.Group(); h.body.position.copy(h.pivot).negate(); h.group.add(h.body);
      for (const p of h.pieces) for (const s of p.subs) { const z = h.size.get(s.m) || { v: 0, i: 0 }; s.v0 = z.v; s.i0 = z.i; z.v += s.pos.length / 3; z.i += s.idx.length; h.size.set(s.m, z); const o = s.src || s; s.n0 = o.n0 ||= normals(s.pos, s.idx, new Float32Array(s.pos.length)); }
      const by = new Map(); if (this.dirt) for (const [m, z] of h.size) by.set(m, new Float32Array(z.v * 2)); if (this.dirt) for (const p of h.pieces) { let lo = 1e9, hi = -1e9; for (const s of p.subs) for (let i = 1; i < s.pos.length; i += 3) { const y = s.pos[i]; if (y < lo) lo = y; if (y > hi) hi = y; } const k = 1 / Math.max(.004, hi - lo); for (const s of p.subs) { const a = by.get(s.m); for (let i = 0, o = s.v0 * 2; i < s.pos.length; i += 3) { a[o++] = p.i + 1; a[o++] = (s.pos[i + 1] - lo) * k; } } }   // which brick each corner belongs to, and how high up that brick it is
      for (const [m, z] of h.size) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(z.v * 3), 3).setUsage(THREE.DynamicDrawUsage));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(z.v * 3), 3).setUsage(THREE.DynamicDrawUsage));
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(z.v * 3), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(z.i), 1)); if (this.dirt) g.setAttribute('aDb', new THREE.BufferAttribute(by.get(m), 2));
        const pane = h.key.startsWith('pane_'), mat = pane ? this.glassMaterial(h) : this.model.materials[m];
        const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = !pane && !mat.transparent && mat.name !== 'InnerPlate'; mesh.receiveShadow = !pane; if (pane) mesh.renderOrder = 5; h.body.add(mesh); h.bufs.set(m, { g, mesh });
      }
    }
    for (const h of Object.values(this.hosts)) this.inner.add(h.group);
    for (const p of this.pieces) if (/^susp/.test(p.hk)) p.follow = p.subs.map(s => (s.src || s).follow ||= (() => {
      if (p.fk === 'shaft') { const w = new Float32Array(s.pos.length / 3); for (let i = 0; i < w.length; i++) w[i] = p.fw(s.pos[i * 3]); return w; }
      if (p.fk) { const w = new Float32Array(s.pos.length / 3); if (p.fk !== 'beam') for (let i = 0; i < w.length; i++) w[i] = p.fk(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]); else w.fill(1); return w; }
      const w = new Float32Array(s.pos.length / 3), shaft = p.a === 'Axle_Shafts';
      for (let i = 0; i < w.length; i++) { const y = s.pos[i * 3 + 1], z = Math.abs(s.pos[i * 3 + 2]);
        w[i] = shaft ? clamp((z - .16) / .44, 0, 1) : /upright|hub/.test(p.n) ? 1 : /damper|coil/.test(p.n) ? 1 - clamp((y - .30) / .42, 0, 1) : /tie/.test(p.n) ? clamp((z - .2) / .40, 0, 1) : clamp((z - .40) / .20, 0, 1); }
      return w;
    })());
  }

  /** FL FR RL RR, whatever order the model lists them in */
  order(w) { return (w.p[0] > 0 ? 0 : 2) + (w.p[2] > 0 ? 1 : 0); }
  glassMaterial(h) {
    const m = this.mats.Glass.clone(); m.name = h.key;
    const U = h.uniforms = { uC: { value: [V(), V(), V()] }, uR: { value: new THREE.Vector3() }, uSeed: { value: new THREE.Vector3(1, 2, 3) }, uT1: { value: V(1, 0, 0) }, uT2: { value: V(0, 1, 0) } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG; uniform vec3 uC[3]; uniform vec3 uR,uSeed,uT1,uT2;
float h1(float n){return fract(sin(n)*43758.5453);}
float web(vec3 c,float R,float seed){               // spokes from the hit point, joined by broken rings
  if(R<=0.) return 0.; vec3 d=vG-c; vec2 q=vec2(dot(d,uT1),dot(d,uT2)); float r=length(q); if(r>R) return 0.;
  float N=15., wob=.35*sin(r*23.+seed)+.22*sin(r*61.+seed*3.); float a=atan(q.y,q.x)/6.28318*N+wob*smoothstep(0.,.25,r)*.6; float id=floor(a+.5);
  float px=fwidth(r)*.7+.0005; float reach=R*(.45+.55*h1(id*7.1+seed));
  float sp=abs(a-id)*6.28318*r/N; float l=(1.-smoothstep(px,px+.0014,sp))*step(r,reach);
  float sec=floor(a); float rr=r*(1.+.10*h1(sec*3.7+seed)+.05*sin(fract(a)*3.14)); float g=log(max(rr,.004)/.012)/log(1.42); float gi=floor(g+.5);
  float rd=abs(g-gi)*rr*.35; l=max(l,(1.-smoothstep(px,px+.0012,rd))*step(.30,h1(gi*13.7+sec*5.3+seed))*step(r,R*.72));
  return max(l*(.95-.45*r/R), .75*(1.-smoothstep(.012,.045,r)));
}`).replace('#include <opaque_fragment>', `float cr=max(web(uC[0],uR.x,uSeed.x),max(web(uC[1],uR.y,uSeed.y),web(uC[2],uR.z,uSeed.z)));
outgoingLight=mix(outgoingLight,vec3(.86,.93,.96)*(.25+.75*clamp(dot(outgoingLight,vec3(1.))*2.,0.,1.)),cr); diffuseColor.a=mix(diffuseColor.a,.92,cr);
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'pane'; this.dirt?.patch(m, { glass: true }); return m;
  }

  buildWheel(w) {
    const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
    const meshes = {}, U = { uSpin: { value: 0 }, uFlat: { value: this.bike ? 9 : .36 }, uBulge: { value: .05 }, uTilt: { value: 0 }, uHub: { value: 0 }, uCam: { value: 0 }, uMudT: { value: 0 } };
    for (const part of w.parts) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(part.pos.slice(), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(normals(part.pos, part.idx, new Float32Array(part.pos.length)), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(part.pos.length).fill(1), 3)); g.setIndex(new THREE.BufferAttribute(part.idx, 1)); if (part.uv) g.setAttribute('uv', new THREE.BufferAttribute(part.uv, 2)); if (this.dirt) g.setAttribute('aDb', new THREE.BufferAttribute(wheelSlots(part.pos, part.kind, this.pieces.length + 1 + this.order(w) * WHEEL_SLOTS), 2));
      let mat = this.model.materials[part.m];
      if (part.kind === 'tire') {
        mat = mat.clone(); if (w.tire && this.tireMat) { const t = this.tireMat(w.tire); mat.map = t.map; mat.bumpMap = t.bump; mat.bumpScale = 1.6; mat.roughness = t.rough; } mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + WHEEL_VERT)
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{float s_=sin(uSpin),c_=cos(uSpin);objectNormal.xy=vec2(objectNormal.x*c_+objectNormal.y*s_,-objectNormal.x*s_+objectNormal.y*c_);}')
            .replace('#include <begin_vertex>', 'vMt=position; vec3 transformed=tireShape(position);').replace('#include <common>', '#include <common>\nvarying vec3 vMt;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMt; uniform float uMudT; float mt1(vec3 p){ return fract(sin(dot(floor(p),vec3(12.98,78.23,37.7)))*43758.5); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if(uMudT>.01){ float r=length(vMt.xy); float n=mt1(vMt*vec3(38.))*.5+mt1(vMt*vec3(90.))*.5; float k=smoothstep(.0,.35,uMudT*1.5-(1.-n)*.75+smoothstep(.27,.36,r)*.35*uMudT); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.098,.061,.034),vec3(.040,.0245,.0140),smoothstep(.25,.95,uMudT))*(.6+.7*n),k*.96); roughnessFactor=mix(roughnessFactor,.66,k); }'); };
        mat.customProgramCacheKey = () => 'tire2'; this.dirt?.patch(mat, { tire: true });
      }
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      (part.kind === 'tire' || part.kind === 'caliper' ? root : spin).add(mesh); (meshes[part.kind] ||= []).push({ mesh, base: part.pos, idx: part.idx, m: part.m, own: part.kind === 'tire' });
    }
    if (w.six) twin(root, spin, -w.six, w.belt, Math.sign(w.p[2]), this.model.materials); if (w.belt) addBelt(root, spin, { ...w.belt }, Math.sign(w.p[2]), this.model.materials); this.inner.add(root); const wk = this.body.wk || 1; if (wk !== 1) root.scale.setScalar(wk);
    return { name: w.name, home: V(...w.p), front: w.p[0] > 0, side: Math.sign(w.p[2]), root, spin, meshes, U, dents: [] };
  }

  /** one part as new, in its own place */
  whole(p) {
    p.on = true; p.tint = 1; p.bh = 0; p.w = 0; p.st = 0; p.anchor = p.anchorBase; p.c = V(...p.p0); p.moved = 0;
    p.cur = p.subs.map(s => s.pos.slice()); p.nor = p.subs.map(s => s.n0.slice());
    p.subs.forEach(s => {
      const { g } = this.hosts[p.hk].bufs.get(s.m);
      for (let i = 0; i < s.idx.length; i++) g.index.array[s.i0 + i] = s.idx[i] + s.v0;
      g.attributes.color.array.fill(p.shade ||= p.n === 'brick' || p.n === 'roof_tile' || p.n === 'arch' ? .965 + ((p.i * 7919) % 17) / 17 * .055 : 1, s.v0 * 3, s.v0 * 3 + s.pos.length); g.index.needsUpdate = g.attributes.color.needsUpdate = true;
    });
    this.writePiece(p);
  }
  reset() {
    for (const p of this.pieces) this.whole(p);
    for (const b of this.bonds) { b.ok = true; b.hp = b.s; }
    for (const P of Object.values(this.panels)) { P.state = P.pieces.length ? 'fitted' : 'gone'; P.angle = 0; P.vel = 0; P.strain = 0; P.mounts.forEach(m => m.hp = P.hold * (P.open && m.role === 'h' ? (P.key === 'hood' ? 2.6 : 1.5) : 1)); }
    for (const h of Object.values(this.hosts)) { h.group.rotation.set(0, 0, 0); h.group.visible = true; h.last = null; if (h.uniforms) { h.uniforms.uR.value.set(0, 0, 0); h.hp = this.GD[h.key.slice(5)][1]; h.cracks = 0; h.gone = false; } }
    for (const w of this.wheels) {
      Object.assign(w, { dmg: 0, camber: 0, toe: 0, sag: 0, pressure: 1, leak: 0, wear: 0, tireOff: false, shed: false, gone: false, dropped: false, brake: 1, off: V(), dents: [], dentsDirty: false });
      w.root.visible = true; for (const list of Object.values(w.meshes)) for (const m of list) { m.mesh.visible = true; m.mesh.geometry.attributes.position.array.set(m.base); m.mesh.geometry.attributes.position.needsUpdate = true; }
    }
    this.health = fit(); this.comp = { radiator: 1, coolant: 1, block: 1, mounts: 1, intake: 1, exhaust: 1, shaft: 1, diff: 1, fuel: 1 }; this.engineDropped = false;
    for (const p of this.pieces) if (!p.fixed && p.body) p.tint = 1; Object.assign(this, { frameMax: 0, cabin: 0, crushF: 0, crushR: 0, crushL: 0, crushRt: 0, crushT: 0, countBricks: 0, countAssemblies: 0, lost: 0, worst: 0, lights: 0 });
    (this.dirty ||= new Set()).clear(); this.breakable ||= this.pieces.filter(p => !p.fixed).length; if (this.low && !this.show) this.tuck(true);
  }

  /** small screens: parts nobody can see on an undamaged car (studded plates, engine bay) are not drawn until the first hit */
  tuck(on) { this.tucked = on; const open = this.model.open; for (const p of this.pieces) { if (!p.on || !(p.plate && !open || p.cat === '12' && !open) || !/^(main|hood)$/.test(p.hk)) continue; const H = this.hosts[p.hk]; for (const s of p.subs) { const x = H.bufs.get(s.m).g.index; if (on) x.array.fill(s.v0, s.i0, s.i0 + s.idx.length); else for (let i = 0; i < s.idx.length; i++) x.array[s.i0 + i] = s.idx[i] + s.v0; x.needsUpdate = true; } } }

  writePiece(p) {
    p.subs.forEach((s, k) => { const { g } = this.hosts[p.hk].bufs.get(s.m); g.attributes.position.array.set(p.cur[k], s.v0 * 3); g.attributes.normal.array.set(p.nor[k], s.v0 * 3); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; });
  }
  /** control arms, springs, uprights and half-shafts follow their own wheel. The upright leans with the wheel, so the outer ends of the
      arms move in and out with camber, the springs shorten as the car comes down, and the rack pushes the tie rods sideways */
  poseSuspension(i, dx, dy, dz, lean = 0, steer = 0) {
    const h = this.hosts['susp' + i]; if (!h) return; const L = h.last; if (L && Math.abs(L[0] - dx) + Math.abs(L[1] - dy) + Math.abs(L[2] - dz) + Math.abs(L[3] - lean) + Math.abs(L[4] - steer) * .2 < .0005) return; h.last = [dx, dy, dz, lean, steer];
    (this.dyS ||= [0, 0, 0, 0])[i] = dy; const other = this.dyS[i ^ 1], H = this.wheels[i].home, ca = Math.cos(lean) - 1, sa = Math.sin(lean), cs = Math.cos(steer), sn = Math.sin(steer), front = i < 2, zk = (i % 2 ? 1 : -1) * (this.body.zw ? this.body.zw - .20 : .605), zw = this.body.zw || .8;
    for (const p of h.pieces) { const up = /upright|hub/.test(p.n), tie = front && p.n === 'tie_rod'; if (p.fk === 'shaft') { p.subs.forEach((s, k) => { const a = h.bufs.get(s.m).g.attributes.position, c = p.cur[k], w = p.follow[k], y = (dy + other) / 2; let o = s.v0 * 3; for (let j = 0; j < w.length; j++, o += 3) { a.array[o] = c[j * 3]; a.array[o + 1] = c[j * 3 + 1] + y * w[j]; a.array[o + 2] = c[j * 3 + 2]; } a.needsUpdate = true; }); continue; } if (p.fk === 'beam') { const own = i % 2 ? 1 : -1; p.subs.forEach((s, k) => { const a = h.bufs.get(s.m).g.attributes.position, c = p.cur[k]; let o = s.v0 * 3; for (let j = 0; j < c.length; j += 3, o += 3) { const t = clamp(c[j + 2] * own / zw, -.4, 1.1), y = other + (dy - other) * (t + 1) / 2; a.array[o] = c[j] + dx * Math.max(0, t) + (tie ? this.rodLever * sn * .0 : 0); a.array[o + 1] = c[j + 1] + y; a.array[o + 2] = c[j + 2] + dz * Math.max(0, t) + (tie ? this.rodLever * sn : 0); } a.needsUpdate = true; }); continue; } p.subs.forEach((s, k) => {
      const a = h.bufs.get(s.m).g.attributes.position, c = p.cur[k], w = p.follow[k]; let o = s.v0 * 3; const push = tie ? this.rodLever * sn : 0;
      for (let j = 0; j < w.length; j++, o += 3) { let x = c[j * 3], y = c[j * 3 + 1], z = c[j * 3 + 2]; const f = w[j]; if (up && front && steer) { const rx = x - H.x, rz = z - zk; x = H.x + rx * cs + rz * sn; z = zk - rx * sn + rz * cs; } const ry = y - H.y, rz = z - H.z;
        a.array[o] = x + dx * f; a.array[o + 1] = y + (dy + ry * ca - rz * sa) * f; a.array[o + 2] = z + (dz + ry * sa + rz * ca) * f + push; }
      a.needsUpdate = true;
    }); }
  }

  // ---- damage by position. The frame (and the roof assembly) bends through one continuous field. Bricks never bend: a brick
  //      either keeps its shape and is nudged with whatever it is mounted on, or its connections fail and it leaves the car ----
  deform(P, ext, n, s, R) {
    const depth = clamp((s - 4) * .0185, 0, .55) * (1 - .75 * clamp((P.x > this.geo.noseHit ? this.crushF : P.x < this.geo.tailHit ? this.crushR : 0) / .9, 0, 1));
    const d = V(), t = V(), sideV = V().crossVectors(n, V(0, 1, 0)); if (sideV.lengthSq() < .01) sideV.set(0, 0, 1); sideV.normalize();
    const f1 = rand(0, 1), twist = rand(-1, 1), lam = rand(.28, .42), top = P.y > this.geo.top, cell = top ? .35 : s > 24 ? .55 : .84;
    const near = p => { d.set(p.x - clamp(p.x, P.x - ext.x, P.x + ext.x), p.y - clamp(p.y, P.y - ext.y, P.y + ext.y), p.z - clamp(p.z, P.z - ext.z, P.z + ext.z)); return d.length(); };
    const field = (x, y, z) => {
      t.set(x, y, z); const q = near(t) / R; if (q >= 1) return null; let w = (1 - q * q) ** 2;
      w *= 1 - cell * ss(this.geo.cabHalf, this.geo.cabHalf - .4, Math.abs(x - this.geo.cab)) * ss(this.geo.zc, this.geo.zc - .42, Math.abs(z));           // the cabin is far stiffer than the crumple zones
      const a = depth * w, along = (x - P.x) * n.x + (y - P.y) * n.y + (z - P.z) * n.z, lat = (x - P.x) * sideV.x + (z - P.z) * sideV.z;
      t.copy(n).multiplyScalar(a); t.y += a * (.20 * tri(along / lam + f1) + .22 * twist * clamp(lat, -1, 1)); t.addScaledVector(sideV, a * .10 * tri(y / .30 + along * .8)); return t;
    };
    let cabin = 0; const e1 = V(), e2 = V(), M = new THREE.Quaternion(), v = V(), o = V();
    if (depth > 0) for (const p of this.pieces) {
      if (!p.on || near(p.c) > R + 1.0) continue;
      if (p.body) {                                             // rigid: move and tilt as one piece
        const f = field(p.c.x, p.c.y, p.c.z); if (!f || f.lengthSq() < 4e-6) continue; const step = f.clone().clampLength(0, p.hold > 1.2 ? .06 : .035), h = .12;
        o.copy(p.c); const g1 = field(o.x, o.y + h, o.z); g1 ? e1.copy(g1) : e1.set(0, 0, 0); const g2 = field(o.x + h, o.y, o.z + h); g2 ? e2.copy(g2) : e2.set(0, 0, 0);
        M.setFromEuler(new THREE.Euler(clamp((e1.z - step.z) * .7, -.10, .10), clamp((e2.x - e2.z) * .4, -.08, .08), clamp(-(e1.x - step.x) * .7, -.10, .10)));
        p.cur.forEach((a, k) => { for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).sub(o).applyQuaternion(M).add(o).add(step); a[i] = v.x; a[i + 1] = Math.max(.08, v.y); a[i + 2] = v.z; } });
        p.c.add(step); p.moved += step.length() + M.angleTo(new THREE.Quaternion()) * .15; this.dirty.add(p); continue;
      }
      let hit = false;
      p.cur.forEach((arr, k) => { let h2 = false; for (let i = 0; i < arr.length; i += 3) { const f = field(arr[i], arr[i + 1], arr[i + 2]); if (!f) continue; arr[i] += f.x; arr[i + 1] = Math.max(.1, arr[i + 1] + f.y); arr[i + 2] += f.z; h2 = true; } if (h2) hit = true; });
      if (!hit) continue; const f = field(p.c.x, p.c.y, p.c.z);
      if (f) { const l = f.length(); p.c.add(f); p.moved += l; if (/^(08|09|10|11)$/.test(p.cat)) this.frameMax = Math.max(this.frameMax, p.moved); if (p.cat === '11' && Math.abs(p.c.x - this.geo.cab) < this.geo.cabHalf - .25) cabin = Math.max(cabin, l); if (p.panel) this.panels[p.panel].strain = Math.max(this.panels[p.panel].strain, p.moved); }
      this.dirty.add(p); if (p.follow) this.hosts[p.hk].dy = null;
    }
    this.cabin += cabin;
    for (const w of this.wheels) { const f = depth > 0 && field(w.home.x + w.off.x, w.home.y + w.off.y, w.home.z + w.off.z); if (f) { w.off.addScaledVector(f, .55); w.off.y = clamp(w.off.y, -.04, .05); w.off.clampLength(0, .24); } }
    if (P.x > this.geo.nose && n.x < -.3) this.crushF = clamp(this.crushF + depth * -n.x, 0, .8); if (P.x < this.geo.tail && n.x > .3) this.crushR = clamp(this.crushR + depth * n.x, 0, .7);
    if (top && n.y < -.3) this.crushT = clamp(this.crushT + depth * .5, 0, .3);
    return depth;
  }

  scratch(p, amount) {
    p.tint = Math.max(.5, p.tint - amount);
    for (const s of p.subs) { const a = this.hosts[p.hk].bufs.get(s.m).g.attributes.color; for (let v = 0; v < s.pos.length / 3; v++) a.array.fill(p.tint - Math.random() * amount * 1.6, (s.v0 + v) * 3, (s.v0 + v) * 3 + 3); a.needsUpdate = true; }
  }

  /** Glass: cracks spread from the nearest point to the hit and stay; enough accumulated load shatters the pane. */
  hitGlass(P, s, R) {
    const out = [];
    for (const [name, [crackAt, breakAt]] of Object.entries(this.GD)) {
      const h = this.hosts['pane_' + name], p = h?.pieces[0]; if (!p?.on) continue;
      let best = 1e9, at = null; for (const a of p.cur) for (let i = 0; i < a.length; i += 3) { const d = (a[i] - P.x) ** 2 + (a[i + 1] - P.y) ** 2 + (a[i + 2] - P.z) ** 2; if (d < best) { best = d; at = V(a[i], a[i + 1], a[i + 2]); } }
      if (!at) continue; const load = s * Math.max(0, 1 - Math.sqrt(best) / (R + 1.05)) + p.moved * 14; if (load < crackAt) continue;
      h.hp -= load * .55; if (load > breakAt || h.hp <= 0) { out.push(this.shatter(h, at, load)); continue; }
      this.crackPane(h, at, clamp(.12 + (load - crackAt) * .085, .14, .95));
    }
    return out;
  }
  crackPane(h, at, radius) {
    const p = h.pieces[0], k = h.cracks % 3, U = h.uniforms, a = p.cur[0]; h.cracks++;
    const inside = at.clone().lerp(p.c, rand(.18, .42));                                  // never exactly on the frame
    let near = 1e9, q = inside; for (let i = 0; i < a.length; i += 3) { const v = V(a[i], a[i + 1], a[i + 2]), d = v.distanceTo(inside); if (d < near) { near = d; q = v; } }
    U.uC.value[k].copy(q); const r = U.uR.value.getComponent(k); U.uR.value.setComponent(k, Math.max(r, radius)); U.uSeed.value.setComponent(k, rand(1, 90));
    const n = V(p.nor[0][0], p.nor[0][1], p.nor[0][2]), up = Math.abs(n.y) > .8 ? V(1, 0, 0) : V(0, 1, 0); U.uT1.value.crossVectors(up, n).normalize(); U.uT2.value.crossVectors(n, U.uT1.value).normalize();
  }
  shatter(h, at, load) {
    const p = h.pieces[0], tris = []; p.on = false; h.gone = true; h.group.visible = false; const M = this.toCar(p), a = p.cur[0], idx = p.subs[0].idx;
    for (let i = 0; i < idx.length; i += 3) tris.push([0, 1, 2].map(k => V(a[idx[i + k] * 3], a[idx[i + k] * 3 + 1], a[idx[i + k] * 3 + 2]).applyMatrix4(M)));
    return { name: h.key.slice(5), tris, at: at || p.c, load };
  }

  /** matrix from a part's stored pose to where it is now (open door, raised lamp...) */
  toCar(p) {
    const M = new THREE.Matrix4(); let g = this.hosts[p.hk].body;
    while (g && g !== this.inner) { if (g.matrixAutoUpdate) g.updateMatrix(); M.premultiply(g.matrix); g = g.parent; } return M;
  }

  detachVisual(p) {
    p.on = false; if (this.hosts[p.hk].uniforms) { this.hosts[p.hk].group.visible = false; return; }
    for (const s of p.subs) { const { g } = this.hosts[p.hk].bufs.get(s.m); g.index.array.fill(s.v0, s.i0, s.i0 + s.idx.length); g.index.needsUpdate = true; }
  }

  /** how much of the armor near this point is still there, 0 to 1 */
  cover(P) { this.arms ??= this.pieces.filter(p => p.arm); if (this.armsOf !== this.pieces) { this.armsOf = this.pieces; this.arms = this.pieces.filter(p => p.arm); } if (!this.arms.length) return 0; let n = 0, k = 0, on = 0; for (const p of this.arms) { if (p.on) on++; if (Math.abs(p.c.x - P.x) < .8 && Math.abs(p.c.y - P.y) < .6 && Math.abs(p.c.z - P.z) < .6) { n++; if (p.on) k++; } } return n > 2 ? k / n : .5 * on / this.arms.length; }
  /** a heavy bullet: goes in at P along dir. It holes and works loose the very bricks it meets, breaks glass, and reaches what lies behind. Armor has to be shot away first */
  /** 1 light, 2 medium, 3 heavy, 0 none */
  get armL() { this.cover(P0); return this.arms[0]?.arm || 0; }
  /** a plate shows what it has been through: scuffed, then dented in, then cracked, then it hangs loose and falls */
  tired(p, w) {
    p.w = Math.max(p.w || 0, w); const st = p.w >= 1 ? 3 : p.w > .68 ? 2 : p.w > .34 ? 1 : 0; if (st <= p.st || !p.arm) return; p.st = st; if (st === 3) { p.anchor = 0; for (const k of this.adj[p.i]) this.bonds[k].ok = false; return; }
    this.scratch(p, st === 1 ? .22 : .5); const o = p.c.clone(), inw = V(this.geo.cab - o.x, 0, -o.z).normalize(), side = Math.abs(o.z) > .5, step = side ? V(0, 0, -Math.sign(o.z) * .013 * st) : p.c.y > this.geo.top ? V(0, -.012 * st, 0) : inw.multiplyScalar(.012 * st), M = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-.05, .05) * st, rand(-.04, .04) * st, rand(-.05, .05) * st)), v = V(), hub = o.clone().add(V(rand(-.5, .5) * p.half[0], rand(-.5, .5) * p.half[1], 0)), r = Math.max(...p.half) * .8;
    p.cur.forEach((a, k) => { for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]); const q = clamp(1 - v.distanceTo(hub) / r, 0, 1); v.sub(o).applyQuaternion(M).add(o).addScaledVector(step, .5 + q * 1.6); a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z; } normals(a, p.subs[k].idx, p.nor[k]); }); p.c.add(step); this.writePiece(p); if (st === 2) this.crackle(p);
  }
  /** dark splits across a plate that is about to go */
  crackle(p) { for (const s of p.subs) { const g = this.hosts[p.hk].bufs.get(s.m).g.attributes.color, n = s.pos.length / 3; for (let v = 0; v < n; v++) if (Math.random() < .42) g.array.fill(.12, (s.v0 + v) * 3, (s.v0 + v) * 3 + 3); g.needsUpdate = true; } }
  /** a blow wears the plates of the section it lands on */
  wearAt(P, R, k) { const L = this.armL; if (!L) return; for (const p of this.arms) if (p.on) { const d = p.c.distanceTo(P); if (d < R) this.tired(p, Math.min(ARMOR_AT[L].hold ? .95 : 9, (p.w || 0) + k * (1 - .6 * d / R) * rand(.8, 1.2))); } }
  pierce(P, dir, [wd, wa] = [1, 1]) {
    if (this.tucked) this.tuck(false); const res = { groups: [], glass: [], events: [], stopped: false }, v = V(), line = c => { v.copy(c).sub(P); const t = clamp(v.dot(dir), 0, .5); return [v.addScaledVector(dir, -t).length(), t]; }, L = []; for (const p of this.pieces) { if (!p.on || p.fixed || !(p.body || p.panel)) continue; const [d, t] = line(p.c); if (d < .09 + Math.max(...p.half) * .6) L.push([t + d * .5 - (p.arm ? .2 : 0), p]); } L.sort((a, b) => a[0] - b[0]); let through = 0; for (const [, p] of L) { if (through >= 3) break; through++; p.bh = (p.bh || 0) + (p.arm ? wa : wd); this.scratch(p, p.arm ? Math.min(.2, .16 * wa) : .16); if (p.arm) this.tired(p, Math.min(.99, p.bh / 13)); const need = p.arm || p.a === 'Turret_Ring' ? 13 : p.plate ? 3 : 2; for (const k of this.adj[p.i]) this.bonds[k].hp -= p.arm ? .3 * wa : 2.4 * wd; if (p.bh >= need) { p.anchor = 0; for (const k of this.adj[p.i]) this.bonds[k].ok = false; if (p.panel) { const M = this.panels[p.panel]?.mounts; if (M) for (const m of M) m.hp -= .4; } } if (p.arm && p.bh < need) { res.stopped = true; break; } }
    if (!res.stopped) { res.glass = this.hitGlass(P.clone().addScaledVector(dir, .1), 6.5, .12); const F = this.wheels.filter(w => w.front)[0]?.home.x ?? 1.3, R = this.wheels.filter(w => !w.front)[0]?.home.x ?? -1.3, B = this.body.comp || { rad: [F + .7, .6], block: [F, .62], fuel: [R + .5, .42] }, reach = (x, y, z, r) => { v.set(x, y, z).sub(P); const t = clamp(v.dot(dir), 0, 2.2); return v.addScaledVector(dir, -t).length() < r; }, c = this.comp, hurt = (k, at, r, n) => { if (reach(...at, 0, r)) { const b = c[k]; c[k] = clamp(b - n * wd * rand(.8, 1.2), 0, 1); if (b > .5 && c[k] <= .5) res.events.push({ t: 'part', part: k }); } }; hurt('radiator', B.rad, .5, .11); hurt('block', B.block, .5, .075); hurt('fuel', B.fuel, .62, .10); c.fuel = clamp(c.fuel - .013 * wd, 0, 1); c.block = clamp(c.block - .008 * wd, 0, 1); for (const w of this.wheels) if (!w.gone && reach(w.home.x, w.home.y, w.home.z, .34)) { w.dmg += 3.2 * wd; if (w.dmg > 6 && !w.leak) { w.leak = 2.5; res.events.push({ t: 'tire', wheel: w }); } if (w.dmg > 24) w.gone = true; } }
    res.groups = this.components(res.glass); return res;
  }

  /** One impact. P: point in car space, ext: half-size of the contact area, n: push direction, s: change of speed in m/s. */
  impact(P, ext, n, s) {
    if (this.tucked) this.tuck(false);
    const res = { groups: [], glass: [], events: [] }; if (s < 1.5) return res; const raw = s; s *= 1 - (1 - ARMOR_AT[this.armL].take) * this.cover(P); this.worst = Math.max(this.worst, s);
    const bk = this.bike ? .62 : 1, Rf = clamp(.32 + s * .056, .4, 2.0) * bk, R = clamp(.17 + s * .040, .24, 1.45) * bk, near = V();        // reach into the frame, reach into the brickwork
    const dist = c => near.set(c.x - clamp(c.x, P.x - ext.x, P.x + ext.x), c.y - clamp(c.y, P.y - ext.y, P.y + ext.y), c.z - clamp(c.z, P.z - ext.z, P.z + ext.z)).length();
    const before = this.AR.map((_, k) => this.areaLeft(k)); this.deform(P, ext, n, s, Rf * 1.2);
    const D = new Map(), at = p => { let v = D.get(p.i); if (v === undefined) D.set(p.i, v = dist(p.c)); return v; };
    // a force travels along the push direction: bricks lying on the faces turned to the hit take more of it
    const load = d => s * Math.max(0, 1 - d / R) ** .8;
    for (const p of this.pieces) if (p.on && p.body && at(p) < R && Math.random() < .5) this.scratch(p, clamp(s * .010, .02, .16));

    const bite = clamp((s - 3) * .021, 0, .62), cut = k => { this.bonds[k].ok = false; };
    // 1. every connection within reach is tested. What does not break is weakened and stays weakened
    for (const b of this.bonds) {
      if (!b.ok) continue; const A = this.pieces[b.a], B = this.pieces[b.b]; if (!A.on || !B.on) continue; const d = Math.min(at(A), at(B)); if (d > R) continue;
      const q = load(d) * rand(.55, 1.4) * (A.panel === 'roof' && P.y < 1 ? .4 : 1) * (Math.max(at(A), at(B)) < bite ? .30 : .85);   // neighbours swept up together strain each other less if (q > b.hp) b.ok = false; else if (q > b.s * .3) b.hp -= (q - b.s * .3) * .5;
    }
    // 2. mounts to the frame: hold the plates, plates hold the bricks
    for (const p of this.pieces) if (p.on && p.anchor && !p.panel && !p.fixed) { const d = at(p); if (d < R && load(d) * rand(.6, 1.4) > (p.plate ? 9.5 : 7.5) * p.hold) p.anchor = 0; if (p.moved > .10 * p.hold ** 2) p.anchor = 0; }
    // 3. bricks in the space the obstacle now occupies cannot stay. They leave singly at the hit and in connected chunks around it
    if (bite > 0) {
      const S = this.pieces.filter(p => p.on && p.body && at(p) * p.hold < bite), into = new Set(S.map(p => p.i)), cell = new Map(), seeds = [];
      for (let k = 0, m = Math.max(1, Math.round(S.length / rand(11, 20))); k < m && S.length; k++) seeds.push(S[Math.random() * S.length | 0].c);
      for (const p of S) { p.anchor = 0; let best = 1e9, w = 0; seeds.forEach((c, k) => { const d = p.c.distanceTo(c) * rand(.9, 1.1); if (d < best) { best = d; w = k; } }); cell.set(p.i, p.hold < .7 ? p.a : !p.plate && Math.random() < (at(p) < bite * .4 ? .24 : .09) ? 'x' + p.i : w); }     // light units leave whole
      for (const p of S) for (const k of this.adj[p.i]) { const b = this.bonds[k], o = b.a === p.i ? b.b : b.a; if (b.ok && (!into.has(o) || cell.get(o) !== cell.get(p.i))) cut(k); }
    }
    // turbo, blower and cooler hardware caught in the crush breaks away unit by unit
    if (bite > .1) { const H = this.pieces.filter(p => p.on && !p.fixed && /^(Turbo_Kit|Supercharger|Intercooler|Oil_Cooler|Fuel_System)$/.test(p.a) && dist(near.clone().set(...p.p0)) < bite * .95), own = new Map(H.map(p => [p.i, p.a])); for (const p of H) { p.anchor = 0; for (const k of this.adj[p.i]) { const b = this.bonds[k], o = b.a === p.i ? b.b : b.a; if (own.get(o) !== p.a || Math.random() < .18) cut(k); } } }
    // light units further out are shaken loose complete: grille, lamp cluster, splitter, mirror, diffuser
    if (s > 4) { const units = new Map(); for (const p of this.pieces) if (p.on && p.body && p.hold < .7) { const d = at(p), u = units.get(p.a); if (!u || d < u.d) units.set(p.a, { d, l: [...(u?.l || []), p] }); else u.l.push(p); }
      for (const [, u] of units) if (u.d < R * 1.15 && s * Math.max(.12, 1 - u.d / (R * 1.15)) * rand(.5, 1.3) > 6.6) { const own = new Set(u.l.map(p => p.i)); for (const p of u.l) { p.anchor = 0; for (const k of this.adj[p.i]) { const b = this.bonds[k]; if (!own.has(b.a) || !own.has(b.b)) b.ok = false; } } } }
    // 4. shock: a few trim bricks pop off further out, and long seams let go so sections part company
    const loose = this.pieces.filter(p => p.on && p.body && !p.plate && at(p) < R * 1.15 && (p.hold < 1.2 || Math.random() < .3)).sort((a, b) => at(a) - at(b)); let pops = Math.round(clamp((s - 2) * .55, 0, 14) * rand(.6, 1.4));
    while (pops-- > 0 && loose.length) { const p = loose[Math.min(loose.length - 1, Math.random() ** 1.6 * loose.length | 0)]; p.anchor = 0; this.adj[p.i].forEach(cut); }
    if (s > 9) for (let k = 0; k < 1 + (s / 10 | 0); k++) { const o = P.clone().add(V(rand(-1, 1), rand(-.5, .5), rand(-1, 1)).multiplyScalar(R * .7)), nm = V(rand(-1, 1), rand(-.6, .6), rand(-1, 1)).normalize();
      for (const b of this.bonds) { if (!b.ok || b.s > 20) continue; const a = this.pieces[b.a], c = this.pieces[b.b]; if (at(a) > R * 1.1) continue; if ((a.c.clone().sub(o).dot(nm) > 0) !== (c.c.clone().sub(o).dot(nm) > 0) && Math.random() < .88) b.ok = false; } }
    // 5. exposed light parts
    if (s > 5) for (const p of this.pieces) if (p.on && /Mirror|Exhaust_Tips/.test(p.a) && at(p) < R + .1 && Math.random() < .45) { p.anchor = 0; this.adj[p.i].forEach(k => { const b = this.bonds[k]; if (this.pieces[b.a].a !== this.pieces[b.b].a) b.ok = false; }); }
    // 6. the roof and lamp units: mounts fail one by one
    for (const pn of Object.values(this.panels)) {
      if (pn.state === 'gone') continue; for (const m of pn.mounts) { if (m.hp <= 0) continue; const q = s * Math.max(0, 1 - dist(m.p) / (Rf + .4)) * rand(.88, 1.12), others = pn.mounts.filter(x => x.hp <= 0).length; m.hp -= Math.max(0, q - pn.hold * .28) * .62 * (1 + others * .35); if (q > 1) m.hp -= Math.max(0, pn.strain - .05) * pn.hold * .30; }
      if (!pn.mounts.some(m => m.hp > 0)) pn.state = 'torn';
    }
    if (raw > 5 && ARMOR_AT[this.armL].wear) this.wearAt(P, .75 + raw * .022, raw * ARMOR_AT[this.armL].wear); res.glass = this.hitGlass(P, s, Rf); this.mechanical(P, dist, n, s, Rf, res); res.groups = this.components(res.glass); if (this.bike) { knock(this, P, n, s, dist); if (this.wheels.some(w => w.gone)) res.groups.push(...this.components(res.glass)); }
    for (const p of this.dirty) if (p.on) { p.cur.forEach((a, k) => normals(a, p.subs[k].idx, p.nor[k])); this.writePiece(p); } this.dirty.clear();      // only what is still on the car needs redrawing
    for (const pn of Object.values(this.panels)) if (pn.state !== 'gone' && !pn.pieces.some(p => p.on)) { pn.state = 'gone'; res.events.push({ t: 'off', panel: pn.name }); }
    this.AR.forEach((a, k) => { const now = this.areaLeft(k); if (before[k] > .5 && now <= .5) res.events.push({ t: 'off', panel: a[0], most: true }); });
    return res;
  }
  areaLeft(k) { const T = this.areaTotal ||= this.AR.map((_, i) => this.pieces.filter(p => p.area === i).length); if (!T[k]) return 1; let n = 0; for (const p of this.pieces) if (p.area === k && p.on) n++; return n / T[k]; }
  areas() { return this.AR.map((a, k) => [a[0], this.areaLeft(k)]); }

  mechanical(P, dist, n, s, R, res) {
    const B = this.body.comp, c = this.comp, at = (x, y, z, r = .5) => s * Math.max(0, 1 - dist(V(x, y, z)) / (R + r)), hurt = (k, load, floor, rate) => { const b = c[k]; c[k] = clamp(c[k] - Math.max(0, load - floor) * rate * rand(.8, 1.2), 0, 1); if (b > .5 && c[k] <= .5) res.events.push({ t: 'part', part: k }); };
    for (const w of this.wheels) {
      if (w.gone) continue; const direct = Math.abs(n.z) > .5 ? 1.35 : 1, f = Math.max(0, 1 - dist(V().copy(w.home).add(w.off)) / (R * .75 + .38)), h = Math.max(0, s * f * direct - 4.2 - (this.tall || 0) * 14) * rand(.75, 1.25); if (!h) continue;      // a tall sidewall takes the knock before the rim does
      w.dmg += h; w.camber = clamp(w.camber + rand(.3, 1) * h * .022 * w.side, -.38, .38); w.toe = clamp(w.toe + rand(-1, 1) * h * .014, -.26, .26);
      w.brake = clamp(w.brake - Math.max(0, h - 3) * .05, .1, 1); if (w.dmg > 3) w.sag = Math.min(.09, w.sag + h * .007);
      if (h > 3.5 && w.dents.length < 5) { w.dents.push({ a: Math.atan2(-n.y + rand(-.4, .4), -n.x * 1 + rand(-.4, .4)) + rand(-.4, .4), d: clamp(h * .0035, .008, .05) }); w.dentsDirty = true; }
      if (w.dmg > 7 && !w.leak) { w.leak = w.dmg > 11 ? 2.5 : .12; res.events.push({ t: 'tire', wheel: w }); } if (w.dmg > 22) w.gone = true;
    }
    hurt('radiator', at(...B.rad, 0, .25), 6, .075); hurt('intake', at(...B.intake, 0, .3), 10, .06); hurt('mounts', at(...B.mounts, 0), 11, .05); hurt('block', at(...B.block, 0), 12, .042);
    if (P.y < .34 && n.y > .5) { hurt('exhaust', at(0, .16, 0), 2.5, .12); hurt('shaft', at(-.4, .32, 0, .3), 6, .09); }
    hurt('exhaust', at(...B.exhaust, 0, .2), 6, .07); hurt('diff', at(...B.diff, 0, .3), 12, .055); hurt('fuel', at(...B.fuel, 0, .3), 14, .05);
    if (c.mounts < .45 && !this.engineDropped && !this.bike) {                  // broken mounts let the engine drop and twist
      this.engineDropped = true; const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rand(-.12, .12), rand(-.05, .05), rand(-.05, .02))), o = V(...this.body.drop, 0), v = V();
      for (const p of this.pieces) if (p.on && /^(Engine|Cylinder_Heads|Intake_Manifold|Belt_Drive|Exhaust_Headers|Air_Intake|Supercharger|Fuel_System)$/.test(p.a)) { p.cur.forEach((a, k) => { for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).sub(o).applyMatrix4(M).add(o); a[i] = v.x - .03; a[i + 1] = v.y - .035; a[i + 2] = v.z; } normals(a, p.subs[k].idx, p.nor[k]); }); this.writePiece(p); }
    }
  }

  /** the state of a wrecked car as plain numbers, and back again. hits: the blows that bent it */
  sig(p) { return p.sig_ ||= p.a + '|' + p.p0.map(v => Math.round(v * 60)).join(); }
  snap(hits) { return { hits: hits.slice(-40), off: this.pieces.filter(p => !p.on).map(p => this.sig(p)), comp: { ...this.comp }, wh: this.wheels.map(w => [w.dmg, w.camber, w.toe, w.sag, w.pressure, w.leak, w.tireOff ? 1 : 0, w.gone ? 1 : 0, w.brake].map(v => +(+v).toFixed(3))), f: [this.frameMax, this.cabin, this.crushF, this.crushR, this.lost].map(v => +v.toFixed(3)) }; }
  wreck(d, ids) {
    this.reset(); if (this.tucked) this.tuck(false); for (const h of d.hits || []) this.deform(V(...h.p), V(.1, .1, .1), V(...h.n), h.s, clamp(.32 + h.s * .056, .4, 2)); for (const p of this.dirty) { p.cur.forEach((a, k) => normals(a, p.subs[k].idx, p.nor[k])); this.writePiece(p); } this.dirty.clear();
    const off = new Set(d.off || []); for (const p of this.pieces) if (!p.fixed && off.has(ids ? p.i : this.sig(p))) { const h = this.hosts[p.hk]; if (h.uniforms) { h.gone = true; h.group.visible = false; p.on = false; } else this.detachVisual(p); p.anchor = 0; for (const k of this.adj[p.i]) this.bonds[k].ok = false; this.lost++; } for (const P of Object.values(this.panels)) if (P.pieces?.length && !P.pieces.some(p => p.on)) P.state = 'gone';
    if (d.comp) Object.assign(this.comp, d.comp); if (d.f) { [this.frameMax, this.cabin, this.crushF, this.crushR] = d.f; } (d.wh || []).forEach((q, i) => { const w = this.wheels[i]; if (!w) return; [w.dmg, w.camber, w.toe, w.sag, w.pressure, w.leak] = q; w.brake = q[8]; if (q[6]) { w.tireOff = true; w.meshes.tire?.forEach(m => { m.mesh.visible = false; }); } if (q[7]) { w.gone = w.dropped = true; w.root.visible = false; } });
  }
  /** a blow told by somebody else's game: what bent and what came off is known already */
  bruise(m) { if (this.tucked) this.tuck(false); this.deform(V(...m.p), V(.1, .1, .1), V(...m.n), m.s, clamp(.32 + m.s * .056, .4, 2)); for (const p of this.dirty) { p.cur.forEach((q, k) => normals(q, p.subs[k].idx, p.nor[k])); this.writePiece(p); } this.dirty.clear(); for (const i of m.off || []) { const p = this.pieces[i]; if (!p || !p.on || p.fixed) continue; const h = this.hosts[p.hk]; if (h.uniforms) { h.gone = true; h.group.visible = false; p.on = false; } else this.detachVisual(p); p.anchor = 0; this.lost++; } }
  /** 0 as new to 1 a wreck: how much work a repair is */
  worse() { const c = this.comp; return clamp(this.lost / Math.max(1, this.breakable) * 1.3 + this.frameMax * .5 + ['radiator', 'block', 'mounts', 'intake', 'exhaust', 'shaft', 'diff', 'fuel'].reduce((a, k) => a + (1 - (c[k] ?? 1)) * .09, 0) + this.wheels.reduce((a, w) => a + (w.gone ? .10 : w.tireOff || w.pressure < .5 ? .05 : w.dmg > 2 ? .03 : 0), 0), 0, 1); }

  /** Connected-component search: whatever cannot reach a live mount through intact bonds comes away together. */
  components(glass = []) {
    const P = this.pieces, seen = new Uint8Array(P.length), stack = [], add = p => { if (p.on && !p.fixed && !seen[p.i]) { seen[p.i] = 1; stack.push(p.i); } };
    const walk = () => { const got = []; while (stack.length) { const i = stack.pop(); got.push(P[i]); for (const k of this.adj[i]) { const b = this.bonds[k]; if (b.ok) add(P[b.a === i ? b.b : b.a]); } } return got; };
    for (const p of P) if (!p.panel && p.anchor) add(p);
    for (const pn of Object.values(this.panels)) for (const m of pn.mounts) if (m.hp > 0) m.holds.forEach(add);
    walk(); let groups = [];
    for (const p of P) if (p.on && !p.fixed && !seen[p.i]) { add(p); groups.push(walk()); }
    // glass never leaves as a slab: it shatters
    groups = groups.map(g => g.filter(p => { if (!this.GD[p.a]) return true; glass.push(this.shatter(this.hosts[p.hk], null, 6)); return false; })).filter(g => g.length);
    for (const g of groups) { for (const p of g) { p.pose = this.toCar(p); this.detachVisual(p); } this.lost += g.length; if (g.length === 1) this.countBricks++; else this.countAssemblies++; }
    return groups;
  }

  swing() { return 0; }

  /** rims bend where they were hit: the metal really moves */
  bendRims() {
    for (const w of this.wheels) { if (!w.dentsDirty) continue; w.dentsDirty = false;
      for (const kind of ['rim', 'disc', 'tire']) for (const m of w.meshes[kind] || []) {
        const a = m.mesh.geometry.attributes.position, warpD = kind === 'disc' ? .15 : 1;
        for (let i = 0; i < a.array.length; i += 3) { const x = m.base[i], y = m.base[i + 1], r = Math.hypot(x, y), th = Math.atan2(y, x); let k = 1, side = 0;
          for (const d of w.dents) { const f = Math.max(0, Math.cos(th - d.a)) ** 8 * ss(.10, .25, r) * warpD * (kind === 'tire' ? .5 : 1); k -= f * d.d * 1.5 / Math.max(r, .1); side += f * d.d * .8; }
          a.array[i] = x * k; a.array[i + 1] = y * k; a.array[i + 2] = m.base[i + 2] - side * (w.side || 1); }
        a.needsUpdate = true; m.mesh.geometry.computeVertexNormals();
      } }
  }

  has(asm, name) { return this.pieces.some(p => p.on && p.a === asm && p.n === name); }
  level() { const f = this.lost / this.breakable; if (f > .45 || this.frameMax > .75) return 5; if (f > .28 || this.frameMax > .5) return 4; if (f > .12 || this.frameMax > .26) return 3; if (f > .035 || this.frameMax > .09) return 2; return this.worst >= 1.6 ? 1 : 0; }
  frameStatus() { const d = this.frameMax; return d < .012 ? 'straight' : d < .09 ? 'slightly bent' : d < .26 ? 'bent mounts' : d < .55 ? 'bent rails' : 'buckled'; }
  wheelStatus(w) { return w.gone ? 'gone' : w.tireOff ? 'on the rim' : w.pressure < .3 ? 'flat' : w.pressure < .95 ? 'leaking' : w.dmg > 4 ? 'bent' : w.dmg > .5 ? 'knocked' : 'ok'; }
}
