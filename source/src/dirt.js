// Mud on the car, kept brick by brick. Every brick has its own eight numbers: how dirty each of its six faces is from splashes,
// how thickly it is caked from being under the mud, and how far up its own height the mud has reached.
import * as THREE from 'three';
import { U } from './env.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + Math.random() * (b - a);
const N = 8192, W = 256, LOOSE = 7168, C = 8, CS = .05, SEC = 8, PER = SEC * 2 + 1;       // slots, texture width, first slot for bricks lying about, numbers per slot, grid step (m), wheel sectors
export const PX = 0, NX = 1, PY = 2, NY = 3, PZ = 4, NZ = 5, SOAK = 6, LINE = 7;

// ---------------- how a dirty brick is drawn ----------------
const VH = `attribute vec2 aDb; uniform highp sampler2D uDirt; uniform sampler2D uWetT; varying float vWt; varying vec4 vDa,vDb; varying vec3 vDp,vDn; varying float vDy;`;
const VB = `{ int id=int(aDb.x+.5); ivec2 dc=ivec2((id&${W / 2 - 1})*2,id>>${Math.log2(W / 2)}); vDa=texelFetch(uDirt,dc,0); vDb=texelFetch(uDirt,dc+ivec2(1,0),0); vDp=position; vDn=normal; vDy=aDb.y; vWt=texelFetch(uWetT,ivec2(id&127,id>>7),0).r; }`;
const FH = `
#define WK_DIRT
varying vec4 vDa,vDb; varying vec3 vDp,vDn; varying float vDy; uniform float uDirtWet; uniform sampler2D uDirtN; float gDirt=0.,gDirtH=0.,gDirtF=0.; varying float vWt; uniform vec2 uAirB; uniform float uDropT; float gDropA=0.,gDropH=0.;
float dh1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y); }
/* one drop per cell, each with its own moment to appear; it grows as more mud arrives */
float dspot(vec2 p,float s,float a,float sd,float w,float fw){ vec2 q=p/s+sd*17.3; vec2 i=floor(q),f=q-i-.5; float h=dh1(i+sd),r=clamp((a-h*.94)*2.6,0.,1.); float px=fw/s; float av=clamp(a*a*.62,0.,.8); if(px>.9) return av; r=r>0.?.10+r*.40:0.; vec2 c=(vec2(dh1(i+sd+31.7),dh1(i+sd+57.1))-.5)*(1.-2.*r); float d=length((f-c)*vec2(.92+.3*h,1.12))+w; float k=r<=0.?0.:1.-smoothstep(r-.05-px*.6,r+.02+px*.6,d); return mix(k,av,smoothstep(.45,.9,px)); }`;
/* water on this brick: standing beads, and on the sides drops that gather, run down and are blown back as the car moves */
const DROPS = `if(vWt>.015){ vec3 an=abs(dn); bool tp=an.y>an.x&&an.y>an.z; vec2 q=tp?vDp.xz:an.z>=an.x?vDp.xy:vDp.zy, fl=tp?vec2(-uAirB.x,.0):an.z>=an.x?vec2(-uAirB.x,-1.):vec2(0.,-1.); vec2 fv=fwidth(q); float px=max(max(fv.x,fv.y),1e-5), wt=vWt, A=0., Hh=0.;
 for(int k=0;k<2;k++){ float s=k==0?.0095:.021; vec2 c=q/s+float(k)*7.3, i=floor(c), f=c-i-.5; float h=dh1(i+float(k)*3.1), sz=clamp((wt*1.15-h)*2.2,0.,1.); if(sz<=0.) continue; vec2 o=(vec2(dh1(i+31.7),dh1(i+57.1))-.5)*.45; float r=(.17+.21*dh1(i+11.3))*sqrt(sz), d=length((f-o)*vec2(1.,tp?1.:.82))/r; if(d<1.){ float b=sqrt(1.-d*d); A=max(A,smoothstep(0.,.35,b)); Hh=max(Hh,b*r*s*.7); } }
 if(wt>.22){ float L=length(fl); if(L>.05){ vec2 al=fl/L, pr=vec2(-al.y,al.x); float u=dot(q,pr)/.034, v=dot(q,al), id=floor(u), h=dh1(vec2(id,3.7)); float wob=.18*sin(v*46.+h*30.); u=fract(u)-.5+wob*.5; float y=v/.26-uDropT*(.10+.34*h)*min(L,3.)*smoothstep(.22,.6,wt)+h*9., c=floor(y); y-=c; float pz=step(dh1(vec2(id,c)),(wt-.18)*.85); if(pz>.5){ float hd=length(vec2(u*1.9,(y-.86)*4.6)), tl=(1.-smoothstep(.04,.10,abs(u)))*smoothstep(.12,.84,y)*step(y,.88); float b=hd<.45?sqrt(max(0.,1.-hd*hd/.2025)):0.; A=max(A,max(smoothstep(0.,.35,b),tl*.75)); Hh=max(Hh,max(b*.0026,tl*.0010)); } } }
 float far=smoothstep(.0010,.0040,px), film=smoothstep(.25,.85,wt); gDropA=A*(1.-far); gDropH=Hh*(1.-far); float w_=max(gDropA,max(film*.55,wt*.45*far)); diffuseColor.rgb*=1.-.26*film-.10*gDropA; roughnessFactor=mix(roughnessFactor,.055,w_*.93); }`;
