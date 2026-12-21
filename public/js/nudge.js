// "HEY <NAME>!" card at the top of the home page for any signed-in bowler with no photo (Nick, Dec 21 2026).
// One tap opens the photo picker; the card is gone once they have a picture.
import { api, squareJpeg } from './account.js';
import { pickHook } from './nudge-hooks.js';

let C, visit = null, picker = null, state = '';
function visitNo() {
  if (visit !== null) return visit;
  try { const v = localStorage.getItem('cb_hook'); visit = v === null ? Math.floor(Math.random() * 6) : +v + 1 || 0; localStorage.setItem('cb_hook', visit); } catch { visit = Math.floor(Math.random() * 6); }
  return visit;
}
const hookFor = ctx => pickHook(visitNo(), ctx);
let hook = null;
export function photoNudge(ctx) {
  const { S, esc, avatar, P } = C;
  if (!S.me || S.apiDown || S.me.photo) return '';
  const p = P(S.me.playerId); if (p.photo) return '';
  hook = hookFor(ctx);
  return `<section class="nudge" aria-label="Add your photo"><div class="nudge-top">${avatar(p, 76)}<div><h2>Hey ${esc(p.name)}!</h2><p>${esc(hook.text)}</p></div></div>
    <div class="nudge-go"><button type="button" class="btn primary" data-nudge-photo>Add your photo</button><a class="btn" href="#/me">Customize your profile</a></div>
    <p class="nudge-msg" id="nudgeMsg" role="status"${state ? '' : ' hidden'}>${esc(state)}</p></section>`;
}
function say(t) { state = t; const m = document.getElementById('nudgeMsg'); if (m) { m.textContent = t; m.hidden = !t; } }
export function installNudge(ctx) {
  C = ctx;
  // The picker lives outside the page so the 45s refresh can't throw it away while someone is choosing a photo
  picker = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true, id: 'nudgePick' });
  document.body.append(picker);
  document.addEventListener('click', e => { if (e.target.closest('[data-nudge-photo]')) picker.click(); });
  picker.onchange = async () => {
    const file = picker.files[0]; picker.value = ''; if (!file) return;
    say('Uploading…');
    try { const blob = await squareJpeg(file, 360); const r = await api('/photo?hook=' + encodeURIComponent(hook?.key || ''), { method: 'POST', body: blob, raw: true }); state = ''; C.S.me = r.user; await C.reload(); }
    catch (err) { say(err.message || 'That photo didn’t work. Try another one.'); }
  };
}
