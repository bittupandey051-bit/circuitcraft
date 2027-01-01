import React from 'react';
import { BREADBOARD_FULL_COLS, BREADBOARD_PITCH, COMPONENT_CATALOG } from '../data/components';
import { CircuitComponent, ComponentSimulationState } from '../types/circuit';

interface ExtraSvgProps {
  component: CircuitComponent;
  simState?: ComponentSimulationState;
  isSimulating: boolean;
  onInteractiveClick?: () => void;
}

export const ExtraComponentSvg: React.FC<ExtraSvgProps> = ({
  component,
  simState,
  isSimulating,
  onInteractiveClick,
}) => {
  const def = COMPONENT_CATALOG[component.type];
  const gid = component.id.replace(/[^a-zA-Z0-9_-]/g, '');

  switch (component.type) {
    case 'battery_aa_single':
      return (
        <g>
          <rect x="0" y="14" width="6" height="8" rx="1" fill="#94a3b8" />
          <rect x="5" y="4" width="76" height="28" rx="4" fill="#0f766e" stroke="#0f172a" strokeWidth="1.1" />
          <rect x="61" y="4" width="20" height="28" rx="2" fill="#d97706" />
          <rect x="81" y="12" width="7" height="12" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.9" />
          <text x="34" y="21" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#f0fdfa">1.5V AA</text>
          <text x="71" y="21" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">+</text>
          <text x="12" y="21" textAnchor="middle" fontSize="10" fontWeight="800" fill="#e2e8f0">−</text>
        </g>
      );

    case 'battery_aa_4x':
      return (
        <g>
          <rect x="0" y="4" width="96" height="76" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(5, ${8 + i * 17.5})`}>
              <rect x="0" y="0" width="84" height="14.5" rx="2.5" fill="#0f766e" />
              <rect x={i % 2 === 0 ? 68 : 0} y="0" width="16" height="14.5" rx="2" fill="#d97706" />
              <text x="42" y="10.2" textAnchor="middle" fontSize="7" fontWeight="700" fill="#f0fdfa">1.5V AA</text>
            </g>
          ))}
          <line x1="96" y1="28" x2="104" y2="28" stroke="#dc2626" strokeWidth="2.8" />
          <line x1="96" y1="56" x2="104" y2="56" stroke="#0f172a" strokeWidth="2.8" />
        </g>
      );

    case 'battery_coin':
      return (
        <g>
          <defs>
            <radialGradient id={`coin-${gid}`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </radialGradient>
          </defs>
          <line x1="0" y1="28" x2="8" y2="28" stroke="#64748b" strokeWidth="2.5" />
          <line x1="48" y1="28" x2="56" y2="28" stroke="#dc2626" strokeWidth="2.5" />
          <circle cx="28" cy="28" r="22" fill={`url(#coin-${gid})`} stroke="#475569" strokeWidth="1.2" />
          <circle cx="28" cy="28" r="18" fill="none" stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="2 2" />
          <text x="28" y="26" textAnchor="middle" fontSize="8" fontWeight="700" fill="#334155">CR2032</text>
          <text x="28" y="35" textAnchor="middle" fontSize="7" fontWeight="600" fill="#475569">3V +</text>
        </g>
      );

    case 'power_rail': {
      const mode = String(component.props.railMode ?? '5V');
      const color = mode === 'GND' ? '#1e293b' : mode === '3.3V' ? '#d97706' : '#dc2626';
      return (
        <g>
          <line x1="28" y1="30" x2="28" y2="44" stroke={color} strokeWidth="2.6" />
          <rect x="6" y="6" width="44" height="24" rx="5" fill={color} stroke="#0f172a" strokeWidth="1" />
          <text x="28" y="21" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff" fontFamily="monospace">
            {mode === 'GND' ? 'GND' : `+${mode}`}
          </text>
        </g>
      );
    }

    case 'trimpot': {
      const pos = Number(component.props.position ?? 50);
      const angle = -135 + (pos / 100) * 270;
      return (
        <g>
          <rect x="10.8" y="38" width="2.4" height="14" fill="#94a3b8" />
          <rect x="22.8" y="38" width="2.4" height="14" fill="#94a3b8" />
          <rect x="34.8" y="38" width="2.4" height="14" fill="#94a3b8" />
          <rect x="4" y="4" width="40" height="36" rx="4" fill="#0284c7" stroke="#075985" strokeWidth="1.2" />
          <circle cx="24" cy="22" r="12" fill="#f8fafc" stroke="#334155" strokeWidth="1" />
          <g transform={`rotate(${angle}, 24, 22)`}>
            <line x1="24" y1="12" x2="24" y2="32" stroke="#475569" strokeWidth="3" />
            <line x1="16" y1="22" x2="32" y2="22" stroke="#475569" strokeWidth="1.5" />
          </g>
        </g>
      );
    }

    case 'capacitor_ceramic': {
      const nf = Math.round(Number(component.props.capacitance ?? 0.1) * 1000);
      return (
        <g>
          <rect x="14.6" y="32" width="2.8" height="20" fill="#94a3b8" />
          <rect x="30.6" y="32" width="2.8" height="20" fill="#94a3b8" />
          <ellipse cx="24" cy="20" rx="14" ry="15" fill="#f59e0b" stroke="#b45309" strokeWidth="1.1" />
          <ellipse cx="20" cy="14" rx="5" ry="4" fill="#fde68a" opacity="0.55" />
          <text x="24" y="23" textAnchor="middle" fontSize="8" fontWeight="700" fill="#78350f">
            {nf >= 1000 ? `${(nf / 1000).toFixed(1)}µ` : `${nf}n`}
          </text>
        </g>
      );
    }

    case 'led_rgb': {
      const [r, g, b] = isSimulating && simState?.rgb ? simState.rgb : [0, 0, 0];
      const lit = r > 0.05 || g > 0.05 || b > 0.05;
      const fill = lit
        ? `rgb(${Math.round(60 + r * 195)}, ${Math.round(60 + g * 195)}, ${Math.round(60 + b * 195)})`
        : '#f1f5f9';
      return (
        <g>
          <rect x="10.8" y="38" width="2.4" height="26" fill="#94a3b8" />
          <rect x="24.8" y="38" width="2.4" height="26" fill="#cbd5e1" />
          <rect x="38.8" y="38" width="2.4" height="26" fill="#94a3b8" />
          <rect x="50.8" y="38" width="2.4" height="26" fill="#94a3b8" />
          {lit && <circle cx="32" cy="22" r="24" fill={fill} opacity="0.32" />}
          <path d="M 16 36 L 16 20 A 16 14 0 0 1 48 20 L 48 36 Z" fill={fill} stroke="#64748b" strokeWidth="1.2" opacity={lit ? 0.96 : 0.85} />
          <rect x="13" y="34" width="38" height="5" rx="1" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.9" />
          <text x="12" y="55" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#dc2626">R</text>
          <text x="26" y="55" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#334155">−</text>
          <text x="40" y="55" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#16a34a">G</text>
          <text x="52" y="55" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#2563eb">B</text>
        </g>
      );
    }

    case 'seven_segment': {
      const digit = Number(component.props.digit ?? 8);
      const map: Record<number, string> = {
        0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg',
        5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
      };
      const on = (seg: string) => isSimulating && (map[digit] ?? '').includes(seg);
      const segColor = (seg: string) => (on(seg) ? '#ef4444' : '#334155');
      return (
        <g>
          <rect x="4" y="4" width="56" height="76" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
          <rect x="18" y="14" width="24" height="5" rx="2" fill={segColor('a')} />
          <rect x="41" y="18" width="5" height="22" rx="2" fill={segColor('b')} />
          <rect x="41" y="44" width="5" height="22" rx="2" fill={segColor('c')} />
          <rect x="18" y="65" width="24" height="5" rx="2" fill={segColor('d')} />
          <rect x="14" y="44" width="5" height="22" rx="2" fill={segColor('e')} />
          <rect x="14" y="18" width="5" height="22" rx="2" fill={segColor('f')} />
          <rect x="18" y="39.5" width="24" height="5" rx="2" fill={segColor('g')} />
          <circle cx="51" cy="67" r="2.6" fill="#475569" />
        </g>
      );
    }

    case 'dip_switch_4':
    case 'dip_switch_8': {
      const count = component.type === 'dip_switch_4' ? 4 : 8;
      const w = component.type === 'dip_switch_4' ? 72 : 112;
      const bits = String(component.props.bits ?? '1'.repeat(count));
      const pitch = component.type === 'dip_switch_4' ? 16 : 12;
      return (
        <g>
          <rect x="2" y="6" width={w - 4} height="36" rx="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.1" />
          {Array.from({ length: count }).map((_, i) => {
            const x = 12 + i * pitch;
            const isOn = bits[i] === '1';
            return (
              <g key={i}>
                <rect x={x - 3.5} y="14" width="7" height="20" rx="1" fill="#0f172a" />
                <rect x={x - 2.6} y={isOn ? 15.5 : 24.5} width="5.2" height="8" rx="0.8" fill="#f8fafc" />
                <text x={x} y="12" textAnchor="middle" fontSize="5" fontWeight="700" fill="#fef2f2">{i + 1}</text>
              </g>
            );
          })}
        </g>
      );
    }

    case 'relay_5v': {
      const energized = isSimulating && Boolean(simState?.active);
      return (
        <g>
          <rect x="4" y="6" width="72" height="48" rx="4" fill="#0284c7" stroke="#075985" strokeWidth="1.3" />
          <text x="40" y="21" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#ffffff">SRD-05VDC</text>
          <text x="40" y="31" textAnchor="middle" fontSize="6.5" fill="#e0f2fe">SPDT RELAY</text>
          <circle cx="16" cy="44" r="3" fill={energized ? '#4ade80' : '#334155'} />
          <text x="23" y="46.5" fontSize="5.5" fontWeight="700" fill="#e0f2fe">{energized ? 'ON' : 'OFF'}</text>
          <rect x="48" y="37" width="18" height="10" rx="1.5" fill="#0f172a" opacity="0.55" />
          <line x1="50" y1="42" x2="64" y2={energized ? 39 : 45} stroke="#fbbf24" strokeWidth="1.6" />
        </g>
      );
    }

    case 'arduino_nano': {
      const led13 = isSimulating && Boolean(simState?.arduinoLed13);
      return (
        <g>
          <rect x="0" y="0" width="176" height="76" rx="5" fill="#00878F" stroke="#004e54" strokeWidth="1.4" />
          <rect x="-4" y="22" width="24" height="32" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <rect x="74" y="24" width="28" height="28" rx="2" transform="rotate(45 88 38)" fill="#0f172a" stroke="#475569" strokeWidth="0.8" />
          <circle cx="144" cy="38" r="6" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
          <circle cx="144" cy="38" r="3.5" fill="#f8fafc" />
          <circle cx="122" cy="24" r="3" fill={led13 ? '#fbbf24' : '#334155'} />
          <circle cx="122" cy="52" r="3" fill={isSimulating ? '#4ade80' : '#334155'} />
          <text x="48" y="40" textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">NANO</text>
          {def.pins.map((p) => (
            <g key={p.id}>
              <circle cx={p.x} cy={p.y === 0 ? 6 : 70} r="2.8" fill="#eab308" stroke="#0f172a" strokeWidth="0.7" />
              <text x={p.x} y={p.y === 0 ? 17 : 63} textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#ffffff" fontFamily="monospace">
                {p.label}
              </text>
            </g>
          ))}
        </g>
      );
    }

    case 'ic_555':
    case 'ic_l293d':
    case 'ic_74hc595': {
      const w = def.width;
      const h = def.height;
      const title = component.type === 'ic_555' ? 'NE555' : component.type === 'ic_l293d' ? 'L293D' : '74HC595';
      return (
        <g>
          <rect x="4" y="6" width={w - 8} height={h - 12} rx="3" fill="#1e293b" stroke="#020617" strokeWidth="1.2" />
          <path d={`M 4 ${h / 2 - 5} A 5 5 0 0 1 4 ${h / 2 + 5}`} fill="#334155" />
          <text x={w / 2} y={h / 2 + 3} textAnchor="middle" fontSize="10" fontWeight="700" fill="#e2e8f0" fontFamily="monospace">
            {title}
          </text>
          {def.pins.map((p) => (
            <g key={p.id}>
              <rect x={p.x - 2} y={p.y === 0 ? 0 : h - 6} width="4" height="6" fill="#cbd5e1" />
              <text x={p.x} y={p.y === 0 ? 15.5 : h - 9.5} textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#e2e8f0" fontFamily="monospace">
                {p.label}
              </text>
            </g>
          ))}
        </g>
      );
    }

    case 'logic_and':
    case 'logic_or':
    case 'logic_not':
    case 'logic_nand':
    case 'logic_xor': {
      const isOutHigh = isSimulating && Boolean(simState?.active);
      const label =
        component.type === 'logic_and' ? '&' :
        component.type === 'logic_or' ? '≥1' :
        component.type === 'logic_not' ? '1' :
        component.type === 'logic_nand' ? '&̄' : '=1';
      return (
        <g>
          <rect x="8" y="4" width={def.width - 16} height={def.height - 8} rx="6" fill="#f8fafc" stroke={isOutHigh ? '#0f766e' : '#334155'} strokeWidth="1.5" />
          <line x1="0" y1={component.type === 'logic_not' ? 20 : 14} x2="8" y2={component.type === 'logic_not' ? 20 : 14} stroke="#64748b" strokeWidth="2.2" />
          {component.type !== 'logic_not' && <line x1="0" y1="34" x2="8" y2="34" stroke="#64748b" strokeWidth="2.2" />}
          <line x1={def.width - 8} y1={def.height / 2} x2={def.width} y2={def.height / 2} stroke={isOutHigh ? '#0f766e' : '#64748b'} strokeWidth="2.2" />
          <text x={def.width / 2} y={def.height / 2 + 4} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
            {label}
          </text>
          <text x={def.width / 2} y={def.height - 8} textAnchor="middle" fontSize="6" fontWeight="600" fill="#64748b">
            {def.shortName}
          </text>
        </g>
      );
    }

    case 'op_amp':
      return (
        <g>
          <line x1="0" y1="16" x2="14" y2="16" stroke="#64748b" strokeWidth="2.2" />
          <line x1="0" y1="36" x2="14" y2="36" stroke="#64748b" strokeWidth="2.2" />
          <line x1="64" y1="26" x2="80" y2="26" stroke="#64748b" strokeWidth="2.2" />
          <polygon points="14,6 14,46 66,26" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          <text x="21" y="19.5" fontSize="9" fontWeight="700" fill="#0f766e">+</text>
          <text x="21" y="39" fontSize="9" fontWeight="700" fill="#dc2626">−</text>
          <text x="38" y="29" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#475569">741</text>
        </g>
      );

    case 'mosfet_n':
      return (
        <g>
          <rect x="14.6" y="46" width="2.8" height="22" fill="#94a3b8" />
          <rect x="28.6" y="46" width="2.8" height="22" fill="#94a3b8" />
          <rect x="42.6" y="46" width="2.8" height="22" fill="#94a3b8" />
          {/* TO-220 metal tab */}
          <rect x="10" y="2" width="40" height="16" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <circle cx="30" cy="10" r="4" fill="#ffffff" stroke="#475569" strokeWidth="0.9" />
          {/* Body */}
          <rect x="8" y="18" width="44" height="28" rx="2" fill="#1e293b" stroke="#020617" strokeWidth="1" />
          <text x="30" y="31" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#f8fafc">IRF540N</text>
          <text x="30" y="40" textAnchor="middle" fontSize="6" fill={simState?.active ? '#2dd4bf' : '#94a3b8'}>G  D  S</text>
        </g>
      );

    case 'sensor_pir': {
      const motion = Boolean(component.props.motion);
      return (
        <g
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onInteractiveClick?.();
          }}
          className="cursor-pointer"
        >
          <rect x="0" y="0" width="72" height="58" fill="transparent" />
          <rect x="4" y="4" width="64" height="52" rx="6" fill="#0f766e" stroke="#115e59" strokeWidth="1.2" />
          <circle cx="36" cy="30" r="21" fill={motion ? '#fef08a' : '#f8fafc'} stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="36" cy="30" r="14" fill="none" stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="3 2" />
          <text x="36" y="32" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={motion ? '#b45309' : '#475569'}>
            {motion ? 'MOTION!' : 'PIR'}
          </text>
          <rect x="18.8" y="56" width="2.4" height="12" fill="#94a3b8" />
          <rect x="34.8" y="56" width="2.4" height="12" fill="#94a3b8" />
          <rect x="50.8" y="56" width="2.4" height="12" fill="#94a3b8" />
        </g>
      );
    }

    case 'sensor_soil': {
      const moist = Number(component.props.moisture ?? 55);
      return (
        <g>
          <rect x="14.8" y="0" width="2.4" height="12" fill="#94a3b8" />
          <rect x="26.8" y="0" width="2.4" height="12" fill="#94a3b8" />
          <rect x="38.8" y="0" width="2.4" height="12" fill="#94a3b8" />
          <rect x="6" y="12" width="44" height="18" rx="2" fill="#0284c7" stroke="#075985" strokeWidth="1" />
          <path d="M 10 30 L 23 30 L 23 72 Q 16.5 80 10 72 Z" fill="#b45309" stroke="#78350f" strokeWidth="0.9" />
          <path d="M 33 30 L 46 30 L 46 72 Q 39.5 80 33 72 Z" fill="#b45309" stroke="#78350f" strokeWidth="0.9" />
          <text x="28" y="24" textAnchor="middle" fontSize="7" fontWeight="700" fill="#e0f2fe">{moist}%</text>
        </g>
      );
    }

    case 'sensor_ir': {
      const active = Boolean(component.props.signalActive);
      return (
        <g
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onInteractiveClick?.();
          }}
          className="cursor-pointer"
        >
          <rect x="0" y="0" width="60" height="44" fill="transparent" />
          <rect x="14.8" y="42" width="2.4" height="14" fill="#94a3b8" />
          <rect x="28.8" y="42" width="2.4" height="14" fill="#94a3b8" />
          <rect x="42.8" y="42" width="2.4" height="14" fill="#94a3b8" />
          <rect x="12" y="10" width="36" height="32" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="30" cy="26" r="10" fill={active ? '#f59e0b' : '#0f172a'} stroke="#475569" strokeWidth="1" />
          <text x="30" y="7" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#475569">IR 38kHz</text>
        </g>
      );
    }

    case 'sensor_flex': {
      const bend = Number(component.props.bend ?? 20);
      return (
        <g>
          <rect x="0" y="12.6" width="12" height="2.8" fill="#94a3b8" />
          <rect x="100" y="12.6" width="12" height="2.8" fill="#94a3b8" />
          <rect x="12" y="6" width="88" height="16" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
          <rect x="18" y="10" width="76" height="8" rx="1" fill="#eab308" opacity="0.85" />
          <text x="56" y="16.5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#713f12">FLEX {bend}°</text>
        </g>
      );
    }

    case 'servo_sg90': {
      const angle = isSimulating ? (simState?.servoAngle ?? Number(component.props.angle ?? 90)) : Number(component.props.angle ?? 90);
      return (
        <g>
          <rect x="22.8" y="46" width="2.4" height="14" fill="#f59e0b" />
          <rect x="38.8" y="46" width="2.4" height="14" fill="#dc2626" />
          <rect x="54.8" y="46" width="2.4" height="14" fill="#1e293b" />
          <rect x="10" y="14" width="60" height="32" rx="4" fill="#0284c7" stroke="#075985" strokeWidth="1.2" />
          <circle cx="30" cy="30" r="10" fill="#0369a1" stroke="#0c4a6e" strokeWidth="1" />
          <g transform={`rotate(${angle - 90}, 30, 30)`}>
            <rect x="26" y="8" width="8" height="24" rx="4" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.9" />
            <circle cx="30" cy="30" r="3.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
          </g>
          <text x="56" y="33" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#e0f2fe">{Math.round(angle)}°</text>
        </g>
      );
    }

    case 'lcd_16x2': {
      const line1 = String(component.props.line1 ?? 'CircuitCraft');
      const line2 = String(component.props.line2 ?? 'Ready! 5.0V');
      return (
        <g>
          <rect x="0" y="0" width="176" height="68" rx="4" fill="#0f766e" stroke="#0f172a" strokeWidth="1.2" />
          <rect x="10" y="10" width="156" height="48" rx="3" fill="#0f172a" />
          <rect x="14" y="14" width="148" height="40" rx="2" fill={isSimulating ? '#84cc16' : '#65a30d'} opacity={isSimulating ? 0.95 : 0.72} />
          <text x="20" y="31" fontSize="11" fontWeight="600" fill="#1a2e05" fontFamily="monospace">{line1.slice(0, 16)}</text>
          <text x="20" y="47" fontSize="11" fontWeight="600" fill="#1a2e05" fontFamily="monospace">{line2.slice(0, 16)}</text>
          {def.pins.map((p) => (
            <rect key={p.id} x={p.x - 1.5} y="68" width="3" height="8" fill="#cbd5e1" />
          ))}
        </g>
      );
    }

    case 'neopixel_strip': {
      const active = isSimulating && Boolean(component.props.active);
      const color = String(component.props.color ?? '#0f766e');
      return (
        <g>
          <rect x="0" y="6" width="144" height="32" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.1" />
          {[24, 52, 80, 108, 130].map((cx, i) => (
            <g key={i}>
              <rect x={cx - 8} y="14" width="16" height="16" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.8" />
              <circle cx={cx} cy="22" r="5" fill={active ? color : '#94a3b8'} />
              {active && <circle cx={cx} cy="22" r="9" fill={color} opacity="0.25" />}
            </g>
          ))}
        </g>
      );
    }

    case 'breadboard_full': {
      const width = BREADBOARD_FULL_COLS * BREADBOARD_PITCH + 32;
      return (
        <g>
          <rect x="0" y="0" width={width} height="272" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.4" />
          <rect x="3" y="3" width={width - 6} height="266" rx="6" fill="#f8fafc" />
          <line x1="16" y1="9" x2={width - 16} y2="9" stroke="#ef4444" strokeWidth="1.8" opacity="0.8" />
          <line x1="16" y1="39" x2={width - 16} y2="39" stroke="#2563eb" strokeWidth="1.8" opacity="0.65" />
          <line x1="16" y1="233" x2={width - 16} y2="233" stroke="#ef4444" strokeWidth="1.8" opacity="0.8" />
          <line x1="16" y1="263" x2={width - 16} y2="263" stroke="#2563eb" strokeWidth="1.8" opacity="0.65" />
          <rect x="10" y="129" width={width - 20} height="14" rx="2.5" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="0.8" />
          {def.pins.map((p) => (
            <g key={p.id}>
              <rect x={p.x - 3.3} y={p.y - 3.3} width="6.6" height="6.6" rx="1.2" fill="#e2e8f0" />
              <rect x={p.x - 2} y={p.y - 2} width="4" height="4" rx="0.6" fill="#334155" />
            </g>
          ))}
        </g>
      );
    }

    case 'multimeter': {
      const mode = String(component.props.mode ?? 'V');
      const val = isSimulating && simState?.measuredValue !== undefined ? simState.measuredValue.toFixed(2) : '0.00';
      const unit = simState?.measuredUnit ?? (mode === 'A' ? 'mA' : mode === 'R' ? 'Ω' : 'V');
      return (
        <g>
          <rect x="0" y="0" width="96" height="104" rx="8" fill="#eab308" stroke="#a16207" strokeWidth="1.5" />
          <rect x="8" y="8" width="80" height="32" rx="3" fill="#0f172a" />
          <rect x="11" y="11" width="74" height="26" rx="2" fill="#cbd5e1" />
          <text x="80" y="29" textAnchor="end" fontSize="13" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            {val} {unit}
          </text>
          <circle cx="48" cy="68" r="20" fill="#334155" stroke="#1e293b" strokeWidth="1.2" />
          <line x1="48" y1="68" x2={mode === 'A' ? 62 : mode === 'R' ? 34 : 48} y2={mode === 'V' ? 50 : 62} stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="96" r="5" fill="#dc2626" />
          <circle cx="64" cy="96" r="5" fill="#1e293b" />
        </g>
      );
    }

    case 'oscilloscope': {
      const wave = simState?.waveform ?? [];
      const points = wave.length > 1
        ? wave.map((v, i) => `${12 + (i / (wave.length - 1)) * 120},${62 - Math.max(-0.5, Math.min(5.5, v)) * 8}`).join(' ')
        : '12,48 40,48 40,24 72,24 72,48 104,48 104,24 132,24';
      return (
        <g>
          <rect x="0" y="0" width="144" height="84" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="1.4" />
          <rect x="8" y="8" width="128" height="62" rx="3" fill="#020617" stroke="#334155" strokeWidth="1" />
          <line x1="8" y1="39" x2="136" y2="39" stroke="#1e293b" strokeWidth="0.7" />
          <line x1="72" y1="8" x2="72" y2="70" stroke="#1e293b" strokeWidth="0.7" />
          <polyline fill="none" stroke={isSimulating ? '#2dd4bf' : '#475569'} strokeWidth="2" points={points} />
          <text x="14" y="18" fontSize="6" fontWeight="700" fill="#2dd4bf" fontFamily="monospace">CH1 · 5V/div</text>
          <circle cx="48" cy="78" r="3.5" fill="#2dd4bf" />
          <circle cx="96" cy="78" r="3.5" fill="#64748b" />
        </g>
      );
    }

    default:
      return null;
  }
};
