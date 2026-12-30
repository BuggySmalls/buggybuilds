// Bowling-day cut scene (Nick, Dec 16 2026): a neon bowling-alley sign comes to life the first time you open the site on bowling day.
// Drawn in code on a canvas (no video file). Plays once per phone per league night, any time that day. Tap anywhere to skip.
// Never plays with reduced motion on, over typing, or over a dialog. See it any time at #/?showtime
import { nextNight } from './engine.js';
import { audioOn, audioOff, audioEnd, playCue, songOn } from './sound.js';
export const LENGTH = 7.6; // seconds
const HIT = 2.15, PK = '#FF2E93', CY = '#00E5E8', YL = '#FFE347', VI = '#9A5CFF', OR = '#FF7A1A', LM = '#7CFF4F';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => 1 - (1 - t) ** 3, back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const rnd = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
// A tube warming up: two soft dips, never a strobe
const warm = (t, at) => { const x = (t - at) / 0.75; return x <= 0 ? 0 : x >= 1 ? 1 : clamp(x * 1.6) * (0.72 + 0.28 * Math.cos(x * 12)); };
// Two rows are staggered, so the head pin is nearest
const PINS = [0, 1, 2, 3].flatMap(r => Array.from({ length: r + 1 }, (_, i) => ({ r, x: (i - r / 2) * 0.43, z: 0.8 + r * 0.075 })));

