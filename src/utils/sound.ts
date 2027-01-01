export type AudioUnlockState = 'running' | 'suspended' | 'unavailable';

let audioCtx: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;
let releaseTimer: number | null = null;
let activeFreq = 2200;
let currentGain = 0;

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

export function getCurrentAudioGain(): number {
  return currentGain;
}

export function unlockAudio(): AudioUnlockState {
  if (typeof window === 'undefined') return 'unavailable';
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return 'unavailable';
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (ctx.state !== 'running') {
          console.warn('[CircuitCraft Audio] AudioContext remained suspended after resume()');
        }
      }).catch(() => {
        console.warn('[CircuitCraft Audio] AudioContext resume() rejected');
      });
    }
    return ctx.state === 'running' ? 'running' : 'suspended';
  } catch {
    return 'unavailable';
  }
}

export function stopBuzzerTone(immediate = false): void {
  if (releaseTimer !== null) {
    window.clearTimeout(releaseTimer);
    releaseTimer = null;
  }
  currentGain = 0;
  if (!oscillator && !gainNode) return;

  const osc = oscillator;
  const g = gainNode;
  oscillator = null;
  gainNode = null;

  try {
    if (g && audioCtx && !immediate) {
      const now = audioCtx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0.0001, now + 0.035);
      releaseTimer = window.setTimeout(() => {
        try {
          osc?.stop();
          osc?.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
        releaseTimer = null;
      }, 45);
    } else {
      osc?.stop();
      osc?.disconnect();
      g?.disconnect();
    }
  } catch {
    // ignore cleanup errors
  }
}

export function setBuzzerTone(
  active: boolean,
  frequency = 2200,
  mode: 'active' | 'passive' = 'active',
): AudioUnlockState {
  if (typeof window === 'undefined') return 'unavailable';
  try {
    if (!active) {
      stopBuzzerTone(false);
      return getAudioStatus();
    }

    if (releaseTimer !== null) {
      window.clearTimeout(releaseTimer);
      releaseTimer = null;
    }

    const ctx = ensureAudioContext();
    if (!ctx) return 'unavailable';
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const safeFreq = Math.max(120, Math.min(4000, Number.isFinite(frequency) ? frequency : 2200));
    const targetGain = 0.1;
    activeFreq = safeFreq;
    currentGain = targetGain;

    if (!oscillator || !gainNode) {
      oscillator = ctx.createOscillator();
      gainNode = ctx.createGain();
      oscillator.type = mode === 'passive' ? 'triangle' : 'square';
      oscillator.frequency.setValueAtTime(activeFreq, ctx.currentTime);
      // Soft attack envelope to avoid clicks/pops
      gainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.02);
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.start();
    } else {
      oscillator.type = mode === 'passive' ? 'triangle' : 'square';
      oscillator.frequency.setValueAtTime(activeFreq, ctx.currentTime);
      gainNode.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.015);
    }

    return ctx.state === 'running' ? 'running' : 'suspended';
  } catch {
    stopBuzzerTone(true);
    return 'unavailable';
  }
}
