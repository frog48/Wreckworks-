// The rules of online play. The game shows them; the server enforces them. Both read this one file.
import { SPEED_PTS } from './places.js';
import { makeCourse, streets } from './course.js';
export const PROTOCOL = 3, AUTO_CAP = 20, CAP_MIN = 2, CAP_MAX = 30, RATE = 20;
export const SEASONS = ['Summer', 'Fall', 'Winter', 'Spring'];
/** what the weather may be in each season on the public servers, and how often */
export const AUTO_WEATHER = {
  Summer: { Clear: 10, Drizzle: 3, Rain: 3, Thunderstorm: 2 },
  Fall: { Clear: 6, Cloudy: 5, Fog: 1, Drizzle: 3, Rain: 3, Thunderstorm: 2 },
  Winter: { Clear: 5, Cloudy: 5, Snowy: 5, 'Heavy snow': 3, Hail: 1.5 },
  Spring: { Clear: 6, Cloudy: 4, Fog: 1, Drizzle: 4, Rain: 3, Thunderstorm: 2 },
};
/** what an owner may pick: everything the season can bring */
export const allowedWeather = (season, w) => season === 'Winter' ? /^(Clear|Cloudy|Drizzle|Rain|Snowy|Heavy snow|Hail|Fog)$/.test(w) : /^(Clear|Cloudy|Drizzle|Rain|Thunderstorm|Fog)$/.test(w);
export const FLOW = [0, 24, 72, 360], DAY_MS = 86400 / 72 * 1000, SEASON_DAYS = 5, WEATHER_MS = DAY_MS / 4;      // normal clock: a day takes twenty minutes; new weather every six hours of it
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** the world of an automatic server at a moment. Worked out from the clock alone, so a server that restarts comes back to the same day, season and weather */
export function autoWorld(k, now) {
  const day = now / DAY_MS + k * SEASON_DAYS + k * .31, d = Math.floor(day), season = SEASONS[Math.floor(d / SEASON_DAYS) % 4], slot = Math.floor(day * 4), T = AUTO_WEATHER[season], sum = Object.values(T).reduce((a, b) => a + b, 0); let r = hash(slot, 77 + k * 1000) * sum, weather = 'Clear'; for (const [w, p] of Object.entries(T)) { if (r < p) { weather = w; break; } r -= p; }
  return { season, weather, hour: day % 1 * 24, flow: 72, day: d % SEASON_DAYS + 1, rain: 100, snow: 100, wind: 100, hail: 1, change: 1, boats: 100 };
}
/** settings an owner may change, and what each may be */
export const OWNER = {
  season: v => SEASONS.includes(v), weather: v => typeof v === 'string' && v.length < 20, hour: v => Number.isFinite(v) && v >= 0 && v < 24, clock: v => Number.isInteger(v) && v >= 0 && v < 4,
  rain: v => Number.isFinite(v) && v >= 40 && v <= 160, snow: v => Number.isFinite(v) && v >= 40 && v <= 200, wind: v => Number.isFinite(v) && v >= 0 && v <= 200, hail: v => Number.isInteger(v) && v >= 0 && v < 3, change: v => Number.isInteger(v) && v >= 0 && v < 3, boats: v => Number.isFinite(v) && v >= 0 && v <= 100, mend: v => Number.isInteger(v) && v >= 0 && v < 4, crew: v => v === 0 || v === 1, real: v => v === 0 || v === 1,
};
export const OWNER_START = { season: 'Summer', weather: 'Clear', hour: 14, clock: 2, rain: 100, snow: 100, wind: 100, hail: 1, change: 1, boats: 100, mend: 1, crew: 1, real: 0 };
/** minutes until broken things are whole again: the owner's choice, ten on the automatic servers */
export const MEND = [0, 5, 10, 20];

