// SPDX-License-Identifier: GPL-2.0-or-later
// "Instruments only": the windows are covered and Eagle is landed by the ball, the drift cross and the tapes. The view that frames them, and the lesson.
import * as THREE from 'three'; import { School } from './school.js';
const FT = .3048, D = Math.PI / 180, V = (...a) => new THREE.Vector3(...a), OUT = V(0, .1384, .9904), box = (x0, x1, y0, y1, z) => [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)];
const ALL = box(-.43, -.12, .44, .75, -1.70), BALL = box(-.384, -.212, .449, .618, -1.70), CROSS = box(-.41, -.336, .655, .733, -1.70), HIGH = box(-.184, -.154, .487, .587, -1.70), FALL = box(-.154, -.124, .487, .587, -1.70), LIGHT = box(-.258, -.230, .702, .730, -1.715);
/** Where to stand so that the ball, the cross, the tapes and the blue light fill the clear part of the screen. */
export function dials(W = innerWidth, H = innerHeight) {
  const tall = H > W, small = !tall && H < 500, s = tall ? W * .87 : small ? Math.min(H - 64, W - 500) : Math.min(H - 190, W - 540, 620), fx = tall ? .5 : small ? (184 + s / 2) / W : (470 + s / 2) / W, fy = tall ? (62 + s / 2) / H : small ? (6 + s / 2) / H : (62 + s / 2) / H;
  const c = V(-.275, .595, -1.70), dist = .41, t = .32 / s * H / 2 / dist; return { eye: c.addScaledVector(OUT, dist), yaw: -Math.atan((1 - 2 * fx) * t * W / H), pit: -Math.atan2(OUT.y, OUT.z) - Math.atan((1 - 2 * fy) * t), fov: 2 * Math.atan(t) / D };
}
/** Cloth over the two front windows and the one overhead: triangles a little inside the glass, so they hide its yellow marks too. Corners from the cabin model's frames. */
export function shades() {
  const T = [[-.89, .66, -1.36], [-.51, .23, -1.56], [-.44, .745, -1.895]], n = V(.72403767, .30901381, .61666841), P = [], q = (a, b, c) => P.push(...a, ...b, ...c); const at = T.map(p => { const v = V(...p); return v.addScaledVector(n, -1.246 - n.dot(v)).toArray(); });
  q(...at); q(...at.map(([x, y, z]) => [-x, y, z])); const O = [[-.665, .950, -1.325], [-.50, 1.045, -1.325], [-.50, 1.045, -.895], [-.665, .950, -.895]]; q(O[0], O[1], O[2]); q(O[0], O[2], O[3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3a3c3d, roughness: 1, side: THREE.DoubleSide })); m.name = 'z_shades'; m.castShadow = true; return m;
}
/** The nerdy page behind "Why?" on the descent-rate card. Sources: SOURCES.md, "The descent gauge reads low". */
const WHY = `<h2>Why the gauge reads low</h2>
<p>When this gauge says you are falling at 3 feet per second, you are really falling at about 4 and a half. The gauge isn't broken. Eagle's computer sends it a number that is a little too small. The program it ran is called Luminary 099. This game runs the same program, so you get the same wrong number.</p>
<table><tr><th>Gauge shows</th><th>Really falling</th></tr><tr><td>1.9</td><td>3.4 feet per second</td></tr><tr><td>7.8</td><td>9.3</td></tr><tr><td>9.0</td><td>10.6</td></tr></table>
<p class="src">Measured in this game.</p>
<p>When you are falling at 100 feet per second, you would hardly notice. Close to the ground it matters, because you are trying to touch down at about 3.</p>
<h3>Where the missing speed goes</h3><p>Think of a ruler with no small marks on it. If something ends between two marks, you can't write down its exact length. You have to pick one of the marks.</p>
<p>The computer had that problem with your speed. It had only a small space to store the number, and that space had to work for speeds up to about 21,000 feet per second. To cover that much, the marks on its “ruler” had to be about 1.3 feet per second apart: 0, 1.3, 2.6, 3.9, and so on. It couldn't store any speed in between.</p>
<p>Say you are really falling at 3.4. That is between 2.6 and 3.9. You or I would pick 3.9, because it is closer. The computer always went down to the lower mark, so it stored 2.6. Now it thinks you are falling slower than you are.</p>
<p>Working out your speed took several calculations, and the computer rounded down like this in more than one of them. The small losses added up to about 1.5 feet per second by the time the number reached the gauge.</p>
<p>The same thing happens when you climb: the gauge shows you climbing slower than you are.</p>
<h3>Why Aldrin's numbers are better</h3><p>The computer could also use two stored numbers together to hold one speed, which puts the marks much closer together. It did that for the speed on the keypad, but not for this gauge.</p>
<p>Aldrin read his numbers from the keypad. He later said that if something “wasn't in the AGS or the DSKY,” he didn't see it. The DSKY is the keypad, and the AGS was the backup computer. His calls in this game are correct too, so <b>if Aldrin and the gauge disagree, go with Aldrin.</b></p>
<h3>Did the crew know?</h3><p>We don't know. We searched the crew handbooks and found nothing about it. We found the error by reading the program and measuring it in this game. Then we did the program's math separately, and it came out low by the same amount.</p>
<h3>The lines in Luminary</h3><p>This is one of the places in the program where speed gets lost:</p>
<pre tabindex="0">ARCOMP  CA     RUNIT
#  COMPUTE ALTRATE = RUNIT.VVECT
        EXTEND
        MP     VVECT
#  MULTIPLY X-COMPONENTS.
        XCH    RUPTREG1
#  SAVE SINGLE PRECISION RESULT</pre>
<p class="src">Luminary 099, July 14, 1969, page 898. Notes moved under each line and shortened to fit.</p>
<p>The lines starting with # are notes the programmers left for each other. ALTRATE is short for altitude rate, which is how fast you are going up or down.</p>
<p>MP multiplies two numbers. The answer is too long for one storage spot, so it comes out in two halves. XCH saves the first half. The second half, with the small leftover part of your speed, is never used. “Single precision” in the last note means they kept just the one half.</p>
<h3>How the gauge moves</h3><p>The numbers are printed on a long tape that a motor slides past a pointer. This NASA page explains it, though it doesn't mention the error:</p><img src="manual/tape.webp" alt="The range indicator is a vertical-scale indicator displaying range/altitude and range-rate/altitude-rate by means of a moving scale indicating against a fixed pointer. Two 10-foot tapes supply the moving scales."><p class="src">NASA TN D-6722, a report on the lunar module's displays, page 14.</p><p>The “read head” it mentions is a sensor inside the gauge. It reads a code on the back of the tape, so the motor knows when to stop. The crew never saw it.</p>
<h3>If your height drops faster than you are falling</h3><p>That is probably a hill. Height is measured to the ground right below you, so when you fly over rising ground, it drops faster. The gauge isn't wrong about that.</p>`;
/** The page behind "Why?" on the drift cross card. Sources: SOURCES.md, "The drift cross reads low". */
const WHYX = `<h2>Why the cross shows too little drift</h2>
<p>When you are sliding sideways at 3 feet per second, the cross may show less than 1. The cross isn't broken. Eagle's computer sends it a number that is too small. The program it ran is called Luminary 099. This game runs the same program, so your cross makes the same mistake.</p>
<table><tr><th>Really sliding</th><th>Cross shows</th></tr><tr><td>3 feet per second</td><td>0.6 to 1.7</td></tr><tr><td>6</td><td>4.5</td></tr></table>
<p class="src">Measured in this game. The same speed can read differently from one moment to the next.</p>
<p>The mistake always goes the same way: you look steadier than you really are. If you are sliding very slowly, the cross may not show it at all.</p>
<p>This matters when you touch down. The limit for Eagle's legs is 4 feet per second sideways, and less than that if you come down hard. So keep both bars as close to the middle as you can. If you can see a little drift, there is probably 1 to 2 feet per second more.</p>
<h3>Where the missing speed goes</h3><p>Think of a shop where nobody is allowed to write down cents. A price of $2.90 gets written as $2. Now pass that slip of paper to three more people. Each of them does a little math on it, and each of them drops the cents again. By the end, a good part of the money is gone.</p>
<p>The computer worked on your speed like that. To save space, it could only store certain speeds, about 0.6 feet per second apart: 0, 0.6, 1.3, 1.9, 2.6, and so on. When an answer fell between two of them, the computer always used the lower one.</p>
<p>Say you are really sliding at 3.0. The computer can't store 3.0, so it stores 2.6. Next it works out how much of that speed is sideways. The answer comes out a tiny bit too small to count as 2.6. This sum is even rougher than the others, so it drops all the way to 1.3. One more sum turns 1.3 into 0.6, and 0.6 is what you see on the cross. On a luckier try, less gets dropped and you see 1.7.</p>
<p>At 3 feet per second, that is most of your speed. At 100 feet per second you would hardly notice, because the amount lost stays about the same.</p>
<h3>Why Aldrin's numbers are better</h3><p>Aldrin calls out your real drift in this game, such as “4 forward.” <b>If Aldrin and the cross disagree, go with Aldrin.</b></p>
<p>Once you are flying by hand near the ground, the top number on the keypad is better than the cross too. It is your total speed over the ground, in any direction. For that number, the computer used two storage spots together, so it could keep much smaller amounts. In our test, sliding at 3.0 showed as 2.8 to 3.0 on the keypad.</p>
<h3>Did the crew know?</h3><p>We don't know. We searched the crew handbooks and found nothing about it. We found the mistake by reading the program and measuring it in this game. Then we did the program's math separately, and it came out low in the same way.</p>
<h3>The lines in Luminary</h3><p>This is one of the places in the program where speed gets lost:</p>
<pre tabindex="0">LATFWDV CA     ITEMP4
#  COMPUTE LATERAL AND
#  FORWARD VELOCITIES.
        EXTEND
        MP     VHY
        XCH    RUPTREG1</pre>
<p class="src">Luminary 099, July 14, 1969, page 903. Note moved under its line.</p>
<p>The lines starting with # are a note from the programmers. Lateral means sideways.</p>
<p>MP multiplies two numbers. The answer is too long for one storage spot, so it comes out in two halves. XCH saves the first half. The second half, with the small leftover part of your speed, is never used.</p>`;
/** Which page a card's "Why?" opens: [the bar at the top, the page's name, the page]. */
/** Who wrote it: a line at the end of both pages. */
const BY = `
<p class="by" style="margin:22px 0 0;padding-top:12px;border-top:1px solid #6d7478">This entire page was researched and written by Claude, an AI made by Anthropic, with the author's edits.</p>`;
const PAGES = { fall: ['The descent gauge', 'Why the gauge reads low', WHY + BY], cross: ['The drift cross', 'Why the cross shows too little drift', WHYX + BY] };
const X = 'LeftXPointerSwitch';
export class Blind extends School {
  go(i, how) { super.go(i, how); if (!this.steps[this.i].why) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'why'; b.textContent = 'Why?'; b.onclick = () => this.nerdy(b); this.p.append(' ', b); }
  /** A page to read, over everything. Time is already stopped: only a card that explains has one. */
  nerdy(from) {
    if (this.sheet) return; const [bar, name, page] = PAGES[this.s.why], el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, S = this.sheet = el('div'), top = el('div', 'top'), x = el('button', 'main', 'Close'), w = el('div', 'scroll'), a = el('div', 'nerdy'); S.id = 'sheet'; S.setAttribute('role', 'dialog'); S.setAttribute('aria-label', name); a.innerHTML = page; w.tabIndex = 0;
    x.type = 'button'; x.onclick = () => { S.remove(); this.sheet = null; from.focus({ preventScroll: true }); }; S.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') x.click(); }; top.append(el('span', '', bar), x); w.append(a); S.append(top, w); document.body.append(S); x.focus();
  }
  end() { this.sheet?.remove(); this.sheet = null; super.end(); }
  fwd() { const s = this.s; if (!this.rev && s.want && !s.want()) { s.act(); return; } super.fwd(); }
  /** Skipping the switch card flips the switch. */
  skip() { const s = this.s; if (this.on && !this.hurry && !this.rev && s.want && !s.want()) s.act(); super.skip(); }
  update(dt) { super.update(dt); const s = this.s; if (this.on && this.paused && !this.rev && s.want?.()) { this.did = (this.did || 0) + dt; if (this.did > .7) { this.did = 0; super.fwd(); } } else this.did = 0; }
  leanTo() { return null; }
  plan() {
    const h = this.h, T = h.ui.touch, dat = () => h.data() || {}, up = T ? 'Up' : 'R', down = T ? 'Down' : 'F', fwd = T ? 'push the stick up' : 'hold the up arrow key', fall = () => -(dat().vv || 0) / FT, f = () => (dat().f || 0) / FT, r = () => (dat().r || 0) / FT, drift = () => Math.hypot(f(), r()), look = (b, dist, fov = 50) => ({ aim: () => b[0].clone().lerp(b[2], .5), n: OUT, dist, fov, ring: () => b }), n0 = x => Math.round(Math.abs(x)), low = () => h.ins.ctl[X].pos === 0;
    const L = T ? 'Push the stick left' : 'Hold the left arrow key', R = T ? 'Push the stick right' : 'Hold the right arrow key', F = T ? 'Push the stick up' : 'Hold the up arrow key', B = T ? 'Pull the stick down' : 'Hold the down arrow key';
    /** Kills the drift a card at a time: lean against it, wait, then level. */
    const steer = () => {
      const [a, b] = this.leans(), x = r(), y = f(); if (Math.abs(x) < 2.5 && Math.abs(y) < 2.5) return 'The cross is centered. ' + this.level(2);
      const side = Math.abs(x) > Math.abs(y), v = side ? x : y, lean = side ? -a * Math.sign(v) : b * Math.sign(v), bar = side ? `upright bar is ${x > 0 ? 'right' : 'left'}` : `level bar is ${y > 0 ? 'high' : 'low'}`, other = side ? b : a;
      if (Math.abs(other) > 4) return this.level(2); if (lean > 2.5) return `The ${bar} of center, but moving in. Hold this lean.`; return `The ${bar} of center: ${n0(v)} feet per second. ${side ? x > 0 ? L : R : y > 0 ? B : F} for a small lean.`;
    };
    return [
      { ...look(ALL, .5, 60), h: 'The windows are covered', t: () => 'Today you land by the dials alone. Time stops while I explain. There are four dials to watch and one light, and Aldrin reads the numbers out loud.' },
      { ...look(BALL, .3), h: 'The ball: are you upright?', t: () => 'Read it like the horizon. Light is up, dark is down. When the edge between them sits on the orange line in the middle, Eagle is upright.' },
      { ...look(BALL, .3), h: 'Now you are leaning back', t: () => `The edge has dropped below the line, because Eagle leans back ${n0(this.leans()[1])} degrees. Lean forward and it rises. Lean right and its right side goes up.` },
      { ...look(CROSS, .22), h: 'The cross: are you drifting?', why: 'cross', t: () => 'The level bar moves up as you go forward. The upright bar moves right as you go right. Keep both near the center. The cross shows about 1 to 2 feet per second less than your real drift, as it did in the real lunar module.' },
      { ...look(HIGH, .22, 40), h: 'The left tape: how high?', t: () => `Feet above the ground, beside the black pointers: about ${(Math.round(h.ins.show.alt / 10) * 10).toLocaleString('en-US')} now.` },
      { ...look(FALL, .22, 40), h: 'The right tape: how fast down?', why: 'fall', t: () => `Feet per second: about ${n0(h.ins.show.hd)} now. Be near 15 at 500 feet, 5 at 100 feet, and 3 at the ground. This gauge reads about 1 to 2 low, as it did in the real lunar module.` },
      { ...look(LIGHT, .22, 46), h: 'The blue light: you are there', t: () => 'It lights when a probe under the legs touches the ground. The engine is stopped for you. Ready? You will be flying in Manual: Eagle stays leaning until you lean it back.', go: 'Fly' },
      { fly: true, wait: true, bar: true, fix: () => ({ fall: 5 }), h: `${T ? 'Hold' : 'Press'} ${up}`, t: () => 'Watch the right tape. Slow your fall to 6.', from: fall, ok: s => fall() < 6 ? 1 : Math.min(.95, (s.from - fall()) / Math.max(.1, s.from - 6)) },
      { fly: true, wait: true, bar: true, live: true, fix: () => ({ fall: 5, lean: this.brake() }), h: 'Hands off. Watch the cross', t: () => `Leaning back slows you. The level bar is sinking to the middle: ${n0(f())} feet per second to go.`, from: drift, ok: s => drift() < 19 ? 1 : Math.min(.95, (s.from - drift()) / Math.max(.1, s.from - 19)) },
      { ...look(box(-.262, -.226, .652, .69, -1.70), .26, 46), ring: () => { const p = V(...h.ins.ctl[X].p), d = .017; return box(p.x - d, p.x + d, p.y - d, p.y + d, p.z); }, aim: () => V(...h.ins.ctl[X].p), h: 'Zoom in the cross', want: low, act: () => h.flip(X, -1), t: () => `Full scale is 200 feet per second, too coarse for landing. ${T ? 'Tap' : 'Click'} X-POINTER SCALE to make it 20.`, go: 'Flip it for me' },
      { fly: true, wait: true, bar: true, live: true, fix: () => ({ neat: true, lean: [0, 0] }), h: `Level off: ${fwd}`, t: () => 'Bring the edge up to the line. ' + this.level(2), from: () => this.off(), ok: s => this.off() < 2.6 ? 1 : Math.min(.95, (s.from - this.off()) / Math.max(1, s.from - 2)) },
      { fly: true, wait: true, bar: true, live: true, fix: () => ({ neat: true, fall: 5, lean: this.brake() }), h: 'Center the cross', t: steer, ok: () => { const d = drift(), k = this.off(); return this.t < 2 ? 0 : d < 3.2 && k < 3 ? 1 : Math.min(.9, .6 * Math.min(1, 3.2 / Math.max(.1, d)) + .3 * Math.min(1, 3 / Math.max(.1, k))); } },
      { ...look(ALL, .5, 60), h: 'Now ride it down', t: () => `Cross centered, edge on the line, right tape near 3 to 5. ${down} falls faster and ${up} slower. You cannot see rocks or craters, so where you land is luck.`, go: 'Land it' },
      { fly: true, talk: true, last: true, t: () => '', ok: () => 0, wait: true },
    ];
  }
}
