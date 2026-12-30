// SPDX-License-Identifier: GPL-2.0-or-later
// What the crew and Houston say during an emergency, and which of the 1969 calls must stay unsaid. All of these words are written for the game (see SOURCES.md).
const H = 'Houston', A = 'Armstrong', MASTER = 'Houston, Eagle. We have a master alarm.', PRESS = 'Houston, we\'re pressing on.', GO = 'Roger, Eagle. You\'re go to continue.';
const NOGO = { abort: 'Eagle, Houston. You are no-go for landing. Abort.', stage: 'Eagle, Houston. You are no-go for landing. Abort stage.' }, STILL = { abort: 'Eagle, Houston. We still recommend an abort.', stage: 'Eagle, Houston. We still recommend abort stage.' };
/** open: the first report. ignore: Houston's answer to "ignore it". hold: instead of "go for landing" while it is unfixed. fixed: the crew's report. */
export const TALK = {
  fan: { open: [[A, MASTER], [H, 'Roger, Eagle. We see it.']], ignore: 'Eagle, Houston. We don\'t see a suit fan running. Try the other fan.', hold: 'Eagle, Houston. Get a suit fan running first.', fixed: 'Houston, fan 2 is running.', nostay: true },
  prog: { open: [], hold: 'Eagle, Houston. Those alarms keep coming. We can\'t give you a go yet.' },
  radar: { open: [[A, 'Houston, we\'ve lost the landing radar.'], [H, 'Roger, Eagle. We copy. No radar.']], ignore: 'Eagle, Houston. You need that radar by 10,000 feet.', fixed: 'Houston, the radar is back.' },
  engine: { open: [[A, MASTER], [H, 'Roger, Eagle. Your descent tank pressure is falling.']], ignore: 'Eagle, Houston. That engine is not going to last. Abort stage.' },
  throttle: { open: [[A, 'Houston, the throttle is stuck.'], [H, 'Roger, Eagle. We see it.']], ignore: 'Eagle, Houston. Nobody has the throttle. Take it by hand.', fixed: 'Houston, I have the throttle.' },
  leak: { open: [[A, 'Houston, we\'re losing cabin pressure.'], [H, 'Roger, Eagle. We see it dropping.']], ignore: 'Eagle, Houston. Your oxygen is going fast. Close the cabin repress valve.', hold: 'Eagle, Houston. Close that valve first.', fixed: 'Houston, the valve is closed. We\'re on suit oxygen.', nostay: true },
  jet: { open: [[A, 'Houston, we have a thruster stuck on.'], [H, 'Roger, Eagle. We see it firing.']], ignore: 'Eagle, Houston. Shut off that thruster. It\'s burning your fuel.', hold: 'Eagle, Houston. Shut off that thruster first.', fixed: 'Houston, that thruster is off.', nostay: true },
  spin: { open: [[A, 'Houston, we\'re tumbling. I can\'t stop it.'], [H, 'Eagle, Houston. Say again. You\'re breaking up.']], fixed: 'Houston, we have control again.' },
};
const CANT = 'Eagle, Houston. You can land, but you can\'t stay. Plan to lift off right away.';
/** What Houston says, one line at a time, to a crew that goes on against the rule. The last line gives in, and after it the radio stays quiet for the landing. */
export const ARGUE = {
  fans: ['Eagle, Houston. With both fans out, nothing is cleaning your air. Abort.', 'Eagle, the flight surgeon wants you home. We say again, abort.', 'Eagle, Houston. The rule is clear. Two fans out, you come home.', 'Roger, Eagle. It\'s your call. If you land, plan to lift off right away.'],
  fan: ['Eagle, Houston. You have one fan left and no spare. Abort.', 'Eagle, it\'s early. You have plenty of time to come home. Abort.', 'Roger, Eagle. It\'s your call. If you land, plan to lift off right away.'],
  radar: ['Eagle, Houston. Without radar, your height is only a guess. Abort.', 'Eagle, your computer could be off by thousands of feet. Abort.', 'Eagle, Houston. We can\'t tell you how high you are. Please abort.', 'Roger, Eagle. It\'s your call. Watch for your shadow on the ground.'],
  leak: ['Eagle, Houston. Your cabin has no air. Your suits are all you have. Abort.', 'Eagle, if a suit fails, you have no backup. Abort.', 'Eagle, Houston. The rule is clear. No cabin pressure, you come home.', 'Roger, Eagle. It\'s your call. If you land, plan to lift off right away.'],
  jet: ['Eagle, Houston. You are two thrusters short. Abort.', 'Eagle, if you lose another pair, you could lose control. Abort.', 'Roger, Eagle. It\'s your call. If you land, plan to lift off right away.'],
  throttle: ['Eagle, Houston. The computer can\'t work your engine. Abort.', 'Eagle, that\'s a long way to fly the throttle by hand. Abort.', 'Roger, Eagle. It\'s your call. Keep a hand on that throttle.'],
};
const CHEER = /look(ing|s) (good|great)|go to continue|We're go/, LANDING = 'Eagle, Houston. You\'re go for landing.', ALARM = /We're go|You're go\.$|go on that alarm/, CALM = /Better than|on time\.|Pitching over|agree very|lock-on|radar looks good|degrees\. Look/, STEADY = /Rolling over|Face up|position checks|shadow/;
export class Radio {
  constructor(fault) {
    this.f = fault; this.q = []; this.held = []; const c = this.c = fault.h.crew(), say = c.say;
    this.mine = c.say = (who, text) => { if (this.own) return say(who, text); const t = this.pass(who, text); if (t) say(who, t); else this.held.push(text); };
  }
  get T() { return TALK[this.f.kind === 'jet' && this.f.spin ? 'spin' : this.f.kind]; }
  /** What Houston wants now: '' (go on), 'hold' (fix it first), 'abort', 'stage', or 'lost' (no contact). */
  get want() { const f = this.f; return !f.on || f.gone || !(f.lit ?? true) || f.kind !== 'fan' && !f.lit ? '' : f.verdict(); }
  /** A line from the normal landing: let it through, change it, or keep it unsaid. */
  pass(who, text) {
    const w = this.want, s = this.f.h.sim(), up = s.sw.abort || s.staged; if (s.forgot && who === H && /looking good|you're go/i.test(text)) return ''; // the climb is going wrong (watchClimb in index.html)
    if (this.f.still && s.landed && /^We copy you on the ground/.test(text)) return 'We copy you on the ground. Now fix that problem.'; if (!w) return text; if (this.f.quit && !s.staged && (who === H || /shadow|dust|P65|Contact|Shutdown|Engine stop/.test(text))) return ''; if (w === 'lost') return who === H || CALM.test(text) || STEADY.test(text) ? '' : text;
    if (up) return this.f.kind === 'engine' && !s.staged && /engine is good|looking good|everything/i.test(text) ? '' : text;
    if (who !== H) return CALM.test(text) ? '' : text; if (s.landed) return text;
    if (text === LANDING) { if (w === 'hold') return this.T.hold || ''; const t = this.told ? STILL[w] : NOGO[w]; this.told = true; return t; }
    if (/P64/.test(text) && /engine|radar/.test(this.f.kind)) return ''; if (this.f.kind !== 'prog' && ALARM.test(text)) return 'Roger. We copy the alarm.'; return CHEER.test(text) && this.f.kind !== 'prog' ? '' : text;
  }
  /** Lines to come, one after the other. A new event drops what was still waiting. */
  tell(...L) { let t = performance.now() + 300; this.q = L.filter(Boolean).map(([who, text]) => { const at = t; t += 1900 + text.length * 62; return [at, who, text]; }); }
  /** The arguments that fit this fault. */
  get why() { const f = this.f; return ARGUE[f.kind === 'fan' && f.two ? 'fans' : f.kind]; }
  /** Starts the argument, `n` lines in, `wait` milliseconds from now. */
  argue(n, wait) { if (this.why && !this.argued) this.argued = this.arg = { L: this.why.slice(n), at: performance.now() + wait }; }
  hou(text) { this.tell([H, text]); }
  /** The problem has just shown itself. */
  open() { if (this.f.quit) return this.hou('Eagle, your engine is out! Abort stage! Abort stage!'); if (this.f.how) return; this.tell(...this.T.open); }
  work() { if (!this.f.how && !this.worked && this.want !== 'lost' && this.f.kind !== 'prog') { this.worked = true; this.q.push([Math.max(performance.now() + 300, (this.q.at(-1)?.[0] || 0) + 4500), H, 'Roger. Work the procedure. We\'re standing by.']); } }
  /** The card closed. */
  closed(how) {
    const w = this.want, T = this.T, s = this.f.h.sim(); this.q = []; this.at = performance.now(); if (how === 'skipped' || how === 'abort' || how === 'stage' || s.landed || s.staged || s.sw.abort) return;
    if (how === 'ignored') { if (T.ignore && this.f.still) { if (this.f.kind === 'engine') this.told = true; this.tell([A, PRESS], [H, T.ignore]); } return; }
    if (this.f.kind === 'prog') return; this.settle(w);
  }
  /** The fault is dealt with, or the player goes on against the rule. */
  settle(w) {
    const T = this.T, f = this.f, fix = !f.still && T.fixed && [A, T.fixed]; this.over = !f.still; const dead = f.two && f.verdict() === 'abort' && f.kind === 'fan' && f.h.ins.ctl.SuitFanRotary.pos === 2;
    if (w === 'abort' || w === 'stage') { this.tell(dead ? [A, 'Houston, both suit fans are out.'] : fix, T === TALK.spin && fix && [H, 'Eagle, Houston. We have you now.'], [H, NOGO[w]], [A, 'Negative, Houston. We\'re going to land.'], this.why ? [H, this.why[0]] : [H, 'Roger, Eagle. We copy.']); this.told = true; this.argue(1, 34000); }
    else if (!w) this.tell(fix, [H, GO], T.nostay && [H, CANT], f.kind === 'leak' && [H, (f.h.ins.o2 ?? 1) > .5 ? 'Eagle, your suits are holding pressure. Your oxygen looks steady.' : 'Eagle, your suits are holding pressure, but your oxygen is low.']);
  }
  /** Every frame, also while the clock is stopped. */
  step(card) {
    const f = this.f, s = f.h.sim(), now = performance.now(), c = this.c; document.body.classList.toggle('sos', !!card); if (c.say !== this.mine || f.gone) { this.q = []; return; }
    if (this.q.length && now > this.q[0][0]) { const [, who, text] = this.q.shift(); this.own = true; try { c.say(who, text); } finally { this.own = false; } }
    if (s.landed && this.T.nostay && f.on && this.over && c.tb && s.t > c.tb + 17 && !this.stay && !s.staged) { this.stay = true; this.hou('Eagle, Houston. You are no-stay. Get ready to lift off.'); }
    if (f.quit && f.still && !card && !s.landed) { this.fell ??= now; if (now - this.fell > 14000) { this.fell = now; if (!this.q.length) this.hou('Eagle, your engine is out! Abort stage! Abort stage!'); } }
    if (card || !f.how || s.landed || s.staged || s.sw.abort || f.kind === 'prog') return;
    if (f.how === 'ignored' && !f.still && !this.over) { this.arg = null; this.settle(this.want); }
    if (this.arg && !this.q.length && now > this.arg.at) { const L = this.arg.L, h = (c.guess?.()?.alt ?? s.alt()) / .3048; if (!/^(abort|stage)$/.test(this.want) || h < 250) this.arg = null; else { this.hou(h < 900 ? L.at(-1) : L.shift()); if (h < 900 || !L.length) this.arg = null; else this.arg.at = now + 26000; } }
    if (f.still && this.nag && !this.argued && NOGO[this.want] && !this.q.length) this.argue(0, 16000);
    if (f.still && f.how === 'ignored' && !this.nag && !this.argued && now - this.at > 25000 && !this.q.length) { const w = this.want; this.nag = true; if (w === 'lost') this.hou('Eagle, Houston. Do you read?'); else if (NOGO[w]) { this.hou(this.told ? STILL[w] : NOGO[w]); this.told = true; this.argue(0, 14000); } else if (w) this.hou('Eagle, Houston. You still have a problem there.'); }
  }
}
