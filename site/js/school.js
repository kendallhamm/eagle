// SPDX-License-Identifier: GPL-2.0-or-later
// "Learn to fly": one real landing with a coach. Time stops while something is explained and runs while the player practises.
import * as THREE from 'three';
const FT = .3048, D = Math.PI / 180, V = (...a) => new THREE.Vector3(...a), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
// The landing point scale, as painted in cabin.js: `a` degrees to the right and the mark numbered `n`.
const N = V(.72403767, .30901381, .61666841), E0 = V(-.5806, .6101, -1.4009), EL = [.1, 10.8, 21.25, 31.3, 41.1, 50.65, 60.05, 69.4];
export const mark = (a, n) => { const i = Math.min(6, Math.floor(n / 10)), e = EL[i] + (EL[i + 1] - EL[i]) * (n / 10 - i), d = V(Math.tan(a * D), -Math.sin(e * D), -Math.cos(e * D)); return E0.clone().addScaledVector(d, (-1.2530 - N.dot(E0)) / N.dot(d)); };
const box = (x0, x1, y0, y1, z) => [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)];
export class School {
  /** `h`: C (camera), ins, ui, sim(), data(), look(eye, yaw, pitch, fov), at() (the present view), window(), fly(), end(). */
  constructor(h) {
    this.h = h; this.i = -1; this.on = true; this.paused = true; this.done = false; this.t = 0; this.good = 0;
    const c = this.card = el('div'); c.id = 'coach'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', 'Flying lesson'); this.top = el('div', 'top'); this.count = el('span'); const quit = el('button', 'quit', 'Menu'); quit.onclick = () => h.ui.h.menu(); const sk = this.skipB = el('button', 'quit skip', 'Skip this step'); sk.onclick = () => this.skip(); this.top.append(this.count, sk, quit);
    this.h2 = el('h2'); this.p = el('p'); this.bar = el('div', 'fill'); this.bar.append(el('i')); this.row = el('div', 'go'); this.back = el('button', 'quit back', 'Back'); this.next = el('button', 'main', 'Next'); this.back.onclick = () => this.prev(); this.next.onclick = () => this.fwd(); this.row.append(this.next); this.top.insertBefore(this.back, sk); this.said = [];
    const say = this.say = el('div'); say.setAttribute('aria-live', 'polite'); say.append(this.h2, this.p); c.append(this.top, say, this.bar, this.row); this.ring = el('div', 'spotlight'); this.name = el('div', '', window.lessonName || ''); this.name.id = 'lesson'; document.body.append(this.ring, c, this.name); document.body.classList.add('school');
    this.steps = this.plan(); this.go(0);
  }
  /** Back shows an earlier card again. Nothing is done over: the flight waits, and Next leads back to the step the player was on, as it was. */
  prev() { if (!this.on || this.hurry || this.i < 1) return; if (!this.rev) { const s = this.s, o = this.h.at(); this.keep = { i: this.i, from: s.from0, t: this.t, good: this.good, ki: this.ki, fly: !!s.fly, eye: { ...o, eye: o.eye.clone() } }; } this.go(this.i - 1, 'rev'); }
  fwd() { if (!this.rev) return this.go(this.i + 1); const K = this.keep; if (this.i + 1 < K.i) return this.go(this.i + 1, 'rev'); this.go(K.i, 'back'); this.t = K.t; this.good = K.good; if (K.fly) { this.s.from0 = K.from; this.see = { from: K.from }; this.b = null; this.k = 1; this.h.look(K.eye); } this.again?.(K); }
  /** Moves on without doing the step. A step that something later depends on (`s.skip`) is done for the player first. */
  skip() { const s = this.s; if (!this.on || s.last || this.hurry) return; if (this.rev) return this.fwd(); this.h.ui.letGo(); if (s.skip?.()) return this.rushed(); if (s.fix) { this.fixT = this.fixN = this.good = 0; this.fixV = null; return this.rushed(); } this.go(this.i + 1); }
  rushed() { this.hurry = true; this.p.textContent = 'Skipping…'; this.skipB.style.display = this.back.style.display = 'none'; }
  /**
   * Flies a skipped step for the player, as fast as the phone can, with the same stick and switches, until the step's own test says it is done.
   * `s.fix()` says what to fly: `lean` [right, back] in degrees, `fall` in ft/s, `hold` keys, `dock` lets Collins line up, `neat` leaves Eagle level or lined up, not just inside the step's limits.
   */
  fly1() {
    const h = this.h, s = this.s, U = h.ui, K = U.h.held, e = performance.now(), lim = (x, m) => Math.max(-m, Math.min(m, x)), Q = x => Math.abs(x) < .7 ? 0 : lim(x * .07, .6), clear = () => { for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'r', 'f']) K[k] = false; U.push = null; };
    const R = h.dock?.R, end = i => { clear(); if (R && s.dock1) { s.dock1 = false; if (R.docking === 'close') { R.manual = true; R.onMode('auto'); } } h.sim().stick = [0, 0, 0]; this.go(i); };
    do {
      const q = s.fix(), sim = h.sim(), v = -sim.status().vv / FT; if (q.lean) q.fall = Math.min(q.fall ?? 4, sim.alt() < 45 ? 2 : 4); clear(); for (const k of q.hold || []) K[k] = true; if (q.dock && R.manual) { s.dock1 = true; R.manual = false; }
      if (q.lean) { const [a, b] = this.leans(); U.push = [Q(q.lean[0] - a), Q(q.lean[1] - b)]; }
      if (q.fall !== undefined) { if (sim.sw.autoThrottle) { if (this.fixN % 5 === 0 && Math.abs(v - q.fall) > .7) sim.clickROD(v > q.fall); } else { const a = this.fixV === null ? 0 : (v - this.fixV) / .1, w = lim((q.fall - v) * .4, 2); if (a > w + .1) K.r = true; else if (a < w - .1) K.f = true; } } this.fixV = v; this.fixN++;
      U.h.pass(.1); s.tick?.(.1); this.t += .1; this.fixT += .1; if (this.over()) return end(this.steps.length - 1); const neat = !q.neat || (R ? R.gap().miss < .25 : this.off() < 1.2); this.good = neat && s.ok({ from: s.from0 }) >= 1 ? this.good + .1 : 0; if (this.good > .5 || this.fixT > 150) return end(this.i + 1);
    } while (performance.now() - e < 25);
  }
  /** The lean that takes the drift off: against it, 18 degrees at most, less as it fades. `side`: only the slide to the side. */
  brake(side) { const d = this.h.data() || {}, c = x => Math.max(-18, Math.min(18, x * 3)); return [c(-(d.r || 0)), side ? 0 : c(d.f || 0)]; }
  /** Eagle's lean in degrees: [right, back]. */
  leans() { const s = this.h.sim(), u = s.local().u, a = i => Math.asin(Math.max(-1, Math.min(1, s.C[i].reduce((t, x, j) => t + x * u[j], 0)))) / D; return [-a(1), a(2)]; }
  /** Where this step wants the tilt: [right, forward] in degrees, or null. */
  leanTo(r) { return !this.on || this.paused ? null : this.s.lean?.(r) || null; }
  /** The larger of the two leans. level() and the steps that ask for level both go by this. */
  off() { return Math.max(...this.leans().map(Math.abs)); }
  /** Which way to push to come level, from the lean Eagle has now. Front to back counts as much as side to side. */
  level(ok = 2) {
    const [r, b] = this.leans(), T = this.h.ui.touch, go = T ? w => `Push the stick ${w}` : w => `Hold the ${w} arrow key`, n = x => Math.round(Math.abs(x));
    if (Math.max(Math.abs(r), Math.abs(b)) < ok) return 'Level. Let go and hold it there.';
    return Math.abs(b) >= Math.abs(r) ? `Eagle leans ${b > 0 ? 'back' : 'forward'} ${n(b)} degrees. ${go(b > 0 ? 'up' : 'down')}, then let go.` : `Eagle leans ${r > 0 ? 'right' : 'left'} ${n(r)} degrees. ${go(r > 0 ? 'left' : 'right')}, then let go.`;
  }
  /** Manual flying, as Armstrong did it: the stick tilts Eagle and it stays tilted; each click changes the fall by 1 ft/s. */
  manualPlan() {
    const h = this.h, T = h.ui.touch, dom = q => () => document.querySelector(q)?.getBoundingClientRect(), dat = () => h.data() || {}, up = T ? 'Up' : 'R', fwd = T ? 'push the stick up' : 'hold the up arrow key';
    const part = i => { const s = h.sim(), u = s.local().u; return Math.asin(Math.max(-1, Math.min(1, s.C[i].reduce((t, x, j) => t + x * u[j], 0)))) / D; }, side = () => -part(1), tilt = () => { const s = h.sim(), u = s.local().u; return Math.acos(Math.min(1, s.C[0].reduce((t, x, i) => t + x * u[i], 0))) / D; }, drift = () => Math.hypot(dat().f || 0, dat().r || 0); this.lean = () => part(2); this.side = side; this.tilt = tilt;
    return [
      { h: 'Now without help', t: () => 'In Assisted, Eagle levels itself when you let go. In Manual it stays tilted, and keeps speeding up that way until you tilt it back. Armstrong flew the last minutes like this.' },
      { guide: true, pads: true, ring: T ? dom('#pads .lift') : null, h: 'Two hands, two jobs', t: () => `One hand tilts Eagle. The other sets how fast you fall: each press of ${up} is one foot per second slower. ${T ? 'Hold it down to keep pressing. ' : ''}Slow the fall first.`, go: 'Fly' },
      { fly: true, wait: true, bar: true, fix: () => ({ fall: 5 }), h: `${T ? 'Hold' : 'Press'} ${up}`, t: () => 'Get the descent under 6 feet per second. The engine does the rest.', from: () => -(dat().vv || 0), ok: s => (s.from + (dat().vv || 0)) / Math.max(.1, s.from - 1.8) },
      { fly: true, wait: true, bar: true, fix: () => ({ fall: 5, lean: this.brake() }), h: 'Hands off, and watch the drift', t: () => `Eagle is leaning back ${Math.round(tilt())} degrees, left over from the computer's braking. It stays that way, so the engine keeps slowing you. Wait until the drift is under 20.`, from: () => drift(), ok: s => (s.from - drift()) / Math.max(.1, s.from - 6) },
      { fly: true, wait: true, bar: true, lean: () => [0, 0], fix: () => ({ neat: true, lean: [0, 0] }), h: `Level off: ${fwd}`, live: true, t: () => 'If you stay tilted you will slide backward. ' + this.level(), from: () => tilt(), ok: s => this.off() < 2.6 ? 1 : Math.min(.95, (s.from - tilt()) / Math.max(1, s.from - 2)) },
      { fly: true, wait: true, bar: true, h: `Now tilt right: ${T ? 'nudge the stick right' : 'tap the right arrow key'}`, lean: () => [5, null], fix: () => ({ lean: [5.8, 0] }), t: () => 'Lean about 5 degrees, then let go. The tilt gauge above shows how far, and gold marks the 5. Eagle starts to slide right, slowly at first.', ok: () => side() / 5 },
      { fly: true, wait: true, bar: true, lean: r => { return Math.abs(r) < .7 || Math.abs(this.leans()[1]) > 3 ? [0, 0] : [r > 0 ? -5 : 5, 0]; }, h: 'Stop the slide', fix: () => ({ neat: true, lean: this.brake(true) }), live: true, t: () => { const r = dat().r || 0, [a, b] = this.leans(), way = r > 0 ? 'left' : 'right', to = r > 0 ? -a : a; if (Math.abs(b) > 3 || Math.abs(r) < .7) return (Math.abs(r) < .7 ? 'The slide is gone. ' : 'First, front to back. ') + this.level(3); return `You slide ${r > 0 ? 'right' : 'left'} at ${(Math.abs(r) / .3048).toFixed(0)} feet per second. ` + (to > 2.5 ? `Leaning ${way}. Hold it there until the slide is gone.` : `Lean ${way} about 5 degrees to stop it.`); }, ok: s => { const r = Math.abs(dat().r || 0), k = tilt(); return this.t < 2 ? 0 : r < .7 && k < 4 ? 1 : Math.min(.9, .5 * Math.min(1, .7 / Math.max(.1, r)) + .4 * Math.min(1, 4 / Math.max(.1, k))); } },
      { guide: true, pads: true, h: 'That is the whole trick', t: () => 'Tilt, wait, tilt back. Use small tilts of a few degrees to clean up the drift, and think ahead: Eagle answers late. Come down at 3 to 5 feet per second.', go: 'Land it' },
      { fly: true, talk: true, last: true, t: () => '', ok: () => 0, wait: true },
    ];
  }
  /** Docking: turn the top hatch to Columbia, line up, close in. */
  dockPlan() {
    const h = this.h, { R } = h.dock, T = h.ui.touch, dom = q => () => document.querySelector(q)?.getBoundingClientRect(), pads = T ? dom('.stick') : null, up = T ? 'Up' : 'R', down = T ? 'Down' : 'F';
    return [
      { on: () => h.seat('cdr'), h: 'Beside Columbia', t: () => `That is Mike Collins's ship, ${Math.round(R.look().d / FT / 10) * 10} feet away. In 1969 he did the last part of the docking while Eagle held still. Today you do it.` },
      { on: () => h.seat('over'), h: 'The door is on the roof', t: () => 'Eagle docks with its top. This small window is right above your head, so you are looking straight up. Columbia is not there yet, because Eagle has to turn first.' },
      { on: () => { h.seat('over'); h.dock.turn(); }, guide: true, pads: true, ring: dom('#guide svg'), h: 'Follow the dot', t: () => `The dot shows which way Columbia is. ${T ? 'Push the stick' : 'Press the arrow keys'} toward the dot and Eagle's top swings that way. Let go and it stops turning.`, go: 'Turn' },
      { fly: true, wait: true, bar: true, talk: true, skip: () => { if (R.docking !== 'turn') return false; h.dock.auto(); return true; }, h: 'Turn toward the dot', t: () => 'Bring the dot into the ring, then let go.', from: () => R.tilt(), ok: s => R.docking === 'turn' ? Math.min(.99, (s.from - R.tilt()) / Math.max(1, s.from - 10)) : 1 },
      { on: () => h.dock.close(), guide: true, ring: dom('#guide svg'), h: 'There she is', t: () => `Now the stick slides Eagle sideways instead of turning it. Keep the dot inside the ring. ${up} closes in and ${down} backs away. Touch at about half a foot per second. More than 1.5 is too fast, and you bounce off.`, go: 'Line up' },
      { fly: true, talk: true, fix: () => ({ neat: true, dock: true }), on: () => h.dock.close(), h: 'Center the dot', t: () => `${T ? 'Push the stick' : 'Use the arrow keys'} toward the dot. Small pushes are enough.`, ok: () => { const k = R.gap(); return k.miss < Math.min(.5, .16 + .025 * k.g) ? 1 : Math.min(.9, .3 / k.miss); } },
      { fly: true, wait: true, bar: true, talk: true, skip: () => { h.dock.auto(); return false; }, h: `Hold ${up} to close in`, t: () => 'Go slowly, and stop to center the dot again if it drifts out.', from: () => R.gap().g, ok: s => { h.dock.close(); return R.docking === 'close' ? Math.min(.99, (s.from - R.gap().g) / Math.max(.5, s.from - .476)) : 1; } },
      { fly: true, last: true, t: () => '', ok: () => 0, wait: true },
    ];
  }
  plan() {
    if (this.h.dock) return this.dockPlan(); if (this.h.manual) return this.manualPlan();
    const h = this.h, T = h.ui.touch, sim = () => h.sim(), dat = () => h.data() || {}, reg = () => sim().agc.d.r[0], num = () => { const a = parseInt(reg().slice(-2)); return a > 0 && a < 65 ? a : 40; };
    const pane = { aim: () => mark(1, 32), win: true, eye: E0.clone() /* where the marks read true */ }, f = h.ins.f, face = (F, x0, y0, x1, y1) => { const q = F.m.geometry.attributes.position, P = i => V().fromBufferAttribute(q, i), at = (x, y) => P(0).lerp(P(1), x).lerp(P(3).lerp(P(2), x), y); return [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)]; }, R1 = () => face(f.dsky, .62, 496 / f.dsky.h, .93, 640 / f.dsky.h);
    const dsky = (() => { const q = face(f.dsky, 0, 0, 1, 1), n = V().subVectors(q[1], q[0]).cross(V().subVectors(q[3], q[0])).normalize().negate(); return { aim: () => face(f.dsky, .5, .55, .5, .55)[0], n, dist: .24, fov: 46 }; })(), out = V(0, .1384, .9904), dial = (b, dist, fov = 50) => ({ aim: () => b[0].clone().lerp(b[2], .5), n: out, dist, fov, ring: () => b });
    const push = T ? { r: 'Push the stick right', l: 'push the stick left', b: 'pull the stick down', u: 'Hold Up' } : { r: 'Hold the right arrow key', l: 'hold the left arrow key', b: 'hold the down arrow key', u: 'Hold R' }, dom = q => () => document.querySelector(q)?.getBoundingClientRect(), pads = T ? dom('.stick') : null;
    return [
      { ...pane, h: 'Welcome aboard', t: () => `You are standing in Eagle, ${(Math.round(sim().alt() / FT / 100) * 100).toLocaleString('en-US')} feet above the Moon. Time stops whenever I explain something, so take as long as you like. First the window, then the dials, then you land.` },
      { ...pane, fov: 70, ring: () => [mark(-1.5, 0), mark(5, 0), mark(5, 60), mark(-1.5, 60)], h: 'The marks on the glass', t: () => 'This yellow scale is for aiming. Straight ahead is 0, and the numbers are degrees downward. The same marks are painted on both panes. When the two sets line up, your eye is in the right place.' },
      { ...dsky, ring: R1, h: 'The computer\'s number', t: () => `The last two digits are an angle: ${num()} right now. The computer is telling you how far down the scale to look.` },
      { ...pane, aim: () => mark(1, num()), fov: 44, ring: () => [mark(-3, num() - 2), mark(5, num() - 2), mark(5, num() + 2), mark(-3, num() + 2)], h: `Look at that mark`, t: () => `Find ${num()} on the scale. The ground behind it is about where the computer plans to land, to within a few degrees. Armstrong looked there, saw boulders, and took over.` },
      { ...dial(box(-.184, -.154, .487, .587, -1.70), .22, 40), h: 'Height', t: () => `This tape shows feet above the ground. Read it beside the black pointers: about ${(Math.round(h.ins.show.alt / 10) * 10).toLocaleString('en-US')} now. It runs slightly behind, just as the real one did.` },
      { ...dial(box(-.154, -.124, .487, .587, -1.70), .22, 40), h: 'How fast you are coming down', t: () => `Feet per second, read beside the black pointers: about ${Math.abs(Math.round(h.ins.show.hd))} now. Be near 15 at 500 feet, 5 at 100 feet, and 3 or less at the ground.` },
      { ...dial(box(-.41, -.336, .655, .733, -1.70), .32), h: 'The drift cross', t: () => `This shows how fast you are sliding over the ground. The level bar moves up as you go forward. The upright bar moves right as you go right. Both centered means no drift, which is how you want to touch down.` },
      { ...dial(box(-.384, -.212, .449, .618, -1.70), .40), h: 'The attitude ball', t: () => 'The ball shows which way Eagle is tilted. It matters because tilting is how you move: lean forward, and the engine pushes you forward. The small pointers at its edges show how fast you are turning.' },
      { ...dial(box(-.188, -.134, .793, .842, -1.735), .25, 44), n: V(-.30, -.33, .90).normalize(), h: 'Fuel', t: () => `Percent left in the landing tanks, fuel and oxidizer: about ${Math.round(sim().dsc / 82.482 * .95)}. That is roughly ${Math.round((dat().fuel || 0) / 30) / 2} minutes of flying. Hovering burns it with nothing to show for it.` },
      { ...dial(box(-.258, -.230, .702, .730, -1.715), .22, 46), h: 'The blue light', t: () => 'LUNAR CONTACT. Long probes hang below the legs. When one touches the ground, this lights up and it is time to cut the engine. Today the game does that for you.' },
      { ...pane, guide: true, ring: dom('#guide'), h: 'The easy version', t: () => 'You don\'t have to read the dials while you fly. The same numbers are up here: height, descent, drift and fuel. Green is good. The dot shows which way you are drifting.' },
      { ...pane, ring: pads, pads: true, h: 'Your controls', t: () => T ? 'The stick moves you over the ground. Up slows your descent and Down speeds it up. Let go and Eagle levels itself. Ready? Time starts when you tap Fly.' : 'The arrow keys move you over the ground. R slows your descent and F speeds it up. Let go and Eagle levels itself. Ready? Time starts when you press Fly.', go: 'Fly' },
      { fly: true, fix: () => ({ hold: ['ArrowRight'] }), h: `${push.r}`, t: () => 'Eagle leans over, then starts to slide. It takes a few seconds: it weighs tons.', ok: () => (dat().r || 0) / 4, hint: 'Keep holding.' },
      { fly: true, fix: () => ({ hold: (dat().r || 0) > .5 ? ['ArrowLeft'] : [] }), h: `Now stop: ${push.l}`, t: () => 'Letting go levels Eagle, but it keeps sliding, because there is no air to slow it. Push the other way until the slide is gone.', from: () => dat().r || 0, ok: s => (s.from - (dat().r || 0)) / Math.max(.1, s.from - .8), hint: 'Keep holding until the bar fills.' },
      { fly: true, fix: () => ({ hold: ['ArrowDown'] }), h: `Slow down: ${push.b}`, t: () => 'Eagle leans back, so the engine brakes you. Keep going until the drift number is under 30.', from: () => dat().f || 0, ok: s => (s.from - (dat().f || 0)) / Math.max(.1, s.from - 8.9), hint: 'Keep holding.' },
      { fly: true, fix: () => ({ hold: ['r'] }), h: `${push.u}`, t: () => 'The engine pushes harder and your descent slows. Get it under 3 feet per second.', from: () => -(dat().vv || 0), ok: s => (s.from + (dat().vv || 0)) / Math.max(.1, s.from - .9), hint: 'Keep holding.' },
      { pads: true, guide: true, h: 'The circle on the ground', t: () => `Look for the colored circle below you. That is where you will come down if you let go. Green is safe ground. Red means rocks or a slope, so steer it somewhere smooth. Eagle handles the rest.`, go: 'Fly' },
      { fly: true, talk: true, fix: () => ({}), h: 'Put the circle on smooth ground', t: () => `Then let go and come down. ${T ? 'Hold Up' : 'Hold R'} if you need time to choose.`, from: () => sim().alt(), ok: s => (s.from - sim().alt()) / Math.max(1, s.from - 36), wait: true },
      { pads: true, guide: true, h: 'The last hundred feet', t: () => 'Your engine is about to blow dust across the ground and hide it. Watch the numbers and the dot instead. Keep the drift near zero, come down gently, and wait for the blue light.', go: 'Land it' },
      { fly: true, talk: true, last: true, t: () => '', ok: () => 0, wait: true },
    ];
  }
  go(i, how) {
    this.hurry = this.re = false; this.skipB.style.display = ''; this.rev = how === 'rev';
    const o = this.steps[this.i = Math.max(0, Math.min(this.steps.length - 1, i))], s = this.s = this.rev ? { aim: o.aim, win: o.win, eye: o.eye, n: o.n, dist: o.dist, fov: o.fov, fy: o.fy, fit: o.fit, ring: o.keys ? null : o.ring, clip: o.clip, guide: o.guide, pads: o.pads, h: o.h, t: () => this.said[this.i] ?? '' } : o, h = this.h, was = this.paused, b = document.body.classList; this.paused = !s.fly; this.roam = !was && !!s.fly && i > 0; if (this.paused) h.ui.h.inside?.(); this.t = 0; this.good = 0; s.from0 = s.from?.() ?? 0; this.see = { from: s.from0 }; if (!how) s.on?.(); if (!this.rev) this.said[this.i] = s.t();
    if (s.fly && !this.flew) { this.flew = true; h.fly(); } if (was !== this.paused) h.ui.letGo(); b.toggle('explain', this.paused); b.toggle('practise', !this.paused); b.toggle('coach-guide', !this.paused || !!s.guide); b.toggle('coach-pads', !this.paused || !!s.pads); b.toggle('coach-free', !!s.last && !h.dock); b.toggle('coach-talk', !!s.talk || !!s.guide); b.toggle('coach-top', !!s.pads && !!s.guide);
    this.h2.textContent = s.h || ''; this.p.textContent = s.t(); this.count.textContent = `Step ${this.i + 1} of ${this.steps.length - 1}`; this.row.style.display = this.paused ? '' : 'none'; this.back.style.display = i > 0 ? '' : 'none'; this.next.textContent = s.go || 'Next'; this.bar.style.display = s.fly && (!s.wait || s.bar) ? '' : 'none'; this.bar.firstChild.style.transform = 'scaleX(0)'; this.card.style.display = s.last ? 'none' : '';
    if (this.paused) this.next.focus({ preventScroll: true }); this.aim();
  }
  /** Turns the camera so that what is being explained sits clear of the card. */
  aim() {
    const s = this.s, h = this.h; this.top0 = this.card.getBoundingClientRect().top; this.k = 0; this.a = h.at(); if (this.roam && !s.aim && !s.win) { this.b = null; this.k = 1; return; } /* already flying: leave the view where the player put it */ if (!s.aim) { h.window(); this.b = h.at(); if (this.a.fov) h.look(this.a); return; }
    const W = innerWidth, H = innerHeight, tall = H > W, small = !tall && H < 500; if (s.win) h.window(); let fov = s.win ? tall ? s.fov || h.at().fov : (s.fov || 80) * .8 : s.fov * (tall ? 1.15 : 1), c = s.aim(), E = s.win ? s.eye.clone() : c.clone().addScaledVector(s.n, s.dist), d = c.clone().sub(E), r0 = this.card.getBoundingClientRect(), side = !tall && r0.left > W * .4; let fx = side ? r0.left / 2 / W : small ? .28 : .5, t = Math.tan(fov * D / 2), fy = small || side ? .5 : s.win ? tall ? .46 : .36 : tall && s.fy || .34;
    // keep what is framed clear of the card, whose size depends on the text and the screen: zoom out and shift until it lands beside or above it
    const q = s.fit?.() || s.ring?.(); if (Array.isArray(q)) { const cam = this.cam ||= new THREE.PerspectiveCamera(), wide = side ? r0.left - 16 : W, top = side ? H : r0.top - 24; cam.rotation.order = 'YXZ'; cam.position.copy(E); cam.near = .01; cam.aspect = W / H;
      for (let n = 0; n < 30; n++) { cam.fov = 2 * Math.atan(t) / D; cam.rotation.set(Math.atan2(d.y, Math.hypot(d.x, d.z)) - Math.atan((1 - 2 * fy) * t), Math.atan2(-d.x, -d.z) - Math.atan((1 - 2 * fx) * t * W / H), 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); const m = q.map(p => p.clone().project(cam)), X = m.map(p => (p.x + 1) / 2 * W), Y = m.map(p => (1 - p.y) / 2 * H), a = Math.min(...Y), b = Math.max(...Y), l = Math.min(...X), r = Math.max(...X);
        const up = innerWidth >= 900 && H >= 500 ? 46 : 10; if (a >= up && b <= top - (side ? 10 : 0) && l >= 10 && r <= wide - 10 || t > 1.4) break; if (b - a > top - up - 14 || r - l > wide - 24) t *= 1.06; else t *= 1.01; if (a < up || b > top - 10) fy += ((top + up) / 2 - (a + b) / 2) / H; if (l < 10 || r > wide - 10) fx += (wide / 2 - (l + r) / 2) / W; }
      fov = 2 * Math.atan(t) / D; }
    this.b = { eye: E, yaw: Math.atan2(-d.x, -d.z) - Math.atan((1 - 2 * fx) * t * W / H) , pit: Math.atan2(d.y, Math.hypot(d.x, d.z)) - Math.atan((1 - 2 * fy) * t), fov }; h.look(this.a);
  }
  /** Every frame. `dt`: seconds. */
  update(dt) {
    if (!this.on) return; const s = this.s, h = this.h; this.t += dt; if (this.paused && s.aim && !s.win && Math.abs(this.card.getBoundingClientRect().top - this.top0) > 3) { this.aim(); this.re = true; } if (s.fly && !s.last && this.over()) return this.go(this.steps.length - 1); if (this.k < 1 && this.b) { this.k = Math.min(1, this.k + Math.min(dt, .05) / .8); const e = this.k * this.k * (3 - 2 * this.k), m = (a, b) => a + (b - a) * e, { a, b } = this; h.look({ eye: a.eye.clone().lerp(b.eye, e), yaw: m(a.yaw, b.yaw), pit: m(a.pit, b.pit), fov: m(a.fov, b.fov) }); }
    if (this.hurry && s.fix) { this.fly1(); if (this.hurry) this.place(); return; }
    if (s.fly) { const v = Math.max(0, Math.min(1, s.ok({ from: s.from0 }))); this.bar.firstChild.style.transform = `scaleX(${v})`; this.good = v >= 1 ? this.good + dt : 0; if (this.good > .5 || !s.wait && this.t > 30 || !s.wait && !h.dock && h.sim().alt() < 60 && this.i < this.steps.length - 4) return this.go(this.i + 1); if (s.live && (this.lv = (this.lv || 0) + dt) > .35) { this.lv = 0; const x = s.t(); if (x !== this.p.textContent) this.p.textContent = x; } if (s.hint && this.t > 9 && this.p.textContent !== s.hint && v < .6) this.p.textContent = s.hint; }
    this.place(); const q = this.card.getBoundingClientRect(), low = this.paused || s.last ? 0 : Math.round(q.bottom); if (low !== this.low) { this.low = low; document.body.style.setProperty('--c', low + 'px'); }
  }
  over() { if (this.h.dock) return false; const s = this.h.sim(); return s.landed || s.contact; }
  /** Keeps the gold frame on the thing being explained. */
  place() {
    const s = this.s, R = this.ring; let q = null; if (s.ring && this.paused && (this.k >= 1 || this.re)) { q = s.ring(); if (Array.isArray(q)) { const C = this.h.C, v = V(), xs = [], ys = []; for (const p of q) { v.copy(p).applyMatrix4(C.matrixWorldInverse).applyMatrix4(C.projectionMatrix); xs.push((v.x + 1) / 2 * innerWidth); ys.push((1 - v.y) / 2 * innerHeight); } q = { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }; } }
    R.style.display = q ? 'block' : 'none'; if (q) { const m = 6; R.style.transform = `translate(${q.left - m}px,${q.top - m}px)`; R.style.width = q.right - q.left + 2 * m + 'px'; R.style.height = q.bottom - q.top + 2 * m + 'px'; }
  }
  /** Puts the coach away. The flight goes on. */
  end() { if (!this.on) return; this.on = false; this.paused = false; this.card.remove(); this.ring.remove(); this.name.remove(); for (const c of [...document.body.classList]) if (/^(school|explain|practise|coach-)/.test(c)) document.body.classList.remove(c); document.body.style.removeProperty('--c'); }
  leave() { this.end(); if (!this.flew) this.h.fly(); this.h.ui.letGo(); this.h.window(); this.h.left?.(); }
}
