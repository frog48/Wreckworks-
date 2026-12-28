// How much energy it takes to break each thing off, in kJ (half the mass times the speed squared), and what it weighs. One table for the whole game.
// name: [kJ to break, kg]
export const THING = {
  trash: [2, 16], barrel: [2, 9], cone: [1, 4], carts: [4, 60], straw: [2, 14], stake: [2, 3], tuffA: [1, 7], tuffB: [1, 7], fan: [1, 60], hedge: [5, 30], tires: [3, 40], pallets: [8, 90], table: [3, 14],
  stop: [10, 20], limit: [10, 14], names: [10, 16], meter: [10, 18], mailbox: [10, 60], mailbox2: [8, 12], bench: [12, 45], fence2: [18, 20], flag: [25, 25], bale: [25, 260], hydrant: [40, 60], icebox: [40, 120], bollard: [45, 30],
  rail: [35, 55], shelter: [60, 320], fence: [60, 26], pump: [70, 140], dumpster: [90, 260], cobra: [80, 180], acorn: [80, 120], acorn2: [80, 140], lotlamp: [80, 200], hwlamp: [90, 240], quaylamp: [80, 110], planter: [90, 900],
  guard: [120, 90], pole: [170, 420], xfmr: [130, 900], brickwall: [150, 1800], log: [160, 700], stump: [300, 400], boat: [400, 1500], jersey: [900, 1900], container: [900, 3800], digger: [3000, 14000], boxcar: [5000, 26000], tankcar: [5000, 28000], rock: [4000, 5000],
};
export const thing = k => THING[k] || (/^cafe|^parasol/.test(k) ? [2, 16] : /^rock/.test(k) ? THING.rock : [60, 120]);
/** a tree by its size: a young one gives way to a car in town, a big one only to a truck or a very fast car */
export const treeKJ = s => Math.max(45, Math.min(1100, 600 * s * s * s)), treeKG = s => 700 * s * s * s;
/** a plain post, bar or block by its cross-section: a sign leg 150, a column of the elevated line 2500 */
export const pieceKJ = (a, b, c) => { const q = [a, b, c].sort((x, y) => x - y), A = q[0] * q[1]; return Math.max(3, Math.min(9000, 2500 * Math.pow(A / .176, 1.6))); };
export const BARRIER = 900;
