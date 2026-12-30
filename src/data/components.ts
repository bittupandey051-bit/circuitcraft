import { ComponentCategory, ComponentDefinition, ComponentType, PinDefinition } from '../types/circuit';

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  sources: 'Power Sources',
  passive: 'Passive',
  diodes: 'Diodes & LEDs',
  controls: 'Switches & Controls',
  active: 'Transistors & MCUs',
  sensors: 'Sensors',
  outputs: 'Outputs',
  prototyping: 'Prototyping',
};

export const CATEGORY_ORDER: ComponentCategory[] = [
  'sources',
  'passive',
  'diodes',
  'controls',
  'active',
  'sensors',
  'outputs',
  'prototyping',
];

// Generate realistic half-size breadboard pins (16 columns for crisp layout)
export const BREADBOARD_COLS = 16;
export const BREADBOARD_PITCH = 16;

function buildBreadboardPins(): PinDefinition[] {
  const pins: PinDefinition[] = [];
  const startX = 24;

  // Top power rails (+ and -)
  for (let c = 0; c < BREADBOARD_COLS; c++) {
    const x = startX + c * BREADBOARD_PITCH;
    pins.push({ id: `tp_${c}`, label: `Top + ${c + 1}`, x, y: 16, direction: 'power' });
    pins.push({ id: `tn_${c}`, label: `Top - ${c + 1}`, x, y: 32, direction: 'ground' });
  }

  // Upper terminal strips: rows a..e (5 rows)
  const topRows = ['a', 'b', 'c', 'd', 'e'];
  for (let r = 0; r < topRows.length; r++) {
    const y = 56 + r * 16;
    for (let c = 0; c < BREADBOARD_COLS; c++) {
      const x = startX + c * BREADBOARD_PITCH;
      pins.push({ id: `${topRows[r]}_${c}`, label: `${topRows[r].toUpperCase()}${c + 1}`, x, y, direction: 'passive' });
    }
  }

  // Lower terminal strips: rows f..j (5 rows)
  const botRows = ['f', 'g', 'h', 'i', 'j'];
  for (let r = 0; r < botRows.length; r++) {
    const y = 152 + r * 16;
    for (let c = 0; c < BREADBOARD_COLS; c++) {
      const x = startX + c * BREADBOARD_PITCH;
      pins.push({ id: `${botRows[r]}_${c}`, label: `${botRows[r].toUpperCase()}${c + 1}`, x, y, direction: 'passive' });
    }
  }

  // Bottom power rails (+ and -)
  for (let c = 0; c < BREADBOARD_COLS; c++) {
    const x = startX + c * BREADBOARD_PITCH;
    pins.push({ id: `bp_${c}`, label: `Bot + ${c + 1}`, x, y: 240, direction: 'power' });
    pins.push({ id: `bn_${c}`, label: `Bot - ${c + 1}`, x, y: 256, direction: 'ground' });
  }

  return pins;
}

const DEFAULT_ARDUINO_CODE = `// CircuitCraft Blink Sketch
// Edit directly or use the Assistant to generate code.
const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, HIGH);
  delay(600);
  digitalWrite(ledPin, LOW);
  delay(600);
}`;

