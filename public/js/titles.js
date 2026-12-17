// Titles & Emblems (Nick, Dec 17 2026; Ryan's ask): wear one emblem and one title next to your name on your profile and in the standings.
// Both come from a badge you've earned (its color and shimmer follow the level; the words never change) or a one-off unlock (unlocks.js).
import { UNLOCKS, GROUPS } from './unlocks.js';
import { BADGES, LEVELS, badgeLevel, badgeSteps } from './engine.js';
import { api } from './account.js';
let C;
const badge = k => BADGES.find(b => b.key === k), unlock = k => UNLOCKS.find(u => u.key === k);
export const lvCls = (b, got) => { const l = got ? badgeLevel(b.key, got).level : 0; return `${b.tone === 'shame' ? 'shame ' : ''}${l ? 'lv' + l : 'skill'}`; };
// Worn titles never say the level; only the color and shimmer change (Nick, Dec 17 2026)
// What a saved key looks like for this bowler right now, or null if they haven't earned it
function flair(pid, key) {
  const { S } = C; if (!key || key === 'none') return null;
  const b = badge(key), got = S.achievements[pid]?.[key];
  if (b) { const l = got && badgeLevel(key, got); return l?.level ? { icon: b.icon, cls: lvCls(b, got), text: b.name } : null; }
  const u = unlock(key); return u && S.unlocks[pid]?.[key] ? { icon: u.icon, cls: u.g === 'shame' ? 'shame lvU' : 'lvU', text: u.name } : null;
}
// Nothing picked yet: the first badge they chose to show off stands in as the emblem
export const emblemOf = p => flair(p.id, p.emblem || p.showcase?.[0]);
export const titleOf = p => flair(p.id, p.titleBadge);
const hex = (f, big) => `<span class="emb ${f.cls}${big ? ' big' : ''}" title="${C.esc(f.text)}"><i>${C.esc(f.icon)}</i></span>`;
export const emblemHTML = (p, big) => { const f = emblemOf(p); return f ? hex(f, big) : ''; };
export const titleHTML = p => { const f = titleOf(p); return f ? `<span class="ttl ${f.cls}">${C.esc(f.text)}</span>` : ''; };

// Edit profile: pick what to wear (Nick, Dec 17 2026: pickers moved here from the Titles page). Saves on tap, without touching the rest of the form.
const opts = () => { const { S } = C, id = S.me.playerId, e = S.achievements[id] || {};
  return [...BADGES.filter(b => e[b.key]).sort((a, b) => badgeLevel(b.key, e[b.key]).level - badgeLevel(a.key, e[a.key]).level).map(b => b.key), ...UNLOCKS.filter(u => S.unlocks[id]?.[u.key]).map(u => u.key)].map(k => [k, flair(id, k)]).filter(x => x[1]); };
