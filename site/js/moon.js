// SPDX-License-Identifier: GPL-2.0-or-later
// The Moon outside: LROC 2 m stereo terrain at Tranquility Base, SLDEM2015 beyond it, LROC WAC imagery. Frame: x east, y up, z south, origin at the computer's landing site.
import * as THREE from 'three';
import { soil, field, boot, block, PRINT, SLOPE, HORIZ } from './moon_ground.js';
const R = 1737400 - 1930, D = Math.PI / 180;
const VS = `attribute float sv; varying vec3 vW, vN; varying vec2 vLL; varying float vS; uniform vec2 uSite;
#ifdef PRINT
varying vec2 vP; varying vec4 vAx;
#endif
void main(){ vec3 P = position; vN = normal; vS = sv;
#ifdef PRINT
  P = (instanceMatrix * vec4(position, 1.)).xyz; vN = instanceMatrix[1].xyz; vAx = vec4(instanceMatrix[0].xz, instanceMatrix[2].xz); vP = position.xz;
#endif
  vW = P; vec3 q = P + vec3(0., ${R.toFixed(1)}, 0.); float l = length(q); float n = asin(-q.z / l), e = atan(q.x, q.y); vLL = uSite + degrees(vec2(n, e)); gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.); }`;
const NOISE = `float h2(vec2 p){ p = fract(p * vec2(.1031, .1030) + .37); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
`;
// Blown dust: with no air to hold it up it leaves the engine as a thin sheet, a few degrees above the ground and very fast. The view ray is
// sampled at three heights inside the sheet, so streaks slide over one another and hide the ground more at shallow angles, as in the 1969 film.
const DUST = `vec3 dust(vec3 col, vec3 w, vec3 V, float sh, float ph){
  float up = max(V.y, .035), T = 1., tone = 0.; vec2 q = vec2(w.x, -w.z) - uFoot; float r0 = length(q); if (r0 > 420.) return col;
  for (int i = 0; i < 3; i++) { float k = i == 0 ? .12 : i == 1 ? .42 : .85, H = .10 + r0 * .035; vec2 d = q + vec2(V.x, -V.z) * min(k * H / up, r0 * .7); float r = length(d), th = atan(d.y, -d.x), f = float(i);
    float s = ns(vec2(th * 21. + f * 7., r * .045 - uDustT * 2.1)) * .5 + ns(vec2(th * 58. + f * 3., r * .07 - uDustT * 3.4)) * .3 + ns(vec2(th * 150. + f, r * .16 - uDustT * 7.)) * .2, puls = .75 + .5 * ns(vec2(r * .09 - uDustT * 4.2, f * 9. + floor(th * 1.5)));
    float n = smoothstep(.22, .85, s) * puls * smoothstep(.8, 3., r) * smoothstep(uClear, uClear + 18., r + .01) / (1. + r * .05) * exp(-r / 130.); float t = uDust * 6.5 * n * min(H / up, 9.) * .33, a = 1. - exp(-t); tone += T * a * (.86 + .28 * s); T *= 1. - a; }
  return col * T + vec3(1.03, 1., .95) * tone * .085 * ph * uGain * (.012 + .988 * sh); }`;
