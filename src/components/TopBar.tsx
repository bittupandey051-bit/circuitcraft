import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Square,
  Undo2,
  Redo2,
  RotateCcw,
  Download,
  Monitor,
  MonitorOff,
  PanelRightOpen,
  PanelRightClose,
  Cpu,
  ChevronDown,
} from 'lucide-react';
import { PRESETS } from '../data/presets';
import { useCircuitStore } from '../store/useCircuitStore';
import { downloadJsonProject, exportSvgFile } from '../utils/export';

interface TopBarProps {
  svgRef: React.RefObject<SVGSVGElement>;
  onToggleScreenShare: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ svgRef, onToggleScreenShare }) => {
  const projectName = useCircuitStore((s) => s.projectName);
  const setProjectName = useCircuitStore((s) => s.setProjectName);
  const components = useCircuitStore((s) => s.components);
  const wires = useCircuitStore((s) => s.wires);
  const isSimulating = useCircuitStore((s) => s.isSimulating);
  const toggleSimulation = useCircuitStore((s) => s.toggleSimulation);
  const undo = useCircuitStore((s) => s.undo);
  const redo = useCircuitStore((s) => s.redo);
  const canUndo = useCircuitStore((s) => s.history.length > 0);
  const canRedo = useCircuitStore((s) => s.future.length > 0);
  const resetProject = useCircuitStore((s) => s.resetProject);
  const isSharingScreen = useCircuitStore((s) => s.isSharingScreen);
  const assistantOpen = useCircuitStore((s) => s.assistantOpen);
  const toggleAssistant = useCircuitStore((s) => s.toggleAssistant);

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(projectName);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [resetMenuOpen, setResetMenuOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(projectName);
  }, [projectName]);

  useEffect(() => {
    if (editingName) nameInputRef.current?.select();
  }, [editingName]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
      if (resetRef.current && !resetRef.current.contains(e.target as Node)) {
        setResetMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const commitName = () => {
    const trimmed = draftName.trim();
    if (trimmed) setProjectName(trimmed);
    else setDraftName(projectName);
    setEditingName(false);
  };

  return (
    <header className="h-[52px] shrink-0 bg-white border-b border-slate-200 px-3.5 flex items-center justify-between gap-3 select-none z-20 shadow-subtle">
      {/* Left: Brand + Editable project name */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 text-teal-700 font-semibold text-sm tracking-tight shrink-0">
          <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200/80 flex items-center justify-center shadow-subtle">
            <Cpu className="w-4 h-4 text-teal-700" />
          </div>
          <span className="hidden sm:inline text-slate-900 font-semibold">CircuitCraft</span>
        </div>

        <span className="text-slate-300">/</span>

        {editingName ? (
          <input
            ref={nameInputRef}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName();
              if (e.key === 'Escape') {
                setDraftName(projectName);
                setEditingName(false);
              }
            }}
            className="text-sm font-medium text-slate-900 bg-slate-50 border border-teal-600 rounded-md px-2 py-0.5 outline-none w-56 ring-2 ring-teal-600/15"
            aria-label="Project name"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditingName(true)}
            title="Click to rename project"
            className="text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-md px-2 py-1 truncate max-w-[220px] sm:max-w-[280px] transition-colors"
          >
            {projectName}
          </button>
        )}
      </div>

      {/* Center: Primary Start/Stop Simulation toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleSimulation}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold border shadow-subtle transition-all active:scale-[0.98] ${
            isSimulating
              ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700'
              : 'bg-teal-700 hover:bg-teal-800 text-white border-teal-800'
          }`}
        >
          {isSimulating ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop Simulation</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Simulation</span>
            </>
          )}
        </button>
      </div>

      {/* Right: Undo/Redo, Reset, Export, Share Screen, Assistant toggle */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-200 mx-1" />

        {/* Reset menu */}
        <div className="relative" ref={resetRef}>
          <button
            type="button"
            onClick={() => setResetMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          {resetMenuOpen && (
            <div className="absolute right-0 mt-1 w-56 bg-white border border-slate-200 rounded-md py-1 z-30">
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Load Example
              </div>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    resetProject(preset);
                    setResetMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <div className="font-medium text-slate-800">{preset.name}</div>
                </button>
              ))}
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                onClick={() => {
                  resetProject(null);
                  setResetMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 transition-colors"
              >
                Clear Canvas
              </button>
            </div>
          )}
        </div>

        {/* Export menu */}
        <div className="relative" ref={exportRef}>
          <button
            type="button"
            onClick={() => setExportMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Export</span>
          </button>
          {exportMenuOpen && (
            <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-md py-1 z-30">
              <button
                type="button"
                onClick={() => {
                  downloadJsonProject({
                    name: projectName,
                    components,
                    wires,
                    updatedAt: Date.now(),
                  });
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
              >
                Project JSON (.json)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportSvgFile(svgRef.current, projectName);
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
              >
                Schematic SVG (.svg)
              </button>
            </div>
          )}
        </div>

        {/* Share Screen */}
        <button
          type="button"
          onClick={onToggleScreenShare}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
            isSharingScreen
              ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title="Share screen via browser Screen Capture API"
        >
          {isSharingScreen ? (
            <>
              <MonitorOff className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Stop Share</span>
            </>
          ) : (
            <>
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Share Screen</span>
            </>
          )}
        </button>

        {/* Assistant drawer toggle */}
        <button
          type="button"
          onClick={() => toggleAssistant()}
          title={assistantOpen ? 'Collapse assistant' : 'Open assistant'}
          className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          {assistantOpen ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRightOpen className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
};
