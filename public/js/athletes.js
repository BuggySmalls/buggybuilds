// Cereal Athletes (Nick, Dec 21 2026): everything for it is built behind "Coming Soon" in the More sheet (#/soon) until it launches.
// The plan lives in Nick's notes: one profile per person, a board per event, an overall rank; golf first, pulled from 18Birdies.
import { api } from './account.js';
import * as E from './engine.js';
let C;
// Feat suggestion box (Nick, Dec 21 2026): "leave a suggestion box for feats to track on the player cards".
// Goes through the same /api/idea pipeline (ntfy push + Nick's "See all ideas" list), tagged FEAT_TAG.
const FEAT_TAG = 'Cereal Athletes feat: ';
let featSent = 0, feats = null, featsAt = 0;
// Pitched feats show on the page right away (Nick, Dec 21 2026); he clears any with ✕ (POST /api/feat/:id/clear).
const EXAMPLES = 'Longest drive, fewest putts in a round, most ping pong wins in a row, fastest mile…';
const SPORTS = [['⛳', 'Golf'], ['🎳', 'Bowling'], ['🏓', 'Ping pong'], ['🥒', 'Pickleball'], ['🏋️', 'Lifting'], ['⏱️', 'The mile'], ['🏃', '40-yard dash'], ['🏀', 'Free throws']];
function page() {
  return `<div><h1 class="page-title">Coming Soon</h1><p class="page-intro">Something bigger than bowling is cooking.</p></div>
  <section class="panel soon">
    <p class="soon-kicker">Cereal Bowlers presents</p>
    <h2 class="soon-name">Cereal Athletes</h2>
    <p class="soon-line">Every sport the crew plays, one ranking. You only get ranked in what you actually do, so skipping something never hurts you.</p>
    <div class="soon-sports">${SPORTS.map(([i, n]) => `<span><b aria-hidden="true">${i}</b>${C.esc(n)}</span>`).join('')}</div>
    <button type="button" class="soon-pitch" data-feat-jump>💡 Pitch a feat</button>
  </section>
  ${rankBoard()}
  ${featBox()}`;
}
function featBox() {
  const { S, esc } = C;
  return `<section class="panel feat-box" id="featBox">
    <h2 class="feat-h">💡 Pitch a feat</h2>
    <p class="feat-sub">What should the player cards track? Stats, records, bragging rights, anything. Pitches show up below for everyone to see.</p>
    ${featSent ? `<p class="feat-ok"><b>Got it!</b> ${featSent > 1 ? featSent + ' feats sent. ' : ''}Send another if you’ve got more.</p>` : ''}
    <form class="feat-form" data-feat-form>
      <textarea name="msg" maxlength="400" rows="3" placeholder="${esc(EXAMPLES)}" required></textarea>
      ${S.me ? '' : '<input name="name" maxlength="40" placeholder="Your name (optional)" autocomplete="off">'}
      <div class="feat-row"><button type="submit" class="id-btn">Send it</button><span class="id-err" role="alert"></span></div>
    </form>
    <div class="feat-list" id="featList">${featListHTML()}</div>
  </section>`;
}
function featListHTML() {
  const { S, esc } = C;
  if (!feats || Date.now() - featsAt > 30e3) loadFeats();
  if (!feats) return '<p class="feat-empty">Loading pitches…</p>';
  if (!feats.length) return '<p class="feat-empty">No pitches yet. Be the first.</p>';
  const boss = S.me && S.me.playerId === S.data.league?.commissioner;
  const when = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `<h3 class="feat-lh">Pitched so far (${feats.length})</h3>` + feats.map(f => `<div class="feat-item">
    <p>${esc(f.msg)}</p><span>${C.linkNames ? C.linkNames(esc(f.name || 'Anonymous')) : esc(f.name || 'Anonymous')} · ${when(f.at)}${f.status && f.status !== 'Got it' ? ` · <b>${esc(f.status)}</b>` : ''}</span>
    ${f.reply ? `<p class="feat-reply">Nick: ${esc(f.reply)}</p>` : ''}
    ${boss ? `<button type="button" class="feat-x" data-feat-clear="${f.id}" title="Clear this pitch" aria-label="Clear this pitch">✕</button>` : ''}
  </div>`).join('');
}
let loading = false;
async function loadFeats() {
  if (loading) return; loading = true;
  try { feats = await api('/feats'); featsAt = Date.now(); } catch { feats = feats || []; featsAt = Date.now(); }
  loading = false;
  const el = document.getElementById('featList'); if (el) el.innerHTML = featListHTML();
}
/* ------------------------------------------------------------------ *
 * Athlete profiles + rankings (Nick, Dec 21 2026: "build out the player profiles for each person who has stats for
 * both Golf and Bowling ... each player gets a rank 1-x for each sport and an overall rank").
 * Golf rounds live in league.json athletes.golf[pid] {name, hcp, hcpAt, rounds[{date, course, holes, gross, putts?, status?, note?}]}.
 * status 'scramble' / 'partial' rounds don't count. Every round counts as an 18-hole equivalent: a 9 is doubled,
 * two nines the same day on the same course add up (Nick's rule). Bowling comes from the league's own results.
 * ------------------------------------------------------------------ */