// Shadows thrown on the ground by Eagle, the walker and the flag, worked out ray by ray; each is skipped unless the sun ray passes close by.
const CAST = `uniform vec3 uSun, uLM; uniform vec4 uMe, uFlag; uniform vec3 uMeA;
// how much of the Sun a slanted strut hides: closest approach of the sun ray to segment a-b of radius r
float seg(vec3 p, vec3 a, vec3 b, float r){ vec3 u = uSun, v = b - a, w = p - a; float B = dot(u, v), c = dot(v, v), d = dot(u, w), e = dot(v, w), D = c - B * B, t = clamp((e - B * d) / max(D, 1e-4), 0., 1.), s = max(0., B * t - d); float q = length(w + u * s - v * t), k = .006 + s * .0046; return s <= 0. ? 0. : 1. - smoothstep(r - k, r + k, q); }
float eagle(vec3 w){ vec3 p = w - uLM, c = p - vec3(0., 3.5, 0.); if (dot(p, p) > 6400. || length(c - uSun * dot(c, uSun)) > 6.4) return 0.; float s = max(seg(p, vec3(0., 1.75, 0.), vec3(0., 2.5, 0.), 2.05), max(seg(p, vec3(-.7, 4.3, 0.), vec3(.7, 4.3, 0.), 1.25), seg(p, vec3(.2, 5.2, 0.), vec3(.9, 5.2, 0.), .8))); s = max(s, seg(p, vec3(0., .75, 0.), vec3(0., 1.4, 0.), .62));
  s = max(s, seg(p, vec3(.7, 5.8, .4), vec3(.7, 6.9, .4), .06)); for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec3 d = vec3(cos(a), 0., sin(a)); s = max(s, max(seg(p, d * 2.1 + vec3(0., 2.9, 0.), d * 4.4 + vec3(0., .12, 0.), .11), max(seg(p, d * 4.4 + vec3(0., .02, 0.), d * 4.4 + vec3(0., .14, 0.), .47), seg(p, d * 1.9 + vec3(0., 1.4, 0.), d * 3.7 + vec3(0., 1.0, 0.), .06)))); vec3 g = vec3(cos(a + .785), 0., sin(a + .785)); s = max(s, seg(p, g * 1.9 + vec3(0., 4.35, 0.), g * 2.5 + vec3(0., 4.35, 0.), .22)); } return s; }
// the walker: legs, body, backpack, helmet and arms, turned to face the way you look
float me(vec3 w){ if (uMe.w <= 0.) return 0.; vec3 p = w - uMe.xyz, c = p - vec3(0., .95, 0.); if (length(c - uSun * dot(c, uSun)) > 1.2) return 0.; vec3 f = vec3(uMeA.x, 0., uMeA.y), r = vec3(-f.z, 0., f.x), y = vec3(0., 1., 0.), l = f * uMeA.z;
  float s = max(seg(p, r * .19 + l + y * .04, r * .11 + y * .86, .125), seg(p, -r * .19 - l + y * .04, -r * .11 + y * .86, .125)); s = max(s, max(seg(p, y * .98, y * 1.36, .235), seg(p, -f * .27 + y * 1.0, -f * .27 + y * 1.5, .19))); s = max(s, seg(p, y * 1.66, y * 1.74, .165));
  return max(s, max(max(seg(p, r * .27 + y * 1.42, r * .42 - l * .5 + y * 1.12, .09), seg(p, r * .42 - l * .5 + y * 1.12, r * .36 + f * .2 + y * .92, .075)), max(seg(p, -r * .27 + y * 1.42, -r * .42 + l * .5 + y * 1.12, .09), seg(p, -r * .42 + l * .5 + y * 1.12, -r * .36 + f * .2 + y * .92, .075)))); }
float flag(vec3 w){ if (uFlag.w > 9.) return 0.; vec3 p = w - uFlag.xyz, c = p - vec3(0., 1.1, 0.); if (length(c - uSun * dot(c, uSun)) > 2.) return 0.; vec3 x = vec3(cos(uFlag.w), 0., -sin(uFlag.w)), z = vec3(-x.z, 0., x.x); float t = -dot(p, z) / dot(uSun, z), k = .008 + abs(t) * .004; vec3 h = p + uSun * t; float a = dot(h, x); vec2 q = smoothstep(vec2(-k), vec2(k), vec2(a, h.y - 1.16)) * smoothstep(vec2(-k), vec2(k), vec2(1.53 - a, 2.08 - h.y)); return max(t > 0. ? q.x * q.y : 0., seg(p, vec3(0.), vec3(0., 2.1, 0.), .014)); }
`;
const FS = `precision highp float; varying vec3 vW, vN; varying vec2 vLL; varying float vS; uniform vec3 uCam; uniform sampler2D uMap, uSoil, uField; uniform vec4 uBox; uniform vec4 uHole; uniform float uGain, uDust, uDustT, uClear; uniform vec2 uFoot; uniform vec4 uMark; uniform vec3 uMarkC; uniform sampler2D uRock, uRock2; uniform vec4 uRockBox, uRock2Box;
${CAST}${NOISE}${DUST}
#ifdef PRINT
varying vec2 vP; varying vec4 vAx; uniform sampler2D uBoot;
float bz(vec2 p){ return texture2D(uBoot, p / vec2(${PRINT[0]}, ${PRINT[1]}) + .5).r * ${PRINT[2]}; }
#endif
void main(){
  vec2 en = vec2(vW.x, -vW.z); if (uHole.x > 0. && abs(en.x) < uHole.x && abs(en.y) < uHole.x) discard;
  float dist = length(vW - uCam); vec3 up = normalize(vW + vec3(0., ${R.toFixed(1)}, 0.)), N = normalize(vN), Vv = normalize(uCam - vW);
  vec2 uv = (vLL.yx - uBox.xy) / (uBox.zw - uBox.xy); float w = 42.; if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) w = texture2D(uMap, uv).r * 255.;
  w = max(6., 42. + (w - 42.) * (DETAIL > 0 ? 1. : 1.9)); float alb = .115 * (w / 42.) * (.86 + .28 * ns(en * .013) * ns(en * .11 + 3.));
  // relief finer than the survey: each map holds a slope, how steep the Sun must be to light the spot, and a tint. Coarse first, so the
  // ground's tilt lengthens or shortens the finer shadows.
  float sT = dot(N, uSun) * 1.02, sh = smoothstep(.0, .06, dot(up, uSun)) * vS, big = sh, k; vec2 g = vec2(0.), s; vec4 t; // big: only the shadows large enough to fall on blown dust
#define LAYER(S, OFF, A, K) t = texture2D(uField, vW.xz / S + OFF); s = (t.rg - .5) * ${SLOPE.toFixed(2)} * A; k = K; sh *= smoothstep(t.b * ${HORIZ.toFixed(2)} * A - k, t.b * ${HORIZ.toFixed(2)} * A + k, sT); sT -= s.x; g += s; alb *= .5 + t.a;
#if DETAIL == 0
  LAYER(9100., .31, .8, .12) LAYER(2300., .77, .8, .12)
#else
  float fine = 1.;
#if DETAIL == 1
  float far = .8 * smoothstep(1000., 2400., max(abs(en.x), abs(en.y))); LAYER(811., .13, far, .1)
#endif
  LAYER(197., .57, .75, clamp(dist * 1.5e-4, .03, .12)) LAYER(53., .0, .88, clamp(dist * 6e-4, .025, .14))
#if DETAIL == 2
  vec3 lm = vW - uLM; float rl = length(lm.xz);
  if (abs(lm.y) < 3. && rl < 11.) { // swept by the exhaust: loose grains gone, shallow scouring running outward from under the bell
    float q = smoothstep(11., 2.5, rl), th = atan(lm.z, lm.x), a0 = ns(vec2(th * 13., rl * .7)) + .5 * ns(vec2(th * 37., rl * 1.1 + 9.)), a1 = ns(vec2(th * 13. + .25, rl * .7)) + .5 * ns(vec2(th * 37. + .7, rl * 1.1 + 9.)); vec2 tg = vec2(-lm.z, -lm.x) / max(rl, .5); s = tg * (a1 - a0) * .42 * q * smoothstep(.3, 1.4, rl); g += s; sT -= s.x; fine = 1. - .6 * q; alb *= 1. + .10 * q; }
#endif
#ifdef PRINT
  vec4 bt = texture2D(uBoot, vP / vec2(${PRINT[0]}, ${PRINT[1]}) + .5); fine *= 1. - .85 * bt.b; vec2 su = vec2(dot(uSun.xz, vAx.xy), dot(uSun.xz, vAx.zw)); float z0 = bt.r * ${PRINT[2]}, hz = 0.; su /= length(su);
  for (int i = 1; i < 12; i++) { float d = .0045 * float(i) * (1. + .32 * float(i)); hz = max(hz, (bz(vP + su * d) - z0) / d); } vec2 gb = vec2(bz(vP + vec2(.003, 0.)) - bz(vP - vec2(.003, 0.)), bz(vP + vec2(0., .003)) - bz(vP - vec2(0., .003))) / .006; gb = clamp(gb, -1.6, 1.6); vec2 gw = gb.x * vAx.xy + gb.y * vAx.zw; sh *= smoothstep(hz - .05, hz + .05, sT); g += vec2(gw.x, -gw.y); alb *= 1. - .16 * bt.g;
#endif
#if DETAIL == 2
  vec2 dx = dFdx(vW.xz), dy = dFdy(vW.xz); if (dist < 220.) t = textureGrad(uSoil, vW.xz / 3.1, dx / 3.1, dy / 3.1); else
#endif
  t = vec4(.5, .5, SOIL_B, SOIL_A); // far off, the soil map is only its average
  fine *= .72; s = (t.rg - .5) * ${SLOPE.toFixed(2)} * fine; k = clamp(dist * .014, .07, .2); sh *= smoothstep(t.b * ${HORIZ.toFixed(2)} * fine - k, t.b * ${HORIZ.toFixed(2)} * fine + k, sT); g += s; alb *= .5 + t.a;
#endif
#if DETAIL == 2
  if (dist < 7.) { const vec2 m = vec2(1., -1.) / .87; t = textureGrad(uSoil, vW.zx * m + .37, dx.yx * m, dy.yx * m); float fz = smoothstep(7., 2., dist) * fine; g += (t.rg - .5).yx * vec2(1., -1.) * ${(SLOPE * .8).toFixed(2)} * fz; alb *= 1. + (t.a - .5) * 1.2 * fz; } // finest grain, only at your feet
  float thrown = (1. - eagle(vW)) * (1. - me(vW)) * (1. - flag(vW)); vec2 rn = (en - uRock2Box.xy) / uRock2Box.z * .5 + .5; float ed = max(abs(rn.x - .5), abs(rn.y - .5)); if (ed < .5) thrown *= 1. - .99 * texture2D(uRock2, rn).r; else { vec2 ru = (en - uRockBox.xy) / uRockBox.z * .5 + .5; if (ru.x > 0. && ru.x < 1. && ru.y > 0. && ru.y < 1.) thrown *= 1. - .95 * texture2D(uRock, ru).r; }
  sh *= thrown; big *= thrown;
#endif
  N = normalize(N + vec3(-g.x, 0., g.y));
  float mu0 = max(0., dot(N, uSun)), mu = .10 + .55 * max(0., dot(N, Vv)), a = acos(clamp(dot(uSun, Vv), -1., 1.));
  float ph = exp(-a * .55) * 1.05 + .36 * exp(-a / .16) + .38 * exp(-a / .045); // brightening toward the anti-solar point: the halo round your own shadow
  float I = alb * 2. * mu0 / (mu0 + mu) * ph * sh;
  vec3 col = vec3(1.03, 1., .955) * I * uGain + vec3(.95, .97, 1.) * alb * (.021 + .012 * N.x + .010 * dot(N, Vv)) * uGain;
  if (uDust > 0.) col = dust(col, vW, Vv, big, ph);
  // assisted flying: a ring round the place Eagle will come down
  if (uMark.w > 0.) { float r = length(en - uMark.xy), R0 = max(uMark.z, dist * .03), k = max(.22, dist * .0042), l = 1. - smoothstep(k, k * 1.7, abs(r - R0)); col = mix(col, uMarkC, uMark.w * max(l * .9, (1. - step(R0, r)) * .14)); }
#ifdef PRINT
  gl_FragColor = vec4(col, smoothstep(0., .35, bt.g));
#else
  gl_FragColor = vec4(col, 1.);
#endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Rocks: a broken block with fine pitting, dusty where it meets the soil. NEAR adds the shadows of Eagle, the walker and the flag.
const RV = `attribute float aTop; varying float vL, vH; varying vec3 vN, vW, vO; uniform vec3 uCam; uniform float uNear; void main(){ vec4 w = instanceMatrix * vec4(position, 1.); vec3 c = instanceMatrix[3].xyz; vW = w.xyz; vL = w.y + dot(w.xz, w.xz) / 3470940. - aTop; vO = position; vN = mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz))); float z = length(instanceMatrix[2].xyz); vH = (w.y - c.y) / z + SINK; gl_Position = projectionMatrix * viewMatrix * w;
#if NEAR == 1
  if (distance(c, uCam) >= uNear) gl_Position = vec4(2., 2., 2., 1.);
