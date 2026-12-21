// Cliques (N8's ask via Nick, Dec 16 2026): small groups you're either in or you're not.
// Who gets in (made customizable by Nick, Dec 16 2026):
//   rules  — everyone who meets them is in, worked out from the scores (clique-rules.js): badges, high game, average, nights, hand...
//   invite — no rules; the founder picks who gets asked; they're in once they say yes.
// Either way the founder is always in, can let someone in without the rules, and can keep someone out.
// House cliques live in league.json `cliques.house`; bowler-made ones on the account server (/api/games -> cliques).
import { api } from './account.js';
import { BADGES, aggregate } from './engine.js';
import { KINDS, HANDS, MAX_RULES, cleanRules, rulesText, passes } from './clique-rules.js';

let C; // { S, pages, esc, avatar, who, pl, linkNames, empty, P, route }
export const CLIQUE_ICONS = ['🎳', '🦃', '🔟', '👑', '🔥', '💎', '💀', '🐍', '🥣', '🥛', '🍺', '🤫'];
const statsFor = period => { const { S } = C, k = 'cq' + period; return (S.cache ??= {})[k] ??= aggregate(S.data, period === 'season' ? S.seasonNights : S.nights); };
const qualifies = r => { const st = statsFor(r.period); return C.S.active.filter(p => passes(r, st[p.id], C.S.achievements[p.id], p)).map(p => p.id); };

