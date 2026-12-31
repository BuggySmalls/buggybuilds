import * as E from './engine.js';
import { lineChart, barChart, PALETTE, winProbChart, pieChart } from './charts.js';
import { installAccount, fetchMe } from './account.js';
import { drawResults, W as SHARE_W, H as SHARE_H, FONTS as SHARE_FONTS } from './share-image.js';
import { installGames, fetchGames, homeCallouts, nightCallouts, profileCallouts, calloutRecord, pickTable, homeBets, nightBets, profileBets, betRecord, betTicker } from './games.js';
import { installTalk, renderBell, popNewest, homeTalk } from './talk.js';
import { randomFact } from './facts.js';
import { installAttend, renderAttendBar, homeAttend, nightTeams, homeTeamBoard, homeLaneBoard, homeGoalBoard } from './attend.js';
import { installPoll, homePoll } from './poll.js';
import { installIdeas, renderIdeas } from './ideas.js';
import { installReact } from './react.js';
import { installShowtime } from './showtime.js';
import { installTeamDraw } from './teamdraw.js';
import { installHype, hypeStrip } from './hype.js';
import { installNudge, photoNudge } from './nudge.js';
import { installRecap, homeRecap, recapLink } from './recap.js';
import { installCliques, profileCliques, badgeCliques, allCliques } from './cliques.js';
import { unlocks, UNLOCKS } from './unlocks.js';
import { installTitles, lvCls, emblemHTML, titleHTML, collectionHTML, badgePic } from './titles.js';
import { installLeagues } from './leagues.js';
import { installArcade, arcadeButton } from './arcade.js';
import { installAthletes } from './athletes.js';
import { installSheets, homeSheets, sheetThumbs, liveNow, liveDate, liveCalc, liveDone, waitingOnNick } from './sheets.js';
import { installSnap, snapLink } from './snap.js';

/* ================================================================== *
 * Data loading
 * ================================================================== */
