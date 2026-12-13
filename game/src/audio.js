// Generated WebAudio: river wash, cast whoosh, bite plip, reel clicks, landing thump.
// No audio files; everything is synthesised after the first user gesture.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    startRiver();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function startRiver() {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.92 + white * 0.08;
    data[i] = last * 1.6;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

function tone(freq, seconds, type = 'sine', volume = 0.12, slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function playEvent(name) {
  if (!ctx || muted) return;
  if (name === 'cast') tone(700, 0.25, 'sine', 0.05, 240);
  else if (name === 'bite') { tone(980, 0.12, 'sine', 0.14); tone(1320, 0.16, 'sine', 0.1); }
  else if (name === 'hook') tone(520, 0.18, 'triangle', 0.14, 880);
  else if (name === 'leap') tone(300, 0.3, 'sine', 0.07, 620);
  else if (name === 'land') { tone(196, 0.35, 'triangle', 0.16); tone(392, 0.4, 'sine', 0.1); tone(587, 0.5, 'sine', 0.08); }
  else if (name === 'lose' || name === 'miss') tone(320, 0.35, 'sine', 0.08, 160);
  else if (name === 'anchor') tone(140, 0.3, 'triangle', 0.14, 90);
  else if (name === 'buy') { tone(880, 0.12, 'sine', 0.1); tone(1174, 0.2, 'sine', 0.1); }
  else if (name === 'stretch') tone(440, 0.5, 'sine', 0.07, 660);
  else if (name === 'tick') tone(760, 0.06, 'sine', 0.05);
}
