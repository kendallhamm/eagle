// SPDX-License-Identifier: GPL-2.0-or-later
// Emergencies in flight: a fault, the card the player troubleshoots with, and what happens if the fault is left alone.
// The card shows the crew's own page and lets the player find the control. Hints point to it, one at a time.
// Every step comes from a page named in PAGES (know.js). How fast the air goes bad is an estimate: see SOURCES.md.
import { Radio } from './radio.js';
import { FEEL, RISE, OUT } from './life.js';
import { mark } from './words.js';
import * as THREE from 'three';
import { Know } from './know.js';
const M = 'MasterAlarm1', F = 'SuitFanRotary', B = 'SuitFan1Breaker', RR = 'RendezvousRadarRotary', LB = 'LdgRadarBreaker', MS = 'ModeSelSwitch', R1 = 'DESHeReg1Switch', R2 = 'DESHeReg2Switch', TH = 'THRContSwitch', MC = 'ModeControlPGNSSwitch', PA = 'PressRegAValve', PB = 'PressRegBValve', CV = 'CabinRepressValveSwitch', CB = 'CabinRepressBreaker', Q4 = 'RCSQuad4ACmdEnableSwitch', QUAD_SW = q => `RCSQuad${q}CmdEnableSwitch`, clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const EARLY = 300; // Mission Rules 23-22: the first five minutes of powered descent
const OVER = 8500; // pulses a second from the radar; the Mission Report's most is 12,800
const TWO = 1 / 3; // how often fan 2 is dead as well: the game's choice
const DROP = 1, QUIT = 100; // the leak: psi a second once the light is on, and the tank pressure where the engine quits. The game's guesses
const DRY = 360, FADE = 25; // seconds until the leak has used up the oxygen, and from then to passing out: the game's guesses
const RATE = .26, TANK = 287 * .82 / 2, BURN = .163; // kilograms of thruster fuel in each of the two systems at the start of the descent, and what one jet burns a second (js/sim.js)
const LOST = 1 / 2, WARM = 12, TEN = 492; // how often the radar stays dead, and seconds from breaker in to working again: the game's choices. TEN: seconds from ignition to 10,000 feet, measured in the game
const LEFT = 'Ignore it, and you live with what it does. Skip it, and it never happened.';
let running = false; try { running = localStorage.getItem('realtime') === '1'; } catch {}
/** The card. `h.close(how, hints)` is told how it ended: fixed, land, abort, ignored or skipped. */
export class Trouble extends Know {
  constructor(h) { super(h); this.card.setAttribute('aria-label', 'Emergency'); this.skipB.textContent = 'Skip emergency'; }
  plan() { return this[this.h.kind](); }
  /** Does time run while the card is up? Only when the computer is flying: the card covers the player's own controls. */
  get run() { return this.on && (!!this.s?.clock || running && this.h.sim().sw.mode === 'auto'); }
  /** A breaker on the shelf to the left, seen from where its label can be read. */
  shelf(B) {
    const I = this.h.ins, shelf = { ...this.sw(B, .36, 40), n: new THREE.Vector3(.94, .34, 0).normalize() }; shelf.ring = () => { const b = new THREE.Box3().setFromObject(I.ctl[B].meshes[0]), g = .012, x = b.max.x; return [[b.min.y - g, b.min.z - g], [b.max.y + g, b.min.z - g], [b.max.y + g, b.max.z + g], [b.min.y - g, b.max.z + g]].map(([y, z]) => new THREE.Vector3(x, y, z)); }; return shelf;
  }
  fan() {
    const h = this.h, tap = h.ui.touch ? 'Tap' : 'Click', two = h.two, shelf = this.shelf(B);
    const wide = { aim: () => new THREE.Vector3(0, .93, -1.74), n: new THREE.Vector3(0, -.12, .993), dist: .9, fov: 66 }, rule = `Fan 1 quit ${clock(h.since())} after ignition. PDI is ignition, and TD is touchdown.`;
    return [
      { ...this.sw(M), ring: null, open: true, h: h.again ? 'Still no air' : 'Something just failed', t: () => (h.again ? (h.fault.helmets ? 'Both fans are dead, and you still have your helmet on. ' : 'The yellow warning lights are still on, and the hum of the air has not come back. ') : 'The red MASTER ALARM is flashing, and the hum of the air has stopped. ') + `Fix it, or in about ${h.left()} you will black out from carbon dioxide poisoning. ` + LEFT, go: 'Work the problem' },
      ...(two && h.ins.ctl[F].pos === 2 ? [] : [{ ...wide, find: true, open: true, clip: 'fansym', want: [F, 2], h: 'Find it and fix it', t: () => `MASTER ALARM only says something is wrong. ${tap} it to stop the tone. Find the yellow lights, then follow NASA's 1971 chart. Drag to look around.`, hints: [
        { ...this.face('Panel_02_CW_Lights_ECS'), clip: 'ecs', t: () => 'This yellow light, ECS, is the system for air and cooling. Several things can set it off. Look lower for a small second light.' },
        { ...this.face('L14_CompLight_Suit_Fan'), clip: 'fansym', t: () => 'This small light is the suit fan. It moves oxygen through your suit. What does box 2 of the chart say?' },
        { ...this.face(F), clip: 'fanfix', t: () => `SUIT FAN to 2. ${tap} the knob.` }] }]),
      ...(two ? [{ ...this.face(F), ring: null, h: 'The lights are still on', t: () => 'You switched fans, and there is still no hum. Both suit fans are dead, and there is no third.', open: true }, { ...wide, clip: 'fanrule2', h: 'Take your helmet off?', t: () => 'See the note on the right of this 1969 rule. The cabin has far more air than your suit. But with no helmet, a cabin leak would kill you.', go: 'Helmets off', yes: () => h.fault.off(), alt: ['Keep it on', () => {}] }] :
        [{ find: true, clip: 'fanfix', want: [B, 1], h: 'Air is moving again', t: () => 'The hum is back and the lights are out. The chart has one more step, in box 4. The 11 means panel 11.', hints: [{ ...shelf, clip: 'fancb', t: () => `Panel 11 is the breaker shelf to your left. This cuts the power to fan 1. ${tap} it to pull it out.` }] }]),
      ...(h.sim().sw.abort || h.sim().staged ? [] : [{ ...wide, clip: two ? 'fanrule2' : 'fanrule', end: 'land', alt: ['Abort', 'abort'], h: 'Land, or go home?', t: () => rule + ' Your call.', go: 'Keep landing' }]),
      { last: true, t: () => '' },
    ];
  }
  /** The landing radar goes quiet. The light, the dark tape and what the computer then believes are all its own doing. */
  radar() {
    const h = this.h, f = h.fault, I = h.ins, tap = h.ui.touch ? 'Tap' : 'Click', pad = this.pad(), shelf = this.shelf(LB), T = h.sim().t - I.tig, m = Math.round((TEN - T) / 60), out = I.ctl[LB].pos;
    const when = T > TEN - 10 ? 'You are near or below 10,000 feet' : `You pass 10,000 feet in about ${m > 1 ? m + ' minutes' : 'a minute'}`, off = () => { const d = h.sim().agc.d; return d.noun === '68' ? Math.abs(parseInt(d.r[2].replace(/\s/g, '')) || 0) : null; };
    return [
      { ...pad, open: true, clip: 'lrlight', h: h.again ? 'Still no radar' : 'The computer lost its eyes', t: () => (h.again ? 'The yellow ALT light is still on. ' : 'The yellow ALT light came on by the keypad: no height from the landing radar (LR). The computer is guessing your height, and so is the number on your screen. ') + `${when}. The 1969 rule was to abort if there was no radar by then. ` + LEFT, go: 'Work the problem' },
      ...(I.ctl[MS].pos === 2 ? [] : [{ find: true, open: true, clip: 'lrbox8', want: [MS, 2], h: 'Ask the radar itself', t: () => 'Is the radar dead, or is the computer not hearing it? NASA\'s 1971 chart feeds the height tape straight from the radar. Find the switch.', hints: [{ ...this.sw(MS), t: () => `MODE SEL picks what feeds the tapes. ${tap} it up to LDG RADAR.` }] }]),
      { ...this.face('AltRngMonSwitch'), ring: null, open: true, clip: 'lrbox8', h: 'The tape went dark', t: () => 'The height tape has nothing to show, so the answer in box 8 is no. The radar itself is not working.' },
      ...(out ? [] : [{ find: true, open: true, clip: 'lrbox8a', want: [LB, 1], h: 'Turn it off and on', t: () => 'The chart says to cycle its circuit breaker: pull it out, then push it back in. Find it.', hints: [{ clip: 'lrcb', t: () => 'The breakers are on panel 11, the shelves to your left. Look under PGNS for LDG RDR.', ...shelf, ring: null }, { ...shelf, clip: 'lrcb', t: () => `${tap} LDG RDR to pull it out.` }] }]),
      { ...shelf, ring: null, find: true, open: true, clip: 'lrbox8a', want: [LB, 0], h: 'Now push it back in', t: () => 'The radar has no power while the breaker is out.', hints: [{ ...shelf, t: () => `${tap} LDG RDR again to push it in.` }] },
      { ...pad, clock: true, clip: 'lrbox8a', h: 'Give it 20 seconds', t: () => 'The clock is running. Watch the yellow ALT light. Does it go out?', until: () => f.warm > 20 && (f.lost || off() !== null) || f.warm > 45 },
      ...(f.lost ? [{ ...this.face('RadarSignalStrengthMeter', .577), clip: 'lrbox12', open: true, h: 'The light is still on', t: () => 'The reset did not work. This dial shows the strength of the radar\'s signal. What does the chart say when it is below 2.1?' },
        { ...pad, clip: 'lrnone', end: 'land', alt: ['Abort', 'abort'], h: 'Land, or go home?', t: () => `The computer cannot see the ground, and its height could be off by thousands of feet. In this rule, LR is the landing radar and 10 K is 10,000. ${when}. Your call.`, go: 'Keep landing' }] :
        [{ ...pad, clip: 'lrlate', end: 'land', alt: ['Abort', 'abort'], h: 'It can see again', t: () => { const d = off(); return `The light is out. ${d === null ? '' : `The bottom number is delta H, how far apart the radar and the computer are: ${d.toLocaleString('en-US')} feet. `}Here is the rule. Your call.`; }, go: 'Keep landing' }]),
      { last: true, t: () => '' },
    ];
  }
  /** The descent tanks leak. Nothing on the panel can fix it: the rule is ABORT STAGE. */
  engine() {
    const h = this.h, f = h.fault, I = h.ins, tap = h.ui.touch ? 'Tap' : 'Click', psi = () => Math.round(I.tankPress || 246), a = this.face('AbortSwitch', .3), g = this.face('AbortStageSwitch', .3), box = a.ring(), side = box.map((q, i) => q.clone().setX(box[1].x + (i % 3 ? .86 * (box[1].x - box[0].x) : 0))), mid = a.aim().add(g.aim()).multiplyScalar(.5);
    const both = { ...a, aim: () => mid.clone(), fov: a.fov * 1.25, ring: () => [...box, ...side].map(q => q.clone()) }, left = new THREE.Vector3(-.2, .74, -1.28), dials = this.spot(-.15, -.02, .655, .745, -1.715, .138, left);
    const pair = { ...both, pair: true, end: 'abort', alt: ['ABORT STAGE', 'stage'], go: 'ABORT', h: 'Which button?', t: () => (f.quit ? 'The engine quit, and you are falling. ' : '') + 'ABORT climbs on the descent engine, the one under you now. ABORT STAGE leaves it behind and climbs on the other engine.' };
    if (f.quit) return [pair, { last: true, t: () => '' }];
    return [
      { ...this.sw(M), ring: null, open: true, clip: 'dpslight', h: h.again ? 'Still losing pressure' : 'Something just failed', t: () => (h.again ? 'The red DES REG light is still on. ' : 'MASTER ALARM, and a red light: DES REG. The gas that pushes fuel into your engine is failing. ') + `In about ${h.left()} the engine quits. ` + LEFT, go: 'Work the problem' },
      ...(f.shut1 ? [] : [{ find: true, open: true, clip: 'dpsbox2', want: [R1, () => f.shut1, -1], on: () => { I.master = false; }, h: 'Swap the regulators', t: () => 'Your engine is firing, so the chart goes to box 2. A regulator sets the gas pressure, and there are two. Start with DES He REG 1.', hints: [{ ...this.face(R1), t: () => `${tap} DES He REG 1 down to CLOSE. It springs back by itself.` }] }]),
      ...(f.open2 ? [] : [{ find: true, open: true, clip: 'dpsbox2', want: [R2, () => f.open2, 1], h: 'Now the spare', t: () => 'With both closed, no gas reaches the tanks. The chart has one more switch to move.', hints: [{ ...this.face(R2), t: () => `${tap} DES He REG 2 up to OPEN.` }] }]),
      { ...dials, ring: null, clock: true, clip: 'dpsbox5', h: 'Is it coming back?', t: () => 'The clock is running. Watch the two PRESS needles, fuel and oxidizer. They should climb back to about 245.', until: () => (f.wait || 0) > 12 },
      { ...dials, open: true, clip: 'dpsbox5', h: 'Still falling', t: () => `The needles are near ${psi()} and dropping, so the answer in box 5 is no. The tanks are leaking, and no switch can fix that.` },
      { ...both, ring: null, clip: 'dpsrule', alt: ['Keep landing', 'land'], h: 'Land, or go home?', t: () => `Here is the 1969 rule. DPS is the descent engine, and PDI is when it lit. You have about ${h.left()} of engine left. The landing takes longer than that. Your call.`, go: 'Go home' },
      pair, { last: true, t: () => '' },
    ];
  }
  /** The automatic throttle sticks, close to the ground. The player takes the stick and the throttle. */
  throttle() {
    const h = this.h, f = h.fault, I = h.ins, tap = h.ui.touch ? 'Tap' : 'Click', T = h.ui.touch, dials = this.spot(-.215, -.145, .655, .745, -1.715, .138, new THREE.Vector3(-.25, .74, -1.28)), ft = Math.round(h.sim().alt() / .3048 / 10) * 10;
    return [
      { ...dials, open: true, h: h.again ? 'The throttle is still stuck' : 'The throttle stopped', t: () => `The thrust needles froze. The engine no longer answers the computer, and you are ${ft.toLocaleString('en-US')} feet up. No light warns you of this one. ` + LEFT, go: 'Work the problem' },
      { ...dials, open: true, clip: 'thrbox16', h: 'What failed?', t: () => 'ENG is the thrust the engine makes. CMD is the thrust it was told to make. Both needles stand still. Where does box 16 lead?' },
      ...(f.high ? [{ ...dials, ring: null, clip: 'thrrule1', h: 'Land, or go home?', t: () => `Low gate is about 500 feet up, and you are at ${ft.toLocaleString('en-US')}. DPS is the descent engine. If you go home, you will have to push the throttle up by hand. What does the 1969 rule say?`, end: 'abort', yes: () => this.shut('abort'), alt: ['Keep landing', () => {}], go: 'Go home' }] : [{ ...dials, ring: null, open: true, clip: 'thrrule', h: 'Land, or go home?', t: () => 'Low gate is about 500 feet up, and you are below it. What does the 1969 rule say?', alt: ['Go home', 'stage'], go: 'Keep landing' }]),
      ...(I.ctl[TH].pos === 0 ? [] : [{ find: true, open: true, clip: 'thrbox21', want: [TH, 0], h: 'Take the throttle', t: () => 'The computer cannot work the engine, but you can. Find the switch that decides who has the throttle.', hints: [{ ...this.sw(TH), t: () => `THR CONT is that switch. ${tap} it to move it to MAN.` }] }]),
      ...(I.ctl[MC].pos === 1 ? [] : [{ find: true, open: true, clip: 'hold', want: [MC, 1], h: 'Take the stick too', t: () => 'To fly the landing by hand you need to steer as well. Find the switch that gives you the stick.', hints: [{ ...this.sw(MC), t: () => `PGNS MODE CONTROL. ${tap} it down to ATT HOLD.` }] }]),
      { open: true, h: 'You have it all', t: () => `Hold ${T ? 'Up' : 'R'} for more thrust and ${T ? 'Down' : 'F'} for less. ${T ? 'The stick tilts' : 'The arrow keys tilt'} Eagle, and it stays tilted. It is leaning back now to slow down, so level it as your drift nears zero. Keep your fall under 5 feet a second.`, go: 'Fly it' },
      { last: true, t: () => '' },
    ];
  }
  /** A thruster that will not shut off. The clock decides whether to land. */
  jet() {
    const h = this.h, f = h.fault, I = h.ins, tap = h.ui.touch ? 'Tap' : 'Click', m = Math.floor((h.sim().t - f.h.tig) / 60), early = h.sim().t - f.h.tig < 300, eye = new THREE.Vector3(.1, .74, -1.28), all = this.spot(.022, .205, .492, .636, -1.705, .138), qty = this.face('LMRCSAQtyInd');
    if (f.spin) {
      const ball = this.spot(-.385, -.21, .455, .6, -1.75, .138);
      return [
        { ...this.sw(M), ring: null, open: true, h: h.again ? 'Still out of control' : 'Eagle is spinning', t: () => (h.again ? '' : 'MASTER ALARM, a red RCS TCA light, and Eagle is turning. ') + (I.quadOff.has('4A') ? 'The stuck thruster is off, but the computer still can\'t steer. ' : 'A thruster is stuck on, and the computer can\'t stop the spin. In about ' + f.out() + ' you black out. ') + LEFT, go: 'Work the problem' },
        ...(I.quadOff.has('4A') ? [] : [
          { ...all, ring: null, on: () => { I.master = false; }, open: true, clip: 'jetbox1', h: 'Read the flags', t: () => 'Each pair of thrusters has a flag (the chart says tb) and a switch under it. Gray is open and good. Striped is shut. Red has failed. Find the red one.', go: 'Found it' },
          { ...all, ring: null, find: true, open: true, clip: 'jetoff', want: [Q4, () => I.quadOff.has('4A'), -1], h: 'Stop the push', t: () => 'First cut off the stuck thruster\'s fuel, or the spin keeps growing. Use the switch under the red flag. System A is the left half.', hints: [{ ...this.face(Q4), t: () => `This is QUAD 4 in system A. ${tap} it down to DISABLE. It springs back by itself.` }] }]),
        ...[...I.slammed].map((q, k, all4) => { const n = QUAD_SW(q), name = `QUAD ${q[0]} in system ${q[1]}`, want = [n, () => !I.slammed.has(q), 1]; return k ? { ...this.face(n), open: true, clip: 'jetrule2', want, h: `${all4.length - k} to go`, t: () => `Now ${name}. ${tap} it up to ENABLE.` }
          : { ...all, ring: null, find: true, open: true, clip: 'jetrule2', want, h: 'Get control back', t: () => `Nothing slows a spin in space. The thrusters that could stop it are shut off: four other flags are striped. The 1969 rule says to open what you need. Start with ${name}.`, hints: [{ ...this.face(n), t: () => `${tap} this switch up to ENABLE. Its flag turns gray.` }] }; }),
        { ...ball, ring: null, clock: true, clip: 'jetrule2', h: 'Is it stopping?', t: () => 'The clock is running. Watch the ball. The computer has its thrusters back and is slowing the spin.', until: () => f.rate() < 1.5 && (f.calm || 0) > 3 },
        { ...ball, ring: null, clip: 'jetrule2', end: 'abort', alt: ['Keep landing', 'land'], go: 'Go home', h: 'Land, or go home?', t: () => `You have control again. Low gate is about 500 feet up, and you are at ${(Math.round(h.sim().alt() / .3048 / 10) * 10).toLocaleString('en-US')} feet. What does the 1969 rule say?` },
        { last: true, t: () => '' },
      ];
    }
    return [
      { ...this.sw(M), ring: null, open: true, h: h.again ? 'Still stuck on' : 'Something just failed', t: () => (h.again ? 'The thruster is still firing. ' : 'MASTER ALARM, a red RCS TCA light, and a rumble that will not stop. One of your 16 thrusters is stuck on, and the computer keeps firing others to fight it. ') + (f.left() ? `In about ${f.left()} the A tanks run dry and half your thrusters quit. ` : 'The A tanks are dry, and half your thrusters are dead. ') + LEFT, go: 'Work the problem' },
      { ...all, ring: null, on: () => { I.master = false; }, open: true, clip: 'jetbox1', h: 'Find the red flag', t: () => 'The thrusters are wired in pairs. Each pair has a flag (the chart says tb) and a switch under it. Gray is good. How many are red, and in which system?', go: 'Just one' },
      { ...all, ring: null, open: true, clip: 'jetbox10', h: 'Stuck on, or dead?', t: () => 'A thruster that will not light turns its flag red too. Yours is roaring, and Eagle keeps getting pushed. So what is box 10\'s answer?', go: 'Jet failed on' },
      ...(I.quadOff.has('4A') ? [] : [{ ...all, ring: null, find: true, open: true, clip: 'jetoff', want: [Q4, () => I.quadOff.has('4A'), -1], h: 'Shut it off', t: () => 'You can\'t fix the thruster, but you can cut off its fuel. Use the switch under the red flag. System A is the left half.', hints: [{ ...this.face(Q4), t: () => `This is QUAD 4 in system A. ${tap} it down to DISABLE. It springs back by itself.` }] }]),
      { ...this.face(Q4), open: true, clip: 'jetoff', h: 'Quiet again', t: () => 'The flag is striped, the red light is out and the rumble is gone. Its partner is off too, so you have 14 thrusters left, and the computer knows it.' },
      { ...qty, ring: null, clip: 'jetrule', h: 'Land, or go home?', t: () => `PDI is when your engine lit. That was ${m} minute${m === 1 ? '' : 's'} and ${Math.floor((h.sim().t - f.h.tig) % 60)} seconds ago. What does the 1969 rule say?`, ...(early ? { end: 'abort', alt: ['Keep landing', 'land'], go: 'Go home' } : { end: 'land', alt: ['Go home', 'abort'], go: 'Keep landing' }) },
      { last: true, t: () => '' },
    ];
  }
  /** A hole in the cabin. Eagle's own emergency page; the height decides whether to land. */
  leak() {
    const h = this.h, f = h.fault, I = h.ins, tap = h.ui.touch ? 'Tap' : 'Click', low = h.sim().alt() < 152.4, shelf = this.wall(CB), dial = this.face('LMCabinPressMeter'), psi = () => (I.cabPsi ?? 4.8).toFixed(1);
    const turn = (n, name, to, x, more) => ({ find: true, open: true, clip: 'leak2', want: [n, 2], h: x, t: () => more, hints: [{ ...this.valve(n), t: () => `This is ${name}. ${tap} it until it points to ${to}.` }] });
    return [
      { ...this.sw(M), ring: null, open: true, h: h.again ? 'Still leaking' : 'Something just failed', t: () => (h.again ? 'The oxygen is still roaring out. ' : 'MASTER ALARM, a red CABIN light and a roar of air. The cabin has a hole in it. ') + `In about ${h.left()} the oxygen runs out and you black out. ` + LEFT, go: 'Work the problem' },
      { ...dial, on: () => { I.master = false; }, open: true, clip: 'leak1', h: 'Where the oxygen goes', t: () => `CABIN PRESS should read 4.8. It reads ${psi()}. The roar is the CABIN REPRESS valve. It opened by itself to fill the cabin, and the oxygen goes straight out of the hole.` },
      ...(I.ctl[PA].pos === 2 ? [] : [turn(PA, 'PRESS REG A', 'EGRESS', 'Save it for the suits', 'EGRESS gives the oxygen to your suits and lets the cabin go. The page wants two valves moved. They are on the right wall, behind Aldrin. Start with PRESS REG A.')]),
      ...(I.ctl[PB].pos === 2 ? [] : [turn(PB, 'PRESS REG B', 'EGRESS', 'Now the other one', 'PRESS REG B does the same job. Both have to be on EGRESS.')]),
      ...(I.ctl[CV].pos === 2 ? [] : [{ ...turn(CV, 'CABIN REPRESS', 'CLOSE', 'Make sure it stays shut', 'The roar stopped and the red light is out. Step 3 closes the CABIN REPRESS valve by hand.'), clip: 'leak3' }]),
      ...(I.ctl[CB].pos ? [] : [{ find: true, open: true, clip: 'leakcb', want: [CB, 1], h: 'Pull its breaker', t: () => 'Step 4 takes away the valve\'s power, so it cannot open again. The 16 means panel 16, the breakers on the right wall.', hints: [{ ...shelf, t: () => `${tap} the CABIN REPRESS breaker to pull it out.` }] }]),
      { ...dial, ring: null, clip: 'leakrule', h: 'Land, or go home?', t: () => `The cabin's air is going, but your suits will keep you alive. Low gate is about 500 feet up. You are at ${(Math.round(h.sim().alt() / .3048 / 10) * 10).toLocaleString('en-US')} feet. What does the 1969 rule say?`, ...(low ? { end: 'land', alt: ['Go home', 'abort'], go: 'Keep landing' } : { end: 'abort', alt: ['Keep landing', 'land'], go: 'Go home' }) },
      { last: true, t: () => '' },
    ];
  }
  /** An oxygen valve on the right wall, seen from in front of it. */
  valve(n) { const s = this.sw(n, .42, 42); return { ...s, n: new THREE.Vector3(-.12, .12, -.985).normalize() }; }
  /** A breaker on the panel to the right. */
  wall(B) { const I = this.h.ins, s = { ...this.sw(B, .36, 40), n: new THREE.Vector3(-.94, .34, 0).normalize() }; s.ring = () => { const b = new THREE.Box3().setFromObject(I.ctl[B].meshes[0]), g = .012, x = b.min.x; return [[b.min.y - g, b.min.z - g], [b.max.y + g, b.min.z - g], [b.max.y + g, b.max.z + g], [b.min.y - g, b.max.z + g]].map(([y, z]) => new THREE.Vector3(x, y, z)); }; return s; }
  /** The 1202. The alarm is real: the 1969 program raises it when the radar takes too much of its time. */
  prog() {
    const h = this.h, tap = h.ui.touch ? 'Tap' : 'Click', pad = this.pad();
    return [
      { ...pad, open: true, h: 'The computer has a problem', t: () => (h.again ? 'The computer is still overloaded. ' : 'The yellow PROG light came on by the keypad. The computer is still flying Eagle. ') + LEFT, go: 'Work the problem' },
      { ...pad, find: true, open: true, clip: 'v05', keys: 'V05N09E', h: 'Ask it why', t: () => 'This page has the keys that call up an alarm. The last E is ENTR.', hints: [{ t: () => `Verb 05, noun 09 means "show me the alarm." ${tap} the framed keys.` }] },
      { ...pad, open: true, clip: 'a1202s', h: 'Look it up', t: () => 'Find the number from the top line of the display in the handbook. How many stars does it have?' },
      { ...pad, open: true, clip: 'star', h: 'Go on, or go home?', t: () => 'Here is what the stars mean. R00 is the computer idling, with nobody flying. Your call.', go: 'Keep going', alt: ['Abort', 'abort'] },
      { ...pad, find: true, open: true, clip: 'v05', keys: 'KR', h: 'Clear it', t: () => 'The same page says how to give the screen back and put the light out.', hints: [{ t: () => `${tap} KEY REL to give the screen back, then RSET to put the light out.` }] },
      { find: true, open: true, clip: 'rrcause', want: [RR, 2], h: 'Stop the cause', t: () => 'It will come back until the cause is gone. NASA found the cause after the flight, and this is their report. Find the knob and set it.', hints: [{ ...this.sw(RR), t: () => `Eagle was not using this radar, but off LGC it flooded the computer with signals. ${tap} the knob to LGC.` }] },
      { last: true, t: () => '' },
    ];
  }
  go(i, how) {
    if (this.steps[i]?.last) return this.shut(this.s?.end || 'fixed'); super.go(i, how); if (i === 1) this.h.fault.radio.work();
    if (!this.alt) {
      const b = () => { const e = document.createElement('button'); e.type = 'button'; return e; }; this.used = 0; this.alt = b(); this.alt.onclick = () => { const a = this.steps[this.i].alt?.[1]; if (typeof a === 'function') { a(); this.go(this.i + 1); } else this.shut(a || 'ignored'); }; this.row.append(this.alt);
      this.clk = b(); this.clk.className = 'clk'; this.clk.onclick = () => { running = !running; try { localStorage.setItem('realtime', running ? '1' : '0'); } catch {} this.tell(); }; this.card.insertBefore(this.clk, this.row); this.tell(); this.ill = document.createElement('p'); this.ill.className = 'ill'; this.card.insertBefore(this.ill, this.row);
    }
    this.card.classList.toggle('brief', this.i === 0); this.next.style.display = this.s.clock ? 'none' : ''; const o = this.steps[this.i], t = this.rev ? '' : o.alt ? o.alt[0] : o.open ? 'Ignore it' : ''; this.alt.textContent = t; this.alt.style.display = t ? '' : 'none';
    this.clk.style.display = this.i === 0 && !this.s.pair && this.h.sim().sw.mode === 'auto' ? '' : 'none'; this.card.classList.toggle('find', !!o.find && !this.rev); if (o.find && !this.rev) this.dress(); if (o.yes && !this.rev) { const n = this.next.onclick; this.next.onclick = () => { o.yes(); if (this.on) n(); }; }
    if (!this.def) { this.def = document.createElement('p'); this.def.className = 'def'; this.def.setAttribute('role', 'status'); this.p.after(this.def); } this.def.textContent = ''; if (this.on) mark(this.p, this.def);
  }
  tell() { this.clk.textContent = running ? 'Clock: keeps running. Tap to stop it' : 'Clock: stopped while you work. Tap to let it run'; }
  /** Is there a hint still to give on this step? */
  get more() { const s = this.steps[this.i]; return !!s?.find && !this.rev && (s.given || 0) < s.hints.length; }
  dress() { if (!this.more) return; if (!this.s.given || this.s.keys) this.s.ring = null; this.next.textContent = 'Hint'; this.next.onclick = () => this.hint(); }
  hint() { const s = this.steps[this.i], K = { ki: this.ki }; Object.assign(s, s.hints[s.given || 0]); s.given = (s.given || 0) + 1; this.used++; this.said[this.i] = s.t(); this.go(this.i, 'hint'); if (s.keys) this.again(K); }
  /** With no hint, the camera stays where the player has it. */
  aim() { const s = this.s; if (s.find && !s.aim) { this.top0 = this.card.getBoundingClientRect().top; this.b = null; this.k = 1; return; } super.aim(); }
  tapped(x, y) { if (this.s.pair && !this.rev && this.ring.style.display === 'block') { const q = this.ring.getBoundingClientRect(); if (x > q.left && x < q.right && y > q.top && y < q.bottom) { this.shut(this.near(x, y) === 'AbortSwitch' ? 'abort' : 'stage'); return true; } } return this.more ? false : super.tapped(x, y); }
  key(k) { const w = this.s.keys?.[this.ki]; if (this.more && w && k !== w && this.k >= 1) { this.p.textContent = 'Not that key. Check the page, or take a hint.'; return true; } const r = super.key(k); if (this.more) { this.next.textContent = 'Hint'; this.next.onclick = () => this.hint(); } return r; }
  update(dt) { super.update(dt); if (this.on && this.s.until?.()) this.go(this.i + 1); if (!this.on) return; const f = this.h.feels?.() || ''; if (this.ill && this.ill.textContent !== f) this.ill.textContent = f; if (this.run) this.count.textContent = `${Math.round((this.h.guess?.()?.alt ?? this.h.sim().alt()) / .3048 / 100) * 100} ft`.replace(/(\d)(\d{3}) /, '$1,$2 '); }
  skip() { this.shut('skipped'); }
  leave() { this.shut(this.steps[this.i].open ? 'ignored' : 'land'); }
  shut(how) { if (!this.on) return; this.end(); this.h.close(how, this.used); }
}
/** One fault in one flight: when it comes, whether it is still there, and what it does if it is left. */
class Fault {
  /** `h`: ins, sim(), crew(), tig, ready(), card(fault), open(), say(text), out(). `at` is the time it comes. */
  constructor(h, at) {
    Object.assign(this, { h, at, on: false, how: '', air: 0, said: 0, hints: 0 }); const el = (t, id) => { const e = document.createElement(t); e.id = id; document.body.append(e); return e; };
    this.dim = el('div', 'stale'); /* the fan's darkness is drawn by js/life.js */ this.pill = el('button', 'fault'); this.pill.type = 'button'; this.pill.textContent = this.label; this.pill.onclick = () => this.ask(); this.radio = new Radio(this);
  }
  step(dt) {
    const s = this.h.sim(); if (this.gone) return;
    if (!this.on) { if (s.t < this.at || !this.h.ready() || !this.can()) return; this.on = true; this.start(); return; }
    if (!this.shown && (s.sw.abort || s.staged || s.landed)) return this.drop(); // aborted before the card came: there is no landing left to ask about
    this.tick(dt); if (s.landed) this.h.open()?.shut('ignored'); // time ran out with the card still up
  }
  /** Taken back before the player ever heard of it. Nothing the player or the abort has set is moved. */
  drop() { this.heal(); this.on = false; this.gone = true; this.air = 0; this.show(); }
  ask() {
    const I = this.h.ins; this.sw0 = [MS, 'AltRngMonSwitch', MC, TH, 'MANThrotSwitch'].map(n => [n, I.ctl[n].pos]); this.thr0 = this.h.sim().manThr; if (!this.shown) this.kn0 = (this.knobs || []).map(n => [n, I.ctl[n].pos]); this.shown = true; // where the player had everything when the card came
    this.d = ''; this.pill.style.display = 'none'; this.h.card(this); this.radio.open(); }
  /** The card closed. */
  /** Skipped: the switches the cards had the player move go back to where they were, and a spin is stopped. */
  restore() {
    const I = this.h.ins, s = this.h.sim(); for (const [n, p] of this.kn0 || []) for (let i = 0; i < 4 && I.ctl[n].pos !== p; i++) I.flip(n, I.ctl[n].pos > p ? -1 : 1);
    for (const [n, p] of this.sw0 || []) if (I.ctl[n].pos !== p) { I.set(n, p); if (n === MC) s.sw.mode = p === 2 ? 'auto' : p ? 'hold' : 'off'; else if (n === MS) s.sw.display = ['ags', 'pgns', 'radar'][p]; else if (n === TH) { s.sw.autoThrottle = !!p; s.manThr = p ? 0 : this.thr0; } }
    if (Math.hypot(...s.w) > .05) s.w = [0, 0, 0]; }
  close(how, hints = 0) { this.how = how; this.hints += hints; this.radio.closed(how); if (how === 'skipped') { this.heal(); this.undo?.(); this.restore(); this.on = false; this.gone = true; this.air = 0; } else this.done?.(); this.show(); }
  /** Every frame: the button that brings the card back, and the darkening. */
  show(card) { this.radio.step(card); const a = Math.max(0, Math.min(.97, (this.air - 15) / 60)); if (a !== this.a) { this.a = a; this.dim.style.opacity = a; } const d = this.still && !this.gone && !card && this.how === 'ignored' && !(this.kind !== 'fan' && this.h.sim().landed) ? 'block' : 'none'; if (d !== this.d) { this.d = d; this.pill.style.display = d; document.body.classList.toggle('noair', d === 'block'); } }
  get help() { return this.hints ? ` You used ${this.hints} hint${this.hints > 1 ? 's' : ''}.` : ' You worked it out without a hint.'; }
}
export class FanFault extends Fault {
  kind = 'fan'; knobs = [F, B]; get label() { return 'No air: suit fan'; }
  /** The air itself, and how it feels, belong to js/life.js. */
  get air() { return this.h.life.air; } set air(v) { this.h.life.air = v; } get said() { return this.h.life.said; } set said(v) {} get worst() { return this.h.life.worst; } get bare() { return this.h.life.bare; }
  get aborted() { const s = this.h.sim(); return this.how === 'abort' || !!s.sw.abort || !!s.staged && !s.lifted; }
  /** Is a crew with two dead fans still in its helmets? */
  get helmets() { return this.on && this.two && !this.bare && this.h.ins.ctl[F].pos === 2; }
  get still() { return this.on && !this.bare && (this.h.ins.ctl[F].pos !== 2 || !!this.h.ins.fan2Failed); }
  verdict() { return this.since < EARLY || this.two && this.h.ins.ctl[F].pos === 2 ? 'abort' : this.still ? 'hold' : ''; }
  can() { const C = this.h.ins.ctl; return C[F].pos === 1 && !C[B].pos; }
  start() { const I = this.h.ins; this.since = this.h.sim().t - this.h.tig; I.fan1Failed = true; I.fan2Failed = this.two = Math.random() < TWO; this.h.life.onFeel = n => { if (n === 3 && this.how && this.still) this.radio.hou('Eagle, your air is going bad. Get a fan running.'); }; this.ask(); }
  tick() { if (this.h.life.gone && !this.gone) { this.gone = true; this.how = 'out'; this.show(); } }
  feels() { return this.h.life.feels(); }
  /** Time left before passing out, in words. */
  left() { const m = Math.max(1, Math.round((OUT - this.air) / RISE)); return m === 1 ? 'a minute' : m + ' minutes'; }
  /** The button that brings the card back also stays up while two dead fans and a helmet are choking you. */
  show(card) { const how = this.how; if (this.helmets && how && how !== 'skipped' && how !== 'out') this.how = 'ignored'; super.show(card); this.how = how; this.dim.style.display = 'none'; this.h.life.show(); }
  /** Both fans dead: the rule's note says helmets and gloves off. The cabin holds so much more air that it stays fit to breathe. */
  off() { const l = this.h.life; l.bare = true; this.h.ins.master = false; this.h.say('Both of you take off your helmets and gloves, and breathe the cabin\'s air.' + (l.said ? ' Your head still hurts, but it gets no worse.' : '')); }
  heal() { const I = this.h.ins; I.fan1Failed = I.fan2Failed = false; this.h.life.clear(); I.master = false; }
  /** A line for the end of the flight. */
  note() {
    if (!this.on) return ''; const t = `Suit fan 1 quit ${clock(this.since)} after ignition${this.two && this.h.ins.ctl[F].pos === 2 ? ', and fan 2 was dead too' : ''}. `, ab = this.aborted;
    if (this.still) return t + (this.helmets ? 'You kept your helmet on, and no air was moving in your suit. ' : 'You left it, and no air was moving in your suit. ') + (this.said ? this.feels().replace('You feel', 'By the end you felt') + ' ' : '') + 'The handbook warns that this can make you pass out.';
    const abort = this.two || this.since < EARLY, why = this.two ? 'With both fans lost, the 1969 rule was to abort' : abort ? 'With one fan lost in the first five minutes, the 1969 rule was to abort' : 'With one fan lost after five minutes, the 1969 rule was to land, but not to stay';
    return t + why + `. You ${ab ? 'aborted' : 'kept going'}` + (ab === abort ? ', as the rule said.' : ', against the rule.') + (this.how === 'ignored' ? '' : this.help);
  }
}
/** The rendezvous radar floods the computer with pulses. What follows is the 1969 program's own doing. */
export class ProgFault extends Fault {
  kind = 'prog'; knobs = [RR]; dead = true; get label() { return 'Overloaded: 1202'; }
  get still() { return this.on && this.h.ins.ctl[RR].pos !== 2; }
  verdict() { return this.still && this.n > 3 ? 'hold' : ''; }
  can() { const s = this.h.sim(), c = this.h.crew(); return !!s.lr?.range && c.auto && !c.q.length && ['63', '64'].includes(s.agc.d.prog) && this.h.ins.ctl[RR].pos !== 2; }
  start() {
    const c = this.h.crew(), talk = c.alarmTalk.bind(c); this.n = 0; c.q.push(...'V16N68E');
    c.alarmTalk = x => { if (++this.n === 1) return talk(x); if (this.n === 2 || !this.still) return c.say('Aldrin', 'Another alarm.'); if (this.n % 3 === 0) this.h.say('The computer keeps falling behind. Turn the RENDEZVOUS RADAR knob to LGC.'); };
  }
  tick() {
    const s = this.h.sim(); s.steal = this.still && !s.landed && this.how !== 'abort' ? OVER : 0;
    if (!this.lit && this.n && s.agc.d.lamps12 & 0o400) { this.lit = true; this.since = s.t - this.h.tig; this.ask(); }
  }
  heal() { this.h.sim().steal = 0; delete this.h.crew().alarmTalk; }
  undo() { const c = this.h.crew(); c.later = []; c.q.push('K', 'R'); }
  note() {
    if (!this.lit || !this.on) return ''; const t = `The computer overloaded ${clock(this.since)} after ignition. `, many = this.n > 1 ? ` It raised ${this.n} alarms.` : '';
    if (this.how === 'abort') return t + 'You aborted. In 1969 Houston said "go," and Eagle landed.' + this.help; if (this.still) return t + 'You left the radar flooding it with signals.' + many; return t + 'You went on, as Houston did in 1969, and stopped the cause. Nobody knew the cause until after the flight.' + (this.how === 'ignored' ? '' : this.help);
  }
}
/** The landing radar stops. A breaker reset brings it back half the time. */
export class RadarFault extends Fault {
  kind = 'radar'; knobs = [LB]; dead = true; warm = 0; get label() { return 'No landing radar'; }
  get still() { return this.on && !this.back; }
  verdict() { return !this.still ? '' : this.h.sim().alt() < 3048 || this.lost && this.warm > WARM ? 'abort' : 'hold'; }
  can() { const s = this.h.sim(), c = this.h.crew(); return !!s.lr?.range && c.auto && !c.q.length && s.agc.d.prog === '63' && !this.h.ins.ctl[LB].pos; }
  start() { const s = this.h.sim(); this.lost = Math.random() < LOST; this.h.ins.lrFailed = true; if (s.agc.d.noun !== '68') this.h.crew().q.push(...'V16N68E'); }
  tick(dt) {
    const s = this.h.sim(), I = this.h.ins, ft = s.alt() / .3048;
    if (!this.lit && s.agc.d.lamps12 & 0o20) { this.lit = true; this.since = s.t - this.h.tig; return this.ask(); }
    if (this.cycled && !I.ctl[LB].pos) this.warm += dt;
    if (!this.back && !this.lost && this.warm > WARM) { this.back = true; I.lrFailed = false; if (this.how === 'ignored') this.h.say('The landing radar is working again.'); }
    if (this.back && !this.asked && this.warm > 17 && this.h.open()) { const c = this.h.crew(); if (!c.q.length) { this.asked = true; if (s.agc.d.noun !== '68') c.q.push(...'V16N68E'); } }
    if (!this.still || s.landed || this.how === 'abort' || !this.how) return;
    if (!this.ten && ft < 10000) { this.ten = true; this.radio.hou('Eagle, Houston. 10,000 feet and no radar. Abort.'); this.radio.told = true; }
    if (!this.low && ['65', '66'].includes(s.agc.d.prog) && ft > 400) { this.low = true; this.h.say('The computer thinks you are almost down. Look outside: you are still high. Take over, or abort.'); }
  }
  /** Every frame, also while the clock is stopped: has the breaker been pulled? */
  show(card) { if (this.on && !this.back && this.h.ins.ctl[LB].pos) { this.cycled = true; this.warm = 0; } super.show(card); }
  /** Puts the tapes back on the computer, as they were. */
  tapes() { const s = this.h.sim(), I = this.h.ins; if (I.ctl[MS].pos === 2) { I.set(MS, 1); s.sw.display = 'pgns'; } }
  done() { if (this.how !== 'ignored') this.tapes(); }
  heal() { this.h.ins.lrFailed = false; }
  note() {
    if (!this.on || !this.lit) return ''; const t = `The landing radar quit ${clock(this.since)} after ignition. `, ab = this.how === 'abort', help = this.how === 'ignored' ? '' : this.help;
    if (this.still && this.cycled && this.lost) return t + `Resetting its breaker did not help, and with no radar by 10,000 feet the 1969 rule was to abort. You ${ab ? 'aborted, as the rule said.' : 'kept going, against the rule.'}` + help;
    if (this.still) return t + (ab ? 'You aborted.' : 'You left it, and the computer had to guess your height. The 1969 rule was to abort by 10,000 feet.') + help;
    return t + `You reset its breaker, and it came back. The rule then was to go on. You ${ab ? 'aborted anyway.' : 'kept going, as the rule said.'}` + help;
  }
}
/** The descent engine's tanks leak. The pressure falls until the engine quits. */
export class EngineFault extends Fault {
  kind = 'engine'; dead = true; p = 246; get label() { return this.quit ? 'Engine out: go home' : 'Engine failing'; }
  get still() { const s = this.h.sim(); return this.on && !!this.lit && !s.staged; }
  verdict() { return this.h.sim().staged ? '' : 'stage'; }
  can() { const s = this.h.sim(); return s.engine && s.agc.d.prog === '63' && s.t > this.h.tig + 30; }
  start() { const I = this.h.ins, old = this.old = I.onSwitch; this.he0 = [I.he1, I.he2]; I.tankPress = this.p; I.onSwitch = (n, pos, o) => { old(n, pos, o); if (n === R1 && pos === 0) this.shut1 = true; if (n === R2 && pos === 2) this.open2 = true; }; }
  tick(dt) {
    const s = this.h.sim(), I = this.h.ins; if (s.staged) { I.tankPress = 0; if (!this.off) { this.off = s.t; I.master = false; this.h.say('You dropped the failing engine. The other one is taking you up.'); } return; }
    if (this.p > QUIT) this.p = Math.max(QUIT, this.p - dt * (this.lit ? DROP : 5)); I.tankPress = this.p; if (this.shut1 && this.open2) this.wait = (this.wait || 0) + dt;
    if (!this.lit && this.p < 220) { this.lit = true; this.since = s.t - this.h.tig; return this.ask(); }
    if (this.p <= QUIT) {
      s.sw.stop = true; if (!this.quit) { this.quit = true; this.quitAt = Math.round(s.alt() / .3048); this.pill.textContent = this.label; const o = this.h.open(); if (o) { o.end(); this.ask(); } else { this.h.say('The descent engine quit. You are falling.'); this.radio.hou('Eagle, your engine is out! Abort stage! Abort stage!'); } }
      else if (this.how === 'abort' && !this.again && (this.dark = (this.dark || 0) + dt) > 8) { this.again = true; this.h.say('ABORT uses the engine that just died.'); this.radio.hou('Eagle, that engine is dead. Use abort stage.'); }
    } else if (this.p < 130 && !this.warned && this.how) { this.warned = true; this.radio.hou('Eagle, Houston. You are about to lose the engine. Abort stage.'); }
  }
  left() { const n = (this.p - QUIT) / DROP; return n > 100 ? `${Math.round(n / 60)} minutes` : n > 50 ? 'a minute' : `${Math.max(5, Math.round(n / 5) * 5)} seconds`; }
  /** The button that brings the card back stays up after a wrong choice too, while the engine is dead. */
  show(card) { const how = this.how; if (this.quit && this.still && (how === 'abort' || how === 'land')) this.how = 'ignored'; super.show(card); this.how = how; }
  heal() { const I = this.h.ins; I.tankPress = 0; I.master = false; [I.he1, I.he2] = this.he0; if (this.quit) this.h.sim().sw.stop = false; I.onSwitch = this.old; this.quit = false; }
  note() {
    if (!this.on || !this.lit) return ''; const s = this.h.sim(), help = this.how === 'ignored' || s.sw.abort ? '' : this.help, t = `The descent engine began losing pressure ${clock(this.since)} after ignition. `, at = this.quit ? ` The engine quit at ${this.quitAt.toLocaleString('en-US')} feet.` : '';
    if (s.staged) return t + (s.sw.abort ? 'You pushed ABORT, which uses that same engine, and then had to leave it behind with ABORT STAGE.' : 'You pushed ABORT STAGE, as the 1969 rule said.') + at + help;
    return t + (s.sw.abort ? 'You pushed ABORT, which uses that same engine.' : 'You kept going.') + at + ' The 1969 rule was ABORT STAGE.' + help;
  }
}
/** The computer's throttle commands stop reaching the engine. Only the hand throttle works. */
export class ThrottleFault extends Fault {
  kind = 'throttle'; dead = true; get label() { return 'Throttle stuck'; }
  get still() { const s = this.h.sim(); return this.on && !s.staged && s.sw.autoThrottle; }
  verdict() { return this.high && !this.h.sim().landed ? 'abort' : this.still ? 'hold' : ''; }
  /** Half the time well above low gate, half below it. Taking over by hand brings it on at once, so it can't be missed. */
  can() { const s = this.h.sim(), a = s.alt() / .3048; this.gate ??= Math.random() < .5 ? 900 + 1300 * Math.random() : 340 + 130 * Math.random(); return a > 300 && s.engine && ['64', '65', '66', '67'].includes(s.agc.d.prog) && (a < this.gate || s.sw.mode !== 'auto' || !s.sw.autoThrottle); }
  start() {
    const s = this.h.sim(), stuck = s.cmd; let real = stuck; this.since = s.t - this.h.tig; this.at0 = Math.round(s.alt() / .3048); this.high = this.at0 > 520;
    Object.defineProperty(s, 'cmd', { configurable: true, enumerable: true, get: () => stuck, set: v => { real = Math.max(0, Math.min(3428, real + v - stuck)); } }); this.free = () => Object.defineProperty(s, 'cmd', { configurable: true, enumerable: true, writable: true, value: real }); this.n = 0;
  }
  tick(dt) {
    const s = this.h.sim(); if (!this.lit) { if ((this.n += dt) > 2) { this.lit = true; this.high = s.alt() > 152.4; this.ask(); } return; } if (s.staged) { if (this.free) { this.free(); this.free = null; } return; }
    if (!s.sw.autoThrottle) { this.took = true; if (s.sw.mode === 'auto' && !s.landed && !s.sw.abort) { if (!this.told2) { this.told2 = true; this.h.say('The computer can steer, but it can\'t work the engine. Tap Manual for the throttle.'); } } else this.told2 = false; } else if (this.took && this.how === 'fixed') { this.how = 'ignored'; this.h.say('The automatic throttle is still stuck. Take it back with THR CONT.'); } if (this.still && s.sw.abort && !this.told) { this.told = true; this.h.say('The computer still can\'t throttle this engine up.'); this.radio.hou('Eagle, that engine won\'t throttle up. Use abort stage.'); }
  }
  /** Going home on the descent engine: the computer can't open the throttle, so the crew does. */
  done() { if (this.how === 'abort') this.full(); }
  /** Also when the player had the throttle already and pushes ABORT. Said once. */
  full() { const s = this.h.sim(); if (!s.sw.autoThrottle && s.manThr >= .84) return; this.h.ins.set(TH, 0); this.h.ins.set('MANThrotSwitch', 1); s.sw.autoThrottle = false; s.manThr = .84; this.took = true; this.h.say('You take the throttle and push it all the way up by hand. The computer steers.'); }
  heal() { this.free?.(); this.free = null; }
  note() {
    if (!this.on || !this.lit) return ''; const s = this.h.sim(), t = `The automatic throttle stuck at ${this.at0.toLocaleString('en-US')} feet. `, help = this.how === 'ignored' ? '' : this.help;
    if (this.high) return t + 'Above 500 feet, the 1969 rule was to abort. You ' + (s.sw.abort || s.staged ? 'aborted, as the rule said.' : 'kept landing, against the rule.') + (this.still && !s.staged ? ' Nobody was working the engine.' : '') + help;
    if (s.staged) return t + 'You left on the ascent engine. Below 500 feet, the 1969 rule was to take the throttle and land.' + help;
    if (s.sw.abort) return t + (this.still ? 'You pushed ABORT, but nobody was working the engine.' : 'You pushed ABORT and worked the throttle by hand.') + ' Below 500 feet, the 1969 rule was to take the throttle and land.' + help;
    if (this.took && !this.still) return t + 'You took the throttle and flew it by hand, as the 1969 rule said.' + help; return t + 'You left it, and nobody was working the engine. The 1969 rule was to switch to the hand throttle and land.';
  }
}
/** A hole in the cabin, and an emergency valve that feeds it all the oxygen. */
export class LeakFault extends Fault {
  kind = 'leak'; knobs = [PA, PB, CV, CB]; dead = true; get label() { return 'Cabin leak'; }
  /** Is the emergency valve pouring oxygen into the cabin? Handbook Vol. I, 3-141. */
  get open() { const C = this.h.ins.ctl, p = C[CV].pos; return p === 0 || p === 1 && !C[CB].pos && !(C[PA].pos === 2 && C[PB].pos === 2); }
  get still() { return this.on && !!this.lit && this.open && !this.h.sim().staged; }
  verdict() { return !this.low ? 'abort' : this.still ? 'hold' : ''; }
  can() { const s = this.h.sim(); this.low ??= s.t - this.h.tig > 400; return s.engine && (!this.low || s.alt() / .3048 < 480); }
  start() { const I = this.h.ins; I.cabPsi = 4.8; I.suitPsi = 4.85; I.o2 = 1; this.since = this.h.sim().t - this.h.tig; }
  tick(dt) {
    const h = this.h, I = h.ins, s = h.sim(); if (!this.lit) { if ((I.cabPsi -= .06 * dt) < 4.15) { this.lit = true; I.o2Rush = I.cabOpen = true; this.ask(); } return; }
    const go = this.still; I.cabOpen = go; I.o2Rush = go && I.o2 > 0; I.cabPsi = Math.max(0, I.cabPsi + (I.o2Rush ? 3.5 - I.cabPsi : -I.cabPsi) * Math.min(1, dt / 18));
    if (go) I.o2 = Math.max(0, I.o2 - dt / DRY); const want = I.o2 <= 0 ? 0 : I.ctl[PA].pos === 2 && I.ctl[PB].pos === 2 ? 3.8 : 4.85; I.suitPsi += (want - I.suitPsi) * Math.min(1, dt / 10);
    const n = [.5, .15, 0].filter(x => I.o2 <= x).length; if (n > this.said) h.say(['Half of your oxygen is gone.', 'Your oxygen is almost gone. Close the CABIN REPRESS valve.', 'The oxygen is gone. Your suit is losing pressure.'][n - 1]); if (n > this.said && n < 3 && this.how) this.radio.hou(n === 1 ? 'Eagle, Houston. Half of your oxygen is gone. Close that valve.' : 'Eagle, you are almost out of oxygen. Close that valve now.'); this.said = n;
    if (I.o2 <= 0) this.air += dt * 75 / FADE; if (this.air >= 75) { this.gone = true; this.how = 'out'; this.show(); h.sound()?.rush(0); h.out(); }
  }
  show(card) { super.show(card); const v = this.h.ins.o2Rush && !this.gone ? 1 : 0; if (v !== this.v) { this.v = v; this.h.sound()?.rush(v); } }
  left() { const m = Math.max(1, Math.round(((this.h.ins.o2 ?? 1) * DRY + FADE) / 60)); return m === 1 ? 'a minute' : m + ' minutes'; }
  heal() { const I = this.h.ins; I.cabPsi = I.suitPsi = I.o2 = undefined; I.o2Rush = I.cabOpen = false; I.master = false; }
  note() {
    if (!this.on || !this.lit) return ''; const t = `The cabin began to leak ${clock(this.since)} after ignition. `, ab = this.how === 'abort' || this.how === 'stage', help = this.how === 'ignored' ? '' : this.help, gone = Math.round((1 - this.h.ins.o2) * 100);
    if (this.still) return t + `You left the emergency valve open, and it blew ${gone}% of your oxygen out of the hole.`;
    if (this.how === 'ignored') return t + 'You closed the valve and kept going.';
    return t + (this.low ? 'Below 500 feet, the 1969 rule was to land. You ' + (ab ? 'aborted, against the rule.' : 'kept landing, as the rule said. After that, it was to lift off at the next good chance.') : 'Above 500 feet, the 1969 rule was to abort. You ' + (ab ? 'aborted, as the rule said.' : 'kept landing, against the rule.')) + help;
  }
}
/** Jet A4R sticks on. It pushes sideways, so tilting the engine cannot cancel it and the computer has to fight it. */
export class JetFault extends Fault {
  kind = 'jet'; dead = true; used = 0; usedB = 0; get label() { return this.spin ? 'Out of control' : 'Thruster stuck on'; }
  get still() { const I = this.h.ins; return this.on && !!this.lit && (!I.quadOff.has('4A') || this.spin && !!I.slammed.size); }
  /** Time until the spin blacks the crew out: sight blurs near one turn a second, as on Gemini 8. */
  out() { const m = Math.max(1, Math.round((370 - this.rate()) / 1.9 / 60)); return m === 1 ? 'a minute' : m + ' minutes'; }
  rate() { return Math.abs(this.h.sim().w[0]) * 180 / Math.PI; }
  verdict() { return this.spin ? this.still ? 'lost' : 'abort' : this.early ? 'abort' : this.still ? 'hold' : ''; }
  can() { const s = this.h.sim(); return s.engine && s.t > this.h.tig + 60 && !!this.h.ins.jetsChanged; }
  start() { const I = this.h.ins, s = this.h.sim(); this.since = s.t - this.h.tig; this.early = this.since < 294; this.kg = s.rcs; this.off0 = [...I.quadOff]; I.stuckJet = '4R'; this.spin ??= Math.random() < 1 / 3; if (this.spin) { for (const q of ['2A', '3A', '1B', '4B']) I.slammed.add(q); this.pill.textContent = this.label; } I.jetsChanged(); }
  tick(dt) {
    const h = this.h, I = h.ins, s = h.sim(), A = I.quadOff, a5 = s.agc.ch[5], a6 = s.agc.ch[6], ones = v => { let n = 0; for (; v; v &= v - 1) n++; return n; };
    if (!this.lit) { if ((this.n = (this.n || 0) + dt) > (this.spin ? 6 : 2) && I.jetRaw[6] & ~64 & 255) { this.lit = true; I.jetRed = '4A'; this.ask(); } }
    this.used += dt * BURN * (ones(a5 & 0b01100110) + ones(a6 & 0b01101100)); this.usedB += dt * BURN * (ones(a5 & 0b10011001) + ones(a6 & 0b10010011));
    if (this.lit && !I.dryA) I.jetLean = Math.max(0, 100 * (this.used - this.usedB) / 287);
    if (!I.dryA && this.used >= TANK) { I.dryA = true; I.jetsChanged(); this.dry = true; if (!s.landed) h.say('The A tanks are empty. Half of your thrusters are dead.'); }
    else if (this.still && this.how && this.used > TANK / 2 && !this.told) { this.told = true; if (!s.landed) { h.say('Half of the fuel in the A tanks is gone.'); if (!this.spin) this.radio.hou('Eagle, Houston. You\'re getting low on thruster fuel.'); } }
    if (this.spin && this.lit) { const w = this.rate(); this.top = Math.max(this.top || 0, w); this.calm = w < 1.5 ? (this.calm || 0) + dt : 0; if (this.how === 'ignored' && this.still && w > 40 && !this.warned) { this.warned = true; h.say(`Eagle is turning all the way around every ${Math.round(360 / w)} seconds.`); } }
    if (this.spin && this.lit) { const w = this.rate(); this.air = Math.max(0, this.air + dt * (w > 200 ? (w - 200) / 100 : -3)); if (this.air > 3 && !this.blur) { this.blur = true; h.say('Your sight is blurring from the spin.'); } if (this.air >= 75) { this.gone = true; this.how = 'out'; I.master = false; this.show(); return h.out(); } }
    const wrong = [...A].find(q => q !== '4A'); if (wrong && !this.wrong && this.still) h.say('That pair was fine. Push its switch back up to ENABLE.'); this.wrong = wrong;
  }
  left() { const n = (TANK - this.used) / RATE / 60; return this.dry ? '' : n < 1.5 ? 'a minute' : Math.round(n) + ' minutes'; }
  heal() { const I = this.h.ins, s = this.h.sim(); I.stuckJet = ''; I.jetRed = ''; I.dryA = false; I.jetLean = 0; I.slammed.clear(); I.jetsChanged(); I.master = false; s.rcs = this.kg; }
  undo() { const I = this.h.ins; I.quadOff.clear(); for (const q of this.off0) I.quadOff.add(q); I.jetsChanged(); }
  note() {
    if (!this.on || !this.lit) return ''; const s = this.h.sim(), t = `A thruster stuck on ${clock(this.since)} after ignition. `, ab = s.sw.abort || s.staged && !s.lifted, help = this.how === 'ignored' ? '' : this.help, burnt = Math.round(100 * (this.kg - s.rcs) / 287);
    if (this.spin) { const top = ` Eagle reached ${Math.round(this.top || 0)} degrees a second.`; if (this.still) return t + 'The thrusters that could fight it were shut off, and you left them that way.' + top + ' The 1969 rule was to open what you need to steer, then abort.'; return t + 'You shut it off and opened the pairs that stopped the spin.' + top + ' Above 500 feet, the 1969 rule was to abort. You ' + (ab ? 'aborted, as the rule said.' : 'kept landing, against the rule.') + help; }
    if (this.still) return t + `You left it firing. The fight with it burned ${burnt}% of your thruster fuel` + (this.dry ? ', and the A tanks ran dry.' : '.') + ' The 1969 books say to shut off that pair.';
    return t + 'You shut off its pair. ' + (this.early ? 'In the first 5 minutes, the 1969 rule was to abort. You ' + (ab ? 'aborted, as the rule said.' : 'kept landing, against the rule.') : 'After 5 minutes, the 1969 rule was to land, but not to stay. You ' + (ab ? 'aborted, against the rule.' : 'kept landing, as the rule said.')) + help;
  }
}
export const FAULTS = { fan: FanFault, prog: ProgFault, radar: RadarFault, engine: EngineFault, throttle: ThrottleFault, leak: LeakFault, jet: JetFault };
