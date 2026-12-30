// SPDX-License-Identifier: GPL-2.0-or-later
// The tour: Eagle at Tranquility Base just after the 1969 landing, one card per stop, inside and then outside.
// The player can look around during any stop, or put the card away and wander. Every fact has its page under the text; see SOURCES.md.
import * as THREE from 'three';
import { School } from './school.js';
const D = Math.PI / 180, V = (...a) => new THREE.Vector3(...a);
const HB = p => `Apollo Operations Handbook, Vol. I, page ${p}`, MR = p => `Apollo 11 Mission Report, page ${p}`;
// Inside: `eye` and `see` in cabin meters. Outside: `at` = meters in front of Eagle's middle and to its right, `see` in the outside model's meters.
export const STOPS = [
  { eye: V(-.50, .66, -1.0), see: V(-.62, .40, -1.75), fov: 74, h: 'Tranquility Base', t: 'You are at Neil Armstrong\'s window, just after the landing of July 20, 1969. Drag to look around at any time. Next takes you on through the cabin, then outside.', src: 'Landing place: NASA LRO survey. Eagle: the flight records of the 1969 landing' },
  { eye: V(0, .62, -.72), see: V(0, .50, -1.70), fov: 74, h: 'Two pilots, one panel', t: 'The main panels sit between the two pilots so both can read them. Each had his own hand controls and armrests. The spots where they stood are only 44 inches apart.', src: HB('1-6') },
  { eye: V(-.02, .52, -1.0), see: V(-.02, .10, -1.50), fov: 62, h: 'The computer', t: 'This keypad and display are how the crew talked to the guidance computer. In this game it runs Luminary 099, the program that flew the real landing. Chapter 3 of “Learn the instruments” teaches it.', src: 'Program: Luminary 099, from the Virtual AGC project' },
  { eye: V(.16, .70, -.92), see: V(0, .90, -1.44), fov: 60, h: 'The star telescope', t: 'The crew sighted stars through this to line up the guidance system. Later it kept Armstrong awake: light came in through it while he tried to rest.', src: MR('4-16') },
  { eye: V(0, .50, -1.10), see: V(-.01, -.22, -.12), fov: 72, h: 'Armstrong\'s bed', t: 'The round cover hides the top of the engine that will take them home. Armstrong rested on it and did not sleep at all. Aldrin guessed he slept about two hours, on and off, on the floor.', src: MR('4-16') },
  { eye: V(0, .28, -.92), see: V(0, 1.12, -.10), fov: 76, h: 'The door to Columbia', t: 'The hatch in the ceiling leads to a tunnel 32 inches wide and only 16 inches long. The crew crawled through it, head first, to and from Mike Collins\'s ship.', src: HB('1-13') },
  { eye: V(-.30, .60, -1.12), see: V(.55, .05, -.35), fov: 74, h: 'Air, water and noise', t: 'This corner keeps the crew alive. The whole cabin holds about 235 cubic feet of air, at a third of the pressure on Earth. The cooling pumps were loud enough to interrupt sleep.', src: HB('1-1') + '; ' + MR('4-16') },
  { eye: V(-.05, .62, -1.02), see: V(.88, .74, -1.0), fov: 62, h: 'The broken breaker', t: 'Rows of circuit breakers line both walls. After the moonwalk the crew found one knob broken off, most likely hit by a backpack. It was the breaker that armed the engine for going home. They got it closed in time.', src: MR('4-15 and 16-18') },
  { eye: V(-.30, -.10, -.70), see: V(0, -.56, -1.62), fov: 72, h: 'The front door', t: 'This hatch is about 32 inches square and swings inward. Coming back in, the crew had to arch their backs halfway through so the backpacks would fit. The floor is 36 by 55 inches, with Velcro to hold their boots.', src: HB('1-6 and 1-8') + '; ' + MR('4-15') },
  { at: [10.5, -5.5], see: V(0, 3.1, 0), fov: 62, h: 'Outside', t: 'Here is all of Eagle. It is two ships in one. The gold lower half landed and stays on the Moon. The upper half is the cabin, with its own engine to go home. Explosive nuts and bolts hold the two together.', src: HB('1-1') },
  { at: [6.4, -2.0], see: V(0, 3.1, -2.4), fov: 52, h: 'The porch', t: 'The platform outside the hatch is about 3 feet square. Armstrong and Aldrin turned around here before going down the ladder.', src: HB('1-18A') + '; ' + MR('4-12') },
  { at: [6.3, -.9], see: V(0, 1.7, -3.5), fov: 54, h: 'The ladder', t: 'Going down, the first step was hard to see. Going back up, Armstrong bent his knees deeply and sprang, and his feet reached the third step.', src: MR('4-12 and 4-15') },
  { at: [4.75, .0], see: V(0, 1.61, -3.68), fov: 34, h: 'The plaque', t: '“Here men from the planet Earth first set foot upon the Moon, July 1969, A.D. We came in peace for all mankind.” It is still there, on the leg with the ladder.', src: 'The plaque itself, on Eagle\'s front leg' },
  { at: [-7.6, 2.2], see: V(0, .55, 4.35), fov: 46, h: 'A foot, and a feeler', t: 'Each footpad is 37 inches across. Crushable metal honeycomb inside the leg soaks up the landing. The thin rod touched the ground first and lit the blue contact light. The ladder leg has no rod.', src: HB('1-17 and 1-18A') },
  { at: [-5.2, 3.6], see: V(0, 1.2, 0), fov: 46, h: 'The landing engine', t: 'The big bell underneath slowed Eagle all the way down from orbit. Its work is done. When the crew leaves, this whole lower half becomes their launch pad.', src: HB('1-1') },
  { at: [-5.6, -4.4], see: V(-1.4, 2.2, 1.6), fov: 46, h: 'Why the gold wrapping?', t: 'It is a blanket against heat, cold and tiny meteoroids: many thin layers of plastic film with a metal coat. The outermost layer here is two thousandths of an inch thick.', src: HB('1-16') },
  { at: [-6.4, 5.4], see: V(2.5, 4.5, 2.45), fov: 40, h: 'Sixteen small thrusters', t: 'They sit in four groups of four, and each pushes with 100 pounds. They tilt and steer Eagle. The chutes below them turn the downward blast away from the lower half.', src: HB('1-16 and 2.4-12') },
  { at: [-1.5, 8.6], see: V(1.0, 6.0, -.9), fov: 42, h: 'Finding home, calling home', t: 'The dish at the front is the radar that finds Columbia. The smaller one on the side, 26 inches across, points at Earth and carries the crew\'s voices.', src: HB('1-14 and 2.7-40') },
  { at: [12.5, -6.5], see: V(0, 3.2, 0), fov: 66, h: 'It is yours now', t: 'Walk anywhere you like, climb back in, or lift off when you are ready. The Tour button brings the cards back.', src: 'Bootprints and small stones are the game\'s own' },
];
export class Tour extends School {
  constructor(h) { super(h); this.skipB.textContent = 'Look around'; this.src = document.createElement('p'); this.src.className = 'src'; this.card.insertBefore(this.src, this.bar); this.go(h.from || 0); }
  plan() { return STOPS.map(s => ({ ...s, t: () => s.t })); }
  prev() { if (this.i > 0) this.go(this.i - 1); }
  fwd() { if (this.i >= this.steps.length - 1) this.skip(); else this.go(this.i + 1); }
  /** Puts the card away: the player wanders, and the Tour button comes back to this stop. */
  skip() { if (this.on) this.h.free(this.i >= this.steps.length - 1 ? 0 : this.i); }
  go(i) {
    const s = this.steps[Math.max(0, Math.min(this.steps.length - 1, i))]; if (s.at) this.h.outside(); else this.h.inside();
    super.go(i); this.count.textContent = `Stop ${this.i + 1} of ${this.steps.length}`; this.next.textContent = this.i === this.steps.length - 1 ? 'Look around' : this.steps[this.i + 1].at && !s.at ? 'Step outside' : 'Next'; if (this.src) { this.src.textContent = s.src; this.aim(); }
  }
  /** Points the camera so that the thing lands in the part of the screen the card leaves free. */
  aim() {
    const s = this.s, W = innerWidth, H = innerHeight, tall = H > W, r = this.card.getBoundingClientRect(), side = !tall && r.left > W * .4, fx = side ? r.left / 2 / W : .5, fy = side ? .5 : r.top / 2 / H, fov = Math.min(86, s.fov * (tall ? 1.2 : 1)), t = Math.tan(fov * D / 2);
    const turn = d => ({ yaw: Math.atan2(-d.x, -d.z) - Math.atan((1 - 2 * fx) * t * W / H), pit: Math.atan2(d.y, Math.hypot(d.x, d.z)) - Math.atan((1 - 2 * fy) * t) });
    this.b = null; this.k = 1; if (s.at) return this.h.stand(s.at, s.see, fov, turn);
    this.a = this.h.at(); this.b = { eye: s.eye.clone(), ...turn(s.see.clone().sub(s.eye)), fov }; this.k = 0; const q = this.b.yaw - this.a.yaw; this.b.yaw -= Math.round(q / (2 * Math.PI)) * 2 * Math.PI; this.h.look(this.a);
  }
}
