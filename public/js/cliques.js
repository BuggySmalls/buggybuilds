// Cliques (N8's ask via Nick, Dec 16 2026): small groups you're either in or you're not.
// Two kinds of door:
//   badge  — everyone with that badge is in, worked out from the scores (same list as "See who" on a badge). Nobody can let you in.
//   invite — the founder picks who gets asked; they're in once they say yes.
// House cliques live in league.json `cliques.house`; bowler-made ones on the account server (/api/games -> cliques).
import { api } from './account.js';
import { BADGES } from './engine.js';

let C; // { S, pages, esc, avatar, who, pl, linkNames, empty, P, route }
export const CLIQUE_ICONS = ['🎳', '🦃', '🔟', '👑', '🔥', '💎', '💀', '🐍', '🥣', '🥛', '🍺', '🤫'];
const badgeOf = k => BADGES.find(b => b.key === k);
const holders = key => C.S.active.filter(p => C.S.achievements[p.id]?.[key]).map(p => p.id);

export function allCliques() {
  const { S } = C, me = S.me?.playerId;
  const house = (S.data.cliques?.house || []).map(c => ({ ...c, house: true }));
  return [...house, ...(S.games?.cliques || [])].filter(c => !c.badge || badgeOf(c.badge)).map(c => {
    const members = c.badge ? holders(c.badge) : (c.members || []).filter(id => S.players[id]);
    return { ...c, members, mine: !!me && members.includes(me), boss: !!me && c.founder === me };
  });
}

/* Chips on a bowler's profile */
export function profileCliques(id) {
  const list = allCliques().filter(c => c.members.includes(id)); if (!list.length) return '';
  return `<div class="aliases cq-chips"><span>Cliques</span>${list.map(c => `<a href="#/cliques/${C.esc(c.id)}">${C.esc(c.icon)} ${C.esc(c.name)}</a>`).join('')}</div>`;
}
/* Line in the badge popup, under Ryan's "See who" list */
export function badgeCliques(key) {
  const list = allCliques().filter(c => c.badge === key); if (!list.length) return '';
  return `<div class="cq-badge">${list.map(c => `<a href="#/cliques/${C.esc(c.id)}">${C.esc(c.icon)} This badge gets you into <b>${C.esc(c.name)}</b> ›</a>`).join('')}</div>`;
}
/* Bell: an invite stays lit until you answer it */
export function cliqueFeed() {
  return (C.S.games?.cliques || []).filter(c => c.invitedAt).map(c => ({ id: `cq${c.id}-${c.invitedAt}`, at: c.invitedAt, from: c.founder, kind: 'clique', personal: true, pending: true,
    link: `#/cliques/${c.id}`, text: `${C.P(c.founder).name} wants you in ${c.name}. In or out?` }));
}

function card(c, focus) {
  const { S, esc, avatar, P, pl } = C, b = c.badge && badgeOf(c.badge), me = S.me?.playerId, n = c.members.length;
  const out = S.active.filter(p => !c.members.includes(p.id) && p.id !== me).sort((x, y) => x.name.localeCompare(y.name));
  const opts = (list, first) => `<option value="">${first}</option>${list.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}`;
  const askable = out.filter(p => p.claimed && !(c.invited || []).includes(p.id));
  const stamp = !me ? '' : c.mine ? '<span class="cq-stamp in">You’re in</span>' : c.invitedAt ? '<span class="cq-stamp ask">You’re invited</span>' : '<span class="cq-stamp out">Not you</span>';
  return `<section class="panel cq${c.mine ? ' mine' : ''}${focus ? ' focus' : ''}" id="cq-${esc(c.id)}">
    <div class="cq-top"><span class="cq-icon" aria-hidden="true">${esc(c.icon)}</span><div class="cq-name"><h2>${esc(c.name)}</h2>${c.motto ? `<p>${C.linkNames(c.motto)}</p>` : ''}</div>${stamp}</div>
    <p class="cq-door">${b ? `<b>To get in:</b> ${esc(b.desc)}${/[.!?]$/.test(b.desc) ? '' : '.'} No exceptions.` : '<b>Invite only.</b> The founder decides.'}${c.founder ? ` Started by ${pl(c.founder)}.` : ''}</p>
    ${n ? `<div class="cq-who">${c.members.map(id => `<a href="#/player/${esc(id)}">${avatar(P(id), 38)}<span>${esc(P(id).name)}</span></a>`).join('')}</div>` : '<p class="small muted">Nobody’s in yet.</p>'}
    <p class="small muted">${n} in, ${Math.max(0, S.active.length - n)} not in.</p>
    ${c.invitedAt ? `<div class="cq-row"><button type="button" class="btn primary" data-cq="join" data-id="${c.id}">I’m in</button><button type="button" class="btn" data-cq="decline" data-id="${c.id}">Pass</button></div>` : ''}
    ${c.mine && out.length && !S.apiDown ? `<details class="cq-more"><summary class="btn primary">Flex on someone</summary>
      <form class="talk-form" data-cq-flex><select class="txt" name="to" required aria-label="Who isn’t in">${opts(out, 'Who’s not in?')}</select>
        <textarea class="txt" name="msg" maxlength="300" rows="2" required aria-label="What to say">${esc(`${c.icon} ${c.name}: members only. You’re not on the list.`)}</textarea>
        <button class="btn primary" type="submit">Post it in Chit Chat</button></form></details>` : ''}
    ${c.boss && !c.badge ? `<details class="cq-more"><summary class="btn">Manage</summary>
      <form class="talk-form" data-cq-invite="${c.id}"><div class="talk-row"><select class="txt" name="to" required aria-label="Invite">${opts(askable, 'Let someone in')}</select><button class="btn primary" type="submit">Invite</button></div></form>
      ${(c.invited || []).length ? `<p class="small muted">Waiting on ${c.invited.map(id => pl(id)).join(', ')}.</p>` : ''}
      ${c.members.filter(id => id !== me).length ? `<div class="cq-row">${c.members.filter(id => id !== me).map(id => `<button type="button" class="btn small" data-cq="kick" data-id="${c.id}" data-pid="${esc(id)}">Kick ${esc(P(id).name)}</button>`).join('')}</div>` : ''}</details>` : ''}
    ${c.mine && !c.badge && !c.boss ? `<div class="cq-row"><button type="button" class="btn small" data-cq="leave" data-id="${c.id}">Leave</button></div>` : ''}
    ${!c.house && (c.boss || (me && me === S.data.league?.commissioner)) ? `<div class="cq-row"><button type="button" class="btn small" data-cq="delete" data-id="${c.id}">Shut it down</button></div>` : ''}
  </section>`;
}

