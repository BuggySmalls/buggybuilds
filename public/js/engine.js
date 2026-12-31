// League stats engine. Pure functions only: every number on the site is derived here
// from the raw results in data/league.json (or data/sample.json). Nothing is stored twice.

/* ------------------------------------------------------------------ *
 * Frames
 * A game's frames are one string of 10 space-separated frames:
 *   "X 7/ 81 9- X X 54 6/ X X8/"
 * X strike · / spare · 0-9 pins · - miss · G gutter (0) · F foul (0)
 * Prefix a frame with S when the first ball left a split: "S7/" "S8-"
 * ------------------------------------------------------------------ */
const PIN = c => c === 'X' ? 10 : (c === '-' || c === 'G' || c === 'F') ? 0 : /\d/.test(c) ? +c : NaN;

export function parseFrames(str) {
  if (typeof str !== 'string') return { error: 'Frames must be a string' };
  const toks = str.trim().split(/\s+/);
  if (toks.length !== 10) return { error: `Expected 10 frames, found ${toks.length}` };
  const frames = [];
  for (let i = 0; i < 10; i++) {
    let t = toks[i].toUpperCase(), split = false;
    if (t[0] === 'S') { split = true; t = t.slice(1); }
    const balls = [];          // {ch, pins, full:boolean rack was full}
    let rack = 10, full = true;
    for (let j = 0; j < t.length; j++) {
      const ch = t[j];
      let pins;
      if (ch === '/') {
        if (full) return { error: `Frame ${i + 1}: spare with no first ball` };
        pins = rack;
      } else if (ch === 'X') {
        if (!full) return { error: `Frame ${i + 1}: strike on a second ball` };
        pins = 10;
      } else {
        pins = PIN(ch);
        if (Number.isNaN(pins)) return { error: `Frame ${i + 1}: can't read "${ch}"` };
        if (pins > rack) return { error: `Frame ${i + 1}: more pins than are standing` };
        if (pins === rack && !full && ch !== '/') return { error: `Frame ${i + 1}: write a spare as "/"` };
        if (pins === 10 && full) return { error: `Frame ${i + 1}: write a strike as "X"` };
      }
      balls.push({ ch, pins, full, gutter: ch === 'G', foul: ch === 'F' });
      rack -= pins;
      if (rack === 0) { rack = 10; full = true; } else { full = false; }
    }
    // shape checks
    if (i < 9) {
      const ok = (balls.length === 1 && balls[0].ch === 'X') || (balls.length === 2 && balls[0].ch !== 'X');
      if (!ok) return { error: `Frame ${i + 1} should be a strike or two balls` };
    } else {
      const b = balls, mark = b.length >= 2 && (b[0].ch === 'X' || b[1].ch === '/');
      if (b.length < 2 || b.length > 3 || (b.length === 3 && !mark) || (b.length === 2 && mark))
        return { error: 'Frame 10 has the wrong number of balls' };
    }
    frames.push({ balls, split, strike: balls[0].ch === 'X', spare: balls[1]?.ch === '/' && balls[0].ch !== 'X' });
  }
  // score
  const rolls = frames.flatMap(f => f.balls.map(b => b.pins));
  let score = 0, r = 0;
  const running = [];
  for (let i = 0; i < 10; i++) {
    const f = frames[i];
    if (i < 9) {
      if (f.strike) { score += 10 + rolls[r + 1] + rolls[r + 2]; r += 1; }
      else if (f.spare) { score += 10 + rolls[r + 2]; r += 2; }
      else { score += rolls[r] + rolls[r + 1]; r += 2; }
    } else score += f.balls.reduce((a, b) => a + b.pins, 0);
    running.push(score);
  }
  if (running.some(Number.isNaN)) return { error: 'Frames are incomplete' };
  return { frames, score, running };
}

/** Per-game frame stats. */
export function frameStats(parsed) {
  const s = { strikes: 0, strikeOpp: 0, spares: 0, spareOpp: 0, open: 0, splits: 0, splitsMade: 0, gutters: 0,
    firstBallPins: 0, firstBalls: 0, longestStrikeRun: 0, turkeys: 0, frames: 10,
    pinsDown: parsed.frames.reduce((a, f) => a + f.balls.reduce((x, b) => x + b.pins, 0), 0) };
  let run = 0;
  parsed.frames.forEach((f, i) => {
    const b = f.balls;
    s.firstBallPins += b[0].pins; s.firstBalls++;
    // Gutter ball = 0 on the first throw of a frame (Nick, Dec 17 2026). The lane screens show "-" for every zero and never mark gutters, so it's the only kind we can be sure of.
    if (b[0].pins === 0 && !b[0].foul) s.gutters++;
    if (f.split) { s.splits++; if (b[1]?.ch === '/') s.splitsMade++; }
    b.forEach((ball, j) => {
      if (ball.full) {
        s.strikeOpp++;
        if (ball.ch === 'X') { s.strikes++; run++; if (run === 3) s.turkeys++;   // one per run of 3+, same as the Turkey badge
          s.longestStrikeRun = Math.max(s.longestStrikeRun, run); }
        else run = 0;
      } else if (j >= 1) {
        // second ball at a partial rack: a spare chance
        s.spareOpp++;
        if (ball.ch === '/') s.spares++;
      }
    });
    if (i < 9 ? (!f.strike && !f.spare) : (b[0].ch !== 'X' && b[1].ch !== '/')) s.open++;
  });
  return s;
}

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */
export const sum = a => a.reduce((x, y) => x + y, 0);
export const mean = a => a.length ? sum(a) / a.length : null;
export function stdev(a) { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(sum(a.map(x => (x - m) ** 2)) / (a.length - 1)); }
export const monthKey = d => d.slice(0, 7);
/** Title-race key for a date: its month, or a combined key like "2026-10/11" when
 *  league.championship.combine groups months into one race (Oct + Nov 2026). */
export function periodKey(data, d) {
  const k = monthKey(d), g = (data.league?.championship?.combine || []).find(a => a.includes(k));
  return g ? `${g[0]}/${g.at(-1).slice(5)}` : k;
}
/** A month or combined-month key (not a full date). */
export const isPeriodKey = k => typeof k === 'string' && /^\d{4}-\d{2}(\/\d{2})?$/.test(k);
export function monthName(key, short = false) {
  const [y, m, m2] = key.split(/[-/]/).map(Number);
  const one = mm => new Date(Date.UTC(y, mm - 1, 15)).toLocaleDateString('en-US', { month: short ? 'short' : 'long', timeZone: 'UTC' });
  return m2 ? `${one(m)}–${one(m2)} ${y}` : `${one(m)} ${y}`;
}
const trunc = x => x == null ? null : Math.floor(x);

/** Rank rows by key desc; ties share the better place. */
function placeBy(rows, key, prop = 'place') {
  const sorted = [...rows].sort((a, b) => b[key] - a[key]);
  let place = 0, prev = null;
  sorted.forEach((r, i) => { if (r[key] !== prev) { place = i + 1; prev = r[key]; } r[prop] = place; });
  return sorted;
}

/** Handicap per game from an average: a percentage of the gap to the basis, never below zero. */
export function handicapFor(avg, cfg) {
  if (avg == null) return 0;
  const basis = cfg?.basis ?? 220, pct = (cfg?.percent ?? 90) / 100;
  return Math.max(0, Math.floor((basis - avg) * pct));
}
/** Does this month rank weekly finishes on handicap series? */
export const usesHandicap = (data, month) => !!data.league?.championship?.handicapFrom && month >= data.league.championship.handicapFrom;

/* ------------------------------------------------------------------ *
 * Nights
 * ------------------------------------------------------------------ */
export function champPointsFor(place, field, cfg) {
  const table = cfg?.points || [20, 17, 15, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  return table[place - 1] ?? (cfg?.minimum ?? 1);
}

/** Turn the raw events into scored nights. */
export function buildNights(data) {
  const players = new Set(data.players.map(p => p.id));
  const champCfg = data.league?.championship || {};
  const hcCfg = data.league?.handicap || {};
  const run = {};   // games bowled before each night, for handicaps
  const window = hcCfg.games || 0;   // 0 = every game; otherwise the most recent N games
  return (data.events || [])
    .filter(e => e.status === 'completed' && e.scores && Object.keys(e.scores).length)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e, idx) => {
      const rows = [];
      for (const [pid, arr] of Object.entries(e.scores)) {
        if (!players.has(pid)) continue;
        const fr = e.frames?.[pid] || [];
        const games = [0, 1, 2].map(k => {
          let total = Number.isFinite(arr?.[k]) ? arr[k] : null;
          let fs = null, parsed = null;
          if (typeof fr[k] === 'string') {
            parsed = parseFrames(fr[k]);
            if (!parsed.error) { fs = frameStats(parsed); if (total == null) total = parsed.score; }
          }
          return total == null ? null : { total, frames: fs, running: parsed?.running || null, str: fr[k] || null };
        });
        const played = games.filter(Boolean);
        if (!played.length) continue;
        rows.push({ pid, games, totals: games.map(g => g?.total ?? null), series: sum(played.map(g => g.total)), n: played.length,
          w: 0, l: 0, t: 0 });
      }
      // wins / losses against the whole field, game by game
      for (let k = 0; k < 3; k++) {
        const bowled = rows.filter(r => r.totals[k] != null);
        for (const a of bowled) for (const b of bowled) {
          if (a === b) continue;
          if (a.totals[k] > b.totals[k]) a.w++; else if (a.totals[k] < b.totals[k]) a.l++; else a.t++;
        }
      }
      // handicap: from the average going into the night; a first-timer's own night sets it
      for (const r of rows) {
        const prior = run[r.pid];
        const recent = prior ? (window ? prior.slice(-window) : prior) : [];
        r.avgIn = recent.length ? Math.floor(sum(recent) / recent.length) : null;
        r.hdcp = handicapFor(r.avgIn ?? Math.floor(r.series / r.n), hcCfg);
        r.hdcpSeries = r.series + r.hdcp * r.n;
      }
      const month = monthKey(e.date);
      const handicap = usesHandicap(data, month);
      const ranked = placeBy(rows, 'series');
      placeBy(rows, handicap ? 'hdcpSeries' : 'series', 'pointsPlace');
      for (const r of ranked) {
        r.points = champPointsFor(r.pointsPlace, ranked.length, champCfg);
        r.nightWin = r.w > r.l;           // a winning night
      }
      // shared places split the points evenly
      const byPlace = {};
      ranked.forEach(r => (byPlace[r.pointsPlace] ||= []).push(r));
      for (const [place, group] of Object.entries(byPlace)) {
        if (group.length > 1) {
          const pts = group.map((_, i) => champPointsFor(+place + i, ranked.length, champCfg));
          const share = Math.round(mean(pts) * 10) / 10;
          group.forEach(r => r.points = share);
        }
      }
      for (const r of rows) { const a = run[r.pid] ||= []; a.push(...r.totals.filter(t => t != null)); }
      return { id: e.id || e.date, idx, date: e.date, month: periodKey(data, e.date), handicap, note: e.note || '', rows: ranked,
        byPid: Object.fromEntries(ranked.map(r => [r.pid, r])), raw: e };
    });
}

