let audioCtx: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;

export function unlockAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
  } catch {
    // Ignore Web Audio errors silently
  }
}

export function setBuzzerTone(active: boolean, frequency = 880): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      if (!audioCtx) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume();
      }
      if (!oscillator) {
        oscillator = audioCtx.createOscillator();
        gainNode = audioCtx.createGain();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.start();
      } else {
        oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
      }
    } else if (oscillator) {
      oscillator.stop();
      oscillator.disconnect();
      gainNode?.disconnect();
      oscillator = null;
      gainNode = null;
    }
  } catch {
    // Ignore Web Audio permission errors silently
  }
}
