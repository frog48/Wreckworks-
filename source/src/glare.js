// What a lens does when it is pointed at the sun: a soft bloom, a faint star and a few ghosts strung through the middle of the picture. It fades
// behind buildings, trees and cloud, and never gets bright enough to hide the road.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tex = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n); for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, a = clamp(f(Math.hypot(u, v), Math.atan2(v, u), u, v), 0, 1); im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 255 * a; } g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); };
export class Glare {
  constructor(scene, hide) {
    const soft = tex(128, r => Math.max(0, 1 - r) ** 2.6), star = tex(256, (r, a) => Math.max(0, 1 - r) ** 2 * (Math.abs(Math.cos(a * 3)) ** 60 * .7 + Math.abs(Math.cos(a * 3 + .5)) ** 120 * .4)), ring = tex(128, r => r > .97 ? 0 : (.25 + .75 * Math.max(0, r - .55) / .42) * (r > .9 ? (.97 - r) / .07 : 1) * .55); this.k = 0; this.t = 0; this.items = [[soft, 0, .62, 0xfff0d2, .55], [star, 0, .95, 0xfff6e6, .34], [soft, 0, 1.7, 0xffd9a0, .16], [ring, 1.45, .10, 0x9fd0ff, .10], [ring, 1.85, .22, 0xffc58a, .06], [soft, .55, .06, 0xffb070, .16], [ring, 2.35, .34, 0xa8ffd8, .035]].map(([m, at, s, c, a]) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, color: c, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: true })); o.renderOrder = 30; o.frustumCulled = false; scene.add(o); hide?.push(o); return { o, at, s, a }; });
  }
  /** blocked(origin, direction): is something solid in the way? */
  update(dt, cam, dir, strength, blocked) {
    const f = V().set(0, 0, -1).applyQuaternion(cam.quaternion), on = strength > .02 && f.dot(dir) > .35; if ((this.t -= dt) < 0) { this.t = .09; this.open = on && !blocked(cam.position, dir) ? 1 : 0; } const goal = on ? this.open * strength : 0; this.k += (goal - this.k) * Math.min(1, dt * 7); const vis = this.k > .008; for (const q of this.items) q.o.visible = vis; if (!vis) return;
    const S = V().copy(dir).multiplyScalar(50).applyQuaternion(cam.quaternion.clone().invert()), z = -Math.max(.1, -S.z), n = V().set(S.x / -z, S.y / -z, -1), t = Math.tan(cam.fov * Math.PI / 360), edge = clamp(1.5 - Math.hypot(n.x / (t * cam.aspect), n.y / t) * .8, 0, 1); for (const q of this.items) { const D = 2, m = 1 - q.at; q.o.position.set(n.x * m * D, n.y * m * D, -D).applyQuaternion(cam.quaternion).add(cam.position); q.o.scale.setScalar(q.s * t * 2 * D); q.o.material.opacity = q.a * this.k * (q.at ? edge : .4 + .6 * edge); }
  }
}
