// Send a score photo (Nick, Dec 30 2026: "When someone clicks that camera button it should bring them straight to the
// standings. They snap a picture and click upload and it gets sent to me"). The camera button in the phone bar and Add
// scores on the home page both open Standings with this sheet on top and the phone's camera already up. Snap, Upload,
// done. The server works out the lane and game, reads the names and scores, and Nick approves (sheets.js).
import { api, fetchMe, meUnknown } from './account.js';
import { shrink, snapNight, boss } from './sheets.js';

let C, dlg, body, cam, lib, photo = null, pic = '', busy = false;

function build() {
  if (dlg) return;
  dlg = document.createElement('dialog'); dlg.id = 'snapDlg'; dlg.className = 'badge-dlg snap'; dlg.setAttribute('aria-label', 'Send a score photo');
  // The two pickers stay put while the rest of the sheet changes, or a phone can lose the photo it just took
  dlg.innerHTML = `<div class="snap-card"><button type="button" class="bd-close" data-snap-x aria-label="Close">×</button><div data-snap-body aria-live="polite"></div>
    <input type="file" accept="image/*" capture="environment" class="snap-file" tabindex="-1" aria-hidden="true" data-snap-cam><input type="file" accept="image/*" class="snap-file" tabindex="-1" aria-hidden="true" data-snap-lib></div>`;
  body = dlg.querySelector('[data-snap-body]'); cam = dlg.querySelector('[data-snap-cam]'); lib = dlg.querySelector('[data-snap-lib]');
  for (const i of [cam, lib]) i.addEventListener('change', () => { const f = i.files[0]; i.value = ''; if (f) picked(f); });
  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('[data-snap-x],a')) { dlg.close(); return; }
    const b = e.target.closest('[data-snap-do]')?.dataset.snapDo;
    if (b === 'cam') cam.click(); else if (b === 'lib') lib.click(); else if (b === 'send') send(); else if (b === 'again') show('pick');
  });
  dlg.addEventListener('close', () => { if (!busy) clear(); });
  document.body.append(dlg);
}
function clear() { if (pic) URL.revokeObjectURL(pic); pic = ''; photo = null; }

const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M8 5l2-2h4l2 2h5v15H3V5zM12 8a4.5 4.5 0 100 9 4.5 4.5 0 000-9z"/></svg>';
const btn = (act, label, main) => `<button type="button" class="btn${main ? ' primary snap-main' : ''}" data-snap-do="${act}">${label}</button>`;
function show(v, note = '') {
  const err = note ? `<p class="snap-err" role="alert">${C.esc(note)}</p>` : '';
  body.innerHTML = {
    wait: '<h2>One second…</h2>',
    down: '<h2>Uploads are down</h2><p>The league server isn’t answering. Text Nick your photo instead.</p>',
    signin: '<h2>Sign in first</h2><p>Then you’ll come right back here to send your scores.</p><div class="snap-btns"><a class="btn primary snap-main" href="#/login">Sign in</a><a class="btn" href="#/join">Make a profile</a></div>',
    pick: `<h2>Snap the scoreboard</h2><p>Get every name and total in the shot.</p>${err}<div class="snap-btns">${btn('cam', `${CAM}Open camera`, true)}${btn('lib', 'Choose from photos')}</div>`,
    ready: `<h2>Can you read every score?</h2><img class="snap-pic" src="${pic}" alt="Your scoreboard photo">${err}<div class="snap-btns">${btn('send', 'Upload', true)}${btn('cam', 'Retake')}</div>`,
    busy: `<h2>Uploading…</h2><img class="snap-pic dim" src="${pic}" alt="Your scoreboard photo"><div class="snap-bar" aria-hidden="true"><i></i></div>`,
    done: boss()
      ? `<h2>Got it!</h2><p>Names and scores are being matched now.</p><div class="snap-btns"><a class="btn primary snap-main" href="#/scores">Check the scores</a>${btn('again', 'Send another')}</div>`
      : `<h2>Sent to Nick!</h2><p>Your scores show up in the standings as soon as he approves them.</p><div class="snap-btns"><button type="button" class="btn primary snap-main" data-snap-x>Done</button>${btn('again', 'Send another')}</div>`,
  }[v];
  if (v === 'done') clear();
}

function picked(f) {
  clear(); pic = URL.createObjectURL(f);
  const p = photo = shrink(f); // starts right away, so Upload is quick
  show('ready');
  p.catch(e => { if (photo === p) { clear(); show('pick', e.message); } });
}

async function send() {
  if (busy || !photo) return;
  busy = true; show('busy');
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 45e3);
  try {
    C.S.games = await api('/sheet?' + new URLSearchParams({ date: snapNight() }), { method: 'POST', body: await photo, raw: true, signal: stop.signal });
    show('done');
    const y = scrollY; C.route(); scrollTo(0, y); // the photo shows as waiting on Nick under the standings
  } catch (e) {
    if (!photo) return;
    show('ready', e.name === 'AbortError' || e instanceof TypeError ? 'That didn’t go through. Your photo is still here, so check your signal and tap Upload again.' : e.message);
    if (!dlg.open) dlg.showModal();
  } finally { clearTimeout(t); busy = false; if (!dlg.open) clear(); }
}

export async function openSnap({ camera = false } = {}) {
  build();
  if (busy) { if (!dlg.open) dlg.showModal(); return; }
  if (!dlg.open) dlg.showModal();
  if (C.S.apiDown) return show('down');
  if (!C.S.me && meUnknown) { show('wait'); C.S.me = await fetchMe(); }
  if (!C.S.me) { try { sessionStorage.setItem('cb_snap', '1'); } catch { } return show('signin'); }
  show('pick');
  if (camera && matchMedia('(pointer: coarse)').matches) cam.click(); // has to happen inside the tap
}

// #/standings?snap=1 opens the sheet too (that's where signing in brings you back to)
export function snapLink() {
  if (!/[?&]snap=1\b/.test(location.hash)) return;
  history.replaceState(null, '', location.hash.replace(/([?&])snap=1&?/, '$1').replace(/[?&]$/, ''));
  openSnap();
}

export function installSnap(ctx) {
  C = ctx;
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-snap],a[href$="snap=1"]')) return;
    e.preventDefault();
    openSnap({ camera: true });
    if (!location.hash.startsWith('#/standings')) location.hash = '#/standings';
  });
  addEventListener('hashchange', snapLink);
}
