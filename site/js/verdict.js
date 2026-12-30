// SPDX-License-Identifier: GPL-2.0-or-later
// Was that landing survivable? Limits: NASA TN D-6850 and the landing-gear experience report (certified touchdown speeds, 12 degree slope,
// 24 inch rocks). Strut loads and strokes: the honeycomb in the main struts. What happens far beyond the limits is an estimate: see SOURCES.md.
const FT = .3048, G = 9.81, STROKE = 5.4 /* m/s that uses up all four struts, landing level */, BUCKLE = .9 /* m of descent stage left to crumple */;
/** Certified sideways speed for a given descent rate, both in ft/s. */
export const envelope = V => V <= 7 ? 4 : V <= 10 ? (40 - 4 * V) / 3 : 0;
/** Would a snagged footpad tip her over? Compares the energy left in the turn with the climb of the centre of mass over the footpads. */
export function tips(vh, tilt) { const h = 3.0, r = 3.3, L = Math.hypot(h, r), up = Math.min(Math.PI / 2, Math.atan2(h, r) + tilt * Math.PI / 180); return .5 * (vh * h) ** 2 / (4 + L * L) > 1.62 * L * (1 - Math.sin(up)); }
/** Peak load on the crew in g: strut crushing first, then the hull. */
export const load = v => v < .5 ? .3 : v <= 2.4 ? 1.1 : v <= STROKE ? 2.4 : Math.max(2.5, (v * v - STROKE * STROKE) / (2 * BUCKLE) / G);
/** `t`: speeds in m/s (vv up, vh sideways), tilt at rest and `lean` at first contact in degrees, and fell / broke when the landing-gear simulation knows. `rock`: biggest rock underneath, m. */
export function verdict(t, rock = 0) {
  const v = Math.max(0, -t.vv), h = t.vh, V = v / FT, H = h / FT, tilt = t.tilt, lean = t.lean ?? tilt, speed = Math.hypot(v, h), g = load(speed), env = envelope(V), over = t.fell ?? tips(h, tilt), flat = t.broke ?? v > STROKE, mph = Math.round(speed * 2.237), certified = V <= 10 && H <= env + .05 && lean <= 6 && tilt <= 12 && rock <= .61;
  const rows = [
    ['Descent', `${V.toFixed(1)} ft/s`, 'limit 10', V <= 7 ? 'good' : V <= 10 ? 'warn' : 'bad'],
    ['Sideways', `${H.toFixed(1)} ft/s`, V <= 10 ? `limit ${env.toFixed(1)} at that descent` : 'limit 4', H <= (V > 10 ? 4 : env) ? 'good' : H <= 4 ? 'warn' : 'bad'],
    ['Tilt on contact', `${lean.toFixed(0)}°`, 'limit 6°', lean <= 6 ? 'good' : lean <= 12 ? 'warn' : 'bad'],
    ...(t.fell || tilt > 12 && Math.abs(tilt - lean) >= 1 ? [['Tilt at rest', `${tilt.toFixed(0)}°`, t.fell ? 'tipped over' : 'limit 12°', 'bad']] : []),
    ['Rocks', rock ? `${(rock / FT).toFixed(1)} ft` : 'none', 'limit 2 ft', rock <= .61 ? 'good' : 'bad'],
    ['Load on you', `${g < 10 ? g.toFixed(1) : Math.round(g)} g`, 'standing up', g <= 3 ? 'good' : g <= 10 ? 'warn' : 'bad']];
  const say = (title, level, text, walk, fly) => ({ title, level, text, walk, fly, rows, g, dead: level === 'dead' });
  if (speed > 600) return say('Nothing left to find', 'dead', `You hit at ${n0(mph)} mph. Each pound of Eagle carried ${(speed * speed / 2 / 4.184e6).toFixed(2)} times the energy of a pound of TNT. Pink mist and a new crater.`, false, false);
  if (g > 100) return say('Not survivable', 'dead', `You hit at ${mph} mph and stopped in about the length of your arm: roughly ${n0(g)} g. Eagle is a field of foil. Nobody felt it.`, false, false);
  if (g > 25) return say('Not survivable', 'dead', `You hit at ${mph} mph. The legs and engine crushed flat and the cabin took the rest, about ${Math.round(g)} g. No one standing up lives through that.`, false, false);
  if (g > 10) return say('Almost certainly fatal', 'dead', `You hit at ${mph} mph, about ${Math.round(g)} g standing up. Badly broken bones at best, in a cabin torn open to vacuum, with no way home.`, false, false);
  if (speed > 9) return say('Alive, but stranded', 'bad', `You hit at ${mph} mph. The crew would probably live, but the descent stage has crumpled and the thin cabin wall has likely split. Your suits are holding, but Eagle will never fly again.`, true, false);
  if (over) return say(t.fell ? 'Tipped over' : 'That would have tipped over', 'bad', `${H > 4 ? 'A footpad dug in while you were still sliding' : lean > 12 ? 'You touched down leaning too far' : 'The ground was too steep'}, and Eagle ${t.fell ? 'went' : 'would have gone'} over. The crew would live through the fall, but the ascent engine can't lift off lying down. Nobody could come to get you.`, !t.fell, false);
  const fly = tilt <= 15;
  if (flat) return say('Legs crushed', 'bad', `The struts used up all their crush and the engine bell hit the ground. You would walk away, ${fly ? 'and the ascent stage could probably still lift off, but nobody ever tested it' : 'but she leans too far to trust a lift-off'}.`, true, fly);
  if (!certified) { const why = [V > 10 && 'too fast', V <= 10 && H > env + .05 && 'too much sideways speed', (lean > 6 || tilt > 12) && 'too much tilt', rock > .61 && 'a big rock underneath'].filter(Boolean).join(' and '); return say(rock > .61 ? 'Down, but on a rock' : 'You got away with it', 'warn', `The schoolhouse would have failed you: ${why}. Out here, it worked. Eagle is still standing${fly ? ' and can take you home' : ', but leans too far to trust a lift-off'}.`, true, fly); }
  if (V <= 4 && H <= 2 && tilt <= 6) return say('The Eagle has landed', 'good', 'A textbook landing, well inside every limit. For comparison, Armstrong touched down at about 1.7 ft/s, moving 2.1 ft/s sideways.', true, true);
  return say('The Eagle has landed', 'good', 'A satisfactory landing, inside every limit NASA certified. Eagle is safe and can take you home.', true, true);
}
const n0 = x => Math.round(x).toLocaleString('en-US');
