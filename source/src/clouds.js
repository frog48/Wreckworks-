// Clouds with depth. A slab of sky between two heights is filled from noise and walked through along every line of sight, so clouds have bright edges,
// dark bottoms, gaps, and an inside you can fly through. The work is done on a small picture that is smoothed over time.
// From under the clouds the sky dome shows that picture; from inside or above, post.js lays it over the scene with the scene's depth.
import * as THREE from 'three';
import { U, noiseAt } from './env.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** 64³ of smooth billows (r) and small cauliflower (g), tiling */
function noise3() {
  const n = 64, D = new Uint8Array(n * n * n * 2); let s = 7331; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cells = c => { const P = new Float32Array(c * c * c * 3); for (let i = 0; i < P.length; i++) P[i] = r(); return { c, P }; }, W = [4, 8, 16].map(cells), V = [8, 16, 32].map(cells);
  const worley = ({ c, P }, x, y, z) => { x *= c; y *= c; z *= c; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = (X + i + c) % c, b = (Y + j + c) % c, d = (Z + k + c) % c, q = (d * c * c + b * c + a) * 3, u = X + i + P[q] - x, v = Y + j + P[q + 1] - y, w = Z + k + P[q + 2] - z, l = u * u + v * v + w * w; if (l < m) m = l; } return 1 - Math.min(1, Math.sqrt(m)); };
  let i = 0; for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x / n, b = y / n, c = z / n; D[i++] = 255 * (worley(W[0], a, b, c) * .60 + worley(W[1], a, b, c) * .28 + worley(W[2], a, b, c) * .12); D[i++] = 255 * (worley(V[0], a, b, c) * .55 + worley(V[1], a, b, c) * .30 + worley(V[2], a, b, c) * .15); }
  const t = new THREE.Data3DTexture(D, n, n, n); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const FRAG = (N, L) => `precision highp float; precision highp sampler3D; varying vec2 vU; uniform sampler2D uNoise,tD; uniform sampler3D uN3; uniform mat4 uInv; uniform vec3 uCam,uDir,uSunL,uAmbT,uAmbB,uCity,uFlashD,uHazeC; uniform vec4 uSlab,uKind; uniform vec2 uOff; uniform float uCirrus,uDepth,uJit,uFl,uRainK,uTime;
float tn(vec2 p,int c){vec4 t=texture2D(uNoise,p);return c==0?t.r:c==1?t.g:t.b;}
float cover(vec2 p){ vec2 q=(p+uOff)*.000115; return tn(q,0)*.62+tn(q*2.7+.3,1)*.38+.16*(tn(q*.41+.17,2)-.5); }
// uSlab: bottom, thickness, cover, storm
float dens(vec3 p,float h,float c,bool fine){ if(h<=0.||h>=1.) return 0.; float tall=mix(.34+.66*smoothstep(.02,.30,c-(1.-uSlab.z)),1.,uSlab.w*.6); float pf=smoothstep(0.,.06,h)*(1.-smoothstep(tall*.55,tall,h)); float d=(c-(1.-uSlab.z))*4.2*pf-.10*h; if(d<=-.05) return 0.; vec3 q=vec3(p.x+uOff.x,p.y,p.z+uOff.y); vec2 a=texture(uN3,q*vec3(.00062,.00085,.00062)).rg; d-=(1.-a.r)*(.62+.35*h)*pf; if(d<=0.) return 0.; if(fine){ float e=texture(uN3,q*vec3(.0031,.0036,.0031)+uTime*.0008).g; d-=(1.-e)*.42*(1.-d); } return clamp(d*1.6,0.,1.); }
float hg(float m,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5); }
void main(){ vec4 a4=uInv*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(a4.xyz/a4.w-uCam); float far=1e6; if(uDepth>.5){ float z=texture2D(tD,vU).x; if(z<.9999999){ vec4 p=uInv*vec4(vec3(vU,z)*2.-1.,1.); far=length(p.xyz/p.w-uCam); } }
 float y0=uSlab.x,y1=uSlab.x+uSlab.y; float lo=uRainK>.02?0.:y0; float dy=abs(d.y)<1e-4?1e-4:d.y; float ta=(lo-uCam.y)/dy,tb=(y1-uCam.y)/dy; float t0=max(0.,min(ta,tb)),t1=max(ta,tb); if(uCam.y<lo&&d.y<=0.||uCam.y>y1&&d.y>=0.) t1=0.; t1=min(min(t1,far),30000.);
 vec3 sun=normalize(uDir); float mu=dot(d,sun),ph=mix(hg(mu,.72)*.10,hg(mu,-.18),.62)*.92+.34*pow(max(mu,0.),10.); vec3 col=vec3(0.); float T=1.,mt=0.,mw=1e-4; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uJit);
 if(t1>t0){ float t=t0+j*(28.+t0*.035); float fl=uFl*(.3+2.*pow(max(0.,dot(d,normalize(uFlashD))),5.));
  for(int i=0;i<${N};i++){ if(t>t1||T<.02) break; vec3 p=uCam+d*t; float h=(p.y-y0)/uSlab.y; float c=cover(p.xz); float ds=clamp(t*.032+uSlab.y*.018,16.,420.);
   if(h<0.){ float k=uRainK*smoothstep(1.-uSlab.z-.02,1.-uSlab.z+.16,c); float s=k*.00042*(.6+.8*tn(vec2(p.x+p.z,p.y*.12+uTime*18.)*.0021,1)); float al=1.-exp(-s*ds*3.); col+=T*al*mix(uAmbB,uAmbT,.4)*.8; T*=1.-al; t+=ds*3.; continue; }
   if(c<1.-uSlab.z-.03){ t+=ds*2.2; continue; }
   float a=dens(p,h,c,t<9000.); if(a>.003){ float od=0.,s=uSlab.y*.05; for(int k=0;k<${L};k++){ vec3 l=p+sun*s; float hh=(l.y-y0)/uSlab.y; od+=dens(l,hh,cover(l.xz),false)*s*.9; s*=1.75; }
     float lt=exp(-od*.0135)*.86+.14*exp(-od*.0030); float pw=1.-exp(-a*7.)*.55; vec3 am=mix(uAmbB,uAmbT,smoothstep(0.,.85,h)); vec3 q=uSunL*lt*ph*pw*2.5+am+uCity*pow(1.-clamp(h,0.,1.),2.)*exp(-length(p.xz-vec2(150.,1700.))*.00022)+vec3(.62,.70,.95)*fl; q*=mix(1.,.45+.55*h,uSlab.w);
     float al=1.-exp(-a*ds*.020); float w=T*al; col+=w*q; mt+=w*t; mw+=w; T*=1.-al; }
   t+=ds; } }
 mt/=mw; float hz=1.-exp(-max(mt-1500.,0.)*.000085); col=mix(col,uHazeC*(1.-T),hz*.92);
 if(far>9e5){ float dv=max(d.y,0.)+.055,hor=smoothstep(-.02,.08,d.y);
  { vec2 q=d.xz/(dv+.03)*.23+uOff*.00016; float b=tn(q,0)*.55+tn(q*2.3+.2,1)*.30+tn(q*6.1,2)*.15; float k=uKind.y*smoothstep(1.02-uKind.y*1.15,1.36-uKind.y*1.05,b+.32)*hor; float f=tn(q*1.6+.41,1); vec3 c=mix(uAmbB*1.02,uAmbT*1.10,smoothstep(.25,.8,f))+uSunL*.10*pow(max(mu,0.),4.)*(1.-uKind.y*.75); col+=T*k*c; T*=1.-k; }
  { vec2 q=d.xz/(dv+.16)*.16+uOff*.00005; float b=tn(q*vec2(1.,1.9),0)*.55+tn(q*vec2(2.3,4.2)+.6,1)*.3+tn(q*vec2(6.,9.),2)*.15; float k=uCirrus*smoothstep(.46,.86,b)*.55*hor; vec3 c=uAmbT*.9+uSunL*.55*(.5+.9*pow(max(mu,0.),5.)); col+=T*k*c; T*=1.-k; } }
 gl_FragColor=vec4(col,T); }`;