/* ------------------------------------------------------------------ *
 * Player aggregates over any slice of nights
 * ------------------------------------------------------------------ */
export function aggregate(data, nights) {
  const out = {};
  for (const p of data.players) {
    out[p.id] = { id: p.id, games: 0, pins: 0, w: 0, l: 0, t: 0, points: 0, nights: 0, nightWins: 0, hg: null, lg: null, hs: null, ls: null,
      gameTotals: [], byGame: [[], [], []], seriesList: [], frameGames: 0,
      strikes: 0, strikeOpp: 0, spares: 0, spareOpp: 0, open: 0, splits: 0, splitsMade: 0, gutters: 0, firstBallPins: 0, firstBalls: 0, longestStrikeRun: 0, turkeys: 0, g150: 0, framesBowled: 0,
      pinsDown: 0, frameScore: 0, hiPinsDown: null };
  }
  for (const n of nights) for (const r of n.rows) {
    const s = out[r.pid]; if (!s) continue;
    s.nights++; s.w += r.w; s.l += r.l; s.t += r.t; s.points += r.points; if (r.nightWin) s.nightWins++;
    r.games.forEach((g, k) => {
      if (!g) return;
      s.games++; s.pins += g.total; s.gameTotals.push(g.total); s.byGame[k].push(g.total);
      if (g.total >= 150) s.g150++;
      if (s.hg == null || g.total > s.hg.v) s.hg = { v: g.total, date: n.date, game: k + 1 };
      if (s.lg == null || g.total < s.lg.v) s.lg = { v: g.total, date: n.date, game: k + 1 };
      if (g.frames) {
        s.frameGames++; s.framesBowled += 10;
        for (const key of ['strikes', 'strikeOpp', 'spares', 'spareOpp', 'open', 'splits', 'splitsMade', 'gutters', 'firstBallPins', 'firstBalls', 'pinsDown', 'turkeys']) s[key] += g.frames[key];
        s.frameScore += g.total;
        if (!s.hiPinsDown || g.frames.pinsDown > s.hiPinsDown.v) s.hiPinsDown = { v: g.frames.pinsDown, score: g.total, date: n.date, game: k + 1 };
        s.longestStrikeRun = Math.max(s.longestStrikeRun, g.frames.longestStrikeRun);
      }
    });
    s.seriesList.push({ date: n.date, series: r.series, n: r.n, place: r.place, field: n.rows.length });
    if (r.n === 3) {
      if (s.hs == null || r.series > s.hs.v) s.hs = { v: r.series, date: n.date };
      if (s.ls == null || r.series < s.ls.v) s.ls = { v: r.series, date: n.date };
    }
  }
  for (const s of Object.values(out)) {
    s.avg = s.games ? trunc(s.pins / s.games) : null;
    s.avgExact = s.games ? s.pins / s.games : null;
    s.gameAvg = s.byGame.map(a => a.length ? trunc(mean(a)) : null);
    s.winPct = (s.w + s.l + s.t) ? (s.w + s.t / 2) / (s.w + s.l + s.t) : null;
    s.consistency = stdev(s.gameTotals);
    s.hasFrames = s.frameGames > 0;
    s.strikePct = s.strikeOpp ? s.strikes / s.strikeOpp : null;
    s.sparePct = s.spareOpp ? s.spares / s.spareOpp : null;
    s.firstBallAvg = s.firstBalls ? s.firstBallPins / s.firstBalls : null;
    s.pinsPerFrame = s.games ? s.pins / s.games / 10 : null;
    s.pinsDownPerGame = s.frameGames ? s.pinsDown / s.frameGames : null;
    s.bonusPins = s.frameGames ? s.frameScore - s.pinsDown : null;          // what strikes and spares added on top
    s.bonusShare = s.frameScore ? (s.frameScore - s.pinsDown) / s.frameScore : null;
  }
  return out;
}

/** Streak of winning / losing nights, most recent first. */
export function nightStreak(nights, pid) {
  let kind = null, len = 0;
  for (let i = nights.length - 1; i >= 0; i--) {
    const r = nights[i].byPid[pid]; if (!r) continue;   // missed nights don't break a streak
    const k = r.w > r.l ? 'W' : r.w < r.l ? 'L' : 'T';
    if (kind == null) { kind = k; len = 1; } else if (k === kind) len++; else break;
  }
  return kind ? { kind, len } : null;
}
export function longestNightStreak(nights, pid, want) {
  let best = 0, cur = 0, from = null, bestRange = null;
  for (const n of nights) {
    const r = n.byPid[pid]; if (!r) continue;
    const k = r.w > r.l ? 'W' : r.w < r.l ? 'L' : 'T';
    if (k === want) { if (!cur) from = n.date; cur++; if (cur > best) { best = cur; bestRange = [from, n.date]; } } else cur = 0;
  }
  return { len: best, range: bestRange };
}

/* ------------------------------------------------------------------ *
 * Season slices
 * ------------------------------------------------------------------ */
/** Every season in order. With league.monthlySeasons (Nick, Dec 31 2026: "each month is a season") the open-ended last
 *  season stops at the end of its month and every month after it is a season of its own, starting on that month's first
 *  league night. Nobody has to add them. Always reaches at least 11 weeks past the last logged night. */
export function seasonList(data) {
  const L = data.league || {}, list = L.seasons || [], last = list.at(-1);
  if (!L.monthlySeasons || !last || last.end) return list;
  const out = list.slice(0, -1), logged = (data.events || []).reduce((m, e) => (e.date > m ? e.date : m), last.start);
  const a = addDays(last.start, 7 * 15), b = addDays(logged, 7 * 11), until = a > b ? a : b;
  for (let d = last.start, key = null; d <= until; d = addDays(d, 7)) {
    const k = periodKey(data, d); if (k === key) continue;
    const [y, m, m2] = k.split(/[-/]/).map(Number);
    out.push({ name: key ? monthName(k) : last.name || monthName(k), start: d, end: new Date(Date.UTC(y, m2 || m, 0)).toISOString().slice(0, 10) });
    key = k;
  }
  return out;
}
export function seasonOf(data, date) {
  const seasons = seasonList(data);
  return seasons.find(s => date >= s.start && (!s.end || date <= s.end)) || null;
}
export function currentSeason(data, today) {
  const seasons = seasonList(data);
  return seasons.find(s => today >= s.start && (!s.end || today <= s.end)) || [...seasons].reverse().find(s => s.start <= today) || seasons[0] || null;
}

/* ------------------------------------------------------------------ *
 * Standings
 * ------------------------------------------------------------------ */
export const SORTS = {
  avg: s => s.avgExact ?? -1, pins: s => s.pins, games: s => s.games, w: s => s.w, l: s => -s.l, winPct: s => s.winPct ?? -1,
  points: s => s.points, pinsDown: s => s.hasFrames ? s.pinsDown : -1, hdcp: s => s.avgExact == null ? -999 : -s.avgExact, strikePct: s => s.strikePct ?? -1, sparePct: s => s.sparePct ?? -1, hg: s => s.hg?.v ?? -1, hs: s => s.hs?.v ?? -1,
};
export function standings(data, nights, sortKey = 'points') {
  const agg = aggregate(data, nights);
  const rows = data.players.filter(p => p.active !== false || agg[p.id].games).map(p => ({ ...agg[p.id], player: p, streak: nightStreak(nights, p.id) }));
  const f = SORTS[sortKey] || SORTS.points;
  rows.sort((a, b) => (f(b) - f(a)) || ((b.avgExact ?? -1) - (a.avgExact ?? -1)) || (b.pins - a.pins) || a.player.name.localeCompare(b.player.name));
  return rows;
}

/* ------------------------------------------------------------------ *
 * Monthly championships (points by weekly finish, scratch)
 * ------------------------------------------------------------------ */
export function months(data, nights, today) {
  const keys = [...new Set(nights.map(n => n.month))];
  const sched = scheduleDates(data);
  return keys.map(key => {
    const mNights = nights.filter(n => n.month === key);
    const table = standings(data, mNights, 'points').filter(r => r.nights);
    table.sort((a, b) => b.points - a.points || b.w - a.w || b.pins - a.pins);
    const remaining = sched.filter(d => periodKey(data, d) === key && d > (mNights.at(-1)?.date || '') && d >= today.slice(0, 10)).length;
    const lastSched = sched.filter(d => periodKey(data, d) === key).at(-1);
    const done = remaining === 0 && (today.slice(0, 10) > (lastSched || mNights.at(-1).date) || keys.indexOf(key) < keys.length - 1);
    // cumulative points by night for the race chart
    const race = table.map(r => {
      let c = 0;
      return { pid: r.id, pts: mNights.map(n => (c += n.byPid[r.id]?.points || 0)) };
    });
    // Nick can crown a different champion by hand: championship.champions["<key>"] = {pid, by?, note?}
    const fix = data.league?.championship?.champions?.[key], fixRow = fix && table.find(r => r.id === fix.pid);
    const champion = done ? (fixRow || table[0]) : null;
    return { key, nights: mNights, table, remaining, done, champion, champBy: fixRow ? (fix.by || 'points') : 'points', champNote: fixRow ? fix.note || null : null, leader: table[0], race };
  });
}
export function championships(data, nights, today) {
  const ms = months(data, nights, today);
  const counts = {};
  for (const m of ms) if (m.champion) (counts[m.champion.id] ||= []).push(m.key);
  return { months: ms, counts };
}

/* ------------------------------------------------------------------ *
 * Schedule
 * ------------------------------------------------------------------ */
