// "Your game" on the personal recap (Nick, Dec 31 2026: insight "specifically tailored to the game of the individual",
// like one more spare a game or what to hit after a spare). Pure functions, worked out from the frames, nothing stored.
// Everything uses that bowler's own last WINDOW games with frames up to that night, so an old recap never changes.
//   levers    what to work on. Picked by how far they are off the league (or off their own usual), measured against
//             how much their numbers bounce around (`t`), so two bowlers rarely get the same list. Up to 3, one per family.
//             Written to "you"; recap.js turns it into "they" on someone else's recap. `pins` = roughly what it's worth.
//   strength  the thing they do best against the league
//   away      the one spare that night that would have been worth the most, with the game rescored for real
import { parseFrames } from './engine.js';

const WINDOW = 15, MIN_GAMES = 3;
const sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : null;
const variance = a => { const m = mean(a); return a.length > 1 ? sum(a.map(x => (x - m) ** 2)) / (a.length - 1) : 0; };
const rate = a => a.length ? sum(a) / a.length : null;
const one = x => (Math.round(x * 10) / 10).toFixed(1), pc = x => `${Math.round(x * 100)}%`;

/** Turn an open frame (0-8) into a spare and rescore the game. */
export function rescore(str, frame) {
  const t = str.trim().split(/\s+/), s = t[frame], cut = s[0].toUpperCase() === 'S' ? 2 : 1;
  t[frame] = s.slice(0, cut) + '/';
  return parseFrames(t.join(' ')).score;
}
function gamesOf(nights, pid) {
  return nights.flatMap(n => (n.byPid[pid]?.games || []).map((g, k) => { if (!g?.str) return null; const p = parseFrames(g.str); return p.error ? null : { ...p, str: g.str, date: n.date, k }; }).filter(Boolean));
}
/** Everything we count, as raw samples, so rates come with their own sample size. */
function samples(games) {
  const s = { games: games.length, single: [], few: [], first: [], strike: [], gutter: [], seven: [], afterSpare: [], otherFirst: [], mark10: [], mark: [], markAfterX: [], markElse: [], early: [], later: [], gainSingle: [], gainFew: [], valGutter: [], valClean: [], valSeven: [], valLow: [], opens: 0 };
  for (const g of games) g.frames.forEach((f, i) => {
    const b = f.balls, val = g.running[i] - (i ? g.running[i - 1] : 0), marked = f.strike || f.spare ? 1 : 0;
    b.forEach((ball, j) => {
      if (!ball.full) return;
      s.first.push(ball.pins); s.strike.push(ball.pins === 10 ? 1 : 0);
      const after = (j === 0 && i > 0 && g.frames[i - 1].spare) || (j === 2 && f.spare);
      (after ? s.afterSpare : s.otherFirst).push(ball.pins);
      const next = b[j + 1]; if (ball.pins === 10 || !next || next.full) return;
      const left = 10 - ball.pins, got = next.ch === '/' ? 1 : 0;
      if (left === 1) s.single.push(got); else if (left <= 3) s.few.push(got);
      if (!got && j === 0 && i < 9 && left <= 3) (left === 1 ? s.gainSingle : s.gainFew).push(rescore(g.str, i) - g.score);
    });
    const p = b[0].pins;
    s.gutter.push(p === 0 && !b[0].foul ? 1 : 0); s.seven.push(p >= 7 ? 1 : 0);
    (p === 0 ? s.valGutter : s.valClean).push(val); (p >= 7 ? s.valSeven : s.valLow).push(val);
    if (!marked) s.opens++;
    if (i === 9) s.mark10.push(marked);
    else { s.mark.push(marked); (i && g.frames[i - 1].strike ? s.markAfterX : s.markElse).push(marked); (i < 3 ? s.early : s.later).push(marked); }
  });
  return s;
}
// how sure we are that `a` is really below `b`: the gap over its standard error (0/1 samples use the pooled rate)
const tRate = (a, base) => a.length ? (base - rate(a)) / Math.sqrt(Math.max(base * (1 - base), .02) / a.length) : 0;
const tMeans = (a, b) => a.length > 1 && b.length > 1 ? (mean(b) - mean(a)) / Math.sqrt(Math.max(variance(a) / a.length + variance(b) / b.length, .01)) : 0;
const tMarks = (a, b) => { if (!a.length || !b.length) return 0; const p = rate([...a, ...b]); return (rate(b) - rate(a)) / Math.sqrt(Math.max(p * (1 - p), .02) * (1 / a.length + 1 / b.length)); };

