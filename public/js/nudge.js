// "HEY <NAME>!" card at the top of the home page for any signed-in bowler with no photo, title or emblem (Nick, Dec 21 2026).
// One thing at a time: photo, then title, then emblem. Titles and emblems only come up once they've unlocked one.
// One tap opens the photo picker; the card is gone once they have a picture.
import { api, squareJpeg, bagJpeg } from './account.js';
import { pickHook, TITLE_HOOKS, EMBLEM_HOOKS } from './nudge-hooks.js';
import { wearGap } from './titles.js';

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
  if (!S.me || S.apiDown) return '';
  const p = P(S.me.playerId); if (S.me.photo || p.photo) return wearNudge(p);
  hook = hookFor(ctx);
  return `<section class="nudge" aria-label="Add your photo"><div class="nudge-top">${avatar(p, 76)}<div><h2>Hey ${esc(p.name)}!</h2><p>${esc(hook.text)}</p></div></div>
    <div class="nudge-go"><button type="button" class="btn primary" data-nudge-photo>Add your photo</button><button type="button" class="btn" data-nudge-bag>Wear a paper bag</button><a class="btn" href="#/me">Customize your profile</a></div>
    <p class="nudge-msg" id="nudgeMsg" role="status"${state ? '' : ' hidden'}>${esc(state)}</p></section>`;
}
// Their best few, one tap to wear. "No thanks" saves none, the same as picking No title in Edit profile, so the card stays gone.
function wearNudge(p) {
  const { esc, avatar } = C, gap = wearGap(p); if (!gap) return '';
  const title = gap.slot === 'titleBadge', word = title ? 'title' : 'emblem', h = pickHook(visitNo(), { n: gap.n }, title ? TITLE_HOOKS : EMBLEM_HOOKS);
  return `<section class="nudge" aria-label="Pick your ${word}"><div class="nudge-top">${avatar(p, 76)}<div><h2>Hey ${esc(p.name)}!</h2><p>${esc(h.text)}</p></div></div>
    <div class="nudge-wear" role="group" aria-label="Tap one to wear it">${gap.best.map(b => `<button type="button" data-wear="${gap.slot}:${b.key}" data-hook="${h.key}" aria-label="Wear ${esc(b.text)}">${b.html}</button>`).join('')}</div>
    <div class="nudge-go"><a class="btn primary" href="#/me">${gap.n > gap.best.length ? `See all ${gap.n}` : 'Edit my profile'}</a><button type="button" class="btn" data-wear="${gap.slot}:none">No thanks</button></div>
    <p class="nudge-msg">Tap one to wear it. It shows next to your name in the standings.</p></section>`;
}
function say(t) { state = t; const m = document.getElementById('nudgeMsg'); if (m) { m.textContent = t; m.hidden = !t; } }
export function installNudge(ctx) {
  C = ctx;
  // The picker lives outside the page so the 45s refresh can't throw it away while someone is choosing a photo
  picker = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true, id: 'nudgePick' });
  document.body.append(picker);
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-nudge-photo]')) return picker.click();
    const bag = e.target.closest('[data-nudge-bag]'); if (!bag || bag.disabled) return;
    bag.disabled = true; say('Putting the bag on…');
    try { const r = await api('/photo', { method: 'POST', body: await bagJpeg(C.colorOf(C.P(C.S.me.playerId))), raw: true }); state = ''; C.S.me = r.user; await C.reload(); }
    catch (err) { bag.disabled = false; say(err.message || 'That didn’t save. Try again.'); }
  });
  picker.onchange = async () => {
    const file = picker.files[0]; picker.value = ''; if (!file) return;
    say('Uploading…');
    try { const blob = await squareJpeg(file, 360); const r = await api('/photo?hook=' + encodeURIComponent(hook?.key || ''), { method: 'POST', body: blob, raw: true }); state = ''; C.S.me = r.user; await C.reload(); }
    catch (err) { say(err.message || 'That photo didn’t work. Try another one.'); }
  };
}
