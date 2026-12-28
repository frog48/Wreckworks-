// The city's electricity: which blocks have power, what goes dark when a transformer breaks, how busy the rooms are at each hour, and the red
// lamps on top of tall buildings. One small picture of the whole city (red: buildings, green: street lamps) is read by every lit surface.
import * as THREE from 'three';
import { U } from './env.js';
import { TAB } from './net/citytab.js';
import { frame, cellAt } from './net/ruin.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rand = (a, b) => a + Math.random() * (b - a);
/** how many of the rooms are lit: homes, offices, shops */
export const rooms = h => { const at = (...k) => { for (let i = 1; i < k.length; i++) if (h <= k[i][0]) { const [a, x] = k[i - 1], [b, y] = k[i]; return x + (y - x) * (h - a) / (b - a); } return k.at(-1)[1]; }; return [at([0, .26], [2, .10], [4.5, .07], [6.5, .42], [9, .20], [16, .22], [19, .70], [22, .66], [24, .26]), at([0, .15], [4, .10], [7, .42], [9, .85], [17, .88], [19, .62], [22, .34], [24, .15]), at([0, .50], [3, .36], [7, .62], [9, 1], [21.5, 1], [24, .50])]; };
const POWER = { pole: 1, xfmr: 1 }, BLOWN = 'uPow';
export class Night {
  constructor(city, low) {
    const B = U.uLampBox.value; this.city = city; this.low = low; this.cell = low ? 8 : 4; this.W = Math.ceil(B.z / this.cell); this.H = Math.ceil(B.w / this.cell); this.x0 = B.x; this.z0 = B.y; this.A = new Uint8Array(this.W * this.H * 2).fill(255); const t = this.tex = new THREE.DataTexture(this.A, this.W, this.H, THREE.RGFormat); t.unpackAlignment = 1; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U[BLOWN].value = t;
    this.out = new Map(); this.fallen = new Set(); this.nodes = []; this.t = 0; this.beacons(low); void 0;
  }
  // ---------- rooftop lamps ----------
  beacons(low) {
    const L = [], got = []; TAB.map((q, id) => [q, id]).filter(([q]) => q[5] > 58 && q[2] > q[0]).sort((a, b) => b[0][5] - a[0][5]).forEach(([q, id]) => { const x = (q[0] + q[2]) / 2, z = (q[1] + q[3]) / 2; if (got.some(g => Math.hypot(g[0] - x, g[1] - z) < 16)) return; got.push([x, z]); const s = q[5] > 95 ? [[0, 0], [.42, .42], [-.42, -.42], [.42, -.42], [-.42, .42]] : [[.4, .4], [-.4, -.4]]; s.forEach(([a, b], i) => L.push({ id, x: x + a * (q[2] - q[0]), z: z + b * (q[3] - q[1]), y: q[5] + (i || q[5] <= 95 ? 1.6 : 3), k: i ? 1 : 0, p: (id * .618) % 1 })); });
    this.L = L.slice(0, low ? 160 : 420); const n = this.L.length, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), D = this.D = new Float32Array(n * 3); this.L.forEach((o, i) => { P.set([o.x, o.y, o.z], i * 3); D.set([o.p, o.k, 1], i * 3); }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aB', this.aB = new THREE.BufferAttribute(D, 3));
    const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight, uRes: U.uRes, uDen: { value: .0005 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 aB; uniform float uTime,uNight,uDen; uniform vec2 uRes; varying float vI; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float d=-p.z; float t=fract(uTime*(aB.y>.5?.0:.62)+aB.x); float b=aB.y>.5?.55:smoothstep(0.,.08,t)*smoothstep(.62,.40,t)*1.5; vI=b*aB.z*smoothstep(.12,.7,uNight)*exp(-d*uDen*1.4); gl_PointSize=vI>.003?clamp(uRes.y*2.6/max(d,1.),uRes.y*.0055,uRes.y*.05):0.; gl_Position=projectionMatrix*p; }`, fragmentShader: `varying float vI; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*22.)*2.2+exp(-r*r*4.)*.30*(1.-r); if(r>1.) discard; gl_FragColor=vec4(vec3(1.,.10,.04)*a*vI*1.8,1.); }` });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 6; this.city.group.add(this.pts); this.city.hide.push(this.pts); this.bk = 0;
  }
  // ---------- power ----------
  blockAt(x, z) { let best = null, D = 40; for (const b of this.city.plan.blocks) { const d = Math.max(b.x0 - x, x - b.x1, b.z0 - z, z - b.z1, 0); if (d < D) { D = d; best = b; } } return best; }
  /** a lamp post, a pole or a transformer went over */
  fell(o, quiet) {
    if (POWER[o.k]) { const b = this.blockAt(o.x, o.z), key = b ? `${b.x0},${b.z0}` : `${o.x | 0},${o.z | 0}`, q = this.out.get(key) || { r: b ? [b.x0 - 9, b.z0 - 9, b.x1 + 9, b.z1 + 9] : [o.x - 42, o.z - 42, o.x + 42, o.z + 42], by: new Set(), k: 1, t: 0 }; q.by.add(o); if (!this.out.has(key)) { this.out.set(key, q); q.t = 0; this.signals(q, true); } if (!quiet) this.zap?.(V(o.x, o.y + (o.k === 'pole' ? 7.4 : 1.1), o.z)); this.dirty = 1; }
    else if (o.E) { this.fallen.add(o); this.dirty = 1; }
  }
  raised(o) { if (this.fallen.delete(o)) this.dirty = 1; for (const [k, q] of this.out) if (q.by.delete(o) && !q.by.size) { this.out.delete(k); this.signals(q, false); this.dirty = 1; } }
  signals(q, dark) { const N = this.net?.nodes || [], [a, b, c, d] = q.r; for (const n of N) { if (n.ctl !== 'sig' || n.x < a - 10 || n.x > c + 10 || n.z < b - 10 || n.z > d + 10) continue; n.cutPow = Math.max(0, (n.cutPow || 0) + (dark ? 1 : -1)); n.out = n.cutPow > 0 || (n.lost || 0) > 1; } }
  /** is there light in the buildings here? 0..1 */
  at(x, z) { const i = clamp((x - this.x0) / this.cell | 0, 0, this.W - 1), j = clamp((z - this.z0) / this.cell | 0, 0, this.H - 1); return this.A[(j * this.W + i) * 2] / 255; }
  paint() {
    const { A, W, H, cell: c } = this; A.fill(255); for (const q of this.out.values()) { const [a, b, x, z] = q.r, v = 255 * q.k | 0; for (let j = Math.max(0, (b - this.z0) / c | 0); j <= Math.min(H - 1, (z - this.z0) / c | 0); j++) A.fill(v, (j * W + Math.max(0, (a - this.x0) / c | 0)) * 2, (j * W + Math.min(W - 1, (x - this.x0) / c | 0) + 1) * 2); }
    for (const o of this.fallen) { const R = 9, i0 = (o.x - this.x0) / c, j0 = (o.z - this.z0) / c, r = Math.ceil(R / c); for (let j = Math.max(0, Math.floor(j0 - r)); j <= Math.min(H - 1, j0 + r); j++) for (let i = Math.max(0, Math.floor(i0 - r)); i <= Math.min(W - 1, i0 + r); i++) { const f = ss(.35, 1, Math.hypot(i + .5 - i0, j + .5 - j0) * c / R), k = (j * W + i) * 2 + 1; A[k] = Math.min(A[k], 255 * (.12 + .88 * f)); } } this.tex.needsUpdate = true;
  }
  /** a flash that dies away */
  flash(p, c, R, life = .5) { (this.fl ||= []).push({ p: p.clone(), c, R, t: 0, T: life }); if (this.fl.length > 8) this.fl.shift(); }
  /** the four strongest moving lights near the viewer */
  glows(dt, cam) {
    const L = [], T = this.t, add = (x, y, z, R, r, g, b) => { const d = Math.hypot(x - cam.x, z - cam.z); if (d < 190) L.push([(r + g + b) * R / (30 + d), x, y, z, R, r, g, b]); }; for (const f of this.ruin?.fires || []) { const k = Math.min(1, Math.max(0, f.t / 8)) * (.75 + .25 * Math.sin(T * 13 + f.p.x) * Math.sin(T * 7.3 + f.p.z)) * Math.min(2, f.size); add(f.p.x, f.p.y + f.size * .8, f.p.z, 13 + f.size * 5, 2.6 * k, 1.0 * k, .22 * k); }
    if (this.fl) { for (const f of this.fl) { f.t += dt; const k = Math.max(0, 1 - f.t / f.T) ** 2; add(f.p.x, f.p.y + 1.5, f.p.z, f.R, f.c[0] * k, f.c[1] * k, f.c[2] * k); } this.fl = this.fl.filter(f => f.t < f.T); }
    const n = U.uNight.value; for (const c of this.units?.() || []) if (c.siren && !c.gone) { const t = (T * 1.9 + c.look.seed) % 1, k = (.25 + 1.5 * n) * (((T * 11) % 1) > .3 ? 1 : .15), r = t > .5; add(c.pos.x, c.pos.y + c.T.H + .3, c.pos.z, 24, r ? 1.7 * k : .06 * k, .05 * k, r ? .04 * k : 2.1 * k); }
    L.sort((a, b) => b[0] - a[0]); const m = Math.min(this.low ? 2 : 4, L.length); U.uGlowN.value = m; for (let i = 0; i < m; i++) { const q = L[i]; U.uGlowP.value[i].set(q[1], q[2], q[3], q[4]); U.uGlowC.value[i].set(q[5], q[6], q[7]); }
  }
  step(dt, cam) {
    this.t += dt; if (cam) this.glows(dt, cam); const h = this.city.env.hour, r = rooms(h); this.city.uHour.value.set(...r);
    for (const q of this.out.values()) if (q.t < 1.6) { q.t += dt; const k = q.t > 1.15 ? 0 : q.t < .12 ? .15 : Math.random() < .5 ? rand(.0, .25) : rand(.5, 1); if (k !== q.k) { q.k = k; this.dirty = 1; } }
    if (this.dirty) { this.dirty = 0; this.paint(); }
    if (this.ruin && (this.bk -= dt) < 0) { this.bk = .5; let ch = 0; this.L.forEach((o, i) => { const s = this.ruin.S.get(o.id); let on = 1; if (s) { const b = frame(o.id); on = s.left && s.on[cellAt(b, o.x, b.y1 - .5, o.z)] ? 1 : 0; } if (on && this.out.size && this.at(o.x, o.z) < .3) on = 0; if (this.D[i * 3 + 2] !== on) { this.D[i * 3 + 2] = on; ch = 1; } }); if (ch) this.aB.needsUpdate = true; }
  }
}
