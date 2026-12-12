// WebAudio synth: every sound is oscillators and filtered noise, no files.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function bell(freq, delay = 0, gain = 0.14) {
  tone(freq, 0.7, 'sine', gain, null, delay);
  tone(freq * 2.76, 0.35, 'sine', gain * 0.4, null, delay);
  tone(freq * 5.4, 0.16, 'sine', gain * 0.18, null, delay);
}
export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'play': tone(520, 0.12, 'triangle', 0.08, 760); break;
    case 'hit': tone(160, 0.16, 'square', 0.10, 70); bell(392, 0, 0.05); break;
    case 'block': tone(240, 0.14, 'triangle', 0.10, 180); break;
    case 'heal': tone(523, 0.25, 'sine', 0.09); tone(784, 0.3, 'sine', 0.09, null, 0.1); break;
    case 'death': tone(320, 0.5, 'sawtooth', 0.07, 60); break;
    case 'hurt': tone(200, 0.2, 'square', 0.11, 90); break;
    case 'coin': bell(1318, 0, 0.07); bell(1760, 0.07, 0.07); break;
    case 'click': tone(700, 0.06, 'triangle', 0.05); break;
    case 'turn': bell(659, 0, 0.06); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => bell(f, i * 0.13, 0.11)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => bell(f, i * 0.18, 0.10)); break;
    case 'error': tone(140, 0.15, 'square', 0.07); break;
    default: break;
  }
}