export function golfStats(g) {
  const ok = (g?.rounds || []).filter(r => !r.status && (r.holes === 18 || r.holes === 9));
  const eq = [], nines = new Map();
  ok.forEach((r, i) => {
    if (r.holes === 18) eq.push({ v: r.gross, date: r.date, course: r.course, how: '18' });
    else { const k = r.course ? r.date + '|' + r.course : r.date + '|#' + i; (nines.get(k) || nines.set(k, []).get(k)).push(r); }
  });
  for (const list of nines.values()) {
    while (list.length >= 2) { const a = list.shift(), b = list.shift(); eq.push({ v: a.gross + b.gross, date: a.date, course: a.course, how: '9+9' }); }
    for (const r of list) eq.push({ v: r.gross * 2, date: r.date, course: r.course, how: '9×2' });
  }
  // Hole-by-hole (Nick, Dec 21 2026: "track career birdies/eagles/bogeys/doubles/triples"): round.card = [[par, score, putts?, penalties?], ...] (one per hole played)
  const sc = { holes: 0, rounds: 0, eagle: 0, birdie: 0, par: 0, bogey: 0, double: 0, triple: 0, byPar: { 3: [], 4: [], 5: [] }, threePutts: 0, puttHoles: 0, pens: 0, penHoles: 0, holeInOne: 0 };
  for (const r of ok) {
    const hs = Array.isArray(r.card) ? r.card : []; if (!hs.length) continue;
    sc.rounds++;
    for (const [par, score, putts, pen] of hs) {
      if (!par || !score) continue;
      sc.holes++; const d = score - par;
      if (score === 1) sc.holeInOne++;
      if (d <= -2) sc.eagle++; else if (d === -1) sc.birdie++; else if (d === 0) sc.par++; else if (d === 1) sc.bogey++; else if (d === 2) sc.double++; else sc.triple++;
      sc.byPar[par]?.push(score);
      if (putts != null) { sc.puttHoles++; if (putts >= 3) sc.threePutts++; }
      if (pen != null) { sc.penHoles++; sc.pens += pen; }
    }
  }
  const putted = ok.filter(r => r.putts);
  const p18 = putted.map(r => r.putts * (r.holes === 9 ? 2 : 1));
  const best = eq.reduce((b, x) => !b || x.v < b.v ? x : b, null);
  return {
    n: eq.length, avg: eq.length ? eq.reduce((t, x) => t + x.v, 0) / eq.length : null, best,
    hcp: g?.hcp ?? null, putts18: p18.length ? p18.reduce((t, x) => t + x, 0) / p18.length : null, puttsN: p18.length,
    scoring: sc.holes ? sc : null,
    scrambles: (g?.rounds || []).filter(r => r.status === 'scramble').length, partial: (g?.rounds || []).filter(r => r.status === 'partial').length,
  };
}
// Games bowled outside league night (Nick, Dec 21 2026: "those can all be included in Cereal Athletes since that wasn't league").
// league.json athletes.bowling[pid].practice [{date, note, games: [{score, frames?}]}]. Cereal Athletes counts league + practice together;
// league standings, points, badges, titles and records never see them. High series stays league only.
export function withPractice(b, sessions) {
  const games = (sessions || []).flatMap(s => s.games.map(g => ({ ...g, date: s.date }))); if (!b || !games.length) return b;
  const o = { ...b, league: { games: b.games, avg: b.avg }, practice: { games: games.length, avg: Math.trunc(games.reduce((t, g) => t + g.score, 0) / games.length) } };
  for (const g of games) {
    o.games++; o.pins += g.score; if (!o.hg || g.score > o.hg.v) o.hg = { v: g.score, date: g.date };
    const f = g.frames && E.frameStats(E.parseFrames(g.frames)); if (f) for (const k of ['strikes', 'strikeOpp', 'spares', 'spareOpp']) o[k] += f[k];
  }
  o.avgExact = o.pins / o.games; o.avg = Math.trunc(o.avgExact);
  o.strikePct = o.strikeOpp ? o.strikes / o.strikeOpp : null; o.sparePct = o.spareOpp ? o.spares / o.spareOpp : null;
  return o;
}
const rankBy = (list, val, asc) => { const s = [...list].sort((a, b) => asc ? val(a) - val(b) : val(b) - val(a)); const out = {}; s.forEach((x, i) => { out[x] = i && val(x) === val(s[i - 1]) ? out[s[i - 1]] : i + 1; }); return out; };
function board() {
  const { S } = C;
  if (S.cache?.athletes) return S.cache.athletes;
  const golf = S.data.athletes?.golf || {}, bowl = E.aggregate(S.data, S.nights), extra = S.data.athletes?.bowling || {}; // all-time (Nick, Dec 21 2026), plus practice games
  for (const id of Object.keys(extra)) bowl[id] = withPractice(bowl[id], extra[id].practice);
  const g = Object.fromEntries(Object.keys(golf).map(id => [id, golfStats(golf[id])]));
  const field = Object.keys(golf).filter(id => g[id].n && bowl[id]?.games);
  const gr = rankBy(field, id => g[id].avg, true), br = rankBy(field, id => bowl[id].avgExact, false);
  const order = [...field].sort((a, b) => (gr[a] + br[a]) - (gr[b] + br[b]) || Math.min(gr[a], br[a]) - Math.min(gr[b], br[b]) || bowl[b].avgExact - bowl[a].avgExact);
  const overall = {}; order.forEach((id, i) => { const p = order[i - 1]; overall[id] = i && gr[id] + br[id] === gr[p] + br[p] && Math.min(gr[id], br[id]) === Math.min(gr[p], br[p]) ? overall[p] : i + 1; });
  const out = { golf, g, bowl, field: order, gr, br, overall, n: order.length,
    unranked: Object.keys(extra).filter(id => bowl[id]?.games && !order.includes(id)) };   // practice bowlers with no golf yet
  if (S.cache) S.cache.athletes = out;
  return out;
}
const f1 = x => x == null ? '–' : (Math.round(x * 10) / 10).toFixed(1);
const fmtD = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const rk = (r, n) => `<b class="ath-rk">#${r}</b><span class="muted small"> of ${n}</span>`;
// Standings table (Nick, Dec 21 2026): overall (trophy), golf and bowling columns, tap a heading to sort, tap again to flip it.
// New sport: add one line here. rank(B, id) = place in that sport, val(B, id) = the number under it; '' or null shows a dash and sorts last.
const COLS = [
  { key: 'overall', icon: '🏆', name: 'Overall', rank: (B, id) => B.overall[id] },
  { key: 'golf', icon: '⛳', name: 'Golf', rank: (B, id) => B.gr[id], val: (B, id) => f1(B.g[id]?.avg) },
  { key: 'bowling', icon: '🎳', name: 'Bowling', rank: (B, id) => B.br[id], val: (B, id) => B.bowl[id]?.avg },
];
let sort = { key: 'overall', dir: 1 }; // dir 1 = best first
// rank: id → place (1 = best). Anyone without a place stays at the bottom both ways; ties keep the overall order.
export function sortAthletes(ids, rank, dir) {
  return [...ids].sort((a, b) => { const x = rank(a), y = rank(b); return x == null || y == null ? (x == null) - (y == null) : (x - y) * dir; });
}
function rankBoard() {
  const { esc, S } = C, B = board();
  if (!B.n) return '';
  const col = COLS.find(c => c.key === sort.key) || COLS[0], ids = sortAthletes(B.field, id => col.rank(B, id), sort.dir);
  const th = c => { const on = c === col; return `<th scope="col" class="${on ? 'on' : ''}" aria-sort="${on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-ath-sort="${c.key}" aria-label="Sort by ${c.name}"><i aria-hidden="true">${c.icon}</i><span>${c.name}<em aria-hidden="true">${on ? (sort.dir > 0 ? '▲' : '▼') : '↕'}</em></span></button></th>`; };
  const td = (c, id) => { const r = c.rank(B, id), v = r == null ? '' : c.val?.(B, id) ?? ''; return `<td class="${c === col ? 'on' : ''}${r === 1 ? ' first' : ''}"><b>${r ?? '–'}</b>${v !== '' ? `<small>${v}</small>` : ''}</td>`; };
  const row = id => { const p = C.P(id), full = B.golf[id]?.name; return `<tr data-ath-row="${esc(id)}"${S.me?.playerId === id ? ' class="me"' : ''}><th scope="row"><a class="who-cell" href="#/athlete/${esc(id)}">${C.avatar(p, 34)}<span class="ath-nm"><span class="nm-row"><span class="nm">${esc(full || p.name)}</span>${C.emblemHTML ? C.emblemHTML(p) : ''}</span>${full && full !== p.name ? `<span class="nick">${esc(p.name)}</span>` : ''}${C.titleHTML ? C.titleHTML(p) : ''}</span></a></th>${COLS.map(c => td(c, id)).join('')}</tr>`; };
  return `<section class="panel ath-board" id="athBoard"><h2 class="ath-h">Standings</h2>
    <p class="feat-sub" role="status">Sorted by ${col.name.toLowerCase()}, ${sort.dir > 0 ? 'best' : 'worst'} first. Tap a heading to sort, tap again to flip it.</p>
    <div class="ath-scroll"><table class="ath-tbl"><thead><tr><th scope="col">Athlete</th>${COLS.map(th).join('')}</tr></thead><tbody>${ids.map(row).join('')}</tbody></table></div>
    <p class="small muted">Big number = rank. Golf is average 18-hole score this year, bowling is all-time average (league plus practice games), overall adds the ranks. Everyone with both sports so far.</p>
    ${B.unranked.length ? `<p class="small muted">Not ranked yet, needs golf: ${B.unranked.map(id => `<a href="#/athlete/${esc(id)}">${esc(C.P(id).name)}</a> (🎳 ${B.bowl[id].avg})`).join(', ')}</p>` : ''}
  </section>`;
}
function scoringHTML(sc) {
  if (!sc) return '<p class="small muted">Career birdies, pars, bogeys and the rest show up once scorecards are pulled hole by hole.</p>';
  const st = (v, l) => `<div class="ath-st"><b>${v}</b><span>${l}</span></div>`;
  const avg = a => a.length ? f1(a.reduce((t, x) => t + x, 0) / a.length) : '–';
  return `<h3 class="ath-sub">Career scoring</h3>
    <div class="ath-stats">${sc.holeInOne ? st(sc.holeInOne, 'Hole in one') : ''}${st(sc.eagle, 'Eagles+')}${st(sc.birdie, 'Birdies')}${st(sc.par, 'Pars')}${st(sc.bogey, 'Bogeys')}${st(sc.double, 'Doubles')}${st(sc.triple, 'Triples+')}</div>
    <div class="ath-stats">${st(avg(sc.byPar[3]), 'Par 3 avg')}${st(avg(sc.byPar[4]), 'Par 4 avg')}${st(avg(sc.byPar[5]), 'Par 5 avg')}${sc.puttHoles ? st(sc.threePutts, '3-putts') : ''}${sc.penHoles ? st(sc.pens, 'Penalties') : ''}</div>
    <p class="small muted">From ${sc.holes} holes in ${sc.rounds} round${sc.rounds === 1 ? '' : 's'} with hole-by-hole scores${sc.puttHoles && sc.puttHoles < sc.holes ? ` (putts tracked on ${sc.puttHoles})` : ''}.</p>`;
}
function practiceHTML(b, sessions) {
  const { esc } = C, n = b.practice.games;
  return `<p class="small muted">${b.league.games ? `League: ${b.league.avg} over ${b.league.games} games. ` : ''}Practice: ${b.practice.avg} over ${n}. Practice only counts here, never in the league. High series is league only.</p>
    <details class="ath-log"><summary>Practice games (${n})</summary>${[...sessions].sort((x, y) => y.date.localeCompare(x.date)).map(s => `<h3 class="ath-sub">${fmtD(s.date)} · ${esc(s.note || 'Practice')}</h3>${s.games.map((g, i) => `<div class="ath-rd"><span>${s.games.length > 1 ? 'Game ' + (i + 1) : 'Game'}</span><span class="grow ath-fr">${g.frames ? esc(g.frames.replace(/S/g, '')) : ''}</span><b>${g.score}</b></div>`).join('')}`).join('')}</details>`;
}
function athletePage(id) {
  const { esc, S } = C, B = board();
  const back = '<p><a class="ath-back" href="#/soon">← Cereal Athletes</a></p>';
  const gd = B.golf[id], g = B.g[id], b = B.bowl[id];
  if (!gd && !b?.games) return back + C.empty('No athlete here yet', 'Only people with stats show up.');
  const p = C.P(id), ranked = B.overall[id] != null;
  const stat = (v, l) => `<div class="ath-st"><b>${v}</b><span>${l}</span></div>`;
  const golfPanel = g?.n ? `<section class="panel ath-sport"><h2 class="ath-h">⛳ Golf ${ranked ? rk(B.gr[id], B.n) : ''}</h2>
      <div class="ath-stats">${stat(f1(g.avg), 'Avg score (18)')}${stat(g.hcp ?? '–', 'Handicap')}${stat(g.best ? g.best.v : '–', 'Best 18')}${stat(g.n, 'Rounds')}${gd.aces?.length ? stat(gd.aces.length, gd.aces.length === 1 ? 'Hole in one' : 'Holes in one') : ''}${stat(g.putts18 ? f1(g.putts18) : '–', g.putts18 ? `Putts/18 (${g.puttsN} rds)` : 'Putts/18')}</div>
      <p class="small muted">From 18Birdies, 2026. 9-hole rounds count double. Left out: ${g.scrambles} scramble${g.scrambles === 1 ? '' : 's'}, ${g.partial} unfinished. Handicap as of ${fmtD(gd.hcpAt)}.</p>
      <details class="ath-log"><summary>Every round (${gd.rounds.length})</summary>${gd.rounds.map(r => `<div class="ath-rd${r.status ? ' out' : ''}"><span>${fmtD(r.date)}</span><span class="grow">${esc(r.course || 'Course not noted')} · ${r.holes} holes${r.putts ? ` · ${r.putts} putts` : ''}${r.status ? ` <span class="tag">${r.status === 'scramble' ? 'Scramble' : 'Unfinished'}</span>` : ''}</span><b>${r.gross}</b></div>`).join('')}</details>
      ${scoringHTML(g.scoring)}
    </section>` : '';
  const bowlPanel = b?.games ? `<section class="panel ath-sport"><h2 class="ath-h">🎳 Bowling ${ranked ? rk(B.br[id], B.n) : ''}</h2>
      <div class="ath-stats">${stat(b.avg, 'Average (all-time)')}${stat(b.hg?.v ?? '–', 'High game')}${stat(b.hs?.v ?? '–', 'High series')}${stat(b.games, 'Games')}${b.strikePct != null ? stat(Math.round(b.strikePct * 100) + '%', 'Strikes') : ''}${b.sparePct != null ? stat(Math.round(b.sparePct * 100) + '%', 'Spares') : ''}</div>
      ${b.practice ? practiceHTML(b, S.data.athletes.bowling[id].practice) : ''}
      <p class="small muted"><a href="#/player/${esc(id)}">Full bowling profile →</a></p>
    </section>` : '';
  return back + `<section class="panel ath-hero">${C.avatar(p, 72)}<div><div class="nm-row"><h1 class="ath-name">${esc(gd?.name || p.name)}</h1>${C.emblemHTML ? C.emblemHTML(p, true) : ''}</div>${C.titleHTML ? C.titleHTML(p) : ''}
      ${ranked ? `<p class="ath-overall">Overall <b>#${B.overall[id]}</b> of ${B.n}</p><p class="ath-chips"><span>⛳ #${B.gr[id]}</span><span>🎳 #${B.br[id]}</span></p>` : '<p class="muted">Needs golf and bowling to get an overall rank.</p>'}</div></section>
    ${golfPanel}${bowlPanel}`;
}

// Keep the address bar on /athletes while on Cereal Athletes pages, so a copied link shows the CEREAL ATHLETES preview (worker.js athletesPage)
function syncPath() {
  const h = location.hash, m = h.match(/^#\/athlete\/([^/?]+)/), on = /^#\/soon\b/.test(h) || m;
  const want = on ? '/athletes' + (m ? '/' + m[1] : '') : '/';
  if (location.pathname !== want && (on || location.pathname.startsWith('/athletes'))) history.replaceState(history.state, '', want + h);
}
export function installAthletes(ctx) {
  C = ctx; C.pages.soon = page; C.pages.athlete = athletePage;
  window.addEventListener('hashchange', syncPath); syncPath();
  document.addEventListener('click', e => {
    const h = e.target.closest('[data-ath-sort]');
    if (h) {
      const key = h.dataset.athSort, left = document.querySelector('.ath-scroll')?.scrollLeft || 0;
      sort = { key, dir: sort.key === key ? -sort.dir : 1 };
      document.getElementById('athBoard').outerHTML = rankBoard();
      document.querySelector('.ath-scroll').scrollLeft = left; document.querySelector(`[data-ath-sort="${key}"]`)?.focus({ preventScroll: true });
      return;
    }
    const r = e.target.closest('[data-ath-row]'); if (r && !e.target.closest('a,button,[data-wearing],.plink')) location.hash = '#/athlete/' + encodeURIComponent(r.dataset.athRow);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-feat-jump]')) return;
    const box = document.getElementById('featBox'); if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => box.querySelector('textarea')?.focus({ preventScroll: true }), 450);
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-feat-clear]'); if (!b) return;
    if (!confirm('Clear this pitch from the page?')) return;
    b.disabled = true;
    try { await api('/feat/' + b.dataset.featClear + '/clear', { method: 'POST', body: {} }); feats = (feats || []).filter(f => f.id !== +b.dataset.featClear); }
    catch (err) { b.disabled = false; alert(err.message); return; }
    const el = document.getElementById('featList'); if (el) el.innerHTML = featListHTML();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-feat-form]'); if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    const msg = f.elements.namedItem('msg').value.trim();
    try {
      await api('/idea', { method: 'POST', body: { msg: FEAT_TAG + msg, name: f.elements.namedItem('name')?.value || '' } });
      featSent++; feats = null;
      const box = document.getElementById('featBox'); if (box) box.outerHTML = featBox();
    } catch (err) { btn.disabled = false; f.querySelector('.id-err').textContent = err.message; }
  });
}
