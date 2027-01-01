# CircuitCraft

CircuitCraft is an open-source, locally runnable, electronics-only circuit simulator with real-time DC/digital simulation and Arduino support. It runs entirely in the browser with no backend required, supports direct local file-system Open/Save, and works offline or live on GitHub Pages.

**Live Demo:** [https://bittupandey051-bit.github.io/circuitcraft/](https://bittupandey051-bit.github.io/circuitcraft/)

![CircuitCraft Screenshot](./docs/screenshot.png)

## Features

- **Minimalist Light Interface & Collapsible Panels**: Crisp `#FFFFFF` canvas with subtle dot grid, `#F8FAFC` surfaces, hairline borders (`#E2E8F0`), muted teal primary (`#0F766E`), and warm amber accent (`#D97706`). Both the **left component palette** and **right Circuit Assistant** collapse cleanly for maximum canvas width at 100% zoom.
- **2.5D Original-Hardware SVG Library (50+ Components across 9 Categories)**:
  - **Power Sources**: 9V Battery (PP3), 1.5V AA Cell, 2x AA (3V) & 4x AA (6V) Packs, CR2032 Coin Cell (3V), Bench DC Supply, Power Rail Terminal (`+5V` / `+3.3V` / `GND`)
  - **Passive**: Resistor (dynamic accurate color bands), 10kΩ Potentiometer, Trimpot, Ceramic Cap (`100nF`), Electrolytic Cap, Inductor
  - **Diodes & LEDs**: Red/Green/Blue/Yellow/White LEDs (glossy lens + light bloom), RGB LED (4-pin CC/CA), 1N4007 Diode, 5.1V Zener, 7-Segment Display
  - **Switches & Controls**: 4-pin Tactile Pushbutton, 3-pin SPDT Slide Switch, 4-ch & 8-ch DIP Switches, 5V SPDT Relay
  - **MCUs & ICs**: **Arduino Uno R3** (full 27-pin standard pinout: `D0–D13`, `A0–A5`, `IOREF`, `RST`, `3.3V`, `5V`, `GND`, `GND`, `VIN` with SMD details & live LEDs), Arduino Nano, NE555, L293D, 74HC595, Logic Gates (`7408`, `7432`, `7404`, `7400`, `7486`), LM741 Op-Amp
  - **Transistors**: NPN (`2N2222`), PNP (`2N3906`), N-Channel MOSFET (`IRF540N`)
  - **Sensors**: LDR Photoresistor, **HC-SR04** Ultrasonic (woven metallic mesh), **Flame / Fire Sensor**, **Smoke / Gas Sensor (MQ-2)**, **Temperature Sensor (LM35/TMP36)**, PIR Motion, Soil Moisture, IR Receiver, Flex Sensor
  - **Outputs & Actuators**: Piezo Buzzer (optional Web Audio tone), DC Motor (live RPM spin), SG90 Micro Servo (`0°–180°`), 16×2 LCD Display, WS2812B NeoPixel Strip
  - **Prototyping & Tools**: Half-size (400-pt) & Full-size (830-pt) Breadboards, Digital Multimeter (`V`/`mA`/`Ω`), Oscilloscope (live waveform)
- **Smart Auto-Arrange & Orthogonal Wire Routing**:
  - Click **`Auto-Arrange`** to center the Arduino board, space sensors/power/outputs cleanly with zero label overlap, and route all wires with **90° Manhattan A\* obstacle avoidance** and **parallel lane separation**.
  - **Auto Signal Color Coding**: Red (`5V`/`VCC`/`3.3V`/`VIN`), Dark Slate (`GND`), Amber (`A0–A5`/`AO`/`VOUT`), Blue (`D0–D13`/`DO`/`SIG`/`TRIG`/`ECHO`).
  - **White Crossing Halo & Hover Net Highlighting**: Hover over any wire or pin to highlight the entire connected electrical net and dim unrelated wires.
  - **Manual Waypoint Routing**: Click empty canvas while drawing a wire to place grid-snapped 90° waypoints (`Esc` or right-click cancels).
  - **Real Fit-to-View**: Bottom-right zoom button computes the exact bounding box of all components + wires and centers them neatly inside the viewport.
- **Interactive Environment-Control Sliders (Live Simulation)**:
  - During simulation, clicking **Flame Sensor**, **MQ-2 Gas Sensor**, or **Temperature Sensor** opens a minimalist white popover card right above the component to adjust Flame (`0–100%`), Gas/Smoke (`0–1200 PPM` with translucent smoke puffs), or Temperature (`0°C–120°C`) — updating `AO`/`DO`/`VOUT` pins instantaneously.
  - Switches and pushbuttons toggle live during simulation, while structural edits (move/add/delete/wire) stay safely locked with a clear amber **reason toast**.
- **Real-Time Nodal / DC / Digital Simulation & Arduino Runner**:
  - Modified Nodal Analysis (MNA) linear solver, Union-Find node merging (wires, closed switches, pressed buttons, breadboard strips), transient RC/RL companion models, iterative diode/LED/transistor conduction with overcurrent warnings.
  - Labeled **`</> Code`** button in the top bar opens the Arduino/C++ editor directly (supports `pinMode`, `digitalWrite`, `digitalRead`, `analogRead`, `analogWrite`, `tone`, `noTone`, `delay`, `A0–A5` constants, variable-based `analogRead`, and multiple simultaneous outputs like LED + Buzzer).
- **Direct Local File System & Optional Gemini AI Assistant**:
  - Native **`Open`** and **`Save`** (`Ctrl+S`) for `.circuitcraft.json` files directly on disk via File System Access API, plus `JSON`/`SVG` export and full Undo/Redo (`Ctrl+Z`/`Ctrl+Y`).
  - Collapsible right **Circuit Assistant** with live **Screen Capture API (`getDisplayMedia`)** + canvas snapshots, built-in offline **Local Mode**, and optional **BYOK Gemini API key** (`gemini-3.5-flash-lite`, masked input, saved strictly in your browser's `localStorage` — never committed or shared).

## Getting Started

### Local Desktop App (Windows)
Double-click `launch-app.bat` (or the Desktop shortcut `CircuitCraft App.lnk`) to launch CircuitCraft in a standalone frameless app window with offline support and local file saving.

### Run From Source
```bash
npm install
npm run dev
```

### Build & Typecheck
```bash
npm run typecheck
npm run build
```

## License

MIT License — see [LICENSE](./LICENSE).
