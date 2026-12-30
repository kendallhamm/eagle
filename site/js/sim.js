// SPDX-License-Identifier: GPL-2.0-or-later
// Eagle's flight simulation. Everything inertial is in the frame of the guidance platform ("stable member", SM).
// Body axes: X up along the thrust line, Y right, Z forward (out of the windows). SI units; time is LGC clock seconds.
import { AGC, MCT } from './agc.js';
export const MU = 4.9027780e12, FT = 0.3048, DPS_MAX = 46706, LBF = 4.4482216;
const D = Math.PI / 180, WMOON = 2.6616995e-6;
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), unit: a => V.mul(a, 1 / V.len(a)),
  mv: (m, v) => m.map(r => V.dot(r, v)), tmv: (m, v) => [0, 1, 2].map(i => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2]),
  mm: (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j])),
  rot: (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return V.add(V.add(V.mul(v, c), V.mul(V.cross(k, v), s)), V.mul(k, V.dot(k, v) * (1 - c))); },
};
// SM -> body from the gimbal angles outer (X), inner (Y), middle (Z)
export function attitude(O, I, M) {
  const cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I), cM = Math.cos(M), sM = Math.sin(M);
  const r1 = [-sM * cI, cM, sM * sI], r2 = [sI, 0, cI];
  return [[cM * cI, sM, -cM * sI], V.add(V.mul(r1, cO), V.mul(r2, sO)), V.add(V.mul(r1, -sO), V.mul(r2, cO))];
}
export const gimbals = C => [Math.atan2(-C[2][1], C[1][1]), Math.atan2(-C[0][2], C[0][0]), Math.asin(Math.max(-1, Math.min(1, C[0][1])))];

const Q = 1.68, QUAD = { 1: [-Q, Q], 2: [-Q, -Q], 3: [Q, -Q], 4: [Q, Q] };
const PUSH = { U: [-1, 0, 0], D: [1, 0, 0], F: [0, 0, -1], A: [0, 0, 1], L: [0, 1, 0], R: [0, -1, 0] };
export const CH5 = ['4U', '4D', '3U', '3D', '2U', '2D', '1U', '1D'], CH6 = ['3A', '4F', '1F', '2A', '2L', '3R', '4R', '1L'];

// Descent engine specific impulse against throttle: Apollo 16 flight evaluation (MSC-07230 supplement 4), low end from Apollo 10's.
const ISP = [[.1306, 296.5], [.4816, 301.9], [.5375, 304.6], [.94, 306.3]], ispAt = f => { for (let i = 1; i < 4; i++) if (f < ISP[i][0] || i === 3) { const a = ISP[i - 1], b = ISP[i]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (f - a[0]) / (b[0] - a[0]))); } };
// Landing gear: footpad circle, and the crush loads and strokes of the honeycomb in the main struts (AAS 26-167 table 3, from TN D-6850).
export const GEAR = { rad: 4.242, down: 3.6, soft: 20017, hard: 42358, s1: .254, s2: .812, k: 1.5e5, c: 2.3e4, mu: .4, soil: 1500 * .94, probe: 1.7 };
const PADS = [[-GEAR.down, 0, GEAR.rad], [-GEAR.down, GEAR.rad, 0], [-GEAR.down, 0, -GEAR.rad], [-GEAR.down, -GEAR.rad, 0]]; // forward (ladder), right, aft, left

export class Sim {
  constructor(agc) {
    this.agc = agc; this.dt = 0.005; this.acc = [0, 0, 0]; this.pipa = [0, 0, 0]; this.w = [0, 0, 0]; this.trim = [0, 0];
    this.thr = 0; this.cmd = 0; this.engine = false; this.stepRem = 0; this.gs = [1, 1]; this.radarT = -1; this.lrPos = 1; this.lrDrive = 0;
    this.sw = { arm: true, autoThrottle: true, mode: 'auto', guid: 'pgns', display: 'pgns', stop: false }; this.stick = [0, 0, 0]; this.lpd = [0, 0]; this.rod = 0;
    this.inCh = {}; this.ind = { alt: 0, rate: 0, t: -1, x: 0, y: 0 }; this.landed = false; this.contact = false; this.height = () => 0; this.events = [];
    this.dsc = 8248.2 - 121.6; /* loaded, less the descent orbit burn: Apollo 11 mission report table A-I */ this.asc = 2376.1 + 2127.26 + 2301.57 + 2376.1 - 2376.1; this.rcs = 287 * .82; this.jetTime = 0;
  }
  sp(a) { const w = this.agc.E[a] & 0x7fff; return w & 0x4000 ? -(w ^ 0x7fff) : w; }
  dp(a) { return (this.sp(a) + this.sp(a + 1) / 16384) / 16384; }
  vec(a, s) { return [this.dp(a) * s, this.dp(a + 2) * s, this.dp(a + 4) * s]; }
  secs(a) { return (this.sp(a) * 16384 + this.sp(a + 1)) / 100; }
  get time() { return this.secs(0o24); }
  get mass() { return this.asc + this.dsc + this.rcs; }

