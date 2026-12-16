// Scoresheet photos (Nick, Oct 27 2026).
// A bowler snaps the lane's scoring screen and tags the night, lane and game (and, optionally, who's on
// the lane). Nick approves or rejects each one. Approved photos show on the site ("scores coming") and
// Claude logs the numbers from them. Page: #/scores. Opened from the Scores button in the phone bar and the Add scores box on the home page.
import { api } from './account.js';

let C; // { S, E, pages, esc, empty, who, pl, fmtDate, P, route }

const allSheets = () => C.S.games?.sheets || [];
const sheets = () => allSheets().filter(s => !s.test);
const tests = () => allSheets().filter(s => s.test);
const boss = () => !!C.S.me && C.S.me.playerId === C.S.data.league.commissioner;
const lanes = () => C.S.data.scoresheets?.lanes || 24;
const day = d => C.fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' });
const img = s => `api/sheet/${s.id}.jpg`;
const laneTxt = s => s.lane ? `Lane ${s.lane}` : 'Lane ?';

// League nights a photo can be for: tonight (if it's a league night) and the last two weeks
function nightChoices(test = false) {
  const today = C.S.todayISO || new Date().toISOString().slice(0, 10);
  const oldest = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(Date.now() - 14 * 864e5));
  const sched = C.E.scheduleDates(C.S.data);
  const logged = C.S.data.events.map(e => e.date);
  const nx = C.S.next?.date;
  const all = [...new Set([...sched, ...logged, ...(nx ? [nx] : [])])].filter(d => test ? d <= (nx || today) : d <= today && d >= oldest).sort().reverse();
  return all.length ? all : [today];
}

/* Small thumbnail grid of approved photos, used on the results page and home page */
export function sheetThumbs(date, { title = 'Scoresheet photos', note = '', link = true } = {}) {
  const list = sheets().filter(s => s.date === date && s.status === 'approved').sort((a, b) => a.lane - b.lane || a.game - b.game);
  if (!list.length) return '';
  return `<section class="panel sh-panel"><div class="panel-head"><h2>${C.esc(title)}</h2>${link ? '<a href="#/scores">Upload scores</a>' : ''}</div>
    ${note ? `<p class="small muted">${note}</p>` : ''}
    <div class="sh-grid">${list.map(s => `<a class="sh-thumb" href="${img(s)}" target="_blank" rel="noopener"><img src="${img(s)}" alt="Lane ${s.lane} game ${s.game}" loading="lazy"><span>Lane ${s.lane} · Game ${s.game}</span></a>`).join('')}</div></section>`;
}

/* Home page: approved photos for a night that hasn't been logged yet */
// Live board for the newest night that has typed scores but isn't logged yet (home + Standings)
export function liveDate() {
  const logged = new Set(C.S.data.events.filter(e => e.status === 'completed').map(e => e.date));
  return [...new Set(liveList().map(x => x.date))].sort().reverse().find(x => !logged.has(x));
}
export function liveNow() {
  const logged = new Set(C.S.data.events.filter(e => e.status === 'completed').map(e => e.date));
  return liveBoard([...new Set(liveList().map(x => x.date))].sort().reverse().find(x => !logged.has(x)));
}
export function homeSheets() {
  const logged = new Set(C.S.data.events.filter(e => e.status === 'completed').map(e => e.date));
  const d = [...new Set(sheets().filter(s => s.status === 'approved').map(s => s.date))].sort().reverse().find(x => !logged.has(x));
  const ld = [...new Set(liveList().map(x => x.date).concat(sheets().filter(s => s.status === 'approved' || s.status === 'pending').map(s => s.date)))].sort().reverse().find(x => !logged.has(x));
  return (ld ? liveBoard(ld) : '') + (d ? sheetThumbs(d, { title: `Scores coming · ${day(d)}`, note: 'Nick approved these from the lanes. Results turn official as soon as everyone’s game 3 is in.' }) : '');
}

