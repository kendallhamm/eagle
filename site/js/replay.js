// SPDX-License-Identifier: GPL-2.0-or-later
// The real landing. The recording is NASA's 1969 air-to-ground audio (see SOURCES.md) and its clock drives the game.
export class Replay {
  /** `snd`: the game's Sound. `say(who, text)`: shows a caption without the game's own radio voices. */
  constructor(snd, say) { this.snd = snd; this.say = say; this.next = 0; this.done = false; }
  /** Fetches the recording and captions. Only called when the player asks for the replay. */
  async load(name = 'landing', base = '') {
    const get = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
    this.info = await (await get(`real/${name}.json`)).json(); const raw = await (await get(this.info.audio)).arrayBuffer();
    this.buf = await new Promise((ok, no) => { const p = this.snd.c.decodeAudioData(raw, ok, no); p?.catch?.(no); }); return this;
  }
  start() {
    const s = this.snd, c = s.c, n = this.src = c.createBufferSource(), g = this.gain = c.createGain(); n.buffer = this.buf; g.gain.value = this.off ? 0 : 1.1; n.connect(g); g.connect(s.fade); this.level = s.out.gain.value || .8; s.to(s.out.gain, this.off ? 0 : this.level * .3, .6);
    this.t0 = c.currentTime + .1; n.start(this.t0); n.onended = () => this.stop();
  }
  /** Seconds into the recording. It stands still whenever the sound is paused, so the picture can never run ahead of the voices. */
  get t() { return this.t0 === undefined ? 0 : Math.max(0, this.snd.c.currentTime - this.t0); }
  /** Call every frame: shows the captions that are due. After a long pause only the latest one appears. */
  tick() { const L = this.info.lines, t = this.t; let k = -1; while (this.next < L.length && L[this.next][0] <= t) k = this.next++; if (k >= 0 && !this.done) this.say(L[k][1], L[k][2]); }
  mute(off) { this.off = off; this.gain.gain.value = off ? 0 : 1.1; this.snd.to(this.snd.out.gain, off ? 0 : this.level * .3, .1); }
  stop() { if (this.done) return; this.done = true; const s = this.snd; s.to(s.out.gain, this.off ? 0 : this.level, 1.5); try { this.src?.stop(); } catch { /* already over */ } }
}
