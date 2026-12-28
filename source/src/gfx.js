// Shared picture-making: a detail map (surface normal, height and roughness worked out from noise), a caustics picture, shadows that soften with
// distance, light that passes through leaves and snow, and the thin bright edge light gives a shape seen side-on.
import * as THREE from 'three';
const PHONE = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches, NB = PHONE ? 4 : 7, NF = PHONE ? 8 : 16;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const wrap = (d, n) => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
/** red, green: slope of the surface. blue: height. alpha: roughness */
export function detailMap(n = 256) {
  const r = rng(4417), H = new Float32Array(n * n), Q = new Float32Array(n * n), oct = (out, c, amp) => { const g = Float32Array.from({ length: c * c }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = u | 0, j = v | 0, a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), I = (i + 1) % c, J = (j + 1) % c; out[y * n + x] += amp * ((g[j * c + i] * (1 - p) + g[j * c + I] * p) * (1 - q) + (g[J * c + i] * (1 - p) + g[J * c + I] * p) * q); } };
  for (const [c, a] of [[8, .30], [16, .24], [32, .20], [64, .15], [128, .11]]) oct(H, c, a); for (const [c, a] of [[6, .4], [19, .3], [64, .3]]) oct(Q, c, a); for (let k = 0; k < 420; k++) { const x = r() * n, y = r() * n, R = 1 + r() * 2.6, d = .05 + r() * .12; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const q = Math.hypot(i, j) / R; if (q < 1) H[((y + j + n | 0) % n) * n + (x + i + n | 0) % n] -= d * (1 - q * q); } }
  const D = new Uint8Array(n * n * 4), at = (x, y) => H[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; D[k] = clamp(127.5 + (at(x - 1, y) - at(x + 1, y)) * 560, 0, 255); D[k + 1] = clamp(127.5 + (at(x, y - 1) - at(x, y + 1)) * 560, 0, 255); D[k + 2] = clamp(at(x, y) * 255, 0, 255); D[k + 3] = clamp((Q[y * n + x] - .5) * 380 + 128, 0, 255); } return wrap(D, n);
}
/** bright webs of light: the edges between wobbling cells */
export function causticMap(n = 256) {
  const r = rng(733), P = Array.from({ length: 34 }, () => [r() * n, r() * n]), D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 1e9, b = 1e9; for (const [u, v] of P) { let dx = Math.abs(u - x + Math.sin(y / n * 12.566) * 5), dy = Math.abs(v - y + Math.sin(x / n * 12.566) * 5); dx = Math.min(dx, Math.abs(n - dx)); dy = Math.min(dy, Math.abs(n - dy)); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const w = clamp(1 - (b - a) / 13, 0, 1), k = (y * n + x) * 4; D[k] = D[k + 1] = D[k + 2] = 255 * (.10 * clamp(1 - (b - a) / 30, 0, 1) + .9 * w ** 2.6); D[k + 3] = 255; } return wrap(D, n);
}
// ---- shadows: sharp where something touches the ground, softer the further away the thing that casts them is ----
{ const k = 'shadowmap_pars_fragment', s = THREE.ShaderChunk[k], a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a); if (a > 0 && b > a) THREE.ShaderChunk[k] = s.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
   float tx=1./shadowMapSize.x, ign=6.28318*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), far_=.011, zb=0., nb=0.;
   for(int i=0;i<${NB};i++){ float f=(float(i)+.5)/${NB}., an=float(i)*2.39996+ign; float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(an),sin(an))*sqrt(f)*far_)); if(d<shadowCoord.z){ zb+=d; nb+=1.; } }
   if(nb>.5){ float rad=clamp((shadowCoord.z-zb/nb)*shadowRadius,1.5*tx,far_), s_=0.; for(int i=0;i<${NF};i++){ float f=(float(i)+.5)/${NF}., an=float(i)*2.39996+ign; s_+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(an),sin(an))*sqrt(f)*rad,shadowCoord.z); } shadow=s_/${NF}.; }