export const COMPONENT_CATALOG: Record<ComponentType, ComponentDefinition> = {
  battery_9v: {
    type: 'battery_9v',
    name: '9V Battery',
    shortName: '9V Battery',
    category: 'sources',
    width: 64,
    height: 96,
    pins: [
      { id: 'pos', label: '+', x: 24, y: 0, direction: 'power' },
      { id: 'neg', label: '-', x: 40, y: 0, direction: 'ground' },
    ],
    defaultProps: { voltage: 9 },
    description: 'Standard 9V DC rectangular battery.',
  },
  battery_aa: {
    type: 'battery_aa',
    name: 'AA Pack (3V)',
    shortName: '3V AA Pack',
    category: 'sources',
    width: 96,
    height: 56,
    pins: [
      { id: 'pos', label: '+', x: 96, y: 20, direction: 'power' },
      { id: 'neg', label: '-', x: 96, y: 36, direction: 'ground' },
    ],
    defaultProps: { voltage: 3 },
    description: 'Two 1.5V AA cells in series (3V DC).',
  },
  dc_supply: {
    type: 'dc_supply',
    name: 'DC Power Supply',
    shortName: 'DC Supply',
    category: 'sources',
    width: 112,
    height: 72,
    pins: [
      { id: 'pos', label: '+', x: 112, y: 24, direction: 'power' },
      { id: 'neg', label: '-', x: 112, y: 48, direction: 'ground' },
    ],
    defaultProps: { voltage: 5 },
    description: 'Adjustable bench DC voltage source (1–24V).',
  },
  resistor: {
    type: 'resistor',
    name: 'Resistor',
    shortName: 'Resistor',
    category: 'passive',
    width: 80,
    height: 32,
    pins: [
      { id: 'p1', label: '1', x: 0, y: 16, direction: 'passive' },
      { id: 'p2', label: '2', x: 80, y: 16, direction: 'passive' },
    ],
    defaultProps: { resistance: 220 },
    description: 'Limits current flow according to Ohm’s law (V = I × R).',
  },
  capacitor: {
    type: 'capacitor',
    name: 'Capacitor',
    shortName: 'Capacitor',
    category: 'passive',
    width: 48,
    height: 64,
    pins: [
      { id: 'p1', label: '+', x: 16, y: 64, direction: 'passive' },
      { id: 'p2', label: '-', x: 32, y: 64, direction: 'passive' },
    ],
    defaultProps: { capacitance: 100 }, // µF
    description: 'Stores electrical charge and smooths voltage changes.',
  },
  inductor: {
    type: 'inductor',
    name: 'Inductor',
    shortName: 'Inductor',
    category: 'passive',
    width: 80,
    height: 36,
    pins: [
      { id: 'p1', label: '1', x: 0, y: 24, direction: 'passive' },
      { id: 'p2', label: '2', x: 80, y: 24, direction: 'passive' },
    ],
    defaultProps: { inductance: 100 }, // mH
    description: 'Stores energy in a magnetic field and opposes current change.',
  },
  led_red: {
    type: 'led_red',
    name: 'LED (Red)',
    shortName: 'Red LED',
    category: 'diodes',
    width: 48,
    height: 64,
    pins: [
      { id: 'anode', label: 'A (+)', x: 32, y: 64, direction: 'passive' },
      { id: 'cathode', label: 'K (-)', x: 16, y: 64, direction: 'passive' },
    ],
    defaultProps: { color: '#ef4444', forwardVoltage: 2.0, maxCurrentMa: 30 },
    description: 'Red light-emitting diode (Vf ≈ 2.0V). Use a series resistor.',
  },
  led_green: {
    type: 'led_green',
    name: 'LED (Green)',
    shortName: 'Green LED',
    category: 'diodes',
    width: 48,
    height: 64,
    pins: [
      { id: 'anode', label: 'A (+)', x: 32, y: 64, direction: 'passive' },
      { id: 'cathode', label: 'K (-)', x: 16, y: 64, direction: 'passive' },
    ],
    defaultProps: { color: '#16a34a', forwardVoltage: 2.2, maxCurrentMa: 30 },
    description: 'Green light-emitting diode (Vf ≈ 2.2V). Use a series resistor.',
  },
  led_yellow: {
    type: 'led_yellow',
    name: 'LED (Amber)',
    shortName: 'Amber LED',
    category: 'diodes',
    width: 48,
    height: 64,
    pins: [
      { id: 'anode', label: 'A (+)', x: 32, y: 64, direction: 'passive' },
      { id: 'cathode', label: 'K (-)', x: 16, y: 64, direction: 'passive' },
    ],
    defaultProps: { color: '#f59e0b', forwardVoltage: 2.1, maxCurrentMa: 30 },
    description: 'Amber/yellow light-emitting diode (Vf ≈ 2.1V).',
  },
  diode: {
    type: 'diode',
    name: 'Diode (1N4148)',
    shortName: 'Diode',
    category: 'diodes',
    width: 80,
    height: 32,
    pins: [
      { id: 'anode', label: 'A', x: 0, y: 16, direction: 'passive' },
      { id: 'cathode', label: 'K', x: 80, y: 16, direction: 'passive' },
    ],
    defaultProps: { forwardVoltage: 0.7 },
    description: 'Allows current to flow primarily from anode (A) to cathode (K).',
  },
  zener_diode: {
    type: 'zener_diode',
    name: 'Zener Diode',
    shortName: 'Zener',
    category: 'diodes',
    width: 80,
    height: 32,
    pins: [
      { id: 'anode', label: 'A', x: 0, y: 16, direction: 'passive' },
      { id: 'cathode', label: 'K', x: 80, y: 16, direction: 'passive' },
    ],
    defaultProps: { forwardVoltage: 0.7, zenerVoltage: 5.1 },
    description: 'Voltage-regulating diode with reverse breakdown threshold.',
  },
  switch_slide: {
    type: 'switch_slide',
    name: 'Slide Switch',
    shortName: 'Switch',
    category: 'controls',
    width: 64,
    height: 40,
    pins: [
      { id: 'p1', label: '1', x: 16, y: 40, direction: 'passive' },
      { id: 'p2', label: '2', x: 48, y: 40, direction: 'passive' },
    ],
    defaultProps: { closed: true },
    description: 'SPST latching switch. Click during simulation to toggle.',
  },
  push_button: {
    type: 'push_button',
    name: 'Push Button',
    shortName: 'Button',
    category: 'controls',
    width: 48,
    height: 48,
    pins: [
      { id: 'p1', label: '1', x: 0, y: 24, direction: 'passive' },
      { id: 'p2', label: '2', x: 48, y: 24, direction: 'passive' },
    ],
    defaultProps: { pressed: false },
    description: 'Momentary pushbutton. Hold or click during simulation.',
  },
  potentiometer: {
    type: 'potentiometer',
    name: 'Potentiometer',
    shortName: 'Pot 10kΩ',
    category: 'controls',
    width: 64,
    height: 64,
    pins: [
      { id: 'p1', label: '1', x: 16, y: 64, direction: 'passive' },
      { id: 'wiper', label: 'W', x: 32, y: 64, direction: 'passive' },
      { id: 'p2', label: '3', x: 48, y: 64, direction: 'passive' },
    ],
    defaultProps: { resistance: 10000, position: 50 }, // 0..100 %
    description: 'Variable resistor / voltage divider knob.',
  },
  transistor_npn: {
    type: 'transistor_npn',
    name: 'NPN Transistor',
    shortName: 'NPN 2N2222',
    category: 'active',
    width: 56,
    height: 64,
    pins: [
      { id: 'collector', label: 'C', x: 16, y: 64, direction: 'passive' },
      { id: 'base', label: 'B', x: 28, y: 64, direction: 'passive' },
      { id: 'emitter', label: 'E', x: 40, y: 64, direction: 'passive' },
    ],
    defaultProps: { gain: 100 },
    description: 'General-purpose NPN bipolar junction transistor (2N2222).',
  },
  transistor_pnp: {
    type: 'transistor_pnp',
    name: 'PNP Transistor',
    shortName: 'PNP 2N3906',
    category: 'active',
    width: 56,
    height: 64,
    pins: [
      { id: 'emitter', label: 'E', x: 16, y: 64, direction: 'passive' },
      { id: 'base', label: 'B', x: 28, y: 64, direction: 'passive' },
      { id: 'collector', label: 'C', x: 40, y: 64, direction: 'passive' },
    ],
    defaultProps: { gain: 100 },
    description: 'General-purpose PNP bipolar junction transistor.',
  },
  arduino_uno: {
    type: 'arduino_uno',
    name: 'Arduino Uno R3',
    shortName: 'Arduino Uno',
    category: 'active',
    width: 240,
    height: 176,
    pins: [
      // Top digital header
      { id: 'D13', label: '13', x: 64, y: 0, direction: 'digital' },
      { id: 'D12', label: '12', x: 80, y: 0, direction: 'digital' },
      { id: 'D11', label: '11~', x: 96, y: 0, direction: 'digital' },
      { id: 'D10', label: '10~', x: 112, y: 0, direction: 'digital' },
      { id: 'D9', label: '9~', x: 128, y: 0, direction: 'digital' },
      { id: 'D8', label: '8', x: 144, y: 0, direction: 'digital' },
      { id: 'D7', label: '7', x: 160, y: 0, direction: 'digital' },
      { id: 'D6', label: '6~', x: 176, y: 0, direction: 'digital' },
      { id: 'D5', label: '5~', x: 192, y: 0, direction: 'digital' },
      { id: 'D4', label: '4', x: 208, y: 0, direction: 'digital' },
      { id: 'D3', label: '3~', x: 224, y: 0, direction: 'digital' },
      // Bottom power header
      { id: '5V', label: '5V', x: 80, y: 176, direction: 'power' },
      { id: '3V3', label: '3.3V', x: 96, y: 176, direction: 'power' },
      { id: 'GND', label: 'GND', x: 112, y: 176, direction: 'ground' },
      { id: 'GND2', label: 'GND', x: 128, y: 176, direction: 'ground' },
      // Bottom analog header
      { id: 'A0', label: 'A0', x: 160, y: 176, direction: 'analog' },
      { id: 'A1', label: 'A1', x: 176, y: 176, direction: 'analog' },
      { id: 'A2', label: 'A2', x: 192, y: 176, direction: 'analog' },
      { id: 'A3', label: 'A3', x: 208, y: 176, direction: 'analog' },
    ],
    defaultProps: {
      code: DEFAULT_ARDUINO_CODE,
    },
    description: 'ATmega328P microcontroller board with live sketch execution.',
  },
  sensor_ldr: {
    type: 'sensor_ldr',
    name: 'Photoresistor (LDR)',
    shortName: 'LDR Sensor',
    category: 'sensors',
    width: 64,
    height: 48,
    pins: [
      { id: 'p1', label: '1', x: 16, y: 48, direction: 'passive' },
      { id: 'p2', label: '2', x: 48, y: 48, direction: 'passive' },
    ],
    defaultProps: { lightLevel: 65 }, // 0 (dark) to 100 (bright)
    description: 'Light-dependent resistor. Higher light lowers resistance.',
  },
  sensor_tmp36: {
    type: 'sensor_tmp36',
    name: 'Temp Sensor (TMP36)',
    shortName: 'TMP36',
    category: 'sensors',
    width: 64,
    height: 56,
    pins: [
      { id: 'vcc', label: 'VCC', x: 16, y: 56, direction: 'power' },
      { id: 'out', label: 'VOUT', x: 32, y: 56, direction: 'output' },
      { id: 'gnd', label: 'GND', x: 48, y: 56, direction: 'ground' },
    ],
    defaultProps: { temperature: 25 }, // °C
    description: 'Outputs analog voltage proportional to temperature (10mV/°C + 0.5V).',
  },
  sensor_ultrasonic: {
    type: 'sensor_ultrasonic',
    name: 'Ultrasonic (HC-SR04)',
    shortName: 'HC-SR04',
    category: 'sensors',
    width: 96,
    height: 56,
    pins: [
      { id: 'vcc', label: 'VCC', x: 24, y: 56, direction: 'power' },
      { id: 'trig', label: 'TRIG', x: 40, y: 56, direction: 'input' },
      { id: 'echo', label: 'ECHO', x: 56, y: 56, direction: 'output' },
      { id: 'gnd', label: 'GND', x: 72, y: 56, direction: 'ground' },
    ],
    defaultProps: { distanceCm: 42 },
    description: 'Measures distance from 2cm to 400cm using ultrasonic pulses.',
  },
  dc_motor: {
    type: 'dc_motor',
    name: 'DC Motor',
    shortName: 'DC Motor',
    category: 'outputs',
    width: 80,
    height: 72,
    pins: [
      { id: 'pos', label: '+', x: 24, y: 72, direction: 'passive' },
      { id: 'neg', label: '-', x: 56, y: 72, direction: 'passive' },
    ],
    defaultProps: { resistance: 45 },
    description: 'Brushed DC motor. Speed scales with applied voltage.',
  },
  buzzer: {
    type: 'buzzer',
    name: 'Piezo Buzzer',
    shortName: 'Buzzer',
    category: 'outputs',
    width: 56,
    height: 56,
    pins: [
      { id: 'pos', label: '+', x: 16, y: 56, direction: 'passive' },
      { id: 'neg', label: '-', x: 40, y: 56, direction: 'passive' },
    ],
    defaultProps: { frequency: 880, soundEnabled: false },
    description: 'Emits tone when energized above ~1.5V.',
  },
  breadboard: {
    type: 'breadboard',
    name: 'Half Breadboard',
    shortName: 'Breadboard',
    category: 'prototyping',
    width: 288,
    height: 272,
    pins: buildBreadboardPins(),
    defaultProps: {},
    description: 'Solderless prototyping board with internal rails & strips.',
  },
};

export const COMPONENT_LIST: ComponentDefinition[] = Object.values(COMPONENT_CATALOG);