// ---- races ----
export const CHECKS = 12, RACE_CAPS = [2, 4, 6, 8], LOBBY_MS = 45000, LAPS_MAX = 10;
const lazy = f => { let v; return () => v ||= f(); };
import { race as mxRace } from './mxtrack.js';
const mxPts = () => { const R = mxRace(); return Array.from({ length: Math.round(R.len / 5) }, (_, i) => { const p = R.P[Math.round(i * 5 / R.step) % R.N]; return [p[0] + R.B.x, p[1] + R.B.z]; }); };
export const COURSES = {
  speedway: { name: 'Lakeview Speedway', type: 'Circuit race', place: 'Lakeview Speedway', laps: 3, get: lazy(() => makeCourse(SPEED_PTS, 7)), grid: Array.from({ length: 10 }, (_, i) => ({ s: -7 - i * 7.4, lat: i % 2 ? 3.1 : -3.1 })) },
  downtown: { name: 'Downtown Loop', type: 'Street race', place: 'Downtown Lakeview', laps: 2, get: lazy(() => makeCourse(streets([[600, 1090], [600, 1340], [320, 1340], [320, 940], [600, 940]], 17), 6.2)) },
  harbor: { name: 'Harbor Run', type: 'Street race', place: 'Lakeshore Drive', laps: 2, get: lazy(() => makeCourse(streets([[600, 1240], [600, 1540], [40, 1540], [40, 1140], [600, 1140]], 17), 6.6)) },
  motocross: { name: 'Hollow Creek MX', type: 'Motocross race', place: 'Hollow Creek MX', laps: 2, bike: 1, get: lazy(() => makeCourse(mxPts(), 5)), chute: 1, grid: Array.from({ length: 10 }, (_, i) => ({ u: 306, v: 322 + (i % 2 ? 1 : -1) * (.8 + (i >> 1) * 1.6) })) },
  westside: { name: 'Westside Grand Prix', type: 'Street race', place: 'Kinnick Ave', laps: 2, get: lazy(() => makeCourse(streets([[-360, 1240], [-360, 940], [40, 940], [40, 1540], [-360, 1540]], 17), 6.6)) },
};
export const gridOf = id => COURSES[id].grid || Array.from({ length: 10 }, (_, i) => ({ s: -8 - i * 8, lat: i % 2 ? 2.7 : -2.7 }));
export const PEOPLE = [
  // how a computer driver is: skill (share of the grip used), nerve (how late the brakes, how tight the gap), calm (how rarely a mistake), grudge (how hard others are fought)
  { id: 'pro', label: 'Skilled', k: 1.0, gas: 1, nerve: .55, slip: .010, grudge: .45, react: [.14, .30] }, { id: 'hot', label: 'Aggressive', k: .99, gas: 1, nerve: 1, slip: .030, grudge: 1, react: [.12, .30] },
  { id: 'new', label: 'Inexperienced', k: .82, gas: .86, nerve: .25, slip: .055, grudge: .1, react: [.45, .95] }, { id: 'wild', label: 'Unpredictable', k: .95, gas: 1, nerve: .85, slip: .060, grudge: .7, react: [.15, .7] },
  { id: 'lax', label: 'Careless', k: .90, gas: .95, nerve: .65, slip: .075, grudge: .35, react: [.3, .9] }, { id: 'safe', label: 'Careful', k: .90, gas: .94, nerve: .2, slip: .012, grudge: .15, react: [.3, .5] },
];
export const RACERS = ['R. Kowalski', 'D. Okafor', 'M. Lindqvist', 'T. Alvarez', 'J. Whitfield', 'S. Nakamura', 'C. Brandt', 'L. Moreau', 'P. Schultz', 'A. Haddad', 'K. Olsen', 'B. Castellano'];
export const BIKES = ['crf450r', 'yz450f', 'kx450', 'ktm450', 'rmz450'];
export const RACE_CARS = ['c5', 'supra', 'r34', 'rx7', 'challenger', 'p993', 'm3e30', 'gt500', 's13', 'evo5', 'nsx', 'm3e46', 'evo9', 'e55', 'srt10'];
export const COATS = ['#c20d12', '#0d3fae', '#eceeed', '#ee5a08', '#0c7a38', '#5a1a9c', '#0c0d10', '#a4a8ad', '#6b7d2a', '#1a9fb0'];
export const CARS = ['c5', 'supra', 'r34', 'rx7', 'challenger', 'p993', 'm3e30', 'gt500', 's13', 'evo5', 'miata', 'nsx', 'm3e46', 'evo9', 'e55', 'light92', 'light04', 'raptor', 'srt10', 'silverado', 'tacoma', 'jeep', 'tahoe', 'x5', 'g500', 'ssilv', 'impala', 'crf450r', 'yz450f', 'kx450', 'ktm450', 'rmz450', 'regera', 'm1abrams', 'f16', 'cessna', 'heli'];
/** what only the frog account may drive or fit. Any part whose id starts with adm is one of frog's. The server checks every car it is told about against these */
export const ADMIN_CARS = ['regera', 'm1abrams', 'f16'], TANKS = ['m1abrams'], PLANES = ['f16', 'cessna', 'heli'], ADMIN_SLOTS = ['armor', 'turret', 'turret2', 'armfin', 'rearx', 'aerox', 'catlook', 'catart', 'catin', 'catfx', 'catsnd'], ARMABLE = ['light92', 'light04', 'raptor', 'srt10', 'silverado', 'tacoma', 'ssilv', 'jeep', 'tahoe', 'x5', 'g500'];
export const adminOnly = (id, cfg) => ADMIN_CARS.includes(id) || !!cfg && ADMIN_SLOTS.some(k => k in cfg && cfg[k] !== 'none' && cfg[k] !== 'stock' && k !== 'armfin') || !!cfg && Object.keys(cfg).some(k => k !== 'plateText' && /^adm/i.test(String(cfg[k])));
export const GUN = { rate: 9, reach: 420, y: [-3.2, 3.2], p: [-.30, 1.0] }, SHELL = { gap: 1900, reach: 950 };
/** the guns that fit the roof ring. d: what one hit does to a plain car, a: to plates, e: kJ into a wall, all against the standard gun = 1. The game draws and fires with them, the server decides with them */
export const GUNS = {
  lmg: { name: 'Light machine gun', rate: 14, d: .55, a: .40, e: 3, heat: .0095, cool: .06, belt: 300, load: 2.6, kick: 9, shake: .5, spread: 1.15, reach: 380, pitch: 1.5, vol: .62, flash: .6, tip: 1.12, kg: 180 },
  m2: { name: 'Standard machine gun', rate: 9, d: 1, a: 1, e: 6, heat: .0135, cool: .08, belt: 200, load: 3.5, kick: 26, shake: 1, spread: 1, reach: 420, pitch: 1, vol: 1, flash: 1, tip: 1.45, kg: 240 },
  hmg: { name: 'Heavy machine gun', rate: 4.6, d: 2.5, a: 3.4, e: 24, heat: .033, cool: .085, belt: 100, load: 4.6, kick: 78, shake: 2.4, spread: .8, reach: 520, pitch: .62, vol: 1.25, flash: 1.7, tip: 1.92, kg: 340 },
  mini: { name: 'Minigun', rate: 30, d: .5, a: .32, e: 3, heat: .0145, cool: .15, belt: 900, load: 5, kick: 11, shake: .55, spread: 1.7, reach: 400, pitch: 1.25, vol: .55, flash: .8, tip: 1.16, spin: .75, kg: 300 },
  gl: { name: 'Grenade launcher', rate: 1.6, d: 3, a: 4, e: 1100, heat: .055, cool: .07, belt: 24, load: 5, kick: 60, shake: 1.6, spread: 1.2, reach: 300, pitch: .8, vol: .9, flash: .8, tip: .98, nade: 5, kg: 260 },
};
export const isGun = k => Object.hasOwn(GUNS, k), gunOf = cfg => isGun(cfg?.turret) ? GUNS[cfg.turret] : null;
/** the second gun: only on a 6x6 with a camper shell, and only a passenger can work it */
export const gun2Of = cfg => cfg?.axles === 'six' && cfg.bedacc === 'cap' && isGun(cfg.turret2) ? cfg.turret2 : null;
/** plates. lvl: thickness step, take: share of a crash that still gets through a whole section, need: standard hits a plate stands, kg. 'heavy' is the id the first package was saved under: it is the medium one now. thin: how much less the small guns do */
export const ARMOR = { none: { lvl: 0, take: 1, need: 13, kg: 0, thin: 1 }, light: { lvl: 1, take: .75, need: 6, kg: 620, thin: 1, wear: .017 }, heavy: { lvl: 2, take: .5, need: 13, kg: 1650, thin: 1, wear: .012, hold: 1 }, max: { lvl: 3, take: .2, need: 60, kg: 3400, thin: .6, wear: .0115 } }, ARMOR_AT = [ARMOR.none, ARMOR.light, ARMOR.heavy, ARMOR.max];
export const armorOf = cfg => Object.hasOwn(ARMOR, cfg?.armor) ? ARMOR[cfg.armor] : ARMOR.none;
/** what one hit of this gun counts for on that armor: [on bare bodywork, on plates]. No plate is safe for ever */
export const hitPower = (gun, armor, n = 1) => { const G = GUNS[gun] || GUNS.m2, A = armor || ARMOR.none; return [+(G.d * n).toFixed(3), +(G.a * n * 13 / A.need * (G.a < .9 ? A.thin : 1)).toFixed(3)]; };

