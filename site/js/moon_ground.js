// SPDX-License-Identifier: GPL-2.0-or-later
// Lunar soil made once at load: two repeating relief maps (grain, clods and pebbles; small craters and fragments) with the shadows a low
// eastern Sun throws across them, and the relief of one bootprint. All procedural; no photograph is used.
import * as THREE from 'three';
export const SLOPE = 1.6, HORIZ = .8; // full range of the slope and shadow-height channels
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
/** Adds one octave of smooth gradient noise that repeats across the n x n map; `c` cells across, height `a`. */
function octave(h, n, c, a, r) {
  const gx = new Float32Array(c * c), gy = new Float32Array(c * c); for (let i = 0; i < c * c; i++) { const t = r() * 6.2832; gx[i] = Math.cos(t) * a; gy[i] = Math.sin(t) * a; }
  const I = new Int32Array(n), F = new Float32Array(n), S = new Float32Array(n); for (let i = 0; i < n; i++) { const u = (i + .5) / n * c; I[i] = u | 0; const f = F[i] = u - I[i]; S[i] = f * f * f * (f * (f * 6 - 15) + 10); }
  for (let y = 0, k = 0; y < n; y++) { const j = I[y] * c, l = (I[y] + 1) % c * c, v = F[y], t = S[y]; for (let x = 0; x < n; x++, k++) { const i = I[x], m = i + 1 === c ? 0 : i + 1, u = F[x], s = S[x], p = gx[j + i] * u + gy[j + i] * v, q = gx[j + m] * (u - 1) + gy[j + m] * v, b = gx[l + i] * u + gy[l + i] * (v - 1), d = gx[l + m] * (u - 1) + gy[l + m] * (v - 1), e = p + (q - p) * s; h[k] += e + (b + (d - b) * s - e) * t; } }
}
/** Calls f(index, distance / radius, dx, dy) for every texel within `reach` radii of a spot, wrapping at the edges. */
function spot(n, cx, cy, rad, reach, f) { const R = Math.ceil(rad * reach); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const px = Math.round(cx) + x, py = Math.round(cy) + y, dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) / rad; if (d < reach) f(((py % n + n) % n) * n + (px % n + n) % n, d, dx / rad, dy / rad); } }
/** A soft bowl with a low rounded rim. `soft` 0 is fresh, 1 is worn almost flat. */
function bowl(h, al, n, cx, cy, rad, depth, soft) { spot(n, cx, cy, rad, 2.1, (k, d) => { const w = 1 / (1 + Math.exp((d - .86) * (13 - 7 * soft))), rim = Math.exp(-(((d - 1.08) / (.2 + .14 * soft)) ** 2)); h[k] += depth * (-(1 - .62 * d * d) * w + (.24 - .1 * soft) * rim); al[k] += (1 - soft) * .05 * rim; }); }
/** A clod or stone standing part way out of the soil: lumpy outline, steep sides, flattish top. */
function lump(h, al, n, cx, cy, rad, tall, r, light) { const a = r() * 6.28, b = r() * 6.28, st = .7 + r() * .5, c = Math.cos(b), s = Math.sin(b), tx = (r() - .5) * .8, ty = (r() - .5) * .8; spot(n, cx, cy, rad, 1.5, (k, d, x, y) => { const u = (x * c + y * s) * st, v = (y * c - x * s) / st, q = Math.hypot(u, v) * (1 + .16 * Math.sin(Math.atan2(v, u) * 3 + a) + .08 * Math.sin(Math.atan2(v, u) * 7 + b)); if (q < 1) { const e = Math.min(1, (1 - q) * 2.6); h[k] = Math.max(h[k], h[k] * .4 + tall * (e * (2 - e)) * (1 + tx * x + ty * y)); al[k] += light * Math.min(1, e * 2); } }); }
function pack(h, al, n, size, reach) {
  const px = size / n, D = new Uint8Array(n * n * 4), steps = []; for (let d = 1; d < reach / px; d = Math.max(d + 1, Math.round(d * 1.17))) steps.push(d);
  const row = new Float32Array(n * 3), W = steps.map(d => 1 / (d * px)), K = steps.length, b8 = v => v < 0 ? 0 : v > 255 ? 255 : v + .5 | 0;
  // The Sun stands due east (2 degrees off is ignored): how steep must it be to reach each point past everything in the way?
  for (let y = 0; y < n; y++) { const o = y * n, up = ((y + n - 1) % n) * n, dn = ((y + 1) % n) * n; for (let i = 0; i < n * 3; i++) row[i] = h[o + i % n]; for (let x = 0; x < n; x++) { const z = row[x]; let t = 0; for (let i = 0; i < K; i++) { const q = (row[x + steps[i]] - z) * W[i]; if (q > t) t = q; }
    const k = (o + x) * 4; D[k] = b8((.5 + (row[x + 1] - row[(x + n - 1) % n]) / (2 * px) / SLOPE) * 255); D[k + 1] = b8((.5 + (h[up + x] - h[dn + x]) / (2 * px) / SLOPE) * 255); D[k + 2] = b8(t / HORIZ * 255); D[k + 3] = b8((.5 + al[o + x]) * 255); } }
  // row 0 of a data texture is v = 0, so north is flipped to match: the caller samples with v growing southward
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; let b = 0, a = 0; for (let i = 0; i < D.length; i += 4) { b += D[i + 2]; a += D[i + 3]; } t.mean = [b, a].map(v => (v / (n * n) / 255).toFixed(4)); return t;
}
/** Soil within reach of your boots: 3.1 m across. */
export function soil(n = 1024) {
  const S = 3.1, m = n / S, h = new Float32Array(n * n), al = new Float32Array(n * n), r = rng(1969);
  octave(h, n, 5, .034, r); octave(h, n, 12, .022, r); octave(h, n, 25, .0155, r); octave(h, n, 53, .0105, r); octave(h, n, 97, .0062, r); octave(h, n, 171, .0030, r); octave(al, n, 7, .13, r); octave(al, n, 23, .10, r); octave(al, n, 90, .12, r);
  for (let i = 0; i < 70; i++) { const R = .018 * (1 - r() * .97) ** -.55; bowl(h, al, n, r() * n, r() * n, Math.min(.13, R) * m, Math.min(.13, R) * .34, .25 + r() * .6); }
  for (let i = 0; i < 1300; i++) { const R = Math.min(.034, .0042 * (1 - r()) ** -.5), stone = r() < .22; lump(h, al, n, r() * n, r() * n, R * m, R * (stone ? .9 : .5), r, stone ? .16 : .01); }
  return pack(h, al, n, S, .5);
}
/** Ground at the scale of a room: 53 m across. Also used stretched, for bigger craters. */
export function field(n = 1024, foot = false) { // on foot the bumps are low: real stones stand there, and a tall soft bump would throw a stone's shadow with no stone
  const S = 53, m = n / S, h = new Float32Array(n * n), al = new Float32Array(n * n), r = rng(41);
  octave(h, n, 4, .26, r); octave(h, n, 9, .13, r); octave(h, n, 21, .075, r); octave(h, n, 47, .046, r); octave(h, n, 103, .028, r); octave(h, n, 221, .016, r); octave(al, n, 5, .12, r); octave(al, n, 13, .10, r); octave(al, n, 47, .10, r);
  for (let i = 0; i < 900; i++) { const R = Math.min(4.2, .17 * (1 - r()) ** -.56), soft = Math.min(1, .2 + r() * .95); bowl(h, al, n, r() * n, r() * n, R * m, R * (.24 - .17 * soft), soft); }
  for (let i = 0; i < 900; i++) { const R = Math.min(.24, .055 * (1 - r()) ** -.45); lump(h, al, n, r() * n, r() * n, Math.max(1.1, R * m), R * (foot ? .16 : .8), r, .08); }
  return pack(h, al, n, S, 9);
}
/** One left bootprint, .32 by .52 m, toe at the top. Red: height, from -3.4 cm (0) to +1.7 cm (1). Green: how disturbed the soil is. */
export const PRINT = [.32, .52, .051, .034];
export function boot() {
  const W = 160, H = 256, h = new Float32Array(256 * 256), D = new Uint8Array(W * H * 4), r = rng(7), q = 256; for (const [c, a] of [[9, .006], [19, .0055], [41, .004], [83, .002]]) octave(h, q, c, a, r);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (x + .5) / W * PRINT[0] - .16, Y = .26 - (y + .5) / H * PRINT[1], t = (Y + .165) / .33, nz = h[y * q + x], wob = nz * .55; // t: 0 heel, 1 toe
    const mid = .010 * Math.sin(Math.max(0, Math.min(1, t)) * 3.1), half = t < 0 || t > 1 ? 0 : (.056 + .021 * Math.min(1, Math.max(0, (t - .30) / .32)) ** 1.2 - .004 * Math.exp(-(((t - .36) / .12) ** 2))), cap = t < .16 ? Math.sqrt(Math.max(0, 1 - ((.16 - t) / .16) ** 2)) : t > .76 ? Math.sqrt(Math.max(0, 1 - ((t - .76) / .24) ** 2)) : 1;
    const ell = half * cap - Math.abs(X - mid), out = t < 0 ? Math.hypot(X, Y + .165) : t > 1 ? Math.hypot(X, Y - .165) : -ell, inn = Math.max(0, Math.min(1, (ell + wob * .6) / .0045)); // inside the sole
    const bar = (Y + .165) / .0305, f = bar - Math.floor(bar), rib = Math.max(0, Math.min(1, (.5 - Math.abs(f - .5)) * 9 - 2.0)) * (ell > .007 ? 1 : 0); // soil squeezed up between the sole's cross bars
    const near = Math.exp(-Math.max(0, out) / .022), lip = Math.exp(-(((Math.max(0, out) - .012) / .012) ** 2)); let z = (1 - inn) * (lip * (.006 + nz * 1.1) + nz * near * 1.1) + inn * (-.029 + .011 * rib + nz * .16);
    const far = Math.max(0, 1 - Math.max(Math.abs(X) / .155, Math.abs(Y) / .255)), k = (y * W + x) * 4; D[k] = Math.max(0, Math.min(255, (z + PRINT[3]) / PRINT[2] * 255)); D[k + 1] = 255 * Math.min(1, far * 8) * Math.min(1, near * 1.25 + inn); D[k + 2] = 255 * inn; D[k + 3] = 255;
  }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** A broken block: a ball cut by random planes, corners slightly worn. `d` sets how finely it is divided. */
export function block(d, seed) {
  const src = new THREE.IcosahedronGeometry(1, d).attributes.position, id = new Map(), P = [], I = [], r = rng(seed * 977 + 13), pl = []; for (let i = 0; i < 12; i++) { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); pl.push([q * Math.cos(a), z, q * Math.sin(a), .29 + .27 * r()]); }
  for (let i = 0; i < src.count; i++) { const x = src.getX(i), y = src.getY(i), z = src.getZ(i), k = [x, y, z].map(v => Math.round(v * 1e4)).join(); let j = id.get(k); if (j === undefined) { j = P.length / 3; id.set(k, j); let s = Math.exp(-.57 * 70); for (const p of pl) { const c = p[0] * x + p[1] * y + p[2] * z; if (c > .05) s += Math.exp(-70 * p[3] / c); } const R = -Math.log(s) / 70 + .012 * Math.sin(x * 9 + seed) * Math.sin(y * 11 + z * 7) + .008 * Math.sin(z * 23 + x * 17); P.push(x * R * 1.12, y * R * .84, z * R); } I.push(j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