function card(s, { actions = '' } = {}) {
  const { esc, pl } = C;
  const tag = { pending: '<span class="sh-tag wait">Waiting on Nick</span>', approved: '<span class="sh-tag ok">Approved</span>', rejected: '<span class="sh-tag no">Rejected</span>', duplicate: '<span class="sh-tag no">Duplicate</span>' }[s.status];
  return `<div class="sh-card"><a href="${img(s)}" target="_blank" rel="noopener"><img src="${img(s)}" alt="Lane ${s.lane} game ${s.game}" loading="lazy"></a>
    <div class="sh-info"><b>${laneTxt(s)} · Game ${s.game}</b> ${tag}
      <span class="small muted">${esc(day(s.date))}${s.from ? ` · sent by ${pl(s.from)}` : ''}</span>
      ${s.pids.length ? `<span class="small">On the lane: ${s.pids.map(id => `${pl(id)}${s.scores?.[id] != null ? ` <b>${s.scores[id]}</b>` : ''}`).join(', ')}</span>` : ''}
      ${boss() && s.status === 'pending' ? confirmBox(s) : ''}
      ${boss() && s.status === 'approved' ? fixScores(s) : ''}
      ${actions}</div></div>`;
}

// Nick's approval card (Nick, Dec 16 2026): every bowler read off the photo is a "Name - score" line, with a
// drop-down under the name to switch bowlers and a box to fix the score. Names come from the screen, never from
// who was drawn on the lane; a name that can't be matched is left for Nick to pick. Nothing is live until he approves.
const drafts = {};   // unsaved edits per photo, so the 45s refresh never wipes what Nick is changing
function rowsOf(s) {
  if (drafts[s.id]) return drafts[s.id];
  const saved = Object.entries(s.scores || {});
  if (saved.length) return saved.map(([pid, score]) => ({ pid, score }));
  const rd = (s.read?.rows || []).map(r => ({ pid: r.pid || '', score: r.total ?? '', seen: r.name, unsure: !!r.unsure }));
  return rd.length ? rd : [{ pid: '', score: '' }];
}
function bowlerOptions(s, pid) {
  const { esc, S, P } = C, yes = new Set((S.games?.attendance?.[s.date]?.yes || []).map(x => x.pid));
  const all = [...S.active]; if (pid && !all.some(p => p.id === pid)) all.push(P(pid));
  all.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  const label = p => { const al = (p.aliases || []).filter(a => a.toLowerCase() !== p.name.toLowerCase()); return esc(p.name + (al.length ? ` (${al.slice(0, 2).join(', ')})` : '')); };
  const opts = l => l.map(p => `<option value="${esc(p.id)}"${p.id === pid ? ' selected' : ''}>${label(p)}</option>`).join('');
  const here = all.filter(p => yes.has(p.id)), rest = all.filter(p => !yes.has(p.id));
  return `<option value=""${pid ? '' : ' selected'}>Pick the bowler…</option>${here.length ? `<optgroup label="Said they’re in">${opts(here)}</optgroup><optgroup label="Everyone else">${opts(rest)}</optgroup>` : opts(rest)}`;
}
const rowHead = r => `${r.pid ? C.esc(C.P(r.pid).name) : 'Who is this?'} - ${r.score === '' || r.score == null ? '?' : C.esc(String(r.score))}`;
function scoreRows(s) {
  const { esc } = C;
  return `<div class="sc-rows" data-sc="${s.id}">${rowsOf(s).map((r, i) => `<div class="sc-row${r.pid && !r.unsure ? '' : ' check'}" data-seen="${esc(r.seen || '')}" data-unsure="${r.unsure ? 1 : ''}">
      <b class="sc-head">${rowHead(r)}</b>${r.seen ? `<span class="small muted sc-seen">Screen says “${esc(r.seen)}”${r.unsure ? ' · not sure, check this one' : ''}</span>` : ''}
      <span class="sc-edit"><select data-sc-pid aria-label="Bowler ${i + 1}">${bowlerOptions(s, r.pid)}</select>
      <input type="number" inputmode="numeric" min="0" max="300" value="${esc(String(r.score ?? ''))}" data-sc-score aria-label="Score ${i + 1}" placeholder="Score">
      <button type="button" class="btn small" data-sc-x aria-label="Remove this bowler">✕</button></span></div>`).join('')}
    <button type="button" class="linkish small" data-sc-add>+ Add a bowler</button></div>`;
}
function confirmBox(s) {
  const rd = s.read;
  const note = !rd ? 'Reading the screen… this fills in by itself within a minute.'
    : rd.error || !rd.rows?.length ? 'Couldn’t read this one. Pick the bowlers and type the scores.'
    : `Check each line against the photo. Nothing is live until you approve.${rd.game ? ` Header color says game ${rd.game}.` : ''}`;
  return `<div class="sh-confirm"><span class="small muted">${note}</span>
    <span class="sh-move-row"><label class="small">Lane<input type="number" inputmode="numeric" min="1" max="${lanes()}" value="${s.lane || ''}" data-cf-lane="${s.id}" placeholder="#"></label><label class="small">Game${gameSel('cf-game-' + s.id, s.game)}</label></span>
    ${scoreRows(s)}</div>`;
}
function fixScores(s) {
  const none = !Object.keys(s.scores || {}).length;
  return `<details class="sh-move"${none || drafts[s.id] ? ' open' : ''}><summary class="small">Fix bowlers or scores</summary>${scoreRows(s)}<span class="sh-btns"><button type="button" class="btn small" data-sheet="${s.id}|scores">Save changes</button></span></details>`;
}
// Read the lines back off the card. strict = about to post: every line needs a bowler and a score, no repeats.
function readRows(id, strict = false) {
  const box = document.querySelector(`[data-sc="${id}"]`); if (!box) return [];
  const rows = [...box.querySelectorAll('.sc-row')].map(el => ({ pid: el.querySelector('[data-sc-pid]').value, score: el.querySelector('[data-sc-score]').value.trim(), seen: el.dataset.seen, unsure: !!el.dataset.unsure }));
  if (!strict) return rows;
  const full = rows.filter(r => r.pid || r.score !== ''), seen = new Set();
  if (!full.length) throw new Error('Add at least one bowler and score first.');
  for (const r of full) {
    if (!r.pid) throw new Error(`Pick who bowled the ${r.score}, or remove that line.`);
    const name = C.P(r.pid).name;
    if (r.score === '') throw new Error(`${name} has no score. Type it, or remove that line.`);
    if (!/^\d+$/.test(r.score) || +r.score > 300) throw new Error(`${name}’s score has to be 0 to 300.`);
    if (seen.has(r.pid)) throw new Error(`${name} is on there twice.`);
    seen.add(r.pid);
  }
  return full;
}
const redrawRows = id => { const s = sheets().find(x => x.id === +id), box = document.querySelector(`[data-sc="${id}"]`); if (s && box) box.outerHTML = scoreRows(s); };

