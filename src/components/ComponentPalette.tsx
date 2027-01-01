import React, { useMemo, useState } from 'react';
import {
  Search,
  MousePointer2,
  Cable,
  Battery,
  Minus,
  Zap,
  Lightbulb,
  ToggleRight,
  Cpu,
  Radio,
  Volume2,
  Grid3x3,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  COMPONENT_LIST,
} from '../data/components';
import { useCircuitStore } from '../store/useCircuitStore';
import { ComponentCategory, ComponentType, WIRE_COLORS } from '../types/circuit';
import { ComponentThumbnail } from './ComponentSvg';

function CategoryIcon({ category }: { category: ComponentCategory }) {
  const cls = 'w-3.5 h-3.5 text-slate-400';
  switch (category) {
    case 'sources':
      return <Battery className={cls} />;
    case 'passive':
      return <Minus className={cls} />;
    case 'diodes':
      return <Lightbulb className={cls} />;
    case 'controls':
      return <ToggleRight className={cls} />;
    case 'active':
      return <Cpu className={cls} />;
    case 'transistors':
      return <Zap className={cls} />;
    case 'sensors':
      return <Radio className={cls} />;
    case 'outputs':
      return <Volume2 className={cls} />;
    case 'prototyping':
      return <Grid3x3 className={cls} />;
    default:
      return <Zap className={cls} />;
  }
}

export const ComponentPalette: React.FC = () => {
  const activeTool = useCircuitStore((s) => s.activeTool);
  const setActiveTool = useCircuitStore((s) => s.setActiveTool);
  const wireColor = useCircuitStore((s) => s.wireColor);
  const setWireColor = useCircuitStore((s) => s.setWireColor);
  const addComponent = useCircuitStore((s) => s.addComponent);
  const isSimulating = useCircuitStore((s) => s.isSimulating);
  const pan = useCircuitStore((s) => s.pan);
  const zoom = useCircuitStore((s) => s.zoom);
  const paletteOpen = useCircuitStore((s) => s.paletteOpen);

  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Partial<Record<ComponentCategory, boolean>>>({});

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map: Partial<Record<ComponentCategory, typeof COMPONENT_LIST>> = {};
    for (const cat of CATEGORY_ORDER) {
      const items = COMPONENT_LIST.filter(
        (c) =>
          c.category === cat &&
          (!q ||
            c.name.toLowerCase().includes(q) ||
            c.shortName.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q)),
      );
      if (items.length > 0) map[cat] = items;
    }
    return map;
  }, [query]);

  const handleDragStart = (e: React.DragEvent, type: ComponentType) => {
    e.dataTransfer.setData('application/circuitcraft-component', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleQuickAdd = (type: ComponentType) => {
    const jitter = () => Math.floor((Math.random() - 0.5) * 48);
    const x = (360 - pan.x) / zoom + jitter();
    const y = (240 - pan.y) / zoom + jitter();
    addComponent(type, x, y);
  };

  if (!paletteOpen) return null;

  return (
    <aside className="w-[244px] shrink-0 bg-[#F8FAFC] border-r border-slate-200 flex flex-col h-full select-none">
      {/* Tool Switcher + Wire Colors */}
      <div className="p-3 border-b border-slate-200 bg-white space-y-2.5">
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100/90 rounded-lg border border-slate-200/70">
          <button
            type="button"
            onClick={() => setActiveTool('select')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTool === 'select'
                ? 'bg-white text-slate-900 shadow-subtle border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
            Select
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('wire')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTool === 'wire'
                ? 'bg-white text-teal-800 shadow-subtle border border-teal-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            Wire
          </button>
        </div>

        {/* Wire color swatches */}
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-medium text-slate-500">Wire Color</span>
          <div className="flex items-center gap-1.5">
            {WIRE_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.name}
                onClick={() => setWireColor(c.value)}
                className={`w-4 h-4 rounded-full border transition-all ${
                  wireColor === c.value
                    ? 'scale-110 ring-2 ring-offset-1 ring-teal-600 border-white shadow-subtle'
                    : 'border-slate-300/90 hover:scale-105'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-2.5 border-b border-slate-200/80 bg-[#F8FAFC]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg shadow-subtle outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10 text-slate-800 placeholder:text-slate-400 transition-all"
          />
        </div>
      </div>

      {/* Realistic 2-column Visual Component Cards */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3">
        {CATEGORY_ORDER.map((category) => {
          const items = grouped[category];
          if (!items) return null;
          const isCollapsed = Boolean(collapsed[category]) && !query;
          return (
            <div key={category}>
              <button
                type="button"
                onClick={() =>
                  setCollapsed((prev) => ({ ...prev, [category]: !prev[category] }))
                }
                className="w-full flex items-center justify-between px-1.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-800 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <CategoryIcon category={category} />
                  {CATEGORY_LABELS[category]}
                </span>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {!isCollapsed && (
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  {items.map((comp) => (
                    <button
                      key={comp.type}
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, comp.type)}
                      onClick={() => handleQuickAdd(comp.type)}
                      title={`${comp.description} (${comp.pins.length} pins)`}
                      className="group relative flex flex-col items-center justify-between p-2 rounded-md bg-white border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 transition-colors cursor-grab active:cursor-grabbing"
                    >
                      {/* Subtle hover-only pin count badge */}
                      <span className="absolute top-1.5 right-1.5 text-[9px] font-mono font-medium text-slate-500 bg-slate-100 px-1 py-0.25 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                        {comp.pins.length}p
                      </span>

                      <div className="w-full h-12 flex items-center justify-center">
                        <ComponentThumbnail
                          type={comp.type}
                          className="w-full h-full max-w-[78px] max-h-[46px] transition-transform duration-150 group-hover:scale-105"
                        />
                      </div>

                      <span className="mt-1 text-[10.5px] font-medium text-slate-700 group-hover:text-teal-900 leading-tight text-center truncate w-full">
                        {comp.shortName}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-3 py-2 border-t border-slate-200 bg-white text-[10.5px] text-slate-500 flex items-center justify-between">
        <span className={isSimulating ? 'text-amber-700 font-medium' : ''}>
          {isSimulating ? 'Stop sim to edit circuit' : 'Drag or click to place'}
        </span>
        <span className="font-mono text-[10px] text-slate-400">W · Wire</span>
      </div>
    </aside>
  );
};
