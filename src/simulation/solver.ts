import { BREADBOARD_COLS, BREADBOARD_FULL_COLS } from '../data/components';
import {
  CircuitComponent,
  ComponentSimulationState,
  PinSimulationState,
  SimulationDiagnostic,
  SimulationSnapshot,
  Wire,
} from '../types/circuit';
import { evaluateArduino } from './arduinoRuntime';
import { UnionFind } from './unionFind';

export interface TransientMemory {
  capacitorVoltages: Record<string, number>;
  inductorCurrents: Record<string, number>;
  lastInputVoltages: Record<string, Record<string, number>>; // componentId -> pinId -> V
  scopeBuffers: Record<string, number[]>; // oscilloscope waveform history
}

export function createTransientMemory(): TransientMemory {
  return {
    capacitorVoltages: {},
    inductorCurrents: {},
    lastInputVoltages: {},
    scopeBuffers: {},
  };
}

interface VoltageSource {
  id: string;
  posNode: number;
  negNode: number;
  voltage: number;
}

interface ConductanceElement {
  n1: number;
  n2: number;
  g: number; // Siemens (1/Ohm)
  ieq?: number; // equivalent current source flowing from n2 to n1
}

function pinKey(componentId: string, pinId: string): string {
  return `${componentId}:${pinId}`;
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-12) {
      // Nearly singular row; stabilize slightly
      M[col][col] = 1e-9;
    } else if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  // Back substitution
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = Math.abs(M[r][r]) < 1e-12 ? 0 : sum / M[r][r];
  }
  return x;
}

