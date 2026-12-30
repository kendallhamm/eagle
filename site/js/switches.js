// SPDX-License-Identifier: GPL-2.0-or-later
// The crew's own conveniences: event timer, cabin and number lights, headset volume, fans and pump, master alarm.
// With nothing moved, everything looks and sounds as it did without this file.
// Positions, springs and rest angles: NASSP (lempanel.cpp) and the lettering on the panels. Guesses are marked.
import { CH5, CH6 } from './sim.js'; import { Pyro } from './pyro.js'; import { Fly, Valves } from './fly.js';
const D = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const SPRING = { GyroTestRightSwitch: 1, RCSXFeedSwitch: 1, EDDesFuelVent: 1, EDDesOxidVent: 1, ...Object.fromEntries(['DesPrpIsol', 'DesVent', 'LGDeploy', 'HePressRCS', 'HePressDesStart', 'HePressASC', 'StageRelay', 'Stage'].map(n => ['ED' + n, 4])), TimerContSwitch: 3, TimerSlewHours: 1, TimerSlewMinutes: 1, TimerSlewSeconds: 1, EventTimerCtlSwitch: 2, EventTimerStartSwitch: 1, EventTimerMinuteSwitch: 1, EventTimerSecondSwitch: 1, DESHeReg1Switch: 1, DESHeReg2Switch: 1, RCSMainSovASwitch: 1, RCSMainSovBSwitch: 1, ...Object.fromEntries(['1A', '2A', '3A', '4A', '1B', '2B', '3B', '4B'].map(q => [`RCSQuad${q}CmdEnableSwitch`, 1])) }; // 2: springs back from the top only, 3: from the bottom only, 4: a two-position switch that springs back down
const DIM = ['FloodRotary', 'LtgFloodOhdFwdKnob', 'LtgAnunNumKnob'], WHEEL = { CDRAudMasterVol: 'all', CDRAudSBandVol: 'Houston', CDRAudVHFAVol: 'Collins', CDRAudICSVol: 'crew' };
const DET = { GlycolRotary: [[46, 75, 107], 1], SuitFanRotary: [[45, 74, 106], 1], RendezvousRadarRotary: [[-28, 0, 28], 1] }; // resting on pump 1 is a guess; NASSP rests on pump 2
/** Knob turned `k` clicks from the middle (-4 to 4): the middle is the ordinary look of the game. */
const PAIR = { '4A': ['4D', '4R'], '3A': ['3U', '3R'], '4B': ['4U', '4F'], '3B': ['3D', '3A'], '1B': ['1D', '1L'], '1A': ['1U', '1F'], '2B': ['2U', '2L'], '2A': ['2D', '2A'] }, QUADS = Object.keys(PAIR); // in the order of the computer's own input bits, channel 32, bits 1 to 8
const jet = n => { const i = CH5.indexOf(n); return i < 0 ? [6, 1 << CH6.indexOf(n)] : [5, 1 << i]; };
const FLAGS = [["1A", 0.04056, 0.05136, 0.61816, 0.62667, -1.7148, -1.71589], ["2A", 0.04057, 0.05137, 0.54169, 0.5502, -1.70411, -1.7052], ["3A", 0.08285, 0.09365, 0.54172, 0.55023, -1.70411, -1.7052], ["4A", 0.08293, 0.09373, 0.61825, 0.62676, -1.71481, -1.7159], ["1B", 0.12888, 0.13968, 0.61832, 0.62683, -1.71482, -1.71591], ["2B", 0.12891, 0.13971, 0.54165, 0.55016, -1.7041, -1.70519], ["3B", 0.17119, 0.18199, 0.5417, 0.55022, -1.70411, -1.7052], ["4B", 0.17121, 0.18201, 0.61816, 0.62667, -1.7148, -1.71589], ["MA", 0.12594, 0.13674, 0.44827, 0.45678, -1.69105, -1.69214], ["MB", 0.16923, 0.18003, 0.44798, 0.45649, -1.691, -1.69209]]; // thruster flags on panel 2
const level = (k, lo, hi) => k < 0 ? 1 + (1 - lo) * k / 4 : 1 + (hi - 1) * k / 4;
const loud = p => p <= 6 ? (p / 6) ** 1.5 : 1 + (p - 6) * .2; // wheel 0 to 9; NASSP leaves them at 6

