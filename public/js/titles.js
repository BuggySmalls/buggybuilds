// Titles & Emblems (Nick, Dec 17 2026; Ryan's ask): wear one emblem and one title next to your name on your profile and in the standings.
// Both come from a badge you've earned (its color and shimmer follow the level; the words never change) or, for titles, a feat (unlocks.js). Emblems and titles are separate things.
// Every title is an engraved metal nameplate: the metal is its level, plus one small engraved mark (title-art.js, drawn by the artists).
import { UNLOCKS, GROUPS, titleLevel } from './unlocks.js';
import ART from './title-art.js';
import BANNERS from './title-banners.js';
import { EMBLEMS, emblem } from './emblems.js';
import { BADGES, LEVELS, badgeLevel, badgeSteps } from './engine.js';
import { api } from './account.js';
let C;
const badge = k => BADGES.find(b => b.key === k), unlock = k => UNLOCKS.find(u => u.key === k);
export const lvCls = (b, got) => { const l = got ? badgeLevel(b.key, got).level : 0; return `${b.tone === 'shame' ? 'shame ' : ''}${l ? 'lv' + l : 'skill'}`; };
// Worn titles never say the level; only the color and shimmer change (Nick, Dec 17 2026)
// What a saved key looks like for this bowler right now, or null if they haven't earned it
function flair(pid, key) {
  const { S } = C; if (!key || key === 'none') return null;
  const em = emblem(key); if (em) { const f = flair(pid, em.feat); return f?.level ? { key, img: em.img, txt: em.text || (em.live && liveN(pid, em)), sub: em.sub, level: f.level, cls: `lv${f.level}`, text: f.text } : null; }
  const b = badge(key), got = S.achievements[pid]?.[key];
  if (b) { const l = got && badgeLevel(key, got); return l?.level ? { key, icon: b.icon, cls: lvCls(b, got), level: l.level, text: b.name } : null; }
  const u = unlock(key), t = u && titleLevel(u, S.unlocks[pid]?.[key]); return t?.level ? { key, level: t.level, text: u.name } : null;
}
// Nothing picked yet: the first badge they chose to show off stands in as the emblem
export const emblemOf = p => { const f = flair(p.id, p.emblem || p.showcase?.[0]); return f?.icon || f?.img || f?.txt ? f : null; };
export const titleOf = p => flair(p.id, p.titleBadge);
// Live emblems show the bowler's running count (every strike, every Turkey)
const liveN = (pid, em) => { const g = C.S.achievements[pid]?.[em.live]; return String(g ? g.n ?? g.count : 0); };
// Lettered emblems: white bubble letters on the level's metal
const txtEmb = (txt, sub, cls, big, text = '') => `<span class="emb bub ${cls}${big ? ' big' : ''}"${text ? ` title="${C.esc(text)}"` : ''}><i>${C.esc(txt)}</i>${sub ? `<small>${C.esc(sub)}</small>` : ''}</span>`;
// Picture emblems sit on their level's metal; Diamond (level 5) gets the diamond-crusted frame (Nick, Dec 17 2026)
const imgEmb = (img, cls, big, text = '') => `<span class="emb pic ${cls}${big ? ' big' : ''}"${text ? ` title="${C.esc(text)}"` : ''}><img src="img/emblems/${img}.png" alt="" loading="lazy">${/lv5/.test(cls) ? '<img class="dframe" src="img/emblems/diamond-frame.png" alt="">' : ''}</span>`;
const hex = (f, big) => f.txt ? txtEmb(f.txt, f.sub, f.cls, big, f.text) : f.img ? imgEmb(f.img, f.cls, big, f.text) : `<span class="emb ${f.cls}${big ? ' big' : ''}" title="${C.esc(f.text)}"><i>${C.esc(f.icon)}</i></span>`;
// Worn emblem/title: tap to see how that bowler got it (Nick, Dec 17 2026), even inside a row that links to their profile
const wearing = (p, f, html) => html.replace(/^<span class="/, `<span data-wearing="${C.esc(p.id)}:${f.key}" role="button" tabindex="0" class="tap `);
export const emblemHTML = (p, big) => { const f = emblemOf(p); return f ? wearing(p, f, hex(f, big)) : ''; };
export const titleHTML = p => { const f = titleOf(p); return f ? wearing(p, f, plate(f)) : ''; };
// level 0 = still locked: an unpolished outline
export function plate({ key, level, text }) {
  const bn = BANNERS[key]; if (bn) return `<span class="ttl tban ${level ? 'lv' + level : 'off'}${bn.full ? ' full' : ''}${bn.ink ? ' ink' : ''}${bn.small ? ' sm' : ''}" style="--b1:${bn.bg[0]};--b2:${bn.bg[1]};--bf:${bn.font.replace(/"/g, "'")}${bn.glow ? `;--glow:${bn.glow}` : ''}${bn.full ? `;--bimg:url(/img/titles/${bn.full})` : ''}">${bn.full ? '' : `<img src="img/titles/${bn.img}.png" alt="" loading="lazy">`}<span>${C.esc(text)}</span>${bn.tag ? `<b class="ttag">${C.esc(bn.tag)}</b>` : ''}</span>`;
  const a = ART[key], t = a?.type || {}, st = [t.weight && `font-weight:${t.weight}`, t.track && `letter-spacing:${t.track}em`, t.upper && 'text-transform:uppercase'].filter(Boolean).join(';');
  return `<span class="ttl ${level ? 'lv' + level : 'off'}${a ? ' art' : ''}"${st ? ` style="${st}"` : ''}>${a?.etch ? `<svg class="et" viewBox="0 0 160 40" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">${a.etch}</svg>` : ''}${a ? `<svg class="mk" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a.mark}</svg>` : ''}<span>${C.esc(text)}</span></span>`;
}

