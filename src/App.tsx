import { useEffect, useRef, useCallback } from 'react';
import { AssistantPanel } from './components/AssistantPanel';
import { CircuitCanvas } from './components/CircuitCanvas';
import { ComponentPalette } from './components/ComponentPalette';
import { PropertiesBar } from './components/PropertiesBar';
import { TopBar } from './components/TopBar';
import { createTransientMemory, simulateCircuit } from './simulation/solver';
import { useCircuitStore } from './store/useCircuitStore';
import { getCurrentAudioGain, setBuzzerTone, stopBuzzerTone, unlockAudio } from './utils/sound';
import { saveProjectToDisk } from './utils/fileSystem';

export function App() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const memoryRef = useRef(createTransientMemory());
  const simTimeRef = useRef(0);

  const isSimulating = useCircuitStore((s) => s.isSimulating);
  const setSimulationSnapshot = useCircuitStore((s) => s.setSimulationSnapshot);
  const setIsSharingScreen = useCircuitStore((s) => s.setIsSharingScreen);
  const addMessage = useCircuitStore((s) => s.addMessage);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (inInput) return;

      const store = useCircuitStore.getState();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        store.undo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        store.redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveProjectToDisk({
          name: store.projectName,
          components: store.components,
          wires: store.wires,
          updatedAt: Date.now(),
        });
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        store.deleteSelected();
      } else if (e.key === 'Escape') {
        store.cancelPendingWire();
        store.selectComponent(null);
      } else if (e.key.toLowerCase() === 'r') {
        store.rotateSelected();
      } else if (e.key.toLowerCase() === 'w') {
        store.setActiveTool(store.activeTool === 'wire' ? 'select' : 'wire');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Real-time simulation loop + buzzer diagnostics
  useEffect(() => {
    if (!isSimulating) {
      stopBuzzerTone();
      return;
    }

    const audioStatus = unlockAudio();
    let audioWarningSent = false;
    let silentBuzzerWarningSent = false;
    let debugLogged = false;

    const initialState = useCircuitStore.getState();
    const hasBuzzer = initialState.components.some((c) => c.type === 'buzzer');
    if (hasBuzzer && audioStatus === 'suspended') {
      audioWarningSent = true;
      initialState.addMessage({
        role: 'assistant',
        content: 'Buzzer Audio: browser AudioContext is suspended due to autoplay rules. Click anywhere on the canvas or interact with a switch to unlock sound.',
      });
    }

    let lastTs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      simTimeRef.current += dt;

      const { components, wires } = useCircuitStore.getState();
      const snapshot = simulateCircuit(
        components,
        wires,
        simTimeRef.current,
        dt,
        memoryRef.current,
        true,
      );
      setSimulationSnapshot(snapshot);

      // Play real buzzer tone whenever an energized buzzer has audio enabled (on by default)
      const activeBuzzer = components.find(
        (c) =>
          c.type === 'buzzer' &&
          c.props.soundEnabled !== false &&
          Boolean(snapshot.componentStates[c.id]?.active),
      );

      if (activeBuzzer) {
        const freq = Number(activeBuzzer.props.frequency ?? 2200);
        const status = setBuzzerTone(true, freq, 'active');
        if (!debugLogged) {
          debugLogged = true;
          const vBz = snapshot.componentStates[activeBuzzer.id]?.voltageDrop ?? 0;
          console.log('[CircuitCraft Audio]', {
            ctxState: status,
            vBz: Number(vBz.toFixed(2)),
            freq,
            gain: getCurrentAudioGain(),
          });
        }
        if (status === 'suspended' && !audioWarningSent) {
          audioWarningSent = true;
          useCircuitStore.getState().addMessage({
            role: 'assistant',
            content: `${activeBuzzer.label} is energized, but browser AudioContext is suspended. Click the canvas once to enable sound playback.`,
          });
        }
      } else {
        stopBuzzerTone(false);
        const firstBuz = components.find((c) => c.type === 'buzzer');
        if (!debugLogged && firstBuz) {
          debugLogged = true;
          console.log('[CircuitCraft Audio]', {
            ctxState: audioStatus,
            vBz: Number((snapshot.componentStates[firstBuz.id]?.voltageDrop ?? 0).toFixed(2)),
            freq: Number(firstBuz.props.frequency ?? 2200),
            gain: 0,
          });
        }
        if (
          !silentBuzzerWarningSent &&
          simTimeRef.current > 1.2 &&
          components.some((c) => c.type === 'buzzer' && c.props.soundEnabled !== false)
        ) {
          const buz = components.find((c) => c.type === 'buzzer' && c.props.soundEnabled !== false);
          const vDrop = buz ? (snapshot.componentStates[buz.id]?.voltageDrop ?? 0) : 0;
          if (buz && vDrop < 1.5) {
            silentBuzzerWarningSent = true;
            useCircuitStore.getState().addMessage({
              role: 'assistant',
              content: `${buz.label} diagnostic: voltage across buzzer is ${vDrop.toFixed(2)}V (< 1.5V threshold). Check that '+' connects to a powered/HIGH pin and '−' connects to GND.`,
            });
          }
        }
      }
    }, 50);

    return () => {
      window.clearInterval(timer);
      stopBuzzerTone(true);
    };
  }, [isSimulating, setSimulationSnapshot]);

  // Run one static DC pass when stopping simulation
  useEffect(() => {
    if (!isSimulating) {
      simTimeRef.current = 0;
      memoryRef.current = createTransientMemory();
      const { components, wires } = useCircuitStore.getState();
      const snapshot = simulateCircuit(components, wires, 0, 0.05, memoryRef.current, false);
      setSimulationSnapshot(snapshot);
    }
  }, [isSimulating, setSimulationSnapshot]);

  const stopScreenShare = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null;
    }
    setIsSharingScreen(false);
  }, [setIsSharingScreen]);

  const handleToggleScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      addMessage({
        role: 'assistant',
        content: 'Screen Capture API (getDisplayMedia) is not available in this browser context. You can still use the Camera button to capture a direct canvas snapshot.',
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 15 },
        audio: false,
      });
      screenStreamRef.current = stream;
      setIsSharingScreen(true);

      // Attach stream once video element mounts
      setTimeout(() => {
        if (screenVideoRef.current) {
          screenVideoRef.current.srcObject = stream;
          void screenVideoRef.current.play().catch(() => {});
        }
      }, 50);

      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        stopScreenShare();
      });
    } catch {
      // User cancelled picker
      setIsSharingScreen(false);
    }
  }, [addMessage, setIsSharingScreen, stopScreenShare]);

  const handleCaptureScreenFrame = useCallback((): string | null => {
    const video = screenVideoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return null;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1280, video.videoWidth);
    canvas.height = Math.round((video.videoHeight / video.videoWidth) * canvas.width);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  }, []);

  useEffect(() => {
    return () => {
      stopScreenShare();
    };
  }, [stopScreenShare]);

  return (
    <div className="flex flex-col min-h-screen h-screen w-full min-w-[960px] bg-white text-slate-900">
      <TopBar svgRef={svgRef} onToggleScreenShare={() => void handleToggleScreenShare()} />

      <div className="flex flex-1 min-h-0">
        <ComponentPalette />

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <PropertiesBar />
          <CircuitCanvas svgRef={svgRef} />
        </main>

        <AssistantPanel
          svgRef={svgRef}
          screenVideoRef={screenVideoRef}
          onToggleScreenShare={() => void handleToggleScreenShare()}
          onCaptureScreenFrame={handleCaptureScreenFrame}
        />
      </div>
    </div>
  );
}

export default App;
