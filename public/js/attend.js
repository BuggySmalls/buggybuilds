// Attendance + team nights (Nick, Oct 25 2026).
// A bar at the top of every page asks signed-in bowlers if they're in for the next Wednesday.
// Yes puts them on that night's lineup (and the team queue on a team night); Nick gets a phone push.
// On a team night the server draws even teams at league.teamDrawTime (7:05, Nick Oct 28 2026) so everyone's
// set up by first ball (7:15). Team Red vs Team Blue live board sits right under the hero on the home page.
import { api } from './account.js';
import { liveCalc, liveDone } from './sheets.js';

let C; // { S, E, esc, avatar, who, fmtDate, fmtTime, P, route }
const $ = s => document.querySelector(s);
// "Shit, I'm late" (Nick, Dec 16 2026): league night, lateCheckIn.from to .to, for anyone who isn't checked in
function lateOpen(date) {
  const c = C.S.data.lateCheckIn; if (!c || date !== new Date().toLocaleDateString('en-CA', { timeZone: C.S.data.league.timezone || 'America/New_York' })) return false;
  const ms = t => { const [h, m] = t.split(':').map(Number); return C.E.zonedTime(date, h, m, C.S.data.league.timezone || 'America/New_York').getTime(); };
  return Date.now() >= (C.S.data.teamNights?.[date] ? Math.min(ms(c.from), drawMs(date)) : ms(c.from)) && Date.now() < ms(c.to); // team nights: from the draw, when check-in closes
}

// When teams get drawn: teamNights[date].drawTime, else league.teamDrawTime, else first ball.
export function drawTimeStr(date) { const L = C.S.data; return L.teamNights?.[date]?.drawTime || L.league.teamDrawTime || L.league.startTime || '19:15'; }
function drawMs(date) { const [h, m] = drawTimeStr(date).split(':').map(Number); return C.E.zonedTime(date, h, m, C.S.data.league.timezone || 'America/New_York').getTime(); }

function state() {
  const { S, E } = C;
  const next = S.next; if (!next || S.apiDown) return null;
  const date = next.date, team = E.isTeamNight(S.data, date);
  return {
    next, date, team,
    att: S.games?.attendance?.[date] || { yes: [], no: [], mine: null },
    teams: E.teamsFor(S.data, date, S.games),
    locked: Date.now() >= (team ? drawMs(date) : next.start.getTime()),
    day: C.fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' }),
  };
}

/* ------------------------------------------------------------------ *
 * The bar at the top of the screen
 * ------------------------------------------------------------------ */
