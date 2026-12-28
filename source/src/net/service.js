// Realistic driving, seats and services: the rules both the game and the server use. No drawing in here.
import { SERVICE } from './citytab.js';
export { SERVICE };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// id: [tank in liters, engine liters, hp, kg, seats, seats behind the front row start at]. Seats count the driver
const T = { c5: [72, 5.7, 350, 1470, 2], supra: [70, 3, 320, 1550, 2], r34: [65, 2.6, 330, 1560, 4], rx7: [76, 1.3, 276, 1280, 2], challenger: [70, 6.4, 485, 1890, 4], p993: [73, 3.6, 282, 1370, 2], m3e30: [55, 2.3, 215, 1200, 4], gt500: [61, 5.4, 500, 1780, 4], s13: [60, 2.4, 155, 1240, 2], evo5: [50, 2, 276, 1360, 4], evo9: [55, 2, 286, 1410, 4], miata: [48, 1.8, 133, 1040, 2], nsx: [70, 3, 270, 1370, 2], m3e46: [63, 3.2, 333, 1570, 4], e55: [80, 5.4, 469, 1835, 4], light92: [95, 5.8, 240, 2030, 2], light04: [95, 5.4, 380, 2110, 2], raptor: [98, 6.2, 411, 2650, 4], srt10: [98, 8.3, 500, 2330, 2], silverado: [98, 6, 300, 2300, 4], ssilv: [98, 6, 345, 2230, 4], tacoma: [80, 4, 236, 1950, 4], jeep: [70, 4, 190, 1600, 4], tahoe: [98, 5.3, 320, 2500, 4], x5: [93, 4.4, 315, 2170, 4], g500: [96, 5, 292, 2460, 4], impala: [75, 5.7, 260, 1880, 4], regera: [82, 5, 1500, 1590, 2], m1abrams: [1900, 22, 1500, 62000, 2], cessna: [200, 5.9, 180, 1050, 1], heli: [240, 5.9, 420, 1150, 1], f16: [4000, 40, 20000, 12000, 1] };
export const spec = id => { const a = T[id] || (/450|kx/.test(id) ? [7.5, .45, 53, 190, 1] : [70, 4, 300, 1600, 2]); return { tank: a[0], L: a[1], hp: a[2], kg: a[3], seats: a[4] }; };
/** liters a second. s: throttle 0..1, rpm share of the redline 0..1, v m/s, sick 0..1 (how badly the engine runs) */
export function burn(S, s) { if (!s.on) return 0; const work = .15 * (S.hp / 350) ** .8 * s.gas * clamp(s.rpm, .12, 1), road = .010 * (Math.min(S.kg, 9000) / 1500) * (s.v / 27) ** 2 * (s.gas > .05 ? 1 : .15); return (.0017 * S.L + work + road) * (1 + .8 * (s.sick || 0)) * (S.tank < 12 ? .5 : 1); }
export const FILL = 3.2, CAN = 10, LOW = .14;                         // liters a second at a pump (big tanks fill faster), liters in a can, when the lamp comes on
export const fillRate = S => Math.max(FILL, S.tank / 24);
export const FRESH_MS = 5 * 60000, TOW_MS = 3 * 60000, BROKEN = .45, REBUILD_MS = 10 * 60000;
/** how long a repair takes, in seconds. worse 0..1: how bad the car is. quick: engine and tires only */
export const fixTime = (worse, quick) => quick ? 5 + 7 * clamp(worse, 0, 1) : 6 + 24 * clamp(worse, 0, 1);
export const near = (k, x, z, r = 16) => { let b = -1, d = r; SERVICE.forEach((s, i) => { if (s.k !== k) return; const q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; b = i; } }); return b; };
// ---- riding along ----
export const ASK_MS = 20000, ASK_AGAIN_MS = 15000, SLOW = 2.6, GUNNED = /^(gun|shell|shot|ruin)$/;
export const RIDE_WHY = { none: 'Not available', no: 'The driver said no', late: 'No answer from the driver', wait: 'You just asked. Wait a moment', busy: 'You cannot do that right now', left: 'The driver has left', car: 'The driver changed vehicles', boom: 'The vehicle was destroyed', out: 'The driver asked you to get out', you: 'You got out', race: 'Not during a race' };
