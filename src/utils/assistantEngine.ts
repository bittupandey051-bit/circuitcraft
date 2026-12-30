import { CircuitComponent, SimulationSnapshot, Wire } from '../types/circuit';

export interface AssistantReply {
  content: string;
  codeBlock?: {
    language: 'cpp' | 'txt';
    title: string;
    code: string;
  };
}

function findConnectedArduinoPin(
  components: CircuitComponent[],
  wires: Wire[],
  targetId: string,
): string | null {
  const uno = components.find((c) => c.type === 'arduino_uno');
  if (!uno) return null;

  // Direct BFS across wires and passive 2-pin parts (resistors, switches, buttons)
  const visited = new Set<string>();
  const queue: string[] = [targetId];
  visited.add(targetId);

  while (queue.length > 0) {
    const curId = queue.shift()!;
    for (const w of wires) {
      const other =
        w.from.componentId === curId
          ? w.to
          : w.to.componentId === curId
            ? w.from
            : null;
      if (!other) continue;
      if (other.componentId === uno.id && (other.pinId.startsWith('D') || other.pinId.startsWith('A'))) {
        return other.pinId;
      }
      const nextComp = components.find((c) => c.id === other.componentId);
      if (
        nextComp &&
        !visited.has(nextComp.id) &&
        (nextComp.type === 'resistor' || nextComp.type === 'switch_slide' || nextComp.type === 'push_button')
      ) {
        visited.add(nextComp.id);
        queue.push(nextComp.id);
      }
    }
  }
  return null;
}

function pinToNumber(pinId: string): string {
  return pinId.startsWith('D') ? pinId.slice(1) : pinId;
}

