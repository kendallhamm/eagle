// SPDX-License-Identifier: GPL-2.0-or-later
// "Learn the instruments": the panel, one real switch at a time, beside the page of the 1969 crew manual that explains it.
// Every fact about a control comes from the page named in PAGES (see ref/docs/aoh/CONTROLS.md). Nothing here may be written from memory.
import * as THREE from 'three';
import { School } from './school.js';
const D = Math.PI / 180, FT = .3048, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const LM11 = 'Apollo Operations Handbook, Vol. II (LM-11)', V1 = 'Apollo Operations Handbook, Vol. I', V2 = 'Apollo Operations Handbook, Vol. II (LM-5, Eagle)', TB = 'Apollo 11 LM Timeline Book', MR = 'Apollo 11 Mission Rules';
/** clipping: [whole page, what it says, document, page, date, where it is on the page (across, down)] */
export const PAGES = {
  jetbox1: ['lm11-833', 'Symptom 4, RCS TCA light. Box 1. Any talkback red? Box 3. Red in both systems? Box 9. More than one red in the same system?', LM11, '5.2-33', 'September 1971, after Eagle', [.15, .28]],
  jetbox10: ['lm11-833', 'Box 10. Abnormal vehicle dynamics or unusual thruster activity? Yes: box 11, jet failed on.', LM11, '5.2-33', 'September 1971, after Eagle', [.52, .48]],
  jetoff: ['v1-410', 'Setting the QUAD switch to CLOSE isolates the malfunctioning TCA, causing the QUAD talkback to change to a barber-pole display and the RCS TCA warning light to go off.', V1, '2.4-16', 'June 15, 1969', [.04, .23]],
  jetrule2: ['mr-295', '27-21 B. Combination isolated resulting in loss of attitude control. Powered descent. 4. Open whatever isolation pairs required to maintain attitude control. (A) Prior to low gate: abort. (B) Low gate to touchdown: continue mission.', MR, '27-4', 'June 20, 1969', [.1, .37]],
  jetrule: ['mr-295', '27-21. RCS thruster pair. One pair isolated. Powered descent. Prior to PDI plus 5: abort. After PDI plus 5: continue mission, no go for lunar stay.', MR, '27-4', 'June 20, 1969', [.1, .11]],
  leak1: ['v2-670', '5.3.1 Excessive cabin leak. 1. When cabin pressure drops to 4.15 psia, the following occurs automatically: MASTER ALARM on, CABIN warning light on, CABIN REPRESS valve opens, SUIT GAS DIVERTER valve to PULL EGRESS.', V2, '5.3-1', 'May 1, 1969', [.06, .47]],
  leak2: ['v2-670', '2. PRESS REG A and B valves, EGRESS. CABIN warning light off. CABIN REPRESS valve closes. Cabin fans go off.', V2, '5.3-1', 'May 1, 1969', [.06, .62]],
  leak3: ['v2-670', '3. CABIN REPRESS valve, CLOSE. 4. ECS circuit breakers: CABIN REPRESS, open. CABIN FAN 2, open.', V2, '5.3-1', 'May 1, 1969', [.06, .70]],
  leakcb: ['v1-889', 'ECS circuit breakers. CABIN REPRESS. Applies d-c power to cabin repressurization emergency oxygen valve.', V1, '3-137', 'June 15, 1969', [.17, .64]],
  leakrule: ['mr-250', '23-21. Loss of cabin pressure integrity. Powered descent. 1. PDI to PDI plus 5: abort. 2. PDI plus 5 to low gate: abort, dock as soon as possible. 3. Low gate to touchdown: continue mission.', MR, '23-7', 'June 20, 1969', [.1, .11]],
  thrbox16: ['lm11-821', 'Box 16. ENG THRUST, CMD THRUST and T/W indicators remain static or off schedule? Yes: box 19, auto logic failed.', LM11, '5.2-21', 'September 1971, after Eagle', [.27, .58]],
  thrbox21: ['lm11-821', 'Box 19. Auto logic failed. Box 21. Switch to manual throttle and fly manual profile.', LM11, '5.2-21', 'September 1971, after Eagle', [.3, .65]],
  thrrule1: ['mr-271', '24-34. Loss of auto thrust control. Powered descent. 1. Prior to low gate: (B) any other auto throttle failure: (1) abort using DPS, (2) abort stage 20 seconds after low level.', MR, '24-13', 'June 20, 1969', [.14, .3]],
  thrrule: ['mr-271', '24-34. Loss of auto thrust control. Powered descent. 2. After low gate: (A) switch to manual throttle, (B) continue mission.', MR, '24-13', 'June 20, 1969', [.14, .13]],
  dpslight: ['lm11-824', 'DES REG red light. Light on if regulated helium pressure is below 220 or above 260 psia. Box 1. DPS firing?', LM11, '5.2-24', 'September 1971, after Eagle', [.05, .12]],
  dpsbox2: ['lm11-824', 'Box 2. Switch regulators and check propellant pressure. DES He REG 1, CLOSE. DES He REG 2, OPEN. PRPLNT TEMP/PRESS MON, DES 1 and DES 2. Propellant pressure?', LM11, '5.2-24', 'September 1971, after Eagle', [.31, .12]],
  dpsbox5: ['lm11-824', 'Box 5. Pressure returning to normal? Yes: regulator 1 failed. No: box 7, helium or propellant leak.', LM11, '5.2-24', 'September 1971, after Eagle', [.31, .23]],
  dpsrule: ['mr-283', '25-36. DPS propellant or vapor leak downstream of quad check valves. Powered descent. A. PDI to low gate: abort stage.', MR, '25-9', 'June 20, 1969', [.14, .35]],
  lrlight: ['v1-832', 'ALT light (yellow). Indicates altitude data-good signal from LR is absent during Landing Radar Data Read Routine.', V1, '3-77', 'March 15, 1969', [.09, .74]],
  lrbox8: ['lm11-810', 'Box 8. RNG/ALT MON, ALT/ALT RT. MODE SEL, LDG RADAR. Altitude display on ALT/ALT RATE OK?', LM11, '5.2-10', 'September 1971, after Eagle', [.18, .26]],
  lrbox8a: ['lm11-810', 'Box 8a. Circuit breaker PGNS: LDG RDR, cycle. Symptom remains after 20 seconds? No: possible erroneous landing radar low scale.', LM11, '5.2-10', 'September 1971, after Eagle', [.18, .32]],
  lrbox12: ['lm11-810', 'Box 12. RADAR TEST/MON, ALT XMTR. Radar signal strength more than 2.1? No: box 16, landing radar degraded or failed.', LM11, '5.2-10', 'September 1971, after Eagle', [.18, .37]],
  lrcb: ['v1-859', 'PGNS circuit breakers. LDG RDR (10 amperes). Applies d-c power and acts as on-off switch to LR power supply.', V1, '3-106', 'December 1968', [.12, .48]],
  lrnone: ['mr-43', 'Powered descent will be aborted for the following. A. LR data is required for landing. No LR data by 10 K ft: abort.', MR, '3-9', 'July 3, 1969', [.22, .32]],
  lrlate: ['mr-43', '4. Late LR lockon with data being incorporated and converging: continue to P-64. (A) Delta H less than 1000 ft between PGNS and LR: continue mission. (B) Delta H greater than 1000 ft between PGNS and LR: abort.', MR, '3-9', 'July 3, 1969', [.25, .5]],
  fanrule2: ['mr-251', 'Two suit fans. Powered descent. (A) PDI to PDI + 5: abort, dock as soon as possible, do not stage. (B) PDI + 5 to touchdown: abort, dock as soon as possible. Note: remove helmet and gloves.', MR, '23-8', 'June 20, 1969', [.19, .45]],
  star: ['v2-166', 'Alarm codes. One star denotes software restart is generated. Two stars denotes program goes into R00.', V2, '4.4-27', 'May 1, 1969', [.55, .2]],
  a1202s: ['v2-167', '01201, one star: Executive overflow, no VAC areas. 01202, one star: Executive overflow, no core sets.', V2, '4.4-28', 'May 1, 1969', [.17, .65]],
  rrcause: ['mrep-292', 'When the rendezvous radar mode switch is in the AUTO or SLEW position, the excitation for the radar resolvers is supplied by the attitude and translation control assembly. When the switch is in the LGC position, it is supplied by the primary guidance and navigation system.', 'Apollo 11 Mission Report', '16-13', 'November 1969, after the flight', [.17, .3]],
  fansym: ['lm11-858', 'ECS yellow light. SUIT FAN component light on? Yes: SUIT FAN, 2. ECS light and SUIT FAN component light on if suit fan differential pressure is below 6 inches of water.', LM11, '5.2-54', 'September 1971, after Eagle', [.06, .1]],
  fanfix: ['lm11-858', 'SUIT FAN, 2. Flow in suit loop stopped when failure noted? Yes: suit fan No. 1 failed. Circuit breaker (panel 11) ECS: SUIT FAN 1, open.', LM11, '5.2-54', 'September 1971, after Eagle', [.3, .1]],
  fancb: ['v1-857', 'ECS circuit breakers. SUIT FAN 1 (20 amperes). Applies d-c power to suit fan No. 1 (suit circuit assembly) through SUIT FAN switch.', V1, '3-104', 'December 1968', [.17, .73]],
  fanrule: ['mr-251', 'One suit fan. Powered descent. (A) PDI to PDI + 5: abort, delay staging as long as possible. (B) PDI + 5 to touchdown: continue mission.', MR, '23-8', 'June 20, 1969', [.19, .2]],
  guid: ['v1-779', 'GUID CONT switch. Selects PGNS or AGS for guidance control mode of LM.', V1, '3-21', 'December 1968', [.16, .69]],
  hold: ['v2-536', '5. If manual attitude control is desired: S/C: PGNS switch, ATT HOLD. Go to Landing Phase (ROD) Program (P66), step 1.', V2, '4.10-62', 'May 1, 1969', [.12, .32]],
  rate: ['v2-538', 'DES RATE switch establishes rate of descent in fixed increments; down increases rate, up decreases rate. Each actuation results in LGC change of 1 foot per second in rate of descent.', V2, '4.10-64', 'May 1, 1969', [.54, .23]],
  tilt: ['v2-538', 'Tilting descent engine thrust vector via ACA accelerates LM horizontally to rate that is maintained when thrust vector is returned to vertical.', V2, '4.10-64', 'May 1, 1969', [.54, .32]],
  man: ['v2-538', '6. If manual throttle control is desired: TTCA, move up until CMD THRUST indicator 10%. ENG THR CONT: THR CONT switch, MAN. Go to Landing Phase (Manual) Program (P67), step 1.', V2, '4.10-64', 'May 1, 1969', [.13, .54]],
  verb: ['v1-833', 'VERB pushbutton. Conditions LGC to interpret next two numerical characters as verb code and extinguishes verb numerical display.', V1, '3-78', 'changed March 1969', [.16, .5]],
  entr: ['v1-834', 'ENTR pushbutton. Informs LGC that assembled data are complete and that requested function is to be executed.', V1, '3-79', 'changed March 1969', [.16, .4]],
  krel: ['v1-834', 'KEY REL pushbutton. Releases DSKY to LGC for use with internal sequences.', V1, '3-79', 'changed March 1969', [.16, .33]],
  opr: ['v1-832', 'OPR ERR condition indicator. Indicates that astronaut has performed an improper sequence on the DSKY.', V1, '3-77', 'changed March 1969', [.16, .23]],
  rset: ['v1-834', 'RSET pushbutton. Turns off DSKY condition indicator after condition has been corrected.', V1, '3-79', 'changed March 1969', [.16, .54]],
  v16: ['v2-148', '16. Monitor decimal in R1; or R1, R2; or R1, R2, R3.', V2, '4.4-9', 'May 1, 1969', [.17, .4]],
  n68: ['v2-158', '68. R1 slant range to landing site. R2 TG. R3 LR altitude minus LGC altitude.', V2, '4.4-19', 'May 1, 1969', [.17, .26]],
  n62t: ['v2-157', 'Noun 62. R1 VI, XXXX.X feet per second. R2 TFI, minutes and seconds. R3 delta Vm, XXXX.X feet per second.', V2, '4.4-18', 'May 1, 1969', [.3, .3]],
  n62: ['v2-529', '27. V06 N62. R1 VI, feet per second. R2 TFI, minutes and seconds. R3 delta Vm, feet per second.', V2, '4.10-55', 'May 1, 1969', [.12, .62]],
  blank: ['v2-529', 'Displays are blanked from TFI = minus 35 seconds to minus 30 seconds.', V2, '4.10-55', 'May 1, 1969', [.54, .64]],
  v16n68: ['v2-532', 'To obtain situation parameters: Key V16 N68E. R1 slant range. R2 TG. R3 delta H. To terminate display, key KEY REL.', V2, '4.10-58', 'May 1, 1969', [.53, .64]],
  n68book: ['tb-5', 'V16 N68 E.', TB, '9', 'July 1, 1969', [.05, .66]],
  v05: ['v2-529', 'Key V05 N09E, call alarm. Key KEY REL and RSET.', V2, '4.10-55', 'May 1, 1969', [.15, .73]],
  a1202: ['v2-167', '01201 Executive overflow, no VAC areas. 01202 Executive overflow, no core sets. 01203 Waitlist overflow, too many tasks.', V2, '4.4-28', 'May 1, 1969', [.17, .65]],
  v99: ['v2-530', '29. When TFI = minus 5 seconds: flashing V99 N62, engine-on enable. To permit engine ignition: key PRO.', V2, '4.10-56', 'May 1, 1969', [.12, .56]],
  modesel: ['v1-780', 'MODE SEL switch. Selects radar or computer data for display on X-Pointer and altitude/range indicators.', V1, '3-22', 'December 1968', [.16, .31]],
  compare: ['v2-532', 'To provide direct comparison between LGC and LR attitude data, MODE SEL switch, LDG RADAR and compare N68 R1 with ALT indicator.', V2, '4.10-58', 'May 1, 1969', [.53, .74]],
  p65: ['v2-535', '2. When H is less than XX feet: MODE SEL switch, PGNS.', V2, '4.10-61', 'May 1, 1969', [.12, .66]],
  rng: ['v1-780', 'RNG/ALT MON switch. Selects display legend on altitude/range indicator and displays RR range/range rate data or LR or computer altitude/altitude rate data.', V1, '3-22', 'December 1968', [.16, .66]],
  ratesc: ['v1-781', 'RATE SCALE switch. Selects scale factors of roll, pitch, and yaw rate scales of FDAI. 25 or 5 degrees per second full scale.', V1, '3-23', 'December 1968', [.16, .57]],
  hi: ['tb-3', 'RATE ERR MON, LDG RDR/CMPTR. X-PNTRS, HI MULT. LDG ANT, DES, MODE SEL, LR.', TB, '7', 'July 12, 1969', [.05, .2]],
  book: ['tb-5', 'Rows of the landing table. At 1,000 feet, 32.0 feet per second. At 500, 16.0. At 400, 12.0. At 300, 7.0.', TB, '9', 'July 1, 1969', [.6, .42]],
  lo: ['tb-5', 'X-PNTR, LO MULT. TOUCHDOWN.', TB, '9', 'July 1, 1969', [.48, .7]],
  master: ['v1-777', 'MASTER ALARM pushbutton/light. Light flashes when any caution or warning light goes on, except C/W PWR caution and DES QTY warning lights.', V1, '3-19', 'changed June 1969', [.16, .55]],
  push: ['v1-777', 'Pressing Commander\'s or LM Pilot\'s switch-light extinguishes both MASTER ALARM lights and terminates audible tone, but has no effect on caution or warning light(s).', V1, '3-19', 'changed June 1969', [.72, .55]],
  ecs: ['v1-793', 'ECS. Goes on if glycol pump 1 or 2 fails, CO2 partial pressure exceeds 7.6 mm Hg, water separator fails, or suit fan No. 1 fails.', V1, '3-36', 'December 1968', [.16, .2]],
  fanlamp: ['v1-813', 'SUIT FAN component caution light. Lights to indicate low delta P across suit fan assembly, due to malfunction of operating suit fan.', V1, '3-57', 'changed June 1969', [.16, .76]],
  fan: ['v1-813', 'SUIT FAN selector switch. Selects suit fan to circulate breathing oxygen in suit circuit. OFF, 1, 2.', V1, '3-57', 'changed June 1969', [.16, .61]],
  lamps: ['v1-828', 'ALARM/TONE. Tests lamps in MASTER ALARM pushbuttons, and tests audible warning tone. C/W 1. Tests lamps in first bank of warning lights on panel 1.', V1, '3-72', 'December 1968', [.16, .18]],
  arm: ['v1-783', 'ENG ARM switch. Provides arming signals to engines.', V1, '3-25', 'changed June 1969', [.16, .22]],
  armed: ['v1-783', 'Switch is spring loaded to center (lock) position. Regardless of switch setting, appropriate engine is armed if ABORT or ABORT STAGE switches are actuated.', V1, '3-25', 'changed June 1969', [.72, .22]],
  stop: ['v1-835', 'Engine stop pushbutton. Provides discrete stop signals to descent and ascent engines, independent of setting of ENG ARM switch, except when in abort sequence.', V1, '3-81', 'changed June 1969', [.16, .41]],
  lowlev: ['mr-283', 'Low level confirms insufficient propellant to land. Powered descent. A. Abort. B. Abort stage 20 seconds after low level.', MR, '25-9', 'June 20, 1969', [.1, .5]],
  touch: ['v2-539', '9. Monitor touchdown: LUNAR CONTACT light, on. Engine STOP pushbutton, push.', V2, '4.10-65', 'May 1, 1969', [.12, .18]],
  tip: ['v2-539', 'Stand by to abort stage if: LM tilt angle is greater than XX degrees, or LM tilt angle is changing at more than X degrees per second.', V2, '4.10-65', 'May 1, 1969', [.12, .28]],
  abort: ['v1-786', 'ABORT pushbutton. Actuated to initiate abort, using descent engine. Reset by pressing a second time.', V1, '3-28', 'December 1968', [.16, .72]],
  stage: ['v1-787', 'ABORT STAGE pushbutton. Actuated to initiate abort, using only ascent engine. Reset by pressing a second time.', V1, '3-29', 'December 1968', [.16, .32]],
  evt: ['v1-825', 'EVENT TIMER RESET/COUNT switch. Controls direction in which EVENT TIMER indicator counts. RESET: resets EVENT TIMER indicator to zero.', V1, '3-69', 'December 1968', [.16, .45]],
  stopped: ['mp-56', 'Two problems arose during this simulated countdown. First, the mission timer had stopped and could not be restarted; therefore, the event timer was started using a mark from the ground.', 'Apollo 11 Mission Report', '5-7', 'November 1969', [.1, .55]],
  start: ['v1-825', 'EVENT TIMER TIMER CONT switch. Starts and stops EVENT TIMER indicator. START: starts EVENT TIMER indicator counting in direction selected with RESET/COUNT switch. STOP: stops EVENT TIMER indicator.', V1, '3-69', 'December 1968', [.16, .75]],
  slew: ['v1-826', 'UNITS. Slews units-column digit of MIN columns at rate of two digits per second as long as switch is held in this position.', V1, '3-70', 'December 1968', [.16, .3]],
  down: ['v1-825', 'DOWN. EVENT TIMER indicator counts down from present time to 0 minutes, 0 seconds, returns to 59 minutes 59 seconds, and again counts down.', V1, '3-69', 'December 1968', [.16, .62]],
  flood: ['v1-827', 'FLOOD OVHD/FWD switch. Energizes crew compartment floodlights. ALL: energizes all floodlights. OFF: deenergizes all floodlights. OVHD/FWD: energizes two overhead and two forward floodlights.', V1, '3-71', 'December 1968', [.16, .56]],
  fk: ['v1-838', "FLOOD OVHD/FWD control. Controls the brightness of the Commander's overhead and forward floodlights. DIM to BRIGHT.", V1, '3-84', 'December 1968', [.16, .7]],
  an: ['v1-839', 'ANUN/NUM control. Regulates brightness of all annunciators except C/W PWR in C/W array, component caution lights, EL numeric readouts, incandescent illuminated pushbuttons, and time-shared displays.', V1, '3-85/3-86', 'December 1968', [.16, .32]],
  ov: ['v1-837', 'OVERRIDE NUM switch. Provides full voltage override of brightness control of numeric portion of ANUN/NUM control.', V1, '3-83', 'December 1968', [.16, .8]],
  gly: ['v1-813', 'GLYCOL selector switch. Selects either circulating pump in primary coolant loop or circulating pump in secondary coolant loop. PUMP 1: activates glycol pump No. 1. PUMP 2: activates glycol pump No. 2.', V1, '3-57', 'changed June 1969', [.16, .28]],
  fans: ['v1-813', 'SUIT FAN selector switch. Selects suit fan to circulate breathing oxygen in suit circuit. OFF: shuts off all power to suit fans. 1: selects fan No. 1. 2: selects fan No. 2.', V1, '3-57', 'changed June 1969', [.16, .72]],
  sb: ['v1-846', 'S-band VOLUME thumbwheel. Permits continuous adjustment level of received S-band audio fed to headset amplifier.', V1, '3-93', 'December 1968', [.16, .78]],
  vhf: ['v1-848', 'VHF A VOLUME thumbwheel. Permits continuous adjustment of level of received VHF audio (channel A) fed to headset amplifier.', V1, '3-95', 'December 1968', [.16, .78]],
  mv: ['v1-849', 'MASTER VOL thumbwheel. Permits continuous, simultaneous adjustment of all audio output levels from headset amplifier.', V1, '3-96', 'December 1968', [.16, .5]],
  why: ['v2-611', 'Purpose of RCS periodic monitoring procedure is to check status of propellants, helium, and valve positions before each burn and at intervals during coast periods.', V2, '4.13-25', 'May 1, 1969', [.55, .82]],
  he: ['v1-788', 'HELIUM MON selector switch. Selects inputs to helium indicating device from descent cryogenic storage vessel, from temperature and pressure transducer devices in ascent helium tanks, and from pressure transducer in ambient helium bottle.', V1, '3-30', 'changed March 1969', [.16, .74]],
  het: ['v2-611', '1. HELIUM MON selector, TEMP 1. Helium indicator, 30 to 140 degrees F.', V2, '4.13-25', 'May 1, 1969', [.12, .2]],
  hep: ['v2-611', '3. HELIUM MON selector, PRESS 1. Helium indicator, 400 to 3400 psia.', V2, '4.13-25', 'May 1, 1969', [.12, .32]],
  tp: ['v1-788', 'PRPLNT TEMP/PRESS MON switch. Selects inputs to propellant temperature- and pressure-indicating devices from ascent or descent propellant tanks.', V1, '3-30', 'changed March 1969', [.16, .38]],
  asc: ['v2-611', '6. PRPLNT TEMP/PRESS MON switch, ASC. Fuel and oxidizer temperature, 50 to 90 degrees F. Fuel and oxidizer pressure, 172 to 203 psia.', V2, '4.13-25', 'May 1, 1969', [.12, .58]],
  rcs: ['v2-612', '4. TEMP/PRESS MON selector, PRPLNT. A and B temperature, 40 to 100 degrees F. A and B pressure, 177 to 192 psia.', V2, '4.13-26', 'May 1, 1969', [.12, .32]],
  manf: ['v1-807', 'Pointers on TEMP indicator go to lowest graduation mark, because manifold temperature is not sensed.', V1, '3-51', 'changed June 1969', [.72, .36]],
  tm: ['v1-824', 'TEMP MONITOR selector switch. Selects antennas and RCS quads for temperature monitoring.', V1, '3-68', 'changed June 1969', [.16, .52]],
  quad: ['v2-612', '8. Verify RCS quad temperature readings: TEMP MON selector, QUAD 1, 2, 3, 4. Temperature indicator, 120 to 190 degrees F, each quad.', V2, '4.13-26', 'May 1, 1969', [.12, .78]],
  o2: ['v1-814', 'O2/H2O QTY MON selector switch. Selects, for monitoring on QUANTITY indicator, quantities remaining in descent or ascent oxygen and water storage tanks.', V1, '3-58', 'changed June 1969', [.16, .45]],
  bat: ['v1-873', 'BAT 1. Selects battery No. 1 to be monitored on AMPS and VOLTS indicators, and on BAT FAULT component caution light.', V1, '3-120', 'changed March 1969', [.16, .35]],
  qty: ['v1-787', 'PRPLNT QTY MON switch. Selects inputs to oxidizer and fuel quantity indicating devices from descent propellant tanks.', V1, '3-29', 'December 1968', [.16, .78]],
  sig: ['v1-816', 'TEST/MONITOR selector switch. Selects LR or RR test data or flight performance data for monitoring on SIGNAL STRENGTH indicator.', V1, '3-60', 'December 1968', [.16, .68]],
  back: ['v2-611', '7. If unstaged: PRPLNT TEMP/PRESS MON switch, DES 1. HELIUM MON selector, SUPCRIT PRESS.', V2, '4.13-25', 'May 1, 1969', [.12, .7]],
  auto: ['v2-540', '5. If LGC-controlled rate of descent is desired: ENG THR CONT: THR CONT switch, AUTO. Go to Landing Phase (ROD) Program (P66), step 1.', V2, '4.10-66', 'May 1, 1969', [.12, .36]],
};
const KEYNAME = { V: 'VERB', N: 'NOUN', E: 'ENTR', K: 'KEY REL', R: 'RSET', P: 'PRO', C: 'CLR' };
export class Know extends School {
  /** Extra in `h`: flip(name, dir), which works a control as a tap would. */
  sw(n, dist = .34, fov = 44) {
    const m = this.h.ins.ctl[n]?.meshes || [this.h.ins.N[n]], b = new THREE.Box3(); for (const x of m) b.expandByObject(x); const c = b.getCenter(new THREE.Vector3()), q = new THREE.Vector3(-.5, .75, -1.1).sub(c).normalize(), g = .012, { min: a, max: z } = b;
    return { aim: () => c.clone(), n: q, dist, fov, ring: () => [[a.x - g, a.y - g], [z.x + g, a.y - g], [z.x + g, z.y + g], [a.x - g, z.y + g]].map(([x, y]) => new THREE.Vector3(x, y, c.z)) };
  }
  /** Chapter 3: talking to the computer, in the last two minutes before the braking burn. Time moves only when a key is pressed. */
  plan3() {
    const h = this.h, T = h.ui.touch, tap = T ? 'Tap' : 'Click', d = () => h.sim().agc.d, pad = this.pad();
    h.press('R'); // puts out the RESTART light left on by the saved start
    const num = i => { const t = d().r[i].replace(/\s/g, ''); return parseInt(t) || 0; }, ms = i => { const t = d().r[i]; return `${parseInt(t.slice(1, 3)) || Math.abs(parseInt(t.slice(0, 3))) || 0} min ${parseInt(t.slice(-2)) || 0} s`; };
    return [
      { ...pad, clip: 'verb', h: 'Talking to the computer', t: () => 'This one is for die-hard fans. You never need the keypad to land: the game presses these keys for you. If you are curious, every key here goes to Luminary, the program that flew Apollo 11.' },
      { ...pad, clip: 'n62t', h: 'What it is showing now', t: () => `Verb 06, noun 62. Top: your speed. There is no decimal point, so ${num(0)} means ${(num(0) / 10).toLocaleString('en-US', { minimumFractionDigits: 1 })} feet per second. Middle: ${ms(1)} until your engine lights.` },
      { ...pad, clip: 'v16', keys: 'V16', h: 'Say what to do', t: () => `A verb says what to do. Verb 16 is monitor. ${tap} VERB, 1, 6. The gold frame shows the next key.` },
      { ...pad, clip: 'n68', keys: 'N68', h: 'Say what to show', t: () => `A noun says what to do it with. Noun 68 is about your landing site. ${tap} NOUN, 6, 8.` },
      { ...pad, clip: 'entr', keys: 'E', h: 'Now make it happen', t: () => `Nothing changes until you ${tap.toLowerCase()} ENTR.` },
      { ...pad, clip: 'v16n68', h: 'Read the answer', t: () => `${(num(0) / 10).toFixed(1)} nautical miles to the landing site, again with no decimal point shown, and ${ms(1)} to go. The bottom line is radar height minus computer height. The radar has nothing to compare yet.` },
      { ...pad, clip: 'n68book', h: 'Apollo 11 planned to ask this', t: () => 'It is in their landing timeline, twice. E is short for ENTR. This way they could see whether radar and computer agreed.' },
      { ...pad, clip: 'krel', keys: 'K', h: 'Give the screen back', t: () => `See the KEY REL light? The computer wants its display back. ${tap} KEY REL.` },
      { ...pad, clip: 'opr', keys: 'V9E', h: 'Make a mistake on purpose', t: () => `A verb needs two digits. ${tap} VERB, 9, ENTR and watch the OPR ERR light.` },
      { ...pad, clip: 'rset', keys: 'RK', h: 'Clear it', t: () => `No harm done. ${tap} RSET to put the light out, then KEY REL.` },
      { ...pad, clip: 'v05', keys: 'V05N09E', h: 'Ask what is wrong', t: () => `If the yellow PROG light comes on, this asks why. ${tap} VERB 0 5, NOUN 0 9, ENTR.` },
      { ...pad, clip: 'a1202', h: 'No alarms today', t: () => 'All zeros is good news. Apollo 11 read 1202 here on the way down. This page has it: the computer had more jobs than it had room for.' },
      { ...pad, clip: 'v05', keys: 'KR', h: 'Tidy up', t: () => `The manual finishes with KEY REL, then RSET. ${tap} them.` },
      { ...pad, clip: 'blank', run: () => d().verb === '99', h: 'Two minutes in a few seconds', t: () => 'Time is running fast now. The screen goes blank at 35 seconds. That is normal, as the manual says.' },
      { ...pad, clip: 'v99', keys: 'P', h: 'May I light the engine?', t: () => `Verb 99 flashes. The computer will not light the engine until you say so. ${tap} PRO, for proceed.` },
      { ...pad, run: s => h.sim().engine && (s.lit = (s.lit || 0) + 1) > 300, h: 'Ignition', t: () => 'You gave the word, and the computer lit the engine on time.' },
      { h: 'You are on your way down', t: () => 'The computer flies from here. Stay for the whole landing, about 12 minutes, or use Speed. The keypad is yours: try V16 N68 E again.', go: 'Fly on' },
      { fly: true, last: true, t: () => '', ok: () => 0, wait: true, tick: () => { if (this.k >= 1) this.end(); } },
    ];
  }
  /** Part of a panel: x and y edges, depth, how far the panel tips upward. Seen straight on, or from `eye` where the telescope hangs in the way. */
  spot(x0, x1, y0, y1, z, up = .138, eye) { const w = x1 - x0, t = y1 - y0, V = Math.max(2.4 * w, 2.5 * t, .24), k = new THREE.Vector3(0, up, Math.sqrt(1 - up * up)), c = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, z), dist = eye ? c.distanceTo(eye) : Math.max(.3, V * .8, (-1.28 - z) / k.z); if (eye) k.copy(eye).sub(c).normalize(); return { aim: () => c.clone(), n: k, dist, fov: 2 * Math.atan(V / 2 / dist) / D, ring: () => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => new THREE.Vector3(x, y, z)) }; }
  /** The battery panel beside Aldrin, which slopes toward him: z and height edges on its face. */
  spot14(z0, z1, a, b) { const o = new THREE.Vector3(1.0075, .3452, 0), v = new THREE.Vector3(.767165, .64145, 0), P = (z, s) => o.clone().addScaledVector(v, s).setZ(z), c = P(-1.31, 0); return { aim: () => c.clone(), n: new THREE.Vector3(-.64145, .767165, 0), dist: .4, fov: 70, ring: () => [P(z0, a), P(z1, a), P(z1, b), P(z0, b)] }; }
  /** Controls on a panel that lies almost flat, seen from above it: the frame follows the panel, not the screen. */
  flat(ns, V = .3, g = .022) { const I = this.h.ins, b = new THREE.Box3(); const tip = ns[0].startsWith('CDRAud'); for (const n of ns) if (tip) b.expandByPoint(new THREE.Vector3(...I.ctl[n].p)); else for (const m of I.ctl[n].meshes) b.expandByObject(m); if (tip) b.expandByVector(new THREE.Vector3(.012, 0, .006)); const { min: a, max: z } = b, c = b.getCenter(new THREE.Vector3()), y = x => tip ? c.y + .014 - (x - c.x) * .3326 : z.y, eye = new THREE.Vector3(c.x + (tip ? .46 : .06), c.y + (tip ? .42 : .44), tip ? -1.27 : Math.max(-1.24, c.z + .16)), n = eye.sub(c), dist = n.length(); n.normalize();
    return { aim: () => c.clone(), n, dist, fov: 2 * Math.atan(V / 2 / dist) / D, among: ns, ring: () => [[a.x - g, a.z - g], [z.x + g, a.z - g], [z.x + g, z.z + g], [a.x - g, z.z + g]].map(([x, w]) => new THREE.Vector3(x, y(x), w)) }; }
  /** Chapter 7: the clock, the lights, the pumps and the headset. */
  plan7() {
    const h = this.h, I = h.ins, T = h.ui.touch, tap = T ? 'Tap' : 'Click', U = .577, time = () => I.timer(h.sim().t), show = () => { const t = Math.floor(time()); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }, EV = ['EventTimerCtlSwitch', 'EventTimerStartSwitch', 'EventTimerMinuteSwitch', 'EventTimerSecondSwitch'], VO = ['CDRAudMasterVol', 'CDRAudSBandVol', 'CDRAudVHFAVol', 'CDRAudICSVol'];
    const [CT, ST, MN] = EV, b = new THREE.Box3().setFromObject(I.f.event.m), clock = this.spot(b.min.x, b.max.x, b.min.y, b.max.y, b.max.z, .138, new THREE.Vector3(-.25, .74, -1.28)), turn = n => I.ctl[n].turn || 0, FK = 'LtgFloodOhdFwdKnob', AN = 'LtgAnunNumKnob', NO = 'LtgORideNumSwitch', four = { ...this.spot(.095, .228, .222, .3, -1.63, U), among: EV };
    return [
      { ...clock, ring: null, h: 'The small comforts', t: () => 'A stopwatch, the lights, the pumps and your headset. None of them fly Eagle. They help the people who do.' },
      { ...clock, clip: 'evt', h: 'EVENT TIMER', t: () => `This stopwatch is counting down to the engine start, ${show()} from now. Next you will take it over.` },
      { ...this.face(CT, U), clip: 'evt', want: [CT, () => !!h.ev() && !h.ev().run && time() < 1, 1], h: 'Reset it', t: () => `${tap} the switch until it reaches RESET. The clock goes to zero.` },
      { ...this.face(ST, U), clip: 'start', want: [ST, () => !!h.ev()?.run, 1], h: 'Start it', t: () => `${tap} to push the switch up to START.` },
      { ...clock, clip: 'stopped', run: () => time() >= 30, h: 'Thirty seconds, sped up', t: () => 'On Apollo 11, the main mission clock stopped just after landing. So the crew started this one, on a mark from Earth.' },
      { ...this.face(ST, U), clip: 'start', want: [ST, () => !!h.ev() && !h.ev().run, -1], h: 'Stop it', t: () => `${tap} to push it down to STOP.` },
      { ...this.face(MN, U), clip: 'slew', want: [MN, () => time() >= 60, -1], h: 'Set a time by hand', t: () => `SLEW changes the digits. ${tap} the MIN switch down to UNITS to add one minute.` },
      { ...clock, clip: 'slew', h: 'Read it', t: () => `It says ${show()}. The next switch along does the same for seconds.` },
      { ...this.face(CT, U), clip: 'down', want: [CT, 0, -1], h: 'Count down', t: () => `${tap} RESET/COUNT to DOWN. Now, once started, the clock runs toward zero.` },
      { ...this.face('FloodSwitch', U), clip: 'flood', want: ['FloodSwitch', 1, -1], h: 'FLOOD: the cabin lights', t: () => `${tap} the switch to move it to OFF.` },
      { ...this.face('FloodSwitch', U), clip: 'flood', want: ['FloodSwitch', 2, 1], h: 'Dark in here', t: () => `Only the panel's own lights are left. ${tap} it back to OVHD/FWD.` },
      { ...this.flat([FK]), clip: 'fk', want: [FK, () => turn(FK) <= -2, -1], h: 'Dimmer', t: () => `This knob sets how bright your side is. Aldrin has one too. ${tap} it twice to turn it down.` },
      { ...this.flat([AN]), clip: 'an', want: [AN, () => turn(AN) <= -4, -1], h: 'ANUN/NUM', t: () => `This one dims the numbers and the warning lights. ${tap} it until it is all the way down.` },
      { ...clock, clip: 'an', h: 'Easier on the eyes', t: () => 'See how dim the numbers are. Useful in the dark, risky if you forget it.' },
      { ...this.flat([NO], .3, .013), clip: 'ov', want: [NO, 1, 1], h: 'OVERRIDE NUM', t: () => `If that knob broke, the numbers could stay dark. ${tap} the switch to ON: full brightness, whatever the knob says.` },
      { ...clock, clip: 'ov', h: 'Bright again', t: () => 'The knob is still all the way down. The override goes around it.' },
      { ...this.face('GlycolRotary'), clip: 'gly', want: ['GlycolRotary', 2, 1], h: 'GLYCOL', t: () => `A pump moves coolant around the electronics. There is a spare. ${tap} the knob to go from PUMP 1 to PUMP 2.` },
      { ...this.face('SuitFanRotary'), clip: 'fans', want: ['SuitFanRotary', 2, 1], h: 'SUIT FAN', t: () => `A fan moves the oxygen you breathe, and it has a spare too. ${tap} the knob to go from fan 1 to fan 2.` },
      { ...this.flat(['CDRAudSBandVol'], .26, .012), clip: 'sb', want: ['CDRAudSBandVol', () => I.ctl.CDRAudSBandVol.pos >= 8, 1], h: 'S-BAND: Houston', t: () => `Your headset has a small wheel for each radio. S-band is the link to Earth. ${tap} it twice to make Houston louder.` },
      { ...this.flat(['CDRAudVHFAVol'], .26, .012), clip: 'vhf', h: 'VHF A: Columbia', t: () => 'In this game, Mike Collins is on this one. The wheel marked ICS is the intercom between you and Aldrin.' },
      { ...this.flat(['CDRAudMasterVol'], .26, .012), clip: 'mv', h: 'MASTER VOL', t: () => 'Turns everything in your headset up or down together.' },
      { ...four, pick: ST, wrong: 'Not that one. Look for START and STOP.', yes: 'Right. TIMER CONT, up to START.', h: 'Drill: the engine lights now', t: () => `You want to time the burn. ${tap} the switch that starts the clock.` },
      { ...this.flat(VO, .34, .012), pick: 'CDRAudSBandVol', wrong: 'Not that one. Houston comes in on S-BAND.', yes: 'Right. S-BAND.', h: 'Drill: Houston is too quiet', t: () => `Everyone else sounds fine. ${tap} the wheel you would turn.` },
      { h: 'You know your instruments', t: () => 'That was the last chapter. The game puts these controls back, and the computer flies from here. Stay for the whole landing, about 12 minutes, or use Speed.', go: 'Fly on' },
      { fly: true, last: true, t: () => '', ok: () => 0, wait: true, tick: () => { if (this.k >= 1) this.end(); } },
    ];
  }
  /** Puts the controls of chapter 7 back where a flight starts with them. */
  putBack() { const I = this.h.ins, to = (n, p) => { const o = I.ctl[n]; for (let i = 0; i < 12 && o.pos !== p; i++) I.flip(n, p < o.pos ? -1 : 1); }; for (const n of ['LtgFloodOhdFwdKnob', 'LtgAnunNumKnob']) for (let i = 0; i < 8 && I.ctl[n].turn; i++) I.flip(n, I.ctl[n].turn < 0 ? 1 : -1); to('LtgORideNumSwitch', 0); to('FloodSwitch', 2); to('GlycolRotary', 1); to('SuitFanRotary', 1); to('CDRAudSBandVol', 6); this.h.ev(null); I.set('EventTimerCtlSwitch', I.tig && this.h.sim().t < I.tig ? 0 : 1); }
  /** Chapter 6: Eagle's own periodic checks, Volume II pages 4.13-25 and 4.13-26. */
  plan6() {
    const h = this.h, I = h.ins, G = I.gauges, T = h.ui.touch, tap = T ? 'Tap' : 'Click', R = () => G.read(h.sim()), n = x => Math.round(x).toLocaleString('en-US'), H = 'HeliumMonRotary', P = 'TempPressMonSwitch', C = 'TempPressMonRotary', M = 'TempMonitorRotary', O = 'QtyMonRotary', E = 'EPSMonitorSelectRotary';
    const left = new THREE.Vector3(-.2, .74, -1.28), right = new THREE.Vector3(.2, .74, -1.28), he = this.spot(-.112, -.027, .794, .823, -1.735, .138, left), mps = this.spot(-.15, -.02, .655, .745, -1.715, .138, left), rcs = this.spot(.015, .15, .77, .855, -1.73, .138, right), quad = this.spot(.045, .115, .19, .31, -1.61, .577), o2 = this.spot(.258, .342, .66, .745, -1.715), Q = 'QTYMonSwitch', fuel = (() => { const v = (x, y, z) => new THREE.Vector3(x, y, z), c = v(-.155, .61, -1.70), k = v(-.295, .05, .65), dist = k.length(); k.normalize(); return { aim: () => c.clone(), n: k, dist, fov: 48, fit: () => [v(-.21, .36, -1.67), v(-.10, .36, -1.67), v(-.21, .85, -1.735), v(-.10, .85, -1.735)] }; })(), knobs = { ...this.spot(-.14, .42, .3, .42, -1.65), among: [H, C, O] }, k14 = this.spot14(-1.26, -1.16, -.05, .05), g14 = this.spot14(-1.45, -1.335, -.085, .075);
    return [
      { ...this.spot(-.16, .42, .28, .86, -1.68), ring: null, clip: 'why', h: 'Is everything healthy?', t: () => 'Before each burn the crew checked tanks, pressures and temperatures. There are more tanks than gauges, so knobs choose what a gauge shows. This is Eagle\'s own checklist.' },
      { ...this.face(H), clip: 'he', want: [H, 3], h: 'HELIUM MON', t: () => `Helium gas pushes the propellants to the engines. ${tap} the knob to move it to ASC, TEMP 1: a helium tank for the engine that takes you home.` },
      { ...he, clip: 'het', h: 'Read it, then compare', t: () => `It says ${n(+I.gauges.helium)} degrees. The handbook wants 30 to 140. Good.` },
      { ...this.face(H), want: [H, 5], h: 'Same tank, now its pressure', t: () => `${tap} the knob until it points to ASC, PRESS 1.` },
      { ...he, clip: 'hep', h: 'High pressure is good here', t: () => `${n(+I.gauges.helium)} pounds per square inch. The handbook wants 400 to 3,400. It is near the top because this engine has not been used yet.` },
      { ...this.face(P), clip: 'tp', want: [P, 2], h: 'PRPLNT TEMP/PRESS MON', t: () => `The same idea for fuel and oxidizer. ${tap} the switch to move it to ASC.` },
      { ...mps, clip: 'asc', h: 'Two temperatures, two pressures', t: () => { const r = R(); return `Fuel ${n(r.MainFuelTempInd)} and oxidizer ${n(r.MainOxidizerTempInd)} degrees, both at about ${n(r.MainFuelPressInd)} pounds. All inside the limits, so the ascent engine is ready.`; } },
      { ...this.face(C), clip: 'rcs', want: [C, 1], h: 'Now the thrusters', t: () => `Sixteen small thrusters turn Eagle. They have two separate supplies, A and B. ${tap} the knob to move it to PRPLNT.` },
      { ...rcs, clip: 'rcs', h: 'A and B should match', t: () => { const r = R(); return `${n(r.LMRCSATempInd)} and ${n(r.LMRCSBTempInd)} degrees, ${n(r.LMRCSAPressInd)} and ${n(r.LMRCSBPressInd)} pounds. Two needles that agree are a good sign.`; } },
      { ...this.face(C), clip: 'manf', want: [C, 2], h: 'Fuel lines: a trap', t: () => `${tap} once more, to FUEL MANF. That is the pipe between tank and thrusters. Watch what the temperature needles do.` },
      { ...rcs, clip: 'manf', h: 'Nothing is broken', t: () => `The temperature needles fell to the bottom because no one put a thermometer there. The pressure, ${n(R().LMRCSAPressInd)}, is what counts.` },
      { ...this.face(M, .577), clip: 'tm', want: [M, 3], h: 'TEMP MONITOR', t: () => `The thrusters sit in four groups, called quads. Heaters keep them warm. ${tap} the knob to go from QUAD 1 to QUAD 2.` },
      { ...quad, clip: 'quad', h: 'Warm enough to fire', t: () => `About ${n(R().TempMonitorInd)} degrees. The handbook wants 120 to 190 for each quad.` },
      { ...this.face(O), clip: 'o2', want: [O, 2], h: 'Oxygen and water', t: () => `Air to breathe, and water that cools Eagle. The knob is on DES, the big tanks you leave behind. ${tap} it to see ASC 1.` },
      { ...o2, clip: 'o2', h: 'Saved for the trip home', t: () => { const r = R(); return `Oxygen ${n(r.LMOxygenQtyMeter)} and water ${n(r.LMWaterQtyMeter)} percent. You have not touched the ascent tanks yet.`; } },
      { ...k14, clip: 'bat', want: [E, 2], h: 'Batteries', t: () => `This panel is beside Aldrin. Eagle runs on six batteries. ${tap} the knob to go from BAT 1 to BAT 2.` },
      { ...g14, clip: 'bat', h: 'Volts and amps', t: () => { const r = R(); return `About ${n(r.EPSDCVoltMeter)} volts and ${n(r.EPSDCAmMeter)} on the AMPS dial. The game keeps every battery the same.`; } },
      { ...this.face(Q), ...fuel, clip: 'qty', want: [Q, 0], h: 'PRPLNT QTY MON', t: () => `This switch feeds the fuel numbers at the top of the panel. ${tap} it down to DES 2, the second pair of tanks, then to OFF, and watch them go dark.` },
      { ...this.face(Q), ...fuel, clip: 'qty', want: [Q, 2], h: 'Bring them back', t: () => `${tap} it back up to DES 1. The numbers are the percent left in the landing tanks. In this game both pairs read the same.` },
      { ...this.face('TestMonitorRotary', .577), clip: 'sig', h: 'TEST/MONITOR', t: () => 'This one picks which radar signal the SIGNAL STRENGTH dial shows. In this game the dial always shows the landing radar, so there is nothing to do here.' },
      { ...this.face(H), clip: 'back', want: [H, 2], h: 'Leave it as you found it', t: () => `The checklist ends by setting the gauges for the landing. ${tap} HELIUM MON back to DES, SUPCRIT PRESS.` },
      { ...this.face(P), clip: 'back', want: [P, 1], h: 'And the switch', t: () => `${tap} it back to DES 1. The game puts the other knobs back for you.` },
      { ...knobs, on: () => { G.knob(C, 0); G.knob(M, 2); G.knob(O, 1); G.knob(E, 1); }, pick: O, wrong: 'Not that one. Look for the knob on the right, marked O2/H2O.', yes: 'Right. O2/H2O QTY MON.', h: 'Drill: how much water is left?', t: () => `Houston asks. ${tap} the knob you would turn.` },
      { ...knobs, pick: C, wrong: 'Not that one. The thrusters have the knob in the middle, TEMP/PRESS MON.', yes: 'Right. TEMP/PRESS MON, with PRPLNT selected.', h: 'Drill: is thruster fuel warm enough?', t: () => `One more. ${tap} the knob you would turn.` },
      { h: 'Eagle is healthy', t: () => 'You just did two pages of the real checklist. The computer flies from here. Stay for the whole landing, about 12 minutes, or use Speed.', go: 'Fly on' },
      { fly: true, last: true, t: () => '', ok: () => 0, wait: true, tick: () => { if (this.k >= 1) this.end(); } },
    ];
  }
  /** Chapter 5: the engine, and the two ways out. */
  plan5() {
    const h = this.h, T = h.ui.touch, tap = T ? 'Tap' : 'Click', A = 'AbortSwitch', G = 'AbortStageSwitch', n0 = x => Math.round(x).toLocaleString('en-US'), a = this.face(A, .3), box = a.ring(), g = { ...this.face(G, .3), ring: () => box.map((q, i) => q.clone().setX(box[1].x + (i % 3 ? .86 * (box[1].x - box[0].x) : 0))) }, mid = a.aim().add(g.aim()).multiplyScalar(.5), both = { ...a, aim: () => mid.clone(), fov: a.fov * 1.25, ring: () => [...a.ring(), ...g.ring()] };
    return [
      { ...this.sw('EngineArmSwitch'), clip: 'arm', h: 'ENG ARM: which engine', t: () => 'Eagle has two engines. The descent engine brings you down, the ascent engine takes you home. This switch arms one of them. It is on DES, for descent.' },
      { ...this.sw('CDRManualEngineStop'), clip: 'stop', h: 'STOP: engine off', t: () => 'This stops either engine, whatever ENG ARM says. The one exception is during an abort.' },
      { ...this.sw('CDRManualEngineStop'), clip: 'touch', h: 'When to push it', t: () => 'At touchdown. The blue LUNAR CONTACT light comes on when a probe under a footpad touches, about 6 feet up. Then push STOP. If you don\'t, this game does it for you.' },
      { ...a, clip: 'abort', h: 'ABORT', t: () => 'Gives up the landing and flies you back to orbit on the descent engine, the one you are using now.' },
      { ...g, clip: 'stage', h: 'ABORT STAGE', t: () => 'Leaves the legs and the descent engine behind, and goes up on the ascent engine alone.' },
      { ...a, clip: 'armed', h: 'No time to set switches', t: () => 'Either button arms the right engine by itself. In an emergency it is one push.' },
      { ...both, clip: 'lowlev', h: 'First one, then the other', t: () => 'The usual plan was ABORT first. Then, 20 seconds after the descent tanks signal that they are nearly empty, ABORT STAGE. Eagle\'s handbook left its abort page blank, so this comes from NASA\'s rule book for the flight.' },
      { ...both, pick: A, wrong: 'That one uses only the ascent engine. Your descent engine still works, so push ABORT.', h: 'Drill: which button?', t: () => `Houston calls an abort. Your descent engine is running well. ${tap} the button you would push. This is only a drill.` },
      { ...both, clip: 'tip', pick: G, wrong: 'ABORT uses the descent engine, and you are already on the ground. The handbook says abort stage.', h: 'Drill: Eagle is tipping', t: () => `You have touched down, and Eagle starts to fall over. ${tap} the button. This edition left the limits blank, as XX.` },
      { ...a, real: true, go: 'Land it', h: 'Your choice', t: () => `You are ${n0(h.sim().alt() / FT)} feet up. ${tap} ABORT to do it for real, and Luminary flies you back to orbit in about 7 minutes. Or land.` },
      { fly: true, talk: true, last: true, on: () => { if (!this.out) h.help(); }, t: () => '', ok: () => 0, wait: true },
    ];
  }
  /** Which of the controls in a drill is nearest to a tap. */
  near(x, y) { const C = this.h.C, d = n => { const v = this.sw(n).aim().applyMatrix4(C.matrixWorldInverse).applyMatrix4(C.projectionMatrix); return Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y); }; return (this.s.among || ['AbortSwitch', 'AbortStageSwitch']).map(n => [d(n), n]).sort((a, b) => a[0] - b[0])[0][1]; }
  /** The player chose a button in a drill. Nothing is really pushed. */
  choose(n) { const s = this.s; if (this.right) return; if (n !== s.pick) { this.p.textContent = s.wrong; return; } this.right = true; this.p.textContent = s.yes || 'Right.'; this.next.textContent = 'Next'; }
  /** Chapter 4: a failed suit fan, then a real 1202 raised by the 1969 software. */
  plan4() {
    const h = this.h, I = h.ins, T = h.ui.touch, tap = T ? 'Tap' : 'Click', d = () => h.sim().agc.d, pad = this.pad(), M = 'MasterAlarm1', F = 'SuitFanRotary', L = 'LampToneTestRotary'; let rang = false;
    I.set(F, 1); const wide = { aim: () => new THREE.Vector3(0, .93, -1.74), n: new THREE.Vector3(0, -.12, .993), dist: .9, fov: 66 };
    return [
      { ...this.sw(M), clip: 'master', h: 'Something is wrong', t: () => 'When a caution or warning light comes on, the red MASTER ALARM flashes and a tone sounds in your headset. This is a drill: next, the game will fail a fan.' },
      { ...this.sw(M), clip: 'push', on: () => { I.fan1Failed = true; }, want: [M, () => { rang ||= I.master; return rang && !I.master; }], h: 'There it goes. Push it', t: () => `${tap} MASTER ALARM. That stops the tone and puts out this light. It does not fix anything.` },
      { ...this.face('Panel_02_CW_Lights_ECS'), clip: 'ecs', h: 'Now find the cause', t: () => 'The yellow ECS light is still on. That is the system for air and cooling. The manual lists what can set it off.' },
      { ...this.face('L14_CompLight_Suit_Fan'), clip: 'fanlamp', h: 'A small light tells you which', t: () => 'This one is lit too: the suit fan. It moves the oxygen you breathe through your suit.' },
      { ...this.face(F), clip: 'fan', want: [F, 2], h: 'Switch to the spare', t: () => `Eagle carries two fans. ${tap} the knob to select fan 2, and both lights go out.` },
      { ...this.face(L, .577), clip: 'lamps', want: [L, () => I.lampTest], h: 'Is a dark light a good sign?', t: () => `Only if its bulb works. This knob checks them. ${tap} it. The real one tests a group at a time. This one lights them all.` },
      { ...wide, h: 'Every light works', t: () => 'Red lights are warnings and yellow ones are cautions. Now you can trust a dark one.' },
      { ...this.face(L, .577), clip: 'lamps', want: [L, () => !I.lampTest], h: 'Test over', t: () => `${tap} the knob again to turn the test off.` },
      { ...pad, clip: 'v16', keys: 'V16N68E', h: 'Now the famous one', t: () => `Apollo 11 had this display up when its alarms came, and a radar was wasting computer time. ${tap} the framed keys.`, on: () => { h.sim().steal = 8500; } },
      { ...pad, run: s => !!(d().lamps12 & 0o400) && (s.lit = (s.lit || 0) + 1) > 120, h: 'Keep flying', t: () => 'The computer is steering, running the engine and working out this display. Watch the PROG light.' },
      { ...pad, clip: 'v05', keys: 'V05N09E', h: 'Program alarm', t: () => `PROG is lit. It is on the keypad, not among the caution lights, so MASTER ALARM stays dark. ${tap} the keys to ask why.` },
      { ...pad, clip: 'a1202', h: 'Read the code', t: () => `The top line says ${d().r[0].trim()}. The computer had more jobs than it had room for. This is Luminary, the real Apollo 11 program, truly overloaded.` },
      { ...pad, h: 'Stop or go on?', t: () => 'Go on. NASA had decided before the flight that this kind of alarm would not stop a landing. The computer restarts itself and keeps the jobs that matter. Apollo 11 had five.' },
      { ...pad, clip: 'v05', keys: 'KR', on: () => { h.sim().steal = 0; }, h: 'Clear it', t: () => `${tap} KEY REL to give the screen back, then RSET to put the light out.` },
      { h: 'You handled both', t: () => 'Silence it, find the cause, then fix it or fly on. The computer flies from here. Stay for the landing, about 7 minutes, or use Speed.', go: 'Fly on' },
      { fly: true, last: true, t: () => '', ok: () => 0, wait: true, tick: () => { if (this.k >= 1) this.end(); } },
    ];
  }
  /** A control on Aldrin's side, seen straight on: `up` is how far its panel tips upward. The head cannot come nearer the panels than z = -1.3. */
  face(n, up = .138) { const s = this.sw(n), c = s.aim(), k = new THREE.Vector3(0, up, Math.sqrt(1 - up * up)), dist = Math.max(.3, (-1.28 - c.z) / k.z); return { ...s, n: k, dist, fov: 2 * Math.atan(.137 / dist) / D }; }
  /** How to look at the keypad. */
  pad() {
    const h = this.h, V = (x, y, z) => new THREE.Vector3(x, y, z), q = h.ins.f.dsky.m.geometry.attributes.position, P = i => V().fromBufferAttribute(q, i), a = P(0), n = V().subVectors(P(1), a).cross(V().subVectors(P(3), a)).normalize().negate();
    const keys = new THREE.Box3(); for (const k of '0V9RC') keys.union(h.keyBox(k)); const mid = keys.getCenter(V()), all = P(0).lerp(P(1), .5).add(mid).multiplyScalar(.5).setX(mid.x); return { aim: () => all.clone(), n, dist: .45, fov: 37.7, fy: .245, fit: () => { const o = V(0, .016, 0); return [P(0).add(o), P(1).add(o), keys.min.clone(), keys.max.clone(), new THREE.Vector3(keys.min.x, keys.min.y, keys.max.z), new THREE.Vector3(keys.max.x, keys.min.y, keys.max.z)]; } };
  }
  /** Chapter 2: how high, how fast? The computer flies until the end. */
  plan2() {
    const h = this.h, T = h.ui.touch, sim = h.sim, dat = () => h.data() || {}, tap = T ? 'Tap' : 'Click', S = 'ModeSelSwitch', R = 'AltRngMonSwitch', X = 'LeftXPointerSwitch', n0 = x => Math.round(x).toLocaleString('en-US'), ft = () => sim().alt() / FT, drift = () => Math.hypot(dat().f || 0, dat().r || 0) / FT;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), dial = (x0, x1, y0, y1, dist, fov) => ({ aim: () => V((x0 + x1) / 2, (y0 + y1) / 2, -1.70), n: V(0, .1384, .9904), dist, fov, ring: () => [V(x0, y0, -1.70), V(x1, y0, -1.70), V(x1, y1, -1.70), V(x0, y1, -1.70)] }), tapes = dial(-.184, -.124, .487, .587, .24, 42), cross = dial(-.41, -.336, .655, .733, .30, 50);
    h.ins.set(X, 0);
    return [
      { h: 'How high, how fast?', t: () => 'The computer is flying, so you can study the gauges. One switch decides who feeds them: the radar, the main computer or the backup.' },
      { ...this.sw(S), clip: 'modesel', h: 'MODE SEL: who is telling you', t: () => 'It is on PGNS, the main computer\'s own estimate. LDG RADAR shows what the radar measures. AGS is the backup.' },
      { ...this.sw(S), clip: 'compare', want: [S, 2], h: 'Check the computer', t: () => `The manual says to compare the computer with the radar. ${tap} the switch to move it up to LDG RADAR.` },
      { ...tapes, h: 'Radar against computer', t: () => `The left tape now shows the radar's height: about ${n0(h.ins.show.alt)} feet. The computer's last figure was ${n0(sim().ind.alt)}. Close together means you can trust it.` },
      { ...this.sw(S), clip: 'p65', want: [S, 1], h: 'Back to the computer', t: () => `Near the ground the manual returns to PGNS. ${tap} the switch to move it there.` },
      { ...this.sw(R), clip: 'rng', want: [R, 1], h: 'RNG/ALT MON: height or range', t: () => `The same tapes can show the distance to Columbia. ${tap} the switch to see. They go blank here, because this game does not simulate that radar.` },
      { ...this.sw(R), clip: 'rng', want: [R, 0], h: 'Bring your height back', t: () => `${tap} the switch again. If the tapes ever go blank, look here first.` },
      { ...this.sw(X), clip: 'hi', want: [X, 1], h: 'X-POINTER SCALE', t: () => `This sets the drift cross. HI MULT reads up to 200 feet per second, LO MULT only 20. Apollo 11's book says HI MULT before the descent. ${tap} it.` },
      { ...cross, h: 'Read the drift', t: () => `You move forward at about ${n0((dat().f || 0) / FT)} feet per second. The level bar shows it: the edge of the dial is 200.` },
      { ...this.sw('RateScaleSwitch'), clip: 'ratesc', h: 'RATE SCALE', t: () => 'It sets how sensitive the turning needles around the ball are. We found no page that says when the crew changed it, so we won\'t guess.' },
      { fly: true, wait: true, bar: true, clip: 'book', fix: () => ({}), h: 'Ride down to 500 feet', t: () => 'These rows are Apollo 11\'s landing plan: speed down, then height. At 500 feet it says 16.', from: ft, ok: s => (s.from - ft()) / Math.max(1, s.from - 500) },
      { ...tapes, clip: 'book', h: 'Compare with the plan', t: () => `You are at ${n0(ft())} feet, coming down at ${n0(-(dat().vv || 0) / FT)} feet per second. The plan says 16 at 500 feet.` },
      { fly: true, wait: true, bar: true, fix: () => ({}), h: 'Wait until you drift slower than 20', t: () => 'The computer is taking the forward speed off. Watch the drift number.', from: drift, ok: s => ft() < 110 ? 1 : (s.from - drift()) / Math.max(.1, s.from - 19) },
      { ...this.sw(X), clip: 'lo', want: [X, 0], h: 'Now the fine scale', t: () => `Just above TOUCHDOWN, the book says LO MULT. Now the edge of the dial is 20, so small drifts show. ${tap} it.` },
      { ...cross, h: 'Bring both bars to the middle', t: () => `You still drift at ${n0(drift())} feet per second, so the level bar sits off center. Both bars centered means no drift, which is how you want to touch down. You have the stick now, with help.`, go: 'Land it' },
      { fly: true, talk: true, last: true, on: () => h.help(), t: () => '', ok: () => 0, wait: true },
    ];
  }
  plan() {
    if (this.h.part === 7) return this.plan7(); if (this.h.part === 6) return this.plan6(); if (this.h.part === 5) return this.plan5(); if (this.h.part === 4) return this.plan4(); if (this.h.part === 3) return this.plan3(); if (this.h.part === 2) return this.plan2();
    const h = this.h, T = h.ui.touch, sim = h.sim, dat = () => h.data() || {}, up = T ? 'Up' : 'R', down = T ? 'Down' : 'F', fall = () => -(dat().vv || 0) / FT, tilt = () => { const s = sim(), u = s.local().u; return Math.acos(Math.min(1, s.C[0].reduce((t, x, j) => t + x * u[j], 0))) / D; }, side = () => { const s = sim(), u = s.local().u; return Math.asin(Math.max(-1, Math.min(1, s.C[1].reduce((t, x, j) => t + x * u[j], 0)))) / D; };
    const G = 'GuidContSwitch', M = 'ModeControlPGNSSwitch', H = 'THRContSwitch', tap = T ? 'Tap' : 'Click';
    return [
      { h: 'Who is flying?', t: () => 'Right now the computer is. Three switches decide that. You will work two of them yourself, and each card shows the line from the 1969 crew manual. Tap a clipping to see the whole page.' },
      { ...this.sw(G), clip: 'guid', h: 'GUID CONT: which computer', t: () => 'PGNS is the main guidance system. AGS is the backup. This game does not simulate the backup, so leave it on PGNS.' },
      { ...this.sw(M), clip: 'hold', want: [M, 1], h: 'PGNS: who steers', t: () => `On AUTO the computer steers. Take over: ${tap.toLowerCase()} the switch to move it down to ATT HOLD.` },
      { fly: true, wait: true, bar: true, clip: 'rate', fix: () => ({ fall: 3.8 }), h: `Press ${up} until you fall slower than 5`, t: () => 'The computer switches to program 66. It works the engine, and you choose how fast to come down.', from: fall, ok: s => (s.from - fall()) / Math.max(.1, s.from - 4.8) },
      { fly: true, wait: true, bar: true, fix: () => ({ fall: 4, lean: this.brake() }), h: 'Hands off for a moment', t: () => 'Eagle still leans back from the computer\'s braking, so the engine keeps slowing you. Wait until you move forward at less than 30.', from: () => dat().f || 0, ok: s => (s.from - (dat().f || 0)) / Math.max(.1, s.from - 9) },
      { fly: true, wait: true, bar: true, fix: () => ({ neat: true, lean: [0, 0] }), h: T ? 'Level off: push the stick up' : 'Level off: hold the up arrow key', live: true, t: () => 'Stay tilted and you will slide backward. ' + this.level(), from: tilt, ok: s => this.off() < 2.6 ? 1 : Math.min(.95, (s.from - tilt()) / Math.max(1, s.from - 2)) },
      { fly: true, wait: true, bar: true, clip: 'tilt', fix: () => ({ lean: [4.8, 0] }), h: T ? 'Nudge the stick right, then let go' : 'Tap the right arrow key', t: () => 'Lean about 4 degrees. In ATT HOLD, Eagle stays where you leave it.', ok: () => -side() / 4 },
      { fly: true, wait: true, bar: true, fix: () => ({ neat: true, lean: [0, 0] }), h: 'Now bring it upright', live: true, t: () => this.level(), ok: () => { const k = this.off(); return k < 2.6 ? 1 : Math.min(.9, 2.6 / k); } },
      { ...this.sw(H), clip: 'man', want: [H, 0], h: 'THR CONT: who works the engine', t: () => `Now take the throttle too. ${tap} the switch to move it to MAN. The game sets the throttle lever first, so the thrust does not jump.` },
      { fly: true, wait: true, bar: true, fix: () => ({ fall: 4, lean: [0, 0] }), h: 'You are the throttle', t: () => `Hold ${up} for more thrust, ${down} for less. Keep the fall between 1 and 7 feet per second for 8 seconds.`, on: () => { this.held8 = 0; }, tick: dt => { const f = fall(); this.held8 = f > 1 && f < 7 ? this.held8 + dt : Math.max(0, this.held8 - dt); }, ok: () => this.held8 / 8 },
      { ...this.sw(H), clip: 'auto', want: [H, 1], h: 'Give the throttle back', t: () => `Hard work, isn't it? ${tap} the switch back to AUTO and the computer holds your rate of descent again.` },
      { guide: true, pads: true, h: 'That is the difference', t: () => 'AUTO: the computer steers. ATT HOLD: you steer. THR CONT decides who works the engine. Now land it. The computer has the throttle, and you have the stick.', go: 'Land it' },
      { fly: true, talk: true, last: true, on: () => h.help(), t: () => '', ok: () => 0, wait: true },
    ];
  }
  /** Is the control where the step wants it? A step may give a test in place of a position. */
  met(w) { return typeof w[1] === 'function' ? w[1]() : this.h.ins.ctl[w[0]].pos === w[1]; }
  /** May this control be moved now? */
  allow(n) { return this.s.want?.[0] === n || !!this.s.real && n === 'AbortSwitch'; }
  /** A key of the computer's keypad: only the one in the frame goes through. Returns true when the lesson has dealt with it. */
  key(k) {
    const s = this.s, w = s.keys?.[this.ki]; if (!s.keys) return false; if (!w || this.k < 1) return true; if (k !== w) { this.p.textContent = `That was ${KEYNAME[k] || k}. The next key is ${KEYNAME[w] || w}, in the gold frame.`; return true; }
    this.h.press(k); this.ki++; this.p.textContent = s.t(); this.next.textContent = this.ki < s.keys.length ? 'Press it for me' : 'Next'; return true;
  }
  /** A tap on or near the framed switch works it, toward where the lesson wants it. */
  tapped(x, y) {
    const S = this.s; if (S.pick || S.real) { const r = this.ring.getBoundingClientRect(), m = 10; if (this.ring.style.display !== 'block' || x < r.left - m || x > r.right + m || y < r.top - m || y > r.bottom + m) return !!S.pick; if (S.pick) this.choose(this.near(x, y)); else { this.out = true; this.h.flip('AbortSwitch', 1); this.go(this.steps.length - 1); this.end(); } return true; }
    const K = this.s.keys, w = this.s.want || K, q = this.ring.getBoundingClientRect(), g = K ? 3 : 14; if (!w || this.ring.style.display !== 'block' || x < q.left - g || x > q.right + g || y < q.top - g || y > q.bottom + g) return false; if (K) return this.ki < K.length && this.key(K[this.ki]); this.work(w); return true; }
  work(w) { if (!this.met(w)) this.h.flip(w[0], w[2] || (w[1] < this.h.ins.ctl[w[0]].pos ? -1 : 1)); }
  again(K) { if (!this.s.keys || !K.ki) return; this.ki = K.ki; this.p.textContent = this.s.t(); if (this.ki >= this.s.keys.length) this.next.textContent = 'Next'; }
  go(i, how) {
    if (!this.fig) { const f = this.fig = el('button', 'clip'), m = this.pic = el('img'), c = this.cite = el('span'); f.type = 'button'; f.onclick = () => this.page(); f.append(m, c); this.card.insertBefore(f, this.bar); this.pics = {}; for (const k in PAGES) (this.pics[k] = new Image()).src = `manual/${k}.webp`; }
    this.ki = 0; this.sat = 0; this.right = false; const S = this.steps[i]; if (S?.keys && how !== 'rev') S.ring = () => { const k = S.keys[this.ki]; if (!k) return null; const b = this.h.keyBox(k), L = b.min, U = b.max; return [0, 1, 2, 3, 4, 5, 6, 7].map(j => new THREE.Vector3(j & 1 ? U.x : L.x, j & 2 ? U.y : L.y, j & 4 ? U.z : L.z)); };
    super.go(i, how); const s = this.s, k = PAGES[s.clip]; this.fig.style.display = k ? '' : 'none'; if (k) { const m = this.pics[s.clip]; this.pic.style.aspectRatio = m.naturalWidth ? `${m.naturalWidth}/${m.naturalHeight}` : ''; const u = `manual/${s.clip}.webp`; if (!this.pic.src.endsWith(u)) { this.pic.style.opacity = 0; this.pic.onload = () => { this.pic.style.opacity = 1; }; this.pic.src = u; } this.pic.alt = k[1]; this.cite.textContent = `${k[2].replace('Apollo Operations Handbook', 'Handbook')}, page ${k[3]}, ${k[4]}`; }
    if (s.aim) this.aim(); if (this.rev) { this.next.style.display = ''; this.next.onclick = () => this.fwd(); return; }
    if (s.want) { this.next.textContent = 'Do it for me'; this.done1 = 0; if (this.met(s.want)) this.next.textContent = 'Next'; } if (s.keys) this.next.textContent = 'Press it for me'; if (s.pick) this.next.textContent = 'Show me'; this.next.style.display = s.run ? 'none' : ''; this.next.onclick = () => { const K = this.s.keys; if (this.s.pick && !this.right) return this.choose(this.s.pick); if (K && this.ki < K.length) return this.key(K[this.ki]); const w = this.s.want; if (w && !this.met(w)) this.work(w); else this.go(this.i + 1); };
  }
  update(dt) {
    if (!this.on) return; const s = this.s; if (this.sheet) return; s.tick?.(s.fly ? dt : 0); if (!this.on) return; if (this.hurry) { this.catchUp(dt); if (this.on) super.update(dt); return; }
    if (s.run && this.k >= 1) { for (let j = Math.min(40, Math.round(dt * 1500)); j > 0; j--) { this.h.step(); if (s.run(s)) return this.go(this.i + 1); } }
    if (s.keys && this.ki >= s.keys.length) { for (let j = Math.min(12, Math.round(dt * 150)); j > 0; j--) this.h.step(true); if ((this.sat += dt) > 1.3) return this.go(this.i + 1); } if (s.want && this.met(s.want) && (this.done1 += dt) > .7) return this.go(this.i + 1); super.update(dt);
  }
  skip() { const s = this.s; if (!this.on || s.last || this.hurry) return; if (this.rev) return this.fwd(); if (s.keys || s.run || s.want && !this.met(s.want)) { this.redo = 0; this.next.style.display = 'none'; return this.rushed(); } super.skip(); }
  /** A skipped step still moves its switch, presses its keys or lets its time pass, because later steps count on it. */
  catchUp(dt) {
    if (this.s.fix) return; const s = this.s, e = performance.now(), on = () => this.go(this.i + 1); if (s.want) { if (this.met(s.want)) on(); else if ((this.redo -= dt) <= 0) { this.redo = .3; this.work(s.want); } return; }
    if (s.keys) while (this.ki < s.keys.length) this.h.press(s.keys[this.ki++]);
    do { this.h.step(!!s.keys); if (s.keys ? ++this.sat > 200 : s.run(s)) return on(); } while (performance.now() - e < 25);
  }
  /** The whole manual page, large enough to read; drag to move around it. */
  page() {
    const k = PAGES[this.s.clip]; if (!k || this.sheet) return; const was = this.paused; this.paused = true; this.h.ui.letGo(); const S = this.sheet = el('div'); S.id = 'sheet'; S.setAttribute('role', 'dialog'); S.setAttribute('aria-label', 'Manual page'); const top = el('div', 'top'), x = el('button', 'main', 'Close'), w = el('div', 'scroll'), m = el('img'); m.src = `manual/${k[0]}.webp`; m.alt = k[1]; m.onload = () => { w.scrollLeft = k[5][0] * m.clientWidth - 12; w.scrollTop = k[5][1] * m.clientHeight - w.clientHeight * .3; }; top.append(el('span', '', `${k[2]}, page ${k[3]}, ${k[4]}`), x); w.append(m); S.append(top, w); document.body.append(S); x.focus(); x.onclick = () => { S.remove(); this.sheet = null; this.paused = was; }; S.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') x.click(); };
  }
  end() { if (this.on) { this.h.tidy?.(); if (this.h.part === 7) this.putBack(); } this.sheet?.remove(); this.sheet = null; super.end(); }
}