/* Live scoreboard (Nick, Oct 28 2026): every score typed in from the lanes tonight, before it's logged.
   league.json `liveTest` adds rows by hand for testing; remove it to clear them. */
// liveAdd (Nick, Oct 28 2026): scores Claude read off an approved photo nobody typed, put live from league.json.
// Listed first so anything typed on the site for the same bowler + game wins.
// What Nick approved wins (Nick, Dec 16 2026: "Scores must be approved by me before going to the live scoreboard").
// Claude's liveAdd frames ride along only when they add up to the approved score. `fix: true` on a liveAdd row
// (Nick corrected it in chat) beats the card.
const liveList = () => C.E.liveRows(C.S.data.liveAdd, [...(C.S.games?.live || []), ...(C.S.data.liveTest || []).map(x => ({ ok: true, ...x }))]);
// Tonight as if the night ended now (Nick, Oct 28 2026): the live scores run through the same engine as a
// logged night, so places, points, handicap and W/L all match what the official results will say.
export function liveCalc(date) {
  const { S, E } = C;
  if (!date) return null;
  const { scores, ok, frames } = E.nightFromRows(liveList(), date);
  if (!Object.keys(scores).length) return null;
  const data = { ...S.data, events: [...S.data.events.filter(e => e.date !== date), { date, status: 'completed', scores, frames }] };
  const nights = E.buildNights(data);
  const night = nights.find(n => n.date === date);
  if (!night) return null;
  const season = S.season;
  const seasonNights = season ? nights.filter(n => n.date >= season.start && (!season.end || n.date <= season.end)) : nights;
  const before = E.standings(S.data, S.seasonNights, 'points').filter(r => r.games);
  const after = E.standings(data, seasonNights, 'points').filter(r => r.games);
  return { date, data, nights, night, seasonNights, before, after, ok };
}

// Live board ends once every bowler's scores are in (Nick, Nov 18 2026). Same rule the server uses to make the
// night official (E.nightDone; Nick, Dec 16 2026). league.json `liveFinal: {"<date>": true|false}` forces it.
export function liveDone(date, L = liveCalc(date)) {
  if (!date || !L) return false;
  const D = C.S.data, ov = D.laneDraw?.override?.[date];
  const drawn = (D.laneDraw?.hide || []).includes(date) ? null : (Array.isArray(ov) ? ov : C.S.games?.lanes?.[date]?.lanes);
  const lineup = drawn?.length ? drawn.flatMap(l => l.pids) : (C.S.games?.attendance?.[date]?.yes || []).map(x => x.pid);
  return C.E.nightDone({ date, scores: L.data.events.find(e => e.date === date).scores, ok: L.ok, lineup, force: D.liveFinal?.[date], tz: D.league?.timezone });
}