export function scheduleDates(data) {
  const L = data.league || {};
  const out = [];
  for (const s of seasonList(data)) {
    const start = new Date(s.start + 'T12:00:00Z');
    const end = new Date((s.end || addDays(s.start, 7 * 15)) + 'T12:00:00Z');
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 7)) {
      const iso = d.toISOString().slice(0, 10);
      if (!(L.skipDates || []).includes(iso)) out.push(iso);
    }
  }
  for (const e of data.events || []) if (!out.includes(e.date)) out.push(e.date);
  return out.sort();
}
function addDays(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

/** Next bowling night as an absolute time, using the league's timezone offset for that date. */
export function nextNight(data, now = new Date()) {
  const L = data.league || {};
  const tz = L.timezone || 'America/New_York';
  const [hh, mm] = (L.startTime || '19:15').split(':').map(Number);
  const done = new Set((data.events || []).filter(e => e.status === 'completed').map(e => e.date));
  for (const d of scheduleDates(data)) {
    if (done.has(d)) continue;
    const start = zonedTime(d, hh, mm, tz);
    const end = new Date(start.getTime() + 3 * 3600e3);
    if (end > now) return { date: d, start, live: now >= start, event: (data.events || []).find(e => e.date === d) };
  }
  return null;
}
export function zonedTime(dateISO, hh, mm, tz) {
  // find the UTC instant whose wall-clock time in tz is dateISO hh:mm
  const guess = new Date(`${dateISO}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`);
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const parts = Object.fromEntries(fmt.formatToParts(guess).map(p => [p.type, p.value]));
  const asIfUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
  return new Date(guess.getTime() - (asIfUTC - guess.getTime()));
}

/* ------------------------------------------------------------------ *
 * Head to head (game by game, same night, same game number)
 * ------------------------------------------------------------------ */
export function headToHead(nights, a, b) {
  const h = { w: 0, l: 0, t: 0, games: 0, aPins: 0, bPins: 0, aHigh: null, bHigh: null, bigWin: null, bigLoss: null, matchups: [], streak: null };
  const seq = [];
  for (const n of nights) {
    const ra = n.byPid[a], rb = n.byPid[b];
    if (!ra || !rb) continue;
    const games = [];
    for (let k = 0; k < 3; k++) {
      const x = ra.totals[k], y = rb.totals[k];
      if (x == null || y == null) { games.push(null); continue; }
      h.games++; h.aPins += x; h.bPins += y;
      if (x > y) { h.w++; seq.push('W'); } else if (x < y) { h.l++; seq.push('L'); } else { h.t++; seq.push('T'); }
      if (!h.aHigh || x > h.aHigh.v) h.aHigh = { v: x, date: n.date };
      if (!h.bHigh || y > h.bHigh.v) h.bHigh = { v: y, date: n.date };
      const m = x - y;
      if (m > 0 && (!h.bigWin || m > h.bigWin.v)) h.bigWin = { v: m, date: n.date, score: [x, y] };
      if (m < 0 && (!h.bigLoss || -m > h.bigLoss.v)) h.bigLoss = { v: -m, date: n.date, score: [x, y] };
      games.push([x, y]);
    }
    if (games.some(Boolean)) h.matchups.push({ date: n.date, games, aSeries: ra.series, bSeries: rb.series });
  }
  if (seq.length) { const last = seq.at(-1); let len = 0; for (let i = seq.length - 1; i >= 0 && seq[i] === last; i--) len++; h.streak = { kind: last, len }; }
  h.aAvg = h.games ? h.aPins / h.games : null; h.bAvg = h.games ? h.bPins / h.games : null;
  return h;
}

export function rivalries(data, nights, limit = 6) {
  const ids = data.players.filter(p => p.active !== false).map(p => p.id);
  const list = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const h = headToHead(nights, ids[i], ids[j]);
    if (h.games < 3) continue;
    const closeness = 1 - Math.abs(h.w - h.l) / h.games;
    const pinGap = Math.abs(h.aAvg - h.bAvg);
    list.push({ a: ids[i], b: ids[j], h, score: closeness * 2 + h.games / 30 - pinGap / 40 });
  }
  return list.sort((x, y) => y.score - x.score).slice(0, limit);
}

/* ------------------------------------------------------------------ *
 * Power rankings
 * Weights: last-3-nights average 35%, season average 25%, win % vs field 20%,
 * consistency 10%, trend (recent minus season) 10%. Strength of competition is
 * built in because wins come from beating the whole field.
 * ------------------------------------------------------------------ */
function z(vals) { const m = mean(vals), sd = stdev(vals) || 1; return vals.map(v => (v - m) / sd); }
export function powerRankings(data, nights, uptoIdx = nights.length - 1) {
  const slice = nights.slice(0, uptoIdx + 1);
  if (!slice.length) return [];
  const agg = aggregate(data, slice);
  const recent = aggregate(data, slice.slice(-3));
  // Only bowlers with a game in the last three nights (Nick, Dec 22 2026)
  const ids = data.players.filter(p => p.active !== false && recent[p.id].games).map(p => p.id);
  if (!ids.length) return [];
  const rec = ids.map(id => recent[id].avgExact ?? agg[id].avgExact);
  const sea = ids.map(id => agg[id].avgExact);
  const win = ids.map(id => agg[id].winPct ?? 0.5);
  const con = ids.map(id => -(agg[id].consistency ?? 25));
  const tre = ids.map((id, i) => rec[i] - sea[i]);
  const [zr, zs, zw, zc, zt] = [rec, sea, win, con, tre].map(z);
  const rows = ids.map((id, i) => ({ id, score: .35 * zr[i] + .25 * zs[i] + .2 * zw[i] + .1 * zc[i] + .1 * zt[i], recentAvg: rec[i], seasonAvg: sea[i], winPct: win[i], trend: tre[i] }));
  rows.sort((a, b) => b.score - a.score);
  // manual override for this week, if any
  const eventId = slice.at(-1).id;
  const ov = data.powerRankings?.[eventId]?.order;
  if (Array.isArray(ov) && ov.length) {
    const pos = Object.fromEntries(ov.map((id, i) => [id, i]));
    rows.sort((a, b) => (pos[a.id] ?? 999) - (pos[b.id] ?? 999) || b.score - a.score);
  }
  rows.forEach((r, i) => r.rank = i + 1);
  return rows;
}

/* ------------------------------------------------------------------ *
 * Records: Hall of Fame / Hall of Shame
 * ------------------------------------------------------------------ */
export function records(data, nights, champs) {
  const agg = aggregate(data, nights);
  const P = Object.values(agg).filter(s => s.games);
  const best = (list, f, dir = 1) => list.reduce((m, x) => { const v = f(x); return v == null ? m : (!m || dir * (v - m.v) > 0 ? { v, x } : m); }, null);
  const fame = [], shame = [];
  const add = (arr, title, r, fmt, date, frames = false) => { if (r) arr.push({ title, holder: r.x.id ?? r.x.pid, value: fmt(r.v), date: date?.(r) ?? null, frames }); };

  // game-level scans
  let hiGame = null, loGame = null, hiSer = null, loSer = null, collapse = null, gutterNight = null, openNight = null;
  for (const n of nights) for (const r of n.rows) {
    r.games.forEach((g, k) => {
      if (!g) return;
      if (!hiGame || g.total > hiGame.v) hiGame = { v: g.total, x: r, date: n.date };
      if (!loGame || g.total < loGame.v) loGame = { v: g.total, x: r, date: n.date };
    });
    if (r.n === 3) {
      if (!hiSer || r.series > hiSer.v) hiSer = { v: r.series, x: r, date: n.date };
      if (!loSer || r.series < loSer.v) loSer = { v: r.series, x: r, date: n.date };
      const drop = r.totals[0] - r.totals[2];
      if (!collapse || drop > collapse.v) collapse = { v: drop, x: r, date: n.date, detail: `${r.totals[0]} to ${r.totals[2]}` };
    }
    const gut = sum(r.games.map(g => g?.frames?.gutters || 0)), opn = sum(r.games.map(g => g?.frames?.open || 0));
    if (r.games.some(g => g?.frames)) {
      if (gut && (!gutterNight || gut > gutterNight.v)) gutterNight = { v: gut, x: r, date: n.date };
      if (!openNight || opn > openNight.v) openNight = { v: opn, x: r, date: n.date };
    }
  }
  const d = r => r.date;
  // Hall of Fame
  const champCounts = champs ? Object.entries(champs.counts).map(([id, ms]) => ({ id, v: ms.length })) : [];
  const mostChamps = champCounts.reduce((m, x) => !m || x.v > m.v ? { v: x.v, x } : m, null);
  add(fame, 'Most monthly championships', mostChamps, v => `${v}`);
  add(fame, 'Highest average', best(P.filter(s => s.games >= 9), s => s.avgExact), v => `${Math.floor(v)}`);
  add(fame, 'Highest game', hiGame, v => `${v}`, d);
  add(fame, 'Highest series', hiSer, v => `${v}`, d);
  add(fame, 'Most strikes', best(P.filter(s => s.hasFrames), s => s.strikes), v => `${v}`, null, true);
  add(fame, 'Most game wins vs. the field', best(P, s => s.w), v => `${v}`);
  const streaks = P.map(s => ({ id: s.id, ...longestNightStreak(nights, s.id, 'W') }));
  add(fame, 'Longest winning-night streak', best(streaks, s => s.len || null), v => `${v} nights`, r => r.x.range?.[1]);
  add(fame, 'Most strikes in a row', best(P.filter(s => s.hasFrames), s => s.longestStrikeRun || null), v => `${v}`, null, true);
  // Best single month: most points in a completed or current month
  if (champs) {
    let bm = null;
    for (const m of champs.months) for (const r of m.table) if (!bm || r.points > bm.v) bm = { v: r.points, x: r, date: m.key };
    add(fame, 'Best month', bm, v => `${v} pts`, r => r.date);
  }
  // Hall of Shame
  add(shame, 'Lowest game', loGame, v => `${v}`, d);
  add(shame, 'Most gutter balls in a night', gutterNight, v => `${v}`, d, true);
  add(shame, 'Worst series', loSer, v => `${v}`, d);
  if (collapse && collapse.v > 0) shame.push({ title: 'Biggest collapse', holder: collapse.x.pid, value: `−${collapse.v}`, detail: collapse.detail, date: collapse.date });
  const lstreaks = P.map(s => ({ id: s.id, ...longestNightStreak(nights, s.id, 'L') }));
  add(shame, 'Longest losing-night streak', best(lstreaks, s => s.len || null), v => `${v} nights`, r => r.x.range?.[1]);
  // Largest head-to-head defeat: biggest single-game margin between any two bowlers
  let blow = null;
  for (const n of nights) for (let k = 0; k < 3; k++) {
    const g = n.rows.filter(r => r.totals[k] != null);
    if (g.length < 2) continue;
    const hi = g.reduce((m, r) => r.totals[k] > m.totals[k] ? r : m), lo = g.reduce((m, r) => r.totals[k] < m.totals[k] ? r : m);
    const m = hi.totals[k] - lo.totals[k];
    if (!blow || m > blow.v) blow = { v: m, x: lo, date: n.date, detail: `${hi.totals[k]}–${lo.totals[k]} against ${hi.pid}` , by: hi.pid };
  }
  if (blow) shame.push({ title: 'Largest single-game defeat', holder: blow.x.pid, value: `−${blow.v}`, date: blow.date, by: blow.by, scoreline: blow.detail });
  add(shame, 'Most open frames in a night', openNight, v => `${v}`, d, true);
  if (champs) {
    let wm = null;
    for (const m of champs.months.filter(m => m.done)) for (const r of m.table) if (r.nights >= Math.max(2, m.nights.length - 1) && (!wm || r.points < wm.v)) wm = { v: r.points, x: r, date: m.key };
    add(shame, 'Worst championship month', wm, v => `${v} pts`, r => r.date);
  }
  // custom records added by the commissioner
  for (const c of data.customRecords || []) (c.kind === 'shame' ? shame : fame).push({ title: c.title, holder: c.holder, value: c.value, date: c.date, custom: true, detail: c.detail });
  return { fame, shame };
}

