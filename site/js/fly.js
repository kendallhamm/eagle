// SPDX-License-Identifier: GPL-2.0-or-later
// Switches that change how the stick, the thrusters, the attitude ball and the landing radar behave.
// From the handbook, Vol. I: 3-19 to 3-23 (ball, stick), 3-59 to 3-65 (radar, attitude control), 3-70 (heaters), 3-75 (stick), 3-50 (crossfeed).
const AX = { YawSwitch: 0, PitchSwitch: 1, RollSwitch: 2 }, NAME = ['yaw', 'pitch', 'roll'];
// two thrusters that turn Eagle without pushing it, then the two more that a stick pushed all the way over adds: yaw, pitch, roll; plus, then minus
const JETS = [[['1F', '3A', '2L', '4R'], ['4F', '2A', '1L', '3R']], [['2U', '1D', '3U', '4D'], ['1U', '2D', '4U', '3D']], [['4U', '1D', '3U', '2D'], ['1U', '4D', '2U', '3D']]];
export const QUARTER = .25, OVER = .42, FULL = 384; // a quarter of the throw; the game's stick all the way over; the computer's largest needle count (Luminary)
const FALSE = { range: 8300, vel: true, low: false, r: 8300, v: [-500, 1900, 1300] }; // what the self-test shows: a guess
const HEAT = 8, HOT = 190, WARM = 8; // degrees a minute with a heater held on; the caution light; suit degrees for each step of the valve
export class Fly {
  constructor(sw) { this.sw = sw; const I = this.I = sw.ins; I.needles = [[0, 0, 0], [0, 0, 0]]; I.gyro = [0, 0, 0]; I.quadF = [0, 0, 0, 0]; I.byHand = []; I.direct = []; }
  fresh(s) {
    const I = this.I, me = this, a = s.agc; I.byHand = []; I.direct = []; I.propOff = I.radarTest = I.xfeed = I.heatHot = false; I.quadF.fill(0); I.gyro.fill(0); this.t = s.t; this.key = ''; this.err = [0, 0, 0];
    for (const [n, p] of [['ACAPropSwitch', 1], ['LeftACA4JetSwitch', 1], ['LeftTTCATranslSwitch', 1], ['RollSwitch', 2], ['PitchSwitch', 2], ['YawSwitch', 2], ['RateErrorMonSwitch', 0], ['RightRateErrorMonSwitch', 0], ['AttitudeMonSwitch', 1], ['RightAttitudeMonSwitch', 1], ['GyroTestLeftSwitch', 2], ['GyroTestRightSwitch', 1], ['LandingAntSwitch', 2], ['RadarTestSwitch', 1], ['RCSSysQuad1Switch', 1], ['RCSSysQuad2Switch', 1], ['RCSSysQuad3Switch', 1], ['RCSSysQuad4Switch', 1]]) I.set(n, p);
    let raw = s.stick, tr = s.ttca; Object.defineProperty(s, 'stick', { configurable: true, get: () => I.propOff ? [0, 0, 0] : raw, set: v => { raw = v; me.hand(s, v); } });
    Object.defineProperty(s, 'ttca', { configurable: true, get: () => me.at('LeftTTCATranslSwitch') ? tr : null, set: v => { tr = v; } });
    // the computer sends its attitude errors to the needles as pulses, 160 arc seconds each (handbook Vol. I, 2.2-24)
    if (a) a.needles = (c, v) => { if (c >= 0o174 && c <= 0o176) { const i = c - 0o174; this.err[i] = Math.max(-FULL, Math.min(FULL, this.err[i] + (v & 0x4000 ? -1 : 1) * (v & 0x3fff))); } else if (c === 0o12 && !(v & 0x20)) this.err.fill(0); }; // plumb() in switches.js calls this
  }
  at(n) { return this.I.ctl[n]?.pos; }
  /** Thrusters the stick fires by itself, past the computer. */
  hand(s, k) {
    const I = this.I, off = s.sw.mode === 'off', J = []; if (!s.landed && k) k.forEach((x, i) => { const d = I.direct.includes(i), m = Math.abs(x), S = JETS[i][x > 0 ? 0 : 1]; if (d && m > QUARTER) J.push(S[0], S[1]); if (off && m > OVER && this.at('LeftACA4JetSwitch')) J.push(...S); });
    const key = J.join(); if (key !== this.key) { this.key = key; I.byHand = J; I.jetsChanged(); }
  }
  moved(n, pos, s) {
    const I = this.I; if (n in AX) { I.direct = Object.keys(AX).filter(k => this.at(k) === 0).map(k => AX[k]); this.hand(s, s.stick); }
    else if (n === 'ACAPropSwitch') I.propOff = !pos; else if (n === 'RCSXFeedSwitch') { if (pos !== 1) { I.xfeed = pos === 2; I.jetsChanged(); } }
    else if (n === 'LandingAntSwitch') I.gimbalMoved?.(); else if (n === 'RadarTestSwitch') I.radarTest = pos === 0;
    else return false; return true;
  }
  now(n, o) {
    const I = this.I, s = this.sw.sim, p = o?.pos; if (n in AX) return ['Direct: the stick fires two thrusters for as long as you hold it', 'Pulse: works only with the backup computer', 'Mode control: normal'][p];
    if (/^RCSSysQuad/.test(n)) return `${['Manual: heating without a stop', 'Off', 'Automatic'][p]}. About ${Math.round(164 + I.quadF[n[10] - 1])} degrees`;
    if (/RateErrorMon/.test(n)) return p ? 'Radar: the needles rest, because this radar is not tracking Columbia' : 'Computer: the needles show how far Eagle is from where the computer wants it';
    if (/AttitudeMon/.test(n)) return p ? 'Main computer' : 'Backup: the ball still reads true, but the needles rest, because this game has no backup computer';
    return { ACAPropSwitch: p ? 'On' : 'Off: the computer cannot feel your stick', LeftACA4JetSwitch: p ? 'On' : 'Off', LeftTTCATranslSwitch: p ? 'On' : 'Off: you can turn Eagle but not slide it', GyroTestLeftSwitch: ['Yaw', 'Pitch', 'Roll'][p], GyroTestRightSwitch: p === 1 ? 'Off' : 'Testing', RCSXFeedSwitch: I.xfeed ? 'Open: either fuel supply can feed all 16 thrusters' : 'Closed',
      LandingAntSwitch: `${['Hover', 'Descent', 'Automatic: the computer turns it'][p]}. The antenna is ${s?.lrPos === 1 ? 'in its first position' : s?.lrPos === 2 ? 'in its hover position' : p === 2 && !(s?.agc.ch[0o12] & 0x1000) ? 'stopped part-way' : 'turning'}${p === 2 && s?.lrPos !== 1 && s?.agc.d.prog === '63' ? '. Only DES can turn it back' : ''}`, RadarTestSwitch: ['Landing radar in test: its numbers are made up', 'Off', 'Rendezvous radar: not in this game'][p] }[n];
  }
  update(s) {
    const I = this.I, dt = Math.max(0, Math.min(5, s.t - this.t)), at = n => this.at(n); this.t = s.t;
    // the needles point the way to turn. RATE/ERR MON on radar, or ATTITUDE MON on the backup computer, leaves them resting
    [['RateErrorMonSwitch', 'AttitudeMonSwitch'], ['RightRateErrorMonSwitch', 'RightAttitudeMonSwitch']].forEach(([r, m], i) => { const on = !at(r) && at(m); for (let j = 0; j < 3; j++) { const to = on ? -this.err[j] / FULL : 0, N = I.needles[i]; N[j] += (to - N[j]) * .25; } });
    const g = at('GyroTestRightSwitch'), ax = [0, 1, 2][at('GyroTestLeftSwitch')] ?? 2; I.gyro.fill(0); if (g !== 1 && g !== undefined) I.gyro[ax] = g ? 5 : -5;
    // the antenna takes about 10 seconds to turn, as it does for the computer
    const A = at('LandingAntSwitch'); if (dt && !s.staged && (A === 0 && s.lrPos !== 2 || A === 1 && s.lrPos !== 1)) { s.lrPos = 0; s.lrDrive = Math.max(0, Math.min(1, s.lrDrive + (A ? -dt : dt) / 10)); if (s.lrDrive >= 1) s.lrPos = 2; else if (s.lrDrive <= 0) s.lrPos = 1; }
    let hot = false; I.quadF.forEach((f, i) => { const on = at(`RCSSysQuad${i + 1}Switch`) === 0; f = I.quadF[i] = Math.max(0, Math.min(70, f + (on ? 1 : -1) * HEAT * dt / 60)); hot ||= 164 + f > HOT; });
    if (hot || I.lamps.Panel_02_CW_Lights_HEATER) I.lamp('Panel_02_CW_Lights_HEATER', hot || !!I.lampTest, 0xffa21a); if (hot && !I.heatHot) I.master = true; I.heatHot = hot;
  }
  /** The landing radar's own test signals, in place of what it hears. */
  static test(s) { s.lr = { ...FALSE, v: [...FALSE.v] }; }
}
/** Oxygen, suit and cooling water valves: handbook Vol. I, 3-142 to 3-148. */
const VALVE = { CDRSuitIsolValve: [[90, 0], 1], LMPSuitIsolValve: [[90, 0], 1], DESO2Valve: [[207, 0], 1], ASCO2Valve1: [[207, 0], 0], ASCO2Valve2: [[207, 0], 0], PrimEvap1FlowValve: [[251, 22], 1], PrimEvap2FlowValve: [[255, 11], 0], WaterTankSelectValve: [[129, 251, 353], 0], SuitTempValve: [[-6, 22, 50, 78, 107], 2] }; // degrees clockwise, read off the marks printed beside each handle
export class Valves {
  constructor(sw) { this.sw = sw; const I = this.I = sw.ins; I.suitF = 0; for (const [n, [det, p]] of Object.entries(VALVE)) { const o = I.ctl[n]; if (o?.meshes) { o.det = det; o.pos = p; o.goal = -det[p] * Math.PI / 180; I.moving.push(o); o.loop = n !== 'SuitTempValve'; } } }
  put(n, p) { const o = this.I.ctl[n]; if (o?.det && o.pos !== p) this.I.gauges.click(o, p - o.pos); }
  fresh() { for (const n in VALVE) this.put(n, VALVE[n][1]); this.up = false; this.t = 0; this.I.suitF = 0; this.read(); }
  read() { const I = this.I, p = n => I.ctl[n]?.pos; I.cutOff = p('CDRSuitIsolValve') === 0; I.cutLmp = p('LMPSuitIsolValve') === 0; I.o2Shut = !p('DESO2Valve') && !p('ASCO2Valve1') && !p('ASCO2Valve2'); I.dryCool = !p('PrimEvap1FlowValve') && !p('PrimEvap2FlowValve') || p('WaterTankSelectValve') === 2; }
  moved(n) { if (!(n in VALVE)) return false; this.read(); return true; }
  now(n, o) {
    if (!(n in VALVE)) return; const p = o.pos; if (/SuitIsol/.test(n)) return p ? 'Suit flow: oxygen is reaching the suit' : 'Disconnected: no oxygen is reaching the suit'; if (n === 'WaterTankSelectValve') return ['Descent tank', 'Ascent tank', 'Secondary: the main cooler gets no water'][p]; if (n === 'SuitTempValve') return ['Coldest', 'Cooler', 'Normal', 'Warmer', 'Hottest'][p]; return p ? 'Open' : 'Closed';
  }
  update(s) {
    const I = this.I, dt = this.t ? Math.max(0, Math.min(5, s.t - this.t)) : 0; this.t = s.t; if (s.staged && !this.up && s.t - s.stagedAt > 4) { this.up = true; this.put('DESO2Valve', 0); this.put('ASCO2Valve1', 1); if (I.ctl.WaterTankSelectValve?.pos === 0) this.put('WaterTankSelectValve', 1); this.read(); } // Aldrin moves over to the ascent tanks
    I.suitF += (((I.ctl.SuitTempValve?.pos ?? 2) - 2) * WARM - I.suitF) * Math.min(1, dt / 60);
  }
}
