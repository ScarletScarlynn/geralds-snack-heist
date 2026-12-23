export function initAudio() {
  if (!window.__audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) window.__audioCtx = new AC();
  }
  const ctx = window.__audioCtx;
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function blip(freq, duration, type = 'sine', volume = 0.2, delay = 0) {
  const ctx = window.__audioCtx;
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export function playReach() {
  blip(440, 0.12, 'triangle', 0.18);
}

export function playGrab() {
  blip(620, 0.1, 'square', 0.12);
  blip(820, 0.08, 'square', 0.08, 0.05);
}

export function playDawn() {
  blip(523.25, 0.3, 'sine', 0.2);
  blip(659.25, 0.3, 'sine', 0.2, 0.12);
  blip(783.99, 0.4, 'sine', 0.2, 0.24);
}