// ---- words ----
export const cleanName = (s, max = 18, or = 'Driver') => { s = String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _.'!&#+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max).trim(); return s.length < 2 || /(f+u+c+k|s+h+i+t|n+i+g+g|f+a+g+g?o?t|c+u+n+t|r+e+t+a+r+d|n+a+z+i|h+i+t+l+e+r|r+a+p+e|p+e+n+i+s|v+a+g+i+n)/i.test(s.replace(/[^\p{L}\p{N}]/gu, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')) ? or : s; };
export const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LEN = 6;
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
export const WHY = { fresh: 'Another vehicle is not ready yet. You can get one every 5 minutes with Realistic Driving on.', plane: 'Races are for cars and bikes. Switch vehicles in the garage first', name: 'Pick a username first.', admin: 'Only the frog account can use that.', full: 'That server is full.', gone: 'That server is no longer open.', code: 'No server has that code. Check it and try again.', version: 'The game has been updated. Reload the page to play online.', banned: 'The owner removed you from this server.', slow: 'Too many tries. Wait a minute and try again.', owner: 'Only the owner of this server can change that.', many: 'You already have a server open. Close it first.', busy: 'There are too many servers open right now. Join one instead.', racefull: 'That race is full.', bikes: 'That race is for dirt bikes only. Switch to a dirt bike in the garage first.', racegone: 'That race has already started.', raceon: 'There is already a race on that course.', inrace: 'You are already in a race.', bad: 'That did not work. Try again.', dup: 'You are already in this server from another window.' };
