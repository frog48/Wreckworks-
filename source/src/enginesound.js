// Synthesised engine recordings. Each loop is built the way the real sound is: one pressure pulse per cylinder, in the
// engine's own firing order, sent down its own bank's pipe, which rings and is then muffled. No audio files are used.
export const SR = 32000;
const PLAN = {       // [crank angle of each firing over 720 degrees, bank]
  ls: { ev: ['L', 'R', 'L', 'R', 'R', 'L', 'R', 'L'].map((b, i) => [i * 90, b === 'L' ? 0 : 1]), pipe: [.0105, .0123], body: [92, 215, 470], growl: 1, bright: 1 },
  dohc: { ev: ['R', 'L', 'R', 'L', 'L', 'R', 'L', 'R'].map((b, i) => [i * 90, b === 'L' ? 0 : 1]), pipe: [.0088, .0094], body: [118, 300, 760], growl: .62, bright: 1.45 },
  v10: { ev: [0, 54, 144, 198, 288, 342, 432, 486, 576, 630].map((a, i) => [a, i % 2]), pipe: [.0112, .0119], body: [84, 262, 610], growl: .75, bright: 1.1 },
  i6: { ev: [0, 120, 240, 360, 480, 600].map(a => [a, 0]), pipe: [.0098, .0098], body: [138, 385, 910], growl: .28, bright: 1.35 },
  jz: { ev: [0, 120, 240, 360, 480, 600].map(a => [a, 0]), pipe: [.0106, .0106], body: [120, 338, 820], growl: .40, bright: 1.18 },
  i4: { ev: [0, 180, 360, 540].map(a => [a, 0]), pipe: [.0086, .0086], body: [128, 330, 820], growl: .3, bright: 1.05 },
  v6: { ev: [0, 120, 240, 360, 480, 600].map((a, i) => [a, i % 2]), pipe: [.0094, .0101], body: [112, 300, 700], growl: .55, bright: 1.05 },
  // two rotors: each face fires once a turn of the eccentric shaft and the port opens all at once, so it is higher, harder and sharper than pistons
  r2: { ev: [0, 180, 360, 540].map((a, i) => [a, i % 2]), pipe: [.0074, .0078], body: [152, 460, 1180], growl: .72, bright: 1.75 },
  // flat six: three cylinders a side, each side with its own collector, and the fan and hard cases on top
  f6: { ev: [0, 120, 240, 360, 480, 600].map((a, i) => [a, i % 2]), pipe: [.0084, .0092], body: [146, 420, 1050], growl: .62, bright: 1.42 },
  // one big cylinder: a separate hard thump every second turn of the crank, with a short open pipe that barks
  moto1: { ev: [[0, 0]], pipe: [.0088, .0088], body: [44, 158, 620], growl: .95, bright: 2.6, edge: [120, 760, 1900] },
  moto2: { ev: [[0, 0]], pipe: [.0076, .0076], body: [52, 186, 780], growl: .84, bright: 3.1, edge: [140, 980, 2500] },      // intake at the front, short pipe round the cylinder
  moto3: { ev: [[0, 0]], pipe: [.0096, .0096], body: [41, 142, 540], growl: 1.02, bright: 2.4, edge: [110, 640, 1650] },
  moto4: { ev: [[0, 0]], pipe: [.0082, .0082], body: [49, 208, 900], growl: .74, bright: 3.3, edge: [150, 1120, 2900] },
  moto5: { ev: [[0, 0]], pipe: [.0104, .0104], body: [38, 168, 690], growl: 1.12, bright: 2.8, edge: [105, 860, 1500] },
  diesel: { ev: [0, 120, 240, 360, 480, 600].map(a => [a, 0]), pipe: [.0125, .0125], body: [74, 210, 1250], growl: .9, bright: .9 },
};
export const BANDS = [760, 1500, 2600, 4100, 6200], FAST = [1700, 3000, 5000, 7600, 10400], bandsOf = fam => fam.startsWith('moto') ? FAST : BANDS;
const rnd = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };

