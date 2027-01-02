// What a build is, for whichever car is in the garage: which pieces a choice swaps, what fits with what, and what it all does to the physics.
// The names exported here always belong to the car in use; use('supra') points them at the other one.
import { MIX, tidy } from './tint.js';
import { sixGap } from './hero/rear.js';
import { ENGINES, PAINTS, CATS, KEEP } from './catalog.js';
import { DEFS } from './cars.js';
import { HEROES } from './hero/hero.js';
import { BIKES } from './bike/specs.js';
import { catSlots } from './cat.js';
import { adminSlots, isAdm } from './hero/admin.js';
import { dualGap } from './hero/rear.js';
import { bikeCatalogue, bikeFigures } from './bike/mods.js';
import { TANK, tankCatalogue, tankFigures } from './tank/spec.js';
import { F16, C172, HELI, planeCatalogue, planeFigures } from './plane/spec.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
const lerpT = (t, x) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * clamp((x - a) / (b - a), 0, 1); } return t[t.length - 1][1]; };
export { ENGINES, PAINTS, CATS, KEEP };
export const ROLL = v => .011 * (1 + (v / 50) ** 2);           // rolling resistance grows with speed

const PANELS = [      // what comes off with each panel, and what it weighs
  { id: 'hood', name: 'Hood', kg: 18, re: /^(Hood|Intake_Scoop)$/, view: 'bay', cd: .012 }, { id: 'front', name: 'Front bumper', kg: 14, re: /^(Front_Bumper|Lower_Grille|Front_Signal_Lights|Front_Splitter|Front_Canards|Front_Tow_Hook|Rally_Lamps|Push_Bumper)$/, view: 'front', cd: .05 },
  { id: 'rear', name: 'Rear bumper', kg: 12, re: /^(Rear_Bumper|Reverse_Lights|Rear_Diffuser|Exhaust_Surround|Third_Brake_Light|Left_Taillight|Right_Taillight|Rear_Tow_Hook)$/, view: 'rear', cd: .03 },
  { id: 'doorL', name: 'Left door', kg: 24, re: /^Left_(Door|Rear_Door|Mirror|Side_Glass)$/, trim: 'Left_Window_Trim', view: 'sideL', cd: .02 }, { id: 'doorR', name: 'Right door', kg: 24, re: /^Right_(Door|Rear_Door|Mirror|Side_Glass)$/, trim: 'Right_Window_Trim', view: 'side', cd: .02 },
  { id: 'fendL', name: 'Left front fender', kg: 6, re: /^Left_(Front_Fender|Front_Arch|Front_Flare|Side_Vent)$/, view: 'wellL', cd: .015 }, { id: 'fendR', name: 'Right front fender', kg: 6, re: /^Right_(Front_Fender|Front_Arch|Front_Flare|Side_Vent)$/, view: 'well', cd: .015 },
  { id: 'quartL', name: 'Left rear quarter', kg: 9, re: /^Left_(Rear_Quarter|Rear_Arch|Rear_Flare|Side_Marker)$/, view: 'rearL', cd: .015 }, { id: 'quartR', name: 'Right rear quarter', kg: 9, re: /^Right_(Rear_Quarter|Rear_Arch|Rear_Flare|Side_Marker)$/, view: 'rearR', cd: .015 },
  { id: 'deck', name: 'Rear deck', kg: 10, re: /^(Rear_Deck|Spoiler|Rear_Louvers|Spare_Wheel)$/, view: 'rear', cd: .01 }, { id: 'roof', name: 'Roof panel', kg: 15, re: /^(Roof|Roof_Rail|Left_Roof_Rail|Right_Roof_Rail|Roof_Trim|Light_Bar)$/, view: 'high', cd: .04 },
  { id: 'glassR', name: 'Rear glass', kg: 14, re: /^(Rear_Glass|Left_Quarter_Glass|Right_Quarter_Glass|Left_Third_Glass|Right_Third_Glass)$/, view: 'rear', cd: .02 }, { id: 'skirtL', name: 'Side sills', kg: 4, re: /_Rocker_Panel$/, view: 'side', cd: .004 }, { id: 'under', name: 'Underbody panels', kg: 9, re: /^Underbody_/, view: 'under', cd: .02 },
];
/** boost pressure the kit gives at this rpm once it has caught up, wide open */
export function boostAt(s, rpm) { const b = s.boost; if (!b) return 0; const f = rpm / s.redline; if (b.type === 'centri') return b.psi * clamp(f, 0, 1.05) ** 1.7; if (b.type === 'tvs') return b.psi * clamp((rpm - 500) / 1300, 0, 1) * (1 - .10 * Math.max(0, f - .7) / .3); return b.psi * clamp((rpm - b.on) / (b.full - b.on), 0, 1) ** 1.4; }
export const boostGain = (s, psi) => 1 + psi / 14.7 * (s.boost?.gain || 0);
export function torqueAt(s, rpm, psi = boostAt(s, rpm)) { let t = lerpT(s.torque, rpm) * boostGain(s, psi) - (s.boost?.drag || 0) * (rpm / s.redline) ** 1.2 * psi / Math.max(1, s.boost?.psi || 1); return Math.min(t, s.fuelW / Math.max(60, rpm * Math.PI / 30)); }
/** how much of the tire still touches the road when it leans by this many degrees; wide tires lose it sooner */
export const contact = (deg, hw = .134) => 1 / (1 + (Math.max(0, Math.abs(deg) - 1.6) / (22 * (.134 / hw) ** .7)) ** 1.6);

