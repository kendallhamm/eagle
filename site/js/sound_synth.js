// SPDX-License-Identifier: GPL-2.0-or-later
// One-shot cabin sounds, worked out once as short recordings: struck metal is a sum of dying tones ("modes") plus a puff of noise.
// Every hit has modes between 200 and 1,500 Hz as well as low ones, because a phone's speaker plays almost nothing below 200 Hz.
const R = (a, b) => a + Math.random() * (b - a);
/** hits: [start s, level]; modes: [Hz, decay s, level]; puff: [level, decay s, lowpass Hz, highpass Hz]. */
function struck(sr, len, hits, modes, puff = [0, .01, 1000, 0]) {
  const n = Math.ceil(len * sr), o = new Float32Array(n);
  for (const [at, g] of hits) {
    const i0 = Math.floor(at * sr);
    for (const [f0, tau, a] of modes) {
      const f = f0 * R(.97, 1.03), w = 2 * Math.PI * f / sr, k = Math.exp(-1 / (tau * sr)), c = 2 * k * Math.cos(w), m = Math.min(n - i0, Math.ceil(tau * 8 * sr)); if (f > sr * .45) continue;
      let y1 = 0, y2 = -a * g * Math.sin(w) / k; for (let i = 0; i < m; i++) { const y = c * y1 - k * k * y2; o[i0 + i] += y; y2 = y1; y1 = y; }
    }
    if (puff[0]) { const [p, tau, lp, hp] = puff, kl = 1 - Math.exp(-2 * Math.PI * lp / sr), kh = 1 - Math.exp(-2 * Math.PI * hp / sr), m = Math.min(n - i0, Math.ceil(tau * 8 * sr)), q = p * g * Math.sqrt(Math.min(6, sr / 2 / lp)); let l = 0, l2 = 0, h = 0; for (let i = 0; i < m; i++) { l += (Math.random() * 2 - 1 - l) * kl; l2 += (l - l2) * kl; h += (l2 - h) * kh; o[i0 + i] += (l2 - h) * q * Math.exp(-i / (tau * sr)) * Math.min(1, i / (.0008 * sr)); } }
  }
  return done(o, sr);
}
/** Scales the loudest point to 1, trims any offset at the start and fades the last 15 ms, so nothing clicks. */
function done(o, sr) {
  let p = 0; for (const x of o) p = Math.max(p, Math.abs(x)); const e = Math.min(o.length, Math.ceil(.015 * sr)), s = Math.ceil(.0007 * sr);
  for (let i = 0; i < o.length; i++) o[i] *= (i < s ? i / s : 1) * (i > o.length - e ? (o.length - i) / e : 1) / (p || 1); return o;
}
/** Metal under load slips in tiny jerks; the jerk rate glides, which is what makes a creak a creak. */
function creak(sr, len, r0, r1, modes) {
  const hits = []; let t = .004; while (t < len - .12) { const u = t / len; hits.push([t, Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 1.5 * R(.25, 1)]); t += 1 / (r0 + (r1 - r0) * u) * R(.55, 1.5); } return struck(sr, len, hits, modes, [.25, .002, 3000, 500]);
}
/** Far-off voice with no words in it: a buzzing source through three wandering mouth shapes, in syllables and phrases. Off unless Sound.chatter is raised. */
export function mumble(sr, len = 9) {
  const n = Math.floor(len * sr), o = new Float32Array(n), S = [[310, 2100, 2800], [480, 1750, 2500], [650, 1150, 2450], [520, 900, 2400], [350, 800, 2300], [500, 1450, 2350]], y = [0, 0, 0, 0, 0, 0];
  let t = .1, i = 0, ph = 0, F = [...S[5]], left = 6; const syl = []; while (t < len - .4) { const d = R(.10, .25); syl.push([t, d, S[Math.random() * 6 | 0], R(.45, 1), Math.random() < .3]); t += d + R(.01, .05); if (--left <= 0) { left = R(4, 11); t += R(.25, .7); } }
  for (let j = 0, k = 0; i < n; i++) { const s = i / sr; while (j < syl.length - 1 && s > syl[j][0] + syl[j][1]) j++; const [a, d, f, g, hiss] = syl[j], u = (s - a) / d, on = u > 0 && u < 1 ? Math.sin(Math.PI * u) ** .6 * g : 0; k = k + (on - k) * .004;
    if (i % 32 === 0) for (let q = 0; q < 3; q++) F[q] += (f[q] - F[q]) * .02; ph += (112 + 16 * Math.sin(s * 1.9) + 9 * Math.sin(s * 5.3) - 14 * u * (u > 0 && u < 1)) / sr; ph %= 1;
    const x = (hiss && u < .3 ? (Math.random() - .5) * .8 : Math.exp(-ph * 22) - .045 + (Math.random() - .5) * .08) * k; let v = 0;
    for (let q = 0; q < 3; q++) { const b = Math.exp(-Math.PI * (70 + 50 * q) / sr), z = 2 * b * Math.cos(2 * Math.PI * F[q] / sr) * y[q * 2] - b * b * y[q * 2 + 1] + x * (1 - b); y[q * 2 + 1] = y[q * 2]; y[q * 2] = z; v += z * [1, 4, 5][q]; } o[i] = v; }
  return done(o, sr);
}
const HULL = [[58, .08, .5], [96, .07, .65], [183, .06, .9], [327, .045, .95], [512, .035, .7], [790, .022, .45], [1240, .012, .25]];
export function shots(sr) {
  const S = (...a) => struck(sr, ...a), h0 = [[0, 1]];
  return {
    bang: [0, 1, 2, 3].map(() => S(.42, h0, HULL.map(([f, t, a]) => [f * R(.9, 1.1), t * R(.85, 1.2), a * R(.7, 1.2)]), [.7, .012, 1500, 60])),
    shut: [0, 1].map(() => S(.22, h0, [[210, .035, .8], [430, .025, .7], [905, .012, .4]], [.35, .006, 1800, 100])),
    thud: [S(.5, h0, [[74, .11, 1], [152, .08, .9], [268, .055, .7], [421, .035, .45], [690, .02, .2]], [.5, .025, 700, 40])],
    land: [S(1.9, [[0, 1], [.085, .55], [.19, .42], [.31, .2]], [[41, .30, 1], [77, .24, 1], [139, .17, .9], [228, .12, .85], [371, .09, .6], [563, .06, .4], [902, .03, .2]], [1.1, .11, 900, 90])],
    creak: [creak(sr, .85, 38, 95, [[318, .014, .7], [614, .010, 1], [1105, .006, .7], [1730, .004, .4]]), creak(sr, .55, 120, 60, [[402, .012, .9], [823, .008, .8], [1490, .005, .5]]), creak(sr, 1.2, 26, 48, [[236, .018, 1], [515, .011, .8], [960, .007, .6]])],
    ping: [2130, 2870, 1660].map(f => S(.4, h0, [[f, .06, 1], [f * 1.51, .035, .5], [f * .37, .02, .4]], [.1, .002, 5000, 800])),
    pyro: [S(1.1, [[0, 1], [.007, .8], [.019, .9], [.034, .6]], [[52, .22, .9], [104, .16, 1], [197, .11, 1], [344, .08, .9], [610, .05, .7], [1080, .025, .5], [1900, .01, .3]], [1.6, .03, 4500, 80])],
    latch: [0, 1, 2, 3].map(() => S(.3, [[0, 1], [R(.006, .012), .5]], [[135, .06, .7], [262, .045, .9], [R(560, 700), .03, .9], [R(1150, 1380), .016, .6], [R(2000, 2500), .008, .3]], [.5, .004, 4000, 200])),
    bump: [S(.8, [[0, 1], [.13, .25]], [[62, .16, 1], [128, .12, .9], [241, .085, .7], [388, .05, .4]], [.35, .05, 500, 60])],
    grit: [0, 1, 2, 3, 4].map(() => S(.05, h0, [[R(2200, 6200), R(.0012, .003), 1], [R(1300, 2100), .003, .5], [R(500, 800), .005, .25]], [.6, .001, 8000, 1500])),
    click: [0, 1, 2].map(() => S(.12, [[0, .6], [R(.008, .013), 1]], [[R(430, 520), .008, .6], [R(1500, 1900), .005, .9], [R(2700, 3300), .003, .6]], [.6, .0015, 7000, 400])),
    step: [0, 1].map(() => S(.25, h0, [[88, .04, 1], [190, .03, .8], [340, .018, .4]], [1, .035, 800, 80])),
    room: [S(.26, h0, [], [1, .045, 3200, 150])],
  };
}
