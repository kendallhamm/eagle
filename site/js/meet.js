// SPDX-License-Identifier: GPL-2.0-or-later
// "Rocket and spacecraft": the Saturn V, Eagle and Columbia, part by part, for people who have never seen them. Sizes and facts: Apollo 11 Press Kit, July 6, 1969 (see SOURCES.md).
// Eagle and Columbia are the game's own models. The rocket is built here from the press kit's sizes and painted from NASA photo KSC-69P-397, Apollo 11's own rocket.
import * as THREE from 'three';
const FT = .3048, V = (x, y, z) => new THREE.Vector3(x, y, z), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const R1 = 16.5 * FT, R3 = 10.85 * FT, SLA0 = 280.8 * FT, SLA1 = 308.8 * FT, RT = 77 * .0254, KNEE = 7 * FT, RK = R3 - (R3 - RT) / 4; // stage, adapter and knee radii, meters
const EAGLE = SLA0 + KNEE - 2.95, CSM = SLA1 + 1.27, DOCKED = 6.1 + 5.69; // where the models sit in the stack; Columbia's center above Eagle's feet when docked
const PK = 'Apollo 11 Press Kit, July 6, 1969';
/** Pictures: file, what it shows, where it is from, its button. */
const PIC = {
  rocket: ['saturn', 'NASA drawing of the Saturn V with its stages named', PK + ', page 109', '1969 drawing'], photo: ['rollout', 'Apollo 11\'s Saturn V on its way to the launch pad', 'NASA photo KSC-69P-397, May 20, 1969', 'Real photo'],
  fold: ['folded', 'The real Eagle hanging from a crane with its legs folded in', 'NASA photo S69-32396, April 1969. Eagle on its way into the adapter', 'Real photo'], nest: ['nest', 'The real Eagle seen from Columbia, still sitting in the top of the rocket', 'NASA photo, Apollo 11, July 16, 1969. Taken from Columbia', 'Real photo'],
  lm: ['lmdraw', 'NASA drawing of the lunar module with its parts named', PK + ', page 97', '1969 drawing'], desc: ['lmdesc', 'NASA cutaway drawing of the descent stage', PK + ', page 102', '1969 drawing'], csm: ['csmdraw', 'NASA drawing of the command and service modules beside the lunar module, with astronauts to scale', PK + ', page 87', 'Outside, 1969'],
  cmin: ['cminside', 'NASA cutaway drawing of the inside of the command module, opened into two halves', PK + ', page 89', 'Inside, 1969'],
  sep1: ['stage1', 'Apollo 11 drops its first stage, seen from an airplane', 'Apollo 11, July 16, 1969. The first stage, below, has just let go. The crew is in the part above. NASA photo S69-39958', 'Apollo 11, 1969'],
  sep1b: ['stage1b', 'The first stage falling toward Earth, seen from the second stage', 'Apollo 4, a 1967 test flight with no crew. Looking back from the second stage as the first stage falls away. From NASA film', 'Apollo 4, 1967'],
  ring: ['stagering', 'The engine cover, a glowing ring, falling away from the second stage', 'Apollo 6, a 1968 test flight with no crew. The engine cover falls away from the second stage. From NASA film, AP6-68-HC-191', 'Apollo 6, 1968'],
  sep2: ['stage2', 'NASA painting of the second stage dropping away as the third stage fires', 'NASA painting S66-11006, about 1966, made before the first Saturn V flew. The second stage drops away and the third stage fires', 'NASA painting'],
  sep3: ['stage3', 'The third stage drifting in space', 'Apollo 8, December 21, 1968. The third stage after the crew left it. The round part on the end is a dummy weight, carried in place of a lunar module. NASA photo AS08-16-2584', 'Apollo 8, 1968'],
  smin: ['sminside', 'NASA drawing of the service module, and how its tanks were packed around the middle', PK + ', page 89', 'Inside, 1969'] };
