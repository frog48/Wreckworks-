// How one moving car is written into 53 bytes, 20 times a second.
export const SIZE = 53, ENTRY = SIZE + 3, T_STATE = 1, T_WORLD = 2, T_BOTS = 3;
export const F = { lights: 1, engine: 2, reverse: 4, hand: 8, burn: 16, water: 32, bang: 64, horn: 128, off: 256, wheel0: 512, wheel1: 1024, wheel2: 2048, wheel3: 4096, spray: 8192, brake: 16384, hide: 32768 };
const c8 = v => Math.max(-127, Math.min(127, Math.round(v))) || 0, u8 = v => Math.max(0, Math.min(255, Math.round(v))) || 0, c16 = v => Math.max(-32767, Math.min(32767, Math.round(v))) || 0;
export function pack(D, o, s) {
  D.setFloat32(o, s.x, true); D.setFloat32(o + 4, s.y, true); D.setFloat32(o + 8, s.z, true); for (let i = 0; i < 4; i++) D.setInt16(o + 12 + i * 2, c16(s.q[i] * 32767), true); for (let i = 0; i < 3; i++) { D.setInt16(o + 20 + i * 2, c16(s.v[i] * 50), true); D.setInt16(o + 26 + i * 2, c16(s.w[i] * 500), true); }
  D.setInt8(o + 32, c8(s.steer * 100)); D.setUint8(o + 33, u8(s.gas * 255)); D.setUint8(o + 34, u8(s.brake * 255)); D.setUint8(o + 35, u8(s.rpm / 50)); D.setUint16(o + 36, s.f & 65535, true); for (let i = 0; i < 4; i++) { D.setInt8(o + 38 + i, c8(s.hub[i] * 200)); D.setInt8(o + 42 + i, c8(s.om[i] / 2)); D.setUint8(o + 46 + i, u8(s.slip[i] * 12)); } D.setUint8(o + 50, u8(s.boost * 5)); D.setUint8(o + 51, u8(s.mud * 255)); D.setUint8(o + 52, s.tp & 255);
}
export function unpack(D, o) {
  const s = { x: D.getFloat32(o, true), y: D.getFloat32(o + 4, true), z: D.getFloat32(o + 8, true), q: [], v: [], w: [], hub: [], om: [], slip: [] }; for (let i = 0; i < 4; i++) s.q.push(D.getInt16(o + 12 + i * 2, true) / 32767); for (let i = 0; i < 3; i++) { s.v.push(D.getInt16(o + 20 + i * 2, true) / 50); s.w.push(D.getInt16(o + 26 + i * 2, true) / 500); }
  s.steer = D.getInt8(o + 32) / 100; s.gas = D.getUint8(o + 33) / 255; s.brake = D.getUint8(o + 34) / 255; s.rpm = D.getUint8(o + 35) * 50; s.f = D.getUint16(o + 36, true); for (let i = 0; i < 4; i++) { s.hub.push(D.getInt8(o + 38 + i) / 200); s.om.push(D.getInt8(o + 42 + i) * 2); s.slip.push(D.getUint8(o + 46 + i) / 12); } s.boost = D.getUint8(o + 50) / 5; s.mud = D.getUint8(o + 51) / 255; s.tp = D.getUint8(o + 52); return s;
}
export const sane = s => [s.x, s.y, s.z, ...s.q].every(Number.isFinite) && Math.abs(s.x) < 9000 && Math.abs(s.z) < 9000 && s.y > -60 && s.y < 6000 && Math.abs(Math.hypot(...s.q) - 1) < .1 && Math.hypot(...s.v) < 620;
