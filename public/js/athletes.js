// Cereal Athletes (Nick, Dec 21 2026): everything for it is built behind "Coming Soon" in the More sheet (#/soon) until it launches.
// The plan lives in Nick's notes: one profile per person, a board per event, an overall rank; golf first, pulled from 18Birdies.
import { api } from './account.js';
let C;
// Feat suggestion box (Nick, Dec 21 2026): "leave a suggestion box for feats to track on the player cards".
// Goes through the same /api/idea pipeline (ntfy push + Nick's "See all ideas" list), tagged FEAT_TAG.
const FEAT_TAG = 'Cereal Athletes feat: ';
let featSent = 0, feats = null, featsAt = 0;
// Pitched feats show on the page right away (Nick, Dec 21 2026); he clears any with ✕ (POST /api/feat/:id/clear).
const EXAMPLES = 'Longest drive, fewest putts in a round, most ping pong wins in a row, fastest mile…';
const SPORTS = [['⛳', 'Golf'], ['🎳', 'Bowling'], ['🏓', 'Ping pong'], ['🥒', 'Pickleball'], ['🏋️', 'Lifting'], ['⏱️', 'The mile'], ['🏃', '40-yard dash'], ['🏀', 'Free throws']];
function page() {
  return `<div><h1 class="page-title">Coming Soon</h1><p class="page-intro">Something bigger than bowling is cooking.</p></div>
  <section class="panel soon">
    <p class="soon-kicker">Cereal Bowlers presents</p>
    <h2 class="soon-name">Cereal Athletes</h2>
    <p class="soon-line">Every sport the crew plays, one ranking. You only get ranked in what you actually do, so skipping something never hurts you.</p>
    <div class="soon-sports">${SPORTS.map(([i, n]) => `<span><b aria-hidden="true">${i}</b>${C.esc(n)}</span>`).join('')}</div>
    <p class="soon-line small muted">Golf is first. Not open yet.</p>
  </section>
  ${featBox()}`;
}
function featBox() {
  const { S, esc } = C;
  return `<section class="panel feat-box" id="featBox">
    <h2 class="feat-h">💡 Pitch a feat</h2>
    <p class="feat-sub">What should the player cards track? Stats, records, bragging rights, anything. Pitches show up below for everyone to see.</p>
    ${featSent ? `<p class="feat-ok"><b>Got it!</b> ${featSent > 1 ? featSent + ' feats sent. ' : ''}Send another if you’ve got more.</p>` : ''}
    <form class="feat-form" data-feat-form>
      <textarea name="msg" maxlength="400" rows="3" placeholder="${esc(EXAMPLES)}" required></textarea>
      ${S.me ? '' : '<input name="name" maxlength="40" placeholder="Your name (optional)" autocomplete="off">'}
      <div class="feat-row"><button type="submit" class="id-btn">Send it</button><span class="id-err" role="alert"></span></div>
    </form>
    <div class="feat-list" id="featList">${featListHTML()}</div>
  </section>`;
}
function featListHTML() {
  const { S, esc } = C;
  if (!feats || Date.now() - featsAt > 30e3) loadFeats();
  if (!feats) return '<p class="feat-empty">Loading pitches…</p>';
  if (!feats.length) return '<p class="feat-empty">No pitches yet. Be the first.</p>';
  const boss = S.me && S.me.playerId === S.data.league?.commissioner;
  const when = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `<h3 class="feat-lh">Pitched so far (${feats.length})</h3>` + feats.map(f => `<div class="feat-item">
    <p>${esc(f.msg)}</p><span>${C.linkNames ? C.linkNames(esc(f.name || 'Anonymous')) : esc(f.name || 'Anonymous')} · ${when(f.at)}${f.status && f.status !== 'Got it' ? ` · <b>${esc(f.status)}</b>` : ''}</span>
    ${f.reply ? `<p class="feat-reply">Nick: ${esc(f.reply)}</p>` : ''}
    ${boss ? `<button type="button" class="feat-x" data-feat-clear="${f.id}" title="Clear this pitch" aria-label="Clear this pitch">✕</button>` : ''}
  </div>`).join('');
}
let loading = false;
async function loadFeats() {
  if (loading) return; loading = true;
  try { feats = await api('/feats'); featsAt = Date.now(); } catch { feats = feats || []; featsAt = Date.now(); }
  loading = false;
  const el = document.getElementById('featList'); if (el) el.innerHTML = featListHTML();
}
export function installAthletes(ctx) {
  C = ctx; C.pages.soon = page;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-feat-clear]'); if (!b) return;
    if (!confirm('Clear this pitch from the page?')) return;
    b.disabled = true;
    try { await api('/feat/' + b.dataset.featClear + '/clear', { method: 'POST', body: {} }); feats = (feats || []).filter(f => f.id !== +b.dataset.featClear); }
    catch (err) { b.disabled = false; alert(err.message); return; }
    const el = document.getElementById('featList'); if (el) el.innerHTML = featListHTML();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-feat-form]'); if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    const msg = f.elements.namedItem('msg').value.trim();
    try {
      await api('/idea', { method: 'POST', body: { msg: FEAT_TAG + msg, name: f.elements.namedItem('name')?.value || '' } });
      featSent++; feats = null;
      const box = document.getElementById('featBox'); if (box) box.outerHTML = featBox();
    } catch (err) { btn.disabled = false; f.querySelector('.id-err').textContent = err.message; }
  });
}
