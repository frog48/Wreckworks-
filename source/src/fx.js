// Smoke, sparks, skid marks and glass fragments. All are emitted from real vehicle state.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { U } from './env.js';
/** a block of cloudy noise that repeats in every direction: four sizes of soft lumps on top of each other */
function volume(n) {
  const A = new Float32Array(n * n * n); let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (const [c, a] of [[4, .5], [8, .27], [16, .15]]) { const G = Float32Array.from({ length: c * c * c }, r), s = Array.from({ length: n }, (_, i) => { const u = i / n * c, k = Math.floor(u), f = u - k; return [k, (k + 1) % c, f * f * (3 - 2 * f)]; }); for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = s[x], Y = s[y], Z = s[z], g = (a, b, d) => G[(d * c + b) * c + a], m = (d) => { const p = g(X[0], Y[0], d), o = g(X[0], Y[1], d); return (p + (g(X[1], Y[0], d) - p) * X[2]) * (1 - Y[2]) + (o + (g(X[1], Y[1], d) - o) * X[2]) * Y[2]; }; A[i] += a * (m(Z[0]) * (1 - Z[2]) + m(Z[1]) * Z[2]); } }
  let lo = 9, hi = -9; for (const v of A) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const D = new Uint8Array(A.length); for (let i = 0; i < A.length; i++) D[i] = Math.min(255, Math.max(0, (A[i] - lo) / (hi - lo) * 255)); const t = new THREE.Data3DTexture(D, n, n, n); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const rand = (a, b) => a + Math.random() * (b - a);