function catalogue(D) {
  adminSlots(D); if (!D.slots.some(s => s.id === 'mix')) D.slots.push(MIX());
  const { K, slots: SLOTS, body } = D, SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s])), PANEL_LIST = PANELS, turbo = c => !!opt(c, 'boost').z && !/centri|tvs/.test(opt(c, 'boost').z.type);
  const STOCK = { ...Object.fromEntries(SLOTS.filter(s => s.kind !== 'kit').map(s => [s.id, s.def ?? s.opts[0].id])), off: [] };
  const NONE = {}, NIL = { id: 'none', name: '' }, opt = (c, id) => SLOT[id] ? SLOT[id].opts.find(x => x.id === String(c[id])) || SLOT[id].opts[0] : NIL;
  const plateText = (v, s = SLOT.plateText) => String(v ?? s.def).toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, s.max);
  /** limits of a slider can depend on the parts: camber on the arms, ride height on the springs */
  const limits = (c, id) => { const s = SLOT[id]; if (id === 'psi') return [s.min, psiMax(c)]; if (id === 'camF' || id === 'camR') return opt(c, id === 'camF' ? 'armF' : 'armR').cam; if (id === 'rideF' || id === 'rideR') { const S = opt(c, 'susp'); return S.adj ? [S.lo, S.hi] : [0, 0]; } return [s.min, s.max]; };
  /** older saves had one value for both ends of the car */
  const update = c => { const r = { ...c }; if ('camber' in c && !('camF' in c)) { r.camF = -c.camber; r.camR = -c.camber * .6; const arm = v => v > 5 ? 'adj' : v > 2 ? 'camber' : 'stock'; r.armF = arm(c.camber); r.armR = arm(c.camber * .6); } if ('ride' in c && !('rideF' in c)) r.rideF = r.rideR = c.ride; if ('spring' in c && !('springF' in c)) r.springF = r.springR = c.spring; if ('damp' in c && !('dampB' in c)) r.dampB = r.dampR = c.damp; return r; };
  const clean = c0 => { const r = { ...STOCK, off: [] }; if (c0 && typeof c0 === 'object') { const c = update(c0); for (const s of SLOTS) { if (s.kind === 'kit' || !(s.id in c)) continue; if (s.kind === 'range') { const v = +c[s.id]; if (Number.isFinite(v)) r[s.id] = clamp(v, s.min, s.max); } else if (s.kind === 'mix') r[s.id] = tidy(c[s.id]); else if (s.kind === 'text') r[s.id] = plateText(c[s.id], s); else if (s.opts.some(x => x.id === String(c[s.id]))) r[s.id] = String(c[s.id]); } if (Array.isArray(c.off)) r.off = PANEL_LIST.map(p => p.id).filter(p => c.off.includes(p)); } return settle(r); };
  const same = (a, b) => SLOTS.every(s => s.kind === 'kit' || a[s.id] === b[s.id]) && [...a.off].sort().join() === [...b.off].sort().join();
  const psiMax = c => Math.max(3, Math.min(opt(c, 'boost').max || 3, opt(c, 'tune').psi, opt(c, 'guts').gutpsi + (opt(c, 'engine').gutadd || 0) + (opt(c, 'block').gutadd || 0) + (opt(c, 'crank').gutadd || 0) + (opt(c, 'heads').gutadd || 0) + (SLOT.oilinj ? opt(c, 'oilinj').gutadd2 || 0 : 0)));
  const fam = c => ENGINES[c.engine].fam;

  /** Why a choice cannot be fitted to this build, or null when it can. */
  function blocked(c, slot, id) {
    if (id === STOCK[slot]) return slot === 'boost' ? null : null; const B = opt(c, 'boost'), T = turbo(c), none = c.boost === 'none', F = fam(c), new_ = SLOT[slot].opts?.find(x => x.id === id);
    if (D.id === 'c5') {
      if (slot === 'intake') { if (F !== 'ls') return 'Fits LS engines only'; if (B.valley) return 'The supercharger replaces the manifold'; if (id === 'itb' && T) return 'Does not work with boost'; if (id === 'dual' && !none) return 'Without boost only'; }
      if (slot === 'boost' && new_.valley && F === 'i6') return 'Needs a V engine'; if (slot === 'headers' && id === 'shorty' && F !== 'ls') return 'Fits LS engines only';
      if (slot === 'air' && id !== 'panel') { if (T || /centri/.test(c.boost)) return 'The boost kit brings its own intake'; if (c.intake === 'itb' || c.intake === 'dual') return 'Each throttle breathes on its own'; }
    } else {
      if (D.gen) { const O = new_ || {}, itb = O.man === 'itb' && id !== STOCK.intake; if (slot === 'intake') { if (B.valley) return 'The blower brings its own manifold'; if (/itb/.test(id) && !none || /Without boost/.test(O.note || '') && !none) return 'Without boost only'; } if (slot === 'headers' && (T || !none && !B.valley && !/centri/.test(B.kit || ''))) return 'The turbos have their own manifold'; if (slot === 'air' && id !== 'panel' && (T || B.valley || B.kit === 'centri')) return 'The boost kit brings its own intake'; if (slot === 'boost' && O.needV8 && ENGINES[c.engine].cyl < 8) return 'Needs a V8'; if (slot === 'boost' && O.valley && /^(i4|i6|jz|r2|f6)$/.test(F) && O.kit !== 'screw' && O.kit !== 'tvs') return 'Needs a V engine'; if (slot === 'boost' && O.valley && /^(r2|f6)$/.test(F)) return 'Will not fit this engine'; if (slot === 'wall' && O.need !== undefined) { const L = opt(c, 'susp').drop - (/bush|pocket/.test(c.flares || '') ? .025 : 0); if (L > O.need + .001) return O.need < -.08 ? 'Needs a 4 inch lift' : 'Needs a lift'; } if (slot === 'susp' && 0) return null; if (/^(scpulley|hexch|icooler)$/.test(slot) && !B.valley) return 'Needs the blower'; if (slot === 'als' && !T) return 'Needs a turbo'; if (slot === 'cooler' && B.valley) return 'The blower has its own cooler'; if (/^(piping|couplers|bov)$/.test(slot) && B.valley) return 'Not with this blower'; void itb; }
      else if (slot === 'intake' && id === 'itb' && !none) return 'Without boost only'; if (!D.gen && slot === 'air' && !/^(stock|hybrid|none)$/.test(c.boost)) return 'The boost kit brings its own intake'; if (slot === 'air' && c.intake === 'itb') return 'Each throttle breathes on its own';
      if (!D.gen && slot === 'headers' && !(none || B.belt)) return 'The turbos have their own manifold'; if (!D.gen && slot === 'cooler' && id !== 'light' && /^(stock|hybrid)$/.test(c.boost)) return 'Needs a front-mount kit';
    }
    if (slot === 'wall' && new_.big) return giant({ ...c, wall: id }); if (new_?.mudw && !opt(c, 'wall').big) return 'Needs taller off-road tires'; if (slot === 'rimw' && /^hd/.test(id) && !opt(c, 'width').mudw) return 'Needs a wide mud tire'; if ((slot === 'tcase' || slot === 'flock') && SLOT.conv4 && c.conv4 === 'none') return SLOT.conv4.opts[1].four === 1 ? 'Needs the 4WD conversion' : 'Needs the two-speed transfer case';
    if (slot === 'brace' && (D.id === 'c5' ? /^(vent|duct)$/.test(c.hood) : c.hood === 'slats' && id !== 'box')) return 'Does not clear this hood';
    if (slot === 'conv' && !opt(c, 'trans').soft) return 'Needs an automatic'; if (slot === 'camgear' && 0) return null; if (slot === 'seqv' && !/^(stock|hybrid)$/.test(c.boost)) return 'For the factory twins'; if (slot === 'reson' && c.exhaust !== 'stock') return 'Part of the stock exhaust';
    if (slot === 'air' && id === 'panel' && c.boost !== STOCK.boost && !none) return 'Needs the stock airbox';
    if (slot === 'grille' && c.front !== 'stock') return 'Needs the stock front bumper'; if (slot === 'width' && /steam|drag/.test(id) && (c.flares ?? 'x') === 'stock') return 'Needs wider fenders'; if (slot === 'wsize' && ((id === '17' && /big|ceramic|mono|track/.test(c.brakes)) || (id === '16' && !/stock|budget|drag/.test(c.brakes)) || (id === '18' && c.brakes === 'mono'))) return 'These brakes need larger wheels';
    if (slot === 'brakes' && id === 'mono' && +c.wsize < 19) return 'Needs 19 inch wheels'; if (slot === 'brakes' && +c.wsize < 18 && /big|ceramic|track/.test(id)) return 'Needs 18 inch wheels'; if (slot === 'brakes' && +c.wsize < 17 && id === 'sport') return 'Needs 17 inch wheels';
    if (/^(cooler|piping|couplers|bov)$/.test(slot) && none) return 'Needs a turbo or supercharger'; if (/^(hotside|gate|turbofin|downpipe)$/.test(slot) && (none || (slot !== 'turbofin' && !T))) return slot === 'turbofin' ? 'Needs a turbo or supercharger' : 'Needs a turbo'; if (slot === 'cooler' && id !== 'light' && B.fmic) return id === 'large' ? 'This kit already has one' : null;
    if (slot === 'harness' && /bucket|race|carbon|body/.test(c.seats)) return 'These seats bring their own'; if (slot === 'inj' && c.fuel === 'stock' && /i80|i120|i210/.test(id)) return 'Needs billet rails'; if (slot === 'flarefin' && c.flares === 'stock') return 'Needs overfenders'; if (/^(lipfin|lug)$/.test(slot) && c.wheel === 'stock') return 'Not on the stock wheel'; if (slot === 'wingfin' && c.spoiler === 'none') return 'Needs a wing'; if (slot === 'midpipe' && /^race|side/.test(c.exhaust)) return 'This exhaust is one piece';
    if (slot === 'exhaust' && id === 'side' && c.skirts === 'flat') return null; if (slot === 'tips' && c.exhaust === 'side') return 'The exhaust ends at the side'; if (slot === 'battery' && id === 'trunk' && c.strip === 'race') return null; if (slot === 'airkit' && !opt(c, 'susp').air) return 'Needs air suspension'; if (slot === 'battery' && id === 'trunk' && opt(c, 'susp').air) return 'The air tanks take that space';
    return null;
  }
  const FIT = ['boost', 'intake', 'air', 'headers', 'grille', 'brakes', 'width', 'wsize', 'cooler', 'harness', 'piping', 'couplers', 'bov', 'hotside', 'gate', 'turbofin', 'downpipe', 'inj', 'flarefin', 'wingfin', 'midpipe', 'tips', 'airkit', 'battery', 'lipfin', 'lug', 'brace', 'conv', 'seqv', 'reson', 'wall', 'width', 'rimw', 'tcase', 'flock', 'scpulley', 'hexch', 'icooler', 'als'].filter(k => SLOT[k]);
  /** Parts that no longer fit after a change go back to stock, so a build is always one that could really be bolted together. */
  function settle(c) {
    for (let k = 0; k < 2; k++) for (const s of FIT) if (blocked(c, s, c[s])) c[s] = STOCK[s];
    if (c.boost === 'none') c.psi = STOCK.psi; else c.psi = clamp(c.psi, SLOT.psi.min, psiMax(c)); const S = opt(c, 'susp');
    if (!S.adj) for (const k of ['rideF', 'rideR', 'springF', 'springR', 'dampB', 'dampR']) c[k] = STOCK[k]; if (!opt(c, 'bars').barset) c.barF = c.barR = 100; for (const k of ['rideF', 'rideR', 'camF', 'camR']) { const [a, b] = limits(c, k); c[k] = clamp(c[k], a, b); } return c;
  }

  /** the list of swaps for a build, in order: later ones also replace pieces that earlier ones brought in (a manifold on a swapped engine) */
  function swaps(c) {
    const F = fam(c), out = [], ids = ['engine', 'boost', ...Object.keys(D.swap).filter(k => k !== 'engine' && k !== 'boost')];
    for (const id of ids) {
      if (c[id] === STOCK[id] || c[id] === undefined) continue; const O = opt(c, id); if (O.geo === 0 || O.drop) continue; const g = O.geo || O.id, r = D.swap[id], re = typeof r === 'function' ? r(c) : r, na = D.id === 'supra' && c.boost === 'none' ? [`${id}|${g}@na`] : [];
      out.push({ slot: id, look: !!O.mat && O.geo === undefined, keys: [...na, `${id}|${g}@${F}`, `${id}|${g}`], rm: re && new RegExp(re) });
    }
    if (D.id === 'c5' && c.boost !== 'none' || D.id === 'supra' && !/^(stock|hybrid|none)$/.test(c.boost)) out.push({ slot: 'x', keys: [], rm: /^Lower_Grille:back/ });            // so the intercooler can be seen through the grille
    if (c.lights === 'halo') out.push({ slot: 'lights', keys: ['lights|halo'], rm: null }); if (opt(c, 'cooler').geo === 'large' || c.cooler === 'large') out.push({ slot: 'cooler', keys: ['cooler|large'], rm: /^Intercooler:(core|bar|tank)/ });
    if (opt(c, 'susp').air) out.push({ slot: 'airkit', keys: ['airkit|' + c.airkit], rm: null });
    return out;
  }
  /** material and size changes that need no new geometry. Colour choices come last so they win over a kit's own finish */
  const LATE = ['aerofin', 'wingfin', 'flarefin', 'covers', 'blockfin', 'coilcol', 'tiefin', 'hcoat', 'piping', 'couplers', 'turbofin'];
  function looks(c) {
    const out = { mat: [], scale: [], drop: [] }, ids = [...SLOTS.filter(s => s.opts && s.kind !== 'kit' && !LATE.includes(s.id)).map(s => s.id), ...LATE];
    for (const id of ids) { if (c[id] === STOCK[id] && !opt(c, id).mat) continue; const O = opt(c, id); for (const [re, to, from] of O.mat || []) out.mat.push([new RegExp(re), to, from || null]); for (const [re, k] of O.scale || []) out.scale.push([new RegExp(re), k]); if (O.drop) out.drop.push(new RegExp(O.drop)); } return out;
  }

  // ---- tire and fender: how low the car can go before rubber meets metal ----
  /** highest rise of the wheel into the body, in metres, for one axle */
  function room(c, ax) {
    if (D.gen && opt(c, 'wall').big) { const cut = opt(c, 'fcut').cut || 0, R = D.base.R + opt(c, 'wall').dR; return body.roomTop + cut + (/bush|pocket|over/.test(c.flares || '') ? .018 : 0) - (D.base.R + R) - .006; } if (D.gen) { const w = width(c, ax), g = Math.abs((ax ? c.camR : c.camF) * RAD), fl = opt(c, 'flares').track || 0, R = D.base.R + (opt(c, 'wall').dR || 0), out = body.zw + (ax ? c.offR : c.offF) / 1000 + fl + (opt(c, 'axleh').track || 0) + w - R * Math.sin(g), top = R * (1 + Math.cos(g)) - .004, big = /bush|pocket|rocket|wide/.test(c.flares || '') ? .018 : 0; return Math.min(body.roomTop + big - top - .006 + (out < body.lipZ[ax] + fl ? .045 : 0), body.inner[ax] - top + (body.gen && D.S.ladder ? .06 : .02)); }
    const w = width(c, ax), g = (ax ? c.camR : c.camF) * RAD, off = (ax ? c.offR : c.offF) / 1000, fl = opt(c, 'flares').track || 0, R = D.base.R + (opt(c, 'wall').dR || 0), y0 = (D.home?.[ax] ?? .8) + off + fl, cs = Math.cos(g), sn = Math.sin(g), hw = w - .018, F = body.fender[ax];
    const corner = s => [y0 + s * hw * cs + R * sn, R * cs - s * hw * sn];               // top corners of the tire, out (+1) and in (-1): sideways, above the hub
    const [yo, zo] = corner(1), [, zi] = corner(-1), lip = body.lip[ax] + fl; let lim = .36 + .5; const under = (y, z) => lerpT(F, clamp(y, F[0][0], 1)) - .036 - .36 - z;
    lim = Math.min(under(yo, zo), under(yo - 2 * hw * cs, zi)); if (yo > lip) lim = Math.min(lim, body.arch - .008 - .36 - zo + Math.max(0, 0)); return lim;
  }
  /** what is missing before a giant tire turns freely: height over it, and room ahead of and behind it where the body hangs lower than its middle */
  function giant(c) {
    const L = -opt(c, 'susp').drop, sill = Math.min(body.sillF ?? .4, body.sillR ?? .4), R = D.base.R + opt(c, 'wall').dR, Ra = body.roomTop - D.base.R - .015, ok = (l, cut) => body.roomTop + cut - D.base.R - R + l > .085 && Math.sqrt(Math.max(0, R * R - (sill - D.base.R + l) ** 2)) < Ra + cut + .02, cut = opt(c, 'fcut').cut || 0; if (ok(L, cut)) return null;
    const lift = SLOT.susp.opts.filter(q => /^lift|digtr/.test(q.id)).map(q => -q.drop).sort((a, b) => a - b).find(l => l >= L && ok(l, cut)), tr = SLOT.fcut.opts.find(q => (q.cut || 0) > cut && ok(L, q.cut)), inch = l => Math.round(l / .0254) + ' inch lift'; if (lift && tr) return `Needs a ${inch(lift)}, or the fenders ${tr.id === 'cut1' ? 'trimmed' : 'cut back'}`; if (lift) return `Needs a ${inch(lift)}`; if (tr) return `Needs the fenders ${tr.id === 'cut1' ? 'trimmed' : tr.id === 'cut2' ? 'cut back' : 'cut to the doors'}`; return 'Needs more lift and fender trimming';
  }
  function width(c, ax) { const W = opt(c, 'width'), grip = /semi|slick|track|drag/.test(opt(c, 'tire').look || c.tire) ? .006 : 0; return (D.gen ? D.hw0 : .134) + (ax && W.wideR !== undefined ? W.wideR : W.wide || 0) + (c.flares === 'wide' || c.flares === 'box' || c.flares === 'rocket' ? .012 : c.flares === 'gt' || c.flares === 'rally' ? .006 : 0) + grip + (ax ? .006 : 0); }

  // ---- physics from parts ----
  function tune(c, BASE = D.base) {
    const S_ = opt(c, 'susp');
    const E = ENGINES[c.engine], E0 = ENGINES[D.engine0], Lref = D.Lref || E0.L, O_ = Object.fromEntries(SLOTS.filter(s => s.opts && s.kind !== 'kit').map(s => [s.id, opt(c, s.id)])), O = new Proxy(O_, { get: (q, k) => q[k] || NONE }), live = Object.entries(O_).filter(([k]) => !(k === 'airkit' && !O.susp.air)).map(([, v]) => v), sum = k => live.reduce((a, x) => a + (x[k] || 0), 0), mul = k => live.reduce((a, x) => a * (x[k] || 1), 1), off = PANEL_LIST.filter(p => c.off.includes(p.id));
    const s = structuredClone(BASE); s.car = D.id; s.L = BASE.axF - BASE.axR; const rev = sum('rev'), redline = E.redline + rev, base = 1 + sum('hp'), cam = O.cam.cam || 0, low = sum('low'), mid = sum('mid'), top = sum('top');
    s.torque = [...new Set([...E.t.map(p => p[0]), 900, 1800, 2700, 3600, 4500, 5400, redline])].sort((a, b) => a - b).map(r => { const f = r / redline, a = clamp(1 - f / .45, 0, 1), z = clamp((f - .55) / .35, 0, 1), m = 1 - a - z; const camF = cam ? -.075 * cam * clamp(1 - f / .5, 0, 1) + .055 * cam * clamp((f - .55) / .3, 0, 1) : 0; return [r + (r > E.redline ? rev : 0), lerpT(E.t, Math.min(r, E.redline * (rev ? .985 : 1.2))) * (r > redline ? clamp(1 - (r - redline) / 700, .3, 1) : 1) * (r > E.redline ? Math.max(.6, 1 - (r / E.redline - 1) * (cam ? 1.3 : 1.9)) : 1) * (base + a * low + Math.max(0, m) * mid + z * top + camF)]; });
    Object.assign(s, { redline, idle: E.idle + cam * 90, engineJ: E.J * mul('fly'), engine: c.engine, cyl: E.cyl, liters: E.L, fam: E.fam, cam, loud: sum('loud'), snap: mul('snap') });
    s.boost = null; const Z = O.boost.z; if (Z) { const big = (E.L / Lref) ** .5, psi = Math.min(c.psi, psiMax(c)), sp = mul('spool'), t = !/centri|tvs/.test(Z.type); s.boost = { type: Z.type, psi, on: (Z.on || 0) / big * sp ** .5, full: (Z.full || 0) / big * sp ** .35, tau: Z.tau * (t ? sp : 1), gain: Z.gain + (O.cooler.cold || 0) + sum('bgain'), drag: (Z.drag || 0) * psi, vent: O.bov.vent || 1 }; }
    if (D.gen) s.lagx = sum('spool'); s.fuelW = Math.max(O.fuel.fuel * O.inj.fx * O.pump.fp, E.hp * 1.12) * 745.7;
    // weight, and where it sits
    const dE = E.kg - E0.kg + (O.boost.kg || 0) + (O.cooling.kg || 0) + (O.oilc.kg || 0) + (c.battery === 'trunk' ? 0 : O.battery.kg || 0) + (O.brace.kg || 0); s.mass = Math.round(BASE.mass + E.kg - E0.kg + sum('kg') - off.reduce((a, p) => a + p.kg, 0));
    s.comX = BASE.comX + (dE * 1.05 + sum('shift') - (O.susp.air ? 22 : 0) - (c.off.includes('front') ? 14 * 2 : 0) - (c.off.includes('hood') ? 18 * 1.2 : 0) + (c.off.includes('rear') ? 12 * 2 : 0)) / s.mass; s.inertia = BASE.inertia.map(v => v * s.mass / BASE.mass);
    // gears
    const G6 = D.gen ? sixGap(c, D.S, O.wall?.dR) : 0; if (G6) { s.six = G6; s.axR -= G6 / 2; s.L += G6 / 2; s.comX -= G6 * .22; s.inertia = s.inertia.map((v, i) => v * (i ? 1.45 : 1.1)); s.k = s.k.map((v, i) => v * (i ? 1.35 : 1.05)); s.bump = s.bump.map((v, i) => v * (i ? 1.3 : 1.05)); s.rebound = s.rebound.map((v, i) => v * (i ? 1.3 : 1.05)); }
    s.gears = O.trans.gears; s.shift = O.trans.shift * (/auto|drag3|dct|seq/.test(c.trans) ? 1 : O.shifter.quick || 1); s.final = +c.final; s.eff = (O.trans.eff || BASE.eff) * (O.trans.soft ? O.conv?.eff2 || 1 : 1); s.soft = O.trans.soft || 0; s.lock = O.diff.lock; s.clutch = O.clutch.hold; s.grab = O.clutch.grab || 1; s.stall = O.trans.soft && O.conv?.stall ? O.conv.stall : O.trans.brake ? Math.min(4600, E.redline * .68) : 0; { const P = D.P || {}, sp = O.split?.drv || P.drv || [0, 1, 0]; s.drv = [sp[0], sp[1]]; s.center = sp[2] * 1000; if (s.six) { s.drv = [.34, .66]; s.center ||= 600; } s.four = O.conv4?.four || P.four || 0; s.low = (P.low || 2.7) * (O.tcase?.crawl || 1); s.tq4 = O.tcase?.tq4 || 1; s.lockF = O.flock?.lockF || (P.four === 2 ? 1 : 0); s.crawlock = O.diff.crawlock || (P.four === 2 ? 1 : 0); s.ayc = O.split?.ayc || 0; s.solid = D.S ? [D.S.sf === 'link', /leaf|link/.test(D.S.sr || '')] : [false, false]; s.artic = O.sbar?.artic || 1; s.free = sum('free'); s.wade = O.snorkel?.wade || 0; s.pull = O.winch?.pull || 0; s.ropeV = O.winch?.id === 'w12' ? .9 : .5; s.guard = O.skid?.guard || 0; s.tcs = O.modes?.tcs || 1; s.low4 = s.four ? 1 : 0; s.pullR = O.winchr?.pullR || 0; s.reach = O.recover?.reach || 0; s.float = O.tire.float || 1; s.soup = O.tire.soup || 1; s.upCap = S_.up || .14; s.latK = O.wall.big ? Math.max(.66, 1 - O.wall.dR * 1.9) : 1; s.guard = Math.min(.97, s.guard + (O.dguard?.guard2 || 0)); }
    // wheels and tires
    const T = O.tire, dR = O.wall.dR || 0, side = O.wsize.side * O.wall.side, st = O.rimw.rim - (O.width.wide || 0), stretch = clamp(1 - Math.max(0, st - .006) * 3.6, .78, 1), bulge = clamp(1 - Math.max(0, -st - .012) * 2.2, .85, 1); s.R = BASE.R + dR; s.mu = BASE.mu * T.mu * O.width.gmu * stretch * bulge; s.muX = (T.long || 1) * (O.wall.long || 1) * (O.susp.squat ? 1.04 : 1) * (1 + (side - 1) * .25); s.rsteer = sum('rsteer'); s.rearMu = (s.six ? 1.10 : 1) * (c.duals === 'admfour' ? 1.04 : 1) * mul('rgrip') * (T.rmu ? T.rmu / T.mu : 1) * (O.width.gmuR || 1) * (BASE.rear0 || 1); s.peakX = BASE.peakX * T.peak * side ** .5; s.peakY = BASE.peakY * T.peak * side * (st > .01 ? .93 : 1); s.fall = T.fall; s.smoke = T.smoke; s.tireWear = T.wear; s.wheelI = BASE.wheelI * mul('wi'); s.tire = T.look || c.tire; s.wetK = T.wet || 1; s.snowK = T.snow || 1; s.dirtK = T.dirt || 1; s.mudMu = 1; s.als = !!(O.als?.id && O.als.id !== 'none' && O.als.id !== 'stock' && s.boost && s.boost.tau > .1); s.fire = clamp(.02 + (s.loud || 0) * .62 + ({ flow: .08, res: .22, big: .08, titan: .26 }[c.midpipe] || 0) + (s.cam || 0) * .06 + ({ street: .08, race: .26, drag: .36 }[c.tune] || 0) + (s.boost && s.boost.tau > .1 ? .10 : 0) + (s.als ? .3 : 0) + (E0.fam === 'r2' && c.engine === D.engine0 || E.fam === 'r2' ? .22 : 0), 0, 1.3); s.kit_ = { boards: /boards|all/.test(O.recover?.id || ''), jack: /jack|all/.test(O.recover?.id || '') }; s.mudK = (T.mud ?? ({ slick: .30, semi: .38, track: .45, drag: .34, dragslick: .30, perf: .55, sport: .60, drift: .5, driftpro: .5, worn: .34 }[c.tire] || .66)) * (O.wheel.mudg || 1); s.hw = [width(c, 0), width(c, 1)]; s.wk = D.body.wk || 1; s.lamp = O.lights.lamp || 1;
    // suspension: each end has its own height, springs and angles
    const S = O.susp, per = f => [f(0), f(1)]; s.k = per(i => BASE.k[i] * S.k * (i ? S.kr || 1 : 1) * (i ? c.springR : c.springF) / 100); s.bump = per(i => BASE.bump[i] * S.d * c.dampB / 100); s.rebound = per(i => BASE.rebound[i] * S.d * c.dampR / 100);
    s.arb = per(i => BASE.arb[i] * (O.leafs?.arbk || 1) * O.bars.arb * (O.bars.barset ? (i ? c.barR : c.barF) / 100 : 1) * (i ? 1 : 1 + .12 * Math.min(1.5, sum('stiff')) + (O.rollbar.shell || 0))); s.rideWant = per(i => S.drop - (i ? c.rideR : c.rideF) / 1000); s.room = per(i => room(c, i)); s.drop = per(i => Math.min(s.rideWant[i], s.room[i] - .010, D.gen && D.S.ladder ? .14 : .092)); s.held = per(i => s.rideWant[i] > s.drop[i] + .0015);
    s.travelUp = per(i => clamp(Math.min((BASE.travelUp - s.drop[i] * .75) * O.travel.tr * (S.long ? 1.3 : 1), Math.max(s.room[i] - s.drop[i] + .004, .076 - s.drop[i])) * (S.long > 1 ? S.long * .8 : 1), .010, D.gen ? .26 : .14)); s.travelDown = clamp(BASE.travelDown * O.travel.tr * (S.long > 1 ? S.long : S.long ? 1.35 : 1) * (O.links?.ltr || 1) * (S.adj && S.k > 3 ? .6 : 1), .04, D.gen ? .34 : .15); s.stop = 260000 * O.bump.bs; s.air = S.air ? { rate: O.airkit.airv || .022, max: S.hi / 1000 } : null; s.mid = (s.drop[0] + s.drop[1]) / 2; s.comY = BASE.comY - (O.wall.big ? ((O.wall.kg + (O.tire.kg || 0) + (O.wheel.kg || 0) + (O.axleh?.kg || 0)) * (BASE.comY - BASE.R - S.drop) + BASE.mass * .11 * -S.drop) / s.mass : 0) - (O.roof?.kg || c.off.includes('roof') ? .006 : 0) - (O.oil.id === 'dry' ? .006 : 0);
    s.camber = [c.camF, c.camR]; s.caster = O.caster.cas; s.toe = [c.toeF * -RAD, c.toeR * -RAD]; s.track = [c.offF, c.offR].map(v => v / 1000 + (O.flares?.track || 0) + (O.axleh?.track || 0) + (O.links?.track || 0) + (S.track || 0));
    // two tons of plate: the springs, stops and brakes that come with it are made for the weight, the engine and the tires are not
    if (O.armor?.armor) { const k = s.mass / BASE.mass; s.k = s.k.map(v => v * k ** .9); s.bump = s.bump.map(v => v * k); s.rebound = s.rebound.map(v => v * k); s.arb = s.arb.map(v => v * k * 1.25); s.stop *= 1.8; s.comY += .05; }
    // frog's parts: engines that weigh as much as a small car bring springs to carry them and a clutch that holds; the Ghost and other cars built around huge power leave the factory with cooling to match
    { const g = s.mass / BASE.mass, X = O.rearx || NONE; if (!O.armor?.armor && (O.engine.big || X.kg) && g > 1.05) { s.k = s.k.map(v => v * g); s.bump = s.bump.map(v => v * g); s.rebound = s.rebound.map(v => v * g); s.arb = s.arb.map(v => v * g); s.stop *= Math.min(1.8, g); }
      if (isAdm(c.engine)) { s.clutch = Math.max(s.clutch, Math.max(...s.torque.map(p => p[1])) * 2.8); s.fuelW = clamp(s.fuelW, E.hp * 1.6 * 745.7, E.hp * 2.6 * 745.7); }
      if (X.dual) { s.track[1] += dualGap(D.hw0 || .15); s.dual = 1; s.rearMu *= 1.32; s.peakY *= .97; s.mudK *= 1.12; s.float *= 1.25; s.wheelI *= 1.5; s.tireWear *= .75; }
      if (X.trackx) { s.track[1] += .05; s.tracks = 1; s.rearMu *= 1.38; s.mudK = Math.max(3.4, s.mudK * 1.6); s.soup = Math.max(1.9, s.soup); s.float = Math.max(2.4, s.float * 1.8); s.dirtK = Math.max(1.75, s.dirtK); s.snowK = Math.max(2.1, s.snowK); s.lock = [9000, 1, 300]; s.wheelI *= 2.2; s.peakY *= 1.25; } }
    // steering
    s.lockA = O.angle.lockA; s.rack = O.rack.rack * (1 + .06 * Math.min(2, sum('stiff'))) * (1 + (O.rollbar.shell || 0) * .6) * O.bush.bus * (.75 + .25 * c.sens / 100); s.sens = c.sens / 100; s.calm = c.calm / 100;
    // brakes
    const bt = (BASE.brake[0] + BASE.brake[1]) * O.brakes.brake * O.pads.pad, bf = c.bias / 100; s.brake = [bt * bf, bt * (1 - bf)]; s.brakeHeat = O.brakes.heat * (O.rotor.heat || 1) * (O.bduct.heat || 1) * (O.lines.heat || 1); s.fade = O.pads.fade; s.cold = O.pads.cold || 1; s.pedal = O.lines.bl; s.hand = BASE.hand * (1 + (O.brakes.brake - 1) * .5) * O.hbrake.hb;
    // air: a low car sheds some drag and lift, a tall one picks it up
    s.cdA = BASE.cdA * (1 - clamp(s.mid, -.08, .09) * .7) + sum('cd') + Math.max(0, s.track[0] - (O.flares?.track || 0)) * .25 + off.reduce((a, p) => a + (p.cd || 0), 0); s.dfF = Math.max(-.1, sum('dfF')) * (c.off.includes('front') ? .2 : 1) * (1 + clamp(s.drop[0], -.05, .06) * 5); s.dfR = sum('dfR') * (c.off.includes('rear') || c.off.includes('deck') ? .4 : 1); s.cool = (D.id === 'regera' ? 3.1 : 1) * mul('cool') * (c.off.includes('hood') ? 1.15 : 1);
    return s;
  }
  const changed = c => SLOTS.filter(s => s.kind !== 'kit' && c[s.id] !== STOCK[s.id]).length + c.off.length;
  return { ...D, SLOTS, SLOT, STOCK, PANEL_LIST, FIT, changed, opt, plateText, clean, same, psiMax, blocked, settle, swaps, looks, limits, room, width, tune, BASE: D.base };
}
/** headline numbers for the read-out, computed from the same curve the car drives with */
export function figures(s) {
  if (s.bike) return bikeFigures(s); if (s.tank) return tankFigures(s); if (s.plane) return planeFigures(s);
  let hp = 0, hpAt = 0, tq = 0, tqAt = 0; const curve = []; for (let r = 1000; r <= s.redline; r += 50) { const t = torqueAt(s, r), p = t * r * Math.PI / 30 / 745.7; if (t > tq) { tq = t; tqAt = r; } if (p > hp) { hp = p; hpAt = r; } if (r % 100 === 0) curve.push([r, p, t * .7376]); }
  // straight-line run with the car's own gears, weight, grip and drag
  const drv = s.drv || [0, 1], all = drv[0] * drv[1] > .02, L = s.L, cr = contact(s.camber[1] - s.drop[1] * 20, s.hw[1]), run = target => { let v = 0, t = 0, g = 0, sh = 0; const R = s.R, h = .01, wr = (s.comX - s.axR); while (v < target && t < 60) { const ratio = s.gears[g] * s.final, rpm = Math.max(v / R * ratio * 9.55, s.stall && !g ? s.stall : 1500 + 900 * Math.min(1, t * 2)), rear = s.mass * 9.81 * (1 - wr / L) + s.mass * 9.81 * s.comY / L * .55 + .6 * s.dfR * v * v, lim = (all ? s.mass * 9.81 * (s.center ? .96 : .85) : drv[0] ? s.mass * 9.81 - rear : rear) * s.mu * s.rearMu * (s.muX || 1) * 1.08 * cr; let F = sh > 0 ? 0 : Math.min(Math.min(torqueAt(s, rpm), s.clutch) * ratio * s.eff / R, lim); F -= .6 * s.cdA * v * v + ROLL(v) * s.mass * 9.81; const meq = s.mass + 4 * s.wheelI / R / R + (sh > 0 ? 0 : s.engineJ * ratio * ratio / R / R); v += Math.max(0, F) / meq * h; t += h; sh -= h; if (rpm > s.redline * .97 && g < s.gears.length - 1 && sh <= 0) { g++; sh = s.shift; } } return t; };
  let vmax = 0; for (let g = 0; g < s.gears.length; g++) for (let v = 10; v < 140; v += .5) { const ratio = s.gears[g] * s.final, rpm = v / s.R * ratio * 9.55; if (rpm > s.redline) break; if (rpm > 900 && torqueAt(s, rpm) * ratio * s.eff / s.R > .6 * s.cdA * v * v + ROLL(v) * s.mass * 9.81) vmax = Math.max(vmax, v); }
  // steady cornering: what the outer tires hold at their angle, on average over both ends
  const grip = [0, 1].map(i => { const g = s.camber[i] - s.drop[i] * 20 * .5, best = 1 - .0024 * (g + 2.6) ** 2 * (g > -2.6 ? 1 : .35); return s.mu * (i ? s.rearMu : 1) * contact(g + 2, s.hw[i]) * clamp(best, .72, 1); }), lat = Math.min(...grip) * .90 * (1 + .25 * (s.dfF + s.dfR) * .02);
  return { hp: Math.round(hp), hpAt, tq: Math.round(tq * .7376), tqAt, kg: s.mass, lb: Math.round(s.mass * 2.20462), t60: run(26.82), t100: run(44.7), vmax: Math.round(vmax * 2.237), lat, curve, fuelLimited: hp > s.fuelW / 745.7 - 2, clutchSlip: tq > s.clutch };
}