const FB = o => `{ vec3 dn=normalize(vDn), n2=dn*dn; vec3 fs=vec3(dn.x>0.?vDa.x:vDa.y,dn.y>0.?vDa.z:vDa.w,dn.z>0.?vDb.x:vDb.y), fe=fs*smoothstep(.04,.2,n2); float S=mix(dot(fs,n2),max(fe.x,max(fe.y,fe.z)),1.-smoothstep(.6,.95,max(n2.x,max(n2.y,n2.z)))), K=vDb.z${o.tire ? '*(1.-.8*(n2.x+n2.y))' : ''};
 if(S+K>.003){ vec3 an=abs(dn); vec2 p=an.z>=an.x&&an.z>=an.y?vDp.xy:an.y>=an.x?vDp.xz:vDp.zy; vec2 fwv=fwidth(p); float fw=max(max(fwv.x,fwv.y),1e-5);
  vec4 ta=texture2D(uDirtN,p*1.7+.13), tb=texture2D(uDirtN,p*6.1+.41), tc=texture2D(uDirtN,p*21.+.77); float n=clamp((ta.g*.45+tb.b*.35+tc.a*.20-.5)*1.9+.5,0.,1.), f=clamp((tb.a*.5+tc.b*.5-.5)*2.+.5,0.,1.), w=(f-.5)*.10;
  float a1=dspot(p,.011,S*2.5,1.,w,fw), a2=dspot(p,.026,S*1.75-.03,2.,w,fw), a3=dspot(p,.060,S*1.45-.14,3.,w*1.3,fw), a4=dspot(p+.013,.017,S*2.0-.05,4.,w,fw); float sp=max(max(a1*.9,a4),max(a2,a3));
  float T=1.04-S*1.16, pt=smoothstep(T,T+.10,n);                                   /* patches where the spots have run together */
  float below=vDb.w>.97?1.:1.-smoothstep(-.10,.05,vDy-vDb.w-(n-.5)*.30), T2=.98-K*1.55, ck=below*smoothstep(T2,T2+.22,n*.75+f*.25), film=below*clamp(K*2.4,0.,.58)*(.65+.35*f)+clamp(S*.55,0.,.30)*(.6+.4*n);
  gDirt=1.-(1.-sp*.97)*(1.-pt)*(1.-ck)*(1.-film); float solid=max(max(sp*(.5+.5*S),pt),ck);
  float tone=clamp(max(K*(.45+.55*below),S*S*.42+S*.30)+(n-.5)*.34+(f-.5)*.16-(1.-solid)*.12,0.,1.);
  vec3 mc=mix(vec3(.235,.158,.092),vec3(.108,.067,.037),smoothstep(.02,.42,tone)); mc=mix(mc,vec3(.064,.0385,.0215),smoothstep(.36,.76,tone)); mc=mix(mc,vec3(.036,.0213,.0122),smoothstep(.74,1.,tone)); mc*=(.80+.40*f)*mix(1.,.74,uDirtWet);
  diffuseColor.rgb=mix(diffuseColor.rgb,mc,gDirt); roughnessFactor=mix(roughnessFactor,mix(.95,.40+.25*f,uDirtWet),gDirt); metalnessFactor*=1.-gDirt; ${o.glass ? 'diffuseColor.a=mix(diffuseColor.a,1.,gDirt*.97);' : ''}
  gDirtF=1.-smoothstep(.0012,.0045,fw); gDirtH=(sp*.0011+pt*(.0009+.0016*S)*(.5+f)+ck*(.0008+.0042*K)*(.35+.65*f+.5*n)); }
${DROPS} }`;
const FN = `if(gDirt>.02&&gDirtF>.01){ vec3 dX=dFdx(-vViewPosition),dY=dFdy(-vViewPosition); vec3 r1=cross(dY,normal),r2=cross(normal,dX); float dt_=dot(dX,r1)*faceDirection; vec2 dH=vec2(dFdx(gDirtH),dFdy(gDirtH))*gDirtF; vec3 gr=sign(dt_)*(dH.x*r1+dH.y*r2); normal=normalize(abs(dt_)*normal-gr); } if(gDropA>.01){ vec3 dX=dFdx(-vViewPosition),dY=dFdy(-vViewPosition); vec3 r1=cross(dY,normal),r2=cross(normal,dX); float dt_=dot(dX,r1)*faceDirection; vec3 gr=sign(dt_)*(dFdx(gDropH)*r1+dFdy(gDropH)*r2); normal=normalize(abs(dt_)*normal-gr); }`;

export class Dirt {
  constructor(o) {
    Object.assign(this, o); this.A = new Float32Array(N * C); this.B = new Uint8Array(N * C); this.tex = new THREE.DataTexture(this.B, W, N * 2 / W, THREE.RGBAFormat, THREE.UnsignedByteType); this.tex.needsUpdate = true;
    this.H = new Float32Array(N); this.HB = new Uint8Array(128 * 64); this.ht = new THREE.DataTexture(this.HB, 128, 64, THREE.RedFormat, THREE.UnsignedByteType); this.ht.needsUpdate = true; this.uni = { uWetT: { value: this.ht }, uAirB: { value: new THREE.Vector2() }, uDropT: U.uTime, uDirt: { value: this.tex }, uDirtWet: { value: 0 }, uDirtN: U.uNoise }; this.done = new WeakSet(); this.stash = new Map(); this.loose = LOOSE; this.n = 0; this.on = false; this.t = this.up = this.saveT = 0; this.wet = 0; this.stat = { drops: 0, hits: 0 };
  }

