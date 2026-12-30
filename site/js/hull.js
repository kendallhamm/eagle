// SPDX-License-Identifier: GPL-2.0-or-later
// Columbia is solid. Her shape is a round body measured from the NASSP model: distance along her axis (nose at -5.69 m, engine bell at 4.42 m) and radius. Eagle is a set of points on the upper stage, measured from the same project's model.
const BODY = [[-5.69, .42], [-5.5, .9], [-5, 1.26], [-4.5, 1.5], [-4, 1.83], [-3.4, 1.97], [1.6, 1.97], [1.62, .72], [2.5, .84], [3.2, 1.08], [4.42, 1.3]];
const R = 1.9, EAGLE = [ // up, right, forward from Eagle's center of mass
  [2.54, .42, 0], [2.54, -.42, 0], [2.54, 0, .42], [2.54, 0, -.42], [2.2, 1.3, 0], [2.2, -1.3, 0], [2.3, 0, 1.6], [2.2, 0, -1.5], [2.2, 1, 1], [2.2, -1, 1], [2.2, 1, -1], [2.2, -1, -1],
  [3.4, 0, 2.35], [2.8, 0, 2.3], [2.3, 2.3, -.3], [1.5, .9, 1.9], [1.5, -.9, 1.9], [1.5, 0, 2.2], [1.6, 1.3, -.8], [1.6, -1.3, -.8], [1.5, 0, -1.8],
  [1, R, R], [1, -R, R], [1, R, -R], [1, -R, -R], [.3, 1.85, 0], [.3, -2.45, 0], [.3, 0, -1.8], [.3, 0, 2], [.3, 1.2, 1.2], [.3, -1.2, 1.2], [.3, 1.2, -1.2], [.3, -1.2, -1.2], [-.35, 0, .5], [-.35, 0, -.5], [-.3, 1.6, 0], [-.3, -1.9, 0], [1.2, 0, 0], [2, 0, 0], [0, 0, 0]];
const radius = z => { for (let i = 1; i < BODY.length; i++) if (z <= BODY[i][0]) { const [a, p] = BODY[i - 1], [b, q] = BODY[i]; return p + (q - p) * (z - a) / (b - a); } return 0; };
/** `d`: Columbia from Eagle. `q`: Columbia's attitude. `X`, `Y`, `Z`: Eagle's up, right, forward. All in game axes. Returns the deepest touch: { depth, n: which way pushes Eagle clear, z: where along Columbia }, or null. */
export function touching(d, q, X, Y, Z) {
  if (d.length() > 11) return null; const inv = q.clone().invert(), p = d.clone(); let best = null;
  for (const [x, y, z] of EAGLE) {
    p.copy(X).multiplyScalar(x).addScaledVector(Y, y).addScaledVector(Z, z).sub(d).applyQuaternion(inv);
    if (p.z < -5.69 || p.z > 4.42) continue; const r = Math.hypot(p.x, p.y), side = radius(p.z) - r; if (side <= 0) continue;
    const tail = 4.42 - p.z, nose = p.z + 5.69, depth = Math.min(side, tail, nose); if (best && depth <= best.depth) continue;
    const n = p.clone(); if (depth === side) n.set(r > .01 ? p.x / r : 1, r > .01 ? p.y / r : 0, 0); else n.set(0, 0, depth === tail ? 1 : -1); best = { depth, n: n.applyQuaternion(q), z: p.z };
  }
  return best;
}
