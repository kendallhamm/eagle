// SPDX-License-Identifier: GPL-2.0-or-later
// The explosive devices panel (panel 8): master arm, the stage switch under its guard, and the descent tank vents.
// What each switch does: handbook Vol. I, 3-89 to 3-92. When the crew used them: Apollo 11 LM Timeline Book, pages 7 to 10.
const GONE = { EDLGDeploy: 1, EDHePressRCS: 1, EDHePressDesStart: 1, EDDesPrpIsol: 1 };
export const VENT = 9; // pounds per square inch lost each second with both vents open: a guess
export class Pyro {
  constructor(sw) {
    this.sw = sw; const I = this.I = sw.ins, C = I.ctl, S = C.EDStage, m = I.N.StageCover; if (!S?.meshes || !m) return;
    S.parts = ['StageSwitch']; S.meshes = [I.N.StageSwitch]; S.a = [0, 0, -1]; I.setup(S);
    const o = C.EDStageCover = I.part.StageCover = { name: 'EDStageCover', parts: ['StageCover'], meshes: [m], p: [-.990451, .042666, -1.12664], a: [0, 0, -1] }; I.setup(o); o.kind = 'toggle'; o.n = 2; o.pos = 0; o.shut = true;
  }
  fresh(s) { const I = this.I; I.armed = I.vented = I.venting = I.ascHe = false; this.f = this.o = false; for (const n of ['EDMasterArm', 'EDStageCover', 'EngineDescentCommandOverrideSwitch']) I.set(n, 0); I.set('EDASCHeSel', 1); s.loose = s.loosed = false; }
  /** A tap on the stage switch while its guard is down lifts the guard. */
  guard(n) { return n === 'EDStage' && this.I.ctl.EDStageCover?.pos === 0 ? 'EDStageCover' : n; }
  bang(g) { this.sw.sound()?.hit?.('pyro', g, { room: .7 }); }
  moved(n, pos, s) {
    if (!/^ED/.test(n)) return false; const I = this.I, say = this.sw.say;
    if (n === 'EDMasterArm') I.armed = !!pos;
    else if (n === 'EDDesFuelVent' || n === 'EDDesOxidVent') { if (pos !== 1) this[n === 'EDDesFuelVent' ? 'f' : 'o'] = pos === 2; }
    else if (pos !== 1 || n === 'EDASCHeSel' || n === 'EDStageCover' || n === 'EDStageRelay') return true;
    else if (!I.armed) say('Nothing fires. Master arm is off.');
    else if (GONE[n]) say('Nothing left to fire. That was done earlier in the flight.');
    else if (n === 'EDHePressASC') { if (I.ascHe || s.staged) say('Those valves have already fired.'); else { I.ascHe = true; this.bang(.45); say('The ascent fuel tanks have pressure now. ABORT STAGE would have done this for you.'); } }
    else if (n === 'EDDesVent') { if (s.staged) say('The descent tanks are gone.'); else if (I.vented) say('Those valves have already fired.'); else { I.vented = true; this.bang(.45); say('The vent pipes are open to space. Now the two vent switches work.'); } }
    else if (n === 'EDStage') this.stage(s);
    I.venting = I.vented && (this.f || this.o) && !s.staged; return true;
  }
  /** Cuts the stages apart and lights nothing. The ascent engine still needs ABORT STAGE. */
  stage(s) {
    if (s.staged) return this.sw.say('The descent stage is already gone.'); if (s.landed) return this.sw.say('Not on the ground. ABORT STAGE does this for you at lift-off.');
    if (!s.abortStage()) return; s.sw.abortStage = false; s.sw.arm = false; s.loose = s.loosed = true; this.sw.start(false); this.I.set('EDMasterArm', 0); this.I.armed = false;
  }
  now(n, o) {
    const I = this.I; if (GONE[n]) return 'Already fired, earlier in the flight';
    return { EDMasterArm: I.armed ? 'On: the fire switches are live' : 'Off: nothing can fire', EDStageCover: o.pos ? 'Open' : 'Closed', EDStage: this.sw.sim?.staged ? 'Fired' : I.ctl.EDStageCover?.pos ? 'Guard open. The next push fires it if master arm is on' : 'Guard closed', EDDesVent: I.vented ? 'Fired' : 'Not fired',
      EDDesFuelVent: this.f ? I.vented ? 'Open: fuel tank gas is escaping' : 'Open, but the vent has not been fired' : 'Closed', EDDesOxidVent: this.o ? I.vented ? 'Open: oxidizer tank gas is escaping' : 'Open, but the vent has not been fired' : 'Closed', EDHePressASC: I.ascHe || this.sw.sim?.staged ? 'Fired' : 'Not fired', EDASCHeSel: ['Tank 2', 'Both tanks', 'Tank 1'][o.pos] }[n];
  }
  update(s) { const I = this.I, on = I.armed || !!I.lampTest; for (const n of ['L19_StageSeq_SysA', 'L20_StageSeq_SysB']) if (on || I.lamps[n]) I.lamp(n, on, 0xff8a00, .8); if (s.staged) I.venting = false; }
}
