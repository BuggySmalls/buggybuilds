// Hype video (Nick, Dec 29 2026): a full-screen video that plays by itself the first time each phone opens the site on the days in
// league.json `hype.auto`. Only the Skip button (top right) closes it; taps anywhere else do nothing (Nick's call). Opens muted, since phones
// block sound until a tap: volume button top left. A "Watch" strip on the home page and the link #/?hype replay it until `hype.until`.
import { claimStage, freeStage, stageBusy } from './showtime.js';
const BTN = 'position:absolute;min-height:48px;padding:0 18px;display:flex;align-items:center;gap:8px;border:2px solid #FFE347;border-radius:12px;background:#0B0714;color:#FFE347;font:700 16px Rubik,system-ui,sans-serif;cursor:pointer';
const TOP = 'top:max(16px,env(safe-area-inset-top))';
const ICON = p => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.500v5h4l5 4.500V5L7 9.500z" fill="currentColor"/>${p}</svg>`;

// League time now, as "2026-12-29T08:55"
const localNow = L => new Intl.DateTimeFormat('sv-SE', { timeZone: L?.timezone || 'America/New_York', dateStyle: 'short', timeStyle: 'short' }).format(new Date()).replace(' ', 'T');
const live = S => { const h = S.data?.hype; return h?.src && (!h.until || localNow(S.data.league) < h.until) ? h : null; };

export function hypeStrip(S, esc) {
  const h = live(S); return h ? `<a class="poll-strip hype-strip" href="#/?hype" data-hype><b>▶ Watch</b><span>${esc(h.title || 'The hype video')}</span><i>${esc(h.length || '')} ›</i></a>` : '';
}

export function playHype(h, { sound = false } = {}) {
  if (!claimStage()) return;
  const el = document.createElement('div'); el.className = 'hype'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', h.title || 'Hype video');
  el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#07040E;transition:opacity .3s;touch-action:manipulation';
  el.innerHTML = `<video playsinline webkit-playsinline preload="auto" disablepictureinpicture poster="/${h.poster || ''}" style="display:block;width:100%;height:100%;object-fit:contain"></video>
    <button type="button" data-skip style="${BTN};${TOP};right:16px">Skip</button>
    <button type="button" data-sound style="${BTN};${TOP};left:16px"></button>
    <button type="button" data-play hidden style="${BTN};left:50%;top:50%;transform:translate(-50%,-50%);min-height:64px;padding:0 28px;font-size:20px">▶ Play</button>
    <p data-msg role="status" style="position:absolute;left:0;right:0;bottom:max(24px,env(safe-area-inset-bottom));margin:0;text-align:center;color:#fff;font:600 15px Rubik,system-ui,sans-serif;text-shadow:0 1px 6px #000">Loading…</p>`;
  const $ = s => el.querySelector(s), v = $('video'), snd = $('[data-sound]'), big = $('[data-play]'), msg = $('[data-msg]');
  const was = document.documentElement.style.overflow, before = document.activeElement; let over = false, url = null, blob = false;
  const face = () => { const on = !v.muted; snd.setAttribute('aria-pressed', on); snd.setAttribute('aria-label', on ? 'Sound is on. Tap to mute' : 'Tap for volume'); snd.innerHTML = ICON(on ? '<path d="M16 8.500a5 5 0 010 7M19 5.500a9 9 0 010 13"/>' : '<path d="M16 9l6 6M22 9l-6 6"/>') + (on ? '' : '<span>Tap for volume</span>'); };
  const end = () => { if (over) return; over = true; v.pause(); v.removeAttribute('src'); v.load(); if (url) URL.revokeObjectURL(url); document.documentElement.style.overflow = was; el.style.opacity = 0; el.style.pointerEvents = 'none'; freeStage(); before?.focus?.({ preventScroll: true }); setTimeout(() => el.remove(), 300); };
  // Sound needs a tap, so fall back to muted; if even that is refused (iPhone low power mode), show a Play button
  const go = async () => { try { await v.play(); } catch { if (over) return; if (!v.muted) { v.muted = true; face(); try { await v.play(); return; } catch { /* ask for a tap */ } } if (!over && v.readyState >= 2) big.hidden = false; } };
  // Safari only streams from servers that answer range requests. If it won't, download the whole file and play that.
  const whole = async () => { if (blob || over) return; blob = true; try { const r = await fetch('/' + h.src); if (!r.ok) throw new Error(r.status); const b = await r.blob(); if (over) return; url = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); v.src = url; go(); } catch (e) { fail(e); } };
  const fail = e => { if (over) return; console.error('hype video', e); msg.hidden = false; msg.textContent = 'The video didn’t load. Tap Skip to go to the site.'; };
  v.addEventListener('error', () => { if (over) return; blob ? fail(v.error) : whole(); });
  v.addEventListener('playing', () => { msg.hidden = true; big.hidden = true; });
  v.addEventListener('waiting', () => { msg.hidden = false; });
  v.addEventListener('ended', end);
  $('[data-skip]').addEventListener('click', end);
  snd.addEventListener('click', () => { v.muted = !v.muted; face(); if (v.paused) go(); });
  big.addEventListener('click', () => { v.muted = false; face(); go(); });
  el.addEventListener('click', e => e.stopPropagation());      // a tap on the video does nothing
  el.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...el.querySelectorAll('button:not([hidden])')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); });
  v.muted = !sound; v.defaultMuted = !sound; if (!sound) v.setAttribute('muted', '');
  face(); document.body.append(el); document.documentElement.style.overflow = 'hidden'; $('[data-skip]').focus({ preventScroll: true });
  v.src = '/' + h.src; go(); setTimeout(() => { if (!v.readyState) whole(); }, 7000);
}

export function installHype({ S }) {
  const check = () => {
    const h = S.data?.hype; if (!h?.src || document.hidden || S.sample) return;
    if (/^#\/\?hype/.test(location.hash)) { history.replaceState(null, '', '#/'); return playHype(h); }
    if (!live(S) || stageBusy() || !(h.auto || []).includes(localNow(S.data.league).slice(0, 10))) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('dialog[open]') || document.activeElement?.matches?.('input,textarea,select')) return;
    const k = 'cb_hype_' + h.id; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { return; }
    playHype(h);
  };
  document.addEventListener('click', e => { const a = e.target.closest?.('[data-hype]'); if (!a || !S.data?.hype) return; e.preventDefault(); playHype(S.data.hype, { sound: true }); });
  check(); document.addEventListener('visibilitychange', check); addEventListener('hashchange', check);
}
