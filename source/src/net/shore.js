// Where the water is, and when the two street bridges open. Plain numbers, for the server too.
export const RIVER = { x0: 106, x1: 134, z0: 905, z1: 1705, w0: 99, w1: 141, y: -6.6, walk: -5.75 }, LOCK = { x0: 622, x1: 668 };
export const LAKE = 676, HWZ = 840, SHORE = { z0: 300, z1: 1960 }, WATER = -2.0, CUT = { x0: 446, x1: 546, z: 1700, w: 5.6 }, LIGHT = [846, 1622], PIER = { x0: 676, x1: 1064, z: 1340 };
export const DRAW = { 1140: { name: 'WISCONSIN AVE', at: 20 }, 1340: { name: 'JUNEAU AVE', at: 140 } };
const CYCLE = 240, WARN = 22, GATE = 14, RISE = 13, HOLD = 26;
/** where a bridge is in its round: 0 shut, up to 1 open; and what the lights say */
export function drawState(z, now) { const t = (((now - DRAW[z].at) % CYCLE) + CYCLE) % CYCLE, a = WARN, b = a + RISE, c = b + HOLD, d = c + RISE, e = x => x * x * (3 - 2 * x); return { up: t < a ? 0 : t < b ? e((t - a) / RISE) : t < c ? 1 : t < d ? e(1 - (t - c) / RISE) : 0, warn: t < d + 5, stop: t > 1.5 && t < d + 3, walk: t < d + 3, gate: t < GATE - 4 ? 0 : t < GATE ? (t - GATE + 4) / 4 : t < d + 1 ? 1 : t < d + 5 ? 1 - (t - d - 1) / 4 : 0, t }; }