  /** Load a saved erasable memory, take the truth state from the computer's own trajectory, and restart the computer into it. */
  restore(save) {
    const a = this.agc, E = a.E;
    for (const [k, v] of save.E) if (k > 7) E[k] = v;
    // The saved memory holds the accelerometer and gyro calibration of NASSP's imperfect platform; ours is ideal.
    for (let k = 0o1452; k <= 0o1457 + 0o11; k++) E[3 * 256 + k - 0o1400] = 0;
    const ad = (b, o) => b * 256 + o - 0o1400, T0 = this.time, tet = this.secs(ad(3, 0o1516));
    let r = this.vec(ad(3, 0o1502), 2 ** 27), v = this.vec(ad(3, 0o1510), 3200);
    const M = [0, 6, 12].map(i => this.vec(ad(3, 0o1733) + i, 2)), g = p => V.mul(p, -MU / V.len(p) ** 3);
    const n = 2000, h = (T0 - tet) / n;
    for (let i = 0; i < n; i++) { const vh = V.add(v, V.mul(g(r), h / 2)); r = V.add(r, V.mul(vh, h)); v = V.add(vh, V.mul(g(r), h / 2)); }
    this.M = M; this.r = V.mv(M, r); this.v = V.mv(M, v);
    this.pole = V.mv(M, [Math.sin(1.54 * D) * 0, -Math.sin(24.9 * D), Math.cos(24.9 * D)]);
    this.site0 = this.vec(ad(7, 0o1634), 2 ** 24); this.tland = this.secs(ad(7, 0o1624)); // LAND is valid at TPIP, not TLAND
     this.R0 = V.len(this.site0);
    const wm = this.vec(ad(4, 0o1724), 1); if (V.len(wm) > 0) this.pole = V.unit(wm);
    // Columbia, from the computer's own copy of its orbit (RCVCSM, VCVCSM, TETCSM), in the same frame as Eagle
    const full = (a, k, b, j) => V.mv(M, V.add(this.vec(ad(3, a), k), this.vec(ad(3, b), j))); // ideal path plus the computer's correction to it (DELTACSM, NUVCSM)
    this.csm = { r: full(0o1606, 2 ** 27, 0o1572, 2 ** 18), v: full(0o1614, 3200, 0o1600, 50), t: this.secs(ad(3, 0o1570)) };
    this.C = attitude(...[0, 1, 2].map(i => (E[0o32 + i] & 0x7fff) * Math.PI / 16384));
    this.t = T0; this.inputs(true);
  }
  site(t = this.t) { return V.rot(this.site0, this.pole, WMOON * (t - this.tland)); }
  /** Local frame at the landing site: up, north, east (unit vectors in SM). */
  local(t = this.t) { const u = V.unit(this.site(t)), e = V.unit(V.cross(this.pole, u)); return { u, e, n: V.cross(u, e) }; }
  /** Position relative to the site: height above the site sphere, metres east, metres north. */
  where() {
    const L = this.local(), R = V.len(this.r), u = V.mul(this.r, 1 / R);
    return { h: R - this.R0, e: Math.atan2(V.dot(u, L.e), V.dot(u, L.u)) * this.R0, n: Math.asin(V.dot(u, L.n)) * this.R0 };
  }
  ground(r = this.r) { return V.mul(V.cross(this.pole, r), WMOON); }

