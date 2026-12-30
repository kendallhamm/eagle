// SPDX-License-Identifier: GPL-2.0-or-later
// Glossary: short, plain meanings. Sources: the acronym list of the Apollo 11 Mission Rules (appendix A), its definitions (pages 1-3 and 1-4), the crew handbook and the Mission Report. See SOURCES.md.
/** [group, [[the word, what it means, how it looks in the cards]]] */
export const WORDS = [
  ['Stages of the landing', [
    ['PDI', 'Powered descent initiation: the moment your engine lights to leave orbit. "PDI plus 5" is five minutes later.', /\bPDI\b/],
    ['P63', 'Computer program 63, braking. The engine slows you from orbit. Eagle flies engine first.', /\bP63\b/],
    ['High gate', 'The end of braking, about 7,000 feet up. Eagle tips upright and you see the landing site.', /\bhigh gate\b/i],
    ['P64', 'Program 64, the approach. It starts at high gate. The computer flies toward the site, and you can move the landing spot.', /\bP64\b/],
    ['Low gate', 'About 500 feet up, where the crew takes over and flies by hand. Many 1969 rules change here from "abort" to "land".', /\blow gate\b/i],
    ['P65', 'Program 65: the computer lands by itself, straight down. On Apollo 11 Armstrong took over instead.', /\bP65\b/],
    ['P66', 'Program 66, the last part. You steer, and the computer holds the falling speed you choose.', /\bP66\b/],
    ['Contact light', 'It means a probe under a footpad has touched the Moon. Time to stop the engine.', /\bcontact light\b/i],
    ['TD', 'Touchdown.', /\bTD\b/]]],
  ['Go or no-go', [
    ['Go / no-go', 'Houston\'s yes or no. "Go for landing" means keep going. "No-go" means come home.', /\bno-go\b/i],
    ['Stay / no-stay', 'The same question after you land. "No-stay" means lift off again soon.', /\bno-stay\b/i],
    ['ABORT', 'Give up the landing and climb back to orbit on the descent engine, the one you were landing with.', /\bABORT\b(?! STAGE)/],
    ['ABORT STAGE', 'Leave the legs and the descent engine behind, and climb on the ascent engine.', /\bABORT STAGE\b/],
    ['MASTER ALARM', 'A red light and a tone: something is wrong. Other lights tell you what.', /\bMASTER ALARM\b/],
    ['1202', 'A computer alarm. It has too much to do, so it drops the least important jobs and keeps flying.', /\b1202\b/]]],
  ['Radar and computers', [
    ['LR', 'Landing radar. It measures how high you are and how fast you are moving.', /\bLR\b/],
    ['Delta H', 'The difference between the radar\'s height and the computer\'s. On Apollo 11 it was 2,900 feet when the radar first locked on.', /\bdelta H\b/i],
    ['PGNS', 'Say "pings". The main guidance system: the computer and the sensors that tell it how Eagle is moving.', /\bPGNS\b/],
    ['AGS', 'The backup guidance system, just good enough to get you back to orbit.', /\bAGS\b/],
    ['Luminary', 'The program that ran in the lunar module\'s computer. Apollo 11 flew version 99, written Luminary 099, and this game runs it.', /\bLuminary\b/],
    ['LGC', 'The main computer itself, short for LM guidance computer.', /\bLGC\b/],
    ['DSKY', 'Say "dis-key". The computer\'s display and keyboard.', /\bDSKY\b/],
    ['ATT HOLD', 'Attitude hold. You steer, and Eagle stays tilted where you leave it.', /\bATT HOLD\b/]]],
  ['Eagle\'s parts', [
    ['DPS', 'The descent engine, the one you land with.', /\bDPS\b/],
    ['APS', 'The ascent engine, the one that takes you home.', /\bAPS\b/],
    ['RCS', 'The 16 small thrusters that turn Eagle. System A feeds half of them and system B the other half.', /\bRCS\b/],
    ['ECS', 'The system for air, water and cooling.', /\bECS\b/],
    ['EGRESS', 'An oxygen setting: feed the suits and let the cabin go empty.', /\bEGRESS\b/]]]
];
const ALL = WORDS.flatMap(g => g[1]), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
/** The page under Tutorials. */
export function wordsPage(box) { box.append(el('p', 'wnote', 'Pilots and Houston talk in short code. These come up the most.')); for (const [g, L] of WORDS) { const d = el('dl', 'words'); box.append(el('h3', 'whead', g), d); for (const [w, t] of L) { const r = el('div'); r.append(el('dt', '', w), el('dd', '', t)); d.append(r); } } }
/** Underlines the code words in a card's text. A tap shows the meaning in `out`. */
export function mark(p, out) {
  const s = p.textContent, hits = []; out.textContent = ''; for (const w of ALL) { const m = w[2].exec(s); if (m && !hits.some(h => m.index < h[0] + h[1] && h[0] < m.index + m[0].length)) hits.push([m.index, m[0].length, w]); } if (!hits.length) return; hits.sort((a, b) => a[0] - b[0]);
  const N = []; let at = 0; for (const [i, n, w] of hits) { N.push(s.slice(at, i)); const b = el('span', 'word', s.slice(i, i + n)); b.tabIndex = 0; b.setAttribute('role', 'button'); const f = e => { e.preventDefault(); e.stopPropagation(); const t = `${w[0]}: ${w[1]}`; out.textContent = out.textContent === t ? '' : t; }; b.onclick = f; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') f(e); }; N.push(b); at = i + n; } N.push(s.slice(at)); p.replaceChildren(...N);
}
