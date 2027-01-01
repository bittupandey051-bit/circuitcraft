import { ComponentCategory, ComponentDefinition, ComponentType, PinDefinition } from '../types/circuit';

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  sources: 'Power Sources',
  passive: 'Passive Components',
  diodes: 'Diodes & LEDs',
  controls: 'Switches & Controls',
  active: 'MCUs & ICs',
  transistors: 'Transistors',
  sensors: 'Sensors',
  outputs: 'Outputs & Actuators',
  prototyping: 'Prototyping & Tools',
};

export const CATEGORY_ORDER: ComponentCategory[] = [
  'sources',
  'passive',
  'diodes',
  'controls',
  'active',
  'transistors',
  'sensors',
  'outputs',
  'prototyping',
];

export const BREADBOARD_COLS = 16;
export const BREADBOARD_FULL_COLS = 26;
export const BREADBOARD_PITCH = 16;

function buildBreadboardPins(cols: number): PinDefinition[] {
  const pins: PinDefinition[] = [];
  const startX = 24;

  for (let c = 0; c < cols; c++) {
    const x = startX + c * BREADBOARD_PITCH;
    pins.push({ id: `tp_${c}`, label: `Top + ${c + 1}`, x, y: 16, direction: 'power' });
    pins.push({ id: `tn_${c}`, label: `Top - ${c + 1}`, x, y: 32, direction: 'ground' });
  }

  const topRows = ['a', 'b', 'c', 'd', 'e'];
  for (let r = 0; r < topRows.length; r++) {
    const y = 56 + r * 16;
    for (let c = 0; c < cols; c++) {
      const x = startX + c * BREADBOARD_PITCH;
      pins.push({ id: `${topRows[r]}_${c}`, label: `${topRows[r].toUpperCase()}${c + 1}`, x, y, direction: 'passive' });
    }
  }

  const botRows = ['f', 'g', 'h', 'i', 'j'];
  for (let r = 0; r < botRows.length; r++) {
    const y = 152 + r * 16;
    for (let c = 0; c < cols; c++) {
      const x = startX + c * BREADBOARD_PITCH;
      pins.push({ id: `${botRows[r]}_${c}`, label: `${botRows[r].toUpperCase()}${c + 1}`, x, y, direction: 'passive' });
    }
  }

  for (let c = 0; c < cols; c++) {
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

function makeDipPins(topLabels: string[], botLabels: string[], startX = 16, pitch = 16, height = 64): PinDefinition[] {
  const pins: PinDefinition[] = [];
  topLabels.forEach((lbl, i) => {
    pins.push({ id: `p_${lbl}_${i}`, label: lbl, x: startX + i * pitch, y: 0, direction: 'passive' });
  });
  botLabels.forEach((lbl, i) => {
    pins.push({ id: `p_${lbl}_${i + topLabels.length}`, label: lbl, x: startX + i * pitch, y: height, direction: 'passive' });
  });
  return pins;
}

export const COMPONENT_CATALOG: Record<ComponentType, ComponentDefinition> = {
  // === 1. Power Sources ===
  battery_9v: {
    type: 'battery_9v',
    name: '9V Battery (PP3)',
    shortName: '9V Battery',
    category: 'sources',
    width: 64,
    height: 96,
    pins: [
      { id: 'pos', label: '+', x: 24, y: 0, direction: 'power' },
      { id: 'neg', label: '-', x: 40, y: 0, direction: 'ground' },
    ],
    defaultProps: { voltage: 9 },
    description: 'PP3 rectangular 9V DC battery with snap terminals.',
  },
  battery_aa_single: {
    type: 'battery_aa_single',
    name: 'AA 1.5V Cell',
    shortName: '1.5V AA',
    category: 'sources',
    width: 88,
    height: 36,
    pins: [
      { id: 'pos', label: '+', x: 88, y: 18, direction: 'power' },
      { id: 'neg', label: '-', x: 0, y: 18, direction: 'ground' },
    ],
    defaultProps: { voltage: 1.5 },
    description: 'Single 1.5V AA alkaline cell.',
  },
  battery_aa: {
    type: 'battery_aa',
    name: '2x AA Pack (3V)',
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
  battery_aa_4x: {
    type: 'battery_aa_4x',
    name: '4x AA Pack (6V)',
    shortName: '6V AA Pack',
    category: 'sources',
    width: 104,
    height: 84,
    pins: [
      { id: 'pos', label: '+', x: 104, y: 28, direction: 'power' },
      { id: 'neg', label: '-', x: 104, y: 56, direction: 'ground' },
    ],
    defaultProps: { voltage: 6 },
    description: 'Four 1.5V AA cells in series (6V DC) for motors & servos.',
  },
  battery_coin: {
    type: 'battery_coin',
    name: 'CR2032 Coin Cell',
    shortName: 'CR2032 3V',
    category: 'sources',
    width: 56,
    height: 56,
    pins: [
      { id: 'pos', label: '+', x: 56, y: 28, direction: 'power' },
      { id: 'neg', label: '-', x: 0, y: 28, direction: 'ground' },
    ],
    defaultProps: { voltage: 3 },
    description: '3V lithium coin cell battery (CR2032).',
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
  power_rail: {
    type: 'power_rail',
    name: 'Power Terminal',
    shortName: 'VCC / GND',
    category: 'sources',
    width: 56,
    height: 44,
    pins: [{ id: 'out', label: 'OUT', x: 28, y: 44, direction: 'power' }],
    defaultProps: { railMode: '5V', voltage: 5 },
    description: 'Fixed power rail terminal (+5V, +3.3V, or GND).',
  },

  // === 2. Passive Components ===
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
    description: 'Limits current with dynamic color bands (e.g., 220Ω, 1kΩ, 10kΩ).',
  },
  potentiometer: {
    type: 'potentiometer',
    name: 'Potentiometer (10kΩ)',
    shortName: 'Pot 10kΩ',
    category: 'passive',
    width: 64,
    height: 64,
    pins: [
      { id: 'p1', label: '1', x: 16, y: 64, direction: 'passive' },
      { id: 'wiper', label: 'W', x: 32, y: 64, direction: 'passive' },
      { id: 'p2', label: '3', x: 48, y: 64, direction: 'passive' },
    ],
    defaultProps: { resistance: 10000, position: 50 },
    description: 'Interactive rotary variable resistor / voltage divider.',
  },
  trimpot: {
    type: 'trimpot',
    name: 'Trim Potentiometer',
    shortName: 'Trimpot',
    category: 'passive',
    width: 48,
    height: 52,
    pins: [
      { id: 'p1', label: '1', x: 12, y: 52, direction: 'passive' },
      { id: 'wiper', label: 'W', x: 24, y: 52, direction: 'passive' },
      { id: 'p2', label: '3', x: 36, y: 52, direction: 'passive' },
    ],
    defaultProps: { resistance: 10000, position: 50 },
    description: 'Compact breadboard trimmer potentiometer.',
  },
  capacitor_ceramic: {
    type: 'capacitor_ceramic',
    name: 'Ceramic Capacitor',
    shortName: 'Ceramic Cap',
    category: 'passive',
    width: 48,
    height: 52,
    pins: [
      { id: 'p1', label: '1', x: 16, y: 52, direction: 'passive' },
      { id: 'p2', label: '2', x: 32, y: 52, direction: 'passive' },
    ],
    defaultProps: { capacitance: 0.1 }, // 100nF = 0.1µF
    description: 'Non-polarized ceramic disc capacitor (e.g., 100nF decoupling).',
  },
  capacitor: {
    type: 'capacitor',
    name: 'Electrolytic Cap',
    shortName: 'Electrolytic',
    category: 'passive',
    width: 48,
    height: 64,
    pins: [
      { id: 'p1', label: '+', x: 16, y: 64, direction: 'passive' },
      { id: 'p2', label: '-', x: 32, y: 64, direction: 'passive' },
    ],
    defaultProps: { capacitance: 100 },
    description: 'Polarized electrolytic capacitor with + and − markings.',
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
    defaultProps: { inductance: 100 },
    description: 'Axial copper coil storing energy in a magnetic field.',
  },

  // === 3. Diodes & LEDs ===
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
    description: 'Red LED (Vf ≈ 2.0V). Use a series resistor.',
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
    description: 'Green LED (Vf ≈ 2.2V). Use a series resistor.',
  },
  led_blue: {
    type: 'led_blue',
    name: 'LED (Blue)',
    shortName: 'Blue LED',
    category: 'diodes',
    width: 48,
    height: 64,
    pins: [
      { id: 'anode', label: 'A (+)', x: 32, y: 64, direction: 'passive' },
      { id: 'cathode', label: 'K (-)', x: 16, y: 64, direction: 'passive' },
    ],
    defaultProps: { color: '#2563eb', forwardVoltage: 3.0, maxCurrentMa: 30 },
    description: 'Blue LED (Vf ≈ 3.0V). Use a series resistor.',
  },
  led_yellow: {
    type: 'led_yellow',
    name: 'LED (Yellow)',
    shortName: 'Yellow LED',
    category: 'diodes',
    width: 48,
    height: 64,
    pins: [
      { id: 'anode', label: 'A (+)', x: 32, y: 64, direction: 'passive' },
      { id: 'cathode', label: 'K (-)', x: 16, y: 64, direction: 'passive' },
    ],
    defaultProps: { color: '#eab308', forwardVoltage: 2.1, maxCurrentMa: 30 },
    description: 'Yellow LED (Vf ≈ 2.1V).',
  },
  led_white: {
    type: 'led_white',
    name: 'LED (White)',
    shortName: 'White LED',
    category: 'diodes',
    width: 48,
    height: 64,
    pins: [
      { id: 'anode', label: 'A (+)', x: 32, y: 64, direction: 'passive' },
      { id: 'cathode', label: 'K (-)', x: 16, y: 64, direction: 'passive' },
    ],
    defaultProps: { color: '#f1f5f9', forwardVoltage: 3.1, maxCurrentMa: 30 },
    description: 'Bright white LED (Vf ≈ 3.1V).',
  },
  led_rgb: {
    type: 'led_rgb',
    name: 'RGB LED (4-pin)',
    shortName: 'RGB LED',
    category: 'diodes',
    width: 64,
    height: 64,
    pins: [
      { id: 'r', label: 'R', x: 12, y: 64, direction: 'passive' },
      { id: 'common', label: 'COM', x: 26, y: 64, direction: 'ground' },
      { id: 'g', label: 'G', x: 40, y: 64, direction: 'passive' },
      { id: 'b', label: 'B', x: 52, y: 64, direction: 'passive' },
    ],
    defaultProps: { mode: 'CC' }, // CC or CA
    description: '4-pin RGB LED (Common Cathode / Common Anode).',
  },
  diode: {
    type: 'diode',
    name: 'Rectifier (1N4007)',
    shortName: '1N4007',
    category: 'diodes',
    width: 80,
    height: 32,
    pins: [
      { id: 'anode', label: 'A', x: 0, y: 16, direction: 'passive' },
      { id: 'cathode', label: 'K', x: 80, y: 16, direction: 'passive' },
    ],
    defaultProps: { forwardVoltage: 0.7 },
    description: '1N4007 general-purpose rectifier diode.',
  },
  zener_diode: {
    type: 'zener_diode',
    name: 'Zener Diode (5.1V)',
    shortName: 'Zener 5.1V',
    category: 'diodes',
    width: 80,
    height: 32,
    pins: [
      { id: 'anode', label: 'A', x: 0, y: 16, direction: 'passive' },
      { id: 'cathode', label: 'K', x: 80, y: 16, direction: 'passive' },
    ],
    defaultProps: { forwardVoltage: 0.7, zenerVoltage: 5.1 },
    description: '5.1V voltage-regulating Zener diode.',
  },
  seven_segment: {
    type: 'seven_segment',
    name: '7-Segment Display',
    shortName: '7-Segment',
    category: 'diodes',
    width: 64,
    height: 84,
    pins: [
      { id: 'a', label: 'A', x: 12, y: 0 },
      { id: 'b', label: 'B', x: 24, y: 0 },
      { id: 'f', label: 'F', x: 40, y: 0 },
      { id: 'g', label: 'G', x: 52, y: 0 },
      { id: 'e', label: 'E', x: 12, y: 84 },
      { id: 'd', label: 'D', x: 24, y: 84 },
      { id: 'com', label: 'COM', x: 38, y: 84, direction: 'ground' },
      { id: 'c', label: 'C', x: 52, y: 84 },
    ],
    defaultProps: { mode: 'CC', digit: 8 },
    description: 'Single-digit 7-segment LED display (CC/CA).',
  },

  // === 4. Switches & Controls ===
  push_button: {
    type: 'push_button',
    name: 'Tactile Pushbutton',
    shortName: 'Pushbutton',
    category: 'controls',
    width: 48,
    height: 48,
    pins: [
      { id: 'p1', label: '1A', x: 0, y: 14, direction: 'passive' },
      { id: 'p1b', label: '1B', x: 48, y: 14, direction: 'passive' },
      { id: 'p2', label: '2A', x: 0, y: 34, direction: 'passive' },
      { id: 'p2b', label: '2B', x: 48, y: 34, direction: 'passive' },
    ],
    defaultProps: { pressed: false },
    description: '4-pin momentary tactile switch. Click during simulation.',
  },
  switch_slide: {
    type: 'switch_slide',
    name: 'Slide Switch (SPDT)',
    shortName: 'Slide Switch',
    category: 'controls',
    width: 64,
    height: 40,
    pins: [
      { id: 'p1', label: '1', x: 16, y: 40, direction: 'passive' },
      { id: 'com', label: 'C', x: 32, y: 40, direction: 'passive' },
      { id: 'p2', label: '2', x: 48, y: 40, direction: 'passive' },
    ],
    defaultProps: { closed: true },
    description: 'SPDT 3-pin slide switch. Click to toggle position.',
  },
  dip_switch_4: {
    type: 'dip_switch_4',
    name: 'DIP Switch (4-ch)',
    shortName: 'DIP 4-ch',
    category: 'controls',
    width: 72,
    height: 48,
    pins: [
      { id: 't1', label: '1A', x: 12, y: 0 }, { id: 't2', label: '2A', x: 28, y: 0 },
      { id: 't3', label: '3A', x: 44, y: 0 }, { id: 't4', label: '4A', x: 60, y: 0 },
      { id: 'b1', label: '1B', x: 12, y: 48 }, { id: 'b2', label: '2B', x: 28, y: 48 },
      { id: 'b3', label: '3B', x: 44, y: 48 }, { id: 'b4', label: '4B', x: 60, y: 48 },
    ],
    defaultProps: { bits: '1010' },
    description: '4-channel breadboard DIP toggle switch bank.',
  },
  dip_switch_8: {
    type: 'dip_switch_8',
    name: 'DIP Switch (8-ch)',
    shortName: 'DIP 8-ch',
    category: 'controls',
    width: 112,
    height: 48,
    pins: [
      ...Array.from({ length: 8 }, (_, i) => ({ id: `t${i + 1}`, label: `${i + 1}A`, x: 12 + i * 12, y: 0 })),
      ...Array.from({ length: 8 }, (_, i) => ({ id: `b${i + 1}`, label: `${i + 1}B`, x: 12 + i * 12, y: 48 })),
    ],
    defaultProps: { bits: '10101010' },
    description: '8-channel breadboard DIP toggle switch bank.',
  },
  relay_5v: {
    type: 'relay_5v',
    name: 'Relay (SPDT 5V)',
    shortName: 'Relay 5V',
    category: 'controls',
    width: 80,
    height: 60,
    pins: [
      { id: 'coil1', label: 'COIL+', x: 16, y: 60 },
      { id: 'coil2', label: 'COIL-', x: 32, y: 60 },
      { id: 'com', label: 'COM', x: 48, y: 60 },
      { id: 'no', label: 'NO', x: 64, y: 60 },
      { id: 'nc', label: 'NC', x: 64, y: 0 },
    ],
    defaultProps: { coilVoltage: 5 },
    description: '5V SPDT electromechanical relay module.',
  },

  // === 5. Microcontrollers & ICs ===
  arduino_uno: {
    type: 'arduino_uno',
    name: 'Arduino Uno R3',
    shortName: 'Arduino Uno',
    category: 'active',
    width: 288,
    height: 176,
    pins: [
      // Top Digital Header (all 14 pins: 13 down to 0)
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
      { id: 'D2', label: '2', x: 240, y: 0, direction: 'digital' },
      { id: 'D1', label: '1', x: 256, y: 0, direction: 'digital' },
      { id: 'D0', label: '0', x: 272, y: 0, direction: 'digital' },
      // Bottom Power Header (standard 7 pins: IOREF, RESET, 3.3V, 5V, GND, GND, VIN)
      { id: 'IOREF', label: 'IO', x: 64, y: 176, direction: 'power' },
      { id: 'RESET', label: 'RST', x: 80, y: 176, direction: 'input' },
      { id: '3V3', label: '3.3', x: 96, y: 176, direction: 'power' },
      { id: '5V', label: '5V', x: 112, y: 176, direction: 'power' },
      { id: 'GND', label: 'GND', x: 128, y: 176, direction: 'ground' },
      { id: 'GND2', label: 'GND', x: 144, y: 176, direction: 'ground' },
      { id: 'VIN', label: 'VIN', x: 160, y: 176, direction: 'power' },
      // Bottom Analog Header (all 6 pins: A0–A5)
      { id: 'A0', label: 'A0', x: 192, y: 176, direction: 'analog' },
      { id: 'A1', label: 'A1', x: 208, y: 176, direction: 'analog' },
      { id: 'A2', label: 'A2', x: 224, y: 176, direction: 'analog' },
      { id: 'A3', label: 'A3', x: 240, y: 176, direction: 'analog' },
      { id: 'A4', label: 'A4', x: 256, y: 176, direction: 'analog' },
      { id: 'A5', label: 'A5', x: 272, y: 176, direction: 'analog' },
    ],
    defaultProps: { code: DEFAULT_ARDUINO_CODE },
    description: 'ATmega328P microcontroller board with full pinout (D0–D13, A0–A5, Power).',
  },
  arduino_nano: {
    type: 'arduino_nano',
    name: 'Arduino Nano',
    shortName: 'Arduino Nano',
    category: 'active',
    width: 176,
    height: 76,
    pins: [
      { id: 'D13', label: 'D13', x: 32, y: 0, direction: 'digital' },
      { id: 'D12', label: 'D12', x: 48, y: 0, direction: 'digital' },
      { id: 'D11', label: 'D11', x: 64, y: 0, direction: 'digital' },
      { id: 'D10', label: 'D10', x: 80, y: 0, direction: 'digital' },
      { id: 'D9', label: 'D9', x: 96, y: 0, direction: 'digital' },
      { id: 'D8', label: 'D8', x: 112, y: 0, direction: 'digital' },
      { id: 'D5', label: 'D5', x: 128, y: 0, direction: 'digital' },
      { id: 'D3', label: 'D3', x: 144, y: 0, direction: 'digital' },
      { id: '5V', label: '5V', x: 32, y: 76, direction: 'power' },
      { id: '3V3', label: '3V3', x: 48, y: 76, direction: 'power' },
      { id: 'GND', label: 'GND', x: 64, y: 76, direction: 'ground' },
      { id: 'A0', label: 'A0', x: 96, y: 76, direction: 'analog' },
      { id: 'A1', label: 'A1', x: 112, y: 76, direction: 'analog' },
      { id: 'A2', label: 'A2', x: 128, y: 76, direction: 'analog' },
      { id: 'A3', label: 'A3', x: 144, y: 76, direction: 'analog' },
    ],
    defaultProps: { code: DEFAULT_ARDUINO_CODE },
    description: 'Compact breadboard-friendly Arduino Nano board.',
  },
  ic_555: {
    type: 'ic_555',
    name: '555 Timer IC',
    shortName: '555 Timer',
    category: 'active',
    width: 80,
    height: 60,
    pins: makeDipPins(['VCC', 'DIS', 'THR', 'CV'], ['GND', 'TRG', 'OUT', 'RST'], 16, 16, 60),
    defaultProps: { frequency: 2 },
    description: 'Classic NE555 8-pin DIP timer IC.',
  },
  ic_l293d: {
    type: 'ic_l293d',
    name: 'L293D Motor Driver',
    shortName: 'L293D IC',
    category: 'active',
    width: 144,
    height: 64,
    pins: makeDipPins(
      ['VSS', 'IN4', 'O4', 'GND', 'GND2', 'O3', 'IN3', 'EN2'],
      ['EN1', 'IN1', 'O1', 'GND3', 'GND4', 'O2', 'IN2', 'VS'],
      16, 16, 64,
    ),
    defaultProps: {},
    description: '16-pin dual H-bridge DC motor driver IC.',
  },
  ic_74hc595: {
    type: 'ic_74hc595',
    name: '74HC595 Shift Reg',
    shortName: '74HC595',
    category: 'active',
    width: 144,
    height: 64,
    pins: makeDipPins(
      ['VCC', 'Q0', 'DS', 'OE', 'STCP', 'SHCP', 'MR', 'Q7S'],
      ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'GND'],
      16, 16, 64,
    ),
    defaultProps: {},
    description: '8-bit serial-in, parallel-out shift register IC.',
  },
  logic_and: {
    type: 'logic_and',
    name: 'AND Gate (7408)',
    shortName: 'AND 7408',
    category: 'active',
    width: 76,
    height: 48,
    pins: [
      { id: 'in1', label: 'A', x: 0, y: 14, direction: 'input' },
      { id: 'in2', label: 'B', x: 0, y: 34, direction: 'input' },
      { id: 'out', label: 'Y', x: 76, y: 24, direction: 'output' },
    ],
    defaultProps: {},
    description: '7408 logic AND gate (Y = A · B).',
  },
  logic_or: {
    type: 'logic_or',
    name: 'OR Gate (7432)',
    shortName: 'OR 7432',
    category: 'active',
    width: 76,
    height: 48,
    pins: [
      { id: 'in1', label: 'A', x: 0, y: 14, direction: 'input' },
      { id: 'in2', label: 'B', x: 0, y: 34, direction: 'input' },
      { id: 'out', label: 'Y', x: 76, y: 24, direction: 'output' },
    ],
    defaultProps: {},
    description: '7432 logic OR gate (Y = A + B).',
  },
  logic_not: {
    type: 'logic_not',
    name: 'NOT Gate (7404)',
    shortName: 'NOT 7404',
    category: 'active',
    width: 72,
    height: 40,
    pins: [
      { id: 'in1', label: 'A', x: 0, y: 20, direction: 'input' },
      { id: 'out', label: 'Y', x: 72, y: 20, direction: 'output' },
    ],
    defaultProps: {},
    description: '7404 inverter gate (Y = !A).',
  },
  logic_nand: {
    type: 'logic_nand',
    name: 'NAND Gate (7400)',
    shortName: 'NAND 7400',
    category: 'active',
    width: 78,
    height: 48,
    pins: [
      { id: 'in1', label: 'A', x: 0, y: 14, direction: 'input' },
      { id: 'in2', label: 'B', x: 0, y: 34, direction: 'input' },
      { id: 'out', label: 'Y', x: 78, y: 24, direction: 'output' },
    ],
    defaultProps: {},
    description: '7400 universal NAND gate.',
  },
  logic_xor: {
    type: 'logic_xor',
    name: 'XOR Gate (7486)',
    shortName: 'XOR 7486',
    category: 'active',
    width: 78,
    height: 48,
    pins: [
      { id: 'in1', label: 'A', x: 0, y: 14, direction: 'input' },
      { id: 'in2', label: 'B', x: 0, y: 34, direction: 'input' },
      { id: 'out', label: 'Y', x: 78, y: 24, direction: 'output' },
    ],
    defaultProps: {},
    description: '7486 exclusive-OR gate.',
  },
  op_amp: {
    type: 'op_amp',
    name: 'Op-Amp (LM741)',
    shortName: 'Op-Amp 741',
    category: 'active',
    width: 80,
    height: 52,
    pins: [
      { id: 'in_pos', label: '+', x: 0, y: 16, direction: 'input' },
      { id: 'in_neg', label: '−', x: 0, y: 36, direction: 'input' },
      { id: 'out', label: 'OUT', x: 80, y: 26, direction: 'output' },
    ],
    defaultProps: { gain: 10 },
    description: 'LM741 / LM358 operational amplifier.',
  },

  // === 6. Transistors ===
  transistor_npn: {
    type: 'transistor_npn',
    name: 'NPN BJT (2N2222)',
    shortName: 'NPN 2N2222',
    category: 'transistors',
    width: 56,
    height: 64,
    pins: [
      { id: 'collector', label: 'C', x: 16, y: 64, direction: 'passive' },
      { id: 'base', label: 'B', x: 28, y: 64, direction: 'passive' },
      { id: 'emitter', label: 'E', x: 40, y: 64, direction: 'passive' },
    ],
    defaultProps: { gain: 100 },
    description: 'NPN bipolar transistor (2N2222 / BC547, TO-92).',
  },
  transistor_pnp: {
    type: 'transistor_pnp',
    name: 'PNP BJT (2N3906)',
    shortName: 'PNP 2N3906',
    category: 'transistors',
    width: 56,
    height: 64,
    pins: [
      { id: 'emitter', label: 'E', x: 16, y: 64, direction: 'passive' },
      { id: 'base', label: 'B', x: 28, y: 64, direction: 'passive' },
      { id: 'collector', label: 'C', x: 40, y: 64, direction: 'passive' },
    ],
    defaultProps: { gain: 100 },
    description: 'PNP bipolar transistor (2N3906 / BC557, TO-92).',
  },
  mosfet_n: {
    type: 'mosfet_n',
    name: 'N-MOSFET (IRF540N)',
    shortName: 'N-MOSFET',
    category: 'transistors',
    width: 60,
    height: 68,
    pins: [
      { id: 'gate', label: 'G', x: 16, y: 68, direction: 'input' },
      { id: 'drain', label: 'D', x: 30, y: 68, direction: 'passive' },
      { id: 'source', label: 'S', x: 44, y: 68, direction: 'passive' },
    ],
    defaultProps: { vgsThreshold: 2.0 },
    description: 'N-Channel power MOSFET (IRF540N / BS170).',
  },

  // === 7. Sensors ===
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
    defaultProps: { lightLevel: 65 },
    description: 'Light-dependent resistor with live light slider.',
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
    description: '4-pin ultrasonic distance sensor (2–400cm).',
  },
  sensor_tmp36: {
    type: 'sensor_tmp36',
    name: 'Temp (LM35 / TMP36)',
    shortName: 'Temp Sensor',
    category: 'sensors',
    width: 64,
    height: 56,
    pins: [
      { id: 'vcc', label: 'VCC', x: 16, y: 56, direction: 'power' },
      { id: 'out', label: 'VOUT', x: 32, y: 56, direction: 'output' },
      { id: 'gnd', label: 'GND', x: 48, y: 56, direction: 'ground' },
    ],
    defaultProps: { temperature: 25 },
    description: 'Analog temperature sensor (0°C–120°C) with live simulation slider.',
  },
  sensor_flame: {
    type: 'sensor_flame',
    name: 'Flame / Fire Sensor',
    shortName: 'Flame Sensor',
    category: 'sensors',
    width: 72,
    height: 60,
    pins: [
      { id: 'vcc', label: 'VCC', x: 14, y: 60, direction: 'power' },
      { id: 'gnd', label: 'GND', x: 28, y: 60, direction: 'ground' },
      { id: 'do', label: 'DO', x: 44, y: 60, direction: 'output' },
      { id: 'ao', label: 'AO', x: 58, y: 60, direction: 'output' },
    ],
    defaultProps: { flameLevel: 0, threshold: 40 },
    description: 'IR flame/fire detector with live intensity slider (AO analog + DO threshold).',
  },
  sensor_mq2: {
    type: 'sensor_mq2',
    name: 'Smoke / Gas (MQ-2)',
    shortName: 'MQ-2 Gas',
    category: 'sensors',
    width: 76,
    height: 64,
    pins: [
      { id: 'vcc', label: 'VCC', x: 14, y: 64, direction: 'power' },
      { id: 'gnd', label: 'GND', x: 30, y: 64, direction: 'ground' },
      { id: 'do', label: 'DO', x: 46, y: 64, direction: 'output' },
      { id: 'ao', label: 'AO', x: 62, y: 64, direction: 'output' },
    ],
    defaultProps: { gasPpm: 120, thresholdPpm: 400 },
    description: 'MQ-2 smoke & combustible gas sensor (0–1200 PPM, AO + DO outputs).',
  },
  sensor_pir: {
    type: 'sensor_pir',
    name: 'PIR Motion Sensor',
    shortName: 'PIR Motion',
    category: 'sensors',
    width: 72,
    height: 68,
    pins: [
      { id: 'vcc', label: 'VCC', x: 20, y: 68, direction: 'power' },
      { id: 'out', label: 'OUT', x: 36, y: 68, direction: 'output' },
      { id: 'gnd', label: 'GND', x: 52, y: 68, direction: 'ground' },
    ],
    defaultProps: { motion: false },
    description: 'Passive infrared motion detector (click to trigger).',
  },
  sensor_soil: {
    type: 'sensor_soil',
    name: 'Soil Moisture Sensor',
    shortName: 'Soil Sensor',
    category: 'sensors',
    width: 56,
    height: 80,
    pins: [
      { id: 'vcc', label: 'VCC', x: 16, y: 0, direction: 'power' },
      { id: 'out', label: 'A0', x: 28, y: 0, direction: 'output' },
      { id: 'gnd', label: 'GND', x: 40, y: 0, direction: 'ground' },
    ],
    defaultProps: { moisture: 55 },
    description: 'Analog soil moisture probe with live % slider.',
  },
  sensor_ir: {
    type: 'sensor_ir',
    name: 'IR Receiver & Remote',
    shortName: 'IR Receiver',
    category: 'sensors',
    width: 60,
    height: 56,
    pins: [
      { id: 'out', label: 'OUT', x: 16, y: 56, direction: 'output' },
      { id: 'gnd', label: 'GND', x: 30, y: 56, direction: 'ground' },
      { id: 'vcc', label: 'VCC', x: 44, y: 56, direction: 'power' },
    ],
    defaultProps: { signalActive: false },
    description: '38kHz infrared receiver module.',
  },
  sensor_flex: {
    type: 'sensor_flex',
    name: 'Flex Sensor',
    shortName: 'Flex Sensor',
    category: 'sensors',
    width: 112,
    height: 28,
    pins: [
      { id: 'p1', label: '1', x: 0, y: 14, direction: 'passive' },
      { id: 'p2', label: '2', x: 112, y: 14, direction: 'passive' },
    ],
    defaultProps: { bend: 20 },
    description: 'Variable resistance bend/flex strip sensor.',
  },

  // === 8. Outputs & Actuators ===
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
    description: 'Active/passive piezo sound indicator.',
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
    description: 'Brushed DC motor with voltage-scaled spin.',
  },
  servo_sg90: {
    type: 'servo_sg90',
    name: 'Micro Servo (SG90)',
    shortName: 'Servo SG90',
    category: 'outputs',
    width: 80,
    height: 60,
    pins: [
      { id: 'sig', label: 'SIG', x: 24, y: 60, direction: 'input' },
      { id: 'vcc', label: 'VCC', x: 40, y: 60, direction: 'power' },
      { id: 'gnd', label: 'GND', x: 56, y: 60, direction: 'ground' },
    ],
    defaultProps: { angle: 90 },
    description: 'SG90 micro servo motor (0°–180° rotating horn).',
  },
  lcd_16x2: {
    type: 'lcd_16x2',
    name: '16x2 LCD Display',
    shortName: 'LCD 16x2',
    category: 'outputs',
    width: 176,
    height: 76,
    pins: [
      { id: 'gnd', label: 'GND', x: 44, y: 76, direction: 'ground' },
      { id: 'vcc', label: 'VCC', x: 64, y: 76, direction: 'power' },
      { id: 'sda', label: 'SDA', x: 88, y: 76, direction: 'digital' },
      { id: 'scl', label: 'SCL', x: 108, y: 76, direction: 'digital' },
      { id: 'rs', label: 'RS', x: 132, y: 76, direction: 'digital' },
    ],
    defaultProps: { line1: 'CircuitCraft', line2: 'Ready! 5.0V' },
    description: '16x2 character LCD module (I2C & standard ready).',
  },
  neopixel_strip: {
    type: 'neopixel_strip',
    name: 'NeoPixel Strip',
    shortName: 'NeoPixel',
    category: 'outputs',
    width: 144,
    height: 44,
    pins: [
      { id: 'vcc', label: '5V', x: 0, y: 12, direction: 'power' },
      { id: 'din', label: 'DIN', x: 0, y: 22, direction: 'input' },
      { id: 'gnd', label: 'GND', x: 0, y: 32, direction: 'ground' },
    ],
    defaultProps: { color: '#0f766e', active: true },
    description: 'WS2812B addressable RGB LED strip.',
  },

  // === 9. Prototyping & Measurement Tools ===
  breadboard: {
    type: 'breadboard',
    name: 'Breadboard (400-pt)',
    shortName: 'Breadboard ½',
    category: 'prototyping',
    width: 288,
    height: 272,
    pins: buildBreadboardPins(BREADBOARD_COLS),
    defaultProps: {},
    description: 'Half-size 400-point breadboard with internal strips & rails.',
  },
  breadboard_full: {
    type: 'breadboard_full',
    name: 'Breadboard (830-pt)',
    shortName: 'Breadboard Full',
    category: 'prototyping',
    width: 448,
    height: 272,
    pins: buildBreadboardPins(BREADBOARD_FULL_COLS),
    defaultProps: {},
    description: 'Full-size 830-point prototyping breadboard.',
  },
  multimeter: {
    type: 'multimeter',
    name: 'Digital Multimeter',
    shortName: 'Multimeter',
    category: 'prototyping',
    width: 96,
    height: 112,
    pins: [
      { id: 'pos', label: 'VΩmA', x: 32, y: 112, direction: 'input' },
      { id: 'neg', label: 'COM', x: 64, y: 112, direction: 'ground' },
    ],
    defaultProps: { mode: 'V' }, // V, A, R
    description: 'Measures Voltage (V), Current (mA), or Resistance (Ω).',
  },
  oscilloscope: {
    type: 'oscilloscope',
    name: 'Oscilloscope',
    shortName: 'Oscilloscope',
    category: 'prototyping',
    width: 144,
    height: 92,
    pins: [
      { id: 'ch1', label: 'CH1', x: 48, y: 92, direction: 'input' },
      { id: 'gnd', label: 'GND', x: 96, y: 92, direction: 'ground' },
    ],
    defaultProps: { timebaseMs: 200 },
    description: 'Live waveform & PWM signal viewer.',
  },
};

export const COMPONENT_LIST: ComponentDefinition[] = Object.values(COMPONENT_CATALOG);
