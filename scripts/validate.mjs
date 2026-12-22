// Checks league data before publishing. Run: node scripts/validate.mjs
import { parseFrames } from '../public/js/engine.js';
import { readFileSync } from 'node:fs';
import { validate } from '../public/js/engine.js';
import { buildCalendar } from './make-calendar.mjs';
let bad = 0;
const read = f => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const league = read('league.json');
// Bowlers on the scoresheet live in league.json; anyone who signs up on the site
// is added on top of that by the account server, so scores must use league.json ids.
// sample.json is only shown in preview mode, so it's only checked then.
for (const f of league.sampleMode ? ['league.json', 'sample.json'] : ['league.json']) {
  const d = read(f);
  const errs = validate({ players: league.players, events: d.events });
  if (errs.length) { bad += errs.length; console.log(`${f}:`); errs.forEach(e => console.log('  ✗ ' + e)); }
  else console.log(`${f}: ok (${league.players.length} bowlers, ${d.events.length} nights)`);
}
if (!bad) console.log(`calendar.ics: ok (${buildCalendar()} nights)`);
const acc = league.accounts || {};
for (const [u, day] of Object.entries(acc.resets || {})) if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { bad++; console.log(`  ✗ accounts.resets["${u}"] must be a date like 2026-10-22`); }
if (acc.hidden && !Array.isArray(acc.hidden)) { bad++; console.log('  ✗ accounts.hidden must be a list of usernames'); }
// League poll: ids unique, known types, choice questions have options with unique values
if (league.poll) {
  const pq = league.poll, ids = new Set(), no = m => { bad++; console.log('  ✗ poll: ' + m); };
  if (!pq.id) no('needs an id (change it to start a fresh poll)');
  for (const q of pq.questions || []) {
    if (!q.id || ids.has(q.id)) no(`question id "${q.id}" missing or used twice`); ids.add(q.id);
    if (!['one', 'many', 'text'].includes(q.type)) no(`"${q.id}" type must be one, many or text`);
    if (q.type !== 'text') { const vs = (q.options || []).map(o => o.v); if (vs.length < 2 || new Set(vs).size !== vs.length) no(`"${q.id}" needs 2+ options with different values`); }
  }
  if (!bad) console.log(`poll: ok (${(pq.questions || []).length} questions, ${pq.open === false ? 'closed' : 'open'})`);
}
// Practice bowling games (Cereal Athletes only): known bowler, real dates, frames that add up
for (const [pid, b] of Object.entries(league.athletes?.bowling || {})) {
  const no = m => { bad++; console.log(`  ✗ athletes.bowling.${pid}: ${m}`); };
  if (!league.players.some(p => p.id === pid) && !Object.values(league.leagues || {}).some(l => l.members?.includes(pid))) no('not on the scoresheet or in another league');
  for (const s of b.practice || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date)) no(`bad date ${s.date}`);
    s.games.forEach((g, i) => { const r = g.frames && parseFrames(g.frames); if (!(g.score >= 0 && g.score <= 300)) no(`${s.date} game ${i + 1}: bad score`); if (r && (r.error || r.score !== g.score)) no(`${s.date} game ${i + 1}: ${r.error || `frames add up to ${r.score}, not ${g.score}`}`); });
  }
}
process.exit(bad ? 1 : 0);
