// SPDX-License-Identifier: GPL-2.0-or-later
// The other crew member: answers the computer's requests, enables the radar, and calls out altitude and rates.
import { V } from './sim.js';
const FT = .3048, TIG = 369645.02; // ignition, computer clock; 102:33:05 in 1969
// Lines marked * below are what was said in 1969, at the same point of the flight (Apollo 11 Lunar Surface Journal, "The First Lunar Landing"). The rest are written for this game.
export class Crew {
  constructor(sim, say) { Object.assign(this, { sim, say, auto: true, wait: 0, q: [], done: {}, n: 0, last: -9, prog: '', alarm: '' }); }
  once(k, f) { if (!this.done[k]) { this.done[k] = 1; f(); } }
  /** Eagle brakes windows down so the crew can time landmarks. At 3 min 42 s Armstrong rolls it face up by hand, so the landing radar sees the ground. */
  roll() {
    const s = this.sim, T = s.t - TIG; if (this.rolled || T < 222) return; const up = V.unit(s.r), x = s.C[0], f = V.unit(V.sub(up, V.mul(x, V.dot(x, up)))), left = Math.atan2(-V.dot(s.C[1], f), V.dot(s.C[2], f)) * 57.2958;
    if (s.sw.mode !== 'auto' && T <= 420) { if (this.rolling) { s.stick = [0, 0, 0]; this.rolling = false; } return; }
    if (T > 420 || !s.engine || s.sw.mode !== 'auto' || s.sw.abort || s.staged) { if (this.rolling) s.stick = [0, 0, 0]; this.rolled = true; return; }
    if (!this.rolling) { if (Math.abs(left) < (this.began ? 4 : 90)) { this.rolled = true; return; } this.rolling = true; if (!this.began) this.say('Armstrong', 'Rolling over.'); this.began = true; } // *
    // slow at first: in 1969 a rate switch was in the wrong place, and he only noticed part-way round
    if (Math.abs(left) < 4) { s.stick = [0, 0, 0]; this.rolled = true; this.say('Aldrin', 'Face up. We can see where we\'re going now.'); } else s.stick = [-(T < 246 ? .25 : Math.abs(left) < 14 ? .22 : .42), 0, 0];
  }
  /** Runs every simulation step. */
  step() {
    if (!this.up) this.roll(); { const o = this.sim.touch; if (o && o.t && !this.up && !this.sim.staged && this.sim.t > o.t + 1.2) this.once('stop', () => { this.sim.sw.stop = true; });
      // On the ground the autopilot goes on firing thrusters to bring Eagle upright. In 1969 the crew moved the hand controller ("ACA out of detent"); here they switch its mode control off, which stops the firing for certain.
      if (o && o.t && !this.up && !this.sim.staged && this.sim.sw.stop && !this.sim.engine) this.once('quiet', () => { this.sim.sw.mode = 'off'; }); }
    if (++this.n % 60 === 0 && this.q.length) this.sim.press(this.q.shift()); if (this.n % 100) return;
    const s = this.sim, a = s.agc, d = a.d, k = d.verb + d.noun, fl = d.lamps11 & 0x20;
    // the 1202 overload comes from the radar switch, not from whoever has the keypad: two spells, so the alarms come about when they did
    if (this.radar1969 && !this.up) { const T = s.t - TIG; s.steal = T > 285 && T < 385 || T > 547 && T < 600 ? this.radar1969 : 0; }
    if (this.up) this.ascend(d, k, fl); else if (this.auto) {
      if (fl) { if (++this.wait >= 4) { this.wait = -6; if (k === '5025') s.press('E'); else if (k === '5018') { s.press(this.done.did18 ? 'E' : 'P'); this.done.did18 = 1; } else s.press('P'); } } else this.wait = Math.min(this.wait, 0);
      const T = s.t - TIG, free = !fl && !this.q.length && !s.sw.abort && !s.sw.abortStage && !s.staged; if (this.radar1969) {
        // noun 68 shows the radar's height minus the computer's. In 1969 the alarms came when this was on the display
        if (s.lr?.range && T > 286 && free) this.once('n68', () => this.q.push(...'V16N68E')); if (T > 350 && free) this.once('n68b', () => this.q.push(...'V16N68E'));
      }
      if (T > 317 && free && s.lr?.range) this.once('v57', () => { this.q.push(...'V57E'); this.say('Aldrin', 'The radar looks good. Letting the computer use it.'); });
    }
    const al = [0, 1, 2].map(j => (a.E[0o375 + j] & 0x7fff).toString(8)); if (al.join() !== this.alarm) { const was = this.alarm, old = was.split(','), nw = al.map(x => (parseInt(x, 8) & 0o37777).toString(8)).filter((x, i) => al[i] !== old[i] && x !== '0').pop(); this.alarm = al.join(); if (was && al.some(x => x !== '0')) { this.onAlarm?.(al); if (nw && s.t - (this.al || 0) > 4) { this.al = s.t; this.alarmTalk(nw); } } }
    if (this.later?.length && s.t > this.later[0][0]) { const [, w, x] = this.later.shift(); this.say(w, x); }
    this.calls();
  }
  /** What was said about each alarm. The alarm itself is raised by the computer's own software. */
  alarmTalk(c) {
    if (!/^120[12]$/.test(c)) return this.say('Aldrin', `Program alarm. ${c}.`);
    const k = this.na = (this.na || 0) + 1, t = this.sim.t, L = (...a) => { this.later = a.map(([d, w, x]) => [t + d, w, x]); };
    if (k === 1) { this.say('Armstrong', `Program alarm. It's a ${c}.`); L([6, 'Armstrong', `Give us a reading on the ${c} program alarm.`], [14, 'Houston', 'Roger. We\'re go on that alarm.'], [21, 'You', 'The computer has too much to do. It drops the least important jobs, restarts, and keeps steering.']); } // * except the last
    else if (k === 2 && c === '1202') { this.say('Aldrin', 'Same alarm, and it appears to come up when we have a 16 68 up.'); L([6, 'Houston', 'Eagle, Houston. We\'ll monitor your Delta-H.']); } // *
    else if (c === '1201' && !this.had1201) { this.had1201 = true; this.say('Aldrin', 'Program alarm. 1201.'); L([4, 'Houston', 'Roger. 1201 alarm. We\'re go. Same type. We\'re go.']); } // *
    else { this.say('Aldrin', 'Another alarm.'); L([3, 'Houston', 'Roger. We copy it. You\'re go.']); } // the computer only marks that there was one more, not which
  }
  /** Keys in P68 (landing confirmation) and P12 (powered ascent), lifting off `wait` seconds from now. */
  /** Lift off after `wait` seconds, or with no number, when Columbia is in the right place. */
  liftoff(wait) { const s = this.sim; if (!s.landed || s.staged || this.up) return false; this.up = { n: 0, wait, idle: 0 }; this.q = []; s.sw.mode = 'auto'; s.sw.guid = 'pgns'; return true; }
  ascend(d, k, fl) {
    const u = this.up, s = this.sim; if (this.q.length || ++u.idle < (fl && d.verb === '99' ? 1 : 3)) return; const go = (keys, n = u.n + 1) => { this.q.push(...keys); u.n = n; u.idle = -1; };
    if (u.n === 1 && u.idle > 40 && d.prog !== '68' && d.prog !== '00') return go('V37E68E', 1); if (u.n === 2 && u.rest && !u.woke && u.idle > 60 && d.prog !== '00') return go('V37E00E', 2); if (u.n === 3 && u.idle > 40 && d.prog !== '12') return go('V37E12E', 3); // the keys did not take: again
    if (u.n === 0) go('V37E68E'); else if (u.n === 1) { if (fl && k === '0643') go('P'); else if (d.prog === '00') u.n = 2; }
    else if (u.n === 2) { if (u.wait === undefined) { const t = s.window(430), skip = t - s.t - 420; u.at = t; u.wait = 0; if (skip > 0) { s.wait(skip); this.last = s.t; u.skip = skip; } } if (u.at && !u.rest) { u.rest = s.t; go(d.verb === '37' ? '00E' : 'V37E00E', 2); } else if (u.rest && !u.woke && d.prog === '00' && s.t - u.rest > 20 && !(s.agc.E[0o76] & 1)) { u.woke = 1; s.wait(u.at - s.t - 190); this.last = s.t; this.onSkip?.(u.at - 190 - u.rest + (u.skip || 0)); } else if ((!u.at || u.at - s.t < 200) && !(s.agc.E[0o76] & 1) && (d.prog === '00' || d.verb === '37')) go('V37E12E'); }
    else if (u.n === 3) { if (fl && k === '0633') { const t = u.at || Math.ceil(s.t + u.wait), f = (x, n) => '+' + String(x).padStart(n, '0') + 'E'; u.tig = t; go('V25E' + f(Math.floor(t / 3600), 5) + f(Math.floor(t / 60) % 60, 5) + f(t % 60 * 100, 5)); } }
    else if (u.n === 4) { if (fl && k === '0633') go('P'); } else if (u.n === 5) { if (fl && k === '0676' && !u.aim) { u.aim = 1; go('V24E+55349E+00320E', 5); } else if (fl && k === '0676') { go('P'); s.agc.ch[0o11] & 0x1000 ? this.say('Aldrin', 'The engine command is still on.') : (s.sw.stop = false, s.sw.arm = true, s.armAscent = true); this.say('Aldrin', 'P12. Targets look good.'); } }
    else if (fl && !(s.engine && s.staged)) { go(k === '5025' ? 'E' : 'P', 6); if (d.verb === '99') this.say('Aldrin', 'Proceed.'); }
  }
  /** Houston during an abort or a lift-off. The wording just after an abort is made up; * lines are what Houston said during the real lift-off. */
  ground(st) {
    const s = this.sim, say = this.say; if (s.landed && !this.up) return; if (this.t0 === undefined) { this.t0 = s.t; this.later = []; }
    const T = s.t - this.t0, good = s.engine && st.vv > 0, at = (k, t, x) => { if (good && T > t && T < t + 12) this.once(k, () => { this.last = s.t; say('Houston', x); }); };
    if (!this.up) {
      if (T > 3) this.once('ab1', () => say('Houston', 'Eagle, Houston. Roger. We copy your abort.'));
      if (T > 9) this.once('ab2', () => say('Houston', 'Eagle, give us your status when you can.'));
      if (T > 13 && good) this.once('ab3', () => { this.told = s.t; say('Armstrong', 'Houston, the engine is good and we\'re climbing.'); });
      if (this.told && s.t > this.told + 5) this.once('ab4', () => say('Houston', 'Roger, Eagle. We\'re with you.'));
    }
    at('m1', 60, 'Eagle, Houston. One minute and you\'re looking good.'); at('m2', 120, 'Eagle, Houston. You\'re looking good at 2.'); at('m3', 180, 'Eagle, Houston. You\'re go at 3 minutes. Everything\'s looking good.'); at('m4', 240, 'Eagle, Houston. Four minutes. You\'re going right down the track. Everything\'s great.'); // *
    if (this.safeT && s.t > this.safeT + 7) this.once('orb2', () => say('Houston', 'Eagle. Roger. We copy. It\'s great. Go.')); // *
  }
  /** Callouts while climbing back to orbit. */
  climb(st, P) {
    this.ground(st); const s = this.sim, say = this.say; if (P !== this.prog) { this.prog = P; if (P === '70') say('Aldrin', 'P70. We\'re aborting on the descent engine.'); if (P === '71') say('Aldrin', 'P71. Ascent engine.'); }
    if (s.sw.abort && !s.staged && !s.landed && s.dsc < 60) { say('Armstrong', 'Descent fuel is gone. Abort stage.'); s.abortStage(); this.onStage?.(); }
    if (s.staged && !this.up && s.t > (this.stgT ??= s.t) + 2.5) this.once('stg', () => say('Aldrin', 'Staging. The descent stage is falling away.'));
    if (s.t - this.t0 > 285 && s.t - this.last > 45 && s.engine && st.alt > 1500) { this.last = s.t; const o = s.orbit(); say('Houston', o.lo > 0 ? `Eagle, your low point is ${Math.round(o.lo / 1852)} miles and climbing.` : `Eagle, you\'re go. ${Math.round(st.alt / FT / 1000)} thousand feet.`); }
    if (s.engine) { this.burnt = true; this.offT = undefined; } else this.offT ??= s.t; const c11 = s.agc.ch[0o11] || 0, over = !(c11 & 0x1000) || !!(c11 & 0x2000) || s.t - this.offT > 8;
    if (!s.engine && this.burnt && over && s.orbit().lo > 9000) this.once('orb', () => { const o = s.orbit(); say('Aldrin', `Shutdown. We're in orbit, ${Math.round(o.lo / 1852)} by ${Math.round(o.hi / 1852)} miles.`); s.safe = true; this.safeT = s.t; });
  }
  /** Just down: is she standing still enough to be sure of? On a steep slope she can pause and then go over (measured: lanes/r92_tools/probe_tip.py), so the ground counts too. */
  steady() { const s = this.sim, w = s.where(), H = s.height, u = V.unit(s.r), g = Math.hypot(H(w.e + 4, w.n) - H(w.e - 4, w.n), H(w.e, w.n + 4) - H(w.e, w.n - 4)) / 8; return V.dot(s.C[0], u) > .985 && V.len(s.w) < .07 && g < .21; } // 10 degrees, 4 degrees a second, 12 degrees
  /** Which way Eagle is drifting, as seen from the windows. */
  way() { const s = this.sim, u = V.unit(s.r), g = V.sub(s.v, s.ground()), z = s.C[2], F = V.unit(V.sub(z, V.mul(u, V.dot(z, u)))), a = V.dot(g, F), b = V.dot(g, V.cross(F, u)); return Math.abs(a) >= Math.abs(b) ? a > 0 ? 'forward' : 'back' : b > 0 ? 'right' : 'left'; }
  calls() {
    if (this.up) { const s = this.sim, T = this.up.tig ? this.up.tig - s.t : 1e9; if (T < 60) this.once('t60', () => this.say('Aldrin', 'One minute to lift-off.')); if (T < 9 && !s.staged) this.once('t9', () => this.say('Aldrin', '9, 8, 7, 6, 5... abort stage, engine arm ascent.')); if (!s.staged) return; this.once('lift', () => this.say('Aldrin', 'We\'re off. Look at that stuff go. The flag is down.')); }
    if (this.up || this.sim.sw.abort || this.sim.sw.abortStage) return this.climb(this.sim.status(), this.sim.agc.d.prog);
    const s = this.sim, st = s.status(), P = s.agc.d.prog, tig = s.t - TIG, G = this.guess?.(), real = st.alt / FT, alt = G ? G.alt / FT : real, dn = -(G ? G.vv : st.vv) / FT, say = this.say, at = (k, t, w, x) => { if (tig > t && tig < t + 9 && s.engine) this.once(k, () => say(w, x)); };
    if (P !== this.prog) { this.prog = P; if (P === '64') { this.t64 = s.t; say('Armstrong', 'P64.'); /* * */ } if (P === '66' && !s.landed) say('Armstrong', 'Attitude hold. P66. I have it.'); if (P === '65') say('Aldrin', 'P65. The computer is bringing us straight down.'); }
    if (s.engine) this.once('ign', () => say('Aldrin', 'Ignition. 10 percent.')); /* * */ if (tig > 26.5 && s.engine && s.thr > .7) this.once('thr', () => say('Aldrin', 'Throttle up. Looks good!')); /* * */ if (tig > 200 && s.engine && s.thr < .7 && this.done.thr) this.once('td', () => { say('Aldrin', 'Throttle down. Better than the simulator.'); if (this.auto) this.after = [s.t + 7, 'Armstrong', 'Throttle down on time.']; }); // * nearly word for word
    const td = s.landed && s.touch, wreck = td && (td.fell || td.broke || td.rest > 15), rough = wreck || td && (td.vh > 2 || td.vv < -5.4); if (rough) this.after = null; // too fast to end well: no calm words over a crash
    if (this.after && s.t > this.after[0]) { say(this.after[1], this.after[2]); this.after = null; }
    at('p1', 45, 'You', 'Eagle is flying engine first, windows down, slowing from 3,800 miles an hour.'); at('p2', 116, 'Aldrin', 'AGS and PGNS agree very closely.'); /* * */ at('p3', 171, 'Houston', 'You\'re still looking good. Coming up 3 minutes.'); /* * */ at('p4', 193, 'Armstrong', 'Our position checks down range show us to be a little long.'); /* * */
    at('p5', 258, 'Houston', 'Eagle, you are go to continue powered descent.'); /* * */ if (tig > 200 && tig < 420 && s.lr?.range) this.once('lock', () => say('Aldrin', 'We got good lock-on. The radar can see the ground.')); // * first half
    at('p6', 423, 'Houston', 'At 7 minutes, you\'re looking great to us, Eagle.'); /* * */ if (P === '63' && alt < 10000) this.once('p64s', () => say('Houston', 'Eagle, you\'ve got 30 seconds to P64.')); // *
    if (P === '64' && s.t - this.t64 > 7) this.once('see', () => say('Aldrin', 'Pitching over. There\'s the surface.')); if (P === '64' && alt < 4200) this.once('go', () => say('Houston', 'Eagle, Houston. You\'re go for landing.')); // * Houston's line
    if (s.dsc < 8248 * .056 && !s.staged) this.once('qty', () => { this.bingo = s.t + 94; say('Aldrin', 'Quantity light.'); }); /* * */ if (this.bingo && !s.landed && !s.staged) { if (this.bingo - s.t < 60) this.once('c60', () => say('Houston', '60 seconds.')); if (this.bingo - s.t < 30) this.once('c30', () => say('Houston', '30 seconds.')); } // *
    if (s.contact) this.once('con', () => say('Aldrin', 'Contact light.')); /* * */ if (s.landed && !s.engine) this.once('off', () => { this.offAt = s.t; this.shut = 'wait'; }); if (this.shut === 'wait' && (rough || s.settled || this.steady())) { this.shut = ''; if (!rough) { this.offAt = s.t; say('Armstrong', 'Shutdown.'); } } // *
    if (this.offAt && !this.shut && s.t > this.offAt + 3 && s.settled && !wreck) this.once('off2', () => say('Aldrin', 'Okay. Engine stop. ACA out of detent.')); // *
    if (s.settled && this.offAt && s.t > this.offAt + 11 && s.touch.rest < 12 && s.touch.vv > -3.05 && s.touch.vh < 1.22) this.once('tb', () => { say('Armstrong', 'Houston, Tranquility Base here. The Eagle has landed.'); this.tb = s.t; }); if (this.tb && s.t > this.tb + 7) this.once('tb2', () => say('Houston', 'We copy you on the ground. You got a bunch of guys about to turn blue. We\'re breathing again.')); // *
    if (P === '64' && s.agc.d.noun === '64' && alt < 2000 && alt > 700 && s.t - this.last > 5) { const a = parseInt(s.agc.d.r[0].slice(-2)); if (a > 0 && a < 80) this.once('lpd', () => { this.last = s.t; say('Aldrin', `${a} degrees. Look ${a} down the window marks: that's where we land.`); }); }
    if (!s.landed && real < 260 && real > 150) this.once('shad', () => { say('Aldrin', 'I got the shadow out there.'); /* * */ this.last = s.t; });
    if (!s.landed && alt < 3000 && alt > 5) { const gap = alt > 800 ? 11 : alt > 200 ? 7 : 5; if (s.t - this.last > gap) { this.last = s.t; const f = Math.round(Math.hypot(st.ve, st.vn) / FT), r = alt > 1000 ? 100 : alt > 200 ? 50 : alt > 60 ? 10 : 5, d = Math.abs(dn), n = d < 10 ? (Math.round(d * 2) / 2 + '').replace(/^0\.5$/, 'a half').replace('.5', ' and a half') : Math.round(d); say('Aldrin', `${Math.round(alt / r) * r} feet, ${n === '0' ? 'holding' : `${dn >= 0 ? 'down' : 'up'} ${n}`}${alt < 500 && f > 1 ? `, ${f} ${this.way()}` : ''}.`); } }
    if (s.dust > .3 && !s.landed) this.once('dust', () => { this.after = [s.t + 2, 'Aldrin', 'Picking up some dust.']; }); // *
  }
}
