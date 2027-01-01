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
          <defs>
            <linearGradient id={`aa1-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" />
              <stop offset="32%" stopColor="#0f766e" />
              <stop offset="78%" stopColor="#115e59" />
              <stop offset="100%" stopColor="#042f2e" />
            </linearGradient>
            <linearGradient id={`aa1Cap-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="40%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <rect x="0" y="13" width="6" height="10" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.7" />
          <rect x="5" y="4" width="76" height="28" rx="4" fill={`url(#aa1-${gid})`} stroke="#0f172a" strokeWidth="1" />
          <rect x="61" y="4" width="20" height="28" rx="2" fill={`url(#aa1Cap-${gid})`} />
          <rect x="81" y="12" width="7" height="12" rx="1.5" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
          <rect x="8" y="6.5" width="70" height="3.5" rx="1.5" fill="#ffffff" opacity="0.22" />
          <text x="34" y="21.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#f0fdfa">1.5V AA</text>
          <text x="71" y="21.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#ffffff">+</text>
          <text x="12" y="21.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#e2e8f0">−</text>
        </g>
      );

    case 'battery_aa_4x':
      return (
        <g>
          <defs>
            <linearGradient id={`aa4-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" />
              <stop offset="45%" stopColor="#0f766e" />
              <stop offset="100%" stopColor="#042f2e" />
            </linearGradient>
          </defs>
          <rect x="0" y="4" width="96" height="76" rx="6" fill="#0f172a" stroke="#020617" strokeWidth="1.2" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(5, ${8 + i * 17.5})`}>
              <rect x="0" y="0" width="84" height="14.5" rx="2.5" fill={`url(#aa4-${gid})`} />
              <rect x={i % 2 === 0 ? 68 : 0} y="0" width="16" height="14.5" rx="2" fill="#d97706" />
              <rect x="2" y="1.5" width="80" height="2.2" rx="1" fill="#ffffff" opacity="0.2" />
              <text x="42" y="10.2" textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#f0fdfa">1.5V AA</text>
            </g>
          ))}
          <line x1="96" y1="28" x2="104" y2="28" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
          <line x1="96" y1="56" x2="104" y2="56" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'battery_coin':
      return (
        <g>
          <defs>
            <radialGradient id={`coin-${gid}`} cx="36%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#e2e8f0" />
              <stop offset="80%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>
          </defs>
          <rect x="0" y="26.5" width="8" height="3" fill="#64748b" />
          <rect x="48" y="26.5" width="8" height="3" fill="#dc2626" />
          <circle cx="28" cy="28" r="22.5" fill={`url(#coin-${gid})`} stroke="#475569" strokeWidth="1.2" />
          <circle cx="28" cy="28" r="18.5" fill="none" stroke="#64748b" strokeWidth="0.8" />
          <circle cx="28" cy="28" r="15.5" fill="none" stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="2 2" />
          <text x="28" y="26" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#1e293b">CR2032</text>
          <text x="28" y="34" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#475569">3V · Li</text>
        </g>
      );

    case 'power_rail': {
      const mode = String(component.props.railMode ?? '5V');
      const color = mode === 'GND' ? '#1e293b' : mode === '3.3V' ? '#d97706' : '#dc2626';
      return (
        <g>
          <line x1="28" y1="30" x2="28" y2="44" stroke={color} strokeWidth="2.8" />
          <rect x="5" y="5" width="46" height="25" rx="6" fill={color} stroke="#0f172a" strokeWidth="1" />
          <rect x="8" y="7" width="40" height="4" rx="2" fill="#ffffff" opacity="0.2" />
          <text x="28" y="21.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#ffffff" fontFamily="monospace">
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
          <defs>
            <linearGradient id={`tp-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#075985" />
            </linearGradient>
          </defs>
          <rect x="10.8" y="38" width="2.4" height="14" fill="#94a3b8" />
          <rect x="22.8" y="38" width="2.4" height="14" fill="#94a3b8" />
          <rect x="34.8" y="38" width="2.4" height="14" fill="#94a3b8" />
          <rect x="4" y="4" width="40" height="36" rx="4" fill={`url(#tp-${gid})`} stroke="#075985" strokeWidth="1.2" />
          <circle cx="24" cy="22" r="12.5" fill="#f8fafc" stroke="#334155" strokeWidth="1" />
          <g transform={`rotate(${angle}, 24, 22)`}>
            <line x1="24" y1="12" x2="24" y2="32" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="16" y1="22" x2="32" y2="22" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </g>
      );
    }

    case 'capacitor_ceramic': {
      const nf = Math.round(Number(component.props.capacitance ?? 0.1) * 1000);
      return (
        <g>
          <defs>
            <radialGradient id={`cc-${gid}`} cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="48%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>
          </defs>
          <rect x="14.6" y="32" width="2.8" height="20" fill="#94a3b8" />
          <rect x="30.6" y="32" width="2.8" height="20" fill="#94a3b8" />
          <ellipse cx="24" cy="20" rx="14.5" ry="15.5" fill={`url(#cc-${gid})`} stroke="#92400e" strokeWidth="1.1" />
          <ellipse cx="19" cy="13" rx="5" ry="3.5" fill="#ffffff" opacity="0.42" />
          <text x="24" y="23.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#451a03">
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
          <defs>
            <radialGradient id={`rgb-${gid}`} cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="55%" stopColor={fill} stopOpacity="0.92" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.85" />
            </radialGradient>
          </defs>
          <rect x="10.8" y="38" width="2.4" height="26" fill="#94a3b8" />
          <rect x="24.8" y="38" width="2.4" height="26" fill="#cbd5e1" />
          <rect x="38.8" y="38" width="2.4" height="26" fill="#94a3b8" />
          <rect x="50.8" y="38" width="2.4" height="26" fill="#94a3b8" />
          {lit && <circle cx="32" cy="22" r="26" fill={fill} opacity="0.34" />}
          <path d="M 15 36 L 15 20 A 17 15 0 0 1 49 20 L 49 36 Z" fill={`url(#rgb-${gid})`} stroke="#64748b" strokeWidth="1" />
          <rect x="12" y="34" width="40" height="5" rx="1.2" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.9" />
          <ellipse cx="24" cy="15" rx="4" ry="7" transform="rotate(-18 24 15)" fill="#ffffff" opacity="0.55" />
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
          <rect x="3" y="3" width="58" height="78" rx="4" fill="#1e293b" stroke="#020617" strokeWidth="1.2" />
          <rect x="7" y="7" width="50" height="70" rx="2.5" fill="#090d16" />
          <rect x="18" y="14" width="24" height="5" rx="2.2" fill={segColor('a')} />
          <rect x="41" y="18" width="5" height="22" rx="2.2" fill={segColor('b')} />
          <rect x="41" y="44" width="5" height="22" rx="2.2" fill={segColor('c')} />
          <rect x="18" y="65" width="24" height="5" rx="2.2" fill={segColor('d')} />
          <rect x="14" y="44" width="5" height="22" rx="2.2" fill={segColor('e')} />
          <rect x="14" y="18" width="5" height="22" rx="2.2" fill={segColor('f')} />
          <rect x="18" y="39.5" width="24" height="5" rx="2.2" fill={segColor('g')} />
          <circle cx="51" cy="67" r="2.8" fill="#475569" />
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
          <defs>
            <linearGradient id={`dip-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
          </defs>
          <rect x="2" y="6" width={w - 4} height="36" rx="3" fill={`url(#dip-${gid})`} stroke="#7f1d1d" strokeWidth="1.1" />
          <rect x="4" y="7.5" width={w - 8} height="3" rx="1" fill="#ffffff" opacity="0.2" />
          {Array.from({ length: count }).map((_, i) => {
            const x = 12 + i * pitch;
            const isOn = bits[i] === '1';
            return (
              <g key={i}>
                <rect x={x - 3.6} y="14" width="7.2" height="20" rx="1" fill="#0f172a" />
                <rect x={x - 2.6} y={isOn ? 15.5 : 24.5} width="5.2" height="8" rx="0.8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.4" />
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
          <defs>
            <linearGradient id={`rel-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="35%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>
          <rect x="4" y="5" width="72" height="50" rx="4" fill={`url(#rel-${gid})`} stroke="#075985" strokeWidth="1.3" />
          <rect x="7" y="7" width="66" height="4" rx="1.5" fill="#ffffff" opacity="0.25" />
          <text x="40" y="21" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#ffffff">SRD-05VDC</text>
          <text x="40" y="30.5" textAnchor="middle" fontSize="6.2" fontWeight="600" fill="#e0f2fe">SPDT · 10A 250V</text>
          <circle cx="16" cy="44" r="3.4" fill={energized ? '#4ade80' : '#334155'} stroke="#0f172a" strokeWidth="0.6" />
          <text x="23" y="46.5" fontSize="6" fontWeight="700" fill="#e0f2fe">{energized ? 'ON' : 'OFF'}</text>
          <rect x="46" y="36" width="22" height="12" rx="1.8" fill="#0f172a" opacity="0.65" />
          <line x1="49" y1="42" x2="65" y2={energized ? 38.5 : 45.5} stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    }

    case 'arduino_nano': {
      const led13 = isSimulating && Boolean(simState?.arduinoLed13);
      return (
        <g>
          <defs>
            <linearGradient id={`nanoPcb-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#00979D" />
              <stop offset="100%" stopColor="#006D77" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="176" height="76" rx="5" fill={`url(#nanoPcb-${gid})`} stroke="#004e54" strokeWidth="1.4" />
          {/* Metallic Mini-USB */}
          <rect x="-5" y="22" width="26" height="32" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <rect x="0" y="26" width="16" height="24" rx="1" fill="none" stroke="#f8fafc" strokeWidth="0.8" opacity="0.6" />
          {/* TQFP-32 ATmega328P rotated */}
          <rect x="74" y="24" width="28" height="28" rx="2" transform="rotate(45 88 38)" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
          {/* Reset button */}
          <rect x="137" y="31" width="14" height="14" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
          <circle cx="144" cy="38" r="4" fill="#f8fafc" stroke="#64748b" strokeWidth="0.8" />
          {/* Onboard SMD LEDs */}
          <circle cx="122" cy="24" r="3.2" fill={led13 ? '#fbbf24' : '#334155'} />
          <circle cx="122" cy="52" r="3.2" fill={isSimulating ? '#4ade80' : '#334155'} />
          <text x="48" y="40" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#ffffff" letterSpacing="0.8">NANO</text>
          {def.pins.map((p) => (
            <g key={p.id}>
              <circle cx={p.x} cy={p.y === 0 ? 6 : 70} r="3" fill="#eab308" stroke="#0f172a" strokeWidth="0.7" />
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
          <defs>
            <linearGradient id={`dipIc-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="22%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          {def.pins.map((p) => (
            <rect key={`leg-${p.id}`} x={p.x - 2.3} y={p.y === 0 ? 0 : h - 7} width="4.6" height="7" rx="0.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.5" />
          ))}
          <rect x="4" y="6" width={w - 8} height={h - 12} rx="3" fill={`url(#dipIc-${gid})`} stroke="#020617" strokeWidth="1.2" />
          <path d={`M 4 ${h / 2 - 5} A 5 5 0 0 1 4 ${h / 2 + 5}`} fill="#475569" opacity="0.6" />
          <circle cx="11" cy={h / 2 + 12} r="1.8" fill="#64748b" opacity="0.65" />
          <text x={w / 2} y={h / 2 + 3.5} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#f1f5f9" fontFamily="monospace" letterSpacing="0.5">
            {title}
          </text>
          {def.pins.map((p) => (
            <text key={p.id} x={p.x} y={p.y === 0 ? 15.5 : h - 9.5} textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#cbd5e1" fontFamily="monospace">
              {p.label}
            </text>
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
          <rect x="8" y="4" width={def.width - 16} height={def.height - 8} rx="6" fill="#ffffff" stroke={isOutHigh ? '#0f766e' : '#334155'} strokeWidth="1.6" />
          <line x1="0" y1={component.type === 'logic_not' ? 20 : 14} x2="8" y2={component.type === 'logic_not' ? 20 : 14} stroke="#64748b" strokeWidth="2.4" />
          {component.type !== 'logic_not' && <line x1="0" y1="34" x2="8" y2="34" stroke="#64748b" strokeWidth="2.4" />}
          <line x1={def.width - 8} y1={def.height / 2} x2={def.width} y2={def.height / 2} stroke={isOutHigh ? '#0f766e' : '#64748b'} strokeWidth="2.4" />
          <text x={def.width / 2} y={def.height / 2 + 4} textAnchor="middle" fontSize="13.5" fontWeight="800" fill={isOutHigh ? '#0f766e' : '#0f172a'}>
            {label}
          </text>
          <text x={def.width / 2} y={def.height - 7.5} textAnchor="middle" fontSize="6" fontWeight="700" fill="#64748b">
            {def.shortName}
          </text>
        </g>
      );
    }

    case 'op_amp':
      return (
        <g>
          <line x1="0" y1="16" x2="14" y2="16" stroke="#64748b" strokeWidth="2.4" />
          <line x1="0" y1="36" x2="14" y2="36" stroke="#64748b" strokeWidth="2.4" />
          <line x1="64" y1="26" x2="80" y2="26" stroke="#64748b" strokeWidth="2.4" />
          <polygon points="14,6 14,46 66,26" fill="#ffffff" stroke="#334155" strokeWidth="1.6" />
          <text x="21" y="19.5" fontSize="9.5" fontWeight="800" fill="#0f766e">+</text>
          <text x="21" y="39" fontSize="9.5" fontWeight="800" fill="#dc2626">−</text>
          <text x="38" y="29" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#475569">741</text>
        </g>
      );

    case 'mosfet_n':
      return (
        <g>
          <defs>
            <linearGradient id={`tab-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
          </defs>
          <rect x="14.6" y="46" width="2.8" height="22" fill="#94a3b8" />
          <rect x="28.6" y="46" width="2.8" height="22" fill="#94a3b8" />
          <rect x="42.6" y="46" width="2.8" height="22" fill="#94a3b8" />
          <rect x="10" y="2" width="40" height="16" rx="2" fill={`url(#tab-${gid})`} stroke="#475569" strokeWidth="1" />
          <circle cx="30" cy="10" r="4" fill="#ffffff" stroke="#475569" strokeWidth="0.9" />
          <rect x="8" y="18" width="44" height="28" rx="2" fill="#1e293b" stroke="#020617" strokeWidth="1" />
          <text x="30" y="31" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#f8fafc">IRF540N</text>
          <text x="30" y="40" textAnchor="middle" fontSize="6" fontWeight="700" fill={simState?.active ? '#2dd4bf' : '#94a3b8'}>G  D  S</text>
        </g>
      );

    case 'sensor_flame': {
      const level = Math.max(0, Math.min(100, Number(component.props.flameLevel ?? 0)));
      const triggered = level >= Number(component.props.threshold ?? 40);
      const scale = 0.45 + (level / 100) * 0.7;
      const flameFill = level === 0 ? '#94a3b8' : level < 40 ? '#fbbf24' : level < 75 ? '#f97316' : '#ef4444';
      return (
        <g className="cursor-pointer">
          <defs>
            <linearGradient id={`flamePcb-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0c4a6e" />
            </linearGradient>
          </defs>
          {/* Metallic header pins */}
          <rect x="12.8" y="48" width="2.4" height="12" fill="#cbd5e1" />
          <rect x="26.8" y="48" width="2.4" height="12" fill="#cbd5e1" />
          <rect x="42.8" y="48" width="2.4" height="12" fill="#cbd5e1" />
          <rect x="56.8" y="48" width="2.4" height="12" fill="#cbd5e1" />
          {/* Blue module PCB */}
          <rect x="4" y="14" width="64" height="36" rx="4" fill={`url(#flamePcb-${gid})`} stroke="#082f49" strokeWidth="1.2" />
          <rect x="6" y="15.5" width="60" height="2.5" rx="1" fill="#38bdf8" opacity="0.28" />
          {/* Dark IR flame diode sensor head */}
          <rect x="26" y="2" width="20" height="16" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <ellipse cx="32" cy="8" rx="3" ry="2" fill="#ffffff" opacity="0.22" />
          {/* Onboard sensitivity trimpot */}
          <rect x="12" y="26" width="16" height="16" rx="2" fill="#0369a1" stroke="#e0f2fe" strokeWidth="0.7" />
          <circle cx="20" cy="34" r="5" fill="#e2e8f0" />
          <line x1="17" y1="34" x2="23" y2="34" stroke="#334155" strokeWidth="1.4" />
          {/* Power & DO Trigger LEDs */}
          <circle cx="52" cy="28" r="2.6" fill={isSimulating ? '#22c55e' : '#334155'} />
          <circle cx="52" cy="38" r="2.6" fill={isSimulating && triggered ? '#ef4444' : '#334155'} />
          {/* Subtle animated/scaled flame icon indicator */}
          <g transform={`translate(36, 33) scale(${scale}) translate(-36, -33)`} opacity={level === 0 ? 0.35 : 0.95}>
            <path
              d="M 36 22 C 41 27, 43 32, 41 37 C 39 40, 33 40, 31 37 C 29 33, 31 28, 34 26 C 34 29, 36 30, 36 22 Z"
              fill={flameFill}
            />
          </g>
          <text x="36" y="47" textAnchor="middle" fontSize="5.8" fontWeight="700" fill="#e0f2fe" fontFamily="monospace">
            {level}%
          </text>
        </g>
      );
    }

    case 'sensor_mq2': {
      const ppm = Math.max(0, Math.min(1200, Number(component.props.gasPpm ?? 120)));
      const triggered = ppm >= Number(component.props.thresholdPpm ?? 400);
      const smokeOpacity = Math.min(0.65, (ppm / 1200) * 0.65);
      return (
        <g className="cursor-pointer">
          <defs>
            <linearGradient id={`mqPcb-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f766e" />
              <stop offset="100%" stopColor="#134e4a" />
            </linearGradient>
            <radialGradient id={`mqMesh-${gid}`} cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="55%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#334155" />
            </radialGradient>
          </defs>
          {/* Pins */}
          <rect x="12.8" y="52" width="2.4" height="12" fill="#cbd5e1" />
          <rect x="28.8" y="52" width="2.4" height="12" fill="#cbd5e1" />
          <rect x="44.8" y="52" width="2.4" height="12" fill="#cbd5e1" />
          <rect x="60.8" y="52" width="2.4" height="12" fill="#cbd5e1" />
          {/* PCB */}
          <rect x="4" y="14" width="68" height="40" rx="5" fill={`url(#mqPcb-${gid})`} stroke="#042f2e" strokeWidth="1.2" />
          {/* Brushed metallic woven mesh cylinder */}
          <circle cx="38" cy="28" r="17" fill={`url(#mqMesh-${gid})`} stroke="#334155" strokeWidth="1.3" />
          <circle cx="38" cy="28" r="12.5" fill="#1e293b" />
          <g stroke="#94a3b8" strokeWidth="0.6" opacity="0.7">
            <line x1="27" y1="23" x2="49" y2="23" />
            <line x1="26" y1="28" x2="50" y2="28" />
            <line x1="27" y1="33" x2="49" y2="33" />
            <line x1="33" y1="17" x2="33" y2="39" />
            <line x1="38" y1="16" x2="38" y2="40" />
            <line x1="43" y1="17" x2="43" y2="39" />
          </g>
          {/* Lightweight translucent smoke puffs thickening with PPM */}
          {smokeOpacity > 0.04 && (
            <g className="pointer-events-none">
              <circle cx="26" cy="11" r={5 + (ppm / 1200) * 4} fill="#94a3b8" opacity={smokeOpacity} />
              <circle cx="37" cy="7" r={6 + (ppm / 1200) * 5} fill="#cbd5e1" opacity={smokeOpacity * 0.9} />
              <circle cx="49" cy="11" r={4.5 + (ppm / 1200) * 4} fill="#94a3b8" opacity={smokeOpacity * 0.85} />
            </g>
          )}
          {/* Status LEDs */}
          <circle cx="14" cy="44" r="2.6" fill={isSimulating ? '#22c55e' : '#334155'} />
          <circle cx="62" cy="44" r="2.6" fill={isSimulating && triggered ? '#ef4444' : '#334155'} />
          <text x="38" y="50.5" textAnchor="middle" fontSize="6" fontWeight="800" fill="#ccfbf1" fontFamily="monospace">
            {Math.round(ppm)} PPM
          </text>
        </g>
      );
    }

    case 'sensor_pir': {
      const motion = Boolean(component.props.motion);
      return (
        <g
          onClick={(e) => {
            if (!isSimulating) return;
            e.stopPropagation();
            onInteractiveClick?.();
          }}
          className={isSimulating ? 'cursor-pointer' : undefined}
        >
          <rect x="0" y="0" width="72" height="58" fill="transparent" />
          <defs>
            <radialGradient id={`pir-${gid}`} cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor={motion ? '#fef9c3' : '#ffffff'} />
              <stop offset="70%" stopColor={motion ? '#fde047' : '#e2e8f0'} />
              <stop offset="100%" stopColor={motion ? '#eab308' : '#cbd5e1'} />
            </radialGradient>
          </defs>
          <rect x="4" y="4" width="64" height="52" rx="6" fill="#0f766e" stroke="#115e59" strokeWidth="1.2" />
          <circle cx="36" cy="30" r="21.5" fill={`url(#pir-${gid})`} stroke="#94a3b8" strokeWidth="1" />
          <circle cx="36" cy="30" r="14" fill="none" stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="3 2" />
          <text x="36" y="32" textAnchor="middle" fontSize="6.5" fontWeight="800" fill={motion ? '#854d0e' : '#475569'}>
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
          <defs>
            <linearGradient id={`probe-${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <rect x="14.8" y="0" width="2.4" height="12" fill="#94a3b8" />
          <rect x="26.8" y="0" width="2.4" height="12" fill="#94a3b8" />
          <rect x="38.8" y="0" width="2.4" height="12" fill="#94a3b8" />
          <rect x="6" y="12" width="44" height="18" rx="2.5" fill="#0284c7" stroke="#075985" strokeWidth="1" />
          <path d="M 10 30 L 23 30 L 23 72 Q 16.5 80 10 72 Z" fill={`url(#probe-${gid})`} stroke="#78350f" strokeWidth="0.9" />
          <path d="M 33 30 L 46 30 L 46 72 Q 39.5 80 33 72 Z" fill={`url(#probe-${gid})`} stroke="#78350f" strokeWidth="0.9" />
          <text x="28" y="24" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#e0f2fe">{moist}%</text>
        </g>
      );
    }

    case 'sensor_ir': {
      const active = Boolean(component.props.signalActive);
      return (
        <g
          onClick={(e) => {
            if (!isSimulating) return;
            e.stopPropagation();
            onInteractiveClick?.();
          }}
          className={isSimulating ? 'cursor-pointer' : undefined}
        >
          <rect x="0" y="0" width="60" height="44" fill="transparent" />
          <rect x="14.8" y="42" width="2.4" height="14" fill="#94a3b8" />
          <rect x="28.8" y="42" width="2.4" height="14" fill="#94a3b8" />
          <rect x="42.8" y="42" width="2.4" height="14" fill="#94a3b8" />
          <rect x="12" y="10" width="36" height="32" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="30" cy="26" r="10.5" fill={active ? '#f59e0b' : '#020617'} stroke="#64748b" strokeWidth="1" />
          <ellipse cx="27" cy="22" rx="3" ry="2" fill="#ffffff" opacity="0.28" />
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
          <rect x="12" y="6" width="88" height="16" rx="3" fill="#0f172a" stroke="#020617" strokeWidth="1" />
          <rect x="18" y="10" width="76" height="8" rx="1.2" fill="#eab308" opacity="0.9" />
          <text x="56" y="16.2" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#422006">FLEX {bend}°</text>
        </g>
      );
    }

    case 'servo_sg90': {
      const angle = isSimulating ? (simState?.servoAngle ?? Number(component.props.angle ?? 90)) : Number(component.props.angle ?? 90);
      return (
        <g>
          <defs>
            <linearGradient id={`sg90-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#0284c7" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#075985" stopOpacity="0.98" />
            </linearGradient>
          </defs>
          {/* Ribbon leads: orange SIG, red VCC, brown GND */}
          <rect x="22.8" y="46" width="2.6" height="14" fill="#f59e0b" />
          <rect x="38.8" y="46" width="2.6" height="14" fill="#dc2626" />
          <rect x="54.8" y="46" width="2.6" height="14" fill="#78350f" />
          {/* Mounting ears */}
          <rect x="2" y="24" width="76" height="12" rx="2" fill="#0369a1" stroke="#0c4a6e" strokeWidth="0.9" />
          <circle cx="6" cy="30" r="2.2" fill="#ffffff" />
          <circle cx="74" cy="30" r="2.2" fill="#ffffff" />
          {/* Translucent blue SG90 body */}
          <rect x="10" y="14" width="60" height="32" rx="4" fill={`url(#sg90-${gid})`} stroke="#0c4a6e" strokeWidth="1.2" />
          <circle cx="30" cy="30" r="10.5" fill="#0369a1" stroke="#0c4a6e" strokeWidth="1" />
          <g transform={`rotate(${angle - 90}, 30, 30)`}>
            <rect x="25.8" y="7" width="8.4" height="26" rx="4.2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.9" />
            <circle cx="30" cy="12" r="1.1" fill="#64748b" />
            <circle cx="30" cy="17" r="1.1" fill="#64748b" />
            <circle cx="30" cy="30" r="3.8" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
          </g>
          <text x="56" y="32.5" textAnchor="middle" fontSize="6.8" fontWeight="800" fill="#f0f9ff">{Math.round(angle)}°</text>
        </g>
      );
    }

    case 'lcd_16x2': {
      const line1 = String(component.props.line1 ?? 'CircuitCraft');
      const line2 = String(component.props.line2 ?? 'Ready! 5.0V');
      return (
        <g>
          <defs>
            <linearGradient id={`lcdBg-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isSimulating ? '#a3e635' : '#84cc16'} />
              <stop offset="100%" stopColor={isSimulating ? '#65a30d' : '#4d7c0f'} />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="176" height="68" rx="4" fill="#0f766e" stroke="#042f2e" strokeWidth="1.3" />
          {/* 4 brass mounting holes */}
          {[[6, 6], [170, 6], [6, 62], [170, 62]].map(([hx, hy]) => (
            <circle key={`${hx}-${hy}`} cx={hx} cy={hy} r="3" fill="#e2e8f0" stroke="#042f2e" strokeWidth="0.8" />
          ))}
          {/* Glossy dark bezel */}
          <rect x="11" y="9" width="154" height="50" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <rect x="15" y="13" width="146" height="42" rx="2" fill={`url(#lcdBg-${gid})`} />
          <text x="21" y="30" fontSize="11" fontWeight="700" fill="#1a2e05" fontFamily="monospace">{line1.slice(0, 16)}</text>
          <text x="21" y="47" fontSize="11" fontWeight="700" fill="#1a2e05" fontFamily="monospace">{line2.slice(0, 16)}</text>
          {def.pins.map((p) => (
            <rect key={p.id} x={p.x - 1.6} y="68" width="3.2" height="8" fill="#eab308" />
          ))}
        </g>
      );
    }

    case 'neopixel_strip': {
      const active = isSimulating && Boolean(component.props.active);
      const color = String(component.props.color ?? '#0f766e');
      return (
        <g>
          <rect x="0" y="6" width="144" height="32" rx="3" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.1" />
          {[24, 52, 80, 108, 130].map((cx, i) => (
            <g key={i}>
              <rect x={cx - 8} y="14" width="16" height="16" rx="2" fill="#f1f5f9" stroke="#64748b" strokeWidth="0.8" />
              <circle cx={cx} cy="22" r="5" fill={active ? color : '#cbd5e1'} stroke="#64748b" strokeWidth="0.6" />
              {active && <circle cx={cx} cy="22" r="10" fill={color} opacity="0.28" />}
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
          <line x1="16" y1="9" x2={width - 16} y2="9" stroke="#ef4444" strokeWidth="1.8" opacity="0.82" />
          <line x1="16" y1="39" x2={width - 16} y2="39" stroke="#2563eb" strokeWidth="1.8" opacity="0.68" />
          <line x1="16" y1="233" x2={width - 16} y2="233" stroke="#ef4444" strokeWidth="1.8" opacity="0.82" />
          <line x1="16" y1="263" x2={width - 16} y2="263" stroke="#2563eb" strokeWidth="1.8" opacity="0.68" />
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
          <defs>
            <linearGradient id={`dmm-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="96" height="104" rx="10" fill={`url(#dmm-${gid})`} stroke="#854d0e" strokeWidth="1.5" />
          <rect x="5" y="5" width="86" height="94" rx="6" fill="#1e293b" />
          <rect x="10" y="10" width="76" height="30" rx="3" fill="#0f172a" />
          <rect x="12" y="12" width="72" height="26" rx="2" fill="#cbd5e1" />
          <text x="80" y="30" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            {val} {unit}
          </text>
          <circle cx="48" cy="66" r="19" fill="#334155" stroke="#475569" strokeWidth="1.2" />
          <line x1="48" y1="66" x2={mode === 'A' ? 62 : mode === 'R' ? 34 : 48} y2={mode === 'V' ? 49 : 60} stroke="#f8fafc" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="32" cy="94" r="5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <circle cx="64" cy="94" r="5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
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
          <rect x="8" y="8" width="128" height="62" rx="3" fill="#020617" stroke="#334155" strokeWidth="1.1" />
          <line x1="8" y1="39" x2="136" y2="39" stroke="#1e293b" strokeWidth="0.8" />
          <line x1="72" y1="8" x2="72" y2="70" stroke="#1e293b" strokeWidth="0.8" />
          <polyline fill="none" stroke={isSimulating ? '#2dd4bf' : '#475569'} strokeWidth="2.2" points={points} />
          <text x="14" y="18" fontSize="6.5" fontWeight="700" fill="#2dd4bf" fontFamily="monospace">CH1 · 5V/div</text>
          <circle cx="48" cy="78" r="3.8" fill="#2dd4bf" stroke="#0f172a" strokeWidth="0.7" />
          <circle cx="96" cy="78" r="3.8" fill="#64748b" stroke="#0f172a" strokeWidth="0.7" />
        </g>
      );
    }

    default:
      return null;
  }
};