/* ------------------------------------------------------------------ *
 * Weekly awards (auto-nominated; data.awards[eventId] can override)
 * ------------------------------------------------------------------ */
export const AWARD_DEFS = [
  { key: 'botw', name: 'Bowler of the Week', tone: 'fame' },
  { key: 'improved', name: 'Most Improved', tone: 'fame' },
  { key: 'strikeKing', name: 'Strike King', tone: 'fame', frames: true },
  { key: 'spareMaster', name: 'Spare Master', tone: 'fame', frames: true },
  { key: 'clutch', name: 'Clutch Performer', tone: 'fame' },
  { key: 'upset', name: 'Biggest Upset', tone: 'fame' },
  { key: 'choke', name: 'Biggest Choke', tone: 'shame' },
  { key: 'inconsistent', name: 'Most Inconsistent', tone: 'shame' },
  { key: 'worst', name: 'Worst Performance', tone: 'shame' },
  { key: 'fraud', name: 'Biggest Fraud of the Week', tone: 'shame' },
];
export function weeklyAwards(data, nights, idx) {
  const n = nights[idx]; if (!n) return [];
  const before = aggregate(data, nights.slice(0, idx));
  const out = {};
  const full = n.rows.filter(r => r.n === 3);
  const pick = (list, f, why) => { const r = list.reduce((m, x) => { const v = f(x); return v == null ? m : (!m || v > m.v ? { v, x } : m); }, null); return r ? { pid: r.x.pid, why: why(r.x, r.v) } : null; };
  const avgOf = pid => before[pid]?.avgExact;
  out.botw = pick(n.rows, r => r.series, r => `${r.series} series, first of ${n.rows.length}`);
  out.improved = pick(full.filter(r => avgOf(r.pid) != null), r => r.series / 3 - avgOf(r.pid), (r, v) => `+${Math.round(v * 3)} pins over their average`);
  const fr = n.rows.filter(r => r.games.some(g => g?.frames));
  const fsum = (r, k) => sum(r.games.map(g => g?.frames?.[k] || 0));
  out.strikeKing = pick(fr, r => fsum(r, 'strikes') || null, r => `${fsum(r, 'strikes')} strikes`);
  out.spareMaster = pick(fr.filter(r => fsum(r, 'spareOpp') >= 6), r => fsum(r, 'spares') / fsum(r, 'spareOpp'), r => `${fsum(r, 'spares')} of ${fsum(r, 'spareOpp')} spares`);
  // Clutch: best game 3 relative to the night's average game 3
  const g3 = full.map(r => r.totals[2]); const g3avg = mean(g3);
  out.clutch = pick(full, r => r.totals[2] - g3avg, r => `${r.totals[2]} in the final game`);
  // Upset: lowest-average bowler who beat the most higher-average bowlers
  out.upset = pick(full.filter(r => avgOf(r.pid) != null), r => {
    const beat = full.filter(o => o !== r && avgOf(o.pid) != null && avgOf(o.pid) > avgOf(r.pid) && r.series > o.series);
    return beat.length ? sum(beat.map(o => avgOf(o.pid) - avgOf(r.pid))) : null;
  }, r => `Outscored bowlers who average more`);
  out.choke = pick(full.filter(r => avgOf(r.pid) != null), r => avgOf(r.pid) * 3 - r.series, (r, v) => `${Math.round(v)} pins under their average`);
  out.inconsistent = pick(full, r => Math.max(...r.totals) - Math.min(...r.totals), (r, v) => `${v}-pin swing between games`);
  out.worst = (() => { const r = [...full].sort((a, b) => a.series - b.series)[0]; return r ? { pid: r.pid, why: `${r.series} series` } : null; })();
  // Fraud: a top-third average bowler who finished bottom half
  const ranked = full.filter(r => avgOf(r.pid) != null).sort((a, b) => avgOf(b.pid) - avgOf(a.pid));
  const top = ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 3)));
  out.fraud = pick(top.filter(r => r.place > n.rows.length / 2), r => r.place, r => `Top-${top.length} average, finished ${ordinal(r.place)}`);
  // manual picks win
  const manual = data.awards?.[n.id] || {};
  for (const [k, v] of Object.entries(manual)) out[k] = typeof v === 'string' ? { pid: v, why: 'Commissioner’s pick', manual: true } : { ...v, manual: true };
  return AWARD_DEFS.map(def => ({ ...def, winner: out[def.key] || null })).filter(a => a.winner && (!a.frames || fr.length));
}
export function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

/* ------------------------------------------------------------------ *
 * Achievements
 * ------------------------------------------------------------------ */
export const BADGES = [
  // skill
  { key: 'firstStrike', name: 'Strike!', desc: 'A game with at least one strike. Levels up on total strikes', frames: true, icon: 'X', steps: [10, 25, 50, 100, 250], unit: 'strikes' },
  { key: 'turkey', name: 'Turkey', desc: 'Three strikes in a row', frames: true, icon: 'XXX' },
  { key: 'hambone', tier: 'rare', name: 'Hambone', desc: 'Four strikes in a row', frames: true, icon: '4X' },
  { key: 'fiveBagger', tier: 'rare', name: 'Five-Bagger', desc: 'Five strikes in a row', frames: true, icon: '5X' },
  { key: 'wildTurkey', tier: 'rare', name: 'Wild Turkey', desc: 'Three strikes in the 10th frame', frames: true, icon: 'XXX' },
  { key: 'cleanGame', tier: 'rare', name: 'Clean Game', desc: 'A game with no open frames', frames: true, icon: '✓' },
  { key: 'dutch200', tier: 'legend', name: 'Dutch 200', desc: 'Strike, spare, strike, spare… exactly 200', frames: true, icon: 'X/' },
  { key: 'turkeyBuzzard', name: 'Turkey Buzzard', desc: 'Three spares in a row', frames: true, icon: '///' },
  { key: 'splitHappens', name: 'Split Happens', desc: 'Picked up a split', frames: true, icon: 'S' },
  { key: 'club150', name: '150 Club', desc: 'Bowled a 150 game', icon: '150' },
  { key: 'club200', tier: 'rare', name: '200 Club', desc: 'Bowled a 200 game', icon: '200' },
  { key: 'club250', tier: 'legend', name: '250 Club', desc: 'Bowled a 250 game', icon: '250' },
  { key: 'perfect', tier: 'legend', name: 'Perfect Game', desc: 'Bowled a 300', icon: '300', gold: true },
  { key: 'series600', tier: 'rare', name: '600 Series', desc: 'Three games totaling 600', icon: '600' },
  // Nick's notes, Dec 17 2026: white bubble-letter "3/5" = three-fifths of a perfect game, a 180 on the nose, nothing else (Nick). Key kept from a first draft
  { key: 'threeFifteen', tier: 'legend', name: '3/5', desc: 'A 180 game on the nose, three-fifths of a perfect game', icon: '3/5' },
  { key: 'series700', tier: 'legend', name: '700 Series', desc: 'Three games totaling 700', icon: '700', gold: true },
  { key: 'hatTrick', name: 'Hat Trick', desc: 'All three games above your average', icon: '3↑' },
  { key: 'triplicate', tier: 'rare', name: 'Triplicate', desc: 'The same score all three games', icon: '=' },
  { key: 'cleanSweep', tier: 'rare', name: 'Clean Sweep', desc: 'Top score in all three games of a night', icon: '1·1·1' },
  { key: 'giantKiller', name: 'Giant Killer', desc: 'Outscored the league leader’s series', icon: 'GK' },
  { key: 'comeback', name: 'Comeback King', desc: 'Game 3 at least 50 pins better than game 1', icon: '↗' },
  { key: 'heater', name: 'Heater', desc: 'Three winning nights in a row', icon: '🔥' },
  { key: 'tenWins', tier: 'rare', name: 'Ten Winning Nights', desc: 'Every 10 nights beating more of the field than not', icon: '10' },
  { key: 'strikeMachine', tier: 'rare', name: 'Strike Machine', desc: 'Every 50 career strikes', frames: true, icon: '50X' },
  { key: 'rivalry', tier: 'rare', name: 'Rivalry Dominator', desc: 'Won 10+ games against one bowler, 75% or more of them', icon: 'VS' },
  // league
  { key: 'firstChamp', tier: 'rare', name: 'Champion', desc: 'Won a monthly championship', icon: '★', gold: true },
  { key: 'mostPoints', tier: 'rare', name: 'Most Points', desc: 'Most points in a title race the champion won another way', icon: 'PTS', silver: true },
  { key: 'threeChamp', tier: 'legend', name: 'Dynasty', desc: 'Every three monthly championships', icon: '★★★', gold: true },
  { key: 'improved', name: 'Most Improved', desc: 'Won a weekly Most Improved award', icon: '↑' },
  // Cereal Bowlers originals
  { key: 'completeBreakfast', tier: 'rare', name: 'Complete Breakfast', desc: 'Bowled every night of a month', icon: '🥣' },
  { key: 'bowlOfWeek', tier: 'rare', name: 'Bowl of the Week', desc: 'Every three Bowler of the Week wins', icon: 'BOW' },
  { key: 'milkRun', tier: 'rare', name: 'Milk Run', desc: 'Five weeks in a row improving your series', icon: '🥛' },
  // hall of shame
  { key: 'soggy', name: 'Soggy Cereal', desc: 'A game under 100', tone: 'shame', icon: '<100' },
  { key: 'gutterBunny', name: 'Gutter Bunny', desc: 'Three or more gutter balls in one game', frames: true, tone: 'shame', icon: 'G' },
  { key: 'heartbreaker', name: 'Heartbreaker', desc: 'Lost a game to someone by 1 pin', tone: 'shame', icon: '−1' },
  { key: 'fade', name: 'The Fade', desc: 'Each game worse than the last, down 50+ pins', tone: 'shame', icon: '↘' },
  { key: 'bridesmaid', tier: 'rare', name: 'Bridesmaid', desc: 'Every three 2nd-place nights', tone: 'shame', icon: '2nd' },
  { key: 'lubedUp', tier: 'rare', name: 'Lubed Up', desc: 'Slipped on the lane', tone: 'shame', manual: true, icon: '💦' },
];

