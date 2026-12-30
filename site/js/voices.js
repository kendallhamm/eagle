// SPDX-License-Identifier: GPL-2.0-or-later
// Spoken lines. Computer-made voices, recorded in advance with 1969 radio sound (see SOURCES.md); nothing here imitates the real crew.
// Fixed lines are whole clips found by their caption. Call-outs are joined from short pieces: "120 feet," + "down 6 and a half," + "17 forward."
const NAMES = { 'Extra burn, to let Columbia come round': 'PHASE', 'First burn': 'CSI', 'Second burn, to match height': 'CDH', 'Terminal phase. This one takes us to Columbia': 'TPI', 'Small correction': 'MCC' };
const VITAL = /alarm|contact light|abort|^P7[01]/i, CALLOUT = /^\d+ (feet|degrees)/, LEVEL = .62;
// noise under each voice, and the gaps before and after it. Houston's microphone opens and closes with a tone
const AIR = { Houston: [.018, .40, .42], Collins: [.018, .12, .16], crew: [.010, .06, .10] };
export class Voices {
  constructor(snd) { this.snd = snd; this.until = 0; this.log = []; this.missed = []; try { this.on = localStorage.getItem('eagle-voices') !== 'off'; } catch { this.on = true; } }
  load() { return this.loading ||= Promise.all([fetch('voices/voices.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), fetch('voices/voices.bin').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })]).then(([m, b]) => { this.bytes = new Uint8Array(b); this.map = m; }).catch(e => { this.loading = null; console.warn('No voices: ' + e.message); }); }
  toggle() { this.on = !this.on; if (!this.on) this.cut(); try { localStorage.setItem('eagle-voices', this.on ? 'on' : 'off'); } catch { /* private browsing */ } return this.on; }
  /** The clips that make up a line, or null if there are none. */
  parts(who, text) {
    const M = this.map[who]; if (!M) return null; if (M[text]) return [text]; let m; const has = k => !!M[k];
    const num = n => n < 0 ? null : n < 100 ? ['#n ' + n] : n < 1000 && has('#c ' + (n / 100 | 0)) ? ['#c ' + (n / 100 | 0), ...(n % 100 ? num(n % 100) : [])] : null;
    const feet = n => { if (n > 1000) n = Math.round(n / 100) * 100; if (has('#feet ' + n)) return ['#feet ' + n]; if (n < 200) { const k = num(n); return k && [...k, '#feet']; } return n < 1000 ? ['#c ' + (n / 100 | 0), ...feet(n % 100)] : null; };
    const rate = (d, x) => { const h = /^(?:a half|(\d+) and a half)$/.exec(x); if (h) return [`#${d} half${h[1] ? ' ' + h[1] : ''}`]; return has(`#${d} ${x}`) ? [`#${d} ${x}`] : num(+x) && ['#' + d, ...num(+x)]; };
    const all = (...a) => a.every(Boolean) ? a.flat() : null;
    if (who === 'Houston') { if (m = /^Eagle, your low point is (\d+) miles/.exec(text)) return all('#low', num(+m[1]), '#climbing'); if (m = /^Eagle, you're go\. (\d+) thousand feet/.exec(text)) return all('#go', num(+m[1]), '#kft') || ['#go']; return null; }
    if (who !== 'Aldrin') return null;
    if (m = /^(\d+) feet, (?:holding|(down|up) (.+?))(?:, (\d+) (forward|back|left|right))?\.$/.exec(text)) return all(feet(+m[1]), m[2] ? rate(m[2], m[3]) : '#holding', m[4] ? has(`#${m[5]} ${m[4]}`) ? `#${m[5]} ${m[4]}` : all(num(+m[4]), '#' + m[5]) : []);
    if (m = /^(\d+) feet, closing at (-?\d+)\.$/.exec(text)) return all(feet(+m[1]), num(+m[2]) ? ['#closing', ...num(+m[2])] : []);
    if (m = /^(\d+) feet\.$/.exec(text)) return all(num(+m[1]), '#feet');
    if (m = /^(\d+) degrees\. Look \d+ down/.exec(text)) return all(num(+m[1]), '#degrees', num(+m[1]), '#window');
    if (m = /^Shutdown\. We're in orbit, (\d+) by (\d+) miles/.exec(text)) return all('#orbit', num(+m[1]), '#by', num(+m[2]), '#miles');
    if (m = /^Program alarm\. \d+\.$/.exec(text)) return ['#alarm'];
    if ((m = /^(.+): (\d+)\.(\d) feet per second\.$/.exec(text)) && NAMES[m[1]]) return all('#' + NAMES[m[1]], num(+m[2]), '#p ' + m[3], '#fps');
    return null;
  }
  /** One sound from the pieces: 8-bit mu-law at 8 kHz, opened out to 24 kHz so every phone plays it cleanly. */
  build(who, keys) {
    const T = Voices.T ||= Float32Array.from({ length: 256 }, (_, i) => { const m = (i - 127) / 127; return Math.sign(m) * (256 ** Math.abs(m) - 1) / 255; }), F = Voices.F ||= Float32Array.from({ length: 49 }, (_, i) => { const x = (i - 24) / 3; return (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1) * (.5 + .5 * Math.cos(Math.PI * (i - 24) / 25)); });
    const gaps = keys.map(k => k.startsWith('#c ') ? 0 : 320), L = keys.map(k => this.map[who][k]), n = L.reduce((a, l, i) => a + l[1] + gaps[i], 0), x = new Float32Array(n + 32); let p = 16; L.forEach(([o, l], j) => { for (let i = 0; i < l; i++) x[p + i] = T[this.bytes[o + i]]; p += l + gaps[j]; });
    const b = this.snd.c.createBuffer(1, n * 3, 24000), y = b.getChannelData(0); for (let j = 0; j < y.length; j++) { const c = (j / 3 | 0) + 16, r = j % 3; let s = 0; for (let k = -7; k <= 8; k++) { const f = 24 + r - 3 * k; if (f >= 0 && f < 49) s += x[c + k] * F[f]; } y[j] = s; } return b;
  }
  cut() { const c = this.snd.c, t = c.currentTime; for (const l of this.log) if (l.end > t && !l.cut) { l.cut = t; l.gain.gain.cancelScheduledValues(0); l.gain.gain.setTargetAtTime(0, t, .015); for (const s of l.src) try { s.stop(Math.max(t, l.at) + .12); } catch { /* already over */ } } this.until = t; this.vital = false; }
  /** True if this line is dealt with (spoken, waiting its turn, or left out as out of date). False: no voice, so the caller makes plain radio noise. */
  say(who, text) {
    if (!this.on || who === 'You') return false; if (!this.map) { this.load(); return false; } const keys = this.parts(who, text); if (!keys || keys.some(k => !this.map[who][k])) { this.missed.push(who + ': ' + text); return false; } if (!this.snd.live) return true;
    const S = this.snd, c = S.c, now = c.currentTime, vital = VITAL.test(text), late = CALLOUT.test(text) ? 1.5 : 7; if (this.until > now && vital && !this.vital) this.cut();
    const at = Math.max(now + .03, this.until > now ? this.until + .12 : 0); if (!vital && at - now > late) { this.dropped = (this.dropped || 0) + 1; return true; }
    const [air, pre, post] = AIR[who] || AIR.crew, b = this.build(who, keys), end = at + pre + b.duration + post, g = c.createGain(), s = c.createBufferSource(), h = c.createBufferSource(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), hg = c.createGain();
    g.gain.value = LEVEL * (S.vol?.[who] ?? S.vol?.crew ?? 1); g.connect(S.out); s.buffer = b; s.connect(g); s.start(at + pre);
    h.buffer = S.noise; h.loop = true; hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 2400; hg.gain.setValueAtTime(0, at); hg.gain.linearRampToValueAtTime(air * 3.6, at + .01); hg.gain.setValueAtTime(air * 3.6, end - .01); hg.gain.linearRampToValueAtTime(0, end); h.connect(hp).connect(lp).connect(hg).connect(g); h.start(at, Math.random() * 6); h.stop(end + .02);
    if (who === 'Houston') { S.beep(2525, .25, .09, at - now + .05, g); S.beep(2475, .25, .09, end - now - .33, g); }
    h.onended = () => { g.disconnect(); this.log = this.log.filter(l => l !== line).slice(-20); }; const line = { who, text, at, end, gain: g, src: [s, h] }; this.log.push(line); (this.said ||= []).push([who, text, at, end, now]); if (this.said.length > 400) this.said.shift(); this.until = end; this.vital = vital; return true;
  }
}
