// Cereal Athletes (Nick, Dec 21 2026): everything for it is built behind "Coming Soon" in the More sheet (#/soon) until it launches.
// The plan lives in Nick's notes: one profile per person, a board per event, an overall rank; golf first, pulled from 18Birdies.
import { api } from './account.js';
let C;
// Feat suggestion box (Nick, Dec 21 2026): "leave a suggestion box for feats to track on the player cards".
// Goes through the same /api/idea pipeline (ntfy push + Nick's "See all ideas" list), tagged FEAT_TAG.
const FEAT_TAG = 'Cereal Athletes feat: ';
let featSent = 0;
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
    <p class="feat-sub">What should the player cards track? Stats, records, bragging rights, anything. Nick reads every one.</p>
    ${featSent ? `<p class="feat-ok"><b>Got it!</b> ${featSent > 1 ? featSent + ' feats sent. ' : ''}Send another if you’ve got more.</p>` : ''}
    <form class="feat-form" data-feat-form>
      <textarea name="msg" maxlength="400" rows="3" placeholder="${esc(EXAMPLES)}" required></textarea>
      ${S.me ? '' : '<input name="name" maxlength="40" placeholder="Your name (optional)" autocomplete="off">'}
      <div class="feat-row"><button type="submit" class="id-btn">Send it</button><span class="id-err" role="alert"></span></div>
    </form>
  </section>`;
}
export function installAthletes(ctx) {
  C = ctx; C.pages.soon = page;
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-feat-form]'); if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    const msg = f.elements.namedItem('msg').value.trim();
    try {
      await api('/idea', { method: 'POST', body: { msg: FEAT_TAG + msg, name: f.elements.namedItem('name')?.value || '' } });
      featSent++;
      const box = document.getElementById('featBox'); if (box) box.outerHTML = featBox();
    } catch (err) { btn.disabled = false; f.querySelector('.id-err').textContent = err.message; }
  });
}