class Puffs {
  constructor(scene, n, additive, cap = 420) {
    this.n = n; this.k = 0; this.keep = 1; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.g = new THREE.BufferGeometry(); for (const [a, s] of [['position', 3], ['tone', 4], ['size', 2]]) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    this.u = { uScale: { value: 600 }, uLight: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 tone;attribute vec2 size;varying vec4 vT;varying float vS;uniform float uScale;void main(){vT=tone;vS=size.y;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(${cap.toFixed(1)},size.x*uScale/max(.3,-v.z));}`,
      fragmentShader: additive ? `varying vec4 vT;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vT.rgb,vT.a*smoothstep(1.,.1,d));\n#include <colorspace_fragment>\n}`
        : `varying vec4 vT;varying float vS;uniform float uLight;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float c=ns(q*5.+vS*17.)*.6+ns(q*11.+vS*31.)*.4;float a=smoothstep(1.,.25,d+c*.45)*vT.a;if(a<.004)discard;gl_FragColor=vec4(vT.rgb*uLight*(.82+.3*c-.25*q.y),a);\n#include <colorspace_fragment>\n}` });
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = 8; scene.add(this.o); if (!additive) this.solid(n);
  }
  /** the same puffs as real volumes: each is a ball of drifting density that the line of sight is marched through. Light from the sun is thinned by the
      smoke it has to cross first, so a puff is bright on the sunny side and dark behind, and it ends where it meets the road or a wall instead of being cut off */
  solid(n) {
    const low = n < 300, g = this.vg = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [a, s] of [['iP', 4], ['iT', 4], ['iS', 2]]) g.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; this.order = [];
    this.vu = { tD: { value: null }, uNF: { value: new THREE.Vector2(.1, 2700) }, uRes: { value: new THREE.Vector2(1, 1) }, uFwd: { value: new THREE.Vector3() }, uLight: this.u.uLight, uTime: U.uTime, uVol: { value: volume(low ? 32 : 48) }, uSunD: U.uSunD, uSunR: U.uSunR, uLampMap: U.uLampMap, uLampBox: U.uLampBox, uLampI: U.uLampI, uFarS: U.uFarS, uFarM: U.uFarM, uFarOn: U.uFarOn };
    this.vs = new THREE.Scene(); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.vu, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, vertexShader: `attribute vec4 iP,iT; attribute vec2 iS; varying vec4 vP,vT; varying vec2 vS; varying vec3 vW; varying float vSh; uniform sampler2D uFarS; uniform mat4 uFarM; uniform float uFarOn; void main(){ vSh=1.; if(uFarOn>.5){ vec4 q=uFarM*vec4(iP.xyz+vec3(0.,iP.w*.4,0.),1.); vec3 s=q.xyz*.5+.5; if(s.x>0.&&s.y>0.&&s.x<1.&&s.y<1.&&s.z<1.) vSh=step(s.z-.0012,textureLod(uFarS,s.xy,0.).r); } vP=iP; vT=iT; vS=iS; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 c=iP.xyz-cameraPosition; float d=length(c); vW=iP.xyz+(r*position.x+u*position.y)*iP.w*1.12*max(1.,d/max(d-iP.w,.35*iP.w)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); if(d<iP.w*.9){ gl_Position=vec4(position.xy,0.,1.); vec4 q=inverse(projectionMatrix*viewMatrix)*vec4(position.xy,1.,1.); vW=q.xyz/q.w; } }`,
      fragmentShader: `varying vec4 vP,vT; varying vec2 vS; varying vec3 vW; varying float vSh; uniform sampler2D tD,uLampMap; uniform vec2 uNF,uRes; uniform vec3 uFwd,uSunD,uSunR; uniform vec4 uLampBox; uniform float uLight,uTime,uLampI;
uniform highp sampler3D uVol; float n3(vec3 p){ return texture(uVol,p*.115+vS.x*vec3(3.1,7.7,1.3)).r*.68+texture(uVol,p.zxy*.29+vS.x).r*.32; }
void main(){ vec3 rd=normalize(vW-cameraPosition), oc=cameraPosition-vP.xyz; float R=vP.w,b=dot(oc,rd),h=b*b-dot(oc,oc)+R*R; if(h<=0.) discard; h=sqrt(h); float t0=max(-b-h,.12),t1=-b+h; float d=texture2D(tD,gl_FragCoord.xy/uRes).x*2.-1.; float z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x)); t1=min(t1,z/max(.1,dot(rd,uFwd))); if(t1<=t0) discard;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); const int N=${low ? 4 : 7}; float ds=(t1-t0)/float(N), T=1., tau=-log(1.-min(vT.a,.96))*2.1; vec3 S=vec3(0.); float mu=dot(rd,uSunD), ph=.55+.9*pow(clamp(mu,0.,1.),5.)+.25*(1.-abs(mu)); vec3 sun=uSunR/max(.25,max(uSunR.r,max(uSunR.g,uSunR.b)));
 for(int i=0;i<N;i++){ vec3 p=(cameraPosition+rd*(t0+(float(i)+j)*ds)-vP.xyz)/R; float r2=dot(p,p); float n=n3(p*(5.2+R*1.5)+vec3(0.,-uTime*.16,0.)); float den=smoothstep(.0,.34,1.-r2-smoothstep(.72,.30,n)*(.95+.35*vS.y))*(.35+1.15*n); if(den<.004) continue; float a=1.-exp(-den*tau*ds/R);
  float q=dot(p,uSunD), e=-q+sqrt(max(0.,q*q+1.-r2)); float n2=n3((p+uSunD*.30)*(5.2+R*1.5)+vec3(0.,-uTime*.16,0.)); float sh=exp(-e*tau*.55-max(0.,n2-n+.10)*4.2*min(tau,1.6)); float sky=.62+.38*p.y; vec3 L=mix(vec3(.20,.22,.26),vec3(.50,.52,.55),sky)*(.50+.50*smoothstep(.25,.7,n))+sun*sh*ph*1.10*vSh; vec3 I=vT.rgb*uLight*L; if(uLampI>.01){ vec3 w=vP.xyz+p*R; vec2 l=(w.xz-uLampBox.xy)/uLampBox.zw; if(l.x>0.&&l.y>0.&&l.x<1.&&l.y<1.) I+=vT.rgb*texture2D(uLampMap,l).rgb*uLampI*.55*exp(-w.y*w.y*.02); }
  S+=T*a*I; T*=1.-a; if(T<.02) break; }
 gl_FragColor=vec4(S,1.-T); }` })); m.frustumCulled = false; this.vs.add(m);
  }
  /** nearest last, so they lie over each other the right way round */
  pack(camera) {
    const L = this.order, c = camera.position, f = this.vu.uFwd.value.set(0, 0, -1).applyQuaternion(camera.quaternion); L.length = 0; const T = this.g.attributes.tone.array, S = this.g.attributes.size.array; this.p.forEach((q, i) => { if (q.life <= 0 || T[i * 4 + 3] < .004 || S[i * 2] <= 0) return; const dx = q.x - c.x, dy = q.y - c.y, dz = q.z - c.z, z = dx * f.x + dy * f.y + dz * f.z, r = S[i * 2] * .62; if (z < -r || z > (r > 4 ? 520 : 260)) return; q.dz = z; q.i = i; q.r_ = r; L.push(q); }); L.sort((a, b) => b.dz - a.dz);
    const A = this.vg.attributes, P = A.iP.array, C = A.iT.array, D = A.iS.array; L.forEach((q, k) => { P[k * 4] = q.x; P[k * 4 + 1] = q.y; P[k * 4 + 2] = q.z; P[k * 4 + 3] = q.r_; for (let e = 0; e < 4; e++) C[k * 4 + e] = T[q.i * 4 + e]; D[k * 2] = q.seed; D[k * 2 + 1] = 1 - q.life / q.max; }); for (const a of [A.iP, A.iT, A.iS]) a.needsUpdate = true; this.vg.instanceCount = L.length; return L.length;
  }
  add(p, v, o) { if (this.keep < 1 && Math.random() > this.keep) return; const q = this.p[this.k = (this.k + 1) % this.n]; Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, max: o.life, life: o.life, s0: o.s0, s1: o.s1, a: o.a, r: o.c[0], g: o.c[1], b: o.c[2], drag: o.drag ?? 1.6, up: o.up ?? .35, seed: Math.random() }); }
  update(dt) {
    const P = this.g.attributes.position.array, T = this.g.attributes.tone.array, S = this.g.attributes.size.array; this.live = 0;
    this.p.forEach((q, i) => {
      if (q.life <= 0) { S[i * 2] = 0; T[i * 4 + 3] = 0; return; } q.life -= dt; this.live++; const f = 1 - Math.max(0, q.life) / q.max, k = Math.exp(-q.drag * dt);
      q.vx *= k; q.vz *= k; q.vy = q.vy * k + q.up * dt; const wd = this.wind && q.up > 0 ? Math.min(1, f * 4) * dt : 0; q.x += q.vx * dt + (wd && this.wind.x * wd); q.y += q.vy * dt; q.z += q.vz * dt + (wd && this.wind.y * wd); if (q.y < .03) { q.y = .03; q.vy *= -.4; }
      P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z; T[i * 4] = q.r; T[i * 4 + 1] = q.g; T[i * 4 + 2] = q.b; T[i * 4 + 3] = q.a * Math.min(1, f * 9) * (1 - f) ** 1.3; S[i * 2] = q.s0 + (q.s1 - q.s0) * Math.sqrt(f); S[i * 2 + 1] = q.seed;
    });
    for (const a of Object.values(this.g.attributes)) a.needsUpdate = true;
  }
  clear() { this.p.forEach(q => q.life = 0); }
}