  inputs(force) {
    const s = this.sw, k = this.stick, set = (ch, low) => { let v = 0x7fff; for (const b of low) v &= ~(1 << (b - 1)); if (force || this.inCh[ch] !== v) { this.inCh[ch] = v; this.agc.write(ch, v); } };
    set(0o30, [...(this.staged ? [] : [2]), 9, 15, ...(s.display === 'pgns' ? [6] : []), ...(s.arm ? [3] : []), ...(s.autoThrottle ? [5] : []), ...(s.guid === 'pgns' ? [10] : []), ...(s.abort ? [1] : []), ...(s.abortStage ? [4] : [])]);
    set(0o31, [...(this.lpd[0] > 0 ? [1] : this.lpd[0] < 0 ? [2] : []), ...(this.lpd[1] > 0 ? [5] : this.lpd[1] < 0 ? [6] : []),
      ...(s.mode === 'hold' ? [13] : s.mode === 'auto' ? [14] : []), ...(k.some(x => x) ? [15] : []), ...(this.ttca || []).flatMap((x, i) => x > 0 ? [7 + 2 * i] : x < 0 ? [8 + 2 * i] : [])]);
    set(0o32, [...(this.pro ? [14] : [])]);
    const g = this.lr || {};
    set(0o33, [...(g.range ? [5] : []), ...(this.lrPos === 1 ? [6] : this.lrPos === 2 ? [7] : []), ...(g.vel ? [8] : []), ...(g.low ? [9] : [])]);
    set(0o16, this.rod > 0 ? [] : []); // rate-of-descent clicks are sent by clickROD(): channel 16 is active high
  }
  clickROD(up) { this.agc.write(0o16, up ? 0x20 : 0x40); this.rodClear = 20; this.agc.ireq(6); }
  press(k) { if (k === 'P') { this.pro = true; this.proT = 40; } else this.agc.key(k); }

  /** ABORT: tells the computer to fly back to orbit on the descent engine (P70). */
  abort() { if (this.landed || this.sw.abort) return false; this.sw.abort = true; this.events.push([this.t, 'ABORT']); return true; }
  /** ABORT STAGE: cuts the descent engine, fires the bolts, and hands the ascent engine to P71. */
  abortStage() {
    if (this.landed && !this.armAscent || this.staged) return false; const u = V.tmv(this.C, [1, 0, 0]);
    this.sw.abortStage = this.staged = true; this.stagedAt = this.t; this.left = { r: [...this.r], v: [...this.v], dsc: this.dsc }; this.dsc = 0; this.asc = 2376.1 + 2301.57; this.aps = 2301.57; this.thr = 0; this.trim = [0, 0]; this.v = V.add(this.v, V.mul(u, .3)); this.events.push([this.t, 'STAGING']); return true;
  }
  /** Low and high points of the present orbit, metres above the landing site's radius. */
  orbit() { const r = V.len(this.r), v2 = V.dot(this.v, this.v), a = 1 / (2 / r - v2 / MU), h = V.len(V.cross(this.r, this.v)), e = Math.sqrt(Math.max(0, 1 - h * h / (MU * a))); return { lo: a * (1 - e) - this.R0, hi: a * (1 + e) - this.R0 }; }

