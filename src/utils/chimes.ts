// Gentle Web Audio celesta synthesizer for interactive Christmas star chimes

let audioCtx: AudioContext | null = null;

// Lydian / major pentatonic frequencies evoking warm holiday bells
const BELL_SCALE_HZ = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  987.77, // B5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
];

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playStarChime(pitchIndex?: number, volume = 0.08): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const idx =
    pitchIndex !== undefined
      ? Math.abs(pitchIndex) % BELL_SCALE_HZ.length
      : Math.floor(Math.random() * BELL_SCALE_HZ.length);
  const freq = BELL_SCALE_HZ[idx];

  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const overtoneGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

  overtoneGain.gain.setValueAtTime(0.0001, now);
  overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.28, now + 0.012);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

  osc.connect(gain);
  overtone.connect(overtoneGain);
  overtoneGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + 1.5);
  overtone.stop(now + 0.6);
}

export function playWishChord(): void {
  const chordIndices = [0, 2, 3, 6];
  chordIndices.forEach((noteIdx, i) => {
    window.setTimeout(() => {
      playStarChime(noteIdx, 0.06);
    }, i * 75);
  });
}
