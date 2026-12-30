// "Move Move Move" team draw (Nick, Dec 30 2026): a 70s cop show. Two cop-balls (Officer Red, Officer Blue) bust everyone who checked in,
// one per bass hit, then both squads chase The Last Pin (the runaway from Nick's Dec 29 cartoon) and the real teams go up on the lineup wall.
// Same inputs as the other scenes: d = {line:[{pid,team,num}], teams:[{name,color,pids}], people:{pid:{name,color,img,emImg,phase,file}}, me, when, where, first, flair}
// d.open = [red, blue] empty spots left on each team for late check-ins (0 or missing = none)
// d.proj (optional) = E.projectTeams(): each bowler's projected series and each team's total, on the final board
// d.flair (optional) puts each bowler's real title and emblem over the canvas: see flairLayer in teamdraw.js. No initials anywhere: their photo, else their emblem, else their own ball.
// Every cut sits on a measured bar line of Nick's copy of the song (clip = song 8.000s to 46.200s). The song file is NOT in this repo or in
// public/: it lives on the account server and only signed-in bowlers get it (GET /api/scene-song). Without it, sound.js plays its own `chase` tune.
import { person, face, standIn, clamp, ease, inout, pop } from './teamdraw.js';

/* ---------- time: scene seconds <-> beats (4 per bar, beat 16 = first bass hit) ---------- */
const BAR = [0.05, 1.87, 3.69, 5.49, 7.28, 9.08, 10.88, 12.67, 14.46, 16.23, 18.02, 19.80, 21.58, 23.31, 25.04, 26.79, 28.53, 30.28, 32.04, 33.79, 35.55, 37.3, 39.05];
export const SONG = 'move';
const CLIP_END = 38.1, PICKS = 16, MOVE = 45, CHASE = 48, SPLITS = 56, CRASH = 60, BOARD = 64, STING = 80;
const words = v => String(v || '').split(/\s+/).filter(Boolean).length, MOST = 116, GAG = 8; // MOST = beats of booking cards on a packed night; GAG = beats for the snack bar
const total = G => G.reduce((a, g) => a + g, 0), run = (a, z) => Array.from({ length: z - a + 1 }, (_, i) => a + i), again = k => Array.from({ length: Math.max(0, k) }, () => [8, 9]).flat();
/* How long each card stays up: 6 beats (2.6s), 8 with a bio, 10 with a long one (Nick, Dec 30 2026: the first longer cut spent "too long on each persons profile"; it was 8 to 16) */
const beatsFor = p => { const w = words(p?.file?.bio); return w > 12 ? 10 : w > 4 ? 8 : 6; };
/* The snack bar gag sits between two cards near the middle, exactly where the strings come in, so the cards before it have to fill 32 beats plus whole 8s.
   Returns where it goes and how many beats have to be padded, or null for a small crowd. */
function gagSpot(G) {
  const n = G.length, all = total(G); let best = null; if (n < 8) return null;
  for (let c = Math.ceil(n * 0.35); c <= Math.floor(n * 0.7); c++) { const a = total(G.slice(0, c)), k1 = Math.max(0, Math.ceil((a - 32) / 8)), padA = 32 + 8 * k1 - a, need = GAG + all - a + 3; let m = 1; while ((8 + m) * 4 + 1 < need) m += 2;
    const padB = (8 + m) * 4 + 1 - need, cost = padA + padB + Math.abs(c - n / 2) * 0.4; if (padA + padB <= 10 && (!best || cost < best.cost)) best = { c, k1, m, padA, padB, cost }; }
  return best;
}
const lengths = d => { const G = d.line.map(l => beatsFor(d.people[l.pid])); while (total(G) > MOST) { const i = G.lastIndexOf(Math.max(...G)); if (G[i] <= 4) break; G[i] -= 2; } return G; };
/* The order they get busted in. Random, so the next team can't be guessed from the last one, but the same on every phone (seeded with the night). Out of 500 shuffles it keeps one that
   fits the music, opens on somebody with a photo, spreads out the empty profiles and never has four of one team in a row. */
export function lineup(d, rnd) {
  let best = null; const blank = l => !d.people[l.pid].img && !d.people[l.pid].hasPhoto && !words(d.people[l.pid].file?.bio);
  for (let i = 0; i < 500; i++) { const line = [...d.line]; for (let j = line.length - 1; j > 0; j--) { const q = Math.floor(rnd() * (j + 1)); [line[j], line[q]] = [line[q], line[j]]; }
    let cost = d.people[line[0].pid].hasPhoto || d.people[line[0].pid].img ? 0 : 6, same = 1; for (let j = 1; j < line.length; j++) { same = line[j].team === line[j - 1].team ? same + 1 : 1; if (same > 3) cost += 9; if (same === 3) cost += 1; if (blank(line[j]) && blank(line[j - 1])) cost += 3; }
    if (line[line.length - 1].pid === d.top) cost += 9; const g = gagSpot(lengths({ ...d, line })); cost += g ? g.padA + g.padB : line.length < 8 ? 0 : 20; if (!best || cost < best.cost) best = { cost, line }; if (cost === 0) break; }
  return best?.line || d.line;
}
/* The cut (Nick, Dec 30 2026: "The video can be longer if needed to get all profiles and everything in there"): everyone gets a booking card, so the scene grows with the crowd.
   The clip stays the same file: its bars 4 to 19 are played again on their bar lines to fill the time (riff, strings, riff, the way the record goes), and `edit` tells sound.js which
   piece plays when. Beats: 0-16 the opening, then the cards, then MOVE and everything after it, numbered as in the original 38 seconds and pushed back by `shift`. */
export function plan(d) {
  const G = lengths(d), spot = gagSpot(G), S = []; let mid;
  const pad = (a, z, by) => { for (; by >= 2; by -= 2) { const part = G.slice(a, z); G[a + part.indexOf(Math.min(...part))] += 2; } };
  if (spot) { const { c, k1, m } = spot; pad(0, c, spot.padA); pad(c, G.length, spot.padB); mid = [...run(4, 9), ...again(k1), 10, 11, ...run(12, 19), ...(m < 7 ? again((m - 1) / 2) : [...run(4, 9), ...again((m - 7) / 2)]), 10]; }
  else { let bars = Math.max(7, Math.ceil((total(G) + 2) / 4)); if (bars % 2 === 0) bars++; pad(0, G.length, bars * 4 + 1 - total(G) - 3); // the riff goes in pairs of bars, so an odd count lines up with the last fill
    mid = bars < 15 ? [...run(4, 9), ...again((bars - 7) / 2), 10] : [...run(4, 9), ...again((bars - 15) / 2), 10, 11, ...run(4, 10)]; }
  const seq = [...run(0, 3), ...mid, 11, ...run(12, 21)], T = [BAR[0]]; seq.forEach((q, i) => T.push(T[i] + BAR[q + 1] - BAR[q]));
  const at = b => { const i = Math.max(0, Math.min(seq.length - 1, Math.floor(b / 4))); return T[i] + (b / 4 - i) * (T[i + 1] - T[i]); }, beatAt = t => { let i = 0; while (i < seq.length - 1 && t >= T[i + 1]) i++; return 4 * (i + (t - T[i]) / (T[i + 1] - T[i])); };
  const end = T[seq.length - 1] + CLIP_END - BAR[21], edit = [[0, 0]]; seq.forEach((q, i) => { if (i && q !== seq[i - 1] + 1) edit.push([T[i], BAR[q]]); });
  edit.forEach((e, i) => { e[2] = (edit[i + 1]?.[0] ?? end + 0.3) - e[0]; });
  let b = PICKS, gag = null; G.forEach((g, i) => { if (spot && i === spot.c) { gag = b; b += GAG; } S.push(b); b += g; });
  const R = G.map((g, i) => S[i] + (g >= 6 ? g - 3 : 2)), shift = 4 * (mid.length - 7); // R = when the team stamp lands (on the snare)
  return plan.last = { S, G, R, gag, last: b, seq, T, at, beatAt, end, edit, shift, when: q => at(q + shift) }; // when(b) = scene time of a beat from MOVE on
}
/* Call it (Nick, Dec 30 2026: "add something else to catch some interest of players"): tap the left half of the screen for red or the right half for blue before the stamp lands. */
export function call(d, side) { const b = d.beat ?? -1, { S, R } = d.cut; let i = -1; S.forEach((x, j) => { if (b >= x) i = j; }); if (i < 0 || b >= R[i] || (d.cut.gag != null && b >= d.cut.gag && b < d.cut.gag + GAG)) return false; (d.calls ??= {})[i] = side; return true; }
const score = (d, b = 1e9) => { const k = Object.keys(d.calls || {}).filter(i => b >= d.cut.R[i]); return { of: k.length, hit: k.filter(i => d.line[i].team === d.calls[i]).length }; };
const RANK = [[0.85, 'CHIEF.'], [0.65, 'DETECTIVE.'], [0.45, 'MALL COP.'], [0, 'ACCOMPLICE.']];

