// Where the country airfield is. Shared by the map, the ground under it and the trees that keep off it.
const z = 150, x1 = -760, x0 = -1430, A1 = -812, GZ = z + 98;
export const AIR = { x0, x1, z, half: 11.5, apron: [A1 - 118, A1], box: { x0: x0 - 90, x1: -638, z0: z - 66, z1: z + 148 }, gate: [-646, GZ], lane: [[A1 + 34, GZ - 3.2, -613, GZ + 3.2]], path: [[-613, GZ], [-646, GZ], [A1 + 30, GZ], [A1 + 4, GZ], [A1 - 8, z + 86], [A1 - 8, z + 52], [x1 - 34, z + 52]], turn: [-615.5, 270] };
/** where aircraft are parked and where they come back to: the flight line at the west end, eight places facing the taxi lane. Nothing that flies starts anywhere else */
export const STANDS = Array.from({ length: 8 }, (_, i) => ({ x: x0 + 14 + i * 18.5, z: z + 57, yaw: Math.PI / 2 })), LINE = { z: z + 30, x0: x0 - 6, x1: x0 + 156, w: 7, ends: [x0 + 2, x0 + 149] }, STAND_R = 9;
export const standAt = (x, y, r = STAND_R) => STANDS.findIndex(s => Math.hypot(s.x - x, s.z - y) < r);
export const onAir = (x, y, m = 0) => x > AIR.box.x0 - m && x < AIR.box.x1 + m && y > AIR.box.z0 - m && y < AIR.box.z1 + m;
