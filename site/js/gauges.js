// SPDX-License-Identifier: GPL-2.0-or-later
// The system gauges: thruster propellant, tank pressures and temperatures, cabin air, oxygen, water, batteries.
// Pivots, travel and knob positions: NASSP (lemvc.cpp, lempanel.cpp). Readings are chosen to sit inside the ranges the crew
// placards print beside each knob, and follow the simulation where it has the quantity (propellant used, staging, thruster fuel).
const D = Math.PI / 180, A = [.7887, -1.8224], B = [.6710, -1.8063], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// needle: [pivot, reading at the bottom, reading at the top, travel in degrees]. The two groups whose zero is printed higher travel less.
const N = {
  LMRCSATempInd: [A, 20, 120, 38.6], LMRCSBTempInd: [A, 20, 120, 38.6], LMRCSAPressInd: [A, 0, 400, 33.5], LMRCSBPressInd: [A, 0, 400, 33.5], LMRCSAQtyInd: [A, 0, 100, 32], LMRCSBQtyInd: [A, 0, 100, 32],
  LMSuitTempMeter: [A, 40, 100, 38.6], LMCabinTempMeter: [A, 40, 100, 38.6], LMSuitPressMeter: [A, 0, 10, 38.6], LMCabinPressMeter: [A, 0, 10, 38.6],
  LMGlycolTempMeter: [B, 0, 80, 38.6], LMGlycolPressMeter: [B, 0, 80, 38.6], LMOxygenQtyMeter: [B, 0, 100, 38.6], LMWaterQtyMeter: [B, 0, 100, 38.6], LMCO2Meter: [A, 0, 1, 38.6], TempMonitorInd: [[.179865, -1.699588], -100, 200, 35.8],
  MainFuelTempInd: [null, 40, 100, 38.6], MainOxidizerTempInd: [null, 40, 100, 38.6], MainFuelPressInd: [null, 0, 300, 38.6], MainOxidizerPressInd: [null, 0, 300, 38.6]
};
const P3 = [0, .577158, .816632], P14 = [-.64145, .767165, 0], DIAL = { RadarSignalStrengthMeter: [P3, 0, 5], EPSDCVoltMeter: [P14, 19, 42], EPSDCAmMeter: [P14, 0, 120], Panel12SignalStrengthMeter: [P14, 0, 100] };
/** Knobs with real detents: compass angles and the position the crew has them in. */
export const KNOB = { PressRegAValve: [[0, 270, 180, 90], 1], PressRegBValve: [[0, 270, 180, 90], 1], CabinRepressValveSwitch: [[0, 90, 180], 1], HeliumMonRotary: [[285, 315, 344, 16, 45, 75, 106], 2], TempPressMonRotary: [[345, 17, 45, 74], 0], QtyMonRotary: [[343, 16, 45, 75], 1], TestMonitorRotary: [[317, 345, 15, 43, 72, 105], 0], TempMonitorRotary: [[317, 345, 16, 44, 73, 105, 134], 2], EPSMonitorSelectRotary: [[210, 240, 270, 300, 330, 0, 30, 60, 90, 120], 1] };
const turn = d => -(d > 180 ? d - 360 : d) * D;
export class Gauges {
  constructor(ins, V) { this.ins = ins; this.V = V; this.at = {};
    for (const [k, [det, at]] of Object.entries(KNOB)) { const o = ins.ctl[k]; if (!o?.meshes) continue; o.det = det; o.pos = at; o.goal = turn(det[at]); ins.moving.push(o); }
    ins.set('QTYMonSwitch', 2); ins.set('TempPressMonSwitch', 1); }
  /** One click of a knob; stops at the ends. */
  click(o, dir) { o.pos = /Press/.test(o.name) && !/Mon/.test(o.name) ? (o.pos + dir + o.det.length) % o.det.length : clamp(o.pos + dir, 0, o.det.length - 1); /* a tap only turns one way, so the oxygen valves go around */ o.goal = turn(o.det[o.pos]); this.ins.moving.push(o); }
  pos(k) { return this.ins.ctl[k]?.pos ?? 0; }
  knob(k, p) { const o = this.ins.ctl[k]; if (o?.det) this.click(o, p - o.pos); }
  read(s) {
    const hr = (s.t - 369645) / 3600, u = 1 - s.dsc / 8248.2, a = s.staged ? 1 - s.aps / 2301.57 : 0, q = 100 * s.rcs / 287, w = Math.sin(s.t * .013), w2 = Math.sin(s.t * .0071 + 1), des = !s.staged;
    const tp = this.pos('TempPressMonSwitch'), tank = tp === 2 ? [70, 69, 184, 184] : des ? this.ins.tankPress ? [71, 70, this.ins.tankPress + 3, this.ins.tankPress + 2] : [71, 70, 247, 246] : [40, 40, 0, 0];   // ASC, DES 1, DES 2: the descent lines are cut at staging
    const rp = this.pos('TempPressMonRotary'), he = (3050 - 1900 * (1 - q / 100)) / 10, r = rp === 0 ? [70, 71, he, he - 4] : rp === 1 ? [69, 70, 183, 182] : [20, 20, 181, 181]; // the pipes have no thermometer: the pointers rest on the lowest mark
    const qp = this.pos('QtyMonRotary'), res = qp === 0 ? [0, 0] : qp === 1 ? des ? [88 - 1.1 * hr, 82 - 2.2 * hr] : [0, 0] : qp === 2 && s.staged ? [98 - 4 * hr % 50, 97 - 5 * hr % 50] : [99, 99];
    const tm = this.pos('TempMonitorRotary'), hot = tm === 0 ? 62 : tm === 1 ? des ? 74 : -100 : tm === 6 ? 68 : 164 + 5 * tm % 12 + (this.ins.quadF?.[tm - 2] || 0), jets = s.jets && tm > 1 && tm < 6 ? 4 : 0, hm = this.pos('HeliumMonRotary');
    const sup = 1090 + 640 * u * (1 - u) * 2 - 420 * u * u, asc = 3040 * (1 - .62 * a), hv = [null, des ? 640 : 0, des ? sup : 0, 70, 71, asc, asc - 10][hm];
    this.helium = hv === null ? '0000' : String(Math.max(0, Math.round(hv / 2) * 2)).padStart(4, ' '); this.qty = des ? this.pos('QTYMonSwitch') : 0;
    const ed = this.pos('EPSMonitorSelectRotary') < 1, amps = ed ? 0 : (s.engine ? 27 : 24) + w;
    return { MainFuelTempInd: tank[0], MainOxidizerTempInd: tank[1], MainFuelPressInd: tank[2] + (s.engine && tank[2] ? -3 : 0), MainOxidizerPressInd: tank[3] + (s.engine && tank[3] ? -3 : 0), LMRCSATempInd: r[0], LMRCSBTempInd: r[1], LMRCSAPressInd: r[2] - (rp && s.jets ? 3 : 0), LMRCSBPressInd: r[3] - (rp && s.jets ? 3 : 0), LMRCSAQtyInd: Math.max(0, q - (this.ins.jetLean || 0)), LMRCSBQtyInd: q + 1.5 + (this.ins.jetLean || 0),
      LMSuitTempMeter: 52 + w2 + (this.ins.suitF || 0), LMCabinTempMeter: 66 + w, LMSuitPressMeter: this.ins.suitPsi ?? 4.85, LMCabinPressMeter: this.ins.cabPsi ?? 4.8, LMGlycolTempMeter: 41 + w2 + (this.ins.glycolF || 0), LMGlycolPressMeter: 24, LMOxygenQtyMeter: res[0] * (des ? this.ins.o2 ?? 1 : 1), LMWaterQtyMeter: res[1], LMCO2Meter: .1 + .02 * w2, TempMonitorInd: hot + jets,
      RadarSignalStrengthMeter: des && !s.landed && s.lr?.range ? 3.6 + .12 * w : .4, EPSDCVoltMeter: 30.4 - (s.engine ? .3 : 0), EPSDCAmMeter: amps * (des ? 2 : 1.6), Panel12SignalStrengthMeter: 68 + 3 * w };
  }
  update(s, dt) {
    // after staging the crew moves the monitors over to the ascent tanks
    if (s.staged && !this.up && s.t - s.stagedAt > 4) { this.up = true; const I = this.ins; I.set('QTYMonSwitch', 0); I.set('TempPressMonSwitch', 2); this.knob('HeliumMonRotary', 5); this.knob('QtyMonRotary', 2); }
    const R = this.read(s), I = this.ins, x10 = I.N.RCS_HE_PRESS_x10; if (x10) x10.visible = this.pos('TempPressMonRotary') === 0;
    const go = (k, f) => { const o = I.ctl[k]; if (!o?.meshes) return null; const p = this.at[k]; f = clamp(f, 0, 1); const n = p === undefined ? f : p + (f - p) * Math.min(1, dt * 3); if (p !== undefined && Math.abs(n - p) < 2e-5) return null; this.at[k] = n; return [o, n]; };
    for (const [k, [p, lo, hi, deg]] of Object.entries(N)) { const g = go(k, (R[k] - lo) / (hi - lo)); if (g) I.pivot(g[0].meshes[0], p ? new this.V(0, ...p) : g[0].p, new this.V(1, 0, 0), -g[1] * deg * D); }
    for (const [k, [ax, lo, hi]] of Object.entries(DIAL)) { const g = go(k, (R[k] - lo) / (hi - lo)); if (g) I.pivot(g[0].meshes[0], g[0].p, new this.V(...ax), (.5 - g[1]) * 250 * D); }
  }
}