` + s.slice(b); }

/** what every lit surface gets on top of its own shading. kind as in env.js */
export const HEAD = `uniform sampler2D uDet,uCau; uniform float uSurf; uniform vec3 uSunD,uSunR,uRim; float caustic(vec2 p){ float t=uTime*.055; vec2 w=vec2(sin(uTime*.5+p.y*.7),cos(uTime*.43+p.x*.7))*.018; return min(texture2D(uCau,p*.085+vec2(t,t*.6)+w).r,texture2D(uCau,p.yx*.103-vec2(t*.8,t*.5)-w).r); }`;
const TUNE = { // tiles per metre, strength and roughness spread, coarse then fine
  road: [.42, .09, .26, 2.7, .20, .20], conc: [.35, .09, .20, 2.3, .17, .16], wall: [.31, .085, .16, 1.7, .13, .16], roof: [.4, .1, .1, 2.2, .1, .1], dirt: [.30, .22, .10, 1.3, .18, .10], grass: [.55, .30, .05, 2.2, .26, .05], veh: [1.7, .010, .07, 9.5, .012, .05] };
export const detail = kind => { const T = TUNE[kind]; if (!T) return ''; const f = v => v.toFixed(4), veh = kind === 'veh'; return `
{ float dd=length(vWP-cameraPosition), dk=uSurf*(1.-smoothstep(${veh ? '14.,34.' : '26.,80.'},dd)); if(dk>.01){ vec3 dP=${veh ? 'vOP' : 'vWP'}, an=abs(normalize(vWN)); vec2 du=an.y>.6?dP.xz:an.x>an.z?dP.zy:dP.xy; vec4 a=texture2D(uDet,du*${f(T[0])}), b=texture2D(uDet,du*${f(T[3])}+.37); float fine=1.-smoothstep(${veh ? '5.,14.' : '8.,30.'},dd), calm=${veh ? 'mix(1.,5.,smoothstep(.45,.75,roughnessFactor))' : kind === 'wall' ? 'smoothstep(.12,.45,roughnessFactor)' : '1.'}*(1.-gPudK)*(1.-gSnowK*.6); vec2 g=((a.xy-.5)*${f(T[1])}+(b.xy-.5)*${f(T[4])}*fine)*2.*calm*dk; gBump+=an.y>.6?vec3(g.x,0.,g.y):an.x>an.z?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.); roughnessFactor=clamp(roughnessFactor+((a.a-.5)*${f(T[2])}+(b.a-.5)*${f(T[5])}*fine)*2.*dk*(1.-gPudK),.03,1.); ${veh ? '' : `diffuseColor.rgb*=1.+((a.b-.5)*.10+(b.b-.5)*.14*fine)*dk*(1.-gSnowK);`} } }`; };
/** light that goes through things, edge light and light thrown up by water. Added after the ordinary lights */
export const glow = (kind, key, W) => { const L = []; const vd = 'vec3 Vw_=normalize(cameraPosition-vWP), Nw_=normalize(vWN);';
  if (kind === 'leaf') L.push(`{ ${vd} float thru=pow(clamp(dot(-Vw_,uSunD),0.,1.),3.), back=clamp(.35-dot(Nw_,uSunD),0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.15,.55)*uSunR*(.12+.45*back+1.35*thru)*mix(farShadow(),1.,.25)*(1.-gSnowK); }`);
  if (kind === 'grass') L.push(`{ ${vd} float thru=pow(clamp(dot(-Vw_,uSunD),0.,1.),2.)*pow(1.-clamp(Vw_.y,0.,1.),3.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,1.1,.6)*uSunR*thru*.5*farShadow(); }`);
  if (/road|conc|grass|wall|roof|mud|dirt|leaf/.test(kind)) L.push(`if(gSnowK>.05){ ${vd} totalEmissiveRadiance+=vec3(.34,.55,.95)*uSunR*gSnowK*.055*(.4+.6*clamp(.5-dot(Nw_,uSunD)*.5,0.,1.)); }`);
  if (kind === 'veh') L.push(`{ ${vd} float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.), ng_=1.-smoothstep(.22,.6,abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)))), fr=pow(1.-ndv,4.2)*ng_, up=clamp(Nw_.y*.5+.62,0.,1.);
#ifdef WK_DIRT
 fr*=1.-.9*gDirt; ng_*=1.-.9*gDirt;
#endif
  totalEmissiveRadiance+=(uRim*fr*up*(1.-.5*roughnessFactor)+uSunR*ng_*pow(1.-ndv,3.)*pow(clamp(dot(-Vw_,uSunD),0.,1.),2.)*.30)*(1.-.8*gSnowK); float wrap=clamp(dot(Nw_,uSunD)+.42,0.,1.)*clamp(.42-dot(Nw_,uSunD),0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*uSunR*wrap*.42*(1.-metalnessFactor)*farShadow(); }`);
  if (/folk/.test(key)) L.push(`{ ${vd} float nl=dot(Nw_,uSunD), fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5); totalEmissiveRadiance+=uRim*fr*.55; if(vMat<.5) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.28,.15)*uSunR*(clamp(nl+.45,0.,1.)*clamp(.6-nl,0.,1.)*1.1+pow(clamp(dot(-Vw_,uSunD),0.,1.),4.)*.5); }`);
  if (/conc|wall|roof/.test(kind) && W && !/fc|mk/.test(key)) L.push(`{ float nw=max(smoothstep(${(W.lake - 9).toFixed(1)},${(W.lake - 1).toFixed(1)},vWP.x),step(${(W.x0 - 3).toFixed(1)},vWP.x)*step(vWP.x,${(W.x1 + 3).toFixed(1)})*step(${W.z0.toFixed(1)},vWP.z)); if(nw>.01&&vWP.y<7.){ vec3 n_=normalize(vWN); float face=clamp(1.-n_.y*1.3,0.,1.), h_=exp(-max(vWP.y+(vWP.x<600.?5.6:1.),0.)*.42); totalEmissiveRadiance+=diffuseColor.rgb*vec3(.85,1.,.95)*uSunR*max(uSunD.y,0.)*caustic(vWP.xz+vWP.y*vec2(.7,.5))*nw*face*h_*(vWP.y<-.5?1.5:1.0); } }`);
  if (key === 'soil') L.push(`{ float pool=smoothstep(.55,.95,texture2D(uMB,(vWP.xz-vec2(-1664.,980.)+.5)/321.).b); totalEmissiveRadiance+=vec3(.010,.007,.004)*uSunR*pool; }`);
  return L.join('\n '); };
