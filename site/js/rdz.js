// SPDX-License-Identifier: GPL-2.0-or-later
// The crew's side of the rendezvous: runs Luminary's own P32, P33, P34, P35 and P41 through the DSKY and works the thruster controller. All burn sizes come from the computer.
import { V, gimbals } from './sim.js';
const MU = 4.9027989e12; // the Moon's gravity, as in sim.js
const pad = (x, n = 5) => (x < 0 ? '-' : '+') + String(Math.abs(Math.round(x))).padStart(n, '0') + 'E', hms = t => pad(Math.floor(t / 3600)) + pad(Math.floor(t / 60) % 60) + pad(Math.round(t % 60) * 100);
const AIM = V.unit([-.27, -.36, 1]); // body direction (up, right, forward) through the middle of the commander's window
export class Rendezvous {
  constructor(sim, say, log = () => {}, abort = null) { Object.assign(this, { sim, say, log, abort, q: [], n: 0, dv: {}, trans: [0, 0, 0], mark: 0 }); this.run = this.plan(); this.wait = null; this.t0 = sim.t; }
  step() {
    const s = this.sim; if (++this.n % 60 === 0 && this.q.length) s.press(this.q.shift()); if (this.n % 20 === 0) this.push?.(); if (this.n % 100 || this.over) return;
    if (this.wait && !this.wait()) return; const r = this.run.next(); this.wait = r.value || null; if (r.done) this.over = true;
  }
  /** What "skip" would jump to now, or null. `mark` goes up each time one of these is reached. */
  next() { return this.over || this.manual ? null : this.docking === 'turn' ? 'Skip the turn' : this.docking === 'close' ? this.gap().g > 3.2 ? 'Skip to contact' : null : this.docking || this.met ? null : this.final ? 'Skip to Columbia' : 'Skip to next burn'; }
  /** Is somebody working the thruster controller now? Collins flies the last part of the docking himself. */
  get slides() { return !this.over && (!!this.push || !!this.manual) && (!this.docking || this.docking === 'turn' || this.docking === 'close' && !!this.manual); }
  // ---- things to wait for
  get flash() { return !!(this.sim.agc.d.lamps11 & 0x20); }
  get busy() { return !!(this.sim.agc.E[0o76] & 1); }
  vn(k) { const d = this.sim.agc.d; return this.flash && d.verb + d.noun === k; }
  secs(n) { const t = this.sim.t + n; return () => this.sim.t >= t; }
  *keys(k, after = 1.5) { this.q.push(...k); yield () => !this.q.length; yield this.secs(after); }
  *see(k, max = 240) { const t = this.sim.t + max; yield () => this.vn(k) || this.sim.t > t; if (!this.vn(k)) throw new Error(`no ${k}, got ${this.sim.agc.text()}`); yield this.secs(1); this.log(this.sim.agc.text()); }
  /** Houston sends up a corrected position for Eagle, written where the computer keeps its own (P27 did this for real). */
  uplink() {
    const s = this.sim, E = s.agc.E, b = 768 - 0o1400, put = (a, x) => { const k = Math.round(Math.abs(x) * 2 ** 28), h = k >> 14, l = k & 0x3fff; E[a] = x < 0 ? h ^ 0x7fff : h; E[a + 1] = x < 0 ? l ^ 0x7fff : l; }, vec = (a, v, k) => v.forEach((x, i) => put(b + a + i * 2, x / k)), r = V.tmv(s.M, s.r), v = V.tmv(s.M, s.v);
    vec(0o1626, r, 2 ** 27); vec(0o1634, v, 3200); vec(0o1644, [0, 0, 0], 1); vec(0o1652, [0, 0, 0], 1); vec(0o1660, r, 2 ** 27); vec(0o1666, v, 3200); put(b + 0o1674, 0); put(b + 0o1676, 0); const cs = Math.round(s.time * 100); E[b + 0o1642] = Math.floor(cs / 16384); E[b + 0o1643] = cs % 16384;
  }
  /** Waits until the computer is idle in P00, typing it again if the keys did not take. */
  *rest() { const s = this.sim, d = s.agc.d, end = s.t + 900; let again = s.t + 60; yield () => { if (s.t > again && d.prog !== '00' && !this.q.length) { again = s.t + 60; this.q.push(...'V37E00E'); } return !this.busy && d.prog === '00' || s.t > end; }; if (d.prog !== '00' || this.busy) throw new Error('the computer never came to rest, ' + s.agc.text()); }
  /** P00, let time pass until `t`, let the computer catch up, take Houston's vector. */
  *skipTo(t) { const s = this.sim, d = s.agc.d; for (let i = 0; i < 3 && this.flash && d.prog === '12'; i++) yield* this.keys('P', 3); yield* this.keys('V37E00E', 3); yield* this.rest(); if (t - s.t > 60) { const dt = t - s.t - 45; s.coast(dt); this.onSkip?.(dt); yield* this.keys('V37E00E', 3); yield* this.rest(); } this.uplink(); yield this.secs(1); }
  num(i) { return +this.sim.agc.d.r[i].replace(/\s/g, ''); }
  /** Plans a burn: answers each flashing display with PROCEED until the computer asks for the next program. */
  *finish(name) {
    const s = this.sim, d = s.agc.d, out = {}; this.last = out;
    for (let i = 0; i < 14; i++) { const end = s.t + 900; yield () => this.flash || s.t > end; if (!this.flash) throw new Error(name + ' stopped at ' + s.agc.text()); yield this.secs(1.2); this.log(name + ' ' + s.agc.text()); if (d.verb === '37') return out; if (d.verb === '05') throw new Error('alarm in ' + name + ' ' + s.agc.text()); if (d.noun === '81' || d.noun === '75' || d.noun === '58') out[d.noun] = [0, 1, 2].map(j => this.num(j)); if (d.noun === '37' || d.noun === '13') out.tig = this.num(0) * 3600 + this.num(1) * 60 + this.num(2) / 100; yield* this.keys('P', 2.5); }
    throw new Error(name + ' never finished');
  }
  /** P41: the computer turns Eagle and shows the speed still to be gained; the crew pushes it to zero on the thruster controller. */
  *burn(name, tig) {
    const s = this.sim, d = s.agc.d; yield* this.keys('V37E41E', 3); const t1 = s.t + 400;
    while (!(d.verb === '16' && d.noun === '85')) { if (s.t > t1) throw new Error('P41 stuck at ' + s.agc.text()); if (this.flash && d.verb + d.noun === '5018') { this.log(name + ' ' + s.agc.text()); yield* this.keys(this.turned === tig ? 'E' : 'P', 4); this.turned = tig; } yield this.secs(1); }
    this.log(name + ' ' + s.agc.text() + ' TIG ' + (s.t - tig).toFixed(0)); const all = [0, 1, 2].map(j => this.num(j) / 10), size = Math.hypot(...all);
    this.say('Aldrin', `${{ PHASE: 'Extra burn, to let Columbia come round', CSI: 'First burn', CDH: 'Second burn, to match height', TPI: 'Terminal phase. This one takes us to Columbia', MCC: 'Small correction' }[name]}: ${size.toFixed(1)} feet per second.`);
    if (tig - s.t > 75) { this.onHurry?.(tig - 20); } yield () => s.t >= tig - 10; this.onHurry?.(0); this.mark++; if (name === 'MCC') this.final = true; yield () => s.t >= tig; this.say('Armstrong', 'Burning.');
    for (let k = 0; k < 7; k++) {
      yield this.secs(4.5); const vg = [0, 1, 2].map(j => this.num(j) / 10 * .3048); this.log(name + ' to gain ' + s.agc.d.r.join(' ') + ' TIG ' + (s.t - tig).toFixed(0)); if (vg.every(x => !(Math.abs(x) > .07))) break;
      const j = [0, 1, 2].sort((a, b) => Math.abs(vg[b]) - Math.abs(vg[a]))[0], want = Math.abs(vg[j]), dir = Math.sign(vg[j]); let got = 0; s.ttca = [0, 1, 2].map(i => i === j ? dir : 0); // set in one go: it reads as null while the sideways-control switch is off
      this.push = () => { got += V.dot(s.accel, s.C[j]) * dir * 20 * s.dt; if (got >= want - .012) { s.ttca = null; this.push = null; } }; yield () => !this.push;
    }
    yield this.secs(3); for (let i = 0; i < 4 && d.verb !== '37'; i++) { if (this.flash) yield* this.keys('P', 2.5); yield this.secs(1); } this.log(name + ' done ' + s.agc.text()); this.say('Aldrin', { PHASE: 'Good burn. Now we wait for Columbia to come round.', CSI: 'Good burn. We\'re nearly round now, and still catching up.', CDH: 'Good burn. Holding steady below Columbia.', TPI: 'Good burn. We\'re on our way up to Columbia.', MCC: 'That\'s it. Right on the line.' }[name]);
  }
  /** Middle of the first darkness at least `gap` seconds after `t`: where the 1969 plan put the last big burn. `sun`: direction of the Sun in the computer's frame. */
  darkness(t, sun, gap = 1500) { let best = [2, 0]; for (let x = t + gap; x < t + gap + 7200; x += 20) { const d = V.dot(V.unit(this.sim.columbia(x).r), sun); if (d < best[0]) best = [d, x]; } return Math.round(best[1]); }
  /** The extra burn for a late abort (NASA 69-FM-175, 6.6.1). Columbia is too far ahead, so Eagle pushes itself into a higher, slower orbit while she comes round. Finds the forward speed that ends 15 nautical miles below her. */
  phasing(tp, csi, tpi) {
    const s = this.sim, DH = 15 * 1852, f0 = s.fly({ r: s.r, v: s.v, t: s.t }, tp - s.t), hz = q => { const u = V.unit(q.r); return V.unit(V.sub(q.v, V.mul(u, V.dot(q.v, u)))); }, push = (q, d) => ({ ...q, v: V.add(q.v, V.mul(hz(q), d)) }), half = q => Math.PI * Math.sqrt((1 / (2 / V.len(q.r) - V.dot(q.v, q.v) / MU)) ** 3 / MU), below = q => V.len(s.columbia(q.t).r) - V.len(q.r);
    const miss = dv => { const a = s.fly(push(f0, dv), csi - tp); let lo = -40, hi = 60, c; for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2, b = push(a, m); c = s.fly(b, half(b)); if (below(c) > DH) lo = m; else hi = m; } const R = V.len(s.columbia(c.t).r), n = Math.sqrt(MU / R ** 3), want = (DH / Math.tan(26.6 * Math.PI / 180) / R + 1.5 * DH / R * n * (tpi - c.t)) * 180 / Math.PI; return s.lead(c.t, c.r) - want; };
    let lo = 0, hi = 45, a = miss(lo), b = miss(hi); this.log(`phasing: miss ${a.toFixed(2)} deg at 0, ${b.toFixed(2)} at 45 m/s`); if (a * b > 0) return Math.abs(a) < Math.abs(b) ? 0 : hi; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, k = miss(m); if (k * a > 0) lo = m; else hi = m; } return (lo + hi) / 2;
  }
  /** How far below Columbia the usual three burns would leave Eagle, m, or 0 if they cannot work from here. NASA's plan was 15 nautical miles, and allowed 20. */
  offset(csi, tpi) {
    const s = this.sim, a = s.fly({ r: s.r, v: s.v, t: s.t }, csi - s.t), at = m => { const u = V.unit(a.r), f = V.unit(V.sub(a.v, V.mul(u, V.dot(a.v, u)))), b = { ...a, v: V.add(a.v, V.mul(f, m)) }, c = s.fly(b, Math.PI * Math.sqrt((1 / (2 / V.len(b.r) - V.dot(b.v, b.v) / MU)) ** 3 / MU)), R = V.len(s.columbia(c.t).r), h = R - V.len(c.r), n = Math.sqrt(MU / R ** 3); return [s.lead(c.t, c.r) - (h / Math.tan(26.6 * Math.PI / 180) / R + 1.5 * h / R * n * (tpi - c.t)) * 180 / Math.PI, h]; };
    let lo = -30, hi = 50, x = at(lo), y = at(hi); if (x[0] * y[0] > 0) return 0; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, z = at(m); if (z[0] * x[0] > 0) lo = m; else { hi = m; y = z; } } return Math.max(0, y[1]);
  }
  /** After an abort: the times of the first and last big burns if the usual three can reach Columbia from this orbit, or null if she is too far ahead. */
  usual() { const csi = Math.round(this.t0 + 3000), tpi = this.darkness(csi + 3600, this.abort.sun), h = this.offset(csi, tpi) / 1852; this.log(`usual burns: ${h.toFixed(1)} nmi below, TPI at t0+${tpi - this.t0 | 0}`); return h > 5 && h < 21 ? [csi, tpi] : null; }
  /** After an abort: end the climb program, drop the descent stage if it is still there, tell the autopilot, and for a late abort make the phasing burn. Returns the times of the first and last big burns. */
  *settle() {
    const s = this.sim, d = s.agc.d, A = this.abort; s.steal = 0; for (let i = 0; i < 4 && this.flash; i++) yield* this.keys('P', 3); yield* this.keys('V37E00E', 4); this.log('after climb ' + s.agc.text()); yield* this.rest(); s.sw.abort = s.sw.abortStage = false;
    // the descent stage stays on until about 10 minutes before the first burn (69-FM-175, table XIII, note e)
    if (!s.staged) { yield* this.skipTo(this.t0 + 2200); this.say('Armstrong', 'We\'re done with the descent stage. Letting it go.'); s.abortStage(); s.sw.abortStage = false; s.sw.arm = false; yield this.secs(6); }
    yield* this.keys('V48E', 3); this.log('autopilot ' + s.agc.text()); if (this.vn('0146')) { yield* this.keys('V21E1' + d.r[0].replace(/\D/g, '').slice(-4) + 'E', 2); yield* this.keys('P', 3); } if (this.vn('0647')) { yield* this.keys('V21E' + pad(s.asc / .45359237), 2); this.log('weight ' + s.agc.text()); yield* this.keys('V34E', 3); }
    const usual = this.usual(); if (usual) return usual; this.late = true;
    const tp = Math.max(Math.round(A.tig + 4020), Math.round(this.t0 + 2400)), csi = tp + 3460, tpi = this.darkness(csi + 3500, A.sun, 4200); this.say('Houston', 'Eagle, Columbia is well ahead of you. We have one extra burn, to let her come round.'); yield* this.skipTo(tp - 620); const dv = this.phasing(tp, csi, tpi); this.log(`phasing ${(dv / .3048).toFixed(1)} ft/s at t0+${tp - this.t0 | 0}, CSI +${csi - this.t0 | 0}, TPI +${tpi - this.t0 | 0}`);
    yield* this.keys('V37E30E', 3); yield* this.see('0633'); yield* this.keys('V25E' + hms(tp)); yield* this.keys('P'); yield* this.see('0681'); yield* this.keys('V25E' + pad(dv / .03048) + '+00000E+00000E'); yield* this.keys('P'); yield* this.finish('PHASE'); yield* this.burn('PHASE', tp); return [csi, tpi];
  }
  *plan() {
    const s = this.sim; let csi = Math.round(this.t0 + 3000), tpi = Math.round(this.t0 + 9250); if (this.abort) [csi, tpi] = yield* this.settle();
    this.say('Aldrin', 'P32. Asking the computer how to catch Columbia.'); yield* this.skipTo(csi - 620); yield* this.keys('V37E32E', 2); yield* this.see('0611'); yield* this.keys('V25E' + hms(csi)); yield* this.keys('P'); yield* this.see('0655'); yield* this.keys(this.abort ? 'V25E+00001E+02660E+13000E' : 'V24E+00001E+02660E'); yield* this.keys('P'); yield* this.see('0637'); yield* this.keys('V25E' + hms(tpi)); yield* this.keys('P'); yield* this.finish('CSI');
    yield* this.burn('CSI', csi); const tcdh = s.secs(768 + 0o1776 - 0o1400);
    yield* this.skipTo(tcdh - 620); yield* this.keys('V37E33E', 3); yield* this.finish('CDH'); yield* this.burn('CDH', tcdh);
    tpi = s.secs(7 * 256 + 0o1635 - 0o1400); this.log('TPI at t0+' + (tpi - this.t0).toFixed(0)); yield* this.skipTo(tpi - 620); yield* this.keys('V37E34E', 3); yield* this.finish('TPI'); tpi = s.secs(7 * 256 + 0o1441 - 0o1400); this.log('TPI now t0+' + (tpi - this.t0).toFixed(0)); yield* this.burn('TPI', tpi);
    this.tpi = tpi; this.closest('after TPI');
    yield* this.skipTo(tpi + 780); yield* this.keys('V37E35E', 3); yield* this.finish('MCC'); const t = s.secs(7 * 256 + 0o1441 - 0o1400); this.log('MCC in ' + (t - s.t).toFixed(0)); yield* this.burn('MCC', t); const [, at] = this.closest('after MCC');
    // coast to about 4 km out, point the windows at Columbia, then brake by eye
    let e = { r: s.r, v: s.v, t: s.t }; while (V.len(V.sub(s.columbia(e.t).r, e.r)) > 4600 && e.t < at) e = s.fly(e, 10);
    yield* this.skipTo(e.t); this.say('Armstrong', 'I have Columbia in sight.'); yield* this.point(); this.brake = true; this.mark++; this.onClose?.(); this.said = this.look(); this.push = () => this.braking(); let n = 0; const calls = [3000, 1500, 600, 200, 80]; this.push = () => { if (!this.manual) this.braking(); };
    while (this.brake) { const k = this.look(); if (k.d < calls[0]) { this.say('Aldrin', `${Math.round(k.d / .3048 / (calls[0] > 500 ? 100 : 10)) * (calls[0] > 500 ? 100 : 10)} feet, closing at ${Math.round(k.close / .3048)}.`); while (k.d < calls[0]) calls.shift(); } if (n++ % 40 === 0) this.log(`range ${k.d.toFixed(0)} m closing ${k.close.toFixed(2)} drift ${k.drift.toFixed(2)} m/s, ${k.off.toFixed(1)} deg off the window, rcs ${s.rcs.toFixed(0)}`); if (!this.manual && k.off > 12 && k.d > 60 && !s.ttca?.some(x => x)) { this.push = null; s.ttca = null; yield* this.point(); this.push = () => { if (!this.manual) this.braking(); }; } if (k.d < 32 && k.close < .12 && k.drift < .12) this.brake = false; yield this.secs(1); }
    if (!this.manual) yield* this.around();
    s.ttca = null; this.push = null; this.log(`alongside at ${this.look().d.toFixed(1)} m`); this.met = true; this.mark++; this.say('Collins', 'I\'ve got you. Looking good, Eagle.'); this.onMet?.();
  }
  /** Columbia as seen from Eagle: distance, closing speed, sideways drift, and angle off the forward axis. */
  look() { const s = this.sim, c = s.columbia(), p = V.sub(c.r, s.r), d = V.len(p), u = V.mul(p, 1 / d), v = V.sub(s.v, c.v), close = V.dot(v, u), side = V.sub(v, V.mul(u, close)); return { d, u, v, close, side, drift: V.len(side), off: Math.acos(Math.min(1, V.dot(u, V.tmv(s.C, AIM)))) * 180 / Math.PI }; }
  /** Circles to a place above and behind Columbia, so the Moon fills the window behind it. */
  *around(R = 24, el = -48) {
    const s = this.sim, c0 = s.columbia(), side = V.dot(this.look().u, V.unit(c0.v)) > 0 ? 1 : -1, aim = () => { const c = s.columbia(), u = V.unit(c.r), f = V.mul(V.unit(c.v), side), a = el * Math.PI / 180; return V.unit(V.mul(V.add(V.mul(f, Math.cos(a)), V.mul(u, Math.sin(a))), -1)); }, ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, V.dot(a, b))));
    this.circling = true; this.say('Armstrong', 'Coming round above her.'); let w = V.mul(this.look().u, -1), r = this.look().d, vg = [0, 0, 0], leg = 0;
    const fly = () => { if (this.manual) return; const g = aim(), A = ang(w, g), dt = 20 * s.dt, was = V.mul(w, r); if (A > .002) { const ax = V.unit(V.cross(w, g)); w = V.unit(V.rot(w, ax, Math.min(A, leg, .020 * dt))); leg = Math.max(0, leg - .020 * dt); } r += Math.max(-.12 * dt, Math.min(.12 * dt, R - r)); const now = V.mul(w, r); vg = V.mul(V.sub(now, was), 1 / dt); const k = this.look(), off = V.sub(now, V.mul(k.u, -k.d)), need = V.sub(V.add(vg, V.mul(off, .06)), k.v); s.ttca = [0, 1, 2].map(i => { const x = V.dot(need, s.C[i]); return Math.abs(x) > (s.ttca?.[i] ? .015 : .05) ? Math.sign(x) : 0; }); };
    this.push = fly;
    for (let i = 0; i < 12; i++) { const left = ang(V.mul(this.look().u, -1), aim()); this.log(`around: ${(left * 57.3).toFixed(0)} deg to go, ${this.look().d.toFixed(1)} m, off ${this.look().off.toFixed(0)}, rcs ${s.rcs.toFixed(0)} gimbals ${s.G.map(x => (x * 57.3).toFixed(0))}`); if (this.look().off > 6 || left < .06) { yield* this.point(); if (this.look().off > 5) { this.lost = true; break; } } if (left < .06) break; leg = Math.min(.7, left); yield () => leg <= .001 || ang(w, aim()) < .003; yield this.secs(4); }
  }
  // ---- docking. Distances in metres from the geometry of the two models: Eagle's docking ring is 2.545 up its X axis, Columbia's is 5.69 ahead of its centre, and the probe reaches the drogue with the rings .476 apart.
  /** Angle between Eagle's top and the direction of Columbia. */
  tilt() { return Math.acos(Math.min(1, V.dot(this.look().u, this.sim.C[0]))) * 180 / Math.PI; }
  /** Gap between the rings, sideways miss, and their rates. */
  gap() { const s = this.sim, c = s.columbia(), X = s.C[0], p = V.sub(c.r, s.r), v = V.sub(c.v, s.v), a = V.dot(p, X), va = V.dot(v, X), side = V.sub(p, V.mul(X, a)), vs = V.sub(v, V.mul(X, va)); return { g: a - 8.235, rate: va, side, miss: V.len(side), vs, slip: V.len(vs) }; }
  startDock() { if (this.docking) return; clearTimeout(this.tm); this.circling = false; this.docking = 'turn'; this.over = false; this.manual = false; this.run = this.dock(); this.wait = null; }
  *dock() {
    const s = this.sim, p0 = V.sub(s.r, s.columbia().r); this.say('Armstrong', 'Turning our top hatch to you, Mike.');
    // hold still beside Columbia while the computer turns Eagle
    const hold = goal => () => { const c = s.columbia(), need = V.sub(V.mul(V.sub(goal, V.sub(s.r, c.r)), .05), V.sub(s.v, c.v)); s.ttca = [0, 1, 2].map(i => { const x = V.dot(need, s.C[i]); return Math.abs(x) > (s.ttca?.[i] ? .02 : .06) ? Math.sign(x) : 0; }); };
    this.push = hold(p0); this.onTurn?.();
    for (let i = 0; i < 8; i++) {
      if (!this.manual) { const X = this.look().u, Y = V.unit(V.sub(s.C[1], V.mul(X, V.dot(s.C[1], X)))); yield* this.point(null, [X, Y, V.cross(X, Y)], true); if (!this.manual) break; }
      yield* this.keys('V37E00E', 2); yield () => !this.manual || this.tilt() < 11 && V.len(s.w) < .02; if (this.manual) { this.manual = false; this.onMode?.('auto'); this.say('You', 'Good. The computer will finish the turn.'); } // the loop now lets the computer finish
    } this.log(`top hatch ${this.tilt().toFixed(1)} deg off Columbia, gap ${this.gap().g.toFixed(1)}`);
    if (this.tilt() > 6) { this.docking = null; this.push = null; s.ttca = null; this.say('Houston', 'Eagle, hold there. That turn did not finish.'); this.onStuck?.('The turn toward Columbia did not finish.'); return; }
    s.ttca = null; this.docking = 'close'; this.mark++; this.onDock?.(); this.say('Collins', 'I have your target. Coming in.'); const calls = [10, 5, 2]; let tick = 0, bumped = -99; this.push = () => {
      const k = this.gap(), dt = 20 * s.dt; if (this.docking === 'close') {
        // Collins: line up, then close at about a third of a foot per second. If the player has the thrusters, he holds still.
        if (!this.manual && ++tick % 5 === 0) { const lined = k.miss < Math.max(.12, k.g * .06), w = k.g > 6 ? -.32 : k.g > 2 ? -.18 : -.10, wantA = lined ? w : k.g < 2.5 ? .05 : 0, X = s.C[0], past = k.g < 1.5 && k.miss > .9 || k.g < -.6, /* Eagle is beside or behind her: Collins goes wide, then back in front */ sv = past ? k.miss < 6 ? V.mul(k.side, .25 / Math.max(k.miss, .01)) : [0, 0, 0] : V.mul(k.side, -Math.min(.05, .25 / Math.max(k.miss, .01))), dv = V.add(V.mul(X, (past ? k.miss < 5 ? 0 : .35 : wantA) - k.rate), V.sub(sv, k.vs)), n = V.len(dv); if (n > .012) s.kick(V.mul(dv, Math.min(1, .03 / n))); }
        if (k.g <= .476 && k.g > -.6 && k.miss < .9) { this.touch = { speed: -k.rate, miss: k.miss, slip: k.slip, by: this.manual ? 'you' : 'Collins' }; if (k.miss < .30 && -k.rate < .45) { this.docking = 'soft'; this.t1 = s.t; this.g0 = k.g; this.side0 = k.side; s.ttca = null; this.manual = false; s.sw.mode = 'off'; this.onTouch?.('soft'); } else if (s.t - bumped > 5) { bumped = s.t; s.v = V.add(s.v, V.mul(s.C[0], k.rate * 1.4)); this.manual = false; s.ttca = null; this.onTouch?.('miss'); this.say('Collins', k.miss < .30 ? 'Too fast. Backing off. Let me try that again.' : 'Missed the drogue. Backing off. Let me try that again.'); s.kick(V.mul(s.C[0], .35)); } }
      }
      if (this.docking === 'soft' || this.docking === 'hard') { // latched: Eagle rides with Columbia while the probe pulls the rings together
        const c = s.columbia(), q = this.docking === 'hard' ? 1 : Math.max(0, Math.min(1, (s.t - this.t1 - 6) / 8)), e = q * q * (3 - 2 * q), X = s.C[0]; s.r = V.sub(c.r, V.add(V.mul(X, 8.235 + this.g0 * (1 - e)), V.mul(this.side0, 1 - e))); s.v = [...c.v]; s.w = [0, 0, 0]; if (q === 1 && this.docking === 'soft') { this.docking = 'hard'; this.onTouch?.('hard'); }
      }
    };
    let n = 0; while (this.docking === 'close') { const k = this.gap(); if (n++ % 15 === 0) this.log(`gap ${k.g.toFixed(2)} rate ${k.rate.toFixed(3)} miss ${k.miss.toFixed(2)} tilt ${this.tilt().toFixed(1)}`); if (k.g < 3 && !this.near3) { this.near3 = true; this.mark++; } if (k.g < calls[0]) this.say('Aldrin', `${Math.round(calls.shift() / .3048)} feet.`); yield this.secs(1); }
    this.log(`contact by ${this.touch.by}: ${this.touch.speed.toFixed(3)} m/s, ${this.touch.miss.toFixed(2)} m off centre`); this.say('Collins', 'Contact. That\'s capture.'); yield () => this.docking === 'hard'; this.say('Aldrin', 'Latches. We\'re solid.'); yield this.secs(4); this.say('Armstrong', 'Eagle is home.'); this.onDocked?.(); yield this.secs(2);
  }
  /** V49: turn so the windows face Columbia, windows' up kept as near as possible to the present one. */
  *point(up, to, axis) {
    const s = this.sim, C = to || this.facing(this.look().u, up || s.C[0]), g = gimbals(C).map(a => ((a * 180 / Math.PI) % 360 + 360) % 360);
    yield* this.keys('V49E', 2); const t = s.t + 200; if (this.vn('0622')) { yield* this.keys('V25E' + g.map(a => pad(a * 100)).join(''), 2); yield* this.keys('P', 3); }
    let done = false; while (!done && s.t < t && !(axis && this.manual)) { if (this.vn('5018')) { if ((axis ? this.tilt() : this.look().off) < 2) { yield* this.keys('E', 2); done = true; } else yield* this.keys('P', 5); } yield this.secs(1); } this.log(`pointed: ${this.look().off.toFixed(1)} deg off, ${s.agc.text()}`);
  }
  /** The attitude that puts direction `u` in the middle of the window, with `up` roughly overhead. */
  facing(u, up) { const m = (a, h) => { const y = V.unit(V.cross(a, h)); return [V.cross(y, a), y, a]; }, A = m(AIM, [1, 0, 0]), B = m(u, up); return [0, 1, 2].map(i => V.unit([0, 1, 2].map(j => A[0][i] * B[0][j] + A[1][i] * B[1][j] + A[2][i] * B[2][j]))); }
  /** Braking by eye: closing speed stepped down with distance, sideways drift taken out. */
  braking() {
    const s = this.sim, k = this.look(), T = [[25, 0], [60, .3], [180, 1.2], [450, 2.6], [900, 5.2], [1800, 8.5], [4600, 11]]; let w = 11; for (let i = 1; i < T.length; i++) if (k.d <= T[i][0]) { const [a, b] = T[i - 1], [c, e] = T[i]; w = k.d < a ? -.15 : b + (e - b) * (k.d - a) / (c - a); break; }
    const near = k.d < 200, need = V.add(V.mul(k.u, k.close > w || k.d < 1800 && k.close < w * .7 ? w - k.close : 0), V.mul(k.side, -1)), dead = near ? .05 : .25; s.ttca = [0, 1, 2].map(i => { const x = V.dot(need, s.C[i]); return Math.abs(x) > (s.ttca?.[i] ? dead * .3 : dead) ? Math.sign(x) : 0; });
  }
  /** Where the present orbits will bring Eagle nearest Columbia. */
  closest(name) {
    const s = this.sim; let e = { r: s.r, v: s.v, t: s.t }, best = [1e9]; for (let i = 0; i < 400; i++) { e = s.fly(e, 10); const c = s.columbia(e.t), d = V.len(V.sub(c.r, e.r)); if (d < best[0]) best = [d, e.t, V.len(V.sub(c.v, e.v))]; } this.log(`${name}: nearest ${(best[0]).toFixed(0)} m at ${((best[1] - s.t) / 60).toFixed(1)} min, closing ${best[2].toFixed(1)} m/s`); return best;
  }
}
