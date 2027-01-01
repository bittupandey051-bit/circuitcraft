import React, { useRef, useState, useMemo, useCallback } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Lock, Flame, Cloud, Thermometer } from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/components';
import { useCircuitStore } from '../store/useCircuitStore';
import { CircuitComponent, ComponentType } from '../types/circuit';
import { buildWaypointWirePath, getPinWorldPosition, getWireEndpoints, snapToGrid } from '../utils/geometry';
import { unlockAudio } from '../utils/sound';
import { ComponentSvg } from './ComponentSvg';

interface CircuitCanvasProps {
  svgRef: React.RefObject<SVGSVGElement>;
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({ svgRef }) => {
  const components = useCircuitStore((s) => s.components);
  const wires = useCircuitStore((s) => s.wires);
  const selection = useCircuitStore((s) => s.selection);
  const isSimulating = useCircuitStore((s) => s.isSimulating);
  const simulation = useCircuitStore((s) => s.simulation);
  const activeTool = useCircuitStore((s) => s.activeTool);
  const wireColor = useCircuitStore((s) => s.wireColor);
  const pendingWireFrom = useCircuitStore((s) => s.pendingWireFrom);
  const pendingWaypoints = useCircuitStore((s) => s.pendingWaypoints);
  const zoom = useCircuitStore((s) => s.zoom);
  const pan = useCircuitStore((s) => s.pan);

  const addComponent = useCircuitStore((s) => s.addComponent);
  const moveComponent = useCircuitStore((s) => s.moveComponent);
  const selectComponent = useCircuitStore((s) => s.selectComponent);
  const selectWire = useCircuitStore((s) => s.selectWire);
  const startWireFrom = useCircuitStore((s) => s.startWireFrom);
  const addWireWaypoint = useCircuitStore((s) => s.addWireWaypoint);
  const completeWireTo = useCircuitStore((s) => s.completeWireTo);
  const cancelPendingWire = useCircuitStore((s) => s.cancelPendingWire);
  const updateComponentProp = useCircuitStore((s) => s.updateComponentProp);
  const setZoom = useCircuitStore((s) => s.setZoom);
  const setPan = useCircuitStore((s) => s.setPan);
  const lockNotice = useCircuitStore((s) => s.lockNotice);
  const showLockNotice = useCircuitStore((s) => s.showLockNotice);

  const containerRef = useRef<HTMLDivElement>(null);
  const [mouseWorld, setMouseWorld] = useState<{ x: number; y: number } | null>(null);
  const [hoveredPin, setHoveredPin] = useState<{ componentId: string; pinId: string; label: string } | null>(null);
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null);

