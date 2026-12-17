// More than one league (Nick, Dec 17 2026). Rhode Island is the main site (league.json events). Charlotte is run by its own
// commissioner (league.json leagues.clt.commissioner), who posts each night himself: scoreboard photo + bowler + 3 scores.
// His post is the approval and shows on #/clt right away. Nick oversees every league and decides which Charlotte nights count
// in Both leagues (#/both). The commissioner of Charlotte has no say in Rhode Island.
// #/leagues = the cereal shelf: one box per league.
import { api } from './account.js';
import { shrink } from './sheets.js';
let C, loading = false;
const LG = () => C.S.data.leagues || {};
const isNick = () => C.S.me && C.S.me.playerId === C.S.data.league?.commissioner;
const isBoss = lg => isNick() || (C.S.me && C.S.me.playerId && C.S.me.playerId === LG()[lg]?.commissioner);
const trunc = (pins, n) => n ? Math.floor(pins / n) : 0;

async function fetchNights(force) {
  if (loading || (C.S.lgNights && !force)) return; loading = true;
  try { C.S.lgNights = (await api('/lg')).nights || []; } catch { C.S.lgNights = C.S.lgNights || []; C.S.lgDown = true; }
  loading = false; if (/^#\/(clt|both|leagues)/.test(location.hash)) C.route();
}
const nightsOf = lg => (C.S.lgNights || []).filter(n => n.lg === lg).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
const nameOf = r => r.pid ? (C.P(r.pid)?.name || r.name || r.pid) : r.name;

// Stats per bowler from rows like {pid|name, scores:[g1,g2,g3]} → sorted table
function table(entries) {
  const by = {};
  for (const { key, name, pid, lg, scores, date } of entries) {
    const b = by[key] ||= { key, name, pid, lg, pins: 0, games: 0, high: 0, highSeries: 0, nights: 0, last: '' };
    const g = scores.filter(v => v != null); if (!g.length) continue;
    b.pins += g.reduce((a, v) => a + v, 0); b.games += g.length; b.nights++; b.high = Math.max(b.high, ...g);
    if (g.length === 3) b.highSeries = Math.max(b.highSeries, g[0] + g[1] + g[2]); if (date > b.last) b.last = date;
  }
  return Object.values(by).map(b => ({ ...b, avg: trunc(b.pins, b.games) })).sort((a, b) => b.avg - a.avg || b.games - a.games);
}
const nameCell = b => b.pid ? C.pl(b.pid) : C.esc(b.name);
const statTable = (rows, { lgCol } = {}) => rows.length ? `<div class="tbl-wrap"><table class="lg-tbl"><thead><tr><th>#</th><th>Bowler</th>${lgCol ? '<th>League</th>' : ''}<th>Avg</th><th>High</th><th>Series</th><th>Games</th></tr></thead><tbody>
  ${rows.map((b, i) => `<tr><td>${i + 1}</td><td>${nameCell(b)}</td>${lgCol ? `<td><span class="lg-tag ${b.lg}">${b.lg === 'clt' ? 'CLT' : 'RI'}</span></td>` : ''}<td><b>${b.avg}</b></td><td>${b.high}</td><td>${b.highSeries || '–'}</td><td>${b.games}</td></tr>`).join('')}</tbody></table></div>` : C.empty('No scores yet', 'Scores show up here once the commissioner posts a night.');

// Cereal shelf: each box is a league
const BOX = (href, title, sub, c1, c2, art) => `<a class="cbox" href="${href}" style="--c1:${c1};--c2:${c2}"><span class="cbox-top"></span><span class="cbox-face"><b>${title}</b><span class="cbox-art">${art}</span><em>${sub}</em></span></a>`;
const PIN = '<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M12 2c3 0 4.500 2 4.500 5 0 2.500-1.300 3.700-1.300 5.300 0 2.300 3.300 5.300 3.300 11 0 6-2.700 11-6.500 14.700C8.200 34.300 5.500 29.300 5.500 23.300c0-5.700 3.300-8.700 3.300-11C8.800 10.700 7.500 9.500 7.500 7 7.500 4 9 2 12 2z" fill="#fff" stroke="#111" stroke-width="1.600"/><path d="M8.600 12.300h6.800M7.800 14.800h8.400" stroke="#E8173A" stroke-width="1.500"/></svg>';
function shelf() {
  const L = LG(), clt = L.clt;
  return `<div><h1 class="page-title">Pick a league</h1><p class="page-intro">Each box is a league. Rhode Island is the home league; Both puts every bowler on one board.</p></div>
  <section class="shelf-wood"><div class="cboxes">
    ${BOX('#/', 'Cereal Bowlers', 'Rhode Island · Wednesdays', '#7B2FF7', '#FF2E93', PIN)}
    ${clt ? BOX('#/clt', esc(clt.name || 'Charlotte'), esc(clt.sub || 'Charlotte, NC'), '#00A86B', '#00E5E8', PIN + PIN) : ''}
    ${BOX('#/both', 'Both Leagues', 'Everyone on one board', '#FF7A1A', '#FFE347', PIN + PIN + PIN)}
  </div></section>
  <p class="small muted" style="text-align:center;margin-top:18px">🏠 Home league: <b>${NAMES[homeOf()] || 'Rhode Island'}</b>. Change it on the Charlotte or Both leagues page.</p>`;
}
const esc = s => C.esc(s);
// My home league (Nick, Dec 17 2026): saved on this phone; the site opens to it next time (app.js boot)
const homeOf = () => { try { return localStorage.getItem('cb_home') || ''; } catch { return ''; } };
const NAMES = { '': 'Rhode Island', clt: 'Charlotte', both: 'Both leagues' };
const homeBtn = lg => homeOf() === lg
  ? `<p class="lg-home on">🏠 <b>Your home league.</b> The site opens here. ${lg ? '<button class="linkish" data-lghome="">Switch back to Rhode Island</button>' : ''}</p>`
  : `<p class="lg-home"><button class="btn" data-lghome="${lg}">🏠 Make ${NAMES[lg]} my home league</button></p>`;

function cltPage() {
  fetchNights();
  const { S } = C, L = LG().clt; if (!L) return C.empty('No Charlotte league yet', 'Nick hasn’t set it up.');
  if (!S.lgNights) return C.empty('Loading Charlotte…', '');
  const nights = nightsOf('clt').slice().reverse(), boss = isBoss('clt'), nick = isNick();
  const entries = nights.flatMap(n => n.rows.map(r => ({ key: r.pid || 'n:' + r.name.toLowerCase(), pid: r.pid, name: nameOf(r), lg: 'clt', scores: r.scores, date: n.date })));
  const night = n => { const rows = n.rows.map(r => ({ ...r, s: r.scores.reduce((a, v) => a + (v || 0), 0) })).sort((a, b) => b.s - a.s);
    return `<details class="fold lg-night"${n === nights[0] ? ' open' : ''}><summary><b>${C.fmtDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })}</b> · ${rows.length} bowler${rows.length === 1 ? '' : 's'}${nick || boss ? ` · <span class="lg-mix ${n.mix ? 'on' : ''}">${n.mix ? 'Counts in Both' : 'Not in Both yet'}</span>` : ''}</summary>
      <div class="tbl-wrap"><table class="lg-tbl"><thead><tr><th>Bowler</th><th>G1</th><th>G2</th><th>G3</th><th>Series</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.pid ? C.pl(r.pid) : esc(r.name)}</td>${r.scores.map(v => `<td>${v ?? '–'}</td>`).join('')}<td><b>${r.s}</b></td></tr>`).join('')}</tbody></table></div>
      ${n.photo ? `<p><a href="${n.photo}" target="_blank" rel="noopener"><img class="lg-photo" src="${n.photo}" alt="Scoreboard for ${esc(n.date)}" loading="lazy"></a></p>` : ''}
      ${nick ? `<button class="btn${n.mix ? '' : ' primary'}" data-lgmix="${n.id}:${n.mix ? 0 : 1}">${n.mix ? 'Take out of Both leagues' : 'Approve for Both leagues'}</button> ` : ''}
      ${boss ? `<button class="btn" data-lgedit="${n.id}">Edit</button> <button class="btn" data-lgdel="${n.id}">Delete</button>` : ''}</details>`; };
  const ld = LG().clt.commissioner;
  return `<div><h1 class="page-title">${esc(L.name || 'Charlotte')}</h1><p class="page-intro">${esc(L.sub || 'Charlotte, NC')}${ld ? ` · Commissioner ${C.pl(ld)}` : ''} · <a href="#/leagues">All leagues</a></p></div>
  ${homeBtn('clt')}
  ${boss ? `<section class="panel" id="lgForm">${form()}</section>` : ''}
  <section class="panel"><h2>Standings</h2><p class="small muted">By average. Every posted night counts.</p>${statTable(table(entries))}</section>
  <section class="panel"><h2>Nights</h2>${nights.length ? nights.map(night).join('') : '<p class="muted">No nights posted yet.</p>'}</section>`;
}

// Commissioner's form: date, scoreboard photo, then one line per bowler (pick a Charlotte bowler or type a name) and 3 scores
let draft = null;
const blankRow = () => ({ pid: '', name: '', scores: ['', '', ''] });
function form() {
  const { S } = C, mine = S.data.players.filter(p => p.league === 'clt');
  draft ||= { id: 0, date: new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), rows: [blankRow(), blankRow(), blankRow()] };
  const row = (r, i) => `<div class="lg-row" data-i="${i}"><select data-f="pid" aria-label="Bowler ${i + 1}"><option value="">Type a name →</option>${mine.map(p => `<option value="${esc(p.id)}"${p.id === r.pid ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
    <input class="txt" data-f="name" maxlength="24" placeholder="Name" value="${esc(r.name)}"${r.pid ? ' hidden' : ''}>${[0, 1, 2].map(g => `<input class="txt sc" data-f="s${g}" inputmode="numeric" maxlength="3" placeholder="G${g + 1}" aria-label="Game ${g + 1}" value="${esc(r.scores[g])}">`).join('')}<button type="button" class="btn lg-x" data-lgrm="${i}" aria-label="Remove">✕</button></div>`;
  return `<h2>${draft.id ? 'Edit this night' : 'Post a night'}</h2><p class="small muted">You’re the commissioner here. Snap the scoreboard, put each bowler’s three games in, and post. It goes up on this page right away; Nick adds it to Both leagues once he’s looked.</p>
    <label class="field">Date<input class="txt" type="date" id="lgDate" value="${esc(draft.date)}"></label>
    <label class="field">Scoreboard photo${draft.id ? ' (leave empty to keep the old one)' : ''}<input type="file" accept="image/*" id="lgPhoto"></label>
    <div id="lgRows">${draft.rows.map(row).join('')}</div>
    <p><button type="button" class="btn" data-lgadd>+ Add a bowler</button></p>
    <p><button type="button" class="btn primary" data-lgpost>${draft.id ? 'Save changes' : 'Post scores'}</button> ${draft.id ? '<button type="button" class="btn" data-lgcancel>Cancel</button>' : ''} <span id="lgMsg" role="status" class="small"></span></p>
    ${mine.length ? '' : '<p class="small muted">Charlotte bowlers with an account show up in the list once they pick Charlotte as their league in Edit profile.</p>'}`;
}
function readForm() {
  draft.date = document.getElementById('lgDate')?.value || draft.date;
  document.querySelectorAll('#lgRows .lg-row').forEach(el => { const r = draft.rows[+el.dataset.i]; if (!r) return;
    r.pid = el.querySelector('[data-f=pid]').value; r.name = el.querySelector('[data-f=name]').value; r.scores = [0, 1, 2].map(g => el.querySelector(`[data-f=s${g}]`).value.trim()); });
}
const redrawForm = () => { const f = document.getElementById('lgForm'); if (f) f.innerHTML = form(); };

function bothPage() {
  fetchNights();
  const { S } = C; if (!S.lgNights) return C.empty('Loading…', '');
  const ri = (S.data.events || []).filter(e => e.scores).flatMap(e => Object.entries(e.scores).map(([pid, sc]) => ({ key: pid, pid, name: C.P(pid)?.name || pid, lg: 'ri', scores: sc, date: e.date })));
  const clt = nightsOf('clt').filter(n => n.mix).flatMap(n => n.rows.map(r => ({ key: r.pid || 'n:' + r.name.toLowerCase(), pid: r.pid, name: nameOf(r), lg: 'clt', scores: r.scores, date: n.date })));
  const rows = table([...ri, ...clt]), min = 6, ranked = rows.filter(b => b.games >= min), rest = rows.filter(b => b.games < min);
  return `<div><h1 class="page-title">Both Leagues</h1><p class="page-intro">Rhode Island and Charlotte on one board, by average (all-time, scratch). Charlotte nights count once Nick approves them. <a href="#/leagues">All leagues</a></p></div>
  ${homeBtn('both')}
  <section class="panel"><h2>Overall</h2><p class="small muted">${min}+ games to be ranked.</p>${statTable(ranked, { lgCol: true })}</section>
  ${rest.length ? `<section class="panel"><h2>Not enough games yet</h2>${statTable(rest, { lgCol: true })}</section>` : ''}`;
}

export function installLeagues(ctx) {
  C = ctx; C.pages.leagues = shelf; C.pages.clt = cltPage; C.pages.both = bothPage;
  document.addEventListener('change', e => {
    const s = e.target.closest('#lgRows [data-f=pid]'); if (s) { readForm(); redrawForm(); }
  });
  document.addEventListener('click', async e => {
    const hb = e.target.closest('[data-lghome]');
    if (hb) { try { hb.dataset.lghome ? localStorage.setItem('cb_home', hb.dataset.lghome) : localStorage.removeItem('cb_home'); } catch {} C.route(); return; }
    const t = e.target.closest('[data-lgadd],[data-lgrm],[data-lgpost],[data-lgcancel],[data-lgedit],[data-lgdel],[data-lgmix]'); if (!t) return;
    const msg = m => { const el = document.getElementById('lgMsg'); if (el) el.textContent = m; };
    try {
      if (t.matches('[data-lgadd]')) { readForm(); draft.rows.push(blankRow()); redrawForm(); }
      else if (t.matches('[data-lgrm]')) { readForm(); draft.rows.splice(+t.dataset.lgrm, 1); if (!draft.rows.length) draft.rows.push(blankRow()); redrawForm(); }
      else if (t.matches('[data-lgcancel]')) { draft = null; redrawForm(); }
      else if (t.matches('[data-lgedit]')) { const n = C.S.lgNights.find(x => x.id === +t.dataset.lgedit); draft = { id: n.id, date: n.date, rows: n.rows.map(r => ({ pid: r.pid, name: r.name, scores: r.scores.map(v => v ?? '') })) }; redrawForm(); document.getElementById('lgForm').scrollIntoView({ behavior: 'smooth' }); }
      else if (t.matches('[data-lgdel]')) { if (!confirm('Delete this night for good?')) return; await api(`/lg/night/${t.dataset.lgdel}`, { method: 'DELETE' }); await fetchNights(true); }
      else if (t.matches('[data-lgmix]')) { const [id, on] = t.dataset.lgmix.split(':'); t.disabled = true; await api(`/lg/night/${id}/mix`, { method: 'POST', body: { on: on === '1' } }); await fetchNights(true); }
      else if (t.matches('[data-lgpost]')) {
        readForm(); const rows = draft.rows.filter(r => r.pid || r.name.trim()).map(r => ({ pid: r.pid, name: r.pid ? '' : r.name.trim(), scores: r.scores.map(v => v === '' ? null : +v) }));
        if (!rows.length) return msg('Add at least one bowler.');
        if (rows.some(r => r.scores.some(v => v != null && !(Number.isInteger(v) && v >= 0 && v <= 300)))) return msg('Scores go from 0 to 300.');
        const file = document.getElementById('lgPhoto')?.files?.[0]; if (!file && !draft.id) return msg('Add the scoreboard photo first.');
        t.disabled = true; msg('Posting…');
        const blob = file ? await shrink(file) : undefined, q = new URLSearchParams({ lg: 'clt', date: draft.date, rows: JSON.stringify(rows), ...(draft.id && { id: draft.id }) });
        await api(`/lg/night?${q}`, { method: 'POST', body: blob || new Blob([]), raw: true });
        draft = null; await fetchNights(true); msg('Posted.');
      }
    } catch (err) { t.disabled = false; msg(err.message); alert(err.message); }
  });
}
