// SPDX-License-Identifier: GPL-2.0-or-later
// Saved starts. agc/starts.json (tools/start_save.py) holds the whole game at the moment each start begins, so nothing has to be flown first.
// The computer's memory is kept as the bytes that differ from a freshly loaded computer (`base`, always the same).
const OMIT = { sim: ['agc', 'height'], crew: ['sim', 'say'] };
const sum = m => { let h = 2166136261; for (let i = 0; i < m.length; i++) h = Math.imul(h ^ m[i], 16777619); return h >>> 0; };
const fields = (o, no) => { const r = {}; for (const k of Object.keys(o)) if (!no.includes(k) && typeof o[k] !== 'function') r[k] = o[k]; return r; };
/** Everything needed to carry on from here, as text. Minus zero is kept, because an angle can depend on it. */
export function freeze(sim, crew, base) {
  const a = sim.agc, m = a.save(), runs = []; if (m.length !== base.length) throw new Error('the computer\'s memory grew');
  for (let i = 0; i < m.length; i++) if (m[i] !== base[i]) { let j = i, e = i; while (j < m.length && j - e < 8) { if (m[j] !== base[j]) e = j; j++; } runs.push([i, btoa(String.fromCharCode(...m.subarray(i, e + 1)))]); i = e; }
  return JSON.stringify({ t: sim.t, sum: sum(m), runs, agc: { ch: a.ch, d: a.d, sg: a.sg, dig: a.dig, ptr: a.ptr }, sim: fields(sim, OMIT.sim), crew: fields(crew, OMIT.crew) },
    (k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('cannot save ' + k); return Object.is(v, -0) ? '-0' : v; });
}
/** Puts a saved start into a new sim and crew. Checks everything first: on false, nothing has been touched and the caller flies there instead. */
export function thaw(text, sim, crew, base, to) {
  if (!text) return false; const s = JSON.parse(text, (k, v) => v === '-0' ? -0 : v), a = sim.agc, m = base.slice();
  if (!(s.t >= to && s.t < to + 1.01) || s.agc.ptr !== a.ptr) return false;
  for (const [i, b] of s.runs) { const c = atob(b); for (let j = 0; j < c.length; j++) m[i + j] = c.charCodeAt(j); }
  if (sum(m) !== s.sum) return false;
  a.load_(m); a._e = null; a.ch = s.agc.ch; Object.assign(a.d, s.agc.d); a.sg = s.agc.sg; a.dig = s.agc.dig; Object.assign(sim, s.sim); Object.assign(crew, s.crew); return true;
}
