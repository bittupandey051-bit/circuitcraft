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

interface ConditionalRule {
  kind: 'digital' | 'analog';
  inputPin: string;
  outputPins: string[];
  invert: boolean;
  threshold?: number;
  greaterThan?: boolean;
}

interface ParsedSketch {
  constants: Record<string, string | number>;
  pinModes: Record<string, 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP'>;
  steps: ParsedStep[];
  conditionalRule?: ConditionalRule;
}

function normalizePin(raw: string, constants: Record<string, string | number>): string | null {
  const cleaned = raw.trim();
  if (/^A[0-5]$/i.test(cleaned)) return cleaned.toUpperCase();
  if (/^D\d+$/i.test(cleaned)) return cleaned.toUpperCase();
  if (cleaned === 'LED_BUILTIN') return 'D13';
  if (/^\d+$/.test(cleaned)) return `D${cleaned}`;
  if (constants[cleaned] !== undefined) {
    const val = String(constants[cleaned]).trim();
    if (/^A[0-5]$/i.test(val)) return val.toUpperCase();
    if (/^D\d+$/i.test(val)) return val.toUpperCase();
    if (/^\d+$/.test(val)) return `D${val}`;
  }
  return null;
}

function evalValue(raw: string, constants: Record<string, string | number>): number {
  const v = raw.trim().toUpperCase();
  if (v === 'HIGH' || v === 'TRUE') return 5;
  if (v === 'LOW' || v === 'FALSE') return 0;
  if (constants[raw.trim()] !== undefined) {
    const num = Number(constants[raw.trim()]);
    return Number.isFinite(num) ? num : 0;
  }
  const num = Number(raw.trim());
  return Number.isFinite(num) ? num : 0;
}

function collectOutputPins(block: string, constants: Record<string, string | number>): string[] {
  const found = new Set<string>();
  for (const m of block.matchAll(/(?:digitalWrite|analogWrite|tone|noTone)\s*\(\s*([^,)]+)/g)) {
    const pin = normalizePin(m[1], constants);
    if (pin) found.add(pin);
  }
  return Array.from(found);
}