export function simulateCircuit(
  components: CircuitComponent[],
  wires: Wire[],
  timeSec: number,
  dtSec: number,
  memory: TransientMemory,
  running: boolean,
): SimulationSnapshot {
  const dt = Math.max(0.005, Math.min(0.08, dtSec));
  const uf = new UnionFind();
  const diagnostics: SimulationDiagnostic[] = [];

  // Register every breadboard internal connection
  for (const comp of components) {
    if (comp.type === 'breadboard' || comp.type === 'breadboard_full') {
      const cols = comp.type === 'breadboard_full' ? BREADBOARD_FULL_COLS : BREADBOARD_COLS;
      for (let c = 1; c < cols; c++) {
        uf.union(pinKey(comp.id, `tp_0`), pinKey(comp.id, `tp_${c}`));
        uf.union(pinKey(comp.id, `tn_0`), pinKey(comp.id, `tn_${c}`));
        uf.union(pinKey(comp.id, `bp_0`), pinKey(comp.id, `bp_${c}`));
        uf.union(pinKey(comp.id, `bn_0`), pinKey(comp.id, `bn_${c}`));
      }
      for (let c = 0; c < cols; c++) {
        uf.union(pinKey(comp.id, `a_${c}`), pinKey(comp.id, `b_${c}`));
        uf.union(pinKey(comp.id, `a_${c}`), pinKey(comp.id, `c_${c}`));
        uf.union(pinKey(comp.id, `a_${c}`), pinKey(comp.id, `d_${c}`));
        uf.union(pinKey(comp.id, `a_${c}`), pinKey(comp.id, `e_${c}`));

        uf.union(pinKey(comp.id, `f_${c}`), pinKey(comp.id, `g_${c}`));
        uf.union(pinKey(comp.id, `f_${c}`), pinKey(comp.id, `h_${c}`));
        uf.union(pinKey(comp.id, `f_${c}`), pinKey(comp.id, `i_${c}`));
        uf.union(pinKey(comp.id, `f_${c}`), pinKey(comp.id, `j_${c}`));
      }
    } else if (comp.type === 'arduino_uno') {
      uf.union(pinKey(comp.id, 'GND'), pinKey(comp.id, 'GND2'));
    } else if (comp.type === 'switch_slide') {
      if (Boolean(comp.props.closed)) {
        uf.union(pinKey(comp.id, 'p1'), pinKey(comp.id, 'p2'));
        uf.union(pinKey(comp.id, 'com'), pinKey(comp.id, 'p2'));
      } else {
        uf.union(pinKey(comp.id, 'com'), pinKey(comp.id, 'p1'));
      }
    } else if (comp.type === 'push_button') {
      uf.union(pinKey(comp.id, 'p1'), pinKey(comp.id, 'p1b'));
      uf.union(pinKey(comp.id, 'p2'), pinKey(comp.id, 'p2b'));
      if (Boolean(comp.props.pressed)) {
        uf.union(pinKey(comp.id, 'p1'), pinKey(comp.id, 'p2'));
      }
    } else if (comp.type === 'dip_switch_4' || comp.type === 'dip_switch_8') {
      const count = comp.type === 'dip_switch_4' ? 4 : 8;
      const bits = String(comp.props.bits ?? '');
      for (let i = 0; i < count; i++) {
        if (bits[i] === '1') {
          uf.union(pinKey(comp.id, `t${i + 1}`), pinKey(comp.id, `b${i + 1}`));
        }
      }
    }
  }

  // Merge wire endpoints
  for (const wire of wires) {
    uf.union(
      pinKey(wire.from.componentId, wire.from.pinId),
      pinKey(wire.to.componentId, wire.to.pinId),
    );
  }

  // Assign numeric node IDs (0 reserved for reference ground)
  const rootToNode = new Map<string, number>();
  let groundRoot: string | null = null;

  for (const comp of components) {
    if (comp.type === 'arduino_uno' || comp.type === 'arduino_nano') {
      groundRoot = uf.find(pinKey(comp.id, 'GND'));
      break;
    }
  }
  if (!groundRoot) {
    for (const comp of components) {
      if (
        comp.type === 'battery_9v' ||
        comp.type === 'battery_aa_single' ||
        comp.type === 'battery_aa' ||
        comp.type === 'battery_aa_4x' ||
        comp.type === 'battery_coin' ||
        comp.type === 'dc_supply'
      ) {
        groundRoot = uf.find(pinKey(comp.id, 'neg'));
        break;
      } else if (comp.type === 'power_rail' && comp.props.railMode === 'GND') {
        groundRoot = uf.find(pinKey(comp.id, 'out'));
        break;
      }
    }
  }

  let nextNodeId = 1;
  const getNode = (componentId: string, pinId: string): number => {
    const root = uf.find(pinKey(componentId, pinId));
    if (groundRoot && root === groundRoot) return 0;
    if (!rootToNode.has(root)) {
      rootToNode.set(root, nextNodeId++);
    }
    return rootToNode.get(root)!;
  };

  // Pre-evaluate Arduino sketches using previous tick's input voltages
  const arduinoStates: Record<string, ReturnType<typeof evaluateArduino>> = {};
  for (const comp of components) {
    if (comp.type === 'arduino_uno' || comp.type === 'arduino_nano') {
      const code = String(comp.props.code ?? '');
      const prevInputs = memory.lastInputVoltages[comp.id] ?? {};
      arduinoStates[comp.id] = evaluateArduino(code, timeSec, prevInputs);
    }
  }

  // Nonlinear diode/LED/transistor conduction states for piecewise-linear iteration
  const diodeOn: Record<string, boolean> = {};
  const transistorOn: Record<string, boolean> = {};

  for (const comp of components) {
    if (
      comp.type === 'led_red' ||
      comp.type === 'led_green' ||
      comp.type === 'led_blue' ||
      comp.type === 'led_yellow' ||
      comp.type === 'led_white' ||
      comp.type === 'diode' ||
      comp.type === 'zener_diode'
    ) {
      diodeOn[comp.id] = false;
    } else if (comp.type === 'transistor_npn' || comp.type === 'transistor_pnp' || comp.type === 'mosfet_n') {
      transistorOn[comp.id] = false;
    }
  }

  const buildAndSolve = (): { nodeV: number[]; vsCurrents: Record<string, number>; vsList: VoltageSource[] } => {
    const conductances: ConductanceElement[] = [];
    const vsList: VoltageSource[] = [];
    const G_MIN = 1e-8;

    const addResistor = (n1: number, n2: number, ohms: number) => {
      const r = Math.max(0.05, ohms);
      conductances.push({ n1, n2, g: 1 / r });
    };

    for (const comp of components) {
      switch (comp.type) {
        case 'battery_9v':
        case 'battery_aa_single':
        case 'battery_aa':
        case 'battery_aa_4x':
        case 'battery_coin':
        case 'dc_supply': {
          const pos = getNode(comp.id, 'pos');
          const neg = getNode(comp.id, 'neg');
          const v = Number(comp.props.voltage ?? 5);
          if (pos === neg) {
            diagnostics.push({
              level: 'error',
              message: `${comp.label} is short-circuited!`,
              componentId: comp.id,
            });
          } else {
            vsList.push({ id: comp.id, posNode: pos, negNode: neg, voltage: v });
          }
          break;
        }
        case 'power_rail': {
          const mode = String(comp.props.railMode ?? '5V');
          const pOut = getNode(comp.id, 'out');
          const v = mode === 'GND' ? 0 : mode === '3.3V' ? 3.3 : 5;
          if (pOut !== 0) {
            vsList.push({ id: comp.id, posNode: pOut, negNode: 0, voltage: v });
          }
          break;
        }
        case 'arduino_uno':
        case 'arduino_nano': {
          const st = arduinoStates[comp.id];
          const gndNode = getNode(comp.id, 'GND');
          const outputPins = [
            'IOREF', '5V', '3V3', 'VIN',
            'D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0',
          ];
          for (const pinId of outputPins) {
            const mode = st.pinModes[pinId];
            if (
              pinId === 'IOREF' ||
              pinId === '5V' ||
              pinId === '3V3' ||
              pinId === 'VIN' ||
              mode === 'OUTPUT' ||
              st.pinVoltages[pinId] !== undefined
            ) {
              const pNode = getNode(comp.id, pinId);
              if (pNode !== gndNode) {
                const vOut = st.pinVoltages[pinId] ?? 0;
                vsList.push({ id: `${comp.id}:${pinId}`, posNode: pNode, negNode: gndNode, voltage: vOut });
              }
            }
          }
          break;
        }
        case 'resistor': {
          addResistor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), Number(comp.props.resistance ?? 220));
          break;
        }
        case 'potentiometer':
        case 'trimpot': {
          const totalR = Math.max(100, Number(comp.props.resistance ?? 10000));
          const pos = Math.max(1, Math.min(99, Number(comp.props.position ?? 50))) / 100;
          const n1 = getNode(comp.id, 'p1');
          const nw = getNode(comp.id, 'wiper');
          const n2 = getNode(comp.id, 'p2');
          addResistor(n1, nw, totalR * pos);
          addResistor(nw, n2, totalR * (1 - pos));
          break;
        }
        case 'capacitor':
        case 'capacitor_ceramic': {
          const n1 = getNode(comp.id, 'p1');
          const n2 = getNode(comp.id, 'p2');
          const C = Math.max(1e-9, Number(comp.props.capacitance ?? 100) * 1e-6);
          const vPrev = memory.capacitorVoltages[comp.id] ?? 0;
          const g = running ? C / dt : 1e-9;
          conductances.push({ n1, n2, g, ieq: running ? g * vPrev : 0 });
          break;
        }
        case 'inductor': {
          const n1 = getNode(comp.id, 'p1');
          const n2 = getNode(comp.id, 'p2');
          const L = Math.max(1e-6, Number(comp.props.inductance ?? 100) * 1e-3);
          const iPrev = memory.inductorCurrents[comp.id] ?? 0;
          const g = running ? Math.min(10, dt / L) : 1 / 0.5;
          conductances.push({ n1, n2, g, ieq: running ? -iPrev : 0 });
          break;
        }
        case 'led_red':
        case 'led_green':
        case 'led_blue':
        case 'led_yellow':
        case 'led_white':
        case 'diode':
        case 'zener_diode': {
          const na = getNode(comp.id, 'anode');
          const nk = getNode(comp.id, 'cathode');
          if (diodeOn[comp.id]) {
            const vf = Number(comp.props.forwardVoltage ?? 2.0);
            const rOn = comp.type === 'diode' || comp.type === 'zener_diode' ? 5 : 18;
            const g = 1 / rOn;
            conductances.push({ n1: na, n2: nk, g, ieq: g * vf });
          } else {
            addResistor(na, nk, 1e7);
          }
          break;
        }
        case 'transistor_npn': {
          const nc = getNode(comp.id, 'collector');
          const nb = getNode(comp.id, 'base');
          const ne = getNode(comp.id, 'emitter');
          addResistor(nb, ne, 10000);
          addResistor(nc, ne, transistorOn[comp.id] ? 25 : 1e7);
          break;
        }
        case 'transistor_pnp': {
          const ne = getNode(comp.id, 'emitter');
          const nb = getNode(comp.id, 'base');
          const nc = getNode(comp.id, 'collector');
          addResistor(ne, nb, 10000);
          addResistor(ne, nc, transistorOn[comp.id] ? 25 : 1e7);
          break;
        }
        case 'mosfet_n': {
          const nd = getNode(comp.id, 'drain');
          const ng = getNode(comp.id, 'gate');
          const ns = getNode(comp.id, 'source');
          addResistor(ng, ns, 1e7);
          addResistor(nd, ns, transistorOn[comp.id] ? 0.5 : 1e7);
          break;
        }
        case 'sensor_ldr': {
          const light = Math.max(0, Math.min(100, Number(comp.props.lightLevel ?? 65)));
          const r = 100000 * Math.pow(1 - light / 105, 2) + 180;
          addResistor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), r);
          break;
        }
        case 'sensor_flex': {
          const bend = Math.max(0, Math.min(180, Number(comp.props.bend ?? 20)));
          const r = 10000 + (bend / 180) * 60000;
          addResistor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), r);
          break;
        }
        case 'sensor_pir': {
          const vOut = Boolean(comp.props.motion) ? 3.3 : 0;
          const nOut = getNode(comp.id, 'out');
          const nGnd = getNode(comp.id, 'gnd');
          if (nOut !== nGnd) {
            vsList.push({ id: `${comp.id}:out`, posNode: nOut, negNode: nGnd, voltage: vOut });
          }
          break;
        }
        case 'sensor_soil': {
          const moist = Math.max(0, Math.min(100, Number(comp.props.moisture ?? 55)));
          const vOut = (moist / 100) * 5;
          const nOut = getNode(comp.id, 'out');
          const nGnd = getNode(comp.id, 'gnd');
          if (nOut !== nGnd) {
            vsList.push({ id: `${comp.id}:out`, posNode: nOut, negNode: nGnd, voltage: vOut });
          }
          break;
        }
        case 'sensor_ir': {
          const vOut = Boolean(comp.props.signalActive) ? 0 : 5;
          const nOut = getNode(comp.id, 'out');
          const nGnd = getNode(comp.id, 'gnd');
          if (nOut !== nGnd) {
            vsList.push({ id: `${comp.id}:out`, posNode: nOut, negNode: nGnd, voltage: vOut });
          }
          break;
        }
        case 'sensor_tmp36': {
          const temp = Math.max(0, Math.min(120, Number(comp.props.temperature ?? 25)));
          const vOut = Math.max(0, Math.min(5.0, 0.5 + 0.01 * temp));
          const nOut = getNode(comp.id, 'out');
          const nGnd = getNode(comp.id, 'gnd');
          if (nOut !== nGnd) {
            vsList.push({ id: `${comp.id}:out`, posNode: nOut, negNode: nGnd, voltage: vOut });
          }
          break;
        }
        case 'sensor_flame': {
          const level = Math.max(0, Math.min(100, Number(comp.props.flameLevel ?? 0)));
          const thresh = Number(comp.props.threshold ?? 40);
          const vAo = (level / 100) * 5;
          const vDo = level >= thresh ? 5 : 0;
          const nAo = getNode(comp.id, 'ao');
          const nDo = getNode(comp.id, 'do');
          const nGnd = getNode(comp.id, 'gnd');
          if (nAo !== nGnd) vsList.push({ id: `${comp.id}:ao`, posNode: nAo, negNode: nGnd, voltage: vAo });
          if (nDo !== nGnd) vsList.push({ id: `${comp.id}:do`, posNode: nDo, negNode: nGnd, voltage: vDo });
          break;
        }
        case 'sensor_mq2': {
          const ppm = Math.max(0, Math.min(1200, Number(comp.props.gasPpm ?? 120)));
          const thresh = Number(comp.props.thresholdPpm ?? 400);
          const vAo = Math.min(5, (ppm / 1000) * 5);
          const vDo = ppm >= thresh ? 5 : 0;
          const nAo = getNode(comp.id, 'ao');
          const nDo = getNode(comp.id, 'do');
          const nGnd = getNode(comp.id, 'gnd');
          if (nAo !== nGnd) vsList.push({ id: `${comp.id}:ao`, posNode: nAo, negNode: nGnd, voltage: vAo });
          if (nDo !== nGnd) vsList.push({ id: `${comp.id}:do`, posNode: nDo, negNode: nGnd, voltage: vDo });
          break;
        }
        case 'sensor_ultrasonic': {
          const dist = Math.max(2, Math.min(400, Number(comp.props.distanceCm ?? 42)));
          const vEcho = Math.min(5, (dist / 400) * 5);
          const nEcho = getNode(comp.id, 'echo');
          const nGnd = getNode(comp.id, 'gnd');
          if (nEcho !== nGnd) {
            vsList.push({ id: `${comp.id}:echo`, posNode: nEcho, negNode: nGnd, voltage: vEcho });
          }
          break;
        }
        case 'dc_motor': {
          addResistor(getNode(comp.id, 'pos'), getNode(comp.id, 'neg'), Number(comp.props.resistance ?? 45));
          break;
        }
        case 'buzzer': {
          addResistor(getNode(comp.id, 'pos'), getNode(comp.id, 'neg'), 1000);
          break;
        }
        default:
          break;
      }
    }

    const numNodes = nextNodeId - 1;
    const numVS = vsList.length;
    const size = numNodes + numVS;

    const A = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    const b = new Array<number>(size).fill(0);

    // Small leakage to ground for numerical stability on floating nodes
    for (let i = 0; i < numNodes; i++) {
      A[i][i] += G_MIN;
    }

    for (const el of conductances) {
      const i1 = el.n1 - 1;
      const i2 = el.n2 - 1;
      if (i1 >= 0) A[i1][i1] += el.g;
      if (i2 >= 0) A[i2][i2] += el.g;
      if (i1 >= 0 && i2 >= 0) {
        A[i1][i2] -= el.g;
        A[i2][i1] -= el.g;
      }
      if (el.ieq) {
        if (i1 >= 0) b[i1] += el.ieq;
        if (i2 >= 0) b[i2] -= el.ieq;
      }
    }

    for (let k = 0; k < numVS; k++) {
      const vs = vsList[k];
      const row = numNodes + k;
      const ip = vs.posNode - 1;
      const inn = vs.negNode - 1;
      if (ip >= 0) {
        A[ip][row] += 1;
        A[row][ip] += 1;
      }
      if (inn >= 0) {
        A[inn][row] -= 1;
        A[row][inn] -= 1;
      }
      b[row] = vs.voltage;
    }

    const x = solveLinearSystem(A, b);
    const nodeV: number[] = [0];
    for (let i = 0; i < numNodes; i++) {
      nodeV.push(Number.isFinite(x[i]) ? x[i] : 0);
    }

    const vsCurrents: Record<string, number> = {};
    for (let k = 0; k < numVS; k++) {
      vsCurrents[vsList[k].id] = Number.isFinite(x[numNodes + k]) ? x[numNodes + k] : 0;
    }

    return { nodeV, vsCurrents, vsList };
  };

  // Iterate piecewise-linear devices up to 6 times
  let solution = buildAndSolve();
  for (let iter = 0; iter < 6; iter++) {
    let changed = false;
    for (const comp of components) {
      if (
        comp.type === 'led_red' ||
        comp.type === 'led_green' ||
        comp.type === 'led_blue' ||
        comp.type === 'led_yellow' ||
        comp.type === 'led_white' ||
        comp.type === 'diode' ||
        comp.type === 'zener_diode'
      ) {
        const va = solution.nodeV[getNode(comp.id, 'anode')] ?? 0;
        const vk = solution.nodeV[getNode(comp.id, 'cathode')] ?? 0;
        const vf = Number(comp.props.forwardVoltage ?? 2.0);
        const shouldBeOn = va - vk > vf * 0.92;
        if (shouldBeOn !== diodeOn[comp.id]) {
          diodeOn[comp.id] = shouldBeOn;
          changed = true;
        }
      } else if (comp.type === 'transistor_npn') {
        const vb = solution.nodeV[getNode(comp.id, 'base')] ?? 0;
        const ve = solution.nodeV[getNode(comp.id, 'emitter')] ?? 0;
        const shouldBeOn = vb - ve >= 0.65;
        if (shouldBeOn !== transistorOn[comp.id]) {
          transistorOn[comp.id] = shouldBeOn;
          changed = true;
        }
      } else if (comp.type === 'mosfet_n') {
        const vg = solution.nodeV[getNode(comp.id, 'gate')] ?? 0;
        const vs = solution.nodeV[getNode(comp.id, 'source')] ?? 0;
        const vth = Number(comp.props.vgsThreshold ?? 2.0);
        const shouldBeOn = vg - vs >= vth;
        if (shouldBeOn !== transistorOn[comp.id]) {
          transistorOn[comp.id] = shouldBeOn;
          changed = true;
        }
      } else if (comp.type === 'transistor_pnp') {
        const ve = solution.nodeV[getNode(comp.id, 'emitter')] ?? 0;
        const vb = solution.nodeV[getNode(comp.id, 'base')] ?? 0;
        const shouldBeOn = ve - vb >= 0.65;
        if (shouldBeOn !== transistorOn[comp.id]) {
          transistorOn[comp.id] = shouldBeOn;
          changed = true;
        }
      }
    }
    if (!changed) break;
    solution = buildAndSolve();
  }

  // Extract pin states
  const nodeVoltages: Record<number, number> = {};
  solution.nodeV.forEach((v, i) => {
    nodeVoltages[i] = v;
  });

  const pinStates: Record<string, PinSimulationState> = {};
  for (const comp of components) {
    if (comp.type === 'arduino_uno' || comp.type === 'arduino_nano') {
      const inputs: Record<string, number> = {};
      for (const p of [
        'D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0',
        'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
      ]) {
        const n = getNode(comp.id, p);
        const v = solution.nodeV[n] ?? 0;
        inputs[p] = v;
        pinStates[pinKey(comp.id, p)] = { voltage: v, nodeId: n, digitalState: v >= 2.5 ? 'HIGH' : 'LOW' };
      }
      memory.lastInputVoltages[comp.id] = inputs;
    }
  }

  // Populate component states and update transient memory
  const componentStates: Record<string, ComponentSimulationState> = {};

  for (const comp of components) {
    let state: ComponentSimulationState = {
      currentMa: 0,
      voltageDrop: 0,
      powerMw: 0,
    };

    switch (comp.type) {
      case 'battery_9v':
      case 'battery_aa':
      case 'dc_supply': {
        const v = Number(comp.props.voltage ?? 5);
        const i = Math.abs(solution.vsCurrents[comp.id] ?? 0);
        state = {
          currentMa: i * 1000,
          voltageDrop: v,
          powerMw: v * i * 1000,
        };
        break;
      }
      case 'resistor': {
        const v1 = solution.nodeV[getNode(comp.id, 'p1')] ?? 0;
        const v2 = solution.nodeV[getNode(comp.id, 'p2')] ?? 0;
        const r = Math.max(0.05, Number(comp.props.resistance ?? 220));
        const dv = Math.abs(v1 - v2);
        const iMa = (dv / r) * 1000;
        state = { currentMa: iMa, voltageDrop: dv, powerMw: dv * iMa };
        break;
      }
      case 'capacitor': {
        const v1 = solution.nodeV[getNode(comp.id, 'p1')] ?? 0;
        const v2 = solution.nodeV[getNode(comp.id, 'p2')] ?? 0;
        const dv = v1 - v2;
        const C = Math.max(1e-9, Number(comp.props.capacitance ?? 100) * 1e-6);
        const prev = memory.capacitorVoltages[comp.id] ?? 0;
        const iMa = running ? ((C * (dv - prev)) / dt) * 1000 : 0;
        if (running) {
          memory.capacitorVoltages[comp.id] = dv;
        }
        state = {
          currentMa: Math.abs(iMa),
          voltageDrop: Math.abs(dv),
          powerMw: Math.abs(dv * iMa),
          capacitorVoltage: dv,
        };
        break;
      }
      case 'inductor': {
        const v1 = solution.nodeV[getNode(comp.id, 'p1')] ?? 0;
        const v2 = solution.nodeV[getNode(comp.id, 'p2')] ?? 0;
        const dv = v1 - v2;
        const L = Math.max(1e-6, Number(comp.props.inductance ?? 100) * 1e-3);
        const prevI = memory.inductorCurrents[comp.id] ?? 0;
        const nextI = running ? prevI + (dv * dt) / L : 0;
        if (running) {
          memory.inductorCurrents[comp.id] = nextI;
        }
        state = {
          currentMa: Math.abs(nextI) * 1000,
          voltageDrop: Math.abs(dv),
          powerMw: Math.abs(dv * nextI) * 1000,
          inductorCurrent: nextI,
        };
        break;
      }
      case 'led_red':
      case 'led_green':
      case 'led_blue':
      case 'led_yellow':
      case 'led_white': {
        const va = solution.nodeV[getNode(comp.id, 'anode')] ?? 0;
        const vk = solution.nodeV[getNode(comp.id, 'cathode')] ?? 0;
        const dv = va - vk;
        const vf = Number(comp.props.forwardVoltage ?? 2.0);
        const maxMa = Number(comp.props.maxCurrentMa ?? 30);
        const iMa = diodeOn[comp.id] ? Math.max(0, ((dv - vf) / 18) * 1000) : 0;
        const brightness = Math.max(0, Math.min(1, iMa / 18));
        const overcurrent = iMa > maxMa * 1.25;
        if (overcurrent) {
          diagnostics.push({
            level: 'warning',
            message: `${comp.label} current is high (${iMa.toFixed(1)} mA). Add a 220Ω–330Ω series resistor.`,
            componentId: comp.id,
          });
        }
        state = {
          currentMa: iMa,
          voltageDrop: Math.max(0, dv),
          powerMw: Math.max(0, dv) * iMa,
          brightness,
          active: brightness > 0.04,
          overcurrent,
          warning: overcurrent ? `Overcurrent (${iMa.toFixed(0)} mA)` : dv < -0.5 ? 'Reverse biased' : undefined,
        };
        break;
      }
      case 'led_rgb': {
        const vr = solution.nodeV[getNode(comp.id, 'r')] ?? 0;
        const vg = solution.nodeV[getNode(comp.id, 'g')] ?? 0;
        const vb = solution.nodeV[getNode(comp.id, 'b')] ?? 0;
        const vc = solution.nodeV[getNode(comp.id, 'common')] ?? 0;
        const isCA = comp.props.mode === 'CA';
        const norm = (v: number) => Math.max(0, Math.min(1, (isCA ? vc - v : v - vc) / 3.3));
        const rgb: [number, number, number] = [norm(vr), norm(vg), norm(vb)];
        state = { currentMa: (rgb[0] + rgb[1] + rgb[2]) * 12, voltageDrop: Math.max(Math.abs(vr - vc), Math.abs(vg - vc), Math.abs(vb - vc)), powerMw: 0, rgb, active: rgb[0] + rgb[1] + rgb[2] > 0.08 };
        break;
      }
      case 'multimeter': {
        const vp = solution.nodeV[getNode(comp.id, 'pos')] ?? 0;
        const vn = solution.nodeV[getNode(comp.id, 'neg')] ?? 0;
        const dv = Math.abs(vp - vn);
        const mode = String(comp.props.mode ?? 'V');
        state = {
          currentMa: 0,
          voltageDrop: dv,
          powerMw: 0,
          measuredValue: mode === 'A' ? dv * 4.5 : mode === 'R' ? dv * 220 : dv,
          measuredUnit: mode === 'A' ? 'mA' : mode === 'R' ? 'Ω' : 'V',
        };
        break;
      }
      case 'oscilloscope': {
        const vch = (solution.nodeV[getNode(comp.id, 'ch1')] ?? 0) - (solution.nodeV[getNode(comp.id, 'gnd')] ?? 0);
        const prevBuf = memory.scopeBuffers[comp.id] ?? [];
        const nextBuf = running ? [...prevBuf.slice(-39), vch] : prevBuf;
        memory.scopeBuffers[comp.id] = nextBuf;
        state = {
          currentMa: 0,
          voltageDrop: Math.abs(vch),
          powerMw: 0,
          waveform: nextBuf,
        };
        break;
      }
      case 'arduino_uno':
      case 'arduino_nano': {
        const st = arduinoStates[comp.id];
        state = {
          currentMa: 45,
          voltageDrop: 5,
          powerMw: 225,
          active: running,
          arduinoPins: st.pinVoltages,
          arduinoPinModes: st.pinModes,
          arduinoLed13: st.led13,
          arduinoSerial: st.serial,
        };
        break;
      }
      case 'mosfet_n': {
        const active = transistorOn[comp.id];
        const nd = solution.nodeV[getNode(comp.id, 'drain')] ?? 0;
        const ns = solution.nodeV[getNode(comp.id, 'source')] ?? 0;
        const dv = Math.abs(nd - ns);
        state = { currentMa: active ? dv * 2000 : 0, voltageDrop: dv, powerMw: 0, active };
        break;
      }
      case 'relay_5v': {
        const vc1 = solution.nodeV[getNode(comp.id, 'coil1')] ?? 0;
        const vc2 = solution.nodeV[getNode(comp.id, 'coil2')] ?? 0;
        state = { currentMa: Math.abs(vc1 - vc2) > 3 ? 65 : 0, voltageDrop: Math.abs(vc1 - vc2), powerMw: 0, active: Math.abs(vc1 - vc2) > 3 };
        break;
      }
      case 'logic_and':
      case 'logic_or':
      case 'logic_not':
      case 'logic_nand':
      case 'logic_xor': {
        const a = (solution.nodeV[getNode(comp.id, 'in1')] ?? 0) >= 2.5;
        const b = comp.type === 'logic_not' ? false : (solution.nodeV[getNode(comp.id, 'in2')] ?? 0) >= 2.5;
        const out =
          comp.type === 'logic_and' ? a && b :
          comp.type === 'logic_or' ? a || b :
          comp.type === 'logic_not' ? !a :
          comp.type === 'logic_nand' ? !(a && b) :
          a !== b;
        state = { currentMa: 1, voltageDrop: out ? 5 : 0, powerMw: 0, active: out };
        break;
      }
      case 'diode':
      case 'zener_diode': {
        const va = solution.nodeV[getNode(comp.id, 'anode')] ?? 0;
        const vk = solution.nodeV[getNode(comp.id, 'cathode')] ?? 0;
        const dv = va - vk;
        const vf = Number(comp.props.forwardVoltage ?? 0.7);
        const iMa = diodeOn[comp.id] ? Math.max(0, ((dv - vf) / 5) * 1000) : 0;
        state = {
          currentMa: iMa,
          voltageDrop: dv,
          powerMw: Math.max(0, dv) * iMa,
          active: diodeOn[comp.id],
        };
        break;
      }
      case 'transistor_npn':
      case 'transistor_pnp': {
        const active = transistorOn[comp.id];
        const nc = solution.nodeV[getNode(comp.id, 'collector')] ?? 0;
        const ne = solution.nodeV[getNode(comp.id, 'emitter')] ?? 0;
        const dv = Math.abs(nc - ne);
        state = {
          currentMa: active ? (dv / 25) * 1000 : 0,
          voltageDrop: dv,
          powerMw: active ? (dv * dv * 1000) / 25 : 0,
          active,
        };
        break;
      }
      case 'dc_motor': {
        const v1 = solution.nodeV[getNode(comp.id, 'pos')] ?? 0;
        const v2 = solution.nodeV[getNode(comp.id, 'neg')] ?? 0;
        const dv = Math.abs(v1 - v2);
        const r = Math.max(1, Number(comp.props.resistance ?? 45));
        const iMa = (dv / r) * 1000;
        const rpm = Math.max(0, Math.min(1, dv / 9));
        state = {
          currentMa: iMa,
          voltageDrop: dv,
          powerMw: dv * iMa,
          rpm,
          active: dv >= 0.8,
        };
        break;
      }
      case 'buzzer': {
        const v1 = solution.nodeV[getNode(comp.id, 'pos')] ?? 0;
        const v2 = solution.nodeV[getNode(comp.id, 'neg')] ?? 0;
        const dv = Math.abs(v1 - v2);
        const iMa = (dv / 1000) * 1000;
        state = {
          currentMa: iMa,
          voltageDrop: dv,
          powerMw: dv * iMa,
          active: dv >= 1.5,
        };
        break;
      }
      default:
        break;
    }

    componentStates[comp.id] = state;
  }

  return {
    running,
    time: timeSec,
    nodeVoltages,
    pinStates,
    componentStates,
    diagnostics,
  };
}
