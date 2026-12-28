// Airbags: a hard hit to the front fills the bags in the wheel and the dash within a few hundredths of a second; then they hang there, limp, until the car is repaired.
import * as THREE from 'three';
export class Airbags {
  constructor({ sound, fx }) { this.sound = sound; this.fx = fx; this.t = -1; const g = new THREE.SphereGeometry(1, 20, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(y, z), k = 1 + .035 * Math.cos(a * 8) * Math.hypot(y, z); P.setXYZ(i, x, y * k, z * k); } g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ color: 0xe9e6de, roughness: .95 }); this.bags = [0, 1].map(() => { const b = new THREE.Mesh(g, m); b.visible = false; b.castShadow = true; return b; }); }
  /** eye: where the driver's eyes are, in the car. The wheel is ahead of and below them */
  fire(host, eye) { if (this.t >= 0) return false; this.t = 0; this.bags.forEach((b, i) => { b.position.set(eye[0] + (i ? .62 : .46), eye[1] - .30, i ? -eye[2] : eye[2]); b.home = b.position.y; host.add(b); b.visible = true; b.scale.setScalar(.02); }); this.sound?.burst('lowpass', 1500, 160, .7, .8, .16); this.sound?.burst('highpass', 2600, 1200, .8, .35, .3, .02); return true; }
  step(dt) { if (this.t < 0 || this.t > 4) return; this.t += dt; const t = this.t, k = t < .05 ? t / .05 : t < .32 ? 1 : Math.max(.30, 1 - (t - .32) * 1.1); this.bags.forEach((b, i) => { const big = i ? 1.12 : 1; b.scale.set(.17 * (k < 1 && t > .3 ? k * .8 : k), .27 * big * (.45 + .55 * k), .28 * big * (.55 + .45 * k)); b.position.y = b.home - (t > .32 ? (1 - k) * .16 : 0); b.rotation.x = t > .32 ? (1 - k) * .3 : 0; }); }
  clear() { this.t = -1; for (const b of this.bags) { b.visible = false; b.removeFromParent(); } }
}
