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
const ORIG = ['completeBreakfast', 'bowlOfWeek', 'milkRun'];
const BADGE_GROUPS = [['Skill badges', b => b.tone !== 'shame' && !ORIG.includes(b.key)], ['Cereal Bowlers originals', b => ORIG.includes(b.key)], ['Hall of Shame', b => b.tone === 'shame']];
// An emblem is called by the achievement that unlocks it (Nick, Dec 17 2026: Divorced = Marriage Counselor, Unlicensed)
const featName = em => (badge(em.feat) || unlock(em.feat))?.name || em.name;
// Which bucket an emblem goes in: its badge's group, or its title's group (Hall of Shame shared)
const embBucket = em => { const b = badge(em.feat); if (b) return BADGE_GROUPS.find(([, f]) => f(b))[0]; const u = unlock(em.feat); return u?.g === 'shame' ? 'Hall of Shame' : (GROUPS.find(([g]) => g === u?.g)?.[1] || 'More'); };
const tl = (u, pid) => titleLevel(u, pid && C.S.unlocks[pid]?.[u.key]);
// Collection, rebuilt Dec 21 2026 (Nick: "the unlocked and locked titles page looks shotty and not great to maneuver").
// One component for #/titles and profiles: a Titles | Emblems switch, then All / Unlocked / Locked and a category row,
// so nothing is listed twice. Titles are wide cards (banner, what it takes, level pips, progress bar); emblems a 3-across grid.
// Unlocked come first in each category, highest level first; locked ones keep their art, grayed, with a lock.
const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const pips = l => `<span class="pips" aria-label="${l ? LEVELS[l - 1] : 'Locked'}">${LEVELS.map((n, i) => `<i class="${i < l ? 'lv' + (i + 1) : ''}"></i>`).join('')}</span>`;
const bar = (lv, show) => { if (!show) return ''; const nx = lv.next, pct = nx ? Math.min(100, Math.round(lv.n / nx.at * 100)) : 100;
  return `<span class="pbar"><span style="width:${pct}%"></span></span><span class="ptxt">${nx ? `${lv.n.toLocaleString()} / ${nx.at.toLocaleString()} <em>to ${nx.name}</em>` : '<em>Maxed out</em>'}</span>`; };
