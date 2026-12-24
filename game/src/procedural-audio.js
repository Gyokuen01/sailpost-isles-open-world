// Procedural WebAudio for Sailpost Isles: no audio files, everything is
// synthesized — pickup chimes, delivery arpeggios, cart bells and wind noise
// that swells with the sailcart's speed. Press N to mute.

export function createAudioEngine() {
  return {
    context: null,
    master: null,
    windGain: null,
    muted: false,
  };
}

export function ensureAudioStarted(audio) {
  if (audio.context) {
    if (audio.context.state === "suspended") audio.context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  audio.context = new AudioCtor();
  audio.master = audio.context.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(audio.context.destination);
  startWindNoiseLoop(audio);
}

function startWindNoiseLoop(audio) {
  const ctx = audio.context;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 520;
  filter.Q.value = 0.7;
  audio.windGain = ctx.createGain();
  audio.windGain.gain.value = 0.015;
  source.connect(filter);
  filter.connect(audio.windGain);
  audio.windGain.connect(audio.master);
  source.start();
}

export function setWindAudioLevel(audio, speedRatio) {
  if (!audio.context || !audio.windGain) return;
  const target = 0.012 + Math.min(1, speedRatio) * 0.11;
  audio.windGain.gain.setTargetAtTime(target, audio.context.currentTime, 0.25);
}

function playTone(audio, frequency, startOffset, duration, type, volume) {
  if (!audio.context) return;
  const ctx = audio.context;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  const start = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audio.master);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

export function playPickupChime(audio) {
  playTone(audio, 880, 0, 0.28, "sine", 0.22);
  playTone(audio, 1318, 0.09, 0.34, "sine", 0.2);
}

export function playDeliveryArpeggio(audio) {
  [523, 659, 784, 1046].forEach((note, index) => {
    playTone(audio, note, index * 0.11, 0.42, "triangle", 0.24);
  });
}

export function playCartBell(audio) {
  playTone(audio, 1568, 0, 0.3, "sine", 0.16);
  playTone(audio, 2093, 0.07, 0.36, "sine", 0.12);
}

export function playMoteSparkle(audio) {
  playTone(audio, 1760, 0, 0.18, "sine", 0.1);
  playTone(audio, 2349, 0.05, 0.22, "sine", 0.08);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}
