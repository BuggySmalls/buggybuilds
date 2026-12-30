// Team-night draw scene (Nick, Dec 16 2026): gym class. Everyone who checked in lines up with their profile picture, Coach counts them
// off 1-2-1-2 from left to right, they look down, and their shirts are red or blue. Then the two teams face off.
// The teams are the server's fair draw (worker.js drawTeams: evens out everyone's recent average). The line is put in alternating
// team order, so the count always lands on the real teams, and it's the same line on every phone.
// Plays at the draw time (7:00) if the site is open, else when a phone first opens it in the next 20 minutes. Once per phone.
// Replay: #/?teamdraw   Rehearsal with made-up teams, any time before the draw: #/?teamdrawtest   Song upload (Nick): #/?song
import { stage, stageBusy } from './showtime.js';
import { nextNight, teamsFor, zonedTime, aggregate, projectTeams } from './engine.js';
import { teamColor, drawTimeStr } from './attend.js';
import { emblemArt, titleArt } from './titles.js';

const K = '#111';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = t => 1 - (1 - clamp(t)) ** 3, inout = t => { t = clamp(t); return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };
export const pop = t => { t = clamp(t); return t === 0 ? 0 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; };
const mix = (a, b, t) => a + (b - a) * t;
function seeded(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const shuffled = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const SHOW_MIN = 20; // plays for anyone who opens the site in the 20 minutes after the draw (Nick, Dec 16 2026: 7:00 to 7:20)
const WAVE = 0.24; // seconds between shirts
/** Left-to-right line that counts off 1, 2, 1, 2… into exactly these teams (biggest team goes first, so it has the last spot too). */
export function lineFor(teams, seed) {
  const r = seeded(seed), order = teams.map((t, i) => ({ i, pids: shuffled(t.pids, r) })).sort((a, b) => b.pids.length - a.pids.length || a.i - b.i);
  const line = []; for (let k = 0; order.some(o => k < o.pids.length); k++) order.forEach((o, num) => { if (k < o.pids.length) line.push({ pid: o.pids[k], team: o.i, num: num + 1 }); });
  return line;
}
export function timing(n) {
  const step = clamp(8.4 / n, 0.42, 0.85), count = 4.1, counted = count + n * step, look = counted + 1.1, shirts = look + 1.0, dyed = shirts + n * WAVE, run = dyed + 1.5, vs = run + 1.5;
  return { step, count, counted, look, shirts, dyed, run, vs, end: vs + 6.2 };
}

/* ---------- drawing ---------- */
const line = (c, w, col = K) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
export function say(c, text, x, y, size, fill, { max = 1e9, edge = 0.2, align = 'center', font = 'Bungee, Impact, sans-serif', weight = 400 } = {}) {
  c.font = `${weight} ${size}px ${font}`; const w = c.measureText(text).width; if (w > max) { size *= max / w; c.font = `${weight} ${size}px ${font}`; }
  c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (edge) { c.strokeStyle = K; c.lineWidth = size * edge; c.strokeText(text, x, y); } c.fillStyle = fill; c.fillText(text, x, y);
  return Math.min(w, max);
}
function bubble(c, text, x, y, size, k, { max, fill = '#fff', ink = K, tail = 0, hug = false } = {}) {
  if (k <= 0) return; c.save();
  c.font = `400 ${size}px Bungee, Impact, sans-serif`; const w0 = c.measureText(text).width; if (max && w0 > max) size *= max / w0;
  if (hug) { const half = Math.min(w0, max || w0) / 2 + size * 0.55, nx = Math.max(half + 12, Math.min(x, x + tail + half - size * 1.2)); tail += x - nx; x = nx; } // slide over so the tail can reach who's talking
  c.translate(x, y); c.scale(k, k);
  c.font = `400 ${size}px Bungee, Impact, sans-serif`; const w = c.measureText(text).width + size * 1.1, h = size * 1.8;
  c.beginPath(); c.roundRect(-w / 2, -h, w, h, size * 0.5); c.fillStyle = fill; c.fill(); line(c, 4);
  c.beginPath(); c.moveTo(tail - size * 0.3, -2); c.lineTo(tail, size * 0.55); c.lineTo(tail + size * 0.3, -2); c.fill(); line(c, 4); c.fillRect(tail - size * 0.3 + 1, -6, size * 0.6 - 2, 6);
  say(c, text, 0, -h / 2 + size * 0.06, size, ink, { edge: 0 }); c.restore();
}
// Who they are without a photo (Nick, Dec 30 2026: use their profile, never initials): the emblem they wear, else their own bowling ball in their color, holes for a face
export function standIn(c, b, x, y, r) {
  if (b.emImg) { const s = 1.72 * r / Math.max(b.emImg.naturalWidth, b.emImg.naturalHeight), w = b.emImg.naturalWidth * s, h = b.emImg.naturalHeight * s; c.drawImage(b.emImg, x - w / 2, y - h / 2, w, h); return; }
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = b.color; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.lineCap = 'round';
  for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(x - r * 1.1, y + i * r * 0.62 + r * 0.2); c.bezierCurveTo(x - r * 0.4, y + i * r * 0.62 - r * 0.3, x + r * 0.2, y + i * r * 0.62 + r * 0.5, x + r * 1.1, y + i * r * 0.62); c.strokeStyle = i ? 'rgba(255,255,255,.26)' : 'rgba(0,0,0,.16)'; c.lineWidth = r * 0.16; c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.rect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4); c.arc(x - r * 0.18, y - r * 0.2, r * 1.03, 0, 6.2832, true); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.save(); c.translate(x, y); c.rotate(-0.7); c.beginPath(); c.ellipse(0, -r * 0.76, r * 0.28, r * 0.09, 0, 0, 7); c.fill(); c.restore();
  for (const [hx, hy, q] of [[-0.3, -0.14, 0.14], [0.3, -0.14, 0.14], [0, 0.34, 0.17]]) { c.beginPath(); c.arc(x + hx * r, y + hy * r, q * r, 0, 7); c.fillStyle = K; c.fill(); if (hy < 0) { c.beginPath(); c.arc(x + (hx - 0.045) * r, y + (hy - 0.05) * r, r * 0.045, 0, 7); c.fillStyle = '#fff'; c.fill(); } }
  c.restore();
}
export function face(c, b, x, y, r, ring = K) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = b.color; c.fill(); c.clip();
  if (b.img) { const s = Math.max(2 * r / b.img.naturalWidth, 2 * r / b.img.naturalHeight), w = b.img.naturalWidth * s, h = b.img.naturalHeight * s; c.drawImage(b.img, x - w / 2, y - h / 2, w, h); }
  else standIn(c, b, x, y, r);
  c.restore(); c.beginPath(); c.arc(x, y, r, 0, 7); line(c, Math.max(2.5, r * 0.11), ring);
}
// One bowler, feet at (x, y), s = pixels per unit (about 2.4 units tall)
export function person(c, b, x, y, s, { shirt = '#B9BBC6', num = 0, look = 0, hop = 0, run = 0, t = 0, dye = 0, you = false, hands = false } = {}) {
  c.save(); c.translate(x, y); const lw = Math.max(1.6, s * 0.045);
  c.beginPath(); c.ellipse(0, 0, s * 0.4 * (1 - hop * 0.4), s * 0.08, 0, 0, 7); c.fillStyle = 'rgba(0,0,0,.28)'; c.fill();
  c.translate(0, -hop * s * 0.4); const sw = run ? Math.sin(t * 17 + b.phase) : 0;
  for (const side of [-1, 1]) { const fx = side * 0.15 * s + side * sw * 0.2 * s, fy = run ? -Math.max(0, side * sw) * 0.16 * s : 0;
    c.beginPath(); c.moveTo(side * 0.13 * s, -0.6 * s); c.lineTo(fx, fy - 0.08 * s); line(c, s * 0.2); line(c, s * 0.2 - lw * 1.6, '#3A3350');
    c.beginPath(); c.ellipse(fx + 0.04 * s, fy - 0.06 * s, 0.17 * s, 0.085 * s, 0, 0, 7); c.fillStyle = side < 0 ? '#E8173A' : '#F6E7CF'; c.fill(); line(c, lw); }
  for (const side of [-1, 1]) { const up = hands || hop > 0.05 ? 1 : 0, ax = side * (0.46 + up * 0.08) * s, ay = (-0.78 - up * 0.75 + (run ? side * sw * 0.22 : 0)) * s;
    c.beginPath(); c.moveTo(side * 0.27 * s, -1.24 * s); c.lineTo(ax, ay); line(c, s * 0.2); line(c, s * 0.2 - lw * 1.6, shirt);
    c.beginPath(); c.arc(ax, ay, 0.11 * s, 0, 7); c.fillStyle = '#fff'; c.fill(); line(c, lw); }
  c.beginPath(); c.moveTo(-0.3 * s, -1.36 * s); c.quadraticCurveTo(0, -1.46 * s, 0.3 * s, -1.36 * s); c.lineTo(0.31 * s, -0.56 * s); c.lineTo(-0.31 * s, -0.56 * s); c.closePath(); c.fillStyle = shirt; c.fill(); line(c, lw);
  if (num) say(c, String(num), 0, -0.9 * s, 0.46 * s * (1 + 0.5 * dye), '#fff', { edge: 0.22 });
  c.save(); c.translate(0, (-1.8 + look * 0.2) * s); c.scale(1, 1 - look * 0.14); face(c, b, 0, 0, 0.46 * s); c.restore();
  if (dye > 0) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, d = (0.45 + (1 - dye) * 0.55) * s; c.beginPath(); c.arc(Math.cos(a) * d, -0.95 * s + Math.sin(a) * d, 0.13 * s * dye, 0, 7); c.fillStyle = shirt; c.fill(); }
  if (you) { const yy = -2.42 * s + Math.sin(t * 6) * s * 0.04; c.beginPath(); c.moveTo(-0.12 * s, yy); c.lineTo(0, yy + 0.14 * s); c.lineTo(0.12 * s, yy); c.closePath(); c.fillStyle = '#FFE347'; c.fill(); line(c, lw); say(c, 'YOU', 0, yy - 0.13 * s, Math.max(11, 0.24 * s), '#FFE347'); }
  c.restore();
}
// Coach: a bowling pin with a headband, a mustache and a whistle
function coach(c, x, y, h, { t, point = 0, shout = 0, walk = 0 }) {
  c.save(); c.translate(x, y); c.rotate(walk ? Math.sin(t * 9) * 0.045 : 0); c.scale(h / 2.2, h / 2.2); const L = 0.05;
  c.beginPath(); c.ellipse(0, 0, 0.55, 0.1, 0, 0, 7); c.fillStyle = 'rgba(0,0,0,.3)'; c.fill();
  c.beginPath(); c.moveTo(-0.42, -0.85); c.quadraticCurveTo(-0.85, -0.75, -0.62, -0.42); line(c, 0.2); line(c, 0.12, '#fff'); // arm on hip
  c.beginPath(); c.moveTo(-0.26, -0.03); c.bezierCurveTo(-0.62, -0.5, -0.56, -0.95, -0.27, -1.28); c.bezierCurveTo(-0.16, -1.42, -0.3, -1.55, -0.34, -1.75); c.bezierCurveTo(-0.36, -2.3, 0.36, -2.3, 0.34, -1.75); c.bezierCurveTo(0.3, -1.55, 0.16, -1.42, 0.27, -1.28); c.bezierCurveTo(0.56, -0.95, 0.62, -0.5, 0.26, -0.03); c.closePath(); c.fillStyle = '#FFFDF5'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#E8173A'; c.fillRect(-1, -2.06, 2, 0.13); c.fillStyle = '#2F6BFF'; c.fillRect(-1, -0.62, 2, 0.7); c.fillStyle = '#fff'; c.fillRect(-1, -0.62, 2, 0.07); c.restore(); line(c, L);
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.12, -1.78, 0.095, 0, 7); c.fillStyle = '#fff'; c.fill(); line(c, 0.03); c.beginPath(); c.arc(s * 0.12 + 0.03, -1.79, 0.042, 0, 7); c.fillStyle = K; c.fill(); c.beginPath(); c.moveTo(s * 0.04, -1.9); c.lineTo(s * 0.22, -1.95 - shout * 0.03); line(c, 0.05); }
  c.beginPath(); c.ellipse(0, -1.5, 0.08 + shout * 0.05, 0.02 + shout * 0.075, 0, 0, 7); c.fillStyle = '#7A1024'; c.fill(); line(c, 0.03);
  c.beginPath(); c.moveTo(0, -1.63); c.quadraticCurveTo(-0.14, -1.72, -0.25, -1.56); c.quadraticCurveTo(-0.1, -1.55, 0, -1.6); c.quadraticCurveTo(0.1, -1.55, 0.25, -1.56); c.quadraticCurveTo(0.14, -1.72, 0, -1.63); c.fillStyle = '#4A2A12'; c.fill(); line(c, 0.025);
  c.beginPath(); c.moveTo(-0.22, -1.3); c.quadraticCurveTo(0, -0.95, 0.22, -1.3); line(c, 0.035, '#FFB800'); c.beginPath(); c.arc(0, -1.06, 0.085, 0, 7); c.fillStyle = '#FFE347'; c.fill(); line(c, 0.03);
  const hx = mix(0.66, 0.98, point), hy = mix(-0.45, -1.62, point); c.beginPath(); c.moveTo(0.42, -0.88); c.lineTo(hx, hy); line(c, 0.2); line(c, 0.12, '#fff');
  c.beginPath(); c.arc(hx, hy, 0.13, 0, 7); c.fillStyle = '#fff'; c.fill(); line(c, L); if (point > 0.5) { c.beginPath(); c.moveTo(hx + 0.06, hy - 0.06); c.lineTo(hx + 0.2, hy - 0.25); line(c, 0.15); line(c, 0.08, '#fff'); }
  c.restore();
}
function angryBall(c, x, y, r, t) {
  c.beginPath(); c.arc(x, y, r, 0, 7); const g = c.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r); g.addColorStop(0, '#B98CFF'); g.addColorStop(0.35, '#7B2FF7'); g.addColorStop(1, '#3A1285'); c.fillStyle = g; c.fill(); line(c, Math.max(3, r * 0.06));
  for (const [dx, dy] of [[-0.18, -0.66], [0.14, -0.68], [0, -0.45]]) { c.beginPath(); c.ellipse(x + dx * r, y + dy * r, r * 0.09, r * 0.07, 0, 0, 7); c.fillStyle = K; c.fill(); }
  for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.3, y, r * 0.2, 0, 7); c.fillStyle = '#fff'; c.fill(); line(c, r * 0.05); c.beginPath(); c.arc(x + s * r * 0.25, y - r * 0.04, r * 0.08, 0, 7); c.fillStyle = K; c.fill(); c.beginPath(); c.moveTo(x + s * r * 0.08, y - r * 0.1); c.lineTo(x + s * r * 0.56, y - r * 0.32); line(c, r * 0.12); }
  c.beginPath(); c.moveTo(x - r * 0.36, y + r * 0.5); c.quadraticCurveTo(x, y + r * 0.24, x + r * 0.36, y + r * 0.5); c.quadraticCurveTo(x, y + r * 0.6, x - r * 0.36, y + r * 0.5); c.fillStyle = '#fff'; c.fill(); line(c, r * 0.05);
}
function gym(c, W, H, fy, cam, s) {
  c.fillStyle = '#3B2A8C'; c.fillRect(0, 0, W, H); c.fillStyle = '#00A9AE'; c.fillRect(0, fy - s * 1.5, W, s * 1.5); c.fillStyle = '#FFE347'; c.fillRect(0, fy - s * 1.6, W, s * 0.14); c.fillStyle = K; c.fillRect(0, fy - s * 1.64, W, 3); c.fillRect(0, fy - s * 1.47, W, 3);
  const off = -cam * s * 0.45; // the wall slides slower than the line
  for (let i = -3; i < 30; i++) { const x = off + i * s * 0.95; if (x < -s || x > W + s) continue; const y = H * 0.045 + Math.abs(Math.sin(i * 1.05)) * 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.62, y); c.lineTo(x + s * 0.31, y + s * 0.6); c.closePath(); c.fillStyle = ['#FF2E93', '#FFE347', '#00E5E8', '#7CFF4F'][(i + 40) % 4]; c.fill(); line(c, 3); }
  if (H > W) { const w = W * 0.74, h = H * 0.062, x = W / 2 - cam * s * 0.12 + s * 0.4, y = H * 0.155; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 10); c.fillStyle = '#FF2E93'; c.fill(); line(c, 4); say(c, 'CEREAL BOWLERS P.E.', x, y + 2, h * 0.46, '#fff', { max: w * 0.88 }); }
  const g = c.createLinearGradient(0, fy, 0, H); g.addColorStop(0, '#F0B869'); g.addColorStop(1, '#C67F35'); c.fillStyle = g; c.fillRect(0, fy - s * 0.28, W, H); c.fillStyle = K; c.fillRect(0, fy - s * 0.3, W, 4);
  c.globalAlpha = 0.35; const vx = W / 2; for (let i = -14; i <= 14; i++) { const x = vx + (i * s * 0.9 - (cam * s) % (s * 0.9)); c.beginPath(); c.moveTo(x, fy - s * 0.28); c.lineTo(vx + (x - vx) * 2.4, H); line(c, 2, '#7A4516'); } c.globalAlpha = 1;
}
export function finale(c, W, H, t, T, d) {
  const n = d.teams.length, tall = H > W * 1.05, k = ease((t - T.vs + 0.35) / 0.45);
  d.teams.forEach((tm, i) => {
    const w = tall ? W : W / n, h = tall ? H / n : H, x0 = tall ? 0 : i * w, y0 = tall ? i * h : 0, from = i < n / 2 ? -1 : 1;
    c.save(); c.translate(tall ? 0 : from * W * (1 - k), tall ? from * H * (1 - k) : 0); c.beginPath(); c.rect(x0 - 2, y0 - 2, w + 4, h + 4); c.clip(); c.fillStyle = tm.color; c.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    c.globalAlpha = 0.13; for (let a = 0; a < 12; a++) { c.beginPath(); c.moveTo(x0 + w / 2, y0 + h / 2); const q = a / 12 * 6.283 + t * 0.12; c.arc(x0 + w / 2, y0 + h / 2, W + H, q, q + 0.26); c.closePath(); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1;
    const top = Math.min(h * 0.17, 76), pad = 16, sx = !tall && i ? 34 : pad, aw = w - sx - (tall || i === n - 1 ? pad : 34), bottom = tall && i < n - 1 ? 40 : !tall || i === n - 1 ? 74 : 16, ah = h - top - bottom - 8, up = tall ? (i ? 40 : 58) : 8;
    say(c, tm.name.toUpperCase(), x0 + sx + aw / 2, y0 + up + top * 0.52, Math.min(top * 0.62, 46), '#fff', { max: aw * 0.94 });
    const m = tm.pids.length; let best = { r: 0 }; for (let cols = 1; cols <= m; cols++) { const rows = Math.ceil(m / cols), r = Math.min(aw / cols * 0.42, (ah - up) / rows * 0.36, 78); if (r > best.r) best = { r, cols, rows }; }
    tm.pids.forEach((pid, j) => { const b = d.people[pid], row = Math.floor(j / best.cols), inRow = row === best.rows - 1 ? m - row * best.cols : best.cols, cw = aw / best.cols, ch = (ah - up) / best.rows, z = pop((t - T.vs - 0.1 - j * 0.11 - i * 0.05) / 0.4); if (!z) return;
      const cx = x0 + sx + aw / 2 + (j - row * best.cols - (inRow - 1) / 2) * cw, cy = y0 + up + top + row * ch + ch * 0.42, me = pid === d.me; c.save(); c.translate(cx, cy); c.scale(z, z); face(c, b, 0, 0, best.r, me ? '#FFE347' : K);
      say(c, me ? `${b.name} (you)` : b.name, 0, best.r + Math.min(15, best.r * 0.4), Math.min(17, best.r * 0.5), me ? '#FFE347' : '#fff', { max: cw * 0.94, font: 'Rubik, system-ui, sans-serif', weight: 800, edge: 0.26 }); c.restore(); });
    c.restore();
  });
  const v = pop((t - T.vs - 0.15) / 0.35); if (v && n === 2) { c.save(); c.translate(W / 2, H / 2); c.rotate(-0.12); c.scale(v, v); const r = tall ? 34 : 46; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, q = r * (i % 2 ? 0.95 : 1.4); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = '#FFE347'; c.fill(); line(c, 5); say(c, 'VS', 0, 2, r * 0.95, '#fff', { edge: 0.24 }); c.restore(); }
}
/** One frame. d = { line: [{pid, team, num}], teams: [{name, color, pids}], people: {pid: {name, color, img, emImg, phase}}, me, rehearsal } */
export function drawTeamShow(c, W, H, t, d) {
  c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0); c.globalAlpha = 1;
  const n = d.line.length, T = timing(n), fy = H * 0.63, near = Math.min(W / 3.9, H * 0.15), far = Math.min(near, (W - 24) / (n * 0.86 + 0.5));
  const cur = clamp((t - T.count) / T.step, 0, n - 1), idx = Math.floor((t - T.count) / T.step), back = inout((t - T.counted - 0.05) / 0.95), out = inout((t - T.dyed + 0.15) / 0.7), mid = Math.max(far, Math.min(near, W / 4.6)), s = mix(mix(near, mid, back), far, out), gap = mix(1.06, 0.86, out);
  const glide = Math.floor(cur) + inout((cur % 1) * 1.6 - 0.6), edge = Math.min((n - 1) / 2, W / mid / 2 / 1.06 - 0.6), sweep = clamp((t - T.shirts) / WAVE, edge, Math.max(edge, n - 1 - edge)), cam = mix(mix(Math.min(n - 1, Math.max(0, glide)), sweep, back), (n - 1) / 2, out) * gap;
  gym(c, W, H, fy, cam, mix(near, Math.max(far, near * 0.7), out));
  const running = t >= T.run, X = i => W / 2 + (i * gap - cam) * s;
  d.line.forEach((l, i) => {
    const b = d.people[l.pid], tm = d.teams[l.team], arrive = 1.1 + i * 0.07, inn = ease((t - arrive) / 1.1), ct = t - T.count - i * T.step, dy = t - T.shirts - i * WAVE;
    let x = X(i) + (1 - inn) * (W + s * 2), hop = 0, run = inn < 0.97 ? 1 : 0;
    if (t < arrive) return;
    if (ct > 0 && ct < 0.36) hop = Math.sin(ct / 0.36 * Math.PI) * 0.7;
    if (t > T.dyed + 0.1 && t < T.run) hop = Math.abs(Math.sin((t - T.dyed) * 7 + b.phase)) * 0.35;
    if (running) { run = 1; const u = t - T.run; x += (l.team < d.teams.length / 2 ? -1 : 1) * (u * 0.25 + u * u) * W * 1.15; hop = Math.max(0, Math.sin(Math.min(u / 0.45, 1) * Math.PI)) * 0.9; }
    const look = t < T.shirts ? ease((t - T.look) / 0.35) : 1 - ease((t - T.dyed - 0.05) / 0.25), dyed = dy > 0;
    person(c, b, x, fy, s, { shirt: dyed ? tm.color : '#B9BBC6', num: dyed ? l.num : 0, look, hop, run, t, dye: dyed ? clamp(1 - dy / 0.4) : 0, you: l.pid === d.me && t > 2.6 && !running });
    if (t > T.count - 0.1 && t < T.counted + 0.2 && inn > 0.97 && Math.abs(x - W / 2) < s * 1.75) say(c, b.name, x, fy + s * 0.27, Math.max(12, s * 0.19), '#fff', { max: s * 1.0, font: 'Rubik, system-ui, sans-serif', weight: 800, edge: 0.28 });
    if (ct > 0 && t < T.counted + 0.1 && (idx === i || ct < T.step * 1.5)) bubble(c, `${l.num}!`, x, fy - s * (l.pid === d.me ? 2.85 : 2.5) - hop * s * 0.4, s * 0.5, pop(ct / 0.2) * (idx === i ? 1 : clamp(1 - (ct - T.step) / 0.15)), { fill: '#FFE347' });
  });
  // Coach in front, working down the line
  const cs = H * 0.25, cin = ease((t - 1.0) / 0.7), cx = -cs + (cs + W * 0.5 - Math.min(W * 0.31, 330)) * cin - (running ? ((t - T.run) / 0.6) ** 2 * W : 0), counting = t > T.count && t < T.counted;
  const lines = [[1.8, 2.95, 'LINE UP!'], [3.0, T.count + 0.05, 'COUNT OFF! 1s AND 2s'.replace('1s AND 2s', d.teams.length === 2 ? '1s AND 2s' : `1 TO ${d.teams.length}`)], [T.counted + 0.15, T.shirts - 0.1, 'NOW LOOK DOWN…'], [T.dyed + 0.05, T.run + 0.2, 'THAT’S YOUR TEAM!']];
  const now = lines.find(([a, b]) => t >= a && t < b), shout = now ? Math.abs(Math.sin(t * 14)) : 0;
  coach(c, cx, H * 0.965, cs, { t, point: counting ? 0.82 + 0.18 * Math.sin(((t - T.count) / T.step % 1) * Math.PI) : 0, shout, walk: t < 1.7 || counting || running });
  if (now && !running) bubble(c, now[2], W / 2, H * 0.715, Math.min(30, W * 0.066), pop((t - now[0]) / 0.22), { max: W * 0.8, tail: cx + cs * 0.1 - W / 2, hug: true });
  // title card, wipes off
  const off = inout((t - 1.15) / 0.6); if (off < 1) { c.save(); c.translate(0, -H * off); c.fillStyle = '#12352B'; c.fillRect(0, 0, W, H); c.strokeStyle = '#B87A2E'; c.lineWidth = 22; c.strokeRect(0, 0, W, H); c.strokeStyle = K; c.lineWidth = 3; c.strokeRect(11, 11, W - 22, H - 22);
    const z = pop(t / 0.35); c.translate(W / 2, H * 0.44); c.scale(z, z); say(c, 'TEAM NIGHT', 0, 0, Math.min(84, W * 0.14), '#FFE347', { max: W * 0.82 }); say(c, d.sub || '', 0, Math.min(84, W * 0.14) * 1.05, Math.min(30, W * 0.055), '#fff', { max: W * 0.8, edge: 0 }); c.restore(); }
  // the "split": a fed-up bowling ball barrels up the lane at them and the two colors dive apart
  const bt = (t - T.run + 0.75) / 0.95; if (bt > 0 && t < T.vs) {
    const q = clamp(bt), z = 1 / (1 + 2.2 * q), r = near * 2.1 * z, by = mix(H * 1.3, fy + near * 0.1, 1 - (1 - q) ** 1.6) - r * 0.75, gone = bt > 1 ? (bt - 1) * 1.2 : 0;
    c.globalAlpha = clamp(1 - gone); angryBall(c, W / 2, by - gone * near * 0.6, r * (1 - gone * 0.4), t); c.globalAlpha = 1;
  }
  const sp = t - T.run - 0.05; if (sp > 0 && t < T.vs + 0.2) { const z = pop(sp / 0.3), sz = Math.min(120, W * 0.21); c.save(); c.translate(W / 2, H * 0.27); c.rotate(-0.09 + Math.sin(sp * 30) * 0.02 * clamp(1 - sp / 0.5)); c.scale(z, z * 1.15);
    for (let i = 7; i > 0; i--) say(c, 'SPLIT!', i * sz * 0.018, i * sz * 0.022, sz, '#7B2FF7', { max: W * 0.86, edge: i === 7 ? 0.16 : 0 });
    const g = c.createLinearGradient(0, -sz / 2, 0, sz / 2); g.addColorStop(0, '#FFF9C9'); g.addColorStop(0.48, '#FFD02E'); g.addColorStop(0.52, '#FF7A1A'); g.addColorStop(1, '#FF2E93'); say(c, 'SPLIT!', 0, 0, sz, g, { max: W * 0.86, edge: 0.12 }); c.restore(); }
  if (t > T.vs - 0.35) finale(c, W, H, t, T, d);
  if (d.rehearsal) say(c, 'REHEARSAL · NOT THE REAL TEAMS', W / 2, t > T.vs - 0.35 ? H - 92 : 92, Math.min(18, W * 0.038), '#FFE347');
  const bye = clamp((t - (T.end - 0.4)) / 0.4); if (bye) { c.globalAlpha = bye; c.fillStyle = '#07040E'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}

/* What it sounds like (names are in sound.js) */
export function drawCues(d) {
  const n = d.line.length, T = timing(n);
  return [[0, 'hit'], [0.1, 'music', T.look - 0.1, 'jam', 0.8], [1.2, 'steps', 1.2 + n * 0.07], [1.75, 'whistle', 0.5], [3.0, 'whistle', 0.3],
    ...d.line.map((l, i) => [T.count + i * T.step, 'snap', l.num]), [T.look + 0.1, 'drum', T.shirts - T.look - 0.1],
    ...d.line.map((l, i) => [T.shirts + i * WAVE, 'snap', l.num]), [T.run - 0.75, 'roll', 0.8], [T.run - 0.05, 'crash'], [T.run + 0.05, 'boing'], [T.run + 0.8, 'whoosh'],
    [T.vs - 0.1, 'hit'], [T.vs, 'music', 5.8, 'jam'], [T.vs + 2.6, 'cheer', 2.6]];
}
/* ---------- when it plays ---------- */
export function installTeamDraw({ S, P, colorOf, fetchGames, route, leader = () => null }) {
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth ? i : null); i.onerror = () => r(null); i.src = src; });
  async function play(teams, date, rehearsal, night = date) {
    const d = { teams: teams.map((t, i) => ({ ...t, color: teamColor(t, i) })), line: lineFor(teams, date), people: {}, me: S.me?.playerId, rehearsal, sub: S.data.league.name };
    d.line.forEach((l, i) => { const p = P(l.pid); d.people[l.pid] = { name: p.name, color: colorOf(p), img: null, emImg: null, phase: i * 1.7 }; });
    const ready = Promise.all(d.line.map(async l => { const src = P(l.pid).photo; if (src) d.people[l.pid].img = await load(src); if (!d.people[l.pid].img) { const e = emblemArt(P(l.pid))?.img; if (e) d.people[l.pid].emImg = await load(e); } }));
    const key3 = S.data.teamNights?.[night]?.scene; // a 3D scene from teamdraw3d.js (ufo, bomb, bowl); the gym class is the default, and the backup on phones without 3D
    // Open spots for people who show up after the draw (Nick, Dec 30 2026): one more than the bigger team on each side, until late check-in closes. The shorter team fills first, same as the server.
    const lateTo = S.data.lateCheckIn?.to?.split(':').map(Number), stillOpen = lateTo && (rehearsal || Date.now() < zonedTime(night, ...lateTo, S.data.league.timezone || 'America/New_York').getTime()), most = Math.max(...teams.map(t => t.pids.length));
    d.open = teams.map(t => stillOpen ? most + 1 - t.pids.length : 0); d.late = new Set((S.games?.attendance?.[night]?.yes || []).filter(x => x.late).map(x => x.pid));
    if (key3 === 'move' && d.teams.length === 2) try { // Move Move Move: the 70s cop show (teamdraw-move.js), with its song for signed-in bowlers
      const m = await import('./teamdraw-move.js'), L = S.data.league, clock = hm => { const [h, mm] = String(hm).split(':').map(Number); return `${h % 12 || 12}:${String(mm).padStart(2, '0')}`; };
      const files = m.caseFiles(aggregate(S.data, S.nights || []), d.line.map(l => l.pid), new Set(d.line.map(l => l.pid).filter(id => P(id).guest)), P, d.late, d.top = leader()); for (const id in d.people) { d.people[id].file = files[id]; d.people[id].hasPhoto = !!P(id).photo; }
      d.line = m.lineup(d, seeded('move' + date));
      try { d.proj = projectTeams(S.data, (S.nights || []).filter(n => n.date !== night), d.teams, null, S.data.teamNights?.[night]?.avgs); } catch (e) { console.warn('No projections', e); } // on the final board
      d.where = String(L.venue || 'Kingstown Bowl').toUpperCase(); d.when = `${new Date(night + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()}, ${clock(drawTimeStr(night))} PM`; d.first = clock(L.startTime || '19:15');
      const tryout = document.createElement('canvas'); tryout.width = 60; tryout.height = 100; const cut = d.cut = m.plan(d); for (const t of [2, 9, 17, 22].map(cut.at).concat([46, 50, 62, 70].map(cut.when))) m.drawMove(tryout.getContext('2d'), 60, 100, t, { ...d });
      const arrows = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') m.call(d, e.key === 'ArrowLeft' ? 0 : 1); }; addEventListener('keydown', arrows);
      return await stage((c, W, H, t) => m.drawMove(c, W, H, t, d), cut.end, { tapSkips: false, ready: Promise.all([ready, ...['"Bowlby One SC"', 'Anton'].map(f => document.fonts.load('40px ' + f))]), cues: m.moveCues(d), song: S.me ? getSong(m.SONG) : null, edit: cut.edit, mount: cv => { d.flair = flairLayer(cv, d); cv.addEventListener('pointerdown', e => m.call(d, e.clientX < innerWidth / 2 ? 0 : 1)); } }).finally(() => removeEventListener('keydown', arrows)); // tap a side (or the arrow keys) to call the team before the stamp lands
    } catch (e) { console.warn('Move Move Move scene unavailable, using the gym one', e); }
    if (key3 && key3 !== 'gym' && key3 !== 'move' && d.teams.length === 2) try {
      const m = await import('./teamdraw3d.js'), T = m.SCENES[key3].timing(d.line.length), tryout = document.createElement('canvas'); tryout.width = 60; tryout.height = 100;
      const plain = { ...d, people: Object.fromEntries(Object.entries(d.people).map(([k, p]) => [k, { ...p }])) }; // its own copies, so faces aren't cached before the photos load
      m.SCENES[key3].draw(tryout.getContext('2d'), 60, 100, T.a + 1, plain);
      return await stage((c, W, H, t) => { m.drawScene3d(c, W, H, t, d, key3); if (rehearsal) say(c, 'REHEARSAL · NOT THE REAL TEAMS', W / 2, t > T.vs - 0.35 ? H - 92 : 92, Math.min(18, W * 0.038), '#FFE347'); }, T.end, { tapSkips: false, ready, cues: m.cues3d(d, key3) });
    } catch (e) { console.warn('3D scene unavailable, using the gym one', e); }
    await stage((c, W, H, t) => drawTeamShow(c, W, H, t, d), timing(d.line.length).end, { tapSkips: false, ready, cues: drawCues(d) });
  }
  // Everyone's own title and emblem, exactly as the site shows them, on a layer over the canvas. The scene says where each one goes, every frame.
  function flairLayer(cv, d) {
    const layer = document.createElement('div'), items = {}; layer.className = 'sc-fl'; layer.setAttribute('aria-hidden', 'true'); cv.after(layer);
    for (const l of d.line) { const p = P(l.pid), o = items[l.pid] = {}; for (const [k, a] of [['title', titleArt(p)], ['emblem', emblemArt(p)]]) if (a) { const el = document.createElement('div'); el.className = 'tcard'; el.innerHTML = a.html; layer.append(el); o[k] = { el, on: false, at: '' }; } }
    return { has: (pid, k) => !!items[pid]?.[k],
      // center (x, y) in the canvas's current drawing space, as big as fits in w × h, times z
      put(c, pid, k, x, y, w, h, z = 1) { const o = items[pid]?.[k]; if (!o || z <= 0) return; if (!o.on) { o.w = o.el.offsetWidth || 1; o.h = o.el.offsetHeight || 1; }
        const m = c.getTransform(), q = c.canvas.clientWidth / c.canvas.width, s = Math.min(w / o.w, h / o.h) * z, f = v => +(v * q).toFixed(4), t = `matrix(${f(m.a)},${f(m.b)},${f(m.c)},${f(m.d)},${f(m.e + m.a * x + m.c * y)},${f(m.f + m.b * x + m.d * y)}) scale(${s.toFixed(4)}) translate(-50%,-50%)`; if (t !== o.at) o.el.style.transform = o.at = t; o.seen = true; },
      flush(show = 1) { layer.style.opacity = show; for (const id in items) for (const k in items[id]) { const o = items[id][k]; if (!!o.seen !== o.on) { o.on = !!o.seen; o.el.style.visibility = o.on ? 'visible' : 'hidden'; } o.seen = false; } } };
  }
  const getSong = k => fetch('/api/scene-song?k=' + k).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  // #/?song (Nick only): put the clip in for tonight's draw. The clip is timed to the scene, so a file of any other length is turned away.
  async function songBox() {
    const boss = S.me && S.me.playerId === S.data.league.commissioner, has = boss && !!(await getSong('move')), dlg = document.createElement('dialog');
    dlg.style.cssText = 'max-width:min(420px,calc(100vw - 32px));padding:20px;border:3px solid #111;border-radius:16px;background:#FFF8E6;color:#111;font:500 16px/1.45 Rubik,system-ui,sans-serif';
    const btn = 'min-height:48px;padding:0 16px;border:2px solid #111;border-radius:12px;font:700 16px Rubik,system-ui,sans-serif;cursor:pointer';
    dlg.innerHTML = `<h2 style="margin:0 0 8px;font:400 22px Bungee,Impact,sans-serif;color:#111;text-shadow:none">Team draw song</h2><p data-say role="status" style="margin:0 0 14px">${!boss ? 'Sign in as the commissioner first, then open this link again.' : has ? 'The song is in. Signed-in bowlers hear it when they tap “Tap for volume”.' : 'Pick move-move-move-clip.m4a. Only signed-in bowlers will hear it.'}</p>
      <input type="file" accept="audio/*,.m4a,.mp3" hidden><div style="display:flex;flex-wrap:wrap;gap:10px">${boss ? `<button type="button" data-pick style="${btn};background:#FFE347">${has ? 'Change it' : 'Pick the clip'}</button><button type="button" data-try ${has ? '' : 'hidden'} style="${btn};background:#00E5E8">Watch the rehearsal</button><button type="button" data-off ${has ? '' : 'hidden'} style="${btn};background:#fff">Take it out</button>` : ''}<button type="button" data-shut style="${btn};background:#fff">Close</button></div>`;
    const $ = q => dlg.querySelector(q), tell = t => { $('[data-say]').textContent = t; }, on = v => { $('[data-try]').hidden = $('[data-off]').hidden = !v; $('[data-pick]').textContent = v ? 'Change it' : 'Pick the clip'; }, file = $('input');
    $('[data-shut]').onclick = () => dlg.close(); dlg.onclose = () => dlg.remove(); document.body.append(dlg); dlg.showModal(); if (!boss) return;
    $('[data-pick]').onclick = () => file.click(); $('[data-try]').onclick = () => { dlg.close(); location.hash = '#/?teamdrawtest'; };
    $('[data-off]').onclick = async () => { const r = await fetch('/api/scene-song?k=move', { method: 'DELETE' }).catch(() => null); if (r?.ok) { on(false); tell('Taken out. The draw plays its own tune instead.'); } else tell('That didn’t go through. Try again.'); };
    file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; tell('Checking the clip…');
      try { const bytes = await f.arrayBuffer(), buf = await new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(bytes.slice(0)); if (Math.abs(buf.duration - 38.45) > 0.6) return tell('That’s not the timed clip (it should be 38 seconds). Pick move-move-move-clip.m4a.');
        tell('Sending…'); const r = await fetch('/api/scene-song?k=move', { method: 'POST', headers: { 'content-type': f.type || 'audio/mp4' }, body: bytes }), j = await r.json().catch(() => ({})); if (!r.ok) return tell(j.error || 'That didn’t go through. Try again.'); on(true); tell('The song is in for tonight. Watch the rehearsal to hear it.'); } catch (e) { console.error(e); tell('Your browser couldn’t read that file. Pick move-move-move-clip.m4a.'); } };
  }
  const key = date => 'cb_draw_' + date;
  const typing = () => document.querySelector('dialog[open]') || document.activeElement?.matches?.('input,textarea,select');
  let asked = 0;
  async function check() {
    if (document.hidden || stageBusy() || S.sample || !S.data || S.apiDown) return;
    if (/^#\/\?song/.test(location.hash)) { history.replaceState(null, '', '#/'); return songBox(); }
    const nn = nextNight(S.data, new Date()), date = nn?.date, test = /^#\/\?teamdrawtest/.test(location.hash), again = !test && /^#\/\?teamdraw/.test(location.hash);
    if (test) {
      history.replaceState(null, '', '#/');
      let ids = (S.games?.attendance?.[date]?.yes || []).map(x => x.pid).filter(id => S.players[id]); if (ids.length < 4) ids = S.active.slice(0, 10).map(p => p.id);
      ids = shuffled(ids, Math.random); const names = S.data.teamNights?.[date]?.names || ['Team Red', 'Team Blue'];
      return play(names.map((name, i) => ({ name, pids: ids.filter((_, j) => j % names.length === i) })), 'test' + Math.random(), true, date);
    }
    const night = date && S.data.teamNights?.[date] ? date : null;
    const teams = night && teamsFor(S.data, night, S.games);
    if (again) { history.replaceState(null, '', '#/'); if (teams) return play(teams, night); return; }
    if (!night) return;
    const [h, m] = drawTimeStr(night).split(':').map(Number), due = zonedTime(night, h, m, S.data.league.timezone || 'America/New_York').getTime();
    if (Date.now() < due || Date.now() >= due + SHOW_MIN * 60e3) return;
    if (!teams) { // the moment it's due, ask for the draw instead of waiting for the 45s refresh
      if (Date.now() - asked < 4000) return; asked = Date.now();
      const g = await fetchGames(); if (g) S.games = g; return;
    }
    if (typing()) return;
    try { if (localStorage.getItem(key(night))) return; localStorage.setItem(key(night), '1'); } catch { return; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return route();
    await play(teams, night); const y = scrollY; route(); scrollTo(0, y);
  }
  check(); setInterval(() => check().catch(console.error), 700); addEventListener('hashchange', () => check().catch(console.error));
}