// What each bowler needs tonight: pins to win the night, and the worst finish that still takes the season lead
function needs(L) {
  const { E, S } = C;
  const key = L.night.handicap ? 'hdcpSeries' : 'series';
  const field = L.night.rows; // ranked best first
  const ptsBefore = Object.fromEntries(L.before.map(r => [r.id, r.points]));
  const cfg = S.data.league?.championship || {};
  const out = {};
  for (const b of field) {
    const others = field.filter(r => r !== b);
    const top = others[0];
    const toWin = top ? top[key] - b[key] + 1 : 0;
    let stealAt = 0;
    for (let p = 1; p <= field.length; p++) {
      const order = [...others]; order.splice(p - 1, 0, b);
      const tot = { ...ptsBefore };
      order.forEach((r, i) => { tot[r.pid] = (tot[r.pid] || 0) + E.champPointsFor(i + 1, order.length, cfg); });
      const mine = tot[b.pid], best = Math.max(...Object.entries(tot).filter(([id]) => id !== b.pid).map(([, v]) => v), 0);
      if (mine > best) stealAt = p; else break;
    }
    const target = stealAt ? others[stealAt - 1] : null; // who's in that spot now
    out[b.pid] = { toWin, stealAt, stealPins: target ? Math.max(0, target[key] - b[key] + 1) : 0, key };
  }
  return out;
}
const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