function tube(c, color, w, a = 1) {           // strokes the current path as a glowing glass tube
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = color;
  for (const [k, al] of [[6, 0.07], [3.4, 0.14], [1.8, 0.35], [1, 1]]) { c.globalAlpha = a * al; c.lineWidth = w * k; c.stroke(); }
  c.globalAlpha = a * 0.85; c.strokeStyle = '#fff'; c.lineWidth = w * 0.32; c.stroke(); c.globalAlpha = 1;
}
function neonText(c, text, x, y, size, color, a, max, font = 'Bungee') {
  if (a <= 0) return;
  c.font = `400 ${size}px ${font}, Impact, sans-serif`; const tw = c.measureText(text).width; if (tw > max) { size *= max / tw; c.font = `400 ${size}px ${font}, Impact, sans-serif`; }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.fillStyle = '#0B0714'; c.globalAlpha = Math.min(1, a * 1.5); c.fillText(text, x, y);
  c.strokeStyle = color; for (const [w, al] of [[0.26, 0.08], [0.15, 0.16], [0.085, 0.4], [0.045, 1]]) { c.lineWidth = size * w; c.globalAlpha = a * al; c.strokeText(text, x, y); }
  c.strokeStyle = '#fff'; c.lineWidth = size * 0.014; c.globalAlpha = a * 0.9; c.strokeText(text, x, y); c.globalAlpha = 1;
}
function pin(c, x, y, h, rot, a) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(h, h); c.translate(0, 0.5);
  c.beginPath(); c.moveTo(-0.1, 0); c.bezierCurveTo(-0.21, -0.2, -0.23, -0.4, -0.12, -0.6); c.bezierCurveTo(-0.07, -0.69, -0.07, -0.73, -0.095, -0.83);
  c.bezierCurveTo(-0.13, -1.03, 0.13, -1.03, 0.095, -0.83); c.bezierCurveTo(0.07, -0.73, 0.07, -0.69, 0.12, -0.6); c.bezierCurveTo(0.23, -0.4, 0.21, -0.2, 0.1, 0); c.closePath();
  c.globalAlpha = a * 0.9; c.fillStyle = '#100A1E'; c.fill(); tube(c, '#FFF3D6', 0.026, a);
  c.beginPath(); c.moveTo(-0.085, -0.72); c.lineTo(0.085, -0.72); c.moveTo(-0.1, -0.645); c.lineTo(0.1, -0.645); tube(c, PK, 0.024, a); c.restore();
}
function ball(c, x, y, r, roll, a) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.globalAlpha = a * 0.95; c.fillStyle = '#140A2A'; c.fill(); tube(c, VI, Math.max(2, r * 0.07), a);
  c.beginPath(); c.arc(x, y, r * 0.78, -2.6, -1.7); tube(c, CY, Math.max(1.5, r * 0.045), a * 0.9);
  for (const [dx, dy] of [[-0.2, -0.12], [0.2, -0.12], [0.02, 0.24]]) { // finger holes roll over the front
    const ang = roll + dy * 1.4, f = Math.cos(ang); if (f < 0.12) continue;
    c.beginPath(); c.ellipse(x + dx * r, y + Math.sin(ang) * r * 0.8, r * 0.1, r * 0.1 * f, 0, 0, 7); tube(c, YL, Math.max(1.2, r * 0.035), a * f);
  }
}
// The long word lights up letter by letter, stretched tall, and shakes while it's being yelled
const RUMBLE = 'RUMBOOOWWWWWWWLLLLLL';
function rumble(c, cx, y, max, U, s, t) {
  if (s <= 0) return;
  c.font = '400 100px Bungee, Impact, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const k = max / c.measureText(RUMBLE).width, n = Math.min(RUMBLE.length, Math.ceil(s / 0.065)), yell = clamp(1 - (s - 1.3) / 0.5), word = RUMBLE.slice(0, n);
  c.save(); c.translate(cx - max / 2 + Math.sin(t * 61) * U * 0.005 * yell, y + Math.cos(t * 47) * U * 0.005 * yell); c.scale(k, U * 0.00125);
  c.fillStyle = '#0B0714'; c.fillText(word, 0, 0); c.strokeStyle = PK;
  for (const [w, al] of [[30, 0.08], [18, 0.16], [10, 0.4], [5.5, 1]]) { c.lineWidth = w; c.globalAlpha = al; c.strokeText(word, 0, 0); }
  c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.globalAlpha = 0.9; c.strokeText(word, 0, 0); c.restore(); c.globalAlpha = 1;
}
/** One frame at time t (seconds). Nothing is random between frames, so any moment can be drawn on its own. */
export function drawShow(c, W, H, t, { when = 'TONIGHT', where = '' } = {}) {
  c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#07040E'; c.fillRect(0, 0, W, H);
  const U = Math.min(W, H * 0.62), cx = W / 2, hy = H * 0.3, after = t - HIT;
  const shake = after > 0 && after < 0.45 ? (1 - after / 0.45) * U * 0.016 : 0;
  c.save(); c.translate(Math.sin(t * 70) * shake, Math.cos(t * 57) * shake);
  const S = z => 1 / (1 + 1.5 * z), Y = z => hy + (H * 1.04 - hy) * (S(z) - 0.22) / 0.78, X = (x, z) => cx + x * U * 0.62 * S(z);
  const dim = after > 0.9 ? 1 - 0.75 * clamp((after - 0.9) / 0.6) : 1;
  // lane
  const p = clamp((t - 0.75) / (HIT - 0.75)), on = warm(t, 0.1) * dim;
  c.beginPath(); c.moveTo(X(-1, -0.1), Y(-0.1)); c.lineTo(X(-1, 1.15), Y(1.15)); c.moveTo(X(1, -0.1), Y(-0.1)); c.lineTo(X(1, 1.15), Y(1.15)); tube(c, PK, U * 0.011, on);
  c.beginPath(); c.moveTo(X(-1.28, -0.1), Y(-0.1)); c.lineTo(X(-1.28, 1.15), Y(1.15)); c.moveTo(X(1.28, -0.1), Y(-0.1)); c.lineTo(X(1.28, 1.15), Y(1.15)); tube(c, VI, U * 0.008, on * 0.8);
  const bz = -0.16 + 0.95 * p ** 0.92;
  for (let i = 0; i < 9; i++) { const z = i * 0.078 + 0.02, lit = 0.16 + 0.84 * clamp(1 - Math.abs(z - bz) / 0.16) * (p > 0 && p < 1 ? 1 : 0); c.beginPath(); c.moveTo(X(-0.93, z), Y(z)); c.lineTo(X(0.93, z), Y(z)); tube(c, CY, U * 0.006 * S(z) * 1.4, on * lit); }
  for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) { const z = 0.3 - Math.abs(x) * 0.16, k = 0.075; c.beginPath(); c.moveTo(X(x - k, z), Y(z)); c.lineTo(X(x, z + 0.05), Y(z + 0.05)); c.lineTo(X(x + k, z), Y(z)); tube(c, YL, U * 0.008, on); }
  // pin deck arch
  const aw = U * 0.43, ay = Y(1.12), ah = U * 0.36;
  c.beginPath(); c.moveTo(cx - aw, ay); c.lineTo(cx - aw, ay - ah * 0.55); c.quadraticCurveTo(cx - aw, ay - ah, cx - aw * 0.6, ay - ah); c.lineTo(cx + aw * 0.6, ay - ah); c.quadraticCurveTo(cx + aw, ay - ah, cx + aw, ay - ah * 0.55); c.lineTo(cx + aw, ay); tube(c, OR, U * 0.01, warm(t, 0.35) * dim);
  // standing pins, back row first
  const ph = z => U * 0.44 * S(z) * 1.05;
  if (after < 0) for (const q of [...PINS].reverse()) pin(c, X(q.x, q.z), Y(q.z) - ph(q.z) / 2, ph(q.z), 0, warm(t, 0.45 + q.r * 0.07));
  // ball + the ghost trail an old sequenced sign leaves behind
  if (p > 0 && p < 1) for (let g = 4; g >= 0; g--) {
    const pp = p - g * 0.075; if (pp < 0) continue;
    const z = -0.16 + 0.95 * pp ** 0.92, r = U * 0.215 * S(z), bx = 0.5 * Math.sin(pp * Math.PI * 0.94) * (1 - pp * 0.75);
    ball(c, X(bx, z), Y(z) - r, r, -(pp * 26) % 6.283, g ? 0.26 - g * 0.05 : 1);
  }
  // impact: one burst ring, sparks, pins flying at you
  if (after >= 0) {
    const ox = cx, oy = Y(0.82) - ph(0.82) * 0.4;
    const fl = clamp(1 - after / 0.4); if (fl > 0) { const gr = c.createRadialGradient(ox, oy, 0, ox, oy, U * 0.9); gr.addColorStop(0, 'rgba(255,240,200,.85)'); gr.addColorStop(0.35, 'rgba(255,46,147,.4)'); gr.addColorStop(1, 'rgba(123,47,247,0)'); c.globalAlpha = fl * fl; c.fillStyle = gr; c.fillRect(-20, -20, W + 40, H + 40); c.globalAlpha = 1; }
    const e = ease(clamp(after / 0.9));
    for (let i = 0; i < 18; i++) { const an = i / 18 * 6.283 + 0.1, r0 = U * (0.1 + e * 0.75), r1 = r0 + U * 0.16 * (1 - e); c.beginPath(); c.moveTo(ox + Math.cos(an) * r0, oy + Math.sin(an) * r0); c.lineTo(ox + Math.cos(an) * r1, oy + Math.sin(an) * r1); tube(c, [YL, PK, CY][i % 3], U * 0.011, 1 - e); }
    if (after < 2.6) PINS.forEach((q, i) => {
      const a = rnd(i + 1), b = rnd(i + 20), d = rnd(i + 40), big = 1 + after * (0.8 + a * 1.5);
      const vx = (q.x * 2.1 + (b - 0.5) * 1.0) * U * 0.72, vy = -(0.95 + d * 0.75) * U, g = U * 1.75;
      pin(c, X(q.x, q.z) + vx * after * big * 0.75, Y(q.z) - ph(q.z) / 2 + vy * after + g * after * after * 0.62, ph(q.z) * big, (b > 0.5 ? 1 : -1) * after * (3 + a * 6), clamp((2.6 - after) / 0.5));
    });
  }
  // signs
  const sT = after - 0.4; if (sT > 0) {
    const k = back(clamp(sT / 0.45)), a = clamp(sT / 0.15), sy = H * 0.34;
    c.save(); c.translate(cx, sy); c.rotate(-0.1); c.scale(k, k); c.beginPath();
    for (let i = 0; i <= 28; i++) { const an = i / 28 * 6.283, rr = i % 2 ? 0.335 : 0.46; c[i ? 'lineTo' : 'moveTo'](Math.cos(an) * U * rr, Math.sin(an) * U * rr * 0.62); }
    c.closePath(); c.globalAlpha = a * 0.88; c.fillStyle = '#0B0714'; c.fill(); tube(c, YL, U * 0.013, a); neonText(c, 'STRIKE!', 0, U * 0.008, U * 0.125, PK, a, U * 0.56); c.restore();
  }
  const l1 = warm(t, HIT + 1.1), ty = H * 0.57, M = U * 0.86;
  neonText(c, 'LET’S GET READY TO', cx, ty, U * 0.075, CY, l1, M);
  rumble(c, cx, ty + U * 0.145, M, U, t - (HIT + 1.5), t);
  neonText(c, when, cx, ty + U * 0.295, U * 0.085, YL, warm(t, HIT + 2.9), M); neonText(c, where, cx, ty + U * 0.4, U * 0.065, LM, warm(t, HIT + 3.2), M);
  c.restore();
  // chasing bulbs round the edge, two steps a second
  const gap = 34, nx = Math.max(6, Math.round(W / gap)), ny = Math.max(8, Math.round(H / gap)), m = 12; let n = 0;
  const bulb = (x, y) => { const lit = (n++ + Math.floor(t * 4)) % 3 === 0, a = warm(t, 0) * (lit ? 1 : 0.22); c.fillStyle = YL; c.globalAlpha = a * 0.2; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.globalAlpha = a; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); };
  for (let i = 0; i < nx; i++) bulb(m + (W - 2 * m) * i / nx, m); for (let i = 0; i < ny; i++) bulb(W - m, m + (H - 2 * m) * i / ny);
  for (let i = nx; i > 0; i--) bulb(m + (W - 2 * m) * i / nx, H - m); for (let i = ny; i > 0; i--) bulb(m, m + (H - 2 * m) * i / ny);
  const out = clamp((t - (LENGTH - 0.45)) / 0.45); c.globalAlpha = out; c.fillStyle = '#07040E'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
}

