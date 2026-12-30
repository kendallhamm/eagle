// SPDX-License-Identifier: GPL-2.0-or-later
// What Aldrin and Houston say when a flying control is left in the wrong place. All of these words are written for the game (see SOURCES.md).
const A = 'Aldrin', H = 'Houston';
/** Each: is it wrong now?, then [seconds it must stay wrong, who, words]. Said again only if it is put right and goes wrong once more, and at most twice a flight. */
const SLIPS = [
  [(s, I) => s.loose && s.t < I.tig + 10, [.8, A, 'We lost the descent stage. We can\'t land now.'], [5, H, 'Eagle, Houston. No landing today. Stay in orbit. Columbia will come and get you.']],
  [(s, I) => s.loose && s.t >= I.tig + 10, [.5, A, 'We lost the descent stage! Push abort stage!'], [3.5, H, 'Eagle, your engine is out! Abort stage! Abort stage!']],
  [(s, I) => I.armed && !s.staged, [2, A, 'Master arm is on. Leave that stage switch alone.']],
  // zoomed in, the cross stops at 20 ft/s, so more drift than that looks the same. The numbers the needles show, under your own flying
  [(s, I) => s.sw.mode === 'hold' && !s.staged && s.alt() < 1000 && I.ctl.LeftXPointerSwitch?.pos === 0 && Math.max(Math.abs(I.show?.x || 0), Math.abs(I.show?.y || 0)) >= 20, [1, A, 'Zoom the cross back out. We\'re drifting too fast.']],
  [s => s.sw.mode === 'off', [1.5, A, 'The autopilot is off. Hold her steady.']],
  [(s, I) => I.propOff && s.sw.mode === 'hold', [1.5, A, 'Your stick is switched off.']],
  [(s, I) => I.direct?.length && s.sw.mode !== 'auto', [1, A, 'That one is on direct. Use short taps.']],
  [(s, I) => I.radarTest && !s.staged, [1.5, A, 'The radar is in test. Those numbers aren\'t real.'], [9, H, 'Eagle, Houston. Your radar numbers look wrong. Check the test switch.']],
  [(s, I, want, pre) => !pre && !s.staged && ((I.ctl.LandingAntSwitch?.pos === 0 || I.ctl.LandingAntSwitch?.pos === 2 && s.lrPos !== 1 && !(s.agc.ch[0o12] & 0x1000)) && s.agc.d.prog === '63' || I.ctl.LandingAntSwitch?.pos === 1 && s.agc.d.prog === '64'), [4, A, 'The radar antenna is in the wrong position.']],
  [(s, I) => I.heatHot, [1, A, 'That thruster group is getting too hot. Put its heater back on auto.']],
  [(s, I) => I.cutOff, [3, A, 'Your suit is cut off from the oxygen. Put it back to suit flow.']],
  [(s, I) => I.cutLmp, [1.5, A, 'Hey, that\'s my suit! Put it back to suit flow.']],
  [(s, I) => I.dryCool, [3, A, 'No water is going to the cooler. Open a water valve.']],
  [(s, I) => I.o2Shut, [2, A, 'Every oxygen tank is shut off. Open one.']],
  [(s, I) => I.venting, [1, A, 'You\'re venting the descent tanks! Close those vents.'], [6, H, 'Eagle, Houston. Your descent tank pressure is dropping.']],
  [(s, I, want, pre) => want && !pre && s.sw.stop && I.pushed.size && !(s.contact && !s.staged) && s.alt() > 10, [1.2, A, 'The engine is off! Push that stop button again.'], [6, H, 'Eagle, Houston. We see your engine off. Did you mean to do that?']],
  [(s, I, want, pre) => pre && s.sw.stop && I.pushed.size, [3, A, 'The stop button is still in. The engine can\'t light.']],
  [(s, I, want, pre) => (want || pre) && !s.loose && !s.sw.arm && !(s.contact && !s.staged), [1.2, A, 'The engine arm switch is off. The engine can\'t run.']],
  [(s, I, want, pre) => pre && I.startOn && s.engine, [1, A, 'That\'s too early! Push stop.'], [6, H, 'Eagle, Houston. You\'re burning early. Shut it down.']],
  [(s, I, want, pre) => want && !pre && I.startOn && s.engine, [1, A, 'Manual start. Only the stop button will shut it down now.']],
  [(s, I, want, pre) => !want && !pre && I.startOn && s.engine, [1, A, 'The computer wants the engine off. Push stop.']],
  [s => s.sw.guid === 'ags', [1.5, A, 'Nobody is steering. Put us back on the main computer.']],
  [(s, I) => I.sov?.size === 2, [1.5, A, 'All the thrusters are off. We can\'t steer.']],
];
export class Slips {
  /** `h`: ins, sim(), say(who, text), off() (somebody else is talking the player through it). */
  constructor(h) { this.h = h; }
  step() {
    const s = this.h.sim(), I = this.h.ins; if (!s || !I.pushed) return; if (s !== this.s) { this.s = s; this.since = []; this.n = []; this.told = []; }
    if (s.landed || this.h.off()) { this.since = []; return; }
    const want = I.wants(), pre = s.t < I.tig && !s.staged;
    SLIPS.forEach(([bad, ...say], i) => {
      if (!bad(s, I, want, pre)) { this.since[i] = undefined; return; }
      if (this.since[i] === undefined) { this.since[i] = s.t; this.told[i] = 0; this.n[i] = (this.n[i] || 0) + 1; }
      const q = say[this.told[i]]; if (q && this.n[i] < 3 && s.t - this.since[i] >= q[0]) { this.told[i]++; this.h.say(q[1], q[2]); }
    });
  }
}