export function renderAttendBar() {
  const top = $('#attendBar'), slot = $('#homeAttend'); if (!top) return;
  // Home has its own spot for this inside the tonight strip (Nick, Dec 16 2026); every other page gets the bar at the top
  const bar = slot || top; if (slot) top.hidden = true;
  const st = state();
  const key = (location.hash.slice(2).split(/[/?]/)[0]) || 'home';
  const late = !!st && lateOpen(st.date) && !(C.S.me && st.att.mine === true), mineLate = !!st && !!C.S.me && st.att.yes.some(x => x.late && x.pid === C.S.me.playerId);
  if (!st || ['join', 'login'].includes(key) || (st.locked && !late && !mineLate && !(st.team && st.teams))) { bar.hidden = true; return; }
  const { att, team, day, locked } = st, S = C.S;
  // Charlotte bowlers don't check in for Rhode Island nights (Nick, Dec 17 2026): their scores go to Charlotte + Both leagues
  const myLg = S.me && (S.data.players.find(p => p.id === S.me.playerId)?.league || S.me.profile?.league);
  if (myLg === 'clt') { bar.hidden = false; bar.innerHTML = '<span class="at-msg"><b>Charlotte bowler.</b> No Rhode Island check-in for you. Your scores go to <a href="#/clt">Charlotte</a> and <a href="#/both">Both leagues</a>.</span>'; return; }
  const chip = team && !slot ? '<span class="at-chip">Team night</span>' : '';
  const count = att.yes.length ? `<span class="at-count">${att.yes.length} in</span>` : '';
  let html;
  if (late) html = `${chip}<span class="at-msg"><b>Not checked in?</b> ${S.me ? 'Tap it and you’re on the board.' : 'Sign in and tap “I’m late.”'}</span>${count}${S.me ? '<button type="button" class="at-btn yes" data-late>Shit, I’m late</button>' : '<a class="at-btn yes" href="#/login">Sign in</a>'}${team && st.teams ? '<a class="at-btn ghost" href="#/?teams">See teams</a>' : ''}${queueStrip(att)}`;
  else if (mineLate) { const t = st.teams?.find(t => t.pids.includes(S.me.playerId)), ln = (S.data.laneDraw?.hide || []).includes(st.date) ? null : S.games?.lanes?.[st.date]?.lanes?.find(l => l.pids.includes(S.me.playerId)); html = `${chip}<span class="at-msg"><b>You’re checked in. Hurry up.</b>${t ? ` You’re on <b>${C.esc(t.name)}</b>${ln ? `, lane ${C.esc(String(ln.lane))}` : ''}.` : ln ? ` Lane ${C.esc(String(ln.lane))}.` : ''}</span>${t ? '<a class="at-btn yes" href="#/?teams">See teams</a>' : count}`; }
  else if (locked) html = `${chip}<span class="at-msg"><b>Teams are set.</b> See who you’re bowling with.</span><a class="at-btn yes" href="#/?teams">See teams</a>`;
  else if (!S.me) html = `${chip}<span class="at-msg"><b>Bowling ${day}?</b> Sign in to confirm your attendance.</span>${count}<a class="at-btn yes" href="#/login">Sign in</a>${queueStrip(att)}`;
  else if (att.mine === true) html = `${chip}<span class="at-msg"><b>You’re in for ${day}.</b> ${team ? `You’re in the team queue. Teams get drawn at ${C.fmtTime(drawTimeStr(st.date))}.` : 'See you on the lanes.'}</span>${count}<button type="button" class="at-btn ghost" data-attend="no">Can’t make it</button>${queueStrip(att)}`;
  else if (att.mine === false) html = `${chip}<span class="at-msg"><b>You’re out for ${day}.</b> Plans change?</span>${count}<button type="button" class="at-btn yes" data-attend="yes">I’m in after all</button>${queueStrip(att)}`;
  else html = `${chip}<span class="at-msg"><b>Confirm your attendance</b> for ${day}</span>${count}<span class="at-pair"><button type="button" class="at-btn yes" data-attend="yes">Yes</button><button type="button" class="at-btn no" data-attend="no">No</button></span>${queueStrip(att)}`;
  bar.className = `${slot ? 'tn-attend' : 'attend-bar'}${att.mine === true ? ' in' : att.mine === false ? ' out' : ''}`;
  bar.innerHTML = `<div class="wrap">${html}</div>`;
  bar.hidden = false;
}

// Who's in: everyone who said Yes, photo + name. Shown in every state of the bar, so nobody has to tap Yes to see it (Nick, Nov 18 2026).
function queueStrip(att) {
  const { P, avatar, esc } = C;
  if (!att.yes.length) return '';
  return `<div class="at-queue" aria-label="Who's in">${att.yes.map(x => `<a class="at-face" href="#/player/${encodeURIComponent(x.pid)}" title="${esc(P(x.pid).name)}">${avatar(P(x.pid), 34)}<span class="at-name">${esc(P(x.pid).name)}</span></a>`).join('')}</div>`;
}

/* ------------------------------------------------------------------ *
 * Home page: who's bowling, the team queue, the teams, team results
 * ------------------------------------------------------------------ */