/** Radio and intercom switches: whose voices each one carries. Up is talk and listen, middle is off, down is listen only. */
export const EARS = { CDRAudSBandSwitch: ['Houston'], CDRAudVHFASwitch: ['Collins'], CDRAudICSSwitch: ['Aldrin', 'Armstrong'] };
export class Switches {
  /** `light` is the cabin flood colour, `sound()` the sound (made at the first tap, so it may not exist yet). */
  constructor(ins, light, sound) {
    Object.assign(this, { ins, light, sound, k: {}, sim: null, ev: null, numWas: 1 }); this.flood0 = light.clone(); const C = ins.ctl;
    for (const n of ['MasterAlarm1', 'MasterAlarm2']) { const m = ins.N[n]; if (m) { const o = C[n] = ins.part[n] = { name: n, parts: [n], meshes: [m], d: [0, -.0003, -.002] }; ins.setup(o); o.kind = 'button'; } }
    for (const [n, [det, at]] of Object.entries(DET)) { const o = C[n]; if (o?.meshes) { o.det = det; o.pos = at; o.goal = -det[at] * D; ins.moving.push(o); } }
    for (const n in WHEEL) { const o = C[n]; if (o?.meshes) { o.kind = 'wheel'; o.pos = 6; this.roll(o); } }
    for (const o of Object.values(C)) if (/^TW_/.test(o.parts[0]) && o.meshes && !o.kind.startsWith('w') && o.reg?.[0] === '6') { o.pos = 6; this.roll(o); } // the other wheels only show their number
    for (const n of DIM) if (C[n]) C[n].turn = 0;
    for (const [n, p] of [['SuitFan1Breaker', 'CB_P11R4_05'], ['LdgRadarBreaker', 'CB_P11R4_17'], ['CabinRepressBreaker', 'CB_P16R3_14']]) { const m = ins.N[p]; if (m) { const o = C[n] = ins.part[p] = { name: n, parts: [p], meshes: [m] }; ins.setup(o); o.pos = 0; } } // fourth row: fifth, after the four quad heaters, and second under PGNS (handbook Vol. II, figure 3-2)
    for (const n in EARS) ins.set(n, 2); ins.deaf = who => Object.keys(EARS).some(n => EARS[n].includes(who) && C[n]?.pos === 1); ins.he1 = true; ins.he2 = false;
    ins.set('FloodSwitch', 2); this.faces = Object.entries(ins.f).filter(([k]) => k !== 'alt' && k !== 'rate').map(([, f]) => [f.m.material.color, f.m.material.color.r]);
    this.more = [new Pyro(this), new Fly(this), new Valves(this)];
    const flip = ins.flip.bind(ins); ins.flip = (n, dir) => { for (const m of this.more) n = m.guard?.(n) ?? n;
      const o = C[n]; if (!o?.meshes) return; if (SPRING[n] === 1 || SPRING[n] === 2 && o.pos === 2) o.pos = 1;
      if (o.loop && dir > 0 && o.pos === o.det.length - 1) dir = -o.pos; if (SPRING[n] === 4 && dir < 0) return o.pos; if (SPRING[n] === 4) o.pos = 0;
      if (o.kind === 'wheel') { o.pos = clamp(o.pos + dir, 0, 9); this.roll(o); } else if (DIM.includes(n) && Math.abs(o.turn + dir) > 4) return o.pos;
      const p = flip(n, dir); if (SPRING[n] === 4) { clearTimeout(o.back); o.back = setTimeout(() => { o.pos = 0; ins.place(o); }, 320); } else if (SPRING[n] && (p === 2 && SPRING[n] !== 3 || p === 0 && SPRING[n] !== 2)) { clearTimeout(o.back); o.back = setTimeout(() => { o.pos = 1; ins.place(o); }, 260); }
      return p;
    };
    ins.onSwitch = (n, pos) => this.moved(n, pos); ins.timer = t => this.time(t); ins.clock = t => this.clock(t); ins.pushed = new Set(); ins.wants = () => false;
  }
  /** Puts the crew's thruster switches, and a stuck jet, between the computer and the thrusters. With nothing touched it changes nothing. */
  plumb(sim) {
    const a = sim.agc, I = this.ins, off = I.quadOff = new Set(); I.slammed = new Set(); I.sov = new Set(); I.he1 = true; I.he2 = false; I.stuckJet = I.jetRed = ''; I.dryA = false; I.jetLean = 0; I.jetsChanged = () => {}; I.pushed = new Set(); I.startOn = false; this.push = 0; this.mt = null; I.set('TimerContSwitch', 2); I.wants = () => false; if (!a) return;
    const raw = I.jetRaw = { 5: a.ch[5] || 0, 6: a.ch[6] || 0 }, write = a.plain ||= a.write.bind(a); // the computer is shared by every flight: always start from its own write, and replace the last flight's listener
    const shut = q => off.has(q) || I.slammed.has(q) || !I.xfeed && (I.dryA && q[1] === 'A' || I.sov.has(q[1])) || I.sov.size === 2; const fed = q => I.sov.size < 2 && (I.xfeed || !(I.dryA && q[1] === 'A') && !I.sov.has(q[1]));
    /** What stops the thrusters from pushing toward `to` (Eagle's own up, right, forward; null: any way at all). '' if nothing does, else the control to move: 'main', 'main B', 'pairs', 'pairs 2A 3B' or 'cross'. */
    I.noJets = to => {
      let L = QUADS.every(shut) ? QUADS : null; if (!L) for (const [i, x] of (to || []).entries()) { if (!x) continue; const d = ['DU', 'LR', 'AF'][i][x > 0 ? 0 : 1], P = QUADS.filter(q => PAIR[q].some(n => n[1] === d)); if (P.every(shut)) { L = P; break; } }
      if (!L) return ''; if (I.sov.size === 2) return 'main'; const cut = L.filter(q => fed(q) && (off.has(q) || I.slammed.has(q))).sort(); if (cut.length) return cut.length === 8 ? 'pairs' : 'pairs ' + cut.join(' ');
      return I.sov.has('B') && L.some(q => q[1] === 'B') ? 'main B' : I.sov.has('A') && !I.dryA ? 'main A' : 'cross';
    };
    const put = w => { let v = raw[w]; if (this.push) for (const n of ['1D', '2D', '3D', '4D']) { const [c, b] = jet(n); if (c === w) v |= b; } if (I.byHand?.length) for (const n of I.byHand) { const [c, b] = jet(n); if (c === w) v |= b; } if (I.stuckJet && jet(I.stuckJet)[0] === w) v |= jet(I.stuckJet)[1]; for (const q of QUADS) if (shut(q)) for (const n of PAIR[q]) { const [c, b] = jet(n); if (c === w) v &= ~b; } a.ch[w] = v; };
    // with the gimbal switch off, the computer's commands to tilt the engine go nowhere (handbook Vol. I, 2.3)
    let c12 = a.ch[0o12] || 0; const tilt = () => { a.ch[0o12] = (I.ctl.EngGimbalEnableSwitch?.pos === 0 ? c12 & ~0xf00 : c12) & (I.ctl.LandingAntSwitch?.pos === 2 ? ~0 : ~0x1000); }; I.gimbalMoved = tilt;
    // engine START: an engine-on command beside the computer's own. Only a stop button ends it (handbook Vol. I, 3-81)
    let c11 = a.ch[0o11] || 0; const fire = this.fire = () => { a.ch[0o11] = I.startOn ? c11 & ~0x2000 | 0x1000 : c11; }; I.wants = () => !!(c11 & 0x1000) && !(c11 & 0x2000);
    if (!a.plumbed) { a.plumbed = true; a.listeners.push((c, v) => { a.pipes(c, v); a.needles?.(c, v); }); }
    a.pipes = (c, v) => { if (c === 5 || c === 6) { raw[c] = v; put(c); } else if (c === 0o12) { c12 = v; tilt(); } else if (c === 0o11) { c11 = v; if (I.startOn) fire(); } };
    a.write = (c, v) => { if (c === 0o32) for (const q of off) v &= ~(1 << QUADS.indexOf(q)); return write(c, v); };
    I.jetsChanged = () => { put(5); put(6); sim.inCh[0o32] = null; }; sim.inCh[0o32] = null; // say it again: until now it went through the last flight's switches
  }
  /** Engine stop: stays in and lit until it is pushed again. */
  halt(n) {
    const I = this.ins, s = this.sim; if (!I.pushed.has(n) && !(s.sw.stop && !I.pushed.size && s.landed)) { I.pushed.add(n); s.sw.stop = true; this.start(false); return; }
    if (s.landed && !s.armAscent && I.wants()) { this.say?.('Leave it in for now. The computer still has the engine turned on.'); return; }
    I.pushed.delete(n); if (!I.pushed.size && !(I.tankPress > 0 && I.tankPress <= 100)) s.sw.stop = false;
  }
  start(on) { if (this.ins.startOn === on) return; this.ins.startOn = on; this.fire?.(); }
  /** Mission timer: the 1969 time until somebody touches it. */
  clock(t) { const m = this.mt; return m ? m.run ? m.v + t - m.t : m.v : null; }
  keep() { const t = this.sim.t, v = this.clock(t) ?? Math.max(0, this.ins.met(t)); return this.mt = { v, t, run: this.mt ? this.mt.run : true }; }
  set(col, tens) { const m = this.keep(), s = Math.floor(m.v), f = m.v - s, d = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60], x = d[col], lim = col ? 6 : 10, u = x % 10, T = Math.floor(x / 10) % 10; d[col] = (col ? 0 : Math.floor(x / 100) * 100) + (tens ? (T + 1) % lim * 10 + u : T * 10 + (u + 1) % 10); m.v = d[0] * 3600 + d[1] * 60 + d[2] + f; }
  roll(o) { o.goal = -o.pos * 36 * D; this.ins.moving.push(o); }
  // ---- event timer. Until it is touched it counts down to ignition and up again after it.
  time(t) { const e = this.ev, g = this.ins.tig; return Math.abs(e ? e.run ? e.v + e.dir * (t - e.t) : e.v : g ? t - g : 0); }
  /** Takes the timer over where it stands. Counting down, it passes zero and counts up. */
  hold() { const t = this.sim.t, e = this.ev, v = this.time(t); let dir = e ? e.dir : t < this.ins.tig ? -1 : 1; if (e && e.run && dir < 0 && e.v - (t - e.t) < 0) dir = 1; return this.ev = { v, t, dir, run: e ? e.run : true }; }
  slew(mins, tens) { const e = this.hold(), s = Math.floor(e.v), f = e.v - s, a = mins ? Math.floor(s / 60) % 60 : s % 60, b = tens ? (a + 10) % 60 : a - a % 10 + (a + 1) % 10; e.v = (mins ? b * 60 + s % 60 : Math.floor(s / 60) % 60 * 60 + b) + f; }

  moved(n, pos) {
    const s = this.sim; if (!s) return; for (const m of this.more) if (m.moved?.(n, pos, s)) return;
    if (/ManualEngineStop$/.test(n)) return this.halt(n);
    if (n === 'ManualEngineStart') { if (s.landed) this.say?.('Not on the ground. The computer lights the engine for lift-off.'); else if (s.sw.stop) this.say?.('The stop button is in, so start does nothing.'); else this.start(true); return; }
    if (n === 'PlusXTranslationButton') { this.push = s.t + 2; this.ins.jetsChanged(); return; }
    if (n === 'TimerContSwitch') { const m = this.keep(); m.run = pos === 2; if (!pos) m.v = 0; return; }
    if (/^TimerSlew/.test(n)) { if (pos !== 1) this.set({ H: 0, M: 1, S: 2 }[n[9]], pos === 2); return; }
    if (n === 'EventTimerCtlSwitch') { const e = this.hold(); if (pos === 2) Object.assign(e, { v: 0, run: false, dir: 1 }); else e.dir = pos ? 1 : -1; }
    else if (n === 'EventTimerStartSwitch') this.hold().run = pos === 2;
    else if (n === 'EventTimerMinuteSwitch') this.slew(true, pos === 2); else if (n === 'EventTimerSecondSwitch') this.slew(false, pos === 2);
    else if (/^RCSQuad/.test(n)) { const q = n.slice(7, 9), I = this.ins; if (pos === 1) return; if (pos) { I.quadOff.delete(q); I.slammed.delete(q); } else I.quadOff.add(q); I.jetsChanged(); }
    else if (/^RCSMainSov/.test(n)) { if (pos === 1) return; const I = this.ins; I.sov[pos ? 'delete' : 'add'](n[10]); I.jetsChanged(); }
    else if (/^DESHeReg/.test(n)) { if (pos !== 1) this.ins['he' + n[8]] = pos === 2; }
    else if (n === 'EngGimbalEnableSwitch') this.ins.gimbalMoved?.();
    else if (n === 'MANThrotSwitch') { if (!s.sw.autoThrottle) { if (pos) s.manThr = this.lever || Math.max(0, s.thr - .1); else { this.lever = s.manThr; s.manThr = 0; } } else this.lever = 0; } // Aldrin's lever rests at its bottom stop
    else if (/^MasterAlarm/.test(n)) { this.ins.master = false; this.sound()?.hush(); }
  }
  /** What a control is doing now, for the note. */
  now(n) {
    const o = this.ins.ctl[n], C = this.ins.ctl; for (const m of this.more) { const t = m.now?.(n, o); if (t) return t; }
    if (/ManualEngineStop$/.test(n)) return this.ins.pushed.has(n) ? 'In: the engine can\'t run. Push it again to let it out' : this.sim?.sw.stop ? 'The engine is held off' : 'Out';
    if (n === 'ManualEngineStart') return this.ins.startOn ? 'In: the engine stays on until you push a stop button' : 'Out: the computer has the engine';
    if (n === 'PlusXTranslationButton') return this.push ? 'Firing' : 'Not firing'; if (n === 'TimerContSwitch') return this.mt && !this.mt.run ? 'Stopped' : 'Running';
    if (/^TimerSlew/.test(n)) { const t = Math.floor(this.clock(this.sim.t) ?? Math.max(0, this.ins.met(this.sim.t))); return `Now ${[t / 3600, t / 60 % 60, t % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':')}`; }
    if (n === 'EventTimerStartSwitch') return this.ev && !this.ev.run ? 'Stopped' : 'Running';
    if (n === 'EventTimerCtlSwitch') return o.pos === 2 ? 'Reset to zero and stopped' : o.pos ? 'Counting up' : 'Counting down';
    if (/^RCSQuad/.test(n)) return this.ins.quadOff?.has(n.slice(7, 9)) || this.ins.slammed?.has(n.slice(7, 9)) ? 'Closed: these two thrusters are off' : 'Open';
    if (/^RCSMainSov/.test(n)) return this.ins.sov?.has(n[10]) ? 'Closed: eight thrusters have no fuel' : 'Open';
    if (/^DESHeReg/.test(n)) return this.ins['he' + n[8]] ? 'Open' : 'Closed';
    if (/^EventTimer/.test(n)) { const t = Math.floor(this.time(this.sim.t)); return `Now ${Math.floor(t / 60) % 60}:${String(t % 60).padStart(2, '0')}`; }
    if (DIM.includes(n)) return (o.turn === -4 ? 'Dimmest' : o.turn === 4 ? 'Brightest' : o.turn ? `${Math.abs(o.turn)} click${Math.abs(o.turn) > 1 ? 's' : ''} ${o.turn > 0 ? 'brighter' : 'dimmer'} than normal` : 'Normal') + (n !== 'LtgAnunNumKnob' && C.FloodSwitch?.pos === 1 ? ', but the flood switch is off' : n === 'LtgAnunNumKnob' && C.LtgORideNumSwitch?.pos && C.LtgORideAnunSwitch?.pos ? ', but both overrides are on' : '');
    if (WHEEL[n]) return `Set to ${o.pos} of 9`;
  }
  /** Every frame, after the instruments. */
  update(sim) {
    const I = this.ins, C = I.ctl, at = n => C[n]?.pos;
    if (this.sim !== sim) { this.sim = sim; this.ev = null; this.stagedWas = false; this.plumb(sim); for (const m of this.more) m.fresh?.(sim); I.set('EventTimerCtlSwitch', I.tig && sim.t < I.tig ? 0 : 1); } // a new flight starts with the timer following ignition
    for (const m of this.more) m.update?.(sim);
    // engine buttons: red while they are in. The crew's own stop at touchdown is the commander's.
    if (this.push && sim.t >= this.push) { this.push = 0; I.jetsChanged(); }
    if (!sim.sw.stop) I.pushed.clear(); else { if (sim.landed && !I.pushed.size) I.pushed.add('CDRManualEngineStop'); this.start(false); } if (sim.staged && !this.stagedWas) { this.start(false); I.set('EngineArmSwitch', sim.sw.arm ? 2 : 1); } /* the crew moves ENG ARM to ASC when the stages part */ this.stagedWas = sim.staged;
    for (const [n, m, on] of [['CDRManualEngineStop', 'StopButtonCDR', I.pushed.has('CDRManualEngineStop')], ['LMPManualEngineStop', 'StopButtonLMP', I.pushed.has('LMPManualEngineStop')], ['ManualEngineStart', 'StartButton', I.startOn]]) { const lit = on || !!I.lampTest, o = C[n]; if (lit || I.lamps[m]) I.lamp(m, lit, 0xff3018, 1.6); if (o && !!o.held !== on) { o.held = on; I.moving.push(o); } }
    // flood lights: left knob for the commander's half, right knob for the other. The game lights the cabin as one, so they are averaged.
    const f = at('FloodSwitch') === 1 ? 0 : .5 * (level(C.FloodRotary?.turn || 0, .05, 1.5) + level(C.LtgFloodOhdFwdKnob?.turn || 0, .05, 1.5));
    if (f !== this.f) { this.f = f; this.light.copy(this.flood0).multiplyScalar(f); }
    // numbers and warning lights. Neither ever goes quite dark, and the override switch gives full brightness whatever the knob says.
    const k = C.LtgAnunNumKnob?.turn || 0, num = at('LtgORideNumSwitch') ? 1.4 : level(k, .1, 1.4), an = at('LtgORideAnunSwitch') ? 1.4 : level(k, .35, 1.4);
    if (num !== this.num) { this.num = num; for (const [c, g] of this.faces) c.setScalar(g * num); }
    for (const n in I.lamps) { const L = I.lamps[n]; if (L.on && /^(DSKY|Panel|L1[34])/.test(n)) { const v = L.level * (/^Panel1_Tape/.test(n) ? num : an); if (L.mat.emissiveIntensity !== v) L.mat.emissiveIntensity = v; } }
    // the lights beside the two knobs come on when nothing is running
    if (sim.radar && !Object.hasOwn(sim, 'radar')) { const see = sim.radar.bind(sim); Object.defineProperty(sim, 'radar', { configurable: true, value: () => { see(); if (I.lrFailed || at('LdgRadarBreaker')) sim.lr = { ...sim.lr, range: false, vel: false, low: false }; else if (I.radarTest) Fly.test(sim); } }); } // a landing radar with no power, or broken, hears nothing
    const fan = at('SuitFanRotary') !== 0 && !((I.fan1Failed || at('SuitFan1Breaker')) && at('SuitFanRotary') === 1) && !(I.fan2Failed && at('SuitFanRotary') === 2), pump = at('GlycolRotary') !== 0; I.airOff = !fan || !!I.cutOff; if (!fan || I.lamps.L14_CompLight_Suit_Fan) I.lamp('L14_CompLight_Suit_Fan', !fan || !!I.lampTest, 0xffa21a); if (!pump || I.lamps.L13_CompLight_Glycol) I.lamp('L13_CompLight_Glycol', !pump || !!I.lampTest, 0xffa21a);
    // no working fan: the ECS caution light too, and with it the master alarm (handbook Vol. I, 2.9-52 and 3-19)
    if (!fan || I.lamps.Panel_02_CW_Lights_ECS) I.lamp('Panel_02_CW_Lights_ECS', !fan || !!I.lampTest, 0xffa21a); if (!fan && this.fanWas !== false) { this.fanRang = !I.master; I.master = true; } if (fan && this.fanWas === false && this.fanRang && !(I.heatHot || this.cabWas || this.tcaWas || this.regWas)) I.master = false; if (!I.master) this.fanRang = false; this.fanWas = fan;
    // cabin pressure: the red light follows the emergency oxygen valve (handbook Vol. I, 2.6-52)
    const cab = !!I.cabOpen; if (cab || I.lamps.Panel_01_CW_Lights_CABIN) I.lamp('Panel_01_CW_Lights_CABIN', cab || !!I.lampTest, 0xff3018); if (cab && !this.cabWas) I.master = true; this.cabWas = cab;
    // a thruster firing against the others: the red light, until its pair is shut off (handbook Vol. I, 2.4-16)
    const tca = !!I.jetRed && !I.quadOff.has(I.jetRed); if (tca || I.lamps.Panel_01_CW_Lights_RCS_TCA) I.lamp('Panel_01_CW_Lights_RCS_TCA', tca || !!I.lampTest, 0xff3018); if (tca && !this.tcaWas) I.master = true; this.tcaWas = tca;
    // the flags: gray open, striped closed, red failed (handbook Vol. I, 3-43)
    for (const [q, x0, x1, y0, y1, z0, z1] of FLAGS) { const f = (this.flags ||= {})[q] ||= I.plate([[x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0]], 48, .0036, .55), k = I.quadOff.has(q) || I.slammed.has(q) || q[0] === 'M' && I.sov.has(q[1]) ? 'shut' : I.jetRed === q ? 'red' : 'open';
      f.draw(k, (g, w, h) => { g.fillStyle = k === 'red' ? '#e02412' : '#a7a9a6'; g.fillRect(0, 0, w, h); if (k === 'shut') { g.strokeStyle = '#141414'; g.lineWidth = h * .17; for (let i = -h; i < w + h; i += h * .42) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } } }); }
    // descent helium: the red light, and with it the master alarm (LM-11 Vol. II, 5.2-24)
    const reg = !sim.staged && !(I.venting && sim.landed) && I.tankPress > 0 && I.tankPress < 220; if (reg || I.lamps.Panel_01_CW_Lights_DES_REG) I.lamp('Panel_01_CW_Lights_DES_REG', reg || !!I.lampTest, 0xff3018); if (reg && !this.regWas) I.master = true; this.regWas = reg;
    const s = this.sound(); if (!s) return; if (I.master && s.c.currentTime > (this.toneT || 0)) { this.toneT = s.c.currentTime + 1.9; s.tone3k(); } if (s !== this.s) { this.s = s; this.a = { fan: true, pump: true }; }
    if (fan !== this.a.fan) { this.a.fan = fan; s.to(s.fans.gain, fan ? 1 : 0, .9); } if (pump !== this.a.pump) { this.a.pump = pump; s.to(s.pump.gain, pump ? 1 : 0, .5); }
    const v = loud(at('CDRAudMasterVol') ?? 6); s.vol = { Houston: v * loud(at('CDRAudSBandVol') ?? 6), Collins: v * loud(at('CDRAudVHFAVol') ?? 6), crew: v * loud(at('CDRAudICSVol') ?? 6) };
  }
}
