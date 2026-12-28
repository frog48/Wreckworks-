// Everything red: drops in the air, splashes and pools on the ground, runs down walls, marks on cars, tire tracks and footprints. All of it is one list of
// flat marks drawn in one go; when the list is full the oldest fades away. How much each player sees is that player's own setting (0 off, 1 low, 2 full).
import * as THREE from 'three';
import { U, patch } from './env.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), UP = V(0, 1, 0), X = V(1, 0, 0);
export const SPLAT = 0, SPLAT2 = 1, STREAK = 2, POOL = 3, RUN = 4, TIRE = 5, SHOE = 6, SMEAR = 7;
function atlas() {
  const S = 128, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d'); let q = 4711; const r = () => (q = q * 16807 % 2147483647) / 2147483647, R = (a, b) => a + r() * (b - a), dot = (x, y, a, b = a, t = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.4, a), Math.max(.4, b), t, 0, 7); g.fill(); }; g.fillStyle = '#fff';
  const cell = (k, f) => { g.save(); g.translate(k % 4 * S, (k >> 2) * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip(); g.translate(S / 2, S / 2); f(); g.restore(); };
  const blob = (n, a, wob) => { g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * 6.283, d = a * (1 + wob * (Math.sin(t * 3 + 1) * .5 + Math.sin(t * 5 + 2) * .3 + Math.sin(t * 9) * .2)); i ? g.lineTo(Math.cos(t) * d, Math.sin(t) * d) : g.moveTo(Math.cos(t) * d, Math.sin(t) * d); } g.fill(); };
  for (const k of [SPLAT, SPLAT2]) cell(k, () => { blob(40, k ? 17 : 21, .35); for (let i = 0; i < 26; i++) { const t = R(0, 6.283), d = R(20, 57), s = R(1, 5.5) * (1 - d / 80); dot(Math.cos(t) * d, Math.sin(t) * d, s * R(1, 2.2), s, t); if (r() < .35) { g.lineWidth = s * .9; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(Math.cos(t) * 14, Math.sin(t) * 14); g.lineTo(Math.cos(t) * d, Math.sin(t) * d); g.stroke(); } } });
  cell(STREAK, () => { for (let i = 0; i < 44; i++) { const x = -54 + 108 * r() ** .8, w = 6 + (x + 54) * .28, y = R(-w, w), l = R(3, 14); dot(x, y, l, R(1, 3.4) * (1 - (x + 54) / 190), y * .006); } dot(-44, 0, 13, 8); });
  cell(POOL, () => { blob(60, 47, .16); }); cell(RUN, () => { blob(30, 15, .4); for (let i = 0; i < 9; i++) { const x = R(-19, 19), l = R(12, 58); g.fillRect(x, -4, R(1.6, 4), l); dot(x + 1.4, l - 4, 2.7, 3.6); } for (let i = 0; i < 16; i++) dot(R(-44, 44), R(-44, 16), R(.8, 3)); });
  cell(TIRE, () => { for (let x = -62; x < 62; x += 9) for (const y of [-30, -10, 10, 30]) { if (r() < .16) continue; g.globalAlpha = R(.45, 1); g.save(); g.translate(x, y); g.rotate(y > 0 ? .5 : -.5); g.fillRect(-3, -8, 6, 16); g.restore(); } g.globalAlpha = 1; });
  cell(SHOE, () => { dot(24, 0, 28, 17); dot(-34, 0, 17, 13); g.globalCompositeOperation = 'destination-out'; for (let x = -46; x < 54; x += 9) g.fillRect(x, -20, 3.4, 40); g.fillRect(-14, -20, 8, 40); g.globalCompositeOperation = 'source-over'; });
  cell(SMEAR, () => { for (let i = 0; i < 26; i++) { const y = R(-24, 24), l = R(30, 60) * (1 - Math.abs(y) / 50); g.globalAlpha = R(.25, .9); g.fillRect(-58 + R(0, 20), y, l * 2 - 10, R(1.5, 6)); } g.globalAlpha = 1; dot(-38, 0, 17, 15); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
export class Blood {
  /** o: scene city fx env low */
  constructor(o) {
    Object.assign(this, o); const n = this.N = this.low ? 130 : 460; this.level = 1; this.L = []; this.D = []; this.G = []; this.W = []; this.t = 0; this.made = 0; this.seat = new Map();
    const g = new THREE.PlaneGeometry(1, 1); this.aB = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aB', this.aB);
    const m = patch(new THREE.MeshStandardMaterial({ map: atlas(), color: 0xffffff, transparent: true, depthWrite: false, roughness: .3, metalness: 0, envMapIntensity: .7, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -14, side: THREE.DoubleSide }), 'veh', { key: 'blood', vHead: 'attribute vec4 aB; varying vec4 vB;', vBody: 'vB=aB; { float c_=floor(aB.x+.5); vMapUv=(uv+vec2(mod(c_,4.),1.-floor(c_/4.)))*vec2(.25,.5); }', fHead: 'varying vec4 vB;', fBody: 'float ba_=diffuseColor.a; diffuseColor.rgb=mix(vec3(.120,.0035,.0035),vec3(.036,.008,.006),vB.z); diffuseColor.a=smoothstep(.25,.62,ba_)*vB.y; roughnessFactor=mix(.16,.82,vB.z);' });
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 6; this.mesh.receiveShadow = true; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(this.mesh);
    const d = this.dn = this.low ? 60 : 240; this.drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 1), patch(new THREE.MeshStandardMaterial({ color: 0x5e0604, roughness: .2 }), 'veh', { key: 'drop' }), d); this.drops.frustumCulled = false; this.drops.count = 0; this.scene.add(this.drops); this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.ray = new THREE.Raycaster();
  }
  set(v) { this.level = v; if (!v) this.clear(); this.mesh.visible = this.drops.visible = v > 0; }
  get k() { return this.level > 1 ? 1 : .42; }
  clear() { this.L = []; this.D = []; this.G = []; this.W = []; this.mesh.count = this.drops.count = 0; }
  // ---------- marks ----------
  /** one flat mark. n: which way the surface faces, along: direction of its length, w and h: size */
  mark(kind, p, n, along, w, h = w, o = {}) {
    if (!this.level) return null; if (this.L.length > this.N - 24) { let k = 10; for (const q of this.L) { if (q.out) continue; q.out = 1; if (!--k) break; } } if (this.L.length >= this.N) this.L.shift(); this.made++;
    const z = n.clone().normalize(), x = along.clone().addScaledVector(z, -along.dot(z)); if (x.lengthSq() < 1e-6) x.crossVectors(Math.abs(z.y) > .9 ? X : UP, z); x.normalize(); const y = V().crossVectors(z, x), q = { kind, p: p.clone().addScaledVector(z, .012 + (this.made % 9) * .0012), x, y, z, w, h, a: o.a ?? .92, dry: o.dry || 0, t: 0, out: 0, ref: o.ref || null, grow: o.grow || 0, w1: o.w1 || w, h1: o.h1 || h, open: o.open !== false }; this.L.push(q); return q;
  }
  floorY(x, z) { return this.city.plan.height(x, z); }
  /** on whatever ground is here */
  ground(kind, x, z, w, h, along, o = {}) { const y = this.floorY(x, z); if (y === null || y === undefined || y < -2.5 || o.y !== undefined && Math.abs(o.y - y) > 1.2) return null; const e = .25, a = this.floorY(x + e, z) ?? y, b = this.floorY(x, z + e) ?? y, n = Math.abs(a - y) < .1 && Math.abs(b - y) < .1 ? V(y - a, e, y - b) : UP; return this.mark(kind, V(x, y + .008, z), n, along || V(rand(-1, 1), 0, rand(-1, 1)), w, h, o); }
  /** a pool that spreads from under somebody */
  pool(x, z, size, y) { return this.level ? this.ground(POOL, x, z, .12, .12, null, { y, w1: size * (this.level > 1 ? 1 : .6), h1: size * (this.level > 1 ? .85 : .5), grow: .055 }) : null; }
  /** a burst: drops fly in the direction of the blow, the nearest wall behind gets some at once. amt about 0 to 1.5 */
  spray(p, dir, amt, spread = .5) {
    if (!this.level) return; const l = dir.length() || 1, d = dir.clone().divideScalar(l), n = Math.min(this.dn - this.D.length, Math.round((4 + 26 * amt) * this.k)); for (let i = 0; i < n; i++) { const v = d.clone().multiplyScalar(rand(.25, 1) * Math.min(l, 13)).add(V(rand(-1, 1), rand(-.2, 1.1), rand(-1, 1)).multiplyScalar(spread * (2 + l * .16))); this.D.push({ p: p.clone().add(V(rand(-.1, .1), rand(-.12, .12), rand(-.1, .1))), v, s: rand(.005, .013) * (1 + amt * .3), t: 0 }); }
    if (this.level > 1) for (let i = 0; i < 3 * amt; i++) this.fx.smoke.add(p, d.clone().multiplyScalar(rand(.3, 1) * Math.min(l, 8) * .5).add(V(0, .4, 0)), { life: rand(.18, .4), s0: .05, s1: .32, a: .30, c: [.24, .014, .012], drag: 3, up: -2 });
    if (l > 2 && amt > .2) { const o = p.clone().addScaledVector(d, .3), h = this.city.trace(o, d, 4.2, true); if (h && !h.o.soft) { const at = o.clone().addScaledVector(d, h.l), q = this.face(h.o, at, d); if (q && Math.abs(q.y) < .5) this.mark(RUN, at, q, V().crossVectors(UP, q), rand(.5, .8) * (.6 + amt * .5), rand(.7, 1.1) * (.6 + amt * .5), { a: .85 }); } }
  }
  /** which side of a block a point is on */
  face(o, p, d) { if (o.t === 2) return V(p.x - o.x, 0, p.z - o.z).normalize(); if (o.t !== 0) return d.clone().negate().setY(0).normalize(); const a = (p.x - o.x) / o.a, b = (p.y - o.y) / o.b, c = (p.z - o.z) / o.c, A = Math.abs(a), B = Math.abs(b), C = Math.abs(c); return A > B && A > C ? V(Math.sign(a), 0, 0) : C > B ? V(0, 0, Math.sign(c)) : V(0, Math.sign(b), 0); }
  /** a serious wound pumps for a while. at() says where it is now, or null when it is over */
  gush(at, amt, secs) { if (this.level && this.G.length < (this.low ? 4 : 12)) this.G.push({ at, amt, T: secs, t: 0, n: 0 }); }
  // ---------- marks on vehicles ----------
  /** ref: { key, pos, quat, meshes() } a vehicle that can be marked; p and dir in the world: from where and which way the blood came */
  onto(ref, p, dir, size, kind = SPLAT, o = {}) {
    if (!this.level || !ref) return null; const L = ref.meshes?.(); if (!L?.length) return null; const Q = ref.quat, inv = Q.clone().invert(); this.ray.set(p, dir.clone().normalize()); this.ray.near = 0; this.ray.far = 4.5; const side = L.map(m => m.material.side); for (const m of L) m.material.side = THREE.DoubleSide; const H = this.ray.intersectObjects(L, false); L.map((m, i) => [m.material, side[i]]).reverse().forEach(([m, s]) => { m.side = s; }); for (const m of L) if (m.userData.temp) m.geometry.boundingSphere ||= null; const h = H.find(q => q.face); if (!h) return null; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(dir) > 0) n.negate();
    const at = h.point.clone().sub(ref.pos).applyQuaternion(inv), ln = n.applyQuaternion(inv), al = (kind === RUN ? V().crossVectors(UP.clone().applyQuaternion(inv), ln) : V(rand(-1, 1), rand(-1, 1), rand(-1, 1))); if (o.along) al.copy(o.along).applyQuaternion(inv); return this.mark(kind, at, ln, al, size * this.sz, (o.h || size) * this.sz, { ...o, ref });
  }
  get sz() { return this.level > 1 ? 1 : .68; }
  /** water on a vehicle or on one spot of ground */
  /** inside a car after a crash: on the windshield, the side glass, and over the hood when the driver went out that way. d: which way the body was thrown */
  cabin(ref, head, k, d, thrown) {
    if (!this.level) return; const q = ref.quat, f = V(1, 0, 0).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q), left = V(0, 0, -1).applyQuaternion(q), a = d || f, along = a.dot(f) > .5; this.spray(head, a.clone().multiplyScalar(4), clamp(k * 1.4, .15, .9), .35); const I = { open: false };
    this.onto(ref, head, along ? f.clone().addScaledVector(up, .34) : a.clone().addScaledVector(up, .12), .36 + clamp(k, 0, .8) * .42, k > .35 ? SMEAR - 3 : SPLAT2, I); if (along && k > .2) this.onto(ref, head, f.clone().addScaledVector(up, .22).addScaledVector(left, .3), .24 + k * .2, SPLAT2, I); if (k > .3) this.onto(ref, head, left.clone().addScaledVector(up, .06), .34, SPLAT, I);
    if (thrown) this.hood(ref, head);
  }
  /** somebody slid out over the hood */
  hood(ref, head) { const q = ref.quat, f = V(1, 0, 0).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q), left = V(0, 0, -1).applyQuaternion(q); { const h = head.clone().addScaledVector(up, 1.1); this.onto(ref, h.clone().addScaledVector(f, 1.35), up.clone().negate(), .62, SMEAR, { along: f, h: .4 }); this.onto(ref, h.clone().addScaledVector(f, 1.9).addScaledVector(left, .15), up.clone().negate(), .42, SPLAT); }
  }
  wash(ref, k) { let n = 0; for (const q of this.L) if (q.ref && q.ref.key === ref.key) { q.a -= k; n++; } return n; }
  forget(key) { this.L = this.L.filter(q => !q.ref || q.ref.key !== key); }
  count(key) { let n = 0; for (const q of this.L) if (q.ref && q.ref.key === key) n++; return n; }
  // ---------- tires, shoes, bodies ----------
  /** is there something wet to step in here? */
  wetAt(x, z, y = 0) { for (const q of this.L) { if (q.ref || q.kind !== POOL || q.a < .3 || q.dry > .8 || Math.abs(q.p.y - y) > .5) continue; const r = q.w * .5; if ((q.p.x - x) ** 2 + (q.p.z - z) ** 2 < r * r) return q; } return null; }
  /** a wheel: picks blood up in a pool and prints it for a dozen metres. W: the wheel's own memory */
  wheel(W, x, z, y, width = .2) {
    if (!this.level) return; if (W.bx === undefined) { W.bx = x; W.bz = z; return; } const lx = W.bx, lz = W.bz, d = Math.hypot(x - lx, z - lz); if (d > 6) { W.bx = x; W.bz = z; return; } if (d < .45) return; if (this.pools_ && this.wetAt(x, z, y)) W.wet = 1; W.bx = x; W.bz = z; if (!(W.wet > .04)) return; W.wet -= d / (this.level > 1 ? 15 : 8); this.ground(TIRE, (x + lx) / 2, (z + lz) / 2, d * 1.04, width, V(x - lx, 0, z - lz), { a: clamp(W.wet, 0, 1) * .85, dry: .25, y });
  }
  shoe(p, side) { if (!this.level) return; if (this.pools_ && this.wetAt(p.x, p.z, p.y)) p.sole = 1; if (!(p.sole > .05)) return; p.sole -= this.level > 1 ? .07 : .13; const c = Math.cos(p.yaw), s = Math.sin(p.yaw); this.ground(SHOE, p.x + s * side * .10, p.z + c * side * .10, .28, .115, V(c, 0, -s), { a: p.sole * .8, dry: .3, y: p.y }); }
  /** follow a loose body: it splashes where it lands, smears while it slides and lies in a pool in the end. o: { pos(), vel(), amt, over() } */
  watch(o) { if (this.W.length > (this.low ? 5 : 18)) this.W.shift(); const p = o.pos(); if (!p) return o; o.t = 0; o.v = o.vel().clone(); o.last = V(p.x, p.y, p.z); this.W.push(o); return o; }
  // ---------- time ----------
  step(dt) {
    this.t += dt; if (!this.level) return; const S = this.env.S, rain = S.rain > .04 ? S.rain : 0; this.pools_ = 0;
    for (const q of this.D) { q.t += dt; q.v.y -= 9.81 * dt; q.p.addScaledVector(q.v, dt); const y = q.v.y < 0 ? this.floorY(q.p.x, q.p.z) : null; if (y !== null && y !== undefined && q.p.y < y + .01) { q.dead = 1; const h = Math.hypot(q.v.x, q.v.z), s = q.s * rand(9, 21); if (this.level > 1 || Math.random() < .5) this.ground(h > 3 ? STREAK : Math.random() < .5 ? SPLAT : SPLAT2, q.p.x, q.p.z, s * (h > 3 ? 2.1 : 1.3), s * 1.3, V(q.v.x, 0, q.v.z), { a: .9 }); } else if (q.t > 3) q.dead = 1; } this.D = this.D.filter(q => !q.dead);
    for (const g of this.G) { g.t += dt; const p = g.at(); if (!p || g.t > g.T) { g.dead = 1; continue; } const beat = Math.max(0, Math.sin(g.t * 7.5)) ** 3 * (1 - g.t / g.T); g.n += dt * 34 * beat * g.amt * this.k; while (g.n > 1 && this.D.length < this.dn) { g.n--; const a = g.a_ ??= rand(0, 6.28); this.D.push({ p: V(p.x, p.y, p.z), v: V(Math.cos(a) * rand(.5, 1.5), rand(1.1, 2.7) * (1 - .5 * g.t / g.T), Math.sin(a) * rand(.5, 1.5)).add(V(rand(-.3, .3), 0, rand(-.3, .3))), s: rand(.005, .011), t: 0 }); } } this.G = this.G.filter(g => !g.dead);
    for (const o of this.W) { o.t += dt; const p = o.pos(); if (!p || o.over?.() && o.done || o.t > 40) { o.dead = 1; continue; } const v = o.vel(), j = v.distanceTo(o.v), sp = Math.hypot(v.x, v.z), y = this.floorY(p.x, p.z), low = y !== null && y !== undefined && p.y < y + .55; if (low && j > 2.6 && o.t > .05 && !(o.cool > this.t)) { o.cool = this.t + .22; this.ground(sp > 3 ? STREAK : SPLAT, p.x, p.z, (.35 + j * .07) * o.amt * this.sz * (sp > 3 ? 1.7 : 1), (.35 + j * .05) * o.amt * this.sz, v); this.spray(V(p.x, y + .15, p.z), V(v.x * .5, 1.5, v.z * .5), .18 * o.amt); }
      const m = Math.hypot(p.x - o.last.x, p.z - o.last.z); if (low && sp > .8 && m > .55 && o.amt > .35) { if (m < 3) this.ground(SMEAR, (p.x + o.last.x) / 2, (p.z + o.last.z) / 2, m * 1.25, .34 * o.amt * this.sz, V(p.x - o.last.x, 0, p.z - o.last.z), { a: .75 }); o.last.copy(p); } else if (m > .55) o.last.copy(p); o.v.copy(v); if (!o.done && low && sp < .25 && o.t > .8) { o.still = (o.still || 0) + dt; if (o.still > .35) { o.done = 1; if (o.amt > .3) o.pool = this.pool(p.x, p.z, .5 + .9 * Math.min(1.3, o.amt), p.y); } } } this.W = this.W.filter(o => !o.dead);
    for (const q of this.L) { q.t += dt; if (q.kind === POOL && !q.ref) this.pools_++; if (q.grow && q.w < q.w1) { q.w = Math.min(q.w1, q.w + q.grow * dt * (1.6 - q.w / q.w1)); q.h = Math.min(q.h1, q.h + q.grow * dt * (1.6 - q.w / q.w1) * .85); } q.dry = Math.min(1, q.dry + dt * (q.kind === POOL ? .010 : .022) * (rain ? 0 : 1)); if (rain && q.open) q.a -= dt * (.012 + .05 * rain); if (q.out) q.a -= dt * .55; else if (q.t > 260) q.a -= dt * .02; } this.L = this.L.filter(q => q.a > .02 && !(q.ref?.gone?.()));
  }
  frame(cam) {
    if (!this.level) return; const M = this.M, A = this.aB.array, I = this.mesh, R = (this.low ? 70 : 170) ** 2, p = V(), x = V(), y = V(), z = V(); let n = 0; for (const q of this.L) { if (q.ref) { if (!q.ref.shown?.() && q.ref.shown) continue; const Q = q.ref.quat; p.copy(q.p).applyQuaternion(Q).add(q.ref.pos); x.copy(q.x).applyQuaternion(Q); y.copy(q.y).applyQuaternion(Q); z.copy(q.z).applyQuaternion(Q); } else { p.copy(q.p); x.copy(q.x); y.copy(q.y); z.copy(q.z); } if ((p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 > R) continue; M.makeBasis(x.multiplyScalar(q.w), y.multiplyScalar(q.h), z); M.setPosition(p); I.setMatrixAt(n, M); const k = n * 4; A[k] = q.kind; A[k + 1] = Math.min(1, q.a); A[k + 2] = q.dry; A[k + 3] = 0; n++; }
    I.count = n; if (n) { I.instanceMatrix.needsUpdate = true; this.aB.needsUpdate = true; } let m = 0; const s = V(); for (const q of this.D) { const l = q.v.length(); this.q.setFromUnitVectors(X, z.copy(q.v).divideScalar(l || 1)); M.compose(q.p, this.q, s.set(q.s * (1 + Math.min(3, l * .22)), q.s, q.s)); this.drops.setMatrixAt(m++, M); } this.drops.count = m; if (m) this.drops.instanceMatrix.needsUpdate = true;
  }
}
void U;