// Photos that came in tonight with no scores typed yet (Nick, Oct 28 2026: a lane 23 photo never showed up live
// because nobody typed its scores). Listed under the board so it's clear a photo is in and waiting.
function waitingPhotos(date) {
  const live = new Set(liveList().filter(x => x.date === date).map(x => `${x.lane}|${x.game}`));
  return sheets().filter(s => s.date === date && (s.status === 'approved' || s.status === 'pending') && !Object.keys(s.scores || {}).length && !live.has(`${s.lane}|${s.game}`))
    .sort((a, b) => a.lane - b.lane || a.game - b.game);
}
function waitingStrip(date) {
  const w = waitingPhotos(date); if (!w.length) return '';
  const nick = boss();
  // "Loading scores" (Nick, Oct 28 2026): approved photos are read automatically every few minutes on league night.
  return `<div class="lb-wait"><b class="lb-loading"><span class="lb-spin" aria-hidden="true"></span>Loading scores</b><ul>${w.map(s => `<li>${laneTxt(s)} · Game ${s.game}${s.status === 'pending' ? ' · waiting on Nick to confirm' : ' · reading the photo…'}</li>`).join('')}</ul>
    <p class="small muted">Scores show up here once Nick approves them.${nick ? ' They’re waiting on you in <a href="#/scores">Upload scores</a>.' : ''}</p></div>`;
}
export function liveBoard(date, { title } = {}) {
  const L = liveCalc(date);
  if (!L) { const w = waitingStrip(date); return w ? `<section class="panel live-board"><div class="panel-head"><h2>${C.esc(title || `Live scoreboard · ${day(date)}`)}</h2></div>${w}</section>` : ''; }
  const { esc, who, S } = C;
  const done = liveDone(date, L);
  const nd = needs(L), key = L.night.handicap ? 'hdcpSeries' : 'series';
  const leaderBefore = L.before[0]?.id, leaderNow = L.after[0]?.id;
  const cell = (r, k) => r.totals[k] == null ? '<td class="faint">—</td>' : `<td class="${L.ok[r.pid]?.[k] === false ? 'unconf' : ''}">${r.totals[k]}${L.ok[r.pid]?.[k] === false ? '*' : ''}</td>`;
  const test = (S.data.liveTest || []).some(x => x.date === date);
  const line = r => {
    const n = nd[r.pid], bits = [`${r.points} pts`];
    if (done) { if (r.pointsPlace === 1) bits.push('won the night'); } else bits.push(r.pointsPlace === 1 ? 'leading' : `+${n.toWin} to win`);
    return `<div class="lb-need">${bits.join(' · ')}</div>`;
  };
  const steal = L.night.rows.filter(r => r.pid !== leaderBefore && nd[r.pid].stealAt).slice(0, 5);
  const hold = leaderBefore && nd[leaderBefore];
  if (done) return `<section class="panel live-board final"><div class="panel-head"><h2>${esc(`Final scores · ${day(date)}`)}${test ? ' <span class="sh-tag wait">Test</span>' : ''}</h2><span class="sh-tag ok">All in</span></div>
    <div class="tbl"><table><thead><tr><th class="l">#</th><th class="l">Bowler</th><th>G1</th><th>G2</th><th>G3</th><th>${key === 'hdcpSeries' ? 'Hdcp' : 'Total'}</th></tr></thead><tbody>
    ${L.night.rows.map(r => `<tr><td class="l">${r.pointsPlace}</td><td class="l">${who(r.pid, { size: 26, nick: false })}${line(r)}</td>${cell(r, 0)}${cell(r, 1)}${cell(r, 2)}<td><b>${r[key]}</b></td></tr>`).join('')}
    </tbody></table></div>
    ${leaderBefore && leaderNow ? `<div class="steal"><b>Standings after tonight</b>${leaderNow === leaderBefore ? `<p>${C.pl(leaderBefore)} keeps the lead.</p>` : `<p><b>${C.pl(leaderNow)}</b> takes the lead from ${C.pl(leaderBefore)}.</p>`}</div>` : ''}
    <p class="small muted">Every bowler’s scores are in, so the live board is closed. ${Object.values(L.ok).some(a => a.includes(false)) ? '* = Nick hasn’t checked that photo yet. ' : ''}Results turn official on their own within a minute.</p></section>`;
  return `<section class="panel live-board"><div class="panel-head"><h2>${esc(title || `Live scoreboard · ${day(date)}`)}${test ? ' <span class="sh-tag wait">Test</span>' : ''}</h2><a href="#/standings">Live standings</a></div>
    <div class="tbl"><table><thead><tr><th class="l">#</th><th class="l">Bowler</th><th>G1</th><th>G2</th><th>G3</th><th>${key === 'hdcpSeries' ? 'Hdcp' : 'Total'}</th></tr></thead><tbody>
    ${L.night.rows.map(r => `<tr><td class="l">${r.pointsPlace}</td><td class="l">${who(r.pid, { size: 26, nick: false })}${line(r)}</td>${cell(r, 0)}${cell(r, 1)}${cell(r, 2)}<td><b>${r[key]}</b></td></tr>`).join('')}
    </tbody></table></div>
    ${leaderBefore ? `<div class="steal"><b>Race for 1st in the standings</b>
      ${leaderNow === leaderBefore ? `<p>${C.pl(leaderBefore)} keeps the lead if it ended now.</p>` : `<p><b>${C.pl(leaderNow)}</b> takes the lead from ${C.pl(leaderBefore)} if it ended now.</p>`}
      ${hold && L.night.byPid[leaderBefore] ? `<p class="small">${C.pl(leaderBefore)} stays on top by finishing ${ord(hold.stealAt || 1)} or better tonight.</p>` : leaderBefore && !L.night.byPid[leaderBefore] ? `<p class="small">${C.pl(leaderBefore)} hasn’t bowled tonight.</p>` : ''}
      ${steal.length ? `<ul>${steal.map(r => `<li>${C.pl(r.pid)}: finish ${ord(nd[r.pid].stealAt)} or better${nd[r.pid].stealPins ? ` (+${nd[r.pid].stealPins} pins)` : ' (there now)'}</li>`).join('')}</ul>` : '<p class="small muted">Nobody else can catch the leader tonight.</p>'}
    </div>` : ''}
    ${waitingStrip(date)}
    <p class="small muted">Typed in from the lanes as games finish. Places and points are “if the night ended now,” counting only games bowled so far. * = Nick hasn’t checked that photo yet. Results turn official as soon as everyone’s game 3 is in.</p></section>`;
}

const slot = s => `${s.date}|${s.lane}|${s.game}`;
const gameSel = (name, v) => `<select name="${name}">${[1, 2, 3].map(g => `<option value="${g}"${+v === g ? ' selected' : ''}>Game ${g}</option>`).join('')}</select>`;

