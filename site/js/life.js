// SPDX-License-Identifier: GPL-2.0-or-later
// What the cabin's switches do to the crew and to Eagle: bad air with no suit fan, helium, oxygen, coolant and the radios.
// It runs in every flight and lesson, but not in the replay or outside on the Moon. What each switch does is from the handbook; how fast is mostly ours: see SOURCES.md.
// What too much carbon dioxide does (NASA brief OCHMO-TB-004, pages 1, 4 and 12). The levels of the last four are the game's guess.
import { VENT } from './pyro.js';
export const FEEL = [[4.5, 'a headache', 'Your head is starting to pound. No air is moving in your suit.'], [12, 'tired and sick', 'You feel hot, worn out and a little sick.'], [20, 'short of breath', 'You can\'t catch your breath. The suit fan is still off.'], [45, 'blurred sight', 'Your sight is blurring. Deal with the suit fan now.'], [60, 'muddled thinking', 'You\'re losing track of what you were doing. You are close to passing out.']];
export const RISE = 11.5, OUT = 75; // millimeters of mercury of carbon dioxide: added each minute with no fan, and the level where you pass out
const CLEAR = 12, EASE = 4, LINGER = 6; // how fast it clears with a fan running; with the helmets off, and where that stops
const FULL = 246, QUIT = 100, ROOM = 7.113, KG = 1173; // descent tanks: pressure, where the engine quits, cubic meters in all four, and how dense the load is
const DRY = 360, HOT = 80; // seconds for the open emergency valve to empty the oxygen tank; degrees F at the top of the coolant gauge
export class Life {
  /** `h`: ins, sim(), sound(), canvas, say(text), out(), off() (not now), busy(kind) (an emergency has this system in hand). */
  constructor(h) { this.h = h; this.clear(); this.sim = null; }
  clear() { this.air = 0; this.said = 0; this.worst = 0; this.bare = this.gone = false; }
  fresh(s) { const I = this.h.ins; this.sim = s; this.clear(); this.p = FULL; this.quit = this.low = this.warm = false; this.o2said = 0; this.valve = false; this.hot = 0; I.glycolF = 0; if (!this.h.busy('engine')) I.tankPress = 0; }
  step(dt) {
    const s = this.h.sim(); if (!s || !(dt > 0)) return; if (s !== this.sim) this.fresh(s); if (this.h.off() || this.gone) return; dt = Math.min(dt, 20); // longer is a time jump
    this.breathe(dt); this.helium(dt, s); this.oxygen(dt, s); this.coolant(dt);
  }
  breathe(dt) {
    const I = this.h.ins, bad = !!I.airOff, m = dt / 60; if (!bad) this.bare = false;
    this.air = bad && !this.bare ? this.air + m * RISE : bad ? Math.max(Math.min(this.air, LINGER), this.air - m * EASE) : Math.max(0, this.air - m * CLEAR);
    const n = FEEL.filter(x => this.air >= x[0]).length; this.worst = Math.max(this.worst, n); if (n > this.said && bad && !this.bare) { this.h.say(I.cutOff ? FEEL[n - 1][2].replace('The suit fan is still off.', 'Your suit valve is still shut.').replace('Deal with the suit fan now.', 'Open your suit valve now.') : FEEL[n - 1][2]); this.onFeel?.(n); } if (this.said && !n) this.h.say('Your head is clear again.'); this.said = n;
    if (this.air >= OUT) { this.gone = true; this.h.out(); }
  }
  /** With both helium valves shut, the gas already in the tanks spreads out as fuel leaves, and its pressure falls. */
  helium(dt, s) {
    const I = this.h.ins; if (this.h.busy('engine')) { this.p = FULL; this.quit = false; return; } if (s.staged) { if (this.p < FULL) { this.p = FULL; I.tankPress = 0; } if (this.quit && !I.pushed.size) s.sw.stop = false; this.quit = false; return; }
    if (I.venting) this.p = Math.max(1, this.p - VENT * dt); else if (I.he1 || I.he2) this.p = Math.min(FULL, this.p + 8 * dt); else { const v = Math.max(.05, ROOM - s.dsc / KG); if (this.v && v > this.v) this.p *= this.v / v; } this.v = Math.max(.05, ROOM - s.dsc / KG);
    I.tankPress = this.p < FULL ? this.p : 0; if (this.p < 220 && !this.low) { this.low = true; if (!I.venting) this.h.say('Both helium valves are shut, so nothing is pushing fuel to the engine. Open DES He REG 1.'); else if (s.landed) this.h.say('The descent tanks are emptying their gas into space, as Apollo 11 did after landing.'); } if (this.p > 230) this.low = false;
    if (this.p <= QUIT && !s.landed) { s.sw.stop = true; if (!this.quit) { this.quit = true; if (!s.landed) this.h.say('The descent engine quit: its tanks have no pressure. You are falling.'); } } else if (this.quit && this.p > 180 && !s.landed) { this.quit = false; if (!I.pushed.size) s.sw.stop = false; this.h.say('The tanks have pressure again.'); }
  }
  /** The emergency oxygen valve, opened by hand with nothing wrong. */
  oxygen(dt, s) {
    const I = this.h.ins; if (this.h.busy('leak')) return; const open = I.ctl.CabinRepressValveSwitch?.pos === 0; if (!open && I.cabPsi === undefined) return;
    I.o2 ??= 1; I.cabPsi ??= 4.8; if (open && !I.o2Shut) I.o2 = Math.max(0, I.o2 - dt / DRY); I.o2Rush = open && I.o2 > 0 && !I.o2Shut; I.cabPsi += ((I.o2Rush ? 5.6 : 4.8) - I.cabPsi) * Math.min(1, dt / 18);
    if (open && !this.valve) this.h.say('The emergency valve is pouring oxygen into the cabin. Turn it back to AUTO.'); this.valve = open; const n = [.5, 0].filter(x => I.o2 <= x).length; if (n > this.o2said) this.h.say(['Half of your oxygen is gone.', 'The descent oxygen tank is empty. You could land, but not stay.'][n - 1]); this.o2said = Math.max(n, this.o2said);
  }
  coolant(dt) { const I = this.h.ins, pump = I.ctl.GlycolRotary?.pos === 0, off = pump || !!I.dryCool, was = this.hot; this.hot = Math.max(0, Math.min(HOT - 41, this.hot + dt * (off ? .1 : -.4))); I.glycolF = this.hot; if (off && was < 9 && this.hot >= 9) this.h.say(pump ? 'The coolant is past 50 degrees. Turn the GLYCOL knob back to a pump.' : 'The coolant is past 50 degrees. The cooler needs water: open a PRI EVAP FLOW valve, and set WATER TANK SELECT to DES or ASC.'); }
  feels() { return this.said ? 'You feel: ' + FEEL.slice(0, this.said).map(x => x[1]).join(', ') + '.' : ''; }
  /** Every frame: a pounding head, heavy breathing, blurred sight, then the dark. */
  show() {
    const off = this.h.off(), a = this.gone || off ? 0 : this.air, now = performance.now(), v = this.h.canvas, t = now % 900 / 900, beat = matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : Math.exp(-5 * t) + .6 * Math.exp(-5 * ((t + .72) % 1)), el = id => { const e = document.createElement('div'); e.id = id; document.body.append(e); return e; };
    this.dim ||= el('stale'); this.ache ||= el('ache'); const d = off ? 0 : Math.max(0, Math.min(.97, (this.air - 15) / 60)); if (d !== this.d) this.dim.style.opacity = this.d = d;
    const o = a < 4.5 ? 0 : Math.min(1, .35 + a / 60) * (.35 + .65 * Math.min(1, beat)); if (o || this.o) this.ache.style.opacity = this.o = o;
    const b = a < 45 ? 0 : Math.round(Math.min(5, 1 + (a - 45) / 6) * 2) / 2; if (b !== (this.b || 0)) { this.b = b; v.style.filter = b ? `blur(${b}px)` : ''; } document.body.classList.toggle('badair', d > 0);
    const s = this.h.sound(); if (s && a >= 20 && now > (this.puff || 0)) { const gap = Math.max(900, 1900 - 14 * a), g = Math.min(.16, .05 + a / 600); this.in = !this.in; this.puff = now + gap * (this.in ? .8 : 1.2); s.breath(this.in, gap / 1000 * .8, g); }
    if (!this.h.busy('leak')) { const w = this.h.ins.o2Rush && !this.gone && !off ? 1 : 0; if (w !== (this.w || 0)) { this.w = w; s?.rush(w); } }
  }
}
