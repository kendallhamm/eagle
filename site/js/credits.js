// SPDX-License-Identifier: GPL-2.0-or-later
// The Credits page, opened from the bottom of the opening screen. It loads by itself, so it works while the game is still loading. Full sources: SOURCES.md.
const row = (name, url, text) => `<p class="cr"><a href="${url}" target="_blank" rel="noopener">${name}</a>${text}</p>`;
const PAGE = `<style>.cr a{display:flex;align-items:center;min-height:44px;color:#9fd0ff}#sheet .cr{margin:0 0 6px;padding-bottom:10px;border-bottom:1px solid #ffffff22}</style>
<h2>Credits</h2>
<h3>Who made this game</h3>
<p>Designed and directed by the author. The code and most of the text were written by Claude, an AI made by Anthropic.</p>
<p>The game stands on work that many other people gave away for free. Thank you to all of them.</p>
<h3>Eagle and Columbia</h3>
${row('Project Apollo - NASSP', 'https://github.com/orbiternassp/NASSP', 'The models of the cabin, Eagle and Columbia, and the starting point for the flight. License: GPL-2.0.')}
<h3>The guidance computer</h3>
<p>Luminary 099 was written at MIT in the 1960s. The people who wrote it are named in About Luminary. To find it, go to Tutorials, then “Learn more about the Apollo program”.</p>
${row('Virtual AGC', 'https://www.ibiblio.org/apollo/', 'Ronald Burkey and others copied Luminary out from the old printed pages, and wrote yaAGC, the program that lets a modern computer run it. License: GPL-2.0.')}
${row('webAGC', 'https://github.com/michaelfranzl/webAGC', 'Michael Franzl made yaAGC work in a web browser. License: GPL-2.0.')}
<h3>The Moon and the stars</h3>
<p>The ground comes from surveys by spacecraft: LROC (NASA/GSFC/Arizona State University), SLDEM2015 (the LOLA and Kaguya teams) and USGS.</p>
${row('HYG star database', 'https://github.com/astronexus/HYG-Database', 'The positions of the stars, by astronexus. Changed for this game: only the brighter stars, turned to match 1970.')}
<p class="cr"><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>The license for the star data.</p>
<h3>Voices and recordings</h3>
${row('Kokoro', 'https://huggingface.co/hexgrad/Kokoro-82M', 'The radio voices are made by a computer with Kokoro. They are not the crew\'s voices. License: Apache 2.0.')}
${row('Apollo 11 Lunar Surface Journal', 'https://apollojournals.org/alsj/a11/a11.landing.html', 'The replay of the real landing uses NASA\'s own 1969 recording, from the Journal. Audio files by John Stoll, clips by Ken Glover.')}
<h3>Photos and handbooks</h3>
<p>Photos of the rocket and spacecraft are by NASA. The handbook and rulebook pages were written by NASA, or by Grumman for NASA. NASA does not endorse this game.</p>
${row('Photo of Margaret Hamilton', 'https://commons.wikimedia.org/wiki/File:Margaret_Hamilton_-_restoration.jpg', 'Draper Laboratory, 1969, restored by Adam Cuerden. Public domain.')}
<h3>Drawing</h3>
${row('three.js', 'https://threejs.org/', 'Draws everything you see in 3D. License: MIT.')}
<h3>License and sources</h3>
<p>This game is free software. You may use it, change it and share it under the GPL, version 2.0 or later.</p>
${row('Read the license', 'agc/LICENSE-GPL2.txt', 'GNU General Public License, version 2.')}
${row('Full sources', 'SOURCES.md', 'Where every fact came from, and what was guessed.')}
<h3>Disclaimer</h3>
<p>${document.querySelector('#menu .fine').textContent}</p>`;
const open = document.getElementById('credits'), menu = document.getElementById('menu');
open.onclick = () => {
  if (document.getElementById('sheet')) return; const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const S = el('div'), top = el('div', 'top'), x = el('button', 'main', 'Close'), w = el('div', 'scroll'), a = el('div', 'nerdy'); S.id = 'sheet'; S.setAttribute('role', 'dialog'); S.setAttribute('aria-modal', 'true'); S.setAttribute('aria-label', 'Credits'); a.innerHTML = PAGE; w.tabIndex = 0;
  x.type = 'button'; x.onclick = () => { S.remove(); menu.inert = false; open.focus({ preventScroll: true }); }; S.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') x.click(); }; top.append(el('span', '', 'Eagle'), x); w.append(a); S.append(top, w); document.body.append(S); menu.inert = true; x.focus();
};
