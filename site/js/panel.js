// SPDX-License-Identifier: GPL-2.0-or-later
// Which controls do something: what each one does, gold rings round them, and a note when you touch any control.
import * as THREE from 'three'; import { MANUAL } from './manual.js';
const G = 'Chooses what a gauge shows.', LX = 'Sets how sensitive the cross-shaped drift needles are.', SX = ['Fine: 20 ft/s at the edge', 'Coarse: 200 ft/s at the edge'];
/** Not connected, for a reason worth saying. */
const IDLE = { ...Object.fromEntries([['DeadBandSwitch', 'Dead band'], ['ATTTranslSwitch', 'Up thrusters, two or four'], ['BALCPLSwitch', 'Balanced thrusters']].map(([n, t]) => [n, [t, 'Works only with the backup computer, which this game does not have. With the main computer flying it did nothing in 1969 either.']])), ModeControlAGSSwitch: ['Backup mode control', 'For the backup computer, which this game does not have.'], AGSOperateSwitch: ['Backup computer power', 'For the backup computer, which this game does not have.'] };
/** name: [plain name, what it does, position names]. Everything else on the panels moves but is not connected. */
export const WORKS = {
  ModeControlPGNSSwitch: ['PGNS mode control', 'Who steers Eagle.', ['Off: the computer fires no thrusters. Push the stick all the way over to fire four thrusters yourself', 'Attitude hold: you', 'Auto: the computer']],
  GuidContSwitch: ['Guidance control', 'Which computer flies.', ['Backup: it is not simulated, so nothing steers', 'Main computer']],
  THRContSwitch: ['Throttle control', 'Who works the throttle.', ['Manual: Up and Down are your throttle', 'Auto: the computer']],
  EngineArmSwitch: ['Engine arm', 'Arms the descent engine. Moving it cuts the engine off.', null],
  ModeSelSwitch: ['Mode select', 'What feeds the height and speed tapes.', ['Backup system', 'Main computer', 'Landing radar']],
  AltRngMonSwitch: ['Height or range', 'Range is for finding Columbia. It has no reading here, so the tapes go blank. Put it back to Height to see how high you are.', ['Height', 'Range']],
  LeftXPointerSwitch: ['Drift cross scale', LX, SX], RightXPointerSwitch: ['Drift cross scale, Aldrin\'s side', LX, SX],
  MasterAlarm1: ['Master alarm', 'Push it to stop the alarm tone and put out this light. The cause stays lit on the panels.', null], MasterAlarm2: ['Master alarm', 'Push it to stop the alarm tone and put out this light. The cause stays lit on the panels.', null],
  EventTimerCtlSwitch: ['Event timer reset and direction', 'Up resets, middle counts up, down counts down. A stopwatch for the crew; it does not affect the flight.', null], EventTimerStartSwitch: ['Event timer start and stop', 'Up starts it, down stops it. It is only a stopwatch.', null],
  EventTimerMinuteSwitch: ['Event timer minutes', 'Up adds ten minutes, down adds one.', null], EventTimerSecondSwitch: ['Event timer seconds', 'Up adds ten seconds, down adds one.', null],
  FloodSwitch: ['Flood light switch', 'Turns the cabin lights on or off.', ['All: here this looks the same as Overhead', 'Off', 'Overhead and forward']], LtgFloodOhdFwdKnob: ['Flood lights, commander\'s side', 'Turns the cabin lights up or down.', null],
  LtgAnunNumKnob: ['Number and warning light brightness', 'Dims or brightens the keypad display, the timers and the warning lights.', null], LtgORideNumSwitch: ['Number light override', 'On gives full brightness, whatever the knob says.', ['Off', 'On']], LtgORideAnunSwitch: ['Warning light override', 'On gives full brightness, whatever the knob says.', ['Off', 'On']],
  SuitFanRotary: ['Suit fan', 'Blows air through the suits. It is part of the hum you hear.', ['Off. No air is moving in your suit. In about six minutes you will pass out', 'Fan 1', 'Fan 2']],
  PressRegAValve: ['Oxygen regulator A', 'Sets the pressure of the oxygen in both suits. A and B work together.', ['Direct', 'Cabin', 'Egress: suits only', 'Closed']],
  PressRegBValve: ['Oxygen regulator B', 'Sets the pressure of the oxygen in both suits. A and B work together.', ['Direct', 'Cabin', 'Egress: suits only', 'Closed']],
  CabinRepressValveSwitch: ['Emergency oxygen valve', 'Refills the cabin with oxygen.', ['Open: your oxygen is pouring into the cabin', 'Auto: opens if the cabin leaks', 'Closed']],
  CabinRepressBreaker: ['Circuit breaker, emergency oxygen valve', 'Power for the valve that refills the cabin.', ['In', 'Out']],
  RCSQuad1ACmdEnableSwitch: ['Thruster pair 1, system A', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  RCSQuad2ACmdEnableSwitch: ['Thruster pair 2, system A', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  RCSQuad3ACmdEnableSwitch: ['Thruster pair 3, system A', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  RCSQuad4ACmdEnableSwitch: ['Thruster pair 4, system A', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  RCSQuad1BCmdEnableSwitch: ['Thruster pair 1, system B', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  RCSQuad2BCmdEnableSwitch: ['Thruster pair 2, system B', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  RCSQuad3BCmdEnableSwitch: ['Thruster pair 3, system B', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  RCSQuad4BCmdEnableSwitch: ['Thruster pair 4, system B', 'Shuts off two of the 16 thrusters. For a thruster that has failed.', ['Close', 'Center', 'Open']],
  DESHeReg1Switch: ['Descent helium 1', 'Helium pushes the fuel into your engine. One of the two valves must be open.', null], DESHeReg2Switch: ['Descent helium 2, the spare', 'Helium pushes the fuel into your engine. One of the two valves must be open.', null],
  RCSMainSovASwitch: ['Main thruster valve, system A', 'Shuts off half of the 16 thrusters. For a leak, or a tank that has run dry.', null], RCSMainSovBSwitch: ['Main thruster valve, system B', 'Shuts off half of the 16 thrusters. For a leak, or a tank that has run dry.', null],
  EngGimbalEnableSwitch: ['Engine gimbal', 'Lets the computer tilt the engine to keep Eagle balanced. Without it, the thrusters do more of the work.', ['Off: the engine stays where it points', 'Enabled']],
  MANThrotSwitch: ['Manual throttle', 'Whose throttle lever counts when the throttle is on manual.', ['Aldrin\'s side: your throttle does nothing', 'Yours']],
  CDRAudSBandSwitch: ['Houston radio', 'Carries Houston\'s voice.', ['Listen only. In this game Houston still answers you', 'Off: you can\'t hear Houston', 'Talk and listen']], CDRAudVHFASwitch: ['Columbia radio', 'Carries Mike Collins\'s voice.', ['Listen only', 'Off: you can\'t hear Columbia', 'Talk and listen']],
  CDRAudICSSwitch: ['Intercom', 'Lets you and Aldrin hear each other inside your helmets.', ['Listen only', 'Off: you can\'t hear Aldrin', 'Talk and listen']],
  LdgRadarBreaker: ['Circuit breaker, landing radar', 'Power for the radar that measures your height. Pull it out and the radar goes quiet.', ['In', 'Out']],
  SuitFan1Breaker: ['Circuit breaker, suit fan 1', 'Power for suit fan 1. Pull it out and that fan stops.', ['In', 'Out']],
  RendezvousRadarRotary: ['Rendezvous radar', 'Who points the radar that finds Columbia. Off LGC it can waste the computer\'s time, which is what set off the 1202 alarms on Apollo 11.', ['Auto track', 'Slew: by hand', 'LGC: the main computer']],
  GlycolRotary: ['Cooling pump', 'Moves coolant round the electronics. It is the whine you hear.', ['Main pumps off. The coolant warms up. In real life the electronics would depend on the small backup loop', 'Pump 1', 'Pump 2']],
  CDRAudMasterVol: ['Headset volume', 'Turns every voice channel up or down. Alarms stay loud.', null], CDRAudSBandVol: ['Houston volume', 'Turns Houston\'s radio up or down.', null], CDRAudVHFAVol: ['Columbia volume', 'Turns Mike Collins\'s radio up or down.', null], CDRAudICSVol: ['Intercom volume', 'Turns the intercom between you and Aldrin up or down.', null],
  CDRManualEngineStop: ['Engine stop', 'Shuts the engine down at once.', null], LMPManualEngineStop: ['Engine stop, Aldrin\'s side', 'Shuts the engine down at once.', null],
  ManualEngineStart: ['Engine start', 'Lights the engine by hand if it is armed. The computer can no longer shut it off: only a stop button can.', null],
  PlusXTranslationButton: ['Upward push', 'Fires the four thrusters that push Eagle up, and burns their fuel. Each push lasts two seconds here; the real one fired for as long as you held it.', null],
  RollSwitch: ['Roll control', 'Direct lets the stick fire two thrusters itself. Nothing stops the turn but you.', null], PitchSwitch: ['Pitch control', 'Direct lets the stick fire two thrusters itself. Nothing stops the turn but you.', null], YawSwitch: ['Yaw control', 'Direct lets the stick fire two thrusters itself. Nothing stops the turn but you.', null],
  ACAPropSwitch: ['Stick, proportional', 'Sends how far you push the stick to the computer, so a small push is a slow turn.', null], LeftACA4JetSwitch: ['Stick, four thrusters', 'Lets the stick, pushed all the way over, fire four thrusters itself. That works with PGNS mode control off.', null], LeftTTCATranslSwitch: ['Sideways control', 'Lets your left hand control slide Eagle. You use it near Columbia.', null],
  RateErrorMonSwitch: ['Rate and error monitor', 'Chooses what the yellow needles on your attitude ball show.', null], RightRateErrorMonSwitch: ['Rate and error monitor, right', 'The same, for Aldrin\'s ball.', null], AttitudeMonSwitch: ['Attitude monitor', 'Chooses which computer drives your attitude ball.', null], RightAttitudeMonSwitch: ['Attitude monitor, right', 'The same, for Aldrin\'s ball.', null],
  GyroTestLeftSwitch: ['Gyro test, which one', 'Chooses the turn-rate gyro to test.', null], GyroTestRightSwitch: ['Gyro test', 'Makes that needle read 5 degrees a second, up for plus and down for minus. It springs back.', null],
  LandingAntSwitch: ['Landing radar antenna', 'Tilts the antenna for the long descent or for the last part. Leave it on automatic.', null], RadarTestSwitch: ['Radar test', 'Feeds the radar a false signal to prove it works. In flight it hides the real readings, and the computer may light VEL because the numbers make no sense.', null], RCSXFeedSwitch: ['Thruster crossfeed', 'Joins the two thruster fuel supplies. Open it if you have to shut one of the main valves.', null],
  RCSSysQuad1Switch: ['Thruster heater, group 1', 'The second heater for these four thrusters. The first one is always on. Over 190 degrees sets off the HEATER light.', null], RCSSysQuad2Switch: ['Thruster heater, group 2', 'The second heater for these four thrusters. The first one is always on. Over 190 degrees sets off the HEATER light.', null], RCSSysQuad3Switch: ['Thruster heater, group 3', 'The second heater for these four thrusters. The first one is always on. Over 190 degrees sets off the HEATER light.', null], RCSSysQuad4Switch: ['Thruster heater, group 4', 'The second heater for these four thrusters. The first one is always on. Over 190 degrees sets off the HEATER light.', null],
  CDRSuitIsolValve: ['Your suit valve', 'Connects your suit to the oxygen loop.', null], LMPSuitIsolValve: ['Aldrin\'s suit valve', 'Connects Aldrin\'s suit to the oxygen loop.', null], DESO2Valve: ['Descent oxygen', 'Opens the big oxygen tank in the bottom half of Eagle.', null], ASCO2Valve1: ['Ascent oxygen 1', 'Opens a small oxygen tank for the flight up. With every tank shut, the air already aboard lasts for hours.', null], ASCO2Valve2: ['Ascent oxygen 2', 'Opens a small oxygen tank for the flight up. With every tank shut, the air already aboard lasts for hours.', null],
  PrimEvap1FlowValve: ['Cooler water 1', 'Feeds water to the cooler. Boiling it away into space carries off Eagle\'s heat.', null], PrimEvap2FlowValve: ['Cooler water 2', 'The spare for cooler water 1.', null], WaterTankSelectValve: ['Water tank', 'Chooses which tank feeds the cooler.', null], SuitTempValve: ['Suit temperature', 'Colder or warmer air for both suits. It takes about a minute. Watch the SUIT TEMP dial.', null],
  EDMasterArm: ['Master arm', 'Makes the explosive switches live. Apollo 11 landed with it off.', null], EDStageCover: ['Stage switch guard', 'Lift it to reach the switch that cuts Eagle in two.', null],
  EDStage: ['Stage', 'Cuts away the bottom half of Eagle, with its engine and legs, and lights nothing. ABORT STAGE does this and lights the ascent engine too.', null],
  EDDesVent: ['Descent vent', 'Blows open the pipes that let gas out of the descent tanks. For after landing.', null], EDDesFuelVent: ['Fuel vent', 'Lets the gas out of the descent fuel tanks, once the descent vent has fired. For after landing: with no pressure the engine quits.', null], EDDesOxidVent: ['Oxidizer vent', 'Lets the gas out of the descent oxidizer tanks, once the descent vent has fired. Apollo 11 opened it about two minutes after landing.', null],
  EDLGDeploy: ['Landing gear', 'Unfolds the legs.', null], EDHePressRCS: ['Thruster helium', 'Puts pressure in the thruster tanks.', null], EDHePressDesStart: ['Descent start helium', 'First pressure for the descent tanks.', null], EDDesPrpIsol: ['Descent tank valves', 'Opens the way for helium into the descent tanks.', null],
  EDHePressASC: ['Ascent helium', 'Puts pressure in the ascent engine\'s tanks. ABORT STAGE does it for you.', null], EDASCHeSel: ['Ascent helium tanks', 'Chooses which helium tanks the ascent helium switch opens, in case one has leaked.', null],
  EngineDescentCommandOverrideSwitch: ['Engine command override', 'Keeps a running descent engine burning if its control box loses power or somebody turns off engine arm. A stop button still stops it. Apollo 11\'s plan was on at 5 seconds after ignition, off after landing.', ['Off', 'On']],
  TimerContSwitch: ['Mission timer', 'Up starts it, middle stops it, down resets it to zero. It only changes the clock, not the flight.', null],
  TimerSlewHours: ['Mission timer hours', 'Up changes the tens, down the units.', null], TimerSlewMinutes: ['Mission timer minutes', 'Up changes the tens, down the units.', null], TimerSlewSeconds: ['Mission timer seconds', 'Up changes the tens, down the units.', null],
  AbortSwitch: ['Abort', 'Gives up the landing and climbs back to orbit on the descent engine.', null], AbortStageSwitch: ['Abort stage', 'Drops the legs and climbs back to orbit on the ascent engine.', null],
  LampToneTestRotary: ['Lamp test', 'Lights every warning lamp, or puts them back.', null], FloodRotary: ['Flood lights, Aldrin\'s side', 'Turns the cabin lights up or down.', null],
  RateScaleSwitch: ['Rate scale', 'Changes the scale of the turn-rate needles.', null], QTYMonSwitch: ['Propellant quantity', G, null], TempPressMonSwitch: ['Propellant temperature and pressure', G, null], HeliumMonRotary: ['Helium monitor', G, null], TempPressMonRotary: ['Thruster temperature and pressure', G, null], QtyMonRotary: ['Oxygen and water quantity', G, null], TestMonitorRotary: ['Radar test monitor', G, null], TempMonitorRotary: ['Temperature monitor', G, null], EPSMonitorSelectRotary: ['Battery monitor', G, null]
};
const el = (c, t) => { const e = document.createElement('div'); e.className = c; if (t) e.textContent = t; return e; };
export class Panel {
  /** `keys`: part names of the DSKY keys. */
  constructor(ins, cab, keys) {
    this.ins = ins; this.box = el('rings'); this.note = el('note'); this.note.setAttribute('role', 'status'); document.body.append(this.box, this.note); this.on = false; this.R = []; this.cab = cab; this.ray = new THREE.Raycaster(); this.ray.layers.enableAll(); const mid = o => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    for (const n in WORKS) { const o = ins.ctl[n]; if (!o?.meshes) continue; const e = el('ring'); this.box.append(e); this.R.push({ e, at: [mid(o.meshes[0])], n }); }
    const e = el('ring pad', 'Keypad: works, but you never need it'), at = keys.map(k => cab.byName[k]).filter(Boolean).map(mid); if (at.length) { this.box.append(e); this.R.push({ e, at, n: 'dsky' }); }
  }
  show(on) { this.on = on; this.box.style.display = on ? 'block' : 'none'; }
  /** A ring must not show through a wall or a hose. Both the eye and the control sit still in the cabin, so each ring needs one look for each place you stand: one a frame. */
  look(eye) {
    const k = eye.toArray().map(x => Math.round(x * 12)).join(); if (k !== this.eye) { this.eye = k; for (const r of this.R) r.seen = false; }
    const r = this.R.find(r => !r.seen && r.near && r.n !== 'dsky'); if (!r) return; r.seen = true;
    this.solid ||= this.cab.root.children.filter(o => o.isMesh && !/^(FDAIoverlay|zzz|Windows$|z_|HullInterior$)/.test(o.name)); const d = r.at[0].distanceTo(eye); this.ray.set(eye, r.at[0].clone().sub(eye).normalize()); this.ray.far = d - .08; r.hid = d > .1 && this.ray.intersectObjects(this.solid.filter(o => o.visible), false).length > 0;
  }
  /** Keeps the rings on their controls. */
  update(C) {
    if (!this.on) return; const w = innerWidth, h = innerHeight, v = new THREE.Vector3(), px = h / 2 / Math.tan(C.fov * Math.PI / 360); this.look(v.clone().setFromMatrixPosition(C.matrixWorld));
    for (const r of this.R) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9, dist = 9, ok = true; for (const p of r.at) { v.copy(p).applyMatrix4(C.matrixWorldInverse); if (v.z > -.1) { ok = false; break; } dist = -v.z; v.applyMatrix4(C.projectionMatrix); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
      const m = Math.max(11, .017 * px / dist); r.near = ok && c >= 0 && a <= w && d >= 0 && b <= h && dist <= 1.7; if (!r.near || r.hid) { r.e.style.display = 'none'; continue; } r.e.style.display = 'block'; r.e.style.transform = `translate(${a - m}px,${b - m}px)`; r.e.style.width = c - a + 2 * m + 'px'; r.e.style.height = d - b + 2 * m + 'px'; }
  }
  /** The control whose ring is under this point (the nearest, if several are), so a tap need not be exact. */
  ringAt(x, y) {
    if (!this.on) return null; let best = null, far = 1e9;
    for (const r of this.R) { if (r.n === 'dsky' || r.e.style.display !== 'block') continue; const q = r.e.getBoundingClientRect(), dx = x - q.left - q.width / 2, dy = y - q.top - q.height / 2, d = Math.hypot(dx, dy); if (Math.abs(dx) <= q.width / 2 + 4 && Math.abs(dy) <= q.height / 2 + 4 && d < far) { far = d; best = r.n; } }
    return best && this.ins.ctl[best].parts.find(p => this.ins.hit(p));
  }
  /** The handbook page about a control, opened at its row. The game waits while it is up. */
  book(n, name) {
    const k = MANUAL[n]; if (!k || document.getElementById('sheet')) return; this.held?.(); this.note.style.display = 'none'; const S = el(''), top = el('top'), x = document.createElement('button'), w = el('scroll'), b = el('leaf'), m = document.createElement('img'), row = el('row'); S.id = 'sheet'; S.className = 'panel'; S.setAttribute('role', 'dialog'); S.setAttribute('aria-label', 'Manual page');
    x.className = 'main'; x.textContent = 'Close'; const t = document.createElement('span'); t.textContent = `${name}: Apollo Operations Handbook, Volume I, page 3-${k[1]}, 1968 to 1969${n === 'RCSQuad3ACmdEnableSwitch' ? '. This is system B\'s switch: system A\'s page is missing from the scan' : ''}`;
    row.style.top = k[2] * 100 + '%'; row.style.height = (k[3] - k[2]) * 100 + '%'; m.alt = t.textContent; m.onload = () => { w.scrollLeft = .085 * b.clientWidth; w.scrollTop = k[2] * b.clientHeight - 40; }; m.onerror = () => { t.textContent = 'That page did not load. Check your connection and try again.'; }; m.src = `manual/v1-${k[0]}.webp`;
    top.append(t, x); b.append(m, row); w.append(b); S.append(top, w); document.body.append(S); x.focus(); x.onclick = () => S.remove(); S.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') x.click(); };
  }
  /** Did the message close under this finger a moment ago? Then the tap was meant for its buttons, not for the cabin behind it. */
  late(x, y) { const b = this.shutBox; return !!b && performance.now() - this.shutAt < 500 && x > b.left && x < b.right && y > b.top && y < b.bottom; }
  /** Says what the control you just touched does. */
  tell(n, pos, nice, y) {
    const k = WORKS[n], N = this.note; N.replaceChildren(); const b = document.createElement('b'); b.textContent = k ? k[0] : IDLE[n]?.[0] || nice; const at = k && (this.now?.(n) ?? k[2]?.[pos]); N.append(b, k ? `${at ? at + '. ' : ''}${k[1]}` : IDLE[n]?.[1] || 'Moves, but isn\'t connected to anything in this game.'); const o = this.ins.ctl[n]; if (k && this.go && /toggle|rotary|wheel/.test(o?.kind)) { const r = el('ways'), W = o.kind === 'toggle' ? ['Switch down', 'Switch up'] : o.kind === 'wheel' ? ['Less', 'More'] : ['Turn left', 'Turn right']; W.forEach((t, i) => { const q = document.createElement('button'); q.textContent = t; q.onclick = () => { this.same = true; try { this.go(n, i ? 1 : -1, y); } finally { this.same = false; } }; r.append(q); }); N.append(r); }
    if (MANUAL[n] && this.held) { const old = N.querySelector('.ways'), r = old || el('ways'), q = document.createElement('button'); q.textContent = old ? '1969 manual' : 'See the 1969 manual'; q.onclick = () => this.book(n, k ? k[0] : nice); r.append(q); N.append(r); }
    N.classList.toggle('dead', !k); N.style.display = 'block'; const tall = innerHeight > innerWidth; N.style.top = y > innerHeight * (tall ? .44 : .5) ? '24%' : tall ? '46%' : innerHeight < 480 ? '44%' : '56%'; // clear of the buttons on a phone
    if (!this.same) { clearTimeout(this.t); this.t = setTimeout(() => { this.shutBox = N.getBoundingClientRect(); this.shutAt = performance.now(); N.style.display = 'none'; }, 3000); } // counted from the touch, not from the message's own buttons
  }
}
