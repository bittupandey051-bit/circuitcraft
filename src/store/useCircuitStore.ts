import { create } from 'zustand';
import { COMPONENT_CATALOG } from '../data/components';
import { CircuitPreset, STARTER_PRESET } from '../data/presets';
import {
  ChatMessage,
  CircuitComponent,
  ComponentType,
  ProjectState,
  SelectionState,
  SimulationSnapshot,
  Wire,
  WirePoint,
} from '../types/circuit';
import { snapToGrid } from '../utils/geometry';
import { autoArrangeAllWires, autoLayoutComponents } from '../utils/autoRouter';

const STORAGE_KEY = 'circuitcraft_project_v1';

interface HistoryEntry {
  components: CircuitComponent[];
  wires: Wire[];
}

interface CircuitStore {
  projectName: string;
  components: CircuitComponent[];
  wires: Wire[];
  selection: SelectionState;
  history: HistoryEntry[];
  future: HistoryEntry[];
  isSimulating: boolean;
  simulation: SimulationSnapshot;
  activeTool: 'select' | 'wire';
  wireColor: string;
  pendingWireFrom: { componentId: string; pinId: string } | null;
  pendingWaypoints: WirePoint[];
  zoom: number;
  pan: { x: number; y: number };
  paletteOpen: boolean;
  assistantOpen: boolean;
  messages: ChatMessage[];
  isSharingScreen: boolean;
  activePresetId: string | null;
  lockNotice: string | null;

  // Actions
  setProjectName: (name: string) => void;
  addComponent: (type: ComponentType, x: number, y: number) => CircuitComponent;
  moveComponent: (id: string, x: number, y: number, commitHistory?: boolean) => void;
  rotateSelected: () => void;
  updateComponentProp: (id: string, key: string, value: number | string | boolean) => void;
  updateComponentLabel: (id: string, label: string) => void;
  deleteSelected: () => void;
  deleteComponent: (id: string) => void;
  deleteWire: (id: string) => void;
  selectComponent: (id: string | null) => void;
  selectWire: (id: string | null) => void;
  setActiveTool: (tool: 'select' | 'wire') => void;
  setWireColor: (color: string) => void;
  updateSelectedWireColor: (color: string) => void;
  startWireFrom: (componentId: string, pinId: string) => void;
  addWireWaypoint: (x: number, y: number) => void;
  completeWireTo: (componentId: string, pinId: string) => void;
  cancelPendingWire: () => void;
  undo: () => void;
  redo: () => void;
  resetProject: (preset?: CircuitPreset | null) => void;
  loadProject: (project: ProjectState) => void;
  toggleSimulation: () => void;
  setSimulationRunning: (running: boolean) => void;
  setSimulationSnapshot: (snapshot: SimulationSnapshot) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  togglePalette: (open?: boolean) => void;
  toggleAssistant: (open?: boolean) => void;
  addMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearMessages: () => void;
  setIsSharingScreen: (sharing: boolean) => void;
  insertCodeIntoArduino: (code: string) => boolean;
  showLockNotice: (message?: string) => void;
  autoArrangeWires: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function getPrefixForType(type: ComponentType): string {
  if (type.startsWith('led_')) return 'D';
  if (type === 'resistor') return 'R';
  if (type === 'capacitor') return 'C';
  if (type === 'inductor') return 'L';
  if (type.startsWith('battery_')) return 'BAT';
  if (type === 'dc_supply') return 'PSU';
  if (type === 'switch_slide' || type === 'push_button') return 'SW';
  if (type === 'potentiometer') return 'RV';
  if (type.startsWith('transistor_')) return 'Q';
  if (type === 'arduino_uno') return 'U';
  if (type === 'dc_motor') return 'M';
  if (type === 'buzzer') return 'BZ';
  if (type === 'breadboard') return 'BB';
  if (type === 'diode' || type === 'zener_diode') return 'D';
  return 'S';
}

function nextLabel(components: CircuitComponent[], type: ComponentType): string {
  const prefix = getPrefixForType(type);
  let index = 1;
  while (components.some((c) => c.label === `${prefix}${index}`)) {
    index++;
  }
  return `${prefix}${index}`;
}

function loadInitialProject(): ProjectState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ProjectState;
        if (parsed && Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to starter preset
    }
  }
  return {
    name: STARTER_PRESET.name,
    components: STARTER_PRESET.components,
    wires: STARTER_PRESET.wires,
    updatedAt: Date.now(),
  };
}

