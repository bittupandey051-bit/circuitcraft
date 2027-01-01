export interface ArduinoRuntimeState {
  pinVoltages: Record<string, number>;
  pinModes: Record<string, 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP'>;
  led13: boolean;
  serial: string[];
}

interface ParsedStep {
  kind: 'digitalWrite' | 'analogWrite' | 'delay';
  pin?: string;
  value?: number;
  durationMs?: number;
}

interface ParsedSketch {
  constants: Record<string, number>;
  pinModes: Record<string, 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP'>;
  steps: ParsedStep[];
  conditionalCopy?: {
    inputPin: string;
    outputPin: string;
    invert: boolean;
  };
  analogThreshold?: {
    analogPin: string;
    outputPin: string;
    threshold: number;
    greaterThan: boolean;
  };
}

function normalizePin(raw: string, constants: Record<string, number>): string | null {
  const cleaned = raw.trim();
  if (/^A[0-5]$/i.test(cleaned)) return cleaned.toUpperCase();
  if (/^D\d+$/i.test(cleaned)) return cleaned.toUpperCase();
  if (cleaned === 'LED_BUILTIN') return 'D13';
  if (/^\d+$/.test(cleaned)) return `D${cleaned}`;
  if (constants[cleaned] !== undefined) return `D${constants[cleaned]}`;
  return null;
}

function evalValue(raw: string, constants: Record<string, number>): number {
  const v = raw.trim().toUpperCase();
  if (v === 'HIGH' || v === 'TRUE') return 5;
  if (v === 'LOW' || v === 'FALSE') return 0;
  if (constants[raw.trim()] !== undefined) return constants[raw.trim()];
  const num = Number(raw.trim());
  return Number.isFinite(num) ? num : 0;
}

export function parseArduinoSketch(code: string): ParsedSketch {
  const constants: Record<string, number> = {
    LED_BUILTIN: 13,
  };
  const pinModes: Record<string, 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP'> = {};
  const steps: ParsedStep[] = [];

  // Strip single-line comments
  const cleanCode = code.replace(/\/\/.*$/gm, '');

  // Extract #define NAME value
  for (const m of cleanCode.matchAll(/#define\s+(\w+)\s+(\d+)/g)) {
    constants[m[1]] = Number(m[2]);
  }
  // Extract const int name = value;
  for (const m of cleanCode.matchAll(/(?:const\s+)?int\s+(\w+)\s*=\s*(\d+)\s*;/g)) {
    constants[m[1]] = Number(m[2]);
  }

  // Extract pinMode(pin, mode)
  for (const m of cleanCode.matchAll(/pinMode\s*\(\s*([^,]+)\s*,\s*(\w+)\s*\)/g)) {
    const pin = normalizePin(m[1], constants);
    if (!pin) continue;
    const modeRaw = m[2].trim().toUpperCase();
    if (modeRaw === 'OUTPUT' || modeRaw === 'INPUT' || modeRaw === 'INPUT_PULLUP') {
      pinModes[pin] = modeRaw;
    }
  }

  // Extract loop() body
  const loopMatch = cleanCode.match(/void\s+loop\s*\(\s*\)\s*\{([\s\S]*)\}/);
  const loopBody = loopMatch ? loopMatch[1] : cleanCode;

  // Check simple digitalRead -> digitalWrite pattern
  let conditionalCopy: ParsedSketch['conditionalCopy'];
  const drMatch = loopBody.match(/digitalRead\s*\(\s*([^)]+)\s*\)/);
  if (drMatch) {
    const inPin = normalizePin(drMatch[1], constants);
    const dwMatch = loopBody.match(/digitalWrite\s*\(\s*([^,]+)\s*,\s*(\w+)\s*\)/);
    if (inPin && dwMatch) {
      const outPin = normalizePin(dwMatch[1], constants);
      if (outPin) {
        const invert = /==\s*LOW|!\s*digitalRead/.test(loopBody);
        conditionalCopy = { inputPin: inPin, outputPin: outPin, invert };
      }
    }
  }

  // Check simple analogRead threshold pattern
  let analogThreshold: ParsedSketch['analogThreshold'];
  const arMatch = loopBody.match(/analogRead\s*\(\s*([^)]+)\s*\)\s*([<>]=?)\s*(\d+)/);
  if (arMatch) {
    const aPin = normalizePin(arMatch[1], constants);
    const dwMatch = loopBody.match(/digitalWrite\s*\(\s*([^,]+)\s*,/);
    if (aPin && dwMatch) {
      const outPin = normalizePin(dwMatch[1], constants);
      if (outPin) {
        analogThreshold = {
          analogPin: aPin,
          outputPin: outPin,
          threshold: Number(arMatch[3]),
          greaterThan: arMatch[2].startsWith('>'),
        };
      }
    }
  }

  // Sequential step extraction for blink / tone / PWM demos
  const statementRegex = /(digitalWrite|analogWrite|delay)\s*\(([^)]*)\)/g;
  for (const m of loopBody.matchAll(statementRegex)) {
    const fn = m[1];
    const args = m[2].split(',').map((s) => s.trim());
    if (fn === 'digitalWrite' && args.length >= 2) {
      const pin = normalizePin(args[0], constants);
      if (pin) {
        steps.push({
          kind: 'digitalWrite',
          pin,
          value: evalValue(args[1], constants),
        });
      }
    } else if (fn === 'analogWrite' && args.length >= 2) {
      const pin = normalizePin(args[0], constants);
      if (pin) {
        const duty = Math.max(0, Math.min(255, evalValue(args[1], constants)));
        steps.push({
          kind: 'analogWrite',
          pin,
          value: (duty / 255) * 5,
        });
      }
    } else if (fn === 'delay' && args.length >= 1) {
      const ms = Math.max(20, Math.min(10000, evalValue(args[0], constants)));
      steps.push({
        kind: 'delay',
        durationMs: ms,
      });
    }
  }

  return { constants, pinModes, steps, conditionalCopy, analogThreshold };
}