const S = {};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function load() {
  const get = f => fetch(f, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  // api/league.json is league.json with everyone's profile laid over the roster.
  // If the account server is down, the plain file still has every score.
  let raw;
  try { raw = await get('api/league.json'); S.apiDown = false; }
  catch { raw = await get('data/league.json'); S.apiDown = true; }
  let data = { ...raw, league: { ...raw.league } };
  if (raw.sampleMode) {
    const sm = await get('data/sample.json');
    data = {
      ...data,
      league: { ...raw.league, seasons: [...sm.seasons, ...raw.league.seasons] },
      events: sm.events,
      announcements: [...(raw.announcements || []), ...(sm.announcements || [])],
      powerRankings: sm.powerRankings || {}, awards: sm.awards || {}, customRecords: sm.customRecords || [], photos: sm.photos || [],
    };
  }
  S.sample = !!raw.sampleMode;
  S.data = data;
  S.now = new Date();
  S.todayISO = new Intl.DateTimeFormat('en-CA', { timeZone: data.league.timezone || 'America/New_York' }).format(S.now);
  S.nights = E.buildNights(data);
  S.champs = E.championships(data, S.nights, S.todayISO);
  S.players = Object.fromEntries(data.players.map(p => [p.id, p]));
  S.formerId = Object.fromEntries(data.players.flatMap(p => (p.formerIds || []).map(o => [o, p.id])));
  // Charlotte bowlers (league 'clt') live on #/clt, not in Rhode Island's lists (Nick, Dec 17 2026)
  S.active = data.players.filter(p => p.active !== false && p.league !== 'clt');
  S.season = E.currentSeason(data, S.todayISO);
  S.seasonNights = S.season ? S.nights.filter(n => n.date >= S.season.start && (!S.season.end || n.date <= S.season.end)) : S.nights;
  S.achievements = E.achievements(data, S.nights, S.champs);
  S.attendance = E.attendance(data, S.nights);
  S.purse = E.purse(data, S.nights);
  S.next = E.nextNight(data, new Date());
  S.cache = {};
  // Charlotte nights (account server) for Foreign Exchange Student; leagues.js reuses them. A failure just leaves the title locked.
  const lg = S.apiDown ? null : fetch('api/lg', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
  S.games = S.apiDown ? null : await fetchGames();
  const lgN = (await lg)?.nights; if (Array.isArray(lgN)) S.lgNights = lgN;
  S.unlocks = unlocks(data, S.nights, S.achievements, S.games?.bets, S.games?.attendance, S.lgNights);
  S.fact ??= randomFact();
}

/* ================================================================== *
 * Helpers
 * ================================================================== */
const P = id => S.players[id] || S.players[S.formerId?.[id]] || { id, name: id, nickname: '' };
const AV_COLORS = ['#B83A3A', '#3C6FB8', '#2E8A64', '#8A55B8', '#B87A2E', '#2E8A8A', '#B8476F', '#5B6BB8', '#6F8A2E', '#A0522D'];
const colorOf = p => p.color || avColor(p.id);
function avColor(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return AV_COLORS[h % AV_COLORS.length]; }
function initials(name) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(); }
// Avatar headwear (Nick, Dec 1 2026): gold crown 👑 = highest season average (2+ nights, or anyone in week 1),
// silver top hat = most season points. Both → the crown sits on top of the hat.
const leaderId = () => memo('leaderId', () => { const t = seasonTable()[0]; return t && t.points > 0 ? t.id : null; });
// Needs 2+ nights bowled this season; if nobody has 2 yet (week 1), everyone counts (Nick, Dec 1 2026).
const avgLeaderId = () => memo('avgLeaderId', () => { const all = seasonTable().filter(r => r.games), two = all.filter(r => r.nights >= 2), t = (two.length ? two : all).sort((a, b) => b.avgExact - a.avgExact)[0]; return t ? t.id : null; });
const TOP_HAT = '<svg class="tophat" viewBox="0 0 40 36" aria-hidden="true"><defs><linearGradient id="thS" x1="0" x2="1"><stop offset="0" stop-color="#8E97AC"/><stop offset=".45" stop-color="#F4F6FB"/><stop offset="1" stop-color="#7F889D"/></linearGradient></defs><rect x="10" y="2" width="20" height="26" rx="2" fill="url(#thS)" stroke="#111" stroke-width="2"/><rect x="10" y="20" width="20" height="5" fill="#2B2F3D"/><ellipse cx="20" cy="29" rx="18" ry="5" fill="url(#thS)" stroke="#111" stroke-width="2"/></svg>';
function avatar(p, size = 36) {
  const a = avatarPlain(p, size);
  if (!p.id) return a;
  const crown = p.id === avgLeaderId(), hat = p.id === leaderId();
  if (!crown && !hat) return a;
  const title = crown && hat ? 'Highest average + most points' : crown ? 'Highest average' : 'Most points';
  const wear = hat ? `<span class="hat${crown ? ' both' : ''}" aria-hidden="true">${TOP_HAT}${crown ? '<span class="crown">👑</span>' : ''}</span>` : '<span class="crown" aria-hidden="true">👑</span>';
  return `<span class="crowned" style="--av:${size}px" title="${title}">${a}${wear}</span>`;
}
function avatarPlain(p, size = 36) {
  const st = `--av:${size}px;--av-fs:${Math.round(size * .42)}px;--av-bg:${colorOf(p)}`;
  // no photo yet: plain silhouette on purpose, so people want to change it; the paper bag is a pick (Nick, Dec 21 2026)
  return p.photo ? `<span class="avatar" style="${st}"><img src="${esc(p.photo)}" alt=""></span>`
    : `<span class="avatar ph" style="${st}" title="No photo yet">${size >= 44 ? `<i>${esc(initials(p.name))}</i>` : ''}</span>`;
}
// flair: the bowler's emblem and title (titles.js), for the standings
function who(id, { size = 32, link = true, nick = true, flair = false } = {}) {
  const p = P(id);
  // Title sits on its own line under the picture, name and emblem, so the whole title always shows (Nick, Dec 17 2026)
  const inner = `${avatar(p, size)}<span style="min-width:0">${flair ? `<span class="nm-row"><span class="nm">${esc(p.name)}</span>${emblemHTML(p)}</span>` : `<span class="nm">${esc(p.name)}</span>`}${nick && p.nickname ? `<span class="nick">“${esc(p.nickname)}”</span>` : ''}</span>${flair ? titleHTML(p) : ''}`;
  return link ? `<a class="who-cell" href="#/player/${esc(p.id)}">${inner}</a>` : `<span class="who-cell">${inner}</span>`;
}
// Any bowler name, anywhere: tap it to open their profile. A span (not <a>) so it also works inside other links and cards.
function pl(id, text) { const p = P(id); return `<span class="plink" role="link" tabindex="0" data-pid="${esc(p.id)}">${esc(text ?? p.name)}</span>`; }
// Escape free text and turn every bowler name in it into a profile link (recaps, headlines, award notes, posts, ticker)
function linkNames(text, { ci = false } = {}) {
  const out = esc(text ?? ''); if (!out) return out;
  const byName = new Map();
  for (const p of Object.values(S.players || {})) { const k = esc(p.name || '').toLowerCase(); if (k.length >= 2 && !byName.has(k)) byName.set(k, p.id); }
  // Known aliases link too (Nick, Oct 28 2026): "Scoot" in old shit talk opens n8's profile.
  for (const p of Object.values(S.players || {})) for (const a of [p.sheetName, ...(p.aliases || [])]) { const k = esc(a || '').toLowerCase(); if (k.length >= 3 && !byName.has(k)) byName.set(k, p.id); }
  if (!byName.size) return out;
  const alt = [...byName.keys()].sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp(`(?<![\\w&#])(${alt})(?![\\w])`, ci ? 'gi' : 'g');
  return out.replace(re, m => `<span class="plink" role="link" tabindex="0" data-pid="${esc(byName.get(m.toLowerCase()))}">${m}</span>`);
}
const pct = (x, d = 1) => x == null ? '—' : `${(x * 100).toFixed(d)}%`;
const n0 = x => x == null ? '—' : Math.round(x).toLocaleString();
const n1 = x => x == null ? '—' : (Math.round(x * 10) / 10).toFixed(1);
// Month-long badges and titles are dated by title race ("2026-10/11"), not by day: those show the month name.
function fmtDate(iso, o = { month: 'short', day: 'numeric' }) { return E.isPeriodKey(iso) ? E.monthName(iso, o.month === 'short') : iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' }) : ''; }
const dayName = iso => fmtDate(iso, { weekday: 'long', month: 'long', day: 'numeric' });
function fmtTime(hm) { const [h, m] = hm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; }
const weekNo = n => n.idx + 1;
function medal(place) { return place <= 3 ? `<span class="medal m${place}">${place}</span>` : `<span class="rank">${place}</span>`; }
function scoreSpan(v) { return v == null ? '<span class="faint">—</span>' : v === 300 ? `<span class="three">300</span>` : v >= 200 ? `<span class="hi">${v}</span>` : `${v}`; }
function frames(totals, series) {
  const box = v => v == null ? '<span class="na">—</span>' : v === 300 ? '<span class="p">300</span>' : v >= 200 ? `<span class="x">${v}</span>` : `<span>${v}</span>`;
  return `<span class="frames">${totals.map(box).join('')}</span>${series != null ? ` <span class="frames total"><span>${series}</span></span>` : ''}`;
}
function frameSheet(g) {
  if (!g?.str) return '';
  const parsed = E.parseFrames(g.str); if (parsed.error) return '';
  const cells = parsed.frames.map((f, i) => {
    const rolls = f.balls.map(b => b.ch === '-' ? '–' : b.ch).join(' ');
    return `<div><div class="rolls">${f.split ? '<span class="s">S</span>' : ''}${esc(rolls)}</div><div class="run">${parsed.running[i]}</div></div>`;
  }).join('');
  return `<div class="tbl" style="margin-inline:0;padding-inline:0"><div class="sheet-frames">${cells}</div></div>`;
}
const money = x => (x < 0 ? '−' : '') + '$' + Math.abs(x).toFixed(Math.abs(x) % 1 ? 2 : 0);
function calButtons(small) {
  const host = 'cerealbowlers.org';
  return `<div class="controls"${small ? ' style="gap:8px"' : ''}><a class="btn primary" href="webcal://${host}/calendar.ics">Add league nights to my calendar</a><a class="btn" href="calendar.ics" download="league-night.ics">Download .ics file</a></div>`;
}
const matches = () => memo('mtw', () => E.matchesToWatch(S.data, S.nights, S.seasonNights, S.todayISO, S.next?.date));
function matchCards(list, { compact = false } = {}) {
  if (!list.length) return empty('Matches to watch start after week 1', 'Once there are results, the three most interesting pairings for the next night show up here.');
  return `<div class="mtw">${list.map(m => { const h = m.h || E.headToHead(S.nights, m.a, m.b); return `
    <a class="mtw-card${m.motw ? ' motw' : ''}" href="#/rivalries?a=${esc(m.a)}&b=${esc(m.b)}">
      <span class="mtw-tag">${m.motw ? 'Match of the week' : 'Match to watch'}</span>
      <div class="mtw-vs"><div>${avatar(P(m.a), m.motw ? 56 : 44)}<b>${pl(m.a)}</b></div><span>${h.games ? `${h.w}–${h.l}${h.t ? '–' + h.t : ''}` : 'vs'}</span><div>${avatar(P(m.b), m.motw ? 56 : 44)}<b>${pl(m.b)}</b></div></div>
      <p>${esc((compact ? m.reasons.slice(0, 1) : m.reasons.slice(0, 3)).join(' '))}</p>
    </a>`; }).join('')}</div>`;
}
/* ---------------- Win probability, ESPN style (Nick, Nov 4 2026) ---------------- */
// Matches to watch as they stood going into a past night (same picks the home page showed that week)
function matchesFor(date) {
  return memo('mtw:' + date, () => {
    const before = S.nights.filter(n => n.date < date), sBefore = S.seasonNights.filter(n => n.date < date);
    return E.matchesToWatch(S.data, before, sBefore, date, date);
  });
}
function liveFor(date) { return liveDate() === date ? liveCalc(date) : null; }
function wpData(date, a, b) {
  return memo(`wp:${date}:${a}:${b}`, () => {
    const L = liveFor(date);
    return L ? E.winProbability(L.data, date, a, b, { live: true }) : E.winProbability(S.data, date, a, b);
  });
}
const wpPct = v => v > 0 && v < 1 ? v.toFixed(1) + '%' : v > 99 && v < 100 ? v.toFixed(1) + '%' : Math.round(v) + '%';
function wpBlock(date, a, b) {
  const w = wpData(date, a, b);
  if (!w) return empty('No win probability for this one', 'Both bowlers have to bowl that night.');
  const L = w.live ? liveFor(date) : null;
  const ev = (L ? L.data : S.data).events.find(e => e.date === date);
  const tok = (pid, g, f) => { const fr = ev.frames?.[pid]?.[g]; const t = typeof fr === 'string' ? fr.trim().split(/\s+/)[f] : null; return t ? t.replace(/^S/, 'split ').replace(/-/g, '–') : null; };
  const name = id => P(id).name;
  const where = s => `game ${s.g + 1}, frame ${s.f + 1}`;
  const tips = w.steps.map((s, i) => i === 0 ? `Before first ball · ${name(a)} ${wpPct(w.p[0])}, ${name(b)} ${wpPct(100 - w.p[0])}`
    : `G${s.g + 1} F${s.f + 1} · ${name(s.who)}${tok(s.who, s.g, s.f) ? ' ' + tok(s.who, s.g, s.f) : ''} → ${name(a)} ${wpPct(w.p[i])}, ${name(b)} ${wpPct(100 - w.p[i])} · Series score: ${name(a)} ${s.score[a]}, ${name(b)} ${s.score[b]}`);
  const cur = w.p.at(-1);
  // One readout per point for tap/drag scrubbing (phones hide hover tips)
  const pts = w.steps.map((s, i) => {
    const t = i ? tok(s.who, s.g, s.f) : null;
    return { h: i ? `Game ${s.g + 1}, frame ${s.f + 1} · ${name(s.who)}${t ? ' ' + t : ''}` : 'Before first ball',
      a: wpPct(w.p[i]), b: wpPct(100 - w.p[i]), pa: w.p[i], sa: s.score[a], sb: s.score[b] };
  });
  const readout = i => { const q = pts[i]; return `<b class="wp-ro-h">${esc(q.h)}</b><span class="wp-ro-s">Series score: <b>${esc(name(a))} ${q.sa}</b> · <b>${esc(name(b))} ${q.sb}</b></span>`; };
  // Key moments: the comeback (eventual winner's lowest point) and the biggest single-frame swing
  const notes = [];
  if (w.final && w.aSeries !== w.bSeries) {
    const win = w.aSeries > w.bSeries ? a : b, pw = i => win === a ? w.p[i] : 100 - w.p[i];
    let lo = 0; for (let i = 1; i < w.p.length - 1; i++) if (pw(i) < pw(lo)) lo = i;
    if (pw(lo) < 30) notes.push(`<b>Comeback:</b> ${pl(win)} was down to ${wpPct(pw(lo))} ${lo ? `after ${where(w.steps[lo])}` : 'before first ball'} and still won it.`);
  }
  let sw = 1; for (let i = 2; i < w.p.length; i++) if (Math.abs(w.p[i] - w.p[i - 1]) > Math.abs(w.p[sw] - w.p[sw - 1])) sw = i;
  if (w.p.length > 1) { const d = w.p[sw] - w.p[sw - 1], s = w.steps[sw], t = tok(s.who, s.g, s.f); notes.push(`<b>Biggest swing:</b> ${pl(s.who)}${t ? `’s ${esc(t)}` : ''} in ${where(s)}, ${Math.round(Math.abs(d))} points toward ${pl(d > 0 ? a : b)}.`); }
  const row = (id, v, col) => `<div class="wp-row"><span class="wp-sw" style="background:${col}"></span>${avatar(P(id), 30)}<b class="wp-name">${pl(id)}</b><span class="wp-pct${v >= 50 ? ' lead' : ''}">${wpPct(v)}</span></div>`;
  return `<div class="wp" data-na="${esc(name(a))}" data-nb="${esc(name(b))}">
    ${row(a, cur, PALETTE[0])}
    ${winProbChart({ p: w.p, total: 61, games: 3, colorA: PALETTE[0], colorB: PALETTE[1], tips, pts })}
    ${row(b, 100 - cur, PALETTE[1])}
    <div class="wp-ro" aria-live="polite">${readout(pts.length - 1)}</div>
    <div class="wp-end"><div><b>${w.final ? 'End of night' : w.live ? '● Live' : 'Final'}</b><span class="small muted">${w.final ? fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' }) : `Through game ${w.nGames}`}</span></div><div class="wp-score"><span>${w.aSeries}<small>${esc(name(a))}</small></span><span>${w.bSeries}<small>${esc(name(b))}</small></span></div></div>
    ${notes.length ? `<p class="small muted wp-notes">${notes.join('<br>')}</p>` : ''}
    <p class="small faint wp-how">Chance to win the 3-game series (scratch) after every frame. The rest of the night is simulated from each bowler’s own frames. Tap or drag anywhere on the chart to see the win % and series score after any frame.</p>
  </div>`;
}
// Group challenge (Nick, Nov 4 2026): everyone's scratch pins added up against one goal for the night, with a pie of who chipped in what.
// league.json → challenges["<date>"] = { goal, title?, note? }. Every bowler who bowls that night counts (first 3 games, scratch).
function challengeDate() {
  const ch = S.data.challenges || {}, d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const add = (x, n) => { const t = new Date(x + 'T12:00:00'); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
  return Object.keys(ch).sort().reverse().find(k => today >= add(k, -6) && today <= add(k, 5));
}
function challengeBox(date, { where = 'home' } = {}) {
  const cfg = S.data.challenges?.[date]; if (!cfg || !cfg.goal) return '';
  const ev = S.data.events.find(e => e.date === date && e.status === 'completed');
  const L = ev ? null : liveCalc(date);
  const scores = ev ? ev.scores : L ? (L.data.events.find(e => e.date === date)?.scores || {}) : {};
  const rows = Object.entries(scores).map(([pid, g]) => ({ pid, pins: (g || []).slice(0, 3).reduce((a, x) => a + (x || 0), 0), n: (g || []).slice(0, 3).filter(x => x != null).length })).filter(r => r.n).sort((a, b) => b.pins - a.pins);
  const total = rows.reduce((a, r) => a + r.pins, 0), games = rows.reduce((a, r) => a + r.n, 0);
  const pct = Math.min(100, total / cfg.goal * 100), made = total >= cfg.goal, togo = Math.max(0, cfg.goal - total);
  const expGames = (cfg.expect || 0) * 3, pace = !ev && games && expGames > games ? Math.round(total / games * Math.max(expGames, games)) : null;
  const color = i => PALETTE[i % PALETTE.length];
  const slices = rows.map((r, i) => ({ label: P(r.pid).name, value: r.pins, color: color(i) }));
  const status = made ? `🎉 Goal smashed by ${total - cfg.goal} pins!` : ev ? `Missed by ${togo} pins` : total ? `${togo.toLocaleString()} pins to go${pace ? ` · on pace for ${pace.toLocaleString()}` : ''}` : 'Starts at first ball. Every pin counts.';
  const legend = rows.map((r, i) => `<div class="ch-leg"><span class="ch-sw" style="background:${color(i)}"></span>${who(r.pid, { size: 26 })}<span class="ch-pins">${r.pins}</span><span class="ch-pct">${total ? Math.round(r.pins / total * 100) : 0}%</span></div>`).join('');
  return `<section class="panel challenge${made ? ' made' : ''}" id="challenge">
    <div class="panel-head"><h2>${esc(cfg.title || 'Group challenge')}</h2><span class="tb-live">${ev ? 'FINAL' : L ? '● LIVE' : esc(fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' }))}</span></div>
    <p class="ch-intro">${esc(cfg.note || 'Everybody’s pins go in one pot tonight. Hit the goal together.')}</p>
    <div class="ch-nums"><span><b>${total.toLocaleString()}</b>pins</span><span class="ch-of">of</span><span><b>${Number(cfg.goal).toLocaleString()}</b>goal</span></div>
    <div class="ch-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${cfg.goal}" aria-valuenow="${total}"><i style="width:${pct.toFixed(1)}%"></i></div>
    <p class="ch-status">${status}</p>
    ${rows.length ? `<div class="ch-pie">${pieChart({ slices, center: Math.round(pct) + '%', sub: 'of the goal' })}<div class="ch-legend">${legend}</div></div>` : ''}
    <p class="small faint">Scratch pins, first 3 games, everyone who bowls. ${ev ? 'Final, from the official scoresheets.' : 'Updates live as scores come in.'}</p>
  </section>`;
}
// Match of the week, chart showing right on the page; chips swap to the other matches to watch in place
function motwBox(date, { title } = {}) {
  const live = !!liveFor(date);
  const ev = (live ? liveFor(date).data : S.data).events.find(e => e.date === date);
  const list = matchesFor(date).filter(m => ev?.scores?.[m.a] && ev?.scores?.[m.b]);
  if (!list.length) return '';
  const m0 = list[0], n = S.nights.find(x => x.date === date);
  const chip = (m, i) => `<button type="button" class="wp-chip" data-wpsel="${esc(date)}|${esc(m.a)}|${esc(m.b)}" aria-pressed="${i === 0}">${m.motw ? '★ ' : ''}${esc(P(m.a).name)} vs ${esc(P(m.b).name)}</button>`;
  return `<section class="panel wp-box motw-wp"><div class="panel-head"><h2>${title || `${live ? 'Tonight' : n ? `Week ${weekNo(n)}` : fmtDate(date)} · ${m0.motw ? 'Match of the week' : 'Match to watch'}`}</h2><a class="wp-h2h" href="#/rivalries?a=${esc(m0.a)}&b=${esc(m0.b)}&night=${esc(date)}">Head to head</a></div>
    ${list.length > 1 ? `<div class="wp-chips">${list.map(chip).join('')}</div>` : ''}
    <div class="wp-pane">${wpBlock(date, m0.a, m0.b)}</div></section>`;
}
document.addEventListener('click', e => {
  const c = e.target.closest?.('[data-wpsel]'); if (!c) return;
  const box = c.closest('.wp-box'), [date, a, b] = c.dataset.wpsel.split('|');
  box.querySelectorAll('[data-wpsel]').forEach(x => x.setAttribute('aria-pressed', x === c));
  const m = matchesFor(date).find(x => x.a === a && x.b === b);
  const h2 = box.querySelector('.panel-head h2'); if (h2 && m) h2.textContent = h2.textContent.replace(/(Match of the week|Match to watch)$/, m.motw ? 'Match of the week' : 'Match to watch');
  const link = box.querySelector('.wp-h2h'); if (link) link.href = `#/rivalries?a=${a}&b=${b}&night=${date}`;
  box.querySelector('.wp-pane').innerHTML = wpBlock(date, a, b);
});
function recapText(idx) {
  const n = S.nights[idx], L = S.data.league; if (!n) return '';
  const lines = [];
  lines.push(`🎳 ${L.name}: week ${weekNo(n)} (${fmtDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })})`);
  const [a, b, c] = n.rows;
  lines.push(`🏆 ${P(a.pid).name} wins with ${a.series} (${a.totals.map(t => t ?? '–').join('/')})`);
  if (b) lines.push(`🥈 ${P(b.pid).name} ${b.series}${c ? `   🥉 ${P(c.pid).name} ${c.series}` : ''}`);
  if (n.handicap) { const hw = n.rows.find(r => r.pointsPlace === 1); if (hw) lines.push(`⚖️ Handicap winner: ${P(hw.pid).name} ${hw.hdcpSeries}`); }
  const hiG = n.rows.flatMap(r => r.totals.map(t => ({ pid: r.pid, t }))).filter(x => x.t != null).sort((x, y) => y.t - x.t)[0];
  if (hiG) lines.push(`🔥 High game: ${P(hiG.pid).name} ${hiG.t}`);
  const pn = S.purse.nights.find(x => x.date === n.date);
  if (pn && pn.payouts.length) lines.push(`💰 Purse${pn.pot ? ` ($${pn.pot})` : ''}: ${pn.payouts.filter(po => po.winners.length).map(po => `${poLabel(po)} ${po.winners.map(id => P(id).name).join(' & ')} ${money(po.each)}`).join(', ')}`);
  const aw = awardsFor(idx).filter(x => ['improved', 'clutch', 'choke', 'fraud'].includes(x.key));
  if (aw.length) lines.push('', ...aw.map(x => `${x.tone === 'shame' ? '🫠' : '⭐️'} ${x.name}: ${P(x.winner.pid).name} (${x.winner.why})`));
  const broken = recordsBrokenAt(idx).filter(r => r.kind === 'fame').slice(0, 2);
  if (broken.length) lines.push('', ...broken.map(r => `📈 New league record, ${r.title.toLowerCase()}: ${P(r.holder).name} ${r.value}`));
  if (idx === S.nights.length - 1) {
    (S.data.announcements || []).filter(a => a.banner).forEach(a => bits.unshift(a.title.toUpperCase()));
  const mw = matches();
    if (mw.length) lines.push('', `👀 Match of the week: ${P(mw[0].a).name} vs ${P(mw[0].b).name}. ${mw[0].reasons[0]}`);
    if (S.next) lines.push(`📅 Next: ${dayName(S.next.date)}, ${fmtTime(L.startTime)} at ${L.venue}`);
  }
  lines.push('', `Full results: https://cerealbowlers.org/#/night/${n.date}`);
  return lines.join('\n');
}
function resultsGrid(n, limit) {
  const rows = [...n.rows].sort((a, b) => a.pointsPlace - b.pointsPlace || b.series - a.series).slice(0, limit || n.rows.length);
  const g = v => v == null ? '<span class="faint">–</span>' : v >= 200 ? `<span class="hi">${v}</span>` : v;
  return `<div class="rgrid${n.handicap ? ' hc' : ''}" role="table" aria-label="Week ${weekNo(n)} results">
    <div class="rg-row rg-head" role="row"><span>#</span><span>Bowler</span><span>G1</span><span>G2</span><span>G3</span><span>Series</span>${n.handicap ? '<span>Hdcp</span>' : ''}<span>Pts</span></div>
    ${rows.map(r => `<a class="rg-row${r.pointsPlace <= 3 ? ' p' + r.pointsPlace : ''}" role="row" href="#/player/${esc(r.pid)}"><span class="rg-place">${r.pointsPlace}</span><span class="rg-name">${esc(P(r.pid).name)}</span>${r.totals.map(t => `<span>${g(t)}</span>`).join('')}<span class="rg-ser">${r.series}</span>${n.handicap ? `<span>${r.hdcpSeries}</span>` : ''}<span class="rg-pts">${r.points}</span></a>`).join('')}
  </div>${limit && n.rows.length > limit ? `<a class="rg-more" href="#/night/${n.date}">All ${n.rows.length} bowlers →</a>` : ''}`;
}
function recapButton(idx) { return `<button class="btn" data-recap="${idx}">Copy recap for the group chat</button>`; }

function empty(title, body) { return `<div class="empty"><strong>${esc(title)}</strong>${body ? `<span>${body}</span>` : ''}</div>`; }
function streakTag(s) { return s ? `<span class="streak ${s.kind}">${s.kind}${s.len}</span>` : '<span class="faint">—</span>'; }
function q() { const [, query = ''] = location.hash.split('?'); return Object.fromEntries(new URLSearchParams(query)); }
function setQ(obj) { const [path] = location.hash.split('?'); const cur = q(); const next = new URLSearchParams({ ...cur, ...obj }); for (const [k, v] of [...next]) if (v === '' || v == null) next.delete(k); history.replaceState(null, '', `${path}?${next}`); route(); }
const memo = (k, f) => (S.cache[k] ??= f());

/* Week / Season / All-time (Nick, Dec 31 2026: "each month is a season", so This month + Season became one Season button).
 * One control for Standings, profiles, Statistics and Leaderboards: a picker next to Week or Season chooses which one.
 * URL: ?view=week&wk=5 (week number), ?view=season&sn=1 (season number), ?view=all. Old view=month / period= links still work. */
const seasonsBowled = (nights = S.nights) => E.seasonList(S.data).map((z, i) => ({ ...z, no: i + 1, nights: nights.filter(n => n.date >= z.start && (!z.end || n.date <= z.end)) })).filter(z => z.nights.length);
const seasonShort = z => E.monthName(z.nights[0].month, true);
function pickPeriod({ def = 'season', live = null, pid = null, reset = '' } = {}) {
  const { view, period, wk, sn } = q(), v = view || period;
  const all = live ? live.nights : S.nights, had = n => !pid || n.byPid[pid];
  const seasons = seasonsBowled(all).filter(z => z.nights.some(had)), weeks = all.filter(had);
  const kind = v === 'month' ? 'season' : ['week', 'season', 'all'].includes(v) ? v : wk ? 'week' : sn ? 'season' : def;
  const week = kind === 'week' ? weeks.find(n => weekNo(n) === +wk) || weeks.at(-1) || null : null;
  const season = (week ? seasons.find(z => z.nights.includes(week)) : kind === 'season' && seasons.find(z => z.no === +sn)) || seasons.at(-1) || null;
  const nights = kind === 'week' ? (week ? [week] : []) : kind === 'season' ? season?.nights || [] : all;
  const label = kind === 'week' ? (week ? `Week ${weekNo(week)}, ${fmtDate(week.date)}` : 'Week') : kind === 'season' ? (season ? `Season ${season.no}, ${season.name}` : 'Season') : 'All-time';
  const pick = (name, key, opts) => `<label class="field">${name}<select data-qsel="${key}">${opts.map(([val, text, on]) => `<option value="${val}" ${on ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  const controls = `<div class="seg" role="group" aria-label="Period">${[['week', 'Week'], ['season', 'Season'], ['all', 'All-time']].map(([k, t]) => `<button data-q="view=${k}&period=&wk=&sn=${reset}" aria-pressed="${kind === k}">${t}</button>`).join('')}</div>${
    kind === 'week' && week ? pick('Week', 'wk', weeks.map(n => [weekNo(n), `Week ${weekNo(n)} · ${fmtDate(n.date)}`, n === week]))
    : kind === 'season' && season ? pick('Season', 'sn', seasons.map(z => [z.no, `Season ${z.no} · ${z.name}`, z === season])) : ''}`;
  return { kind, week, season, seasons, nights, label, controls };
}
const seasonTable = () => memo('seasonTable', () => E.standings(S.data, S.seasonNights, 'points').filter(r => r.games));
function seasonRank(id) { const i = seasonTable().findIndex(r => r.id === id); return i < 0 ? null : i + 1; }
function rankBefore(idx) { return memo('rb' + idx, () => { const sl = S.seasonNights.slice(0, idx); const t = E.standings(S.data, sl, 'points').filter(r => r.games); return Object.fromEntries(t.map((r, i) => [r.id, i + 1])); }); }
const awardsFor = idx => memo('aw' + idx, () => E.weeklyAwards(S.data, S.nights, idx));
const recordsNow = () => memo('rec', () => E.records(S.data, S.nights, S.champs));
const powerAt = idx => memo('pw' + idx, () => E.powerRankings(S.data, S.nights, idx));

function recordsBrokenAt(idx) {
  return memo('rbk' + idx, () => {
    if (idx < 1) return [];
    const prevN = S.nights.slice(0, idx), curN = S.nights.slice(0, idx + 1);
    const before = E.records(S.data, prevN, E.championships(S.data, prevN, S.todayISO));
    const after = E.records(S.data, curN, E.championships(S.data, curN, S.todayISO));
    const out = [];
    for (const kind of ['fame', 'shame']) for (const r of after[kind]) {
      if (r.custom) continue;
      const b = before[kind].find(x => x.title === r.title);
      if (r.date === S.nights[idx].date && (!b || b.value !== r.value || b.holder !== r.holder)) out.push({ ...r, kind, prev: b });
    }
    return out;
  });
}

/* ================================================================== *
 * Text generation (recaps, headlines, power blurbs) from the results
 * ================================================================== */
function recap(idx) {
  const n = S.nights[idx]; if (!n) return '';
  const [a, b, c] = n.rows;
  const hiG = n.rows.flatMap(r => r.totals.map((t, k) => ({ r, t, k }))).filter(x => x.t != null).sort((x, y) => y.t - x.t)[0];
  const two = n.rows.flatMap(r => r.totals.filter(t => t >= 200)).length;
  const parts = [];
  parts.push(`${P(a.pid).name} took week ${weekNo(n)} with a ${a.series} series${b ? `, ${a.series - b.series} pins clear of ${P(b.pid).name} (${b.series})` : ''}${c ? ` and ${P(c.pid).name} (${c.series})` : ''}.`);
  if (hiG) parts.push(`High game of the night was ${P(hiG.r.pid).name}'s ${hiG.t} in game ${hiG.k + 1}.`);
  parts.push(two ? `${two} game${two > 1 ? 's' : ''} cleared 200.` : 'Nobody broke 200.');
  const fr = n.rows.filter(r => r.games.some(g => g?.frames));
  if (fr.length) {
    const st = fr.map(r => ({ r, s: E.sum(r.games.map(g => g?.frames?.strikes || 0)) })).sort((x, y) => y.s - x.s)[0];
    parts.push(`${P(st.r.pid).name} led the house with ${st.s} strikes.`);
  }
  if (n.handicap) { const hw = n.rows.find(r => r.pointsPlace === 1); if (hw && hw !== a) parts.push(`On handicap, ${P(hw.pid).name} won the points with ${hw.hdcpSeries}.`); }
  const last = [...n.rows].sort((x, y) => x.series - y.series)[0];
  if (last && last !== a && last.n === 3) parts.push(`${P(last.pid).name} brought up the rear at ${last.series}.`);
  return parts.join(' ');
}
function headlines(limit = 5) {
  const out = [];
  for (let i = S.nights.length - 1; i >= 0 && out.length < limit; i--) {
    const n = S.nights[i], w = n.rows[0];
    const broken = recordsBrokenAt(i);
    for (const r of broken.slice(0, 1)) out.push({ date: n.date, title: `${P(r.holder).name} sets the league ${r.title.toLowerCase()} mark`, body: `${r.value}${r.prev ? `, replacing ${P(r.prev.holder).name}'s ${r.prev.value}` : ''}.`, href: `#/night/${n.date}` });
    const aw = awardsFor(i);
    const choke = aw.find(a => a.key === 'choke'), up = aw.find(a => a.key === 'upset');
    out.push({ date: n.date, title: `${P(w.pid).name} wins week ${weekNo(n)} with ${w.series}`, body: recap(i).split('. ').slice(1, 2).join('') || '', href: `#/night/${n.date}` });
    if (up && out.length < limit) out.push({ date: n.date, title: `Upset alert: ${P(up.winner.pid).name} punches above their average`, body: up.winner.why + '.', href: `#/night/${n.date}` });
    if (choke && out.length < limit) out.push({ date: n.date, title: `${P(choke.winner.pid).name} has some explaining to do`, body: choke.winner.why + '.', href: `#/player/${choke.winner.pid}` });
  }
  return out.slice(0, limit);
}
function autoBlurb(row, prev, idx) {
  const n = S.nights[idx], r = n?.byPid[row.id];
  const move = prev ? prev - row.rank : 0;
  const recentS = S.nights.slice(Math.max(0, idx - 2), idx + 1).map(x => x.byPid[row.id]?.series).filter(Boolean);
  const bits = [];
  if (!r) bits.push('Missed this week.');
  else if (r.place === 1) bits.push(`Won the night with ${r.series}.`);
  else bits.push(`${E.ordinal(r.place)} on the night with ${r.series}.`);
  if (move >= 3) bits.push(`Up ${move} spots.`); else if (move <= -3) bits.push(`Down ${-move} spots.`);
  if (row.trend > 8) bits.push(`Trending up: ${Math.round(row.recentAvg)} average over the last ${recentS.length} nights.`);
  else if (row.trend < -8) bits.push(`Cooling off: ${Math.round(row.recentAvg)} average lately against ${Math.floor(row.seasonAvg)} for the season.`);
  return bits.join(' ');
}

/* ================================================================== *
 * Pages
 * ================================================================== */
const pages = {};

/* ---------------- Home ---------------- */
// Birthday banner (Nick, Nov 25 2026): league.json birthdays[] {date, name, pid?} shows on that day only, under the hero.
function birthdayBanners() {
  return (S.data.birthdays || []).filter(b => b.date === S.todayISO).map(b => `<section class="celebrate bday" role="note">
    <span class="bday-cake">${cakeArt(b.name)}</span>
    <div class="celebrate-copy"><h2>Happy Birthday ${esc(b.name)}!</h2><p>${b.pid ? pl(b.pid) : esc(b.name)} gets the cake. Everybody else, go knock some pins down for the birthday bowler tonight.</p></div>
  </section>`).join('');
}
// Bowling-ball cake: purple ball, three finger holes, the name on a frosting stripe, churro candles.
function cakeArt(name) {
  const nm = esc(String(name || '').toUpperCase().slice(0, 8));
  const churro = (x, h) => `<g transform="translate(${x} ${40 - h})">
      <path d="M0 -9c-5 0-6 5-3 8 1 1 3 1 3 1s2 0 3-1c3-3 2-8-3-8z" fill="#FF7A1A" stroke="#111" stroke-width="1.6"/>
      <path d="M0 -5c-2 0-2.5 2-1.2 3.4.6.4 1.2.4 1.2.4s.6 0 1.2-.4C2.5-3 2-5 0-5z" fill="#FFE347"/>
      <line x1="0" y1="0" x2="0" y2="3" stroke="#111" stroke-width="1.4"/>
      <rect x="-3.6" y="3" width="7.2" height="${h}" rx="2.4" fill="#C9822E" stroke="#111" stroke-width="1.8"/>
      ${[0, 1, 2].map(i => `<line x1="${-1.6 + i * 1.6}" y1="5" x2="${-1.6 + i * 1.6}" y2="${h + 1}" stroke="#8A4F14" stroke-width="1"/>`).join('')}
      ${[6, 11, 16, 21].filter(y => y < h).map((y, i) => `<circle cx="${i % 2 ? 1.8 : -1.8}" cy="${y}" r=".9" fill="#FFF3D6"/>`).join('')}
    </g>`;
  return `<svg viewBox="0 -4 120 128" width="104" height="111" role="img" aria-label="Bowling-ball birthday cake with churro candles">
    <defs>
      <radialGradient id="bdBall" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#B98BFF"/><stop offset=".55" stop-color="#7B2FF7"/><stop offset="1" stop-color="#3E0F8F"/></radialGradient>
      <clipPath id="bdClip"><circle cx="60" cy="76" r="40"/></clipPath>
    </defs>
    <ellipse cx="60" cy="116" rx="50" ry="7" fill="#00E5E8" stroke="#111" stroke-width="2.5"/>
    ${churro(44, 26)}${churro(60, 32)}${churro(76, 26)}
    <circle cx="60" cy="76" r="40" fill="url(#bdBall)" stroke="#111" stroke-width="3"/>
    <g clip-path="url(#bdClip)">
      <path d="M14 84h92v18H14z" fill="#FF2E93"/>
      <path d="M14 82h92v4c-6 0-6 7-12 7s-6-5-12-5-6 8-12 8-6-6-12-6-6 7-12 7-6-5-12-5-6 6-12 6V82z" fill="#FFF3F8"/>
      <path d="M14 82h92" stroke="#111" stroke-width="2"/>
      ${[[26, 98, '#FFE347'], [44, 100, '#00E5E8'], [70, 99, '#7CFF4F'], [90, 97, '#FFE347']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="5" height="2" rx="1" fill="${c}"/>`).join('')}
    </g>
    <text x="60" y="${86 + 9}" text-anchor="middle" font-family="Bungee, 'Arial Black', Impact, sans-serif" font-size="${nm.length > 5 ? 10 : 13}" font-style="normal" fill="#3E0F8F">${nm}</text>
    <circle cx="51" cy="52" r="5" fill="#1A0838" stroke="#111" stroke-width="1.5"/>
    <circle cx="66" cy="50" r="5" fill="#1A0838" stroke="#111" stroke-width="1.5"/>
    <circle cx="60" cy="68" r="5.6" fill="#1A0838" stroke="#111" stroke-width="1.5"/>
    <ellipse cx="44" cy="58" rx="6" ry="3.5" fill="#fff" opacity=".28" transform="rotate(-35 44 58)"/>
  </svg>`;
}

// Home page (Nick, Dec 16 2026; replaced the long page with the big hero): your card → tonight strip (countdown + Are you bowling?)
// → anything live → six boxes → "Around the league" sections that open with a tap. What you've opened survives the 45s refresh.
const BOX_ICONS = {
  bars: '<path d="M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"/>', cam: '<path fill-rule="evenodd" d="M8 5l2-2h4l2 2h5v15H3V5zM12 8a4.5 4.5 0 100 9 4.5 4.5 0 000-9z"/>',
  cash: '<path fill-rule="evenodd" d="M2 6h20v12H2zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z"/>', check: '<path d="M9.5 18.5L3 12l2.5-2.5 4 4 9-9L21 7z"/>',
  chat: '<path d="M4 4h16v13H10l-5 4v-4H4z"/>', lock: '<path fill-rule="evenodd" d="M7 10V7a5 5 0 0110 0v3h2v11H5V10zM9.5 10h5V7a2.5 2.5 0 00-5 0z"/>',
};
const homeOpen = () => (S.homeOpen ??= new Set(innerWidth > 900 ? ['stand', 'res'] : ['stand']));
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.fold && d.isConnected) homeOpen()[d.open ? 'add' : 'delete'](d.dataset.fold); }, true);
const fold = (k, title, sub, body) => body && body.trim() ? `<details class="fold" data-fold="${k}"${homeOpen().has(k) ? ' open' : ''}><summary><span><b>${title}</b><em>${sub}</em></span></summary><div class="fold-body">${body}</div></details>` : '';
const homeBox = (href, icon, title, sub, color) => `<a class="hbox" href="${href}" style="--c:${color}"><svg viewBox="0 0 24 24" aria-hidden="true">${BOX_ICONS[icon]}</svg><b>${title}</b><span>${sub}</span></a>`;
function meCard(table) {
  const L = S.data.league, id = S.me?.playerId, p = id && S.players[id];
  if (!p) return `<section class="me-card"><div class="me-top"><div><h1>${esc(L.name)}</h1><p>${esc(L.weekday)} nights at ${esc(L.venue)}, ${esc(L.town)}</p></div></div>${S.apiDown ? '' : '<div class="me-in"><a class="btn primary" href="#/login">Sign in</a><a class="btn" href="#/join">Make my profile</a></div>'}</section>`;
  const i = table.findIndex(r => r.id === id), r = table[i], on = !!r?.games;
  const line = (() => {
    if (!on) return 'No games yet this season';
    const gap = (a, b) => { const d = Math.round((a - b) * 10) / 10; return `${d} point${d === 1 ? '' : 's'}`; }, next = table[1];
    if (i === 0) return !next?.games ? 'Leading the league' : next.points === r.points ? `Tied on points with ${esc(P(next.id).name)}` : `${gap(r.points, next.points)} ahead of ${esc(P(next.id).name)}`;
    const up = table[i - 1]; return up.points === r.points ? `Tied on points with ${esc(P(up.id).name)}` : `${gap(up.points, r.points)} behind ${esc(P(up.id).name)} for ${E.ordinal(i)}`;
  })();
  const cell = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  return `<div class="me-wrap"><a class="edit-pill" href="#/me" aria-label="Edit my profile, title and emblem"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>Edit</a><a class="me-card" href="#/player/${esc(id)}"><div class="me-top">${avatar(p, 58)}<div><div class="nm-row"><h1>${esc(p.name)}</h1>${emblemHTML(p, true)}</div>${titleHTML(p)}<p>${line}</p></div></div>
    <div class="me-nums">${cell(on ? E.ordinal(i + 1) : '–', 'Season rank')}${cell(on ? r.points : 0, 'Points')}${cell(on ? r.avg : '–', 'Average')}</div></a></div>`;
}
function miniCount(next) {
  if (!next) return ''; if (next.live) return 'LIVE NOW';
  const s = Math.max(0, Math.floor((next.start - Date.now()) / 1000)), z = n => String(n).padStart(2, '0'), d = Math.floor(s / 86400);
  if (d) return `${d}d ${Math.floor(s / 3600) % 24}h`;
  return `${z(Math.floor(s / 3600) % 24)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`;
}
pages.home = () => {
  const L = S.data.league;
  const next = E.nextNight(S.data, new Date());
  const lastIdx = S.nights.length - 1, last = S.nights[lastIdx];
  const table = seasonTable();
  const leader = table[0];
  const monthsDone = S.champs.months.filter(m => m.done);
  const lastChamp = monthsDone.at(-1);
  const curMonth = S.champs.months.at(-1);
  const race = curMonth && !curMonth.done ? curMonth : null;
  const aw = last ? awardsFor(lastIdx) : [];
  const botw = aw.find(a => a.key === 'botw');
  const riv = memo('riv', () => E.rivalries(S.data, S.nights, 6));
  const feat = riv[0];
  const broken = last ? recordsBrokenAt(lastIdx) : [];
  const prevRank = last ? rankBefore(S.seasonNights.indexOf(last)) : {};
  const movers = table.map((r, i) => ({ id: r.id, now: i + 1, was: prevRank[r.id] })).filter(m => m.was).map(m => ({ ...m, d: m.was - m.now })).filter(m => m.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 4);

  const banners = (S.data.announcements || []).filter(a => a.banner).sort((a, b) => b.date.localeCompare(a.date));

  const me = S.me?.playerId, g = S.games;
  const strip = next ? `<section class="tonight"><div class="tn-top"><div><h2>${next.date === S.todayISO ? 'Tonight' : esc(fmtDate(next.date, { weekday: 'short', month: 'short', day: 'numeric' }))}, ${fmtTime(L.startTime).replace(/ [AP]M/, '')}</h2><p>${esc(L.venue)} · Drinks ${fmtTime(L.socialTime).replace(/ [AP]M/, '')}${E.isTeamNight(S.data, next.date) ? ' · <b>Team night</b>' : ''}</p></div><b class="tn-clock" id="countdown">${miniCount(next)}</b></div><div id="homeAttend" hidden></div></section>` : `<section class="tonight"><div class="tn-top"><h2>Season complete</h2></div></section>`;
  const poll = S.data.poll, voted = !!g?.poll?.mine, closed = poll?.open === false;
  const pollStrip = poll?.id ? `<a class="poll-strip" href="#/poll"><b>${closed ? 'Poll closed' : voted ? 'You voted' : 'Vote now'}</b><span>${esc(poll.title || 'League poll')}</span><i>${voted || closed ? 'Results' : ''} ›</i></a>` : '';
  const bets = (g?.bets || []).filter(b => b.date === next?.date && b.status !== 'declined'), forMe = bets.filter(b => b.status === 'open' && b.to === me).length;
  const picked = Object.keys(g?.picks?.[next?.date]?.mine || {}).length, myRank = me ? table.findIndex(r => r.id === me && r.games) + 1 : 0;
  const inCliques = me ? allCliques().filter(c => c.mine).length : 0, latest = (g?.posts || [])[0], mw = matches()[0];
  const boxes = `<nav class="hboxes" aria-label="Shortcuts">
    ${homeBox('#/standings', 'bars', 'Standings', myRank ? `You’re ${E.ordinal(myRank)}` : leader?.games ? `${esc(P(leader.id).name)} leads` : 'Season table', 'var(--maple)')}
    ${homeBox('#/standings?snap=1', 'cam', 'Add scores', 'Snap the screen', 'var(--cyan)')}
    ${homeBox('#/talk?betcha', 'cash', 'Betchas', forMe ? `${forMe} waiting on you` : bets.length ? `${bets.length} on the board` : 'Bet someone', 'var(--lime)')}
    ${homeBox('#/pickem', 'check', 'Pick’em', next?.live ? 'Picks are locked' : picked ? 'Your picks are in' : 'No picks yet', '#FF6FB5')}
    ${homeBox('#/talk?chat', 'chat', 'Chit Chat', latest ? `Last up: ${esc(P(latest.from).name)}` : 'Say something', '#fff')}
    ${homeBox('#/cliques', 'lock', 'Cliques', inCliques ? `You’re in ${inCliques}` : 'Are you in?', '#FF9D5C')}</nav>`;
  const motw = (() => { const ld = liveDate(), Lv = ld && liveFor(ld); return (Lv && motwBox(ld)) || (last ? motwBox(last.date) : ''); })();
  return `
  ${photoNudge({ avg: table.find(r => r.id === me && r.games)?.avg, teamNight: !!next && E.isTeamNight(S.data, next.date) && S.active.some(p => p.id === me) })}
  <div class="home-top">${meCard(table)}${strip}</div>
  ${homeRecap()}
  ${hypeStrip(S, esc)}
  ${pollStrip}
  ${homeGoalBoard()}
  ${homeTeamBoard()}
  ${homeLaneBoard()}
  ${homeSheets()}
  ${birthdayBanners()}
  ${(() => { const cd = challengeDate(); return cd ? challengeBox(cd) : ''; })()}
  ${banners.map(a => `<section class="celebrate" role="note">
    <span class="confetti" aria-hidden="true">🎉</span>
    ${(a.pids || []).length ? `<div class="celebrate-faces">${a.pids.map(id => avatar(P(id), 48)).join('')}</div>` : ''}
    <div class="celebrate-copy"><h2>${esc(a.title)}</h2><p>${esc(a.body)}</p></div>
    <span class="confetti" aria-hidden="true">🎉</span>
  </section>`).join('')}

  ${boxes}
  ${homeGoalBoard('below')}
  ${homeTeamBoard('below')}
  <h2 class="home-h">Around the league</h2>
  <div class="folds">
  ${fold('teams', 'Tonight’s rosters', 'Both teams, averages and handicaps', homeAttend())}
  ${fold('stand', 'Standings', leader?.games ? `${esc(P(leader.id).name)} leads with ${leader.points}` : 'Starts after week 1', `
        ${table.length ? `<div class="list">${table.slice(0, 5).map((r, i) => `<div class="list-row"><div class="rk">${medal(i + 1)}${S.seasonNights.length > 1 ? rankMove(rankBefore(S.seasonNights.length - 1)[r.id], i + 1) : ''}</div><div class="grow">${who(r.id, { size: 32, nick: false, flair: true })}</div><span class="muted small">${r.avg} avg</span><span class="val">${r.points}</span></div>`).join('')}</div>` : empty('No standings yet')}
    <div class="controls"><a class="btn" href="#/standings">Full standings</a></div>
`)}
  ${race ? fold('race', `${esc(E.monthName(race.key).split(' ').slice(0, -1).join(' '))} title race`, race.remaining ? `${race.remaining} night${race.remaining > 1 ? 's' : ''} left` : 'Final', `
        ${raceChart(race)}
        <p class="small muted">${race.remaining ? `${race.remaining} night${race.remaining > 1 ? 's' : ''} left this month.` : 'Final standings for the month.'}</p>
<div class="controls"><a class="btn" href="#/championships">Championship page</a></div>
  <section class="kpis">
    <a class="kpi" href="#/standings"><span class="lbl">League leader</span>${leader ? `<span class="v">${leader.points} pts</span><span class="who">${pl(leader.id)}</span>` : '<span class="v">—</span><span class="who muted">After week 1</span>'}</a>
    ${lastChamp ? `<a class="kpi" href="#/championships"><span class="lbl">Reigning monthly champ</span><span class="v">${esc(E.monthName(lastChamp.key, true).split(' ')[0])}</span><span class="who">${pl(lastChamp.champion.id)}</span></a>` : ''}
    ${race?.leader && leader && race.leader.id === leader.id && race.leader.points === leader.points ? '' : `<a class="kpi" href="#/championships"><span class="lbl">${race ? esc(E.monthName(race.key).split(' ').slice(0, -1).join(' ')) + ' race leader' : 'Month race'}</span>${race?.leader ? `<span class="v">${race.leader.points} pts</span><span class="who">${pl(race.leader.id)}</span>` : '<span class="v">—</span><span class="who muted">Starts opening night</span>'}</a>`}
    <a class="kpi" href="#/stats"><span class="lbl">Top average</span>${(() => { const t = [...table].filter(r => r.games >= 3).sort((a, b) => b.avgExact - a.avgExact)[0]; return t ? `<span class="v">${t.avg}</span><span class="who">${pl(t.id)}</span>` : '<span class="v">—</span><span class="who muted">After week 1</span>'; })()}</a>
  </section>
`) : ''}
  ${last ? fold('res', `Week ${weekNo(last)} results`, `${esc(P(last.rows[0].pid).name)} won with ${last.rows[0].series}`, `
        <p class="muted">${esc(recap(lastIdx))}</p>
        <div class="controls">${recapButton(lastIdx)}</div>
        ${resultsGrid(last, 6)}

        <div class="controls"><a class="btn" href="#/night/${last.date}">Full results for ${fmtDate(last.date)}</a></div>`) : ''}
  ${fold('match', 'Matches to watch', mw ? `${esc(P(mw.a).name)} vs ${esc(P(mw.b).name)} is match of the week` : 'Set before each night', `${matchCards(matches())}<div class="controls"><a class="btn" href="#/rivalries">All rivalries</a></div>${motw}`)}
  ${fold('chat', 'Chit Chat', latest ? `${esc(P(latest.from).name)}: ${esc(latest.msg ? (latest.msg.length > 46 ? latest.msg.slice(0, 45).trimEnd() + '…' : latest.msg) : 'sent a picture')}` : 'Talk, badges and betchas', homeTalk())}
  ${fold('bets', 'Betchas and call-outs', bets.length ? `${bets.length} betcha${bets.length === 1 ? '' : 's'} for ${esc(fmtDate(next.date))}` : 'Put something on it', homeBets() + homeCallouts())}
  ${fold('awards', 'Awards', botw ? `Bowler of the week: ${esc(P(botw.winner.pid).name)}` : 'After week 1', `
      ${botw ? `<section class="panel">
        <div class="panel-head"><h2>Bowler of the week</h2></div>
        <div style="display:flex;gap:14px;align-items:center">${avatar(P(botw.winner.pid), 64)}<div><h3 style="font-size:28px">${pl(botw.winner.pid)}</h3><p class="muted">${linkNames(botw.winner.why)}</p></div></div>
        <div class="awards">${aw.filter(a => a.key !== 'botw').slice(0, 4).map(awardHTML).join('')}</div>
        <a class="btn" href="#/night/${last.date}">All of week ${weekNo(last)}'s awards</a>
      </section>` : ''}
      ${movers.length ? `<section class="panel"><div class="panel-head"><h2>Biggest movers</h2></div><div class="list">
        ${movers.map(m => `<div class="list-row"><div class="grow">${who(m.id, { size: 28 })}</div><span class="move ${m.d > 0 ? 'up' : 'down'}">${Math.abs(m.d)}</span><span class="muted small">now ${E.ordinal(m.now)}</span></div>`).join('')}
      </div></section>` : ''}
      ${broken.length ? `<section class="panel"><div class="panel-head"><h2>Records broken</h2><a href="#/records">Record book</a></div><div class="rec-list">
        ${broken.map(r => `<div class="rec stack"><div><div class="t">${esc(r.title)}</div><div class="d">${r.kind === 'shame' ? 'Hall of Shame' : 'Hall of Fame'}</div></div>${who(r.holder, { size: 26 })}<div class="v">${esc(r.value)}</div></div>`).join('')}
      </div></section>` : ''}`)}
  ${fold('news', 'League news', esc((headlines(1)[0] || (S.data.announcements || [])[0] || { title: 'What’s going on' }).title), `
        <div class="news">
          ${(S.data.announcements || []).slice().sort((a, b) => b.date.localeCompare(a.date)).map(a => `<article><h3>${linkNames(a.title)}</h3><p>${linkNames(a.body)}</p><div class="d">${fmtDate(a.date, { month: 'long', day: 'numeric' })}</div></article>`).join('')}
          ${headlines(4).map(h => `<article><h3><a href="${h.href}" style="text-decoration:none">${linkNames(h.title)}</a></h3>${h.body ? `<p>${linkNames(h.body)}</p>` : ''}<div class="d">${fmtDate(h.date, { month: 'long', day: 'numeric' })}</div></article>`).join('')}
        </div>
      ${feat && !matches().some(m => (m.a === feat.a && m.b === feat.b) || (m.a === feat.b && m.b === feat.a)) ? `<section class="panel"><div class="panel-head"><h2>Featured rivalry</h2><a href="#/rivalries?a=${feat.a}&b=${feat.b}">Head to head</a></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="text-align:center;min-width:0">${avatar(P(feat.a), 52)}<div class="small" style="margin-top:4px">${pl(feat.a)}</div></div>
          <div style="text-align:center"><div class="vs-record" style="font-size:44px">${feat.h.w}–${feat.h.l}${feat.h.t ? '–' + feat.h.t : ''}</div><div class="small muted">${feat.h.games} games</div></div>
          <div style="text-align:center;min-width:0">${avatar(P(feat.b), 52)}<div class="small" style="margin-top:4px">${pl(feat.b)}</div></div>
        </div></section>` : ''}
      <section class="panel fact-card"><div class="panel-head"><h2>Did you know?</h2><button type="button" class="linkish small" data-fact>Another one</button></div><p class="fact" id="fact">${esc(S.fact)}</p></section>`)}
  </div>
  <div class="controls home-more"><a class="btn" href="webcal://cerealbowlers.org/calendar.ics">Add league nights to my calendar</a>${arcadeButton()}</div>
  ${(S.data.photos || []).length ? `<section class="panel"><div class="panel-head"><h2>From the lanes</h2></div><div class="gallery">${S.data.photos.slice(-8).reverse().map(ph => `<figure><img src="${esc(ph.src)}" alt="${esc(ph.caption || '')}" loading="lazy"><figcaption>${esc(ph.caption || '')}${ph.date ? ` · ${fmtDate(ph.date)}` : ''}</figcaption></figure>`).join('')}</div></section>` : ''}
  `;
};

function pinsArt() {
  const pin = (x, r = 0) => `<g transform="translate(${x} 0) rotate(${r} 30 150)"><path d="M30 8c10 0 13 9 11 20-2 9-6 13-5 21 1 10 13 21 13 41 0 18-8 30-19 30S11 108 11 90c0-20 12-31 13-41 1-8-3-12-5-21-2-11 1-20 11-20z" fill="#fff" stroke="#111" stroke-width="5"/><path d="M19 44h22M18 52h24" stroke="#FF2E93" stroke-width="5"/></g>`;
  return `<svg viewBox="0 0 330 150" class="pins">${pin(20, -14)}${pin(80, -4)}${pin(140, 10)}${pin(200, 24)}<g><circle cx="282" cy="98" r="42" fill="#7B2FF7" stroke="#111" stroke-width="5"/><circle cx="270" cy="80" r="6" fill="#111"/><circle cx="288" cy="76" r="6" fill="#111"/><circle cx="282" cy="94" r="6" fill="#111"/><path d="M256 68c6-8 14-12 22-12" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".6"/></g><path d="M240 120c-20 4-40 2-60-6M246 136c-30 6-60 4-90-6" stroke="#00E5E8" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`;
}
function tickerHTML() {
  const bits = [];
  const n = S.nights.at(-1);
  if (n) {
    const w = n.rows[0];
    bits.push(`WEEK ${weekNo(n)} WINNER: ${P(w.pid).name.toUpperCase()} ${w.series}`);
    const hg = n.rows.flatMap(r => r.totals.map(t => ({ pid: r.pid, t }))).filter(x => x.t != null).sort((a, b) => b.t - a.t)[0];
    if (hg) bits.push(`HIGH GAME: ${P(hg.pid).name.toUpperCase()} ${hg.t}`);
    const pn = S.purse.nights.find(x => x.date === n.date); if (pn?.pot) bits.push(`PURSE: $${pn.pot} PAID OUT`);
  }
  if (S.games) bits.unshift(...betTicker());
  const mw = matches(); if (mw[0]) bits.push(`MATCH OF THE WEEK: ${P(mw[0].a).name.toUpperCase()} VS ${P(mw[0].b).name.toUpperCase()}`);
  const lead = seasonTable()[0]; if (lead) bits.push(`LEAGUE LEADER: ${P(lead.id).name.toUpperCase()} ${lead.points} PTS`);
  if (S.next) bits.push(`NEXT UP: ${fmtDate(S.next.date, { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()} · ${fmtTime(S.data.league.startTime)}`);
  const named = bits.length;
  bits.push('BOWLING APPAREL MANDATORY', 'NO SOCKS ON THE LANES', 'DID YOU KNOW? ' + S.fact.toUpperCase());
  const run = bits.map((b, i) => `<span>${i < named ? linkNames(b, { ci: true }) : esc(b)}</span>`).join('<i>★</i>');
  return `<div class="ticker-track">${run}<i>★</i>${run}<i>★</i></div>`;
}
function countdownHTML(next) {
  const L = S.data.league;
  if (!next) return `<div class="board-label">Season schedule</div><div class="live" style="color:var(--muted)">Season complete</div>`;
  const ms = next.start - Date.now();
  const when = `<div class="board-when"><span><b>${esc(dayName(next.date))}</b></span><span>Drinks <b>${fmtTime(L.socialTime)}</b></span><span>First ball <b>${fmtTime(L.startTime)}</b></span><span>${esc(L.venue)}</span></div>`;
  if (next.live) return `<div class="board-label">Tonight</div><div class="live">Bowling now</div>${when}`;
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
  const isFirst = !S.nights.some(n => n.date >= (S.data.league.seasons.at(-1)?.start || ''));
  return `<div class="board-label">${isFirst ? '&gt; OPENING NIGHT' : '&gt; NEXT LEAGUE NIGHT'}<span class="blink">_</span></div>
    <div class="count" aria-live="off"><div><b>${d}</b><span>days</span></div><div><b>${String(h).padStart(2, '0')}</b><span>hours</span></div><div><b>${String(m).padStart(2, '0')}</b><span>min</span></div><div><b>${String(s).padStart(2, '0')}</b><span>sec</span></div></div>${when}`;
}

function awardHTML(a) { return `<div class="award ${a.tone}"><span class="t">${esc(a.name)}${a.winner.manual ? ' · picked' : ''}</span><span class="n">${pl(a.winner.pid)}</span><span class="why">${linkNames(a.winner.why)}</span></div>`; }

function raceChart(m, top = 5) {
  const labels = m.nights.map(n => fmtDate(n.date));
  const series = m.race.slice(0, top).map((r, i) => ({ id: r.pid, name: P(r.pid).name, color: PALETTE[i], values: r.pts }));
  return `${lineChart({ labels, series, height: 220, minY: 0 })}<div class="chart-legend">${series.map(s => `<span><i style="background:${s.color}"></i>${pl(s.id)} ${s.values.at(-1)}</span>`).join('')}</div>`;
}

/* ---------------- Standings ---------------- */
// Trimmed by Nick (Nov 4 2026): no Hdcp, Streak or Month pts columns
const COLS = [
  ['points', 'Pts'], ['avg', 'Avg'], ['w', 'W'], ['l', 'L'], ['winPct', 'Win<br>%'], ['games', 'Gms'], ['pins', 'Total<br>score'], ['pinsDown', 'Pins<br>down'],
  ['strikePct', 'Strike<br>%'], ['sparePct', 'Spare<br>%'],
];
const rankMove = (was, now) => { const mv = was ? was - now : 0; return `<small class="rmv ${mv > 0 ? 'up' : mv < 0 ? 'down' : 'faint'}">${was ? (mv ? `${mv > 0 ? '▲' : '▼'} ${Math.abs(mv)}` : '—') : 'new'}</small>`; };
const move = (was, now) => !was ? '<span class="mv new">new</span>' : was === now ? '' : `<span class="mv ${was > now ? 'up' : 'down'}">${was > now ? '▲' : '▼'}${Math.abs(was - now)}</span>`;
// The season table comes before anything else on the page, live nights included (Nick, Dec 16 2026)
pages.standings = () => {
  let { sort = 'points', live: liveQ, cum, fr } = q();
  if (!COLS.some(([k]) => k === sort)) sort = 'points';
  // Live standings (Nick, Oct 28 2026): tonight's typed-in scores count as if the night ended now
  const ld = liveDate(), live = ld && liveQ !== '0' ? liveCalc(ld) : null;
  const per = pickPeriod({ live, reset: '&cum=&fr=' }), view = per.kind, wkNight = per.week;
  const L = live && per.nights.some(n => n.date === ld) ? live : null;
  // Running total (N8's ask, Oct 29 2026): &cum=1 shows that week's season as it stood after that week
  const isCum = !!(cum && wkNight && !L);
  const nights = isCum ? per.season.nights.filter(n => n.idx <= wkNight.idx) : per.nights;
  const label = isCum ? `Season ${per.season.no} running total through week ${weekNo(wkNight)}, ${fmtDate(wkNight.date)}` : per.label;
  // Power-ranking style ▲/▼ (Nick, Oct 29 2026): places moved since the week before (or since before tonight when live)
  const prevNights = view === 'week' && !isCum ? null : nights.slice(0, -1);
  const showMove = !!prevNights?.length && sort === 'points';
  const placeBefore = showMove ? Object.fromEntries(E.standings(S.data, prevNights, 'points').filter(r => r.games).map((r, i) => [r.id, i + 1])) : {};
  const lastMonth = S.nights.at(-1)?.month;
  const monthPts = Object.fromEntries((S.champs.months.find(m => m.key === lastMonth)?.table || []).map(r => [r.id, r.points]));
  let rows = E.standings(L ? L.data : S.data, nights, sort === 'monthPts' || sort === 'streak' ? 'points' : sort).filter(r => r.games); // only bowlers with games in what's shown (Nick, Dec 17 2026)
  if (sort === 'monthPts') rows.sort((a, b) => (monthPts[b.id] || 0) - (monthPts[a.id] || 0));
  if (sort === 'streak') rows.sort((a, b) => ((b.streak?.kind === 'W' ? 1 : -1) * (b.streak?.len || 0)) - ((a.streak?.kind === 'W' ? 1 : -1) * (a.streak?.len || 0)));
  const hasFrames = rows.some(r => r.hasFrames);
  const cols = COLS.filter(([k]) => hasFrames || !['strikePct', 'sparePct', 'pinsDown'].includes(k));
  const cell = (r, k) => ({
    games: r.games, pins: r.pins.toLocaleString(), avg: `<b>${r.avg ?? '—'}</b>`, hdcp: E.currentHandicap(S.data, S.nights, r.id)?.hdcp ?? '—', w: r.w, l: r.l, winPct: pct(r.winPct), points: `<b>${r.points}</b>`,
    strikePct: pct(r.strikePct), sparePct: pct(r.sparePct), pinsDown: r.hasFrames ? r.pinsDown.toLocaleString() : '—', streak: streakTag(r.streak), monthPts: monthPts[r.id] ?? 0,
  })[k];
  // Everyone's frames (Nick, Oct 29 2026): any single week can swap the table for every bowler's full frames, game by game
  const frNight = !isCum && nights.length === 1 && wkNight && nights[0].rows.some(r => r.games.some(g => g?.str)) ? nights[0] : null;
  const showFr = !!(fr && frNight);
  // A finished season says who won it: the title can go to someone other than the points leader (Oct–Nov went to N8 on average)
  const race = view === 'season' && per.season ? S.champs.months.find(m => m.key === per.season.nights[0].month) : null;
  const won = race?.champion && !L ? `<p class="szn-won">🏆 ${pl(race.champion.id)} won this season with ${race.champBy === 'average' ? `a ${race.champion.avg} average` : `${race.champion.points} points`}. <a href="#/championships?m=${race.key}">See the race</a></p>` : '';
  return `
  <div><h1 class="page-title">Standings</h1>${L || isCum ? `<p class="page-intro">${esc(label)}${L ? ` · <b>● ${liveDone(ld, L) ? 'Tonight’s final scores counted' : 'Live, counting tonight'}</b>` : ''}</p>` : ''}</div>
  ${waitingOnNick()}
  <div class="controls">${per.controls}
    ${wkNight && !L ? `<div class="seg" role="group" aria-label="Running total"><button data-q="cum=&fr=" aria-pressed="${!isCum && !showFr}">Just that week</button><button data-q="cum=1&fr=" aria-pressed="${isCum}">Running total</button></div>` : ''}
    ${frNight ? `<div class="seg" role="group" aria-label="Show"><button data-q="fr=" aria-pressed="${!showFr}">Scoreboard</button><button data-q="fr=1&cum=" aria-pressed="${showFr}">Everyone’s frames</button></div>` : ''}</div>
  ${won}
  ${showFr ? allFrames(frNight) : `<section class="panel">
    ${rows.some(r => r.games) ? `<div class="tbl stand-tbl"><table><thead><tr><th class="l">#</th><th class="l sticky">Bowler</th>${cols.map(([k, t]) => `<th><button data-q="sort=${k}" aria-sort="${sort === k ? 'descending' : 'none'}">${t}</button></th>`).join('')}</tr></thead><tbody>
    ${rows.map((r, i) => `<tr class="${i < 3 && r.games ? `top3 p${i + 1}` : ''}"><td class="l">${r.games ? `<div class="rk">${medal(i + 1)}${showMove ? rankMove(placeBefore[r.id], i + 1) : ''}</div>` : '<span class="rank">–</span>'}</td><td class="l sticky">${who(r.id, { size: 30, nick: false, flair: true })}</td>${cols.map(([k]) => `<td>${cell(r, k)}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>` : empty('Nothing bowled in this period yet', 'Check back after the next league night.')}
  </section>`}
  ${ld && (L || (!live && !q().wk && !q().sn)) ? `<div class="live-note">${L ? `${liveDone(ld, L) ? `<b>All scores in</b> These standings include tonight’s final scores and turn official within a minute.` : `<b>● Live</b> These standings include tonight’s unofficial scores, as if the night ended now.`} <a href="#/standings?view=${view}&live=0">Show before tonight</a>` : `Showing standings before tonight. <a href="#/standings?view=${view}">Show live</a>`}</div>` : ''}
  ${liveNow()}
  <p class="small muted">Points come from where you finish each night on scratch series. Wins and losses count every game against every other bowler that night. Tap any column to sort. <a href="#/faq">How scoring works</a></p>
  ${!hasFrames && rows.some(r => r.games) ? '<p class="small muted">Strike and spare percentages appear once frame-by-frame scores are logged.</p>' : ''}
  ${S.data.league.format !== 'individual' ? '<p class="small muted">Team standings switch on when teams are set up.</p>' : ''}
  ${resultsList()}`;
};
/* Every league night, newest first; each opens its full results page (moved here from Schedule — Nick, Oct 26 2026) */
function resultsList() {
  const past = [...S.nights].reverse();
  return `<section class="panel" id="results"><div class="panel-head"><h2>Results</h2><span class="small muted">Tap a night for the full scoresheet</span></div>
    ${past.length ? `<div class="cal">${past.map(n => { const w = n.rows[0]; return `<a class="cal-day done" href="#/night/${n.date}">
      <div class="cal-date"><span>WK ${weekNo(n)}</span><b>${fmtDate(n.date, { day: 'numeric' })}</b></div>
      <div class="info" style="flex:1"><b>${fmtDate(n.date, { month: 'long', day: 'numeric' })}</b>${pl(w.pid)} won with ${w.series} · ${n.rows.length} bowlers</div></a>`; }).join('')}</div>` : empty('No results yet', 'Each league night gets its own results page here.')}
  </section>`;
}

/* ---------------- Players ---------------- */
pages.players = () => {
  const table = seasonTable();
  const rank = Object.fromEntries(table.map((r, i) => [r.id, i + 1]));
  const agg = memo('aggAll', () => E.aggregate(S.data, S.nights));
  const list = [...S.active].sort((a, b) => (rank[a.id] || 999) - (rank[b.id] || 999) || a.name.localeCompare(b.name));
  const badgeCount = id => Object.keys(S.achievements[id] || {}).length;
  const unlocks = id => Object.values(S.achievements[id] || {}).reduce((a, e) => a + e.count, 0);
  const leaders = [...S.data.players].map(p => ({ id: p.id, n: unlocks(p.id), d: badgeCount(p.id) })).filter(x => x.n).sort((a, b) => b.n - a.n || b.d - a.d).slice(0, 8);
  const cta = S.apiDown || S.me ? '' : `<section class="join-cta"><div><b>Bowling with us?</b><span>Make your profile: photo, nickname, favorite cereal. Just a username and a code.</span></div><a class="btn primary" href="#/join">Make my profile</a></section>`;
  if (!list.length) return `<div><h1 class="page-title">Players</h1></div>${cta}${empty('No bowlers yet', S.apiDown ? '' : 'Be the first. <a href="#/join">Make your profile</a>.')}`;
  return `
  <div><h1 class="page-title">Players</h1><p class="page-intro">${list.length} active bowlers, ranked by season points.</p></div>
  ${cta}
  <div class="player-grid">
    ${list.map(p => { const s = agg[p.id] || { w: 0, l: 0, t: 0, nightWins: 0, games: 0 }; return `<div class="pcard-wrap"><a class="pcard" href="#/player/${esc(p.id)}" style="--av-bg:${colorOf(p)}">
      <div class="pcard-top">${avatar(p, 52)}<div style="min-width:0"><div style="font:800 21px/1.05 var(--display)">${esc(p.name)}</div>${p.nickname ? `<div class="small muted">“${esc(p.nickname)}”</div>` : ''}<div class="pcard-wins"><b>${s.w}-${s.l}${s.t ? '-' + s.t : ''}</b> game wins · <b>${s.nightWins}</b> winning night${s.nightWins === 1 ? '' : 's'}</div></div>${rank[p.id] ? `<span class="pcard-rank">${rank[p.id]}</span>` : ''}
        ${miniBadges(p.id)}</div>
      <div class="pcard-stats"><div><b>${s.avg ?? '—'}</b><span>Average</span></div><div><b>${s.hg?.v ?? '—'}</b><span>High game</span></div><div><b>${s.games}</b><span>Games</span></div></div></a>${S.me?.playerId !== p.id && !S.apiDown ? `<a class="betcha-btn" href="#/player/${esc(p.id)}?betcha" aria-label="Betcha ${esc(p.name)}">Betcha</a>` : ''}</div>`; }).join('')}
  </div>
  <section class="panel"><div class="panel-head"><h2>Badge leaders</h2></div>
    ${leaders.length ? `<div class="list">${leaders.map((l, i) => `<div class="list-row">${medal(i + 1)}<div class="grow">${who(l.id, { size: 30 })}</div><span class="small muted">${l.d} different</span><span class="val">${l.n}</span></div>`).join('')}</div><p class="small faint">Ranked by total unlocks. Badges can be earned again and again.</p>` : empty('No badges yet', 'Bowl a 200, string three strikes, or win a month.')}
  </section>`;
};

/* ---------------- Player profile ---------------- */
const slot = nights => nights.map(n => n.idx).join(',');
const aggOf = nights => memo('agg:' + slot(nights), () => E.aggregate(S.data, nights));
/** A bowler's place on points over some nights: {place, of} or null if they didn't bowl. */
function placeIn(nights, id) {
  const t = memo('tbl:' + slot(nights), () => E.standings(S.data, nights, 'points').filter(r => r.games).map(r => r.id)), i = t.indexOf(id);
  return i < 0 ? null : { place: i + 1, of: t.length };
}
const recordText = r => `${r.w}-${r.l}${r.t ? '-' + r.t : ''}`;
function statGrid(id, per) {
  const s = aggOf(per.nights)[id], fr = s.hasFrames, wk = per.week, all = per.kind === 'all', att = S.attendance[id];
  const team = E.teamRecord(per.nights, id, n => E.teamsFor(S.data, n.date, S.games)); // Nick, Dec 30 2026
  const spot = all ? null : wk ? { place: wk.byPid[id].place, of: wk.rows.length } : placeIn(per.nights, id);
  const champ = per.kind === 'season' && per.season && S.champs.months.find(m => m.key === per.season.nights[0].month)?.champion?.id === id;
  const on = x => x && !wk ? fmtDate(x.date) : '';
  const stat = (v, l, sub = '') => `<div><b>${v}</b><span>${l}</span>${sub ? `<em>${sub}</em>` : ''}</div>`;
  return `<div class="statgrid">
    ${stat(s.avg ?? '—', 'Average')}${spot ? stat(E.ordinal(spot.place), wk ? 'Finish' : 'Season rank', champ ? 'Season champion' : `of ${spot.of}`) : ''}${stat(s.points, 'Points')}
    ${stat(s.hg?.v ?? '—', 'High game', on(s.hg))}${stat(s.lg?.v ?? '—', 'Low game', on(s.lg))}
    ${wk ? '' : stat(s.hs?.v ?? '—', 'High series', on(s.hs))}${stat(s.games, 'Games bowled')}
    ${stat(recordText(s), 'Game record vs field', pct(s.winPct))}
    ${team.nights ? stat(recordText(team), 'Team record', `games won-lost${team.t ? '-tied' : ''}${wk ? '' : ` on ${team.nights} team night${team.nights === 1 ? '' : 's'}`}`) : ''}
    ${stat(s.pins.toLocaleString(), wk ? 'Series' : 'Total score')}${fr ? stat(s.pinsDown.toLocaleString(), 'Pins knocked down', `${s.frameGames} game${s.frameGames === 1 ? '' : 's'} with frames`) + stat(s.bonusPins.toLocaleString(), 'Bonus pins', `${pct(s.bonusShare, 0)} of score from strikes and spares`) : ''}
    ${all && S.purse.enabled ? stat(money(S.purse.totals[id].won), 'Purse winnings', `net ${money(S.purse.totals[id].net)}`) : ''}
    ${wk ? '' : stat(s.nightWins, 'Winning nights')}${all ? stat(att.streak, 'Attendance streak', `best ${att.best}`) : ''}
    ${fr ? stat(s.strikes, 'Strikes') + stat(s.spares, 'Spares') + stat(s.gutters, 'Gutter balls') + stat(pct(s.strikePct), 'Strike %') + stat(pct(s.sparePct), 'Spare %') + stat(s.longestStrikeRun, 'Most strikes in a row') : ''}
  </div>`;
}
// Every season side by side, newest first, with the all-time line under it; tap one to load it in the stat grid right below
function seasonTablePanel(id, per, list, career) {
  const row = (name, s, spot, href, on) => `<tr${on ? ' class="on"' : ''}><td class="l"><button type="button" class="szn-pick" data-q="${href}">${name}</button></td><td class="big">${s.avg ?? '—'}</td><td>${spot ? E.ordinal(spot.place) : '—'}</td><td>${s.points}</td><td>${recordText(s)}</td><td>${s.hg?.v ?? '—'}</td><td>${s.hs?.v ?? '—'}</td><td>${s.games}</td></tr>`;
  return `<section class="panel"><div class="panel-head"><h2>Season by season</h2><span class="small muted">Tap a season for the full stats</span></div>
    <div class="tbl"><table class="szn-tbl"><thead><tr><th class="l">Season</th><th>Avg</th><th>Rank</th><th>Pts</th><th>W-L</th><th>High<br>game</th><th>High<br>series</th><th>Gms</th></tr></thead><tbody>
    ${[...list].reverse().map(({ z, s }) => row(`<b>Season ${z.no}</b><small>${seasonShort(z)}</small>`, s, placeIn(z.nights, id), `view=season&sn=${z.no}&wk=&period=`, per.kind === 'season' && per.season === z)).join('')}
    ${row('<b>All-time</b>', career, null, 'view=all&sn=&wk=&period=', per.kind === 'all')}
    </tbody></table></div></section>`;
}
pages.player = id => {
  const p = S.players[id] || S.players[S.formerId?.[id]]; if (!p) return empty('No bowler by that name', '<a href="#/players">See all players</a>');
  const career = memo('aggAll', () => E.aggregate(S.data, S.nights))[id];
  const per = pickPeriod({ pid: id });   // Week / Season / All-time for this bowler (Nick, Dec 31 2026)
  const rank = seasonRank(id);
  const champs = S.champs.counts[id] || [];
  const streak = E.nightStreak(S.nights, id);
  const att = S.attendance[id];
  const myNights = S.nights.filter(n => n.byPid[id]);
  const earned = S.achievements[id] || {};
  const fr = career.hasFrames;
  const nightsSorted = myNights.filter(n => n.byPid[id].n === 3).sort((a, b) => b.byPid[id].series - a.byPid[id].series);

  // charts
  let run = 0, cnt = 0;
  const runAvg = myNights.map(n => { const r = n.byPid[id]; run += r.series; cnt += r.n; return Math.floor(run / cnt); });
  const labels = myNights.map(n => fmtDate(n.date));
  const rankZ = per.season, rankHist = (rankZ?.nights || []).map((n, i) => placeIn(rankZ.nights.slice(0, i + 1), id)?.place ?? null);
  const bySeason = per.seasons.map(z => ({ z, s: aggOf(z.nights)[id] }));

  const others = S.active.filter(o => o.id !== id).map(o => ({ o, h: E.headToHead(S.nights, id, o.id) })).filter(x => x.h.games).sort((a, b) => (b.h.w - b.h.l) - (a.h.w - a.h.l));

  // Known aliases: lane-screen name, account username, and any names Nick adds in league.json (players[].aliases).
  const seen = new Set([String(p.name).toLowerCase()]);
  const aliases = [p.sheetName, p.account, ...(p.aliases || [])].filter(a => a && !seen.has(String(a).toLowerCase()) && seen.add(String(a).toLowerCase()));
  return `
  <section class="profile-head" style="--av-bg:${colorOf(p)}">
    ${S.me?.playerId === id ? '<a class="edit-pill" href="#/me" aria-label="Edit my profile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>Edit</a>' : ''}
    ${avatar(p, 92)}
    <div style="min-width:0">
      <div class="name-row"><h1>${esc(p.name)}</h1>${emblemHTML(p, true)}${p.league === 'clt' ? '<a class="lg-tag clt" href="#/clt" title="Charlotte, NC league">CLT</a>' : ''}</div>
      ${titleHTML(p)}${showcaseHTML(p, earned)}
      ${p.nickname ? `<div style="font:700 20px var(--display);color:var(--maple)">“${esc(p.nickname)}”</div>` : ''}
      ${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}
      ${aliases.length ? `<div class="aliases"><span>Known aliases</span>${aliases.map(a => `<b>${esc(a)}</b>`).join('')}</div>` : ''}
      ${profileCliques(id)}
      <div class="facts">${p.hand ? `<span>Bowls <b>${esc(p.hand.toLowerCase())}</b></span>` : ''}${p.ball ? `<span>Ball <b>${p.ball} lb</b></span>` : ''}${p.cereal ? `<span>Cereal <b>${esc(p.cereal)}</b></span>` : ''}${p.song ? `<span>Walk-up <b>${esc(p.song)}</b></span>` : ''}<span>Joined <b>${fmtDate(p.joined, { month: 'short', year: 'numeric' })}</b></span><span>Monthly titles <b>${champs.length}</b></span><span>Streak ${streakTag(streak)}</span><span>Nights bowled <b>${att.attended}</b></span>${(() => { const r = S.games ? calloutRecord(id) : null; return r && r.w + r.l + r.t ? `<span>Call-outs <b>${r.w}-${r.l}${r.t ? '-' + r.t : ''}</b></span>` : ''; })()}${(() => { const r = S.games ? betRecord(id) : null; return r && r.w + r.l + r.t ? `<span>Betchas <b>${r.w}-${r.l}${r.t ? '-' + r.t : ''}</b></span>` : ''; })()}${(() => { const t = S.games ? pickTable().find(x => x.id === id) : null; return t ? `<span>Pick’em <b>${t.pts} pts</b></span>` : ''; })()}</div>
    </div>
    <div class="big-rank"><b>${rank ?? '–'}</b><span>Season rank</span></div>
    <div class="head-badges"><span class="hb-label">Badges <b>${Object.values(earned).reduce((a, e) => a + e.count, 0)}</b></span>${miniBadges(id, 16, true)}</div>
  </section>

  <div class="controls">${S.me?.playerId !== id && !S.apiDown ? `<a class="btn primary" href="#/player/${esc(id)}?betcha">Betcha</a>` : S.games?.bets?.some(b => b.from === id || b.to === id) ? `<a class="btn" href="#/player/${esc(id)}?betcha">My betchas</a>` : ''}<a class="btn" href="#/rivalries?a=${esc(id)}">Compare with another bowler</a>${recapLink(id)}${!p.claimed && !S.apiDown && !S.me ? `<a class="btn" href="#/join?claim=${esc(id)}">This is me</a>` : ''}</div>

  ${bySeason.length ? seasonTablePanel(id, per, bySeason, career) : ''}
  ${myNights.length ? `<div class="controls" id="stats">${per.controls}${per.week ? `<a class="btn" href="#/night/${per.week.date}">That night’s results</a>` : ''}</div>` : ''}
  ${statGrid(id, per)}
  ${fr ? '' : '<p class="small muted">Strikes, spares and gutter balls show up once frame-by-frame scores are logged for this bowler.</p>'}

  <div class="grid g2">
    <section class="panel"><div class="panel-head"><h2>Average over time</h2></div>${lineChart({ labels, series: [{ name: 'Average', color: 'var(--red)', values: runAvg }], area: true })}</section>
    <section class="panel"><div class="panel-head"><h2>Series by week</h2></div>${barChart({ labels, values: myNights.map(n => n.byPid[id].series), highlight: myNights.indexOf(nightsSorted[0]) })}</section>
    <section class="panel"><div class="panel-head"><h2>Season rank history</h2><span class="small muted">${rankZ ? esc(rankZ.name) : ''}</span></div>${lineChart({ labels: (rankZ?.nights || []).map(n => fmtDate(n.date)), series: [{ name: 'Rank', color: 'var(--maple)', values: rankHist }], invert: true, minY: 1, fmt: v => `#${v}` })}</section>
    <section class="panel"><div class="panel-head"><h2>Average by season</h2></div>${barChart({ labels: bySeason.map(x => seasonShort(x.z)), values: bySeason.map(x => x.s.avg), color: 'var(--maple)' })}</section>
  </div>

  <div class="grid g2">
    <section class="panel"><div class="panel-head"><h2>Best and worst nights</h2></div>
      ${nightsSorted.length ? `<div class="list">${[...nightsSorted.slice(0, 3).map(n => ['Best', n]), ...nightsSorted.slice(-2).reverse().filter(n => !nightsSorted.slice(0, 3).includes(n)).map(n => ['Worst', n])].map(([t, n]) => `<a class="list-row" href="#/night/${n.date}" style="text-decoration:none"><span class="small ${t === 'Best' ? 'up' : 'down'}" style="width:44px">${t}</span><div class="grow small muted">${fmtDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })}</div>${frames(n.byPid[id].totals)}<span class="val">${n.byPid[id].series}</span></a>`).join('')}</div>` : empty('No full nights yet')}
    </section>
    <section class="panel" id="badges"><div class="panel-head"><h2>Badges &amp; titles</h2><span class="small muted">${Object.keys(earned).length} of ${E.BADGES.length} · ${Object.values(earned).reduce((a, e) => a + e.count, 0)} unlocks</span></div>
      ${collectionHTML(id)}
    </section>
  </div>

  <section class="panel"><div class="panel-head"><h2>Recent games</h2></div>
    ${myNights.length ? `<div class="list">${myNights.slice(-6).reverse().map(n => { const r = n.byPid[id]; const hasFr = r.games.some(g => g?.str); return `
      <details class="list-row" style="display:block"><summary style="display:flex;align-items:center;gap:12px;cursor:${hasFr ? 'pointer' : 'default'};list-style:none">
        <span class="small muted" style="width:72px">${fmtDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span><div class="grow">${frames(r.totals, r.series)}</div><span class="small muted">${E.ordinal(r.place)} of ${n.rows.length} · ${r.w}-${r.l}</span>${hasFr ? '<span class="small faint">frames ▾</span>' : ''}</summary>
        ${hasFr ? `<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">${r.games.map((g, k) => g?.str ? `<div class="small muted">Game ${k + 1}</div>${frameSheet(g)}` : '').join('')}</div>` : ''}
      </details>`; }).join('')}</div>` : empty('No games yet')}
  </section>

  <section class="panel"><div class="panel-head"><h2>Head to head</h2><span class="small muted">Game by game, same night</span></div>
    ${others.length ? `<div class="tbl"><table><thead><tr><th class="l">Opponent</th><th>W-L-T</th><th>Games</th><th>Avg margin</th><th></th></tr></thead><tbody>
    ${others.map(({ o, h }) => `<tr><td class="l">${who(o.id, { size: 28 })}</td><td><b class="${h.w > h.l ? 'up' : h.w < h.l ? 'down' : ''}">${h.w}-${h.l}-${h.t}</b></td><td>${h.games}</td><td>${(h.aAvg - h.bAvg > 0 ? '+' : '') + n1(h.aAvg - h.bAvg)}</td><td class="txt"><a href="#/rivalries?a=${esc(id)}&b=${esc(o.id)}">Rivalry</a></td></tr>`).join('')}
    </tbody></table></div>` : empty('No matchups yet')}
  </section>

  ${profileBets(id)}
  ${profileCallouts(id)}`;   // last on the page (Nick, Dec 31 2026); the Betcha button up top jumps here
};

// Up to two badges a bowler picks to show off next to their name (only ones they've earned).
function showcaseHTML(p, earned) {
  const list = (p.showcase || []).map(k => E.BADGES.find(b => b.key === k)).filter(b => b && earned[b.key]?.count).slice(0, 2);
  if (!list.length) return '';
  return `<div class="showcase">${list.map(b => `<button type="button" class="show-badge ${b.tone === 'shame' ? 'poo' : b.silver ? 'silver' : 'gold'}" data-badge="${esc(p.id)}:${esc(b.key)}" aria-label="${esc(b.name)}, ${esc(lv(b, earned[b.key]).name)}, earned ${earned[b.key].count} time${earned[b.key].count === 1 ? '' : 's'}"><span class="sb-hex ${lvCls(b, earned[b.key])}"><i>${esc(b.icon || '')}</i></span><span class="sb-txt"><b>${esc(b.name)}</b><em>${[lv(b, earned[b.key]).name, lv(b, earned[b.key]).n > 1 ? '×' + lv(b, earned[b.key]).n : ''].filter(Boolean).join(' ')}</em></span></button>`).join('')}</div>`;
}
const lv = (b, got) => E.badgeLevel(b.key, got);
function miniBadges(id, max = 7, clickable = false) {
  const earned = S.achievements[id] || {};
  const list = E.BADGES.filter(b => earned[b.key]?.count).sort((a, b) => lv(b, earned[b.key]).level - lv(a, earned[a.key]).level || lv(b, earned[b.key]).n - lv(a, earned[a.key]).n);
  if (!list.length) return '<div class="mini-badges empty-b">No badges yet</div>';
  const cls = b => lvCls(b, earned[b.key]);
  return `<div class="mini-badges">${list.slice(0, max).map(b => (clickable ? `<button type="button" class="mini ${cls(b)}" data-badge="${esc(id)}:${esc(b.key)}" aria-label="${esc(b.name)}, earned ${earned[b.key].count} time${earned[b.key].count === 1 ? '' : 's'}">` : `<span class="mini ${cls(b)}" title="${esc(`${lv(b, earned[b.key]).name} ${b.name}`.trim())} ×${lv(b, earned[b.key]).n}">`) + `<i>${esc(b.icon || '')}</i><b>${lv(b, earned[b.key]).n}</b>` + (clickable ? '</button>' : '</span>')).join('')}${list.length > max ? (clickable ? `<button type="button" class="mini more" data-all-badges aria-label="See all badges">+${list.length - max}</button>` : `<span class="mini more">+${list.length - max}</span>`) : ''}</div>`;
}
/* ---------------- Badge detail popup ---------------- */
function badgeWhen(d) { return !d ? '' : E.isPeriodKey(d) ? E.monthName(d) : fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' }); }
function openBadge(pid, key) {
  const b = E.BADGES.find(x => x.key === key), p = S.players[pid]; if (!b) return;
  const got = (S.achievements[pid] || {})[key];
  const cls = lvCls(b, got), L = lv(b, got);
  const log = [...(got?.log || [])].sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.game || 0) - (x.game || 0));
  const night = d => d && d.length === 10 && S.nights.some(n => n.date === d);
  const rows = log.map(e => {
    const when = e.date ? badgeWhen(e.date) : 'Career';
    const inner = `<span class="bd-when">${esc(when)}</span><span class="bd-what">${e.game ? `<b>Game ${e.game}</b> · ` : ''}${esc(e.detail || '')}</span>${e.times > 1 ? `<span class="bd-x">×${e.times}</span>` : ''}`;
    return night(e.date) ? `<a class="bd-row" href="#/night/${e.date}">${inner}<span class="bd-go">›</span></a>` : `<div class="bd-row">${inner}</div>`;
  }).join('');
  let dlg = document.getElementById('badgeDlg');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'badgeDlg'; dlg.className = 'badge-dlg'; document.body.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close-badge]') || e.target.closest('a')) dlg.close(); }); }
  dlg.innerHTML = `<div class="bd-card">
    <button type="button" class="bd-close" data-close-badge aria-label="Close">×</button>
    <div class="bd-top">${badgePic(b, got) ? `<div class="bd-pic${got ? '' : ' locked'}">${badgePic(b, got)}${L.n > 1 ? `<b>×${L.n}</b>` : ''}</div>` : `<div class="badge ${cls}${got ? '' : ' locked'}"><div class="hex"><span class="hex-icon">${esc(b.icon || '')}</span><span class="hex-n">${L.n}</span></div></div>`}
      <div style="min-width:0"><h2>${esc(`${L.name} ${b.name}`.trim())}</h2><p>${esc(b.desc)}</p></div></div>
    <p class="bd-tier">${E.badgeTier(b)}${b.tier === 'legend' ? ' · Diamond the first time you get it' : ''}</p>
    ${b.tier === 'legend' ? '' : `<div class="lv-row">${E.badgeSteps(key).map((s, i) => `<span class="lv-chip lv${i + 1}${L.level > i ? '' : ' off'}">${E.LEVELS[i]} <b>${s}</b></span>`).join('')}</div>`}
    ${L.next ? `<p class="small muted">${L.next.at - L.n} more ${b.unit || ''} to ${L.next.name}</p>` : '<p class="small muted">Top level</p>'}
    ${(() => { const pool = S.active, have = pool.filter(x => (S.achievements[x.id] || {})[key]).length, pct = pool.length ? Math.round(have / pool.length * 100) : 0;
      // Tap the count to see who else has it (Nick, Nov 11 2026); tapping a bowler opens their copy of the badge
      const who = pool.filter(x => (S.achievements[x.id] || {})[key]).map(x => ({ p: x, n: lv(b, S.achievements[x.id][key]).n || 1 })).sort((a, c) => c.n - a.n || a.p.name.localeCompare(c.p.name));
      const head = `<div class="bd-pct"><b>${pct}%</b> of bowlers have this badge <span class="faint">(${have} of ${pool.length})</span>${have ? '<span class="bd-who-hint">See who ›</span>' : ''}</div><div class="bd-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
      if (!have) return `<div class="bd-rarity">${head}</div>`;
      return `<details class="bd-rarity bd-who" open><summary>${head}</summary><div class="bd-who-list">${who.map(w => `<button type="button" class="bd-who-row${w.p.id === pid ? ' me' : ''}" data-badge="${esc(w.p.id)}:${esc(key)}">${avatar(w.p, 26)}<span class="bd-who-name">${esc(w.p.name)}</span><span class="bd-x">×${w.n}</span></button>`).join('')}</div></details>`; })()}
    ${badgeCliques(key)}
    ${p ? `<div class="bd-sub">${pl(p.id)} · ${got ? `${b.unit ? `${L.n} ${b.unit} in ${got.count} game${got.count === 1 ? '' : 's'}` : `earned ${got.count} time${got.count === 1 ? '' : 's'}`}` : 'not earned yet'}</div>
    ${rows ? `<div class="bd-list">${rows}</div>` : `<p class="small muted">${b.manual ? 'Handed out by Nick.' : 'Nothing yet — keep bowling.'}</p>`}` : ''}
  </div>`;
  if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-badge],[data-all-badges]'); if (!t) return;
  e.preventDefault();
  if (t.dataset.badge) { const [pid, key] = t.dataset.badge.split(':'); openBadge(pid, key); }
  else document.getElementById('badges')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------------- Statistics ---------------- */
const LEADERS = [
  ['avg', 'Average', s => s.avgExact, v => Math.floor(v), 3],
  ['hg', 'High game', s => s.hg?.v, v => v, 1],
  ['hs', 'High series', s => s.hs?.v, v => v, 3],
  ['winPct', 'Win % vs field', s => s.winPct, v => pct(v), 3],
  ['consistency', 'Most consistent', s => s.consistency == null ? null : -s.consistency, v => `±${n1(-v)}`, 6],
  ['g3', 'Final-game delta', s => s.byGame[2].length && s.avgExact ? E.mean(s.byGame[2]) - s.avgExact : null, v => (v > 0 ? '+' : '') + n1(v), 3],
  ['strikePct', 'Strike %', s => s.strikePct, v => pct(v), 1, true],
  ['sparePct', 'Spare conversion', s => s.sparePct, v => pct(v), 1, true],
  ['firstBall', 'First-ball average', s => s.firstBallAvg, v => n1(v), 1, true],
  ['ppf', 'Score per frame', s => s.pinsPerFrame, v => n1(v), 3],
  ['pinsDown', 'Pins knocked down', s => s.hasFrames ? s.pinsDown : null, v => v.toLocaleString(), 1, true],
  ['pinsDownPG', 'Pins knocked down per game', s => s.pinsDownPerGame, v => n1(v), 3, true],
  ['bonus', 'Bonus pins per game', s => s.frameGames ? s.bonusPins / s.frameGames : null, v => n1(v), 3, true],
  ['strikes', 'Strikes', s => s.strikes || null, v => v, 1, true],
  ['spares', 'Spares', s => s.spares || null, v => v, 1, true],
  ['turkeys', 'Turkeys', s => s.turkeys || null, v => v, 1, true],
  ['g150', '150+ games', s => s.g150 || null, v => v, 1],
  ['run', 'Most strikes in a row', s => s.longestStrikeRun || null, v => v, 1, true],
  ['open', 'Fewest open frames per game', s => s.frameGames ? -s.open / s.frameGames : null, v => n1(-v), 1, true],
  ['gutters', 'Gutter balls', s => s.gutters || null, v => v, 1, true],
  ['splits', 'Splits left', s => s.splits || null, v => v, 1, true],
];
pages.stats = () => {
  const { cat = 'avg', metric = 'night' } = q();
  const per = pickPeriod(), nights = per.nights;
  const agg = E.aggregate(S.data, nights);
  const anyFrames = Object.values(agg).some(s => s.hasFrames);
  const cats = LEADERS.filter(c => !c[5] || anyFrames);
  const c = cats.find(x => x[0] === cat) || cats[0];
  const rows = Object.values(agg).filter(s => s.games >= c[4] && c[2](s) != null).sort((a, b) => c[2](b) - c[2](a)).slice(0, 12);
  const maxV = rows.length ? Math.max(...rows.map(r => Math.abs(c[2](r)))) : 1;
  // chart players
  const table = seasonTable();
  const sel = (q().players || table.slice(0, 3).map(r => r.id).join(',')).split(',').filter(id => S.players[id]);
  const chartNights = per.kind === 'week' ? per.season?.nights || [] : nights;   // one week is a single dot, so chart its season
  const labels = chartNights.map(n => fmtDate(n.date));
  const metricFns = {
    night: (n, id) => n.byPid[id] ? Math.round(n.byPid[id].series / n.byPid[id].n) : null,
    running: (() => { const acc = {}; return (n, id) => { const r = n.byPid[id]; const a = acc[id] ||= { p: 0, g: 0 }; if (r) { a.p += r.series; a.g += r.n; } return a.g ? Math.floor(a.p / a.g) : null; }; })(),
    strike: (n, id) => { const r = n.byPid[id]; if (!r) return null; const s = E.sum(r.games.map(g => g?.frames?.strikes || 0)), o = E.sum(r.games.map(g => g?.frames?.strikeOpp || 0)); return o ? Math.round(s / o * 1000) / 10 : null; },
  };
  const mf = metricFns[metric] || metricFns.night;
  const series = sel.map((id, i) => ({ name: P(id).name, color: PALETTE[i % PALETTE.length], values: chartNights.map(n => mf(n, id)) }));
  // This season against the one before it (the picked season, or the latest)
  const thisZ = per.season, lastZ = thisZ && seasonsBowled().find(z => z.no === thisZ.no - 1);
  const aggLast = thisZ ? E.aggregate(S.data, thisZ.nights) : {}, aggPrev = lastZ ? E.aggregate(S.data, lastZ.nights) : {};
  const improve = lastZ ? Object.values(aggLast).filter(s => s.games && aggPrev[s.id]?.games).map(s => ({ id: s.id, d: (s.avgExact - aggPrev[s.id].avgExact) / aggPrev[s.id].avgExact })).sort((a, b) => b.d - a.d) : [];

  return `
  <div><h1 class="page-title">Statistics</h1><p class="page-intro">Every number is worked out from the scores as they were bowled. Stats that need frame-by-frame scoring only count games where frames were logged.</p></div>
  <div class="controls">${per.controls}</div>

  <section class="panel">
    <div class="panel-head"><h2>Leaderboard</h2>
      <label class="field">Category<select data-qsel="cat">${cats.map(x => `<option value="${x[0]}" ${x[0] === c[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label></div>
    ${rows.length ? `<div class="list">${rows.map((s, i) => `<div class="list-row">${medal(i + 1)}<div class="grow" style="display:flex;flex-direction:column;gap:5px">${who(s.id, { size: 28 })}<div style="height:5px;border-radius:3px;background:var(--panel-2)"><div style="height:100%;width:${Math.max(4, Math.abs(c[2](s)) / maxV * 100)}%;border-radius:3px;background:${i === 0 ? 'var(--maple)' : 'var(--red)'}"></div></div></div><span class="val">${c[3](c[2](s))}</span></div>`).join('')}</div>` : empty('Not enough games yet', c[4] > 1 ? `Needs at least ${c[4]} games.` : '')}
    <p class="small faint">${{ pinsDown: 'Pins knocked down counts every pin that actually fell, with no strike or spare bonuses. A 300 game is 120 pins.', pinsDownPG: 'Pins actually knocked down per game. Compare it with the bowler\u2019s average to see how much strikes and spares add.', bonus: 'How many points per game came from strike and spare bonuses rather than pins knocked down.', consistency: 'Consistency is the spread of a bowler’s game scores. Smaller is steadier.', g3: 'Final-game delta compares game 3 with the bowler’s overall average. It’s the closest thing to performance under pressure the scores can show.' }[c[0]] || ''}</p>
  </section>

  <section class="panel">
    <div class="panel-head"><h2>Compare over time</h2>
      <div class="seg" role="group" aria-label="Metric">${[['night', 'Nightly average'], ['running', 'Season average'], ...(anyFrames ? [['strike', 'Strike %']] : [])].map(([k, t]) => `<button data-q="metric=${k}" aria-pressed="${metric === k}">${t}</button>`).join('')}</div></div>
    <div class="chip-list">${table.concat(S.active.filter(p => !table.some(r => r.id === p.id)).map(p => ({ id: p.id }))).map(r => { const i = sel.indexOf(r.id); return `<button class="chip" data-toggle-player="${esc(r.id)}" aria-pressed="${i >= 0}" style="--c:${i >= 0 ? PALETTE[i % PALETTE.length] : 'var(--line)'}"><i></i>${esc(P(r.id).name)}</button>`; }).join('')}</div>
    ${lineChart({ labels, series, fmt: metric === 'strike' ? v => v + '%' : v => v })}
  </section>

  <div class="grid g2">
    ${roundsPanel(agg, nights)}
    <section class="panel"><div class="panel-head"><h2>Season improvement</h2><span class="small muted">${lastZ ? `${seasonShort(thisZ)} vs ${seasonShort(lastZ)}` : ''}</span></div>
      ${improve.length ? `<div class="list">${improve.map(m => `<div class="list-row"><div class="grow">${who(m.id, { size: 26 })}</div><span class="val ${m.d >= 0 ? 'up' : 'down'}">${m.d >= 0 ? '+' : ''}${(m.d * 100).toFixed(1)}%</span></div>`).join('')}</div>` : empty(thisZ ? 'No season before this one' : 'No games yet', 'Shows each bowler’s average this season against the season before.')}
    </section>
  </div>`;
};

function roundsPanel(agg, nights) {
  const { rounds = 'game' } = q();
  const players = Object.values(agg).filter(s => s.games).sort((a, b) => b.avgExact - a.avgExact);
  const seg = `<div class="seg" role="group" aria-label="Round">${[['game', 'By game of the night'], ['week', 'By week']].map(([k, t]) => `<button data-q="rounds=${k}" aria-pressed="${rounds === k}">${t}</button>`).join('')}</div>`;
  let body;
  if (!players.length) body = empty('No games yet', 'Each bowler’s average for every round shows up here.');
  else if (rounds === 'week') {
    body = `<div class="tbl"><table><thead><tr><th class="l sticky">Bowler</th>${nights.map(n => `<th><a href="#/night/${n.date}" style="text-decoration:none">Wk ${weekNo(n)}</a><br><span class="faint">${fmtDate(n.date)}</span></th>`).join('')}<th>Overall</th></tr></thead><tbody>
      ${players.map(s => `<tr><td class="l sticky">${who(s.id, { size: 26, nick: false })}</td>${nights.map(n => { const r = n.byPid[s.id]; if (!r) return '<td class="faint">—</td>'; const v = Math.floor(r.series / r.n); return `<td class="${v >= 200 ? 'hi' : ''}" data-tip="${esc(`${P(s.id).name}, ${fmtDate(n.date)}: ${r.totals.map(t => t ?? '–').join(', ')}`)}">${v}</td>`; }).join('')}<td class="big">${s.avg}</td></tr>`).join('')}
    </tbody></table></div><p class="small faint">Average per game for each league night: that night's series divided by games bowled. Hover or tap a number to see the games.</p>`;
  } else {
    body = `<div class="tbl"><table><thead><tr><th class="l sticky">Bowler</th><th>Game 1</th><th>Game 2</th><th>Game 3</th><th>Overall</th><th>Best round</th><th>Gap</th></tr></thead><tbody>
      ${players.map(s => { const g = s.gameAvg; const vals = g.filter(v => v != null); const best = g.indexOf(Math.max(...vals)); const gap = vals.length > 1 ? Math.max(...vals) - Math.min(...vals) : null;
        return `<tr><td class="l sticky">${who(s.id, { size: 26, nick: false })}</td>${g.map((v, k) => `<td class="${k === best ? 'hi' : ''}">${v ?? '—'}</td>`).join('')}<td class="big">${s.avg}</td><td class="txt">Game ${best + 1}</td><td>${gap ?? '—'}</td></tr>`; }).join('')}
    </tbody></table></div><p class="small faint">Each bowler's average in game 1, game 2 and game 3 of the night. Gap is the spread between their best and worst round.</p>`;
  }
  return `<section class="panel" style="grid-column:1/-1"><div class="panel-head"><h2>Average per round</h2>${seg}</div>${body}</section>`;
}

/* ---------------- Leaderboards & history ---------------- */
// Running counts (Nick, Dec 21 2026): board → [aggregate key, name, needs frames, note]
const COUNT_BOARDS = {
  strikes: ['strikes', 'strikes', true, 'Every strike counts, including the extra balls in the 10th frame.'],
  spares: ['spares', 'spares', true, 'Every spare picked up, including in the 10th frame.'],
  turkeys: ['turkeys', 'Turkeys', true, 'Three strikes in a row in one game. A longer streak still counts as one Turkey, same as the badge.'],
  fifties: ['g150', '150 games', false, 'Every game of 150 or better, 200s included.'],
};
function countBoard(board, nights) {
  const [key, many, frames, note] = COUNT_BOARDS[board], all = Object.values(E.aggregate(S.data, nights));
  const of = s => frames ? s.frameGames : s.games;
  const rows = all.filter(s => s[key]).sort((a, b) => b[key] - a[key] || of(a) - of(b));
  if (!rows.length) return empty(`No ${many} in this period`);
  const missing = frames ? E.sum(all.map(s => s.games - s.frameGames)) : 0;
  const rank = s => rows.findIndex(x => x[key] === s[key]) + 1;   // ties share a place
  return `<div class="lb-list">${rows.map(s => { const r = rank(s), n = of(s); return `<div class="lb-row${r <= 3 ? ` top3 p${r}` : ''}"><span class="lb-rank">${medal(r)}</span><span class="lb-score">${s[key]}</span><div class="lb-who">${who(s.id, { size: 30, nick: false })}<span class="lb-meta">in ${n} game${n === 1 ? '' : 's'}${frames && key !== 'turkeys' ? ` · ${n1(s[key] / n)} a game` : ''}</span></div></div>`; }).join('')}</div>
    <p class="small faint">${note}${missing ? ` ${missing} game${missing === 1 ? ' has' : 's have'} only a final score on file, so ${missing === 1 ? 'it isn’t' : 'they aren’t'} counted here.` : ''}</p>`;
}
pages.leaderboards = () => {
  const { board = 'games' } = q();
  const per = pickPeriod({ def: 'all' }), nights = per.nights;
  const games = nights.flatMap(n => n.rows.flatMap(r => r.totals.map((t, k) => t == null ? null : { pid: r.pid, v: t, date: n.date, k, n }))).filter(Boolean)
    .sort((a, b) => b.v - a.v || a.date.localeCompare(b.date));
  const series = nights.flatMap(n => n.rows.filter(r => r.n === 3).map(r => ({ pid: r.pid, v: r.series, date: n.date, totals: r.totals, n })))
    .sort((a, b) => b.v - a.v || a.date.localeCompare(b.date));
  // record progression across all nights, in order
  const prog = (kind) => { const out = []; let best = null;
    for (const n of S.nights) {
      const cands = kind === 'game' ? n.rows.flatMap(r => r.totals.map((t, k) => t == null ? null : { pid: r.pid, v: t, k })).filter(Boolean) : n.rows.filter(r => r.n === 3).map(r => ({ pid: r.pid, v: r.series, totals: r.totals }));
      const top = cands.sort((a, b) => b.v - a.v)[0];
      if (top && (!best || top.v > best.v)) { out.push({ ...top, date: n.date, n, prev: best }); best = { ...top, date: n.date }; }
    }
    return out.reverse(); };
  const boards = [['games', 'Top games'], ['series', 'Top series'], ['history', 'Record history'], ['strikes', 'Strikes'], ['spares', 'Spares'], ['turkeys', 'Turkeys'], ['fifties', '150 games'], ['hundreds', '200 games']];
  // Phone-friendly rows (Nick, Oct 28 2026): rank, score, bowler, and the date + detail on a second line.
  const row = (x, i, extra) => `<div class="lb-row${i < 3 ? ` top3 p${i + 1}` : ''}"><span class="lb-rank">${medal(i + 1)}</span><span class="lb-score">${scoreSpan(x.v)}</span><div class="lb-who">${who(x.pid, { size: 30, nick: false })}<a class="lb-meta" href="#/night/${x.date}">${fmtDate(x.date, { month: 'short', day: 'numeric' })} · ${extra}</a></div></div>`;
  let body = '';
  if (!S.nights.length) body = empty('The leaderboards open on opening night', 'Every game and series ever bowled gets ranked here, with who bowled it and when.');
  else if (board === 'games') body = games.length ? `<div class="lb-list">${games.slice(0, 25).map((x, i) => row(x, i, `Game ${x.k + 1} · week ${weekNo(x.n)}`)).join('')}</div>` : empty('No games in this period');
  else if (board === 'series') body = series.length ? `<div class="lb-list">${series.slice(0, 25).map((x, i) => row(x, i, `Week ${weekNo(x.n)} · ${x.totals.join(' · ')}`)).join('')}</div>` : empty('No full three-game nights in this period');
  else if (Object.hasOwn(COUNT_BOARDS, board)) body = countBoard(board, nights);
  else if (board === 'hundreds') {
    const two = games.filter(g => g.v >= 200);
    const counts = Object.entries(two.reduce((m, g) => (m[g.pid] = (m[g.pid] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]);
    body = two.length ? `<div class="grid g2"><div><h3 style="margin-bottom:8px">Most 200 games</h3><div class="list">${counts.map(([id, c], i) => `<div class="list-row">${medal(i + 1)}<div class="grow">${who(id, { size: 28 })}</div><span class="val">${c}</span></div>`).join('')}</div></div>
      <div><h3 style="margin-bottom:8px">Every 200 game</h3><div class="list">${two.slice().sort((a, b) => b.date.localeCompare(a.date) || b.v - a.v).map(g => `<a class="list-row" href="#/night/${g.date}" style="text-decoration:none"><span class="small muted" style="width:76px;flex:none">${fmtDate(g.date, { month: 'short', day: 'numeric', year: 'numeric' })}</span><div class="grow">${who(g.pid, { size: 24, link: false, nick: false })}</div><span class="val">${scoreSpan(g.v)}</span></a>`).join('')}</div></div></div>` : empty('Nobody has cleared 200 yet');
  } else {
    const block = (title, list, fmt) => `<div><h3 style="margin-bottom:8px">${title}</h3>${list.length ? `<div class="list">${list.map((x, i) => `<a class="list-row" href="#/night/${x.date}" style="text-decoration:none"><span class="small ${i === 0 ? 'up' : 'muted'}" style="width:76px;flex:none">${i === 0 ? 'Current' : 'Set'}<br>${fmtDate(x.date, { month: 'short', day: 'numeric', year: 'numeric' })}</span><div class="grow">${who(x.pid, { size: 26, link: false })}<div class="small faint" style="margin-top:2px">${fmt(x)}</div></div><span class="val">${x.v}</span></a>`).join('')}</div>` : empty('No record yet')}</div>`;
    body = `<div class="grid g2">${block('High game record', prog('game'), x => `Game ${x.k + 1}${x.prev ? `, beat ${x.prev.v}` : ', first record'}`)}${block('High series record', prog('series'), x => `${x.totals.join(' · ')}${x.prev ? `, beat ${x.prev.v}` : ', first record'}`)}</div><p class="small faint">Every time the league record changed hands, newest first.</p>`;
  }
  return `
  <div><h1 class="page-title">Leaderboards</h1><p class="page-intro">The highest scores ever bowled in the league, plus who has the most strikes, spares, Turkeys and 150 games. Scratch scores, no handicap.</p></div>
  <div class="controls lb-controls"><div class="seg" role="group" aria-label="Board">${boards.map(([k, t]) => `<button data-q="board=${k}" aria-pressed="${board === k}">${t}</button>`).join('')}</div>
  ${board === 'history' ? '' : per.controls}</div>
  <section class="panel">${body}</section>`;
};

/* ---------------- Purse ---------------- */
const poLabel = po => po.key === 'betcha' ? `Betcha vs ${P(po.loser).name}` : po.label;
pages.purse = () => {
  const pu = S.purse, cfg = pu.cfg;
  if (!pu.enabled) return `<div><h1 class="page-title">Purse</h1></div><section class="panel">${empty('No purse set up')}</section>`;
  // Betchas only (Nick, Oct 25 2026): no buy-in pot until the league decides. Pot columns come back on their own if one is set.
  const pot = pu.hasPot || cfg.buyIn > 0;
  const rows = Object.values(pu.totals).filter(t => pot ? t.nights : t.won).sort((a, b) => b.won - a.won || b.net - a.net);
  const totalPot = pu.nights.reduce((a, n) => a + n.pot, 0);
  const betTotal = pu.nights.flatMap(n => n.payouts).filter(po => po.key === 'betcha').reduce((a, po) => a + po.each, 0);
  const betWins = pid => pu.nights.flatMap(n => n.payouts).filter(po => po.key === 'betcha' && po.winners.includes(pid)).length;
  const betchaRule = 'Win a Betcha with a dollar amount in it and that money goes on your winnings, once you confirm you got paid.';
  const rules = pot ? `$${cfg.buyIn} a night from everyone who bowls. ${cfg.payouts.map(p => `${Math.round(p.share * 100)}% to ${p.label.toLowerCase()}`).join(', ')}. Ties split the payout. ${betchaRule}` : `Right now the only money on the purse is Betchas. There’s no nightly buy-in or payout until the league decides on one. ${betchaRule}`;
  const hist = pu.nights.filter(n => n.payouts.length);
  return `
  <div><h1 class="page-title">Purse</h1><p class="page-intro">Who's taken home the money. ${esc(rules)}</p></div>
  ${pot && !cfg.confirmed ? '<p class="small" style="color:var(--maple)">Proposed rules, not final yet. Amounts will update automatically if the buy-in or payouts change.</p>' : ''}
  <section class="kpis">
    ${pot ? `<div class="kpi"><span class="lbl">Paid out so far</span><span class="v">${money(totalPot)}</span><span class="who muted">${pu.nights.length} nights${betTotal ? ` · ${money(betTotal)} in betchas` : ''}</span></div>`
      : `<div class="kpi"><span class="lbl">Betcha money won</span><span class="v">${money(betTotal)}</span><span class="who muted">${hist.length} ${hist.length === 1 ? 'night' : 'nights'} with paid betchas</span></div>`}
    <div class="kpi"><span class="lbl">Biggest earner</span>${rows[0] ? `<span class="v">${money(rows[0].won)}</span><span class="who">${pl(rows[0].id)}</span>` : '<span class="v">—</span>'}</div>
    ${pot ? `<div class="kpi"><span class="lbl">Most cashes</span>${(() => { const r = [...rows].sort((a, b) => b.cashes - a.cashes)[0]; return r ? `<span class="v">${r.cashes}</span><span class="who">${pl(r.id)}</span>` : '<span class="v">—</span>'; })()}</div>
    <div class="kpi"><span class="lbl">Last pot</span>${pu.nights.at(-1) ? `<span class="v">${money(pu.nights.at(-1).pot)}</span><span class="who muted">${fmtDate(pu.nights.at(-1).date)}</span>` : '<span class="v">—</span>'}</div>`
      : `<div class="kpi"><span class="lbl">Waiting to settle</span><span class="v">${money((pu.pendingBets || []).reduce((a, b) => a + b.amount, 0))}</span><span class="who muted">${(pu.pendingBets || []).length} ${(pu.pendingBets || []).length === 1 ? 'betcha' : 'betchas'}</span></div>`}
  </section>
  <section class="panel"><div class="panel-head"><h2>Lifetime winnings</h2></div>
    ${rows.length ? `<div class="tbl"><table><thead><tr><th class="l">#</th><th class="l">Bowler</th><th>Won</th>${pot ? '<th>Cashes</th><th>Betchas</th><th>Paid in</th><th>Net</th>' : '<th>Betchas won</th>'}</tr></thead><tbody>
    ${rows.map((t, i) => `<tr class="${i < 3 && t.won ? `top3 p${i + 1}` : ''}"><td class="l">${t.won ? medal(i + 1) : '<span class="rank">–</span>'}</td><td class="l">${who(t.id, { size: 28 })}</td><td class="big">${money(t.won)}</td>${pot ? `<td>${t.cashes}</td><td class="${t.betWon ? 'up' : ''}">${t.betWon ? '+' + money(t.betWon) : '—'}</td><td>${money(t.paidIn)}</td><td class="${t.net > 0 ? 'up' : t.net < 0 ? 'down' : ''}">${t.net > 0 ? '+' : ''}${money(t.net)}</td>` : `<td>${betWins(t.id)}</td>`}</tr>`).join('')}
    </tbody></table></div>` : empty('No money has changed hands yet', pot ? '' : 'Put a dollar amount in a Betcha and win it.')}
  </section>
  ${(pu.pendingBets || []).length ? `<section class="panel"><div class="panel-head"><h2>Betchas waiting to settle</h2><a href="#/talk?settle">Settle up</a></div><div class="list">${pu.pendingBets.slice().reverse().map(pb => `<div class="list-row"><span class="grow">${pl(pb.loser)} owes ${pl(pb.winner)}</span><span class="small muted">${fmtDate(pb.date)}</span><span class="val" style="font-size:18px">${money(pb.amount)}</span></div>`).join('')}</div><p class="small faint">Goes on the purse once the winner taps “Got paid.”</p></section>` : ''}
  <section class="panel"><div class="panel-head"><h2>Payout history</h2></div>
    ${hist.length ? `<div class="list">${hist.slice().reverse().map(n => `<a class="list-row" href="#/night/${n.date}" style="text-decoration:none;align-items:flex-start"><div style="width:92px"><b style="font:800 18px var(--display)">Week ${n.idx + 1}</b><div class="small muted">${fmtDate(n.date)}${n.pot ? ` · ${money(n.pot)} pot` : ''}</div></div><div class="grow" style="display:flex;flex-direction:column;gap:4px">${n.payouts.map(po => `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="small muted" style="min-width:90px">${linkNames(poLabel(po))}${po.value != null ? ` · ${po.value}` : ''}</span><span>${(po.winners.length ? po.winners.map(id => pl(id)).join(' &amp; ') : '<span class="muted">Not awarded</span>')}</span><span class="val" style="margin-left:auto;font-size:18px">${money(po.each)}${po.winners.length > 1 ? ' each' : ''}</span></div>`).join('')}</div></a>`).join('')}</div>` : empty('No payouts yet')}
  </section>`;
};

/* ---------------- FAQ ---------------- */
pages.faq = () => {
  const L = S.data.league, hc = L.handicap, cfg = L.championship, pct = hc.percent;
  const first = (L.seasons.find(x => !x.name?.startsWith('Sample')) || L.seasons.at(-1));
  const hFrom = cfg.handicapFrom ? E.monthName(cfg.handicapFrom).split(' ')[0] : null;
  const firstMonth = first ? E.monthName(first.start.slice(0, 7)).split(' ')[0] : 'the first month';
  const ex = [85, 100, 120, 130, 150, 170].map(a => ({ a, h: E.handicapFor(a, hc) }));
  const opp = Math.max(0, (S.active.length || 16) - 1);
  const qa = (qn, ans) => `<details class="faq"><summary>${qn}</summary><div class="faq-a">${ans}</div></details>`;
  const sec = (title, items) => `<section class="panel"><h2>${title}</h2><div class="faq-list">${items.join('')}</div></section>`;
  return `
  <div><h1 class="page-title">League rules &amp; FAQ</h1><p class="page-intro">Everything we've decided about how the league works. If something here doesn't match how a night was scored, tell Nick.</p></div>
  ${sec('The basics', [
    qa('When and where do we bowl?', `<p>Every ${esc(L.weekday)} at ${esc(L.venue)} in ${esc(L.town)}. Drinks and hanging out from ${fmtTime(L.socialTime)}, first ball at ${fmtTime(L.startTime)}. ${first ? `Opening night is ${esc(dayName(first.start))}.` : ''}</p>`),
    qa('Is there a dress code?', `<p>Yes. <b>Bowling apparel is mandatory</b> every league night. Show up dressed for the lanes.</p>`),
    qa('How many games is a night?', `<p>Three games. Your three games added together are your <b>series</b> for the night.</p>`),
    qa('How do scores get on the site?', `<p>When your lane finishes a game, tap the camera button, snap the scoring screen and tap <b>Upload</b>. The site matches the names and scores, Nick approves them, and they go live. Every stat, ranking and record is recalculated from the raw scores, so if a score gets fixed later, everything that depends on it fixes itself.</p>`),
    qa('Do I need an account?', `<p>Not to look around. Everything on the site is public. Make an account to set up your own profile: pick your league (Rhode Island or North Carolina), then add a photo, nickname, favorite cereal, walk-up song, ball weight and a bio. <a href="#/join">Make your profile</a>.</p>`),
    qa('How do I sign in?', `<p>A username plus a <b>4-digit code</b> or a <b>swipe pattern</b>, like a phone lock screen. No email, no phone number, nothing to verify. Ten wrong tries locks the account for a few minutes. Forgot yours? Text Nick and he’ll reset it, then sign in and set a new one.</p>`),
    qa('How does Pick’em work?', `<p>Before first ball, signed-in bowlers pick who bowls the <b>top series</b> (3 points), the <b>lowest series</b> (2 points), whether anyone bowls a <b>200 game</b> (1 point), and the winner of each match to watch (1 point each, by series). Picks lock at ${fmtTime(L.startTime)}, and then everyone’s picks are visible. Ties count as right for everyone tied. Most points over the season wins. <a href="#/pickem">Make your picks</a>.</p>`),
    qa('What’s a call-out?', `<p>Open another bowler’s profile and call them out for the next night, with an optional line of trash talk. Whoever bowls the higher series that night wins. If either of you doesn’t bowl, it’s no contest. Up to three call-outs a night, and you can take one back until first ball. Your call-out record shows on your profile.</p>`),
    qa('What’s Chit Chat?', `<p>The league’s message board (the Chat tab). Post whatever you want (up to 1,000 characters), with a picture or GIF if you like, to everyone or aimed at one bowler. Attach a photo or GIF from your phone, paste one in, or paste a Giphy or Tenor link. Badges show up in the chat the night they’re earned, and betcha results land there too. Three buttons at the top jump to the chat, the achievement feed and betchas. The newest chit chat and betchas sit on the home page, just under the big league banner. You can delete your own posts.</p>`),
    qa('How do notifications work?', `<p>The bell at the top lights up when someone posts or calls someone out. For betchas, you only get notified about your own: when someone bets you, when they take or chicken out of yours, and when you owe or are owed after the night. Everyone else’s betchas are in Chit Chat. Stuff aimed at you is marked “for you.” New things also pop up at the top of the screen while the site is open. You need to be signed in to see the bell.</p>`),
    qa('What’s a Betcha?', `<p>Tap Betcha on someone’s profile or on the Players page, say what’s on the line (loser buys a round, wears the cereal box hat, whatever), and send it. They have until first ball to take the bet or chicken out, and everyone sees which. Higher series that night wins. If either of you doesn’t bowl, it’s no contest, and a tie is a push. Put a dollar amount in what’s on the line (“$5”, “5 bucks”, “ten dollars”, “$2.50”, up to $100; cents are fine) and the winner gets it added to their Purse winnings once they confirm they got paid. The purse rounds each betcha up to the next whole dollar, so a $2.50 bet adds $3. Made it a text bet (like “loser buys a round”) and want money on it after all? Either of you can tap “+ add $” on the betcha before it’s settled. Amount wrong, or need to change it? Tap “adjust $” on any betcha to fix the dollars (that beats whatever was typed in the stakes; 0 takes the money off). Nick can adjust any betcha, even after it’s settled. Every open Betcha shows on the home page, under the big league banner.</p>`),
    qa('How do I settle a Betcha?', `<p>Once the scores go up, the bell tells the loser to pay up and the winner to watch for it. Only the winner has to do anything: tap “Got paid” once the money (or the round) shows up, and it’s settled. The loser can tap “I paid” as a heads-up, but doesn’t have to. Both buttons are in Settle up in Chit Chat. If there’s a dollar amount on it, it goes on the winner’s Purse winnings as soon as they tap “Got paid.” Until then it sits under “Betchas waiting to settle” on the Purse page.</p>`),
    qa('I bowled before I made an account. Do my scores carry over?', `<p>Yes. Nick logs scores under the name on the lane screen. When you sign up, pick that name from the list (or later on your profile page) and those games become yours. If the wrong person grabs your name, tell Nick.</p>`),
    qa('What if I miss a night?', `<p>You don't earn points that night, and your attendance streak resets. A missed night doesn't break your winning or losing streak, and it doesn't change your average.</p>`),
    qa('What if I leave early?', `<p>The games you bowled count toward your average and your wins and losses. Your series for that night is just the games you bowled, so you'll likely finish lower. High series records only count full three-game nights.</p>`),
  ])}
  ${sec('How scoring works', [
    qa('How is a game scored?', `<p>Standard tenpin scoring. You get two balls per frame to knock down ten pins.</p><ul><li><b>Strike (X):</b> all ten on the first ball. Worth 10 plus your next two balls.</li><li><b>Spare (/):</b> all ten using both balls. Worth 10 plus your next ball.</li><li><b>Open frame:</b> pins left standing. Worth the pins you knocked down.</li><li>Strike or spare in the 10th frame and you get bonus balls. Twelve strikes in a row is a perfect 300.</li></ul>`),
    qa('What\u2019s the difference between total score and pins knocked down?', `<p><b>Total score</b> is what's on the scoreboard, strike and spare bonuses included. <b>Pins knocked down</b> counts only the pins that actually fell. A perfect 300 is just 120 pins (12 balls of 10), because the other 180 points are bonuses. A game of all 9-misses is a 90 and exactly 90 pins.</p><p>Pins knocked down needs frame-by-frame scores, so it only counts games where the scoring screen was logged. The gap between the two is <b>bonus pins</b>, which shows how much of someone's score comes from marking.</p>`),
    qa('How is my average calculated?', `<p>Total pins divided by games bowled, with the decimals dropped, the way league sheets do it. 487 pins over 3 games is a 162 average, not 162.3.</p>`),
    qa('What do wins and losses mean?', `<p>Every game, you play everyone else who bowled that game. Beat someone and it's a win, lose to them and it's a loss, same score is a tie. Game 1 is compared with game 1, game 2 with game 2, and so on.</p><p>With ${S.active.length || 16} bowlers, that's up to ${opp} matchups a game and ${opp * 3} a night. Win % counts ties as half a win. A <b>winning night</b> means more wins than losses that night. Wins and losses are always scratch, with no handicap.</p>`),
    qa('How do league points work?', `<p>Each week everyone is ranked by series, and points go by finishing place:</p><p class="faq-points">${cfg.points.map((p, i) => `<span><b>${E.ordinal(i + 1)}</b>${p}</span>`).join('')}<span><b>${E.ordinal(cfg.points.length + 1)}+</b>${cfg.minimum}</span></p><p>Everyone who bowls gets at least ${cfg.minimum} point. If two people tie, they split the points for the places they share. Two bowlers tied for 2nd each get ${(cfg.points[1] + cfg.points[2]) / 2}.</p>`),
    qa('How does the monthly championship work?', `<p>Your points from every night in a calendar month add up. Most points after the last ${esc(L.weekday)} of the month wins the title and a trophy on the site. Ties are broken by game wins that month, then total pins. Points start from zero each month.</p>${(cfg.combine || []).length ? `<p>${cfg.combine.map(g => `<b>${esc(E.monthName(`${g[0]}/${g.at(-1).slice(5)}`))}</b> is one title race`).join('; ')}, since the season starts late in October.</p>` : ''}`),
    qa('How do seasons work?', `<p>Every month is its own season, and points, the crown and the top hat start fresh on its first ${esc(L.weekday)}.${(cfg.combine || []).length ? ` The one exception is ${cfg.combine.map(g => `<b>${esc(E.monthName(`${g[0]}/${g.at(-1).slice(5)}`))}</b>`).join(' and ')}, which counts as one season.` : ''}</p><p>On <a href="#/standings">Standings</a>, Statistics, Leaderboards and every bowler’s profile you can switch between <b>Week</b>, <b>Season</b> and <b>All-time</b>, then pick which week or season you want. Old seasons never go away.</p>`),
    qa('What do the crown and top hat mean?', `<p>Two bragging rights show on your picture everywhere on the site, for the current season. The <b>gold crown 👑</b> goes to the <b>highest average</b> (you need at least 2 nights bowled, except after week 1 when everyone counts). The <b>silver top hat 🎩</b> goes to whoever has the <b>most points</b>. Have both and you wear the crown on top of the hat.</p>`),
    qa(hFrom ? `Is the first month scratch or handicap?` : `Is it scratch or handicap?`, hFrom ? `<p>${esc(firstMonth)} is <b>scratch</b>: weekly finishes and points go by actual pins. Starting in <b>${esc(hFrom)}</b>, weekly finishes and championship points go by <b>handicap series</b>. By then everyone has an average, so the handicap is fair.</p>` : `<p><b>Scratch.</b> Weekly finishes, championship points and standings all go by actual pins, with no handicap. Handicap is only used to keep team scores even on team nights.</p>`),
  ])}
  ${sec('Handicap', [
    qa('What is a handicap?', `<p>Free pins added to your score, based on how far your average is below a target, so bowlers of different levels can compete for the weekly win. We use ${pct}% of ${hc.basis} on purpose. Our averages run from the 80s to the 150s, and the best game anyone has bowled is a 214. At ${pct}%, a beginner having a great night can beat a strong bowler having an off one, but over a season the better bowler still keeps an edge. Skill still matters.</p>`),
    qa('How is mine calculated?', `<p><b>Handicap per game = ${pct}% of (${hc.basis} − your average)</b>, with decimals dropped and never below zero.</p><div class="tbl" style="margin-inline:0;padding-inline:0"><table style="max-width:460px"><thead><tr><th class="l">Average</th><th>Per game</th><th>Per 3-game series</th></tr></thead><tbody>${ex.map(x => `<tr><td class="l">${x.a}</td><td>+${x.h}</td><td>+${x.h * 3}</td></tr>`).join('')}</tbody></table></div><p>Anyone averaging ${hc.basis} or more gets no handicap.</p>`),
    qa('Which average is used?', `<p>${hc.games ? `Your average over your <b>last ${hc.games} games</b> (about ${Math.round(hc.games / 3)} nights) going into that night. Using recent games keeps handicaps fair while everyone is still improving: if you jump from a 90 to a 130, your handicap catches up within a few weeks instead of dragging all season.` : 'Your league average going into that night, across every league game you\u2019ve bowled.'} It updates every week. On your very first night you don't have an average yet, so that night's own scores set it.</p>`),
    qa('What does handicap affect?', hFrom ? `<p>Only the weekly finishing order and the championship points it awards, from ${esc(hFrom)} on. Averages, high games, records, wins and losses, power rankings and leaderboards are all scratch.</p>` : `<p>Only team scores on team nights. Weekly finishes, points, standings, averages, records, wins and losses are all scratch.</p>`),
  ])}
  ${sec('Rankings, records and awards', [
    qa('How do power rankings work?', `<p>They're a "who's hot right now" ranking: last three nights' average 35%, season average 25%, game wins against the field 20%, consistency 10%, and whether you're trending up or down 10%. Nick can override the order and adds the commentary.</p>`),
    qa('How are weekly awards picked?', `<p>The site nominates winners from the scores. Bowler of the Week is the top series. Most Improved is the biggest jump over your average. Clutch is the best final game. Biggest Choke is furthest under your average. Biggest Fraud is a top-third average bowler who finished in the bottom half. Strike King and Spare Master need frame-by-frame scores. Nick can hand out any award manually instead.</p>`),
    qa('Where do strike and spare stats come from?', `<p>The photo of the scoring screen. When frames are logged, the site tracks strikes, spares, strike % and spare conversion %, gutter balls, splits, open frames and strike streaks. Games logged with just a total don't count toward those stats. Nothing is estimated.</p>`),
    qa('How are the matches to watch picked?', `<p>Before each night the site scores every possible pairing. It looks at how close their head-to-head record is, how close their averages are, whether they're next to each other in the standings, whether both are in the monthly title race, revenge after a blowout, and win streaks. The top pairing is the Match of the Week, and each match lists the reasons it was picked. Nick can pick them by hand instead.</p>`),
    qa('How do I confirm I’m bowling?', `<p>Every week a bar at the top of the site asks if you’re in for the next Wednesday. Sign in and tap <b>Yes</b> or <b>No</b>. Yes puts you on that night’s lineup (and the team queue on a team night), and Nick gets a heads-up either way. You can change your answer until first ball.</p>`),
    qa('What if I forgot to check in?', `<p>On league nights from ${fmtTime(S.data.lateCheckIn?.from || '19:05')} to ${fmtTime(S.data.lateCheckIn?.to || '20:30')}, anyone who isn’t checked in gets a <b>Shit, I’m late</b> button (on team nights it opens as soon as the teams are drawn). Tap it and you’re on the board. On team nights you join the shorter team, or whichever keeps it fairest if they’re even.</p>`),
    qa('How are lanes picked?', `<p>Every week, at ${fmtTime(S.data.league.teamDrawTime || S.data.league.startTime || '19:15')}, the site splits everyone who confirmed into lanes at random, as evenly as it can, and picks the bowling order on each lane. On team nights every lane gets a mix of teams. The lanes show on the home page, near the top.</p>`),
    qa('How does team night work?', `<p>Team night is <b>every other week</b>. You bowl your normal individual night like always, and you’re also on a team. Everyone who confirms goes in the queue. At ${fmtTime(Object.values(S.data.teamNights || {}).at(-1)?.drawTime || '19:00')} check-in closes and the site lines everyone up, counts off 1s and 2s, and you find out if you’re <b>Team Red</b> or <b>Team Blue</b>. It looks like luck, but the teams are evened out first so both have about the same average (bowlers with no league games yet count at the league average), and couples stay together when it’s still fair. The team scoreboard sits on the home page, near the top, and updates live as scores come in. It also shows a <b>projection</b> for every bowler (their average over the last 9 games, times 3) and for each team (all its bowlers plus handicap), which moves as real scores land. Each game, a team’s score is everyone’s handicap game added up (scratch plus handicap). If a team has fewer bowlers than the biggest team, it gets a blind for each empty spot, worth that team’s own average that game, so 3 vs 4 is fair. Teams are tracked on two separate stats: <b>team wins</b> (the higher team score each game gets the win, so 3 wins a night) and <b>total points</b> (every handicap pin the team knocks down all night).</p>`),
    qa('How does the purse work?', `<p>${S.data.league.purse?.betchasOnly ? 'Right now the only money on the purse is Betchas: put a dollar amount in one, win it, and once you tap “Got paid” it goes on your winnings. There’s no nightly buy-in or payout until the league decides on one.' : S.data.league.purse ? `Everyone who bowls puts in $${S.data.league.purse.buyIn} a night. The pot pays out ${S.data.league.purse.payouts.map(p => `${Math.round(p.share * 100)}% for ${p.label.toLowerCase()}`).join(' and ')}, on scratch scores. Ties split it. The Purse page tracks lifetime winnings and net (won minus paid in).${S.data.league.purse.confirmed ? '' : ' <b>These are proposed rules and not final yet.</b>'}` : 'No purse is set up yet.'}</p>`),
    qa('Can I get league nights in my calendar?', `<p>Yes. Tap <b>Add league nights to my calendar</b> on the home or schedule page. Your phone subscribes to the schedule, so skipped weeks or time changes update on their own, with reminders at 9 AM the day of and an hour before. On iPhone, turn off <b>Remove Alerts</b> when you subscribe so the reminders come through.</p>`),
    qa('What counts as a record?', `<p>The Hall of Fame and Hall of Shame update themselves the moment a mark is beaten. The Leaderboards page keeps the top 25 games and series ever bowled, plus the full history of who held each record. Nick can also add custom awards.</p>`),
    qa('Do I get my own recap?', `<p>Yes. As soon as a night is official, your own recap shows up on the home page: your games against your average, points, badges, highlights and where you moved in the standings. <b>Your game</b> tells you what to work on next, picked from your own frames: which spares are costing you, what you hit after a spare, gutter balls, slow starts and so on, with about how many pins each one is worth. It stays up until the next league day. Everyone’s older ones are on their profile.</p>`),
    qa('What’s a clique?', `<p>A small group that not everyone gets to be in. The league has two: <b>Turkey Club</b> takes three strikes in a row, and <b>10th Frame</b> takes three strikes in the 10th.</p><p>Signed-in bowlers can start up to three of their own and decide who gets in: <b>only people you invite</b>, or <b>anyone who meets your rules</b>. Rules can use badges, high game, high series, average, nights bowled, winning nights, strikes, spares, gutter balls or which hand you throw with, and you can mix up to five. Whoever runs it is always in, and can let someone in or keep someone out. Members can flex on anyone who isn’t in, which posts in Chit Chat. <a href="#/cliques">See the cliques</a>.</p>`),
    qa('How do badges work?', `<p>Badges unlock automatically from the scores, and you can earn each one again and again. The number in the middle is how many times you've earned it. Hall of Shame badges show up in their own color.</p><p>A few to chase: Dutch 200 (strike, spare, strike, spare all game for exactly 200), Triplicate (the same score three games in a row), Clean Sweep (top score in all three games), and Giant Killer (outscore the league leader). And a few to avoid: Soggy Cereal (a game under 100) and Heartbreaker (losing by a single pin). Lubed Up is the only one Nick hands out himself: slip on the lane and it's yours.</p><p>Show off: on your profile's edit page, pick up to two badges you've earned and they show up big next to your name. Gold for the good ones, brown for the Hall of Shame.</p>`),
    qa('How do badge levels, titles and emblems work?', `<p>Badges level up the more you earn them. Regular badges are Silver at 1, Gold at 3, Emerald at 5, Platinum at 10 and Diamond at 25. Rare ones only take 1, 2, 3, 5 and 10. A few are legendary (Perfect Game, 250 Club, 700 Series, Dutch 200, Dynasty) and go straight to Diamond. Strike! counts every single strike, so its levels are 10, 25, 50, 100 and 250.</p><p>There are also ${UNLOCKS.length} titles, each for a certain feat (or disaster). Titles level up the same way: the words never change, but the plate goes from Silver all the way to Diamond. Rare feats need fewer repeats.</p><p>Wear one title and one emblem next to your name. Pick them under <a href="#/me">Edit profile</a>, and <a href="#/titles">see everything you can unlock here</a>.</p>`),
  ])}`;
};

/* ---------------- Schedule ---------------- */
pages.schedule = () => {
  const L = S.data.league;
  const dates = E.scheduleDates(S.data);
  const next = E.nextNight(S.data, new Date());
  const upcoming = dates.filter(d => d >= S.todayISO && !S.nights.some(n => n.date === d));
  const lastOfMonth = new Set(Object.values(dates.reduce((m, d) => (m[E.periodKey(S.data, d)] = d, m), {})));
  return `
  <div><h1 class="page-title">Schedule</h1><p class="page-intro">Every ${esc(L.weekday)} at ${esc(L.venue)}, ${esc(L.town)}. Drinks from ${fmtTime(L.socialTime)}, first ball at ${fmtTime(L.startTime)}.</p></div>
  <section class="panel"><div class="panel-head"><h2>Coming up</h2></div>
    ${calButtons()}
    <p class="small faint">"Add to my calendar" subscribes your phone to the schedule, so changes and cancellations show up automatically, with reminders at 9 AM the day of and an hour before. On iPhone, turn off <b>Remove Alerts</b> when you subscribe so the reminders come through. The .ics file is a one-time copy.</p>
    ${upcoming.length ? `<div class="cal">${upcoming.slice(0, 12).map(d => `<div class="cal-day${d === next?.date ? ' next' : ''}">
      <div class="cal-date"><span>${fmtDate(d, { month: 'short' }).toUpperCase()}</span><b>${fmtDate(d, { day: 'numeric' })}</b></div>
      <div class="info"><b>${d === next?.date ? 'Next up' : fmtDate(d, { weekday: 'long' })}${lastOfMonth.has(d) ? ' · Championship night' : ''}</b>${fmtTime(L.startTime)} · ${esc(L.venue)}${lastOfMonth.has(d) ? `<br>Last night of the ${esc(E.monthName(E.periodKey(S.data, d)).split(' ').slice(0, -1).join(' '))} race` : '<br>Everyone bowls the field'}</div></div>`).join('')}</div>` : empty('No more nights scheduled')}
    ${(L.skipDates || []).length ? `<p class="small muted">No bowling on ${L.skipDates.map(d => fmtDate(d, { month: 'long', day: 'numeric' })).join(', ')}.</p>` : ''}
  </section>
`;
};

// Results page order (Nick, Oct 28 2026): teams (team nights) → Highlights stat leaderboard → Results standings → recap → awards. No scoresheet photos.
pages.night = date => {
  const idx = S.nights.findIndex(n => n.date === date);
  const n = S.nights[idx]; if (!n) return empty('No results for that night', '<a href="#/standings?results">Back to results</a>');
  const before = E.aggregate(S.data, S.nights.slice(0, idx));
  const aw = awardsFor(idx);
  const broken = recordsBrokenAt(idx);
  const hiG = n.rows.flatMap(r => r.totals.map((t, k) => ({ pid: r.pid, t, k }))).filter(x => x.t != null).sort((a, b) => b.t - a.t);
  const two = hiG.filter(x => x.t >= 200);
  const fr = n.rows.filter(r => r.games.some(g => g?.frames));
  const strikeLead = fr.map(r => ({ pid: r.pid, s: E.sum(r.games.map(g => g?.frames?.strikes || 0)) })).sort((a, b) => b.s - a.s)[0];
  return `
  <div class="night-head">
    <div class="nh-title">
      ${idx > 0 ? `<a class="btn nh-arrow" href="#/night/${S.nights[idx - 1].date}" aria-label="Week ${idx}">←</a>` : '<span class="nh-arrow"></span>'}
      <div><h1 class="page-title">Week ${weekNo(n)}</h1><p class="page-intro">${esc(dayName(n.date))} at ${esc(S.data.league.venue)}. ${n.rows.length} bowlers.</p></div>
      ${idx < S.nights.length - 1 ? `<a class="btn nh-arrow" href="#/night/${S.nights[idx + 1].date}" aria-label="Week ${idx + 2}">→</a>` : '<span class="nh-arrow"></span>'}
    </div>
    <div class="nh-actions">${recapButton(idx)}<button class="btn primary" data-share="${idx}">Share results image</button></div>
  </div>
  ${nightTeams(n)}
  ${challengeBox(n.date, { where: 'night' })}
  ${motwBox(n.date)}
  <section class="panel"><div class="panel-head"><h2>Stat leaders</h2></div><div class="list">
      ${hiG[0] ? `<div class="list-row"><div class="grow small muted">High game</div>${who(hiG[0].pid, { size: 26 })}<span class="val">${hiG[0].t}</span></div>` : ''}
      <div class="list-row"><div class="grow small muted">High series</div>${who(n.rows[0].pid, { size: 26 })}<span class="val">${n.rows[0].series}</span></div>
      ${strikeLead ? `<div class="list-row"><div class="grow small muted">Most strikes</div>${who(strikeLead.pid, { size: 26 })}<span class="val">${strikeLead.s}</span></div>` : ''}
      <div class="list-row"><div class="grow small muted">200 games</div><span class="val">${two.length}</span></div>
      ${(() => { const pn = S.purse.nights.find(x => x.date === n.date); return pn ? pn.payouts.map(po => `<div class="list-row"><div class="grow small muted">Purse: ${linkNames(poLabel(po))}${po.value != null ? ` (${po.value})` : ''}</div><span class="small">${(po.winners.length ? po.winners.map(id => pl(id)).join(' &amp; ') : '<span class="muted">Not awarded</span>')}</span><span class="val">${money(po.each)}</span></div>`).join('') : ''; })()}
    </div>
    ${broken.length ? `<h3 style="margin-top:6px">Records broken</h3><div class="rec-list">${broken.map(r => `<div class="rec stack"><div class="t">${esc(r.title)}</div>${who(r.holder, { size: 24 })}<div class="v">${esc(r.value)}</div></div>`).join('')}</div>` : ''}
    </section>
  <section class="panel"><div class="panel-head"><h2>Standings</h2><span class="small muted">${n.handicap ? 'Ranked on handicap series, which decides the points. ' : 'Ranked on scratch series. '}Tap “Frames” to see every frame.</span></div>
    ${n.rows.some(r => r.games.some(g => g?.str)) ? `<p style="margin:0 0 10px"><a class="btn small" href="#/standings?view=week&wk=${weekNo(n)}&fr=1">See everyone’s frames at once →</a></p>` : ''}
    ${resultCards(n, before)}
    <div class="tbl res-table"><table><thead><tr><th class="l">#</th><th class="l">Bowler</th><th class="l">Games and series</th>${n.handicap ? '<th>Hdcp</th><th>Hdcp series</th>' : ''}<th>W-L</th><th>Pts</th><th>vs avg</th></tr></thead><tbody>
    ${[...n.rows].sort((a, b) => a.pointsPlace - b.pointsPlace || b.series - a.series).map(r => { const avg = before[r.pid]?.avgExact; const d = avg != null ? Math.round(r.series - avg * r.n) : null; const hasFr = r.games.some(g => g?.str); const pl = r.pointsPlace; return `
      <tr class="${pl <= 3 ? `top3 p${pl}` : ''}"><td class="l">${medal(pl)}</td><td class="l">${who(r.pid, { size: 30 })}</td><td class="l">${frames(r.totals, r.series)}</td>${n.handicap ? `<td>${r.hdcp * r.n}</td><td class="big">${r.hdcpSeries}</td>` : ''}<td>${r.w}-${r.l}${r.t ? '-' + r.t : ''}</td><td><b>${r.points}</b></td><td class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d == null ? '—' : (d > 0 ? '+' : '') + d}</td></tr>
      ${hasFr ? `<tr><td></td><td colspan="${n.handicap ? 7 : 5}" class="l" style="white-space:normal;padding-top:0"><details><summary class="small muted" style="cursor:pointer">Frames for ${esc(P(r.pid).name)}</summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${r.games.map((g, k) => g?.str ? `<div class="small muted">Game ${k + 1}</div>${frameSheet(g)}` : '').join('')}</div></details></td></tr>` : ''}`; }).join('')}
    </tbody></table></div>
    <p class="small faint">W-L counts each game against every other bowler that night, scratch. ${n.handicap ? 'Hdcp is the handicap for all games bowled. ' : ''}"vs avg" is pins above or below the bowler's average going into the night. <a href="#/faq">How scoring works</a></p>
  </section>
  <section class="panel"><p>${linkNames(recap(idx))}</p>${n.note ? `<p class="small muted">${linkNames(n.note)}</p>` : ''}</section>
  <section class="panel"><div class="panel-head"><h2>Weekly awards</h2></div><div class="awards">${aw.map(awardHTML).join('')}</div></section>
  ${nightBets(n.date)}
  ${nightCallouts(n.date)}`;
};

/* Results as cards: the phone layout of a night's results */
function resultCards(n, before) {
  const tops = [0, 1, 2].map(k => Math.max(...n.rows.map(r => r.totals[k] ?? -1)));
  const rows = [...n.rows].sort((a, b) => a.pointsPlace - b.pointsPlace || b.series - a.series);
  return `<div class="res-cards">${rows.map(r => {
    const avg = before[r.pid]?.avgExact; const d = avg != null ? Math.round(r.series - avg * r.n) : null;
    const pl = r.pointsPlace, hasFr = r.games.some(g => g?.str);
    const game = (t, k) => `<div class="rg${t == null ? ' na' : ''}${t != null && t === tops[k] ? ' top' : ''}${t >= 200 ? ' two' : ''}"><span>G${k + 1}</span><b>${t ?? '—'}</b></div>`;
    const meta = [`<span>W-L <b>${r.w}-${r.l}${r.t ? '-' + r.t : ''}</b></span>`, `<span><b>${r.points}</b> pts</span>`,
      n.handicap ? `<span>Hdcp <b>${r.hdcp * r.n}</b> · <b>${r.hdcpSeries}</b></span>` : '',
      d != null ? `<span class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}"><b>${d > 0 ? '+' : ''}${d}</b> vs avg</span>` : ''].filter(Boolean).join('');
    return `<div class="rcard${pl <= 3 ? ` top3 p${pl}` : ''}">
      <div class="rc-top">${medal(pl)}<div class="rc-who">${who(r.pid, { size: 40 })}</div><div class="rc-series"><b>${n.handicap ? r.hdcpSeries : r.series}</b><span>${n.handicap ? 'hdcp series' : 'series'}</span></div></div>
      <div class="rc-games">${[0, 1, 2].map(k => game(r.totals[k], k)).join('')}</div>
      <div class="rc-meta">${meta}</div>
      ${hasFr ? `<details class="rc-frames"><summary>Frames</summary>${r.games.map((g, k) => g?.str ? `<div class="rc-gl">Game ${k + 1} · ${g.total}</div>${miniSheet(g)}` : '').join('')}</details>` : ''}
    </div>`;
  }).join('')}</div>`;
}
// Every bowler's frames for one night, game by game, highest score first — like the lane screens side by side
function allFrames(n) {
  const games = [0, 1, 2].filter(k => n.rows.some(r => r.totals[k] != null));
  return games.map(k => {
    const rows = n.rows.filter(r => r.totals[k] != null).sort((a, b) => b.totals[k] - a.totals[k]);
    const top = rows[0]?.totals[k];
    return `<section class="panel af-game"><div class="panel-head"><h2>Game ${k + 1}</h2><span class="small muted">${fmtDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${rows.length} bowlers</span></div>
      <div class="af-list">${rows.map(r => { const g = r.games[k]; return `<div class="af-row${r.totals[k] === top ? ' top' : ''}"><div class="af-head">${who(r.pid, { size: 26, nick: false })}<b class="af-total">${scoreSpan(r.totals[k])}</b></div>${g?.str ? miniSheet(g) : '<p class="small muted af-none">Total only, no frames logged for this game.</p>'}</div>`; }).join('')}</div></section>`;
  }).join('');
}
function miniSheet(g) {
  const parsed = E.parseFrames(g.str); if (parsed.error) return '';
  return `<div class="mini-sheet">${parsed.frames.map((f, i) => `<div><div class="rolls">${f.split ? '<i>S</i>' : ''}${esc(f.balls.map(b => b.ch === '-' ? '–' : b.ch).join(''))}</div><div class="run">${parsed.running[i]}</div></div>`).join('')}</div>`;
}

/* ---------------- Monthly championships ---------------- */
pages.championships = () => {
  const { m: mk } = q();
  const ms = S.champs.months;
  const cfg = S.data.league.championship;
  if (!ms.length) return `<div><h1 class="page-title">Monthly championships</h1><p class="page-intro">Every month crowns a champion.</p></div><section class="panel">${empty('The first race starts on opening night', rulesText(cfg))}</section>`;
  const cur = ms.find(m => m.key === mk) || ms.at(-1);
  const champs = ms.filter(m => m.champion);
  const counts = Object.entries(S.champs.counts).sort((a, b) => b[1].length - a[1].length);
  return `
  <div><h1 class="page-title">Monthly championships</h1><p class="page-intro">${esc(rulesText(cfg, cur.key))} <a href="#/faq">Full rules</a></p></div>
  <div class="controls"><div class="seg" role="group" aria-label="Month">${ms.map(m => `<button data-q="m=${m.key}" aria-pressed="${m === cur}">${esc(E.monthName(m.key, true))}</button>`).join('')}</div></div>
  <div class="grid g-side">
    <section class="panel"><div class="panel-head"><h2>${esc(E.monthName(cur.key))}</h2><span class="small muted">${cur.done ? 'Final' : `${cur.nights.length} night${cur.nights.length > 1 ? 's' : ''} in, ${cur.remaining} to go`}</span></div>
      <div class="tbl"><table><thead><tr><th class="l">#</th><th class="l">Bowler</th>${cur.nights.map(n => `<th>${fmtDate(n.date)}</th>`).join('')}<th>Points</th><th>W-L</th></tr></thead><tbody>
      ${cur.table.map((r, i) => `<tr class="${i < 3 ? `top3 p${i + 1}` : ''}"><td class="l">${medal(i + 1)}</td><td class="l">${who(r.id, { size: 28 })}</td>${cur.nights.map(n => `<td class="${n.byPid[r.id]?.place === 1 ? 'hi' : ''}">${n.byPid[r.id]?.points ?? '<span class="faint">—</span>'}</td>`).join('')}<td class="big">${r.points}</td><td>${r.w}-${r.l}</td></tr>`).join('')}
      </tbody></table></div></section>
    <section class="panel">${cur.done ? `<div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px">${trophySVG(80)}<div class="small muted">${esc(E.monthName(cur.key))} champion</div>${avatar(P(cur.champion.id), 72)}<h2 style="font-size:34px">${pl(cur.champion.id)}</h2><div class="muted">${cur.champBy === 'average' ? `${cur.champion.avg} average` : `${cur.champion.points} points`}</div>${cur.champNote ? `<div class="small faint">${esc(cur.champNote)}</div>` : ''}</div>` : `<div class="panel-head"><h2>The race</h2></div>${raceChart(cur)}`}</section>
  </div>
  <section class="panel"><div class="panel-head"><h2>Past champions</h2></div>
    ${champs.length ? `<div class="trophies">${champs.slice().reverse().map(m => `<a class="trophy" href="#/championships?m=${m.key}">${trophySVG(58)}<span class="small muted">${esc(E.monthName(m.key))}</span><b>${pl(m.champion.id)}</b><span class="small faint">${m.champBy === 'average' ? `${m.champion.avg} avg` : `${m.champion.points} pts`}</span></a>`).join('')}</div>` : empty('No champion crowned yet', 'The first trophy goes out after the last night of the month.')}
  </section>
  ${counts.length ? `<section class="panel"><div class="panel-head"><h2>All-time titles</h2></div><div class="list">${counts.map(([id, list], i) => `<div class="list-row">${medal(i + 1)}<div class="grow">${who(id, { size: 30 })}</div><span class="small muted">${list.map(k => E.monthName(k, true)).join(', ')}</span><span class="val">${list.length}</span></div>`).join('')}</div></section>` : ''}`;
};
function rulesText(cfg, month) {
  const p = cfg.points;
  const hc = month ? E.usesHandicap(S.data, month) : false;
  return `Points every week by where you finish on ${month ? (hc ? 'handicap' : 'scratch') : 'the night'} series: ${p.slice(0, 5).join(', ')}… down to ${cfg.minimum} for everyone who bowls. Ties split the points. Most points at the end of the month takes the title. Tiebreakers are game wins, then total pins.`;
}
function trophySVG(s) {
  return `<svg viewBox="0 0 60 60" width="${s}" height="${s}" aria-hidden="true"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset=".5" stop-color="#F4C64E"/><stop offset="1" stop-color="#C9952A"/></linearGradient></defs>
  <path d="M18 8h24v12c0 8-5 14-12 14S18 28 18 20z" fill="url(#tg)"/><path d="M18 11h-7c0 8 3 12 8 13M42 11h7c0 8-3 12-8 13" fill="none" stroke="#F4C64E" stroke-width="3"/>
  <rect x="27" y="34" width="6" height="9" fill="#C9952A"/><rect x="19" y="43" width="22" height="7" rx="2" fill="url(#tg)"/><rect x="16" y="50" width="28" height="5" rx="2" fill="#8A6A1C"/>
  <circle cx="30" cy="19" r="5" fill="#16203A"/><circle cx="28.5" cy="17.5" r="1" fill="#F4C64E"/><circle cx="31.5" cy="17.5" r="1" fill="#F4C64E"/><circle cx="30" cy="20.5" r="1" fill="#F4C64E"/></svg>`;
}

/* ---------------- Power rankings ---------------- */
pages.power = () => {
  if (!S.nights.length) return `<div><h1 class="page-title">Power rankings</h1></div><section class="panel">${empty('Rankings drop after week 1')}</section>`;
  const { wk } = q();
  const idx = wk ? Math.min(S.nights.length - 1, Math.max(0, +wk - 1)) : S.nights.length - 1;
  const n = S.nights[idx];
  const now = powerAt(idx), prev = idx > 0 ? Object.fromEntries(powerAt(idx - 1).map(r => [r.id, r.rank])) : {};
  const comments = S.data.powerRankings?.[n.id]?.comments || {};
  return `
  <div><h1 class="page-title">Power rankings</h1><p class="page-intro">Who's actually bowling well right now. Recent form counts most: last three nights 35%, season average 25%, game wins against the field 20%, consistency 10%, trend 10%. Miss three nights in a row and you drop off until you’re back.</p></div>
  <div class="controls"><label class="field">Week<select data-qsel="wk">${S.nights.map((x, i) => `<option value="${i + 1}" ${i === idx ? 'selected' : ''}>Week ${i + 1} · ${fmtDate(x.date)}</option>`).join('')}</select></label></div>
  <section class="panel"><div class="list">
  ${now.map(r => { const was = prev[r.id]; const mv = was ? was - r.rank : 0; const recent = S.nights.slice(Math.max(0, idx - 2), idx + 1).map(x => x.byPid[r.id]?.series ?? null);
    return `<div class="power-row"><div class="power-rank">${r.rank}<small class="${mv > 0 ? 'up' : mv < 0 ? 'down' : 'faint'}">${was ? (mv ? `${mv > 0 ? '▲' : '▼'} ${Math.abs(mv)}` : '—') : 'new'}</small></div>
      <div class="power-body">${who(r.id, { size: 36 })}${comments[r.id] ? `<p class="quote">“${linkNames(comments[r.id])}”</p>` : ''}<p>${esc(autoBlurb(r, was, idx))}</p></div>
      <div class="power-score">${recent.map(v => v ?? '–').join(' · ')}<span>last 3 series${was ? ` · was ${E.ordinal(was)}` : ''}</span></div></div>`; }).join('')}
  </div></section>`;
};

/* ---------------- Records ---------------- */
pages.records = () => {
  const { tab = 'fame' } = q();
  const rec = recordsNow();
  const tabs = [['fame', 'Hall of Fame'], ['shame', 'Hall of Shame'], ['awards', 'Award archive'], ['attendance', 'Attendance']];
  let body = '';
  if (tab === 'fame' || tab === 'shame') {
    const list = rec[tab];
    body = list.length ? `<div class="rec-list">${list.map(r => `<div class="rec"><div><div class="t">${esc(r.title)}${r.custom ? ' <span class="small faint">· league award</span>' : ''}</div><div class="d">${r.date ? (E.isPeriodKey(r.date) ? E.monthName(r.date) : fmtDate(r.date, { month: 'long', day: 'numeric', year: 'numeric' })) : ''}${r.scoreline ? ` · ${linkNames(r.scoreline.replace(r.by, P(r.by).name))}` : ''}${r.detail && !r.scoreline ? ` · ${linkNames(r.detail)}` : ''}</div></div>${who(r.holder, { size: 30 })}<div class="v">${esc(r.value)}</div></div>`).join('')}</div>` : empty('The record book is blank', 'Records are set from opening night on.');
    if (!S.nights.some(n => n.rows.some(r => r.games.some(g => g?.frames))) && list.length) body += '<p class="small muted">Strike, gutter and open-frame records appear once frame-by-frame scores are logged.</p>';
  } else if (tab === 'awards') {
    body = S.nights.length ? [...S.nights].reverse().map(n => `<div style="display:flex;flex-direction:column;gap:8px;padding-bottom:14px;border-bottom:1px solid var(--line-soft)"><h3><a href="#/night/${n.date}" style="text-decoration:none">Week ${weekNo(n)} · ${fmtDate(n.date, { month: 'long', day: 'numeric' })}</a></h3><div class="awards">${awardsFor(n.idx).map(awardHTML).join('')}</div></div>`).join('') : empty('No awards handed out yet');
  } else {
    const rows = S.active.map(p => ({ id: p.id, ...S.attendance[p.id] })).sort((a, b) => b.attended - a.attended || b.streak - a.streak);
    body = `<div class="tbl"><table><thead><tr><th class="l">Bowler</th><th>Nights</th><th>Current streak</th><th>Best streak</th><th>Missed</th></tr></thead><tbody>${rows.map(r => `<tr><td class="l">${who(r.id, { size: 28 })}</td><td>${r.attended}</td><td>${r.streak}</td><td>${r.best}</td><td>${S.nights.length - r.attended}</td></tr>`).join('')}</tbody></table></div>`;
  }
  return `
  <div><h1 class="page-title">League records</h1><p class="page-intro">The permanent record book. It updates itself the moment someone beats a mark.</p></div>
  <div class="controls"><div class="seg" role="group" aria-label="Section">${tabs.map(([k, t]) => `<button data-q="tab=${k}" aria-pressed="${tab === k}">${t}</button>`).join('')}</div></div>
  <section class="panel">${body}</section>`;
};

/* ---------------- Rivalries ---------------- */
pages.rivalries = () => {
  const ids = S.active.map(p => p.id);
  if (ids.length < 2) return `<div><h1 class="page-title">Rivalries</h1></div>${empty('Need two bowlers first', 'Rivalries show up once at least two people are on the roster.')}`;
  let { a, b } = q();
  const riv = memo('riv', () => E.rivalries(S.data, S.nights, 6));
  if (!S.players[a]) a = riv[0]?.a || ids[0];
  if (!S.players[b] || b === a) b = (riv[0] && riv[0].a === a ? riv[0].b : null) || ids.find(x => x !== a);
  const h = E.headToHead(S.nights, a, b);
  const all = memo('aggAll', () => E.aggregate(S.data, S.nights));
  const A = all[a], B = all[b];
  const next = E.nextNight(S.data, new Date());
  const opts = sel => [...S.active].sort((x, y) => x.name.localeCompare(y.name)).map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  const lead = h.w > h.l ? a : h.l > h.w ? b : null;
  const card = id => `<div class="vs-card${lead === id ? ' lead' : ''}">${avatar(P(id), 84)}<h2 style="font-size:30px">${pl(id)}</h2>${P(id).nickname ? `<div class="small muted">“${esc(P(id).nickname)}”</div>` : ''}<div class="small muted">${all[id].avg ?? '—'} avg · ${S.champs.counts[id]?.length || 0} titles</div></div>`;
  const cmp = (label, va, vb, fa = v => v ?? '—', higher = true) => { const better = va == null || vb == null || va === vb ? 0 : (va > vb) === higher ? -1 : 1; return `<tr><td class="${better < 0 ? 'win' : better > 0 ? 'lose' : ''}">${fa(va)}</td><td class="mid">${label}</td><td class="${better > 0 ? 'win' : better < 0 ? 'lose' : ''}" style="text-align:left">${fa(vb)}</td></tr>`; };
  // running averages for overlay chart
  const both = S.nights.filter(n => n.byPid[a] || n.byPid[b]);
  const runner = id => { let p = 0, g = 0; return both.map(n => { const r = n.byPid[id]; if (r) { p += r.series; g += r.n; } return g ? Math.floor(p / g) : null; }); };
  return `
  <div><h1 class="page-title">Rivalries</h1><p class="page-intro">Pick any two bowlers. Every game they've bowled on the same night counts as a matchup: game 1 against game 1, and so on.</p></div>
  <div class="controls"><label class="field">Bowler<select data-qsel="a">${opts(a)}</select></label><label class="field">Opponent<select data-qsel="b">${opts(b)}</select></label></div>
  <section class="versus">${card(a)}<div class="vs-mid"><span class="vs">VS</span><span class="vs-record">${h.w}–${h.l}${h.t ? '–' + h.t : ''}</span><span class="small muted">${h.games} games</span></div>${card(b)}</section>
  ${(() => { // Win probability for any night they both bowled (Nick, Nov 4 2026)
    const ld = liveDate(), Lv = ld && liveFor(ld), liveOk = Lv && Lv.data.events.find(e => e.date === ld)?.scores?.[a] && Lv.data.events.find(e => e.date === ld)?.scores?.[b];
    const dates = [...new Set([...h.matchups.map(m => m.date), ...(liveOk ? [ld] : [])])].sort();
    if (!dates.length) return '';
    const pick = dates.includes(q().night) ? q().night : dates.at(-1);
    return `<section class="panel wp-box"><div class="panel-head"><h2>Win probability</h2><span class="small muted">${fmtDate(pick, { weekday: 'short', month: 'short', day: 'numeric' })}</span></div>
      ${dates.length > 1 ? `<div class="wp-chips">${dates.slice().reverse().map(d => `<button type="button" class="wp-chip" data-q="night=${d}" aria-pressed="${d === pick}">${d === ld && liveOk ? '● Tonight' : fmtDate(d)}</button>`).join('')}</div>` : ''}
      <div class="wp-pane">${wpBlock(pick, a, b)}</div></section>`; })()}
  ${h.games ? `
  <section class="panel"><table class="compare"><tbody>
    ${cmp('Game wins', h.w, h.l)}
    ${cmp('Average in matchups', h.aAvg, h.bAvg, v => v == null ? '—' : n1(v))}
    ${cmp('High game in the rivalry', h.aHigh?.v, h.bHigh?.v)}
    ${cmp('Largest win', h.bigWin?.v, h.bigLoss?.v, v => v == null ? '—' : `+${v}`)}
    ${cmp('Career average', A.avgExact, B.avgExact, v => v == null ? '—' : Math.floor(v))}
    ${cmp('Career high game', A.hg?.v, B.hg?.v)}
    ${cmp('Career high series', A.hs?.v, B.hs?.v)}
    ${cmp('Win % vs field', A.winPct, B.winPct, v => pct(v))}
    ${A.hasFrames && B.hasFrames ? cmp('Strike %', A.strikePct, B.strikePct, v => pct(v)) + cmp('Spare %', A.sparePct, B.sparePct, v => pct(v)) : ''}
  </tbody></table>
  <div class="list">
    <div class="list-row"><div class="grow small muted">Current streak</div><span><b>${pl(h.streak.kind === 'W' ? a : h.streak.kind === 'L' ? b : a)}</b> ${h.streak.kind === 'T' ? 'tied' : 'has won'} the last ${h.streak.len} game${h.streak.len > 1 ? 's' : ''}</span></div>
    <div class="list-row"><div class="grow small muted">Most recent matchup</div><a href="#/night/${h.matchups.at(-1).date}">${fmtDate(h.matchups.at(-1).date, { month: 'long', day: 'numeric' })}: ${h.matchups.at(-1).aSeries}–${h.matchups.at(-1).bSeries} series</a></div>
    <div class="list-row"><div class="grow small muted">Next matchup</div><span>${next ? `${esc(dayName(next.date))}, ${fmtTime(S.data.league.startTime)}` : 'Season over'}</span></div>
  </div></section>
  <div class="grid g2">
    <section class="panel"><div class="panel-head"><h2>Every matchup</h2></div><div class="tbl"><table><thead><tr><th class="l">Night</th><th>Game 1</th><th>Game 2</th><th>Game 3</th><th>Series</th></tr></thead><tbody>
      ${h.matchups.slice().reverse().map(m => `<tr><td class="l txt"><a href="#/night/${m.date}">${fmtDate(m.date)}</a></td>${m.games.map(g => `<td>${g ? `<span class="${g[0] > g[1] ? '' : 'faint'}">${g[0]}</span><span class="faint">–</span><span class="${g[1] > g[0] ? '' : 'faint'}">${g[1]}</span>` : '—'}</td>`).join('')}<td><b>${m.aSeries}–${m.bSeries}</b></td></tr>`).join('')}
    </tbody></table></div></section>
    <section class="panel"><div class="panel-head"><h2>Average race</h2></div>${lineChart({ labels: both.map(n => fmtDate(n.date)), series: [{ name: P(a).name, color: PALETTE[0], values: runner(a) }, { name: P(b).name, color: PALETTE[2], values: runner(b) }] })}<div class="chart-legend"><span><i style="background:${PALETTE[0]}"></i>${pl(a)}</span><span><i style="background:${PALETTE[2]}"></i>${pl(b)}</span></div></section>
  </div>` : `<section class="panel">${empty('These two haven’t met yet', 'The first matchup happens the first night they both bowl.')}</section>`}
  ${riv.length ? `<section class="panel"><div class="panel-head"><h2>Top rivalries</h2><span class="small muted">Closest records over the most games</span></div><div class="list">${riv.map(r => `<a class="list-row" href="#/rivalries?a=${r.a}&b=${r.b}" style="text-decoration:none"><div class="grow" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${who(r.a, { size: 26, link: false, nick: false })}<span class="faint">vs</span>${who(r.b, { size: 26, link: false, nick: false })}</div><span class="val">${r.h.w}–${r.h.l}${r.h.t ? '–' + r.h.t : ''}</span></a>`).join('')}</div></section>` : ''}`;
};

/* ================================================================== *
 * Share image for a night's results
 * ================================================================== */
function shareWhen(L) {
  const [h, m] = String(L.startTime || '').split(':').map(Number);
  return Number.isFinite(h) ? `Wednesdays · ${(h % 12) || 12}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : '';
}
async function shareNight(idx) {
  const n = S.nights[idx], L = S.data.league;
  const c = document.createElement('canvas'); c.width = SHARE_W; c.height = SHARE_H;
  try { await Promise.all(SHARE_FONTS.map(f => document.fonts.load(f))); } catch (_) {}
  const aw = awardsFor(idx).filter(a => a.key !== 'botw');
  const pick = [...aw.filter(a => a.tone !== 'shame').slice(0, 2), ...aw.filter(a => a.tone === 'shame').slice(0, 2)];
  drawResults(c.getContext('2d'), {
    league: L.name, week: weekNo(n), date: dayName(n.date), venue: L.venue, site: 'cerealbowlers.org', when: shareWhen(L),
    rows: n.rows.map(r => ({ place: r.place, name: P(r.pid).name, totals: r.totals, series: r.series })),
    awards: (pick.length ? pick : aw.slice(0, 4)).map(a => ({ name: a.name, who: P(a.winner.pid).name, why: a.winner.why || '', tone: a.tone })),
  });
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `week-${weekNo(n)}-results.png`, { type: 'image/png' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `${L.name} week ${weekNo(n)}` }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove();
}

async function copyRecap(btn, idx) {
  const text = recapText(idx);
  const done = msg => { const t = btn.textContent; btn.textContent = msg; setTimeout(() => btn.textContent = t, 2200); };
  try { await navigator.clipboard.writeText(text); done('Copied. Paste it in the group chat'); return; } catch (_) {}
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const ta = document.createElement('textarea'); ta.value = text; ta.rows = 12; ta.style.cssText = 'width:100%;margin-top:10px;font:14px var(--body);background:var(--panel-2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:10px';
  btn.closest('.controls,section,div').append(ta); ta.select(); done('Select and copy the text below');
}

/* ================================================================== *
 * Router
 * ================================================================== */
let timer = null;
function route() {
  S.purse = E.purse(S.data, S.nights, S.games?.bets || []);
  const [path] = (location.hash.slice(1) || '/').split('?');
  const parts = path.split('/').filter(Boolean);
  const key = parts[0] || 'home';
  const page = pages[key] || pages.home;
  clearInterval(timer);
  let html;
  try { html = page(decodeURIComponent(parts[1] || '')); }
  catch (e) { console.error(e); html = empty('This page hit a snag', 'Refresh to try again.'); }
  $('#app').innerHTML = html;
  $('#acct').innerHTML = ACCT.headerHTML();
  const mine = $('#sheetMine'); if (mine) { mine.hidden = !!S.apiDown; mine.href = S.me ? `#/player/${encodeURIComponent(S.me.playerId)}` : '#/login'; mine.textContent = S.me ? 'My profile' : 'Sign in'; }
  const joinBar = $('#joinBar'); if (joinBar) joinBar.hidden = !!(S.me || S.apiDown || ['join', 'login', 'me'].includes(key));
  try { ACCT.after(key); } catch (e) { console.error(e); }
  const navKey = { player: 'players', recap: 'players', night: 'standings', me: 'players', join: 'players', login: 'players' }[key] || key;
  document.querySelectorAll('.nav a, .tabbar a, .sheet a').forEach(a => {
    const k = a.getAttribute('href').slice(2) || 'home';
    if (k === navKey) { a.setAttribute('aria-current', 'page'); if (a.closest('.nav') && innerWidth > 720) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current');
  });
  { const nm = $('#navMore'); if (nm) { nm.open = false; nm.toggleAttribute('data-active', !!nm.querySelector('[aria-current]')); } }
  const more = document.querySelector('.tabbar [data-more]');
  if (more) more.toggleAttribute('data-active', !['home', 'standings', 'scores', 'talk'].includes(navKey));
  document.body.classList.remove('sheet-open');
  const title = { home: '', standings: 'Standings', players: 'Players', player: P(parts[1]).name, stats: 'Statistics', schedule: 'Schedule', night: 'Results', championships: 'Monthly Championships', power: 'Power Rankings', records: 'League Records', rivalries: 'Rivalries', cliques: 'Cliques', titles: 'Titles & Badges', recap: 'Night recap', leaderboards: 'Leaderboards', purse: 'Purse', faq: 'League Rules & FAQ', pickem: 'Pick’em', poll: S.data.poll?.title || 'League Poll', scores: 'Upload scores', talk: 'Chit Chat', betcha: 'Betcha', ideas: 'Your ideas', arcade: 'Arcade', join: 'Join', login: 'Sign in', me: 'My profile' }[key];
  document.title = `${title ? title + ' · ' : ''}${S.data.league.name}`;
  // Home: the hero comes first with only the attendance bar above it, so the ideas box (and the join bar) sit at the
  // bottom of the page; every other page keeps them at the top (Nick, Nov 25 2026).
  { const app = $('#app'), att = $('#attendBar'), ideas = $('#ideasBar');
    if (app && att && ideas && joinBar) {
      // Standings: the table comes first, so all three bars go under the page (Nick, Dec 16 2026)
      if (key === 'standings' || key === 'scores') app.after(att, joinBar, ideas);
      else if (key === 'home') { $('#sampleBar').before(att); app.after(joinBar, ideas); }
      // Signed out: one slim sign-in line up top, the rest under the page (Nick, Dec 22 2026)
      else if (!joinBar.hidden) { $('#sampleBar').before(joinBar); app.after(att, ideas); }
      else $('#sampleBar').before(ideas, att, joinBar);
    } }
  try { renderBell(); renderAttendBar(); renderIdeas(); if (key === 'home') popNewest(); } catch (e) { console.error(e); }
  fitRumble();
  if (key === 'home') timer = setInterval(() => { const el = $('#countdown'); if (el) el.textContent = miniCount(E.nextNight(S.data, new Date())); }, 1000);
}
let lastPath = null;
window.addEventListener('hashchange', () => {
  const p = location.hash.split('?')[0]; route(); if (p !== lastPath) { window.scrollTo(0, 0); lastPath = p; }
  if (/[?&]teams\b/.test(location.hash)) requestAnimationFrame(() => (document.getElementById('teamboard') || document.getElementById('teams'))?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  if (/[?&]results\b/.test(location.hash)) requestAnimationFrame(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  for (const k of ['chat', 'achievements']) if (new RegExp(`[?&]${k}\\b`).test(location.hash)) requestAnimationFrame(() => document.getElementById(k)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  if (/[?&]settle\b/.test(location.hash)) requestAnimationFrame(() => document.getElementById('settle')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  if (/[?&]betcha\b/.test(location.hash)) requestAnimationFrame(toBetcha);
});
function toBetcha() { const el = document.getElementById('betcha'); if (!el) return; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.querySelector('input')?.focus({ preventScroll: true }); }
// Tapping Betcha again when the address already ends in ?betcha doesn't change the page, so jump by hand
document.addEventListener('click', e => { const a = e.target.closest('a[href$="?betcha"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); toBetcha(); } });

document.addEventListener('click', e => {
  const b = e.target.closest('[data-q],[data-toggle-player],[data-share],[data-recap]'); if (!b) return;
  if (b.dataset.recap) { copyRecap(b, +b.dataset.recap); return; }
  if (b.dataset.q) setQ(Object.fromEntries(new URLSearchParams(b.dataset.q)));
  if (b.dataset.togglePlayer) {
    const id = b.dataset.togglePlayer; const cur = (q().players || seasonTable().slice(0, 3).map(r => r.id).join(',')).split(',').filter(Boolean);
    const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id].slice(-8);
    setQ({ players: next.join(',') || ' ' });
  }
  if (b.dataset.share) { b.disabled = true; shareNight(+b.dataset.share).finally(() => b.disabled = false); }
});
document.addEventListener('change', e => { const s = e.target.closest('[data-qsel]'); if (s) setQ({ [s.dataset.qsel]: s.value }); });
// Tap any bowler name to open their profile (capture phase so it wins over the card or link around it)
function openPlink(el) { location.hash = '#/player/' + encodeURIComponent(el.dataset.pid); }
document.addEventListener('click', e => { const el = e.target.closest?.('.plink[data-pid]'); if (!el) return; e.preventDefault(); e.stopPropagation(); openPlink(el); }, true);
document.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const el = e.target.closest?.('.plink[data-pid]'); if (!el) return; e.preventDefault(); e.stopPropagation(); openPlink(el); }, true);
// Win probability scrubbing: tap or drag anywhere on the chart (Nick, Nov 4 2026)
function wpScrub(svg, clientX) {
  const pts = JSON.parse(svg.dataset.wppts || '[]'); if (!pts.length) return;
  const [W, L, R, T, B, H, total] = svg.dataset.wpgeo.split(',').map(Number), [cA, cB] = svg.dataset.wpcol.split('|');
  const box = svg.getBoundingClientRect(), vx = (clientX - box.left) * W / box.width;
  const i = Math.max(0, Math.min(pts.length - 1, Math.round((vx - L) / ((W - L - R) / (total - 1)))));
  if (svg._wpI === i) return; svg._wpI = i;
  const q = pts[i], x = L + i * (W - L - R) / (total - 1), y = T + (100 - q.pa) * (H - T - B) / 100;
  const cur = svg.querySelector('.wp-cur'); cur.style.display = '';
  cur.querySelector('line').setAttribute('x1', x); cur.querySelector('line').setAttribute('x2', x);
  const c = cur.querySelector('circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('fill', q.pa >= 50 ? cA : cB);
  const wp = svg.closest('.wp'), pc = wp.querySelectorAll('.wp-row .wp-pct');
  if (pc.length === 2) { pc[0].textContent = q.a; pc[1].textContent = q.b; pc[0].classList.toggle('lead', q.pa >= 50); pc[1].classList.toggle('lead', q.pa < 50); }
  const ro = wp.querySelector('.wp-ro');
  if (ro) ro.innerHTML = `<b class="wp-ro-h">${esc(q.h)}</b><span class="wp-ro-s">Series score: <b>${esc(wp.dataset.na || '')} ${q.sa}</b> · <b>${esc(wp.dataset.nb || '')} ${q.sb}</b></span>`;
}
let wpDrag = null;
document.addEventListener('pointerdown', e => { const svg = e.target.closest?.('svg.wp-chart[data-wppts]'); if (!svg) return; wpDrag = svg; wpScrub(svg, e.clientX); });
document.addEventListener('pointermove', e => { const svg = wpDrag || (e.pointerType === 'mouse' && e.target.closest?.('svg.wp-chart[data-wppts]')); if (svg) wpScrub(svg, e.clientX); });
document.addEventListener('pointerup', () => { wpDrag = null; });
document.addEventListener('pointercancel', () => { wpDrag = null; });
const tip = $('#tip');
document.addEventListener('pointerover', e => { const t = e.target.closest?.('[data-tip]'); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; });
document.addEventListener('pointermove', e => { if (!tip.hidden) { tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY - 36) + 'px'; } });

/* ================================================================== *
 * Accounts
 * ================================================================== */
async function reload() { await load(); route(); }
const ACCT = installAccount({ S, pages, esc, avatar, empty, reload, colorOf });
installNudge({ S, esc, avatar, P, reload, colorOf });
installGames({ S, E, pages, esc, avatar, who, pl, linkNames, empty, fmtDate, fmtTime, P, matches, route });
installTalk({ S, E, pages, esc, avatar, who, pl, linkNames, empty, fmtDate, P, route, load });
installAttend({ S, E, esc, avatar, who, pl, linkNames, fmtDate, fmtTime, P, route });
installPoll({ S, pages, esc, empty, linkNames, route });
installIdeas({ S, esc, pages, empty });
installArcade({ S, esc, pages, P });
installAthletes({ S, esc, pages, who, avatar, P, empty, emblemHTML, titleHTML });
installSheets({ S, E, pages, esc, empty, who, pl, avatar, fmtDate, P, route, load });
installSnap({ S, esc, route });
installReact({ S, esc, pl, P, linkNames, route });
installRecap({ S, E, pages, esc, avatar, pl, P, empty, fmtDate, weekNo, awardsFor });
installCliques({ S, pages, esc, avatar, who, pl, linkNames, empty, P, route });
installTitles({ S, pages, esc, avatar, pl, P, fmtDate, route, reload, openBadge });
installLeagues({ S, pages, esc, pl, P, fmtDate, route, empty });
document.addEventListener('click', e => { if (!e.target.closest('[data-fact]')) return; S.fact = randomFact(S.fact); const f = $('#fact'); if (f) f.textContent = S.fact; });

/* ================================================================== *
 * Boot
 * ================================================================== */
Promise.all([load(), fetchMe().then(u => { S.me = u; })]).then(() => {
  const L = S.data.league;
  $('#logoName').textContent = L.name; $('#footLeague').textContent = `${L.name} · ${S.season?.name || ''}`;
  $('#sampleBar').hidden = !S.sample;
  const tk = document.getElementById('ticker'); if (tk) tk.innerHTML = tickerHTML();
  const next = E.nextNight(S.data, new Date());
  if (next) $('#topNext').innerHTML = next.live ? '<b>Bowling now</b>' : `Next: <b>${fmtDate(next.date, { weekday: 'short', month: 'short', day: 'numeric' })}</b>`;
  // My home league (Nick, Dec 17 2026): opening the site with no page picked goes to the league the bowler chose (localStorage cb_home)
  try { const h = localStorage.getItem('cb_home'); if ((h === 'clt' || h === 'both') && (!location.hash || location.hash === '#/' || location.hash === '#')) history.replaceState(null, '', '#/' + h); } catch {}
  lastPath = location.hash.split('?')[0];
  route(); snapLink();
  try { installShowtime({ S }); installTeamDraw({ S, P, colorOf, fetchGames, route, leader: leaderId }); installHype({ S }); } catch (e) { console.error(e); }
}).catch(err => {
  console.error(err);
  $('#app').innerHTML = empty('The league data didn’t load', 'Refresh the page to try again.');
});

// Game-day banner: shrink "RUMBOOOW…L!" until it fits the box on one line (Nick, Oct 28 2026)
function fitRumble() {
  for (const el of document.querySelectorAll('.rumble-word')) {
    el.style.fontSize = '';
    const room = el.parentElement.clientWidth;
    if (el.scrollWidth > room) el.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(el).fontSize) * room / el.scrollWidth * 0.98)}px`;
  }
}
document.fonts?.ready.then(fitRumble);
addEventListener('resize', () => requestAnimationFrame(fitRumble));