// Badge levels (Nick, Dec 17 2026): regular 1/3/5/10/25, rare (tier) 1/2/3/5/10, legendary (tier 'legend') is Diamond the first time. A badge can set its own `steps` (Strike! counts every strike).
export const LEVELS = ['Silver', 'Gold', 'Emerald', 'Platinum', 'Diamond'];
export const LEVEL_STEPS = [1, 3, 5, 10, 25];
export const RARE_STEPS = [1, 2, 3, 5, 10];
export const badgeSteps = key => { const b = BADGES.find(b => b.key === key); return b?.steps || (b?.tier === 'rare' ? RARE_STEPS : LEVEL_STEPS); };
export const badgeTier = b => b.tier === 'legend' ? 'Legendary' : b.tier === 'rare' ? 'Rare' : 'Regular';
// → { n: what counts toward the level, level: 0 (none) to 5 (Diamond), name, next: {name, at} | null }
export function badgeLevel(key, got) {
  if (BADGES.find(b => b.key === key)?.tier === 'legend') { const n = got?.count || 0; return { n, level: n ? 5 : 0, name: n ? 'Diamond' : '', next: n ? null : { name: 'Diamond', at: 1 } }; }
  const steps = badgeSteps(key), n = got?.n ?? got?.count ?? 0, level = steps.filter(s => n >= s).length;
  return { n, level, name: LEVELS[level - 1] || '', next: level < steps.length ? { name: LEVELS[level], at: steps[level] } : null };
}

/**
 * Badges can be earned again and again. Returns earned[pid][key] = { count, first, last }.
 * Manual badges come from data.badges = [{ pid, key, date, note? }].
 */
export function achievements(data, nights, champs) {
  const agg = aggregate(data, nights);
  const earned = Object.fromEntries(data.players.map(p => [p.id, {}]));
  // log: every time it was earned → {date, game (1-3 or null), times, detail}
  const give = (pid, key, date, times = 1, info = {}) => {
    if (!earned[pid] || times <= 0) return;
    const e = earned[pid][key] ||= { count: 0, n: 0, first: date || null, last: null, log: [] };
    const was = badgeLevel(key, e).level; e.n += info.n ?? times;
    const now = badgeLevel(key, e);
    e.count += times; if (date) { e.last = date; e.first ||= date; }
    e.log.push({ date: date || null, game: info.game ?? null, times, detail: info.detail ?? null, ...(now.level > was && now.level > 1 && { up: now.name }) });
  };
  const strikeRuns = g => {           // lengths of every run of strikes across the game
    const p = parseFrames(g.str); if (p.error) return [];
    const runs = []; let run = 0;
    for (const f of p.frames) for (const b of f.balls) if (b.full) { if (b.ch === 'X') run++; else { if (run) runs.push(run); run = 0; } }
    if (run) runs.push(run);
    return runs;
  };
  const leaderBefore = idx => { if (idx < 1) return null; const t = standings(data, nights.slice(0, idx), 'points').filter(r => r.games); return t[0]?.id || null; };
  const seconds = {}, botw = {};
  nights.forEach((n, idx) => {
    const leader = leaderBefore(idx), leaderRow = leader && n.byPid[leader];
    const top = [0, 1, 2].map(k => Math.max(...n.rows.map(r => r.totals[k] ?? -1)));
    for (const r of n.rows) {
      r.games.forEach((g, k) => {
        if (!g) return;
        const G = (detail = `scored ${g.total}`) => ({ game: k + 1, detail });
        if (g.total >= 150) give(r.pid, 'club150', n.date, 1, G());
        if (g.total >= 200) give(r.pid, 'club200', n.date, 1, G());
        if (g.total >= 250) give(r.pid, 'club250', n.date, 1, G());
        if (g.total === 300) give(r.pid, 'perfect', n.date, 1, G());
        if (g.total === 180) give(r.pid, 'threeFifteen', n.date, 1, G());
        if (g.total < 100) give(r.pid, 'soggy', n.date, 1, G());
        { const o = n.rows.find(o => o !== r && o.totals[k] != null && o.totals[k] - g.total === 1); if (o) give(r.pid, 'heartbreaker', n.date, 1, G(`${g.total} to ${o.totals[k]} vs ${data.players.find(p => p.id === o.pid)?.name || o.pid}`)); }
        if (g.frames && g.str) {
          const runs = strikeRuns(g);
          if (g.frames.strikes) give(r.pid, 'firstStrike', n.date, 1, { ...G(`${g.frames.strikes} strike${g.frames.strikes === 1 ? '' : 's'}`), n: g.frames.strikes });
          give(r.pid, 'turkey', n.date, runs.filter(x => x >= 3).length, G());
          give(r.pid, 'hambone', n.date, runs.filter(x => x >= 4).length, G());
          give(r.pid, 'fiveBagger', n.date, runs.filter(x => x >= 5).length, G());
          const p = parseFrames(g.str);
          if (p.frames[9].balls.length === 3 && p.frames[9].balls.every(b => b.ch === 'X')) give(r.pid, 'wildTurkey', n.date, 1, G());
          if (g.frames.open === 0) give(r.pid, 'cleanGame', n.date, 1, G());
          const mark = f => f.strike || f.balls[1]?.ch === '/';
          if (g.total === 200 && p.frames.every(mark) && p.frames.every((f, i) => i === 0 || f.strike !== p.frames[i - 1].strike)) give(r.pid, 'dutch200', n.date, 1, G());
          give(r.pid, 'splitHappens', n.date, g.frames.splitsMade, G());
          { let run = 0, n3 = 0; for (const f of p.frames) { if (f.spare) { run++; if (run === 3) n3++; } else run = 0; } give(r.pid, 'turkeyBuzzard', n.date, n3, G('three spares in a row')); }
          if (g.frames.gutters >= 3) give(r.pid, 'gutterBunny', n.date, 1, G(`${g.frames.gutters} gutters`));
        }
      });
      if (r.n === 3) {
        if (r.series >= 600) give(r.pid, 'series600', n.date, 1, { detail: `${r.totals.join(' / ')} · ${r.series} series` });
        if (r.series >= 700) give(r.pid, 'series700', n.date, 1, { detail: `${r.totals.join(' / ')} · ${r.series} series` });
        if (r.totals[2] - r.totals[0] >= 50) give(r.pid, 'comeback', n.date, 1, { detail: `${r.totals.join(' / ')} · ${r.series} series` });
        if (r.avgIn != null && r.totals.every(t => t > r.avgIn)) give(r.pid, 'hatTrick', n.date, 1, { detail: `${r.totals.join(' / ')} · ${r.series} series` });
        if (r.totals[0] === r.totals[1] && r.totals[1] === r.totals[2]) give(r.pid, 'triplicate', n.date, 1, { detail: `${r.totals.join(' / ')} · ${r.series} series` });
        if (r.totals.every((t, k) => t === top[k]) && n.rows.length > 1) give(r.pid, 'cleanSweep', n.date, 1, { detail: `${r.totals.join(' / ')} · ${r.series} series` });
        if (r.totals[0] > r.totals[1] && r.totals[1] > r.totals[2] && r.totals[0] - r.totals[2] >= 50) give(r.pid, 'fade', n.date, 1, { detail: `${r.totals.join(' / ')} · ${r.series} series` });
      }
      if (leaderRow && r.pid !== leader && r.series > leaderRow.series && r.n >= leaderRow.n) give(r.pid, 'giantKiller', n.date, 1, { detail: `${r.series} series beat leader ${data.players.find(p => p.id === leader)?.name || leader}'s ${leaderRow.series}` });
      if (r.place === 2) { seconds[r.pid] = (seconds[r.pid] || 0) + 1; if (seconds[r.pid] % 3 === 0) give(r.pid, 'bridesmaid', n.date, 1, { detail: `2nd place for the ${ordinal(seconds[r.pid])} time` }); }
    }
    const aw = weeklyAwards(data, nights, idx);
    const imp = aw.find(x => x.key === 'improved'); if (imp?.winner) give(imp.winner.pid, 'improved', n.date, 1, { detail: 'Most Improved that night' });
    const b = aw.find(x => x.key === 'botw'); if (b?.winner) { botw[b.winner.pid] = (botw[b.winner.pid] || 0) + 1; if (botw[b.winner.pid] % 3 === 0) give(b.winner.pid, 'bowlOfWeek', n.date, 1, { detail: `Bowler of the Week #${botw[b.winner.pid]}` }); }
  });
  for (const p of data.players) {
    const s = agg[p.id];
    if (s.nightWins >= 10) give(p.id, 'tenWins', null, Math.floor(s.nightWins / 10), { detail: `${s.nightWins} winning nights so far` });
    if (s.strikes >= 50) give(p.id, 'strikeMachine', null, Math.floor(s.strikes / 50), { detail: `${s.strikes} career strikes so far` });
    // streaks across the nights they bowled
    let heat = 0, up = 0, prev = null;
    for (const n of nights) {
      const r = n.byPid[p.id]; if (!r) continue;
      if (r.w > r.l) { heat++; if (heat === 3) { give(p.id, 'heater', n.date, 1, { detail: '3rd straight winning night' }); heat = 0; } } else heat = 0;
      if (r.n === 3) { if (prev != null && r.series > prev) { up++; if (up === 5) { give(p.id, 'milkRun', n.date, 1, { detail: `5th straight better series (${r.series})` }); up = 0; } } else up = 0; prev = r.series; }
    }
  }
  if (champs) {
    for (const [id, ms] of Object.entries(champs.counts)) {
      ms.forEach((m, i) => { give(id, 'firstChamp', m, 1, { detail: 'Monthly champion' }); if ((i + 1) % 3 === 0) give(id, 'threeChamp', m, 1, { detail: `Title #${i + 1}` }); });
    }
    for (const m of champs.months.filter(m => m.done && m.champion && m.table[0] && m.table[0].id !== m.champion.id)) give(m.table[0].id, 'mostPoints', m.key, 1, { detail: `${m.table[0].points} points in ${monthName(m.key)}` });
    for (const m of champs.months.filter(m => m.done)) for (const r of m.table) if (r.nights === m.nights.length && m.nights.length >= 3) give(r.id, 'completeBreakfast', m.key, 1, { detail: `Bowled all ${m.nights.length} nights` });
  }
  // hand-given badges (only ones marked manual in BADGES)
  for (const m of data.badges || []) if (BADGES.find(b => b.key === m.key)?.manual) give(m.pid, m.key, m.date || null, 1, { detail: m.note || 'Handed out by Nick' });
  const ids = data.players.map(p => p.id);
  for (const a of ids) for (const b of ids) if (a !== b) { const h = headToHead(nights, a, b); if (h.w >= 10 && h.w / h.games >= .75) give(a, 'rivalry', null, 1, { detail: `${h.w}-${h.l}${h.t ? '-' + h.t : ''} vs ${data.players.find(p => p.id === b)?.name || b}` }); }
  return earned;
}

/* ------------------------------------------------------------------ *
 * Attendance
 * ------------------------------------------------------------------ */
