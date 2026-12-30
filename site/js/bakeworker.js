// SPDX-License-Identifier: GPL-2.0-or-later
// Light baker worker: traces cosine-weighted rays from a range of vertices through a shared BVH.
let P, N, I, bx, link, cnt, ord, A, WIN, FL;
const st = new Int32Array(128);
function hit(ox, oy, oz, dx, dy, dz, tmax, any) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, best = tmax, bi = -1; st[sp++] = 0;
  while (sp) {
    const n = st[--sp], b = n * 6;
    let a = (bx[b] - ox) * ix, c = (bx[b + 3] - ox) * ix, lo = a < c ? a : c, hi = a < c ? c : a;
    a = (bx[b + 1] - oy) * iy; c = (bx[b + 4] - oy) * iy; lo = Math.max(lo, a < c ? a : c); hi = Math.min(hi, a < c ? c : a);
    a = (bx[b + 2] - oz) * iz; c = (bx[b + 5] - oz) * iz; lo = Math.max(lo, a < c ? a : c); hi = Math.min(hi, a < c ? c : a);
    if (hi < 0 || lo > hi || lo > best) continue;
    if (!cnt[n]) { st[sp++] = link[n]; st[sp++] = link[n] + 1; continue; }
    for (let k = link[n], e = k + cnt[n]; k < e; k++) {
      const t = ord[k] * 3, i = I[t] * 3, j = I[t + 1] * 3, l = I[t + 2] * 3;
      const x = P[i], y = P[i + 1], z = P[i + 2], ax = P[j] - x, ay = P[j + 1] - y, az = P[j + 2] - z, cx = P[l] - x, cy = P[l + 1] - y, cz = P[l + 2] - z;
      const px = dy * cz - dz * cy, py = dz * cx - dx * cz, pz = dx * cy - dy * cx, det = ax * px + ay * py + az * pz;
      if (det > -1e-12 && det < 1e-12) continue;
      const f = 1 / det, sx = ox - x, sy = oy - y, sz = oz - z, u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) continue;
      const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
      const T = f * (cx * qx + cy * qy + cz * qz); if (T > 1e-4 && T < best) { best = T; bi = ord[k]; if (any) return bi; }
    }
  }
  hit.t = best; return bi;
}
onmessage = ({ data: d }) => {
  if (d.P) { ({ P, N, I, bx, link, cnt, ord, A, WIN, FL } = d); postMessage({ ready: 1 }); return; }
  const { v0, v1, rays, prev, pass } = d, out = new Float32Array((v1 - v0) * 3); let seed = 12345 + v0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (let v = v0; v < v1; v++) {
    const i = v * 3, nx = N[i] / 32767, ny = N[i + 1] / 32767, nz = N[i + 2] / 32767, ox = P[i] + nx * .0015, oy = P[i + 1] + ny * .0015, oz = P[i + 2] + nz * .0015, o = (v - v0) * 3;
    if (A[v] < 0) continue;
    let F = 0, W = 0, ao = 0;
    if (pass === 0) for (const l of FL) { // flood lamps: soft area sources
      for (let k = 0; k < 6; k++) {
        const lx = l[0] + (rnd() - .5) * l[4], ly = l[1], lz = l[2] + (rnd() - .5) * l[5]; let dx = lx - ox, dy = ly - oy, dz = lz - oz; const r = Math.hypot(dx, dy, dz); dx /= r; dy /= r; dz /= r;
        const c = dx * nx + dy * ny + dz * nz, cl = Math.max(0, dy); if (c > 0 && cl > 0 && hit(ox, oy, oz, dx, dy, dz, r - .03, true) < 0) F += l[3] * c * cl / (r * r + .02) / 6;
      }
    }
    if (pass === 0) for (const w of WIN) { // window light: rays aimed at each opening, bright only toward the Moon below
      const K = 20; let ex = w[0] - ox, ey = w[1] - oy, ez = w[2] - oz; const R = Math.hypot(ex, ey, ez); if (R < 1e-3) continue; ex /= R; ey /= R; ez /= R;
      const sinM = Math.min(.95, w[3] / R), cosM = Math.sqrt(1 - sinM * sinM), g = Math.abs(ez) < .9, hx = g ? -ey : 0, hy = g ? ex : -ez, hz = g ? 0 : ey, hl = Math.hypot(hx, hy, hz), px = hx / hl, py = hy / hl, pz = hz / hl, qx = ey * pz - ez * py, qy = ez * px - ex * pz, qz = ex * py - ey * px, j = rnd(), jj = rnd();
      for (let k = 0; k < K; k++) {
        const c = 1 - (k + jj) / K * (1 - cosM), sn = Math.sqrt(1 - c * c), a = 6.2831853 * ((k * .61803399 + j) % 1), ca = sn * Math.cos(a), sa = sn * Math.sin(a), dx = ex * c + px * ca + qx * sa, dy = ey * c + py * ca + qy * sa, dz = ez * c + pz * ca + qz * sa, cs = dx * nx + dy * ny + dz * nz;
        if (cs > 0 && dy < .12 && hit(ox, oy, oz, dx, dy, dz, 1e9, true) < 0) W += cs * 2 * (1 - cosM) / K * Math.min(1, (.12 - dy) * 5) * rays;
      }
    }
    const s = Math.abs(nz) < .9, tx0 = s ? -ny : 0, ty0 = s ? nx : -nz, tz0 = s ? 0 : ny, tl = Math.hypot(tx0, ty0, tz0) || 1, tx = tx0 / tl, ty = ty0 / tl, tz = tz0 / tl, ux = ny * tz - nz * ty, uy = nz * tx - nx * tz, uz = nx * ty - ny * tx;
    const j1 = rnd(), j2 = rnd();
    for (let k = 0; k < rays; k++) {
      const a = 6.2831853 * ((k * .61803399 + j1) % 1), q = (k + j2) / rays, r = Math.sqrt(q), h = Math.sqrt(1 - q), ca = r * Math.cos(a), sa = r * Math.sin(a);
      const dx = tx * ca + ux * sa + nx * h, dy = ty * ca + uy * sa + ny * h, dz = tz * ca + uz * sa + nz * h, t = hit(ox, oy, oz, dx, dy, dz, 1e9, false);
      if (t < 0) {
        ao++;
      } else {
        const T = hit.t; ao += T > .25 ? 1 : T / .25;
        if (pass) { const t3 = t * 3, p = I[t3], q2 = I[t3 + 1], w = I[t3 + 2]; F += (prev[p * 2] * A[p] + prev[q2 * 2] * A[q2] + prev[w * 2] * A[w]) / 3 / rays; W += (prev[p * 2 + 1] * A[p] + prev[q2 * 2 + 1] * A[q2] + prev[w * 2 + 1] * A[w]) / 3; }
      }
    }
    out[o] = F; out[o + 1] = W / rays; out[o + 2] = ao / rays;
  }
  postMessage({ v0, out }, [out.buffer]);
};
