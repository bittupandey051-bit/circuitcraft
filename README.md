# CircuitCraft

CircuitCraft is an open-source, locally runnable, electronics-only circuit simulator with real-time DC/digital simulation and Arduino support. It runs entirely in the browser with no backend required, supports direct local file-system Open/Save, and works offline or live on GitHub Pages.

**Live Demo:** [https://bittupandey051-bit.github.io/circuitcraft/](https://bittupandey051-bit.github.io/circuitcraft/)

![CircuitCraft Screenshot](./docs/screenshot.png)

## Features

- **Crisp Light Engineering UI**: White canvas (`#FFFFFF`), subtle slate surfaces (`#F8FAFC` / `#F3F4F6`), thin borders (`#E2E8F0`), muted teal primary (`#0F766E`), and warm amber accent (`#D97706`).
- **Electronics Component Library**:
  - **Power Sources**: 9V Battery, 3V AA Pack, adjustable DC Power Supply
  - **Passive**: Resistor, Capacitor, Inductor
  - **Diodes & LEDs**: Red/Green/Amber LEDs, Diode (1N4148), Zener Diode
  - **Controls**: Slide Switch (SPST), Push Button, Potentiometer (10kΩ)
  - **Transistors & MCUs**: NPN Transistor (2N2222), PNP Transistor (2N3906), Arduino Uno R3
  - **Sensors**: Photoresistor (LDR), Temperature Sensor (TMP36), Ultrasonic Sensor (HC-SR04)
  - **Outputs**: DC Motor, Piezo Buzzer (optional Web Audio tone)
  - **Prototyping**: Half-size Breadboard with connected power rails & terminal strips, color-coded orthogonal wiring
- **Real-Time Nodal / DC / Digital Simulation**:
  - Modified Nodal Analysis (MNA) linear solver using Gaussian elimination with partial pivoting
  - Disjoint-set (`UnionFind`) node merging for wires, closed switches, pressed buttons, and breadboard strips
  - Transient companion models for capacitors (RC charging/discharging) and inductors (RL response)
  - Iterative piecewise-linear diode/LED conduction model with overcurrent warnings
  - Built-in Arduino sketch runner (`pinMode`, `digitalWrite`, `analogWrite`, `digitalRead`, `analogRead`, `delay`)
- **Live Screen Share & Circuit Assistant**:
  - Collapsible right-side chatbot using browser Screen Capture API (`navigator.mediaDevices.getDisplayMedia`) and direct canvas SVG snapshots
  - Generates ready-to-use Arduino/C++ code tailored to your wired pins with **Copy** and **Insert** buttons
- **History & Export**:
  - Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), Rotate (`R`), Wire mode (`W`), Delete (`Del`)
  - Export project as `.json` or schematic as `.svg`
  - Built-in starter examples (Arduino Blink + Motor, 9V Battery + LED, RC Charging Circuit)

## Project Structure

```text
circuitcraft/
├── LICENSE
├── README.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── types/
    │   └── circuit.ts
    ├── data/
    │   ├── components.ts
    │   └── presets.ts
    ├── simulation/
    │   ├── unionFind.ts
    │   ├── arduinoRuntime.ts
    │   └── solver.ts
    ├── store/
    │   └── useCircuitStore.ts
    ├── utils/
    │   ├── geometry.ts
    │   ├── export.ts
    │   ├── sound.ts
    │   └── assistantEngine.ts
    └── components/
        ├── TopBar.tsx
        ├── ComponentPalette.tsx
        ├── CircuitCanvas.tsx
        ├── ComponentSvg.tsx
        ├── PropertiesBar.tsx
        └── AssistantPanel.tsx
```

## Getting Started

Make sure you have [Node.js](https://nodejs.org/) (v18 or later) installed.

```bash
cd circuitcraft
npm install
npm run dev
```

Open the local URL shown in your terminal (typically `http://localhost:5173`).

### Build for Production

```bash
npm run typecheck
npm run build
npm run preview
```

## License

MIT License — see [LICENSE](./LICENSE).
