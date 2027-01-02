// Exact paint: every painted surface can have any shade, on top of the named colors. Kept in the build as one short text ("pa:1a2b3c,fl:40"),
// so it is saved, sent to other players and read by old versions without trouble.
import * as THREE from 'three';
/** which key belongs to which choice in the shop */
export const SURF = { paint: 'pa', roof: 'rf', paint2: 'rf', stripe: 'st', paint3: 'st', rimfin: 'rm', calcol: 'ca', trim: 'tr', camo: 'pa' };
/** surfaces and effects that have no list of their own */
export const MORE = [['hd', 'Hood color', 'The hood in another color than the body'], ['lo', 'Two-tone lower half', 'Everything below the middle of the body'], ['pe', 'Pearl color', 'Shows at the edges, where the body turns away from you'], ['sh', 'Color shift', 'The paint changes toward this color as you walk around it'], ['gl', 'Neon under the car', 'Lights up the ground, best at night']];
export const SLIDE = [['fl', 'Metallic flake'], ['gs', 'Gloss'], ['cc', 'Clear coat']];
const COLORS = new Set([...Object.values(SURF), ...MORE.map(m => m[0])]), NUM = new Set(SLIDE.map(s => s[0]));
export const parse = t => { const r = {}; for (const p of String(t || '').split(',').slice(0, 20)) { const [k, v] = p.split(':'); if (COLORS.has(k) && /^[0-9a-f]{6}$/.test(v || '')) r[k] = '#' + v; else if (NUM.has(k) && /^\d{1,3}$/.test(v || '')) r[k] = Math.min(100, +v); } return r; };
export const write = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${k}:${String(v).replace('#', '')}`).sort().join(',');
export const tidy = t => write(parse(t));
export const addMix = D => { if (!D.slots.some(s => s.id === 'mix')) D.slots.push({ ...MIX(), cat: (D.slots.find(s => s.id === 'paint') || D.slots.find(s => s.id === 'camo'))?.cat || 'paint' }); return D.slots; };
export const MIX = () => ({ id: 'mix', cat: 'paint', name: 'Custom paint', kind: 'mix', def: '', view: 'full', opts: [{ id: '', name: '' }] });
/** what of it needs other pieces, not only other colors */
export const pieces = t => { const m = parse(t); return (m.hd ? 'h' : '') + (m.lo ? 'l' : ''); };
const C = h => new THREE.Color(h);
/** after the named colors are on */
export function tint(M, c) {
  const m = parse(c.mix), Y = M.Yellow, R = M.RoofPaint, S = M.Stripe, two = c.paint2 !== undefined || c.camo !== undefined; if (!Y) return;
  for (const q of [Y, R, S, M.PaintLow, M.PaintHood]) if (q?.isMeshPhysicalMaterial && q.sheen) { q.sheen = 0; q.needsUpdate = true; }
  const was = Y.color.clone(); if (m.pa) { Y.color.copy(C(m.pa)); if (R && !two && (c.roof === 'body' || c.roof === undefined) && !m.rf) R.color.copy(Y.color); if (c.rimfin === 'body' && M.Rim) M.Rim.color.copy(Y.color); } void was;
  if (m.rf && R && c.roof !== 'carbon') R.color.copy(C(m.rf)); if (m.st && S) S.color.copy(C(m.st)); if (m.rm && M.Rim) M.Rim.color.copy(C(m.rm)); if (m.ca && M.Caliper) M.Caliper.color.copy(C(m.ca)); if (m.tr) { M.Leather?.color.copy(C(m.tr)); M.Trim?.color.copy(C(m.tr)).multiplyScalar(.62); }
  for (const [n, k] of [['PaintLow', m.lo], ['PaintHood', m.hd]]) { const q = M[n]; if (!q) continue; q.color.copy(k ? C(k) : Y.color); q.roughness = Y.roughness; q.metalness = Y.metalness; if (q.isMeshPhysicalMaterial) { q.clearcoat = Y.clearcoat || 0; q.clearcoatRoughness = Y.clearcoatRoughness || 0; } }
  for (const q of [Y, R, S, M.PaintLow, M.PaintHood]) { if (!q) continue; if (m.fl !== undefined) q.metalness = m.fl / 100 * .8; if (m.gs !== undefined) q.roughness = .86 - .78 * (m.gs / 100) ** .8; if (!q.isMeshPhysicalMaterial) continue; const on = [q.clearcoat > 0, q.iridescence > 0].join();
    if (m.cc !== undefined) { q.clearcoat = m.cc / 100; q.clearcoatRoughness = .30 - .28 * m.cc / 100; } const e = m.sh || m.pe; if (e) { q.sheen = m.sh ? 1 : .8; q.sheenColor.copy(C(e)).multiplyScalar(m.sh ? 1.6 : 1); q.sheenRoughness = m.sh ? .55 : .30; if (m.sh) { q.iridescence = .5; q.iridescenceIOR = 1.45; } q.needsUpdate = true; } if (on !== [q.clearcoat > 0, q.iridescence > 0].join()) q.needsUpdate = true; }
}
/** the hood and the lower half are other pieces of the same paint */
export function split(list, c, mi) {
  const m = parse(c.mix); if (!m.hd && !m.lo || mi.PaintLow === undefined) return; const Y = mi.Yellow, on = list.map((p, i) => [p, i]).filter(([p]) => p.subs.some(s => s.m === Y)); if (!on.length) return; const ys = on.map(([p]) => p.p0[1]).sort((a, b) => a - b), a = ys[ys.length * .02 | 0], b = ys[Math.min(ys.length - 1, ys.length * .98 | 0)], belt = a + (b - a) * .41;
  for (const [p, i] of on) { const to = m.hd && /^Hood/.test(p.a) ? mi.PaintHood : m.lo && p.p0[1] < belt ? mi.PaintLow : 0; if (to) list[i] = { ...p, subs: p.subs.map(s => s.m === Y ? { ...s, m: to } : s) }; }
}

// ---- the picker in the shop ----
const KEY = 'wreckworks.colors', bag = () => { try { const q = JSON.parse(localStorage.getItem(KEY) || '{}'); return { r: (q.r || []).slice(0, 8), s: (q.s || []).slice(0, 16) }; } catch { return { r: [], s: [] }; } }, keep = q => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch { /* private window */ } };
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, hsl = h => { const o = {}; C(h).getHSL(o, THREE.SRGBColorSpace); return [o.h, o.s, o.l]; }, hex = (h, s, l) => '#' + new THREE.Color().setHSL(h, s, l, THREE.SRGBColorSpace).getHexString();
/** eleven shades of a color, light to dark, with the color itself among them */
export const shades = base => { const [h, s] = hsl(base); return [.93, .84, .74, .64, .54, .45, .36, .27, .19, .12, .06].map((l, i) => hex(h, s < .06 ? s : Math.min(1, s * (i < 2 ? .9 : 1)), l)); };
/** base: the named color; now: the exact one in use or undefined; put(hex or null, done) */
export function bar({ base, now, put, name, off }) {
  const box = mk('div', 'tint'), row = mk('div', 'shades'), v = now || base; const dot = (c, title, fn) => { const b = mk('button', c.toLowerCase() === (now || '').toLowerCase() ? 'on' : ''); b.type = 'button'; b.style.background = c; b.title = title; b.setAttribute('aria-label', `${name}: ${title}`); b.onclick = fn || (() => use(c)); return b; };
  const use = c => { const q = bag(); q.r = [c, ...q.r.filter(x => x !== c)].slice(0, 8); keep(q); put(c, true); }; row.append(...shades(v).map((c, i) => dot(c, `shade ${i + 1} of 11`))); box.append(row);
  const d = mk('details'), sm = mk('summary', '', 'Any color'); d.append(sm); let [h, s] = hsl(v), { s: sv, v: vv } = hsv(v); void s; const f = {}, hx = mk('input', 'hex'), see = mk('i', 'see'), at = () => rgb(h, sv, vv), paint = () => { const c = at(); see.style.background = c; hx.value = c; f.s.style.background = `linear-gradient(90deg,${rgb(h, 0, vv)},${rgb(h, 1, vv)})`; f.v.style.background = `linear-gradient(90deg,#000,${rgb(h, sv, 1)})`; };
  for (const [k, t, val] of [['h', 'Hue', h], ['s', 'Richness', sv], ['v', 'Brightness', vv]]) { const l = mk('label', '', t), r = f[k] = mk('input'); r.type = 'range'; r.min = 0; r.max = 1000; r.value = Math.round(val * 1000); r.className = 'cs'; r.oninput = () => { const q = r.value / 1000; if (k === 'h') h = Math.min(.9999, q); else if (k === 's') sv = q; else vv = q; paint(); put(at(), false); }; r.onchange = () => use(at()); l.append(r); d.append(l); } f.h.style.background = 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)';
  hx.type = 'text'; hx.maxLength = 7; hx.setAttribute('aria-label', `${name}: color code`); hx.onchange = () => { const c = '#' + hx.value.replace('#', '').toLowerCase(); if (/^#[0-9a-f]{6}$/.test(c)) use(c); else paint(); }; const line = mk('div', 'line'), save = mk('button', '', 'Save color'); save.type = 'button'; save.onclick = () => { const q = bag(), c = at(); q.s = [c, ...q.s.filter(x => x !== c)].slice(0, 16); keep(q); lists(); }; line.append(see, hx, save); d.append(line); const L = mk('div'); d.append(L);
  const lists = () => { const q = bag(); L.replaceChildren(); for (const [t, l] of [['Recent', q.r], ['Saved', q.s]]) if (l.length) { const g = mk('div', 'shades'); g.append(...l.map(c => dot(c, t.toLowerCase()))); L.append(mk('small', '', t), g); } }; lists(); paint(); d.open = bar.open === name; d.ontoggle = () => { if (d.open) bar.open = name; else if (bar.open === name) bar.open = null; }; box.append(d);
  if (now) { const b = mk('button', 'clr', off || 'Back to the named color'); b.type = 'button'; b.onclick = () => put(null, true); box.append(b); } return box;
}
const hsv = c => { const q = parseInt(c.slice(1), 16), r = [q >> 16 & 255, q >> 8 & 255, q & 255].map(x => x / 255), v = Math.max(...r), n = Math.min(...r); return { s: v ? (v - n) / v : 0, v }; }, rgb = (h, s, v) => '#' + [5, 3, 1].map(n => { const k = (n + h * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
