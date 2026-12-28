// The camper shell of a pickup: it carries the cab's own lines on over the bed, has real glass with things to see behind it, and takes the same plates and roof ring as the cab.
import * as THREE from 'three';
import { V, lerp, clamp } from '../brickkit.js';
const X = V(1, 0, 0), Y = V(0, 1, 0), DOWN = V(0, -1, 0), D_ = 'SatinBlack', sideName = g => g < 0 ? 'Left' : 'Right';
export const hasShell = c => c?.bedacc === 'cap';
/** the shell's outer surfaces, in the same form as the cab's (roof, zt, RF ...), so whatever is made for a roof also fits this one */
export function shellFaces(B) {
  if (B.shell_) return B.shell_; const { S, sh, sideZ, G, Z0, drop } = B, ins = Math.max(.012, G.ins ?? .02), LIP = .026, bulge = (G.bulge ?? .03) * 4, gap = .020, xb = Z0[1] - gap, xt = Z0[3] - gap, y0 = B.roof(Z0[3]), zc = B.zt(Z0[3]), eb = B.xb0(1) + .030, et = eb + .17, L = xt - et;
  const roof = x => { const t = clamp((xt - x) / L, 0, 1); return y0 + .022 * Math.sin(Math.PI * Math.min(1, t * 1.05)) - .020 * t * t; }, zt = x => zc * (1 - .012 * clamp((xt - x) / L, 0, 1));
  /** u: 0 at the cab, 1 at the tail. t: 0 on the bed rail, 1 at the edge of the roof */
  const xAt = (u, t) => lerp(lerp(xb, xt, t), lerp(eb, et, Math.max(0, t) ** 1.25), u), SS = (u, t, g, o = 0) => { const x = xAt(u, t), xl = xAt(u, 0), xh = xAt(u, 1), zb = sideZ(xl, 1) - ins; return V(x, lerp(sh(xl) + LIP, roof(xh) - drop, t), g * (lerp(zb, zt(xh), t) + bulge * t * (1 - t) + o)); };
  const RF = (f, t) => { const x = lerp(xt, et, t); return V(x, roof(x) - drop * Math.abs(f) ** 2.4, f * zt(x)); };
  const RR = (f, t, o = 0) => { const e = SS(1, t, 1), k = 1 - Math.abs(f) ** 4, y = lerp(sh(eb) + LIP, lerp(roof(et) - drop, roof(et), 1 - Math.abs(f) ** 2.4), t); return V(e.x - (S.B.bow || .03) * .7 * k - o, y, f * e.z); };
  return B.shell_ = { ...B, SS, RF, RR, roof, zt, xt, et, xb, eb, LIP, xAt };
}
const T0 = .13, T1 = .84, U0 = .055, U1 = .905;
export function shell(K, B) {
  const { SS, RF, RR } = shellFaces(B), { S } = B, A = 'Shell_Body', roofM = S.roofM || 'Roof', nu = 6, U = [0, U0, ...[1, 2, 3, 4].map(i => lerp(U0, U1, i / 5)), U1, 1], rowU = (a, b, t, g, o = 0) => [0, .5, 1].map(k => SS(lerp(a, b, k), t, g, o));
  for (const g of [-1, 1]) {
    const inw = V(0, 0, -g), W = sideName(g) + '_Shell_Glass'; for (let i = 0; i < U.length - 1; i++) { const a = U[i], b = U[i + 1]; for (const [p, q] of [[0, T0], [T1, 1]]) K.brick(A, 'brick', '04', 'Paint', [rowU(a, b, p, g), rowU(a, b, q, g)], inw, { th: .030, an: p === 0 && i % 2 === 0 ? 1 : 0 }); }
    for (const [a, b] of [[0, U0], [U1, 1]]) for (let k = 0; k < 3; k++) K.brick(A, 'pillar', '04', 'Paint', [rowU(a, b, lerp(T0, T1, k / 3), g), rowU(a, b, lerp(T0, T1, (k + 1) / 3), g)], inw, { th: .030 });
    K.sheet(W, 'pane', '05', 'Glass', Array.from({ length: 4 }, (_, j) => Array.from({ length: 6 }, (_, i) => SS(lerp(U0, U1, i / 5), lerp(T0, T1, j / 3), g, -.008))), { out: V(0, 0, g) });
    // black frame round the glass with a post where it slides, and the seals: along the rail, up against the cab, down the back edge
    const edge = (u0, t0, u1, t1, w, h, o = -.002, n = 5) => { for (let i = 0; i < n; i++) K.bar('Shell_Trim', 'trim', '04', 'Trim', SS(lerp(u0, u1, i / n), lerp(t0, t1, i / n), g, o), SS(lerp(u0, u1, (i + 1) / n), lerp(t0, t1, (i + 1) / n), g, o), w, h, {}); };
    edge(U0, T0, U1, T0, .012, .016); edge(U0, T1, U1, T1, .012, .016); edge(U0, T0, U0, T1, .012, .018, -.002, 3); edge(U1, T0, U1, T1, .012, .018, -.002, 3); edge(.50, T0, .50, T1, .014, .026, -.004, 3);
    edge(0, -.012, 1, -.012, .050, .014, -.018, 6);
    for (let i = 0; i < 6; i++) { const P = t => SS(0, t, g, -.016).add(V(.009, 0, 0)); K.bar('Shell_Trim', 'seal', '04', 'Trim', P(i / 6 - .01), P((i + 1) / 6), .036, .026, { an: 1 }); }
  }
  // roof, laid like the cab's
  const nr = 6, C = [[-1, -.66, -.33, 0, .33, .66, 1], [-1, -.83, -.5, -.17, .17, .5, .83, 1]]; for (let r = 0; r < nr; r++) { const F = C[r & 1]; for (let i = 0; i < F.length - 1; i++) { const l = t => [0, .5, 1].map(k => RF(lerp(F[i], F[i + 1], k), t)); K.brick('Shell_Roof', 'roof_tile', '04', roofM, [l(r / nr), l((r + 1) / nr)], DOWN, { th: .028 }); } }
  for (let i = 0; i < 8; i++) { const P = f => RF(f, 0).add(V(.009, -.012, 0)); K.bar('Shell_Trim', 'seal', '04', 'Trim', P(lerp(-1, 1, i / 8)), P(lerp(-1, 1, (i + 1) / 8)), .026, .036, { an: 1 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.bar('Shell_Body', 'rail', '04', 'Paint', SS(i / 5, 1, s, -.010).add(V(0, -.006, 0)), SS((i + 1) / 5, 1, s, -.010).add(V(0, -.006, 0)), .034, .030, {});
  // lift-up back door: painted frame, one pane, a lamp strip and a handle
  { const br = (a, b, p, q) => K.brick(A, 'brick', '04', 'Paint', [[0, .5, 1].map(k => RR(lerp(a, b, k), p)), [0, .5, 1].map(k => RR(lerp(a, b, k), q))], X, { th: .026 }), F0 = .86; for (let i = 0; i < 4; i++) { br(-1 + i / 2, -.5 + i / 2, 0, .12); br(-1 + i / 2, -.5 + i / 2, .86, 1); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) br(...(s < 0 ? [-1, -F0] : [F0, 1]), lerp(.12, .86, k / 3), lerp(.12, .86, (k + 1) / 3));
    K.sheet('Shell_Rear_Glass', 'pane', '05', 'Glass', Array.from({ length: 4 }, (_, j) => Array.from({ length: 7 }, (_, i) => RR(lerp(-F0, F0, i / 6), lerp(.12, .86, j / 3), -.006))), { out: V(-1, .2, 0) });
    for (const t of [.12, .86]) for (let i = 0; i < 4; i++) K.bar('Shell_Trim', 'trim', '04', 'Trim', RR(lerp(-F0, F0, i / 4), t, .002), RR(lerp(-F0, F0, (i + 1) / 4), t, .002), .012, .016, {}); for (const s of [-1, 1]) K.bar('Shell_Trim', 'trim', '04', 'Trim', RR(s * F0, .12, .002), RR(s * F0, .86, .002), .016, .012, {});
    K.bar('Shell_Trim', 'stop_lamp', '04', 'TailRed', RR(-.16, .93, .006), RR(.16, .93, .006), .012, .016, {}); K.box('Shell_Trim', 'handle', '04', 'Black', RR(0, .06).x - .012, RR(0, .06).y, 0, .012, .014, .07, {}); for (let i = 0; i < 4; i++) K.bar('Shell_Trim', 'seal', '04', 'Trim', RR(lerp(-.98, .98, i / 4), -.022, -.022), RR(lerp(-.98, .98, (i + 1) / 4), -.022, -.022), .046, .034, { an: 1 }); }
  gear(K, B);
}
/** what lies inside. Few, plain shapes: it is only seen through the glass */
function gear(K, B) {
  const { S } = B, F = shellFaces(B), fl = S.bed.floor + .036, A = 'Shell_Gear', zb = B.sideZ(B.xR, 1) - .13, xa = S.doors[S.doors.length - 1][1] - .16, xz = B.xb0(1) + .14, L = xa - xz, at = t => lerp(xa, xz, t), b = (m, x, y, z, hx, hy, hz, q) => K.box(A, 'gear', '04', m, x, y, z, hx, hy, hz, { q, an: 1 });
  for (let i = 0; i < 2; i++) b('Rubber', at(i / 2 + .25), fl + .006, 0, L / 4 - .004, .007, zb - .02); const yb = Math.min(fl + .40, B.sh(B.xR) - .03);
  for (const s of [-1, 1]) { b('Leather', at(.44), yb, s * (zb - .17), L * .40, .030, .165); b('SatinBlack', at(.44), yb - .045, s * (zb - .17), L * .40, .016, .15); b('SatinBlack', at(.44), yb + .10, s * (zb - .015), L * .38, .022, .016); for (const t of [.10, .78]) b('SatinBlack', at(t), (fl + yb) / 2, s * (zb - .04), .02, (yb - fl) / 2, .02); }
  // ammunition boxes by the cab, a gas can, a red toolbox and the spare by the tail
  const yB = fl + .125; for (const [t, z, y] of [[.05, -.16, yB], [.05, .16, yB], [.05, 0, yB + .235]]) { b('Armor', at(t), y, z, .13, .105, .075); b('Graphite', at(t), y + .110, z, .135, .010, .080); b('Gold', at(t) - .132, y, z, .004, .030, .055); }
  const gx = at(.80), gz = -(zb - .17), gy = yb + .04; b('RedAno', gx, gy + .16, gz, .075, .16, .13); b('Black', gx, gy + .34, gz - .05, .02, .025, .02); b('RedAno', gx, gy + .345, gz + .04, .012, .012, .06); b('Red', at(.79), yb + .125, zb - .19, .15, .085, .10); b('Black', at(.79), yb + .222, zb - .19, .07, .010, .012); b('Alu', at(.79), yb + .13, zb - .295, .05, .012, .006);
  const R = Math.min(.36, S.R * .92), sx = at(.95) + .02, c = V(sx, fl + R + .02, 0); K.lathe(A, 'spare', '04', 'Rubber', c.clone().add(V(-.10, 0, 0)), X, [[R * .62, 0], [R * .93, 0], [R, .035], [R, .165], [R * .93, .20], [R * .62, .20]], { seg: 20, an: 1 }); K.lathe(A, 'spare', '04', 'Alu', c.clone().add(V(-.07, 0, 0)), X, [[0, .02], [R * .25, .02], [R * .30, .06], [R * .60, .09], [R * .63, .14]], { seg: 14, an: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; b('Black', c.x - .035, c.y + Math.sin(a) * R * .42, c.z + Math.cos(a) * R * .42, .012, .024, .024); }
  const y = F.roof(at(.12)) - .05; b('Black', at(.12), y, 0, .06, .012, .10); b('HaloLED', at(.12), y - .014, 0, .045, .005, .08);
}
/** where the lamp hangs and how big the space under it is, for the soft light at night */
export const lampAt = B => { const S = B.S, F = shellFaces(B), xa = S.doors[S.doors.length - 1][1] - .16, xz = B.xb0(1) + .14; return { x: (xa + xz) / 2, y: F.roof((xa + xz) / 2) - .075, hx: (xa - xz) / 2, hz: B.sideZ(B.xR, 1) - .16, floor: S.bed.floor + .055 }; };
/** plates over the shell. pl and bolt are the ones the rest of the truck uses */
export function shellArmor(K, B, { pl, bolt, A, roofPlates }) {
  const { SS, RF, RR } = shellFaces(B), I = V(1, .1, 0);
  for (const g of [-1, 1]) { const sd = sideName(g), inw = V(0, 0, -g), out = V(0, 0, g), n = 4, a = .02, b = .985; for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), d = i % 2 ? .046 : .040; for (const [t0, t1] of [[.0, .43], [.70, .97]]) { pl(sd + '_Shell_Armor', [SS(p, t0, g, d), SS(q, t0, g, d)], [SS(p, t1, g, d), SS(q, t1, g, d)], inw); for (const u of [.12, .88]) for (const v of t0 ? [.5] : [.14, .86]) bolt(sd + '_Shell_Armor', SS(lerp(p, q, u), lerp(t0, t1, v), g, d + .001), out); } K.bar(sd + '_Shell_Armor', 'armor', '03', D_, SS(p + .004, .03, g, .056), SS(p + .004, .96, g, .056), .030, .035, { an: 1 }); } K.bar(sd + '_Shell_Armor', 'armor', '03', D_, SS(b, .03, g, .056), SS(b, .96, g, .056), .030, .035, { an: 1 }); for (let i = 0; i < n; i++) K.bar(sd + '_Shell_Armor', 'armor', '03', 'Graphite', SS(lerp(a, b, i / n) + .012, .57, g, .046), SS(lerp(a, b, (i + 1) / n) - .012, .57, g, .046), .012, .018, { an: 1 }); }
  for (let i = 0; i < 4; i++) { const p = lerp(-.95, .95, i / 4), q = lerp(-.95, .95, (i + 1) / 4); for (const [t0, t1] of [[.03, .43], [.72, .97]]) { pl('Rear_Shell_Armor', [RR(p, t0, .040), RR(q, t0, .040)], [RR(p, t1, .040), RR(q, t1, .040)], I); bolt('Rear_Shell_Armor', RR((p + q) / 2, (t0 + t1) / 2, .042), V(-1, 0, 0)); } K.bar('Rear_Shell_Armor', 'armor', '03', D_, RR(p, .03, .052), RR(p, .97, .052), .030, .030, { an: 1 }); } K.bar('Rear_Shell_Armor', 'armor', '03', D_, RR(.95, .03, .052), RR(.95, .97, .052), .030, .030, { an: 1 });
  if (roofPlates) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const T = (f, t) => RF(f, t).add(V(0, .045, 0)), f0 = lerp(-.9, .9, k / 3), f1 = lerp(-.9, .9, (k + 1) / 3), a = .03 + i * .235, b = a + .235; pl('Shell_Roof_Armor', [T(f0, a), T(f1, a)], [T(f0, b), T(f1, b)], DOWN, A, .032); bolt('Shell_Roof_Armor', T((f0 + f1) / 2, (a + b) / 2).add(V(0, .001, 0)), Y); }
}

/** the small lamp inside: a soft pool of light on the floor and the ceiling after dark. No real light source, so it costs next to nothing */
let TEX = null; const tex = () => { if (TEX) return TEX; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,150,1)'); r.addColorStop(.45, 'rgba(255,190,110,.38)'); r.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return TEX = new THREE.CanvasTexture(c); };
export class ShellLamp {
  constructor(parent, L, dy = 0) { const m = this.m = new THREE.MeshBasicMaterial({ map: tex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }), G = this.g = new THREE.Group(), pane = (w, h, x, y, z, rx, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y + dy, z); o.rotation.set(rx, ry, 0); G.add(o); }; pane(L.hx * 2, L.hz * 2, L.x, L.floor, 0, -Math.PI / 2, 0); pane(L.hx * 1.5, L.hz * 1.6, L.x, L.y + .02, 0, Math.PI / 2, 0); for (const s of [-1, 1]) pane(L.hx * 2, .42, L.x, L.floor + .52, s * (L.hz - .06), 0, 0); parent.add(G); this.parent = parent; }
  frame(night, on = true) { const k = on ? clamp((night - .25) * 1.8, 0, 1) * .8 : 0; this.g.visible = k > .01; this.m.opacity = k; }
  leave() { this.g.parent?.remove(this.g); this.g.traverse(o => o.geometry?.dispose()); this.m.dispose(); }
}