function memberRow(pid, n) {
  const { E, S, who } = C;
  const r = n?.byPid[pid];
  const h = r ? { avg: r.avgIn ?? Math.floor(r.series / r.n), hdcp: r.hdcp } : E.currentHandicap(S.data, S.nights, pid);
  return `<li>${who(pid, { size: 28 })}<span class="tm-num">${h ? `${h.avg} avg · +${h.hdcp}` : 'new'}</span></li>`;
}
function teamCards(teams, n) {
  const res = n ? C.E.teamResults(n, teams) : null;
  const byName = res ? Object.fromEntries(res.map(r => [r.name, r])) : {};
  const order = res ? res.map(r => teams.find(t => t.name === r.name)) : teams;
  return `<div class="tm-grid">${order.map((t, i) => { const r = byName[t.name]; return `
    <div class="tm-card" style="--tc:${teamColor(t, teams.indexOf(t))}">
      <div class="tm-head"><b>${C.esc(t.name)}</b>${r ? `<span class="tm-pts">${r.wins} ${r.wins === 1 ? 'win' : 'wins'} · ${r.series} pts</span>` : `<span class="tm-pts">${t.pids.length} bowlers</span>`}</div>
      <ul class="tm-list">${t.pids.map(pid => memberRow(pid, n)).join('')}</ul>
      ${r ? `<div class="tm-games">${r.games.map((g, k) => `<span>G${k + 1} <b>${g ?? '—'}</b>${r.blinds[k] ? `<i title="includes ${r.blinds[k]} blind">+B</i>` : ''}</span>`).join('')}<span>Total <b>${r.series}</b></span></div>` : ''}
    </div>`; }).join('')}</div>`;
}
const TEAM_COLORS = ['#FF3D9A', '#3BE8FF', '#FFC857', '#7B2FF7', '#2E8A64', '#B87A2E'];
const NAMED = { red: '#FF3B3B', blue: '#3B8BFF', green: '#2ECC71', yellow: '#FFC857', purple: '#9B5CFF', orange: '#FF8A3D', pink: '#FF3D9A' };
export const teamColor = (t, i) => NAMED[(t.name.match(/\b(red|blue|green|yellow|purple|orange|pink)\b/i)?.[1] || '').toLowerCase()] || TEAM_COLORS[i % TEAM_COLORS.length];

/* Lane draw (Nick, Oct 28 2026): random lanes every week, drawn with the teams. Shown right under the team board. */
export function homeLaneBoard() {
  const st = state(); if (!st) return '';
  if ((C.S.data.laneDraw?.hide || []).includes(st.date)) return '';   // Nick can pull a night's drawn lanes off the site
  // laneDraw.override[date] = [{lane, pids}] replaces the drawn lanes for a night (Nick, Nov 11 2026: late add)
  const ov = C.S.data.laneDraw?.override?.[st.date];
  const got = Array.isArray(ov) ? { lanes: ov } : C.S.games?.lanes?.[st.date]; if (!got?.lanes?.length) return '';
  const teamOf = {};
  (st.teams || []).forEach((t, i) => t.pids.forEach(pid => { teamOf[pid] = { t, i }; }));
  const assigned = new Set(got.lanes.flatMap(l => l.pids));
  const late = (st.att.yes || []).map(x => x.pid).filter(p => !assigned.has(p));
  return `<section class="lane-board" id="lanes">
    <div class="tb-head"><b>Lanes · ${C.esc(st.day)}</b><span class="tb-lead">${Array.isArray(ov) ? 'As bowled' : 'Drawn at random · top bowls first'}</span></div>
    <div class="lb-grid">${got.lanes.map(l => `<div class="lb-lane"><span class="lb-num">Lane ${C.esc(String(l.lane))}</span>
      <ol>${l.pids.map(pid => { const tm = teamOf[pid]; return `<li${tm ? ` style="--tc:${teamColor(tm.t, tm.i)}"` : ''}>${tm ? '<i class="lb-dot" aria-hidden="true"></i>' : ''}${C.pl(pid)}</li>`; }).join('')}${(l.guests || []).map(n => `<li>${C.esc(n)} <span class="faint">(guest)</span></li>`).join('')}</ol></div>`).join('')}</div>
    ${late.length ? `<p class="tb-foot small">Said Yes after the draw: ${late.map(p => C.pl(p)).join(', ')}. Grab an open spot.</p>` : ''}</section>`;
}

