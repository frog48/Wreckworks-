// One set of injury rules for everybody: people on foot, drivers in traffic and players. A body has six parts, a health from 1 to 0 and a bleed rate.
// Speeds are in mph for somebody hit by a vehicle, and in m/s of sudden change for somebody sitting in one.
export const PART = ['head', 'chest', 'left arm', 'right arm', 'left leg', 'right leg'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const fresh = () => ({ hp: 1, bleed: 0, w: [0, 0, 0, 0, 0, 0], lost: 0, why: '' });
/** how likely a blow of so many mph is to kill somebody on foot: nothing under 14, about a quarter at 25, nearly always from 40 */
export const deadly = mph => mph < 14 ? 0 : mph < 25 ? lerp(.02, .28, (mph - 14) / 11) : mph < 40 ? lerp(.28, .93, (mph - 25) / 15) : Math.min(1, .93 + (mph - 40) * .007);
/** weight counts too: a motorcycle hurts less than a car, a truck or bus more */
export const heft = kg => clamp(.72 + .28 * Math.log2(Math.max(200, kg) / 400) / 2, .65, 1.22);
const wound = (b, i, k) => { b.w[i] = clamp(b.w[i] + k, 0, 1); };
/** a limb can go in explosions, under trains, in a jet crash and at very high speed */
const limb = (b, p, r) => { if (r() < p) b.lost |= 1 << (2 + (r() * 4 | 0)); if (r() < p - .45) b.lost |= 1 << (2 + (r() * 4 | 0)); };
/** somebody on foot is struck. o: mph, kg, high (a flat tall front), kind 'car' | 'train' | 'blast' | 'crush' | 'shot' | 'fall', part, r (random) */
export function foot(b, o) {
  const r = o.r || Math.random, kind = o.kind || 'car', k = (o.mph || 0) * (kind === 'car' ? heft(o.kg || 1500) : 1), side = r() < .5 ? 0 : 1; b.why = kind; let die = deadly(k), hurt = clamp((k - 5) / 26, 0, 1);
  if (kind === 'shot') { const h = o.part === 'head', t = o.part === 'torso'; die = h ? 1 : t ? .35 : .04; hurt = h ? 1 : t ? .72 : .42; wound(b, h ? 0 : t ? 1 : o.part === 'arm' ? 2 + side : 4 + side, h ? 1 : .8); } else {
    if (o.high) { wound(b, 1, hurt * (.5 + .5 * r())); wound(b, 0, hurt * r()); } else { wound(b, 4 + side, hurt * (.6 + .5 * r())); wound(b, 5 - side, hurt * r() * .8); wound(b, 0, clamp((k - 14) / 22, 0, 1) * (.3 + .7 * r())); wound(b, 1, clamp((k - 12) / 26, 0, 1) * r()); } wound(b, 2 + side, hurt * r() * .7);
    limb(b, kind === 'train' ? .75 : kind === 'blast' ? clamp((k - 45) / 45, 0, .8) : kind === 'crush' ? .2 : clamp((k - 62) / 45, 0, .7), r); }
  if (r() < die || b.lost && r() < .5) b.hp = 0; else b.hp = clamp(b.hp - hurt * (.55 + .4 * r()), b.lost ? .1 : .06, 1); const rate = kind === 'shot' ? .022 : k < 9 ? 0 : clamp((k - 8) / 26, 0, 1) * .016; b.bleed = Math.max(b.bleed, b.lost ? .035 : rate * (.6 + .8 * r())); return b;
}
/** somebody sitting in a vehicle. dv: how much its speed changed at once (m/s), way: 'front' | 'rear' | 'side' | 'rollover', crush: how far the cabin came in, floor: struck from below, guard: belts, cage and helmet, soft: how easily this person is hurt */
export function seat(b, o) {
  const r = o.r || Math.random, tol = { front: 22, rear: 26, side: 16, rollover: 13 }[o.way] * (o.floor ? 1.6 : 1) * (o.guard || 1), q = o.dv / tol, crush = o.crush || 0, flat = o.way === 'side' || o.way === 'rollover', loss = Math.max(0, q - .45) ** 2 * 1.6 * (o.soft || 1) + Math.max(0, crush - .06) * (flat ? 2.2 : 1.1), side = o.left ? 0 : 1; b.why = o.way;
  const k = clamp(loss * 1.6, 0, 1); if (q > .30) { wound(b, 0, (o.way === 'front' || flat ? .16 : .06) + k * (.5 + .5 * r())); if (q > .4) wound(b, o.way === 'side' ? 2 + side : 1, k * (.6 + .4 * r()) + .05); if (o.way === 'front') wound(b, 4 + (r() * 2 | 0), k * r() + clamp(crush * 3, 0, .8)); wound(b, 2 + (r() * 2 | 0), k * r() * .8); }
  b.hp = clamp(b.hp - loss, 0, 1); if (loss > .12) b.bleed = Math.max(b.bleed, clamp(loss, 0, 1) * .012 * (.6 + .8 * r())); if (o.dv > 42 || crush > .34 && o.dv > 28) limb(b, .5, r); return loss;
}
/** time passes: blood is lost, small wounds close by themselves */
export function tick(b, dt) { if (b.hp <= 0) return; if (b.bleed > 0) { b.hp -= b.bleed * dt; b.bleed = Math.max(0, b.bleed - (b.bleed < .006 ? .00030 : .00005) * dt); } if (b.hp <= 0) { b.hp = 0; b.bled = 1; } }
export const state = b => b.hp <= 0 ? 'dead' : b.hp < .32 ? 'out' : b.hp < .8 ? 'hurt' : null;
/** k: 1 stops the bleeding and heals fully, less heals that share */
export function heal(b, k) { if (b.hp <= 0 && k < 1) return; b.hp = Math.min(1, Math.max(0, b.hp) + k); b.bleed = 0; b.bled = 0; b.lost = k >= 1 ? 0 : b.lost; for (let i = 0; i < 6; i++) b.w[i] = Math.max(0, b.w[i] - k * 1.2); }
/** in words, worst first */
export function words(b) { const L = b.w.map((v, i) => [v + (i > 1 && b.lost >> i & 1 ? 9 : 0), i]).filter(q => q[0] > .1).sort((x, y) => y[0] - x[0]).slice(0, 2), t = L.map(([v, i]) => v > 5 ? `lost ${PART[i]}` : v < .34 ? (i === 0 || i > 3 ? `bruised ${PART[i]}` : `cut ${PART[i]}`) : v < .68 ? (i === 1 ? 'cracked ribs' : `badly cut ${PART[i]}`) : i === 0 ? 'head injury' : i === 1 ? 'broken ribs' : `broken ${PART[i]}`); return t.join(', '); }
/** for the network: small whole numbers, checked on the way in */
export const pack = b => [Math.round(b.hp * 100), Math.round(b.bleed * 1000), b.lost, ...b.w.map(v => Math.round(v * 9))];
export const valid = a => Array.isArray(a) && a.length === 9 && a.every(Number.isInteger) && a[0] >= 0 && a[0] <= 100 && a[1] >= 0 && a[1] <= 60 && a[2] >= 0 && a[2] < 64 && a.slice(3).every(v => v >= 0 && v <= 9);
export const unpack = a => ({ hp: a[0] / 100, bleed: a[1] / 1000, lost: a[2], w: a.slice(3).map(v => v / 9), why: '' });
