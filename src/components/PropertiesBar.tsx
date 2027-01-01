import React, { useState } from 'react';
import { RotateCw, Trash2, Code2, X } from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/components';
import { useCircuitStore } from '../store/useCircuitStore';
import { WIRE_COLORS } from '../types/circuit';

export const PropertiesBar: React.FC = () => {
  const selection = useCircuitStore((s) => s.selection);
  const components = useCircuitStore((s) => s.components);
  const wires = useCircuitStore((s) => s.wires);
  const simulation = useCircuitStore((s) => s.simulation);
  const isSimulating = useCircuitStore((s) => s.isSimulating);

  const rotateSelected = useCircuitStore((s) => s.rotateSelected);
  const deleteSelected = useCircuitStore((s) => s.deleteSelected);
  const updateComponentProp = useCircuitStore((s) => s.updateComponentProp);
  const updateComponentLabel = useCircuitStore((s) => s.updateComponentLabel);
  const updateSelectedWireColor = useCircuitStore((s) => s.updateSelectedWireColor);

  const [codeEditorOpen, setCodeEditorOpen] = useState(false);

  const selectedComp = selection.componentId
    ? components.find((c) => c.id === selection.componentId)
    : undefined;
  const selectedWire = selection.wireId
    ? wires.find((w) => w.id === selection.wireId)
    : undefined;

  if (!selectedComp && !selectedWire) return null;

  if (selectedWire) {
    return (
      <div className="h-10 shrink-0 bg-slate-50 border-b border-slate-200 px-3 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slate-800">Wire</span>
          <div className="flex items-center gap-1.5">
            {WIRE_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.name}
                onClick={() => updateSelectedWireColor(c.value)}
                className={`w-4 h-4 rounded-full border ${
                  selectedWire.color === c.value
                    ? 'ring-2 ring-offset-1 ring-teal-600 border-white'
                    : 'border-slate-300'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={deleteSelected}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-red-600 hover:bg-red-50 font-medium"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>
    );
  }

  if (!selectedComp) return null;
  const def = COMPONENT_CATALOG[selectedComp.type];
  const simState = simulation.componentStates[selectedComp.id];

  return (
    <>
      <div className="h-10 shrink-0 bg-slate-50 border-b border-slate-200 px-3 flex items-center justify-between gap-3 text-xs overflow-x-auto">
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-semibold text-slate-800">{def.shortName}</span>

          <label className="inline-flex items-center gap-1 text-slate-600">
            <span>ID</span>
            <input
              type="text"
              value={selectedComp.label}
              onChange={(e) => updateComponentLabel(selectedComp.id, e.target.value)}
              className="w-14 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none focus:border-teal-600"
            />
          </label>

          {selectedComp.props.voltage !== undefined && (
            <label className="inline-flex items-center gap-1 text-slate-600">
              <span>V</span>
              <input
                type="number"
                step="0.5"
                min="1"
                max="24"
                value={Number(selectedComp.props.voltage)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'voltage', Number(e.target.value))}
                className="w-16 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none focus:border-teal-600"
              />
            </label>
          )}

          {selectedComp.type === 'resistor' && (
            <label className="inline-flex items-center gap-1 text-slate-600">
              <span>Ω</span>
              <input
                type="number"
                step="10"
                min="1"
                max="1000000"
                value={Number(selectedComp.props.resistance)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'resistance', Math.max(1, Number(e.target.value)))}
                className="w-20 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none focus:border-teal-600"
              />
            </label>
          )}

          {selectedComp.type === 'capacitor' && (
            <label className="inline-flex items-center gap-1 text-slate-600">
              <span>µF</span>
              <input
                type="number"
                step="10"
                min="1"
                max="10000"
                value={Number(selectedComp.props.capacitance)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'capacitance', Math.max(1, Number(e.target.value)))}
                className="w-20 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none focus:border-teal-600"
              />
            </label>
          )}

          {selectedComp.type === 'inductor' && (
            <label className="inline-flex items-center gap-1 text-slate-600">
              <span>mH</span>
              <input
                type="number"
                step="10"
                min="1"
                max="10000"
                value={Number(selectedComp.props.inductance)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'inductance', Math.max(1, Number(e.target.value)))}
                className="w-20 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none focus:border-teal-600"
              />
            </label>
          )}

          {selectedComp.type === 'potentiometer' && (
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>Knob</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Number(selectedComp.props.position ?? 50)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'position', Number(e.target.value))}
                className="w-24 accent-teal-700"
              />
              <span className="font-mono text-slate-800">{Number(selectedComp.props.position ?? 50)}%</span>
            </label>
          )}

          {selectedComp.type === 'sensor_ldr' && (
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>Light</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Number(selectedComp.props.lightLevel ?? 65)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'lightLevel', Number(e.target.value))}
                className="w-24 accent-teal-700"
              />
              <span className="font-mono text-slate-800">{Number(selectedComp.props.lightLevel ?? 65)}%</span>
            </label>
          )}

          {selectedComp.type === 'sensor_tmp36' && (
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>°C</span>
              <input
                type="range"
                min="-20"
                max="100"
                value={Number(selectedComp.props.temperature ?? 25)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'temperature', Number(e.target.value))}
                className="w-24 accent-teal-700"
              />
              <span className="font-mono text-slate-800">{Number(selectedComp.props.temperature ?? 25)}°C</span>
            </label>
          )}

          {selectedComp.type === 'sensor_ultrasonic' && (
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>cm</span>
              <input
                type="range"
                min="2"
                max="400"
                value={Number(selectedComp.props.distanceCm ?? 42)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'distanceCm', Number(e.target.value))}
                className="w-24 accent-teal-700"
              />
              <span className="font-mono text-slate-800">{Number(selectedComp.props.distanceCm ?? 42)}cm</span>
            </label>
          )}

          {selectedComp.type === 'switch_slide' && (
            <button
              type="button"
              onClick={() => updateComponentProp(selectedComp.id, 'closed', !Boolean(selectedComp.props.closed))}
              className={`px-2 py-0.5 rounded font-semibold border transition-colors ${
                Boolean(selectedComp.props.closed)
                  ? 'bg-teal-700 text-white border-teal-800 hover:bg-teal-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {Boolean(selectedComp.props.closed) ? 'Switch: ON' : 'Switch: OFF'}
            </button>
          )}

          {selectedComp.type === 'push_button' && (
            <button
              type="button"
              onClick={() => updateComponentProp(selectedComp.id, 'pressed', !Boolean(selectedComp.props.pressed))}
              className={`px-2 py-0.5 rounded font-semibold border transition-colors ${
                Boolean(selectedComp.props.pressed)
                  ? 'bg-teal-700 text-white border-teal-800 hover:bg-teal-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {Boolean(selectedComp.props.pressed) ? 'Pressed' : 'Press'}
            </button>
          )}

          {selectedComp.type === 'buzzer' && (
            <>
              <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedComp.props.soundEnabled !== false}
                  onChange={(e) => updateComponentProp(selectedComp.id, 'soundEnabled', e.target.checked)}
                  className="accent-teal-700"
                />
                <span>Audio</span>
              </label>
              <label className="inline-flex items-center gap-1 text-slate-600">
                <span>Hz</span>
                <input
                  type="number"
                  step="20"
                  min="120"
                  max="4000"
                  value={Number(selectedComp.props.frequency ?? 880)}
                  onChange={(e) => updateComponentProp(selectedComp.id, 'frequency', Math.max(120, Math.min(4000, Number(e.target.value))))}
                  className="w-16 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none focus:border-teal-600"
                />
              </label>
            </>
          )}

          {(selectedComp.type === 'arduino_uno' || selectedComp.type === 'arduino_nano') && (
            <button
              type="button"
              onClick={() => setCodeEditorOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 font-medium"
            >
              <Code2 className="w-3.5 h-3.5" />
              Edit Sketch
            </button>
          )}

          {selectedComp.type === 'power_rail' && (
            <select
              value={String(selectedComp.props.railMode ?? '5V')}
              onChange={(e) => updateComponentProp(selectedComp.id, 'railMode', e.target.value)}
              className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none"
            >
              <option value="5V">+5V</option>
              <option value="3.3V">+3.3V</option>
              <option value="GND">GND</option>
            </select>
          )}

          {selectedComp.type === 'multimeter' && (
            <select
              value={String(selectedComp.props.mode ?? 'V')}
              onChange={(e) => updateComponentProp(selectedComp.id, 'mode', e.target.value)}
              className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900 outline-none"
            >
              <option value="V">Voltage (V)</option>
              <option value="A">Current (mA)</option>
              <option value="R">Resistance (Ω)</option>
            </select>
          )}

          {selectedComp.type === 'servo_sg90' && (
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>Angle</span>
              <input
                type="range"
                min="0"
                max="180"
                value={Number(selectedComp.props.angle ?? 90)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'angle', Number(e.target.value))}
                className="w-24 accent-teal-700"
              />
              <span className="font-mono text-slate-800">{Number(selectedComp.props.angle ?? 90)}°</span>
            </label>
          )}

          {selectedComp.type === 'sensor_soil' && (
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>Moisture</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Number(selectedComp.props.moisture ?? 55)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'moisture', Number(e.target.value))}
                className="w-24 accent-teal-700"
              />
              <span className="font-mono text-slate-800">{Number(selectedComp.props.moisture ?? 55)}%</span>
            </label>
          )}

          {selectedComp.type === 'sensor_flex' && (
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>Bend</span>
              <input
                type="range"
                min="0"
                max="180"
                value={Number(selectedComp.props.bend ?? 20)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'bend', Number(e.target.value))}
                className="w-24 accent-teal-700"
              />
              <span className="font-mono text-slate-800">{Number(selectedComp.props.bend ?? 20)}°</span>
            </label>
          )}

          {selectedComp.type === 'seven_segment' && (
            <label className="inline-flex items-center gap-1 text-slate-600">
              <span>Digit</span>
              <input
                type="number"
                min="0"
                max="9"
                value={Number(selectedComp.props.digit ?? 8)}
                onChange={(e) => updateComponentProp(selectedComp.id, 'digit', Math.max(0, Math.min(9, Number(e.target.value))))}
                className="w-12 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900"
              />
            </label>
          )}

          {selectedComp.type === 'lcd_16x2' && (
            <>
              <input
                type="text"
                maxLength={16}
                value={String(selectedComp.props.line1 ?? '')}
                onChange={(e) => updateComponentProp(selectedComp.id, 'line1', e.target.value)}
                placeholder="Line 1"
                className="w-28 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900"
              />
              <input
                type="text"
                maxLength={16}
                value={String(selectedComp.props.line2 ?? '')}
                onChange={(e) => updateComponentProp(selectedComp.id, 'line2', e.target.value)}
                placeholder="Line 2"
                className="w-28 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900"
              />
            </>
          )}

          {isSimulating && simState && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200 font-mono text-[11px] text-slate-600">
              <span>{simState.voltageDrop.toFixed(2)}V</span>
              <span>{simState.currentMa.toFixed(1)}mA</span>
              {simState.warning && (
                <span className="text-amber-700 font-sans font-semibold">{simState.warning}</span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={rotateSelected}
            title="Rotate 90° (R)"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-700 hover:bg-slate-200/70"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Rotate</span>
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            title="Delete (Del)"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-red-600 hover:bg-red-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Lightweight inline modal for Arduino sketch editing */}
      {codeEditorOpen && (selectedComp.type === 'arduino_uno' || selectedComp.type === 'arduino_nano') && (
        <div className="fixed inset-0 bg-slate-900/20 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Code2 className="w-4 h-4 text-teal-700" />
                <span>Arduino Sketch ({selectedComp.label})</span>
              </div>
              <button
                type="button"
                onClick={() => setCodeEditorOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={String(selectedComp.props.code ?? '')}
              onChange={(e) => updateComponentProp(selectedComp.id, 'code', e.target.value)}
              spellCheck={false}
              className="flex-1 min-h-[280px] p-3 font-mono text-xs text-slate-800 bg-white outline-none resize-none leading-relaxed"
            />
            <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
              <span>Supports pinMode, digitalWrite, digitalRead, analogRead, analogWrite, delay.</span>
              <button
                type="button"
                onClick={() => setCodeEditorOpen(false)}
                className="px-3 py-1 rounded bg-teal-700 text-white font-medium hover:bg-teal-800"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