#elif NEAR == 0
  if (distance(c, uCam) < uNear) gl_Position = vec4(2., 2., 2., 1.);
#endif
}`.replace('SINK', '.10');
const RF = `precision highp float; varying float vL, vH; varying vec3 vN, vW, vO; uniform vec3 uCam; uniform vec2 uFoot; uniform float uGain, uDust, uDustT, uClear; ${CAST}${NOISE}${DUST}
float h3(vec3 p){ p = fract(p * .3183 + vec3(.71, .113, .419)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec4 n3(vec3 x){ vec3 p = floor(x), w = fract(x), u = w * w * (3. - 2. * w), d = 6. * w * (1. - w); float a = h3(p), b = h3(p + vec3(1, 0, 0)), c = h3(p + vec3(0, 1, 0)), e = h3(p + vec3(1, 1, 0)), f = h3(p + vec3(0, 0, 1)), g = h3(p + vec3(1, 0, 1)), h = h3(p + vec3(0, 1, 1)), i = h3(p + vec3(1, 1, 1));
  float k1 = b - a, k2 = c - a, k3 = f - a, k4 = a - b - c + e, k5 = a - c - f + h, k6 = a - b - f + g, k7 = -a + b + c - e + f - g - h + i; return vec4(d * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y), a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z); }
void main(){ vec4 q = n3(vO * 9. + 3.), r = n3(vO * 27. + 11.); vec3 N = normalize(vN), Fn = normalize(cross(dFdx(vW), dFdy(vW)));
#if NEAR != 1
  N = normalize(mix(N, Fn * sign(dot(Fn, N)), .55));
#endif
  float dirt = 1. - smoothstep(.0, .13, vH + (q.w - .5) * .16); dirt = max(dirt, .55 * smoothstep(.72, .97, N.y + (q.w - .5) * .5));
  N = normalize(N - (q.xyz * .14 + r.xyz * .20) * (1. - .5 * dirt)); vec3 V = normalize(uCam - vW); N = normalize(mix(N, vec3(0., 1., 0.), .35 * (1. - smoothstep(.0, .12, vH))));
  float m = max(0., dot(N, uSun)), v = .12 + .55 * max(0., dot(N, V)), a = acos(clamp(dot(uSun, V), -1., 1.)), ph = exp(-a * .55) * 1.05 + .2 * exp(-a / .12), sh = smoothstep(-.15, .25, vL) * smoothstep(-.02, .06, dot(normalize(vN), uSun)), alb = mix(.100 * (.70 + .6 * r.w) * (.8 + .4 * q.w), .10, dirt);
#if NEAR > 0
  sh *= (1. - eagle(vW)) * (1. - me(vW)) * (1. - flag(vW));
#endif
  vec3 col = vec3(1.02, 1., .965) * alb * 2. * m / (m + v) * ph * sh * uGain + vec3(.95, .97, 1.) * alb * (.026 + .012 * N.x) * uGain; if (uDust > 0.) { float hid = clamp(1. - vH * 1.2, 0., 1.); col = mix(col, dust(col, vW, V, sh, exp(-a * .55) * 1.05), hid); } gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const STONES = 900, NEAR = 40;
export class Moon {
  constructor() { this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .5, 9e5); this.u = { uSun: { value: new THREE.Vector3(.98, .187, -.034).normalize() }, uCam: { value: new THREE.Vector3() }, uSite: { value: new THREE.Vector2() }, uGain: { value: 3.4 }, uDust: { value: 0 }, uDustT: { value: 0 }, uClear: { value: 0 }, uFoot: { value: new THREE.Vector2() }, uLM: { value: new THREE.Vector3(0, 1e6, 0) }, uMark: { value: new THREE.Vector4() }, uMarkC: { value: new THREE.Vector3() }, uMe: { value: new THREE.Vector4() }, uMeA: { value: new THREE.Vector3() }, uFlag: { value: new THREE.Vector4(0, 0, 0, 10) }, uSoil: { value: soil() }, uField: { value: field() }, uNear: { value: 0 }, uRock2: { value: null }, uRock2Box: { value: new THREE.Vector4(1e7, 0, 1, 0) }, uRock: { value: null }, uRockBox: { value: new THREE.Vector4(108, -27, 380, 0) } }; }
  mat(map, box, hole, detail, more = {}) { return new THREE.ShaderMaterial({ defines: { DETAIL: detail, SOIL_B: this.u.uSoil.value.mean[0], SOIL_A: this.u.uSoil.value.mean[1], ...more }, vertexShader: VS, fragmentShader: FS, uniforms: { ...this.u, uMap: { value: map }, uBox: { value: new THREE.Vector4(...box) }, uHole: { value: new THREE.Vector4(hole, 0, 0, 0) } } }); }
  static at(e, n, h) { const a = e / R, b = n / R, c = Math.cos(b), r = R + h; return [r * c * Math.sin(a), r * c * Math.cos(a) - R, -r * Math.sin(b)]; }
  async load(base = 'moon/') {
    const m = this.m = await (await fetch(base + 'moon.json')).json(); this.u.uSite.value.set(...m.site); this.lm = m.lm;
    const bin = async n => { const r = await fetch(base + n); if (!r.ok) throw new Error(n + ' ' + r.status); return new Int16Array(await r.arrayBuffer()); }, T = new THREE.TextureLoader(), tx = async n => { const t = await T.loadAsync(base + n); t.anisotropy = 8; return t; };
    const pix = async n => { const i = await createImageBitmap(await (await fetch(base + n)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const [h0, h1, h2, far, s0, s1, s2, wide, ...wac] = await Promise.all([bin('h0.bin'), bin('h1.bin'), bin('h2.bin'), bin('far.bin'), pix('h0s.webp'), pix('h1s.webp'), pix('h2s.webp'), tx('wide.webp'), tx('wac0.webp'), tx('wac1.webp'), tx('wac2.webp'), tx('wac3.webp')]);
    m.levels.forEach((l, i) => { if ([h0, h1, h2][i].length < l.n * l.n) throw new Error('h' + i + '.bin is cut short'); }); if (far.length < m.far.w * m.far.h) throw new Error('far.bin is cut short');
    this.lv = m.levels.map((l, i) => ({ ...l, a: [h0, h1, h2][i], sh: [s0, s1, s2][i], step: 2 * l.half / (l.n - 1) }));
    this.printMat = Object.assign(this.mat(wac[1], [22, -3, 30, 5], 0, 2, { PRINT: 1 }), { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); this.printMat.uniforms.uBoot = { value: boot() }; const near = this.mat(wac[1], [22, -3, 30, 5], 0, 2), midm = this.mat(wac[1], [22, -3, 30, 5], 1016, 1), outm = this.mat(wac[1], [22, -3, 30, 5], 7940, 1); this.chunks = [];
    this.level(this.lv[0], 8, near, null, [1, 2, 4, 8, 16]); this.level(this.lv[1], 16, midm, (e, n, w) => Math.abs(e) < 1024 && Math.abs(n) < 1024, [1, 2, 4, 8]); this.level(this.lv[2], 16, outm, (e, n) => Math.abs(e) < 8000 && Math.abs(n) < 8000, [1, 2, 4]);
    const F = m.far, site = m.site; for (let i = 0; i < 4; i++) { const lo = 14 + i * 8, fm = this.mat(wac[i], [lo, -3, lo + 8, 5], 31000, 0); for (let k = 0; k < 2; k++) { const st = 3, nx = Math.min(8, 45 - lo) * 64 / 2 / st | 0, ny = 128 / st | 0; this.patch(nx, ny, (x, y) => { const c = Math.min(F.w - 1, (lo - 14) * 32 + x * st), r = Math.min(F.h - 1, k * 128 + y * st); return [(14 + c / 32 - site[1]) * D * R, (5 - r / 32 - site[0]) * D * R, far[r * F.w + c] / F.s]; }, fm); } }
    const bm = this.mat(wide, [6, -12, 54, 12], 31000, 0); this.patch(96, 48, (x, y) => [(6 + x / 2 - site[1]) * D * R, (12 - y / 2 - site[0]) * D * R, -2600], bm); this.stars(await fetch(base + 'stars.bin').then(r => r.arrayBuffer())); this.rocks(); return this;
  }
  /** Ground height at e, n relative to the site, from the finest level that covers it. */
  height(e, n) { for (const l of this.lv) { const x = (e + l.half) / l.step, y = (l.half - n) / l.step; if (x < 0 || y < 0 || x >= l.n - 1 || y >= l.n - 1) continue; const i = x | 0, j = y | 0, f = x - i, g = y - j, a = l.a, k = j * l.n + i; return ((a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + l.n] * (1 - f) + a[k + l.n + 1] * f) * g) / l.s; } return 0; }
  /** Height of the finest ground exactly as drawn (two flat triangles a square), for things that must lie on it. */
  skin(e, n) { const l = this.lv[0], x = (e + l.half) / l.step, y = (l.half - n) / l.step; if (x < 0 || y < 0 || x >= l.n - 1 || y >= l.n - 1) return this.height(e, n); const i = x | 0, j = y | 0, f = x - i, g = y - j, a = l.a, k = j * l.n + i, b = a[k + l.n], c = a[k + 1]; return (f + g < 1 ? a[k] + f * (c - a[k]) + g * (b - a[k]) : a[k + l.n + 1] + (1 - f) * (b - a[k + l.n + 1]) + (1 - g) * (c - a[k + l.n + 1])) / l.s; }
  /** How Eagle settles: the plane through the ground under its four footpads. Returns the tilt to apply and the height of that plane. */
  settle(q, e, n) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q), a = Math.atan2(f.x, -f.z), P = [0, 1, 2, 3].map(i => { const t = a + i * Math.PI / 2, x = Math.sin(t) * 4.4, y = Math.cos(t) * 4.4; return [x, y, this.height(e + x, n + y)]; }), d = (p, r) => { const L = Math.hypot(P[p][0] - P[r][0], P[p][1] - P[r][1]); return [(P[p][0] - P[r][0]) / L, (P[p][1] - P[r][1]) / L, (P[p][2] - P[r][2]) / L]; }, A = d(0, 2), B = d(1, 3), gx = A[0] * A[2] + B[0] * B[2], gn = A[1] * A[2] + B[1] * B[2]; return { tilt: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-gx, 1, gn).normalize()), h: P.reduce((s, p) => s + p[2] / 4, 0) - .05 }; }
  patch(nx, ny, f, mat) { const p = new Float32Array((nx + 1) * (ny + 1) * 3), sv = new Float32Array((nx + 1) * (ny + 1)).fill(1), I = []; for (let y = 0, k = 0; y <= ny; y++) for (let x = 0; x <= nx; x++, k += 3) p.set(Moon.at(...f(x, y)), k); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('sv', new THREE.BufferAttribute(sv, 1)); g.setIndex(I); g.computeVertexNormals(); this.scene.add(new THREE.Mesh(g, mat)); }
  level(l, nc, mat, skip, strides) {
    const q = (l.n - 1) / nc; l.idx = strides.map(s => { const m = q / s, I = [], id = (x, y) => y * (q + 1) * s + x * s, S = (q + 1) * (q + 1); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const a = id(x, y), b = id(x, y + 1), c = id(x + 1, y), d = id(x + 1, y + 1); I.push(a, b, c, c, b, d); }
      const side = (a, b, sa, sb) => I.push(a, sa, b, b, sa, sb); for (let i = 0; i < m; i++) { const u = i * s, w = u + s; side(id(i + 1, 0), id(i, 0), S + w, S + u); side(id(i, m), id(i + 1, m), S + (q + 1) + u, S + (q + 1) + w); side(id(0, i), id(0, i + 1), S + 2 * (q + 1) + u, S + 2 * (q + 1) + w); side(id(m, i + 1), id(m, i), S + 3 * (q + 1) + w, S + 3 * (q + 1) + u); } return new THREE.BufferAttribute(new Uint16Array(I), 1); });
    for (let cy = 0; cy < nc; cy++) for (let cx = 0; cx < nc; cx++) {
      const w = q * l.step, e0 = -l.half + cx * w, n0 = l.half - cy * w; if (skip?.(e0 + w / 2, n0 - w / 2)) continue;
      const S = (q + 1) ** 2, N = S + 4 * (q + 1), p = new Float32Array(N * 3), nn = new Float32Array(N * 3), sv = new Float32Array(N); const H = (i, j) => l.a[Math.max(0, Math.min(l.n - 1, j)) * l.n + Math.max(0, Math.min(l.n - 1, i))] / l.s;
      const put = (k, x, y, drop) => { const i = cx * q + x, j = cy * q + y, e = -l.half + i * l.step, n = l.half - j * l.step; p.set(Moon.at(e, n, H(i, j) - drop), k * 3); const gx = (H(i + 1, j) - H(i - 1, j)) / (2 * l.step), gn = (H(i, j - 1) - H(i, j + 1)) / (2 * l.step), a = e / R, b = n / R, L = Math.hypot(gx, 1, gn); nn.set([(-gx + a) / L, 1 / L, (gn - b) / L], k * 3); sv[k] = l.sh[(j * l.n + i) * 4] / 255; };
      for (let y = 0, k = 0; y <= q; y++) for (let x = 0; x <= q; x++, k++) put(k, x, y, 0); const dr = l.step * 2.5; for (let i = 0; i <= q; i++) { put(S + i, i, 0, dr); put(S + q + 1 + i, i, q, dr); put(S + 2 * (q + 1) + i, 0, i, dr); put(S + 3 * (q + 1) + i, q, i, dr); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('sv', new THREE.BufferAttribute(sv, 1)); g.setIndex(l.idx[l.idx.length - 1]); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); this.scene.add(o); this.chunks.push({ o, l, w, lod: -1 });
    }
  }
  /** How much sun reaches the ground at e, n past the hills and crater rims: 0 to 1. */
  shade(e, n) { const l = this.lv[0], x = (e + l.half) / l.step, y = (l.half - n) / l.step; if (x < 0 || y < 0 || x >= l.n - 1 || y >= l.n - 1) return 1; const i = x | 0, j = y | 0, f = x - i, g = y - j, k = j * l.n + i, a = q => l.sh[q * 4] / 255; return (a(k) * (1 - f) + a(k + 1) * f) * (1 - g) + (a(k + l.n) * (1 - f) + a(k + l.n + 1) * f) * g; }
  /** Boulders thrown out of West crater (procedural sizes and places on the real ground), with their long shadows drawn into a map. */
  rocks() {
    const [ce, cn, half] = this.u.uRockBox.value.toArray(), N = 2048; let s = 4711; const r = () => (s = s * 16807 % 2147483647) / 2147483647, L = [];
    while (L.length < 3600) { const a = r() * 6.2832, d = 60 + 330 * r() ** 1.9, e = ce + Math.cos(a) * d, n = cn + Math.sin(a) * d, ray = .35 + .65 * Math.max(0, Math.sin(a * 3 + 1.1)) ** 2; if (Math.abs(e - ce) > half - 5 || Math.abs(n - cn) > half - 5 || r() > ray) continue; const z = Math.min(4.6, .24 * (1 - r()) ** -.52); L.push([e, n, z]); }
    const mk = near => new THREE.ShaderMaterial({ defines: { NEAR: near }, uniforms: this.u, vertexShader: RV, fragmentShader: RF }), sun = this.u.uSun.value, hz = Math.hypot(sun.x, sun.z), sx = sun.x / hz, sn = -sun.z / hz, tn = sun.y / hz, o = new THREE.Object3D(); this.sd = [sx, sn, tn];
    // how high the ground's own shadow reaches at each boulder
    this.stone = L.map(([e, n, z], k) => { let t = -1e3; for (let d = 6; d < 420; d *= 1.05) t = Math.max(t, this.height(e + sx * d, n + sn * d) - d * tn); o.position.set(...Moon.at(e, n, this.height(e, n) + z * .10)); o.rotation.set(r() * .5, r() * 6.28, r() * .5); o.scale.set(z * (.8 + .5 * r()), z * (.7 + .4 * r()), z); o.updateMatrix(); return { e, n, z, t, k: k % 3, m: o.matrix.clone() }; });
    const set = (geo, mat, cap) => { const m = new THREE.InstancedMesh(geo, mat, cap); geo.setAttribute('aTop', new THREE.InstancedBufferAttribute(new Float32Array(cap), 1)); m.frustumCulled = false; m.count = 0; this.scene.add(m); return m; }; this.fill = (m, A) => { m.count = Math.min(A.length, m.instanceMatrix.count); for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, A[i].m); m.geometry.attributes.aTop.setX(i, A[i].t); } m.instanceMatrix.needsUpdate = m.geometry.attributes.aTop.needsUpdate = true; };
    const far = mk(0), nr = mk(1), sm = mk(2); this.nearM = [0, 1, 2].map(k => { return set(block(9, k), nr, 160); }); this.farM = [0, 1, 2].map(k => [set(block(2, k), far, 1200), set(block(0, k), far, 1200)]); this.smallM = [0, 1].map(k => set(block(2, k + 5), sm, STONES));
    this.u.uRock.value = this.shadows(null, L, ce, cn, half, N); this.wide = [this.u.uRock.value, new THREE.Vector4(ce, cn, half, 0)]; this.boulders = L;
  }
  /** On foot: every rock's own outline, carried along the sunlight onto the ground, so a shadow starts at the rock's base and has the rock's shape. Rocks are { m, z, k }. */
  outlines(t, A, ce, cn, half, N, d) {
    const c = t?.image || document.createElement('canvas'), px = N / (2 * half), [sx, sn, tn] = this.sd; if (c.width !== N) c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; this.pts ||= {};
    for (const b of A) { const path = Q => { g.beginPath(); for (let i = 0; i < Q.length; i += 2) g.lineTo((Q[i] - ce + half) * px, (half - Q[i + 1] + cn) * px); g.fill(); }, kept = b.out ||= {}; if (kept[d]) { path(kept[d]); continue; } kept[d] = []; // worked out once for each rock
      const P = this.pts[[d, b.k]] ||= block(d, b.k).attributes.position.array, m = b.m.elements, z = b.z, e0 = m[12], n0 = -m[14], g0 = this.height(e0, n0), y0 = m[13] - z * .1, G = [], st = z * (z > .3 ? .5 : 1.6), far = z > .3 ? 22 : 4, qs = (this.height(e0 - sn * z, n0 + sx * z) - g0) / z; for (let i = 0; i <= far; i++) G.push(this.height(e0 - sx * st * (i - 1), n0 - sn * st * (i - 1)) - g0);
      const gr = a => { const u = Math.max(0, Math.min(far - .001, a / st + 1)), i = u | 0; return G[i] + (G[i + 1] - G[i]) * (u - i); }, H = [];
      for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], w = P[i + 2], X = m[0] * x + m[4] * y + m[8] * w, Y = m[1] * x + m[5] * y + m[9] * w + z * .1, Z = -(m[2] * x + m[6] * y + m[10] * w), a0 = -(X * sx + Z * sn), q = -X * sn + Z * sx; let a = a0, h = Y - qs * q; if (h < gr(a) - .01 * z) continue; for (let k = 0; k < 60 && h - (a - a0) * tn > gr(a) && a < st * far; k++) a += Math.max(.04 * z, (h - (a - a0) * tn - gr(a)) * 2.2); H.push([e0 - sx * a - sn * q, n0 - sn * a + sx * q]); }
      if (H.length < 3) continue; H.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), run = S => { const R = []; for (const p of S) { while (R.length > 1 && cr(R[R.length - 2], R[R.length - 1], p) <= 0) R.pop(); R.push(p); } R.pop(); return R; }; path(kept[d] = run(H).concat(run(H.reverse())).flat()); }
    if (t) { t.needsUpdate = true; return t; } t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  }
  /** Draws the long shadows of a list of [east, north, size] rocks into a map, each as long as the ground lets it be. */
  shadows(t, L, ce, cn, half, N) {
    const c = t?.image || document.createElement('canvas'), px = N / (2 * half), [sx, sn, tn] = this.sd; c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    for (const [e, n, z] of L) { const x = (e - ce + half) * px, y = (half - n + cn) * px, h0 = this.height(e, n) + z * .36; let d = 0; for (const st = z * .35; d < z * 14 && h0 - d * tn > this.height(e - sx * d, n - sn * d); d += st); const len = Math.max(z * .8, d) * px, w = z * .37 * px;
      g.save(); g.translate(x, y); g.rotate(Math.PI - .035); const q = g.createLinearGradient(0, 0, len, 0); q.addColorStop(0, '#fff'); q.addColorStop(.8, '#fff'); q.addColorStop(1, '#888'); g.fillStyle = q; g.beginPath(); const j = Math.sin(e * 91 + n * 57), k = Math.sin(e * 37 - n * 71); g.moveTo(0, -w); g.lineTo(len * (.62 + .12 * j), -w * (.80 + .1 * k)); g.lineTo(len * .97, -w * (.25 + .3 * j)); g.lineTo(len, w * (.1 + .25 * k)); g.lineTo(len * (.72 - .12 * k), w * (.78 + .1 * j)); g.lineTo(0, w); g.fill(); g.restore(); }
    if (t) { t.needsUpdate = true; return t; } t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  }
  /** Sorts the boulders by how big they look: full shape, a plain one when only a few pixels wide, none when too small to see. */
  sort(c) {
    if (this.seen && this.seen.distanceTo(c) < this.hop) return; (this.seen ||= new THREE.Vector3()).copy(c); let least = 1e9; const G = [0, 1, 2].map(() => [[], []]);
    for (const b of this.stone) { const m = b.m.elements, d = Math.hypot(m[12] - c.x, m[13] - c.y, m[14] - c.z), a = b.z / d; if (d < least) least = d; if (a > .0009) G[b.k][a > .009 ? 0 : 1].push(b); }
    this.hop = Math.max(4, least * .08); this.farM.forEach((p, k) => p.forEach((m, j) => this.fill(m, G[k][j])));
  }
  /** Rocks within reach of the camera get finer shapes; on foot, small stones and sharp shadows are added around you as well. */
  close(e, n, foot) {
    if (this.at && Math.hypot(e - this.at[0], n - this.at[1]) < (foot ? 5 : 12) && this.at[2] === foot) return; this.at = [e, n, foot]; const A = this.stone.filter(b => Math.abs(b.e - e) < NEAR + 14 && Math.abs(b.n - n) < NEAR + 14); this.nearM.forEach((m, k) => this.fill(m, A.filter(b => b.k === k))); this.u.uNear.value = NEAR;
    this.airF ||= this.u.uField.value; if (!foot) { this.u.uField.value = this.airF; this.u.uRock.value = this.wide[0]; this.u.uRockBox.value.copy(this.wide[1]); this.smallM.forEach(m => m.count = 0); this.u.uRock2Box.value.set(1e7, 0, 1, 0); return; }
    this.u.uField.value = this.footF ||= field(1024, true); const H = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, B = [[], []], S = [], o = new THREE.Object3D(), lm = this.u.uLM.value;
    for (let j = Math.floor(n) - 20; j <= n + 20; j++) for (let i = Math.floor(e) - 20; i <= e + 20; i++) { if (H(i, j, 1) > .5) continue; const x = i + H(i, j, 2), y = j + H(i, j, 3), z = Math.min(.26, .045 * (1 - H(i, j, 4)) ** -.55); if (Math.hypot(x - lm.x, y + lm.z) < 5 && z > .07) continue; const a = H(i, j, 5); o.position.set(...Moon.at(x, y, this.height(x, y) + z * .1)); o.rotation.set(a * .7, a * 41, a * 9 % .6); o.scale.set(z * (.8 + .5 * a), z * (.7 + .4 * H(i, j, 6)), z); o.updateMatrix(); B[i + j & 1].push({ m: o.matrix.clone(), t: this.shade(x, y) > .5 ? -1e3 : 1e3 }); const id = i * 65536 + j, C = this.cell ||= new Map(); if (C.size > 6000) C.clear(); let q = C.get(id); if (!q) C.set(id, q = { m: o.matrix.clone(), z, k: (i + j & 1) + 5 }); S.push(q); }
    this.smallM.forEach((m, k) => this.fill(m, B[k])); const b = this.u.uRock2Box.value; b.set(e, n, 21, 0); this.u.uRock2.value = this.outlines(this.u.uRock2.value, [...S, ...A], e, n, 21, 1536, 2);
    if (!this.wideOn || Math.hypot(e - this.wideOn[0], n - this.wideOn[1]) > 60) { this.wideOn = [e, n]; this.wideW = this.outlines(this.wideW, this.stone.filter(b => Math.abs(b.e - e) < 180 && Math.abs(b.n - n) < 180), e, n, 180, 2048, 1); } this.u.uRock.value = this.wideW; this.u.uRockBox.value.set(...this.wideOn, 180, 0);
  }
  /** The real sky: bright stars from the HYG catalogue in the computer's reference frame; aim() turns it to the landing site. */
  stars(b) { const d = new Int16Array(b), n = d.length / 5, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const m = d[i * 5 + 3] / 100, k = Math.min(1.25, Math.pow(10, -.4 * (m - .9) * .62)), t = Math.max(-.3, Math.min(1.6, d[i * 5 + 4] / 100)) - .4; for (let j = 0; j < 3; j++) p[i * 3 + j] = d[i * 5 + j] / 32767 * 8e5; c[i * 3] = k * (1 + .22 * t); c[i * 3 + 1] = k * (1 - .05 * Math.abs(t)); c[i * 3 + 2] = k * (1 - .34 * t); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.star = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true, depthWrite: false })); this.star.frustumCulled = false; this.star.renderOrder = -1; this.scene.add(this.star); }
  /** `M` turns reference axes into platform axes (REFSMMAT); `L` is the local east, north, up at the site in platform axes. */
  /** Columbia as a sunlit point: direction from the camera, or null when it is below the horizon or in shadow. */
  columbia(d, cam) { if (!this.ship) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); this.ship = new THREE.Points(g, new THREE.PointsMaterial({ size: 3.4, sizeAttenuation: false, color: 0xfffaf0, depthWrite: false })); this.ship.frustumCulled = false; this.ship.renderOrder = -1; this.scene.add(this.ship); } this.ship.visible = !!d; if (d) this.ship.position.copy(cam).addScaledVector(d, 6e5); }
  aim(M, L) { const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], c = [0, 1, 2].map(i => { const v = M.map(r => r[i]); return new THREE.Vector3(d(v, L.e), d(v, L.u), -d(v, L.n)); }); this.star.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...c)); }
  /** Call before rendering; the camera must already be placed. */
  update(alt) {
    const c = this.cam.position; this.u.uCam.value.copy(c); if (this.farM) this.sort(c); if (this.walk || alt < 60) this.close(c.x, -c.z, !!this.walk); this.star.visible = !this.walk; if (!this.walk) this.u.uMe.value.w = 0; this.walk = false; this.star.position.copy(c); this.cam.near = Math.max(.4, Math.min(400, alt * .08)); this.cam.far = 9e5; this.cam.updateProjectionMatrix();
    for (const k of this.chunks) { const b = k.o.geometry.boundingSphere, d = Math.max(1, c.distanceTo(b.center) - k.w * .7), n = Math.max(0, Math.min(k.l.idx.length - 1, Math.floor(Math.log2(d / (k.l.step * 150)) + 1))); if (n !== k.lod) { k.lod = n; k.o.geometry.setIndex(k.l.idx[n]); } }
  }
}