export function generateLocalAssistantReply(
  prompt: string,
  components: CircuitComponent[],
  wires: Wire[],
  snapshot: SimulationSnapshot,
  hasSnapshot: boolean,
): AssistantReply {
  const p = prompt.toLowerCase();
  const leds = components.filter((c) => c.type.startsWith('led_'));
  const buttons = components.filter((c) => c.type === 'push_button' || c.type === 'switch_slide');
  const motors = components.filter((c) => c.type === 'dc_motor');
  const buzzers = components.filter((c) => c.type === 'buzzer');
  const ldrs = components.filter((c) => c.type === 'sensor_ldr');
  const uno = components.find((c) => c.type === 'arduino_uno');
  const resistors = components.filter((c) => c.type === 'resistor');

  const ledPin = leds.length > 0 ? findConnectedArduinoPin(components, wires, leds[0].id) ?? 'D13' : 'D13';
  const btnPin = buttons.length > 0 ? findConnectedArduinoPin(components, wires, buttons[0].id) ?? 'D2' : 'D2';
  const ldrPin = ldrs.length > 0 ? findConnectedArduinoPin(components, wires, ldrs[0].id) ?? 'A0' : 'A0';
  const motorPin = motors.length > 0 ? findConnectedArduinoPin(components, wires, motors[0].id) ?? 'D9' : 'D9';
  const buzzerPin = buzzers.length > 0 ? findConnectedArduinoPin(components, wires, buzzers[0].id) ?? 'D8' : 'D8';

  const snapNote = hasSnapshot
    ? 'I analyzed your attached circuit snapshot alongside the live netlist. '
    : 'I analyzed your live circuit schematic and netlist. ';

  // Check for real issues / diagnostics first
  if (p.includes('debug') || p.includes('check') || p.includes('issue') || p.includes('problem') || p.includes('fix')) {
    const notes: string[] = [];
    if (snapshot.diagnostics.length > 0) {
      for (const d of snapshot.diagnostics) {
        notes.push(`• [${d.level.toUpperCase()}] ${d.message}`);
      }
    }
    if (leds.length > 0 && resistors.length === 0) {
      notes.push('• [WARNING] LED detected without a current-limiting resistor. Add a 220Ω–330Ω resistor in series.');
    }
    if (wires.length === 0) {
      notes.push('• [INFO] No wires are placed yet. Click any component pin, then click another pin to connect them.');
    }
    if (notes.length === 0) {
      notes.push('• No electrical faults detected. All active nodes look healthy.');
      notes.push(`• Components: ${components.length} | Wires: ${wires.length} | Active sim time: ${snapshot.time.toFixed(1)}s.`);
    }
    return {
      content: `${snapNote}Here is the diagnostic summary:\n\n${notes.join('\n')}`,
    };
  }

  // Button-controlled LED
  if (p.includes('button') || p.includes('switch')) {
    return {
      content: `${snapNote}Here is ready-to-use Arduino code to control ${leds[0]?.label ?? 'an LED'} (${ledPin}) using ${buttons[0]?.label ?? 'a button'} (${btnPin}). Click Insert to load it directly into your Arduino Uno.`,
      codeBlock: {
        language: 'cpp',
        title: `Button LED (${btnPin} → ${ledPin})`,
        code: `const int buttonPin = ${pinToNumber(btnPin)};
const int ledPin = ${pinToNumber(ledPin)};

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  if (digitalRead(buttonPin) == LOW) {
    digitalWrite(ledPin, HIGH);
  } else {
    digitalWrite(ledPin, LOW);
  }
}`,
      },
    };
  }

  // LDR / light sensor
  if (p.includes('ldr') || p.includes('light') || p.includes('night') || p.includes('sensor')) {
    return {
      content: `${snapNote}This sketch reads the analog light level on ${ldrPin} and switches ${ledPin} on when ambient light falls below the threshold.`,
      codeBlock: {
        language: 'cpp',
        title: `LDR Night Light (${ldrPin} → ${ledPin})`,
        code: `const int ldrPin = ${ldrPin};
const int ledPin = ${pinToNumber(ledPin)};

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  if (analogRead(ldrPin) < 512) {
    digitalWrite(ledPin, HIGH);
  } else {
    digitalWrite(ledPin, LOW);
  }
  delay(100);
}`,
      },
    };
  }

  // Buzzer / alarm
  if (p.includes('buzzer') || p.includes('alarm') || p.includes('beep') || p.includes('sound')) {
    return {
      content: `${snapNote}Here is a pulsing buzzer pattern for ${buzzerPin}. Connect the buzzer's + pin to ${buzzerPin} and - to GND.`,
      codeBlock: {
        language: 'cpp',
        title: `Buzzer Pulse (${buzzerPin})`,
        code: `const int buzzerPin = ${pinToNumber(buzzerPin)};

void setup() {
  pinMode(buzzerPin, OUTPUT);
}

void loop() {
  digitalWrite(buzzerPin, HIGH);
  delay(250);
  digitalWrite(buzzerPin, LOW);
  delay(750);
}`,
      },
    };
  }

  // Motor / PWM speed
  if (p.includes('motor') || p.includes('pwm') || p.includes('fade') || p.includes('speed')) {
    return {
      content: `${snapNote}This sketch steps PWM output on ${motorPin} to ramp ${motors.length > 0 ? 'the DC motor speed' : 'output brightness'} cleanly.`,
      codeBlock: {
        language: 'cpp',
        title: `PWM Ramp (${motorPin})`,
        code: `const int outPin = ${pinToNumber(motorPin)};

void setup() {
  pinMode(outPin, OUTPUT);
}

void loop() {
  analogWrite(outPin, 80);
  delay(800);
  analogWrite(outPin, 180);
  delay(800);
  analogWrite(outPin, 255);
  delay(800);
  analogWrite(outPin, 0);
  delay(600);
}`,
      },
    };
  }

  // Default: tailored blink sketch based on current circuit
  if (uno || p.includes('blink') || p.includes('code') || p.includes('arduino') || p.includes('led')) {
    const fast = p.includes('fast');
    const slow = p.includes('slow');
    const onMs = fast ? 180 : slow ? 1200 : 500;
    const offMs = fast ? 180 : slow ? 1200 : 500;
    return {
      content: `${snapNote}I detected ${components.length} component${components.length === 1 ? '' : 's'} and ${wires.length} wire${wires.length === 1 ? '' : 's'}. Here is an Arduino/C++ sketch targeting ${ledPin} (${leds[0]?.label ?? 'LED_BUILTIN'}). Use **Insert** to apply it straight to your Arduino Uno.`,
      codeBlock: {
        language: 'cpp',
        title: `Arduino Blink (${ledPin})`,
        code: `const int ledPin = ${pinToNumber(ledPin)};

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, HIGH);
  delay(${onMs});
  digitalWrite(ledPin, LOW);
  delay(${offMs});
}`,
      },
    };
  }

  return {
    content: `${snapNote}Your canvas currently has ${components.length} components and ${wires.length} wires.\n\nTry asking me to:\n• "Generate blink code for my LED"\n• "Write button-controlled LED code"\n• "Write LDR night-light code"\n• "Pulse the buzzer alarm"\n• "Check my circuit for issues"`,
  };
}