  /** Columbia's position and velocity at time t (two-body orbit). */
  columbia(t = this.t) {
    const N = this.track ||= [this.csm], k = Math.max(0, Math.floor((t - this.csm.t) / 60)); while (N.length <= k) N.push(this.fly(N[N.length - 1], 60)); return this.orbitAt(N[k], t);
  }
  /** Gravity of the uneven Moon, as Luminary's OBLATE routine has it: J2, J3, J22 and C31. Vectors in the computer's stable-member frame. */
  gravity(r, t) {
    const R = V.len(r), u = V.mul(r, 1 / R), k = this.pole, s0 = V.unit(V.sub(this.site(t), V.mul(k, V.dot(this.site(t), k)))), x = V.rot(s0, k, -23.473 * D), y = V.cross(k, x), X = V.dot(u, x), Y = V.dot(u, y), s = V.dot(u, k), R4 = R ** 4;
    const c2 = 3.067493316e21 / R4, c3 = -176236.02 * 3.067493316e21 / (R4 * R), c22 = this.sp(0o1352) / 16384 * 2 ** 58 * 1e4 / R4, c31 = this.sp(0o1353) / 16384 * 2 ** 78 * 1e4 / (R4 * R), q = 5 * s * s - 1;
    const U = -MU / (R * R) + c2 * 1.5 * q + c3 * 2.5 * (7 * s ** 3 - 3 * s) + c22 * 5 * (Y * Y - X * X) + c31 * 5 * X * (1 - 7 * s * s), P = -c2 * 3 * s - c3 * 1.5 * q + c31 * 10 * X * s, A = c22 * 2 * X + c31 * q, B = -c22 * 2 * Y;
    return [0, 1, 2].map(i => u[i] * U + k[i] * P + x[i] * A + y[i] * B);
  }
  /** Carries a free-flying state forward by dt seconds (fourth-order Runge-Kutta, 10 s steps). */
  fly(s, dt) {
    let { r, v, t } = s; const n = Math.max(1, Math.ceil(Math.abs(dt) / 10)), h = dt / n, at = (a, b, k) => V.add(a, V.mul(b, k));
    for (let i = 0; i < n; i++) { const a1 = this.gravity(r, t), v2 = at(v, a1, h / 2), a2 = this.gravity(at(r, v, h / 2), t + h / 2), v3 = at(v, a2, h / 2), a3 = this.gravity(at(r, v2, h / 2), t + h / 2), v4 = at(v, a3, h), a4 = this.gravity(at(r, v3, h), t + h); r = at(r, V.add(V.add(v, V.mul(V.add(v2, v3), 2)), v4), h / 6); v = at(v, V.add(V.add(a1, V.mul(V.add(a2, a3), 2)), a4), h / 6); t += h; }
    return { r, v, t };
  }
  orbitAt(c, t) {
    const R = V.len(c.r), a = 1 / (2 / R - V.dot(c.v, c.v) / MU), n = Math.sqrt(MU / a ** 3), s = V.dot(c.r, c.v) / Math.sqrt(MU * a), k = 1 - R / a, dt = t - c.t; let x = n * dt;
    for (let i = 0; i < 12; i++) x -= (x - k * Math.sin(x) + s * (1 - Math.cos(x)) - n * dt) / (1 - k * Math.cos(x) + s * Math.sin(x));
    const f = 1 - a / R * (1 - Math.cos(x)), g = dt - (x - Math.sin(x)) / n, r = V.add(V.mul(c.r, f), V.mul(c.v, g)), q = V.len(r), fd = -Math.sqrt(MU * a) / (q * R) * Math.sin(x), gd = 1 - a / q * (1 - Math.cos(x));
    return { r, v: V.add(V.mul(c.r, fd), V.mul(c.v, gd)) };
  }
  /** Columbia's own thrusters: changes its velocity by dv, m/s. */
  kick(dv) { const c = this.columbia(); this.csm = { r: c.r, v: V.add(c.v, dv), t: this.t }; this.track = null; }
  /** How far Columbia is ahead of a point along its own orbit, degrees from -180 to 180. */
  lead(t = this.t, from = this.landed ? this.site(t) : this.r) { const c = this.columbia(t), h = V.unit(V.cross(c.r, c.v)), p = V.unit(V.sub(from, V.mul(h, V.dot(from, h)))), q = V.unit(c.r); return Math.atan2(V.dot(V.cross(p, q), h), V.dot(p, q)) / D; }
  /** Next lift-off time, at least `min` seconds away, that puts Eagle behind and below Columbia for the rendezvous. */
  window(min = 200, want = 4.3) { let t = Math.ceil(this.t + min), a = this.lead(t) - want; for (let i = 0; i < 9000; i++) { const b = this.lead(++t) - want; if (a < 0 && b >= 0 && b < 5) return t; a = b; } return Math.ceil(this.t + min); }
  /** Lets time pass in free flight, engine off and the computer idle in P00. */
  coast(dt) {
    if (this.landed || this.engine || dt <= 0) return; const s = this.fly({ r: this.r, v: this.v, t: this.t }, dt), E = this.agc.E, cs = Math.round((this.time + dt) * 100);
    E[0o24] = Math.floor(cs / 16384); E[0o25] = cs % 16384; this.t += dt; this.r = s.r; this.v = s.v;
  }
  /** Continues from a saved moment (tools/orbit_save.py): the computer's whole memory plus the spacecraft's state. */
  resume(mem, st) { const a = this.agc; a.load_(mem); a.ptr = st.ptr; a._e = null; a.ch = { ...st.ch }; Object.assign(a.d, st.d); a.sg = st.sg.map(x => [...x]); a.dig = st.dig.map(x => [...x]); Object.assign(this, structuredClone(st.sim)); this.inputs(true); }
  /** Lets time pass on the surface. Only while the computer is idle in P00: its clock is moved, and Eagle turns with the Moon. */
  wait(dt) {
    if (!this.landed || dt <= 0) return; const E = this.agc.E, cs = Math.round((this.time + dt) * 100), th = WMOON * dt; E[0o24] = Math.floor(cs / 16384); E[0o25] = cs % 16384;
    this.t += dt; this.r = V.rot(this.r, this.pole, th); this.v = this.ground(); this.C = this.C.map(x => V.rot(x, this.pole, th));
  }