/* Nick's review area for one set of photos (real or test): duplicate groups first, then single photos */
function review(list) {
  const live = list.filter(s => s.status === 'pending' || s.status === 'approved');
  const groups = {}; live.forEach(s => (groups[slot(s)] ??= []).push(s));
  const dupGroups = Object.values(groups).filter(g => g.length > 1);
  const singles = Object.values(groups).filter(g => g.length === 1 && g[0].status === 'pending').map(g => g[0]);
  const btn = (s, act, label, cls = 'btn small') => `<button type="button" class="${cls}" data-sheet="${s.id}|${act}">${label}</button>`;
  const move = s => `<details class="sh-move"><summary class="small">Not a duplicate? Fix lane/game</summary>
    <span class="sh-move-row"><input type="number" inputmode="numeric" min="1" max="${lanes()}" value="${s.lane}" data-move-lane="${s.id}" aria-label="Lane">${gameSel('move-game-' + s.id, s.game)}${btn(s, 'move', 'Save')}</span></details>`;
  const dupHTML = dupGroups.map(g => `<div class="sh-dup">
      <div class="sh-dup-head"><b>${C.esc(day(g[0].date))} · ${laneTxt(g[0])} · Game ${g[0].game}</b><span class="small muted">${g.length} photos for the same game. Check the scores match, then keep one.</span></div>
      <div class="sh-dup-row">${g.sort((a, b) => a.at - b.at).map(s => card(s, { actions: `<span class="sh-btns">${s.status === 'approved' ? '' : btn(s, 'approve', 'Keep this one & post', 'btn primary small')}${btn(s, 'duplicate', 'Mark duplicate')}${btn(s, 'reject', 'Reject')}</span>${move(s)}` })).join('')}</div></div>`).join('');
  const singleHTML = singles.map(s => card(s, { actions: `<span class="sh-btns">${btn(s, 'approve', '✓ Approve & post', 'btn primary small')}${btn(s, 'reject', 'Reject')}</span>` })).join('');
  const marked = list.filter(s => s.status === 'duplicate' || s.status === 'rejected');
  return { count: dupGroups.length + singles.length, html: `
    ${dupGroups.length ? `<h3 class="sh-sub">Possible duplicates</h3>${dupHTML}` : ''}
    ${singles.length ? `${dupGroups.length ? '<h3 class="sh-sub">Single photos</h3>' : ''}<div class="sh-list">${singleHTML}</div>` : ''}
    ${marked.length ? `<details class="sh-marked"><summary class="small muted">Duplicates and rejected (${marked.length})</summary><div class="sh-list">${marked.map(s => card(s, { actions: `<span class="sh-btns">${btn(s, 'restore', 'Put back in the queue')}<button type="button" class="btn small danger" data-sheet="${s.id}|delete" data-confirm="Delete this photo for good? It can't come back.">Delete forever</button></span>` })).join('')}</div></details>` : ''}` };
}

// Photo only (Nick, Nov 4 2026): no night, lane, game or names to fill in. Pick the photo and it sends.
function formHTML({ date }) {
  return `<form id="sheetForm" class="sh-form sh-snap" data-sheetform="real">
    <input type="hidden" name="date" value="${C.esc(date)}">
    <label class="sh-file sh-big"><input type="file" name="photo" accept="image/*" capture="environment"><span>📷 Snap the scoreboard</span></label>
    <img class="sh-preview" alt="" hidden>
    <span class="small muted" data-sheetmsg></span>
  </form>`;
}