  /** teach a material to show mud. Whatever else has been done to the material stays */
  patch(m, o = {}) {
    if (this.done.has(m)) return m; this.done.add(m); const before = m.onBeforeCompile, was = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''; const uni = this.uni; o.glass ??= m.transparent;
    m.onBeforeCompile = (s, r) => { before?.call(m, s, r); Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VH).replace('#include <project_vertex>', VB + '\n#include <project_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FH).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + FB(o)).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FN).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=1.-gDirt*.93;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat*=1.-gDirt;\n#endif\n#ifdef USE_IRIDESCENCE\n material.iridescence*=1.-gDirt;\n#endif'); };
    m.customProgramCacheKey = () => 'dirt' + (o.glass ? 'g' : '') + (o.tire ? 't' : '') + was; m.needsUpdate = true; return m;
  }

  // ---------------- the car and its bricks ----------------
  /** a car (or a new set of parts) has been put on: give each brick back the mud it had */
  bind(car, id) {
    this.car = car; this.id = id; const L = car.pieces, n = this.n = L.length; if (n + 1 + 4 * PER > LOOSE) console.warn('too many bricks for the dirt table', n); this.A.fill(0, 0, LOOSE * C); this.H.fill(0, 0, LOOSE); this.base = n + 1; this.grid = null; this.cov = new Uint8Array(n);
    const F = this.box = new Float32Array(n * 6), seen = new Map(), K = this.keys = []; this.area = new Float32Array(n * 3);
    for (const p of L) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const s of p.subs) { const a = s.pos; for (let i = 0; i < a.length; i++) { const k = i % 3; if (a[i] < b[k]) b[k] = a[i]; if (a[i] > b[k + 3]) b[k + 3] = a[i]; } } F.set(b, p.i * 6); const x = Math.max(.012, b[3] - b[0]), y = Math.max(.012, b[4] - b[1]), z = Math.max(.012, b[5] - b[2]); this.area[p.i * 3] = y * z; this.area[p.i * 3 + 1] = x * z; this.area[p.i * 3 + 2] = x * y;
      let k = p.a + ':' + p.n + '|' + Math.round(p.p0[0] * 40) + ',' + Math.round(p.p0[1] * 40) + ',' + Math.round(p.p0[2] * 40); const c = seen.get(k) || 0; seen.set(k, c + 1); if (c) k += '#' + c; K[p.i] = hash(k); }
    for (let w = 0; w < 4; w++) for (let j = 0; j < PER; j++) K[n + w * PER + j] = hash('wheel' + w + '/' + j);
    this.lo = Math.min(...L.map(p => F[p.i * 6 + 1])); let m = this.stash.get(id); if (!m) { m = this.read(id); this.stash.set(id, m); } this.on = false; if (m.size) for (let i = 0; i < K.length; i++) { const v = m.get(K[i]); if (v) { this.A.set(v, (i + 1) * C); this.on = true; } } this.changed = true; this.send();
  }
  /** remember what is on the car now, by brick, before its parts change or another car comes in */
  leave() { if (this.id === undefined) return; const m = this.stash.get(this.id) || new Map(), A = this.A; for (let i = 0; i < this.keys.length; i++) { const o = (i + 1) * C; let s = 0; for (let k = 0; k < 7; k++) s += A[o + k]; if (s > .004) m.set(this.keys[i], A.slice(o, o + C)); else m.delete(this.keys[i]); } this.stash.set(this.id, m); }
  read(id) { const m = new Map(); try { const s = localStorage.getItem('wreckworks.mud.' + id); if (s) { const b = atob(s), D = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) D[i] = b.charCodeAt(i); const dv = new DataView(D.buffer); for (let o = 0; o + 12 <= D.length; o += 12) { const v = new Float32Array(C); for (let k = 0; k < C; k++) v[k] = D[o + 4 + k] / 255; m.set(dv.getUint32(o), v); } } } catch {} return m; }
  /** twelve bytes for each dirty brick */
  save() { if (this.id === undefined || !this.unsaved) return; this.unsaved = false; this.leave(); const m = this.stash.get(this.id), key = 'wreckworks.mud.' + this.id; try { if (!m.size) { localStorage.removeItem(key); return; } const D = new Uint8Array(m.size * 12), dv = new DataView(D.buffer); let o = 0; for (const [k, v] of m) { dv.setUint32(o, k); for (let i = 0; i < C; i++) D[o + 4 + i] = Math.round(clamp(v[i], 0, 1) * 255); o += 12; } let s = ''; for (let i = 0; i < D.length; i += 4096) s += String.fromCharCode(...D.subarray(i, i + 4096)); localStorage.setItem(key, btoa(s)); } catch {} }
  /** new bricks are clean bricks: anything lost or bent in a crash is replaced, the rest keeps its mud */
  repaired() { if (!this.car) return; for (const p of this.car.pieces) if (!p.on || p.moved > .02) this.A.fill(0, (p.i + 1) * C, (p.i + 2) * C); this.car.wheels.forEach((w, i) => { if (w.gone || w.tireOff) this.A.fill(0, (this.base + i * PER) * C, (this.base + (i + 1) * PER) * C); }); this.changed = true; }
  clear() { this.A.fill(0, 0, LOOSE * C); this.on = false; this.wet = 0; this.changed = this.unsaved = true; this.stash.get(this.id)?.clear(); this.send(); }
  /** a brick has come off: it takes its mud along. Gives the slot it now uses */
  drop(p) { const s = this.loose; this.loose = s + 1 >= N ? LOOSE : s + 1; this.A.copyWithin(s * C, (p.i + 1) * C, (p.i + 2) * C); this.H[s] = this.H[p.i + 1]; this.changed = this.damp = true; return s; }
  level(i) { const o = (i + 1) * C, A = this.A; return Math.max(A[o + SOAK], (A[o] + A[o + 1] + A[o + 2] + A[o + 3] + A[o + 4] + A[o + 5]) / 4.2); }
  /** share of the car's outside that is covered, 0 to 1 */
  total() { let s = 0, n = 0; for (const p of this.car.pieces) if (p.body && !p.plate) { const o = (p.i + 1) * C, A = this.A; s += Math.max(A[o], A[o + 1], A[o + 2], A[o + 3], A[o + 4], A[o + 5], A[o + 6]); n++; } return n ? s / n : 0; }

  // ---------------- under the mud ----------------
  /** what part of each brick is below the surface of the mud or the water, and for how long */
  submerge(field, dt, speed) {
    const car = this.car, M = car.inner.matrixWorld, e = M.elements, up = Math.max(.3, e[5]), x0 = -2.75, z0 = -1.15, NX_ = 12, NZ_ = 6, dx = 5.5 / (NX_ - 1), dz = 2.3 / (NZ_ - 1), G = this.g ||= new Float32Array(NX_ * NZ_ * 3); let top = -9; const L = field.land;
    for (let j = 0; j < NZ_; j++) for (let i = 0; i < NX_; i++) { const x = x0 + i * dx, z = z0 + j * dz, y = .2, wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14], g = field.y(wx, wz), o = (j * NX_ + i) * 3; G[o] = G[o + 1] = -9; G[o + 2] = 0; if (g === null) continue; const u = wx - field.ox, v = wz - field.oz, m = L.sample(L.M, u, v), w = clamp(L.sample(L.W, u, v) + .2 * field.env.G.wet, 0, 1), k = ss(.03, .09, m) * ss(.22, .5, w); if (k > .05) { G[o] = y + (g - wy) / up; G[o + 2] = k * (.5 + .5 * w); } const wa = field.waterAt(wx, wz); if (wa > g) G[o + 1] = y + (wa - wy) / up; top = Math.max(top, G[o], G[o + 1]); }
    if (top < this.lo) return; const A = this.A, B = this.box, sus = car.wheels.map(w => w.root.position.y - w.home.y), go = .55 + .45 * Math.min(1, Math.abs(speed) / 2); let any = false;
    const at = (x, z, k) => { const a = clamp((x - x0) / dx, 0, NX_ - 1.001), b = clamp((z - z0) / dz, 0, NZ_ - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, o = (j * NX_ + i) * 3 + k, q = NX_ * 3; return (G[o] * (1 - s) + G[o + 3] * s) * (1 - t) + (G[o + q] * (1 - s) + G[o + q + 3] * s) * t; };
    const under = (o, x, z, y, h) => { const lm = at(x, z, 0), lw = at(x, z, 1), fm = clamp((lm + .012 - y) / h, 0, 1), fw = clamp((lw - y) / h, 0, 1); if (fm > 0) { const k = at(x, z, 2) || .6, r = dt * fm * go * k; A[o + SOAK] = Math.min(1, A[o + SOAK] + r * .075); if (fm > A[o + LINE]) A[o + LINE] = Math.min(1, A[o + LINE] + dt * 1.6 * (fm - A[o + LINE]) + .02); for (let f = 0; f < 6; f++) if (A[o + f] < fm) A[o + f] = Math.min(1, A[o + f] + r * (f === NY ? .10 : .04) * fm); any = true; }
      if (fw > 0) { this.H[o / C] = 1; this.damp = any = true; if (at(x, z, 2) < .12) { const c = dt * fw * (.02 + .05 * Math.min(1, Math.abs(speed) / 4)); for (let f = 0; f < 7; f++) A[o + f] = Math.max(0, A[o + f] - c * (1.2 - A[o + f])); return; } const r = dt * fw * go; if (A[o + SOAK] < .80) A[o + SOAK] = Math.min(.80, A[o + SOAK] + r * (A[o + SOAK] < .45 ? .035 : .014)); if (fw > A[o + LINE]) A[o + LINE] = Math.min(1, A[o + LINE] + dt * 1.6 * (fw - A[o + LINE]) + .02); for (let f = 0; f < 6; f++) if (A[o + f] < .4 * fw) A[o + f] += r * .03; any = true; } };
    for (const p of car.pieces) { if (!p.on) continue; const b = p.i * 6, s = p.hk.charCodeAt(0) === 115 && p.hk.startsWith('susp') ? sus[+p.hk[4]] * .6 : 0, y = B[b + 1] + s; if (y > top + .02) continue; under((p.i + 1) * C, p.p0[0], p.p0[2], y, Math.max(.02, B[b + 4] - B[b + 1])); }
    const wk = car.body.wk || 1; car.wheels.forEach((w, i) => { if (w.gone) return; const c = w.root.position; for (let k = 0; k < SEC; k++) { const a = (k + .5) / SEC * 6.2832 - Math.PI + w.U.uSpin.value * -1, x = c.x + Math.cos(a) * .3 * wk, y = c.y + Math.sin(a) * .3 * wk; for (const j of [k, k + SEC]) { const o = (this.base + i * PER + j) * C, q = j < SEC ? .7 : 1; under(o, x + (j < SEC ? (c.x - x) * .35 : 0), c.z, j < SEC ? c.y + (y - c.y) * q - .06 : y - .06, .12); A[o + LINE] = 1; } } });
    if (any) { this.on = this.changed = this.unsaved = true; this.wet = Math.min(1, this.wet + dt * .8); }
  }

  // ---------------- thrown mud ----------------
  /** which brick fills each small cell of the space the car takes up. Body bricks are entered last, so they win over the plates behind them */
  voxels() {
    let x0 = 9, y0 = 9, z0 = 9, x1 = -9, y1 = -9, z1 = -9; const B = this.box; for (let i = 0; i < this.n; i++) { x0 = Math.min(x0, B[i * 6]); y0 = Math.min(y0, B[i * 6 + 1]); z0 = Math.min(z0, B[i * 6 + 2]); x1 = Math.max(x1, B[i * 6 + 3]); y1 = Math.max(y1, B[i * 6 + 4]); z1 = Math.max(z1, B[i * 6 + 5]); }
    const g = this.grid = { x: x0 - CS, y: y0 - CS, z: z0 - CS, nx: Math.ceil((x1 - x0) / CS) + 3, ny: Math.ceil((y1 - y0) / CS) + 3, nz: Math.ceil((z1 - z0) / CS) + 3 }; g.d = new Uint16Array(g.nx * g.ny * g.nz); const list = [...this.car.pieces].filter(p => !/^susp/.test(p.hk)).sort((a, b) => (a.body && !a.plate) - (b.body && !b.plate)); const d = g.d, k = 1 / CS;
    for (const p of list) for (const s of p.subs) { const a = s.pos, I = s.idx; for (let t = 0; t < I.length; t += 3) { const i = I[t] * 3, j = I[t + 1] * 3, l = I[t + 2] * 3, ax = a[i], ay = a[i + 1], az = a[i + 2], ux = a[j] - ax, uy = a[j + 1] - ay, uz = a[j + 2] - az, vx = a[l] - ax, vy = a[l + 1] - ay, vz = a[l + 2] - az, m = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz), Math.abs(vx), Math.abs(vy), Math.abs(vz)); if (m < .006 && t % 9) continue; const n = Math.max(1, Math.ceil(m / (CS * .8))); for (let q = 0; q <= n; q++) for (let r = 0; r <= n - q; r++) { const e = q / n, f = r / n; d[((((ay + uy * e + vy * f - g.y) * k) | 0) * g.nz + (((az + uz * e + vz * f - g.z) * k) | 0)) * g.nx + (((ax + ux * e + vx * f - g.x) * k) | 0)] = p.i + 1; } } }
    return g;
  }
  /** which sides of a brick lie against another one. Mud packs into those seams along with the face next to them */
  cover(i) { let v = this.cov[i]; if (v) return v; v = 64; const g = this.grid, B = this.box, o = i * 6, k = 1 / CS; for (let f = 0; f < 6; f++) { const c = [(B[o] + B[o + 3]) / 2, (B[o + 1] + B[o + 4]) / 2, (B[o + 2] + B[o + 5]) / 2], ax = f >> 1; c[ax] = f & 1 ? B[o + ax] - CS * .6 : B[o + ax + 3] + CS * .6; const q = this.cell(Math.floor((c[0] - g.x) * k), Math.floor((c[1] - g.y) * k), Math.floor((c[2] - g.z) * k)); if (q && q !== i + 1) v |= 1 << f; } return this.cov[i] = v; }
  cell(x, y, z) { const g = this.grid; return x < 0 || y < 0 || z < 0 || x >= g.nx || y >= g.ny || z >= g.nz ? 0 : g.d[(y * g.nz + z) * g.nx + x]; }
  add(id, f, a) { const o = id * C + f, A = this.A; A[o] = Math.min(1, A[o] + a * (1 - A[o] * .72)); }
  /** follow one drop from where it leaves until it meets a brick, and leave it there: a mark on the face it struck, smaller ones around it */
  trace(x, y, z, vx, vy, vz, m, wind, pull, floor) {
    const g = this.grid || this.voxels(), k = 1 / CS, P = this.car.pieces, drag = rnd(.7, 2.6); let cx = Math.floor((x - g.x) * k), cy = Math.floor((y - g.y) * k), cz = Math.floor((z - g.z) * k), t = 0; this.stat.drops++;
    for (let s = 0; s < 150; s++) {
      const v = Math.hypot(vx, vy, vz), h = Math.min(.03, CS * .8 / (v + .01)); vx += (wind - vx) * drag * h; vy += (-9.81 - vy * drag * .5) * h; vz += (-vz * drag - Math.sign(z) * pull) * h; x += vx * h; y += vy * h; z += vz * h; t += h; if (y < floor || x < -3.4 || x > 3.2 || t > 1.7) return null;
      const nx = Math.floor((x - g.x) * k), ny = Math.floor((y - g.y) * k), nz = Math.floor((z - g.z) * k); if (nx === cx && ny === cy && nz === cz) continue; const id = this.cell(nx, ny, nz);
      if (id && P[id - 1].on) {
        // the face: the side of the cell the drop came in by, as long as nothing covers that side
        const c = []; if (nx !== cx && !this.cell(nx - Math.sign(nx - cx), ny, nz)) c.push([Math.abs(vx), vx > 0 ? NX : PX]); if (ny !== cy && !this.cell(nx, ny - Math.sign(ny - cy), nz)) c.push([Math.abs(vy), vy > 0 ? NY : PY]); if (nz !== cz && !this.cell(nx, ny, nz - Math.sign(nz - cz))) c.push([Math.abs(vz), vz > 0 ? NZ : PZ]); if (!c.length) { cx = nx; cy = ny; cz = nz; if (Math.random() < .4) continue; c.push(nz === cz && nx !== cx ? [1, vx > 0 ? NX : PX] : [1, vz > 0 ? NZ : PZ]); } c.sort((a, b) => b[0] - a[0]); const f = c[0][1], ax = f >> 1, ar = this.area[(id - 1) * 3 + ax], a = clamp(.0009 * m / Math.max(.0012, ar), .005, .12);
        this.add(id, f, a); for (let o = 0; o < 7; o++) { const u = (Math.random() * 7 | 0) - 3, w = (Math.random() * 7 | 0) - 3, q = ax === 0 ? this.cell(nx, ny + u, nz + w) : ax === 1 ? this.cell(nx + u, ny, nz + w) : this.cell(nx + u, ny + w, nz); if (q && q !== id && P[q - 1].on) this.add(q, f, clamp(.0006 * m / Math.max(.0012, this.area[(q - 1) * 3 + ax]), .003, .06)); } const cv = this.cover(id - 1); for (let q = 0; q < 6; q++) if (q >> 1 !== ax) this.add(id, q, a * (cv >> q & 1 ? .45 : .05));
        if (this.by) { const q = P[id - 1].a + "xXyYzZ"[f]; this.by[q] = (this.by[q] || 0) + 1; } this.stat.hits++; this.on = this.changed = this.unsaved = true; return { t, id, f };
      } cx = nx; cy = ny; cz = nz;
    } return null;
  }
  /** mud leaving the turning tread of wheel i. go: how hard it is being thrown; the rest comes from the tire itself */
  fling(i, q) {
    const w = this.car?.wheels[i]; if (!w || w.gone) return; const size = (q.R / .34) ** 2 * (q.hw / .13), n = (q.go + Math.max(0, Math.abs(q.om) * q.R - 1.5) * .7 * q.soft) * size * q.load * q.dt * (this.low ? 2.6 : 5.2), k = Math.min(9, Math.floor(n) + (Math.random() < n % 1 ? 1 : 0)); if (!k) return; const c = w.root.position, sg = Math.sign(q.om) || 1, V0 = Math.min(26, Math.abs(q.om) * q.R), wind = -q.vx * .75, m = this.low ? 2 : 1; this.wet = Math.min(1, this.wet + q.dt * .25 * q.wet);
    for (let j = 0; j < k; j++) { const a = .12 + Math.random() ** 1.7 * 2.3, s = V0 * rnd(.45, 1.02), out = Math.random() < .55, o = out ? w.side * rnd(.75, 1.05) : rnd(-1, 1), x = c.x - sg * Math.sin(a) * q.R * 1.02, y = c.y - Math.cos(a) * q.R * 1.02, z = c.z + o * q.hw, vx = -sg * Math.cos(a) * s * (out ? .8 : 1), vy = Math.sin(a) * s * (out ? rnd(.35, 1) : 1) + (out ? rnd(0, 2.8) : 0), vz = out ? w.side * (.4 + rnd(.04, .30) * s) : (o * .16 + rnd(-.17, .17)) * s, big = Math.random() ** 3 * 3 + .5; const hit = this.trace(x, y, z, vx, vy, vz, big * m * (.7 + .5 * q.wet), wind, out ? rnd(3, 17) + Math.abs(q.vx) * .8 : rnd(0, 5), c.y - q.R);
      if (this.chunk && Math.random() < (this.low ? .12 : .35)) this.fly(x, y, z, vx, vy, vz, big, hit ? hit.t : 1.2 + Math.random()); }
    // the wheel itself: spatter on the rim and sidewall, a little more on one part than another
    for (let j = 0; j < 2; j++) { const s = Math.random() * SEC | 0, b = this.base + i * PER, f = Math.random() < .7 ? (w.side > 0 ? PZ : NZ) : (w.side > 0 ? NZ : PZ), a = q.go * q.dt * .010 * size * q.load; this.add(b + s, f, a); this.add(b + s + SEC, f, a * 1.5); if (j) { for (const r of [PX, NX, PY, NY]) this.add(b + s, r, a * .5); this.add(b + SEC * 2, f, a * .4); } } this.on = this.changed = true;
  }
  /** the same drop, seen in the world */
  fly(x, y, z, vx, vy, vz, r, life) { const M = this.car.inner.matrixWorld, p = V(x, y, z).applyMatrix4(M), v = V(vx, vy, vz).transformDirection(M).multiplyScalar(Math.hypot(vx, vy, vz)).add(this.vel()); this.chunk(p, v, .004 + r * .007, life); }
  /** water thrown up where the body or a wheel ploughs into a pool: brown, thinner than mud. p in the world */
  spray(p, k, vx, n) { const c = this.car; if (!c) return; const q = p.clone().applyMatrix4(this.inv ||= new THREE.Matrix4()); if (!(q.x > -3.2 && q.x < 3.2)) return; for (let j = 0; j < n; j++) { const s = Math.sign(q.z) || 1, a = rnd(.5, 1.4), v = 2.2 + Math.abs(vx) * .5; this.trace(q.x + rnd(-.2, .2), Math.max(this.lo + .05, q.y) + rnd(0, .1), q.z + s * rnd(-.05, .3), rnd(-.3, .5) * v, Math.sin(a) * v * rnd(.6, 1.2), s * rnd(-.3, .5) * v, k * rnd(.4, 1.6), -vx * .8, rnd(2, 10 + Math.abs(vx)), -1); } }

  // ---------------- water ----------------
  /** a jet from o along d (world). Cleans the bricks it reaches, thick mud slowly, and carries some of it down. Gives where it lands */
  jet(o, d, r, dt, power = 1) {
    const M = this.inv2 ||= new THREE.Matrix4(); M.copy(this.car.inner.matrixWorld).invert(); const a = o.clone().applyMatrix4(M), v = d.clone().transformDirection(M), g = this.grid || this.voxels(), P = this.car.pieces, k = 1 / CS; let hit = null, T = 1e9; const wk = this.car.body.wk || 1;
    for (let t = 0; t < 14; t += CS * .5) { const x = Math.floor((a.x + v.x * t - g.x) * k), y = Math.floor((a.y + v.y * t - g.y) * k), z = Math.floor((a.z + v.z * t - g.z) * k), id = this.cell(x, y, z); if (id && P[id - 1].on) { hit = { id, p: V(a.x + v.x * t, a.y + v.y * t, a.z + v.z * t) }; T = t; break; } }
    this.car.wheels.forEach((w, i) => { if (w.gone) return; const c = w.root.position, R = .36 * wk, H = .16 * wk; for (const f of [1, -1]) { const zf = c.z + f * H; if (Math.sign(v.z) !== -f || Math.abs(v.z) < .05) continue; const t = (zf - a.z) / v.z, x = a.x + v.x * t - c.x, y = a.y + v.y * t - c.y; if (t > 0 && t < T && Math.hypot(x, y) < R) { T = t; hit = { w: i, p: V(x + c.x, y + c.y, zf) }; } } });
    if (!hit) return null; const A = this.A, B = this.box, h = hit.p, R = r; let was = 0; const rub = (q, s) => { const e = A[q]; if (e <= 0) return 0; const u = Math.min(e, dt * power * s * (.10 + 1.25 * (1 - e) ** 1.4)); A[q] = e - u < .004 ? 0 : e - u; return u; };
    for (const p of P) { const b = p.i * 6, x = clamp(h.x, B[b], B[b + 3]) - h.x, y = clamp(h.y, B[b + 1], B[b + 4]) - h.y, z = clamp(h.z, B[b + 2], B[b + 5]) - h.z, D = Math.hypot(x, y, z), o = (p.i + 1) * C; if (D < R) { const s = 1 - (D / R) ** 2 * .8; this.H[p.i + 1] = 1; this.damp = true; let u = rub(o + SOAK, s); for (let f = 0; f < 6; f++) { const n = f >> 1 === 0 ? v.x : f >> 1 === 1 ? v.y : v.z, face = (f & 1 ? n : -n); u += rub(o + f, s * (.35 + .65 * clamp(face * 1.6 + .2, 0, 1))) * .4; } was += u; if (A[o + SOAK] === 0) A[o + LINE] = 0; } else if (Math.abs(x) < .10 && Math.abs(z) < .10 && y < 0 && y > -.9 && Math.hypot(x, z) < .11) { const s = .22 * (1 + y); this.H[p.i + 1] = Math.min(1, this.H[p.i + 1] + dt * 3 * s); for (let f = 0; f < 7; f++) rub(o + f, f === SOAK ? s * .6 : s); } }
    // brown water runs down over what is below
    if (was > .0004) { for (let j = 0; j < 3; j++) { let y = Math.floor((h.y - g.y) * k) - 2 - (Math.random() * 7 | 0); const x = Math.floor((h.x + rnd(-R, R) * .6 - g.x) * k), z = Math.floor((h.z - g.z) * k); for (let q = 0; q < 3; q++) for (const s of [0, 1, -1]) { const id = this.cell(x, y - q, z + s); if (id && P[id - 1].on && this.level(id - 1) < .22) { this.add(id, Math.abs(v.z) > Math.abs(v.x) ? (v.z > 0 ? NZ : PZ) : (v.x > 0 ? NX : PX), Math.min(.03, was * .12)); q = 9; break; } } } }
    this.car.wheels.forEach((w, i) => { const c = w.root.position, D = Math.hypot(h.x - c.x, h.y - c.y); if (D > .36 * wk + R || Math.abs(h.z - c.z) > .4) return; for (let s = 0; s < SEC; s++) { const an = (s + .5) / SEC * 6.2832 - Math.PI + w.U.uSpin.value * -1, dd = Math.hypot(c.x + Math.cos(an) * .24 * wk - h.x, c.y + Math.sin(an) * .24 * wk - h.y); if (dd > R + .1) continue; const q = 1 - .7 * dd / (R + .1); this.H[this.base + i * PER + s] = this.H[this.base + i * PER + s + SEC] = 1; for (const b of [s, s + SEC, SEC * 2]) for (let f = 0; f < 7; f++) was += rub((this.base + i * PER + b) * C + f, q) * .1; } this.clog?.(i, dt * power * .5); });
    this.wet = Math.min(1, this.wet + dt); this.changed = this.unsaved = true; return { p: h.applyMatrix4(this.car.inner.matrixWorld), took: was, id: hit.id };
  }
  /** a rinse over the whole car, from the roof down: k runs 0 to 1 */
  rinse(dt, k) { const A = this.A, B = this.box, y0 = 1.9 - k * 2.6; let left = 0; const go = (o, y) => { const s = clamp((y - y0) * 1.6, 0, 1); let m = 0; this.H[o / C] = Math.max(this.H[o / C], s); for (let f = 0; f < 7; f++) { const e = A[o + f]; if (e > 0) { A[o + f] = Math.max(0, e - dt * s * (.12 + .95 * (1 - e))); m = Math.max(m, A[o + f]); } } if (A[o + SOAK] === 0) A[o + LINE] = 0; left = Math.max(left, m); }; for (const p of this.car.pieces) go((p.i + 1) * C, B[p.i * 6 + 4]); for (let i = 0; i < 4 * PER; i++) go((this.base + i) * C, .4); for (let i = 0; i < 4; i++) this.clog?.(i, dt * .7 * k); this.wet = 1; this.changed = this.unsaved = this.damp = true; if (!left) this.on = false; return left; }

  // ---------------- drying off ----------------
  /** each brick dries by itself: wind and speed help, seams hold on to it, and what runs off wets the brick below. rain wets the lot */
  dry(dt, speed, accel, rain, wind) {
    const a = this.uni.uAirB.value; a.x += (clamp(speed * .11 + accel * .16 + wind * .05, -3, 3) - a.x) * Math.min(1, dt * 2); if (rain > .05) { const H = this.H; for (const p of this.car.pieces) if (p.body && Math.random() < dt * rain * 1.6) H[p.i + 1] = Math.min(.85, H[p.i + 1] + .3); this.damp = true; }
    if (!this.damp || (this.dt_ = (this.dt_ || 0) + dt) < .2) return; dt = this.dt_; this.dt_ = 0; const H = this.H, P = this.car.pieces, B = this.box, g = this.grid || (this.damp && this.voxels()), k = 1 / CS, base = dt * (.010 + Math.abs(speed) * .0011 + wind * .0008); let any = false;
    for (const p of P) { const i = p.i + 1, w = H[i]; if (!w) continue; let v = this.cov[p.i]; const held = v && v & 63 ? .55 : 1; let n = w - base * held * (.55 + w); if (n > .45 && Math.random() < .25) { const o = p.i * 6, id = this.cell(Math.floor(((B[o] + B[o + 3]) / 2 - Math.max(0, speed) * .004 - g.x) * k), Math.floor((B[o + 1] - CS * .7 - g.y) * k), Math.floor(((B[o + 2] + B[o + 5]) / 2 - g.z) * k)); if (id && id !== i && H[id] < n) { H[id] = Math.min(1, H[id] + .06); n -= .04; } } H[i] = n < .015 ? 0 : n; any = true; }
    for (let i = this.base; i < this.base + 4 * PER; i++) if (H[i]) { H[i] = Math.max(0, H[i] - dt * (.012 + Math.abs(speed) * .03)); any = true; } if (this.loose !== LOOSE) for (let i = LOOSE; i < N; i++) if (H[i]) { H[i] = Math.max(0, H[i] - dt * .02); any = true; }
    for (let i = 0; i < N; i++) this.HB[i] = H[i] * 255; this.ht.needsUpdate = true; this.damp = any;
  }

  // ---------------- every frame ----------------
  step(dt, field, speed) { this.inv ||= new THREE.Matrix4(); this.car.inner.updateWorldMatrix(true, false); this.inv.copy(this.car.inner.matrixWorld).invert(); if (field && (this.t += dt) > .12) { this.submerge(field, this.t, speed); this.t = 0; } }
  frame(dt) { this.wet = Math.max(0, this.wet - dt / 110); this.uni.uDirtWet.value = Math.max(ss(0, .8, this.wet), U.uRain.value * .7); this.up += dt; if (this.changed && this.up > (this.low ? .16 : .09)) this.send(); if ((this.saveT += dt) > 15) { this.saveT = 0; this.save(); } }
  send() { this.up = 0; this.changed = false; const A = this.A, B = this.B, n = (this.base + 4 * PER) * C; const put = (a, b) => { for (let i = a; i < b; i++) B[i] = A[i] * 255 + .5; }; put(C, n); if (this.loose !== this.sent) { put(LOOSE * C, N * C); this.sent = this.loose; } this.tex.needsUpdate = true; }
}
/** slot of a wheel part's vertex: rims and tires are split into eight sectors */
export function wheelSlots(pos, kind, first) { const n = pos.length / 3, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) a[i * 2] = first + (kind === 'caliper' || kind === 'disc' ? SEC * 2 : (Math.floor((Math.atan2(pos[i * 3 + 1], pos[i * 3]) + Math.PI) / 6.28319 * SEC) % SEC) + (kind === 'tire' ? SEC : 0)); return a; }
export const WHEEL_SLOTS = PER;
function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return (h ^ h >>> 13) >>> 0; }
