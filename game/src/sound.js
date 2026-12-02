// Sprout Hollow — tiny WebAudio effects. No audio files, no network:
// a few oscillator blips, muted on request or when the context is busy.

let ctx = null;

function ac(s) {
  if (s.muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(s, freq, dur, type, vol, slide) {
  const a = ac(s);
  if (!a) return;
  try {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur);
  } catch {
    // sound is garnish; a failure never breaks the game
  }
}

export function playSfx(s, name) {
  if (name === 'plant') blip(s, 300, 0.12, 'triangle', 0.07, 520);
  else if (name === 'water') blip(s, 700, 0.25, 'sine', 0.05, 240);
  else if (name === 'coin') { blip(s, 880, 0.09, 'square', 0.05); blip(s, 1320, 0.14, 'square', 0.04); }
  else if (name === 'dig') blip(s, 160, 0.12, 'sawtooth', 0.06, 90);
  else if (name === 'click') blip(s, 520, 0.06, 'sine', 0.05);
  else if (name === 'day') { blip(s, 440, 0.15, 'triangle', 0.06, 660); blip(s, 660, 0.2, 'triangle', 0.05, 880); }
  else if (name === 'bad') blip(s, 180, 0.15, 'square', 0.05, 120);
}
