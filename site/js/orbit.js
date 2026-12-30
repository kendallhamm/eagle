// SPDX-License-Identifier: GPL-2.0-or-later
// What the windows show in orbit: the whole Moon (LROC WAC mosaic) and Columbia (NASSP model, GPL-2.0). Columbia is drawn in its own scene centred on Eagle, so it stays steady at any distance.
import * as THREE from 'three';
let made = null;
/** Columbia's model, loaded once and shared. */
export const columbiaModel = (base = 'lm/') => made ||= buildCsm(base).catch(e => { made = null; throw e; });
/** Forgets the model, so its memory can be reused; the next call loads it again. */
export const columbiaAway = () => { made = null; };
async function buildCsm(base) {
  const T = new THREE.TextureLoader();
  const [P, buf] = await Promise.all([fetch(base + 'csm.json').then(r => r.json()), fetch(base + 'csm.bin').then(r => r.arrayBuffer())]), n = P.nv, pos = new Float32Array(buf, 0, n * 3), uv = new Float32Array(buf, n * 12, n * 2), nor = new Int16Array(buf, n * 20, n * 3), idx = new Uint32Array(buf, n * 26 + (n % 2 ? 2 : 0), P.ni);
  const tex = await Promise.all(P.tex.map(async t => { if (!P.have.includes(t)) return null; const x = await T.loadAsync(`${base}tex/c_${t}.webp`); x.flipY = false; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; }));
  const c = new THREE.Group(), mats = {};
  for (const p of P.parts) {
    const cm = /^(CM|Hatch)/.test(p.n), bell = /SPS/.test(p.n), k = [p.t, p.c, cm, bell].join(), mat = mats[k] ||= new THREE.MeshStandardMaterial({ map: p.t >= 0 ? tex[p.t] : null, color: new THREE.Color(...p.c.slice(0, 3)), roughness: cm ? .34 : bell ? .5 : .46, metalness: cm ? .5 : bell ? .5 : .35, side: THREE.DoubleSide });
    const o = new THREE.BufferGeometry(), [a, l] = p.v; o.setAttribute('position', new THREE.BufferAttribute(pos.subarray(a * 3, (a + l) * 3), 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(a * 2, (a + l) * 2), 2)); o.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(a * 3, (a + l) * 3), 3, true)); o.setIndex(new THREE.BufferAttribute(idx.subarray(p.i[0], p.i[0] + p.i[1]), 1)); const q = new THREE.Mesh(o, mat); q.name = p.n; q.castShadow = q.receiveShadow = true; c.add(q);
  }
  return c;
}
export class Orbit {
  constructor(moon, renderer) { this.moon = moon; this.R = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .3, 2e4); this.on = false; }
  async load(base = 'lm/') {
    const T = new THREE.TextureLoader(), gt = await T.loadAsync('moon/globe.webp'); gt.wrapS = THREE.RepeatWrapping; gt.anisotropy = 8;
    const m = this.moon.mat(gt, [-180, -90, 180, 90], 0, 0); m.vertexShader = m.vertexShader.replace('vN = normal;', 'vN = normalize(position + vec3(0., 1735470., 0.));').replace('vS = sv;', 'vS = 1.;'); // round Moon: craters laid out in longitude and latitude, shading from the sphere itself
    m.uniforms.uGain = { value: 1.55 };
    m.fragmentShader = m.fragmentShader.replace('vec2 en = vec2(vW.x, -vW.z);', 'vec2 en = vLL.yx * 30290.;').replace('if (uv.x > 0. && uv.x < 1. &&', 'uv.x = fract(uv.x); if (').replace('texture2D(uMap, uv).r * 255.', 'texture2D(uMap, uv, -.5).r * 255. * .92 + 14.');
    const g = new THREE.SphereGeometry(1735470 - 4200, 256, 128); g.translate(0, -1735470, 0); this.globe = new THREE.Mesh(g, m); this.globe.frustumCulled = false; this.globe.visible = false; this.globe.renderOrder = -.5; this.moon.scene.add(this.globe);
    // a sharper strip along the flight path, 12 degrees either side of the equator
    const [slat, slon] = this.moon.m.site, D = Math.PI / 180, Rm = 1735470; this.bands = await Promise.all([0, 1, 2, 3].map(async i => { const t = await T.loadAsync(`moon/band${i}.webp`), lo = -180 + 90 * i, b = m.clone(); t.anisotropy = 8; for (const k of ['uSun', 'uCam', 'uSite']) b.uniforms[k] = m.uniforms[k]; b.uniforms.uMap = { value: t }; b.uniforms.uBox = { value: new THREE.Vector4(lo, -12, lo + 90, 12) }; b.fragmentShader = b.fragmentShader.replace('uv.x = fract(uv.x);', 'uv.x = fract(uv.x * .25) * 4.; if (uv.x > 1.5) uv.x -= 4.; uv = clamp(uv, .0004, .9996);'); const n0 = this.moon.scene.children.length; this.moon.patch(90, 24, (x, y) => [(lo + x - slon) * D * Rm, (12 - y - slat) * D * Rm, -3300], b); const o = this.moon.scene.children[n0]; o.visible = false; o.frustumCulled = false; return o; }));
    this.csm = (await columbiaModel(base)).clone(); this.scene.add(this.csm);
    const s = this.sun = new THREE.DirectionalLight(0xfff6ea, 5.2); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 60 }); s.shadow.bias = -.0006; s.shadow.normalBias = .015; this.scene.add(s, s.target);
    this.shine = new THREE.DirectionalLight(0xcfc8bc, .5); this.scene.add(this.shine, this.shine.target);
    // what its metal reflects: black sky, sunlit Moon below, the Sun
    const e = new THREE.Scene(); this.env = { up: { value: new THREE.Vector3(0, 1, 0) }, s: { value: new THREE.Vector3(1, 0, 0) }, k: { value: 1 } }; e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: this.env, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform vec3 s, up; uniform float k; void main(){ vec3 n = normalize(d); float h = dot(n, up); vec3 c = vec3(1., .97, .92) * .30 * k * smoothstep(-.28, -.36, h) + vec3(14., 13.6, 12.6) * smoothstep(.998, .9994, dot(n, s)) * smoothstep(-.36, -.30, dot(s, up)); gl_FragColor = vec4(c + .002, 1.); }' }))); this.envScene = e; return this;
  }
  /** Places Columbia `d` metres from Eagle's centre (game axes), nose toward Eagle. */
  show(v) { this.on = this.globe.visible = v; for (const b of this.bands) b.visible = v; }
  /** `still`: Columbia keeps its attitude instead of turning to face Eagle. */
  place(d, up, sun, lit, still, dock) {
    const c = this.csm, o = new THREE.Object3D(); o.position.copy(d); o.up.copy(up); o.lookAt(0, 0, 0); c.position.copy(d); if (dock) { // nose along Eagle's docking axis, turning no faster than 3 degrees a second
      o.up.copy(dock.y); o.position.set(0, 0, 0); o.lookAt(dock.turning ? d.clone().negate() : dock.x.clone().negate()); const want = o.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)); c.quaternion.rotateTowards(want, Math.max(0, Math.min(90, dock.t - (this.dt ?? dock.t))) * .052); this.dt = dock.t; this.offAxis = c.quaternion.angleTo(want); }
    else if (!still || !this.faced) c.quaternion.copy(o.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)); this.faced = true; // the model's nose is -z
    this.sun.target.position.copy(d); this.sun.position.copy(d).addScaledVector(sun, 30); this.sun.intensity = lit ? 5.2 : 0; const day = Math.max(0, Math.min(1, up.dot(sun) * 4 + .25)); this.shine.target.position.copy(d); this.shine.position.copy(d).addScaledVector(up, -20); this.shine.intensity = 1.5 * day + .015;
    if (!this.envAt || this.envAt.angleTo(up) > .12 || this.envLit !== lit) { this.envAt = up.clone(); this.envLit = lit; this.env.up.value.copy(up); this.env.s.value.copy(sun); if (!lit) this.env.s.value.negate(); this.env.k.value = day; this.rt?.dispose(); this.rt = (this.pm ||= new THREE.PMREMGenerator(this.R)).fromScene(this.envScene, 0, .1, 100); this.scene.environment = this.rt.texture; }
  }
}
