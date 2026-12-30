import { COMPONENT_CATALOG } from '../data/components';
import { CircuitComponent, PinDefinition, Wire, WirePoint } from '../types/circuit';

export const GRID_SIZE = 16;

export function snapToGrid(value: number, gridSize = GRID_SIZE): number {
  return Math.round(value / gridSize) * gridSize;
}

export function getPinWorldPosition(
  component: CircuitComponent,
  pinId: string,
): { x: number; y: number } | null {
  const def = COMPONENT_CATALOG[component.type];
  if (!def) return null;
  const pin: PinDefinition | undefined = def.pins.find((p) => p.id === pinId);
  if (!pin) return null;

  const cx = def.width / 2;
  const cy = def.height / 2;
  const rad = ((component.rotation || 0) * Math.PI) / 180;
  const dx = pin.x - cx;
  const dy = pin.y - cy;
  const rx = dx * Math.cos(rad) - dy * Math.sin(rad) + cx;
  const ry = dx * Math.sin(rad) + dy * Math.cos(rad) + cy;

  return {
    x: component.x + rx,
    y: component.y + ry,
  };
}

/**
 * Generates a clean orthogonal Manhattan wire path with softly rounded corners.
 */
export function buildOrthogonalWirePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;

  if (Math.abs(dx) < 6 || Math.abs(dy) < 6) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  const midX = snapToGrid((x1 + x2) / 2, 8);
  const r = Math.min(8, Math.abs(midX - x1) / 2, Math.abs(x2 - midX) / 2, Math.abs(dy) / 2);
  const sy = dy > 0 ? 1 : -1;
  const sx1 = midX > x1 ? 1 : -1;
  const sx2 = x2 > midX ? 1 : -1;

  return [
    `M ${x1} ${y1}`,
    `L ${midX - sx1 * r} ${y1}`,
    `Q ${midX} ${y1} ${midX} ${y1 + sy * r}`,
    `L ${midX} ${y2 - sy * r}`,
    `Q ${midX} ${y2} ${midX + sx2 * r} ${y2}`,
    `L ${x2} ${y2}`,
  ].join(' ');
}

/**
 * Generates a clean SVG path routing through explicit user-placed waypoints.
 * Falls back to orthogonal routing when no waypoints exist.
 */
export function buildWaypointWirePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  waypoints?: WirePoint[],
): string {
  if (!waypoints || waypoints.length === 0) {
    return buildOrthogonalWirePath(x1, y1, x2, y2);
  }
  const pts: WirePoint[] = [{ x: x1, y: y1 }, ...waypoints, { x: x2, y: y2 }];
  return pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
}

export function getWireEndpoints(
  wire: Wire,
  components: CircuitComponent[],
): { x1: number; y1: number; x2: number; y2: number } | null {
  const fromComp = components.find((c) => c.id === wire.from.componentId);
  const toComp = components.find((c) => c.id === wire.to.componentId);
  if (!fromComp || !toComp) return null;
  const p1 = getPinWorldPosition(fromComp, wire.from.pinId);
  const p2 = getPinWorldPosition(toComp, wire.to.pinId);
  if (!p1 || !p2) return null;
  return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
}