  radar() {
    const b = -(this.lrPos === 1 ? 24 : this.lrPos === 2 ? 0 : 24 - this.lrDrive * 24) * D, al = -6 * D, cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(al), sa = Math.sin(al);
    const X = [cb, sa * sb, -sb * ca], Y = [0, ca, sa], Z = [sb, -sa * cb, cb * ca];
    const A = [-Math.cos(20.38 * D), 0, -Math.sin(20.38 * D)], beam = V.add(V.add(V.mul(X, A[0]), V.mul(Y, A[1])), V.mul(Z, A[2]));
    const bs = V.tmv(this.C, beam), u = V.unit(this.r), c = -V.dot(bs, u), w = this.where();
    const alt = w.h - this.height(w.e, w.n) - 3;
    const range = c > 0.05 ? alt / c / FT : 1e6, vb = V.mv(this.C, V.sub(this.v, this.ground()));
    const was = this.lr || {}, ok = range > 10 && range < (was.range ? 50000 : 44000); // first locked on at slant ranges of 44,000 and 28,000 ft in 1969 (mission report 9.11)
    this.lr = { range: ok && range, vel: ok && range < (was.vel ? 32000 : 28000), low: ok && range < 2500, r: range, v: [V.dot(vb, X) / FT, V.dot(vb, Y) / FT, V.dot(vb, Z) / FT] };
  }
  radarReply(sel) {
    // Channel 13 bits 1-3 choose the reading: 4 = X velocity, 5 = Y, 6 = Z, 7 = range (LR); lower codes are the rendezvous radar.
    const L = this.lr, a = (sel & 1) << 2 | (sel & 2) | (sel & 4) >> 2; let n = 0;
    if (a === 4 || sel === 0b100) n = 12288 - L.v[0] / 0.643966;
    if (sel === 0b101) n = 0; this.lastSel = sel;
    const code = sel;
    if (code === 4) n = 12288 - L.v[0] / 0.643966; else if (code === 5) n = 12288 + L.v[1] / 1.211975;
    else if (code === 6) n = 12288 + L.v[2] / 0.866807; else if (code === 7) n = L.r < 2500 ? L.r / 1.079 : Math.min(L.r / 5.395, 32767);
    this.agc.E[0o46] = Math.max(0, Math.round(n)) & 0x7fff;
  }

