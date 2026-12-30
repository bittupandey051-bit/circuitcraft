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

function CategoryIcon({ category }: { category: ComponentCategory }) {
  const cls = 'w-3.5 h-3.5 text-slate-500';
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
  const pan = useCircuitStore((s) => s.pan);
  const zoom = useCircuitStore((s) => s.zoom);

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

  return (
    <aside className="w-60 shrink-0 bg-slate-50 border-r border-slate-200 flex flex-col h-full select-none">
      {/* Tool Switcher */}
      <div className="p-2.5 border-b border-slate-200 bg-white space-y-2">
        <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setActiveTool('select')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-medium transition-colors ${
              activeTool === 'select'
                ? 'bg-white text-slate-900 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
            Select
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('wire')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-medium transition-colors ${
              activeTool === 'wire'
                ? 'bg-white text-teal-800 border border-teal-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            Wire
          </button>
        </div>

        {/* Wire color picker */}
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-medium text-slate-500">Wire Color</span>
          <div className="flex items-center gap-1.5">
            {WIRE_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.name}
                onClick={() => setWireColor(c.value)}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  wireColor === c.value
                    ? 'scale-110 ring-2 ring-offset-1 ring-teal-600 border-white'
                    : 'border-slate-300'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="p-2.5 border-b border-slate-200 bg-slate-50">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md outline-none focus:border-teal-600 text-slate-800 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Component List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-2">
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
                className="w-full flex items-center justify-between px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <CategoryIcon category={category} />
                  {CATEGORY_LABELS[category]}
                </span>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!isCollapsed && (
                <div className="grid grid-cols-2 gap-1.5 mt-1">
                  {items.map((comp) => (
                    <button
                      key={comp.type}
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, comp.type)}
                      onClick={() => handleQuickAdd(comp.type)}
                      title={`${comp.description} (Drag or click to add)`}
                      className="flex flex-col items-start p-2 rounded-md bg-white border border-slate-200 hover:border-teal-600 hover:bg-teal-50/40 text-left transition-colors cursor-grab active:cursor-grabbing"
                    >
                      <span className="text-[11px] font-semibold text-slate-800 leading-tight">
                        {comp.shortName}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5 leading-tight line-clamp-1">
                        {comp.pins.length} pins
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-3 py-2 border-t border-slate-200 bg-white text-[10px] text-slate-500">
        Drag to canvas or click to add. Click pins to wire.
      </div>
    </aside>
  );
};
