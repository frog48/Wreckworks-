// How shared traffic and people travel over the line. Only what is near a player is sent, and only when it moves differently from what everybody
// already expects: both sides work out where a thing is from the last word about it with the same sums.
export const T_LIFE = 4, T_LOOSE = 5, PARK0 = 16384, SEE = 330, SEE_LOW = 175, FOLK = 112, FOLK_LOW = 64;
export const POSES = ['walk', 'look', 'phone', 'talk', 'sit', 'fish', 'sitfish', 'rail', 'scare', 'crouch', 'limp', 'crawl', 'help', 'down', 'wave'], KINDS = ['', 'work', 'fish', 'cop', 'medic', 'fire', 'rider', 'driver'];
/** bits of a car's state */
export const CF = { left: 1, right: 2, hazard: 4, siren: 8, brake: 16, horn: 32, dark: 64, work: 128 };
/** bits of a person's state */
export const PF = { flee: 1, limp: 2, saved: 4, low: 8, cry: 16, bleed: 32 };
export const CAR = 18, NEWCAR = 8, PED = 11, NEWPED = 7, LOOSE = 34, BODY = 14, U = .02;
const c8 = v => Math.max(-127, Math.min(127, Math.round(v))) || 0, u8 = v => Math.max(0, Math.min(255, Math.round(v))) || 0, c16 = v => Math.max(-32767, Math.min(32767, Math.round(v))) || 0, TAU = 6.283185307, ang = a => Math.round(((a % TAU) + TAU) % TAU / TAU * 65536) & 65535;
/** what will be read at the other end */
export const roundCar = s => ({ x: Math.round(s.x / U) * U, z: Math.round(s.z / U) * U, y: Math.round(s.y / U) * U, yaw: ang(s.yaw) / 65536 * TAU, v: u8(s.v * 5) / 5, a: c8(s.a * 16) / 16, w: c8(s.w * 80) / 80, s: c8(s.s * 400) / 400, lean: 0, f: s.f });
export function putCar(D, o, id, s, ox, oz) { D.setUint16(o, id, true); D.setInt16(o + 2, c16((s.x - ox) / U), true); D.setInt16(o + 4, c16((s.z - oz) / U), true); D.setInt16(o + 6, c16(s.y / U), true); D.setUint16(o + 8, ang(s.yaw), true); D.setUint8(o + 10, u8(s.v * 5)); D.setInt8(o + 11, c8(s.a * 16)); D.setInt8(o + 12, c8(s.w * 80)); D.setInt8(o + 13, c8(s.s * 400)); D.setUint8(o + 14, s.f); D.setUint8(o + 15, u8(s.late / 4)); D.setUint8(o + 16, u8(s.fit * 255)); D.setUint8(o + 17, s.mind); }
export const getCar = (D, o, ox, oz) => ({ id: D.getUint16(o, true), x: ox + D.getInt16(o + 2, true) * U, z: oz + D.getInt16(o + 4, true) * U, y: D.getInt16(o + 6, true) * U, yaw: D.getUint16(o + 8, true) / 65536 * TAU, v: D.getUint8(o + 10) / 5, a: D.getInt8(o + 11) / 16, w: D.getInt8(o + 12) / 80, s: D.getInt8(o + 13) / 400, f: D.getUint8(o + 14), late: D.getUint8(o + 15) * 4, fit: D.getUint8(o + 16) / 255, mind: D.getUint8(o + 17) });
/** where a car is dt seconds after the last word */
export function guess(s, dt, o = {}) { const t = s.a < 0 ? Math.min(dt, s.v / -s.a) : dt, d = Math.max(0, s.v * t + .5 * s.a * t * t), w = s.w * Math.min(dt, 1.2) * (s.v > .1 || s.a > 0 ? 1 : 0), h = s.yaw + w / 2; o.x = s.x + Math.cos(h) * d; o.z = s.z - Math.sin(h) * d; o.y = s.y + s.s * d; o.yaw = s.yaw + w; o.v = Math.max(0, s.v + s.a * t); return o; }
export function putPed(D, o, id, s, ox, oz) { D.setUint16(o, id, true); D.setInt16(o + 2, c16((s.x - ox) / U), true); D.setInt16(o + 4, c16((s.z - oz) / U), true); D.setUint8(o + 6, u8((s.y + 8) * 20)); D.setUint8(o + 7, ang(s.yaw) >> 8); D.setUint8(o + 8, u8(s.v * 40)); D.setUint8(o + 9, s.pose); D.setUint8(o + 10, s.f); }
export const getPed = (D, o, ox, oz) => ({ id: D.getUint16(o, true), x: ox + D.getInt16(o + 2, true) * U, z: oz + D.getInt16(o + 4, true) * U, y: D.getUint8(o + 6) / 20 - 8, yaw: D.getUint8(o + 7) / 256 * TAU, v: D.getUint8(o + 8) / 40, pose: D.getUint8(o + 9), f: D.getUint8(o + 10) });
export const roundPed = s => ({ x: Math.round(s.x / U) * U, z: Math.round(s.z / U) * U, y: s.y, yaw: (ang(s.yaw) >> 8) / 256 * TAU, v: u8(s.v * 40) / 40, pose: s.pose, f: s.f });
export const step = (s, dt, o = {}) => { o.x = s.x + Math.cos(s.yaw) * s.v * dt; o.z = s.z - Math.sin(s.yaw) * s.v * dt; return o; };
/** a car knocked off its path, as its body tumbles */
export function putLoose(D, o, id, s) { D.setUint16(o, id, true); D.setFloat32(o + 2, s.x, true); D.setFloat32(o + 6, s.y, true); D.setFloat32(o + 10, s.z, true); for (let i = 0; i < 4; i++) D.setInt16(o + 14 + i * 2, c16(s.q[i] * 32767), true); for (let i = 0; i < 3; i++) { D.setInt16(o + 22 + i * 2, c16(s.v[i] * 100), true); D.setInt16(o + 28 + i * 2, c16(s.w[i] * 500), true); } }
export function getLoose(D, o) { const s = { id: D.getUint16(o, true), x: D.getFloat32(o + 2, true), y: D.getFloat32(o + 6, true), z: D.getFloat32(o + 10, true), q: [], v: [], w: [] }; for (let i = 0; i < 4; i++) s.q.push(D.getInt16(o + 14 + i * 2, true) / 32767); for (let i = 0; i < 3; i++) { s.v.push(D.getInt16(o + 22 + i * 2, true) / 100); s.w.push(D.getInt16(o + 28 + i * 2, true) / 500); } return s; }
export function putBody(D, o, id, s) { D.setUint16(o, id, true); D.setFloat32(o + 2, s.x, true); D.setFloat32(o + 6, s.y, true); D.setFloat32(o + 10, s.z, true); }
export const getBody = (D, o) => ({ id: D.getUint16(o, true), x: D.getFloat32(o + 2, true), y: D.getFloat32(o + 6, true), z: D.getFloat32(o + 10, true) });
/** a blow to a car, rounded once so that everybody counts with the same numbers */
export const blow = h => ({ p: h.p.map(v => +v.toFixed(3)), e: h.e.map(v => +v.toFixed(3)), n: h.n.map(v => +v.toFixed(3)), s: +h.s.toFixed(2), k: h.k | 0, d: Math.max(0, Math.min(2, h.d | 0)), j: +(h.j || 0).toFixed(1) });
const nums = (a, n, k) => Array.isArray(a) && a.length === n && a.every(v => Number.isFinite(v) && Math.abs(v) <= k);
export const blowOk = h => h && nums(h.p, 3, 12) && nums(h.e, 3, 8) && nums(h.n, 3, 1.01) && Number.isFinite(h.s) && h.s >= 0 && h.s <= 400 && Number.isInteger(h.k);
export { nums };