  step() {
    const a = this.agc, E = a.E, dt = this.dt;
    // --- computer
    // The rendezvous radar's angle counters flicker because its power is out of phase; each pulse costs the computer a memory cycle (the cause of 1202).
    if (this.steal) for (this.sk = (this.sk || 0) + this.steal * dt; this.sk >= 1; this.sk--) { const q = this.sq = (this.sq || 0) + 1; a.x.packet_write(0x80 | 0o35, q & 1 ? 1 : 3); a.x.packet_write(0x80 | 0o36, q & 2 ? 1 : 3); }
    const m = dt / MCT + this.stepRem, n = Math.floor(m); this.stepRem = m - n; a.step(n);
    if (this.pro && --this.proT <= 0) this.pro = false;
    if (this.rodClear && !--this.rodClear) a.write(0o16, 0);
    const c5 = a.ch[5] || 0, c6 = a.ch[6] || 0, c11 = a.ch[0o11] || 0, c12 = a.ch[0o12] || 0, c14 = a.chan(0o14), c13 = a.chan(0o13);
    if (c13 & 8) { if (this.radarT < 0) this.radarT = 0.09; else if ((this.radarT -= dt) <= 0) { this.radar(); this.radarReply(c13 & 7); a.setChan(0o13, c13 & ~8); a.ireq(9); this.radarT = -1; } } else this.radarT = -1;
    if ((c13 & 0x180) === 0x180) { const k = this.stick, put = (r, x) => { const n = Math.round(Math.max(-1, Math.min(1, x)) * 42); E[r] = n < 0 ? -n ^ 0x7fff : n; }; put(0o42, k[1]); put(0o43, k[0]); put(0o44, k[2]); a.setChan(0o13, a.chan(0o13) & ~0x180); }
    // throttle: the computer's pulses go out at 3,200 a second (FRATE in its throttle routine), not all at once; the actuator stops at either end
    if (c14 & 8) { const p = this.sp(0o55); if (p) { this.pulses = (this.pulses || 0) + p; E[0o55] = 0x7fff; } }
    if (this.pulses) { const q = Math.max(-3200 * dt, Math.min(3200 * dt, this.pulses)); this.pulses -= q; this.cmd = Math.max(0, Math.min(3428, this.cmd + q)); }
    // landing displays: one register carries altitude (2.345 ft a bit) or, with bit 2 set, its rate (0.5 ft/s a bit, sign bit = climbing)
    if (c14 & 4) { const x = E[0o60] & 0x7fff; if (c14 & 2) this.ind.rate = (x & 0x4000 ? x & 0x3fff : -x) * .5; else this.ind.alt = x * 2.345; this.ind.t = this.t; a.setChan(0o14, a.chan(0o14) & ~4); }
    // cross-pointers: steps of 0.5571 ft/s into the two rendezvous-radar error counters
    if (!(c12 & 2)) this.ind.x = this.ind.y = 0; if (c14 & 0xc00) { for (const [bit, reg, k] of [[0x800, 0o53, 'y'], [0x400, 0o54, 'x']]) if (c14 & bit) { this.ind[k] = Math.max(-384, Math.min(384, this.ind[k] + this.sp(reg))); E[reg] = 0; } a.setChan(0o14, a.chan(0o14) & ~0xc00); }
    if (c12 & 0x1000 && this.lrPos !== 2) { this.lrPos = 0; this.lrDrive += dt / 10; if (this.lrDrive >= 1) this.lrPos = 2; }
    // --- engine
    if (this.landed && this.armAscent && (c11 & 0x1000) && !(c11 & 0x2000)) { this.abortStage(); this.landed = false; this.lifted = true; this.events.push([this.t, 'LIFT-OFF']); }
    const on = (c11 & 0x1000) && !(c11 & 0x2000) && this.sw.arm && !this.sw.stop && (this.staged ? this.aps > 0 && this.t - this.stagedAt > .4 : this.dsc > 0);
    if (on !== this.engine) { this.engine = on; this.events.push([this.t, on ? 'ENGINE ON' : 'ENGINE OFF']); if (on) this.cmd = this.pulses = 0; }
    const target = on ? Math.min(0.94, 0.1 + (this.sw.autoThrottle ? this.cmd * 12.534 / DPS_MAX : 0) + (this.manThr || 0)) : 0;
    this.thr += (target - this.thr) * Math.min(1, dt / (on ? .075 : .4) /* measured engine lag .075 s (Eyles 2004) */); if (this.thr < 0.002) this.thr = 0;
    if (this.staged) this.thr = on ? 1 : 0; // the ascent engine has no throttle and no gimbal: 3,500 lbf or nothing
    const T = this.staged ? this.thr * 15569 : this.thr * DPS_MAX, f = this.thr, isp = ispAt(f);
    if (T && this.staged) { const b = Math.min(this.aps, T / (311 * 9.80665) * dt); this.aps -= b; this.asc -= b; } else if (T) this.dsc = Math.max(0, this.dsc - T / (isp * 9.80665) * dt);
    const rate = 0.2 * D * dt, lim = 6 * D;
    this.trim[0] = Math.max(-lim, Math.min(lim, this.trim[0] + (c12 & 0x100 ? rate : c12 & 0x200 ? -rate : 0)));
    this.trim[1] = Math.max(-lim, Math.min(lim, this.trim[1] + (c12 & 0x400 ? rate : c12 & 0x800 ? -rate : 0)));
    // --- forces and torques in body axes
    const mass = this.mass, k = Math.max(0, Math.min(1.05, (mass - 7327) / 7823)), L = this.staged ? 0 : 2.4384 * (.155044 + .0410511917 / (mass / 65536 - .025233)) /* gimbal to centre of mass, the computer's own curve */, xq = this.staged ? .08 : 1.03 + .68 * k, ka = Math.max(0, Math.min(1, (mass - 2400) / 2500));
    const I = this.staged ? [4300 + 4700 * ka, 3700 + 900 * ka, 2900 + 5100 * ka] : [17059 + 14776 * k, 18530 + 16691 * k, 21969 + 13107 * k] /* mission report table A-I, landing to ignition */;
    let F = [T * Math.cos(this.trim[0]) * Math.cos(this.trim[1]), T * Math.sin(this.trim[1]), -T * Math.sin(this.trim[0])];
    let N = [0, L * -F[2] * this.gs[0], L * F[1] * this.gs[1]];
    this.jets = 0;
    if (this.rcs > 0) for (const [w, names] of [[c5, CH5], [c6, CH6]]) if (w & 255) for (let i = 0; i < 8; i++) if (w >> i & 1) {
      const q = QUAD[names[i][0]], p = V.mul(PUSH[names[i][1]], 100 * LBF); F = V.add(F, p); N = V.add(N, V.cross([xq, q[0], q[1]], p)); this.jets++;
    }
    if (this.jets) { this.rcs = Math.max(0, this.rcs - this.jets * .163 * dt); this.jetTime += this.jets * dt; }
    // --- motion
    const w = this.w; if (this.landed && !this.settled) { const g = this.gear(); F = V.add(F, g[0]); N = V.add(N, g[1]); }
    if (!this.landed || !this.settled) {
      this.w = [w[0] + (N[0] + (I[1] - I[2]) * w[1] * w[2]) / I[0] * dt, w[1] + (N[1] + (I[2] - I[0]) * w[2] * w[0]) / I[1] * dt, w[2] + (N[2] + (I[0] - I[1]) * w[0] * w[1]) / I[2] * dt];
      const W = V.mul(this.w, dt), th = V.len(W);
      if (th > 1e-12) { const ax = V.mul(W, 1 / th); this.C = [0, 1, 2].map(j => V.rot([this.C[0][j], this.C[1][j], this.C[2][j]], ax, -th)); this.C = [0, 1, 2].map(i => [this.C[0][i], this.C[1][i], this.C[2][i]]); }
      const ns = V.mul(V.tmv(this.C, F), 1 / mass), R = V.len(this.r), gr = this.uneven ? this.gravity(this.r, this.t) : V.mul(this.r, -MU / (R * R * R));
      this.v = V.add(this.v, V.mul(V.add(ns, gr), dt)); this.r = V.add(this.r, V.mul(this.v, dt)); this.sense(ns);
      this.accel = ns;
    } else {
      const gr = V.mul(this.r, MU / V.len(this.r) ** 3); this.v = this.ground(); this.r = V.add(this.r, V.mul(this.v, dt)); this.sense(gr); this.w = V.mul(this.w, .98);
    }
    this.t += dt;
    if ((this.tick = (this.tick || 0) + 1) % 20 === 0) {
      this.radar(); const h = this.alt(); this.C = this.ortho(this.C);
      if (!this.contact && h < 3 && (this.staged ? h : this.lowest(true)) < (this.staged ? 1.73 : GEAR.probe)) { this.contact = true; this.events.push([this.t, 'CONTACT LIGHT']); }
      if (this.landed && !this.settled) this.rest();
      if (!this.landed && this.staged && h <= .02 && !(this.lifted && this.t - this.stagedAt < 5)) { this.touchdown(); this.settled = true; }
    }
    if (!this.landed && !this.staged && this.contact && this.tick % 2 === 0 && this.lowest() <= 0) this.touchdown();
    this.inputs();
  }
  /** First ground contact: remembers how Eagle came down. From here the landing gear carries it until it is `settled`. */
  touchdown() {
    this.landed = true; this.settled = false; this.crush = [0, 0, 0, 0]; const vg = V.sub(this.v, this.ground()), u = V.unit(this.r), vv = V.dot(vg, u);
    this.touch = { vv, vh: V.len(V.sub(vg, V.mul(u, vv))), ...this.where(), tilt: Math.acos(V.dot(this.C[0], u)) / D, t: this.t, w: V.len(this.w) / D }; this.events.push([this.t, 'TOUCHDOWN']); if (vv < -9) { this.settled = true; Object.assign(this.touch, { rest: this.touch.tilt, crush: GEAR.s2 + .01, fell: false, broke: true, secs: 0 }); } // a crash: nothing left to stand on
    // the picture normally tilts a landed Eagle to match the ground; here the gear has done that, so it gets "no change"
    const s = this; if (!this.staged) this.set = { tilt: { x: 0, y: 0, z: 0, w: 1, _x: 0, _y: 0, _z: 0, _w: 1 }, get h() { return s.where().h - 3.6; } };
  }
  /** Where a footpad is: offset from the centre of mass (guidance frame), east, north, height above the ground there. */
  pad(p, w = this.where(), L = this.local(), u = V.unit(this.r)) { const q = V.tmv(this.C, p), e = w.e + V.dot(q, L.e), n = w.n + V.dot(q, L.n); return { q, e, n, h: w.h + V.dot(q, u) - this.height(e, n) }; }
  /** Height of the lowest footpad; with `probes`, only the three that carry a contact probe (the ladder leg has none). */
  lowest(probes) { const w = this.where(), L = this.local(), u = V.unit(this.r); return Math.min(...PADS.slice(probes ? 1 : 0).map(p => this.pad(p, w, L, u).h)); }
  /** Force and torque from the four legs, body axes: springy soil, honeycomb that crushes and stays crushed, sliding friction. */
  gear() {
    const G = GEAR, w = this.where(), L = this.local(), u = V.unit(this.r), vg = V.sub(this.v, this.ground()); let F = [0, 0, 0], N = [0, 0, 0];
    PADS.forEach((p, i) => {
      const a = this.pad(p, w, L, u); if (a.h >= 0) return; const H = this.height, ge = (H(a.e + 1, a.n) - H(a.e - 1, a.n)) / 2, gn = (H(a.e, a.n + 1) - H(a.e, a.n - 1)) / 2, m = V.unit(V.sub(u, V.add(V.mul(L.e, ge), V.mul(L.n, gn))));
      const d = -a.h * V.dot(m, u), e = d - this.crush[i]; if (e <= 0) return; const v = V.add(vg, V.tmv(this.C, V.cross(this.w, p))), vn = V.dot(v, m), cap = this.crush[i] < G.s1 ? G.soft : this.crush[i] < G.s2 ? G.hard : 1e9;
      let f = Math.max(0, G.k * e - G.c * vn); if (f > cap) { f = cap; this.crush[i] = Math.max(this.crush[i], Math.min(G.s2 + .001, d - cap / G.k)); }
      const s = V.sub(v, V.mul(m, vn)), q = V.len(s), dig = G.soil * Math.min(.3, .05 + e) * q /* a pad moving fast has to push the soil out of its way */, b = V.mv(this.C, V.add(V.mul(m, f), V.mul(s, -G.mu * f / Math.max(.08, q) - dig))); F = V.add(F, b); N = V.add(N, V.cross(p, b));
    });
    return [F, N];
  }
  /** Ten times a second after touchdown: at rest, still moving, or gone over? */
  rest() {
    const u = V.unit(this.r), tilt = Math.acos(Math.max(-1, Math.min(1, V.dot(this.C[0], u)))) / D, vg = V.sub(this.v, this.ground()), o = this.touch, w = this.where(), still = V.len(vg) < .05 && V.len(this.w) < .8 * D && !this.engine; this.still = still ? (this.still || 0) + 1 : 0; const over = tilt > 60;
    o.slide = Math.max(o.slide || 0, Math.hypot(w.e - o.e, w.n - o.n)); o.most = Math.max(o.most || 0, tilt);
    if (over || this.still >= 5 || this.t - o.t > 20) { this.settled = true; Object.assign(o, { rest: tilt, crush: Math.max(...this.crush), fell: over, broke: Math.max(...this.crush) > GEAR.s2, secs: this.t - o.t }); this.events.push([this.t, over ? 'TIPPED OVER' : 'AT REST']); }
  }
  /** Height of the footpads above the ground; the centre of mass rides about 3.6 m above them. */
  alt() { const w = this.where(); return w.h - this.height(w.e, w.n) - 3.6; }
  sense(ns) {
    const E = this.agc.E;
    for (let i = 0; i < 3; i++) {
      this.pipa[i] += ns[i] * this.dt / 0.01; const n = Math.trunc(this.pipa[i]);
      if (n) { this.pipa[i] -= n; const x = this.sp(0o37 + i) + n; E[0o37 + i] = x < 0 ? -x ^ 0x7fff : x; }
    }
    const G = gimbals(this.C); this.G = G;
    for (let i = 0; i < 3; i++) E[0o32 + i] = Math.round(G[i] * 16384 / Math.PI) & 0x7fff;
  }
  ortho(C) { const x = V.unit(C[0]), z = V.unit(V.cross(x, C[1])); return [x, V.cross(z, x), z]; }
  status() {
    const w = this.where(), u = V.unit(this.r), vg = V.sub(this.v, this.ground()), vv = V.dot(vg, u), L = this.local();
    return { t: this.t, h: w.h, alt: this.alt(), e: w.e, n: w.n, vv, vh: V.len(V.sub(vg, V.mul(u, vv))), ve: V.dot(vg, L.e), vn: V.dot(vg, L.n), thr: this.thr, dsc: this.dsc, pitch: Math.acos(V.dot(this.C[0], u)) / D, w: V.len(this.w) / D, G: this.G?.map(x => ((x / D) + 360) % 360), rcs: this.rcs, staged: this.staged, aps: this.aps };
  }
}