function saveToStorage(name: string, components: CircuitComponent[], wires: Wire[]): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: ProjectState = {
      name,
      components,
      wires,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

const initialProject = loadInitialProject();

const EMPTY_SIMULATION: SimulationSnapshot = {
  running: false,
  time: 0,
  nodeVoltages: {},
  pinStates: {},
  componentStates: {},
  diagnostics: [],
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content:
      'Welcome to CircuitCraft Assistant. Share your screen or capture a canvas snapshot, then ask for Arduino/C++ code, pin wiring help, or circuit diagnostics.',
    timestamp: Date.now(),
  },
];

export const useCircuitStore = create<CircuitStore>((set, get) => {
  const pushHistory = (state: CircuitStore): HistoryEntry[] => {
    const entry: HistoryEntry = {
      components: JSON.parse(JSON.stringify(state.components)),
      wires: JSON.parse(JSON.stringify(state.wires)),
    };
    return [...state.history.slice(-39), entry];
  };

  return {
    projectName: initialProject.name,
    components: initialProject.components,
    wires: initialProject.wires,
    selection: { componentId: null, wireId: null },
    history: [],
    future: [],
    isSimulating: false,
    simulation: EMPTY_SIMULATION,
    activeTool: 'select',
    wireColor: '#0f766e',
    pendingWireFrom: null,
    pendingWaypoints: [],
    zoom: 1,
    pan: { x: 40, y: 24 },
    paletteOpen: true,
    assistantOpen: true,
    messages: INITIAL_MESSAGES,
    isSharingScreen: false,
    activePresetId: STARTER_PRESET.id,
    lockNotice: null,

    setProjectName: (name) => {
      set({ projectName: name });
      saveToStorage(name, get().components, get().wires);
    },

    showLockNotice: (message = 'Simulation is running — stop simulation to edit the circuit.') => {
      set({ lockNotice: message });
      window.setTimeout(() => {
        if (get().lockNotice === message) {
          set({ lockNotice: null });
        }
      }, 2400);
    },

    addComponent: (type, x, y) => {
      const def = COMPONENT_CATALOG[type];
      const state = get();
      if (state.isSimulating) {
        state.showLockNotice();
        return {
          id: '',
          type,
          label: '',
          x: 0,
          y: 0,
          rotation: 0,
          props: {},
        };
      }
      const comp: CircuitComponent = {
        id: makeId(type),
        type,
        label: nextLabel(state.components, type),
        x: snapToGrid(x - def.width / 2),
        y: snapToGrid(y - def.height / 2),
        rotation: 0,
        props: { ...def.defaultProps },
      };
      const components = [...state.components, comp];
      set({
        history: pushHistory(state),
        future: [],
        components,
        selection: { componentId: comp.id, wireId: null },
      });
      saveToStorage(state.projectName, components, state.wires);
      return comp;
    },

    moveComponent: (id, x, y, commitHistory = false) => {
      const state = get();
      if (state.isSimulating) return;
      const snappedX = snapToGrid(x);
      const snappedY = snapToGrid(y);
      const components = state.components.map((c) =>
        c.id === id ? { ...c, x: snappedX, y: snappedY } : c,
      );
      set({
        history: commitHistory ? pushHistory(state) : state.history,
        future: commitHistory ? [] : state.future,
        components,
      });
      if (commitHistory) {
        saveToStorage(state.projectName, components, state.wires);
      }
    },

    rotateSelected: () => {
      const state = get();
      if (state.isSimulating) {
        state.showLockNotice();
        return;
      }
      if (!state.selection.componentId) return;
      const components = state.components.map((c) =>
        c.id === state.selection.componentId
          ? { ...c, rotation: (c.rotation + 90) % 360 }
          : c,
      );
      set({ history: pushHistory(state), future: [], components });
      saveToStorage(state.projectName, components, state.wires);
    },

    updateComponentProp: (id, key, value) => {
      const state = get();
      const components = state.components.map((c) =>
        c.id === id ? { ...c, props: { ...c.props, [key]: value } } : c,
      );
      set({ components });
      saveToStorage(state.projectName, components, state.wires);
    },

    updateComponentLabel: (id, label) => {
      const state = get();
      const components = state.components.map((c) => (c.id === id ? { ...c, label } : c));
      set({ components });
      saveToStorage(state.projectName, components, state.wires);
    },

    deleteSelected: () => {
      const state = get();
      if (state.selection.componentId) {
        get().deleteComponent(state.selection.componentId);
      } else if (state.selection.wireId) {
        get().deleteWire(state.selection.wireId);
      }
    },

    deleteComponent: (id) => {
      const state = get();
      if (state.isSimulating) {
        state.showLockNotice();
        return;
      }
      const components = state.components.filter((c) => c.id !== id);
      const wires = state.wires.filter(
        (w) => w.from.componentId !== id && w.to.componentId !== id,
      );
      set({
        history: pushHistory(state),
        future: [],
        components,
        wires,
        selection: { componentId: null, wireId: null },
        pendingWireFrom:
          state.pendingWireFrom?.componentId === id ? null : state.pendingWireFrom,
      });
      saveToStorage(state.projectName, components, wires);
    },

    deleteWire: (id) => {
      const state = get();
      if (state.isSimulating) {
        state.showLockNotice();
        return;
      }
      const wires = state.wires.filter((w) => w.id !== id);
      set({
        history: pushHistory(state),
        future: [],
        wires,
        selection: { componentId: null, wireId: null },
      });
      saveToStorage(state.projectName, state.components, wires);
    },

    selectComponent: (id) => {
      set({ selection: { componentId: id, wireId: null } });
    },

    selectWire: (id) => {
      set({ selection: { componentId: null, wireId: id } });
    },

    setActiveTool: (tool) => {
      set({ activeTool: tool, pendingWireFrom: null, pendingWaypoints: [] });
    },

    setWireColor: (color) => {
      set({ wireColor: color });
    },

    updateSelectedWireColor: (color) => {
      const state = get();
      if (!state.selection.wireId) {
        set({ wireColor: color });
        return;
      }
      const wires = state.wires.map((w) =>
        w.id === state.selection.wireId ? { ...w, color } : w,
      );
      set({ wires, wireColor: color });
      saveToStorage(state.projectName, state.components, wires);
    },

    startWireFrom: (componentId, pinId) => {
      set({ pendingWireFrom: { componentId, pinId }, pendingWaypoints: [] });
    },

    addWireWaypoint: (x, y) => {
      const state = get();
      if (!state.pendingWireFrom) return;
      const snapped: WirePoint = { x: snapToGrid(x), y: snapToGrid(y) };
      const last = state.pendingWaypoints[state.pendingWaypoints.length - 1];
      if (last && last.x === snapped.x && last.y === snapped.y) return;
      set({ pendingWaypoints: [...state.pendingWaypoints, snapped] });
    },

    completeWireTo: (componentId, pinId) => {
      const state = get();
      const from = state.pendingWireFrom;
      if (!from) {
        set({ pendingWireFrom: { componentId, pinId }, pendingWaypoints: [] });
        return;
      }
      if (from.componentId === componentId && from.pinId === pinId) {
        set({ pendingWireFrom: null, pendingWaypoints: [] });
        return;
      }
      const exists = state.wires.some(
        (w) =>
          (w.from.componentId === from.componentId &&
            w.from.pinId === from.pinId &&
            w.to.componentId === componentId &&
            w.to.pinId === pinId) ||
          (w.to.componentId === from.componentId &&
            w.to.pinId === from.pinId &&
            w.from.componentId === componentId &&
            w.from.pinId === pinId),
      );
      if (exists) {
        set({ pendingWireFrom: null, pendingWaypoints: [] });
        return;
      }

      const wire: Wire = {
        id: makeId('w'),
        from,
        to: { componentId, pinId },
        color: state.wireColor,
        waypoints: state.pendingWaypoints.length > 0 ? [...state.pendingWaypoints] : undefined,
      };
      const wires = [...state.wires, wire];
      set({
        history: pushHistory(state),
        future: [],
        wires,
        pendingWireFrom: null,
        pendingWaypoints: [],
        selection: { componentId: null, wireId: wire.id },
      });
      saveToStorage(state.projectName, state.components, wires);
    },

    cancelPendingWire: () => set({ pendingWireFrom: null, pendingWaypoints: [] }),

    undo: () => {
      const state = get();
      if (state.history.length === 0) return;
      const prev = state.history[state.history.length - 1];
      const currentEntry: HistoryEntry = {
        components: JSON.parse(JSON.stringify(state.components)),
        wires: JSON.parse(JSON.stringify(state.wires)),
      };
      set({
        history: state.history.slice(0, -1),
        future: [currentEntry, ...state.future.slice(0, 39)],
        components: prev.components,
        wires: prev.wires,
        selection: { componentId: null, wireId: null },
        pendingWireFrom: null,
      });
      saveToStorage(state.projectName, prev.components, prev.wires);
    },

    redo: () => {
      const state = get();
      if (state.future.length === 0) return;
      const next = state.future[0];
      const currentEntry: HistoryEntry = {
        components: JSON.parse(JSON.stringify(state.components)),
        wires: JSON.parse(JSON.stringify(state.wires)),
      };
      set({
        history: [...state.history, currentEntry],
        future: state.future.slice(1),
        components: next.components,
        wires: next.wires,
        selection: { componentId: null, wireId: null },
        pendingWireFrom: null,
      });
      saveToStorage(state.projectName, next.components, next.wires);
    },

    resetProject: (preset) => {
      const state = get();
      const target = preset === undefined ? STARTER_PRESET : preset;
      const components = target ? JSON.parse(JSON.stringify(target.components)) : [];
      const wires = target ? JSON.parse(JSON.stringify(target.wires)) : [];
      const name = target ? target.name : 'Untitled Circuit';
      set({
        history: pushHistory(state),
        future: [],
        projectName: name,
        components,
        wires,
        selection: { componentId: null, wireId: null },
        pendingWireFrom: null,
        isSimulating: false,
        simulation: EMPTY_SIMULATION,
        activePresetId: target ? target.id : null,
      });
      saveToStorage(name, components, wires);
    },

    loadProject: (project) => {
      const state = get();
      set({
        history: pushHistory(state),
        future: [],
        projectName: project.name || 'Imported Circuit',
        components: project.components,
        wires: project.wires,
        selection: { componentId: null, wireId: null },
        pendingWireFrom: null,
        isSimulating: false,
        simulation: EMPTY_SIMULATION,
      });
      saveToStorage(project.name || 'Imported Circuit', project.components, project.wires);
    },

    toggleSimulation: () => {
      set((state) => {
        const nextRunning = !state.isSimulating;
        return {
          isSimulating: nextRunning,
          pendingWireFrom: nextRunning ? null : state.pendingWireFrom,
          pendingWaypoints: nextRunning ? [] : state.pendingWaypoints,
          activeTool: nextRunning ? 'select' : state.activeTool,
        };
      });
    },

    setSimulationRunning: (running) => set({ isSimulating: running }),

    setSimulationSnapshot: (simulation) => set({ simulation }),

    setZoom: (zoom) => set({ zoom: Math.max(0.45, Math.min(2.2, zoom)) }),

    setPan: (pan) => set({ pan }),

    togglePalette: (open) => {
      set((state) => ({ paletteOpen: open !== undefined ? open : !state.paletteOpen }));
    },

    toggleAssistant: (open) => {
      set((state) => ({ assistantOpen: open !== undefined ? open : !state.assistantOpen }));
    },

    addMessage: (msg) => {
      const full: ChatMessage = {
        ...msg,
        id: makeId('msg'),
        timestamp: Date.now(),
      };
      set((state) => ({ messages: [...state.messages, full] }));
    },

    clearMessages: () => {
      set({ messages: INITIAL_MESSAGES });
    },

    setIsSharingScreen: (sharing) => set({ isSharingScreen: sharing }),

    insertCodeIntoArduino: (code) => {
      const state = get();
      const uno = state.components.find((c) => c.type === 'arduino_uno' || c.type === 'arduino_nano');
      if (!uno) return false;
      const components = state.components.map((c) =>
        c.id === uno.id ? { ...c, props: { ...c.props, code } } : c,
      );
      set({
        components,
        selection: { componentId: uno.id, wireId: null },
      });
      saveToStorage(state.projectName, components, state.wires);
      return true;
    },

    autoArrangeWires: () => {
      const state = get();
      if (state.isSimulating) {
        state.showLockNotice('Simulation is running — stop simulation to auto-arrange wires.');
        return;
      }
      if (state.wires.length === 0) return;
      const nextComponents = autoLayoutComponents(state.components);
      const nextWires = autoArrangeAllWires(nextComponents, state.wires);
      set({
        history: pushHistory(state),
        future: [],
        components: nextComponents,
        wires: nextWires,
        pendingWireFrom: null,
        pendingWaypoints: [],
      });
      saveToStorage(state.projectName, nextComponents, nextWires);
    },
  };
});
