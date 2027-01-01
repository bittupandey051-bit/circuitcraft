export type AudioUnlockState = 'running' | 'suspended' | 'unavailable';

let audioCtx: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;
let wantedActive = false;
let wantedFreq = 920;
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

function attachAndStart(ctx: AudioContext): void {
  if (!wantedActive || ctx.state !== 'running') return;
  const safeFreq = Math.max(120, Math.min(4000, Number.isFinite(wantedFreq) ? wantedFreq : 920));
  const targetGain = 0.15;
  currentGain = targetGain;

  if (!oscillator || !gainNode) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = safeFreq;
    g.gain.value = targetGain;
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    oscillator = osc;
    gainNode = g;
  } else {
    oscillator.frequency.value = safeFreq;
    gainNode.gain.value = targetGain;
  }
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
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running' && wantedActive) {
            attachAndStart(ctx);
          } else if (ctx.state !== 'running') {
            console.warn('[CircuitCraft Audio] AudioContext still suspended:', ctx.state);
          }
        })
        .catch(() => {
          console.warn('[CircuitCraft Audio] AudioContext resume() rejected');
        });
    } else if (wantedActive) {
      attachAndStart(ctx);
    }
    return ctx.state === 'running' ? 'running' : 'suspended';
  } catch {
    return 'unavailable';
  }
}

export function stopBuzzerTone(_immediate = true): void {
  wantedActive = false;
  currentGain = 0;
  try {
    if (gainNode) {
      gainNode.gain.value = 0;
    }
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
  frequency = 920,
  _mode: 'active' | 'passive' = 'active',
): AudioUnlockState {
  if (typeof window === 'undefined') return 'unavailable';
  try {
    if (!active) {
      stopBuzzerTone(true);
      return getAudioStatus();
    }

    wantedActive = true;
    wantedFreq = frequency;

    const ctx = ensureAudioContext();
    if (!ctx) return 'unavailable';

    if (ctx.state === 'running') {
      attachAndStart(ctx);
      return 'running';
    }

    // Resume first, then bind oscillator + gain -> destination inside .then()
    void ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running' && wantedActive) {
          attachAndStart(ctx);
        }
      })
      .catch(() => {});

    return 'suspended';
  } catch {
    stopBuzzerTone(true);
    return 'unavailable';
  }
}