export function wearHTML() {
  const { S, esc, avatar, P } = C, p = P(S.me.playerId), list = opts(), em = emblemOf(p), ti = titleOf(p);
  const cur = S.me.profile || {}, on = (slot, k) => slot === 'emblem' ? (em && k === (cur.emblem || cur.showcase?.[0])) : (ti && k === cur.titleBadge);
  const pick = (slot, label, none, draw) => `<div class="field"><span>${label}</span><div class="wear-row" role="group" aria-label="${label}"><button type="button" data-wear="${slot}:none" aria-pressed="${!(slot === 'emblem' ? em : ti)}">${none}</button>${list.map(([k, f]) => `<button type="button" data-wear="${slot}:${k}" aria-pressed="${!!on(slot, k)}" aria-label="${esc(f.text)}">${draw(f)}</button>`).join('')}</div></div>`;
  return `<div class="tt-prev"><span class="who-cell">${avatar(p, 44)}<span style="min-width:0"><span class="nm-row"><span class="nm">${esc(p.name)}</span>${emblemHTML(p)}</span>${titleHTML(p)}</span></span></div>
    ${list.length ? pick('titleBadge', 'Title', 'No title', f => `<span class="ttl ${f.cls}">${esc(f.text)}</span>`) + pick('emblem', 'Emblem', 'No emblem', f => hex(f, true)) : '<p class="small muted">Earn a badge and you can wear it here.</p>'}
    <p class="small"><a href="#/titles">See everything you can unlock</a> <span id="wearMsg" role="status"></span></p>`;
}
// Compact tiles (Nick, Dec 17 2026: what's unlocked on top, then each section with only the locked ones, small and gray). Tap any tile for the details.
const ORIG = ['completeBreakfast', 'bowlOfWeek', 'milkRun'];
const BADGE_GROUPS = [['Skill badges', b => b.tone !== 'shame' && !ORIG.includes(b.key)], ['Cereal Bowlers originals', b => ORIG.includes(b.key)], ['Hall of Shame', b => b.tone === 'shame']];
const tile = (attr, cls, icon, name, { n = '', locked = false } = {}) => `<button type="button" class="tile${locked ? ' locked' : ''}" ${attr}${locked ? ` aria-label="${C.esc(name)}, locked"` : ''}><span class="emb ${cls}"><i>${C.esc(icon || '')}</i></span><b>${C.esc(name)}</b>${n ? `<em>${n}</em>` : ''}</button>`;
const badgeTile = (b, pid) => { const got = C.S.achievements[pid]?.[b.key], l = badgeLevel(b.key, got);
  return tile(`data-badge="${C.esc(pid)}:${b.key}"`, got ? lvCls(b, got) : b.tone === 'shame' ? 'shame lv1' : 'lv1', b.icon, b.name, { locked: !got, n: got ? `×${l.n}` : '' }); };