export function insights(data, nights, pid, idx) {
  const upTo = nights.filter(n => n.idx <= idx), night = upTo.at(-1), row = night?.byPid[pid]; if (!row) return null;
  const all = gamesOf(upTo, pid), games = all.slice(-WINDOW), tonight = all.filter(g => g.date === night.date), before = all.filter(g => g.date !== night.date).slice(-WINDOW);
  if (!games.length) return null;
  const me = samples(games), G = games.length;
  const league = data.players.filter(p => p.id !== pid).map(p => gamesOf(upTo, p.id)).filter(g => g.length), L = samples(league.flat());

  // tonight against their usual
  const line = gs => { const s = samples(gs), sp = [...gs].flatMap(g => g.frames.flatMap(f => f.balls.map((b, j) => !b.full ? (b.ch === '/' ? 1 : 0) : null).filter(v => v != null))); return { first: mean(s.first), strike: rate(s.strike), spare: rate(sp) }; };
  const compare = tonight.length ? { now: line(tonight), was: before.length >= MIN_GAMES ? line(before) : null } : null;

  const levers = [];
  if (G >= MIN_GAMES) {
    const add = o => levers.push(o);
    // spares they should be making: one pin, then two or three
    for (const [key, a, base, gains, what, it] of [['single', me.single, rate(L.single), me.gainSingle, 'one pin', 'it'], ['few', me.few, rate(L.few), me.gainFew, 'two or three pins', 'them']]) {
      const miss = a.length - sum(a); if (a.length < 6 || !gains.length || base == null) continue;
      const per = miss / G >= 1 ? 'game' : 'night', gain = mean(gains);
      add({ key, fam: 'spare', t: tRate(a, base), size: gain * miss / G, pins: gain, per,
        title: `Pick up one more ${key === 'single' ? 'single pin' : '2 or 3 pin spare'} a ${per}`,
        text: `You leave ${what} ${one(a.length / G)} times a game and pick ${it} up ${pc(rate(a))} of the time (${sum(a)} of ${a.length}). ${rate(a) >= base ? `That already beats the league’s ${pc(base)}, ${key === 'single' ? 'but a single pin is the cheapest spare there is.' : 'and it’s still where the most pins are left.'}` : `The rest of the league is at ${pc(base)}.`}` });
    }
    // first ball: gutters, then low counts
    const gut = sum(me.gutter);
    if (gut >= 3) { const cost = mean(me.valClean) - mean(me.valGutter), t = -tRate(me.gutter, rate(L.gutter)); add({ key: 'gutter', fam: 'first', t, size: cost * gut / G, pins: cost, per: gut / G >= 1 ? 'game' : 'night',
      title: `One less gutter ball a ${gut / G >= 1 ? 'game' : 'night'}`, text: `${gut} of your last ${me.gutter.length} frames started with a gutter ball. Those frames average ${one(mean(me.valGutter))} points. Your others average ${one(mean(me.valClean))}.` }); }
    if (me.valLow.length >= 6 && me.valSeven.length >= 6) { const gain = mean(me.valSeven) - mean(me.valLow), r = rate(me.seven) * 10, goal = Math.min(10, Math.ceil(r + .4)); add({ key: 'seven', fam: 'first', t: tRate(me.seven, rate(L.seven)), size: gain * me.valLow.length / G, pins: gain * (goal - r), per: 'game',
      title: `Get 7 or more on the first ball in ${goal} frames a game`, text: `You’re at ${one(r)} now. Your frames that start with 7 or more are worth ${one(mean(me.valSeven))} points on average. The rest are worth ${one(mean(me.valLow))}.` }); }
    // the ball after a spare counts twice
    if (me.afterSpare.length >= 8) { const a = mean(me.afterSpare), o = mean(me.otherFirst), goal = Math.min(9, Math.max(Math.ceil(o), Math.floor(a) + 1)); add({ key: 'afterSpare', fam: 'afterSpare', t: tMeans(me.afterSpare, me.otherFirst), size: (goal - a) * me.afterSpare.length / G, own: true, skip: o - a < .5,
      title: `Hit ${goal} or more right after a spare`, text: `That ball counts twice. Yours averages ${one(a)} after a spare and ${one(o)} the rest of the time.` }); }
    // following up a strike, closing out the 10th, getting going early: against their own other frames
    const lift = mean([...me.gainSingle, ...me.gainFew]) || 10;
    if (me.markAfterX.length >= 8) add({ key: 'afterX', fam: 'afterX', t: tMarks(me.markAfterX, me.markElse), own: true, size: (rate(me.markElse) - rate(me.markAfterX)) * me.markAfterX.length / G * lift, title: 'Follow a strike with another mark',
      text: `${sum(me.markAfterX)} of your last ${me.markAfterX.length} strikes were followed by a strike or a spare (${pc(rate(me.markAfterX))}). The rest of the time it’s ${pc(rate(me.markElse))}.` });
    if (me.mark10.length >= 8) add({ key: 'tenth', fam: 'tenth', t: tMarks(me.mark10, me.mark), own: true, size: (rate(me.mark) - rate(me.mark10)) * lift, title: 'Close out the 10th',
      text: `You got a strike or a spare in the 10th in ${sum(me.mark10)} of your last ${me.mark10.length} games (${pc(rate(me.mark10))}), against ${pc(rate(me.mark))} in frames 1 to 9. A mark there also earns an extra ball.` });
    if (G >= 8) add({ key: 'early', fam: 'pace', t: tMarks(me.early, me.later), own: true, size: (rate(me.later) - rate(me.early)) * 3 * lift, title: 'Get a mark in the first three frames',
      text: `You get a strike or a spare ${pc(rate(me.early))} of the time in frames 1 to 3 and ${pc(rate(me.later))} after that. The good stuff is showing up late.` });
    // game 1 against the rest of the night, from totals
    const full = upTo.map(n => n.byPid[pid]).filter(r => r?.n === 3).slice(-6);
    if (full.length >= 4) {
      const g = k => full.map(r => r.totals[k]), [a, b, c] = [g(0), g(1), g(2)], rest = full.map(r => (r.totals[1] + r.totals[2]) / 2), lead = full.map(r => (r.totals[0] + r.totals[1]) / 2);
      const pair = (x, y) => { const d = y.map((v, i) => v - x[i]); return { d: mean(d), t: mean(d) / Math.sqrt(Math.max(variance(d) / d.length, 1)) }; };
      const slow = pair(a, rest), fade = pair(c, lead);
      if (slow.d >= 8) add({ key: 'slow', fam: 'pace', own: true, t: slow.t, size: slow.d / 3, pins: slow.d, per: 'night', title: 'Show up warm for game 1', text: `Over your last ${full.length} full nights game 1 averages ${Math.floor(mean(a))}, and games 2 and 3 average ${Math.floor(mean(rest))}.` });
      if (fade.d >= 8) add({ key: 'fade', fam: 'pace', own: true, t: fade.t, size: fade.d / 3, pins: fade.d, per: 'night', title: 'Hold it together in game 3', text: `Over your last ${full.length} full nights games 1 and 2 average ${Math.floor(mean(lead))}, then game 3 drops to ${Math.floor(mean(c))}.` });
    }
  }
  // Most telling first. If fewer than two stand out, fill up with wherever the most pins are left (spares, first ball);
  // the ones against their own usual (`own`) never fill, a small gap there is just luck.
  for (const l of levers) if (l.pins == null) { l.pins = l.size; l.per = 'game'; }
  const ok = levers.filter(l => !l.skip && l.size > 1 && l.pins >= 1.5), pick = [];
  const take = (list, max, by = 'fam') => { for (const l of list) if (pick.length < max && !pick.some(x => x[by] === l[by])) pick.push(l); };
  take(ok.filter(l => l.t >= .9).sort((x, y) => y.t - x.t), 3);
  take(ok.filter(l => !l.own && l.t > -1.5).sort((x, y) => y.size - x.size), 2);
  take(ok.filter(l => !l.own && l.fam === 'spare').sort((x, y) => y.size - x.size), 2, 'key');   // strong first ball: both kinds of spare instead

  // best thing against the league, with where they rank (bowlers with enough chances)
  const rows = [{ id: pid, s: me }, ...data.players.filter(p => p.id !== pid).map(p => ({ id: p.id, s: samples(gamesOf(upTo, p.id).slice(-WINDOW)) }))];
  const best = [['single', 'Single-pin spares', s => s.single, 8, a => `${sum(a)} of ${a.length} picked up`], ['few', 'Picking up 2 or 3 pins', s => s.few, 8, a => `${sum(a)} of ${a.length} picked up`],
    ['strike', 'Strikes', s => s.strike, 30, a => `${pc(rate(a))} of your first balls`], ['first', 'First ball', s => s.first, 30, a => `${one(mean(a))} pins on average`],
    ['gutter', 'Staying out of the gutter', s => s.gutter.map(v => 1 - v), 60, a => `${a.length - sum(a) || 'no'} gutter ball${a.length - sum(a) === 1 ? '' : 's'} in your last ${a.length} frames`],
    ['afterSpare', 'The ball after a spare', s => s.afterSpare, 8, a => `${one(mean(a))} pins on average`], ['tenth', 'The 10th frame', s => s.mark10, 6, a => `a strike or a spare in ${sum(a)} of ${a.length}`]]
    .map(([key, title, get, min, say]) => { const field = rows.filter(r => get(r.s).length >= min).map(r => ({ id: r.id, v: mean(get(r.s)) })), mine = field.find(r => r.id === pid); if (!mine || field.length < 5) return null;
      const rank = field.filter(r => r.v > mine.v + 1e-9).length + 1; return { key, title, rank, of: field.length, say: say(get(me)) }; })
    .filter(x => x && x.rank <= x.of * .4 && !pick.some(l => l.key === x.key || (x.key === 'first' && l.fam === 'first'))).sort((a, b) => a.rank / a.of - b.rank / b.of)[0] || null;

  // the one that got away that night
  let away = null;
  for (const g of tonight) g.frames.slice(0, 9).forEach((f, i) => { const left = 10 - f.balls[0].pins; if (f.strike || f.spare || left > 3) return;
    const gain = rescore(g.str, i) - g.score; if (!away || gain > away.gain || (gain === away.gain && left < away.left)) away = { game: g.k + 1, frame: i + 1, left, from: g.score, to: g.score + gain, gain }; });
  if (away) { const s = row.series + away.gain; away.place = night.rows.filter(r => r.pid !== pid && r.series > s).length + 1; away.moved = away.place < row.place; }
  return { games: G, compare, levers: pick, strength: best, away };
}
