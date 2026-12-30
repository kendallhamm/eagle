// SPDX-License-Identifier: GPL-2.0-or-later
// Brings Eagle's panels to life: DSKY, attitude balls, needles, tapes, timers, warning lamps and every switch.
import * as THREE from 'three';
import { patch } from './cabin.js';
import { Gauges } from './gauges.js';
const T1 = 7.95581 * Math.PI / 180, UP = new THREE.Vector3(0, Math.cos(T1), -Math.sin(T1)), OUT = new THREE.Vector3(0, Math.sin(T1), Math.cos(T1)), RT = new THREE.Vector3(1, 0, 0);
const EL = '#8dffc4', clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v3 = a => new THREE.Vector3(...a);
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd', '-': 'g', '+': 'gv' };
/** One electroluminescent seven-segment figure; the LM's leaned slightly. */
function digit(c, ch, x, y, w, h) {
  const S = SEG[ch]; if (!S) return; const t = w * .17, g = t * .22, m = h / 2;
  c.save(); c.translate(x, y); c.transform(1, 0, -.1, 1, h * .05, 0);
  const H = yy => { c.beginPath(); c.moveTo(g + t / 2, yy); c.lineTo(t + g, yy - t / 2); c.lineTo(w - t - g, yy - t / 2); c.lineTo(w - g - t / 2, yy); c.lineTo(w - t - g, yy + t / 2); c.lineTo(t + g, yy + t / 2); c.fill(); };
  const U = (xx, a, b) => { c.beginPath(); c.moveTo(xx, a + g); c.lineTo(xx + t / 2, a + g + t / 2); c.lineTo(xx + t / 2, b - g - t / 2); c.lineTo(xx, b - g); c.lineTo(xx - t / 2, b - g - t / 2); c.lineTo(xx - t / 2, a + g + t / 2); c.fill(); };
  const a = t / 2, z = h - t / 2, r = w - t / 2;
  for (const s of S) s === 'a' ? H(a) : s === 'g' ? H(m) : s === 'd' ? H(z) : s === 'f' ? U(a, a, m) : s === 'e' ? U(a, m, z) : s === 'b' ? U(r, a, m) : s === 'c' ? U(r, m, z) : U(w / 2, m - w * .42, m + w * .42);
  c.restore();
}
const text = (c, s, x, y, w, h, gap = .28) => { for (let i = 0; i < s.length; i++) digit(c, s[i], x + i * w * (1 + gap), y, w, h); };

/** A lit rectangle lying on a panel, drawn with a 2D canvas. Corners: top left, top right, bottom right, bottom left. */
class Face {
  constructor(root, q, px, lift = .0006, glow = 1.6) {
    const [a, b, c, d] = q.map(v3), n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize().negate(), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d].flatMap(p => p.addScaledVector(n, lift).toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
    this.c = document.createElement('canvas'); this.w = this.c.width = px; this.h = this.c.height = Math.round(px * a.distanceTo(d) / a.distanceTo(b)); this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8;
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.t, toneMapped: true })); this.m.material.color.setScalar(glow); root.add(this.m); this.key = null;
  }
  draw(key, f) { if (key === this.key) return; this.key = key; f(this.g, this.w, this.h); this.t.needsUpdate = true; }
}

