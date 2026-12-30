// Matching a scoreboard photo to bowlers (Nick, Dec 30 2026: "You attempt to match all bowlers and scores, I'll fix if
// needed"). Pure functions, used by the account server and tested in scripts/test.mjs. Always from the names on the
// screen, never from who was drawn on the lane. `unsure: true` = Nick should look at it (`out` = the name fits, but
// that bowler didn't check in tonight).
export const norm = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const uniq = a => [...new Set(a)];

function dist(a, b) { // edit distance
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}

// What Nick taught us: approved photos pair each name on the screen with the bowler he posted it under.
// sheets: [{date, lane, read: {rows: [{name, total, pid, unsure}]}, scores: {pid: score}}], oldest approval first.
export function learnNames(sheets) {
  const out = [];
  for (const s of sheets) {
    let rows = (s.read?.rows || []).filter(r => norm(r.name) && r.total !== 0), pids = Object.keys(s.scores || {});
    const take = (r, pid) => { rows = rows.filter(x => x !== r); pids = pids.filter(p => p !== pid); out.push({ name: norm(r.name), pid, date: s.date, lane: s.lane }); };
    for (const r of [...rows]) if (r.pid && !r.unsure && pids.includes(r.pid)) take(r, r.pid);
    for (const r of [...rows]) if (r.pid && pids.includes(r.pid) && +s.scores[r.pid] === r.total) take(r, r.pid);
    for (const r of [...rows]) {
      const hit = pids.filter(p => r.total != null && +s.scores[p] === r.total);
      if (hit.length === 1 && rows.filter(x => x.total === r.total).length === 1) take(r, hit[0]);
    }
    for (const r of [...rows]) if (r.pid && pids.includes(r.pid)) take(r, r.pid);
    if (rows.length === 1 && pids.length === 1) take(rows[0], pids[0]);
  }
  return out;
}

// rows: [{name, total}] off the screen -> [{name, total, pid, unsure?}]
// people: bowlers with id, name, sheetName, account, nickname, aliases. yes: Set of pids checked in tonight.
export function matchNames(rows, { people, yes = new Set(), learned = [], date, lane } = {}) {
  const keys = new Map(people.map(p => [p.id, uniq([p.id, p.name, p.sheetName, p.account, p.nickname, ...(p.aliases || [])].map(norm).filter(Boolean))]));
  const out = rows.filter(r => r.total !== 0).map(r => ({ name: r.name, total: r.total ?? null, pid: null })), used = new Set();
  const inn = pid => !yes.size || yes.has(pid);
  // One bowler fits, or only one of the ones checked in does
  const one = list => { const l = uniq(list).filter(p => !used.has(p) && keys.has(p)); if (l.length === 1) return l[0]; const y = l.filter(p => yes.has(p)); return y.length === 1 ? y[0] : null; };
  const who = f => people.filter(p => keys.get(p.id).some(f)).map(p => p.id);
  const pass = f => { for (const r of out) { if (r.pid || !norm(r.name)) continue; const m = f(norm(r.name)); if (m?.pid) { r.pid = m.pid; used.add(m.pid); if (m.unsure) r.unsure = true; if (!inn(m.pid)) r.out = true; } } };
  const got = (pid, unsure) => pid && { pid, unsure };
  // 1. The same name on the same lane earlier tonight, the way Nick approved it
  pass(n => { const l = learned.filter(x => x.name === n && x.date === date && x.lane === lane); return got(l.length && one([l.at(-1).pid])); });
  // 2. The exact name or alias
  pass(n => { const all = who(k => k === n), pid = one(all); return got(pid, all.length > 1 || !inn(pid)); });
  // 3. A name Nick matched before, on another lane or another night (newest first)
  pass(n => { const l = learned.filter(x => x.name === n).reverse(), pid = l.length && one([l[0].pid]); return got(pid, uniq(l.map(x => x.pid)).length > 1 || !inn(pid)); });
  // 4. The screen cuts long names off (POOPBIR = poopbird). Long enough and only one bowler fits: sure
  pass(n => { if (n.length < 5) return null; const all = who(k => k.startsWith(n)); return all.length === 1 ? got(one(all), !inn(all[0])) : null; });
  // From here on it's a best guess. People who checked in come first.
  const guess = f => got(one(who(f).filter(inn)) || (yes.size ? one(who(f)) : null), true);
  pass(n => n.length >= 2 ? guess(k => k.length >= 3 && k.startsWith(n)) : null);
  pass(n => n.length >= 3 ? guess(k => k.length >= 3 && n.startsWith(k)) : null);
  // Misread or misspelled by a letter or two
  pass(n => { if (n.length < 4) return null; const max = n.length >= 7 ? 2 : 1; return guess(k => k.length >= 4 && Math.min(dist(n, k), k.length > n.length ? dist(n, k.slice(0, n.length)) : 99) <= max); });
  // An initial: only when a single checked-in bowler starts with it
  pass(n => n.length <= 2 ? got(one(who(k => k[0] === n[0]).filter(p => yes.has(p))), true) : null);
  return out;
}

// Which game a photo is, checked against the other photos from tonight. Same names with the same totals = the same
// screen snapped twice (same game). Same names with different totals, taken 10+ minutes apart = a later game, even if
// the header color was misread. others: [{game, at, rows: [{name, total}]}]
export function settleGame(game, rows, others, at) {
  const mine = new Map(rows.filter(r => r.total != null).map(r => [norm(r.name), r.total]));
  const cmp = o => { const sh = o.rows.filter(r => r.total != null && mine.has(norm(r.name))); return { game: o.game, at: o.at, n: sh.length, same: sh.filter(r => r.total === mine.get(norm(r.name))).length }; };
  const near = others.map(cmp).filter(o => o.n && o.n * 2 >= mine.size);
  const twin = near.find(o => o.same === o.n); if (twin) return twin.game;
  while (game < 3 && near.some(o => o.game === game && o.same * 2 < o.n && at - o.at > 10 * 6e4)) game++;
  return game;
}