/* Live team scoreboard, top of the home page (Nick, Oct 28 2026): "Team Red vs Team Blue" with scores that
   update all night from the typed lane scores (same live feed as the Live scoreboard), handicap games. */
// After a team night is logged, its final board stays on the home page until the following Monday (Nick, Oct 28 2026)
function finalTeamNight() {
  const n = (C.S.nights || []).at(-1); if (!n) return null;
  const teams = C.E.teamsFor(C.S.data, n.date, C.S.games); if (!teams) return null;
  const [y, m, d] = n.date.split('-').map(Number), dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const mon = new Date(Date.UTC(y, m - 1, d + (((8 - dow) % 7) || 7))).toISOString().slice(0, 10);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: C.S.data.league?.timezone || 'America/New_York' });
  return today < mon ? { n, teams } : null;
}
// where: 'top' = live board only (bowling night, above the hero); 'below' = final board only, under the hero photo
// once the night is over (Nick, Oct 29 2026: "after Wednesday night, move the team scoring below the photo").
export function homeTeamBoard(where = 'top') {
  const st = state();
  const fin = (!st || !st.team || !st.teams || C.S.nights?.some(n => n.date === st.date)) ? finalTeamNight() : null;
  if (!fin && (!st || !st.team || !st.teams)) return '';
  if ((where === 'below') !== !!fin) return '';
  const { esc } = C, teams = fin ? fin.teams : st.teams;
  const live = fin ? null : liveCalc(st.date);
  const res = fin ? C.E.teamResults(fin.n, teams) : live ? C.E.teamResults(live.night, teams) : null;
  const by = res ? Object.fromEntries(res.map(r => [r.name, r])) : {};
  const pj = fin || (live && liveDone(st.date, live)) ? null : C.E.projectTeams(C.S.data, C.S.nights || [], teams, live?.night, C.S.data.teamNights?.[st.date]?.avgs), pin = n => n.toLocaleString('en-US'); // projections, until the night is final
  const side = (t, i) => { const r = by[t.name]; return `<div class="tb-side" style="--tc:${teamColor(t, i)}">
      <span class="tb-name">${esc(t.name)}</span>
      <span class="tb-stats"><span><b>${r ? r.wins : 0}</b>Team wins</span><span><b>${r ? r.series : 0}</b>Total points</span></span>
      <span class="tb-games">${[0, 1, 2].map(k => `<i>G${k + 1} <b>${r?.games[k] ?? '–'}</b></i>`).join('')}</span>
      ${pj ? `<span class="tb-proj">Projected <b>${pin(pj[i].total)}</b></span>` : ''}
      ${pj ? `<span class="tb-who tb-list">${t.pids.map(pid => `<span class="tb-pl">${C.pl(pid)}<b>${pj[i].bowlers[pid].series}</b></span>`).join('')}</span>` : `<span class="tb-who">${t.pids.map(pid => C.pl(pid)).join(' · ')}</span>`}</div>`; };
  let lead = 'Waiting on game 1 scores';
  if (res && res.some(r => r.series > 0)) {
    const top = (f) => { const m = Math.max(...res.map(f)), w = res.filter(r => f(r) === m); return w.length > 1 ? 'tied' : esc(w[0].name); };
    lead = `${fin ? 'Most wins' : 'Wins'}: ${top(r => r.wins)} · ${fin ? 'Most points' : 'Points'}: ${top(r => r.series)}`;
  }
  const day = fin ? C.fmtDate(fin.n.date, { weekday: 'short', month: 'short', day: 'numeric' }) : '';
  const vs = teams.length === 2 ? `${side(teams[0], 0)}<span class="tb-vs">VS</span>${side(teams[1], 1)}` : teams.map(side).join('');
  return `<section class="team-board${teams.length === 2 ? ' two' : ''}" id="teamboard">
    <div class="tb-head"><span class="tb-live">${fin ? 'FINAL · ' + esc(day) : live && liveDone(st.date, live) ? 'FINAL' : '● LIVE'}</span><b>${teams.map(t => esc(t.name)).join(' vs ')}</b><span class="tb-lead">${lead}</span></div>
    <div class="tb-row">${vs}</div>
    <p class="tb-foot small">Team wins = games won. Total points = all handicap pins. ${pj ? 'Projected: each bowler’s recent average × 3 games, no handicap (new bowlers get the league average); team totals add handicap. It updates as scores come in. ' : ''}${fin ? `Final, from the official scoresheets. <a href="#/night/${fin.n.date}">Full night</a>` : 'Live as Nick approves scores from the lanes. <a href="#/scores">Add your score</a>'}${fin ? '' : ' · <a href="#/?teamdraw">Watch the draw</a>'} · <a href="#/faq">How team scoring works</a></p></section>`;
}

