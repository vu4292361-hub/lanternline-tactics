// WebAudio-synthesised effects only — no audio files, nothing loaded.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  move: () => tone(320, 0.09, 'triangle', 0.06, 90),
  select: () => tone(660, 0.06, 'sine', 0.07),
  hit: () => { tone(180, 0.16, 'sawtooth', 0.12, -110); tone(90, 0.2, 'square', 0.07, -40); },
  miss: () => tone(900, 0.14, 'sine', 0.06, -520),
  heal: () => { tone(523, 0.16, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 90); },
  nova: () => tone(120, 0.4, 'sawtooth', 0.14, 260),
  turn: () => tone(440, 0.1, 'triangle', 0.08, 160),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.11), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.11), i * 180)),
};
