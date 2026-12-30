import { CircuitComponent, Wire } from '../types/circuit';

export interface CircuitPreset {
  id: string;
  name: string;
  description: string;
  components: CircuitComponent[];
  wires: Wire[];
}

export const STARTER_PRESET: CircuitPreset = {
  id: 'arduino-led-starter',
  name: 'Arduino Blink + Button Demo',
  description: 'A clean starter circuit with an Arduino Uno driving a red LED through a 220Ω resistor.',
  components: [
    {
      id: 'uno-1',
      type: 'arduino_uno',
      label: 'U1',
      x: 112,
      y: 176,
      rotation: 0,
      props: {
        code: `// Blink LED on pin 13
const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, HIGH);
  delay(650);
  digitalWrite(ledPin, LOW);
  delay(650);
}`,
      },
    },
    {
      id: 'r-1',
      type: 'resistor',
      label: 'R1',
      x: 416,
      y: 144,
      rotation: 0,
      props: { resistance: 220 },
    },
    {
      id: 'led-1',
      type: 'led_red',
      label: 'D1',
      x: 528,
      y: 160,
      rotation: 0,
      props: { color: '#ef4444', forwardVoltage: 2.0, maxCurrentMa: 30 },
    },
    {
      id: 'bat-1',
      type: 'battery_9v',
      label: 'BAT1',
      x: 128,
      y: 432,
      rotation: 0,
      props: { voltage: 9 },
    },
    {
      id: 'sw-1',
      type: 'switch_slide',
      label: 'SW1',
      x: 272,
      y: 400,
      rotation: 0,
      props: { closed: true },
    },
    {
      id: 'motor-1',
      type: 'dc_motor',
      label: 'M1',
      x: 416,
      y: 368,
      rotation: 0,
      props: { resistance: 45 },
    },
  ],
  wires: [
    {
      id: 'w-1',
      from: { componentId: 'uno-1', pinId: 'D13' },
      to: { componentId: 'r-1', pinId: 'p1' },
      color: '#0f766e',
    },
    {
      id: 'w-2',
      from: { componentId: 'r-1', pinId: 'p2' },
      to: { componentId: 'led-1', pinId: 'anode' },
      color: '#dc2626',
    },
    {
      id: 'w-3',
      from: { componentId: 'led-1', pinId: 'cathode' },
      to: { componentId: 'uno-1', pinId: 'GND' },
      color: '#1e293b',
    },
    {
      id: 'w-4',
      from: { componentId: 'bat-1', pinId: 'pos' },
      to: { componentId: 'sw-1', pinId: 'p1' },
      color: '#dc2626',
    },
    {
      id: 'w-5',
      from: { componentId: 'sw-1', pinId: 'p2' },
      to: { componentId: 'motor-1', pinId: 'pos' },
      color: '#d97706',
    },
    {
      id: 'w-6',
      from: { componentId: 'motor-1', pinId: 'neg' },
      to: { componentId: 'bat-1', pinId: 'neg' },
      color: '#1e293b',
    },
  ],
};

export const PRESETS: CircuitPreset[] = [
  STARTER_PRESET,
  {
    id: 'basic-led',
    name: '9V Battery + LED Circuit',
    description: 'Simple DC loop with a 9V battery, slide switch, 330Ω resistor, and green LED.',
    components: [
      { id: 'bat-1', type: 'battery_9v', label: 'BAT1', x: 160, y: 208, rotation: 0, props: { voltage: 9 } },
      { id: 'sw-1', type: 'switch_slide', label: 'SW1', x: 288, y: 144, rotation: 0, props: { closed: true } },
      { id: 'r-1', type: 'resistor', label: 'R1', x: 400, y: 160, rotation: 0, props: { resistance: 330 } },
      { id: 'led-1', type: 'led_green', label: 'D1', x: 512, y: 224, rotation: 0, props: { color: '#16a34a', forwardVoltage: 2.2, maxCurrentMa: 30 } },
    ],
    wires: [
      { id: 'w-1', from: { componentId: 'bat-1', pinId: 'pos' }, to: { componentId: 'sw-1', pinId: 'p1' }, color: '#dc2626' },
      { id: 'w-2', from: { componentId: 'sw-1', pinId: 'p2' }, to: { componentId: 'r-1', pinId: 'p1' }, color: '#dc2626' },
      { id: 'w-3', from: { componentId: 'r-1', pinId: 'p2' }, to: { componentId: 'led-1', pinId: 'anode' }, color: '#16a34a' },
      { id: 'w-4', from: { componentId: 'led-1', pinId: 'cathode' }, to: { componentId: 'bat-1', pinId: 'neg' }, color: '#1e293b' },
    ],
  },
  {
    id: 'rc-capacitor',
    name: 'RC Charging Circuit',
    description: 'Observe real-time capacitor voltage charging through a 1kΩ resistor.',
    components: [
      { id: 'sup-1', type: 'dc_supply', label: 'PSU1', x: 144, y: 208, rotation: 0, props: { voltage: 5 } },
      { id: 'sw-1', type: 'switch_slide', label: 'SW1', x: 304, y: 176, rotation: 0, props: { closed: true } },
      { id: 'r-1', type: 'resistor', label: 'R1', x: 416, y: 192, rotation: 0, props: { resistance: 1000 } },
      { id: 'c-1', type: 'capacitor', label: 'C1', x: 544, y: 240, rotation: 0, props: { capacitance: 1000 } },
    ],
    wires: [
      { id: 'w-1', from: { componentId: 'sup-1', pinId: 'pos' }, to: { componentId: 'sw-1', pinId: 'p1' }, color: '#dc2626' },
      { id: 'w-2', from: { componentId: 'sw-1', pinId: 'p2' }, to: { componentId: 'r-1', pinId: 'p1' }, color: '#d97706' },
      { id: 'w-3', from: { componentId: 'r-1', pinId: 'p2' }, to: { componentId: 'c-1', pinId: 'p1' }, color: '#0f766e' },
      { id: 'w-4', from: { componentId: 'c-1', pinId: 'p2' }, to: { componentId: 'sup-1', pinId: 'neg' }, color: '#1e293b' },
    ],
  },
];