/* Full-screen stage shared by the cut scene and the team draw (teamdraw.js). draw(ctx, W, H, t) paints one moment. */
let up = false;
export const stageBusy = () => up;
export const claimStage = () => !up && (up = true), freeStage = () => { up = false; }; // the hype video (hype.js) takes the same turn
// song: a promise of a clip (ArrayBuffer or null) that starts with SONG_LEAD of silence and runs the length of the scene. With one, the `music` cues stay quiet.
// edit: the clip re-cut to fit, as [scene second, clip second, seconds] pieces in order (sound.js joins them). Without it the clip plays straight through.
export async function stage(draw, length, { tapSkips = true, ready, cues = [], song, edit, mount } = {}) {
  if (up) return; up = true;
  const el = document.createElement('div'); el.className = 'showtime'; el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#07040E;transition:opacity .35s;touch-action:manipulation';
  el.innerHTML = '<canvas aria-hidden="true" style="display:block;width:100%;height:100%"></canvas><button type="button" style="position:absolute;right:26px;bottom:max(26px,env(safe-area-inset-bottom));min-height:44px;padding:0 18px;border:2px solid #FFE347;border-radius:12px;background:#0B0714;color:#FFE347;font:700 15px Rubik,system-ui,sans-serif;cursor:pointer">Skip</button><button type="button" data-sound aria-pressed="false" style="position:absolute;right:26px;top:max(26px,env(safe-area-inset-top));min-height:44px;padding:0 14px;display:flex;align-items:center;gap:8px;border:2px solid #FFE347;border-radius:12px;background:#0B0714;color:#FFE347;font:700 15px Rubik,system-ui,sans-serif;cursor:pointer"></button>';
  // Speaker button, top right: scenes open muted (phones block sound until a tap) and this turns it on
  const snd = el.lastChild, MUTE = '<path d="M16 9l6 6M22 9l-6 6"/>', LOUD = '<path d="M16 8.500a5 5 0 010 7M19 5.500a9 9 0 010 13"/>'; let loud = false;
  const face = () => { snd.setAttribute('aria-pressed', loud); snd.setAttribute('aria-label', loud ? 'Sound is on. Tap to mute' : 'Tap for volume'); snd.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.500v5h4l5 4.500V5L7 9.500z" fill="currentColor"/>${loud ? LOUD : MUTE}</svg>${loud ? '' : '<span>Tap for volume</span>'}`; };
  face(); document.body.append(el); const was = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
  const cv = el.firstChild, c = cv.getContext('2d'), skip = el.children[1]; let W, H; mount?.(cv); // mount: a scene can lay real page elements over its canvas
  const fit = () => { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 2, 1600 / Math.max(W, H)); cv.width = Math.round(W * d); cv.height = Math.round(H * d); };
  fit(); addEventListener('resize', fit);
  return new Promise(done => {
    let over = false, t0 = null, now2 = 0, clip = null, onClip = false; const fired = new Set(); song?.then?.(b => { clip = b; }, () => {});
    const playSong = () => { onClip = !!clip; if (onClip) songOn(clip, () => (performance.now() - t0) / 1000, edit).then(ok => { if (!ok && loud) onClip = false; }); };
    snd.addEventListener('click', e => { e.stopPropagation(); loud = !loud && audioOn(); if (!loud) { audioOff(); onClip = false; } face(); if (loud && t0 != null) playSong(); if (loud && !onClip) for (const q of cues) if (/^(groove|music)$/.test(q[1]) && q[0] < now2 && q[0] + q[2] > now2) { fired.add(q); playCue(q, now2 - q[0]); } });
    const end = () => { if (over) return; over = true; up = false; audioEnd(); removeEventListener('resize', fit); document.removeEventListener('keydown', key); document.documentElement.style.overflow = was; el.style.opacity = 0; el.style.pointerEvents = 'none'; setTimeout(() => { el.remove(); done(); }, 350); };
    const key = e => { if (e.key === 'Escape') end(); };
    (tapSkips ? el : skip).addEventListener('click', end); document.addEventListener('keydown', key);
    const tick = now => { if (over) return; if (t0 == null) { t0 = now; if (loud) playSong(); } const t = (now - t0) / 1000; if (t >= length) return end(); now2 = t; for (const q of cues) if (t >= q[0] && !fired.has(q)) { fired.add(q); if (loud && !(onClip && q[1] === 'music')) playCue(q, t - q[0]); } try { draw(c, W, H, t); } catch (e) { console.error(e); return end(); } requestAnimationFrame(tick); };
    const fonts = Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('40px VT323'), document.fonts.load('700 20px Rubik'), ready, song]).catch(() => {});
    Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(() => { requestAnimationFrame(tick); setTimeout(end, (length + 4) * 1000); }); // never trap anyone behind it
  });
}
export const playShow = (opts = {}) => stage((c, W, H, t) => drawShow(c, W, H, t, opts), LENGTH, { cues: [[0, 'buzz', 0.4], [0.1, 'music', HIT - 0.15, 'jam', 0.7, false], [0.8, 'roll', 1.35], [HIT, 'crash'], [HIT + 0.6, 'cheer', 1.6], [HIT + 0.45, 'music', LENGTH - HIT - 0.6, 'jam'],
  [HIT + 1.5, 'drum', 1.3], [HIT + 2.9, 'hit'], [HIT + 3.2, 'hit']] });
/* When it plays */
export function installShowtime({ S }) {
  const check = () => {
    if (document.hidden || S.sample || !S.data) return;
    const L = S.data.league, nn = nextNight(S.data, new Date()), test = /^#\/\?showtime/.test(location.hash);
    if (test) history.replaceState(null, '', '#/');
    else {
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: L.timezone || 'America/New_York' }).format(new Date());
      if (nn?.date !== today || matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('dialog[open]') || document.activeElement?.matches?.('input,textarea,select')) return;
      const k = 'cb_show_' + today; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { return; }
    }
    const [h, m] = (L.startTime || '19:15').split(':').map(Number);
    playShow({ when: `TONIGHT @ ${h % 12 || 12}:${String(m).padStart(2, '0')}`, where: String(L.venue || 'Kingstown Bowl').toUpperCase() });
  };
  check(); document.addEventListener('visibilitychange', check); addEventListener('hashchange', check);
}
