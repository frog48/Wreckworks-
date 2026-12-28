// Turns a build of an aircraft into bricks, wheels, glass and colors.
import { buildHeli } from './heli.js';
import { wearCat } from '../cat.js';
import * as THREE from 'three';
import { buildF16 } from './f16.js';
import { buildCessna } from './cessna.js';
import { PAINTS, TWO, LAMPS } from './spec.js';
import { CARS } from '../parts.js';
import { HKit } from '../hero/body.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** a wheel. w: half width, half: only the outer side (the nose wheel is two of these back to back) */
function wheel(r, w, m, half) {
  const K = new HKit(), P = (n, mt, d, prof, seg = 28) => { K.lathe('Wheel', n, '07', mt, V(0, 0, 0), V(0, 0, d), prof, { seg }); }; P('tire', 'Rubber', 1, [[r * .60, -w], [r * .90, -w], [r * .985, -w * .7], [r, -w * .3], [r, w * .3], [r * .985, w * .7], [r * .90, w], [r * .60, w]], 34);
  for (const d of half ? [half] : [1, -1]) { P('rim', m, d, [[r * .62, w * .88], [r * .56, w * .80], [r * .50, w * .30], [r * .24, w * .42], [r * .20, w * .9], [0, w * .95]]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; K.lathe('Wheel', 'rim', '07', 'Black', V(Math.cos(a) * r * .38, Math.sin(a) * r * .38, d * w * .36), V(0, 0, d), [[0, 0], [r * .055, 0], [r * .055, .004], [0, .005]], { seg: 10 }); K.lathe('Wheel', 'rim', '07', 'Polished', V(Math.cos(a + .5) * r * .22, Math.sin(a + .5) * r * .22, d * w * .72), V(0, 0, d), [[0, 0], [r * .03, 0], [0, .008]], { seg: 6 }); } } return K.P;
}
const FIN = { matte: [.86, .04, 0, .6], satin: [.48, .14, .25, .4], gloss: [.32, .04, .7, .10], metallic: [.30, .62, .85, .08], chrome: [.08, 1, .3, .02] };
export const planeBuilder = (Base, touching) => class PlaneBuilder extends Base {
  constructor(id, c5, fancy, shared) { const D = CARS[id]; super({ materials: c5.base.materials, dead: c5.base.dead, pieces: [], bonds: [], wheels: [] }, { head: { options: [], edges: [], scale: 1 }, bin: null }, fancy, D.id, shared); this.D = D; }
  dress(c) {
    const M = this.M, jet = this.D.plane === 'jet', F = [...(FIN[c.finish] || FIN.satin)], w = c.weather === 'worn' ? 1 : 0; if (w) F[0] = Math.min(.95, F[0] + .2); const cols = jet ? [PAINTS[c.paint][1], ...(TWO[c.camo] || TWO.none)] : [PAINTS[c.paint][1], PAINTS[c.paint2][1], PAINTS[c.paint3][1]]; if (jet && c.camo === 'none') cols[1] = cols[2] = cols[0];
    [M.Yellow, M.RoofPaint, M.Stripe].forEach((m, i) => { m.color.set(cols[i]); if (w) m.color.lerp(new THREE.Color('#77736a'), .16); m.roughness = F[0]; m.metalness = F[1]; if (m.isMeshPhysicalMaterial) { const was = m.clearcoat > 0, wi = m.iridescence > 0; m.clearcoat = F[2]; m.clearcoatRoughness = F[3]; m.iridescence = 0; if (was !== m.clearcoat > 0 || wi) m.needsUpdate = true; } });
    this.was ||= Object.fromEntries(['HeadLens', 'TailRed', 'Leather', 'Trim'].map(n => [n, M[n].userData.c0])); for (const n in this.was) M[n].color.copy(this.was[n]); for (const [n, h, i] of [['ScreenLit', '#40beff', 1.1], ['ScreenRed', '#ff3c28', 1.1], ['Screen', '#0a1c2c', .25], ['HaloLED', LAMPS[c.lampc] || '#6dff7a', 2.6], ['RedLed', '#ff1408', .9]]) if (M[n]) { M[n].emissive.set(h); M[n].emissiveIntensity = i; } this.beam ||= new THREE.Color(); this.beam.setRGB(1, .96, .88); this.tailK = 1;
    this.glass = { stock: [new THREE.Color('#9fb2ba'), .20], smoke: [new THREE.Color('#2a3034'), this.D.plane === 'jet' ? .24 : .40], gold: [new THREE.Color('#a07a22'), .34], blue: [new THREE.Color('#1c468c'), .42], green: [new THREE.Color('#1c5a3a'), .40] }[c.tint] || [new THREE.Color('#9fb2ba'), .20];
  }
  assemble(c) {
    this.dress(c); const D = this.D, jet = D.plane === 'jet', key = JSON.stringify(Object.entries(c).filter(([k]) => !/^(paint|paint2|paint3|finish|engine|flame|spool|fcs|frame|tank|gearstr|brakes|hudc|tint|lampc|vapor|gunfx|secfx|nozzle|weather|pitch|wing|help|off)$/.test(k))); this.kept ||= new Map(); let B = this.kept.get(key); if (!B) { B = jet ? buildF16(c) : D.plane === 'heli' ? buildHeli(c) : buildCessna(c); this.named(B.P, 'a' + this.kept.size); if (this.kept.size > 10) this.kept.clear(); this.kept.set(key, B); }
    const list = B.P.map((p, i) => ({ ...p, i, subs: p.subs.map(s => ({ ...s, src: s })) })), bonds = (wearCat(this, list, c, 'plane'), touching(list)).filter(([a, b]) => list[a].bk === list[b].bk && list[a].n !== 'pane' && list[b].n !== 'pane'); this.bridge(list, bonds); this.root(list, bonds);
    const b = D.body, tundra = c.gearx === 'tundra', heli = D.plane === 'heli', R = jet ? .36 : heli ? .06 : tundra ? .30 : .22, RN = jet ? .235 : heli ? .06 : tundra ? .26 : .19, rm = jet ? 'WhiteCoat' : c.gearx === 'chrome' ? 'Polished' : 'WhiteCoat', k2 = 'r' + R + rm; this.rw ||= {}; if (!this.rw[k2]) { const W = [wheel(RN, jet ? .040 : .034, rm, -1), wheel(RN, jet ? .040 : .034, rm, 1), wheel(R, jet ? .085 : tundra ? .11 : .075, rm), wheel(R, jet ? .085 : tundra ? .11 : .075, rm)]; W.forEach((P, i) => this.named(P, k2 + i)); this.rw[k2] = W.map(P => P.map(p => ({ kind: p.n, ...p.subs[0] }))); }
    const wheels = b.wheels.map((p, i) => ({ name: ['Nose_Wheel', 'Nose_Wheel', 'Left_Main_Wheel', 'Right_Main_Wheel'][i], p: [p[0], i < 2 ? RN : R, p[2]], parts: this.rw[k2][i], tire: null })); return { materials: this.base.materials, dead: this.base.dead, pieces: list, bonds, wheels, body: b, glass: b.glass, open: true };
  }
  /** every moving part needs one brick that its hinge holds, and nothing may start out unattached */
  root(list, bonds) {
    const near = new Map(), adj = list.map(() => []); for (const [a, b] of bonds) { adj[a].push(b); adj[b].push(a); } const seen = new Uint8Array(list.length); void near; for (let i = 0; i < list.length; i++) { if (seen[i]) continue; const g = [i]; seen[i] = 1; for (let k = 0; k < g.length; k++) for (const j of adj[g[k]]) if (!seen[j]) { seen[j] = 1; g.push(j); } if (g.some(j => list[j].anchorBase || list[j].fixed)) continue; const p = this.D.body.rig[list[i].bk]?.p; let best = g[0], bd = 1e9; if (p) for (const j of g) { const q = list[j].p0, d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d < bd) { bd = d; best = j; } } list[best] = Object.assign(list[best], { anchorBase: 1 }); if (p) for (const j of g) { const q = list[j].p0; if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < bd + .5) list[j].anchorBase = 1; } }
  }
  tireMat() { return null; }
};