// Edit profile: pick what to wear (Nick, Dec 17 2026: pickers moved here from the Titles page). Saves on tap, without touching the rest of the form.
const opts = () => { const { S } = C, id = S.me.playerId, e = S.achievements[id] || {};
  return [...EMBLEMS, ...BADGES.filter(b => e[b.key]), ...UNLOCKS].map(k => [k.key, flair(id, k.key)]).filter(x => x[1]).sort((a, b) => b[1].level - a[1].level); };
export function wearHTML() {
  const { S, esc, avatar, P } = C, p = P(S.me.playerId), list = opts(), em = emblemOf(p), ti = titleOf(p);
  const cur = S.me.profile || {}, on = (slot, k) => slot === 'emblem' ? (em && k === (cur.emblem || cur.showcase?.[0])) : (ti && k === cur.titleBadge);
  const pick = (slot, label, none, draw, list) => `<div class="field"><span>${label}</span><div class="wear-row" role="group" aria-label="${label}"><button type="button" data-wear="${slot}:none" aria-pressed="${!(slot === 'emblem' ? em : ti)}">${none}</button>${list.map(([k, f]) => `<button type="button" data-wear="${slot}:${k}" aria-pressed="${!!on(slot, k)}" aria-label="${esc(f.text)}">${draw(f)}</button>`).join('')}</div></div>`;
  return `<div class="tt-prev"><span class="who-cell">${avatar(p, 44)}<span style="min-width:0"><span class="nm-row"><span class="nm">${esc(p.name)}</span>${emblemHTML(p)}</span>${titleHTML(p)}</span></span></div>
    ${list.length ? pick('titleBadge', 'Title', 'No title', plate, [...list.filter(x => !x[1].icon && !x[1].img && !x[1].txt), ...list.filter(x => x[1].icon)]) + pick('emblem', 'Emblem', 'No emblem', f => hex(f, true), [...list.filter(x => x[1].img || x[1].txt), ...list.filter(x => x[1].icon)]) : '<p class="small muted">Earn a badge and you can wear it here.</p>'}
    <p class="small"><a href="#/titles">See everything you can unlock</a> <span id="wearMsg" role="status"></span></p>`;
}
// Compact tiles (Nick, Dec 17 2026: what's unlocked on top, then each section with only the locked ones, small and gray). Tap any tile for the details.
const ORIG = ['completeBreakfast', 'bowlOfWeek', 'milkRun'];
const BADGE_GROUPS = [['Skill badges', b => b.tone !== 'shame' && !ORIG.includes(b.key)], ['Cereal Bowlers originals', b => ORIG.includes(b.key)], ['Hall of Shame', b => b.tone === 'shame']];
const tile = (attr, cls, icon, name, { n = '', locked = false } = {}) => `<button type="button" class="tile${locked ? ' locked' : ''}" ${attr}${locked ? ` aria-label="${C.esc(name)}, locked"` : ''}><span class="emb ${cls}"><i>${C.esc(icon || '')}</i></span><b>${C.esc(name)}</b>${n ? `<em>${n}</em>` : ''}</button>`;
const badgeTile = (b, pid) => { const got = C.S.achievements[pid]?.[b.key], l = badgeLevel(b.key, got);
  return tile(`data-badge="${C.esc(pid)}:${b.key}"`, got ? lvCls(b, got) : b.tone === 'shame' ? 'shame lv1' : 'lv1', b.icon, b.name, { locked: !got, n: got ? `×${l.n}` : '' }); };