const TAA = `precision highp float; varying vec2 vU; uniform sampler2D tR,tH; uniform vec2 uPx; uniform mat4 uInv,uPrev; uniform vec3 uCam; uniform float uK,uFar;
void main(){ vec4 c=texture2D(tR,vU),lo=c,hi=c,av=c; for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ if(i==0&&j==0) continue; vec4 q=texture2D(tR,vU+vec2(float(i),float(j))*uPx); lo=min(lo,q); hi=max(hi,q); av+=q; } av/=9.; vec4 a=uInv*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam); vec4 p=uPrev*vec4(uCam+d*uFar,1.); vec2 u=p.xy/p.w*.5+.5; if(p.w<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.||uK<.01){ gl_FragColor=av; return; } vec4 h=clamp(texture2D(tH,u),mix(av,lo,1.25),mix(av,hi,1.25)); gl_FragColor=mix(mix(c,av,.5),h,uK); }`;
export class Clouds {
  constructor(renderer, low) {
    this.r = renderer; this.low = low; this.q = 0; this.jit = 0; this.now = { base: 620, thk: 900, cov: .4, storm: 0 }; this.off = new THREE.Vector2(); const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.raw = rt(); this.hist = [rt(), rt()]; this.size = new THREE.Vector2(); this.prev = new THREE.Matrix4(); this.pv = new THREE.Matrix4(); this.was = 0;
    const v = x => ({ value: x }), V = () => v(new THREE.Vector3()); this.u = { uNoise: U.uNoise, uN3: v(null), tD: v(null), uInv: v(new THREE.Matrix4()), uCam: V(), uDir: V(), uSunL: v(new THREE.Color()), uAmbT: v(new THREE.Color()), uAmbB: v(new THREE.Color()), uCity: v(new THREE.Color()), uFlashD: V(), uHazeC: v(new THREE.Color()), uSlab: v(new THREE.Vector4()), uKind: v(new THREE.Vector4()), uOff: v(this.off), uCirrus: v(0), uDepth: v(0), uJit: v(0), uFl: U.uFlash, uRainK: v(0), uTime: U.uTime };
    this.tu = { tR: v(this.raw.texture), tH: v(null), uPx: v(new THREE.Vector2()), uInv: this.u.uInv, uPrev: v(this.prev), uCam: this.u.uCam, uK: v(0), uFar: v(6000) }; const vs = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }); this.mats = [null, mk(this.u, FRAG(30, 4)), mk(this.u, FRAG(56, 5))]; this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mats[1]); this.scene.add(this.quad); this.taa = new THREE.Scene(); this.taa.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mk(this.tu, TAA))); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  get on() { return this.q > 0; }
  noise() { return this.u.uN3.value ||= noise3(); }
  quality(q) { this.q = q; if (q && !this.u.uN3.value) this.u.uN3.value = noise3(); if (q) this.quad.material = this.mats[q]; this.was = 0; }
  /** what the weather asks for. S: env's weather numbers, L: how the clouds are lit */
  weather(S, dt, wind) { const n = this.now, k = 1; void k; n.storm = S.storm; n.base = 640 - 230 * S.storm - 160 * Math.min(1, S.haze); n.thk = (760 + 620 * clamp(S.cum - .35, 0, .4) / .4 + 1900 * S.storm) * (S.thick || 1); n.cov = clamp(Math.max(S.cum, .30 + S.over * .56), 0, .93); this.off.x += wind.x * dt * 1.6; this.off.y += wind.y * dt * 1.6; const y = Math.max(U.uSunD.value.y, .12); U.uCld.value.set(n.base + n.thk * .25, n.cov, this.on ? .78 * (1 - S.over * .7) * ss(.02, .2, U.uSunD.value.y) : 0, y); U.uCldO.value.copy(this.off); }
  cover(x, z) { const u = (x + this.off.x) * .000115, v = (z + this.off.y) * .000115; return noiseAt(u, v, 0) * .62 + noiseAt(u * 2.7 + .3, v * 2.7 + .3, 1) * .38 + .16 * (noiseAt(u * .41 + .17, v * .41 + .17, 2) - .5); }
  /** how thick the cloud is right here, 0 to 1 */
  at(x, y, z) { const n = this.now, h = (y - n.base) / n.thk; if (h <= 0 || h >= 1) return 0; const c = this.cover(x, z) - (1 - n.cov), tall = Math.max(.34 + .66 * ss(.02, .30, c), n.storm * .6); return clamp((c * 4.2 * ss(0, .06, h) * (1 - ss(tall * .55, tall, h)) - .35) * 1.4, 0, 1); }
  /** rain comes down only under a cloud that is thick enough, and never above it */
  rainAt(x, y, z) { const n = this.now; return ss(1 - n.cov - .03, 1 - n.cov + .10, this.cover(x, z)) * (1 - ss(n.base + n.thk * .2, n.base + n.thk * .6, y)); }
  /** depth: the scene's depth when the camera is in or above the clouds, else null */
  draw(camera, L, depth, hazeC, flashD, rain) {
    const r = this.r, u = this.u, n = this.now, q = this.q === 2 ? 3 : 4; r.getDrawingBufferSize(this.size); const w = Math.ceil(this.size.x / q), h = Math.ceil(this.size.y / q); if (this.raw.width !== w || this.raw.height !== h) { this.raw.setSize(w, h); this.hist.forEach(t => t.setSize(w, h)); this.was = 0; }
    camera.updateMatrixWorld(); this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uInv.value.copy(this.pv).invert(); u.uCam.value.copy(camera.position); u.uDir.value.copy(L.dir); u.uSunL.value.copy(L.sun); u.uAmbT.value.copy(L.top); u.uAmbB.value.copy(L.bot); u.uCity.value.set(L.city); u.uSlab.value.set(n.base, n.thk, n.cov, n.storm); u.uKind.value.set(0, L.kind[1] * .55, L.kind[2], 1); u.uCirrus.value = L.cir; u.uDepth.value = depth ? 1 : 0; u.tD.value = depth; u.uHazeC.value.copy(hazeC); u.uFlashD.value.copy(flashD); u.uRainK.value = rain; u.uJit.value = (this.jit = (this.jit + .61803) % 1);
    const back = r.getRenderTarget(); r.setRenderTarget(this.raw); r.render(this.scene, this.cam); this.tu.tH.value = this.hist[0].texture; this.tu.uPx.value.set(1 / w, 1 / h); this.tu.uK.value = this.was ? .90 : 0; this.tu.uFar.value = camera.position.y < n.base ? 5000 : 2200; r.setRenderTarget(this.hist[1]); r.render(this.taa, this.cam); r.setRenderTarget(back); this.hist.reverse(); this.prev.copy(this.pv); this.was = 1; this.tex = this.hist[0].texture; return this.tex;
  }
}
