export type ComponentCategory =
  | 'sources'
  | 'passive'
  | 'diodes'
  | 'controls'
  | 'active'
  | 'transistors'
  | 'sensors'
  | 'outputs'
  | 'prototyping';

export type ComponentType =
  // 1. Power Sources
  | 'battery_9v'
  | 'battery_aa_single'
  | 'battery_aa'
  | 'battery_aa_4x'
  | 'battery_coin'
  | 'dc_supply'
  | 'power_rail'
  // 2. Passive
  | 'resistor'
  | 'potentiometer'
  | 'trimpot'
  | 'capacitor_ceramic'
  | 'capacitor'
  | 'inductor'
  // 3. Diodes & LEDs
  | 'led_red'
  | 'led_green'
  | 'led_blue'
  | 'led_yellow'
  | 'led_white'
  | 'led_rgb'
  | 'diode'
  | 'zener_diode'
  | 'seven_segment'
  // 4. Switches & Controls
  | 'push_button'
  | 'switch_slide'
  | 'dip_switch_4'
  | 'dip_switch_8'
  | 'relay_5v'
  // 5. Microcontrollers & ICs
  | 'arduino_uno'
  | 'arduino_nano'
  | 'ic_555'
  | 'ic_l293d'
  | 'ic_74hc595'
  | 'logic_and'
  | 'logic_or'
  | 'logic_not'
  | 'logic_nand'
  | 'logic_xor'
  | 'op_amp'
  // 6. Transistors
  | 'transistor_npn'
  | 'transistor_pnp'
  | 'mosfet_n'
  // 7. Sensors
  | 'sensor_ldr'
  | 'sensor_ultrasonic'
  | 'sensor_tmp36'
  | 'sensor_flame'
  | 'sensor_mq2'
  | 'sensor_pir'
  | 'sensor_soil'
  | 'sensor_ir'
  | 'sensor_flex'
  // 8. Outputs & Actuators
  | 'buzzer'
  | 'dc_motor'
  | 'servo_sg90'
  | 'lcd_16x2'
  | 'neopixel_strip'
  // 9. Prototyping & Measurement Tools
  | 'breadboard'
  | 'breadboard_full'
  | 'multimeter'
  | 'oscilloscope';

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
  rgb?: [number, number, number]; // 0..1 for RGB LED / NeoPixel
  rpm?: number; // 0..1 normalized speed for motor
  servoAngle?: number; // 0..180 for servo
  active?: boolean; // for buzzer, diode forward conducting, transistor, relay, etc.
  warning?: string; // e.g., 'Overcurrent', 'Reverse bias'
  overcurrent?: boolean;
  capacitorVoltage?: number;
  inductorCurrent?: number;
  measuredValue?: number; // multimeter reading
  measuredUnit?: string; // 'V', 'mA', 'Ω'
  waveform?: number[]; // oscilloscope sampled voltages
  arduinoPins?: Record<string, number>;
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
