// Puts a motorcycle together from a build: the pieces, what holds what, the wheels, and its colors.
import { wearCat } from '../cat.js';
import * as THREE from 'three';
import { BikeModel } from './model.js';
import { wheel } from './wheels.js';
import { CARS } from '../parts.js';
import { PAINTS } from '../catalog.js';
const lin = css => new THREE.Color(css), COL = { crimson: '#c60c14' };
/** Base: the car builder it borrows bonds, bridges and materials from */
export const bikeBuilder = (Base, touching, tireTexture) => class BikeBuilder extends Base {
  constructor(id, c5, fancy, shared) { const D = CARS[id]; super({ materials: c5.base.materials, dead: c5.base.dead, pieces: [], bonds: [], wheels: [] }, { head: { options: [], edges: [], scale: 1 }, bin: null }, fancy, D.id, shared); this.c5 = c5; this.model = new BikeModel(D); this.D = D; this.nm = new WeakSet(); }
  gather(c) { const L = this.model.pieces(c), fresh = L.filter(p => !this.nm.has(p)); this.named(fresh, 'b'); fresh.forEach(p => this.nm.add(p)); return L; }
  dress(c) {
    const M = this.M, css = this.D.X.factory && c.paint === this.D.color ? this.D.X.factory[1] : PAINTS[c.paint]?.[1] || '#f9be18', Y = M.Yellow; Y.color.copy(lin(css || COL.crimson)); const F = { gloss: [.36, 0, .45, .18], satin: [.55, .05, .2, .45], matte: [.85, 0, 0, .6], metallic: [.34, .5, .8, .08], chrome: [.08, 1, .3, .02] }[c.finish] || [.36, 0, .45, .18]; for (const m of [Y, M.RoofPaint, M.Stripe]) { m.roughness = F[0]; m.metalness = F[1]; if (m.isMeshPhysicalMaterial) { const was = m.clearcoat > 0; m.clearcoat = F[2]; m.clearcoatRoughness = F[3]; const wi = m.iridescence > 0; m.iridescence = 0; if (was !== m.clearcoat > 0 || wi) m.needsUpdate = true; } } M.RoofPaint.color.copy(Y.color);
    this.was ||= Object.fromEntries(['HeadLens', 'TailRed'].map(n => [n, M[n].userData.c0])); M.HeadLens.color.copy(this.was.HeadLens); M.TailRed.color.copy(this.was.TailRed); this.beam ||= new THREE.Color(); this.beam.setRGB(1, .96, .88); this.tailK = 1; this.glass = [new THREE.Color('#0d1214'), .4]; }
  assemble(c) {
    this.dress(c); const list = []; for (const p of this.gather(c)) list.push({ ...p, i: list.length, subs: p.subs.map(s => ({ ...s, src: s })) }); wearCat(this, list, c, 'bike'); const bonds = touching(list.map(p => p.bk === 'main' ? p : p)).filter(([a, b]) => list[a].bk === list[b].bk); this.bridge(list, bonds); return { bike: 1, geoB: { F: this.D.F, S: this.D.S }, materials: this.base.materials, dead: this.base.dead, pieces: list, bonds, wheels: this.wheels(c), body: this.bodyNow(c), glass: {}, open: true };
  }
  bodyNow(c) { const b = this.D.body; b.cfgNow = c; const S = this.D.S; if (S.tipAt) { const t = S.tipAt[0], u = S.tipAt[1] || t; b.tips = [t[0], t[1], [Math.abs(t[2]), Math.abs(u[2])]]; b.tipZ = S.tipAt.map(q => q[2]); } b.grip = S.grip; b.shockA = S.shockA; b.shockB = S.shockB; return b; }
  wheels(c) {
    const D = this.D, S = D.S, F = D.F, O = k => D.opt(c, k) || {}, mi = this.mi, rimC = { black: 'SatinBlack', silver: 'Alu', gold: 'Gold', blue: 'BlueAno', red: 'RedAno', green: 'GreenAno', orange: 'BlockOrange', white: 'WhiteCoat', pink: 'CatP' }, rim = O('rims').mat || rimC[c.rimfin] || S.rimM || 'SatinBlack', hub = O('hubs').m || S.hubM || 'Alu', sp = O('spokes').m || 'Disc', cast = O('rims').cast, M = { tire: mi.Rubber, stud: mi.Disc, disc: mi.Disc }, s = D.tune(c), dwF = O('fsize').dw || 0, dwR = O('rsize').dw || 0, common = { rimM: mi[rim], hubM: mi[hub], spokeM: mi[sp], cast, heavy: O('spokes').heavy, tire: s.tire, lock: c.tube !== 'mousse' && !cast };
    const WF = cast ? { R: s.Ra[0], w: .060, rim: .2159, rimW: .044 } : { R: s.Ra[0], w: .040 + dwF, rim: .2667, rimW: .0235 }, WR = cast ? { R: s.Ra[1], w: .078, rim: .2159, rimW: .060 } : { R: s.Ra[1], w: (S.hwR || .058) + dwR, rim: .2413 + (O('rsize').drim || 0), rimW: .0285 };
    const f = O('rotorF'), r = O('rotorR'); return [{ name: 'Wheel_F', p: [F.xF, S.Rf, 0], tire: null, parts: wheel({ ...common, front: true, W: WF, disc: (f.r || S.discF) / 2000, wave: f.wave }, M) }, { name: 'Wheel_R', p: [F.xR, S.Rr, 0], tire: null, parts: wheel({ ...common, front: false, W: WR, disc: (r.r || S.discR) / 2000, wave: r.wave, solid: r.solid, teeth: +c.rear49, sprM: mi[{ alu: 'Alu', steel: 'Graphite', red: 'RedAno', duo: 'Gold' }[c.sprm] || 'Alu'] }, M) }];
  }
  tireMat() { return null; }
};
