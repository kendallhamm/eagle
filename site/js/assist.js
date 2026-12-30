// SPDX-License-Identifier: GPL-2.0-or-later
// Assisted flying: you say which way to go, this tilts Eagle with the same stick and descent-rate switch a pilot would use. Luminary's P66 stays in charge underneath.
import { V } from './sim.js';
const lim = (x, a) => Math.max(-a, Math.min(a, x));
/** The most it leans at height `alt` and sideways speed `sp`, as a slope; and the usual descent rate there. spot.js uses both to say where Eagle will come down. */
export const lean = (alt, sp) => alt > 60 ? Math.min(.9, .42 + Math.max(0, sp - 25) * .01) : alt > 12 ? .24 : .12;
export const sink = (alt, sp) => alt > 60 ? -lim(1.2 + alt * .022, 9) * Math.max(.1, 1 - Math.max(0, sp - Math.max(8, alt * .3)) / 20) : alt > 15 ? -2 : -.9;
export class Assist {
  constructor(sim) { this.sim = sim; this.t = 0; this.clicks = 0; }
  /** `f` and `r`: forward and right, -1 to 1. `d`: -1 hold height, +1 come down faster, 0 follow the usual profile. */
  step(dt, f, r, d) {
    const s = this.sim, st = s.status(), L = s.local(), g = this.guess?.(), alt = g ? Math.max(15, g.alt) : st.alt; if (s.landed) { s.stick = [0, 0, 0]; return; } if (s.contact && st.alt < .7) { s.sw.stop = true; s.stick = [0, 0, 0]; return; }
    // level forward and right, from where the windows point
    const z = s.C[2], zu = V.dot(z, L.u), F = V.unit(V.sub(z, V.mul(L.u, zu))), R = V.unit(V.sub(s.C[1], V.mul(L.u, V.dot(s.C[1], L.u)))), vg = V.sub(s.v, s.ground()), vf = V.dot(vg, F), vr = V.dot(vg, R);
    const top = lim(alt * .16 + 1.5, 16), coast = alt > 25 ? alt * .11 : 0; let wf = f > 0 ? Math.max(top, Math.min(vf, alt * .3)) : f ? -top : lim(vf, coast), wr = r ? r * top : lim(vr, coast * .25);
    // hands off and low: sidestep to clear ground (this.go comes from spot.js, metres forward and right)
    if (!f && !r && this.go && alt < 60 && alt > 2.5) { const L = Math.hypot(...this.go), v = Math.min(2.2, .4 + L * .15); wf = this.go[0] / L * v; wr = this.go[1] / L * v; }
    // wanted tilt, gentler near the ground
    const sp = Math.hypot(vf, vr), cap = lean(alt, sp), af = lim((wf - vf) * .32 / 1.62, cap), ar = lim((wr - vr) * .32 / 1.62, cap), W = V.unit(V.add(L.u, V.add(V.mul(F, af), V.mul(R, ar)))), by = V.dot(W, s.C[1]), bz = V.dot(W, s.C[2]), dz = x => Math.abs(x) < .02 ? 0 : x;
    s.stick = st.alt < 1 ? [0, 0, 0] : [0, dz(lim(-bz * 2, .6)), dz(lim(by * 2, .6))];
    // descent rate, half a second between clicks; wait near the ground until the sideways drift is gone
    this.t += dt; if (this.t < .5) return; this.t = 0; const drift = Math.hypot(vf, vr), hold = this.go && alt < 14 && d <= 0, base = sink(alt, d ? 0 : sp), w = d < 0 ? 0 : d > 0 && g ? -6 : (alt < 25 && drift > 1.0 || hold ? -.1 : base) * (d > 0 && alt > 15 ? 1.7 : 1);
    // each click asks for 1 ft/s; the engine takes seconds to follow, so steer by what was asked for, nudged slowly toward the measured rate
    this.cmd ??= st.vv; this.cmd += (st.vv - this.cmd) * .04;
    if (this.cmd < w - .17) { s.clickROD(true); this.cmd += .3048; } else if (this.cmd > w + .17) { s.clickROD(false); this.cmd -= .3048; }
  }
}
/** The turning rate, degrees a second, that Luminary flies for a stick deflection of 0 to 1: its own linear-plus-square law (P-AXIS RCS AUTOPILOT, 20 deg/s at full stick). */
export const stickRate = x => { const n = Math.round(Math.min(1, Math.abs(x)) * 42); return n * (4 * n + 46) / 8988 * 20; };
/**
 * Manual flying from keys or a touch stick. A key is only on or off, so this moves the stick as a hand would: a little at first, further while held.
 * A tap turns Eagle by about a degree; holding builds to about 5 degrees a second. `x` is [yaw, pitch, roll], each -1 to 1; a part push gives part of that.
 * `fast` allows about 12 degrees a second. The autopilot, the thrusters and the way Eagle moves are untouched.
 */
export class Hand {
  constructor() { this.t = [0, 0, 0]; this.was = [0, 0, 0]; }
  step(dt, x, fast) {
    return x.map((v, i) => {
      const s = Math.sign(v); if (!s || s !== this.was[i]) this.t[i] = 0; this.was[i] = s; if (!s) return 0; this.t[i] += dt;
      return s * (.16 + ((fast ? .75 : .45) - .16) * Math.abs(v) * Math.min(1, this.t[i] / 1.1));
    });
  }
}
