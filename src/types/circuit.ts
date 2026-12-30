export type ComponentCategory =
  | 'sources'
  | 'passive'
  | 'diodes'
  | 'controls'
  | 'active'
  | 'sensors'
  | 'outputs'
  | 'prototyping';

export type ComponentType =
  | 'battery_9v'
  | 'battery_aa'
  | 'dc_supply'
  | 'resistor'
  | 'capacitor'
  | 'inductor'
  | 'led_red'
  | 'led_green'
  | 'led_yellow'
  | 'diode'
  | 'zener_diode'
  | 'switch_slide'
  | 'push_button'
  | 'potentiometer'
  | 'transistor_npn'
  | 'transistor_pnp'
  | 'arduino_uno'
  | 'sensor_ldr'
  | 'sensor_tmp36'
  | 'sensor_ultrasonic'
  | 'dc_motor'
  | 'buzzer'
  | 'breadboard';

export type PinDirection = 'passive' | 'power' | 'ground' | 'digital' | 'analog' | 'input' | 'output';

export interface PinDefinition {
  id: string;
  label: string;
  x: number; // local coordinate relative to component top-left
  y: number;
  direction?: PinDirection;
}

export interface ComponentDefinition {
  type: ComponentType;
  name: string;
  shortName: string;
  category: ComponentCategory;
  width: number;
  height: number;
  pins: PinDefinition[];
  defaultProps: Record<string, number | string | boolean>;
  description: string;
}

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  label: string;
  x: number;
  y: number;
  rotation: number; // 0, 90, 180, 270
  props: Record<string, number | string | boolean>;
}

export interface WirePoint {
  x: number;
  y: number;
}

export interface Wire {
  id: string;
  from: { componentId: string; pinId: string };
  to: { componentId: string; pinId: string };
  color: string;
  waypoints?: WirePoint[];
}

export interface PinSimulationState {
  voltage: number;
  nodeId: number;
  digitalState?: 'HIGH' | 'LOW';
}

export interface ComponentSimulationState {
  currentMa: number;
  voltageDrop: number;
  powerMw: number;
  brightness?: number; // 0..1 for LEDs
  rpm?: number; // 0..1 normalized speed for motor
  active?: boolean; // for buzzer, diode forward conducting, transistor on
  warning?: string; // e.g., 'Overcurrent', 'Reverse bias'
  overcurrent?: boolean;
  capacitorVoltage?: number;
  inductorCurrent?: number;
  arduinoPins?: Record<string, number>; // pinId -> voltage (0 or 5 or PWM avg)
  arduinoPinModes?: Record<string, 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP'>;
  arduinoLed13?: boolean;
  arduinoSerial?: string[];
}

export interface SimulationSnapshot {
  running: boolean;
  time: number; // seconds
  nodeVoltages: Record<number, number>;
  pinStates: Record<string, PinSimulationState>; // `${componentId}:${pinId}`
  componentStates: Record<string, ComponentSimulationState>;
  diagnostics: SimulationDiagnostic[];
}

export interface SimulationDiagnostic {
  level: 'info' | 'warning' | 'error';
  message: string;
  componentId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  snapshotDataUrl?: string;
  codeBlock?: {
    language: 'cpp' | 'txt';
    title: string;
    code: string;
  };
}

export interface ProjectState {
  name: string;
  components: CircuitComponent[];
  wires: Wire[];
  updatedAt: number;
}

export interface SelectionState {
  componentId: string | null;
  wireId: string | null;
}

export const WIRE_COLORS = [
  { name: 'Teal', value: '#0f766e' },
  { name: 'Red', value: '#dc2626' },
  { name: 'Black', value: '#1e293b' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Green', value: '#16a34a' },
  { name: 'Slate', value: '#64748b' },
];
