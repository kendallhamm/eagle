// SPDX-License-Identifier: GPL-2.0-or-later
// Where assisted flying will put Eagle down if you let go, and whether that ground is safe.
import { V } from './sim.js';
import { lean, sink } from './assist.js';
const lim = (x, a) => Math.max(-a, Math.min(a, x));
export class Spot {
  constructor(sim, moon) { this.s = sim; this.m = moon; this.p = null; this.grid = new Map(); for (const b of moon.boulders) if (b[2] > .45) { const k = (b[0] >> 4) + ',' + (b[1] >> 4); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(b); } }
  /** Safety of the ground at e, n: slope in degrees across the footpads, and the biggest rock under Eagle. bad is '', 'slope' or 'rocks'. */
  check(e, n, room = 5.4) {
    const h = this.m.height.bind(this.m), slope = Math.atan(Math.hypot(h(e + 4.4, n) - h(e - 4.4, n), h(e, n + 4.4) - h(e, n - 4.4)) / 8.8) * 57.3; let rock = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of this.grid.get(((e >> 4) + i) + ',' + ((n >> 4) + j)) || []) if (Math.hypot(b[0] - e, b[1] - n) < room + b[2] * .5) rock = Math.max(rock, b[2]);
    return { slope, rock, bad: rock ? 'rocks' : slope > 8 ? 'slope' : '' };
  }
  /** Level forward and right, as east and north parts. */
  axes() { const s = this.s, L = s.local(), z = s.C[2], F = V.unit(V.sub(z, V.mul(L.u, V.dot(z, L.u)))), f = [V.dot(F, L.e), V.dot(F, L.n)]; return { f, r: [f[1], -f[0]] }; }
  /** Plays the assisted descent forward with the stick released. */
  land() {
    const st = this.s.status(), { f, r } = this.axes(); let e = st.e, n = st.n, alt = st.alt, vv = st.vv, vf = st.ve * f[0] + st.vn * f[1], vr = st.ve * r[0] + st.vn * r[1]; const dt = .5;
    for (let i = 0; i < 400 && alt > 0; i++) {
      const c = alt > 25 ? alt * .11 : 0, sp = Math.hypot(vf, vr), cap = lean(alt, sp) * 1.62, base = sink(alt, sp), w = alt < 25 && sp > 1 ? -.1 : base;
      vf += lim((lim(vf, c) - vf) * .32, cap) * dt; vr += lim((lim(vr, c * .25) - vr) * .32, cap) * dt; vv += lim(w - vv, .61 * dt); const x = (vf * f[0] + vr * r[0]) * dt, y = (vf * f[1] + vr * r[1]) * dt; alt += vv * dt - (this.m.height(e + x, n + y) - this.m.height(e, n)); e += x; n += y;
    }
    return [e, n];
  }
  /** Call a few times a second. Returns { e, n, bad, go } where go is the way to the nearest safe ground, as [forward, right] in metres. */
  update() {
    const [e, n] = this.land(), q = this.check(e, n), tight = this.check(e, n, 7).bad, o = { e, n, ...q, go: null, tight }; if (!tight) this.to = null; else { const { f, r } = this.axes(), rel = t => { const x = t[0] - e, y = t[1] - n; return [x * f[0] + y * f[1], x * r[0] + y * r[1]]; };
      // stay with the safe place already chosen while it is still close, so the advice does not flip about
      if (this.to && Math.hypot(this.to[0] - e, this.to[1] - n) < 45) o.go = rel(this.to); else search: for (let d = 6; d <= 60; d += 6) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = Math.cos(a) * d, y = Math.sin(a) * d; if (!this.check(e + f[0] * x + r[0] * y, n + f[1] * x + r[1] * y, 8.5).bad) { o.go = [x, y]; this.to = [e + f[0] * x + r[0] * y, n + f[1] * x + r[1] * y]; break search; } } }
    return this.p = o;
  }
}
