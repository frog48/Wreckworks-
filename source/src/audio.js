import { EngineVoice } from './enginesound.js';
// All sound is synthesised from the car's state, with random variation so no two hits are identical. No recordings are used.
// What keeps synthesis from sounding like a toy: real machinery is never one clean tone. Whines carry harmonics, a noise floor and a little
// wander; a turbo has weight and spools down slowly; metal rings in several inharmonic modes; and everything happens in a space with echoes.
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MODES = [[1, 1, 1], [2.76, .45, .5], [5.4, .2, .28], [8.93, .08, .15]];       // a struck plate or bar rings at these ratios, not at whole multiples
export class Sound {
  constructor() { this.muted = false; this.busy = 0; this.lv = { master: .8, engine: 1, fx: 1 }; this.duckK = 1; this.ts = 0; this.wgT = 0; this.hunt = 0; this.pws = {}; const go = () => this.start(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, go, { passive: true }); }
  /** a wave with n harmonics falling away at the given slope, each with its own small phase, so it is not a bare sine, saw or triangle */
  pw(slope, n) { const k = slope + '/' + n; if (this.pws[k]) return this.pws[k]; const re = new Float32Array(n + 1), im = new Float32Array(n + 1); for (let i = 1; i <= n; i++) { const a = 1 / i ** slope * (i > 1 ? .72 + .5 * Math.random() : 1), p = i > 1 ? Math.random() * 6.28 : 0; re[i] = a * Math.sin(p); im[i] = a * Math.cos(p); } return this.pws[k] = this.c.createPeriodicWave(re, im); }
  /** the echo of a road: ground bounce and nearby walls early on, then a soft darkening tail */
  space(c, secs) { const sr = c.sampleRate, n = sr * secs | 0, b = c.createBuffer(2, n, sr), taps = [.0036, .0079, .0143, .0237, .039, .061, .092];
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, damp = .55 + .4 * (1 - Math.exp(-t * 5)); lp += (Math.random() * 2 - 1 - lp) * (1 - damp); d[i] = lp * 2.2 * Math.exp(-t / (secs * .30)) * Math.min(1, t / .012); }
      taps.forEach((tp, k) => { const j = Math.round((tp * (ch ? 1.13 : 1) + .0004 * ch) * sr); if (j < n) d[j] += (k % 2 ? -1 : 1) * .42 / (1 + k * .5); }); }
    return b; }
  start() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; let c; try { c = this.c = new AC(); } catch { return; }
    this.out = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 3.2; comp.attack.value = .004; comp.release.value = .18; this.out.connect(comp).connect(c.destination);
    this.eng = c.createGain(); this.fx = c.createGain(); this.eng.connect(this.out); this.fx.connect(this.out); this.mix();
    try { const coarse = matchMedia('(pointer:coarse)').matches; this.verb = c.createConvolver(); this.verb.buffer = this.space(c, coarse ? .55 : .9); this.wet = c.createGain(); this.wet.gain.value = .15; this.out.connect(this.verb).connect(this.wet).connect(comp); } catch { this.verb = null; }
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.voice = new EngineVoice(c, this.eng); if (this.spec) this.voice.use(this.spec);
    const loop = (type, f, q, bus) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = rand(.8, 1.1); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(bus); s.start(0, Math.random()); return { fl, g, s }; };
    this.exh = loop('bandpass', 420, .6, this.eng); this.whoosh = loop('bandpass', 2000, .9, this.eng); this.wind = loop('lowpass', 500, .4, this.fx); this.road = loop('lowpass', 160, .6, this.fx); this.tire = loop('bandpass', 950, 7, this.fx); this.tire2 = loop('bandpass', 1450, 9, this.fx); this.rim = loop('bandpass', 2600, 3, this.fx); this.burn = loop('lowpass', 420, .6, this.fx);
  }
  mix() { if (!this.c) return; const t = this.c.currentTime, L = this.lv; this.out.gain.setTargetAtTime(this.muted ? 0 : L.master * .6875, t, .05); this.eng.gain.setTargetAtTime(L.engine * this.duckK, t, .08); this.fx.gain.setTargetAtTime(L.fx, t, .05); }
  mute(v = !this.muted) { this.muted = v; this.mix(); return v; }
  /** player's mixer: master, engine and boost, crashes and effects (each 0..1). `heard` names the slider just moved so it can be previewed. */
  levels(master, engine, fx, heard) { this.lv = { master, engine, fx }; this.mix(); const now = performance.now(); if (heard && heard !== 'engine' && now - (this.prev || 0) > 260 && this.ready()) { this.prev = now; this.thud(20, 5); this.burst('bandpass', 2400, 1700, 8, .08, .03, .03); } }
  /** menu open: the engine drops back so the panel can be heard */
  duck(on) { this.duckK = on ? .4 : 1; this.mix(); }
  /** the engine that is fitted decides which recordings are made */
  engine(spec) { this.spec = spec; if (this.voice) this.voice.use(spec); }
  /** starter motor turning the engine over: a geared whine that lugs on every compression stroke, then the first firings */
  crank() { if (!this.ready()) return .75; const c = this.c, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), m = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    o.setPeriodicWave(this.pw(.8, 16)); o.frequency.setValueAtTime(118, t); o.frequency.linearRampToValueAtTime(176, t + .22); o.frequency.linearRampToValueAtTime(198, t + .66); f.type = 'bandpass'; f.frequency.value = 760; f.Q.value = 1.1;
    l.frequency.setValueAtTime(10, t); l.frequency.linearRampToValueAtTime(14, t + .7); lg.gain.value = .45; m.gain.value = .55; l.connect(lg).connect(m.gain);       // the motor slows into each compression
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .035); g.gain.setValueAtTime(.12, t + .62); g.gain.linearRampToValueAtTime(0, t + .78); o.connect(f).connect(m).connect(g).connect(this.eng); o.start(t); l.start(t); o.stop(t + .8); l.stop(t + .8);
    this.ring(1900, .025, .07, 0, this.eng, 1); this.burst('lowpass', 900, 300, 1, .08, .05, 0, 1, this.eng); for (let i = 0; i < 6; i++) this.burst('lowpass', 150, 62, 1.5, .17, .075, .07 + i * .081, 1, this.eng); return .75; }
  ready() { return this.c && this.c.state === 'running'; }
  shift(up, hard = 0) { this.burst('lowpass', 420, 130, 2, .16 + .2 * hard, .05, 0, 1, this.eng); this.burst('bandpass', 1700, 900, 5, .05 + .06 * hard, .03, .012, 1, this.eng); this.ring(rand(190, 250), .02 + .03 * hard, .09, 0, this.eng, 1); }
  /** blow-off valve: a burst of air that is loudest at the start, a low thump from the pipe, and, when it vents hard, the compressor stuttering as the flow reverses */
  blowoff(psi) { const k = clamp(psi / 16, .2, 1), E = this.eng; this.burst('lowpass', 260, 90, 1, .12 * k, .07, 0, 1, E); this.burst('bandpass', 3300, 1500, .9, .30 * k, .36 + .22 * k, 0, 1, E); this.burst('highpass', 5200, 2800, .6, .13 * k, .24, 0, 1, E);
    if (psi > 8) for (let i = 0; i < 6; i++) this.burst('bandpass', 1900 - i * 170, 900, 2.6, .12 * k * (1 - i * .13), .04, .06 + i * (.052 + .01 * i), 1, E); this.ts *= .72; }
  /** one bang in the pipe: a hard edge, the body of it, then the rumble running back out of the tail */
  pop(k) { this.burst('highpass', 2600, 1400, .7, .16 * k, .016, 0, 1, this.eng); this.burst('lowpass', rand(420, 720), 80, 1.3, .52 * k, rand(.05, .09), 0, 1, this.eng); this.burst('bandpass', rand(800, 1700), 380, 1.5, .26 * k, .05, .002, 1, this.eng); if (k > .35) this.burst('lowpass', 170, 50, 1.6, .5 * k, .13 + .07 * k, .004, 1, this.eng); }
  /** a tonal source of machinery. harmonics, a noise floor at the same pitch, slow wander and optional amplitude pulsing keep it from being a test tone. */
  whine(id, f, g, o = {}) {
    const c = this.c, W = this.W ||= {}; let w = W[id];
    if (!w) { if (g < .0004) return; const osc = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), bp = c.createBiquadFilter(), am = c.createGain(), ns = c.createBufferSource(), nbp = c.createBiquadFilter(), ng = c.createGain(), out = c.createGain(); let alfo, alg;
      osc.setPeriodicWave(this.pw(o.harm ?? 1.2, o.n ?? 10)); lfo.frequency.value = rand(.45, 1.3); lfo.connect(lg).connect(osc.frequency); bp.type = nbp.type = 'bandpass'; bp.Q.value = nbp.Q.value = o.q || 2; am.gain.value = 1; ng.gain.value = 0; out.gain.value = 0;
      if (o.am) { alfo = c.createOscillator(); alg = c.createGain(); alfo.connect(alg).connect(am.gain); alfo.start(); }
      ns.buffer = this.noise; ns.loop = true; ns.playbackRate.value = rand(.9, 1.1); ns.connect(nbp).connect(ng).connect(am); osc.connect(bp).connect(am); am.connect(out).connect(o.bus || this.eng); osc.start(); lfo.start(); ns.start(0, Math.random()); w = W[id] = { osc, lg, bp, am, alfo, alg, nbp, ng, out }; }
    const t = c.currentTime, F = clamp(f, 20, 15000);
    w.osc.frequency.setTargetAtTime(F, t, .03); w.lg.gain.setTargetAtTime(F * (o.wander ?? .004), t, .1); w.bp.frequency.setTargetAtTime(clamp(F * (o.formant ?? 1.5), 20, 16000), t, .03); w.nbp.frequency.setTargetAtTime(clamp(F * (o.nf ?? 1.12), 20, 16000), t, .03);
    w.ng.gain.setTargetAtTime(o.noise ?? .5, t, .05); if (w.alfo) { w.alfo.frequency.setTargetAtTime(o.am || 1, t, .05); w.alg.gain.setTargetAtTime(o.am ? o.depth ?? .3 : 0, t, .05); } w.out.gain.setTargetAtTime(g, t, .05);
  }
  update(s) {
    if (!this.ready()) return; const c = this.c, t = c.currentTime, set = (p, v, k = .05) => p.setTargetAtTime(v, t, k), S = this.spec || {}, on = s.running && s.rpm > 90, rough = s.misfire ? .35 : 1, loud = S.loud || 0, red = S.redline || 6300, r = clamp(s.rpm / red, 0, 1.15), B = S.boost, psi = s.boost || 0, inside = s.inside ? .62 : 1, leak = s.exhaust < .5 ? 1.5 : 1;
    const now = performance.now(), dt = clamp((now - (this.t0 || now)) / 1000, 0, .1); this.t0 = now;
    // engine note: level and brightness follow load as well as rpm, a turbo in the exhaust takes the edge off. Real engines never hold perfectly still: the idle hunts a little.
    const load = clamp(s.load ?? s.throttle, 0, 1), muffle = B && B.tau > .1 ? .72 : 1; this.hunt += (rand(-1, 1) - this.hunt) * Math.min(1, dt * 2.2); const rpmJ = s.rpm * (1 + this.hunt * (s.rpm < 1600 ? .011 : .002) * (1.2 - load));
    this.voice.set(rpmJ, load, on ? (.22 + .17 * load + .12 * r) * (1 + .45 * loud) * leak * rough * inside * clamp(s.rpm / 500, 0, 1) : 0, (900 + 2600 * r + 5200 * load) * (.75 + .6 * loud) * muffle * (s.inside ? .45 : 1) * leak);
    if (this.wet) set(this.wet.gain, (s.inside ? .05 : .15) * (s.echo || 1), .5);
    set(this.exh.fl.frequency, 240 + 1500 * r); set(this.exh.g.gain, on ? (.012 + .15 * load * r) * (S.engine === 'i6' ? .8 : 1) * (S.snap > 1 ? 2.6 : 1) : 0);              // air rushing into the intake
    if (s.health < .6) this.whine('knock', s.rpm / 60 * 4, on ? .02 * (1 - s.health) : 0, { harm: .7, q: 2.5, noise: 1.2, am: s.rpm / 120, depth: .8 });
    // ---- turbo: the turbine has weight. It spools up in a fraction of a second and coasts down for a second or more after the throttle closes ----
    const turbo = B && B.tau > .1, tgt = turbo && on ? clamp(.10 + .90 * clamp(psi / Math.max(7, B.psi || 14), 0, 1) ** .8 + .06 * load * r, 0, 1) : 0;
    this.ts += (tgt - this.ts) * (1 - Math.exp(-dt / (tgt > this.ts ? .26 : 1.15))); const ts = this.ts, size = B?.type === 'single' ? .8 : B?.type === 'twin' ? 1.14 : 1;
    if (ts > .015) { const f = (1500 + 8600 * ts ** 1.15) * size, pulse = s.rpm / 60 * 4, level = .042 * ts ** 2.2; this.whine('spool', f, level, { harm: 1.5, n: 8, q: 4, formant: 1.2, noise: .9, am: pulse, depth: .22 * (1 - .5 * ts), wander: .006 }); this.whine('spool2', f * 2.03, .45 * level * ts, { harm: 1.8, n: 4, q: 5, noise: .4, wander: .008 });
      if (B?.type === 'twin') this.whine('spool3', f * 1.047, level * .85, { harm: 1.5, n: 8, q: 4, formant: 1.2, noise: .8, am: pulse * 1.02, depth: .2, wander: .008 }); else if (this.W?.spool3) this.W.spool3.out.gain.setTargetAtTime(0, t, .05);
      set(this.whoosh.fl.frequency, 900 + 4300 * ts); set(this.whoosh.g.gain, .055 * ts ** 1.5 * (.3 + .7 * load)); } else { for (const k of ['spool', 'spool2', 'spool3']) this.W?.[k] && this.W[k].out.gain.setTargetAtTime(0, t, .05); set(this.whoosh.g.gain, 0); }
    // the wastegate opens when the target boost is reached: a short chuff
    this.wgT -= dt; if (turbo && on && psi > (B.psi || 14) * .94 && load > .75 && this.wgT <= 0) { this.wgT = 1.4; this.burst('bandpass', 3100, 1300, 1.1, .075, .06, 0, 1, this.eng); this.burst('highpass', 4800, 2600, .7, .035, .05, 0, 1, this.eng); }
    // ---- superchargers: driven straight off the crank, so the pitch is locked to rpm and never lags ----
    const cen = B?.type === 'centri', tvs = B?.type === 'tvs';
    if (cen || this.W?.centri) { const g = cen && on ? .012 + .075 * r * (.35 + .65 * load) : 0, f = s.rpm * 1.02; this.whine('centri', f, g, { harm: 1.9, n: 6, q: 5, formant: 1.05, noise: .55, wander: .0012 }); this.whine('centri2', f * 2.01, g * .3, { harm: 2.2, n: 3, q: 6, noise: .3, wander: .0012 }); }
    if (tvs || this.W?.tvs) { const g = tvs && on ? .022 + .19 * load * (.35 + .65 * r) : 0, f = s.rpm / 60 * 2.35 * 8; this.whine('tvs', f, g, { harm: 1.05, n: 12, q: 3, formant: 1.25, noise: .75, am: s.rpm / 60 * 2.35 * 4, depth: .38, wander: .0015 }); this.whine('tvs2', f * 2, tvs && on ? .07 * load * r : 0, { harm: 1.4, n: 6, q: 5, noise: .4, wander: .0015 }); }
    this.whine('gears', 60 + s.v * (s.straight ? 88 : 34), s.v > 1 ? clamp(s.v / 50, 0, 1) * (s.straight ? .035 : .005) * (.4 + .6 * load) : 0, { harm: 1.35, n: 8, q: 4, noise: .2, wander: .002 });          // straight-cut gears sing
    set(this.wind.g.gain, clamp((s.v - 9) / 55, 0, 1) ** 1.4 * .85); set(this.wind.fl.frequency, 260 + s.v * 24); set(this.road.g.gain, clamp(s.v / 45, 0, 1) * .55 * s.contact);
    const q = clamp(s.squeal, 0, 1), soft = { slick: .55, semi: .75, drift: 1.1, worn: 1.05 }[S.tire] || 1; this.wob = (this.wob || 0) * .9 + rand(-.1, .1); set(this.tire.g.gain, q ** 1.2 * .40 * soft); set(this.tire2.g.gain, q * q * .30 * soft); set(this.tire.fl.frequency, (690 + 330 * q) * (1 + this.wob * .12)); set(this.tire2.fl.frequency, (1220 + 420 * q) * (1 + this.wob * .12));
    this.whine('squeal', (760 + 280 * q) * (1 + this.wob * .16), clamp(q - .2, 0, 1) * .05 * soft, { harm: .85, n: 9, q: 5, formant: 1.25, noise: .8, am: 38 + 30 * q, depth: .3, wander: .03, bus: this.fx }); set(this.burn.g.gain, clamp(s.burn || 0, 0, 1) * .5); set(this.rim.g.gain, clamp(s.scrape, 0, 1) * .4);
  }
  burst(type, f0, f1, q, gain, dur, at = 0, rate = 1, bus) {
    if (!Number.isFinite(f0 + f1 + q + gain + dur + at + rate)) return; if (!this.c || this.c.state !== 'running' || this.busy > 46) return; const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.playbackRate.value = rate * rand(.8, 1.25); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0 * rand(.85, 1.2), t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * rand(.8, 1.2)), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .003); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(fl).connect(g).connect(bus || this.fx); this.busy++; s.onended = () => this.busy--; s.start(t, Math.random() * 1.5, dur + .05);
  }
  /** something struck: it rings in several inharmonic modes that fade at different rates. `plain` gives just one (glass tinkles). */
  ring(f, gain, dur, at = 0, bus, plain) {
    if (!Number.isFinite(f + gain + dur + at)) return; if (!this.c || this.c.state !== 'running' || this.busy > 46) return; const c = this.c, t = c.currentTime + at, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 7); lp.connect(bus || this.fx); this.busy++; let first = true;
    for (const [r, a, d] of plain ? [MODES[0]] : MODES) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * r * rand(.992, 1.008); g.gain.setValueAtTime(gain * a, t); g.gain.exponentialRampToValueAtTime(.0006, t + Math.max(.02, dur * d)); o.connect(g).connect(lp); if (first) { o.onended = () => this.busy--; first = false; } o.start(t); o.stop(t + dur * d + .02); }
  }
  /** the low thump of a heavy body hitting something */
  boom(k) { if (!this.c || this.c.state !== 'running') return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(34, t + .3); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55 * k, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(g).connect(this.fx); o.start(t); o.stop(t + .36); }
  crash(s, bricks) { const k = clamp(s / 22, .1, 1.3); this.burst('lowpass', 320, 60, .7, .8 * k, .18 + .2 * k); this.burst('bandpass', 900, 260, .8, .5 * k, .14 + .3 * k, rand(0, .02)); if (s > 5) this.boom(clamp(k, .3, 1)); for (let i = 0; i < 2 + k * 5; i++) this.burst('bandpass', rand(500, 2600), rand(200, 900), rand(2, 7), .24 * k, rand(.05, .2), rand(.01, .28)); if (s > 7) for (let i = 0; i < 3; i++) this.ring(rand(150, 900), .06 * k, rand(.3, 1), rand(0, .1)); this.clatter(bricks); }
  clatter(n) { for (let i = 0; i < Math.min(16, n); i++) this.burst('bandpass', rand(1500, 4200), rand(1200, 3000), rand(5, 13), rand(.05, .17), rand(.02, .05), rand(.05, 1.1)); }
  glass(big) { this.burst('highpass', 3800, 2500, .6, big ? .5 : .22, big ? .22 : .06); for (let i = 0; i < (big ? 14 : 3); i++) this.ring(rand(2600, 7800), rand(.01, .03), rand(.05, .22), rand(0, big ? .8 : .08), this.fx, 1); }
  thud(m, v) { const k = clamp(v / 6, .1, 1); if (m > 6) { this.burst('lowpass', 240, 80, 1, .35 * k, .14); this.burst('bandpass', rand(500, 1100), 400, 4, .2 * k, .09); } else this.burst('bandpass', rand(1500, 3800), 1500, 8, .09 * k, .035); }
  clunk(k) { this.burst('lowpass', 190, 70, 2, .55 * k, .11); this.ring(rand(95, 160), .09 * k, .16); }
  servo() { if (!this.c || this.c.state !== 'running') return; const c = this.c, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.setPeriodicWave(this.pw(1.2, 7)); o.frequency.setValueAtTime(190, t); o.frequency.linearRampToValueAtTime(250, t + .7); f.type = 'lowpass'; f.frequency.value = 1100; g.gain.setValueAtTime(.02, t); g.gain.linearRampToValueAtTime(0, t + .8); o.connect(f).connect(g).connect(this.fx); o.start(); o.stop(t + .8); }
}
