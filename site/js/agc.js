// SPDX-License-Identifier: GPL-2.0-or-later
// Interface to yaAGC (Virtual AGC project, Ronald Burkey; WebAssembly port by Michael Franzl). Written for this project.
const DIGIT = { 0: ' ', 21: '0', 3: '1', 25: '2', 27: '3', 15: '4', 30: '5', 28: '6', 19: '7', 29: '8', 31: '9' };
export const KEY = { 0: 16, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, V: 17, R: 18, K: 25, '+': 26, '-': 27, E: 28, C: 30, N: 31 };
export const MCT = 11.71875e-6;

export class AGC {
  constructor() {
    this.ch = {}; this.steps = 0; this.listeners = [];
    this.d = { prog: '  ', verb: '  ', noun: '  ', r: ['      ', '      ', '      '], lamps12: 0, lamps11: 0, lamps163: 0 };
    this.sg = [[0, 0], [0, 0], [0, 0]]; this.dig = [Array(5).fill(' '), Array(5).fill(' '), Array(5).fill(' ')];
  }
  async load(wasmUrl, ropeUrl) {
    const mem = new WebAssembly.Memory({ initial: 5 }), dv = () => new DataView(mem.buffer);
    let line = '';
    const wasi = {
      fd_close: () => 0, fd_seek: () => 0,
      fd_fdstat_get: (fd, p) => { new Uint8Array(mem.buffer, p, 24).fill(0); dv().setUint8(p, 2); return 0; },
      fd_write: (fd, iov, n, out) => {
        let t = 0;
        for (let i = 0; i < n; i++) { const a = dv().getUint32(iov + i * 8, true), l = dv().getUint32(iov + i * 8 + 4, true); line += new TextDecoder().decode(new Uint8Array(mem.buffer, a, l)); t += l; }
        dv().setUint32(out, t, true);
        if (line.endsWith('\n')) { console.log('[agc] ' + line.trim()); line = ''; }
        return 0;
      },
    };
    const [w, rope] = await Promise.all([wasmUrl, ropeUrl].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); })));
    const { instance } = await WebAssembly.instantiate(w, { env: { memory: mem }, wasi_snapshot_preview1: wasi });
    this.x = instance.exports; this.mem = mem;
    const p = this.x.malloc(rope.byteLength); new Uint8Array(mem.buffer).set(new Uint8Array(rope), p); this.x.set_fixed(p); this.x.free(p);
    this.x.cpu_reset(); this.ptr = this.x.get_erasable_ptr();
    for (const c of [0o15, 0o16, 0o30, 0o31, 0o32, 0o33]) this.x.packet_write(c | 0x100, 0x7fff);
    this.step(400);
    return this;
  }
  get E() { if (!this._e || this._e.buffer !== this.mem.buffer) this._e = new Uint16Array(this.mem.buffer, this.ptr, 2048); return this._e; }
  // Offsets into yaAGC's agc_t (commit ddc65e7b): input channels, then interrupt requests.
  chan(c) { return new DataView(this.mem.buffer).getUint16(this.ptr + 91136 + c * 2, true) & 0x7fff; }
  setChan(c, v) { new DataView(this.mem.buffer).setUint16(this.ptr + 91136 + c * 2, v, true); }
  ireq(n) { new Uint8Array(this.mem.buffer)[this.ptr + 92196 + n] = 1; }
  save() { return new Uint8Array(this.mem.buffer).slice(); }
  load_(s) { new Uint8Array(this.mem.buffer).set(s); }
  write(ch, v) { this.x.packet_write(ch, v & 0x7fff); }
  key(k) { this.write(0o15, KEY[k]); }
  step(n) { this.x.cpu_step(n); this.steps += n; this.drain(); }
  drain() {
    for (let i = 0; i < 100000; i++) {
      const p = this.x.packet_read(), c = p >> 16, v = p & 0xffff;
      if (!c && !v) return;
      this.ch[c] = v;
      if (c === 0o10) this.relay(v); else if (c === 0o11) this.d.lamps11 = v; else if (c === 0o163) this.d.lamps163 = v;
      for (const f of this.listeners) f(c, v);
    }
  }
  relay(v) {
    const row = v >> 11 & 15, s = v >> 10 & 1, a = DIGIT[v >> 5 & 31] ?? '?', b = DIGIT[v & 31] ?? '?', g = this.dig, d = this.d;
    if (row === 12) d.lamps12 = v & 0x7ff;
    else if (row === 11) d.prog = a + b; else if (row === 10) d.verb = a + b; else if (row === 9) d.noun = a + b;
    else if (row === 8) g[0][0] = b;
    else if (row === 7) { g[0][1] = a; g[0][2] = b; this.sg[0][0] = s; } else if (row === 6) { g[0][3] = a; g[0][4] = b; this.sg[0][1] = s; }
    else if (row === 5) { g[1][0] = a; g[1][1] = b; this.sg[1][0] = s; } else if (row === 4) { g[1][2] = a; g[1][3] = b; this.sg[1][1] = s; }
    else if (row === 3) { g[1][4] = a; g[2][0] = b; } else if (row === 2) { g[2][1] = a; g[2][2] = b; this.sg[2][0] = s; }
    else if (row === 1) { g[2][3] = a; g[2][4] = b; this.sg[2][1] = s; }
    for (let i = 0; i < 3; i++) d.r[i] = (this.sg[i][0] ? '+' : this.sg[i][1] ? '-' : ' ') + g[i].join('');
  }
  text() { const d = this.d; return `P${d.prog} V${d.verb} N${d.noun} | ${d.r.join(' | ')} | l12 ${d.lamps12.toString(8)} l163 ${d.lamps163.toString(8)}`; }
}