function page() {
  const { S, esc, empty } = C;
  if (S.apiDown) return empty('Uploads are down right now', 'The league server isn’t answering. Text Nick your photo instead.');
  const nights = nightChoices(), sel = new URLSearchParams(location.hash.split('?')[1] || '');
  const date = nights.includes(sel.get('date')) ? sel.get('date') : nights[0];
  const att = S.games?.attendance?.[date]?.yes?.map(x => x.pid) || [];
  const roster = [...S.active].sort((a, b) => (att.includes(b.id) - att.includes(a.id)) || a.name.localeCompare(b.name));
  const mine = sheets().filter(s => s.mine);
  const done = sheets().filter(s => s.date === date && s.status === 'approved');

  const form = S.me ? `<section class="panel"><div class="panel-head"><h2>Snap your scores</h2></div>
    <p class="small muted">When your lane finishes a game, snap the screen. That’s it. Get every name and score in the shot; Nick confirms it and the scores go live.</p>
    ${formHTML({ date: nights[0] })}
    ${done.length ? `<p class="small faint">Already approved for ${esc(day(date))}: ${[...done].sort((a, b) => a.lane - b.lane || a.game - b.game).map(s => `lane ${s.lane} game ${s.game}`).join(', ')}.</p>` : ''}
  </section>` : `<section class="panel"><p>You need an account to upload scores. <a href="#/login">Sign in</a> or <a href="#/join">join</a>.</p></section>`;

  let bossHTML = '', testHTML = '';
  if (boss()) {
    const r = review(sheets());
    bossHTML = `${r.html.trim() ? `<section class="panel sh-queue"><div class="panel-head"><h2>Confirm scores</h2><span class="small muted">${r.count} waiting</span></div>${r.html}</section>` : ''}`;
    // Approved photos stay undoable (Nick, Oct 28 2026): reject one later, or send it back to the queue
    const ok = sheets().filter(x => x.status === 'approved' && x.date === date).sort((a, b) => a.lane - b.lane || a.game - b.game);
    if (ok.length) bossHTML += `<section class="panel"><div class="panel-head"><h2>Approved · ${C.esc(day(date))}</h2><span class="small muted">${ok.length}</span></div>
      <div class="sh-list">${ok.map(x => card(x, { actions: `<span class="sh-btns"><button type="button" class="btn small" data-sheet="${x.id}|reject">Reject</button><button type="button" class="btn small" data-sheet="${x.id}|restore">Back to queue</button></span>` })).join('')}</div></section>`;
  }
  return `<div><h1 class="page-title">Upload scores</h1><p class="page-intro">Snap the lane screen after each game. Nick confirms it and the scores go live.</p></div>
    ${S.data.events.some(e => e.date === date && e.status === 'completed') ? `<p class="sh-thanks">${esc(day(date))} is official. <a href="#/night/${date}">See the results</a></p>` : liveBoard(date)}
    ${bossHTML}
    ${form}
    ${mine.length ? `<section class="panel"><div class="panel-head"><h2>Your uploads</h2></div><div class="sh-list">${mine.slice(0, 12).map(s => card(s, { actions: s.status === 'pending' ? `<button type="button" class="linkish small" data-sheet="${s.id}|delete">take it back</button>` : '' })).join('')}</div></section>` : ''}
    ${boss() ? '' : sheetThumbs(date, { title: `Approved · ${day(date)}`, link: false })}
    ${testHTML}`;
}