export class Instruments {
  constructor(cab, D, controls) {
    Object.assign(this, { cab, N: cab.byName, ctl: controls, root: new THREE.Group(), moving: [], state: {}, onSwitch: () => {}, lampTest: false }); cab.root.add(this.root);
    const F = (k, px, l, g) => new Face(this.root, D[k], px, l, g);
    this.f = { dsky: F('dsky', 640, .0008, 1.5), mission: F('mission', 512), event: F('event', 320), oxid: F('oxid', 256), fuel: F('fuel', 256), helium: F('helium', 384), da: F('dedaaddr', 256), dd: F('dedadata', 384) };
    const pt = (x, y) => [x, y, -1.70600 + (.5887 + .0043 - y) * Math.tan(T1) + .0004];
    this.f.alt = new Face(this.root, [pt(-.1822, .5868), pt(-.1560, .5868), pt(-.1560, .4872), pt(-.1822, .4872)], 256, .0012, .6); this.f.rate = new Face(this.root, [pt(-.1520, .5868), pt(-.1260, .5868), pt(-.1260, .4872), pt(-.1520, .4872)], 256, .0012, .6);
    // cover glass: nearly clear, slightly bowed so it catches the lit cabin
    const gm = this.glass = new THREE.MeshPhysicalMaterial({ color: 0, roughness: .06, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, envMapIntensity: .35, specularIntensity: 1, depthWrite: false });
    for (const [k, q] of Object.entries(D)) if (k.startsWith('g_')) {
      const [a, b, c, d] = q.map(v3), n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize().negate(), N = 6, P = [], U = [], I = [], X = b.clone().sub(a).normalize(), Y = a.clone().sub(d).normalize(), lift = /g_f/.test(k) ? .0135 : /g_x/.test(k) ? .0125 : /g_dsky/.test(k) ? .0022 : .0075;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v), m = n.clone().addScaledVector(X, (u - .5) * .22).addScaledVector(Y, (.5 - v) * .22).normalize(); P.push(...p.addScaledVector(n, lift).toArray()); U.push(...m.toArray()); if (i < N && j < N) { const o = j * (N + 1) + i; I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(U, 3)); g.setIndex(I); const m = new THREE.Mesh(g, gm); m.name = 'zzzGlass'; m.receiveShadow = true; m.renderOrder = 5; this.root.add(m);
    }
    // the model leaves these two lights without their names (handbook Vol. I, page 3-77)
    { const [a, b, , d] = D.dsky.map(v3), X = b.clone().sub(a).normalize(), Y = d.clone().sub(a).normalize(), Z = new THREE.Vector3().crossVectors(X, Y).negate(), p = new THREE.Vector3();
      for (const n of ['ALT', 'VEL']) { const m = this.N['DSKY_LIGHTS_' + n]; if (!m) continue; const lo = [9, 9, 9], hi = [-9, -9, -9], q = m.geometry.attributes.position; m.updateWorldMatrix(true, false); for (let i = 0; i < q.count; i++) { cab.root.worldToLocal(m.localToWorld(p.fromBufferAttribute(q, i))); [X, Y, Z].forEach((k, j) => { const v = p.dot(k); lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v); }); }
        const at = (x, y) => X.clone().multiplyScalar(x).addScaledVector(Y, y).addScaledVector(Z, hi[2]).toArray(), f = new Face(this.root, [at(lo[0], lo[1]), at(hi[0], lo[1]), at(hi[0], hi[1]), at(lo[0], hi[1])], 200, .0003, 1); f.m.material.transparent = true; f.m.material.depthWrite = false;
        f.draw(n, (c, w, h) => { c.fillStyle = '#2b2620'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `500 ${Math.round(h * .46)}px "Arial Narrow", Arial, sans-serif`; c.fillText(n, w / 2, h * .53); }); } }
    // parts and what moves them
    this.part = {}; for (const [n, o] of Object.entries(controls)) for (const p of o.parts) if (this.N[p]) { this.part[p] = o; o.meshes = (o.meshes || []).concat(this.N[p]); }
    for (const o of Object.values(controls)) if (o.meshes) this.setup(o);
    this.balls = ['cdr', 'lmp'].map((s, i) => ({ pivot: new THREE.Vector3(i ? .297069 : -.297851, .525802, i ? -1.75565 : -1.75639), ball: this.N['FDAIBall_' + s], roll: this.N['FDAIBall1_' + s], ring: this.N['FDAIBall2_' + s], flag: this.N['FDAIflag_' + s], rR: this.N['FDAI_rateR_' + s], rP: this.N['FDAI_rateP_' + s], rY: this.N['FDAI_rateY_' + s], eR: this.N['FDAI_rollerror_' + s], eP: this.N['FDAI_pitcherror_' + s], eY: this.N['FDAI_yawerror_' + s] }));
    this.lamps = {}; this.gauges = new Gauges(this, THREE.Vector3);
  }
  /** A lamp or lit legend: gives the part its own material so it can glow. */
  lamp(name, on, color, level = 2.2) {
    const m = this.N[name]; if (!m) return; let L = this.lamps[name];
    if (!L) { const mat = patch(m.material.clone(), false); mat.emissiveMap = mat.map; L = this.lamps[name] = { mat, on: null, off: mat.color.clone() }; m.material = mat; }
    if (L.on === on) return; L.on = on; L.mat.emissive.set(on ? color : 0); L.level = level; L.mat.emissiveIntensity = on ? level : 0;
  }
  /** A small drawn face on the panel. */
  plate(q, px, lift, glow) { return new Face(this.root, q, px, lift, glow); }
  setup(o) {
    const n = o.parts[0]; o.kind = /^Rot_/.test(n) ? 'rotary' : /^CB_/.test(n) ? 'breaker' : /^(PB_|Abort|Start|Stop|PlusX)/.test(n) ? 'button' : /^(Needle)/.test(n) ? 'needle' : /^Sw_|^StageSwitch|slew/.test(n) ? 'toggle' : 'other';
    if (!o.p) { const b = new THREE.Box3().setFromObject(o.meshes[0]), c = b.getCenter(new THREE.Vector3()); o.p = c.toArray(); }
    const three = /THREEPOS/.test(o.reg?.[0] || ''), pos = /DOWN/.test(o.reg?.[0]) ? 0 : /CENTER/.test(o.reg?.[0]) ? 1 : 2; o.n = three ? 3 : 2; o.pos = three ? pos : pos ? 1 : 0; o.ang = 0;
    if (o.kind === 'toggle') { o.rest = o.pos; this.place(o); }
  }
  place(o) { o.goal = o.n === 3 ? (o.pos - 1) * .42 : (o.pos ? .42 : -.42); this.moving.push(o); }
  pivot(mesh, p, axis, a) { const q = new THREE.Quaternion().setFromAxisAngle(axis, a), P = p.isVector3 ? p : v3(p); mesh.quaternion.copy(q); mesh.position.copy(P).sub(P.clone().applyQuaternion(q)); }
  /** Move a control. `dir` is +1 for up / clockwise, -1 for down. Returns its new position. */
  flip(name, dir) {
    const o = this.ctl[name]; if (!o?.meshes) return;
    if (o.kind === 'toggle') { const q = clamp(o.pos + dir, 0, o.n - 1); o.pos = q === o.pos && o.n === 2 ? 1 - o.pos : q; this.place(o); }
    else if (o.det) this.gauges.click(o, dir);
    else if (o.kind === 'rotary') { o.turn = (o.turn || 0) + dir; o.goal = -o.turn * Math.PI / 6; this.moving.push(o); }
    else if (o.kind === 'button') { o.push = 1; this.moving.push(o); }
    else if (o.kind === 'breaker') { o.pos = 1 - o.pos; for (const m of o.meshes) m.position.set(.991, .136, 0).multiplyScalar(o.pos * .006); }
    this.onSwitch(name, o.pos, o); return o.pos;
  }
  set(name, pos) { const o = this.ctl[name]; if (o && o.pos !== pos) { o.pos = pos; this.place(o); } }
  /** The control under a ray hit on a cabin part. */
  hit(part) { return this.part[part]?.name; }

  dsky(d, comp) {
    const k = [d.prog, d.verb, d.noun, ...d.r, comp, d.flash].join();
    this.f.dsky.draw(k, (c, W, H) => {
      c.fillStyle = '#050706'; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(120,140,130,.07)'); g.addColorStop(1, 'rgba(120,140,130,.01)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const lab = (s, x, y, w, h, on = true) => { c.fillStyle = on ? EL : '#0c1410'; c.fillRect(x, y, w, h); c.fillStyle = on ? '#04110b' : '#1a2822'; c.font = '600 30px "Arial Narrow",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; const L = s.split('\n'); L.forEach((q, i) => c.fillText(q, x + w / 2, y + h / 2 + (i - (L.length - 1) / 2) * 34 + 2)); };
      const dw = 74, dh = 128; lab('COMP\nACTY', 44, 40, 196, 176, comp); lab('PROG', 372, 34, 206, 42); c.fillStyle = EL; text(c, d.prog, 386, 92, dw, dh);
      lab('VERB', 44, 250, 206, 42); lab('NOUN', 372, 250, 206, 42); c.fillStyle = EL; if (!d.flash) { text(c, d.verb, 58, 308, dw, dh); text(c, d.noun, 386, 308, dw, dh); }
      for (let i = 0; i < 3; i++) { const y = 470 + i * 184; c.fillStyle = EL; c.fillRect(56, y, W - 112, 7); text(c, d.r[i], 34, y + 32, dw, dh, .29); }
    });
  }
  num(f, s, n = s.length) { f.draw(s, (c, W, H) => { c.fillStyle = '#060807'; c.fillRect(0, 0, W, H); c.fillStyle = EL; const h = H * .74, w = Math.min(h * .56, W / (n * 1.3 + .3)); text(c, s, (W - n * w * 1.28 + w * .28) / 2, (H - h) / 2, w, h); }); }
  /** A moving tape. `at` is the reading at the index line; `minor`/`major` are graduations; `span` is the range shown. */
  tape(f, at, span, minor, major, fmt, off) {
    const now = performance.now(); if (!off && f.key && f.key !== 'off' && now - (f.at || 0) < 80) return; f.at = now; // twelve redraws a second look smooth on a moving tape
    f.draw(off ? 'off' : Math.round(at / span * f.h * 2) + '|' + span, (c, W, H) => {
      c.fillStyle = off ? '#111' : '#e9e6da'; c.fillRect(0, 0, W, H); if (off) return; const y = v => H / 2 - (v - at) / span * H; c.fillStyle = c.strokeStyle = '#141414'; c.font = '700 50px "Arial Narrow",Arial'; c.textBaseline = 'middle'; c.textAlign = 'right';
      for (let k = Math.ceil((at - span * .6) / minor); k <= (at + span * .6) / minor; k++) { const v = k * minor, M = Math.abs(v / major - Math.round(v / major)) < 1e-6; c.fillRect(0, y(v) - (M ? 3 : 1.5), M ? 66 : 36, M ? 6 : 3); if (M) c.fillText(fmt(v), W - 12, y(v)); }
      c.fillStyle = '#b01c10'; c.fillRect(0, H / 2 - 2.5, W, 5); const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(.18, 'rgba(0,0,0,0)'); s.addColorStop(.82, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = s; c.fillRect(0, 0, W, H);
    });
  }
  slide(n, axis, d) { const m = this.N[n]; if (m) m.position.copy(axis).multiplyScalar(d); }
  needle(name, f) { const o = this.ctl[name]; if (o?.meshes) this.pivot(o.meshes[0], o.p, RT, clamp(f, 0, 1) * (o.r || .67) * (this.needleSign ?? -1)); }

  /** FDAI angles in radians, body rates in degrees per second. */
  fdai(P, Y, R, w, scale = 25) {
    const s = this.fs || [1, 1, 1], qr = new THREE.Quaternion().setFromAxisAngle(OUT, s[0] * R), qy = new THREE.Quaternion().setFromAxisAngle(UP, s[1] * Y), qp = new THREE.Quaternion().setFromAxisAngle(RT, s[2] * P), qb = qr.clone().multiply(qy).multiply(qp);
    if (this.gyro) w = w.map((x, i) => x + this.gyro[i]); for (const b of this.balls) {
      const put = (m, q) => { if (m) { m.quaternion.copy(q); m.position.copy(b.pivot).sub(b.pivot.clone().applyQuaternion(q)); } }; put(b.ball, qb); put(b.roll, qr); put(b.ring, qr.clone().multiply(qy));
      const k = .031; b.rR?.position.copy(RT).multiplyScalar(clamp(w[2] / scale, -1, 1) * k); b.rP?.position.copy(UP).multiplyScalar(clamp(w[1] / scale, -1, 1) * k); b.rY?.position.copy(RT).multiplyScalar(clamp(w[0] / scale, -1, 1) * k); const e = this.needles?.[this.balls.indexOf(b)], ke = .02; if (e) { b.eR?.position.copy(RT).multiplyScalar(e[2] * ke); b.eP?.position.copy(UP).multiplyScalar(e[1] * ke); b.eY?.position.copy(RT).multiplyScalar(e[0] * ke); } b.flag?.position.set(-.01, 0, 0);
    }
  }
  /** Everything that follows the simulation. */
  update(sim, dt) {
    const a = sim.agc, d = a.d, st = sim.status(), FT = .3048, l = d.lamps163, l11 = d.lamps11, l12 = d.lamps12, test = !!this.lampTest;
    this.dsky({ ...d, flash: (l & 0o40) && !test }, !!(l11 & 2));
    const Y = 0xffa21a, W = 0xfff1d0, RD = 0xff3018, dl = (n, on, c = W) => this.lamp('DSKY_LIGHTS_' + n, test || !!on, c);
    dl('UPLINK_ACTY', l11 & 4); dl('TEMP', l & 0o10, Y); dl('KEY_REL', l & 0o20); dl('OPR_ERR', l & 0o100); dl('RESTART', l & 0o200, Y); dl('STBY', l & 0o400);
    dl('NO_ATT', l12 & 0o10); dl('GIMBAL_LOCK', l12 & 0o40, Y); dl('PROG', l12 & 0o400, Y); dl('TRACKER', l12 & 0o200, Y); dl('ALT', l12 & 0o20, Y); dl('VEL', l12 & 4, Y);
    const ascent = sim.contact && !sim.staged; /* the probes went with the descent stage */ for (const n of ['L10_ContactLight', 'L11_ContactLight2']) this.lamp(n, test || ascent, 0x2f7bff, 2);
    const dq = sim.dsc / 8248.2; this.lamp('Panel_01_CW_Lights_DES_QTY', test || dq < .056, RD); this.lamp('Panel_01_CW_Lights_LGC', test, RD); this.lamp('Panel_02_CW_Lights_ASC_QTY', test || !!(sim.staged && sim.engine && sim.aps < 51), Y); this.lamp('Panel_02_CW_Lights_RCS', test || sim.rcs < 85, Y); // about 10 seconds of ascent fuel; thruster helium below 1,700 psi
    if (test || this.tested) { this.tested = true; for (const n of this.cw ||= Object.keys(this.N).filter(n => /^Panel_0[12]_CW_Lights_/.test(n) && !/_(DES_QTY|LGC|ASC_QTY|RCS|ECS)$/.test(n))) this.lamp(n, test, /^Panel_01/.test(n) ? RD : Y); } // the lamp test lights every caution and warning lamp
    // MASTER ALARM (handbook Vol. I, 3-19): comes with a caution or warning light and stays until it is pushed. switches.js sets `master`. A program alarm lights only PROG on the keypad.
    for (const n of ['MasterAlarm1', 'MasterAlarm2']) this.lamp(n, test || !!this.master && performance.now() % 700 < 420, RD, 3);
    // attitude: the ball shows roll about the line of sight, pitch and yaw relative to the platform
    const C = sim.C, R = Math.atan2(-C[1][0], C[0][0] === 0 && C[1][0] === 0 ? 1 : Math.hypot(C[0][0], 0) * Math.sign(C[0][0] || 1)), pitch = Math.atan2(C[2][0], C[2][2]), yaw = Math.asin(clamp(C[2][1], -1, 1));
    const cr = Math.cos(yaw) > .02 ? Math.atan2(-C[1][1] * 0 + C[0][1], C[1][1]) : R; this.fdai(pitch, yaw, cr, sim.w.map(x => x * 180 / Math.PI), this.ctl.RateScaleSwitch?.pos ? 25 : 5);
    // numbers
    const t = sim.t - 0, tt = Math.max(0, this.clock?.(sim.t) ?? (this.met ? this.met(sim.t) : t)) % 3.6e6, p2 = n => String(Math.floor(n)).padStart(2, '0'); this.num(this.f.mission, p2(tt / 3600).padStart(3, '0') + p2(tt / 60 % 60) + p2(tt % 60), 7);
    const et = this.timer ? this.timer(sim.t) : Math.abs(this.tig ? sim.t - this.tig : 0); this.num(this.f.event, p2(et / 60 % 60) + p2(et % 60), 4); const pc = String(Math.max(0, Math.round(dq * 95))).padStart(2, '0'); this.gauges.update(sim, dt); const qt = this.gauges.qty ? pc : '  '; this.num(this.f.oxid, qt, 2); this.num(this.f.fuel, qt, 2); this.num(this.f.helium, this.gauges.helium, 4); this.num(this.f.da, '   ', 3); this.num(this.f.dd, '      ', 6);
    // MODE SEL picks who drives the tapes and cross-pointers: landing radar (raw slant range), the guidance computer, or the backup system (which we do not simulate: it shows the truth, but with no landing radar only what the computer believes)
    const src = sim.sw.display, r = sim.lr || {}, I = sim.ind, S = this.show ||= { alt: 0, hd: 0, x: 0, y: 0 }; let raw, lr;
    if (src === 'pgns') { lr = sim.t - I.t < 2; raw = [I.alt, I.rate, I.x * .5571, I.y * .5571]; } else if (src === 'radar') { lr = !!r.range; raw = [r.r, r.vel ? r.v[0] : 0, r.vel ? r.v[2] : 0, r.vel ? r.v[1] : 0]; } else { const f = this.level(sim, sim.local()), g = this.guess?.(); lr = st.alt / FT < 60000; raw = [(g ? g.alt : st.alt) / FT, (g ? g.vv : st.vv) / FT, f[0] / FT, f[1] / FT]; }
    const ez = Math.min(1, dt / .18); ['alt', 'hd', 'x', 'y'].forEach((n, i) => { const to = lr ? raw[i] : i > 1 ? 0 : S[n]; S[n] = Math.abs(to - S[n]) > 3000 ? to : S[n] + (to - S[n]) * ez; }); const alt = S.alt, hd = S.hd, big = alt > 1000, rng = !!this.ctl.AltRngMonSwitch?.pos, dark = !lr || rng; // RNG: the rendezvous radar, which has nothing to read here
    this.tape(this.f.alt, Math.max(0, alt), alt > 5000 ? 5000 : big ? 1000 : 200, alt > 5000 ? 500 : big ? 100 : 10, alt > 5000 ? 1000 : big ? 500 : 50, v => v < 0 ? '' : v >= 10000 ? (v / 1000) + 'K' : '' + Math.round(v), dark);
    this.tape(this.f.rate, hd, Math.abs(hd) > 40 ? 100 : 40, Math.abs(hd) > 40 ? 10 : 2, Math.abs(hd) > 40 ? 50 : 10, v => '' + Math.abs(Math.round(v)), dark);
    this.lamp('Panel1_Tapemeter_AltAltRate', !rng, 0xdfffe8, .9); if (rng || this.lamps.Panel1_Tapemeter_RangeRangeRate) this.lamp('Panel1_Tapemeter_RangeRangeRate', rng, 0xdfffe8, .9);
    // needles
    this.needle('EngineThrustInd', sim.staged ? 0 : sim.thr / 1.0); this.needle('CommandedThrustInd', sim.engine ? Math.min(1, .1 + sim.cmd * 12.534 / 46706 + (sim.manThr || 0)) : .1);
    this.slide('Needle_P1_07', UP, clamp((sim.accel ? Math.hypot(...sim.accel) : 0) / 1.622 / 6, 0, 1) * .0925);
    // cross-pointers: forward and lateral ground speed, full scale 200 ft/s (or 20)
    for (const [s, w] of [['cdr', 'Left'], ['lmp', 'Right']]) { const k = this.ctl[w + 'XPointerSwitch']?.pos ? 200 : 20; this.slide('XpointerX_' + s, UP, clamp(S.x / k, -1, 1) * .0365); this.slide('XpointerY_' + s, RT, clamp(S.y / k, -1, 1) * .0365); }
    this.move(dt);
  }
  /** Ground speed split into forward (out of the windows) and to the right. */
  level(sim, L) {
    const g = sim.ground(), v = [0, 1, 2].map(i => sim.v[i] - g[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], z = sim.C[2], u = L.u, zz = z.map((x, i) => x - u[i] * dot(z, u)), n = Math.hypot(...zz) || 1, f = zz.map(x => x / n), r = [u[2] * f[1] - u[1] * f[2], u[0] * f[2] - u[2] * f[0], u[1] * f[0] - u[0] * f[1]].map(x => -x);
    return [dot(v, f), -dot(v, r)];
  }
  move(dt) {
    this.moving = this.moving.filter(o => {
      if (o.push || o.kind === 'button') { o.push = o.push || 0; o.push = Math.max(0, o.push - dt * 6); const n = v3(o.d || [0, -.004 * Math.SQRT1_2, -.004 * Math.SQRT1_2]).multiplyScalar(Math.max(Math.sin(o.push * Math.PI), o.held ? .75 : 0) * (o.d ? 1 : .6)); for (const m of o.meshes) m.position.copy(n); return o.push > 0; }
      const e = o.goal - o.ang; o.ang += e * Math.min(1, dt * 28); const ax = o.a ? v3(o.a).normalize() : RT, s = o.kind === 'toggle' ? -1 : 1; for (const m of o.meshes) this.pivot(m, o.p, ax, o.ang * s); return Math.abs(e) > 1e-3;
    });
  }
}
