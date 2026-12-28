// The driver: a jointed figure whose hands are solved onto the wheel rim and whose feet are solved onto the pedals.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = V(0, 1, 0);
const mat = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
export class Driver {
  /** bare: only the movements, for a figure drawn by somebody else */
  constructor(parent, bare) {
    const g = this.g = new THREE.Group(); parent.add(g); const M = { suit: mat(0x2b3d63), dark: mat(0x1b1d22, .7), skin: mat(0xc58c6b, .6), helmet: mat(0xe9e6df, .35), stripe: mat(0xf0b400, .5), glove: mat(0x25262a, .8), belt: mat(0x8f1d1a, .9), shade: mat(0x101318, .15), boot: mat(0x17181b, .6) };
    const none = bare && new THREE.BufferGeometry(), add = (geo, m, p = g) => { const o = new THREE.Mesh(none || geo, m); if (bare) { geo.dispose(); o.visible = false; } o.castShadow = true; p.add(o); return o; }, limb = (r0, r1, len, m) => { const c = new THREE.CylinderGeometry(r1, r0, len, 12, 1), o = add(c, m); o.userData.len = len; const a = add(new THREE.SphereGeometry(r0, 12, 8), m, o), b = add(new THREE.SphereGeometry(r1, 12, 8), m, o); a.position.y = -len / 2; b.position.y = len / 2; return o; };
    this.torso = new THREE.Group(); g.add(this.torso);
    const prof = [[0, .0], [.115, .0], [.135, .06], [.128, .17], [.150, .30], [.163, .40], [.135, .455], [.055, .485], [0, .487]].map(p => new THREE.Vector2(p[0], p[1])); const chest = add(new THREE.LatheGeometry(prof, 20), M.suit, this.torso); chest.scale.set(.70, 1, 1.12);
    for (const s of [-1, 1]) { const b = add(new THREE.BoxGeometry(.012, .43, .042), M.belt, this.torso); b.position.set(.104, .235, s * .065); b.rotation.set(s * -.07, 0, .03); } const lap = add(new THREE.BoxGeometry(.03, .045, .27), M.belt, this.torso); lap.position.set(.088, .035, 0);
    this.neck = new THREE.Group(); this.neck.position.set(.005, .475, 0); this.torso.add(this.neck); const nk = add(new THREE.CylinderGeometry(.045, .052, .08, 12), M.skin, this.neck); nk.position.y = .02;
    this.head = new THREE.Group(); this.head.position.y = .145; this.neck.add(this.head); const face = add(new THREE.SphereGeometry(.088, 20, 16), M.skin, this.head); face.scale.set(1.02, 1.18, .9); face.position.set(.008, -.012, 0);
    const nose = add(new THREE.ConeGeometry(.012, .035, 8), M.skin, this.head); nose.position.set(.098, -.012, 0); nose.rotation.z = -.35; const chin = add(new THREE.SphereGeometry(.042, 12, 8), M.skin, this.head); chin.position.set(.042, -.082, 0); const gl = add(new THREE.CylinderGeometry(.092, .092, .036, 20, 1, true, Math.PI / 2 - 1.05, 2.1), M.shade, this.head); gl.position.set(.008, .012, 0); gl.material.side = THREE.DoubleSide;
    const hel = add(new THREE.SphereGeometry(.118, 26, 18, 0, Math.PI * 2, 0, Math.PI * .5), M.helmet, this.head); hel.position.set(-.008, .025, 0); hel.scale.set(1.06, 1.0, .95); const back = add(new THREE.SphereGeometry(.118, 24, 16, Math.PI * .5 + 1.05 - Math.PI, Math.PI * 2 - 2.1 - .0, Math.PI * .45, Math.PI * .32), M.helmet, this.head); back.position.copy(hel.position); back.scale.copy(hel.scale); back.rotation.y = Math.PI / 2 + 1.05; back.material.side = THREE.DoubleSide;
    const st = add(new THREE.TorusGeometry(.1185, .008, 6, 30, Math.PI), M.stripe, this.head); st.position.copy(hel.position); st.scale.copy(hel.scale);
    this.arms = [-1, 1].map(s => ({ s, up: limb(.047, .040, .27, M.suit), lo: limb(.039, .029, .245, M.suit), hand: this.hand(add, M.glove, s) }));
    this.legs = [-1, 1].map(s => ({ s, up: limb(.076, .058, .41, M.suit), lo: limb(.055, .040, .40, M.suit), foot: this.boot(add, M.boot) }));
    const hip = add(new THREE.SphereGeometry(.13, 16, 10), M.suit); hip.scale.set(.95, .72, 1.12); this.hips = hip;
    this.H = V(-.215, .375, -.34); hip.position.copy(this.H); this.reset();
  }
  hand(add, m, s) { const h = new THREE.Group(); this.g.add(h); const palm = add(new THREE.BoxGeometry(.075, .028, .082), m, h); palm.position.set(.02, .0, 0); for (let i = 0; i < 4; i++) { const f = add(new THREE.CapsuleGeometry(.0095, .038, 3, 8), m, h); f.position.set(.062, -.012, -.030 + i * .020); f.rotation.z = .95; } const t = add(new THREE.CapsuleGeometry(.011, .034, 3, 8), m, h); t.position.set(.035, .014, -s * .043); t.rotation.set(s * .5, 0, 1.2); return h; }
  boot(add, m) { const f = new THREE.Group(); this.g.add(f); const s = add(new THREE.CapsuleGeometry(.042, .155, 4, 10), m, f); s.rotation.z = Math.PI / 2; s.scale.set(.82, 1, 1); s.position.set(.075, -.038, 0); const a = add(new THREE.CylinderGeometry(.042, .046, .09, 12), m, f); a.position.y = .008; return f; }
  reset() { Object.assign(this, { lx: 0, lz: 0, vx: 0, vz: 0, look: 0, t: 0, shift: 0, health: 1, state: 'ok', limp: 0, gasF: 0, footZ: 0, nod: 0 }); this.g.visible = true; }
  place(o, a, b) { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); o.scale.y = l / o.userData.len; }
  /** two-bone solve; the elbow or knee bends toward pole */
  solve(a, t, l1, l2, pole) { const d = t.clone().sub(a); let L = d.length(); const max = (l1 + l2) * .995; if (L > max) { d.multiplyScalar(max / L); L = max; } const n = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); return [a.clone().addScaledVector(n, x).addScaledVector(p, h), a.clone().add(d)]; }
  update(dt, c) {   // c: accel (car axes, g), wheel angle, gas, brake, gear, shifting, speed, look
    this.t += dt; const out = this.state !== 'ok' && this.state !== 'hurt'; this.limp += ((out ? 1 : 0) - this.limp) * Math.min(1, dt * 4); const L = this.limp;
    // the body is a damped mass on a belt: it leans against real acceleration
    const k = 90, d = 13, bump = c.jolt || 0; this.vx += (-c.ax * 9.81 * .85 - this.lx * k - this.vx * d) * dt; this.vz += (-c.az * 9.81 * .95 - this.lz * k - this.vz * d) * dt; this.lx = clamp(this.lx + this.vx * dt, -.10, .22); this.lz = clamp(this.lz + this.vz * dt, -.20, .20); this.nod += (bump - this.nod) * Math.min(1, dt * 14);
    const breathe = Math.sin(this.t * 1.7) * .004 * (1 - L), rev = c.gear < 0 && c.speed < -.15 && !out ? 1 : 0; this.look += ((rev ? -1.05 : clamp(c.wheel * .16, -.5, .5) * (c.speed > 2 ? 1 : .4)) - this.look) * Math.min(1, dt * 4.5);
    const recline = .33 - this.lx * 1.1 - L * .62 - breathe - rev * .05; this.torso.position.copy(this.H).add(V(0, this.nod * .3, 0)); this.torso.rotation.set(0, 0, 0); this.torso.rotation.order = 'YZX'; this.torso.rotation.z = recline; this.torso.rotation.x = this.lz * 1.0 + L * .22; this.torso.rotation.y = rev * -.38 + this.look * .12;
    this.neck.rotation.set(-this.lz * .5 + L * .2, this.look, -recline * .82 + this.lx * .5 - L * .85 + this.nod * 1.5); this.torso.updateMatrix(); const sh = s => V(.0, .405, s * .165).applyMatrix4(this.torso.matrix);
    // hands: hold the rim and turn with it, re-gripping past a comfortable angle
    const C = V(.16, .70, -.34), ax = V(0, 0, 1), ay = V(.35, .937, 0), n = V(.937, -.35, 0); this.shift = c.shifting ? Math.min(1, this.shift + dt * 9) : Math.max(0, this.shift - dt * 5);
    for (const a of this.arms) {
      const base = a.s > 0 ? .18 : Math.PI - .18, turn = clamp(c.wheel, -1.35, 1.35) + Math.sin(c.wheel * 1.2) * .12, th = base + turn, dir = ax.clone().multiplyScalar(Math.cos(th)).addScaledVector(ay, Math.sin(th)), S = sh(a.s); let grip = C.clone().addScaledVector(dir, .178).addScaledVector(n, -.028);
      let toKnob = 0; const own = c.grip && c.grip[a.s > 0 ? 'R' : 'L']; if (own) grip = V(...own); if (a.s > 0 && !own) { toKnob = this.shift; const knob = V(.14, .625, .0); grip.lerp(knob, toKnob * toKnob * (3 - 2 * toKnob)); } if (L > .01) grip.lerp(V(.02, .47, -.34 + a.s * .15), L);
      const fw = grip.clone().sub(S).normalize(), wrist = grip.clone().addScaledVector(fw, -.055), [E, T] = this.solve(S, wrist, .27, .245, V(-.25, -1, a.s * .55)); this.place(a.up, S, E); this.place(a.lo, E, T); a.hand.position.copy(T);
      const x = fw, z = ax.clone().multiplyScalar(-Math.sin(th)).addScaledVector(ay, Math.cos(th)).multiplyScalar(-a.s * (1 - toKnob)).add(V(0, 0, toKnob)).normalize(), y = V().crossVectors(z, x).normalize(); a.hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y)));
    }
    // feet: the right foot moves between accelerator and brake and presses what is really being pressed
    const wantBrake = c.brake > .03 && c.brake >= c.gas * .8 ? 1 : 0; this.footZ += (wantBrake - this.footZ) * Math.min(1, dt * 16); const press = wantBrake ? c.brake : c.gas;
    for (const l of this.legs) { const hip = this.H.clone().add(V(.02, -.01, l.s * .085)), rf = l.s > 0, z = rf ? -.215 - .115 * this.footZ : -.49, lift = rf ? Math.sin(this.footZ * Math.PI) * .035 : 0, ankle = V(.535 + (rf ? press * .022 : 0), .285 + lift, z), [K, A] = this.solve(hip, ankle, .41, .40, V(-.1, 1, rf ? .10 : -.12)); this.place(l.up, hip, K); this.place(l.lo, K, A); l.foot.position.copy(A); l.foot.rotation.set(0, 0, .62 - (rf ? press * .30 : .05) - L * .2); }
  }
}