/** Each stop: tab, title, words, picture, what moves (meters up), which way to look (degrees), what to fit in view [bottom, top, width], and the labels [name, group, point, words, side]. */
const STOPS = [
  { tab: 0, title: 'The whole rocket', text: 'The Saturn V with Apollo 11 on top: 363 feet tall. Nearly all of it is fuel tanks. Tap a name to learn more, or drag to turn it.', pic: 'photo', az: 6, el: 3, fit: [0, 363 * FT, 20], labels: [
    ['Escape tower', 'les', [0, 351 * FT, 0], 'A small rocket, ready to pull the crew\'s cabin to safety if the launch went wrong. It was thrown away on the way up.', 'l'],
    ['Columbia', 'csm', [0, 0, -2.6], 'The three astronauts rode up here. Its two parts are the command module and the service module.', 'r'],
    ['Eagle is in here', 'sla', [0, 296 * FT, -2.6], 'The lander rode folded up inside this 28-foot cone. Press Next a few times to see it open.', 'l'],
    ['Computer ring', 'iu', [0, 279.5 * FT, -R3], 'The instrument unit. Only 3 feet tall, it held the computer that steered the rocket.', 'r'],
    ['Third stage', 's3', [0, 256 * FT, -R3], 'Its one engine ran twice: first to reach Earth orbit, then to head for the Moon. NASA wrote S-IVB, and people say "S-4-B".', 'l'],
    ['Second stage', 's2', [0, 190 * FT, -R1], 'Five engines carried everything almost to orbit. NASA wrote S-II, and people say "S-2".', 'r'],
    ['First stage', 's1', [0, 95 * FT, -R1], 'It lifted 6.4 million pounds off the ground, then fell into the Atlantic. NASA wrote S-IC, and people say "S-1-C".', 'l'],
    ['Main engines', 's1', [0, 8 * FT, -5.6], 'Five giant engines called F-1. Together they pushed with more than 7.6 million pounds.', 'r']] },
  { tab: 0, title: 'First stage', text: 'The big one: 138 feet tall and 33 feet across. It burned for less than three minutes, got the rocket 42 miles up, and dropped into the ocean.', pic: 'sep1 sep1b rocket', az: 14, el: -8, off: { ring: 7, s2: 16, s3: 16, iu: 16, sla: 16, eagle: 16, csm: 16, les: 16 }, fit: [-1, 49, 20], labels: [
    ['Oxygen tank', 's1', [0, 95 * FT, -R1], 'Inside the top half. There is no air to burn in space, so a rocket has to carry its own oxygen, chilled until it is liquid.', 'l'],
    ['Kerosene tank', 's1', [0, 52 * FT, -R1], 'Inside the bottom half: about 213,000 gallons of kerosene, the fuel.', 'r'],
    ['Fins', 's1', [5.95, 20 * FT, -5.95], 'Four fins, one beside each outer engine.', 'l'],
    ['F-1 engine', 's1', [0, 8 * FT, -5.6], 'Each one is more than 18 feet high and burned almost three tons of fuel and oxygen every second. The four outer engines tilt to steer.', 'r']] },
  { tab: 0, title: 'Second stage', text: 'It took over when the first stage fell away, and ran for about six and a half minutes. It burned hydrogen, which gives more push for its weight than kerosene.', pic: 'ring sep2 rocket', az: 14, el: -10, off: { s1: -24, ring: -11, s3: 11, iu: 11, sla: 11, eagle: 11, csm: 11, les: 11 }, fit: [33, 76, 16], labels: [
    ['Hydrogen tank', 's2', [0, 195 * FT, -R1], 'Most of the stage is one tank of liquid hydrogen, kept hundreds of degrees below zero.', 'l'],
    ['Oxygen tank', 's2', [0, 166 * FT, -R1], 'The smaller tank below. Only an insulated wall separates it from the hydrogen.', 'r'],
    ['J-2 engines', 's2', [0, 149 * FT, -2.9], 'Five of them. The one in the middle is fixed. The outer four tilt to steer.', 'l'],
    ['Engine cover', 'ring', [0, 146 * FT, -R1], 'A ring that joined the first two stages around the engines. It dropped away once the engines were running.', 'r'],
    ['Cone', 's2', [0, 228 * FT, -4.2], 'It narrows from the wide stages to the slim third stage, and stayed with the second stage.', 'l']] },
  { tab: 0, title: 'Third stage', text: 'The one that went to the Moon. It fired for about two and a half minutes to reach orbit. An orbit and a half later it lit again, and sped Apollo 11 up to 24,000 miles an hour.', pic: 'sep3 rocket', az: 14, el: -10, off: { s1: -40, ring: -40, s2: -13, iu: 2.6, sla: 16, eagle: 16, csm: 16, les: 16 }, fit: [66, 91, 11], labels: [
    ['Computer ring', 'iu', [0, 279.5 * FT, -R3], 'The instrument unit, the rocket\'s brain. It steered all three stages. If it failed, Columbia\'s computer could take over.', 'r'],
    ['Hydrogen tank', 's3', [0, 262 * FT, -R3], 'Liquid hydrogen, the fuel, fills most of the stage.', 'l'],
    ['Oxygen tank', 's3', [0, 243 * FT, -R3], 'Liquid oxygen, at the bottom, just above the engine.', 'r'],
    ['J-2 engine', 's3', [0, 230 * FT, -.9], 'The same kind as on the second stage, but only one. It could be started again in space.', 'l']] },
  { tab: 0, title: 'Where Eagle was hiding', text: 'Eagle sat inside the cone with its legs folded in, right under Columbia. Here everything is pulled apart so you can see it.', pic: 'fold', az: 20, el: 6, off: { eagle: 4, csm: 10, les: 60 }, open: 1, pad: .2, fit: [83, 111.5, 13], labels: [
    ['Columbia', 'csm', [0, 0, -2.6], 'The command and service modules. The crew stayed here for the trip to the Moon.', 'r'],
    ['Columbia\'s engine', 'csm', [0, -1.2, 3.6], 'The service module\'s main engine. It slowed Apollo 11 into orbit around the Moon and brought the crew home.', 'l'],
    ['Cone panels', 'pan', [0, 0, 0], 'The spacecraft adapter. In space its panels came off and drifted away.', 'l'],
    ['Eagle', 'eagle', [0, 5, -2], 'The lunar module, 33,000 pounds with its fuel. The real one had its legs folded just like this.', 'r'],
    ['Folded leg', 'eagle', [0, 1.7, -2.95], 'The legs stayed folded until the crew was aboard near the Moon. Then small explosive charges let them swing out.', 'l'],
    ['Computer ring', 'iu', [0, 279.5 * FT, -R3], 'The top of the rocket itself. Everything above it is the spacecraft.', 'r']] },
  { tab: 0, title: 'Pulling Eagle out', text: 'About three hours after launch, Columbia moved off, turned around, came back nose first and docked with Eagle. Then springs pushed the pair free, and they flew to the Moon like this.', pic: 'nest', az: 24, el: 8, off: { eagle: 6, les: 80 }, open: 2, flip: 1, pad: .2, fit: [82.5, 107.8, 11], labels: [
    ['Columbia', 'csm', [0, 0, -.6], 'Mike Collins flew Columbia around and docked. He stayed aboard while the other two landed.', 'r'],
    ['Docking tunnel', 'eagle', [0, 6.1, -.45], 'The noses lock together here. The crew floated through this tunnel into Eagle.', 'l'],
    ['Eagle', 'eagle', [0, 4.2, -2.1], 'Its feet still point at the empty third stage. The legs stay folded until they reach the Moon.', 'r'],
    ['Third stage', 's3', [0, 274.5 * FT, -R3], 'Its job was done. The plan was to send it past the Moon and into orbit around the Sun.', 'l']] },
  { tab: 1, title: 'Eagle, the lander', text: 'It has two halves. The bottom lands and stays on the Moon. The top is the cabin, and it flies back up. Nearly 23 feet tall, 31 feet across the legs.', pic: 'lm', only: 'eagle', legs: 1, pad: .17, az: 32, el: 9, fit: [-1.5, 7.3, 9], labels: [
    ['Radar dish', 'eagle', [0, 6.7, -2.35], 'The rendezvous radar. It finds Columbia on the way back up.', 'l'],
    ['Top half', 'eagle', [-1.2, 5.3, -1.6], 'The ascent stage: the cabin where Armstrong and Aldrin stood, with its own engine to fly home.', 'r'],
    ['Windows', 'eagle', [.55, 5.25, -1.72], 'Two three-sided windows, one for each man. There were no seats, so they stood close to the glass.', 'l'],
    ['Thrusters', 'eagle', [-1.75, 4.62, -1.75], 'Four clusters of four small jets, 16 in all. Short puffs turn Eagle and keep it steady.', 'r'],
    ['Front door', 'eagle', [0, 4.05, -1.7], 'The hatch, 32 inches square. Armstrong backed out through it on his hands and knees.', 'l'],
    ['Bottom half', 'eagle', [-1.9, 2.5, -1.3], 'The descent stage: the landing engine and its fuel. It was the launch pad for the trip up, and it is still there.', 'r'],
    ['Ladder', 'eagle', [0, 2, -3.6], 'From the porch outside the door down the front leg.', 'l'],
    ['Footpad', 'eagle', [-4.365, .1, 0], 'About 3 feet across, to keep Eagle from sinking in. The legs crush a little inside to soften the landing.', 'r'],
    ['Feeler', 'eagle', [4.25, -1.1, 0], 'A probe under every pad but the front one. When one touches the ground, a blue light tells the crew to stop the engine.', 'l'],
    ['Six-foot person', 'eagle', [-3.1, 1.2, -3.1], 'Only here to show the size. Eagle is bigger than most people expect.', 'r']] },
  { tab: 1, title: 'Eagle\'s engines', text: 'Two big engines and 16 small thrusters. Here the top half is lifted off, just as it left the Moon.', pic: 'desc', only: 'eagle', legs: 1, split: 2.1, pad: .15, az: 142, el: -13, fit: [-1.5, 9.4, 9], labels: [
    ['Ascent engine', 'top', [0, 3.3, 0], 'The way home. It has one setting, full power, and no backup. It pushes with 3,500 pounds.', 'l'],
    ['Thrusters', 'top', [1.75, 4.62, 1.75], 'Small jets that turn Eagle. Each pushes with 100 pounds. NASA called the set the RCS, for reaction control system.', 'r'],
    ['Descent engine', 'eagle', [0, .75, .5], 'The one you land with. Its power can be turned up and down, so Eagle can slow, hover and settle gently.', 'l'],
    ['Landing radar', 'eagle', [-1.45, 1.2, 1.45], 'It looks down and tells the computer how high you are and how fast you are moving.', 'r']] },
  { tab: 2, title: 'Columbia, the ship home', text: 'Mike Collins circled the Moon in Columbia while Eagle landed. The cone in front is the only part of the whole rocket that came back to Earth.', pic: 'csm cmin', only: 'csm', turn: 1, pad: .05, az: 28, el: 12, fit: [CSM - 4.6, CSM + 4.6, 11.4], labels: [
    ['Command module', 'csm', [.5, -1.15, -4.4], 'The cabin for three, 12 feet 10 inches wide. A heat shield protected it as it fell back through the air, and parachutes lowered it into the sea.', 'r', 't', 'cmin'],
    ['Service module', 'csm', [1.35, -1.4, -.3], 'Packed with tanks of fuel and oxygen, and the fuel cells that made power and water. Nobody could go inside. The crew let go of it just before they reached Earth.', 'l', 't', 'smin'],
    ['Docking probe', 'csm', [0, .1, -6.3], 'It fits into a cone in Eagle\'s roof. Twelve latches then lock the two ships together.', 'r', 'b'],
    ['Thrusters', 'csm', [.25, -2.05, -1.86], 'Four clusters of four, like Eagle\'s. They turn Columbia and nudge it along.', 'r', 't'],
    ['Main engine', 'csm', [0, 1, 3.9], 'It slowed the ships into orbit around the Moon, and later sped Columbia toward home.', 'l', 't'],
    ['Dish antenna', 'csm', [-1.9, -1.95, 1.15], 'Four small dishes that kept a radio link with Earth.', 'l', 'b']] }
];
const TABS = ['Rocket', 'Eagle', 'Columbia'], KEYS = ['s1', 'ring', 's2', 's3', 'iu', 'sla', 'eagle', 'csm', 'les'], ease = t => t * t * (3 - 2 * t);

