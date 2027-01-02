// The solid outline of a vehicle: front, middle, rear, cabin, nose, tail and wheels, each its own shape. After every blow the shapes are measured
// again from the bricks that are still on and where they have been pushed, so a crushed nose gives way and a lost hood no longer stops anything.
// The player, city traffic, racers and other players all use this.
import RAPIER from '@dimforge/rapier3d-compat';
import { G_CAR, G_NPC, G_WALL, G_DEB, groups } from './layers.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), AX = [['x', 0], ['y', 1], ['z', 2]];

export class Regions {
  /** hulls: { name: [hx, hy, hz, x, y] }; at0(p): where a brick belongs, as [x, y, z] */
  constructor(hulls, pieces, at0) {
    this.of = pieces; this.R = Object.entries(hulls).map(([k, [hx, hy, hz, x, y]]) => {
      const lo = [x - hx, y - hy, -hz], hi = [x + hx, y + hy, hz]; if (k === 'front' || k === 'rear') { const X = []; for (const p of pieces) { const c = at0(p); if (c[1] > lo[1] && c[1] < hi[1] + .1 && Math.abs(c[2]) < hz) X.push(c[0]); } X.sort((a, b) => a - b); if (X.length > 50) { if (k === 'front') hi[0] = clamp(X[Math.floor(X.length * .996)], hi[0], hi[0] + .55); else lo[0] = clamp(X[Math.floor(X.length * .004)], lo[0] - .55, lo[0]); } }
      const P = pieces.filter(p => { if (k === 'cap' && !/Shell_/.test(p.a)) return false; const c = at0(p); return c[0] > lo[0] - .1 && c[0] < hi[0] + .1 && c[1] > lo[1] - .1 && c[1] < hi[1] + .12 && Math.abs(c[2]) < hz + .1; });
      return { k, lo, hi, P, e: this.ends(P, (p, j) => at0(p)[j]) };
    });
  }
  ends(P, get) { return AX.map(([, j]) => { const v = Float32Array.from(P, p => get(p, j)).sort(), n = v.length; return n ? [v[Math.floor(n * .03)], v[Math.ceil(n * .97) - 1]] : [0, 0]; }); }
  /** [{ k, on, half: [x, y, z], mid: [x, y, z] }] for the bricks that are left. live(p), at(p) -> vector */
  now(live, at) {
    return this.R.map(r => {
      const L = r.P.filter(live), on = r.P.length < 6 ? r.k !== 'cap' : L.length > r.P.length * .14; if (!on || r.P.length < 6) return { k: r.k, on, half: r.lo.map((v, j) => (r.hi[j] - v) / 2), mid: r.lo.map((v, j) => (r.hi[j] + v) / 2) };
      const e = this.ends(L, (p, j) => { const c = at(p); return j ? j === 1 ? c.y : c.z : c.x; }), lo = r.lo.slice(), hi = r.hi.slice(); for (const j of [0, 1, 2]) { const S = hi[j] - lo[j]; if (j !== 1) lo[j] += clamp(e[j][0] - r.e[j][0], -.10, S * .8); hi[j] += clamp(e[j][1] - r.e[j][1], -S * .8, .10); if (hi[j] - lo[j] < .08) { const m = clamp((hi[j] + lo[j]) / 2, r.lo[j] + .04, r.hi[j] - .04); lo[j] = m - .04; hi[j] = m + .04; } }
      return { k: r.k, on: true, half: lo.map((v, j) => (hi[j] - v) / 2), mid: lo.map((v, j) => (hi[j] + v) / 2) };
    });
  }
}
/** put measured shapes on the physics body. cols: { name: collider } */
export function apply(list, cols, oy) { for (const s of list) { const c = cols[s.k]; if (!c) continue; if (c.isEnabled() !== s.on) c.setEnabled(s.on); if (!s.on) continue; c.setHalfExtents({ x: s.half[0], y: s.half[1], z: s.half[2] }); c.setTranslationWrtParent({ x: s.mid[0], y: s.mid[1] - oy, z: s.mid[2] }); } return list; }
/** shapes for sight lines and shots: [lo, hi, name] in the vehicle's own space */
export const blocks = (list, wheels = [], R = .33) => [...list.filter(s => s.on).map(s => [s.mid.map((v, j) => v - s.half[j]), s.mid.map((v, j) => v + s.half[j]), s.k]), ...wheels.map(w => [[w[0] - R, w[1] - R, w[2] - .13], [w[0] + R, w[1] + R, w[2] + .13], 'wheel'])];
export const plain = hulls => Object.entries(hulls).map(([k, [hx, hy, hz, x, y]]) => ({ k, on: true, half: [hx, hy, hz], mid: [x, y, 0] }));

/** wheels stop against walls, posts and other vehicles. The road holds them up through the suspension, so the ground is left out */
export function wheelShape(world, body, p, r, half, oy, member = G_CAR) { const S = Math.SQRT1_2; return world.createCollider(RAPIER.ColliderDesc.cylinder(half, r).setTranslation(p[0], p[1] - oy, p[2]).setRotation({ x: S, y: 0, z: 0, w: S }).setDensity(0).setFriction(.3).setRestitution(.05).setCollisionGroups(wheelGroups(member)), body); }
export const wheelGroups = member => groups(member, G_WALL | G_NPC | (member === G_NPC ? G_CAR : 0) | G_DEB);

/** hood, middle, trunk and cabin of a city car, from the curves it was built with */
export function trafficHulls(T) {
  const S = T.S, at = (c, x) => { let i = 0; while (i < c.length - 2 && c[i + 1][0] < x) i++; const [a, h] = c[i], [b, k] = c[i + 1]; return h + (k - h) * clamp((x - a) / (b - a || 1), 0, 1); }, pil = S.G.pillars, x0 = T.xT + .06, x1 = T.xN - .06, hood = clamp(pil[0][2] + .15, x0 + .8, x1 - .3), boot = clamp(pil[pil.length - 1][3] - .1, x0 + .25, hood - .5), low = S.sill[S.sill.length >> 1][1] + .02, hz = S.W / 2 - .02;
  const box = (a, b, y0, y1, z) => [(b - a) / 2, (y1 - y0) / 2, z, (a + b) / 2, (y0 + y1) / 2], mid = (a, b) => at(S.sh, (a + b) / 2); return { front: box(hood, x1, low, mid(hood, x1), hz - .03), mid: box(boot, hood, low, mid(boot, hood), hz), rear: box(x0, boot, low, mid(x0, boot), hz - .02), roof: box(boot, hood, mid(boot, hood), T.H - .05 - (S.kind === 'taxi' ? .2 : 0), S.G.zt) };
}