/* Goal night (Nick, Nov 18 2026: "we're all going for one goal"): everyone is one team chasing a pin target.
   league.json teamGoals["<date>"] = { name, pids, guests, guestPins, perGame, note? }
   perGame = each bowler's season average (truncated) + guestPins (the guests' assumed pins per game, e.g. 2 league
   averages for 2 guests). Goal = perGame x 3. Scratch pins. Guests count as their share of guestPins for every game the
   team has scores in, unless their real game is in guestScores: [[g1,g2,g3], ...] (null = not in yet); guestNames labels them.
   Live at the top of the home page on the night; after it's logged, under the hero until the following Monday. */
function goalNight() {
  const G = C.S.data.teamGoals || {}, today = new Date().toLocaleDateString('en-CA', { timeZone: C.S.data.league?.timezone || 'America/New_York' });
  const dates = Object.keys(G).filter(d => d <= today).sort();
  for (const date of dates.reverse()) {
    const [y, m, d] = date.split('-').map(Number), dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const mon = new Date(Date.UTC(y, m - 1, d + (((8 - dow) % 7) || 7))).toISOString().slice(0, 10);
    if (today < mon) return { date, g: G[date] };
  }
  return null;
}
export function homeGoalBoard(where = 'top') {
  const gn = goalNight(); if (!gn) return '';
  const { date, g } = gn, { esc } = C;
  const logged = (C.S.nights || []).find(n => n.date === date);
  if ((where === 'below') !== !!logged) return '';
  const live = logged ? null : liveCalc(date);
  const night = logged || live?.night || null;
  const gs = [0, 1, 2].map(k => {
    const mine = g.pids.map(pid => night?.byPid[pid]?.totals[k]).filter(v => v != null);
    if (!mine.length) return null;
    // each guest: their real game if we have it (guestScores[i][k]), else their share of guestPins
    const each = g.guestPins / (g.guests || 1);
    const guests = Array.from({ length: g.guests || 0 }, (_, i) => g.guestScores?.[i]?.[k] ?? each).reduce((a, b) => a + b, 0);
    return { pins: mine.reduce((a, b) => a + b, 0) + guests, n: mine.length };
  });
  const goal = g.perGame * 3, total = gs.reduce((a, x) => a + (x?.pins || 0), 0), pct = Math.min(100, Math.round(total / goal * 100));
  const done = logged || (live && liveDone(date, live));
  const left = goal - total, played = gs.filter(Boolean).length;
  const pace = played ? Math.round(total / played * 3) : null;
  const status = !played ? `Waiting on game 1 scores · need ${g.perGame} a game`
    : total >= goal ? `GOAL HIT! ${total - goal ? `${total - goal} pins over` : 'Right on the number'}`
    : done ? `Missed by ${left} pins`
    : `${left} pins to go · ${played < 3 ? `need ${Math.ceil(left / (3 - played))} a game · ` : ''}on pace for ${pace}`;
  const day = C.fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' });
  const who = g.pids.map(pid => C.pl(pid)).join(' · ') + (g.guests ? ` · +${g.guests} guest${g.guests > 1 ? 's' : ''}${g.guestNames?.length ? ` (${g.guestNames.map(esc).join(', ')})` : ''}` : '');
  return `<section class="team-board goal-board" id="goalboard">
    <div class="tb-head"><span class="tb-live">${logged ? 'FINAL · ' + esc(day) : done ? 'FINAL' : '● LIVE'}</span><b>${esc(g.name || 'One team, one goal')}</b><span class="tb-lead">${status}</span></div>
    <div class="gb-main"><span class="gb-num"><b>${total}</b><i>/ ${goal}</i></span>
      <div class="gb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${total}"><span style="width:${pct}%"></span></div></div>
    <div class="gb-games">${gs.map((x, k) => `<span class="${x ? (x.pins >= g.perGame ? 'hit' : 'miss') : ''}">G${k + 1} <b>${x ? x.pins : '–'}</b><i>/ ${g.perGame}</i></span>`).join('')}</div>
    <p class="tb-who gb-who">${who}</p>
    <p class="tb-foot small">Goal = everyone’s season average${g.newPins ? ` (new bowlers at the league average, ${Object.values(g.newPins)[0]})` : ''}${g.guests ? ` + ${g.guestPins} a game for ${g.guests === 1 ? 'the guest' : 'the guests'} (${g.guests === 2 ? 'two league averages between them' : 'one league average'})` : ''}, × 3 games. Scratch pins. ${g.note ? esc(g.note) + ' ' : ''}${logged ? `<a href="#/night/${date}">Full night</a>` : 'Live as scores come in from the lanes. <a href="#/scores">Add your score</a>'}</p></section>`;
}

