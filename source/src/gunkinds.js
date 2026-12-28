// The other guns for the roof ring, in bricks: what tips up and down (G) and the barrel or barrels that slide or spin (R). The standard one is in gun.js. Invented shapes, all on the same cradle.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const box = (b, G, z, w = .11, h = .10, d = .07, m = 'Olive') => { b(G, m, .06, -.02, z, w, h, d); b(G, m, .06, -.02 + h + .012, z, w + .005, .010, d + .005); b(G, 'SatinBlack', .06, -.02, z - d - .004, .05, .012, .006); };
const grips = (b, G) => { for (const s of [-1, 1]) { G.lathe('Gun', 'part', '03', 'Leather', V(-.335, -.045, s * .062), V(0, 1, 0), [[0, 0], [.017, .004], [.017, .092], [0, .096]], { seg: 10 }); b(G, 'SatinBlack', -.305, .055, s * .062, .034, .008, .014); b(G, 'SatinBlack', -.305, -.052, s * .062, .034, .008, .014); } b(G, 'RedAno', -.29, .012, 0, .012, .012, .02); };
const belt = (b, G, z0, z1, y, n, r = .0052) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), z = z0 + (z1 - z0) * t; b(G, 'Brass', .085, y - Math.abs(t - .3) * .06, z, .032, r + .001, r); } };
export const KINDS = {
  // slim, short, a slotted sleeve round the barrel, a round can of belt under the left side
  lmg(G, R, b, cyl) {
    b(G, 'SatinBlack', .02, 0, 0, .22, .036, .030); b(G, 'Graphite', .05, .042, 0, .17, .008, .026); b(G, 'Graphite', -.215, 0, 0, .016, .046, .036); grips(b, G); b(G, 'SatinBlack', .10, .062, 0, .10, .006, .010); b(G, 'Alu', -.10, .072, 0, .004, .016, .004);
    cyl(G, 'Graphite', .24, .66, 0, 0, .030, .028); for (let i = 0; i < 9; i++) for (const a of [0, 1.571, 3.1416, 4.712]) b(G, 'Black', .275 + i * .042, Math.sin(a) * .028, Math.cos(a) * .028, .013, .007, .007); G.lathe('Gun', 'part', '03', 'Olive', V(.05, -.06, -.115), V(0, 0, -1), [[0, 0], [.085, 0], [.085, .075], [0, .075]], { seg: 16 }); b(G, 'SatinBlack', .05, .0, -.075, .05, .014, .045); belt(b, G, -.10, -.03, .052, 5, .0036);
    cyl(R, 'SatinBlack', .60, 1.02, 0, 0, .0135, .012); cyl(R, 'Graphite', .99, 1.09, 0, 0, .020, .017); b(R, 'SatinBlack', .97, .034, 0, .005, .022, .004);
  },
  // long and heavy: a deep receiver, two recoil tubes beside a ribbed barrel, a big slotted brake at the end
  hmg(G, R, b, cyl) {
    b(G, 'Graphite', .02, .005, 0, .33, .070, .060); b(G, 'SatinBlack', .02, .084, 0, .30, .014, .054); b(G, 'SatinBlack', .16, .106, 0, .08, .012, .040); b(G, 'Graphite', -.325, 0, 0, .020, .080, .066); grips(b, G); for (const s of [-1, 1]) { cyl(G, 'Alu', .33, .86, -.028, s * .062, .019, .016, 10); b(G, 'SatinBlack', .60, -.014, s * .058, .022, .032, .026); for (let i = 0; i < 4; i++) b(G, 'Alu', -.20 + i * .14, .030, s * .062, .012, .012, .005); }
    cyl(G, 'Graphite', .34, .74, .006, 0, .058, .050); for (let i = 0; i < 6; i++) cyl(G, 'SatinBlack', .37 + i * .058, .39 + i * .058, .006, 0, .066, .066, 14); box(b, G, -.225, .16, .13, .09, 'Armor'); belt(b, G, -.17, -.05, .115, 8, .0085); b(G, 'SatinBlack', -.22, .125, 0, .010, .040, .026); b(G, 'Alu', -.22, .168, 0, .006, .016, .005);
    cyl(R, 'SatinBlack', .72, 1.72, 0, 0, .031, .025); for (let i = 0; i < 5; i++) cyl(R, 'Graphite', .84 + i * .15, .87 + i * .15, 0, 0, .035, .034, 14); cyl(R, 'Graphite', 1.68, 1.90, 0, 0, .046, .052); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) b(R, 'Black', 1.725 + i * .058, 0, s * .049, .017, .022, .006);
  },
  // six thin barrels in a ring held by plates, a motor on top and a wide feed from a large box
  mini(G, R, b, cyl) {
    cyl(G, 'Graphite', -.16, .20, 0, 0, .088, .088, 20); cyl(G, 'SatinBlack', .20, .30, 0, 0, .096, .080, 20); cyl(G, 'SatinBlack', -.24, -.16, 0, 0, .062, .086, 20); cyl(G, 'Alu', -.13, .06, .112, 0, .040, .040, 14); b(G, 'SatinBlack', -.03, .098, 0, .07, .020, .030); b(G, 'Graphite', -.265, 0, 0, .020, .046, .066); grips(b, G); for (let i = 0; i < 4; i++) cyl(G, 'SatinBlack', -.12 + i * .085, -.10 + i * .085, 0, 0, .094, .094, 20);
    box(b, G, -.245, .19, .14, .10); for (let i = 0; i < 6; i++) b(G, 'SatinBlack', .02, .02 - i * .004, -.095 - i * .016, .046, .020, .0075); b(G, 'Amber', -.03, .150, 0, .014, .006, .010);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472, y = Math.sin(a) * .046, z = Math.cos(a) * .046; cyl(R, 'SatinBlack', .28, 1.12, y, z, .0135, .0125, 10); cyl(R, 'Black', 1.118, 1.126, y, z, .008, .008, 8); } for (const x of [.40, .72, 1.02]) cyl(R, 'Graphite', x, x + .028, 0, 0, .070, .070, 18); cyl(R, 'Alu', .26, 1.04, 0, 0, .014, .014, 10);
  },
  // short and fat with a wide mouth and a drum of big rounds
  gl(G, R, b, cyl) {
    b(G, 'Graphite', .02, 0, 0, .26, .066, .066); b(G, 'SatinBlack', .0, .078, 0, .20, .014, .056); b(G, 'Graphite', -.255, 0, 0, .018, .070, .062); grips(b, G); b(G, 'SatinBlack', .06, .128, 0, .012, .040, .030); b(G, 'Glass2', .064, .150, 0, .005, .018, .022); cyl(G, 'SatinBlack', .28, .56, 0, 0, .066, .060, 18); for (let i = 0; i < 4; i++) cyl(G, 'Graphite', .31 + i * .062, .335 + i * .062, 0, 0, .074, .074, 18);
    G.lathe('Gun', 'part', '03', 'Olive', V(-.03, -.03, -.185), V(1, 0, 0), [[0, 0], [.125, 0], [.130, .01], [.130, .17], [.125, .18], [0, .18]], { seg: 20 }); for (let i = 0; i < 8; i++) { const a = i * .7854; cyl(G, 'Brass', .148, .160, -.03 + Math.sin(a) * .088, -.185 + Math.cos(a) * .088, .024, .018, 10); } b(G, 'SatinBlack', .06, .01, -.085, .06, .040, .03);
    cyl(R, 'SatinBlack', .54, .92, 0, 0, .040, .038, 18); cyl(R, 'Graphite', .90, .97, 0, 0, .050, .050, 18); cyl(R, 'Black', .968, .974, 0, 0, .030, .030, 14);
  },
};
