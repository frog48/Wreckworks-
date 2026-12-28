// Ribbons of vapor and smoke that hang in the air behind an aircraft.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a_ = V(), b_ = V(), s_ = V();
export class Ribbon {
  /** n points, life seconds, w0 and w1 width new and old */
  constructor(scene, o) { Object.assign(this, { n: 60, life: 1, w0: .1, w1: .5, a: .5, gap: 1, col: [1, 1, 1], soft: 1 }, o); this.scene = scene; this.L = []; const g = this.geo = new THREE.BufferGeometry(), N = this.n + 1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage)); const I = []; for (let i = 0; i < N - 1; i++) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(...this.col) }, uL: Ribbon.light }, vertexShader: 'attribute vec2 aK;varying vec2 vK;void main(){vK=aK;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vK;uniform vec3 uC;uniform float uL;void main(){float s=1.-abs(vK.x);gl_FragColor=vec4(uC*uL,vK.y*s*s*(3.-2.*s));\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; scene.add(this.m); }
  /** p: where it starts now, k: how thick 0..1 (0 leaves a gap) */
  add(p, k) { const l = this.L.at(-1); if (!k && (!l || !l.k)) return; if (l && l.p.distanceToSquared(p) < this.gap * this.gap) { this.tip = k ? p.clone() : null; return; } this.L.push({ p: p.clone(), k, t: 0, r: Math.random() }); if (this.L.length > this.n) this.L.shift(); this.tip = null; }
  frame(dt, cam) { const L = this.L; for (const q of L) q.t += dt; while (L.length && L[0].t > this.life) L.shift(); this.m.visible = L.length > 1; if (L.length < 2) return; const P = this.geo.attributes.position.array, K = this.geo.attributes.aK.array; let j = 0; const M = this.tip ? [...L, { p: this.tip, k: L.at(-1).k, t: 0 }] : L; for (let i = 0; i < M.length && j <= this.n; i++, j++) { const q = M[i], p0 = M[Math.max(0, i - 1)].p, p1 = M[Math.min(M.length - 1, i + 1)].p, u = q.t / this.life, w = this.w0 + (this.w1 - this.w0) * Math.sqrt(u); a_.copy(p1).sub(p0); b_.copy(cam).sub(q.p); s_.crossVectors(a_, b_).normalize().multiplyScalar(w); const y = q.p.y + (this.rise || 0) * q.t; P.set([q.p.x + s_.x, y + s_.y, q.p.z + s_.z, q.p.x - s_.x, y - s_.y, q.p.z - s_.z], j * 6); const al = this.a * q.k * (1 - u) ** .8 * Math.min(1, u * 40 + .15); K.set([1, al, -1, al], j * 4); } this.geo.setDrawRange(0, Math.max(0, j - 1) * 6); this.geo.attributes.position.needsUpdate = this.geo.attributes.aK.needsUpdate = true; }
  color(c) { this.m.material.uniforms.uC.value.setRGB(...c); }
  clear() { this.L.length = 0; this.tip = null; this.m.visible = false; }
  dispose() { this.scene.remove(this.m); this.geo.dispose(); this.m.material.dispose(); }
}
Ribbon.light = { value: 1 };
const TIPS = { heli: [[0, 2.1, -4.2], [0, 2.1, 4.2]], jet: [[-1.4, 1.40, -4.72], [-1.4, 1.40, 4.72]], prop: [[-.4, 1.8, -5.5], [-.4, 1.8, 5.5]] }, TAIL = { heli: [-1.8, 1.7, 0], jet: [-7.4, 1.45, 0], prop: [1.2, .2, .2] };
/** the ribbons of one aircraft. s: { q, p, vap 0..1, smoke 0/1, alt, burn, on } */
export class Trails {
  constructor(scene, kind, low) { this.kind = kind; this.tips = [0, 1].map(() => new Ribbon(scene, { n: low ? 24 : 46, life: .75, w0: .05, w1: .34, a: .75, gap: 1.6 })); this.con = kind === 'jet' ? new Ribbon(scene, { n: low ? 50 : 110, life: 22, w0: .8, w1: 7, a: .55, gap: 26 }) : null; this.smoke = new Ribbon(scene, { n: low ? 60 : 130, life: 13, w0: .25, w1: 3.2, a: .72, gap: 2.2, rise: .12 }); }
  frame(dt, cam, s) { const at = v => V(...v).applyQuaternion(s.q).add(s.p), T = TIPS[this.kind]; this.tips.forEach((r, i) => { r.add(at(T[i]), s.vap > .05 ? s.vap : 0); r.frame(dt, cam); }); if (this.con) { this.con.add(at(TAIL.jet), s.alt > 1300 && s.on ? Math.min(1, (s.alt - 1300) / 500) : 0); this.con.frame(dt, cam); } this.smoke.add(at(TAIL[this.kind]), s.smoke ? 1 : 0); this.smoke.frame(dt, cam); }
  color(c) { if (c) { this.smoke.color(c); } }
  clear() { for (const r of [...this.tips, this.con, this.smoke]) r?.clear(); }
  dispose() { for (const r of [...this.tips, this.con, this.smoke]) r?.dispose(); }
}