  // Compute connected electrical net for hover highlighting
  const highlightedNetWireIds = useMemo(() => {
    const startWire = hoveredWireId ? wires.find((w) => w.id === hoveredWireId) : null;
    const startPinKey = hoveredPin
      ? `${hoveredPin.componentId}:${hoveredPin.pinId}`
      : startWire
        ? `${startWire.from.componentId}:${startWire.from.pinId}`
        : null;
    if (!startPinKey) return null;

    const visitedPins = new Set<string>([startPinKey]);
    const queue = [startPinKey];
    const netWires = new Set<string>();

    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const w of wires) {
        const fk = `${w.from.componentId}:${w.from.pinId}`;
        const tk = `${w.to.componentId}:${w.to.pinId}`;
        if (fk === cur || tk === cur) {
          netWires.add(w.id);
          const other = fk === cur ? tk : fk;
          if (!visitedPins.has(other)) {
            visitedPins.add(other);
            queue.push(other);
          }
        }
      }
    }
    return netWires.size > 0 ? netWires : null;
  }, [hoveredWireId, hoveredPin, wires]);

  // Fit-to-view: computes exact bounding box of all components + wire waypoints
  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container || components.length === 0) {
      setZoom(1);
      setPan({ x: 40, y: 24 });
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const c of components) {
      const def = COMPONENT_CATALOG[c.type];
      if (!def) continue;
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + def.width);
      maxY = Math.max(maxY, c.y + def.height);
    }
    for (const w of wires) {
      if (w.waypoints) {
        for (const wp of w.waypoints) {
          minX = Math.min(minX, wp.x);
          minY = Math.min(minY, wp.y);
          maxX = Math.max(maxX, wp.x);
          maxY = Math.max(maxY, wp.y);
        }
      }
    }

    const pad = 56;
    const contentW = Math.max(120, maxX - minX + pad * 2);
    const contentH = Math.max(120, maxY - minY + pad * 2);
    const viewW = container.clientWidth || 800;
    const viewH = container.clientHeight || 560;

    const rawZoom = Math.min(viewW / contentW, viewH / contentH);
    const nextZoom = Math.max(0.45, Math.min(1.15, rawZoom));
    const nextPanX = (viewW - (maxX - minX) * nextZoom) / 2 - minX * nextZoom;
    const nextPanY = (viewH - (maxY - minY) * nextZoom) / 2 - minY * nextZoom;

    setZoom(nextZoom);
    setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
  }, [components, wires, setZoom, setPan]);

  const dragState = useRef<{
    mode: 'component' | 'pan' | null;
    componentId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ mode: null, startClientX: 0, startClientY: 0, origX: 0, origY: 0, moved: false });

  const clientToWorld = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (isSimulating) {
      showLockNotice();
      return;
    }
    const type = e.dataTransfer.getData('application/circuitcraft-component') as ComponentType;
    if (!type || !COMPONENT_CATALOG[type]) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    addComponent(type, pt.x, pt.y);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    unlockAudio();
    if (!isSimulating && e.button === 0 && e.target === svgRef.current && (activeTool === 'wire' || pendingWireFrom)) {
      if (pendingWireFrom) {
        const pt = clientToWorld(e.clientX, e.clientY);
        addWireWaypoint(pt.x, pt.y);
      }
      return;
    }
    if (e.button === 1 || (e.button === 0 && e.target === svgRef.current)) {
      selectComponent(null);
      dragState.current = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: pan.x,
        origY: pan.y,
        moved: false,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleComponentPointerDown = (e: React.PointerEvent, comp: CircuitComponent) => {
    if (activeTool === 'wire') return;
    e.stopPropagation();
    selectComponent(comp.id);
    // Lock circuit geometry while simulation is running
    if (isSimulating) {
      const isInteractive =
        comp.type === 'switch_slide' ||
        comp.type === 'push_button' ||
        comp.type === 'sensor_pir' ||
        comp.type === 'sensor_ir' ||
        comp.type === 'sensor_flame' ||
        comp.type === 'sensor_mq2' ||
        comp.type === 'sensor_tmp36';
      if (!isInteractive) {
        showLockNotice('Simulation is running — stop simulation to move components.');
      }
      return;
    }
    dragState.current = {
      mode: 'component',
      componentId: comp.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: comp.x,
      origY: comp.y,
      moved: false,
    };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const world = clientToWorld(e.clientX, e.clientY);
    setMouseWorld(world);

    const ds = dragState.current;
    if (ds.mode === 'pan') {
      const dx = e.clientX - ds.startClientX;
      const dy = e.clientY - ds.startClientY;
      setPan({ x: ds.origX + dx, y: ds.origY + dy });
    } else if (ds.mode === 'component' && ds.componentId) {
      const dx = (e.clientX - ds.startClientX) / zoom;
      const dy = (e.clientY - ds.startClientY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) ds.moved = true;
      moveComponent(ds.componentId, ds.origX + dx, ds.origY + dy, false);
    }
  };

  const handlePointerUp = () => {
    const ds = dragState.current;
    if (ds.mode === 'component' && ds.componentId && ds.moved) {
      const comp = components.find((c) => c.id === ds.componentId);
      if (comp) {
        moveComponent(ds.componentId, comp.x, comp.y, true);
      }
    }
    dragState.current = { mode: null, startClientX: 0, startClientY: 0, origX: 0, origY: 0, moved: false };
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      setZoom(zoom * factor);
    }
  };

  const handlePinClick = (e: React.MouseEvent, componentId: string, pinId: string) => {
    e.stopPropagation();
    if (isSimulating) {
      showLockNotice('Simulation is running — stop simulation to add or change wires.');
      return;
    }
    if (!pendingWireFrom) {
      startWireFrom(componentId, pinId);
    } else {
      completeWireTo(componentId, pinId);
    }
  };

  const handleInteractiveToggle = (comp: CircuitComponent) => {
    if (!isSimulating) return;
    if (comp.type === 'switch_slide') {
      updateComponentProp(comp.id, 'closed', !Boolean(comp.props.closed));
    } else if (comp.type === 'push_button') {
      updateComponentProp(comp.id, 'pressed', !Boolean(comp.props.pressed));
    } else if (comp.type === 'sensor_pir') {
      updateComponentProp(comp.id, 'motion', !Boolean(comp.props.motion));
    } else if (comp.type === 'sensor_ir') {
      updateComponentProp(comp.id, 'signalActive', !Boolean(comp.props.signalActive));
    }
  };

  // Pending wire preview coordinates (routing through every placed waypoint)
  let pendingPreviewPath: string | null = null;
  if (pendingWireFrom && mouseWorld) {
    const fromComp = components.find((c) => c.id === pendingWireFrom.componentId);
    if (fromComp) {
      const p1 = getPinWorldPosition(fromComp, pendingWireFrom.pinId);
      if (p1) {
        const endX = snapToGrid(mouseWorld.x);
        const endY = snapToGrid(mouseWorld.y);
        pendingPreviewPath = buildWaypointWirePath(p1.x, p1.y, endX, endY, pendingWaypoints);
      }
    }
  }

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      onWheel={handleWheel}
      onContextMenu={(e) => {
        if (pendingWireFrom) {
          e.preventDefault();
          cancelPendingWire();
        }
      }}
      className="relative flex-1 h-full bg-white canvas-grid overflow-hidden"
    >
      <svg
        ref={svgRef}
        className={`w-full h-full touch-none ${activeTool === 'wire' ? 'cursor-crosshair' : 'cursor-default'}`}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <defs>
          {/* Consistent top-left directional light -> bottom-right soft 2.5D hardware shadow */}
          <filter id="cc-hw-shadow" x="-25%" y="-25%" width="155%" height="160%">
            <feDropShadow dx="2" dy="3" stdDeviation="2.5" floodColor="#0f172a" floodOpacity="0.18" />
          </filter>
          <filter id="cc-board-shadow" x="-10%" y="-10%" width="125%" height="125%">
            <feDropShadow dx="1.5" dy="2.5" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.10" />
          </filter>
        </defs>
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Wires layer with hover net highlighting */}
          {wires.map((wire) => {
            const pts = getWireEndpoints(wire, components);
            if (!pts) return null;
            const path = buildWaypointWirePath(pts.x1, pts.y1, pts.x2, pts.y2, wire.waypoints);
            const selected = selection.wireId === wire.id;
            const inHoveredNet = highlightedNetWireIds ? highlightedNetWireIds.has(wire.id) : false;
            const dimmed = Boolean(highlightedNetWireIds && !inHoveredNet && !selected);
            return (
              <g
                key={wire.id}
                style={{ opacity: dimmed ? 0.22 : 1, transition: 'opacity 120ms ease' }}
              >
                {/* Wide invisible hit target for easy selection & hover tracing */}
                <path
                  d={path}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="12"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredWireId(wire.id)}
                  onMouseLeave={() => setHoveredWireId((prev) => (prev === wire.id ? null : prev))}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectWire(wire.id);
                  }}
                />
                {/* White casing halo so every wire stays crisp & distinct even at crossings */}
                <path
                  d={path}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={selected || inHoveredNet ? '6.6' : '5.2'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none"
                />
                <path
                  d={path}
                  fill="none"
                  stroke={selected ? '#d97706' : wire.color}
                  strokeWidth={selected || inHoveredNet ? '3.6' : '2.6'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none"
                />
              </g>
            );
          })}

          {/* Pending wire preview */}
          {pendingPreviewPath && (
            <g className="pointer-events-none">
              <path
                d={pendingPreviewPath}
                fill="none"
                stroke={wireColor}
                strokeWidth="2.4"
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {pendingWaypoints.map((wp, i) => (
                <circle
                  key={`${wp.x}-${wp.y}-${i}`}
                  cx={wp.x}
                  cy={wp.y}
                  r="3.8"
                  fill="#ffffff"
                  stroke={wireColor}
                  strokeWidth="2"
                />
              ))}
            </g>
          )}

          {/* Components layer */}
          {components.map((comp) => {
            const def = COMPONENT_CATALOG[comp.type];
            const selected = selection.componentId === comp.id;
            const simState = simulation.componentStates[comp.id];
            const cx = def.width / 2;
            const cy = def.height / 2;
            return (
              <g
                key={comp.id}
                transform={`translate(${comp.x}, ${comp.y}) rotate(${comp.rotation}, ${cx}, ${cy})`}
                onPointerDown={(e) => handleComponentPointerDown(e, comp)}
                className={activeTool === 'wire' ? 'cursor-crosshair' : 'cursor-move'}
              >
                {/* Selection outline */}
                {selected && (
                  <rect
                    x="-5"
                    y="-5"
                    width={def.width + 10}
                    height={def.height + 10}
                    rx="6"
                    fill="none"
                    stroke="#0f766e"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    className="pointer-events-none"
                  />
                )}

                <g
                  filter={
                    comp.type === 'breadboard' || comp.type === 'breadboard_full'
                      ? 'url(#cc-board-shadow)'
                      : 'url(#cc-hw-shadow)'
                  }
                >
                  <ComponentSvg
                    component={comp}
                    simState={simState}
                    isSimulating={isSimulating}
                    onInteractiveClick={() => handleInteractiveToggle(comp)}
                  />
                </g>

                {/* Pins & Crisp Readable Pin Labels */}
                {def.pins.map((pin) => {
                  const isStart =
                    pendingWireFrom?.componentId === comp.id &&
                    pendingWireFrom?.pinId === pin.id;
                  const isHovered =
                    hoveredPin?.componentId === comp.id &&
                    hoveredPin?.pinId === pin.id;
                  const isBreadboard = comp.type === 'breadboard' || comp.type === 'breadboard_full';
                  const hasInternalLabels =
                    isBreadboard ||
                    comp.type === 'arduino_uno' ||
                    comp.type === 'arduino_nano' ||
                    comp.type === 'ic_555' ||
                    comp.type === 'ic_l293d' ||
                    comp.type === 'ic_74hc595' ||
                    comp.type === 'resistor' ||
                    comp.type === 'inductor' ||
                    comp.type === 'capacitor' ||
                    comp.type === 'capacitor_ceramic' ||
                    comp.type === 'battery_9v' ||
                    comp.type === 'battery_aa' ||
                    comp.type === 'battery_aa_single' ||
                    comp.type === 'battery_aa_4x' ||
                    comp.type === 'battery_coin' ||
                    comp.type === 'dc_supply' ||
                    comp.type === 'power_rail' ||
                    comp.type === 'dc_motor' ||
                    comp.type === 'buzzer';

                  const radius = isBreadboard
                    ? isHovered || isStart ? 4.5 : 3
                    : isHovered || isStart ? 5.5 : 3.8;

                  // Smart pin label positioning so dense pins (e.g. HC-SR04 VCC/TRIG/ECHO/GND) never overlap
                  const isTop = pin.y === 0;
                  const isBottom = pin.y === def.height;
                  const isLeft = pin.x === 0;
                  const isRight = pin.x === def.width;
                  const edgePeers = def.pins.filter((p) =>
                    isBottom ? p.y === def.height : isTop ? p.y === 0 : false,
                  );
                  const peerIdx = edgePeers.findIndex((p) => p.id === pin.id);
                  const isDense =
                    (isTop || isBottom) &&
                    edgePeers.length >= 2 &&
                    edgePeers.some((p) => p.id !== pin.id && Math.abs(p.x - pin.x) < 22);
                  const staggerOffset = isDense && peerIdx % 2 === 1 ? 9 : 0;

                  const lx = isLeft ? pin.x - 6 : isRight ? pin.x + 6 : pin.x;
                  const ly = isTop
                    ? pin.y - 7 - staggerOffset
                    : isBottom
                      ? pin.y + 11 + staggerOffset
                      : pin.y + 2.5;
                  const anchor: 'start' | 'middle' | 'end' = isLeft ? 'end' : isRight ? 'start' : 'middle';

                  return (
                    <g key={pin.id}>
                      {!hasInternalLabels && (
                        <text
                          x={lx}
                          y={ly}
                          textAnchor={anchor}
                          fontSize="7"
                          fontWeight="700"
                          fontFamily="monospace"
                          fill={isHovered || isStart ? '#0f766e' : '#0f172a'}
                          stroke="#ffffff"
                          strokeWidth="2.8"
                          strokeLinejoin="round"
                          style={{ paintOrder: 'stroke' }}
                          className="pointer-events-none select-none"
                        >
                          {pin.label}
                        </text>
                      )}
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={radius}
                        fill={
                          isStart
                            ? '#d97706'
                            : isHovered
                              ? '#0f766e'
                              : isBreadboard
                                ? 'transparent'
                                : '#ffffff'
                        }
                        stroke={
                          isStart
                            ? '#b45309'
                            : isHovered
                              ? '#0f766e'
                              : isBreadboard
                                ? 'transparent'
                                : '#334155'
                        }
                        strokeWidth="1.5"
                        className="cursor-crosshair"
                        onMouseEnter={() =>
                          setHoveredPin({ componentId: comp.id, pinId: pin.id, label: `${comp.label}.${pin.label}` })
                        }
                        onMouseLeave={() => setHoveredPin(null)}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => handlePinClick(e, comp.id, pin.id)}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Interactive Environment-Control Popover for Flame / MQ-2 / Temperature Sensors */}
      {isSimulating && selection.componentId && (() => {
        const comp = components.find((c) => c.id === selection.componentId);
        if (
          !comp ||
          (comp.type !== 'sensor_flame' && comp.type !== 'sensor_mq2' && comp.type !== 'sensor_tmp36')
        ) {
          return null;
        }
        const def = COMPONENT_CATALOG[comp.type];
        const screenX = (comp.x + def.width / 2) * zoom + pan.x;
        const screenY = comp.y * zoom + pan.y - 12;

        return (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              left: Math.max(120, Math.min((containerRef.current?.clientWidth ?? 900) - 120, screenX)),
              top: Math.max(76, screenY),
              transform: 'translate(-50%, -100%)',
            }}
            className="absolute z-30 w-56 bg-white border border-slate-200 rounded-lg px-3 py-2.5 shadow-pill select-none"
          >
            {comp.type === 'sensor_flame' && (() => {
              const level = Number(comp.props.flameLevel ?? 0);
              const doHigh = level >= Number(comp.props.threshold ?? 40);
              const vAo = ((level / 100) * 5).toFixed(2);
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Flame
                        className="w-3.5 h-3.5 transition-colors"
                        style={{ color: level === 0 ? '#94a3b8' : level < 40 ? '#f59e0b' : '#ef4444' }}
                      />
                      Flame Intensity
                    </span>
                    <span className="font-mono font-semibold text-slate-900">{level}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={level}
                    onChange={(e) => updateComponentProp(comp.id, 'flameLevel', Number(e.target.value))}
                    className="w-full h-1.5 rounded-lg appearance-none bg-slate-200 accent-orange-500 cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>AO: {vAo}V</span>
                    <span className={doHigh ? 'text-red-600 font-bold' : 'text-slate-500'}>
                      DO: {doHigh ? 'HIGH' : 'LOW'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {comp.type === 'sensor_mq2' && (() => {
              const ppm = Number(comp.props.gasPpm ?? 120);
              const doHigh = ppm >= Number(comp.props.thresholdPpm ?? 400);
              const vAo = Math.min(5, (ppm / 1000) * 5).toFixed(2);
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Cloud
                        className="w-3.5 h-3.5 transition-colors"
                        style={{ color: ppm < 300 ? '#64748b' : ppm < 700 ? '#d97706' : '#dc2626' }}
                      />
                      Gas / Smoke
                    </span>
                    <span className="font-mono font-semibold text-slate-900">{ppm} PPM</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1200"
                    step="10"
                    value={ppm}
                    onChange={(e) => updateComponentProp(comp.id, 'gasPpm', Number(e.target.value))}
                    className="w-full h-1.5 rounded-lg appearance-none bg-slate-200 accent-teal-700 cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>AO: {vAo}V</span>
                    <span className={doHigh ? 'text-red-600 font-bold' : 'text-slate-500'}>
                      DO: {doHigh ? 'HIGH' : 'LOW'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {comp.type === 'sensor_tmp36' && (() => {
              const temp = Math.max(0, Math.min(120, Number(comp.props.temperature ?? 25)));
              const vOut = Math.min(5, 0.5 + 0.01 * temp).toFixed(2);
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Thermometer
                        className="w-3.5 h-3.5 transition-colors"
                        style={{ color: temp < 25 ? '#2563eb' : temp < 60 ? '#16a34a' : '#ef4444' }}
                      />
                      Temperature
                    </span>
                    <span className="font-mono font-semibold text-slate-900">{temp}°C</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="120"
                    value={temp}
                    onChange={(e) => updateComponentProp(comp.id, 'temperature', Number(e.target.value))}
                    className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: 'linear-gradient(to right, #3b82f6, #22c55e, #f59e0b, #ef4444)',
                    }}
                  />
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>0°C</span>
                    <span>VOUT: {vOut}V</span>
                    <span>120°C</span>
                  </div>
                </div>
              );
            })()}
          </div>
        );
      })()}

      {/* Lock reason toast when editing is attempted during simulation */}
      {lockNotice && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium px-3.5 py-2 rounded-full shadow-pill select-none pointer-events-none">
          <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>{lockNotice}</span>
        </div>
      )}

      {/* Flat simulation status pill (bottom-left) */}
      <div className="absolute bottom-3.5 left-3.5 flex items-center gap-2 bg-white border border-slate-200 rounded-md px-3 py-1.5 text-[11px] text-slate-700 select-none">
        <span
          className={`w-2 h-2 rounded-full transition-colors ${
            isSimulating ? 'bg-teal-600 ring-4 ring-teal-600/15' : 'bg-slate-300'
          }`}
        />
        <span className="font-semibold tracking-tight">
          {isSimulating ? `Running • ${simulation.time.toFixed(1)}s` : 'Stopped'}
        </span>
        {isSimulating && (
          <>
            <span className="text-slate-300">|</span>
            <span className="text-amber-700 font-medium">Circuit locked</span>
          </>
        )}
        {hoveredPin && (
          <>
            <span className="text-slate-300">|</span>
            <span className="font-mono font-medium text-teal-800">{hoveredPin.label}</span>
          </>
        )}
        {pendingWireFrom && (
          <>
            <span className="text-slate-300">|</span>
            <span className="text-amber-700 font-medium">
              Click canvas for waypoint • pin to finish • Esc/Right-click cancel
            </span>
          </>
        )}
      </div>

      {/* Flat zoom controls (bottom-right) */}
      <div className="absolute bottom-3.5 right-3.5 flex items-center bg-white border border-slate-200 rounded-md overflow-hidden select-none">
        <button
          type="button"
          onClick={() => setZoom(zoom - 0.15)}
          title="Zoom out"
          className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border-r border-slate-200/80 transition-colors"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="px-2.5 text-[11px] font-mono font-medium text-slate-700">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom(zoom + 0.15)}
          title="Zoom in"
          className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border-l border-slate-200/80 transition-colors"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToView}
          title="Fit circuit to view"
          className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border-l border-slate-200/80 transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