// Every emblem a bowler could wear: picture/lettered emblems, then badge emblems
function emblemItems(pid) {
  const { S } = C, e = (pid && S.achievements[pid]) || {};
  const pics = EMBLEMS.map(em => { const f = pid && flair(pid, em.key), b = badge(em.feat), u = !b && unlock(em.feat);
    const lv = b ? badgeLevel(b.key, e[b.key]) : tl(u, pid);
    return { key: em.key, bucket: embBucket(em), name: em.text || em.live ? em.name : featName(em), level: f ? f.level : 0, lv,
      attr: b ? `data-badge="${C.esc(pid || '')}:${b.key}"` : `data-unlock="${C.esc(pid || '')}:${em.feat}"`,
      art: on => em.img ? imgEmb(em.img, on ? f.cls : 'lv1', true) : txtEmb(on ? f.txt : (em.text || '#'), em.sub, on ? f.cls : 'lv1', true) }; });
  const bs = BADGES.map(b => { const got = e[b.key], lv = badgeLevel(b.key, got);
    return { key: b.key, bucket: BADGE_GROUPS.find(([, f]) => f(b))[0], name: b.name, level: got ? lv.level : 0, lv, attr: `data-badge="${C.esc(pid || '')}:${b.key}"`,
      art: on => `<span class="emb big ${on ? lvCls(b, got) : b.tone === 'shame' ? 'shame lv1' : 'lv1'}"><i>${C.esc(b.icon || '')}</i></span>` }; });
  return [...pics, ...bs];
}
const EMB_GROUPS = () => [...BADGE_GROUPS.map(([t]) => t), ...GROUPS.filter(([g]) => g !== 'shame').map(([, t]) => t), 'More'];
export function collectionHTML(pid) {
  const { S, esc } = C, mine = pid && pid === S.me?.playerId, tab = S.armTab === 'emblems' ? 'emblems' : 'titles', show = pid ? (S.armShow || 'got') : 'all';
  const un = (pid && S.unlocks[pid]) || {};
  const tItems = UNLOCKS.map(u => { const lv = tl(u, pid); return { u, lv, level: lv.level, grp: u.g }; });
  const eItems = emblemItems(pid);
  const tGot = tItems.filter(x => x.level).length, eGot = eItems.filter(x => x.level).length;
  const groups = tab === 'titles' ? GROUPS.map(([g, t]) => [g, t]) : EMB_GROUPS().map(t => [t, t]);
  const items = tab === 'titles' ? tItems : eItems.map(x => ({ ...x, grp: x.bucket }));
  const grp = groups.some(([g]) => g === S.armGrp) ? S.armGrp : 'all';
  const keep = x => (show === 'all' || (show === 'got' ? x.level : !x.level)) && (grp === 'all' || x.grp === grp);
  const sort = list => [...list].sort((a, b) => b.level - a.level || (b.lv.n / (b.lv.next?.at || 1)) - (a.lv.n / (a.lv.next?.at || 1)));
  const count = g => { const l = items.filter(x => x.grp === g); return pid ? `${l.filter(x => x.level).length}/${l.length}` : l.length; };
  const chip = (attr, label, on, n = '') => `<button type="button" data-arm="${attr}" aria-pressed="${on}">${esc(label)}${n !== '' ? ` <b>${n}</b>` : ''}</button>`;
  const tCard = ({ u, lv, level }) => `<button type="button" class="tc2${pid && !level ? ' locked' : ''}" data-unlock="${esc(pid || '')}:${u.key}">
      <span class="tc2-ban">${plate({ key: u.key, level: pid ? level : 1, text: u.name })}${pid && !level ? LOCK : ''}</span>
      <span class="tc2-row"><span class="tc2-desc">${esc(u.desc)}</span>${pid && level && !u.once ? pips(level) : ''}</span>
      ${pid && level && !u.once ? `<span class="tc2-prog">${bar(lv, true)}</span>` : ''}</button>`;
  const eCard = x => `<button type="button" class="ec2${pid && !x.level ? ' locked' : ''}" ${x.attr}><span class="ec2-art">${x.art(pid ? !!x.level : true)}${pid && !x.level ? LOCK : ''}</span>
      <b>${esc(x.name)}</b>${pid ? (x.level ? pips(x.level) + (x.lv.n > 1 ? `<em>×${x.lv.n.toLocaleString()}</em>` : '') : `<small>${x.lv.n ? `${x.lv.n} / ${x.lv.next.at}` : 'Locked'}</small>`) : ''}</button>`;
  const draw = tab === 'titles' ? tCard : eCard, wrap = tab === 'titles' ? 'tc2-list' : 'ec2-grid';
  const body = (grp === 'all' ? groups : groups.filter(([g]) => g === grp)).map(([g, t]) => { const l = sort(items.filter(x => x.grp === g && keep(x))); if (!l.length) return '';
    return `<div class="arm-sec">${grp === 'all' ? `<h3>${esc(t)} <span>${count(g)}</span></h3>` : ''}<div class="${wrap}">${l.map(draw).join('')}</div></div>`; }).join('');
  const me = mine ? (() => { const p = C.P(pid); return `<div class="arm-me"><span class="who-cell">${C.avatar(p, 40)}<span style="min-width:0"><span class="nm-row"><span class="nm">${esc(p.name)}</span>${emblemHTML(p)}</span>${titleHTML(p) || '<span class="small muted">No title on</span>'}</span></span><a class="btn primary" href="#/me">Change</a></div>`; })() : '';
  return `<div class="arm">${me}
    <div class="arm-seg" role="tablist">${[['titles', 'Titles', tGot, UNLOCKS.length], ['emblems', 'Emblems', eGot, eItems.length]].map(([k, t, n, of]) => `<button type="button" role="tab" data-arm="tab:${k}" aria-selected="${tab === k}"><span>${t}</span>${pid ? `<b>${n}<i>/${of}</i></b><span class="seg-bar"><span style="width:${Math.round(n / of * 100)}%"></span></span>` : `<b>${of}</b>`}</button>`).join('')}</div>
    ${pid ? `<div class="arm-show">${[['all', 'All'], ['got', 'Unlocked'], ['locked', 'Locked']].map(([k, t]) => chip('show:' + k, t, show === k)).join('')}</div>` : ''}
    <div class="arm-grp">${chip('grp:all', 'All', grp === 'all')}${groups.filter(([g]) => items.some(x => x.grp === g)).map(([g, t]) => chip('grp:' + g, t, grp === g, count(g))).join('')}</div>
    ${body || `<p class="muted arm-none">${show === 'got' ? 'Nothing unlocked here yet. Tap Locked to see what’s left.' : 'All unlocked here. Nice.'}</p>`}</div>`;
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
  return `<div><h1 class="page-title">Titles &amp; Emblems</h1><p class="page-intro">Tap any one to see how to get it and who has it.</p></div>
  <section class="panel">${!id && !S.apiDown ? '<p class="muted"><a href="#/login">Sign in</a> to see what you’ve unlocked.</p>' : ''}${collectionHTML(id || null)}
  ${levels}</section>`;
}
export function installTitles(ctx) {
  C = ctx; C.pages.titles = page;
  const seeHow = e => { const w = e.target.closest('[data-wearing]'); if (!w || (e.type === 'keydown' && e.key !== 'Enter')) return; e.preventDefault(); e.stopPropagation();
    const [pid, key] = w.dataset.wearing.split(':'), em = emblem(key), k = em ? em.feat : key; if (badge(k)) C.openBadge(pid, k); else openUnlock(pid, k); };
  document.addEventListener('click', seeHow, true); document.addEventListener('keydown', seeHow, true);
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; const u = e.target.closest('[data-unlock]'); if (u) openUnlock(...u.dataset.unlock.split(':'));
    const ar = e.target.closest('[data-arm]'); if (ar) { const [k, v] = ar.dataset.arm.split(':'); const S = C.S;
      if (k === 'tab') { if (S.armTab !== v) S.armGrp = 'all'; S.armTab = v; } else if (k === 'show') S.armShow = v; else S.armGrp = v;
      const arm = ar.closest('.arm'), top = arm?.getBoundingClientRect().top, y = scrollY; C.route();
      const a2 = document.querySelector('.arm'); scrollTo(0, a2 && top < 0 ? y + a2.getBoundingClientRect().top - top : y); } });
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
