// Turns a build of the tank into bricks, wheels and colors. The four corner road wheels are the ones the rest of the game knows about; the others belong to the rig.
import { wearCat } from '../cat.js';
import * as THREE from 'three';
import { buildTank, AXLES, WR, LINK, GAUGE } from './model.js';
import { PAINT, CAMOS } from './spec.js';
import { CARS } from '../parts.js';
import { HKit } from '../hero/body.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Z = V(0, 0, 1);
/** one double road wheel with rubber rims, dished steel, hub and bolts */
export function roadWheel(r = WR, side = 1) { const K = new HKit(), c = (m, z, d, prof, seg = 26) => K.lathe('Wheel', 'part', '07', m, V(0, 0, z), V(0, 0, d), prof, { seg }); for (const s of [-1, 1]) { const z = s * .135; c('Rubber', z - .065, 1, [[r * .84, 0], [r * .985, 0], [r, .015], [r, .115], [r * .985, .13], [r * .84, .13]], 30); c('Yellow', z - .055, 1, [[.09, .035 + (s < 0 ? .04 : 0)], [r * .50, .030 + (s < 0 ? .04 : 0)], [r * .74, .055], [r * .85, 0], [r * .85, .11], [r * .74, .075], [r * .50, .060], [.09, .065]], 26); } const f = side; c('Graphite', f * .16, f, [[0, 0], [.10, 0], [.10, .055], [.075, .085], [0, .088]], 20); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; K.lathe('Wheel', 'part', '07', 'Alu', V(Math.cos(a) * .155, Math.sin(a) * .155, f * .195), V(0, 0, f), [[0, 0], [.015, 0], [.013, .014], [0, .015]], { seg: 6 }); } return K.P; }
export const tankBuilder = (Base, touching) => class TankBuilder extends Base {
  constructor(id, c5, fancy, shared) { const D = CARS[id]; super({ materials: c5.base.materials, dead: c5.base.dead, pieces: [], bonds: [], wheels: [] }, { head: { options: [], edges: [], scale: 1 }, bin: null }, fancy, D.id, shared); this.D = D; }
  dress(c) {
    const M = this.M, C = CAMOS[c.camo] || CAMOS.none, F = { matte: [.88, .02, 0, .6], satin: [.55, .06, .2, .45], gloss: [.34, 0, .55, .14], metallic: [.32, .6, .8, .08], chrome: [.08, 1, .3, .02] }[c.finish] || [.88, 0, 0, .6]; M.Yellow.color.set((PAINT[c.paint] || PAINT.tan)[1]); M.RoofPaint.color.set(c.camo === 'none' ? (PAINT[c.paint] || PAINT.tan)[1] : C[0]); M.Stripe.color.set(C[1]);
    for (const m of [M.Yellow, M.RoofPaint, M.Stripe]) { m.roughness = F[0]; m.metalness = F[1]; if (m.isMeshPhysicalMaterial) { const was = m.clearcoat > 0, wi = m.iridescence > 0; m.clearcoat = F[2]; m.clearcoatRoughness = F[3]; m.iridescence = 0; if (was !== m.clearcoat > 0 || wi) m.needsUpdate = true; } }
    this.was ||= Object.fromEntries(['HeadLens', 'TailRed', 'Leather', 'Trim'].map(n => [n, M[n].userData.c0])); for (const n in this.was) M[n].color.copy(this.was[n]); for (const [n, h, i] of [['ScreenLit', '#40beff', 1.1], ['ScreenRed', '#ff3c28', 1.1], ['Screen', '#0a1c2c', .25], ['HaloLED', '#6dff7a', 2.6]]) if (M[n]) { M[n].emissive.set(h); M[n].emissiveIntensity = i; } this.beam ||= new THREE.Color(); this.beam.setRGB(1, .96, .88); this.tailK = 1; this.glass = [new THREE.Color('#0d1214'), .4];
  }
  assemble(c) {
    this.dress(c); const key = JSON.stringify(Object.entries(c).filter(([k]) => !/^(paint|finish|engine|cooling|trans|drive|brakes|susp|firefx|kickp|mgfx|mgsnd|terrain|trackhd|off|tracks)$/.test(k))); this.kept ||= new Map(); let B = this.kept.get(key); if (!B) { B = buildTank(c); this.named(B.P, 't' + this.kept.size); if (this.kept.size > 12) this.kept.clear(); this.kept.set(key, B); }
    const list = B.P.map((p, i) => ({ ...p, i, subs: p.subs.map(s => ({ ...s, src: s })) })), bonds = (wearCat(this, list, c, 'tank'), touching(list)).filter(([a, b]) => list[a].bk === list[b].bk); this.bridge(list, bonds);
    const b = this.D.body; Object.assign(b, { muzzle: B.muzzle, tw: B.tw, mg: B.mg, tcfg: { tracks: c.tracks, skirt: c.skirt } }); if (!this.rw) { this.rw = {}; for (const s of [-1, 1]) { const P = roadWheel(WR, s); this.named(P, 'rw' + s); this.rw[s] = P.map(p => ({ kind: 'rim', ...p.subs[0] })); } }
    const wheels = [[0, -1], [0, 1], [6, -1], [6, 1]].map(([i, s]) => ({ name: 'Road_Wheel', p: [AXLES[i], WR + LINK, s * GAUGE], parts: this.rw[s], tire: null })); return { materials: this.base.materials, dead: this.base.dead, pieces: list, bonds, wheels, body: b, glass: {}, open: true };
  }
  tireMat() { return null; }
};
