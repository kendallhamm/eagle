// SPDX-License-Identifier: GPL-2.0-or-later
// Cabin sound, all synthesised except the voices (voices.js). Everything outside is heard through the structure, because there is no air out there.
// Signal path: sources -> cabin (helmet dulling) -> out (volume, M key) -> fade -> limiter -> soft ceiling -> speakers.
import { shots, mumble } from './sound_synth.js';
import { Voices } from './voices.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), R = (a, b) => a + Math.random() * (b - a), LEFT = { 1: -1, 2: -1, 3: 1, 4: 1 }, QUADS5 = [4, 4, 3, 3, 2, 2, 1, 1], QUADS6 = [3, 4, 1, 2, 2, 3, 4, 1];
export class Sound {
  /** Give it an OfflineAudioContext to measure it; in the game call it with nothing, inside a tap or click. */
  constructor(ctx) {
    this.offline = !!ctx; const c = this.c = ctx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' }), sr = c.sampleRate, n = this.noise = c.createBuffer(1, Math.floor(sr * 7.3), sr), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.voices = 0; this.chatter = 0; this.outside = false; this.targets = new Map(); this.radioEnd = 0; this.shots = {}; this.speech = new Voices(this);
    for (const [k, v] of Object.entries(shots(sr))) this.shots[k] = v.map(x => { const b = c.createBuffer(1, x.length, sr); b.copyToChannel(x, 0); return b; });
    // --- output
    const gain = (g, to) => { const v = c.createGain(); v.gain.value = g; if (to) v.connect(to); return v; }, filt = (type, f, q, to, g = 0) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, sr * .45); b.Q.value = q; b.gain.value = g; if (to) b.connect(to); return b; };
    const shape = (f, to) => { const w = c.createWaveShaper(), a = new Float32Array(2049); for (let i = 0; i < 2049; i++) a[i] = f(i / 1024 - 1); w.curve = a; w.connect(to); return w; };
    const roof = shape(x => { const a = Math.abs(2 * x); return Math.sign(x) * (a < .7 ? a : .7 + .22 * Math.tanh((a - .7) / .22)); }, c.destination), half = gain(.5, roof); // never above 0.92
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .16; lim.connect(half);
    this.fade = gain(0, lim); this.out = gain(.8, this.fade); this.cabin = gain(1, filt('highshelf', 3200, .7, this.out, -6)); this.suit = gain(0, this.out);
    const room = c.createConvolver(); room.buffer = this.shots.room[0]; room.connect(gain(.45, this.cabin)); this.room = room;
    const src = (rate = 1) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 7); return s; }, A = src(), B = src(.83), osc = (f, g, to, type = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(g, to)); o.start(); return o; };
    const hush = (s, type, f, q, g, to) => { const b = filt(type, f, q, gain(g, to)); s.connect(b); return b; };
    // --- cabin air: suit fans (two broad bands and blade whine) and the glycol pump, which the 1969 crews complained about
    const air = this.air = gain(1.3, this.cabin), fans = this.fans = gain(1, air); this.pump = gain(1, air); hush(A, 'bandpass', 430, .5, .020, fans); hush(B, 'bandpass', 1250, .6, .010, fans); hush(B, 'lowpass', 170, .5, .05, fans);
    const sway = c.createOscillator(), depth = gain(5); sway.frequency.value = .13; sway.connect(depth); sway.start(); for (const [f, g] of [[587, .0022], [1174, .0009]]) depth.connect(osc(f, g, fans).frequency);
    const pump = gain(.8, this.pump), beat = gain(.25, pump.gain); osc(23.5, 1, beat); osc(235, .0045, pump, 'triangle'); osc(470, .0026, pump); osc(940, .0012, pump); depth.connect(osc(1645, .0011, pump).frequency); osc(400, .0010, air, 'triangle');
    // --- engine: rumble, the same rumble bent into the phone's range, and a rougher roar, all through a few structural resonances
    const hull = filt('peaking', 142, 2.5, filt('peaking', 268, 3, filt('peaking', 455, 3, this.cabin, 5), 6), 5), flutter = gain(1), bent = filt('highpass', 170, .7, filt('lowpass', 900, .6, this.harm = gain(0, hull)));
    this.low = gain(0, hull); hush(A, 'lowpass', 70, .8, 1, this.low); const bend = shape(x => Math.tanh(3 * x) + .8 * Math.tanh(3 * x) ** 2, bent); hush(B, 'lowpass', 95, .8, 7, bend);
    hush(A, 'lowpass', 11, .7, 14, flutter.gain); this.tone = filt('bandpass', 380, .55, flutter); B.connect(this.tone); this.roar = gain(0, hull); flutter.connect(this.roar);
    // --- a thruster held on, dust, suit fan outdoors, radio hiss
    this.jet = gain(0, this.cabin); hush(A, 'bandpass', 310, .9, 1, this.jet); hush(B, 'bandpass', 820, .8, .35, this.jet);
    this.dust = gain(0, this.cabin); hush(B, 'bandpass', 3400, .7, 1, this.dust);
    hush(A, 'bandpass', 760, .5, .020, this.suit); hush(B, 'highpass', 2400, .5, .0035, this.suit); osc(312, .0022, this.suit, 'triangle');
    this.comm = gain(1, this.out); this.bell = gain(1, this.out); this.radio = shape(x => Math.tanh(1.6 * x) / 1.6, this.comm); const band = filt('highpass', 420, .8, filt('lowpass', 2700, .9, this.radio)), rough = gain(1, band); this.voice = band; this.hiss = gain(0, rough); hush(A, 'bandpass', 1500, .4, 1, this.hiss); hush(B, 'lowpass', 6, .7, 9, rough.gain);
    // --- keep going on a phone
    const res = c.resume.bind(c); c.resume = () => Promise.resolve().then(res).catch(() => {}); // a refused resume must not become an error
    if (this.offline) this.fade.gain.value = 1; else {
      this.rise(); this.was = c.state; c.addEventListener?.('statechange', () => { if (c.state === 'running' && this.was !== 'running') this.rise(); this.was = c.state; });
      const wake = () => { if (!this.held && !document.hidden && c.state !== 'running' && c.state !== 'closed') c.resume(); };
      for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true }); // only these count as a tap for iOS
      document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend?.().catch(() => {}); else wake(); }); addEventListener('pageshow', wake); addEventListener('focus', wake); this.wake = wake;
    }
  }
  get live() { return this.offline || this.c.state === 'running'; }
  rise() { const g = this.fade.gain, t = this.c.currentTime; g.cancelScheduledValues(0); g.setValueAtTime(0, t); g.linearRampToValueAtTime(1, t + .35); }
  /** Moves a level smoothly, and only when it has really changed, so long flights do not collect thousands of events. */
  to(p, v, tc = .08) { const o = this.targets.get(p), t = this.c.currentTime; if (o && (Math.abs(v - o[0]) < .015 * Math.max(Math.abs(v), Math.abs(o[0])) || v && t - o[1] < .06)) return; this.targets.set(p, [v, t]); p.setTargetAtTime(v, t, tc); }
  /** Plays one short recording. Sounds asked for while the page is asleep are dropped, not saved up. */
  hit(kind, g, { at = 0, rate = 1, pan = 0, room = .5, to = this.cabin } = {}) {
    if (!this.live || this.voices > 30) return; const c = this.c, L = this.shots[kind], s = c.createBufferSource(), v = c.createGain(); s.buffer = L[Math.random() * L.length | 0]; s.playbackRate.value = rate * R(.96, 1.04); v.gain.value = g; s.connect(v); let e = v;
    if (pan && c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = pan; v.connect(e); } e.connect(to); let r = null; if (room && to === this.cabin) { r = c.createGain(); r.gain.value = room; e.connect(r); r.connect(this.room); }
    this.voices++; s.onended = () => { this.voices--; s.disconnect(); v.disconnect(); if (e !== v) e.disconnect(); r?.disconnect(); }; s.start(c.currentTime + at);
  }
  burst(f, len, g, type = 'lowpass') {
    if (!this.live || this.voices > 30) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .002); v.gain.exponentialRampToValueAtTime(.0005, t + len); v.gain.linearRampToValueAtTime(0, t + len + .02);
    s.connect(b).connect(v).connect(this.cabin); this.voices++; s.onended = () => { this.voices--; s.disconnect(); b.disconnect(); v.disconnect(); }; s.start(t, Math.random() * 6, len + .05); if (type === 'lowpass' && f < 200) this.hit('thud', g * .35, { rate: clamp(f / 75, .8, 1.6) }); // the thud is what a phone can play
  }
  beep(f, len, g = .05, at = 0, to = this.out) {
    if (!this.live) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), v = c.createGain(); o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .006); v.gain.setValueAtTime(g, t + len - .01); v.gain.linearRampToValueAtTime(0, t + len); o.connect(v).connect(to); this.voices++; o.onended = () => { this.voices--; o.disconnect(); v.disconnect(); }; o.start(t); o.stop(t + len + .02);
  }
  click() { this.hit('click', .2, { room: .25 }); }
  step() { this.hit('step', .22, { to: this.outside ? this.suit : this.cabin }); }
  /** Quindar tones: 2,525 Hz opened Houston's microphone and 2,475 Hz closed it. The channel hisses while it is open. */
  houston(len) { if (!this.live) return; const t = this.c.currentTime, open = t > this.radioEnd; if (open) this.beep(2525, .25, .03, 0, this.comm); this.beep(2475, .25, .03, len, this.comm); this.channel(len + .3, .035, open ? .2 : 0); }
  /** Any speaker: Houston has tones, Collins in Columbia comes by VHF without them, and the two in the cabin are on the intercom. */
  say(who, letters, text) { if (text && this.speech.say(who, text)) return; const len = .6 + letters * .05; this.comm.gain.setTargetAtTime(this.vol?.[who] ?? this.vol?.crew ?? 1, this.c.currentTime, .01); // the volume wheels
    if (who === 'Houston') this.houston(len); else if (who === 'Collins') this.channel(len, .045); else if (who === 'Armstrong' || who === 'Aldrin') this.channel(len, .007); }
  channel(len, g, lead = 0) {
    if (!this.live) return; const c = this.c, t = c.currentTime, p = this.hiss.gain; this.radioEnd = t + len; p.cancelScheduledValues(t); p.setTargetAtTime(g, t, .012); p.setTargetAtTime(g * 1.5, t + len, .008); p.setTargetAtTime(0, t + len + .07, .010); // the squelch tail
    if (g > .02) for (let x = R(.2, .9); x < len - .1; x += R(.15, 1.3)) this.hit('grit', g * R(.4, 1.4), { at: x, rate: .7, to: this.voice });
    if (this.chatter && g > .02 && len > 1) { this.words ||= (() => { const m = mumble(c.sampleRate), b = c.createBuffer(1, m.length, c.sampleRate); b.copyToChannel(m, 0); return b; })(); const s = c.createBufferSource(), v = c.createGain(), a = t + lead + .1, z = t + len - .35; s.buffer = this.words; s.loop = true; v.gain.setValueAtTime(0, a); v.gain.linearRampToValueAtTime(this.chatter * .12, a + .05); v.gain.setValueAtTime(this.chatter * .12, Math.max(z, a + .06)); v.gain.linearRampToValueAtTime(0, Math.max(z, a + .06) + .06); s.connect(v).connect(this.voice); s.onended = () => { this.voices--; s.disconnect(); v.disconnect(); }; this.voices++; s.start(a, Math.random() * 8); s.stop(Math.max(z, a + .06) + .1); }
  }
  /** Master alarm in the headsets, silenced after about two seconds as if the crew pushed the button. */
  alarm() { const t = this.c.currentTime; if (t < (this.quiet || 0)) return; this.quiet = t + 5; const b = this.bell.gain; b.cancelScheduledValues(0); b.setValueAtTime(1, t); this.beep(3000, 1.8, .035, 0, this.bell); this.beep(1000, 1.8, .012, 0, this.bell); }
  /** One stretch of the master alarm tone; switches.js asks for the next while the light is on. */
  tone3k() { const b = this.bell.gain; b.cancelScheduledValues(0); b.setValueAtTime(1, this.c.currentTime); this.beep(3000, 1.95, .035, 0, this.bell); }
  /** The emergency oxygen valve: "very loud", the handbook says. `on` 0 to 1. */
  rush(on) { const c = this.c, t = c.currentTime; if (!this.roar) { if (!on) return; const s = c.createBufferSource(), b = c.createBiquadFilter(); this.roar = c.createGain(); this.roar.gain.value = 0; s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = .5; s.connect(b); b.connect(this.roar); this.roar.connect(this.out); s.start(); } this.roar.gain.setTargetAtTime(on * .16, t, .15); }
  /** One breath inside the helmet: `len` seconds, in or out. */
  breath(into, len, g) { const c = this.c, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(into ? 700 : 900, t); b.frequency.linearRampToValueAtTime(into ? 1300 : 420, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + len * .4); v.gain.linearRampToValueAtTime(0, t + len); s.connect(b); b.connect(v); v.connect(this.out); s.start(t, Math.random() * 5, len + .05); }
  /** The master alarm button was pushed: the tone stops until the next alarm. */
  hush() { this.bell.gain.setTargetAtTime(0, this.c.currentTime, .01); }
  staging() { this.hit('pyro', .95, { room: .9 }); this.hit('land', .35, { at: .05, rate: 1.3 }); this.hit('latch', .3, { at: .16 }); this.hit('creak', .10, { at: .5 }); }
  /** Docking: 'soft' = the probe catches, 'miss' = a bump, 'hard' = the twelve latches close. */
  dock(k) {
    if (k === 'soft') { this.hit('bump', .5); this.hit('latch', .25, { at: .09, rate: .85 }); this.hit('creak', .06, { at: .5, rate: .8 }); } else if (k === 'miss') { this.hit('bump', .85); this.hit('creak', .14, { at: .12 }); }
    else { let at = 0; for (let i = 0; i < 12; i++) { this.hit('latch', R(.35, .7), { at, rate: R(.85, 1.15), pan: R(-.7, .7) }); at += i < 4 ? R(.012, .05) : R(.03, .11); } this.hit('bump', .6, { at: .02 }); this.hit('creak', .08, { at: at + .3 }); }
  }
  update(sim) {
    const c = this.c, t = c.currentTime, now = performance.now(); if (!this.live) { if (!document.hidden && now - (this.tried || 0) > 1500) { this.tried = now; this.wake?.(); } if (this.sim === sim) this.last = sim.jetTime; return; }
    if (!this.offline) { if (t !== this.seen) { this.seen = t; this.seenAt = now; } else if (now - this.seenAt > 1500) { this.seenAt = now + 3000; c.suspend().then(() => c.resume()).catch(() => {}); } } // iOS can say "running" with a stopped clock
    const low = sim.dsc < 8248.2 * .056 && !sim.staged;
    if (this.sim !== sim) { this.sim = sim; this.last = sim.jetTime; this.staged = sim.staged; this.down = sim.landed; this.touched = sim.contact; this.lowFuel = low; this.fire = 0; this.settle = 0; this.on = sim.engine; }
    const dt = clamp(t - (this.t0 ?? t), .001, .2), thr = sim.thr; this.t0 = t; const up = sim.staged ? 1 : 0;
    if (this.outside !== this.wasOut) { this.wasOut = this.outside; this.to(this.cabin.gain, this.outside ? 0 : 1, .15); this.to(this.suit.gain, this.outside ? 1 : 0, .15); }
    // engine: almost nothing at ten percent (Armstrong could neither hear nor feel it light), then growing with the throttle
    const e = thr > .003 ? up ? .8 : .10 + .9 * clamp((thr - .08) / .86, 0, 1) ** .85 : 0, tc = e ? .12 : .06; this.to(this.low.gain, e * .8, tc); this.to(this.harm.gain, e * .095, tc); this.to(this.roar.gain, e * e * .045 + e * .075, tc); this.to(this.tone.frequency, 300 + 260 * thr + 160 * up, .2);
    if (this.on && !sim.engine) this.hit('shut', .16, { rate: .7 }); this.on = sim.engine;
    // thrusters: a bang when a jet lights, a rough hum while it burns, a clack when a long one shuts. Harder in the light ascent stage.
    const dj = sim.jetTime - this.last; this.last = sim.jetTime;
    if (dj > .002) {
      const w5 = sim.agc?.ch[5] & 255, w6 = sim.agc?.ch[6] & 255; let side = 0, n = 0; for (let i = 0; i < 8; i++) { if (w5 >> i & 1) side += LEFT[QUADS5[i]], n++; if (w6 >> i & 1) side += LEFT[QUADS6[i]], n++; }
      const jets = n || 1, k = up ? 1.35 : 1; if (t - (this.fire || -1) > .05 && t - (this.lt || -1) > .075) { this.lt = this.lit = t; if (this.onKnock && this.out.gain.value > 0) { this.onKnock(); this.onKnock = null; } this.hit('bang', k * (.24 + .2 * Math.min(1, dj / .1)) * Math.min(1.4, .85 + .15 * jets), { pan: n ? side / n * .45 : R(-.4, .4), rate: up ? 1.12 : 1 }); }
      this.fire = t; this.to(this.jet.gain, .16 * k * Math.min(1, dj / dt / 2 + .1) * (t - this.lit > .06 ? 1 : .4), .02);
    } else if (this.jet.gain && this.targets.get(this.jet.gain)?.[0]) { this.to(this.jet.gain, 0, .018); if (this.fire - this.lit > .15) this.hit('shut', .13); }
    if (sim.contact && !this.touched) this.hit('latch', .10, { rate: .75 }); this.touched = sim.contact; // the probe under a footpad
    if (sim.landed && !this.down) { const v = clamp(Math.abs(sim.touch?.vv ?? 1) / 3, .2, 1); this.hit('land', .25 + .75 * v); if (v > .6) this.hit('pyro', v * .4); this.hit('creak', .10 + .14 * v, { at: .35, pan: -.4 }); this.hit('creak', .08 + .08 * v, { at: 1.25, rate: .8, pan: .4 }); this.settle = t; } this.down = sim.landed;
    if (sim.staged && !this.staged) this.staging(); this.staged = sim.staged;
    // after shutdown: hot metal ticking as it cools, and now and then a creak, dying away over some minutes
    if (sim.landed && !sim.engine && this.settle && Math.random() < dt * .45 * Math.exp((this.settle - t) / 70)) this.hit(Math.random() < .2 ? 'creak' : 'ping', R(.012, .045), { pan: R(-.8, .8) });
    // GUESS: grit thrown up by the exhaust ticking on the legs and hull in the last metres
    const d = sim.engine && !sim.landed && !up ? sim.dust || 0 : 0; this.to(this.dust.gain, d * d * .006, .3); if (d > .15 && Math.random() < dt * 13 * d * d) this.hit('grit', R(.02, .10) * (.5 + .5 * d), { pan: R(-.8, .8), room: .2 });
    if (low && !this.lowFuel) this.alarm(); this.lowFuel = low;
  }
}
