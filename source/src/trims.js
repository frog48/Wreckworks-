// The parts of a building that stick out: window sills, lintels, frames, stone piers, shop fronts, drain pipes, door lamps.
// They are real blocks. Only the walls near the camera carry them, from one pool of instances, so a whole city of them costs a single draw call.
import * as THREE from 'three';
const S = v => v / 256, B = (x, y, w, h, out, c, k = 1) => [S(x + w / 2), 1 - S(y + h / 2), S(w), S(h), out, c, k];   // a block measured on the 256-pixel picture of one bay
const STONE = [.60, .56, .48], PALE = [.66, .65, .62], DARK = [.075, .07, .068], WHITE = [.74, .74, .72], METAL = [.20, .20, .20], own = null;   // own: the wall's tint
const PARTS = {
  2: [B(56, 0, 9, 256, .13, own, 1.04), B(191, 0, 9, 256, .13, own, 1.04), B(66, 160, 124, 9, .12, own, 1.08), B(66, 176, 124, 72, .05, own, .82)],
  3: [B(0, 0, 14, 256, .20, own, 1.0), B(242, 0, 14, 256, .20, own, 1.0), B(14, 206, 228, 12, .17, own, 1.05)],
  4: [B(70, 209, 116, 11, .14, STONE), B(70, 39, 116, 16, .07, STONE), B(79, 57, 6, 152, .035, STONE, .9), B(171, 57, 6, 152, .035, STONE, .9)],
  5: [B(18, 201, 114, 11, .14, STONE), B(18, 47, 114, 16, .07, STONE), B(126, 201, 114, 11, .14, STONE), B(126, 47, 114, 16, .07, STONE)],
  6: [B(72, 223, 112, 11, .15, STONE, .95), B(60, 72, 12, 14, .10, STONE, .95), B(184, 72, 12, 14, .10, STONE, .95), B(119, 12, 18, 20, .10, STONE, .95)],
  7: [B(0, 0, 256, 36, .14, DARK), B(0, 36, 256, 7, .20, DARK, 1.6), B(0, 214, 256, 42, .07, DARK, .9), B(0, 43, 9, 171, .10, DARK, 1.2), B(114, 43, 7, 171, .07, DARK, 1.2), B(183, 43, 7, 171, .07, DARK, 1.2)],
  9: [B(16, 192, 224, 11, .15, PALE, .85)], 14: [B(12, 206, 232, 20, .20, own, .92), B(20, 36, 216, 8, .08, own, .95)],
  18: [B(68, 178, 120, 11, .10, WHITE), B(76, 44, 104, 8, .06, WHITE), B(76, 52, 8, 126, .04, WHITE), B(172, 52, 8, 126, .04, WHITE)], 19: [B(30, 193, 196, 11, .14, own, 1.05), B(0, 228, 256, 9, .07, own, .92), B(0, 18, 256, 8, .07, own, .92)],
};
const PIPES = { 4: 1, 5: 1, 6: 1, 9: 1, 18: 1 }, CELL = 48;
export class Trims {
  constructor(city, low) {
    this.city = city; this.low = low; this.cap = low ? 1500 : 6500; this.R = low ? 34 : 64; this.grid = new Map(); this.at = new THREE.Vector3(1e9, 0, 0);
    for (const f of city.plan.faces) { if (!PARTS[f.st]) continue; f.mark = 0; const n = Math.ceil(f.L / CELL); const seen = new Set(); for (let i = 0; i <= n; i++) { const k = Math.floor((f.x + f.ux * f.L * i / n) / CELL) + ',' + Math.floor((f.z + f.uz * f.L * i / n) / CELL); if (seen.has(k)) continue; seen.add(k); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(f); } }
    const g = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3)); const m = this.mesh = new THREE.InstancedMesh(g, city.mats.solid, this.cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3), 3); m.frustumCulled = false; m.count = 0; m.castShadow = !low; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); city.group.add(m);
  }
  update(cam, k = 1) {
    if (this.at.distanceToSquared(cam) < 36 && k === this.k) return; this.at.copy(cam); this.k = k; const R = this.R * k, M = this.mesh.instanceMatrix.array, C = this.mesh.instanceColor.array, cap = this.cap; let n = 0; const tick = this.tick = (this.tick || 0) + 1;
    const put = (f, u, y, w, h, out, c, q) => { if (n >= cap) return; const i = n * 16, x = f.x + f.ux * u + f.nx * out / 2, z = f.z + f.uz * u + f.nz * out / 2, j = n * 3; M[i] = f.ux * w; M[i + 1] = 0; M[i + 2] = f.uz * w; M[i + 3] = 0; M[i + 4] = 0; M[i + 5] = h; M[i + 6] = 0; M[i + 7] = 0; M[i + 8] = f.nx * out; M[i + 9] = 0; M[i + 10] = f.nz * out; M[i + 11] = 0; M[i + 12] = x; M[i + 13] = y; M[i + 14] = z; M[i + 15] = 1; C[j] = c[0] * q; C[j + 1] = c[1] * q; C[j + 2] = c[2] * q; n++; };
    const list = []; for (let i = Math.floor((cam.x - R) / CELL); i <= (cam.x + R) / CELL; i++) for (let j = Math.floor((cam.z - R) / CELL); j <= (cam.z + R) / CELL; j++) for (const f of this.grid.get(i + ',' + j) || []) { if (f.mark === tick || f.off) continue; f.mark = tick; const dx = cam.x - f.x, dz = cam.z - f.z, o = dx * f.nx + dz * f.nz, s = dx * f.ux + dz * f.uz; if (o < -.5 || o > R) continue; const e = Math.max(0, -s, s - f.L), d = Math.hypot(o, e); if (d < R) list.push([d, f, o, s]); }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, f, o, s] of list) {
      const P = PARTS[f.st], bw = f.L / f.nb, fh = (f.y1 - f.y0) / f.nf, half = Math.sqrt(Math.max(0, R * R - o * o)), b0 = Math.max(0, Math.floor((s - half) / bw)), b1 = Math.min(f.nb - 1, Math.floor((s + half) / bw)); const top = cam.y + half * .8;
      for (let j = 0; j < f.nf; j++) { const y = f.y0 + j * fh; if (y > top || y < cam.y - 50) continue; for (let b = b0; b <= b1; b++) for (const p of P) put(f, (b + p[0]) * bw, y + p[1] * fh, p[2] * bw, p[3] * fh, p[4], p[5] || f.col, p[6]); }
      const hi = Math.min(f.y1, top + 6), lo = f.y0; if (PIPES[f.st] && f.L > 7 && hi > lo + 2) { const t = [.34, f.L - .34][f.seed & 1]; put(f, t, (lo + hi) / 2, .10, hi - lo, .14, METAL, f.st === 18 ? 3.2 : 1); for (let y = lo + 1.6; y < hi; y += 3.2) put(f, t, y, .20, .06, .17, METAL, .8); if (lo < 1) put(f, t, lo + .16, .13, .30, .24, METAL, 1); }
      if (lo < .6 && f.st !== 7 && f.st !== 18) put(f, f.L / 2, lo + .24, f.L, .48, .09, PALE, .62);                                     // foundation course
      if (f.st === 7) for (let b = b0; b <= b1; b++) if ((b + f.seed) % 2 === 0) { put(f, (b + S(152)) * bw, lo + fh * .86, .16, .24, .26, METAL, .7); put(f, (b + S(152)) * bw, lo + fh * .83, .12, .08, .24, [1.6, 1.4, 1.0], 1); }      // a lamp over the door
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
}