function newForm() {
  const { S, esc } = C;
  if (S.apiDown) return '';
  if (!S.me) return `<section class="panel"><div class="panel-head"><h2>Start a clique</h2></div><p class="muted"><a href="#/login">Sign in</a> to start your own.</p></section>`;
  const mine = BADGES.filter(b => S.achievements[S.me.playerId]?.[b.key]);
  return `<section class="panel" id="cq-new"><div class="panel-head"><h2>Start a clique</h2></div>
    <form class="talk-form" data-cq-new>
      <input class="txt" name="name" maxlength="28" required placeholder="Name it" aria-label="Clique name">
      <div class="cq-icons" role="radiogroup" aria-label="Icon">${CLIQUE_ICONS.map((x, i) => `<label><input type="radio" name="icon" value="${x}"${i ? '' : ' checked'}><span>${x}</span></label>`).join('')}</div>
      <input class="txt" name="motto" maxlength="80" placeholder="Motto (optional)" aria-label="Motto">
      <label class="cq-lbl">Who gets in?<select class="txt" name="badge"><option value="">Only people I invite</option>${mine.map(b => `<option value="${b.key}">Anyone with the ${esc(b.name)} badge</option>`).join('')}</select></label>
      <button class="btn primary" type="submit">Start it</button></form>
    <p class="small muted">Badge cliques fill themselves from the scores, and you can only start one with a badge you’ve earned. Everyone can see every clique and who’s in it.</p></section>`;
}

function page(id) {
  const all = allCliques(), hit = id && all.find(c => String(c.id) === id);
  const list = [...all].sort((a, b) => (b === hit) - (a === hit) || !!b.invitedAt - !!a.invitedAt || b.mine - a.mine || a.members.length - b.members.length);
  return `<div><h1 class="page-title">Cliques</h1><p class="page-intro">Small groups. You’re in or you’re not.</p></div>
    ${list.length ? `<div class="grid g2 cq-grid">${list.map(c => card(c, c === hit)).join('')}</div>` : C.empty('No cliques yet')}
    ${newForm()}`;
}

async function run(fn, btn) {
  if (btn) btn.disabled = true;
  try { C.S.games = await fn(); const y = scrollY; C.route(); scrollTo(0, y); return true; }
  catch (err) { if (btn) btn.disabled = false; alert(err.message); return false; }
}
export function installCliques(ctx) {
  C = ctx; C.pages.cliques = page;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cq]'); if (!b) return;
    const { cq, id, pid } = b.dataset;
    const ask = { leave: 'Leave this clique?', delete: 'Shut this clique down for good?', kick: `Kick ${pid ? C.P(pid).name : 'them'} out?` }[cq];
    if (ask && !confirm(ask)) return;
    run(() => cq === 'delete' ? api(`/clique/${id}`, { method: 'DELETE' }) : api(`/clique/${id}/${cq}`, { method: 'POST', body: { pid } }), b);
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-cq-new],[data-cq-invite],[data-cq-flex]'); if (!f) return;
    e.preventDefault(); const btn = f.querySelector('button[type=submit]'), v = k => f.elements.namedItem(k)?.value || '';
    if (f.matches('[data-cq-new]')) { if (await run(() => api('/clique', { method: 'POST', body: { name: v('name'), icon: v('icon'), motto: v('motto'), badge: v('badge') } }), btn)) scrollTo(0, 0); }
    else if (f.matches('[data-cq-invite]')) run(() => api(`/clique/${f.dataset.cqInvite}/invite`, { method: 'POST', body: { pid: v('to') } }), btn);
    else if (await run(() => api('/post', { method: 'POST', body: { msg: v('msg'), to: v('to') } }), btn)) location.hash = '#/talk?chat';
  });
}