export function attendance(data, nights) {
  const out = {};
  for (const p of data.players) {
    let streak = 0, best = 0;
    for (const n of nights) { if (n.byPid[p.id]) { streak++; best = Math.max(best, streak); } else streak = 0; }
    out[p.id] = { attended: nights.filter(n => n.byPid[p.id]).length, streak, best };
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Validation, used by scripts/validate.mjs before every publish
 * ------------------------------------------------------------------ */
export function validate(data) {
  const errors = [];
  const ids = new Set();
  for (const p of data.players || []) {
    if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) errors.push(`Player id "${p.id}" should be lowercase letters, numbers and dashes`);
    if (ids.has(p.id)) errors.push(`Duplicate player id ${p.id}`);
    ids.add(p.id);
    if (p.aliases != null && (!Array.isArray(p.aliases) || p.aliases.some(a => typeof a !== 'string' || !a.trim()))) errors.push(`${p.id}: aliases must be a list of names`);
  }
  // formerIds (Nick, Oct 28 2026): old bowler ids that now belong to this bowler (scooter -> n8).
  const idsNow = new Set((data.players || []).map(p => p.id)), oldOwner = {};
  for (const p of data.players || []) for (const o of p.formerIds || []) {
    if (typeof o !== 'string' || !o) errors.push(`${p.id}: formerIds must be a list of ids`);
    else if (idsNow.has(o)) errors.push(`${p.id}: formerId "${o}" is still a bowler id`);
    else if (oldOwner[o]) errors.push(`formerId "${o}" belongs to both ${oldOwner[o]} and ${p.id}`);
    else oldOwner[o] = p.id;
  }
  const aliasOwner = {};
  for (const p of data.players || []) for (const a of [p.name, ...(Array.isArray(p.aliases) ? p.aliases : [])]) {
    const k = String(a || '').trim().toLowerCase(); if (!k) continue;
    if (aliasOwner[k] && aliasOwner[k] !== p.id) errors.push(`Name/alias "${a}" belongs to both ${aliasOwner[k]} and ${p.id}`);
    else aliasOwner[k] = p.id;
  }
  const dates = new Set();
  for (const e of data.events || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) { errors.push(`Event with bad date ${e.date}`); continue; }
    if (dates.has(e.date)) errors.push(`Two events on ${e.date}`);
    dates.add(e.date);
    for (const [pid, arr] of Object.entries(e.scores || {})) {
      if (!ids.has(pid)) errors.push(`${e.date}: unknown bowler "${pid}"`);
      if (!Array.isArray(arr) || arr.length > 3) { errors.push(`${e.date} ${pid}: scores must be a list of up to 3 games`); continue; }
      arr.forEach((v, k) => { if (v != null && (!Number.isInteger(v) || v < 0 || v > 300)) errors.push(`${e.date} ${pid} game ${k + 1}: ${v} isn't a possible score`); });
      const fr = e.frames?.[pid] || [];
      fr.forEach((f, k) => {
        if (f == null) return;
        const p = parseFrames(f);
        if (p.error) errors.push(`${e.date} ${pid} game ${k + 1}: ${p.error}`);
        else if (arr[k] != null && p.score !== arr[k]) errors.push(`${e.date} ${pid} game ${k + 1}: frames add up to ${p.score}, score says ${arr[k]}`);
      });
    }
    for (const pid of Object.keys(e.frames || {})) if (!e.scores?.[pid]) errors.push(`${e.date}: frames for ${pid} but no scores`);
    if (e.teams != null) {
      if (!Array.isArray(e.teams) || e.teams.length < 2) errors.push(`${e.date}: teams must be a list of at least 2 teams`);
      else { const seen = new Set(); for (const t of e.teams) for (const pid of t?.pids || []) { if (!ids.has(pid)) errors.push(`${e.date}: team ${t.name} has unknown bowler "${pid}"`); if (seen.has(pid)) errors.push(`${e.date}: ${pid} is on two teams`); seen.add(pid); } }
    }
  }
  return errors;
}

/* ------------------------------------------------------------------ *
 * Purse: each night's buy-ins paid out by the league's payout rules
 * league.purse = { buyIn, payouts: [{ key, label, share }] }
 * keys: highGame, highSeries, hdcpSeries, overAverage
 * data.purseAdjustments = [{ date, pid, amount, note }] for anything paid by hand
 * data.purseVoids = [{ date, pid, note? }] strips a bowler's winnings that night; their prize isn't paid to anyone
 * bets = accepted Betchas from the account server (Nick, Oct 24 2026): the higher series gets the
 * bet's dollar amount added to their winnings (the loser isn't charged). Ties and no-shows pay nothing.
 * Only once it's settled (Nick, Oct 25 2026): the loser taps "I paid" and the winner taps "Got paid"
 * (paidAt + gotAt from the server), or Nick marks it settled with data.betcha.settled = [betId].
 * Until then it's listed under `pendingBets` and doesn't count toward anyone's winnings.
 * The amount is read from the stakes text ("$5", "5 bucks", "ten dollars", "a fiver", "$2.50", "75 cents").
 * Cents are fine on the bet (Nick, Oct 28 2026); the purse rounds each betcha UP to whole dollars (betPurse).
 * ------------------------------------------------------------------ */
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, a: 1 };
export function stakesDollars(text) {
  const t = String(text || '').toLowerCase().replace(/[‐-―]/g, '-');
  const c2 = x => Math.min(Math.round(x * 100) / 100, 100);
  let m = t.match(/\$\s?(\d{1,3}(?:\.\d{1,2})?)(?![\d,.])/) || t.match(/(?:^|[^\d.])(\d{1,3}(?:\.\d{1,2})?)\s?(?:\$|bucks?\b|dollars?\b|usd\b|clams\b|smackers\b)/);
  if (m) return c2(+m[1]);
  m = t.match(/(?:^|[^\d.$])(\d{1,2})\s?(?:¢|cents?\b)/);
  if (m) return c2(+m[1] / 100);
  if (/\bfiver\b/.test(t)) return 5;
  if (/\btenner\b/.test(t)) return 10;
  if (/\b(?:a\s+)?(?:buck|dollar)\b/.test(t) && !/\b\d|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\b/.test(t)) return 1;
  m = t.match(/\b((?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a)(?:[\s-](?:one|two|three|four|five|six|seven|eight|nine))?(?:\s+hundred)?)\s+(?:bucks?|dollars?)\b/);
  if (!m) return 0;
  const parts = m[1].split(/[\s-]+/);
  let v = 0;
  for (const w of parts) v = w === 'hundred' ? (v || 1) * 100 : v + NUMW[w];
  return Math.min(v, 100);
}
// amount > 0 = set by hand (beats the stakes text); amount < 0 = set to $0 by hand (Nick, Nov 4 2026: any betcha can be adjusted); 0 = read the stakes text
export function betAmount(b) { return b.amount > 0 ? Math.min(Math.round(b.amount * 100) / 100, 100) : b.amount < 0 ? 0 : stakesDollars(b.stakes); }
// What a betcha puts on the purse: rounded UP to whole dollars, no cents (Nick, Oct 28 2026)
export function betPurse(b) { const a = betAmount(b); return a ? Math.ceil(a - 1e-9) : 0; }
// $5 or $2.50
export function dollars(x) { return '$' + (x % 1 ? x.toFixed(2) : String(x)); }
// Only the winner has to confirm (Nick, Oct 28 2026); the loser's "I paid" is optional.
// Winner fixed by hand (Nick, Nov 11 2026): data.betcha.winners = { "<betId>": pid } beats the higher-series rule
export function betWinnerFix(b, data) { const w = data?.betcha?.winners?.[b.id]; return w && (w === b.from || w === b.to) ? w : null; }
export function betSettled(b, data) { return !!b.gotAt || (data?.betcha?.settled || []).map(Number).includes(Number(b.id)); }
export function purse(data, nights, bets = []) {
  const cfg = data.league?.purse;
  const totals = Object.fromEntries(data.players.map(p => [p.id, { id: p.id, won: 0, paidIn: 0, cashes: 0, nights: 0, betWon: 0 }]));
  if (!cfg) return { nights: [], totals, enabled: false, pendingBets: [] };
  const rows = [], pendingBets = [];
  const cents = x => Math.round(x * 100) / 100;
  for (const n of nights) {
    if (cfg.start && n.date < cfg.start) continue;
    // No buy-in or no payout rules = no pot (Nick, Oct 25 2026: betchas are the only purse money for now)
    const pot = cents((cfg.buyIn || 0) * n.rows.length);
    for (const r of n.rows) if (totals[r.pid]) { totals[r.pid].paidIn += cfg.buyIn || 0; totals[r.pid].nights++; }
    const payouts = [];
    for (const po of pot ? cfg.payouts || [] : []) {
      let cands;
      if (po.key === 'highGame') cands = n.rows.map(r => ({ pid: r.pid, v: Math.max(...r.totals.filter(t => t != null)) }));
      else if (po.key === 'highSeries') cands = n.rows.map(r => ({ pid: r.pid, v: r.series }));
      else if (po.key === 'hdcpSeries') cands = n.rows.map(r => ({ pid: r.pid, v: r.hdcpSeries }));
      else if (po.key === 'overAverage') cands = n.rows.filter(r => r.avgIn != null).map(r => ({ pid: r.pid, v: r.series - r.avgIn * r.n }));
      else continue;
      if (!cands.length) continue;
      const top = Math.max(...cands.map(c => c.v));
      const all = cands.filter(c => c.v === top).map(c => c.pid);
      const voided = new Set((data.purseVoids || []).filter(v => v.date === n.date).map(v => v.pid));
      const winners = all.filter(pid => !voided.has(pid));
      const each = cents(pot * po.share / all.length);
      if (!winners.length) { payouts.push({ key: po.key, label: po.label, value: top, winners: [], each: 0, voided: all }); continue; }
      winners.forEach(pid => { totals[pid].won = cents(totals[pid].won + each); totals[pid].cashes++; });
      payouts.push({ key: po.key, label: po.label, value: top, winners, each });
    }
    for (const a of (data.purseAdjustments || []).filter(a => a.date === n.date)) {
      if (!totals[a.pid]) continue;
      totals[a.pid].won = cents(totals[a.pid].won + a.amount);
      payouts.push({ key: 'manual', label: a.note || 'Adjustment', winners: [a.pid], each: a.amount });
    }
    for (const b of bets.filter(b => b.date === n.date && b.status === 'accepted')) {
      const amt = betPurse(b); if (!amt) continue;
      const ra = n.rows.find(r => r.pid === b.from), rb = n.rows.find(r => r.pid === b.to);
      if (!ra || !rb || (ra.series === rb.series && !betWinnerFix(b, data)) || !totals[b.from] || !totals[b.to]) continue;
      const fx = betWinnerFix(b, data);
      const [w, l] = fx ? [fx, fx === b.from ? b.to : b.from] : ra.series > rb.series ? [b.from, b.to] : [b.to, b.from];
      if (!betSettled(b, data)) { pendingBets.push({ date: n.date, betId: b.id, winner: w, loser: l, amount: amt }); continue; }
      totals[w].won = cents(totals[w].won + amt); totals[w].betWon = cents(totals[w].betWon + amt);
      payouts.push({ key: 'betcha', label: 'Betcha', winners: [w], loser: l, each: amt, betId: b.id });
    }
    rows.push({ date: n.date, idx: n.idx, pot, payouts });
  }
  for (const t of Object.values(totals)) t.net = cents(t.won - t.paidIn);
  return { nights: rows, totals, enabled: true, cfg, pendingBets, hasPot: rows.some(r => r.pot > 0) };
}

