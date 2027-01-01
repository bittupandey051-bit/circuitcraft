export type AudioUnlockState = 'running' | 'suspended' | 'unavailable';

let audioCtx: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;
let activeFreq = 880;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function getAudioStatus(): AudioUnlockState {
  const ctx = ensureAudioContext();
  if (!ctx) return 'unavailable';
  return ctx.state === 'running' ? 'running' : 'suspended';
}

export function unlockAudio(): AudioUnlockState {
  if (typeof window === 'undefined') return 'unavailable';
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return 'unavailable';
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx.state === 'running' ? 'running' : 'suspended';
  } catch {
    return 'unavailable';
  }
}

export function stopBuzzerTone(): void {
  try {
    if (oscillator) {
      oscillator.stop();
      oscillator.disconnect();
      oscillator = null;
    }
    if (gainNode) {
      gainNode.disconnect();
      gainNode = null;
    }
  } catch {
    oscillator = null;
    gainNode = null;
  }
}

export function setBuzzerTone(
  active: boolean,
  frequency = 880,
  mode: 'active' | 'passive' = 'active',
): AudioUnlockState {
  if (typeof window === 'undefined') return 'unavailable';
  try {
    if (!active) {
      stopBuzzerTone();
      return getAudioStatus();
    }

    const ctx = ensureAudioContext();
    if (!ctx) return 'unavailable';
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const safeFreq = Math.max(120, Math.min(4000, Number.isFinite(frequency) ? frequency : 880));
    activeFreq = safeFreq;

    if (!oscillator) {
      oscillator = ctx.createOscillator();
      gainNode = ctx.createGain();
      oscillator.type = mode === 'passive' ? 'triangle' : 'square';
      oscillator.frequency.setValueAtTime(activeFreq, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.start();
    } else {
      oscillator.type = mode === 'passive' ? 'triangle' : 'square';
      oscillator.frequency.setValueAtTime(activeFreq, ctx.currentTime);
    }

    return ctx.state === 'running' ? 'running' : 'suspended';
  } catch {
    stopBuzzerTone();
    return 'unavailable';
  }
}