export class FX {
  constructor(scene, world, groups, low) {
    this.low = low;
    this.scene = scene; this.world = world; this.groups = groups;
    this.smoke = new Puffs(scene, low ? 240 : 800, false, low ? 170 : 420); this.sparks = new Puffs(scene, low ? 260 : 900, true);
    // skid marks: a ring buffer of quads laid on the road
    const N = this.N = 1600, g = this.sg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 16), 4));
    const idx = new Uint32Array(N * 6); for (let i = 0; i < N; i++) idx.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); this.sk = 0; this.last = [null, null, null, null];
    // glass fragments
    const F = this.F = low ? 260 : 900, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, -.35, .5, 0, -.3, .05, 0, .55, -.5, .16, -.35, .5, .16, -.3, .05, .16, .55]), 3)); tri.setIndex([0, 1, 2, 3, 5, 4, 0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5, 3]);
    this.fm = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ color: 0xa9c6cc, roughness: .08, metalness: .1, transparent: true, opacity: .78, flatShading: true, side: THREE.DoubleSide }), F); this.fm.frustumCulled = false; this.fm.count = 0; scene.add(this.fm); this.frag = [];
  }
  skid(i, p, side, width, a) {
    if (this.paw?.(i)) { this.last[i] = null; if (a > .02) this.cat.mark(i, p, side); return; }
    if (a <= .02) { this.last[i] = null; return; } const y = p.y + .008, pb = this.last[i]; if (pb) { const d = new THREE.Vector3().subVectors(p, pb.p).setY(0); if (d.lengthSq() < .0196) return; d.normalize(); side = new THREE.Vector3(-d.z, 0, d.x); } const l = new THREE.Vector3(p.x - side.x * width / 2, y, p.z - side.z * width / 2), r = new THREE.Vector3(p.x + side.x * width / 2, y, p.z + side.z * width / 2), b = this.last[i];
    if (b && b.p.distanceTo(p) < 2.2) { const k = this.sk = (this.sk + 1) % this.N, P = this.sg.attributes.position, C = this.sg.attributes.color; [b.l, b.r, l, r].forEach((v, j) => { P.setXYZ(k * 4 + j, v.x, v.y, v.z); C.setXYZW(k * 4 + j, .02, .02, .022, j < 2 ? b.a : a); }); P.needsUpdate = C.needsUpdate = true; }
    this.last[i] = { p: p.clone(), l, r, a };
  }
  /** the pane's own triangles become fragments */
  shatter(sh, ctx) {
    const area = t => new THREE.Vector3().subVectors(t[1], t[0]).cross(new THREE.Vector3().subVectors(t[2], t[0])).length() / 2, A = sh.tris.map(area), sum = A.reduce((a, b) => a + b, 0), n = Math.min(210, Math.round(90 + sum * 95)) * (this.low ? .4 : 1) | 0;
    const w = p => p.clone().setY(p.y - .5).applyQuaternion(ctx.q).add(ctx.pos), hub = w(sh.at);
    for (let k = 0; k < n; k++) {
      let r = Math.random() * sum, i = 0; while (i < A.length - 1 && (r -= A[i]) > 0) i++; let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const t = sh.tris[i], p = w(t[0].clone().addScaledVector(t[1].clone().sub(t[0]), u).addScaledVector(t[2].clone().sub(t[0]), v)), away = p.clone().sub(hub), d = away.length(); away.normalize();
      const push = Math.min(3.2, sh.load * .11) * Math.exp(-d * 1.4), vel = ctx.vel.clone().multiplyScalar(rand(.55, .95)).addScaledVector(away, push * rand(.3, 1)).add(new THREE.Vector3(rand(-.8, .8), rand(-.2, 1.1), rand(-.8, .8)));
      const f = { p, v: vel, q: new THREE.Quaternion().random(), w: new THREE.Vector3(rand(-14, 14), rand(-14, 14), rand(-14, 14)), s: rand(.012, .038) * (Math.random() < .08 ? 1.5 : 1), rest: 0, still: false };
      if (this.frag.length >= this.F) this.frag.shift(); this.frag.push(f);
    }
  }
  spark(p, v, n = 4) { for (let i = 0; i < n; i++) this.sparks.add(p, { x: v.x * .5 + rand(-2, 2), y: rand(.6, 3), z: v.z * .5 + rand(-2, 2) }, { life: rand(.15, .5), s0: .05, s1: .015, a: 1, c: [1, .62, .2], drag: .6, up: -9 }); }
  step(dt) {
    const dq = new THREE.Quaternion(), e = new THREE.Vector3();
    this.ftk = (this.ftk || 0) + 1; let k = 0; for (const f of this.frag) {
      if (f.still) { f.rest += dt; continue; } f.v.y -= 9.81 * dt; const look = (k++ + this.ftk) % 4 === 0 || f.near, L = f.v.length() * dt * (look ? 4 : 1);      // splinters take turns feeling for walls, four steps ahead
      if (!look) f.p.addScaledVector(f.v, dt); else if (L > 1e-5) { f.near = 0; const h = this.world.castRayAndGetNormal(new RAPIER.Ray(f.p, f.v.clone().normalize()), L + .012, true, undefined, this.groups);
        if (h && h.timeOfImpact > L / (look ? 4 : 1) + .012) { f.p.addScaledVector(f.v, dt); f.near = 1; } else if (h) { const n = e.copy(h.normal), vn = f.v.dot(n); if (vn < 0) { f.v.addScaledVector(n, -vn * 1.28); f.v.multiplyScalar(.62); f.w.multiplyScalar(.5); if (f.v.length() < .35 && n.y > .7) { f.still = true; f.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6); } } } else f.p.addScaledVector(f.v, dt); }
      dq.setFromAxisAngle(e.copy(f.w).normalize(), f.w.length() * dt); f.q.premultiply(dq); if (f.p.y < 0) { f.p.y = .004; f.still = true; }
    }
    if (this.frag.length && this.frag[0].rest > 180) this.frag = this.frag.filter(f => f.rest <= 180);
  }
  draw(dt) {
    this.smoke.update(dt); this.sparks.update(dt); const m = new THREE.Matrix4(), s = new THREE.Vector3(); this.fm.count = this.frag.length; this.frag.forEach((f, i) => this.fm.setMatrixAt(i, m.compose(f.p, f.q, s.setScalar(f.s)))); if (this.frag.length) this.fm.instanceMatrix.needsUpdate = true;
  }
  clearFragments() { this.frag = []; }
  clear() { this.clearFragments(); this.smoke.clear(); this.sparks.clear(); this.sg.attributes.color.array.fill(0); this.sg.attributes.color.needsUpdate = true; this.last = [null, null, null, null]; }
}
