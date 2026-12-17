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
function unlockCard(u, meId) {
  const { S, esc, pl, fmtDate } = C, got = meId && S.unlocks[meId]?.[u.key];
  const have = S.active.filter(p => S.unlocks[p.id]?.[u.key]);
  return `<div class="tt-card${!meId || got ? '' : ' locked'}"><span class="emb big ${u.g === 'shame' ? 'shame ' : ''}lvU"><i>${u.icon}</i></span>
    <div class="tt-body"><b>${esc(u.name)}</b><p>${esc(u.desc)}</p>
    ${got ? `<p class="tt-got">Unlocked${got.date ? ` ${fmtDate(got.date, { month: 'short', day: 'numeric' })}` : ''}${got.detail ? ` · ${esc(got.detail)}` : ''}</p>` : ''}
    ${have.length ? `<details><summary>${have.length} bowler${have.length === 1 ? ' has' : 's have'} it</summary><p>${have.map(p => pl(p.id)).join(', ')}</p></details>` : '<p class="tt-none">Nobody has it yet</p>'}</div></div>`;
}
function page() {
  const { S, esc, avatar, P } = C, meId = S.me?.playerId, me = S.me?.profile || {}, earned = S.achievements[meId] || {};
  const p = meId && { ...P(meId), emblem: me.emblem, titleBadge: me.titleBadge, showcase: me.showcase };
  const mine = BADGES.filter(b => earned[b.key]).map(b => ({ b, l: badgeLevel(b.key, earned[b.key]) })).sort((x, y) => y.l.level - x.l.level || y.l.n - x.l.n);
  const done = UNLOCKS.filter(u => S.unlocks[meId]?.[u.key]).length;
  const ladder = k => badgeSteps(k).map((n, i) => `<span class="lv-chip lv${i + 1}">${LEVELS[i]} <b>${n}</b></span>`).join('');
  return `<div><h1 class="page-title">Titles &amp; Emblems</h1><p class="page-intro">Wear one emblem and one title next to your name on your profile and in the standings.</p></div>
  ${p ? `<section class="panel tt-me"><div class="panel-head"><h2>You in the standings</h2><span class="small muted">${done} of ${UNLOCKS.length} unlocked</span></div>
    <div class="tt-prev"><span class="who-cell">${avatar(p, 44)}<span style="min-width:0"><span class="nm-row"><span class="nm">${esc(p.name)}</span>${emblemHTML(p)}</span>${titleHTML(p)}</span></span></div>
    <div class="controls"><a class="btn primary" href="#/me?wear">Change title or emblem</a></div></section>`
    : S.apiDown ? '' : '<section class="panel"><p class="muted"><a href="#/login">Sign in</a> to see what you’ve unlocked and pick what to wear.</p></section>'}
  <section class="panel"><div class="panel-head"><h2>Badge levels</h2></div><p class="small muted">Every badge levels up the more you earn it.</p>
    <div class="lv-row">${ladder('turkey')}</div><p class="small muted">Strike! counts every strike, so it climbs higher:</p><div class="lv-row">${ladder('firstStrike')}</div>
    ${mine.length ? `<div class="tt-grid">${mine.map(({ b, l }) => `<div class="tt-card"><span class="emb big ${lvCls(b, earned[b.key])}"><i>${esc(b.icon)}</i></span><div class="tt-body"><b>${esc(b.name)}</b>
      <p>${l.name ? l.name + ' · ' : ''}${l.n}${b.unit ? ` ${b.unit}` : '×'}${l.next ? ` · ${l.next.at - l.n} to ${l.next.name}` : ' · top level'}</p></div></div>`).join('')}</div>` : ''}</section>
  ${GROUPS.map(([g, t]) => `<section class="panel"><div class="panel-head"><h2>${t}</h2></div><div class="tt-grid">${UNLOCKS.filter(u => u.g === g).map(u => unlockCard(u, meId)).join('')}</div></section>`).join('')}`;
}
export function installTitles(ctx) {
  C = ctx; C.pages.titles = page;
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; });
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
