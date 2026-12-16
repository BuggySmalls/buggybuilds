// Sound for the full-screen scenes (Nick, Dec 16 2026). Everything is synthesized here, no audio files. Scenes start muted, since phones
// only allow sound after a tap: the speaker button in the corner turns it on. A cue is [seconds, name, ...args].
let ac = null, out = null, noise = null;
export function audioOn() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.55; out.connect(g); g.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  ac.resume?.(); return true;
}
export function audioOff() { ac?.suspend?.(); }
export function audioEnd() { try { ac?.close?.(); } catch { /* already closed */ } ac = out = noise = null; } // cuts off anything still ringing
const env = (v, t, a, d, peak) => { v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(peak, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function tone(t, f, d, { to = f, type = 'sine', vol = 0.3, a = 0.005 } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + a + d); env(g, t, a, d, vol); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05); return o; }
function hiss(t, d, { f = 1000, to = f, q = 1, type = 'bandpass', vol = 0.3, a = 0.005 } = {}) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + a + d); env(g, t, a, d, vol); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }
const wood = (t, f, vol) => { tone(t, f, 0.07, { to: f * 0.7, type: 'triangle', vol }); hiss(t, 0.03, { f: f * 2.4, q: 3, vol: vol * 0.9 }); };
const NOTE = n => 440 * 2 ** ((n - 69) / 12);
const LIB = {
  roll(t, d = 1.4) { hiss(t, d, { f: 110, to: 260, q: 0.8, type: 'lowpass', vol: 0.9, a: d * 0.6 }); for (let i = 0; i < d * 9; i++) tone(t + i / 9, 62, 0.07, { vol: 0.12 }); },
  crash(t) { hiss(t, 0.5, { f: 2600, to: 500, q: 0.5, vol: 0.6 }); tone(t, 130, 0.25, { to: 45, vol: 0.6 }); for (let i = 0; i < 16; i++) wood(t + Math.random() ** 1.6 * 0.75, 500 + Math.random() * 900, 0.34 * (1 - i / 22)); },
  cheer(t, d = 2) { for (const f of [700, 1150, 1900]) hiss(t, d, { f, to: f * 1.15, q: 2, vol: 0.16, a: 0.35 }); for (let i = 0; i < 26; i++) hiss(t + 0.2 + Math.random() * d * 0.8, 0.02, { f: 1500 + Math.random() * 900, q: 1.5, vol: 0.2 }); },
  buzz(t, d = 0.7) { tone(t, 118, d, { type: 'sawtooth', vol: 0.06, a: 0.02 }); tone(t, 236, d, { type: 'square', vol: 0.025, a: 0.02 }); },
  letters(t, n = 20, gap = 0.065) { for (let i = 0; i < n; i++) tone(t + i * gap, 180 + i * 16, 0.06, { type: 'sawtooth', vol: 0.13 }); },
  fanfare(t) { [[0, 60], [0.14, 64], [0.28, 67], [0.42, 72], [0.42, 67], [0.42, 64]].forEach(([d, n]) => { tone(t + d, NOTE(n), d > 0.4 ? 0.9 : 0.14, { type: 'sawtooth', vol: 0.13 }); tone(t + d, NOTE(n) * 1.006, d > 0.4 ? 0.9 : 0.14, { type: 'sawtooth', vol: 0.09 }); }); },
  whistle(t, d = 0.55) { for (let i = 0; i < d * 26; i++) tone(t + i / 26, i % 2 ? 2350 : 2620, 0.045, { type: 'triangle', vol: 0.17 }); hiss(t, d, { f: 2500, q: 5, vol: 0.12, a: 0.03 }); },
  count(t, n) { const f = n % 2 ? 392 : 587; tone(t, f, 0.16, { type: 'square', vol: 0.12 }); tone(t, f * 2, 0.1, { vol: 0.14 }); tone(t, 150, 0.12, { to: 320, vol: 0.2 }); },
  steps(t, d = 1.5) { for (let i = 0; i < d * 11; i++) wood(t + i / 11 + Math.random() * 0.03, 190 + Math.random() * 70, 0.13); },
  tada(t, n) { tone(t, n % 2 ? 660 : 880, 0.2, { to: n % 2 ? 990 : 1320, type: 'triangle', vol: 0.26 }); hiss(t, 0.12, { f: 3000, to: 900, vol: 0.2 }); },
  drum(t, d = 0.9) { for (let i = 0; i < d * 22; i++) hiss(t + i / 22, 0.035, { f: 320, q: 0.8, vol: 0.12 + 0.3 * i / (d * 22) }); },
  slide(t) { tone(t, 1500, 0.8, { to: 260, vol: 0.2 }); }, up(t) { tone(t, 260, 0.7, { to: 1500, vol: 0.2 }); },
  whoosh(t, d = 0.5) { hiss(t, d, { f: 300, to: 2600, q: 0.9, vol: 0.4, a: d * 0.5 }); },
  boing(t) { const o = tone(t, 170, 0.4, { to: 330, type: 'triangle', vol: 0.28 }), l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 17; g.gain.value = 45; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + 0.5); },
  thud(t) { tone(t, 150, 0.16, { to: 60, vol: 0.5 }); wood(t, 620, 0.2); },
  boom(t) { tone(t, 120, 1.5, { to: 24, vol: 1 }); hiss(t, 1.7, { f: 2400, to: 70, q: 0.4, type: 'lowpass', vol: 1 }); for (let i = 0; i < 22; i++) wood(t + 0.1 + Math.random() * 1.1, 450 + Math.random() * 900, 0.22); },
  fuse(t, d = 2.6) { hiss(t, d, { f: 5200, q: 1.2, vol: 0.1, a: 0.3 }); },
  ufo(t, d = 1.2) { const o = tone(t, 520, d, { to: 640, vol: 0.14, a: 0.15 }), l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 7; g.gain.value = 130; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + d + 0.2); },
  zap(t) { for (let i = 0; i < 6; i++) tone(t + i * 0.05, 300 + i * 170, 0.07, { type: 'square', vol: 0.07 }); tone(t, 240, 0.4, { to: 1700, type: 'sawtooth', vol: 0.06 }); },
  splash(t) { hiss(t, 0.4, { f: 1500, to: 350, q: 0.6, vol: 0.4 }); for (let i = 0; i < 5; i++) tone(t + 0.05 + i * 0.05, 400 + Math.random() * 500, 0.07, { to: 1100, vol: 0.1 }); },
  gasp(t) { hiss(t, 0.35, { f: 800, to: 2100, q: 2, vol: 0.3, a: 0.2 }); },
  // a cheesy lane-monitor groove: bass + hat, `bars` long at 128 bpm
  groove(t, secs, root = 40, vol = 1) { const q = 60 / 128 / 2; for (let i = 0; i * q < secs; i++) { const n = root + [0, 0, 12, 0, 7, 0, 10, 12][i % 8] + [0, 0, 5, 3][Math.floor(i / 8) % 4]; tone(t + i * q, NOTE(n), q * 0.8, { type: 'square', vol: 0.055 * vol }); if (i % 2) hiss(t + i * q, 0.03, { f: 8000, q: 0.7, vol: 0.06 * vol }); if (i % 4 === 0) tone(t + i * q, 110, 0.1, { to: 45, vol: 0.28 * vol }); if (i % 8 === 4) hiss(t + i * q, 0.1, { f: 1800, q: 0.6, vol: 0.16 * vol }); } },
};
// `late` = how far past the cue we already are (sound switched on midway, or a slow frame)
export function playCue([, name, ...args], late = 0) { if (!ac || ac.state === 'closed') return; try { if (late > 0.25) { if (name !== 'groove') return; args[0] -= late; if (args[0] <= 0.5) return; } LIB[name]?.(ac.currentTime + 0.01, ...args); } catch (e) { console.error(e); } }