export function allCliques() {
  const { S } = C, me = S.me?.playerId;
  const house = (S.data.cliques?.house || []).map(c => ({ ...c, house: true, rules: cleanRules(c.rules || { list: [{ k: 'badge', b: c.badge }] }) })).filter(c => c.rules);
  return [...house, ...(S.games?.cliques || [])].map(c => {
    const out = c.out || [];
    const members = [...new Set([...(c.founder ? [c.founder] : []), ...(c.rules ? qualifies(c.rules) : []), ...(c.members || [])])].filter(id => S.players[id] && !out.includes(id));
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
  const list = allCliques().filter(c => c.rules && c.rules.list.some(x => x.k === 'badge' && x.b === key) && (c.rules.match === 'any' || c.rules.list.length === 1)); if (!list.length) return '';
  return `<div class="cq-badge">${list.map(c => `<a href="#/cliques/${C.esc(c.id)}">${C.esc(c.icon)} This badge gets you into <b>${C.esc(c.name)}</b> ›</a>`).join('')}</div>`;
}
/* Bell: an invite stays lit until you answer it */
export function cliqueFeed() {
  return (C.S.games?.cliques || []).filter(c => c.invitedAt).map(c => ({ id: `cq${c.id}-${c.invitedAt}`, at: c.invitedAt, from: c.founder, kind: 'clique', personal: true, pending: true,
    link: `#/cliques/${c.id}`, text: `${C.P(c.founder).name} wants you in ${c.name}. In or out?` }));
}

function card(c, focus) {
  const { S, esc, avatar, P, pl } = C, me = S.me?.playerId, n = c.members.length;
  const out = S.active.filter(p => !c.members.includes(p.id) && p.id !== me).sort((x, y) => x.name.localeCompare(y.name));
  const opts = (list, first) => `<option value="">${first}</option>${list.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}`;
  const askable = out.filter(p => p.claimed && !(c.invited || []).includes(p.id));
  const kickable = c.members.filter(id => id !== me && P(id).claimed).map(P);
  const stamp = !me ? '' : c.mine ? '<span class="cq-stamp in">You’re in</span>' : c.invitedAt ? '<span class="cq-stamp ask">You’re invited</span>' : '<span class="cq-stamp out">Not you</span>';
  return `<section class="panel cq${c.mine ? ' mine' : ''}${focus ? ' focus' : ''}" id="cq-${esc(c.id)}">
    <div class="cq-top"><span class="cq-icon" aria-hidden="true">${esc(c.icon)}</span><div class="cq-name"><h2>${esc(c.name)}</h2>${c.motto ? `<p>${C.linkNames(c.motto)}</p>` : ''}</div>${stamp}</div>
    <p class="cq-door">${c.rules ? `<b>To get in:</b> ${esc(rulesText(c.rules))}.${c.house ? ' No exceptions.' : ''}` : '<b>Invite only.</b> The founder decides.'}${c.founder ? ` Started by ${pl(c.founder)}.` : ''}</p>
    ${n ? `<div class="cq-who">${c.members.map(id => `<a href="#/player/${esc(id)}">${avatar(P(id), 38)}<span>${esc(P(id).name)}</span></a>`).join('')}</div>` : '<p class="small muted">Nobody’s in yet.</p>'}
    <p class="small muted">${n} in, ${Math.max(0, S.active.length - n)} not in.</p>
    ${c.invitedAt ? `<div class="cq-row"><button type="button" class="btn primary" data-cq="join" data-id="${c.id}">I’m in</button><button type="button" class="btn" data-cq="decline" data-id="${c.id}">Pass</button></div>` : ''}
    ${c.mine && out.length && !S.apiDown ? `<details class="cq-more"><summary class="btn primary">Flex on someone</summary>
      <form class="talk-form" data-cq-flex><select class="txt" name="to" required aria-label="Who isn’t in">${opts(out, 'Who’s not in?')}</select>
        <textarea class="txt" name="msg" maxlength="300" rows="2" required aria-label="What to say">${esc(`${c.icon} ${c.name}: members only. You’re not on the list.`)}</textarea>
        <button class="btn primary" type="submit">Post it in Chit Chat</button></form></details>` : ''}
    ${c.boss ? `<details class="cq-more"${openBoss === c.id ? ' open' : ''} data-cq-boss="${c.id}"><summary class="btn">Manage</summary>
      <form class="talk-form" data-cq-invite="${c.id}"><div class="talk-row"><select class="txt" name="to" required aria-label="Invite">${opts(askable, 'Let someone in')}</select><button class="btn primary" type="submit">Invite</button></div></form>
      ${(c.invited || []).length ? `<p class="small muted">Waiting on ${c.invited.map(id => pl(id)).join(', ')}.</p>` : ''}
      ${kickable.length ? `<form class="talk-form" data-cq-kick="${c.id}"><div class="talk-row"><select class="txt" name="to" required aria-label="Kick out">${opts(kickable, 'Keep someone out')}</select><button class="btn" type="submit">Kick</button></div></form>` : ''}
      ${(c.kicked || []).length ? `<p class="small muted">Kicked out:</p><div class="cq-row">${c.kicked.map(id => `<button type="button" class="btn small" data-cq="unkick" data-id="${c.id}" data-pid="${esc(id)}">Undo ${esc(P(id).name)}</button>`).join('')}</div>` : ''}
      <div class="cq-row cq-gap"><button type="button" class="btn small" data-cq="edit" data-id="${c.id}">Edit name, look or who gets in</button></div></details>` : ''}
    ${c.mine && !c.house && !c.boss ? `<div class="cq-row"><button type="button" class="btn small" data-cq="leave" data-id="${c.id}">Leave</button></div>` : ''}
    ${c.passed && c.rules && !c.mine ? `<div class="cq-row"><button type="button" class="btn small" data-cq="join" data-id="${c.id}">Put me back on the list</button></div>` : ''}
    ${!c.house && (c.boss || (me && me === S.data.league?.commissioner)) ? `<div class="cq-row"><button type="button" class="btn small" data-cq="delete" data-id="${c.id}">Shut it down</button></div>` : ''}
  </section>`;
}

// The form keeps what you've picked in `draft`, so a page refresh on a live night doesn't wipe it
const blank = () => ({ id: null, name: '', icon: CLIQUE_ICONS[0], motto: '', door: 'invite', invites: [], match: 'all', period: 'all', list: [{ k: 'badge', b: 'turkey', n: 1 }] });
let draft = blank(), openBoss = null;
const draftRules = () => draft.door === 'rules' ? cleanRules(draft) : null;
function ruleRow(x, i) {
  const { esc } = C, sel = (a, b) => a === b ? ' selected' : '';
  const num = (min, max) => `<input class="txt" type="number" inputmode="numeric" data-r="n" min="${min}" max="${max}" value="${esc(x.n)}" aria-label="Number" required>`;
  const val = x.k === 'badge' ? `<select class="txt" data-r="b" aria-label="Badge">${BADGES.map(b => `<option value="${b.key}"${sel(b.key, x.b)}>${esc(b.name)}</option>`).join('')}</select><label class="cq-times">${num(1, 500)}<span>time${+x.n === 1 ? '' : 's'}</span></label>`
    : x.k === 'hand' ? `<select class="txt" data-r="v" aria-label="Hand">${HANDS.map(h => `<option${sel(h, x.v)}>${h}</option>`).join('')}</select>` : num(KINDS[x.k][2], KINDS[x.k][3]);
  return `<div class="cq-rule" data-i="${i}"><div class="cq-rule-top"><select class="txt" data-r="k" aria-label="Rule ${i + 1}"><option value="badge"${sel('badge', x.k)}>Has the badge</option>${Object.entries(KINDS).map(([k, v]) => `<option value="${k}"${sel(k, x.k)}>${v[0]}</option>`).join('')}<option value="hand"${sel('hand', x.k)}>Throws</option></select>${draft.list.length > 1 ? '<button type="button" class="cq-x" data-cq-rule="del" aria-label="Remove this rule">×</button>' : ''}</div><div class="cq-rule-val">${val}</div></div>`;
}
function previewHTML() {
  const r = draftRules(); if (!r) return 'Fill in the numbers to see who gets in.';
  const ids = qualifies(r), me = C.S.me.playerId, own = ids.includes(me);
  const others = ids.filter(id => id !== me).map(id => C.P(id).name);
  return `<b>Right now that’s ${ids.length} of ${C.S.active.length}:</b> ${others.length ? C.esc(others.join(', ')) + (own ? ', and you' : '') : own ? 'just you' : 'nobody'}.${own ? '' : ' You don’t meet it, but you’re in anyway since you run it.'}`;
}
function rulesHTML() {
  // Freeform cliques (N8 via Nick, Dec 21 2026: "let me create the clique, make it invite only and name it"): pick who gets asked right here
  if (draft.door !== 'rules') { if (draft.id) return '<p class="small muted">You pick who gets asked. Invite more from the clique’s card.</p>';
    const me = C.S.me?.playerId, list = C.S.active.filter(p => p.claimed && p.id !== me).sort((a, b) => a.name.localeCompare(b.name));
    return `<p class="small muted">Tap who to invite (you can add more later). They’re in once they say yes.</p><div class="cq-picks">${list.map(p => `<button type="button" data-cq-pick="${C.esc(p.id)}" aria-pressed="${draft.invites.includes(p.id)}">${C.avatar(p, 24)}<span>${C.esc(p.name)}</span></button>`).join('')}</div>`; }
  const seg = (k, list) => `<div class="cq-seg" role="group">${list.map(([v, t]) => `<button type="button" data-cq-set="${k}:${v}" aria-pressed="${draft[k] === v}">${t}</button>`).join('')}</div>`;
  return `${draft.list.length > 1 ? seg('match', [['all', 'Has to meet all'], ['any', 'Any one will do']]) : ''}
    ${draft.list.map(ruleRow).join('')}
    ${draft.list.length < MAX_RULES ? '<button type="button" class="btn small cq-add" data-cq-rule="add">+ Add a rule</button>' : ''}
    ${draft.list.some(x => x.k in KINDS) ? seg('period', [['all', 'All-time scores'], ['season', 'This season only']]) : ''}
    <p class="cq-preview" aria-live="polite">${previewHTML()}</p>
    <p class="small muted">It updates itself from the scores. You can still let someone in or keep someone out.</p>`;
}
function newForm() {
  const { S, esc } = C;
  if (S.apiDown) return '';
  if (!S.me) return `<section class="panel"><div class="panel-head"><h2>Start a clique</h2></div><p class="muted"><a href="#/login">Sign in</a> to start your own.</p></section>`;
  return `<section class="panel" id="cq-new"><div class="panel-head"><h2>${draft.id ? 'Edit clique' : 'Start a clique'}</h2></div>
    <form class="talk-form" data-cq-new>
      <input class="txt" name="name" maxlength="28" required placeholder="Name it" aria-label="Clique name" value="${esc(draft.name)}">
      <div class="cq-icons" role="radiogroup" aria-label="Icon">${CLIQUE_ICONS.map(x => `<label><input type="radio" name="icon" value="${x}"${x === draft.icon ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div>
      <input class="txt" name="motto" maxlength="80" placeholder="Motto (optional)" aria-label="Motto" value="${esc(draft.motto)}">
      <label class="cq-lbl">Who gets in?<select class="txt" name="door"><option value="invite">Only people I invite</option><option value="rules"${draft.door === 'rules' ? ' selected' : ''}>Anyone who meets my rules</option></select></label>
      <div data-cq-rules>${rulesHTML()}</div>
      <div class="cq-row"><button class="btn primary" type="submit">${draft.id ? 'Save changes' : 'Start it'}</button>${draft.id ? '<button type="button" class="btn" data-cq-cancel>Cancel</button>' : ''}</div></form>
    <p class="small muted">Everyone can see every clique, its rules and who’s in it.</p></section>`;
}
const redrawRules = () => { const el = document.querySelector('[data-cq-rules]'); if (el) el.innerHTML = rulesHTML(); };

function page(id) {
  const all = allCliques(), hit = id && all.find(c => String(c.id) === id);
  const list = [...all].sort((a, b) => (b === hit) - (a === hit) || !!b.invitedAt - !!a.invitedAt || b.mine - a.mine || a.members.length - b.members.length);
  return `<div><h1 class="page-title">Cliques</h1><p class="page-intro">Small groups. You’re in or you’re not.</p>${C.S.me && !C.S.apiDown ? '<a class="btn primary" href="#/cliques" data-cq-start>+ Start your own clique</a>' : ''}</div>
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
    if (e.target.closest('[data-cq-start]')) { e.preventDefault(); document.getElementById('cq-new')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.querySelector('[data-cq-new] [name=name]')?.focus({ preventScroll: true }); return; }
    const pk = e.target.closest('[data-cq-pick]'); if (pk) { const id = pk.dataset.cqPick; draft.invites = draft.invites.includes(id) ? draft.invites.filter(x => x !== id) : [...draft.invites, id]; pk.setAttribute('aria-pressed', draft.invites.includes(id)); return; }
    const b = e.target.closest('[data-cq]'); if (!b) return;
    const { cq, id, pid } = b.dataset;
    if (cq === 'edit') {
      const c = allCliques().find(x => x.id === +id); if (!c) return;
      draft = { ...blank(), id: c.id, name: c.name, icon: c.icon, motto: c.motto || '', ...(c.rules && { door: 'rules', ...structuredClone(c.rules) }) };
      C.route(); document.getElementById('cq-new')?.scrollIntoView({ block: 'start' }); return;
    }
    const ask = { leave: 'Leave this clique?', delete: 'Shut this clique down for good?' }[cq];
    if (ask && !confirm(ask)) return;
    run(() => cq === 'delete' ? api(`/clique/${id}`, { method: 'DELETE' }) : api(`/clique/${id}/${cq}`, { method: 'POST', body: { pid } }), b);
  });
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-cq-rule]'), st = e.target.closest('[data-cq-set]');
    if (r) { if (r.dataset.cqRule === 'add') draft.list.push({ k: 'hg', n: KINDS.hg[4] }); else draft.list.splice(+r.closest('[data-i]').dataset.i, 1); redrawRules(); }
    else if (st) { const [k, v] = st.dataset.cqSet.split(':'); draft[k] = v; redrawRules(); }
    else if (e.target.closest('[data-cq-cancel]')) { draft = blank(); C.route(); }
  });
  document.addEventListener('toggle', e => { const d = e.target.closest?.('[data-cq-boss]'); if (d) { const id = +d.dataset.cqBoss; if (d.open) openBoss = id; else if (openBoss === id && d.isConnected) openBoss = null; } }, true);
  document.addEventListener('input', e => {
    const f = e.target.closest?.('[data-cq-new]'); if (!f) return;
    const t = e.target, row = t.closest('[data-i]');
    if (!row) { draft[t.name] = t.value; if (t.name === 'door') redrawRules(); return; }
    const x = draft.list[+row.dataset.i], k = t.dataset.r;
    if (k === 'k') { draft.list[+row.dataset.i] = t.value === 'badge' ? { k: 'badge', b: 'turkey', n: 1 } : t.value === 'hand' ? { k: 'hand', v: 'Left' } : { k: t.value, n: KINDS[t.value][4] }; redrawRules(); return; }
    x[k] = k === 'n' ? (t.value === '' ? '' : +t.value) : t.value;
    const p = f.querySelector('.cq-preview'); if (p) p.innerHTML = previewHTML();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-cq-new],[data-cq-invite],[data-cq-kick],[data-cq-flex]'); if (!f) return;
    e.preventDefault(); const btn = f.querySelector('button[type=submit]'), v = k => f.elements.namedItem(k)?.value || '';
    if (f.matches('[data-cq-new]')) {
      const rules = draftRules(); if (draft.door === 'rules' && !rules) { btn.disabled = false; alert('Check the numbers in your rules.'); return; }
      const sent = draft, body = { name: draft.name, icon: draft.icon, motto: draft.motto, rules, ...(!rules && !draft.id && { invites: draft.invites }) };
      draft = blank();
      if (await run(() => api(sent.id ? `/clique/${sent.id}/edit` : '/clique', { method: 'POST', body }), btn)) scrollTo(0, 0); else draft = sent;
    }
    else if (f.matches('[data-cq-kick]')) run(() => api(`/clique/${f.dataset.cqKick}/kick`, { method: 'POST', body: { pid: v('to') } }), btn);
    else if (f.matches('[data-cq-invite]')) run(() => api(`/clique/${f.dataset.cqInvite}/invite`, { method: 'POST', body: { pid: v('to') } }), btn);
    else if (await run(() => api('/post', { method: 'POST', body: { msg: v('msg'), to: v('to') } }), btn)) location.hash = '#/talk?chat';
  });
}