for (const D of [...Object.values(DEFS), ...HEROES]) D.slots.push(...catSlots('car')); TANK.slots.push(...catSlots('tank')); F16.slots.push(...catSlots('plane')); C172.slots.push(...catSlots('plane')); HELI.slots.push(...catSlots('plane').filter(s => s.id !== 'catface'));
const cars_ = [...Object.values(DEFS), ...HEROES].map(D => [D.id, catalogue(D)]), c5_ = cars_.find(q => q[0] === 'c5')[1]; let plain = null; const neutral = Object.assign(() => ({ ...(plain ||= c5_.tune(c5_.STOCK)) }), { base: c5_.BASE });      // every number the game may ask for, so a bike never leaves one out
export const CARS = Object.fromEntries([...cars_, ...BIKES.map(D => [D.id, bikeCatalogue(D, neutral)]), [TANK.id, tankCatalogue(TANK, neutral)], [F16.id, planeCatalogue(F16, neutral)], [C172.id, planeCatalogue(C172, neutral)], [HELI.id, planeCatalogue(HELI, neutral)]]), BIKE_IDS = BIKES.map(D => D.id), ORDER = ['c5', 'supra', 'r34', 'rx7', 'challenger', 'p993', 'm3e30', 'gt500', 's13', 'evo5', 'miata', 'nsx', 'm3e46', 'evo9', 'e55', 'light92', 'light04', 'raptor', 'srt10', 'silverado', 'tacoma', 'jeep', 'tahoe', 'x5', 'g500', 'ssilv', 'impala', ...BIKE_IDS, 'regera', 'm1abrams', 'f16', 'cessna', 'heli'];
// live names for the car in use
export let CAR, SLOTS, SLOT, STOCK, PANEL_LIST, FIT, opt, plateText, clean, same, psiMax, blocked, settle, swaps, looks, limits, tune, BASE;
export function use(id) { CAR = CARS[id]; ({ SLOTS, SLOT, STOCK, PANEL_LIST, FIT, opt, plateText, clean, same, psiMax, blocked, settle, swaps, looks, limits, tune, BASE } = CAR); return CAR; }
use('c5');
export const count = id => CARS[id].SLOTS.reduce((a, s) => a + (s.opts ? s.opts.length : 0), 0);