/* ------------------------------------------------------------------ *
 * Matches to watch: the three most interesting pairings for the next night.
 * Scored on head-to-head closeness, how close their averages are, standings
 * neighbours, the month race, revenge and streaks. Each comes with reasons.
 * data.matchesToWatch["<date>"] = [{ a, b, why }] overrides (first = Match of the Week).
 * ------------------------------------------------------------------ */
export function matchesToWatch(data, nights, seasonNights, today, forDate) {
  const manual = forDate && data.matchesToWatch?.[forDate];
  if (Array.isArray(manual) && manual.length) return manual.slice(0, 3).map((m, i) => ({ a: m.a, b: m.b, reasons: [m.why], motw: i === 0, manual: true }));
  if (!nights.length) return [];
  const pool = seasonNights.length ? seasonNights : nights;
  const agg = aggregate(data, pool);
  const table = standings(data, pool, 'points').filter(r => r.games);
  const rank = Object.fromEntries(table.map((r, i) => [r.id, i + 1]));
  const ms = months(data, nights, today);
  const race = ms.at(-1) && !ms.at(-1).done ? ms.at(-1) : null;
  const raceTop = race ? race.table.slice(0, 3).map(r => r.id) : [];
  const ids = data.players.filter(p => p.active !== false && agg[p.id].games).map(p => p.id);
  const name = id => data.players.find(p => p.id === id)?.name || id;
  const cands = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i], b = ids[j], A = agg[a], B = agg[b];
    const h = headToHead(nights, a, b);
    let score = 0; const why = [];
    if (h.games >= 3) {
      const close = 1 - Math.abs(h.w - h.l) / h.games;
      score += 3 * close + Math.min(h.games, 30) / 15;
      if (close >= .8) why.push(h.w === h.l ? `Dead even at ${h.w}-${h.l}${h.t ? '-' + h.t : ''} in head-to-head games.` : `${name(h.w > h.l ? a : b)} leads the head-to-head just ${Math.max(h.w, h.l)}-${Math.min(h.w, h.l)} over ${h.games} games.`);
    }
    const gap = Math.abs(A.avgExact - B.avgExact);
    score += Math.max(0, 2 - gap / 6);
    if (gap <= 5) why.push(`Their averages are ${gap < 1 ? 'basically identical' : `only ${Math.round(gap)} pin${Math.round(gap) === 1 ? '' : 's'} apart`} (${A.avg} and ${B.avg}).`);
    if (rank[a] && rank[b] && Math.abs(rank[a] - rank[b]) === 1) {
      score += 1.5;
      const hi = rank[a] < rank[b] ? a : b, lo = hi === a ? b : a;
      const ptsGap = Math.abs(table[rank[a] - 1].points - table[rank[b] - 1].points);
      why.push(`Back to back in the standings: ${name(hi)} is ${ordinal(rank[hi])}, ${name(lo)} is ${ptsGap} point${ptsGap === 1 ? '' : 's'} behind in ${ordinal(rank[lo])}.`);
    }
    if (raceTop.includes(a) && raceTop.includes(b)) { score += 2; why.push(`Both are top three in the ${monthName(race.key).split(' ').slice(0, -1).join(' ')} title race with ${race.remaining} night${race.remaining === 1 ? '' : 's'} left.`); }
    const last = h.matchups.at(-1);
    if (last) {
      const m = last.aSeries - last.bSeries;
      if (Math.abs(m) >= 60) { score += 1; why.push(`Revenge night: ${name(m > 0 ? b : a)} lost their last meeting by ${Math.abs(m)} pins (${Math.max(last.aSeries, last.bSeries)} to ${Math.min(last.aSeries, last.bSeries)}).`); }
    }
    if (h.streak && h.streak.kind !== 'T' && h.streak.len >= 3) { score += 1; why.push(`${name(h.streak.kind === 'W' ? a : b)} has won the last ${h.streak.len} games between them.`); }
    if (why.length) cands.push({ a, b, score, reasons: why, h });
  }
  cands.sort((x, y) => y.score - x.score);
  const out = [], used = new Set();
  for (const c of cands) {
    if (out.length === 3) break;
    if (used.has(c.a) || used.has(c.b)) continue;
    out.push(c); used.add(c.a); used.add(c.b);
  }
  out.forEach((m, i) => m.motw = i === 0);
  return out;
}

/** A bowler's handicap going into the next night, using the same rule as buildNights. */
export function currentHandicap(data, nights, pid) {
  const cfg = data.league?.handicap || {}, win = cfg.games || 0;
  const games = nights.flatMap(n => n.byPid[pid]?.totals.filter(t => t != null) || []);
  if (!games.length) return null;
  const recent = win ? games.slice(-win) : games;
  const avg = Math.floor(sum(recent) / recent.length);
  return { avg, hdcp: handicapFor(avg, cfg), games: recent.length };
}

/* ------------------------------------------------------------------ *
 * Team nights (Nick, Oct 25 2026)
 * league.json teamNights["<date>"] = { teams?: 3|4 } marks a team night. Bowlers who confirm attendance
 * go into the team queue; at first ball the server draws even teams (balanced on average) and stores them.
 * Once the night is logged, events[].teams = [{ name, pids }] keeps them for good.
 * Everyone still bowls the normal individual night too; teams are an extra layer.
 * Team score each game = every member's handicap game (scratch + that night's handicap).
 * A team with fewer bowlers than the biggest team that game gets a blind for each missing spot,
 * worth the team's own average handicap game that game (so 3 vs 4 bowlers is fair).
 * Points: each game, first place gets N points down to 1 for last (N = teams; ties split);
 * total handicap series is worth double. Most points wins; tiebreak total handicap pins.
 * ------------------------------------------------------------------ */
export const isTeamNight = (data, date) => !!data?.teamNights?.[date];
export function teamsFor(data, date, games) {
  const ev = (data.events || []).find(e => e.date === date);
  const t = ev?.teams || data?.teamNights?.[date]?.override || games?.teams?.[date]?.teams;
  return Array.isArray(t) && t.length >= 2 ? t : null;
}
function rankPoints(rows, val, mult, field) {
  const M = rows.length, sorted = [...rows].sort((a, b) => val(b) - val(a));
  for (let i = 0; i < sorted.length;) {
    let j = i; while (j + 1 < sorted.length && val(sorted[j + 1]) === val(sorted[i])) j++;
    let pts = 0; for (let p = i; p <= j; p++) pts += (M - p);
    for (let p = i; p <= j; p++) sorted[p][field] = Math.round(pts / (j - i + 1) * mult * 10) / 10;
    i = j + 1;
  }
}
export function teamResults(night, teams) {
  if (!night || !teams || teams.length < 2) return null;
  const rows = teams.map((t, i) => ({ i, name: t.name, pids: t.pids, games: [null, null, null], blinds: [0, 0, 0], gamePts: [0, 0, 0], series: 0, seriesPts: 0, points: 0 }));
  for (let k = 0; k < 3; k++) {
    const counts = rows.map(r => r.pids.filter(pid => night.byPid[pid]?.totals[k] != null).length);
    const size = Math.max(...counts);
    if (!size) continue;
    for (const r of rows) {
      const got = r.pids.map(pid => night.byPid[pid]).filter(x => x && x.totals[k] != null).map(x => x.totals[k] + x.hdcp);
      if (!got.length) continue;
      const missing = size - got.length, blind = missing ? Math.floor(sum(got) / got.length) : 0;
      r.games[k] = sum(got) + blind * missing; r.blinds[k] = missing;
    }
    const bowled = rows.filter(r => r.games[k] != null);
    rankPoints(bowled, r => r.games[k], 1, '_p');
    for (const r of bowled) { r.gamePts[k] = r._p; delete r._p; }
  }
  for (const r of rows) r.series = sum(r.games.filter(g => g != null));
  // Team wins (Nick, Oct 28 2026): a separate stat from total points — one win per game for the top team
  // that game (ties split). Total points = the team's total handicap pins (series).
  for (const r of rows) r.wins = 0;
  for (let k = 0; k < 3; k++) {
    const bowled = rows.filter(r => r.games[k] != null); if (bowled.length < 2) continue;
    const top = Math.max(...bowled.map(r => r.games[k])), tied = bowled.filter(r => r.games[k] === top);
    for (const r of tied) r.wins += Math.round(10 / tied.length) / 10;
  }
  const any = rows.filter(r => r.series > 0);
  if (!any.length) return null;
  rankPoints(any, r => r.series, 2, 'seriesPts');
  for (const r of rows) r.points = Math.round((sum(r.gamePts) + r.seriesPts) * 10) / 10;
  rows.sort((a, b) => b.points - a.points || b.series - a.series);
  rows.forEach((r, i) => { r.place = i && rows[i - 1].points === r.points && rows[i - 1].series === r.series ? rows[i - 1].place : i + 1; });
  return rows;
}

// Projections for a team night (Nick, Dec 30 2026: "projections for each team and each bowler on each team"). A bowler's
// projection = their average over the last handicap.games games x 3, scratch; no league games yet = the league average.
// A team's = all its bowlers plus handicap, and a blind for every spot it's short, so it lines up with the team board's
// Total points. `live` (tonight's provisional night) swaps in real games as they come in. `given` = averages set by hand.
export function projectTeams(data, nights, teams, live = null, given = {}) {
  if (!teams || teams.length < 2) return null;
  const cfg = data.league?.handicap || {}, all = nights.flatMap(n => Object.values(n.byPid).flatMap(r => r.totals.filter(t => t != null)));
  const fill = all.length ? sum(all) / all.length : 115, last = cfg.games || 9, size = Math.max(...teams.map(t => t.pids.length));
  const out = teams.map(t => {
    const bowlers = {};
    for (const pid of t.pids) {
      const mine = nights.flatMap(n => (n.byPid[pid]?.totals || []).filter(x => x != null)).slice(-last), avg = Number.isFinite(+given[pid]) && given[pid] != null ? +given[pid] : mine.length ? sum(mine) / mine.length : fill;
      const row = live?.byPid?.[pid], games = [0, 1, 2].map(k => row?.totals[k] ?? avg), hdcp = row ? row.hdcp : handicapFor(Math.floor(avg), cfg);
      bowlers[pid] = { avg, hdcp, isNew: !mine.length, series: Math.round(sum(games)), in: row ? row.totals.filter(x => x != null).length : 0 };
    }
    const got = Object.values(bowlers), pins = sum(got.map(b => b.series + 3 * b.hdcp));
    return { name: t.name, bowlers, total: got.length ? Math.round(pins + pins / got.length * (size - got.length)) : 0 };
  });
  return out;
}