// Emblem tiles open the feat that unlocks them
const embTile = (em, pid) => { const f = pid && flair(pid, em.key), b = badge(em.feat), attr = b ? `data-badge="${C.esc(pid || '')}:${b.key}"` : `data-unlock="${C.esc(pid || '')}:${em.feat}"`;
  const nm = featName(em);
  return `<button type="button" class="tile${f ? '' : ' locked'}" ${attr}${f ? '' : ` aria-label="${C.esc(nm)}, locked"`}>${em.img ? imgEmb(em.img, f ? f.cls : 'lv1', false) : txtEmb(f ? f.txt : (em.text || '#'), em.sub, f ? f.cls : 'lv1', false)}<b>${C.esc(em.text || em.live ? em.name : nm)}</b></button>`; };
// An emblem is called by the achievement that unlocks it (Nick, Dec 17 2026: Divorced = Marriage Counselor, Unlicensed)
const featName = em => (badge(em.feat) || unlock(em.feat))?.name || em.name;
// Which bucket an emblem goes in: its badge's group, or its title's group (Hall of Shame shared)
const embBucket = em => { const b = badge(em.feat); if (b) return BADGE_GROUPS.find(([, f]) => f(b))[0]; const u = unlock(em.feat); return u?.g === 'shame' ? 'Hall of Shame' : (GROUPS.find(([g]) => g === u?.g)?.[1] || 'More'); };
const tl = (u, pid) => titleLevel(u, pid && C.S.unlocks[pid]?.[u.key]);
const unlockPill = (u, pid) => { const l = tl(u, pid).level; return `<button type="button" data-unlock="${C.esc(pid || '')}:${u.key}"${pid && !l ? ` aria-label="${C.esc(u.name)}, locked"` : ''}>${plate({ key: u.key, level: pid ? l : 1, text: u.name })}</button>`; };
export function collectionHTML(pid, { titles = true } = {}) {
  const { S, esc } = C, e = S.achievements[pid] || {}, un = S.unlocks[pid] || {}, lv = b => badgeLevel(b.key, e[b.key]);
  const got = BADGES.filter(b => e[b.key]).sort((a, b) => lv(b).level - lv(a).level || lv(b).n - lv(a).n), myEm = EMBLEMS.filter(em => flair(pid, em.key)), mine = UNLOCKS.filter(u => un[u.key]).sort((a, b) => tl(b, pid).level - tl(a, pid).level);
  const shelf = (t, n, of, body, none) => `<div class="shelf"><h3>${t} <span>${n} of ${of}</span></h3>${n ? body : `<p class="small muted">${none}</p>`}</div>`;
  // every section lists all of it: unlocked in color next to the gray locked ones (Nick, Dec 17 2026)
  const section = (t, all, have, draw, cls = 'tiles') => `<div class="shelf"><h3>${t} <span>${all.filter(have).length} of ${all.length}</span></h3><div class="${cls}">${[...all.filter(have), ...all.filter(x => !have(x))].map(draw).join('')}</div></div>`;
  return `<div class="coll">${shelf('Unlocked emblems', got.length + myEm.length, BADGES.length + EMBLEMS.length, `<div class="tiles">${myEm.map(em => embTile(em, pid)).join('')}${got.map(b => badgeTile(b, pid)).join('')}</div>`, 'No emblems yet')}
    ${shelf('Unlocked titles', mine.length, UNLOCKS.length, `<div class="pills">${mine.map(u => unlockPill(u, pid)).join('')}</div>`, 'No titles yet')}
    ${pid === S.me?.playerId ? '<div><a class="btn primary" href="#/me">Change what you’re wearing</a></div>' : ''}
    <h2 class="coll-h">Emblems</h2>
    ${[...BADGE_GROUPS.map(([t, f]) => [t, BADGES.filter(f)]), ...GROUPS.filter(([g]) => g !== 'shame').map(([, t]) => [t, []])].map(([t, bs]) => {
      const ems = EMBLEMS.filter(em => embBucket(em) === t), n = bs.filter(b => e[b.key]).length + ems.filter(em => flair(pid, em.key)).length, all = bs.length + ems.length;
      if (!all) return '';
      const tiles = [...ems.filter(em => flair(pid, em.key)).map(em => embTile(em, pid)), ...bs.filter(b => e[b.key]).map(b => badgeTile(b, pid)), ...ems.filter(em => !flair(pid, em.key)).map(em => embTile(em, pid)), ...bs.filter(b => !e[b.key]).map(b => badgeTile(b, pid))];
      return `<div class="shelf"><h3>${t} <span>${n} of ${all}</span></h3><div class="tiles">${tiles.join('')}</div></div>`; }).join('')}
    ${titles ? `<h2 class="coll-h">Titles</h2>${titleBoard(pid)}` : `<p class="small"><a href="#/titles">See all the titles</a></p>`}</div>`;
}
// Titles board (Nick, Dec 17 2026: "titles need a new way to be displayed", MW2-style): a tab per group, then each title as a wide
// banner with what it takes and how far along you are. Unlocked first.
function titleBoard(pid) {
  const { S, esc } = C, un = pid ? S.unlocks[pid] || {} : {}, tab = GROUPS.some(([g]) => g === S.ttab) ? S.ttab : GROUPS[0][0];
  const card = u => { const l = tl(u, pid), got = un[u.key], nx = l.next;
    return `<button type="button" class="tcard${pid && !l.level ? ' locked' : ''}" data-unlock="${esc(pid || '')}:${u.key}">${plate({ key: u.key, level: pid ? l.level : 1, text: u.name })}<span class="tc-desc">${esc(u.desc)}</span>${pid ? `<span class="tc-prog">${got ? (nx ? `${LEVELS[l.level - 1]} · ${got.n} of ${nx.at} to ${nx.name}` : `${LEVELS[l.level - 1]} · maxed`) : 'Locked'}</span>` : ''}</button>`; };
  return `<div class="ttabs" role="tablist">${GROUPS.map(([g, t]) => { const all = UNLOCKS.filter(u => u.g === g), n = all.filter(u => un[u.key]).length;
      return `<button type="button" role="tab" data-ttab="${g}" aria-selected="${g === tab}">${esc(t)}${pid ? ` <b>${n}/${all.length}</b>` : ''}</button>`; }).join('')}</div>
    <div class="tboard">${[...UNLOCKS.filter(u => u.g === tab && un[u.key]).sort((a, b) => tl(b, pid).level - tl(a, pid).level), ...UNLOCKS.filter(u => u.g === tab && !un[u.key])].map(card).join('')}</div>`;
}
// How to get one title, when this bowler got it, and who else has it
function openUnlock(pid, key) {
  const { S, esc, pl, fmtDate, P } = C, u = unlock(key); if (!u) return;
  const got = S.unlocks[pid]?.[key], have = S.active.filter(p => S.unlocks[p.id]?.[key]), mine = pid && pid === S.me?.playerId;
  let d = document.getElementById('unlockDlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'unlockDlg'; d.className = 'badge-dlg'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x],a,.plink')) d.close(); }); }
  const l = titleLevel(u, got), num = v => v.toLocaleString(), best = have.map(p => ({ p, l: titleLevel(u, S.unlocks[p.id][key]) })).sort((a, b) => b.l.level - a.l.level || b.l.n - a.l.n);
  d.innerHTML = `<div class="bd-card"><button type="button" class="bd-close" data-x aria-label="Close">×</button>
    <div class="tt-top">${plate({ key, level: pid ? l.level : 1, text: u.name })}<p>${esc(u.desc)}</p></div>
    <p class="bd-tier">${u.once ? 'Once only' : u.unit || u.key === 'basementDweller' ? 'Running total' : u.steps[0] > 1 ? 'Common' : u.steps[4] === 10 ? 'Rare' : 'Regular'}</p>
    ${u.once ? '' : `<div class="lv-row">${u.steps.map((s, i) => `<span class="lv-chip lv${i + 1}${l.level > i ? '' : ' off'}">${LEVELS[i]} <b>${num(s)}</b></span>`).join('')}</div>`}
    ${pid ? `<p class="bd-sub">${mine ? 'You' : esc(P(pid).name)} · ${got ? (u.unit ? `${num(got.n)} ${u.unit}` : u.once ? 'unlocked' : `${got.n} time${got.n === 1 ? '' : 's'}`) : 'not unlocked yet'}${got?.date ? ` · first ${fmtDate(got.date, { month: 'short', day: 'numeric' })}` : ''}${got?.detail ? ` · ${esc(got.detail)}` : ''}</p>` : ''}
    <p class="small">${best.length ? `${best.length} bowler${best.length === 1 ? ' has' : 's have'} it: ${best.map(x => pl(x.p.id) + (u.once || u.unit || x.l.n < 2 ? '' : ` ×${x.l.n}`)).join(', ')}` : 'Nobody has it yet'}</p>
    ${mine && got ? '<a class="btn primary" href="#/me">Wear it</a>' : ''}</div>`;
  if (!d.open) d.showModal();
}
function page() {
  const { S } = C, id = S.me?.playerId;
  const ladder = k => badgeSteps(k).map((n, i) => `<span class="lv-chip lv${i + 1}">${LEVELS[i]} <b>${n}</b></span>`).join('');
  const levels = `<details class="lv-how"><summary>How levels work</summary><p class="small muted">Badges and titles both level up the more you earn them. The name stays the same; the metal changes. Regular:</p><div class="lv-row">${ladder('turkey')}</div><p class="small muted">Rare:</p><div class="lv-row">${ladder('hambone')}</div><p class="small muted">Legendary badges, like Perfect Game, go straight to Diamond.</p><p class="small muted">Strike! counts every strike, so it climbs higher:</p><div class="lv-row">${ladder('firstStrike')}</div><p class="small muted">Titles: tap one to see its own levels. The harder the feat, the fewer times you need it.</p></details>`;
  return `<div><h1 class="page-title">Titles &amp; Badges</h1><p class="page-intro">Tap any of them to see how to get it and who has it.</p></div>
  <section class="panel">${id ? `${collectionHTML(id)}` : `${S.apiDown ? '' : '<p class="muted"><a href="#/login">Sign in</a> to see what you’ve unlocked.</p>'}<div class="coll">${titleBoard(null)}</div>`}
  ${levels}</section>`;
}
export function installTitles(ctx) {
  C = ctx; C.pages.titles = page;
  const seeHow = e => { const w = e.target.closest('[data-wearing]'); if (!w || (e.type === 'keydown' && e.key !== 'Enter')) return; e.preventDefault(); e.stopPropagation();
    const [pid, key] = w.dataset.wearing.split(':'), em = emblem(key), k = em ? em.feat : key; if (badge(k)) C.openBadge(pid, k); else openUnlock(pid, k); };
  document.addEventListener('click', seeHow, true); document.addEventListener('keydown', seeHow, true);
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; const u = e.target.closest('[data-unlock]'); if (u) openUnlock(...u.dataset.unlock.split(':'));
    const tb = e.target.closest('[data-ttab]'); if (tb) { C.S.ttab = tb.dataset.ttab; const y = scrollY; C.route(); scrollTo(0, y); } });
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