/** One seamless loop at a fixed rpm. load: 0 closed throttle, 1 wide open. loud: 0 stock mufflers to 1 open pipes. */
export function renderLoop(fam, rpm, load, { loud = 0, cam = 0, liters = 5.7, tint = 1, tuned = 1, cyl = 0 } = {}) {
  const n = fam === 'r2' ? cyl * 2 : fam === 'dohc' && cyl === 12 ? 12 : 0, P = { ...PLAN[fam], ...(n && n !== PLAN[fam].ev.length ? { ev: Array.from({ length: n }, (_, i) => [i * 720 / n, i % 2]) } : {}), bright: PLAN[fam].bright * tint, pipe: PLAN[fam].pipe.map(v => v * tuned) }, sec = 120 / rpm, cycles = Math.max(6, Math.round(1.6 / sec)), N = Math.round(cycles * sec * SR), rand = rnd(Math.round(rpm * 7 + load * 991 + 13)), banks = [new Float32Array(N), new Float32Array(N)], big = (liters / 5.7) ** .35;
  const rough = (rpm < 1100 ? .10 + .16 * cam : .035 + .02 * cam) * (1.15 - .5 * load), tail = SR * (.0052 - .0022 * Math.min(1, rpm / 6500)) * big;
  const cylAmp = P.ev.map(() => 1 + (rand() - .5) * .16);      // no two cylinders are quite the same, and that repeats every cycle
  for (let c = 0; c < cycles; c++) { const lope = cam && rpm < 1300 ? 1 - .28 * cam * (.5 + .5 * Math.sin(c / cycles * Math.PI * 2 * Math.round(cycles / 4))) : 1;
    P.ev.forEach(([ang, b], k) => {
      const at = (c + ang / 720 + (rand() - .5) * rough * .05) * sec * SR, a = lope * cylAmp[k] * (1 + (rand() - .5) * 2 * rough) * (.32 + .68 * load), len = tail * 6 | 0, x = banks[b], crack = (.10 + .30 * load) * P.bright;
      let n1 = 0; for (let i = 0; i < len; i++) { const t = i / tail, rise = Math.min(1, i / (SR * .00045)); n1 += (rand() * 2 - 1 - n1) * .55; const v = rise * (Math.exp(-t * 1.25) - .42 * Math.exp(-t * .55) * (1 - Math.exp(-t * 1.6)) + crack * n1 * Math.exp(-t * 2.1)); x[((at + i | 0) % N + N) % N] += v * a; }
    }); }
  const out = new Float32Array(N), bo = [new Float32Array(N), new Float32Array(N)];
  // induction: each cylinder gulps air through the intake about half a turn after it exhausts. It is a soft, low roar that only really builds under load
  const ind = .10 * load ** 1.7 * (liters / 5.7) ** .3; if (ind > .004) for (let c = 0; c < cycles; c++) P.ev.forEach(([ang], k) => { const at = (c + (ang + 175) / 720) * sec * SR, len = SR * .0058 * big * (1.3 - .5 * Math.min(1, rpm / 6500)) | 0, a = ind * cylAmp[k] * (1 + (rand() - .5) * .3); let n1 = 0; for (let i = 0; i < len; i++) { n1 += (rand() * 2 - 1 - n1) * .2; const env = Math.sin(Math.PI * i / len) ** 1.4; out[((at + i | 0) % N + N) % N] += n1 * env * a * 3.2; } });
  banks.forEach((x, b) => {         // pipe: the pulse runs to the open end and comes back inverted, losing its treble each trip
    const D = Math.round(P.pipe[b] * SR * 2 * big), line = new Float32Array(D); let lp = 0, k = 0; const fb = -.46 - .10 * loud, damp = .22 + .22 * loud;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) { const d = line[k]; lp += (d - lp) * damp; const y = x[i] + fb * lp; line[k] = y; k = (k + 1) % D; if (pass) bo[b][i] = y; }
  });
  // the two banks meet in the collector, so each pipe also hears a delayed share of the other
  { const dx = Math.round(.00075 * SR), dy = Math.round(.00112 * SR), X = .24 + .1 * loud; for (let i = 0; i < N; i++) out[i] += bo[0][i] + .94 * bo[1][i] + X * (bo[1][(i - dx + N) % N] + .8 * bo[0][(i - dy + N) % N]); }
  const biq = (type, f, q, gdb) => { f = Math.min(f, SR * .42); const w = 2 * Math.PI * f / SR, cs = Math.cos(w), sn = Math.sin(w), al = sn / 2 / q, A = 10 ** (gdb / 40); let b0, b1, b2, a0, a1, a2; if (type === 'peak') { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; } else if (type === 'low') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; } else { b0 = (1 + cs) / 2; b1 = -1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let pass = 0; pass < 2; pass++) { const src = pass ? out.slice() : null; const s = src || out; if (pass) { for (let i = 0; i < N; i++) { const v = (b0 * s[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = s[i]; y2 = y1; y1 = v; out[i] = v; } } else for (let i = Math.max(0, N - 6000); i < N; i++) { const v = (b0 * s[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = s[i]; y2 = y1; y1 = v; } } };
  biq('high', 34, .7); biq('peak', P.body[0] / big, 1.1, 5 + 3 * P.growl); biq('peak', P.body[1] / big, 1.3, 3.5 + 2 * load); biq('peak', P.body[2], 1.6, 1.5 + 3 * load * P.bright);
  biq('low', (620 + 1050 * load + rpm * .13) * P.bright * (1 + 2.6 * loud), .75); biq('low', 5200 + 6000 * loud, .7); if (P.edge) { biq('high', P.edge[0], .6); biq('peak', P.edge[1], .9, 6 + 6 * load); biq('peak', P.edge[2], 1.1, 5 + 9 * load); }
  let e = 0; for (const v of out) e += v * v; e = Math.sqrt(e / N);
  // valvetrain and injectors: faint clicks, easy to hear at idle and buried once the engine is working
  { const tk = e * (.16 - .12 * load) * (1 - .6 * Math.min(1, rpm / 4000)) * (1 + .6 * cam); if (tk > 0) for (let c = 0; c < cycles; c++) P.ev.forEach(([ang], k) => { for (const off of [20, 200]) { const at = (c + (ang + off) / 720) * sec * SR + rand() * 6, a = tk * (.55 + .9 * rand()); for (let j = 0; j < 26; j++) out[((at + j | 0) % N + N) % N] += (rand() * 2 - 1) * Math.exp(-j / 4.5) * a; } }); } const drive = 1.0 + .9 * load + .5 * loud, g = .30 / e; let pk = 0; for (let i = 0; i < N; i++) { out[i] = Math.tanh(out[i] * g * drive * 1.6); pk = Math.max(pk, Math.abs(out[i])); } for (let i = 0; i < N; i++) out[i] *= .92 / pk; return out;
}

/** Loops for one engine, made in slices so nothing on screen stutters. */
export class EngineVoice {
  constructor(c, out) { this.c = c; this.out = c.createGain(); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 6000; this.tone.connect(this.out).connect(out); this.out.gain.value = 0; this.sets = new Map(); this.live = []; }
  async use(s) {
    const o = { loud: Math.min(1, Math.round((s.loud || 0) * 10) / 10), cam: s.cam || 0, liters: s.liters, cyl: s.cyl, ...{ ls6: { tint: 1.22, tuned: .93, cam: Math.max(1, s.cam || 0) * .6 }, ls3: { tint: 1.08, tuned: 1.04 }, ls7: { tint: 1.2, tuned: .97, cam: Math.max(1, s.cam || 0) * .8 }, lsx: { tint: .92, tuned: 1.1, cam: Math.max(1.2, s.cam || 0) }, hr57: { tint: 1.3, tuned: .9 }, s427: { tint: 1.22, tuned: .96, cam: Math.max(1.3, s.cam || 0) }, s416: { tint: 1.05, tuned: 1.06 }, hr: { tint: 1.35, tuned: .88 }, hr34: { tint: 1.28, tuned: .93 }, billet: { tint: 1.2, tuned: .96, cam: Math.max(.8, s.cam || 0) }, gte15: { tint: 1.18, tuned: .9 }, s34: { tint: 1.02, tuned: 1.05 } }[s.engine] }, fam = PLAN[s.fam] ? s.fam : 'ls', key = [fam, ...Object.values(o)].join(); if (key === this.key) return; this.key = key; this.B = bandsOf(fam);
    let set = this.sets.get(key); if (!set) { set = []; for (const rpm of bandsOf(fam)) for (const load of [0, 1]) { const d = renderLoop(fam, rpm, load, o), b = this.c.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); set.push({ rpm, load, b }); await new Promise(r => setTimeout(r, 0)); if (this.key !== key) return; } this.sets.set(key, set); if (this.sets.size > 6) this.sets.delete(this.sets.keys().next().value); }
    const t = this.c.currentTime; for (const v of this.live) { v.g.gain.setTargetAtTime(0, t, .06); v.s.stop(t + .5); }
    this.live = set.map(({ rpm, load, b }) => { const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.tone); s.start(t, Math.random() * b.duration); return { s, g, rpm, load }; });
  }
  set(rpm, load, vol, tone) { const BANDS = this.B || FAST;
    const t = this.c.currentTime, L = Math.log(Math.max(200, rpm)); let i = 0; while (i < BANDS.length - 2 && rpm > BANDS[i + 1]) i++; const a = Math.log(BANDS[i]), b = Math.log(BANDS[i + 1]), f = Math.max(0, Math.min(1, (L - a) / (b - a)));
    for (const v of this.live) { const k = BANDS.indexOf(v.rpm), w = k === i ? Math.cos(f * Math.PI / 2) : k === i + 1 ? Math.sin(f * Math.PI / 2) : 0, l = v.load ? Math.sin(load * Math.PI / 2) : Math.cos(load * Math.PI / 2); v.s.playbackRate.setTargetAtTime(Math.max(.12, rpm / v.rpm), t, .018); v.g.gain.setTargetAtTime(w * l, t, .035); }
    this.out.gain.setTargetAtTime(vol, t, .04); this.tone.frequency.setTargetAtTime(tone, t, .05);
  }
}