export function parseArduinoSketch(code: string): ParsedSketch {
  const constants: Record<string, string | number> = {
    LED_BUILTIN: 13,
  };
  const pinModes: Record<string, 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP'> = {};
  const steps: ParsedStep[] = [];

  // Strip block and single-line comments
  const cleanCode = code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  // Extract #define NAME value (supports digits AND A0-A5)
  for (const m of cleanCode.matchAll(/#define\s+(\w+)\s+(A[0-5]|\d+)/gi)) {
    const v = m[2];
    constants[m[1]] = /^\d+$/.test(v) ? Number(v) : v.toUpperCase();
  }
  // Extract const int name = value; (supports digits AND A0-A5)
  for (const m of cleanCode.matchAll(/(?:const\s+)?(?:int|byte)\s+(\w+)\s*=\s*(A[0-5]|\d+)\s*;/gi)) {
    const v = m[2];
    constants[m[1]] = /^\d+$/.test(v) ? Number(v) : v.toUpperCase();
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

  // Map variables assigned from analogRead/digitalRead: e.g. int val = analogRead(A0);
  const analogVars: Record<string, string> = {};
  const digitalVars: Record<string, string> = {};
  for (const m of loopBody.matchAll(/(?:int|bool|float|long)?\s*(\w+)\s*=\s*analogRead\s*\(\s*([^)]+)\s*\)/g)) {
    const pin = normalizePin(m[2], constants);
    if (pin) analogVars[m[1]] = pin;
  }
  for (const m of loopBody.matchAll(/(?:int|bool)?\s*(\w+)\s*=\s*digitalRead\s*\(\s*([^)]+)\s*\)/g)) {
    const pin = normalizePin(m[2], constants);
    if (pin) digitalVars[m[1]] = pin;
  }

  let conditionalRule: ConditionalRule | undefined;

  // Collect ALL output pins used inside loop() (handles LED + Buzzer together!)
  const allLoopOutputs = collectOutputPins(loopBody, constants);

  // 1) Check inline analogRead(pin) > / < threshold
  const inlineAr = loopBody.match(/analogRead\s*\(\s*([^)]+)\s*\)\s*([<>]=?)\s*(\d+)/);
  if (inlineAr) {
    const aPin = normalizePin(inlineAr[1], constants);
    if (aPin && allLoopOutputs.length > 0) {
      conditionalRule = {
        kind: 'analog',
        inputPin: aPin,
        outputPins: allLoopOutputs,
        invert: false,
        threshold: Number(inlineAr[3]),
        greaterThan: inlineAr[2].startsWith('>'),
      };
    }
  }

  // 2) Check variable-based analogRead: if (val > 500)
  if (!conditionalRule) {
    for (const [varName, aPin] of Object.entries(analogVars)) {
      const cmp = loopBody.match(new RegExp(`if\\s*\\([^)]*\\b${varName}\\b\\s*([<>]=?)\\s*(\\d+)`));
      if (cmp && allLoopOutputs.length > 0) {
        conditionalRule = {
          kind: 'analog',
          inputPin: aPin,
          outputPins: allLoopOutputs,
          invert: false,
          threshold: Number(cmp[2]),
          greaterThan: cmp[1].startsWith('>'),
        };
        break;
      }
    }
  }

  // 3) Check digitalRead(pin) (inline OR via variable)
  if (!conditionalRule) {
    const drMatch = loopBody.match(/digitalRead\s*\(\s*([^)]+)\s*\)/);
    let inPin = drMatch ? normalizePin(drMatch[1], constants) : null;
    if (!inPin) {
      const firstVar = Object.values(digitalVars)[0];
      if (firstVar) inPin = firstVar;
    }
    if (inPin && allLoopOutputs.length > 0) {
      // Only check the FIRST if(...) condition to avoid false-positive inversion from else-if branches
      const firstIf = loopBody.match(/if\s*\(([^)]*)\)/);
      const condText = firstIf ? firstIf[1] : loopBody;
      const invert = /==\s*LOW|!\s*digitalRead|!\s*\w+\b|==\s*0\b/.test(condText);
      conditionalRule = {
        kind: 'digital',
        inputPin: inPin,
        outputPins: allLoopOutputs,
        invert,
      };
    }
  }

  // Sequential step extraction for blink / tone / PWM demos
  const statementRegex = /(digitalWrite|analogWrite|tone|noTone|delay)\s*\(([^)]*)\)/g;
  for (const m of loopBody.matchAll(statementRegex)) {
    const fn = m[1];
    const args = m[2].split(',').map((s) => s.trim());
    if (fn === 'digitalWrite' && args.length >= 2) {
      const pin = normalizePin(args[0], constants);
      if (pin) {
        steps.push({ kind: 'digitalWrite', pin, value: evalValue(args[1], constants) });
      }
    } else if (fn === 'analogWrite' && args.length >= 2) {
      const pin = normalizePin(args[0], constants);
      if (pin) {
        const duty = Math.max(0, Math.min(255, evalValue(args[1], constants)));
        steps.push({ kind: 'analogWrite', pin, value: (duty / 255) * 5 });
      }
    } else if (fn === 'tone' && args.length >= 1) {
      const pin = normalizePin(args[0], constants);
      if (pin) steps.push({ kind: 'digitalWrite', pin, value: 5 });
    } else if (fn === 'noTone' && args.length >= 1) {
      const pin = normalizePin(args[0], constants);
      if (pin) steps.push({ kind: 'digitalWrite', pin, value: 0 });
    } else if (fn === 'delay' && args.length >= 1) {
      const ms = Math.max(20, Math.min(10000, evalValue(args[0], constants)));
      steps.push({ kind: 'delay', durationMs: ms });
    }
  }

  return { constants, pinModes, steps, conditionalRule };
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

  if (parsed.conditionalRule) {
    const rule = parsed.conditionalRule;
    const vIn = inputVoltages[rule.inputPin] ?? 0;
    let active = false;
    let serial: string[] = [];

    if (rule.kind === 'digital') {
      const isHigh = vIn >= 2.5;
      active = rule.invert ? !isHigh : isHigh;
    } else {
      const adc = Math.round((Math.max(0, Math.min(5, vIn)) / 5) * 1023);
      active = rule.greaterThan ? adc > (rule.threshold ?? 512) : adc < (rule.threshold ?? 512);
      serial = [`${rule.inputPin}=${adc}`];
    }

    for (const outPin of rule.outputPins) {
      pinVoltages[outPin] = active ? 5 : 0;
    }

    return {
      pinVoltages,
      pinModes: parsed.pinModes,
      led13: (pinVoltages['D13'] ?? 0) >= 2.5,
      serial,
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