export function evaluateArduino(
  code: string,
  timeSec: number,
  inputVoltages: Record<string, number>,
): ArduinoRuntimeState {
  const parsed = parseArduinoSketch(code);
  const pinVoltages: Record<string, number> = {
    IOREF: 5,
    '5V': 5,
    '3V3': 3.3,
    VIN: 9,
    GND: 0,
    GND2: 0,
  };

  // Run conditional digitalRead copy if present
  if (parsed.conditionalCopy) {
    const { inputPin, outputPin, invert } = parsed.conditionalCopy;
    const vIn = inputVoltages[inputPin] ?? 0;
    const isHigh = vIn >= 2.5;
    pinVoltages[outputPin] = (invert ? !isHigh : isHigh) ? 5 : 0;
    return {
      pinVoltages,
      pinModes: parsed.pinModes,
      led13: (pinVoltages['D13'] ?? 0) >= 2.5,
      serial: [],
    };
  }

  // Run analogRead threshold if present
  if (parsed.analogThreshold) {
    const { analogPin, outputPin, threshold, greaterThan } = parsed.analogThreshold;
    const vIn = inputVoltages[analogPin] ?? 0;
    const adc = Math.round((Math.max(0, Math.min(5, vIn)) / 5) * 1023);
    const active = greaterThan ? adc > threshold : adc < threshold;
    pinVoltages[outputPin] = active ? 5 : 0;
    return {
      pinVoltages,
      pinModes: parsed.pinModes,
      led13: (pinVoltages['D13'] ?? 0) >= 2.5,
      serial: [`${analogPin}=${adc}`],
    };
  }

  // Otherwise run sequential loop timeline
  const totalMs = parsed.steps.reduce((acc, s) => acc + (s.kind === 'delay' ? s.durationMs ?? 0 : 0), 0);
  if (totalMs > 0) {
    const targetMs = (timeSec * 1000) % totalMs;
    let cursor = 0;
    for (const step of parsed.steps) {
      if (step.kind === 'delay') {
        cursor += step.durationMs ?? 0;
        if (cursor > targetMs) break;
      } else if (step.pin !== undefined && step.value !== undefined) {
        pinVoltages[step.pin] = step.value;
      }
    }
  } else {
    for (const step of parsed.steps) {
      if (step.pin !== undefined && step.value !== undefined) {
        pinVoltages[step.pin] = step.value;
      }
    }
  }

  return {
    pinVoltages,
    pinModes: parsed.pinModes,
    led13: (pinVoltages['D13'] ?? 0) >= 2.5,
    serial: [],
  };
}