/** A sheet wrapped around a stage. `draw(g, W, y)` paints it; y(feet) gives the row. The middle of the sheet faces the front. */
function skin(lo, hi, draw, W = 1024) {
  const H = Math.min(1024, Math.max(64, Math.round((hi - lo) * 7.5))), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#eceae4'; g.fillRect(0, 0, W, H); draw(g, W, f => (hi - f) / (hi - lo) * H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const BLACK = '#17181a', ribs = (g, W, a, b, n = 150, k = .16) => { g.fillStyle = `rgba(60,62,66,${k})`; for (let i = 0; i < n; i++) g.fillRect(i * W / n, a, W / n * .45, b - a); }, line = (g, W, y, k = .4) => { g.fillStyle = `rgba(40,42,46,${k})`; g.fillRect(0, y, W, 1.5); };
/** Black with four white strips, an eighth of the way round each. */
const strips = (g, W, a, b) => { g.fillStyle = BLACK; for (let i = 0; i < 4; i++) g.fillRect((i / 4 + 1 / 16) * W, a, W / 8, b - a); };
const down = (g, s, x, y, size, gap) => { g.fillStyle = '#b3262b'; g.font = `700 ${size}px "Helvetica Neue",Helvetica,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...s].forEach((c, i) => g.fillText(c, x, y + i * gap)); };

export class Meet {
  /** `h`: R (renderer), small (a phone: smaller shadows), models() (a promise of { lm, csm, flag, drop() }), wait() (will closing take a while?), done() (puts the cabin back if it was loaded; then the page closes). */
  constructor(h) { this.h = h; this.i = 0; this.az = this.el = 0; this.at = null; this.on = false; }
  async open() {
    this.page(); this.on = true; const n = this.n = (this.n || 0) + 1; this.say('Bringing out the models…'); let M; try { M = await this.h.models(); } catch (e) { console.warn('Could not load: ' + e.message); if (this.on && n === this.n) this.say('That did not load. Check the connection and try again.'); return; } if (!this.on || n !== this.n) return M.drop();
    if (!this.scene) this.build(M); this.drop = M.drop; this.go(0, true); const f = now => { if (!this.on) return; this.raf = requestAnimationFrame(f); this.frame(now); }; this.raf = requestAnimationFrame(f);
  }
  say(t) { this.title.textContent = 'Rocket and spacecraft'; this.text.textContent = t; this.pic.style.display = 'none'; this.back.disabled = this.next.disabled = true; }
  // ---- the page over the picture
  page() {
    const P = this.box = el('div'); P.id = 'meet'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Rocket and spacecraft'); const top = el('div', 'mtop'), tabs = el('div', 'mtabs'); this.tabs = TABS.map((t, i) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => this.scene && this.go(STOPS.findIndex(s => s.tab === i)); tabs.append(b); return b; });
    const x = this.x = el('button', 'mclose', 'Close'); x.type = 'button'; x.onclick = () => this.close(); top.append(tabs, x); const view = this.view = el('div', 'mview'), S = this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); S.setAttribute('aria-hidden', 'true'); this.tags = el('div', 'mtags'); view.append(S, this.tags);
    const c = el('div', 'mcard'), row = el('div', 'mrow'), words = el('div', 'mwords'); this.title = el('h2'); this.text = el('p'); this.text.setAttribute('aria-live', 'polite'); words.append(this.title, this.text); this.pic = el('div', 'mpics'); row.append(words, this.pic);
    const go = el('div', 'mgo'); this.back = el('button', '', 'Back'); this.count = el('span'); this.next = el('button', 'main', 'Next'); this.back.type = this.next.type = 'button'; this.back.onclick = () => this.go(this.i - 1); this.next.onclick = () => this.i === STOPS.length - 1 ? this.close() : this.go(this.i + 1); go.append(this.back, this.count, this.next); c.append(row, go); P.append(top, view, c); document.body.append(P); x.focus({ preventScroll: true });
    const T = new Map(); let gap = 0; const span = () => { const [a, b] = [...T.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    view.onpointerdown = e => { if (e.target.closest('button')) return; view.setPointerCapture(e.pointerId); T.set(e.pointerId, [e.clientX, e.clientY]); if (T.size === 2) gap = span(); }; view.onpointerup = view.onpointercancel = e => T.delete(e.pointerId);
    view.onpointermove = e => { const p = T.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; T.set(e.pointerId, [e.clientX, e.clientY]); if (T.size === 2) { const g = span(); this.zoom = Math.max(.35, Math.min(1.3, this.zoom * gap / Math.max(20, g))); gap = g; } else { this.az -= dx * .45; this.el = Math.max(-60, Math.min(75, this.el + dy * .35)); } this.dirty = true; };
    view.addEventListener('wheel', e => { e.preventDefault(); this.zoom = Math.max(.35, Math.min(1.3, this.zoom * Math.exp(e.deltaY * .001))); this.dirty = true; }, { passive: false });
    this.key = e => { if (this.big) { if (e.key === 'Escape') this.big.querySelector('button').click(); e.stopPropagation(); return; } const f = { Escape: () => this.close(), ArrowRight: () => this.next.disabled || this.i < STOPS.length - 1 && this.go(this.i + 1), ArrowLeft: () => this.back.disabled || this.go(this.i - 1) }[e.key]; if (f) { e.preventDefault(); f(); } e.stopPropagation(); }; addEventListener('keydown', this.key, true); this.fresh = () => { this.dirty = true; }; addEventListener('resize', this.fresh);
  }
  sheet(k, from) {
    const S = this.big = el('div', 'msheet'), top = el('div', 'mtop'), x = el('button', 'mclose', 'Close'), m = el('img'), w = el('div', 'mscroll'); S.setAttribute('role', 'dialog'); S.setAttribute('aria-label', k[1]); m.src = `manual/${k[0]}.webp`; m.alt = k[1]; top.append(el('span', '', k[2]), x); w.append(m); S.append(top, w); document.body.append(S); x.focus(); x.onclick = () => { S.remove(); this.big = null; from.focus({ preventScroll: true }); };
  }
  async close() {
    if (this.closing) return; this.closing = true; this.on = false; cancelAnimationFrame(this.raf); this.big?.remove(); this.big = null; this.L = null; this.tags.replaceChildren(); this.svg.replaceChildren(); this.count.textContent = ''; this.x.disabled = true; this.tabs.forEach(b => { b.disabled = true; }); this.say(this.h.wait() ? 'Putting the cabin back…' : 'Closing…'); this.free();
    const R = this.h.R; R.setClearColor(0, 1); R.setViewport(0, 0, innerWidth, innerHeight); R.clear(); try { await this.h.done(); } finally { this.gone(); this.closing = false; }
  }
  /** Takes the page away at once. */
  gone() { this.on = false; cancelAnimationFrame(this.raf); this.big?.remove(); this.big = null; removeEventListener('keydown', this.key, true); removeEventListener('resize', this.fresh); this.box?.remove(); this.at = null; }
  /** Gives back the graphics memory of everything built here. */
  free() {
    if (!this.scene) return; const R = this.h.R, all = new Set(), add = v => { if (v?.isTexture && !v.isRenderTargetTexture && !v.isDepthTexture) all.add(v); };
    this.scene.traverse(o => { if (o.geometry) all.add(o.geometry); if (o.material) { all.add(o.material); Object.values(o.material).forEach(add); for (const u of Object.values(R.properties.get(o.material).uniforms || {})) add(u?.value); } });
    for (const x of all) x.dispose(); this.drop(); this.sun.dispose(); this.rt.dispose(); this.pm.dispose(); R.renderLists.dispose(); this.scene = this.g = this.sun = this.rt = this.pm = this.ship = this.top = this.man = this.legs = this.pans = null;
  }
  go(i, now) {
    this.i = Math.max(0, Math.min(STOPS.length - 1, i)); const s = STOPS[this.i]; this.az = this.el = 0; this.zoom = 1; this.pick = -1; this.tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === s.tab)); this.back.disabled = !this.i; this.next.disabled = false; this.next.textContent = this.i === STOPS.length - 1 ? 'Done' : 'Next'; this.count.textContent = `${this.i + 1} of ${STOPS.length}`;
    this.tell(); const o = s.off || {}, to = { open: s.open || 0, flip: s.flip || 0, turn: s.turn || 0, legs: s.legs || 0, split: s.split || 0, az: s.az, el: s.el, a: s.fit[0], b: s.fit[1], w: s.fit[2] }; for (const g of KEYS) to[g] = o[g] || 0;
    // Eagle's own pages set it down at zero, so the figures in `fit` are heights above its feet
    if (s.only === 'eagle') to.eagle = -EAGLE; const cut = now || !this.at || (this.only || '') !== (s.only || ''); this.only = s.only; this.from = cut ? { ...to } : { ...this.now }; this.to = to; this.t0 = performance.now(); this.long = cut ? 1 : 1500; this.dirty = true; this.at = true;
    this.tags.replaceChildren(); this.svg.replaceChildren(); this.L = s.labels.map(([n, g, p, t, side, row], j) => { const b = el('button', side, n), l = document.createElementNS('http://www.w3.org/2000/svg', 'path'), d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); b.type = 'button'; b.onclick = () => { this.pick = this.pick === j ? -1 : j; this.tell(); }; d.setAttribute('r', 3.5); this.tags.append(b); this.svg.append(l, d); return { b, l, d, g, p: V(...p), side, row }; });
  }
  /** The pictures on the card. */
  show(P) { if (P === this.shown && this.pic.firstChild) return; this.shown = P; P = P.split(' '); this.pic.style.display = ''; this.pic.classList.toggle('two', P.length > 1); this.pic.parentNode.classList.toggle('three', P.length > 2); this.pic.replaceChildren(...P.map(n => { const k = PIC[n], b = el('button', 'mpic'), m = el('img'); b.type = 'button'; m.src = `manual/${k[0]}_s.webp`; m.alt = k[1]; b.append(m, el('span', '', k[3])); b.onclick = () => this.sheet(k, b); return b; })); }
  /** The words for the stop, or for the part that was tapped. */
  tell() { const s = STOPS[this.i], k = s.labels[this.pick]; this.title.textContent = k ? k[0] : s.title; this.text.textContent = k ? k[3] : s.text; this.show(k?.[6] || s.pic); this.L?.forEach((x, j) => { const on = j === this.pick; for (const e of [x.b, x.l, x.d]) e.classList.toggle('on', on); x.b.setAttribute('aria-pressed', on); }); this.dirty = true; }
  // ---- the models
  build({ lm, csm, flag }) {
    const S = this.scene = new THREE.Scene(), G = this.g = {}, white = (map, o) => new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: .55, metalness: 0, ...o }), grey = new THREE.MeshStandardMaterial({ color: 0x9a9da0, roughness: .5, metalness: .4 }), dark = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: .8, side: THREE.DoubleSide }), bell = new THREE.MeshStandardMaterial({ color: 0x6f6a64, roughness: .42, metalness: .7, side: THREE.DoubleSide }), green = new THREE.MeshStandardMaterial({ color: 0x8c9a78, roughness: .8 }); this.cam = new THREE.PerspectiveCamera(26, 1, .5, 900);
    for (const k of [...KEYS, 'pan']) { G[k] = new THREE.Group(); S.add(G[k]); } const add = (k, geo, mat, y = 0, x = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; G[k].add(m); return m; };
    const tube = (k, r1, r0, lo, hi, mat, open = true) => add(k, new THREE.CylinderGeometry(r1, r0, (hi - lo) * FT, 72, 1, open), mat, (lo + hi) / 2 * FT), dome = (k, r, y, up, mat) => { const m = add(k, new THREE.SphereGeometry(r * .99, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat, y * FT); m.scale.y = up * .55; m.material.side = THREE.DoubleSide; }, disc = (k, r, y) => { const m = add(k, new THREE.CircleGeometry(r * .985, 48), dark, y * FT); m.rotation.x = -Math.PI / 2; };
    // engine: a chamber and a flared bell, `h` high and `w` wide at the mouth
    const engine = (k, x, z, y, h, w) => { const q = [[.16, 1], [.15, .86], [.10, .74], [.15, .62], [.28, .42], [.40, .2], [.5, 0]].map(([r, t]) => new THREE.Vector2(r * w, t * h)); add(k, new THREE.LatheGeometry(q, 28), bell, y, x, z); add(k, new THREE.CylinderGeometry(w * .2, w * .2, h * .16, 16), grey, y + h * .98, x, z); };
    const outer = (r, f) => { for (let i = 0; i < 4; i++) { const a = (i + .5) * Math.PI / 2; f(Math.sin(a) * r, Math.cos(a) * r, a); } };
    // first stage
    const flags = (g, W, x, y, w) => { if (flag?.image) g.drawImage(flag.image, x * W - w / 2, y, w, w * .6); }, t1 = skin(15, 138, (g, W, y) => { ribs(g, W, y(138), y(127)); ribs(g, W, y(88), y(66)); ribs(g, W, y(40), y(15)); strips(g, W, y(138), y(126)); strips(g, W, y(63), y(15)); for (const f of [126, 88, 66, 63, 40]) line(g, W, y(f)); for (const x of [0, .25, .5, .75, 1]) { down(g, 'USA', x * W, y(58), 48, 47); if (x === .5 || x === 0 || x === 1) flags(g, W, x, y(114), 74); } });
    tube('s1', R1, R1, 15, 138, white(t1)); disc('s1', R1, 16); dome('s1', R1, 126, 1, grey);
    const shade = geo => { const p = geo.attributes.position, u = geo.attributes.uv; return (x, z, y0) => { for (let i = 0; i < p.count; i++) { let a = Math.atan2(x + p.getX(i), z + p.getZ(i)) / Math.PI / 2; if (a < 0) a += 1; u.setXY(i, Math.abs(a - Math.atan2(x, z) / Math.PI / 2 - .5) > .9 ? a : a, ((y0 + p.getY(i)) / FT - 15) / 123); } return geo; }; }; // the fairings carry on the stage's own paint
    outer(15.4 * FT, (x, z, a) => { const c = new THREE.CylinderGeometry(.25, 7.6 * FT, 25 * FT, 32, 1, true); add('s1', shade(c)(x, z, 27.5 * FT), white(t1), 27.5 * FT, x, z); engine('s1', x, z, 0, 18.5 * FT, 13.8 * FT); const s = new THREE.Shape([[0, 0], [2.6, 0], [2.6, .7], [0, 3.4]].map(p => new THREE.Vector2(...p))), f = add('s1', new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false }), white(null, { color: 0xd9d8d2 }), 17 * FT, Math.sin(a) * 6.95, Math.cos(a) * 6.95); f.rotation.y = a - Math.PI / 2; }); engine('s1', 0, 0, 0, 18.5 * FT, 13.8 * FT);
    // the ring between, and the second stage
    tube('ring', R1, R1, 138, 156, white(skin(138, 156, (g, W, y) => { ribs(g, W, 0, y(138)); strips(g, W, 0, y(138)); line(g, W, y(155.5)); }), { side: THREE.DoubleSide }));
    tube('s2', R1, R1, 156, 219.5, white(skin(156, 219.5, (g, W, y) => { g.fillStyle = BLACK; g.fillRect(0, y(163), W, y(156) - y(163)); ribs(g, W, y(219.5), y(212)); for (const f of [212, 163]) line(g, W, y(f)); for (const x of [.36, .86]) down(g, 'UNITED STATES', x * W, y(207), 23, 21); }))); disc('s2', R1, 157); outer(17.5 / 2 * FT, (x, z) => engine('s2', x, z, 145 * FT, 11 * FT, 6.7 * FT)); engine('s2', 0, 0, 145 * FT, 11 * FT, 6.7 * FT); dome('s2', R1, 212, 1, green);
    tube('s2', R3, R1, 219.5, 235, white(skin(219.5, 235, (g, W, y) => { ribs(g, W, 0, y(219.5), 130); g.fillStyle = BLACK; for (const x of [.40, .90]) { g.fillRect((x - .115) * W, y(228.5), .23 * W, y(220.5) - y(228.5)); if (x > .8) g.fillRect((x - 1.115) * W, y(228.5), .23 * W, y(220.5) - y(228.5)); } }), { side: THREE.DoubleSide }));
    // third stage and the instrument unit
    tube('s3', R3, R3, 235, 277.8, white(skin(235, 277.8, (g, W, y) => { ribs(g, W, y(277.8), y(269.7), 110); ribs(g, W, y(243.4), y(235), 110); g.fillStyle = BLACK; g.fillRect(0, y(277.8), W, y(269.7) - y(277.8)); line(g, W, y(269.7)); line(g, W, y(243.4), .7); }))); disc('s3', R3, 235.6); engine('s3', 0, 0, 225 * FT, 11 * FT, 6.7 * FT); dome('s3', R3, 269.5, 1, green);
    tube('iu', R3, R3, 277.8, 280.8, white(skin(277.8, 280.8, (g, W, y) => { line(g, W, 1); line(g, W, y(278)); g.fillStyle = 'rgba(40,42,46,.55)'; for (let i = 0; i < 6; i++) g.fillRect((i / 6 + .04) * W, y(280), W * .02, 9); }), { side: THREE.DoubleSide }));
    // the adapter: a fixed ring that holds Eagle's knees, and four panels
    const cone = white(skin(287.8, 308.8, (g, W, y) => { for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(40,42,46,.5)'; g.fillRect((i / 4 + .125) * W, 0, 2, 999); } line(g, W, y(288.2)); }), { side: THREE.DoubleSide }); tube('sla', RK, R3, 280.8, 287.8, white(skin(280.8, 287.8, (g, W, y) => line(g, W, y(287.6))), { side: THREE.DoubleSide }));
    this.pans = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4, c = new THREE.CylinderGeometry(RT, RK, 21 * FT, 20, 1, true, a, Math.PI / 2), u = c.attributes.uv, q = new THREE.Group(), m = new THREE.Mesh(c, cone); for (let j = 0; j < u.count; j++) u.setX(j, (a / Math.PI / 2 + u.getX(j) / 4) % 1.0001); m.castShadow = m.receiveShadow = true; const mid = a + Math.PI / 4; q.userData = { x: Math.sin(mid), z: Math.cos(mid) }; q.position.set(q.userData.x * RK, 287.8 * FT, q.userData.z * RK); m.position.set(-q.position.x, 10.5 * FT, -q.position.z); q.add(m); G.pan.add(q); return q; });
    // escape tower and the cover over the command module
    const cy = f => (f - 0) * FT, L = [[.002, 363], [.12, 361.6], [.2, 360], [.33, 358.6], [.33, 341.5], [.6, 340], [.45, 339.6], [.002, 339.6]].map(([r, f]) => new THREE.Vector2(r, cy(f))); add('les', new THREE.LatheGeometry(L, 28), white(null)); const base = CSM + 5.62, bar = (a, b, r = .045) => { const d = b.clone().sub(a), m = add('les', new THREE.CylinderGeometry(r, r, d.length(), 8), white(null, { color: 0xc9c7c0 })); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }, pt = (i, t) => { const a = (i + .5) * Math.PI / 2, r = .86 - .45 * t; return V(Math.sin(a) * r, base - .55 + (cy(339.7) - base + .55) * t, Math.cos(a) * r); }; for (let i = 0; i < 4; i++) { bar(pt(i, 0), pt(i, 1), .06); for (let k = 0; k < 3; k++) { bar(pt(i, k / 3), pt(i + 1, (k + 1) / 3)); bar(pt(i, (k + 1) / 3), pt(i + 1, (k + 1) / 3)); } }
    add('les', new THREE.LatheGeometry([[1.985, CSM + 3.30], [1.96, CSM + 3.6], [.62, CSM + 5.6], [.42, CSM + 5.86], [.002, CSM + 6.6]].map(p => new THREE.Vector2(...p)), 48), white(null));
    // Eagle: the game's model, sorted into halves and legs
    const E = G.eagle; this.top = new THREE.Group(); const low = new THREE.Group(); E.add(this.top, low); this.legs = []; const YK = 2.98, RL = 2.91; for (const [n, x, z] of [['Aft', 0, 1], ['Right', 1, 0], ['', 0, -1], ['Left', -1, 0]]) { const q = new THREE.Group(); q.position.set(x * RL, YK, z * RL); q.userData = { n, ax: V(z, 0, -x) }; low.add(q); this.legs.push(q); } let below = false, dish = 0;
    for (const o of lm.children) { if (o.name === 'BodyBottom') below = true; const c = o.clone(); c.visible = true; if (!below) { this.top.add(c); continue; } const f = /^(MainStrut|LowerStrut|Footpad|SupportStruts2|Probes\d|Ladder|zPlaque)(Aft|Left|Right)?$/.exec(o.name), i = o.name === 'Dish' ? dish++ : f ? ['Aft', 'Right', '', 'Left'].indexOf(f[2] || '') : -1; if (i < 0) { low.add(c); continue; } const q = this.legs[i]; c.position.sub(q.position); q.add(c); }
    G.top = this.top; const m = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0xe9e7e0, roughness: .8 }), limb = (r, h, x, y, z = 0, sx = 1) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 6, 14), body); o.position.set(x, y, z); o.scale.x = sx; o.castShadow = true; m.add(o); }; limb(.105, .62, -.13, .42); limb(.105, .62, .13, .42); limb(.19, .42, 0, 1.18, 0, 1.15); limb(.075, .5, -.33, 1.14); limb(.075, .5, .33, 1.14); const hd = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 16), body); hd.position.y = 1.66; m.add(hd); limb(.15, .4, 0, 1.25, .22, 1.3); m.position.set(-3.1, 0, -3.1); m.rotation.y = .6; this.man = m; E.add(m); // a person in a suit, for scale
    // Columbia
    this.ship = new THREE.Group(); for (const o of csm.children) { const c = o.clone(); c.visible = true; this.ship.add(c); } G.csm.add(this.ship);
    // light: a plain bright studio, so the black paint shows
    const s = this.sun = new THREE.DirectionalLight(0xfff6ea, 3.4); s.castShadow = true; s.shadow.mapSize.setScalar(this.h.small ? 1024 : 2048); S.add(s, s.target, new THREE.HemisphereLight(0xdfe8f2, 0x6d6a64, .8)); const env = new THREE.Scene(), sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 n = normalize(d); float k = mix(.07, .42, smoothstep(-.35, .6, n.y)) + 3.4 * smoothstep(.86, .97, dot(n, normalize(vec3(-.6, .55, -.6)))); gl_FragColor = vec4(vec3(.93, .97, 1.) * k, 1.); }' })); env.add(sky); this.pm = new THREE.PMREMGenerator(this.h.R); this.rt = this.pm.fromScene(env, 0, .1, 100); sky.geometry.dispose(); sky.material.dispose(); S.environment = this.rt.texture;
  }
  /** Puts every piece where `n` says. */
  pose(n) {
    const G = this.g, only = this.only; for (const k of KEYS) { G[k].position.y = n[k]; G[k].visible = !only || only === k; } G.eagle.position.y = n.eagle + EAGLE; G.pan.position.y = n.sla; G.pan.visible = !only && n.open < 1.98; const o = Math.min(1, n.open), far = Math.max(0, n.open - 1); this.man.visible = only === 'eagle' && this.i === 6;
    for (const q of this.pans) { const { x, z } = q.userData; q.quaternion.setFromAxisAngle(V(z, 0, -x), o * 1.25 + far * .5); q.position.set(x * (RK + far * 26), 287.8 * FT + far * 5, z * (RK + far * 26)); }
    for (const q of this.legs) q.quaternion.setFromAxisAngle(q.userData.ax, (1 - n.legs) * .62); this.top.position.y = n.split;
    // Columbia: nose up in the stack; to dock she climbs, turns end for end and comes back down on Eagle
    const f = n.flip, c = G.csm; c.position.y = CSM + n.csm; let a = Math.PI / 2; if (f > 0) { const end = EAGLE + n.eagle + DOCKED, up = CSM + 13; a = Math.PI / 2 + Math.PI * ease(Math.max(0, Math.min(1, (f - .2) / .5))); c.position.y = f < .35 ? CSM + n.csm + (up - CSM - n.csm) * ease(f / .35) : f < .7 ? up : up + (end - up) * ease((f - .7) / .3); } if (n.turn) a = 0; this.ship.rotation.x = a; this.ship.rotation.z = n.turn ? 1.3 : 0; c.rotation.y = n.turn ? Math.PI / 2 : 0; if (only === 'csm') c.position.y = CSM; this.ship.position.z = n.turn ? 1 : 0;
  }
  frame(now) {
    const t = Math.min(1, (now - this.t0) / this.long), moving = t < 1; if (!this.dirty && !this.moving && !moving) return; this.moving = moving; this.dirty = false; const k = ease(Math.max(0, t)), n = this.now = {}; for (const q in this.to) n[q] = this.from[q] + (this.to[q] - this.from[q]) * k; if (this.to.flip !== this.from.flip) n.flip = this.from.flip + (this.to.flip - this.from.flip) * t; this.pose(n);
    const R = this.h.R, C = this.cam, b = this.view.getBoundingClientRect(), W = Math.max(60, b.width), H = Math.max(60, b.height), D = Math.PI / 180; if (this.to.flip && !this.from.flip) this.long = 5200;
    const side = Math.min(W * (STOPS[this.i].pad ?? .27), 150), tan = Math.tan(C.fov / 2 * D), h = (n.b - n.a) / 2 * 1.06, w = n.w / 2, d = Math.max(h / tan, w / (tan * (W - side * 2) / H)) * this.zoom, a = (n.az + this.az + 180) * D, e = Math.max(-80, Math.min(85, n.el + this.el)) * D, mid = V(0, (n.a + n.b) / 2, 0); C.aspect = W / H; C.near = Math.max(.3, d * .1); C.far = d * 4 + 60; C.position.set(mid.x + Math.sin(a) * Math.cos(e) * d, mid.y + Math.sin(e) * d, mid.z + Math.cos(a) * Math.cos(e) * d); C.lookAt(mid); C.updateProjectionMatrix(); C.updateMatrixWorld();
    const s = this.sun, half = Math.max(h, w) * 1.15, la = a - .75; s.target.position.copy(mid); s.position.copy(mid).add(V(Math.sin(la) * .8, .62, Math.cos(la) * .8).multiplyScalar(half * 3)); const sc = s.shadow.camera; Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, near: half * .5, far: half * 7 }); sc.updateProjectionMatrix(); s.shadow.bias = -.0004; s.shadow.normalBias = half * .0016; s.updateMatrixWorld(); s.target.updateMatrixWorld();
    R.setClearColor(0x3b4650, 1); R.setViewport(0, 0, innerWidth, innerHeight); R.clear(); R.setViewport(b.left, innerHeight - b.bottom, W, H); R.shadowMap.needsUpdate = true; R.render(this.scene, C); R.setViewport(0, 0, innerWidth, innerHeight); this.marks(W, H, moving);
  }
  /** Names down both sides, each tied to its part by a line. They never overlap. */
  marks(W, H, moving) {
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`); this.box.classList.toggle('moving', moving); if (moving) return; const p = V(0, 0, 0); for (const L of this.L) { if (L.g === 'pan') { const q = this.pans[1]; p.set(0, 3.4, 0).applyQuaternion(q.quaternion).add(q.position).add(this.g.pan.position); } else { const g = L.g === 'csm' ? this.ship : this.g[L.g]; g.updateWorldMatrix(true, false); p.copy(L.p); g.localToWorld(p); } p.project(this.cam); L.x = (p.x + 1) / 2 * W; L.y = (1 - p.y) / 2 * H; }
    for (const side of ['l', 'r']) { const A = this.L.filter(l => l.side === side).sort((a, b) => (a.row === 'b') - (b.row === 'b') || (a.row === 't' ? Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2) : a.y - b.y)), hs = A.map(l => l.b.offsetHeight + 5), sum = hs.reduce((x, y) => x + y, 0); let y = 4; A.forEach((l, i) => { l.t = Math.max(y, l.row === 't' ? 4 : l.row === 'b' ? H - 4 - hs[i] : l.y - hs[i] / 2); y = l.t + hs[i]; }); let low = H - 4; if (sum > H) low = sum; for (let i = A.length - 1; i >= 0; i--) { A[i].t = Math.min(A[i].t, low - hs[i]); low = A[i].t; } for (const l of A) { l.b.style.top = l.t + 'px'; const x = side === 'l' ? 6 + l.b.offsetWidth : W - 6 - l.b.offsetWidth, m = l.t + l.b.offsetHeight / 2; l.l.setAttribute('d', `M${x} ${m}L${l.x} ${l.y}`); l.d.setAttribute('cx', l.x); l.d.setAttribute('cy', l.y); } }
  }
}
export const MEET = STOPS;
