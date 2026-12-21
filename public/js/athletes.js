// Cereal Athletes (Nick, Dec 21 2026): everything for it is built behind "Coming Soon" in the More sheet (#/soon) until it launches.
// The plan lives in Nick's notes: one profile per person, a board per event, an overall rank; golf first, pulled from 18Birdies.
let C;
const SPORTS = [['⛳', 'Golf'], ['🎳', 'Bowling'], ['🏓', 'Ping pong'], ['🥒', 'Pickleball'], ['🏋️', 'Lifting'], ['⏱️', 'The mile'], ['🏃', '40-yard dash'], ['🏀', 'Free throws']];
function page() {
  return `<div><h1 class="page-title">Coming Soon</h1><p class="page-intro">Something bigger than bowling is cooking.</p></div>
  <section class="panel soon">
    <p class="soon-kicker">Cereal Bowlers presents</p>
    <h2 class="soon-name">Cereal Athletes</h2>
    <p class="soon-line">Every sport the crew plays, one ranking. You only get ranked in what you actually do, so skipping something never hurts you.</p>
    <div class="soon-sports">${SPORTS.map(([i, n]) => `<span><b aria-hidden="true">${i}</b>${C.esc(n)}</span>`).join('')}</div>
    <p class="soon-line small muted">Golf is first. Not open yet.</p>
  </section>`;
}
export function installAthletes(ctx) { C = ctx; C.pages.soon = page; }
