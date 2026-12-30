// SPDX-License-Identifier: GPL-2.0-or-later
// The view from outside in flight. Eagle is drawn at the simulation's own position and attitude, so what you see is what the physics did: nothing here moves it.
// Camera: behind Eagle, level with the horizon, so pitch and roll show. Drag swings round, pinch moves in and out.
import * as THREE from 'three';
import { Moon } from './moon.js';
import { CH5, CH6 } from './sim.js';
const UP = new THREE.Vector3(0, 1, 0), Q = 1.69, AT = { 1: [-Q, -Q], 2: [-Q, Q], 3: [Q, Q], 4: [Q, -Q] }; // thruster clusters on the model: right, and back (sim.js QUAD: right, forward)
const OUT = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, -1], A: [0, 0, 1], L: [-1, 0, 0], R: [1, 0, 0] }; // which way each jet blows: opposite to its push
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const plume = (len, r0, r1, col) => { const g = new THREE.CylinderGeometry(r1, r0, len, 20, 1, true).translate(0, len / 2, 0); return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Color(col) } }, vertexShader: 'varying float y; varying vec3 n, v; void main(){ y = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float y; varying vec3 n, v; uniform float k; uniform vec3 c; void main(){ float e = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(c * k * pow(1. - y, 2.2) * smoothstep(0., .8, e), 1.); }' })); };
export class Chase {
  constructor(eva, moon) {
    this.eva = eva; this.moon = moon; this.on = false; this.az = 0; this.el = .24; this.dist = 0; this.head = null; this.tip = 0; this.mate = null; this.fired = new Float32Array(16);
    const mk = pick => { const g = new THREE.Group(); let low = false; for (const o of eva.lm.children) { if (o.name === 'BodyBottom') low = true; if (low === pick) { const c = o.clone(); c.visible = true; g.add(c); } } return g; };
    this.ship = new THREE.Group(); this.top = mk(false); this.base = mk(true); this.ship.add(this.top, this.base); this.lost = mk(true); this.lost.visible = false; eva.g.add(this.ship, this.lost); this.ship.visible = false;
    this.jets = [...CH5, ...CH6].map(n => { const m = plume(1.5, .06, .42, 0xbfd4ff), [x, z] = AT[n[0]], d = new THREE.Vector3(...OUT[n[1]]); m.position.set(x, 4.62, z).addScaledVector(d, .3); m.quaternion.setFromUnitVectors(UP, d); m.visible = false; this.ship.add(m); return m; });
    this.dps = plume(7, .7, 2.6, 0xffd9b0); this.dps.position.set(0, .62, 0); this.dps.rotation.x = Math.PI; this.aps = plume(5, .36, 1.7, 0xffd9b0); this.aps.position.set(0, 3.2, 0); this.aps.rotation.x = Math.PI; this.ship.add(this.dps, this.aps);
  }
  /** Remembers every jet that fired since the last picture; most pulses are far shorter than a frame. */
  note(sim) { const a = sim.agc.ch, w = a[5] & 255 | (a[6] & 255) << 8; if (w) for (let i = 0; i < 16; i++) if (w >> i & 1) this.fired[i] = 1; }
  set(on) { this.on = on; this.head = null; this.ship.visible = on; if (!on) { this.lost.visible = false; this.lost.t = 0; this.eva.sun.intensity = 5.2; this.eva.lm.visible = true; } }
  drag(dx, dy) { this.az = wrap(this.az - dx * .0065); this.el = Math.max(-.5, Math.min(1.5, this.el + dy * .005)); }
  zoom(k) { this.dist = Math.max(11, Math.min(160, (this.dist || this.first()) * k)); }
  first() { return innerHeight > innerWidth ? 31 : 23; }
  /** `q`, `p`: attitude and centre of mass as drawn from the cabin. `st`: sim.status(). `lit`: 0 in the Moon's shadow. */
  frame(sim, q, p, st, lit, now = performance.now()) {
    const dt = Math.min(.1, (now - (this.was || now)) / 1000), ship = this.ship, eva = this.eva; this.was = now; ship.quaternion.copy(q); ship.position.set(0, -3.6, 0).applyQuaternion(q).add(p); this.base.visible = !sim.staged;
    // Eagle's own descent stage, left on the Moon or dropped in an abort
    eva.lm.visible = !!sim.lifted && !!eva.q; eva.flag.visible = !!eva.flagUp; eva.prints.visible = !!eva.np; this.drop(sim, q, p, st);
    eva.sun.intensity = 5.2 * lit; eva.sun.target.position.copy(p); eva.sun.position.copy(p).addScaledVector(this.moon.u.uSun.value, 30);
    for (let i = 0; i < 16; i++) { const f = this.fired[i], m = this.jets[i]; m.visible = f > .03; m.material.uniforms.k.value = f * .5; m.scale.setScalar(.75 + .25 * f); this.fired[i] = f * Math.exp(-dt / .07); }
    const e = sim.engine ? sim.thr : 0; this.dps.visible = e > 0 && !sim.staged; this.dps.material.uniforms.k.value = .05 + .16 * e; this.aps.visible = e > 0 && !!sim.staged; this.aps.material.uniforms.k.value = .16;
    // behind: where the windows face when that is level enough (so the stick matches the picture), otherwise along the flight path
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q), flat = Math.hypot(f.x, f.z), fast = Math.hypot(st.ve, st.vn) > 3; this.nose = flat > (this.nose ? .5 : .65) || !fast; const M = this.mate, far = M?.length(); const want = M ? Math.atan2(M.x, -M.z) : this.nose ? Math.atan2(f.x, -f.z) : Math.atan2(st.ve, st.vn); this.head = this.head === null ? want : wrap(this.head + wrap(want - this.head) * (1 - Math.exp(-dt / .9)));
    this.tip += ((M ? -Math.asin(M.y / far) : 0) - this.tip) * (1 - Math.exp(-dt / .9)); // beside Columbia the camera looks past Eagle toward her
    const el = Math.max(-1.45, Math.min(1.5, this.el + this.tip)), a = this.head + this.az, d = this.dist || this.first(), c = this.moon.cam, look = p.clone(); look.y -= .3; c.position.set(look.x - Math.sin(a) * Math.cos(el) * d, look.y + Math.sin(el) * d, look.z + Math.cos(a) * Math.cos(el) * d);
    if (st.alt < 400) { const g = Moon.at(c.position.x, -c.position.z, this.moon.height(c.position.x, -c.position.z) + 1.3); if (c.position.y < g[1]) c.position.y = g[1]; } // never under the ground
    c.up.copy(UP); c.lookAt(look); c.fov = 46;
  }
  lens() { const c = this.moon.cam; c.near = .8; c.updateProjectionMatrix(); }
  /** After an abort the descent stage coasts away under the Moon's gravity. */
  drop(sim, q, p, st) {
    const L = this.lost; if (!sim.staged || sim.lifted) { L.visible = false; L.t = 0; return; } const age = sim.t - sim.stagedAt;
    if (!L.t && age < 3) { L.t = sim.t; L.quaternion.copy(q); L.position.copy(this.ship.position); L.v = new THREE.Vector3(st.ve, st.vv, -st.vn).addScaledVector(UP.clone().applyQuaternion(q), -.6); L.visible = true; } // GUESS: pushed apart at 0.6 m/s
    if (!L.visible) return; const dt = Math.min(5, sim.t - L.t); L.t = sim.t; L.v.y -= 1.62 * dt; L.position.addScaledVector(L.v, dt); if (age > 90 || L.position.distanceTo(p) > 4000 || st.alt < 3000 && L.position.y < Moon.at(L.position.x, -L.position.z, this.moon.height(L.position.x, -L.position.z))[1]) L.visible = false;
  }
}
