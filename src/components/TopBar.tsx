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
  PanelLeftOpen,
  PanelLeftClose,
  Cpu,
  ChevronDown,
  Code2,
  X,
  FolderOpen,
  FilePlus2,
  Save,
  Wand2,
} from 'lucide-react';
import { PRESETS } from '../data/presets';
import { useCircuitStore } from '../store/useCircuitStore';
import { downloadJsonProject, exportSvgFile } from '../utils/export';
import { clearActiveFileHandle, openProjectFromDisk, saveProjectToDisk } from '../utils/fileSystem';
import { unlockAudio } from '../utils/sound';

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
  const paletteOpen = useCircuitStore((s) => s.paletteOpen);
  const togglePalette = useCircuitStore((s) => s.togglePalette);
  const assistantOpen = useCircuitStore((s) => s.assistantOpen);
  const toggleAssistant = useCircuitStore((s) => s.toggleAssistant);
  const updateComponentProp = useCircuitStore((s) => s.updateComponentProp);
  const addComponent = useCircuitStore((s) => s.addComponent);
  const loadProject = useCircuitStore((s) => s.loadProject);
  const autoArrangeWires = useCircuitStore((s) => s.autoArrangeWires);

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(projectName);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [resetMenuOpen, setResetMenuOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const activeArduino = components.find(
    (c) => c.type === 'arduino_uno' || c.type === 'arduino_nano',
  );

  const handleNewFile = () => {
    clearActiveFileHandle();
    resetProject(null);
  };

  const handleOpenFile = async () => {
    const result = await openProjectFromDisk();
    if (result) {
      loadProject(result.project);
      setSavedNotice(`Opened ${result.fileName}`);
      setTimeout(() => setSavedNotice(null), 2200);
    }
  };

  const handleSaveFile = async (saveAs = false) => {
    const fileName = await saveProjectToDisk(
      {
        name: projectName,
        components,
        wires,
        updatedAt: Date.now(),
      },
      saveAs,
    );
    if (fileName) {
      setSavedNotice(`Saved ${fileName}`);
      setTimeout(() => setSavedNotice(null), 2200);
    }
  };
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
      {/* Left: Palette toggle + Brand + Editable project name */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => togglePalette()}
          title={paletteOpen ? 'Collapse component palette' : 'Open component palette'}
          className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
        >
          {paletteOpen ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" />
          )}
        </button>
        <div className="flex items-center gap-2 text-teal-700 font-semibold text-sm tracking-tight shrink-0">
          <img
            src="./favicon.png"
            alt="CircuitCraft"
            className="w-7 h-7 rounded-lg object-cover shadow-subtle border border-slate-200/80"
          />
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
          onClick={() => {
            unlockAudio();
            toggleSimulation();
          }}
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

        <button
          type="button"
          onClick={() => setCodeModalOpen(true)}
          title="Open Arduino / C++ Code Editor"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 hover:text-teal-800 hover:bg-teal-50/60 border border-slate-200 hover:border-teal-300 shadow-subtle transition-all active:scale-[0.98]"
        >
          <Code2 className="w-3.5 h-3.5 text-teal-700" />
          <span>Code</span>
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

        <button
          type="button"
          onClick={handleNewFile}
          title="Create a new empty project"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">New</span>
        </button>
        <button
          type="button"
          onClick={() => void handleOpenFile()}
          title="Open project file from disk"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Open</span>
        </button>
        <button
          type="button"
          onClick={() => void handleSaveFile(false)}
          title="Save project directly to disk (Ctrl+S)"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-teal-800 bg-teal-50/70 hover:bg-teal-100/80 border border-teal-200 transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">{savedNotice ? 'Saved' : 'Save'}</span>
        </button>

        <div className="w-px h-5 bg-slate-200 mx-1" />

        {/* Auto-Arrange Wires */}
        <button
          type="button"
          onClick={autoArrangeWires}
          disabled={wires.length === 0}
          title="Auto-arrange all wires cleanly around components (90° Manhattan routing)"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-teal-800 bg-white hover:bg-teal-50/70 border border-slate-200 hover:border-teal-300 disabled:opacity-40 disabled:hover:bg-white transition-colors"
        >
          <Wand2 className="w-3.5 h-3.5 text-teal-700" />
          <span className="hidden md:inline">Auto-Arrange</span>
        </button>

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

      {/* Code Editor Modal */}
      {codeModalOpen && (
        <div className="fixed inset-0 bg-slate-900/20 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden flex flex-col max-h-[82vh]">
            <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Code2 className="w-4 h-4 text-teal-700" />
                <span>
                  Code{activeArduino ? ` — ${activeArduino.label} (${activeArduino.type === 'arduino_nano' ? 'Nano' : 'Uno R3'})` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCodeModalOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeArduino ? (
              <>
                <textarea
                  value={String(activeArduino.props.code ?? '')}
                  onChange={(e) => updateComponentProp(activeArduino.id, 'code', e.target.value)}
                  spellCheck={false}
                  className="flex-1 min-h-[300px] p-3 font-mono text-xs text-slate-800 bg-white outline-none resize-none leading-relaxed"
                />
                <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Supports pinMode, digitalWrite, digitalRead, analogRead, analogWrite, delay.</span>
                  <button
                    type="button"
                    onClick={() => setCodeModalOpen(false)}
                    className="px-3 py-1 rounded bg-teal-700 text-white font-medium hover:bg-teal-800"
                  >
                    Done
                  </button>
                </div>
              </>
            ) : (
              <div className="p-6 text-center space-y-3">
                <p className="text-xs text-slate-600">
                  No Arduino board on the canvas yet. Add one to edit and run Arduino/C++ code.
                </p>
                <button
                  type="button"
                  onClick={() => addComponent('arduino_uno', 260, 220)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  Add Arduino Uno
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
