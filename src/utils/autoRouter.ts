import { COMPONENT_CATALOG } from '../data/components';
import { CircuitComponent, Wire, WirePoint } from '../types/circuit';
import { getPinWorldPosition, GRID_SIZE, snapToGrid } from './geometry';

interface Rect {
  compId: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function getComponentRects(components: CircuitComponent[], margin = 12): Rect[] {
  return components.map((comp) => {
    const def = COMPONENT_CATALOG[comp.type];
    const w = def ? def.width : 48;
    const h = def ? def.height : 48;
    const rot = ((comp.rotation || 0) % 360 + 360) % 360;
    const isRotated = rot === 90 || rot === 270;
    const cx = comp.x + w / 2;
    const cy = comp.y + h / 2;
    const bw = isRotated ? h : w;
    const bh = isRotated ? w : h;
    return {
      compId: comp.id,
      left: cx - bw / 2 - margin,
      top: cy - bh / 2 - margin,
      right: cx + bw / 2 + margin,
      bottom: cy + bh / 2 + margin,
    };
  });
}

function getPinExitDir(comp: CircuitComponent, pinId: string): { dx: number; dy: number } {
  const def = COMPONENT_CATALOG[comp.type];
  const pin = def?.pins.find((p) => p.id === pinId);
  if (!def || !pin) return { dx: 0, dy: -1 };

  let dx = 0;
  let dy = 0;
  if (pin.y === 0) dy = -1;
  else if (pin.y === def.height) dy = 1;
  else if (pin.x === 0) dx = -1;
  else if (pin.x === def.width) dx = 1;
  else {
    const distTop = pin.y;
    const distBot = def.height - pin.y;
    dy = distTop <= distBot ? -1 : 1;
  }

  const rad = ((comp.rotation || 0) * Math.PI) / 180;
  const rdx = Math.round(dx * Math.cos(rad) - dy * Math.sin(rad));
  const rdy = Math.round(dx * Math.sin(rad) + dy * Math.cos(rad));
  return { dx: rdx, dy: rdy };
}

function simplifyPath(points: WirePoint[]): WirePoint[] {
  if (points.length <= 2) return points;
  const out: WirePoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = out[out.length - 1];
    const cur = points[i];
    const next = points[i + 1];
    const collinearX = prev.x === cur.x && cur.x === next.x;
    const collinearY = prev.y === cur.y && cur.y === next.y;
    if (!collinearX && !collinearY) {
      out.push(cur);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function keyOf(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

interface AStarNode {
  gx: number;
  gy: number;
  g: number;
  f: number;
  dir: number; // 0:start, 1:R, 2:L, 3:D, 4:U
}

const DIRS = [
  { id: 1, dx: 1, dy: 0 },
  { id: 2, dx: -1, dy: 0 },
  { id: 3, dx: 0, dy: 1 },
  { id: 4, dx: 0, dy: -1 },
];

/**
 * Routes a single wire cleanly around component obstacles using orthogonal A* on the 16px grid.
 */
function routeOrthogonal(
  start: WirePoint,
  end: WirePoint,
  rects: Rect[],
  ignoreIds: Set<string>,
  usedCells: Set<string>,
  usedEdges: Set<string>,
): WirePoint[] {
  const sgx = Math.round(start.x / GRID_SIZE);
  const sgy = Math.round(start.y / GRID_SIZE);
  const egx = Math.round(end.x / GRID_SIZE);
  const egy = Math.round(end.y / GRID_SIZE);

  // Bounding window for search so large canvases remain fast
  const pad = 10;
  let minX = Math.min(sgx, egx) - pad;
  let maxX = Math.max(sgx, egx) + pad;
  let minY = Math.min(sgy, egy) - pad;
  let maxY = Math.max(sgy, egy) + pad;

  for (const r of rects) {
    if (ignoreIds.has(r.compId)) continue;
    const rl = Math.floor(r.left / GRID_SIZE) - 2;
    const rr = Math.ceil(r.right / GRID_SIZE) + 2;
    const rt = Math.floor(r.top / GRID_SIZE) - 2;
    const rb = Math.ceil(r.bottom / GRID_SIZE) + 2;
    if (rr >= minX && rl <= maxX && rb >= minY && rt <= maxY) {
      minX = Math.min(minX, rl);
      maxX = Math.max(maxX, rr);
      minY = Math.min(minY, rt);
      maxY = Math.max(maxY, rb);
    }
  }

  const isInsideObstacle = (gx: number, gy: number): boolean => {
    if ((gx === sgx && gy === sgy) || (gx === egx && gy === egy)) return false;
    const wx = gx * GRID_SIZE;
    const wy = gy * GRID_SIZE;
    for (const r of rects) {
      if (wx >= r.left && wx <= r.right && wy >= r.top && wy <= r.bottom) {
        return true;
      }
    }
    return false;
  };

  const open: AStarNode[] = [
    { gx: sgx, gy: sgy, g: 0, f: Math.abs(egx - sgx) + Math.abs(egy - sgy), dir: 0 },
  ];
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>();
  const closed = new Set<string>();

  const startKey = `${sgx},${sgy},0`;
  gScore.set(startKey, 0);

  let foundKey: string | null = null;
  let steps = 0;
  const maxSteps = 4500;

  while (open.length > 0 && steps < maxSteps) {
    steps++;
    // Pick node with lowest f
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    const cKey = `${cur.gx},${cur.gy},${cur.dir}`;
    if (closed.has(cKey)) continue;
    closed.add(cKey);

    if (cur.gx === egx && cur.gy === egy) {
      foundKey = cKey;
      break;
    }

    for (const d of DIRS) {
      const nx = cur.gx + d.dx;
      const ny = cur.gy + d.dy;
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;

      const nKey = `${nx},${ny},${d.id}`;
      if (closed.has(nKey)) continue;

      let stepCost = 1;
      // Strong penalty for cutting across component bodies
      if (isInsideObstacle(nx, ny)) stepCost += 80;
      // Bend penalty for crisp straight runs
      if (cur.dir !== 0 && cur.dir !== d.id) stepCost += 0.8;
      // Strong non-collision lane penalties so two wires never share edges or stack
      const cellKey = keyOf(nx, ny);
      if (usedCells.has(cellKey)) stepCost += 18;
      const edgeKey = `${Math.min(cur.gx, nx)},${Math.min(cur.gy, ny)}-${Math.max(cur.gx, nx)},${Math.max(cur.gy, ny)}`;
      if (usedEdges.has(edgeKey)) stepCost += 120;

      const tentativeG = cur.g + stepCost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, cKey);
        gScore.set(nKey, tentativeG);
        const h = Math.abs(egx - nx) + Math.abs(egy - ny);
        open.push({ gx: nx, gy: ny, g: tentativeG, f: tentativeG + h, dir: d.id });
      }
    }
  }

  if (!foundKey) {
    // Clean orthogonal L-route fallback
    return [
      { x: start.x, y: start.y },
      { x: snapToGrid((start.x + end.x) / 2), y: start.y },
      { x: snapToGrid((start.x + end.x) / 2), y: end.y },
      { x: end.x, y: end.y },
    ];
  }

  const rawPath: WirePoint[] = [];
  let k: string | undefined = foundKey;
  while (k) {
    const [xs, ys] = k.split(',');
    const gx = Number(xs);
    const gy = Number(ys);
    rawPath.push({ x: gx * GRID_SIZE, y: gy * GRID_SIZE });
    k = cameFrom.get(k);
  }
  rawPath.reverse();
  return rawPath;
}

function getSignalWireColor(
  fromPinId: string,
  toPinId: string,
  fallbackColor: string,
): string {
  const pins = [fromPinId.toUpperCase(), toPinId.toUpperCase()];
  if (pins.some((p) => p === 'GND' || p === 'GND2' || p === 'NEG')) return '#1e293b';
  if (pins.some((p) => p === '5V' || p === 'VCC' || p === '3V3' || p === 'VIN' || p === 'POS' || p === 'IOREF')) {
    return '#dc2626';
  }
  if (pins.some((p) => /^A[0-5]$/.test(p) || p === 'AO' || p === 'VOUT' || p === 'OUT')) {
    return '#d97706';
  }
  if (pins.some((p) => /^D\d+$/.test(p) || p === 'DO' || p === 'SIG' || p === 'TRIG' || p === 'ECHO' || p === 'SDA' || p === 'SCL')) {
    return '#0284c7';
  }
  return fallbackColor;
}

/**
 * Arranges components cleanly around any Arduino board with generous non-overlapping
 * horizontal/vertical clearance so pin labels (VCC, GND, DO, AO, 5V, A0, D13) stay readable.
 */
export function autoLayoutComponents(components: CircuitComponent[]): CircuitComponent[] {
  const mcu = components.find((c) => c.type === 'arduino_uno' || c.type === 'arduino_nano');
  if (!mcu) return components;

  const mcuDef = COMPONENT_CATALOG[mcu.type];
  const centerX = 368;
  const centerY = 240;

  const powerComps = components.filter(
    (c) =>
      c.id !== mcu.id &&
      (c.type.startsWith('battery_') || c.type === 'dc_supply' || c.type === 'power_rail'),
  );
  const sensorComps = components.filter((c) => c.id !== mcu.id && c.type.startsWith('sensor_'));
  const boardComps = components.filter((c) => c.id !== mcu.id && c.type.startsWith('breadboard'));
  const outputComps = components.filter(
    (c) =>
      c.id !== mcu.id &&
      !powerComps.includes(c) &&
      !sensorComps.includes(c) &&
      !boardComps.includes(c),
  );

  const posMap = new Map<string, { x: number; y: number }>();
  posMap.set(mcu.id, { x: snapToGrid(centerX), y: snapToGrid(centerY) });

  // Sensors spaced generously along the top row above the Arduino
  let sx = centerX - 32;
  const sensorY = centerY - 176;
  for (const sc of sensorComps) {
    const def = COMPONENT_CATALOG[sc.type];
    posMap.set(sc.id, { x: snapToGrid(sx), y: snapToGrid(sensorY) });
    sx += Math.max(def.width, 80) + 64;
  }

  // Power sources stacked neatly on the left side
  let py = centerY;
  for (const pc of powerComps) {
    const def = COMPONENT_CATALOG[pc.type];
    posMap.set(pc.id, { x: snapToGrid(centerX - def.width - 112), y: snapToGrid(py) });
    py += def.height + 48;
  }

  // Outputs (resistors, LEDs, buzzer, motor, servo, LCD) spaced cleanly on the right side
  const rightBaseX = centerX + mcuDef.width + 96;
  let ox = rightBaseX;
  let oy = centerY - 16;
  let colCount = 0;
  for (const oc of outputComps) {
    const def = COMPONENT_CATALOG[oc.type];
    posMap.set(oc.id, { x: snapToGrid(ox), y: snapToGrid(oy) });
    colCount++;
    if (colCount % 2 === 0) {
      ox = rightBaseX;
      oy += Math.max(def.height, 64) + 56;
    } else {
      ox += Math.max(def.width, 80) + 64;
    }
  }

  // Breadboards cleanly centered underneath
  let by = centerY + mcuDef.height + 96;
  for (const bc of boardComps) {
    const def = COMPONENT_CATALOG[bc.type];
    posMap.set(bc.id, { x: snapToGrid(centerX), y: snapToGrid(by) });
    by += def.height + 64;
  }

  return components.map((c) => {
    const nextPos = posMap.get(c.id);
    return nextPos ? { ...c, x: nextPos.x, y: nextPos.y } : c;
  });
}

/**
 * Auto-arranges all wires on the canvas with clean 90° Manhattan paths,
 * obstacle avoidance around components, spacing between parallel runs,
 * and standard signal-type wire color coding.
 */
export function autoArrangeAllWires(
  components: CircuitComponent[],
  wires: Wire[],
): Wire[] {
  if (wires.length === 0) return wires;
  const rects = getComponentRects(components, 16);
  const usedCells = new Set<string>();
  const usedEdges = new Set<string>();

  // Route shorter wires first so longer wires naturally take outer non-overlapping lanes
  const indexed = wires.map((wire, origIdx) => {
    const fc = components.find((c) => c.id === wire.from.componentId);
    const tc = components.find((c) => c.id === wire.to.componentId);
    const p1 = fc ? getPinWorldPosition(fc, wire.from.pinId) : null;
    const p2 = tc ? getPinWorldPosition(tc, wire.to.pinId) : null;
    const dist = p1 && p2 ? Math.abs(p1.x - p2.x) + Math.abs(p1.y - p2.y) : 9999;
    return { wire, origIdx, dist };
  });
  indexed.sort((a, b) => a.dist - b.dist);

  const results = new Array<Wire>(wires.length);

  indexed.forEach(({ wire, origIdx }, orderIdx) => {
    const fromComp = components.find((c) => c.id === wire.from.componentId);
    const toComp = components.find((c) => c.id === wire.to.componentId);
    if (!fromComp || !toComp) {
      results[origIdx] = wire;
      return;
    }

    const p1 = getPinWorldPosition(fromComp, wire.from.pinId);
    const p2 = getPinWorldPosition(toComp, wire.to.pinId);
    if (!p1 || !p2) {
      results[origIdx] = wire;
      return;
    }

    const d1 = getPinExitDir(fromComp, wire.from.pinId);
    const d2 = getPinExitDir(toComp, wire.to.pinId);

    // Stagger exit stubs so adjacent pins exit onto separate parallel lanes
    const stubDist = GRID_SIZE * (1 + (orderIdx % 3));
    const sOut: WirePoint = {
      x: snapToGrid(p1.x + d1.dx * stubDist),
      y: snapToGrid(p1.y + d1.dy * stubDist),
    };
    const eOut: WirePoint = {
      x: snapToGrid(p2.x + d2.dx * stubDist),
      y: snapToGrid(p2.y + d2.dy * stubDist),
    };

    const ignoreIds = new Set<string>([fromComp.id, toComp.id]);
    const gridPath = routeOrthogonal(sOut, eOut, rects, ignoreIds, usedCells, usedEdges);

    // Mark occupied cells & edges for subsequent wires so parallel runs stay spaced
    for (let i = 0; i < gridPath.length; i++) {
      const gx = Math.round(gridPath[i].x / GRID_SIZE);
      const gy = Math.round(gridPath[i].y / GRID_SIZE);
      usedCells.add(keyOf(gx, gy));
      if (i > 0) {
        const pgx = Math.round(gridPath[i - 1].x / GRID_SIZE);
        const pgy = Math.round(gridPath[i - 1].y / GRID_SIZE);
        usedEdges.add(`${Math.min(pgx, gx)},${Math.min(pgy, gy)}-${Math.max(pgx, gx)},${Math.max(pgy, gy)}`);
      }
    }

    const fullPath = simplifyPath([p1, sOut, ...gridPath, eOut, p2]);
    const innerWaypoints = fullPath.slice(1, -1);

    results[origIdx] = {
      ...wire,
      color: getSignalWireColor(wire.from.pinId, wire.to.pinId, wire.color),
      waypoints: innerWaypoints.length > 0 ? innerWaypoints : undefined,
    };
  });

  return results;
}