// Team record (Nick, Dec 30 2026: "display a bowlers Team W/L record on their profile"): one W, L or T for every team
// game the bowler bowled in, the same team wins the results page counts. teamsOf(night) gives that night's teams.
export function teamRecord(nights, pid, teamsOf) {
  const rec = { w: 0, l: 0, t: 0, nights: 0 };
  for (const n of nights) {
    if (!n.byPid[pid]) continue;
    const res = teamResults(n, teamsOf(n)), me = res?.find(t => t.pids.includes(pid)); if (!me) continue;
    let any = false;
    for (let k = 0; k < 3; k++) {
      const all = res.map(r => r.games[k]).filter(v => v != null);
      if (n.byPid[pid].totals[k] == null || me.games[k] == null || all.length < 2) continue;
      any = true;
      const top = Math.max(...all);
      if (me.games[k] < top) rec.l++; else if (all.filter(v => v === top).length > 1) rec.t++; else rec.w++;
    }
    if (any) rec.nights++;
  }
  return rec;
}

/* ------------------------------------------------------------------ *
 * Win probability, ESPN style (Nick, Nov 4 2026)
 * For two bowlers on one night: after every frame (bowler a, then b, frame by frame, game by game),
 * the chance a wins the 3-game scratch series. Monte Carlo: the rest of each bowler's night is
 * simulated by drawing frames from their own frames on earlier nights plus tonight's frames so far
 * (topped up with the league's frames when they have few). Seeded, so the line is the same every load.
 * A game logged with a total only (no frames) is revealed all at once at its 10th frame.
 * opts.live: unlogged night — games with no score yet stay unknown, and the line stops at the last game in.
 * Returns null if either bowler didn't bowl. p[] = a's win % (0-100) at each step; step 0 = before first ball.
 * ------------------------------------------------------------------ */
function tokRolls(t) {
  t = String(t).toUpperCase().replace(/^S/, '');
  const out = []; let prev = 0, full = true;
  for (const ch of t) {
    const v = ch === '/' ? 10 - prev : PIN(ch);
    out.push(v); if (full && v !== 10) { prev = v; full = false; } else { prev = 0; full = true; }
  }
  return out;
}
function scoreRolls(r) {
  let s = 0, i = 0;
  for (let f = 0; f < 10; f++) {
    if (r[i] === 10) { s += 10 + (r[i + 1] || 0) + (r[i + 2] || 0); i++; }
    else if (r[i] + r[i + 1] === 10) { s += 10 + (r[i + 2] || 0); i += 2; }
    else { s += (r[i] || 0) + (r[i + 1] || 0); i += 2; }
  }
  return s;
}
function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function winProbability(data, date, a, b, { live = false, sims = 2500 } = {}) {
  const ev = (data.events || []).find(e => e.date === date);
  if (!ev || !ev.scores?.[a] || !ev.scores?.[b]) return null;
  const earlier = (data.events || []).filter(e => e.date < date && e.status !== 'cancelled');
  const toks = (e, pid) => (e.frames?.[pid] || []).flatMap(f => typeof f === 'string' ? f.trim().split(/\s+/).slice(0, 9) : []);
  const leaguePool = earlier.flatMap(e => Object.keys(e.frames || {}).flatMap(pid => toks(e, pid)));
  const fallback = leaguePool.length ? leaguePool : Object.keys(ev.frames || {}).flatMap(pid => toks(ev, pid));
  const tonight = pid => [0, 1, 2].map(g => {
    const score = ev.scores[pid][g] ?? null, f = ev.frames?.[pid]?.[g];
    const t = typeof f === 'string' ? f.trim().split(/\s+/) : null;
    return { score, toks: t && t.length === 10 ? t : null };
  });
  const T = { [a]: tonight(a), [b]: tonight(b) };
  const nGames = live ? Math.max(...[a, b].map(p => T[p].reduce((m, g, k) => g.score != null ? k + 1 : m, 0))) : 3;
  if (!nGames) return null;
  const R = rng(`${date}|${a}|${b}`);
  // totals[pid][n] = sorted simulated series after n of this bowler's frames are known
  const fallbackR = (fallback.length ? fallback : ['8-', '7/', 'X', '9-', '6-', '5/', '72', '81', '-9', '53']).map(tokRolls);
  const base = {}, tonR = {};
  for (const pid of [a, b]) {
    base[pid] = earlier.flatMap(e => toks(e, pid)).map(tokRolls);
    tonR[pid] = T[pid].map(g => g.toks ? g.toks.map(tokRolls) : null);
  }
  const r = new Int8Array(24);
  // sorted simulated series totals once n of this bowler's frames tonight are known
  const simFor = (pid, n) => {
    const known = [];
    tonR[pid].forEach((g, k) => { if (g) for (let f = 0; f < 9; f++) if (k * 10 + f < n) known.push(g[f]); });
    let P = base[pid].concat(known);
    if (base[pid].length < 18) P = P.concat(fallbackR);   // under 2 games of history: lean on the league's frames (decided once, so the line doesn't jump)
    const pk = () => P[Math.floor(R() * P.length)];
    const out = new Float64Array(sims);
    for (let s = 0; s < sims; s++) {
      let tot = 0;
      for (let k = 0; k < 3; k++) {
        const g = T[pid][k], done = Math.max(0, Math.min(10, n - k * 10));
        if (!live && g.score == null) continue;            // missed game: no pins
        if (done === 10 && g.score != null) { tot += g.score; continue; }
        const have = tonR[pid][k] ? done : 0;
        let m = 0;
        for (let f = 0; f < 10; f++) {
          let t = f < have ? tonR[pid][k][f] : pk();
          if (f === 9 && f >= have) {
            if (t[0] === 10) { const u = pk(); t = u[0] === 10 ? [10, 10, pk()[0]] : [10, u[0], u[1]]; }
            else if (t[0] + t[1] === 10) t = [t[0], t[1], pk()[0]];
          }
          for (let j = 0; j < t.length; j++) r[m++] = t[j];
        }
        for (let j = m; j < 24; j++) r[j] = 0;
        tot += scoreRolls(r);
      }
      out[s] = tot;
    }
    return out.sort();
  };
  const cache = { [a]: {}, [b]: {} };
  const get = (pid, n) => cache[pid][n] ??= simFor(pid, n);
  const prob = (A, B) => {
    let lt = 0, le = 0, sum = 0;
    for (let i = 0; i < A.length; i++) {
      while (lt < B.length && B[lt] < A[i]) lt++;
      if (le < lt) le = lt;
      while (le < B.length && B[le] <= A[i]) le++;
      sum += lt + (le - lt) / 2;
    }
    return sum / (A.length * B.length);
  };
  const steps = [{ g: 0, f: -1, who: null }];
  for (let g = 0; g < nGames; g++) for (let f = 0; f < 10; f++) { steps.push({ g, f, who: a }); steps.push({ g, f, who: b }); }
  const p = steps.map((s, i) => {
    const na = Math.ceil(i / 2), nb = Math.floor(i / 2);
    return Math.round(prob(get(a, na), get(b, nb)) * 1000) / 10;
  });
  // Pins on the board at each step (Nick, Nov 4 2026): finished games + the current game through the frames rolled so far
  // (strike/spare bonuses only count balls already thrown). Total-only games count once they're done.
  const pinsAt = (pid, n) => {
    let tot = 0;
    for (let k = 0; k < nGames; k++) {
      const g = T[pid][k], done = Math.max(0, Math.min(10, n - k * 10));
      if (!done || g.score == null) continue;
      if (done === 10) { tot += g.score; continue; }
      if (!tonR[pid][k]) continue;
      const rr = new Int8Array(24); let m = 0;
      for (let f = 0; f < done; f++) for (const v of tonR[pid][k][f]) rr[m++] = v;
      tot += scoreRolls(rr);
    }
    return tot;
  };
  steps.forEach((s, i) => { s.score = { [a]: pinsAt(a, Math.ceil(i / 2)), [b]: pinsAt(b, Math.floor(i / 2)) }; });
  const series = pid => E_sum(T[pid].slice(0, nGames).map(g => g.score || 0));
  const final = !live && nGames === 3;
  return { date, a, b, steps, p, nGames, final, aSeries: series(a), bSeries: series(b), live };
}
const E_sum = xs => xs.reduce((s, x) => s + x, 0);

/* ------------------------------------------------------------------ *
 * Automatic official results (Nick, Dec 16 2026: "they should become official as soon as the 3rd round of
 * scores are in"). One rule, used by the server (src/worker.js promote) and the live board (sheets.js liveDone).
 * Done = every bowler with a score has all 3 games, none of them still waiting on Nick's OK, and everyone on the
 * lineup has scores. Lineup no-shows stop counting at 10:30pm. Once the date has passed, a bowler who left early
 * no longer holds the night up (missed games stay null) as long as somebody has a game 3.
 * force: league.json liveFinal["<date>"] = true | false.
 * ------------------------------------------------------------------ */
export function nightDone({ date, scores, ok = {}, lineup = [], force, at = new Date(), tz = 'America/New_York' }) {
  const pids = Object.keys(scores || {});
  if (!date || !pids.length) return false;
  if (force === true || force === false) return force;
  const t = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at).replace(',', '');
  const today = t.slice(0, 10), past = today > date, late = past || (today === date && t.slice(11) >= '22:30');
  if (today < date) return false;
  if (pids.some(p => [0, 1, 2].some(k => scores[p][k] != null && ok[p]?.[k] === false))) return false;
  const full = p => [0, 1, 2].every(k => scores[p][k] != null);
  if (!pids.every(full)) return past && pids.some(p => scores[p][2] != null);
  return late || (lineup.length > 0 && lineup.every(p => scores[p]));
}
// Every live row in order, later wins: Claude's liveAdd, then scores Nick approved on the site, then chat fixes.
export const liveRows = (liveAdd, approved) => {
  const add = (liveAdd || []).map(x => ({ ok: true, ...x }));
  return [...add.filter(x => !x.fix), ...(approved || []), ...add.filter(x => x.fix)];
};
// Live rows ({date, pid, game, score, frames?}, later rows win) -> an events[] entry. Frames only ride along
// when they add up to the score.
export function nightFromRows(rows, date) {
  const scores = {}, ok = {}, fr = {};
  for (const x of rows) if (x.date === date && [1, 2, 3].includes(+x.game)) {
    (scores[x.pid] ??= [null, null, null])[x.game - 1] = x.score; (ok[x.pid] ??= [true, true, true])[x.game - 1] = x.ok !== false;
    if (x.frames) (fr[x.pid] ??= [null, null, null])[x.game - 1] = x.frames;
  }
  const frames = {};
  for (const [pid, arr] of Object.entries(fr)) if (arr.some(Boolean)) frames[pid] = arr.map((f, k) => f && parseFrames(f).score === scores[pid][k] ? f : null);
  return { scores, ok, frames };
}