const unlockPill = (u, pid) => { const off = !!pid && !C.S.unlocks[pid]?.[u.key]; return `<button type="button" data-unlock="${C.esc(pid || '')}:${u.key}"${off ? ` aria-label="${C.esc(u.name)}, locked"` : ''}><span class="ttl ${off ? 'off' : `${u.g === 'shame' ? 'shame ' : ''}lvU`}">${C.esc(u.name)}</span></button>`; };
export function collectionHTML(pid, { titles = true } = {}) {
  const { S, esc } = C, e = S.achievements[pid] || {}, un = S.unlocks[pid] || {}, lv = b => badgeLevel(b.key, e[b.key]);
  const got = BADGES.filter(b => e[b.key]).sort((a, b) => lv(b).level - lv(a).level || lv(b).n - lv(a).n), mine = UNLOCKS.filter(u => un[u.key]);
  const shelf = (t, n, of, body, none) => `<div class="shelf"><h3>${t} <span>${n} of ${of}</span></h3>${n ? body : `<p class="small muted">${none}</p>`}</div>`;
  // every section lists all of it: unlocked in color next to the gray locked ones (Nick, Dec 17 2026)
  const section = (t, all, have, draw, cls = 'tiles') => `<div class="shelf"><h3>${t} <span>${all.filter(have).length} of ${all.length}</span></h3><div class="${cls}">${[...all.filter(have), ...all.filter(x => !have(x))].map(draw).join('')}</div></div>`;
  return `<div class="coll">${shelf('Unlocked badges', got.length, BADGES.length, `<div class="tiles">${got.map(b => badgeTile(b, pid)).join('')}</div>`, 'No badges yet')}
    ${shelf('Unlocked titles', mine.length, UNLOCKS.length, `<div class="pills">${mine.map(u => unlockPill(u, pid)).join('')}</div>`, 'No titles yet')}
    ${pid === S.me?.playerId ? '<div><a class="btn primary" href="#/me">Change what you’re wearing</a></div>' : ''}
    <h2 class="coll-h">All of them</h2>
    ${BADGE_GROUPS.map(([t, f]) => { const all = BADGES.filter(f); return section(t, all, b => !!e[b.key], b => badgeTile(b, pid)); }).join('')}
    ${titles ? GROUPS.map(([g, t]) => { const all = UNLOCKS.filter(u => u.g === g); return section(`Titles: ${t.toLowerCase()}`, all, u => !!un[u.key], u => unlockPill(u, pid), 'pills'); }).join('') : `<p class="small"><a href="#/titles">See all the titles</a></p>`}</div>`;
}
// How to get one title, when this bowler got it, and who else has it
function openUnlock(pid, key) {
  const { S, esc, pl, fmtDate, P } = C, u = unlock(key); if (!u) return;
  const got = S.unlocks[pid]?.[key], have = S.active.filter(p => S.unlocks[p.id]?.[key]), mine = pid && pid === S.me?.playerId;
  let d = document.getElementById('unlockDlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'unlockDlg'; d.className = 'badge-dlg'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x],a,.plink')) d.close(); }); }
  d.innerHTML = `<div class="bd-card"><button type="button" class="bd-close" data-x aria-label="Close">×</button>
    <div class="bd-top"><span class="emb big ${u.g === 'shame' ? 'shame ' : ''}lvU"><i>${esc(u.icon)}</i></span><div style="min-width:0"><h2>${esc(u.name)}</h2><p>${esc(u.desc)}</p></div></div>
    ${pid ? `<p class="bd-sub">${mine ? 'You' : esc(P(pid).name)} · ${got ? `unlocked${got.date ? ` ${fmtDate(got.date, { month: 'short', day: 'numeric' })}` : ''}${got.detail ? ` · ${esc(got.detail)}` : ''}` : 'not unlocked yet'}</p>` : ''}
    <p class="small">${have.length ? `${have.length} bowler${have.length === 1 ? ' has' : 's have'} it: ${have.map(p => pl(p.id)).join(', ')}` : 'Nobody has it yet'}</p>
    ${mine && got ? '<a class="btn primary" href="#/me">Wear it</a>' : ''}</div>`;
  if (!d.open) d.showModal();
}
function page() {
  const { S } = C, id = S.me?.playerId;
  const ladder = k => badgeSteps(k).map((n, i) => `<span class="lv-chip lv${i + 1}">${LEVELS[i]} <b>${n}</b></span>`).join('');
  const levels = `<details class="lv-how"><summary>How badge levels work</summary><p class="small muted">Every badge levels up the more you earn it.</p><div class="lv-row">${ladder('turkey')}</div><p class="small muted">Strike! counts every strike, so it climbs higher:</p><div class="lv-row">${ladder('firstStrike')}</div></details>`;
  return `<div><h1 class="page-title">Titles &amp; Badges</h1><p class="page-intro">Tap any of them to see how to get it and who has it.</p></div>
  <section class="panel">${id ? `${collectionHTML(id)}` : `${S.apiDown ? '' : '<p class="muted"><a href="#/login">Sign in</a> to see what you’ve unlocked.</p>'}<div class="coll">${GROUPS.map(([g, t]) => `<div class="shelf"><h3>${t}</h3><div class="pills">${UNLOCKS.filter(u => u.g === g).map(u => unlockPill(u)).join('')}</div></div>`).join('')}</div>`}
  ${levels}</section>`;
}
export function installTitles(ctx) {
  C = ctx; C.pages.titles = page;
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; const u = e.target.closest('[data-unlock]'); if (u) openUnlock(...u.dataset.unlock.split(':')); });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-wear]'); if (!b || !C.S.me) return;
    const [slot, key] = b.dataset.wear.split(':'), box = b.closest('#wearBox'); b.disabled = true;
    try {
      const r = await api('/wear', { method: 'POST', body: { [slot]: key } }), p = C.S.players[r.user.playerId];
      C.S.me = r.user; if (p) p[slot] = r.user.profile[slot];
      if (box) { const at = [...box.querySelectorAll('.wear-row')].map(x => x.scrollLeft); box.innerHTML = wearHTML(); box.querySelectorAll('.wear-row').forEach((x, i) => x.scrollLeft = at[i]); box.querySelector(`[data-wear="${slot}:${key}"]`)?.focus({ preventScroll: true }); document.getElementById('wearMsg').textContent = 'Saved.'; }
    } catch (err) { b.disabled = false; alert(err.message); }
  });
}