/* ---------- drawing kit (virtual units: the short side is about 1080 wide) ---------- */
const PI = Math.PI, TAU = PI * 2, K = '#1B0F0C';
const C = { cream: '#F9EBCB', org: '#F2662A', mus: '#F7B733', red: '#D2302A', blue: '#2560C4', teal: '#17868A', brown: '#6B3420', plum: '#4A1E3F', white: '#FFF8E6', wood: '#E2A55B' };
let VW = 1080, VH = 1920, CX = 540;
const lerp = (a, b, t) => a + (b - a) * t, seg = (x, a, b) => clamp((x - a) / (b - a)), hit = (b, a, k = 5) => b < a ? 0 : Math.exp(-(b - a) * k), back = t => t <= 0 ? 0 : pop(t);
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); };
const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
const paint = (c, f, s, lw) => { if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const shake = (c, a, b) => c.translate((rnd(b * 91) - 0.5) * a, (rnd(b * 57 + 3) - 0.5) * a);
const BIG = '"Bowlby One SC", Impact, sans-serif', TALL = 'Anton, Impact, sans-serif';
function text(c, s, x, y, size, { font = BIG, fill = C.cream, lw = 0, sh = 0, align = 'center', max = 0, ink = K } = {}) {
  c.save(); c.font = `400 ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'alphabetic'; let w = c.measureText(s).width;
  if (max && w > max) { const q = max / w; size *= q; lw *= q; sh *= q; w = max; c.font = `400 ${size}px ${font}`; }
  c.lineJoin = 'round'; if (sh) { c.fillStyle = c.strokeStyle = ink; c.lineWidth = lw || 1; for (let i = sh; i > 0; i -= 5) { if (lw) c.strokeText(s, x + i, y + i); else c.fillText(s, x + i, y + i); } }
  if (lw) { c.strokeStyle = ink; c.lineWidth = lw; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); c.restore(); return w;
}
function sunburst(c, x, y, a, b, rot, n = 16) { c.fillStyle = a; c.fillRect(-90, -90, VW + 180, VH + 180); c.fillStyle = b; const R = VW + VH; for (let i = 0; i < n; i++) { const t = rot + i * TAU / n; poly(c, [[x, y], [x + Math.cos(t) * R, y + Math.sin(t) * R], [x + Math.cos(t + PI / n) * R, y + Math.sin(t + PI / n) * R]]); c.fill(); } }
// Halftone dots are drawn once per size, then reused (they're far too many circles to draw every frame on a phone)
const TONES = new Map();
function tone(c, name, x0, y0, w, h, col, fn, st = 34, al = 0.55) {
  const id = [name, Math.round(w), Math.round(h)].join(); let cv = TONES.get(id);
  if (!cv) { if (TONES.size > 24) TONES.clear(); cv = document.createElement('canvas'); cv.width = Math.ceil(w / 2); cv.height = Math.ceil(h / 2); const x = cv.getContext('2d'); x.scale(0.5, 0.5); x.fillStyle = col; x.beginPath();
    for (let j = 0, yy = 0; yy < h; yy += st / 2, j++) for (let xx = (j % 2) * st / 2; xx < w; xx += st) { const r = fn(xx / w, yy / h) * st / 2; if (r > 0.8) { x.moveTo(xx + r, yy); x.arc(xx, yy, r, 0, TAU); } } x.fill(); TONES.set(id, cv); }
  c.save(); c.globalAlpha = al; c.drawImage(cv, x0, y0, w, h); c.restore();
}
function glow(c, x, y, r, col, a = 1) { if (a <= 0.01) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.save(); c.globalAlpha = Math.min(1, a); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }
function speed(c, x, y, n, seed, col, al, r0 = 420, wd = 0.014) { c.save(); c.globalAlpha = al; c.fillStyle = col; const R = VW + VH; for (let i = 0; i < n; i++) { const a = rnd(seed + i) * TAU, s = r0 * (1 + rnd(seed + i * 3.3) * 0.7), w = wd * (0.4 + rnd(seed + i * 7.7)); poly(c, [[x + Math.cos(a) * s, y + Math.sin(a) * s], [x + Math.cos(a - w) * R, y + Math.sin(a - w) * R], [x + Math.cos(a + w) * R, y + Math.sin(a + w) * R]]); c.fill(); } c.restore(); }
function aviators(c, x, y, w, gl = 0.25) {
  const s = w / 2; c.save(); c.translate(x, y);
  const lens = k => { c.beginPath(); c.moveTo(k * s * 0.12, -s * 0.26); c.bezierCurveTo(k * s * 0.45, -s * 0.36, k * s * 0.92, -s * 0.34, k * s * 0.96, -s * 0.16); c.bezierCurveTo(k * s, s * 0.22, k * s * 0.72, s * 0.46, k * s * 0.5, s * 0.42); c.bezierCurveTo(k * s * 0.26, s * 0.38, k * s * 0.1, s * 0.08, k * s * 0.12, -s * 0.26); c.closePath(); };
  for (const k of [-1, 1]) { lens(k); const g = c.createLinearGradient(0, -s * 0.35, 0, s * 0.45); g.addColorStop(0, '#120A12'); g.addColorStop(0.6, '#3A2030'); g.addColorStop(1, '#B0522A'); c.fillStyle = g; c.fill(); c.save(); lens(k); c.clip(); c.globalAlpha = 0.55; c.fillStyle = '#FFE9BC'; const q = (gl * 2.6 - 0.8) * s;
    poly(c, [[k * s * 0.5 + q - s * 0.12, -s * 0.5], [k * s * 0.5 + q + s * 0.06, -s * 0.5], [k * s * 0.5 + q - s * 0.22, s * 0.6], [k * s * 0.5 + q - s * 0.4, s * 0.6]]); c.fill(); c.restore(); lens(k); paint(c, null, K, s * 0.1); lens(k); paint(c, null, '#F3C04A', s * 0.05); }
  for (const [yy, b] of [[-s * 0.24, -0.03], [-s * 0.12, -0.06]]) for (const [cc, lw] of [[K, 0.1], ['#F3C04A', 0.05]]) { c.beginPath(); c.moveTo(-s * 0.14, yy); c.quadraticCurveTo(0, yy + b * s * 1.4, s * 0.14, yy); paint(c, null, cc, s * lw); }
  c.restore();
}
const COP = [{ m: C.red, d: '#8E1717', l: '#F5796A', lamp: '#FF3B30', dk: '#A81F22' }, { m: C.blue, d: '#153A7E', l: '#7FB0F7', lamp: '#3FA0FF', dk: '#1B4C9F' }];
// A cop: bowling ball, aviators, mustache, light bar on the roof
function cop(c, x, y, r, i, { rot = 0, sq = 0, siren = 0, shades = 1, glint = 0.25, stache = 1 } = {}) {
  const q = COP[i]; c.save(); c.translate(x, y); c.scale(1 + sq, 1 - sq);
  if (siren) { const on = Math.floor(siren * 2) % 2, bw = r * 0.62, by = -r * 1.02; glow(c, (on ? -1 : 1) * bw * 0.6, by - r * 0.15, r * 1.7, q.lamp, 0.8); // roof light bar, two lamps taking turns
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * r * 0.03, by); c.lineTo(k * r * 0.03, by - r * 0.27); c.lineTo(k * bw * 0.84, by - r * 0.27); c.quadraticCurveTo(k * bw, by - r * 0.27, k * bw, by); c.closePath(); paint(c, (k < 0) === !!on ? '#FFF1C9' : q.lamp, K, r * 0.05); }
    c.beginPath(); c.rect(-bw * 1.12, by - r * 0.02, bw * 2.24, r * 0.13); paint(c, '#C9CDD6', K, r * 0.045); }
  c.save(); circ(c, 0, 0, r); c.clip(); c.fillStyle = q.m; c.fillRect(-r, -r, 2 * r, 2 * r); c.save(); c.rotate(rot); c.lineCap = 'round';
  for (let j = 0; j < 5; j++) { const yy = (j - 2) * r * 0.42; c.beginPath(); c.moveTo(-r * 1.1, yy); c.bezierCurveTo(-r * 0.4, yy - r * 0.38, r * 0.2, yy + r * 0.42, r * 1.1, yy - r * 0.1); c.strokeStyle = j % 2 ? q.l : q.d; c.globalAlpha = 0.48; c.lineWidth = r * (0.05 + 0.05 * (j % 3)); c.stroke(); } c.restore();
  c.fillStyle = q.d; c.globalAlpha = 0.85; c.beginPath(); c.rect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); c.arc(-r * 0.2, -r * 0.22, r * 1.02, 0, TAU, true); c.fill(); c.globalAlpha = 1;
  const cs = Math.cos(rot), sn = Math.sin(rot); for (const [hx, hy] of [[-0.17, -0.6], [0.17, -0.6], [0, -0.34]]) { circ(c, (hx * cs - hy * sn) * r, (hx * sn + hy * cs) * r, r * 0.095); c.fillStyle = K; c.fill(); }
  c.fillStyle = C.white; c.globalAlpha = 0.9; c.rotate(-0.7); c.beginPath(); c.ellipse(0, -r * 0.78, r * 0.3, r * 0.08, 0, 0, TAU); c.fill(); c.restore();
  circ(c, 0, 0, r); paint(c, null, K, Math.max(5, r * 0.055)); if (stache) { c.beginPath(); c.moveTo(0, r * 0.42); c.bezierCurveTo(-r * 0.16, r * 0.34, -r * 0.4, r * 0.4, -r * 0.52, r * 0.7); c.bezierCurveTo(-r * 0.36, r * 0.66, -r * 0.16, r * 0.7, 0, r * 0.58); c.bezierCurveTo(r * 0.16, r * 0.7, r * 0.36, r * 0.66, r * 0.52, r * 0.7); c.bezierCurveTo(r * 0.4, r * 0.4, r * 0.16, r * 0.34, 0, r * 0.42); c.closePath(); paint(c, C.brown, K, r * 0.045); }
  if (shades) aviators(c, 0, r * 0.08 - (1 - shades) * r * 4, r * 1.62, glint); c.restore();
}
function shoe(c, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); const out = () => { c.beginPath(); c.moveTo(-s * 0.32, -s * 0.42); c.lineTo(s * 0.12, -s * 0.46); c.bezierCurveTo(s * 0.3, -s * 0.25, s * 0.8, -s * 0.3, s * 0.86, 0); c.lineTo(-s * 0.36, 0); c.closePath(); }; out(); paint(c, C.red, K, s * 0.12); c.save(); out(); c.clip(); c.fillStyle = C.cream; c.fillRect(-s * 0.02, -s * 0.6, s * 0.3, s * 0.7); c.fillStyle = '#2F6FBF'; c.fillRect(s * 0.55, -s * 0.6, s * 0.5, s * 0.7); c.restore(); for (const [cc, lw] of [[K, 0.2], ['#C98A4B', 0.09]]) { c.beginPath(); c.moveTo(-s * 0.4, s * 0.02); c.lineTo(s * 0.9, s * 0.02); paint(c, null, cc, s * lw); } c.restore(); }
const PP = [[-0.068, 0], [-0.12, -0.12], [-0.163, -0.3], [-0.135, -0.47], [-0.07, -0.62], [-0.062, -0.7], [-0.082, -0.8], [-0.088, -0.89], [-0.055, -0.975], [0, -1]], PINP = PP.concat(PP.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
function pinPath(c) { const n = PINP.length, p = j => PINP[(j + n) % n]; c.beginPath(); c.moveTo(...PINP[0]); for (let i = 0; i < n; i++) { const a = p(i - 1), b = p(i), d = p(i + 1), e = p(i + 2); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } c.closePath(); }
// The Last Pin: bowling shoes, headband, sweating. s = height
function pin(c, x, y, s, { rot = 0, run = null, legs = 0, band = 0, sweat = 0, t = 0, air = false, eyes = 0, sq = 0 } = {}) {
  c.save(); c.translate(x, y); const hip = -0.3 * legs * 0.86 * s - (run != null ? Math.abs(Math.sin(run)) * 0.05 * s : 0);
  const leg = (ph, bk) => { let fx, fy, ang = 0; if (air) { fx = (bk ? -0.32 : 0.34) * s; fy = (bk ? -0.12 : -0.05) * s; ang = bk ? 0.7 : -0.4; } else { fx = Math.cos(ph) * 0.24 * s; const lift = Math.max(0, Math.sin(ph)); fy = -lift * 0.17 * s; ang = lift * 0.7 * (Math.cos(ph) < 0 ? 1 : 0.2) - (Math.cos(ph) > 0.6 ? 0.35 : 0); } const hx = (bk ? -0.03 : 0.03) * s; c.beginPath(); c.moveTo(hx, hip - 0.02 * s); c.quadraticCurveTo((hx + fx) / 2 + 0.09 * s, (hip + fy) / 2 - 0.02 * s, fx, fy - 0.05 * s); paint(c, null, K, s * 0.05); shoe(c, fx, fy, s * 0.13, ang); };
  const arm = (k, bk) => { const sw = run != null ? Math.sin(run + (bk ? PI : 0)) : 0, sy = hip - 0.5 * s; let hx = (k * 0.12 + sw * 0.2) * s, hy = hip - (0.36 + 0.08 * Math.abs(sw)) * s; if (air) { hx = (bk ? -0.36 : 0.34) * s; hy = hip - (bk ? 0.74 : 0.8) * s; } c.beginPath(); c.moveTo(k * 0.09 * s, sy); c.quadraticCurveTo(k * 0.26 * s, (sy + hy) / 2 + 0.05 * s, hx, hy); paint(c, null, K, s * 0.036); circ(c, hx, hy, s * 0.042); paint(c, C.white, K, s * 0.018); };
  if (legs) { leg((run || 0) + PI, true); arm(-1, true); }
  c.save(); c.translate(0, hip); c.rotate(rot); c.scale(s * (1 + sq), s * (1 - sq)); pinPath(c); c.fillStyle = C.white; c.fill(); c.save(); pinPath(c); c.clip(); c.fillStyle = '#D9BFA0'; c.beginPath(); c.moveTo(0.3, 0.1); c.lineTo(0.3, -1.1); c.lineTo(0.03, -1.1); c.bezierCurveTo(0.07, -0.8, 0, -0.68, 0.05, -0.5); c.bezierCurveTo(0.12, -0.28, 0.06, -0.1, 0.01, 0.1); c.closePath(); c.fill(); c.fillStyle = C.red; for (const yy of [-0.655, -0.725]) { c.beginPath(); c.ellipse(0, yy, 0.16, 0.022, 0, 0, TAU); c.fill(); } c.restore(); pinPath(c); paint(c, null, K, 0.022);
  if (band) { c.beginPath(); c.moveTo(-0.094, -0.88); c.quadraticCurveTo(0, -0.855, 0.094, -0.88); c.lineTo(0.09, -0.935); c.quadraticCurveTo(0, -0.91, -0.09, -0.935); c.closePath(); paint(c, C.teal, K, 0.014); for (const k of [0, 1]) for (const [cc, lw] of [[K, 0.04], [C.teal, 0.022]]) { const f = Math.sin(t * 18 + k) * 0.03; c.beginPath(); c.moveTo(-0.09, -0.905); c.quadraticCurveTo(-0.17, -0.94 + f, -0.25, -0.88 + f + k * 0.06); paint(c, null, cc, lw); } }
  if (eyes) { for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 0.034 + 0.008, -0.815, 0.028, 0.036, 0, 0, TAU); paint(c, '#fff', K, 0.01); circ(c, k * 0.034 - 0.004, -0.812, 0.011); c.fillStyle = K; c.fill(); } c.beginPath(); c.ellipse(0.006, -0.755, 0.02, 0.013 + 0.008 * Math.abs(Math.sin(t * 16)), 0, 0, TAU); c.fillStyle = K; c.fill(); }
  c.restore(); if (legs) { arm(1, false); leg(run || 0, false); }
  if (sweat) for (let i = 0; i < 5; i++) { const u = (t * 2.4 + i / 5) % 1; c.save(); c.translate(-(0.12 + u * 0.4) * s, hip - (1 + Math.sin(u * PI) * 0.1 - (i % 3) * 0.08) * s); c.rotate(-1.9); c.globalAlpha = 1 - u; c.beginPath(); c.moveTo(0, -0.05 * s); c.quadraticCurveTo(0.03 * s, 0, 0, 0.018 * s); c.quadraticCurveTo(-0.03 * s, 0, 0, -0.05 * s); paint(c, '#8FD8E8', K, s * 0.008); c.restore(); }
  c.restore();
}
const LOOPS = [C.org, C.mus, C.red, '#7DB84A', '#B56BC9', '#F28FA5', '#4FB3C6'];
function loop(c, x, y, r, a, i, tilt) { c.save(); c.translate(x, y); c.rotate(a); c.scale(1, tilt); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.arc(0, 0, r * 0.38, 0, TAU, true); c.fillStyle = LOOPS[Math.floor(rnd(i * 3.1) * LOOPS.length)]; c.fill(); circ(c, 0, 0, r); paint(c, null, K, r * 0.14); circ(c, 0, 0, r * 0.38); paint(c, null, K, r * 0.12); c.restore(); }
function burst(c, x, y, u, n, seed) { for (let i = 0; i < n; i++) { const a = rnd(seed + i) * TAU, v = 1500 * (0.35 + rnd(seed + i * 2.3)); loop(c, x + Math.cos(a) * v * u, y + Math.sin(a) * v * u + 800 * u * u, 52 * (0.6 + rnd(seed + i * 5.1)) * (1 + u), rnd(i) * 6 + u * 9 * (rnd(i + seed) - 0.5), i + seed, 0.35 + 0.65 * Math.abs(Math.cos(u * 7 + i))); } }
function dust(c, x, y, s, u) { for (let i = 0; i < 5; i++) { const q = (u + i / 5) % 1, r = s * 0.3 * (1 - q); circ(c, x - q * s * 2.2, y - Math.sin(q * 3) * s * 0.25 * (i % 2 + 0.5), r); paint(c, '#F3DDB4', K, 4); } }

/* ---------- sets ---------- */
function alley(c, lights) {
  const vx = CX, vy = VH * 0.37, near = VH + 160, lw = 880, P = (x, z) => { const s = (1 - z) ** 2; return [vx + x * (0.13 + 0.87 * s), vy + (near - vy) * s]; };
  c.fillStyle = '#12080F'; c.fillRect(-90, -90, VW + 180, VH + 180); const g = c.createLinearGradient(0, 0, 0, vy); g.addColorStop(0, '#2A0F2C'); g.addColorStop(1, '#5B1F3B'); c.fillStyle = g; c.globalAlpha = lights; c.fillRect(-90, -90, VW + 180, vy + 90); c.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { const on = clamp(lights * 4 - (3 - i)), u = i / 4, s = (1 - u) ** 2, y = vy - 190 - (vy - 190) * s, w = 170 + 980 * s, h = 10 + 34 * s; c.globalAlpha = 0.15 + 0.85 * on; c.fillStyle = on > 0.5 ? '#FFE6A8' : '#3A1A2A'; c.fillRect(vx - w / 2, y, w, h); c.globalAlpha = 1; glow(c, vx, y + h / 2, w * 0.75, '#FFB347', 0.5 * on); }
  const nl = Math.ceil(VW / 1080) + 1, k = clamp(lights * 1.2);
  for (let sd = -nl; sd <= nl; sd++) { const x0 = sd * lw * 1.26 - lw / 2, x1 = x0 + lw, gg = c.createLinearGradient(0, vy, 0, near); gg.addColorStop(0, sd ? '#8A4B22' : '#D98A3D'); gg.addColorStop(1, sd ? '#A65F2C' : '#F0B669'); poly(c, [P(x0, 0), P(x0, 1), P(x1, 1), P(x1, 0)]); c.globalAlpha = 0.12 + 0.88 * k; c.fillStyle = gg; c.fill(); c.globalAlpha = 1;
    for (let i = 0; i <= 8; i++) { const x = x0 + lw * i / 8; c.beginPath(); c.moveTo(...P(x, 0)); c.lineTo(...P(x, 1)); c.strokeStyle = 'rgba(90,40,12,.35)'; c.lineWidth = 3; c.stroke(); }
    for (const q of [[x0 - lw * 0.13, x0], [x1, x1 + lw * 0.13]]) { poly(c, [P(q[0], 0), P(q[0], 1), P(q[1], 1), P(q[1], 0)]); paint(c, '#1A0C16', K, 6); }
    if (!sd) for (let i = -3; i <= 3; i++) { const z = 0.42 - Math.abs(i) * 0.025, a = P(i * lw * 0.12, z), s = (1 - z) ** 2; poly(c, [[a[0], a[1] - 60 * s - 6], [a[0] + 22 * s + 3, a[1] + 50 * s + 4], [a[0] - 22 * s - 3, a[1] + 50 * s + 4]]); c.fillStyle = C.red; c.fill(); } }
  const dw = lw * 0.39; c.fillStyle = '#0E060C'; c.fillRect(vx - dw * 1.7, vy - 150, dw * 3.4, 150); c.fillStyle = lights > 0.6 ? C.teal : '#10262B'; c.fillRect(vx - dw * 1.9, vy - 262, dw * 3.8, 118); c.strokeStyle = K; c.lineWidth = 8; c.strokeRect(vx - dw * 1.9, vy - 262, dw * 3.8, 118);
  return P;
}
function rack(c, vx, by, s, skip = -1) { let id = 0; [[-1.5, -0.5, 0.5, 1.5], [-1, 0, 1], [-0.5, 0.5], [0]].forEach((r, i) => r.forEach(k => { if (id++ !== skip) pin(c, vx + k * s * 0.42 * (0.9 + i * 0.03), by + i * s * 0.075, s * (0.86 + i * 0.047)); })); }
// Sunset city, scrolling. gy = ground line
function city(c, gy, sc) {
  const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#3B1C5A'); g.addColorStop(0.45, '#D9447F'); g.addColorStop(0.8, '#F7913D'); g.addColorStop(1, '#FFD36B'); c.fillStyle = g; c.fillRect(-90, -90, VW + 180, VH + 180);
  const sy = gy * 0.55, R = Math.min(330, gy * 0.3); circ(c, CX, sy, R); c.fillStyle = '#FFE9A6'; c.fill(); c.save(); c.clip(); c.fillStyle = '#F0804A'; for (let i = 0; i < 6; i++) c.fillRect(CX - R, sy + R * (0.1 + i * 0.16), 2 * R, 7 + i * 5); c.restore();
  const n = Math.ceil(VW / 130) + 3, w = 130; for (let i = 0; i < n; i++) { const x = ((i * w - sc * 0.3) % (n * w) + n * w) % (n * w) - w, h = gy * (0.12 + rnd(i) * 0.2); c.fillStyle = '#3A1540'; c.fillRect(x, gy - h, w - 6, h + 20); if (rnd(i + 3) > 0.6) { poly(c, [[x, gy - h], [x + w / 2 - 3, gy - h - 60], [x + w - 6, gy - h]]); c.fill(); } c.fillStyle = '#FFC65A'; for (let k = 0; k < 6; k++) if (rnd(i * 7 + k) > 0.4) c.fillRect(x + 18 + (k % 2) * 52, gy - h + 26 + Math.floor(k / 2) * 52, 24, 26); }
  // pin-shaped street lights go by fast
  for (let i = 0; i < Math.ceil(VW / 700) + 1; i++) { const p = Math.ceil(VW / 700) + 1, x = ((i * 700 - sc) % (p * 700) + p * 700) % (p * 700) - 200; c.fillStyle = K; c.fillRect(x - 9, gy - 360, 18, 370); glow(c, x, gy - 420, 170, '#FFE08A', 0.7); pin(c, x, gy - 350, 130); }
  c.fillStyle = '#22131F'; c.fillRect(-90, gy - 6, VW + 180, VH + 90); c.fillStyle = K; c.fillRect(-90, gy - 10, VW + 180, 12);
}
const dash = (c, y, sc) => { c.save(); c.setLineDash([110, 80]); c.lineDashOffset = sc; c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y); c.strokeStyle = C.mus; c.lineWidth = 14; c.stroke(); c.restore(); };
function heights(c, x, y, w, h, col) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 5; const n = Math.max(3, Math.round(h / 130)); for (let i = 0; i <= n; i++) { const yy = y + h * i / n; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, yy + h / n / 2); c.lineTo(x + w * 0.06, yy + h / n / 2); c.moveTo(x + w, yy + h / n / 2); c.lineTo(x + w * 0.94, yy + h / n / 2); c.stroke(); c.lineWidth = 5; } c.restore(); }

/* ---------- mugshot ---------- */
function mug(c, b, s, frame) { // centered square photo
  c.save(); c.beginPath(); c.rect(-s / 2, -s / 2, s, s); c.fillStyle = '#CFC3A6'; c.fill(); c.clip(); heights(c, -s / 2, -s / 2, s, s, 'rgba(27,15,12,.28)');
  if (b.img) { const q = Math.max(s / b.img.naturalWidth, s / b.img.naturalHeight), w = b.img.naturalWidth * q, h = b.img.naturalHeight * q; c.drawImage(b.img, -w / 2, -h / 2, w, h); }
  else { const r = s * (b.emImg ? 0.44 : 0.35); if (!b.emImg) { circ(c, 0, -s * 0.07, r); paint(c, null, K, s * 0.045); } standIn(c, b, 0, -s * 0.07, r); c.save(); c.translate(0, s * 0.395); c.beginPath(); c.rect(-s * 0.4, -s * 0.062, s * 0.8, s * 0.124); paint(c, C.white, K, s * 0.018); text(c, 'NO PHOTO ON FILE', 0, s * 0.034, s * 0.094, { font: TALL, fill: K, max: s * 0.7 }); c.restore(); }
  c.restore(); c.strokeStyle = K; c.lineWidth = 34; c.lineJoin = 'miter'; c.strokeRect(-s / 2, -s / 2, s, s); c.strokeStyle = frame; c.lineWidth = 20; c.strokeRect(-s / 2, -s / 2, s, s);
}

// An empty spot: dashed ring, "?" when it's for whoever turns up late
function spotRing(c, x, y, r, t, who) { c.save(); c.translate(x, y); circ(c, 0, 0, r * 0.94); c.fillStyle = `rgba(27,15,12,${who ? 0.34 : 0.2})`; c.fill(); c.lineCap = 'butt'; c.setLineDash([r * 0.36, r * 0.232]); c.lineDashOffset = who ? -t * r * 0.35 : 0; c.lineWidth = r * 0.1; c.strokeStyle = who ? C.cream : 'rgba(249,235,203,.4)'; c.stroke(); c.setLineDash([]); if (who) text(c, '?', 0, r * 0.42, r * 1.15, { fill: C.mus, lw: r * 0.13 }); c.restore(); }
/* ---------- 1. lights on ---------- */
function sLights(c, b, t, d) {
  const n = Math.min(4, Math.floor(Math.max(0, b)) + 1), l = b < 0 ? 0 : (n - 1) / 4 + 0.25 * ease((b - (n - 1)) * 4);
  c.save(); shake(c, hit(b % 1, 0, 7) * 16, b); alley(c, l); c.globalAlpha = clamp(l * 1.4); rack(c, CX, VH * 0.37 - 8, 150); c.globalAlpha = 1; if (l > 0.9) text(c, 'CEREAL BOWLERS', CX, VH * 0.37 - 182, 50, { font: TALL, fill: C.mus }); c.restore();
  const type = (s, a, z) => s.slice(0, Math.floor(clamp((b - a) / z) * s.length)), y = VH - 540; if (b > 0.3) { c.fillStyle = 'rgba(20,8,8,.72)'; c.fillRect(50, y - 105, Math.min(VW - 100, 980), 250); text(c, type(d.where, 0.3, 1.1), 90, y, 96, { font: TALL, align: 'left', fill: C.white, max: 900 }); text(c, type(d.when, 1.7, 1), 90, y + 108, 78, { font: TALL, align: 'left', fill: C.mus, max: 900 }); }
}
/* ---------- 2. eyes in the dark ---------- */
function sDark(c, b, t, d) {
  c.fillStyle = '#150A16'; c.fillRect(0, 0, VW, VH); const n = d.line.length, cols = Math.max(2, Math.round(Math.sqrt(n * VW / (VH * 0.62)))), rows = Math.ceil(n / cols), y0 = VH * 0.17, ch = VH * 0.55 / rows, cw = (VW - 80) / cols;
  const pos = i => { const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols; return [CX + (i - row * cols - (inRow - 1) / 2) * cw + (rnd(i) - 0.5) * cw * 0.16, y0 + (row + 0.5) * ch + (rnd(i + 5) - 0.5) * ch * 0.16]; };
  const r = Math.min(cw, ch) * 0.36, k = b - 4, m = Math.min(n, 4), idx = Math.min(3, Math.floor(k)), who = i => Math.floor((i + 0.5) * n / m) % n, a = pos(who(Math.max(0, idx - 1) % m)), z = pos(who(idx % m)), q = ease((k - idx) * 3.2), lx = lerp(a[0], z[0], idx ? q : 1), ly = lerp(a[1], z[1], idx ? q : 1), R = r * 1.75;
  const beam = c.createLinearGradient(CX, VH, lx, ly); beam.addColorStop(0, 'rgba(255,232,170,.0)'); beam.addColorStop(1, 'rgba(255,232,170,.34)'); poly(c, [[CX - 30, VH + 20], [lx - R, ly], [lx + R, ly], [CX + 30, VH + 20]]); c.fillStyle = beam; c.fill(); circ(c, lx, ly, R); c.fillStyle = '#FFE3A0'; c.fill();
  d.line.forEach((l, i) => { const [x, y] = pos(i), lit = Math.hypot(x - lx, y - ly) < R * 0.75; if (lit) { face(c, d.people[l.pid], x, y, r, K); return; }
    if ((t * 0.7 + rnd(i + 9)) % 1 > 0.12) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * r * 0.3, y, r * 0.2, r * 0.25, 0, 0, TAU); c.fillStyle = '#FFF3D0'; c.fill(); const e = Math.atan2(ly - y, lx - x); circ(c, x + s * r * 0.3 + Math.cos(e) * r * 0.08, y + Math.sin(e) * r * 0.1, r * 0.09); c.fillStyle = K; c.fill(); } });
  const y = VH - 420; text(c, `${n} BOWLERS.`, CX, y, 150 * back(k * 3), { fill: C.white, lw: 18, sh: 12, max: VW - 120 }); if (k > 2) text(c, 'NO TEAMS.', CX, y + 150, 150 * back((k - 2) * 3), { fill: C.mus, lw: 18, sh: 12, max: VW - 120 });
}
/* ---------- 3. bad cop, worse cop ---------- */
function sCops(c, b, t, d) {
  const k = b - 8, tall = VH > VW, r = tall ? Math.min(300, VH * 0.155) : VH * 0.24;
  [0, 1].forEach(i => { const q = ease((k - i) * 1.8); if (k < i) return; c.save(); const x0 = tall ? 0 : i * CX, y0 = tall ? i * VH / 2 : 0, w = tall ? VW : CX, h = tall ? VH / 2 : VH; c.beginPath(); c.rect(x0, y0, w, h); c.clip(); const cx = x0 + w / 2, cy = y0 + h * (tall ? 0.5 : 0.46);
    c.save(); sunburst(c, cx, cy, COP[i].m, COP[i].dk, b * 0.12 * (i ? -1 : 1)); c.restore(); tone(c, 'cop', x0, y0 + h * 0.5, w, h * 0.5, K, (x, y) => y * 0.85);
    const dir = i ? 1 : -1, x = lerp(cx + dir * (w / 2 + r * 1.4), cx, q); cop(c, x, cy, r, i, { rot: (x - cx) / r, siren: b * 2 + i, shades: k > 2 ? clamp(ease((k - 2) * 2.4)) : 0, glint: seg(k, 2.6, 3.8), sq: hit(k, 2.4, 6) * 0.06 });
    if (k > 2.4) text(c, i ? 'WORSE COP.' : 'BAD COP.', cx, y0 + h - (tall && i ? 210 : 60), 120 * back((k - 2.4 - i * 0.6) * 3), { fill: i ? C.mus : C.white, lw: 18, sh: 12, max: w - 100 }); c.restore(); });
  c.fillStyle = K; if (tall) c.fillRect(0, VH / 2 - 8, VW, 16); else c.fillRect(CX - 8, 0, 16, VH);
}
/* ---------- 4. nobody move ---------- */
const grid = n => { const rows = n <= 6 ? 1 : n <= 14 ? 2 : 3, per = Math.ceil(n / rows); return i => { const row = Math.floor(i / per), inRow = Math.min(per, n - row * per); return { row, rows, x: (i - row * per - (inRow - 1) / 2) / per }; }; };
function sFreeze(c, b, t, d) {
  const k = b - 12, n = d.line.length, on = Math.floor(b * 2) % 2, fy = VH * 0.66; c.fillStyle = '#241026'; c.fillRect(0, 0, VW, VH); glow(c, 0, VH * 0.3, VH * 0.6, COP[0].lamp, on ? 0.75 : 0.2); glow(c, VW, VH * 0.3, VH * 0.6, COP[1].lamp, on ? 0.2 : 0.75);
  poly(c, [[CX - 60, -20], [CX + 60, -20], [CX + VW * 0.5, fy], [CX - VW * 0.5, fy]]); c.fillStyle = 'rgba(255,226,150,.28)'; c.fill(); c.beginPath(); c.ellipse(CX, fy - 40, VW * 0.52, 150, 0, 0, TAU); c.fillStyle = '#FFD98A'; c.fill();
  const g = grid(n), s = Math.min(150, (Math.min(VW, 1500) - 90) / Math.ceil(n / g(0).rows) * 0.98), sc = 1 + k * 0.012; c.save(); c.translate(CX, fy); c.scale(sc, sc);
  d.line.forEach((l, i) => { const p = g(i), jit = Math.sin(t * 40 + i * 2) * 2.5; person(c, d.people[l.pid], p.x * (Math.min(VW, 1500) - 90) + jit, -40 - (p.rows - 1 - p.row) * s * 1.35 + 60, s, { hands: true, t, you: l.pid === d.me }); }); c.restore();
  const y = VH * 0.8; text(c, 'NOBODY', CX, y, 190 * back(k * 3.4), { fill: C.white, lw: 22, sh: 16, max: VW - 120 }); if (k > 1) text(c, 'MOVE.', CX, y + 185, 200 * back((k - 1) * 3.4), { fill: C.mus, lw: 22, sh: 16, max: VW - 120 });
}
/* ---------- 5. the busts: a booking card for everyone ---------- */
const CELL = 0.69, cells = d => { const P = VH * CELL, h = VH - P - 130 - 190, w = CX - 50; return d.teams.map((tm, i) => { const m = tm.pids.length + (d.open?.[i] || 0); let best = { r: 0 }; for (let cols = 1; cols <= m; cols++) { const rows = Math.ceil(m / cols), r = Math.min(w / cols * 0.45, h / rows * 0.46, 92); if (r > best.r) best = { r, cols, rows }; } const spot = j => { const row = Math.floor(j / best.cols), inRow = row === best.rows - 1 ? m - row * best.cols : best.cols; return [i * CX + CX / 2 + (j - row * best.cols - (inRow - 1) / 2) * w / best.cols, P + 130 + (row + 0.5) * h / best.rows, best.r]; }; return { spot, m }; }); };
function wrap(c, s, size, max) { c.font = `400 ${size}px ${TALL}`; const out = ['']; for (const w of s.split(/\s+/)) { const t = (out[out.length - 1] + ' ' + w).trim(); if (c.measureText(t).width > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; } return out; }
// Biggest type that fits the box, up to `most` lines
function fitText(c, s, w, h, big, most = 3) { let size = big, lines; for (;;) { lines = wrap(c, s, size, w); if ((lines.length <= most && lines.length * size * 1.16 <= h && lines.every(l => c.measureText(l).width <= w)) || size <= 24) return { size, lines }; size -= 2; } }
function card(c, b, t, d, cur, P) {
  const l = d.line[cur], p = d.people[l.pid], f = p.file || { rows: [], rap: '', bio: '' }, q = COP[l.team], S = d.cut.S[cur], gap = d.cut.G[cur], R = d.cut.R[cur], u = b - S, dyed = b >= R, last = cur === d.line.length - 1, tall = VH > VW, mine = l.pid === d.me, top1 = l.pid === d.top;
  const wears = d.flair?.has(l.pid, 'title'), rap = last ? 'PICKED LAST. SORRY.' : f.rap, bio = gap >= 6 ? f.bio : '', top = tall ? 205 : 100, room = P - 54 - top, bw = Math.min(VW - 80, 1010), L = CX - bw / 2;
  c.save(); shake(c, hit(u, 0, 4) * 26 + hit(b, R, 4) * 44, b); const cy = P * 0.42, gold = top1 && !dyed; sunburst(c, CX, cy, dyed ? q.m : gold ? C.mus : C.cream, dyed ? q.dk : gold ? '#F29A1F' : '#EBCF94', b * 0.05 * (cur % 2 ? -1 : 1), 18); tone(c, 'bust', 0, P * 0.55, VW, P * 0.45, K, (x, y) => y * 0.8);
  if (!dyed) { const on = Math.floor(b * 2) % 2; [0, 1].forEach(i => { const x = i ? VW : 0, g = c.createRadialGradient(x, cy, 0, x, cy, VW * 0.42); g.addColorStop(0, COP[i].m); g.addColorStop(1, COP[i].m + '00'); c.globalAlpha = on === i ? 0.95 : 0.3; c.fillStyle = g; c.fillRect(-60, -60, VW + 120, P + 120); }); c.globalAlpha = 1; } // sirens: could go either way
  speed(c, CX, cy, 20, cur * 7 + (dyed ? 3 : 0), dyed ? C.white : K, 0.75 * hit(b, dyed ? R : S, 2.2), 430, 0.022);
  // Two layouts: the big mugshot, then the photo slides over and the rap sheet comes in. m = how far between them.
  const m = inout(clamp((u - 0.5) / 0.6)), s2 = Math.max(290, Math.min(500, room * 0.46)), parts = 0.95 + (wears ? 1.15 : 0) + (bio ? 1.3 : 0) + 0.62, unit = Math.min(125, (room - s2 - 26 - 20 * (1 + !!wears + !!bio)) / parts);
  const used = s2 + 26 + 20 * (1 + !!wears + !!bio) + unit * parts, y2 = top + Math.max(0, (room - used) / 2) * 0.8;
  const s1 = Math.min(600, room * (wears ? 0.52 : 0.58)), n1 = Math.min(150, room * 0.14), th1 = Math.min(190, room - s1 - n1 - 80), used1 = s1 + n1 + (wears ? th1 + 30 : 0) + 30, y1 = top + Math.max(0, (room - used1) / 2) * 0.7;
  const s = lerp(s1, s2, m), mx = lerp(CX, L + s2 / 2 + 8, m), my = lerp(y1 + s1 / 2, y2 + s2 / 2, m), z = 1 + hit(u, 0, 6) * 0.7, flash = Math.floor(u * 5) % 2, tone1 = dyed ? q.dk : '#8A4A12';
  // rap sheet
  if (m > 0 && f.rows.length) { const x = L + s2 + 34, w = bw - s2 - 34, hd = s2 * 0.13, rh = (s2 - hd - 14) / f.rows.length; c.save(); c.translate(x + w / 2 + (1 - m) * VW, y2 + s2 / 2); c.rotate(0.014); c.translate(-w / 2, -s2 / 2); c.beginPath(); c.rect(0, 0, w, s2); paint(c, C.white, K, 16); c.fillStyle = top1 ? C.red : K; c.fillRect(0, 0, w, hd); text(c, top1 ? 'MOST WANTED' : 'RAP SHEET', w / 2, hd * 0.79, hd * 0.8, { font: TALL, fill: top1 ? C.white : C.mus, max: w - 30 });
    f.rows.forEach((r, i) => { const k = ease(clamp((u - 0.85 - i * 0.13) * 6)), y = hd + 8 + i * rh; if (!k) return; c.save(); c.globalAlpha = k; if (i) { c.fillStyle = 'rgba(27,15,12,.22)'; c.fillRect(16, y, w - 32, 3); } text(c, r[0], 20, y + rh * 0.36, rh * 0.31, { font: TALL, align: 'left', fill: tone1, max: w - 40 }); text(c, r[1], 20 + (1 - k) * 40, y + rh * 0.91, rh * 0.54, { font: TALL, align: 'left', fill: r[2] ? 'rgba(27,15,12,.5)' : K, max: w - 40 }); c.restore(); }); c.restore(); }
  c.save(); c.translate(mx, my); c.rotate(lerp((cur % 2 ? 1 : -1) * 0.045, -0.018, m)); c.scale(z, z); mug(c, p, s, mine ? '#FFE347' : dyed ? C.white : C.mus); c.restore();
  // name, title, bio, charge
  const nh = lerp(n1, unit * 0.95, m), ny = my + s / 2 + 26 + nh * 0.88; text(c, p.name.toUpperCase(), CX, ny, nh, { fill: C.white, lw: nh * 0.16, sh: nh * 0.1, max: bw - 40 });
  const land = back((u - 0.45) * 3); let y = ny + 20 + nh * 0.06; if (wears) { const th = lerp(th1, unit * 1.15, m); c.save(); c.translate(CX, y + th / 2); c.rotate(lerp(0.02, 0, m)); d.flair.put(c, l.pid, 'title', 0, 0, Math.min(VW - 190, 900), th, land); c.restore(); y += th + 20; }
  const kb = back((u - 1.4) * 2.8), kr = back((b - R - 0.25) * 3);
  if (bio) { const h = unit * 1.3; if (kb) { c.save(); c.translate(CX, y + h / 2); c.rotate(-0.008); c.scale(kb, kb); const o = fitText(c, `“${bio}”`, bw - 60, h - 26, Math.min(64, unit * 0.52)), H = o.lines.length * o.size * 1.16 + 26, w = Math.min(bw, Math.max(...o.lines.map(x => c.measureText(x).width)) + 60); c.beginPath(); c.rect(-w / 2, -H / 2, w, H); paint(c, C.cream, K, 12); o.lines.forEach((x, i) => text(c, x, 0, -H / 2 + 13 + (i + 0.86) * o.size * 1.16, o.size, { font: TALL, fill: K })); c.restore(); } y += h + 20; }
  if (rap && kr) { const h = unit * 0.62; c.save(); c.translate(CX, y + h / 2); c.scale(kr, kr); c.font = `400 ${h * 0.72}px ${TALL}`; const w = Math.min(bw, c.measureText(rap).width + 64); c.fillStyle = K; c.fillRect(-w / 2, -h / 2, w, h); text(c, rap, 0, h * 0.28, h * 0.72, { font: TALL, fill: C.mus, max: w - 40 }); c.restore(); }
  // team stamp: flickers between the two, then slams down on the real one
  { const team = dyed ? l.team : flash, k = (dyed ? 1 + hit(b, R, 6) * 1.7 : 0.86) * lerp(1, 0.78, m); c.save(); c.translate(mx + s * lerp(-0.45, -0.27, m), my - s * lerp(0.36, 0.42, m)); c.rotate(-0.17 + (dyed ? 0 : Math.sin(b * 25) * 0.025)); c.scale(k, k); const w = 330, h = 150; if (!dyed) c.globalAlpha = clamp((u - 0.35) * 5); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); paint(c, C.white, K, 16); c.strokeStyle = COP[team].m; c.lineWidth = 9; c.strokeRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32); text(c, d.short[team] + (dyed ? '' : '?'), 0, 38, 104, { fill: COP[team].m, max: w - 70 }); c.restore(); }
  if (p.img || !p.emImg) { const e = lerp(230, 185, m); c.save(); c.translate(mx + s * lerp(0.5, 0.36, m), my + s * lerp(0.28, 0.34, m)); c.rotate(0.08); d.flair?.put(c, l.pid, 'emblem', 0, 0, e, e, land); c.restore(); }
  if (mine) { c.save(); c.translate(mx - s * 0.27, my + s * 0.43); c.rotate(-0.08); c.scale(lerp(1, 0.78, m), lerp(1, 0.78, m)); c.beginPath(); c.rect(-150, -46, 300, 92); paint(c, '#FFE347', K, 12); text(c, 'THAT’S YOU', 0, 22, 58, { font: TALL, fill: K }); c.restore(); }
  c.restore(); return { x: L + s2 / 2 + 8, y: y2 + s2 / 2, r: s2 * 0.46 };
}
function sBusts(c, b, t, d) {
  const n = d.line.length, { S, G, R, at, gag, last } = d.cut; if (gag != null && b >= gag && b < gag + GAG) return sGag(c, b - gag, t);
  const P = VH * CELL, sc = (t - at(PICKS)) * 900, cl = cells(d), seen = [0, 0];
  let cur = 0; for (let i = 0; i < n; i++) if (b >= S[i]) cur = i;
  const leave = S[cur] + G[cur] - 0.5, done = b >= last; let from = { x: CX, y: P * 0.42, r: P * 0.24 };
  c.save(); c.beginPath(); c.rect(0, 0, VW, P); c.clip();
  if (!done) from = card(c, b, t, d, cur, P);
  else { // everybody's in but one
    const k = b - last; c.save(); shake(c, 8, t); city(c, P - 60, sc); [1, 0].forEach(i => { const r = 118 + i * 8, x = CX - Math.min(VW, 1500) / 2 + 60 + i * 95; cop(c, x + Math.sin(t * 5 + i * 2) * 26, P - 70 - i * 60 - r + 20 - Math.abs(Math.sin(t * 9 + i)) * 40, r, i, { rot: t * 9, siren: t * 5 + i }); });
    pin(c, lerp(CX + 80, CX + Math.min(VW, 1500) * 0.32, ease(k / 3)), P - 30, Math.min(520, P * 0.36), { run: t * 26, legs: 1, rot: 0.24, band: 1, sweat: 1, t, eyes: 1 }); speed(c, CX, P * 0.55, 14, Math.floor(t * 14), '#FFF1CC', 0.28, 520);
    const z = back((k - 0.4) * 2.6); if (z) { c.save(); c.translate(CX, P * 0.27); c.rotate(-0.04); c.scale(z, z); text(c, 'ONE GOT AWAY.', 0, 0, 150, { fill: C.white, lw: 24, sh: 18, max: VW - 110 }); c.restore(); } c.restore();
  }
  c.restore();
  // holding cells
  [0, 1].forEach(i => { const x = i * CX; c.fillStyle = COP[i].m; c.fillRect(x, P, CX, VH - P); tone(c, 'cell', x, P, CX, VH - P, K, (xx, y) => y * 0.6, 34, 0.4); for (let k = 1; k < 7; k++) { c.fillStyle = 'rgba(27,15,12,.22)'; c.fillRect(x + CX * k / 7 - 5, P, 10, VH - P); } });
  c.fillStyle = K; c.fillRect(CX - 8, P, 16, VH); c.fillRect(0, P - 8, VW, 18);
  const mine = d.calls?.[cur], live = !done && b < R[cur]; if (!done && mine != null) { c.strokeStyle = live || mine === d.line[cur].team ? '#FFE347' : 'rgba(255,248,230,.45)'; c.lineWidth = 18; c.strokeRect(mine * CX + (mine ? 17 : 9), P + 18, CX - 26, VH - P - 27); }
  [0, 1].forEach(i => { for (let j = 0; j < cl[i].m; j++) spotRing(c, ...cl[i].spot(j), t, j >= d.teams[i].pids.length); }); // every spot shows from the start, extra ones for late arrivals
  d.line.forEach((l, i) => { const j = seen[l.team]++; if (i > cur || (b < leave && i === cur)) return; const q = i < cur ? 1 : inout(clamp((b - leave) / 0.5)), [x, y, r] = cl[l.team].spot(j); face(c, d.people[l.pid], lerp(from.x, x, q), lerp(from.y, y, q), lerp(from.r, r, q), l.pid === d.me ? '#FFE347' : K); });
  const got = [0, 0]; d.line.forEach((l, i) => { if (i < cur || (i === cur && b > leave + 0.4)) got[l.team]++; }); [0, 1].forEach(i => text(c, `${d.short[i]} ${got[i]}`, i * CX + CX / 2, P + 118, 84, { fill: C.white, lw: 14, sh: 8, max: CX - 80 }));
  // your call
  if (!done) { const sc2 = score(d, b), right = mine === d.line[cur].team, say = live ? (mine == null ? (cur < 2 ? 'WHICH TEAM? TAP RED OR BLUE' : 'RED OR BLUE? TAP A SIDE') : `YOU SAID ${d.short[mine]}`) : mine == null ? '' : `${right ? 'CALLED IT!' : 'NOPE.'} ${sc2.hit} FOR ${sc2.of}`;
    if (say) { const k = live ? 1 + (mine == null ? Math.abs(Math.sin(b * PI)) * 0.045 : 0) : back((b - R[cur]) * 3.4), h = 82; c.save(); c.translate(CX, P); c.scale(k, k); c.font = `400 54px ${TALL}`; const w = c.measureText(say).width + 76, fill = live ? (mine == null ? K : COP[mine].dk) : right ? '#FFE347' : K; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 22); paint(c, fill, live && mine == null ? C.mus : K, 10); text(c, say, 0, 20, 54, { font: TALL, fill: !live && right ? K : C.white }); c.restore(); } }
}
/* ---------- 5b. meanwhile, at the snack bar: The Last Pin in disguise ---------- */
function sGag(c, k, t) {
  const cy = VH * 0.67, wide = Math.min(VW, 1300), s = Math.min(900, VH * 0.5), px = CX + 70, base = cy + s * 0.2, hy = base - s * 0.815, seen2 = k >= 5.2, eye = seen2 ? 0 : clamp((k - 1.1) / 2.2) * 2 - 1; c.save(); shake(c, hit(k, 0, 3) * 24 + hit(k, 5.2, 3) * 40, k);
  c.fillStyle = '#1F7F82'; c.fillRect(-90, -90, VW + 180, VH + 180); c.fillStyle = '#1A6B6E'; for (let i = -2; i < VW / 90 + 2; i += 2) c.fillRect(i * 90, -90, 90, cy + 90); c.fillStyle = '#F3DDB4'; c.fillRect(-90, cy - 330, VW + 180, 330); for (let j = 0; j < 4; j++) for (let i = -1; i < VW / 82 + 1; i++) if ((i + j) % 2) { c.fillStyle = C.red; c.fillRect(i * 82, cy - 330 + j * 82, 82, 82); }
  // sign and poster
  const sy = Math.max(300, VH * 0.2); c.save(); c.translate(CX, sy); c.beginPath(); c.roundRect(-330, -92, 660, 150, 24); paint(c, K, C.mus, 12); if (Math.floor(t * 9) % 11) text(c, 'SNACK BAR', 0, 26, 122, { font: TALL, fill: '#FF6B5E', max: 600 }); glow(c, 0, -20, 480, '#FF5A4A', 0.28); c.restore();
  c.save(); c.translate(CX - wide * 0.31, cy - 520); c.rotate(-0.07); c.beginPath(); c.rect(-120, -165, 240, 330); paint(c, C.cream, K, 9); text(c, 'WANTED', 0, -98, 66, { fill: C.red, max: 205 }); pin(c, 0, 105, 185, { eyes: 1, band: 1, t: 0 }); text(c, 'ONE (1) PIN', 0, 148, 38, { font: TALL, fill: K, max: 200 }); c.restore();
  // cops roll by behind him, then both heads turn
  [0, 1].forEach(i => { const go = (k - 1 - i * 0.45) / 2.3; if (go > 0 && go < 1) cop(c, lerp(-200, VW + 200, go), cy - 150, 150, i, { rot: go * 16, siren: t * 5 + i }); const b2 = ease((k - 5.2 - i * 0.12) * 2.6); if (b2 > 0) cop(c, i ? lerp(VW + 260, CX + wide * 0.39, b2) : lerp(-260, CX - wide * 0.39, b2), cy - 175, 190, i, { siren: t * 5 + i, glint: seg(k, 5.5, 6.6) }); });
  // the regular guy: hat, eyes that follow them, mustache that doesn't stay on
  pin(c, px, base, s, {}); const hw = s * 0.095; for (const q of [-1, 1]) { const r = seen2 ? 1.35 : 1; c.beginPath(); c.ellipse(px + q * hw * 0.52, hy, hw * 0.42 * r, hw * 0.5 * r, 0, 0, TAU); paint(c, '#fff', K, 8); circ(c, px + q * hw * 0.52 + eye * hw * 0.2, hy + (seen2 ? 0 : hw * 0.06), hw * (seen2 ? 0.12 : 0.18)); c.fillStyle = K; c.fill(); }
  c.beginPath(); c.ellipse(px, hy - hw * 0.98, hw * 1.9, hw * 0.3, -0.05, 0, TAU); paint(c, C.brown, K, 9); c.beginPath(); c.moveTo(px - hw * 0.95, hy - hw * 1.02); c.quadraticCurveTo(px - hw * 0.9, hy - hw * 2.3, px - hw * 0.2, hy - hw * 2.1); c.quadraticCurveTo(px + hw * 0.6, hy - hw * 2.4, px + hw * 0.95, hy - hw * 1.08); c.closePath(); paint(c, C.brown, K, 9); c.beginPath(); c.moveTo(px - hw * 0.93, hy - hw * 1.2); c.quadraticCurveTo(px, hy - hw * 0.98, px + hw * 0.93, hy - hw * 1.26); c.strokeStyle = C.red; c.lineWidth = hw * 0.2; c.stroke();
  if (seen2) { c.beginPath(); c.ellipse(px, hy + hw * 1.12, hw * 0.24, hw * 0.3, 0, 0, TAU); c.fillStyle = K; c.fill(); }
  // counter, bowl
  c.fillStyle = '#A65F2C'; c.fillRect(-90, cy, VW + 180, VH - cy + 90); c.fillStyle = '#8A4B22'; for (let i = 0; i < VW / 150 + 1; i++) c.fillRect(i * 150, cy + 60, 14, VH); c.fillStyle = C.mus; c.fillRect(-90, cy - 6, VW + 180, 62); c.fillStyle = K; c.fillRect(-90, cy - 14, VW + 180, 12); c.fillRect(-90, cy + 54, VW + 180, 12);
  const bx = px - 10, by = cy - 118, fall = (k - 4) / 0.85, my0 = hy + hw * 0.95, my1 = by - 4, mw = hw * 1.5; const stash = (x, y, r, w) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(w, w); c.beginPath(); c.moveTo(0, -0.12); c.bezierCurveTo(-0.16, -0.3, -0.6, -0.2, -0.95, 0.2); c.bezierCurveTo(-0.6, 0.12, -0.25, 0.3, 0, 0.12); c.bezierCurveTo(0.25, 0.3, 0.6, 0.12, 0.95, 0.2); c.bezierCurveTo(0.6, -0.2, 0.16, -0.3, 0, -0.12); c.closePath(); paint(c, C.brown, K, 0.09); c.restore(); };
  if (fall < 0) stash(px, my0 + (k > 3 ? Math.sin(k * 30) * 3 : 0), k > 3 ? (k - 3) * 0.35 : 0, mw); else if (fall < 1) stash(px - 14 * fall, lerp(my0, my1, fall * fall), 0.35 + fall * 1.5, mw);
  c.beginPath(); c.ellipse(bx, by, 190, 42, 0, 0, TAU); paint(c, '#FFFDF4', K, 10); for (let i = 0; i < 9; i++) loop(c, bx + (rnd(i) - 0.5) * 290, by + (rnd(i + 4) - 0.5) * 40, 27, rnd(i + 2) * 6, i, 0.5); if (fall >= 1) stash(bx - 10, by - 8 + Math.sin(k * 5) * 4, 0.12, mw * 0.95);
  c.beginPath(); c.moveTo(bx - 190, by); c.bezierCurveTo(bx - 176, by + 120, bx - 90, cy - 4, bx, cy - 4); c.bezierCurveTo(bx + 90, cy - 4, bx + 176, by + 120, bx + 190, by); c.bezierCurveTo(bx + 120, by + 58, bx - 120, by + 58, bx - 190, by); c.closePath(); paint(c, C.blue, K, 10); c.beginPath(); c.moveTo(bx - 168, by + 48); c.bezierCurveTo(bx - 90, by + 92, bx + 90, by + 92, bx + 168, by + 48); c.strokeStyle = C.white; c.lineWidth = 13; c.stroke();
  const sp = k - 4.85; if (sp > 0 && sp < 0.65) for (let i = 0; i < 12; i++) { const a = -PI * (0.12 + 0.76 * i / 11), v = 420 * (0.6 + rnd(i) * 0.7); circ(c, bx + Math.cos(a) * v * sp, by + Math.sin(a) * v * sp + 620 * sp * sp, 17 * (1 - sp * 0.9)); paint(c, '#FFFDF4', K, 5); }
  // sign on the counter
  c.save(); c.translate(VW > 1400 ? CX + 700 : CX, cy + 138); c.rotate(0.015); c.beginPath(); c.rect(-250, -52, 500, 104); paint(c, C.white, K, 9); text(c, 'NO OUTSIDE CEREAL', 0, 23, 64, { font: TALL, fill: K, max: 450 }); c.restore();
  const y = Math.min(VH - 225, cy + 430); if (k < 4) { const z = back((k - 0.15) * 3); if (z) { c.save(); c.translate(CX, y); c.scale(z, z); text(c, k < 1.7 ? 'MEANWHILE…' : 'JUST A REGULAR GUY.', 0, 0, 130, { fill: C.white, lw: 22, sh: 14, max: Math.min(VW - 110, 1000) }); c.restore(); } } else { const z = back((k - 5.3) * 3); if (z) { c.save(); c.translate(CX, y + 30); c.rotate(-0.04); c.scale(z, z); text(c, 'UH OH.', 0, 0, 175, { fill: C.mus, lw: 28, sh: 20, max: VW - 110 }); c.restore(); } }
  c.restore();
}
/* ---------- 6. MOVE MOVE MOVE ---------- */
function sMove(c, b, t) {
  const i = Math.min(2, Math.floor(b - MOVE)), f = b - MOVE - i, [bg, fg] = [[C.red, C.white], [C.mus, K], [C.blue, C.white]][i]; c.fillStyle = bg; c.fillRect(0, 0, VW, VH); c.save(); c.translate(CX, VH / 2); const k = 1 + hit(f, 0, 6) * 0.35, step = VH / 5; c.scale(k, k);
  for (let r = -3; r <= 3; r++) { const on = r === i - 1; text(c, 'MOVE', 0, r * step + step * 0.36, Math.min(380, step * 1.05), { fill: on ? fg : bg, lw: on ? 0 : 7, ink: fg, max: VW - 90 }); } c.restore();
  pin(c, lerp(-150, VW + 150, (i + f) / 3), VH * 0.86, 520, { run: b * 9, legs: 1, rot: 0.24, band: 1, sweat: 1, t, eyes: 1 });
}
/* ---------- 7. both squads after The Last Pin ---------- */
function sChase(c, b, t, d) {
  const k = (b - CHASE) / (SPLITS - CHASE), gy = VH * 0.64, sc = t * 1250, s = VH > VW ? 172 : 150, step = s * 1.12, longest = Math.max(...d.teams.map(x => x.pids.length)), len = longest * step + 760, cam = lerp(-120, len - VW * 0.72, inout(k * 1.04)); // camera pans from the cops up to the pin
  c.save(); shake(c, 10 + hit(b, CHASE, 2) * 40, t); city(c, gy, sc); dash(c, VH * 0.785, sc); dash(c, VH * 0.965, sc);
  [1, 0].forEach(i => { const y = i ? VH * 0.74 : VH * 0.92, m = d.teams[i].pids.length; const r = 150, x0 = 130 - cam; cop(c, x0 + Math.sin(t * 4 + i) * 20, y - r - Math.abs(Math.sin(t * 10 + i)) * 46, r, i, { rot: t * 9, siren: t * 5 + i }); dust(c, x0 - r, y, 90, t * 3 % 1);
    d.teams[i].pids.forEach((pid, j) => { const x = 400 + (m - 1 - j) * step + (i ? step * 0.5 : 0) + Math.sin(t * 3 + j * 2 + i) * 18 - cam; if (x < -300 || x > VW + 300) return; person(c, d.people[pid], x, y + (j % 2 ? 0 : -34), s, { shirt: COP[i].m, run: 1, t: t * 1.1, hop: Math.max(0, Math.sin(t * 9 + j * 1.7)) * 0.22, you: pid === d.me }); }); });
  const px = len - 130 - cam; pin(c, px, VH * 0.86, 540, { run: t * 26, legs: 1, rot: 0.26, band: 1, sweat: 1, t, eyes: 1 }); dust(c, px - 90, VH * 0.86, 90, t * 3 % 1);
  speed(c, CX, gy * 0.9, 16, Math.floor(t * 14), '#FFF1CC', 0.3, 620); c.restore();
  const q = back((b - CHASE) * 2.4) * (1 - ease((b - CHASE - 3.2) * 2.5)); if (q > 0.01) { c.save(); c.translate(CX, VH * 0.25); c.rotate(-0.05); c.scale(q, q); text(c, 'GET THAT PIN!', 0, 0, 170, { fill: C.mus, lw: 26, sh: 20, max: VW - 110 }); c.restore(); }
}
/* ---------- 8. split screen ---------- */
function sSplit(c, b, t) {
  const h = VH / 3, k = b - SPLITS; c.fillStyle = K; c.fillRect(0, 0, VW, VH);
  const pane = (i, start, dir, draw) => { const q = back((k - start) * 2.6); if (k < start) return; c.save(); c.beginPath(); c.rect((1 - q) * dir * VW, i * h + 8, VW, h - 16); c.clip(); c.translate((1 - q) * dir * VW, i * h); draw(); c.restore(); };
  const bg = (a, z) => { c.fillStyle = a; c.fillRect(0, 0, VW, h); c.fillStyle = z; for (let j = 0; j < 12; j++) { const y = rnd(j + 3) * h, x = ((rnd(j) * VW * 2 - t * 2600 * (0.6 + rnd(j + 7))) % (VW * 1.6) + VW * 1.6) % (VW * 1.6) - VW * 0.3; c.fillRect(x, y, VW * 0.35, 8 + rnd(j + 1) * 22); } };
  pane(0, 0, -1, () => { bg(COP[0].m, COP[0].dk); cop(c, CX, h * 0.72, h * 0.6, 0, { rot: Math.sin(t * 8) * 0.06, glint: seg(k, 0.4, 2.4) }); });
  pane(1, 1, 1, () => { bg(COP[1].m, COP[1].dk); cop(c, CX, h * 0.72, h * 0.6, 1, { rot: Math.sin(t * 8 + 1) * 0.06, glint: seg(k, 1.4, 3.4) }); });
  pane(2, 2, -1, () => { bg(C.mus, C.org); pin(c, CX + Math.sin(t * 30) * 5, h * 3.1, h * 3.05, { eyes: 1, band: 1, t, rot: Math.sin(t * 22) * 0.02 }); for (let i = 0; i < 6; i++) { const u = (t * 1.6 + i / 6) % 1; c.beginPath(); c.ellipse(CX + (i % 2 ? 1 : -1) * (h * 0.36 + u * h * 0.5), h * 0.35 - Math.sin(u * 3) * h * 0.2 + u * h * 0.3, 14, 22, 0, 0, TAU); paint(c, '#8FD8E8', K, 5); } });
}
/* ---------- 9. crash ---------- */
function sCrash(c, b, t, d) {
  const k = b - CRASH, base = VH * 0.37;
  if (k < 3) { const u = k / 3; c.save(); const z = 1 + u * u * 0.9; c.translate(CX, base); c.scale(z, z); c.translate(-CX, -base); shake(c, 6 + u * 14, t); alley(c, 1); const up = k > 2.2 ? Math.sin((k - 2.2) / 0.8 * PI / 2) * 250 : 0; pin(c, CX, base + 30 - up, 210, up ? { air: true, legs: 1, band: 1, eyes: 1, t } : { run: k > 0.3 ? t * 24 : 0, legs: 1, band: 1, eyes: 1, sweat: 1, t, rot: Math.sin(t * 14) * 0.08 });
    [0, 1].forEach(i => { const s = (1 - u * 0.93) ** 2, y = base + 26 + (VH * 0.95 - base) * s, r = 44 + 260 * s; cop(c, CX + (i ? 1 : -1) * (40 + 300 * s), y - r * 0.7, r, i, { rot: (i ? 1 : -1) * t * 9, siren: t * 5 + i }); }); c.restore(); speed(c, CX, base + 60, 24, Math.floor(t * 14), '#FFF1CC', 0.5 * u, 480); return; }
  const v = k - 3; if (v < 0.16) { c.fillStyle = C.white; c.fillRect(0, 0, VW, VH); speed(c, CX, VH * 0.45, 40, 5, K, 1, 170, 0.03); return; }
  sunburst(c, CX, VH * 0.45, C.org, C.mus, v * 0.1, 18); c.save(); shake(c, hit(v, 0, 1.6) * 60, b * 3); [0, 1].forEach(i => cop(c, CX + (i ? 1 : -1) * (150 + v * 330), VH * 0.47 + v * v * 320 - v * 120, 215, i, { rot: (i ? 1 : -1) * v * 2.4, sq: hit(v, 0, 3) * 0.2, shades: 0 })); burst(c, CX, VH * 0.45, v * 0.5, 40, 11); pin(c, CX, VH * 0.34 - v * 260, 430, { air: true, legs: 1, band: 1, eyes: 1, t, rot: v * 0.4 }); text(c, 'SPLIT!', CX, VH * 0.76, 300 * (1 + hit(v, 0.16, 4) * 0.6), { fill: C.white, lw: 34, sh: 28, max: VW - 80 }); c.restore();
}
/* ---------- 10. the lineup wall: the real teams ---------- */
function sBoard(c, b, t, d) {
  const tall = VH > VW * 1.05, k = b - BOARD, band = tall ? 130 : 0;
  d.teams.forEach((tm, i) => {
    const x0 = tall ? 0 : i * CX, w = tall ? VW : CX, y0 = tall ? (i ? VH / 2 + band / 2 : 0) : 0, h = tall ? VH / 2 - band / 2 : VH, q = back(clamp((k + 0.05) * 1.6)), dir = i ? 1 : -1;
    c.save(); c.translate(tall ? 0 : dir * CX * (1 - q), tall ? dir * (VH / 2) * (1 - q) : 0); c.beginPath(); c.rect(x0 - 4, y0 - 4, w + 8, h + 8); c.clip(); c.fillStyle = COP[i].m; c.fillRect(x0 - 60, y0 - 60, w + 120, h + 120); heights(c, x0, y0, w, h, 'rgba(27,15,12,.22)'); tone(c, 'wall', x0, y0 + h * 0.4, w, h * 0.6, K, (x, y) => y * 0.55, 34, 0.35);
    const top = tall ? (i ? 30 : 60) : 50, hs = Math.min(118, h * 0.13), foot = tall ? (i ? 190 : 75) : 270, hmax = tall ? VW * (i ? 0.56 : 0.41) : w * 0.36; c.font = `400 ${hs}px ${BIG}`; const hw = c.measureText(tm.name.toUpperCase()).width; text(c, tm.name.toUpperCase(), x0 + 50, y0 + top + hs, hs, { align: 'left', fill: C.white, lw: 18, sh: 12, max: hmax }); const pj = d.proj?.[i], pv = back((k - 2.6 - i * 0.25) * 2); if (pj && pv) { const hx = x0 + 50 + Math.min(hmax, hw) + 34; c.save(); c.translate(hx, y0 + top + hs); c.scale(pv, pv); text(c, tall ? 'PROJECTED + HDCP' : 'PROJ + HDCP', 0, -hs * 0.66, hs * 0.27, { font: TALL, align: 'left', fill: C.white }); text(c, pj.total.toLocaleString('en-US'), 0, 0, hs * 0.62, { font: TALL, align: 'left', fill: '#FFE347', lw: 10 }); c.restore(); }
    const open = d.open?.[i] || 0, m = tm.pids.length + open, ay = y0 + top + hs + 34, ah = y0 + h - foot - ay, aw = w - (tall ? 70 : 170), fitIn = q => { let best = { r: 0 }; for (let cols = 1; cols <= m; cols++) { const rows = Math.ceil(m / cols), r = Math.min(aw / cols * 0.43, ah / rows * q, 150); if (r > best.r) best = { r, cols, rows }; } return best; };
    const PR = d.proj ? 0.42 : 0, roomy = fitIn(PR ? 0.258 : 0.29), titles = roomy.r >= 62 && (open || d.teams.some(x => x.pids.some(id => d.flair?.has(id, 'title')))), best = titles ? roomy : fitIn(PR ? 0.312 : 0.36); // titles go under the names unless it's a big night
    [...tm.pids, ...Array(open).fill(null)].forEach((pid, j) => { const row = Math.floor(j / best.cols), inRow = row === best.rows - 1 ? m - row * best.cols : best.cols, z = back((k - 0.9 - j * Math.min(0.5, 5 / m) - i * 0.25) * 2.2); if (!z) return; const cw = aw / best.cols, ch = ah / best.rows, me = pid === d.me, r = best.r;
      c.save(); c.translate(x0 + w / 2 + (tall ? 0 : dir * 45) + (j - row * best.cols - (inRow - 1) / 2) * cw, ay + row * ch + (titles ? r + 6 + Math.max(0, ch - r * (3.35 + PR)) / 2 : PR ? r + 4 + Math.max(0, ch - r * 3.1) / 2 : ch * 0.42)); c.scale(z, z); if (b > STING) c.translate(0, -hit(b, STING, 3) * 26);
      if (!pid) { const f = Math.max(34, r * 0.4), py = r + Math.max(34, r * 0.42) + 12 + r * (0.32 + PR), pw = Math.min(cw * 0.86, r * 2.5), ph = r * 0.5; spotRing(c, 0, 0, r, t, true); text(c, 'OPEN SPOT', 0, r + Math.max(34, r * 0.42), f, { font: TALL, fill: C.cream, lw: 10, max: cw * 0.96 }); if (titles) { c.fillStyle = K; c.fillRect(-pw / 2, py - ph / 2, pw, ph); text(c, 'SHIT, I’M LATE', 0, py + ph * 0.27, ph * 0.72, { font: TALL, fill: C.mus, max: pw - 20 }); } c.restore(); return; }
      face(c, d.people[pid], 0, 0, r, me ? '#FFE347' : K); text(c, me ? `${d.people[pid].name} (you)` : d.people[pid].name, 0, r + Math.max(34, r * 0.42), Math.max(34, r * 0.4), { font: TALL, fill: me ? '#FFE347' : C.white, lw: 10, max: cw * 0.96 }); const pb = d.proj?.[i].bowlers[pid]; if (pb) text(c, `PROJ ${pb.series}`, 0, r + Math.max(34, r * 0.42) + Math.max(30, r * 0.4), Math.max(28, r * 0.36), { font: TALL, fill: C.mus, lw: 8, max: cw * 0.96 }); if (d.people[pid].img || !d.people[pid].emImg) d.flair?.put(c, pid, 'emblem', r * 0.78, r * 0.62, r * 0.98, r * 0.98); if (titles) d.flair?.put(c, pid, 'title', 0, r + Math.max(34, r * 0.42) + 12 + r * (0.32 + PR), cw * 0.96, r * 0.72); c.restore(); });
    c.restore();
  });
  const sc = score(d), n = d.line.length; if (sc.of) { const v = back((k - 5) * 2); if (v > 0) { const rank = RANK.find(r => sc.hit / n >= r[0])[1], msg = `YOU CALLED ${sc.hit} OF ${n}. ${rank}`; c.save();
    if (tall) { c.font = `400 52px ${TALL}`; const w = Math.min(VW - 330, c.measureText(msg).width + 56); c.translate(40 + w / 2, VH - 98); c.scale(v, v); c.beginPath(); c.roundRect(-w / 2, -44, w, 88, 20); paint(c, '#FFE347', K, 11); text(c, msg, 0, 19, 52, { font: TALL, fill: K, max: w - 44 }); }
    else { c.translate(192, VH - 150); c.scale(v, v); c.beginPath(); c.roundRect(-150, -112, 300, 224, 22); paint(c, '#FFE347', K, 11); text(c, 'YOU CALLED', 0, -52, 46, { font: TALL, fill: K }); text(c, `${sc.hit} OF ${n}`, 0, 34, 84, { fill: C.red, lw: 0, max: 262 }); text(c, rank, 0, 90, 48, { font: TALL, fill: K, max: 262 }); } c.restore(); } }
  const mid = VH / 2, run = seg(b, 69, 79); if (tall) { const q = ease(k * 1.5); c.fillStyle = K; c.fillRect(CX - CX * q, mid - band / 2, VW * q, band); c.fillStyle = C.mus; c.fillRect(CX - CX * q, mid - band / 2 + 8, VW * q, 10); c.fillRect(CX - CX * q, mid + band / 2 - 18, VW * q, 10); } else { c.fillStyle = K; c.fillRect(CX - 10, 0, 20, VH); }
  if (b < STING) {
    const ly = tall ? mid + band / 2 - 10 : VH - 60, x = lerp(-260, VW + 700, run); const v = back((k - 0.8) * 2) * (1 - seg(b, STING - 0.3, STING)); if (v > 0) { c.save(); c.translate(CX, tall ? mid : VH * 0.44); c.rotate(-0.1); c.scale(v * (tall ? 1 : 0.72), v * (tall ? 1 : 0.72)); c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, q = 92 * (i % 2 ? 0.95 : 1.32); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); paint(c, C.mus, K, 14); text(c, 'VS', 0, 34, 92, { fill: C.white, lw: 16, sh: 8 }); c.restore(); }
    if (run > 0 && run < 1) { pin(c, x, ly, 200, { run: t * 24, legs: 1, rot: 0.26, band: 1, sweat: 1, t, eyes: 1 }); c.save(); c.translate(x - 310, ly - 60); c.rotate(-0.03); c.beginPath(); c.rect(-190, -44, 380, 88); paint(c, C.white, K, 10); text(c, 'STILL AT LARGE', 0, 23, 62, { font: TALL, fill: C.red, max: 340 }); c.restore(); }
  } else { const z = 1 + hit(b, STING, 4) * 0.8, w = Math.min(VW + 40, 1300), y = tall ? mid : VH * 0.915; c.save(); c.translate(CX, y); shake(c, hit(b, STING, 2.5) * 30, b); c.rotate(-0.035); c.scale(z, z); c.beginPath(); c.rect(-w / 2, -95, w, 190); paint(c, C.mus, K, 18); text(c, `FIRST BALL ${d.first}. MOVE!`, 0, 48, 130, { fill: C.white, lw: 22, sh: 12, max: w - 110 }); c.restore(); }
}

const SHOTS = [[4, sLights], [8, sDark], [12, sCops], [PICKS, sFreeze], [MOVE, sBusts], [CHASE, sMove], [SPLITS, sChase], [CRASH, sSplit], [BOARD, sCrash], [1e9, sBoard]];
/** One frame at scene time t. */
export function drawMove(c, W, H, t, d) {
  d.cut ??= plan(d); d.short ??= d.teams.map(x => x.name.replace(/^team\s+/i, '').toUpperCase());
  const k = Math.min(W / 1080, H / 1500); VW = W / k; VH = H / k; CX = VW / 2; c.setTransform(c.canvas.width / VW, 0, 0, c.canvas.height / VH, 0, 0); c.globalAlpha = 1; c.fillStyle = K; c.fillRect(0, 0, VW, VH);
  const B = t < BAR[0] ? -0.01 : d.cut.beatAt(t), o = B - d.cut.shift; d.beat = B; c.save(); if (B < PICKS) SHOTS.find(s => B < s[0])[1](c, B, t, d); else if (o < MOVE) sBusts(c, B, t, d); else SHOTS.find(s => o < s[0])[1](c, o, t, d); c.restore();
  if (d.rehearsal) { c.fillStyle = K; const y = 0; c.fillRect(0, y, VW, 58); text(c, 'REHEARSAL · NOT THE REAL TEAMS', CX, 43, 36, { font: TALL, fill: '#FFE347', max: VW - 60 }); }
  const out = clamp((t - d.cut.end + 0.45) / 0.45); d.flair?.flush(1 - out); if (out) { c.globalAlpha = out; c.fillStyle = '#07040E'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
}
// Everybody's booking card: what they put on their profile (nickname, cereal, walk-up song, ball, bio) and their real stats, plus one true line as the charge, spread out so the
// same joke doesn't come up for everybody. A blank on the profile gets a line too, so nobody's card is empty.
const BLANK = { aka: ['NOT TALKING', 'PLEADS THE FIFTH', 'NO COMMENT', 'WANTS A LAWYER'], eats: ['WON’T SAY', 'PROBABLY OATMEAL', 'CEREAL UNKNOWN', 'TOAST, WE THINK'], song: ['DEAD SILENCE', 'CRICKETS', 'NOTHING. IT’S QUIET.', 'THE DOOR SQUEAKING'], ball: ['WHATEVER’S FREE', 'THE HOUSE BALL', 'SOMEBODY ELSE’S BALL', 'THE CLOSEST ONE'] };
const SLUR = /retard|\bf[a@]g|n[i1]gg|\bk[i1]ke|\bsp[i1]c\b|\btrann|\bchink/i; // a bio with a slur in it stays off the big screen (it's still on their profile); the card just goes without
export function caseFiles(stats, pids, guests = new Set(), P = () => ({}), late = new Set(), top = null) {
  const used = {}, blank = {}, out = {}, s = (n, one, many) => n === 1 ? one : many, up = (v, cut) => { let x = String(v || '').trim().replace(/\s+/g, ' '); if (cut) x = x.replace(/\s*[·|–—-]\s.*$/, ''); return x.replace(/\.+$/, '').toUpperCase(); }, none = k => [BLANK[k][(blank[k] = (blank[k] ?? -1) + 1) % 4], 1];
  for (const pid of pids) {
    const a = stats[pid] || {}, p = P(pid) || {}, g = a.games || 0, guest = guests.has(pid), same = v => String(v).toLowerCase() === String(p.name).toLowerCase(), firsts = (a.seriesList || []).filter(x => x.place === 1).length;
    const aka = [p.nickname, ...(p.aliases || [])].filter(v => v && !same(v) && String(v).trim().length > 2)[0], hand = { right: 'RIGHTY', left: 'LEFTY' }[String(p.hand || '').toLowerCase()] || up(p.hand);
    const rows = [['A.K.A.', ...(aka ? [up(aka)] : none('aka'))], ['PRIORS', ...(guest ? ['GUEST PASS'] : g ? [`${a.avg} AVERAGE, ${a.hg?.v} HIGH`] : ['NONE. FIRST NIGHT.'])], ['LAST SEEN EATING', ...(p.cereal ? [up(p.cereal)] : none('eats'))], ['WALKS IN TO', ...(p.song ? [up(p.song, true)] : none('song'))], ['ARMED WITH', ...(p.ball ? [`${p.ball} LB BALL${hand ? `, ${hand}` : ''}`] : none('ball'))]];
    const o = [['late', late.has(pid), 'SHOWED UP LATE.', 99], ['top', pid === top, 'LEADS THE LEAGUE. BRING BACKUP.', 50], ['guest', guest, 'OUT ON A GUEST PASS.', 30]];
    if (!g && !guest) ['FIRST OFFENSE.', 'NEW IN TOWN.', 'FRESH MEAT.', 'NOBODY WARNED THEM.'].forEach((v, i) => o.push(['new' + i, true, v, 5 - i / 10]));
    if (g && !guest) o.push(['turkey', a.turkeys >= 1, `POACHED ${s(a.turkeys, 'A TURKEY', a.turkeys + ' TURKEYS')}.`, 5 + a.turkeys], ['won', firsts >= 1, `WON ${s(firsts, 'ONE NIGHT', firsts + ' NIGHTS')}. WON’T SHUT UP.`, 6 + firsts], ['gut', a.gutters >= 5, `${a.gutters} GUTTER BALLS.`, 4 + a.gutters / 6], ['clean', a.frameGames >= 6 && a.gutters <= 2, `${a.gutters || 'ZERO'} GUTTER ${s(a.gutters, 'BALL', 'BALLS')}. SUSPICIOUS.`, 9],
      ['high', a.hg?.v >= 150, `STILL TALKING ABOUT THAT ${a.hg?.v}.`, 3 + (a.hg?.v - 140) / 12], ['low', a.lg?.v < 80, `BOWLED A ${a.lg?.v} IN PUBLIC.`, 4 + (90 - a.lg?.v) / 8], ['few', a.nights <= 2 && g <= 6, a.nights === 1 ? 'ONLY SEEN ONCE.' : 'ONLY SEEN TWICE.', 6], ['strike', a.strikes >= 5, `${a.strikes} STRIKES. ALL LUCK.`, 3], ['open', a.open >= 10, `${a.open} OPEN FRAMES.`, 2.5], ['games', true, `${g} ${s(g, 'GAME', 'GAMES')}. NO REGRETS.`, 1]);
    const best = o.filter(x => x[1]).sort((x, y) => (y[3] - 4 * (used[y[0]] || 0)) - (x[3] - 4 * (used[x[0]] || 0)))[0]; if (best) used[best[0]] = (used[best[0]] || 0) + 1;
    out[pid] = { rows, bio: SLUR.test(p.bio) ? '' : String(p.bio || '').trim().replace(/\s+/g, ' ').replace(/^["“”]+|["“”]+$/g, ''), rap: best?.[2] || '' };
  }
  return out;
}
/* What it sounds like: effects sit under the song. `music` cues only play when the song isn't there. */
export function moveCues(d) {
  const cut = d.cut ??= plan(d), { at, when, S, R, gag, last, seq, T } = cut, q = [];
  q.push([at(0), 'music', at(PICKS) - at(0) - 0.05, 'sneak', 0.9], [when(STING), 'hit']);
  for (let i = 4, z0 = seq.length - 2; i < z0;) { const kind = seq[i] > 11; let z = i; while (z < z0 && z - i < 8 && (seq[z] > 11) === kind) z++; q.push([T[i], 'music', T[z] - T[i], kind ? 'chaseUp' : 'chase', kind ? 0.72 : 0.75]); i = z; }
  for (let i = 0; i < 4; i++) q.push([at(i), 'thud']); q.push([at(8), 'roll', 0.7], [at(9), 'roll', 0.7], [at(10.4), 'thud'], [at(12), 'siren', 1.7]);
  S.forEach((b, i) => { const f = d.people[d.line[i].pid].file; q.push([at(b), 'snapshot'], [at(b + 0.9), 'tick'], [at(b + 1.4), 'tick'], [at(R[i]) - 0.5, 'drum', 0.5], [at(R[i]), 'thud'], [at(R[i]) + 0.02, 'snap', d.line[i].team + 1]); if (f?.bio) q.push([at(b + 1.45), 'tick']); });
  if (gag != null) q.push([at(gag + 1), 'siren', 1.3], [at(gag + 4), 'boing'], [at(gag + 4.85), 'splash'], [at(gag + 5.2), 'siren', 1], [at(gag + 5.3), 'thud']);
  q.push([at(last + 0.4), 'slide']);
  for (let i = 0; i < 3; i++) q.push([when(MOVE + i), 'thud']); q.push([when(CHASE), 'siren', 3.2], [when(CRASH), 'roll', 1.3], [when(CRASH + 3), 'crash'], [when(BOARD), 'thud'], [when(BOARD) + 0.7, 'cheer', 2], [when(STING), 'thud']);
  return q.sort((a, b) => a[0] - b[0]);
}