export function homeAttend() {
  const st = state(); if (!st) return '';
  const { att, team, teams, day, locked, date } = st, { S, P, avatar, esc } = C;
  if (team && teams) return `<section class="panel tm-panel" id="teams"><div class="panel-head"><h2>Team night · ${esc(day)}</h2><a href="#/faq">How team scoring works</a></div>
    <p class="small muted">Teams were drawn from the queue before first ball, balanced on average. Team score is everyone’s handicap games added up. You still bowl your normal individual night too.</p>
    ${teamCards(teams, null)}</section>`;
  // Before the draw the queue lives in the bar's "You're in" bubble and the poll takes this spot (Nick, Oct 28 2026).
  return '';
}

/* Results page: team standings for a team night */
export function nightTeams(n) {
  const teams = C.E.teamsFor(C.S.data, n.date, C.S.games); if (!teams) return '';
  const res = C.E.teamResults(n, teams); if (!res) return '';
  return `<section class="panel tm-panel"><div class="panel-head"><h2>Team night</h2><span class="small muted">Handicap games · ${res.length} teams</span></div>
    <p>${(() => { const best = f => { const m = Math.max(...res.map(f)), w = res.filter(r => f(r) === m); return `<b>${C.esc(w.map(r => r.name).join(' & '))}</b>${w.length > 1 ? ' (tie)' : ''}`; }; return `Most team wins: ${best(r => r.wins)} · Most total points: ${best(r => r.series)}`; })()}</p>
    ${teamCards(teams, n)}
    <p class="small faint">Two separate stats: team wins (one per game for the higher team) and total points (all handicap pins). A team short a bowler gets a blind worth its own average that game (+B).</p></section>`;
}

/* ------------------------------------------------------------------ */
async function answer(btn, going) {
  const st = state(); if (!st) return;
  document.querySelectorAll('[data-attend]').forEach(b => { b.disabled = true; });
  try {
    const g = await api('/attend', { method: 'POST', body: { date: st.date, going } });
    C.S.games = g;
    C.route();
  } catch (e) {
    alert(e.message);
    document.querySelectorAll('[data-attend]').forEach(b => { b.disabled = false; });
  }
}

export function installAttend(ctx) {
  C = ctx;
  document.addEventListener('click', e => {
    const lt = e.target.closest('[data-late]');
    if (lt) { lt.disabled = true; api('/late', { method: 'POST', body: {} }).then(g => { C.S.games = g; const y = scrollY; C.route(); scrollTo(0, y); }).catch(err => { lt.disabled = false; alert(err.message); }); return; }
    const b = e.target.closest('[data-attend]'); if (!b) return;
    answer(b, b.dataset.attend === 'yes');
  });
}