/* Resize to at most 2000px on the long side so the frames stay readable but the upload stays small */
function shrink(file) {
  return new Promise((resolve, reject) => {
    const im = new Image(), url = URL.createObjectURL(file);
    im.onload = () => {
      const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const tryQ = q => c.toBlob(b => b && b.size > 1400 * 1024 && q > 0.45 ? tryQ(q - 0.1) : b ? resolve(b) : reject(new Error('That photo didn’t work. Try again.')), 'image/jpeg', q);
      tryQ(0.85);
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file isn’t a photo the browser can read. Try a JPEG or PNG.')); };
    im.src = url;
  });
}

async function send(form) {
  const f = form.elements, msg = form.querySelector('[data-sheetmsg]'), file = f.photo.files[0];
  if (!file) return;
  const lbl = form.querySelector('.sh-file span');
  f.photo.disabled = true; msg.textContent = 'Uploading…'; if (lbl) lbl.textContent = '⏳ Uploading…';
  try {
    const blob = await shrink(file);
    C.S.games = await api('/sheet?' + new URLSearchParams({ date: f.date.value }), { method: 'POST', body: blob, raw: true });
    const y = scrollY; C.route(); scrollTo(0, y);
    const box = document.createElement('div');
    box.className = 'sh-thanks'; box.setAttribute('role', 'status');
    box.textContent = 'Got it! Nick will confirm it and your scores go live.';
    document.querySelector('[data-sheetform="real"]')?.before(box);
  } catch (e) { f.photo.disabled = false; if (lbl) lbl.textContent = '📷 Try again'; msg.textContent = e.message; }
}

async function act(id, what) {
  document.querySelectorAll('[data-sheet]').forEach(b => { b.disabled = true; });
  try {
    const lv = document.querySelector(`[data-cf-lane="${id}"]`);
    const scores = ['approve', 'scores'].includes(what) ? Object.fromEntries(readRows(id, true).map(r => [r.pid, +r.score])) : null;
    const body = what === 'approve' ? { scores, ...(lv ? { lane: +lv.value, game: +document.querySelector(`[name="cf-game-${id}"]`).value } : {}) } : what === 'scores' ? { scores } : what === 'move' ? { lane: +document.querySelector(`[data-move-lane="${id}"]`).value, game: +document.querySelector(`[name="move-game-${id}"]`).value } : {};
    C.S.games = what === 'delete' ? await api(`/sheet/${id}`, { method: 'DELETE' }) : await api(`/sheet/${id}/${what}`, { method: 'POST', body });
    delete drafts[id];
    if (C.load && C.S.games.scoresRev) await C.load();   // his approval may have just made the night official
    const y = scrollY; C.route(); scrollTo(0, y);
  } catch (e) { alert(e.message); document.querySelectorAll('[data-sheet]').forEach(b => { b.disabled = false; }); }
}

/* Bell items: Nick hears about photos waiting on him (stays lit); uploaders hear when theirs is decided */
export function sheetFeed(day) {
  const me = C.S.me?.playerId; if (!me) return [];
  const out = [];
  for (const s of sheets()) {
    if (boss() && s.status === 'pending' && !s.mine) {
      const dup = sheets().some(o => o.id !== s.id && slot(o) === slot(s) && (o.status === 'pending' || o.status === 'approved'));
      out.push({ id: 'sh' + s.id, at: s.at, from: s.from || me, kind: 'sheet', personal: true, pending: true, link: '#/scores',
        text: dup ? `Possible duplicate: ${C.P(s.from).name} sent another ${laneTxt(s).toLowerCase()}, game ${s.game} photo. Compare them?` : `${C.P(s.from).name} sent a scoreboard photo (${laneTxt(s).toLowerCase()}, game ${s.game}). Confirm the scores?` });
    }
    if (s.mine && s.decidedAt && s.status !== 'pending' && !boss())
      out.push({ id: 'shd' + s.id + s.status, at: s.decidedAt, from: C.S.data.league.commissioner || me, kind: 'sheet', personal: true, link: '#/scores',
        text: s.status === 'approved' ? `Your game ${s.game} photo was confirmed. Scores are live.` : `Your game ${s.game} photo was rejected. Try a clearer shot?` });
  }
  return out;
}

export function installSheets(ctx) {
  C = ctx;
  C.pages.scores = page;
  document.addEventListener('submit', e => { if (!e.target.dataset?.sheetform) return; e.preventDefault(); send(e.target); });
  document.addEventListener('change', e => {
    const form = e.target.closest('[data-sheetform]'); if (!form) return;
    if (form.dataset.sheetform === 'real' && e.target.name === 'date') { location.hash = '#/scores?date=' + e.target.value; return; }
    if (e.target.name === 'pids') {
      const box = form.querySelector('[data-shscores]'), keep = {};
      box.querySelectorAll('[data-scorefor]').forEach(i => { keep[i.dataset.scorefor] = i.value; });
      const picked = [...form.querySelectorAll('input[name=pids]:checked')].map(i => i.value);
      box.innerHTML = picked.map(id => `<label class="sh-score"><span>${C.esc(C.P(id).name)}</span><input type="number" inputmode="numeric" min="0" max="300" placeholder="Score" data-scorefor="${C.esc(id)}" value="${C.esc(keep[id] ?? '')}"></label>`).join('');
      return;
    }
    if (e.target.name !== 'photo') return;
    const pv = form.querySelector('.sh-preview'), f = e.target.files[0];
    if (pv && f) { pv.src = URL.createObjectURL(f); pv.hidden = false; }
    if (f) send(form);
  });
  // Editing a line: keep the draft and update "Name - score" as Nick changes it
  document.addEventListener('input', e => {
    const box = e.target.closest?.('[data-sc]'); if (!box) return;
    const el = e.target.closest('.sc-row');
    if (e.target.matches('[data-sc-pid]')) { el.dataset.unsure = ''; el.classList.toggle('check', !e.target.value); }
    const rows = drafts[box.dataset.sc] = readRows(box.dataset.sc);
    el.querySelector('.sc-head').innerHTML = rowHead(rows[[...box.querySelectorAll('.sc-row')].indexOf(el)]);
  });
  document.addEventListener('click', async e => {
    const line = e.target.closest('[data-sc-x],[data-sc-add]');
    if (line) {
      const id = line.closest('[data-sc]').dataset.sc, rows = readRows(id);
      if (line.matches('[data-sc-x]')) rows.splice([...document.querySelectorAll(`[data-sc="${id}"] .sc-row`)].indexOf(line.closest('.sc-row')), 1);
      else rows.push({ pid: '', score: '' });
      drafts[id] = rows; redrawRows(id); return;
    }
    if (e.target.closest('[data-sheet-clear]')) {
      if (!window.confirm('Delete every test upload?')) return;
      try { C.S.games = await api('/sheets/test', { method: 'DELETE' }); C.route(); } catch (err) { alert(err.message); }
      return;
    }
    const b = e.target.closest('[data-sheet]'); if (!b) return;
    const [id, what] = b.dataset.sheet.split('|');
    if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
    act(id, what);
  });
}
