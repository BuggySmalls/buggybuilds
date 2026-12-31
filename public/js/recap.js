// Everyone's own recap after a league night (Nick, Dec 16 2026). Worked out from the results, nothing stored.
//   #/recap            your latest night      #/recap/<bowler>?wk=N   anyone's, any week
// Shows up by itself the moment a night turns official: a card on the bowler's own home page for six days, plus a button on profiles.
// No bell item on purpose (Nick: notifications are only for things that need an answer).
import { settleRoles } from './games.js';
import { teamColor } from './attend.js';
import { insights } from './insights.js';
let C; // { S, E, pages, esc, avatar, pl, P, empty, fmtDate, weekNo, awardsFor, scoreSpan }
const plus = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
const pins = v => `${v} pin${v === 1 ? '' : 's'}`, pts = v => `${v} point${v === 1 ? '' : 's'}`;

function build(pid, n) {
  const { S, E } = C, r = n?.byPid[pid]; if (!r) return null;
  const season = E.seasonOf(S.data, n.date), inSeason = S.nights.filter(x => x.idx <= n.idx && (!season || (x.date >= season.start && (!season.end || x.date <= season.end))));
  const table = ns => E.standings(S.data, ns, 'points').filter(x => x.games), now = table(inSeason), was = table(inSeason.filter(x => x.idx < n.idx));
  const spot = t => { const i = t.findIndex(x => x.id === pid); return i < 0 ? null : { rank: i + 1, ...t[i] }; }, cur = spot(now), prev = spot(was), above = cur.rank > 1 ? now[cur.rank - 2] : null;
  const past = S.nights.filter(x => x.idx < n.idx && x.byPid[pid]), oldG = Math.max(0, ...past.flatMap(x => x.byPid[pid].totals.filter(v => v != null))), oldS = Math.max(0, ...past.filter(x => x.byPid[pid].n === 3).map(x => x.byPid[pid].series));
  const hi = Math.max(...r.totals.filter(v => v != null)), i = n.rows.indexOf(r), up = n.rows[i - 1], dn = n.rows[i + 1];
  const badges = E.BADGES.map(b => ({ b, log: ((S.achievements[pid] || {})[b.key]?.log || []).filter(e => e.date === n.date) })).filter(x => x.log.length).map(x => ({ ...x, times: E.sum(x.log.map(e => e.times || 1)) }));
  const teams = E.teamsFor(S.data, n.date, S.games), team = teams?.find(t => t.pids.includes(pid)), tr = team && E.teamResults(n, teams);
  const bets = (S.games?.bets || []).filter(b => b.date === n.date && b.status === 'accepted' && (b.from === pid || b.to === pid)).map(b => ({ b, roles: settleRoles(b) })).filter(x => x.roles);
  const diff = r.avgIn == null ? null : Math.round(r.series - r.avgIn * r.n);
  return { pid, n, r, cur, prev, above, oldG, oldS, hi, up, dn, badges, teams, team, tr, bets, diff, first: !past.length, awards: C.awardsFor(n.idx).filter(a => a.winner.pid === pid) };
}
function verdict(x) {
  if (x.r.place === 1) return 'Won the whole night.';
  if (x.first) return 'First night on the board.';
  if (x.r.n === 3 && x.r.series > x.oldS) return 'Best series ever.';
  const d = x.diff / x.r.n;
  return d >= 15 ? 'Where has this been hiding?' : d >= 4 ? 'Better than usual.' : d > -4 ? 'Right on average. Steady.' : d > -15 ? 'A little under. It happens.' : 'Rough one. The lanes owe you.';
}
function highlights(x) {
  const { P, pl, E } = C, { r, n } = x, out = [], name = id => pl(id);
  if (!x.first && x.hi > x.oldG) out.push(['New high game', `${x.hi}, up from ${x.oldG}`]);
  if (!x.first && r.n === 3 && x.oldS && r.series > x.oldS) out.push(['New high series', `${r.series}, up from ${x.oldS}`]);
  for (const a of x.awards) out.push([a.name, C.esc(a.winner.why)]);
  if (x.team && x.tr) { const me = x.tr.find(t => t.name === x.team.name), most = Math.max(...x.tr.map(t => t.wins)), tied = x.tr.filter(t => t.wins === most).length > 1; out.push([C.esc(x.team.name), `${me.wins} team win${me.wins === 1 ? '' : 's'}, ${me.series} total pins${me.wins === most ? (tied ? '. Tied for most wins' : '. Most wins of the night') : ''}`]); }
  for (const { b, roles } of x.bets) { const won = roles.winner === x.pid, opp = won ? roles.loser : roles.winner, amt = E.betAmount(b); out.push([won ? 'Won a betcha' : 'Lost a betcha', `vs ${name(opp)}${amt ? ` for ${E.dollars(amt)}` : `: ${C.esc(b.stakes)}`}`]); }
  if (x.up && x.up.series > r.series) out.push([x.up.series - r.series <= 20 ? 'So close' : 'Next one up', `${pins(x.up.series - r.series)} from catching ${name(x.up.pid)} for ${E.ordinal(x.up.place)}`]);
  if (x.dn && x.dn.series < r.series) out.push(['Held off', `${name(x.dn.pid)} by ${pins(r.series - x.dn.series)}`]);
  return out;
}
// "Your game" (Nick, Dec 31 2026): what to work on, from this bowler's own frames (insights.js)
const they = t => t.replace(/You’re/g, 'They’re').replace(/Yours/g, 'Theirs').replace(/\bYour\b/g, 'Their').replace(/\byour\b/g, 'their').replace(/\bYou\b/g, 'They').replace(/\byou\b/g, 'they');
function yourGame(x, own) {
  const { S, E, esc, P } = C, g = insights(S.data, S.nights, x.pid, x.n.idx); if (!g) return '';
  const say = t => esc(own ? t : they(t)), now = g.compare?.now, was = g.compare?.was, one = v => (Math.round(v * 10) / 10).toFixed(1), pc = v => `${Math.round(v * 100)}%`;
  const cell = (name, k, fmt) => { if (now?.[k] == null) return ''; const a = fmt(now[k]), b = was?.[k] == null ? null : fmt(was[k]), d = b == null || a === b ? 0 : now[k] - was[k];
    return `<div><span>${name}</span><b>${a}</b>${b == null ? '' : `<em class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲ ' : d < 0 ? '▼ ' : ''}usually ${b}</em>`}</div>`; };
  const cells = cell('First ball', 'first', one) + cell('Strikes', 'strike', pc) + cell('Spares', 'spare', pc), a = g.away;
  const top = g.strength, spot = top && (top.rank === 1 ? 'Best in the league' : `${E.ordinal(top.rank)} best in the league`);
  return `<section class="panel rx-in"><div class="panel-head"><h2>${own ? 'Your game' : `${esc(P(x.pid).name)}’s game`}</h2></div>
    ${cells ? `<div class="rx-cells">${cells}</div>` : ''}
    ${a && a.gain >= 5 ? `<div class="rx-away"><b>The one that got away</b><p>${say(`Game ${a.game}, frame ${a.frame}: ${a.left} pin${a.left === 1 ? '' : 's'} left and the spare didn’t go. Make it and that ${a.from} is a ${a.to}`)}${a.moved ? say(a.place === 1 ? ', and you win the night.' : `, and you finish ${E.ordinal(a.place)} instead of ${E.ordinal(x.r.place)}.`) : '.'}</p></div>` : ''}
    ${g.levers.length ? `<h3>Work on this</h3><ol class="rx-tips">${g.levers.map(l => `<li><div><b>${say(l.title)}</b><p>${say(l.text)}</p></div><span class="rx-pins"><b>+${Math.round(l.pins)}</b>a ${l.per}</span></li>`).join('')}</ol>` : ''}
    ${top ? `<h3>Keep doing this</h3><p class="rx-keep"><b>${esc(top.title)}.</b> ${spot}: ${say(top.say)}.</p>` : ''}
    <p class="small muted">${g.levers.length ? say(`From your last ${g.games} games with frames, up to this night. The pin numbers are estimates.`) : `Tips start once there are 3 games with frames on file. ${g.games} so far.`}</p></section>`;
}
function shareText(x) {
  const { P, E, S } = C, { r, n } = x, L = [];
  L.push(`🎳 ${P(x.pid).name}, week ${C.weekNo(n)}: ${r.totals.map(v => v ?? '–').join(' / ')} = ${r.series}`, `${E.ordinal(r.place)} of ${n.rows.length}, ${plus(r.points)} pts, now ${E.ordinal(x.cur.rank)} in the league`);
  if (x.badges.length) L.push('Badges: ' + x.badges.map(q => q.b.name + (q.times > 1 ? ` ×${q.times}` : '')).join(', '));
  return L.concat(`cerealbowlers.org/#/recap/${x.pid}?wk=${C.weekNo(n)}`).join('\n');
}
function page(id) {
  const { S, E, esc, P, pl, avatar, empty, fmtDate } = C, me = S.me?.playerId, pid = S.players[id] ? id : S.formerId?.[id] || (id ? null : me);
  if (!pid) return empty(id ? 'No bowler by that name' : 'Sign in to see your recap', id ? '' : '<a href="#/login">Sign in</a>, or open any bowler’s profile for theirs.');
  const mine = S.nights.filter(n => n.byPid[pid]), wk = +new URLSearchParams(location.hash.split('?')[1] || '').get('wk'), n = mine.find(x => C.weekNo(x) === wk) || mine.at(-1);
  if (!n) return empty('No recap yet', `${esc(P(pid).name)} gets one after their first league night.`);
  const x = build(pid, n), { r, cur, prev } = x, at = mine.indexOf(n), link = m => `#/recap/${encodeURIComponent(pid)}?wk=${C.weekNo(m)}`, p = P(pid), best = r.n > 1 ? Math.max(...r.totals.filter(v => v != null)) : null;
  const move = prev ? prev.rank - cur.rank : null, hl = highlights(x), avgNow = cur.avg, avgWas = prev?.avg;
  const game = (g, k) => { if (!g) return `<div class="rx-g off"><span>Game ${k + 1}</span><b>–</b></div>`; const d = r.avgIn == null ? null : g.total - r.avgIn, f = g.frames; return `<div class="rx-g${g.total === best ? ' best' : ''}"><span>Game ${k + 1}</span><b>${g.total}</b>${d == null ? '' : `<em class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d === 0 ? 'on average' : `${plus(d)} vs avg`}</em>`}${f ? `<small>${f.strikes} X · ${f.spares} /</small>` : ''}</div>`; };
  return `
  <section class="me-card rx-head"><div class="me-top">${avatar(p, 64)}<div><h1>${esc(p.name)}</h1><p>Week ${C.weekNo(n)} · ${fmtDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })}</p></div></div>
    <p class="rx-say">${verdict(x)}</p>
    <div class="me-nums"><div><b>${r.series}</b><span>${r.n === 3 ? 'Series' : `${r.n} game${r.n === 1 ? '' : 's'}`}</span></div><div><b>${E.ordinal(r.place)}</b><span>of ${n.rows.length}</span></div><div><b>+${r.points}</b><span>Points</span></div></div></section>
  <section class="rx-games">${r.games.map(game).join('')}</section>
  <section class="panel"><div class="panel-head"><h2>Where that leaves ${pid === me ? 'you' : 'them'}</h2></div>
    <div class="rx-move"><div><span>League rank</span><b>${prev ? `${E.ordinal(prev.rank)} <i>→</i> ` : ''}${E.ordinal(cur.rank)}</b><em class="${move > 0 ? 'up' : move < 0 ? 'down' : ''}">${move == null ? 'New this season' : move > 0 ? `▲ up ${move}` : move < 0 ? `▼ down ${-move}` : 'Held the spot'}</em></div>
    <div><span>Average</span><b>${avgWas != null ? `${avgWas} <i>→</i> ` : ''}${avgNow}</b><em class="${avgWas == null || avgNow === avgWas ? '' : avgNow > avgWas ? 'up' : 'down'}">${avgWas == null || avgNow === avgWas ? `${cur.points} points total` : `${plus(avgNow - avgWas)} · ${cur.points} points total`}</em></div></div>
    ${x.above ? `<p class="small muted">${x.above.points === cur.points ? `Tied on points with ${pl(x.above.id)}.` : `${pts(Math.round((x.above.points - cur.points) * 10) / 10)} behind ${pl(x.above.id)} for ${E.ordinal(cur.rank - 1)}.`}</p>` : '<p class="small muted">Top of the league.</p>'}
    <p class="small muted">Beat the field ${r.w} time${r.w === 1 ? '' : 's'}, lost ${r.l}${r.t ? `, tied ${r.t}` : ''}, game by game.</p></section>
  ${yourGame(x, pid === me)}
  ${hl.length ? `<section class="panel"><div class="panel-head"><h2>Highlights</h2></div><ul class="rx-hl">${hl.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul></section>` : ''}
  <section class="panel"><div class="panel-head"><h2>Badges</h2><span class="small muted">${x.badges.length ? `${E.sum(x.badges.map(q => q.times))} that night` : ''}</span></div>${x.badges.length ? `<div class="rx-bd">${x.badges.map(({ b, times }) => `<button type="button" class="${b.tone === 'shame' ? 'shame' : ''}" data-badge="${esc(pid)}:${esc(b.key)}"><i>${esc(b.icon || '')}</i>${esc(b.name)}${times > 1 ? ` <b>×${times}</b>` : ''}</button>`).join('')}</div>` : '<p class="small muted">None that night.</p>'}</section>
  <div class="controls rx-foot"><button type="button" class="btn primary" data-recap-share="${esc(pid)}:${n.date}">Share this recap</button><a class="btn" href="#/night/${n.date}">Full results</a>${at > 0 ? `<a class="btn" href="${link(mine[at - 1])}">← Week ${C.weekNo(mine[at - 1])}</a>` : ''}${at < mine.length - 1 ? `<a class="btn" href="${link(mine[at + 1])}">Week ${C.weekNo(mine[at + 1])} →</a>` : ''}</div>`;
}
/* Home page: your own recap, from the minute the night is official until the next league day */
export function homeRecap() {
  const { S, E, esc } = C, n = S.nights.at(-1), me = S.me?.playerId, r = me && n?.byPid[me]; if (!r) return '';
  if ((Date.parse(S.todayISO) - Date.parse(n.date)) / 864e5 > 6) return '';
  return `<a class="poll-strip rx-strip" href="#/recap"><b>Your recap</b><span>Week ${C.weekNo(n)}: ${r.series} series, ${E.ordinal(r.place)} place, +${r.points} points</span><i>›</i></a>`;
}
export function recapLink(pid) { const n = C.S.nights.filter(x => x.byPid[pid]).at(-1); return n ? `<a class="btn" href="#/recap/${encodeURIComponent(pid)}">Week ${C.weekNo(n)} recap</a>` : ''; }
export function installRecap(ctx) {
  C = ctx; C.pages.recap = page;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-recap-share]'); if (!b) return;
    const [pid, date] = b.dataset.recapShare.split(':'), text = shareText(build(pid, C.S.nights.find(n => n.date === date))), say = m => { b.textContent = m; setTimeout(() => { b.textContent = 'Share this recap'; }, 2200); };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return; } catch (err) { if (err.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); say('Copied. Paste it anywhere'); } catch { say('Couldn’t copy it'); }
  });
}
