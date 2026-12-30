// SPDX-License-Identifier: GPL-2.0-or-later
// Quicker loading: swaps the big binaries for losslessly packed copies (tools/pack.py) and reports progress.
import { ImageLoader } from 'three';
import { PACKED, SIZE } from './sizes.js';
const held = new Map(), TYPE = { wasm: 'application/wasm', json: 'application/json', webp: 'image/webp' }; let stop = false, real = window.fetch.bind(window);
const zipped = u => typeof DecompressionStream === 'function' && PACKED[u] || '', picture = u => /\.webp$/.test(u) && !/moon\/h\ds\.webp$/.test(u); // the h?s.webp heights are read as files
/** Fetches the start-up files while the menu is up and keeps them packed: pictures as undecoded images, the rest as bytes. Three at a time; a file that fails is simply fetched again when needed. */
export function early() {
  const todo = Object.keys(SIZE), next = async () => {
    while (!stop && todo.length) {
      const u = todo.shift(), p = picture(u) ? new Promise((yes, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => yes(i); i.onerror = no; i.src = u; }) : real(zipped(u) || u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(u + ' ' + r.status)));
      held.set(u, p); await p.catch(() => held.delete(u));
    }
  }; for (let i = 0; i < 3; i++) next();
}
/** Something was chosen: start no more early fetches. What is here, or on its way, gets used. */
export const enough = () => { stop = true; };
const load = ImageLoader.prototype.load;
ImageLoader.prototype.load = function (u, yes, on, no) { const p = held.get(u); if (!p) return load.call(this, u, yes, on, no); held.delete(u); this.manager.itemStart(u); p.then(i => { yes?.(i); this.manager.itemEnd(u); }, () => { load.call(this, u, yes, on, no); this.manager.itemEnd(u); }); };
/** Reverses pack.py: byte planes, zigzag, differences. */
export function unpack(b) {
  const head = JSON.parse(new TextDecoder().decode(b.subarray(0, 256))), out = new Uint8Array(head.reduce((s, [w, n]) => s + w * n, 0)); let i = 256, o = 0;
  for (const [w, n, c] of head) {
    const m = n / c, a = w === 2 ? (o % 2 ? new Uint16Array(n) : new Uint16Array(out.buffer, o, n)) : out.subarray(o, o + n);
    for (let k = 0; k < c; k++) { let v = 0; const p = i + k * m; if (w === 2) for (let j = 0, q = k; j < m; j++, q += c) { const z = b[p + j] | b[p + j + n] << 8; v = v + (z >> 1 ^ -(z & 1)) & 65535; a[q] = v; } else for (let j = 0, q = k; j < m; j++, q += c) { const z = b[p + j]; v = v + (z >> 1 ^ -(z & 1)) & 255; a[q] = v; } }
    if (w === 2 && o % 2) out.set(new Uint8Array(a.buffer), o); i += w * n; o += w * n;
  }
  return out;
}
/** Replaces fetch for start-up files. `show(done, total)` gets bytes. */
export function install(manager, show) {
  const total = Object.values(SIZE).reduce((a, b) => a + b, 0), got = new Map(), tell = () => show(Math.min(total, [...got.values()].reduce((a, b) => a + b, 0)), total), can = typeof DecompressionStream === 'function', gunzip = async s => unpack(new Uint8Array(await new Response(s.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
  manager.onProgress = url => { if (SIZE[url]) { got.set(url, SIZE[url]); tell(); } };
  window.fetch = async (u, o) => {
    if (typeof u !== 'string' || !SIZE[u] || got.get(u) >= SIZE[u]) return real(u, o); const h = held.get(u); if (h) { held.delete(u); const b = await h.catch(() => null); if (b) { got.set(u, SIZE[u]); tell(); return new Response(zipped(u) ? await gunzip(new Response(b).body) : b, { headers: { 'Content-Type': TYPE[u.split('.').pop()] || '' } }); } } let zip = can && PACKED[u], r = zip ? await real(zip, o).catch(() => null) : await real(u, o); if (zip && !r?.ok) { zip = ''; r = await real(u, o); } if (!r.ok || !r.body) return r; // visitors on a public link may be refused the packed copies
    let n = 0; const rd = r.body.getReader(), s = new ReadableStream({ async pull(c) { const { done, value } = await rd.read(); if (done) { got.set(u, SIZE[u]); tell(); c.close(); } else { n += value.length; got.set(u, Math.min(SIZE[u], n)); tell(); c.enqueue(value); } } });
    if (!zip) return new Response(s, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } });
    return new Response(await gunzip(s));
  };
}
