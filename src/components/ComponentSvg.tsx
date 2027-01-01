import React from 'react';
import { BREADBOARD_COLS, BREADBOARD_PITCH, COMPONENT_CATALOG } from '../data/components';
import { CircuitComponent, ComponentSimulationState, ComponentType } from '../types/circuit';
import { ExtraComponentSvg } from './ExtraComponentSvg';

interface ComponentSvgProps {
  component: CircuitComponent;
  simState?: ComponentSimulationState;
  isSimulating: boolean;
  onInteractiveClick?: () => void;
}

const BAND_COLORS = [
  '#1e293b', // 0 black
  '#78350f', // 1 brown
  '#dc2626', // 2 red
  '#ea580c', // 3 orange
  '#eab308', // 4 yellow
  '#16a34a', // 5 green
  '#2563eb', // 6 blue
  '#7c3aed', // 7 violet
  '#64748b', // 8 gray
  '#f8fafc', // 9 white
];

function getResistorBands(ohms: number): [string, string, string, string] {
  const safe = Math.max(10, Math.min(99000000, Math.round(ohms)));
  const exp = Math.max(0, Math.floor(Math.log10(safe)) - 1);
  const sig = Math.round(safe / Math.pow(10, exp));
  const d1 = Math.min(9, Math.floor(sig / 10));
  const d2 = Math.min(9, sig % 10);
  const mult = Math.min(9, exp);
  return [BAND_COLORS[d1], BAND_COLORS[d2], BAND_COLORS[mult], '#d4a017'];
}

export const ComponentSvg: React.FC<ComponentSvgProps> = ({
  component,
  simState,
  isSimulating,
  onInteractiveClick,
}) => {
  const def = COMPONENT_CATALOG[component.type];
  const gid = component.id.replace(/[^a-zA-Z0-9_-]/g, '');

  switch (component.type) {
    case 'battery_9v':
      return (
        <g>
          <defs>
            <linearGradient id={`batBody-${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="28%" stopColor="#334155" />
              <stop offset="55%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0b1120" />
            </linearGradient>
            <linearGradient id={`batTop-${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#92400e" />
              <stop offset="32%" stopColor="#f59e0b" />
              <stop offset="68%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id={`metalSnap-${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="50%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          {/* Metallic snap terminals */}
          <rect x="19" y="0" width="10" height="10" rx="2" fill={`url(#metalSnap-${gid})`} stroke="#334155" strokeWidth="0.9" />
          <polygon points="36,0 44,0 46,4 46,10 34,10 34,4" fill={`url(#metalSnap-${gid})`} stroke="#334155" strokeWidth="0.9" />
          <circle cx="40" cy="5" r="2.2" fill="#334155" opacity="0.65" />
          {/* Drop rim */}
          <rect x="4" y="10" width="56" height="82" rx="6" fill={`url(#batBody-${gid})`} stroke="#0f172a" strokeWidth="1.2" />
          {/* Copper-top band */}
          <path d="M 4 16 Q 4 10 10 10 L 54 10 Q 60 10 60 16 L 60 35 L 4 35 Z" fill={`url(#batTop-${gid})`} />
          <line x1="4" y1="35" x2="60" y2="35" stroke="#451a03" strokeWidth="0.8" opacity="0.6" />
          {/* Specular strip */}
          <rect x="12" y="11" width="5" height="80" fill="#ffffff" opacity="0.08" />
          {/* Polarity stamps */}
          <text x="24" y="26" textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffffff">+</text>
          <text x="40" y="26" textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffffff">−</text>
          {/* Voltage label */}
          <text x="32" y="59" textAnchor="middle" fontSize="15" fontWeight="700" fill="#f8fafc" letterSpacing="-0.5">
            {Number(component.props.voltage ?? 9)}V
          </text>
          <text x="32" y="71" textAnchor="middle" fontSize="6.5" fontWeight="600" fill="#94a3b8" letterSpacing="1">
            ALKALINE
          </text>
          <text x="32" y="83" textAnchor="middle" fontSize="7.5" fill="#cbd5e1" fontFamily="monospace">
            {component.label}
          </text>
        </g>
      );

    case 'battery_aa':
      return (
        <g>
          <defs>
            <linearGradient id={`aaCell-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" />
              <stop offset="40%" stopColor="#0f766e" />
              <stop offset="100%" stopColor="#115e59" />
            </linearGradient>
            <linearGradient id={`aaMetal-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          {/* Holder frame */}
          <rect x="0" y="5" width="88" height="46" rx="5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          {/* Top AA cell */}
          <rect x="4" y="9" width="76" height="17" rx="3" fill={`url(#aaCell-${gid})`} />
          <rect x="64" y="9" width="16" height="17" rx="2" fill="#d97706" />
          <rect x="80" y="13.5" width="4" height="8" rx="1" fill={`url(#aaMetal-${gid})`} />
          <text x="36" y="20.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#f0fdfa">1.5V AA</text>
          {/* Bottom AA cell */}
          <rect x="4" y="30" width="76" height="17" rx="3" fill={`url(#aaCell-${gid})`} />
          <rect x="4" y="30" width="16" height="17" rx="2" fill="#d97706" />
          <rect x="0" y="34.5" width="4" height="8" rx="1" fill={`url(#aaMetal-${gid})`} />
          <text x="48" y="41.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#f0fdfa">1.5V AA</text>
          {/* Output wires */}
          <line x1="88" y1="20" x2="96" y2="20" stroke="#dc2626" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="88" y1="36" x2="96" y2="36" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          <text x="85" y="23" textAnchor="end" fontSize="7" fontWeight="800" fill="#fca5a5">+</text>
          <text x="85" y="39" textAnchor="end" fontSize="7" fontWeight="800" fill="#cbd5e1">−</text>
        </g>
      );

    case 'dc_supply':
      return (
        <g>
          <defs>
            <linearGradient id={`psuCase-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="104" height="72" rx="6" fill={`url(#psuCase-${gid})`} stroke="#475569" strokeWidth="1.3" />
          {/* Recessed LCD bezel */}
          <rect x="9" y="8" width="86" height="31" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <rect x="11" y="10" width="82" height="27" rx="2.5" fill="#020617" />
          <text x="52" y="29" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#2dd4bf" fontFamily="monospace">
            {Number(component.props.voltage ?? 5).toFixed(1)}V
          </text>
          {/* Tiny control dials */}
          <circle cx="22" cy="54" r="7" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <line x1="22" y1="54" x2="22" y2="49" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="40" cy="54" r="7" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <line x1="40" y1="54" x2="44" y2="51" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
          <text x="72" y="52" textAnchor="middle" fontSize="7" fontWeight="700" fill="#334155" letterSpacing="0.6">BENCH PSU</text>
          <text x="72" y="61" textAnchor="middle" fontSize="6.5" fill="#64748b" fontFamily="monospace">{component.label}</text>
          {/* Banana terminals */}
          <circle cx="101" cy="24" r="4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <circle cx="101" cy="48" r="4" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
          <line x1="104" y1="24" x2="112" y2="24" stroke="#dc2626" strokeWidth="2.5" />
          <line x1="104" y1="48" x2="112" y2="48" stroke="#1e293b" strokeWidth="2.5" />
        </g>
      );

    case 'resistor': {
      const r = Number(component.props.resistance ?? 220);
      const rLabel = r >= 1000 ? `${(r / 1000).toFixed(r % 1000 === 0 ? 0 : 1)}kΩ` : `${r}Ω`;
      const [b1, b2, b3, b4] = getResistorBands(r);
      return (
        <g>
          <defs>
            <linearGradient id={`resLead-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id={`resBody-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f5e6c8" />
              <stop offset="28%" stopColor="#e6c896" />
              <stop offset="72%" stopColor="#c9a36a" />
              <stop offset="100%" stopColor="#9c7844" />
            </linearGradient>
          </defs>
          {/* Metallic axial leads */}
          <rect x="0" y="14.5" width="80" height="3" fill={`url(#resLead-${gid})`} />
          {/* Peanut-shaped ceramic resistor body */}
          <path
            d="M 16 11 Q 16 6 22 6 L 26 6 Q 28 8 30 8 L 50 8 Q 52 8 54 6 L 58 6 Q 64 6 64 11 L 64 21 Q 64 26 58 26 L 54 26 Q 52 24 50 24 L 30 24 Q 28 24 26 26 L 22 26 Q 16 26 16 21 Z"
            fill={`url(#resBody-${gid})`}
            stroke="#856334"
            strokeWidth="0.9"
          />
          {/* Accurate dynamic color bands */}
          <rect x="23" y="6.5" width="4" height="19" fill={b1} opacity="0.92" />
          <rect x="31.5" y="8.2" width="4" height="15.6" fill={b2} opacity="0.92" />
          <rect x="40" y="8.2" width="4" height="15.6" fill={b3} opacity="0.92" />
          <rect x="53" y="6.5" width="3.5" height="19" fill={b4} opacity="0.92" />
          {/* Glossy cylindrical highlight */}
          <rect x="19" y="9.5" width="42" height="2.5" rx="1.2" fill="#ffffff" opacity="0.35" />
          <text x="40" y="32" textAnchor="middle" fontSize="8" fontWeight="600" fill="#334155" fontFamily="monospace">
            {rLabel}
          </text>
        </g>
      );
    }

    case 'capacitor': {
      const cap = Number(component.props.capacitance ?? 100);
      const vCap = simState?.capacitorVoltage ?? 0;
      return (
        <g>
          <defs>
            <linearGradient id={`capCyl-${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="28%" stopColor="#2563eb" />
              <stop offset="55%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id={`capTop-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          {/* Metallic leads */}
          <rect x="14.5" y="44" width="3" height="20" fill="#94a3b8" />
          <rect x="30.5" y="44" width="3" height="20" fill="#64748b" />
          {/* Body */}
          <rect x="7" y="10" width="34" height="36" rx="4" fill={`url(#capCyl-${gid})`} stroke="#172554" strokeWidth="1" />
          {/* Polarity stripe */}
          <rect x="31" y="10" width="8" height="36" fill="#dbeafe" opacity="0.9" />
          <text x="35" y="21" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e3a8a">−</text>
          <text x="35" y="31" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e3a8a">−</text>
          <text x="35" y="41" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e3a8a">−</text>
          {/* Brushed aluminum top cap with vent cross */}
          <ellipse cx="24" cy="10" rx="17" ry="4.5" fill={`url(#capTop-${gid})`} stroke="#475569" strokeWidth="0.9" />
          <line x1="17" y1="8.2" x2="31" y2="11.8" stroke="#475569" strokeWidth="0.7" />
          <line x1="31" y1="8.2" x2="17" y2="11.8" stroke="#475569" strokeWidth="0.7" />
          <text x="19" y="28" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#eff6ff">{cap}µF</text>
          {isSimulating && (
            <text x="19" y="39" textAnchor="middle" fontSize="7" fill="#bae6fd" fontFamily="monospace">
              {vCap.toFixed(1)}V
            </text>
          )}
        </g>
      );
    }

    case 'inductor': {
      const l = Number(component.props.inductance ?? 100);
      return (
        <g>
          <defs>
            <linearGradient id={`coilCopper-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="35%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          {/* Leads */}
          <rect x="0" y="22.5" width="80" height="3" fill="#94a3b8" />
          {/* Dark ferrite core */}
          <rect x="14" y="13" width="52" height="18" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="0.9" />
          {/* Enameled copper windings */}
          {[18, 25, 32, 39, 46, 53].map((x) => (
            <rect key={x} x={x} y="9" width="5.5" height="26" rx="2.5" fill={`url(#coilCopper-${gid})`} stroke="#78350f" strokeWidth="0.6" />
          ))}
          <text x="40" y="35.5" textAnchor="middle" fontSize="8" fontWeight="600" fill="#334155" fontFamily="monospace">
            {l}mH
          </text>
        </g>
      );
    }

    case 'led_red':
    case 'led_green':
    case 'led_yellow': {
      const baseColor = String(component.props.color ?? '#ef4444');
      const lightTint =
        component.type === 'led_green' ? '#86efac' : component.type === 'led_yellow' ? '#fde68a' : '#fca5a5';
      const darkTint =
        component.type === 'led_green' ? '#14532d' : component.type === 'led_yellow' ? '#78350f' : '#7f1d1d';
      const brightness = isSimulating ? (simState?.brightness ?? 0) : 0;
      const isLit = brightness > 0.04;
      return (
        <g>
          <defs>
            <radialGradient id={`ledDome-${gid}`} cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor={isLit ? '#ffffff' : lightTint} stopOpacity={isLit ? '0.95' : '0.85'} />
              <stop offset="45%" stopColor={baseColor} stopOpacity={isLit ? '0.98' : '0.78'} />
              <stop offset="100%" stopColor={darkTint} stopOpacity={isLit ? '0.95' : '0.82'} />
            </radialGradient>
            <radialGradient id={`ledBloom-${gid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={baseColor} stopOpacity={0.55 * brightness} />
              <stop offset="55%" stopColor={baseColor} stopOpacity={0.2 * brightness} />
              <stop offset="100%" stopColor={baseColor} stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Metallic bent leads */}
          <rect x="14.5" y="38" width="3" height="26" fill="#94a3b8" />
          <rect x="30.5" y="38" width="3" height="26" fill="#cbd5e1" />
          {/* Realistic light bloom when powered */}
          {isLit && (
            <circle cx="24" cy="23" r={22 + brightness * 14} fill={`url(#ledBloom-${gid})`} className="pointer-events-none" />
          )}
          {/* Translucent domed body */}
          <path
            d="M 11 36 L 11 22 A 13 13 0 0 1 37 22 L 37 36 Z"
            fill={`url(#ledDome-${gid})`}
            stroke={simState?.overcurrent ? '#b45309' : darkTint}
            strokeWidth={simState?.overcurrent ? '1.8' : '1'}
          />
          {/* Internal anode/cathode lead frame */}
          <path d="M 17 36 L 17 25 L 22 25 L 22 21 L 20 21" fill="none" stroke="#334155" strokeWidth="1.2" opacity="0.45" />
          <path d="M 31 36 L 31 24 L 25 24 L 25 20" fill="none" stroke="#334155" strokeWidth="1.2" opacity="0.45" />
          {/* Base flange */}
          <path d="M 8 34 L 40 34 L 40 39 L 8 39 Z" fill={baseColor} stroke={darkTint} strokeWidth="0.9" />
          {/* Flat cathode side indicator */}
          <rect x="8" y="34" width="3.5" height="5" fill={darkTint} opacity="0.55" />
          {/* Specular highlight */}
          <ellipse cx="19" cy="17" rx="3" ry="5.5" transform="rotate(-18 19 17)" fill="#ffffff" opacity={isLit ? 0.72 : 0.45} />
          {/* Polarity markers */}
          <text x="13" y="55" textAnchor="end" fontSize="8" fontWeight="700" fill="#64748b">−</text>
          <text x="35" y="55" textAnchor="start" fontSize="8" fontWeight="700" fill="#dc2626">+</text>
          {simState?.overcurrent && isSimulating && (
            <text x="24" y="6" textAnchor="middle" fontSize="8" fontWeight="800" fill="#b45309">⚠ HIGH mA</text>
          )}
        </g>
      );
    }

    case 'diode':
    case 'zener_diode': {
      const isZener = component.type === 'zener_diode';
      return (
        <g>
          <defs>
            <linearGradient id={`dioBody-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isZener ? '#fb923c' : '#475569'} />
              <stop offset="35%" stopColor={isZener ? '#c2410c' : '#1e293b'} />
              <stop offset="100%" stopColor={isZener ? '#7c2d12' : '#020617'} />
            </linearGradient>
          </defs>
          <rect x="0" y="14.5" width="80" height="3" fill="#94a3b8" />
          <rect x="20" y="6.5" width="40" height="19" rx="3" fill={`url(#dioBody-${gid})`} stroke="#0f172a" strokeWidth="0.9" />
          {/* Cathode band */}
          <rect x="49" y="6.5" width="6.5" height="19" fill={isZener ? '#0f172a' : '#e2e8f0'} />
          {/* Specular sheen */}
          <rect x="22" y="9" width="36" height="2" rx="1" fill="#ffffff" opacity="0.28" />
          {/* Tiny symbol */}
          <polygon points="31,12 31,20 41,16" fill="#cbd5e1" opacity="0.85" />
          <text x="40" y="31.5" textAnchor="middle" fontSize="7.2" fontWeight="600" fill="#475569" fontFamily="monospace">
            {isZener ? 'ZENER 5.1V' : '1N4148'}
          </text>
        </g>
      );
    }

    case 'switch_slide': {
      const closed = Boolean(component.props.closed);
      return (
        <g
          onClick={(e) => {
            if (!isSimulating) return;
            e.stopPropagation();
            onInteractiveClick?.();
          }}
          className={isSimulating ? 'cursor-pointer' : undefined}
        >
          <rect x="0" y="-4" width="64" height="40" fill="transparent" />
          <defs>
            <linearGradient id={`swFrame-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          <rect x="14.5" y="30" width="3" height="10" fill="#94a3b8" />
          <rect x="46.5" y="30" width="3" height="10" fill="#94a3b8" />
          {/* Brushed metallic frame */}
          <rect x="4" y="7" width="56" height="24" rx="4" fill={`url(#swFrame-${gid})`} stroke="#475569" strokeWidth="1.1" />
          {/* Mounting screw eyelets */}
          <circle cx="9.5" cy="19" r="2.2" fill="#475569" />
          <circle cx="54.5" cy="19" r="2.2" fill="#475569" />
          {/* Recessed track */}
          <rect x="15" y="12" width="34" height="14" rx="2.5" fill="#0f172a" />
          {/* Sliding textured knob */}
          <rect
            x={closed ? 33 : 17}
            y="13.5"
            width="14"
            height="11"
            rx="1.8"
            fill={closed ? '#0f766e' : '#64748b'}
            stroke="#e2e8f0"
            strokeWidth="0.6"
          />
          <line x1={closed ? 37 : 21} y1="15.5" x2={closed ? 37 : 21} y2="22.5" stroke="#ffffff" strokeWidth="0.9" opacity="0.65" />
          <line x1={closed ? 40 : 24} y1="15.5" x2={closed ? 40 : 24} y2="22.5" stroke="#ffffff" strokeWidth="0.9" opacity="0.65" />
          <line x1={closed ? 43 : 27} y1="15.5" x2={closed ? 43 : 27} y2="22.5" stroke="#ffffff" strokeWidth="0.9" opacity="0.65" />
          <text x="32" y="4.5" textAnchor="middle" fontSize="7.5" fontWeight="700" fill={closed ? '#0f766e' : '#64748b'}>
            {closed ? 'CLOSED' : 'OPEN'}
          </text>
        </g>
      );
    }

    case 'push_button': {
      const pressed = Boolean(component.props.pressed);
      return (
        <g
          onClick={(e) => {
            if (!isSimulating) return;
            e.stopPropagation();
            onInteractiveClick?.();
          }}
          className={isSimulating ? 'cursor-pointer' : undefined}
        >
          <rect x="0" y="0" width="48" height="48" fill="transparent" />
          <defs>
            <radialGradient id={`btnCap-${gid}`} cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor={pressed ? '#14b8a6' : '#475569'} />
              <stop offset="100%" stopColor={pressed ? '#0f766e' : '#0f172a'} />
            </radialGradient>
          </defs>
          {/* Side leads */}
          <rect x="0" y="22.5" width="48" height="3" fill="#94a3b8" />
          {/* Metallic square tactile frame */}
          <rect x="6" y="6" width="36" height="36" rx="5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
          <rect x="10" y="10" width="28" height="28" rx="3" fill="#1e293b" />
          {/* Corner rivets */}
          <circle cx="10.5" cy="10.5" r="2" fill="#475569" />
          <circle cx="37.5" cy="10.5" r="2" fill="#475569" />
          <circle cx="10.5" cy="37.5" r="2" fill="#475569" />
          <circle cx="37.5" cy="37.5" r="2" fill="#475569" />
          {/* Tactile cap with pressed depth */}
          <circle
            cx="24"
            cy={pressed ? 25 : 23.5}
            r={pressed ? 10 : 10.8}
            fill={`url(#btnCap-${gid})`}
            stroke="#0f172a"
            strokeWidth="1"
          />
          <circle cx="24" cy={pressed ? 25 : 23.5} r="6.5" fill="none" stroke="#ffffff" strokeWidth="0.8" opacity="0.28" />
        </g>
      );
    }

    case 'potentiometer': {
      const pos = Number(component.props.position ?? 50);
      const angle = -135 + (pos / 100) * 270;
      return (
        <g>
          <defs>
            <linearGradient id={`potBody-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <radialGradient id={`potKnob-${gid}`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
          </defs>
          {/* Metallic pins */}
          <rect x="14.5" y="50" width="3" height="14" fill="#94a3b8" />
          <rect x="30.5" y="50" width="3" height="14" fill="#94a3b8" />
          <rect x="46.5" y="50" width="3" height="14" fill="#94a3b8" />
          {/* Blue trimmer/pot housing */}
          <rect x="6" y="4" width="52" height="46" rx="8" fill={`url(#potBody-${gid})`} stroke="#075985" strokeWidth="1.2" />
          <circle cx="32" cy="27" r="17" fill="#0f172a" opacity="0.25" />
          {/* Knurled circular dial */}
          <circle cx="32" cy="26" r="15.5" fill={`url(#potKnob-${gid})`} stroke="#334155" strokeWidth="1" />
          <g transform={`rotate(${angle}, 32, 26)`}>
            <rect x="30.2" y="13" width="3.6" height="12" rx="1.5" fill="#0f766e" />
          </g>
          <circle cx="32" cy="26" r="3" fill="#64748b" opacity="0.45" />
          <text x="32" y="47" textAnchor="middle" fontSize="7" fontWeight="700" fill="#e0f2fe" fontFamily="monospace">
            {pos}%
          </text>
        </g>
      );
    }

    case 'transistor_npn':
    case 'transistor_pnp':
      return (
        <g>
          <defs>
            <linearGradient id={`to92-${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="30%" stopColor="#334155" />
              <stop offset="65%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          {/* 3 metallic TO-92 leads */}
          <rect x="14.7" y="42" width="2.6" height="22" fill="#94a3b8" />
          <rect x="26.7" y="42" width="2.6" height="22" fill="#94a3b8" />
          <rect x="38.7" y="42" width="2.6" height="22" fill="#94a3b8" />
          {/* Flat-front TO-92 epoxy package */}
          <path d="M 9 42 L 9 19 A 19 15 0 0 1 47 19 L 47 42 Z" fill={`url(#to92-${gid})`} stroke="#020617" strokeWidth="1" />
          <rect x="9" y="38" width="38" height="4" fill="#475569" opacity="0.4" />
          <text x="28" y="24" textAnchor="middle" fontSize="8" fontWeight="700" fill="#f8fafc">
            {component.type === 'transistor_npn' ? '2N2222' : '2N3906'}
          </text>
          <text x="28" y="33" textAnchor="middle" fontSize="7" fontWeight="600" fill={simState?.active ? '#2dd4bf' : '#94a3b8'}>
            {component.type === 'transistor_npn' ? 'NPN · C B E' : 'PNP · E B C'}
          </text>
        </g>
      );

    case 'arduino_uno': {
      const led13 = isSimulating && Boolean(simState?.arduinoLed13);
      const txBlink = isSimulating && Math.floor((simState?.arduinoPins?.['D13'] ?? 0) * 10) % 2 === 1;
      const rxBlink = isSimulating && Boolean(simState?.arduinoSerial && simState.arduinoSerial.length > 0);
      return (
        <g>
          <defs>
            {/* Deep authentic Arduino PCB gradient (#00878F -> #006468) */}
            <linearGradient id={`unoPcb-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0b8e94" />
              <stop offset="40%" stopColor="#006f74" />
              <stop offset="100%" stopColor="#004d50" />
            </linearGradient>
            {/* Brushed metallic USB-B housing */}
            <linearGradient id={`usbMetal-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" />
              <stop offset="28%" stopColor="#cbd5e1" />
              <stop offset="68%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id={`icBody-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>

          {/* PCB body with top-left specular bevel highlight (288x176 for full Uno R3 pinout) */}
          <path
            d="M 6 0 L 282 0 Q 288 0 288 6 L 288 170 Q 288 176 282 176 L 6 176 Q 0 176 0 170 L 0 6 Q 0 0 6 0 Z"
            fill={`url(#unoPcb-${gid})`}
            stroke="#003c3f"
            strokeWidth="1.5"
          />
          <path
            d="M 6 1.5 L 282 1.5 M 1.5 6 L 1.5 170"
            stroke="#5eead4"
            strokeWidth="1"
            opacity="0.32"
            fill="none"
          />
          {/* Micro SMD resistors & ceramic capacitors */}
          <g>
            {[
              [48, 36], [48, 44], [48, 52],
              [238, 128], [248, 128], [258, 128],
            ].map(([sx, sy], i) => (
              <g key={`smd-${i}`}>
                <rect x={sx - 1} y={sy} width="2" height="3.2" fill="#e2e8f0" />
                <rect x={sx + 1} y={sy} width="4" height="3.2" fill={i < 3 ? '#1e293b' : '#b45309'} />
                <rect x={sx + 5} y={sy} width="2" height="3.2" fill="#e2e8f0" />
              </g>
            ))}
            {/* ATmega16U2 USB-to-serial chip */}
            <rect x="46" y="64" width="14" height="14" rx="1" fill="#0f172a" stroke="#475569" strokeWidth="0.6" />
          </g>

          {/* Subtle silkscreen copper traces */}
          <g stroke="#00b4bd" strokeWidth="1" opacity="0.32" fill="none">
            <path d="M 64 16 L 64 42 L 106 72" />
            <path d="M 80 16 L 80 42 L 116 72" />
            <path d="M 96 16 L 96 52 L 126 72" />
            <path d="M 112 16 L 112 52 L 136 72" />
            <path d="M 160 16 L 160 72" />
            <path d="M 176 16 L 176 72" />
            <path d="M 192 16 L 192 72" />
            <path d="M 224 16 L 224 72" />
            <path d="M 240 16 L 240 72" />
            <path d="M 192 160 L 192 112" />
            <path d="M 208 160 L 208 112" />
            <path d="M 224 160 L 224 112" />
            <path d="M 240 160 L 240 112" />
            <path d="M 256 160 L 256 112" />
            <path d="M 272 160 L 272 112" />
          </g>

          {/* 4 Mounting holes */}
          {[
            [14, 14],
            [274, 34],
            [274, 142],
            [48, 162],
          ].map(([hx, hy]) => (
            <g key={`${hx}-${hy}`}>
              <circle cx={hx} cy={hy} r="5" fill="#d9c68a" opacity="0.85" />
              <circle cx={hx} cy={hy} r="3" fill="#ffffff" stroke="#004e54" strokeWidth="0.6" />
            </g>
          ))}

          {/* Tactile Reset Button (top-left) */}
          <g>
            <rect x="34" y="8" width="14" height="14" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
            <circle cx="41" cy="15" r="4.2" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.6" />
            <text x="41" y="27.5" textAnchor="middle" fontSize="5.2" fontWeight="700" fill="#e0f2fe">RESET</text>
          </g>

          {/* Brushed metallic USB-B connector */}
          <g>
            <rect x="-5" y="31" width="38" height="36" rx="2" fill={`url(#usbMetal-${gid})`} stroke="#475569" strokeWidth="1" />
            <rect x="2" y="36" width="24" height="26" rx="1" fill="none" stroke="#f8fafc" strokeWidth="0.8" opacity="0.55" />
            <rect x="-5" y="38" width="4" height="22" fill="#334155" opacity="0.6" />
          </g>

          {/* Voltage regulator + filter capacitors */}
          <g>
            <rect x="44" y="98" width="16" height="12" rx="1" fill="#1e293b" />
            <rect x="41" y="100" width="3" height="8" fill="#cbd5e1" />
            <circle cx="52" cy="134" r="6.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
            <path d="M 46 134 A 6 6 0 0 1 58 134" fill="#1e293b" opacity="0.65" />
            <circle cx="52" cy="150" r="6.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
          </g>

          {/* Matte-black DC Barrel Jack */}
          <g>
            <rect x="-5" y="116" width="40" height="34" rx="2" fill="#0f172a" stroke="#020617" strokeWidth="1" />
            <rect x="0" y="121" width="30" height="24" rx="1" fill="#1e293b" />
            <rect x="-5" y="126" width="6" height="14" fill="#334155" opacity="0.7" />
          </g>

          {/* Crystal Oscillator (16MHz silver can) */}
          <g>
            <rect x="92" y="118" width="24" height="10" rx="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.8" />
            <text x="104" y="125" textAnchor="middle" fontSize="5" fontWeight="600" fill="#475569" fontFamily="monospace">16MHz</text>
          </g>

          {/* ATmega328P DIP IC inside socket */}
          <g>
            {/* IC socket base */}
            <rect x="108" y="72" width="122" height="34" rx="2" fill="#020617" opacity="0.75" />
            {/* DIP pins along top & bottom */}
            {Array.from({ length: 14 }).map((_, i) => {
              const px = 114 + i * 8;
              return (
                <g key={i}>
                  <rect x={px} y="70" width="3.2" height="4" fill="#cbd5e1" />
                  <rect x={px} y="104" width="3.2" height="4" fill="#cbd5e1" />
                </g>
              );
            })}
            {/* IC body */}
            <rect x="110" y="74" width="118" height="30" rx="1.5" fill={`url(#icBody-${gid})`} stroke="#475569" strokeWidth="0.6" />
            {/* Pin-1 semicircular notch */}
            <path d="M 110 85 A 4 4 0 0 1 110 93" fill="#00878F" opacity="0.7" />
            <text x="169" y="88" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#e2e8f0" fontFamily="monospace" letterSpacing="0.5">
              ATmega328P
            </text>
            <text x="169" y="97" textAnchor="middle" fontSize="5.5" fill="#94a3b8" fontFamily="monospace">
              28-PDIP · 16MHz
            </text>
          </g>

          {/* Authentic Arduino silkscreen branding */}
          <text x="116" y="54" fontSize="14" fontWeight="700" fill="#ffffff" letterSpacing="1.2" fontFamily="Plus Jakarta Sans, sans-serif">
            ARDUINO
          </text>
          <rect x="192" y="42" width="32" height="14" rx="2" fill="#ffffff" />
          <text x="208" y="52.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#006D77">UNO</text>
          <text x="169" y="64" textAnchor="middle" fontSize="6" fontWeight="600" fill="#ccfbf1" letterSpacing="0.8">
            R3 · CIRCUITCRAFT
          </text>

          {/* Live onboard SMD LEDs (L, TX, RX, ON) */}
          <g>
            {/* L (Pin 13) */}
            <rect x="61" y="34" width="6" height="4" rx="0.8" fill={led13 ? '#fbbf24' : '#334155'} stroke="#004e54" strokeWidth="0.5" />
            {led13 && <circle cx="64" cy="36" r="8" fill="#f59e0b" opacity="0.4" />}
            <text x="72" y="38.5" fontSize="6" fontWeight="700" fill="#e0f2fe">L</text>

            {/* TX */}
            <rect x="61" y="44" width="6" height="4" rx="0.8" fill={txBlink ? '#f59e0b' : '#334155'} stroke="#004e54" strokeWidth="0.5" />
            <text x="72" y="48.5" fontSize="6" fontWeight="700" fill="#e0f2fe">TX</text>

            {/* RX */}
            <rect x="61" y="54" width="6" height="4" rx="0.8" fill={rxBlink ? '#f59e0b' : '#334155'} stroke="#004e54" strokeWidth="0.5" />
            <text x="72" y="58.5" fontSize="6" fontWeight="700" fill="#e0f2fe">RX</text>

            {/* ON Power LED */}
            <rect x="252" y="114" width="7" height="4.5" rx="0.8" fill={isSimulating ? '#4ade80' : '#334155'} stroke="#004e54" strokeWidth="0.5" />
            {isSimulating && <circle cx="255.5" cy="116.2" r="8.5" fill="#22c55e" opacity="0.38" />}
            <text x="247" y="118.5" textAnchor="end" fontSize="6.5" fontWeight="700" fill="#e0f2fe">ON</text>
          </g>

          {/* Full Female Pin Header Housings */}
          <rect x="54" y="0" width="228" height="15" rx="1.5" fill="#0f172a" stroke="#020617" strokeWidth="0.8" />
          <rect x="54" y="161" width="116" height="15" rx="1.5" fill="#0f172a" stroke="#020617" strokeWidth="0.8" />
          <rect x="182" y="161" width="100" height="15" rx="1.5" fill="#0f172a" stroke="#020617" strokeWidth="0.8" />

          {/* Individual gold/dark sockets & silkscreen labels */}
          {def.pins.map((p) => {
            const isTop = p.y === 0;
            const v = simState?.arduinoPins?.[p.id];
            const isHigh = isSimulating && v !== undefined && v >= 2.5 && p.direction === 'digital';
            return (
              <g key={p.id}>
                <rect
                  x={p.x - 3.6}
                  y={isTop ? 3.5 : 164.5}
                  width="7.2"
                  height="7.5"
                  rx="0.8"
                  fill="#020617"
                  stroke={isHigh ? '#fbbf24' : '#64748b'}
                  strokeWidth="0.7"
                />
                <rect
                  x={p.x - 1.6}
                  y={isTop ? 5.5 : 166.5}
                  width="3.2"
                  height="3.2"
                  fill="#eab308"
                  opacity="0.75"
                />
                <text
                  x={p.x}
                  y={isTop ? 24.5 : 155.5}
                  textAnchor="middle"
                  fontSize={p.label.length >= 3 ? '5.6' : '7'}
                  fontWeight="800"
                  fill={isHigh ? '#fde68a' : '#ffffff'}
                  fontFamily="monospace"
                >
                  {p.label}
                </text>
              </g>
            );
          })}
          {/* Tiny TX/RX markers under D1 / D0 */}
          <text x="256" y="31" textAnchor="middle" fontSize="4.5" fontWeight="700" fill="#fde68a">TX</text>
          <text x="272" y="31" textAnchor="middle" fontSize="4.5" fontWeight="700" fill="#fde68a">RX</text>
          {/* Header group captions */}
          <text x="160" y="31" textAnchor="middle" fontSize="5" fontWeight="700" fill="#bae6fd" letterSpacing="0.8">
            DIGITAL (PWM ~)
          </text>
          <text x="112" y="146" textAnchor="middle" fontSize="5" fontWeight="700" fill="#bae6fd" letterSpacing="0.6">
            POWER
          </text>
          <text x="232" y="146" textAnchor="middle" fontSize="5" fontWeight="700" fill="#bae6fd" letterSpacing="0.6">
            ANALOG IN
          </text>
        </g>
      );
    }

    case 'sensor_ldr': {
      const light = Number(component.props.lightLevel ?? 65);
      return (
        <g>
          <defs>
            <radialGradient id={`ldrFace-${gid}`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
          </defs>
          <rect x="14.5" y="32" width="3" height="16" fill="#94a3b8" />
          <rect x="46.5" y="32" width="3" height="16" fill="#94a3b8" />
          <ellipse cx="32" cy="19" rx="20" ry="14" fill={`url(#ldrFace-${gid})`} stroke="#92400e" strokeWidth="1.4" />
          {/* Serpentine CdS track */}
          <path
            d="M 18 19 L 22 12 L 26 26 L 30 12 L 34 26 L 38 12 L 42 26 L 46 19"
            fill="none"
            stroke="#78350f"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="26" cy="13" rx="6" ry="3" fill="#ffffff" opacity="0.35" />
          <text x="32" y="42" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#475569" fontFamily="monospace">
            {light}% lux
          </text>
        </g>
      );
    }

    case 'sensor_tmp36': {
      const temp = Number(component.props.temperature ?? 25);
      return (
        <g>
          <defs>
            <linearGradient id={`tmpBody-${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="35%" stopColor="#334155" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect x="14.7" y="40" width="2.6" height="16" fill="#94a3b8" />
          <rect x="30.7" y="40" width="2.6" height="16" fill="#94a3b8" />
          <rect x="46.7" y="40" width="2.6" height="16" fill="#94a3b8" />
          <path d="M 10 40 L 10 16 A 22 12 0 0 1 54 16 L 54 40 Z" fill={`url(#tmpBody-${gid})`} stroke="#020617" strokeWidth="1" />
          <text x="32" y="25" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#f8fafc">TMP36</text>
          <text x="32" y="35" textAnchor="middle" fontSize="7.5" fill="#2dd4bf" fontFamily="monospace">{temp}°C</text>
        </g>
      );
    }

    case 'sensor_ultrasonic': {
      const dist = Number(component.props.distanceCm ?? 42);
      return (
        <g>
          <defs>
            <linearGradient id={`usPcb-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <radialGradient id={`usMesh-${gid}`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="70%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </radialGradient>
          </defs>
          {/* PCB */}
          <rect x="0" y="4" width="96" height="44" rx="5" fill={`url(#usPcb-${gid})`} stroke="#075985" strokeWidth="1.2" />
          {/* Left transducer with woven metallic mesh grid */}
          <circle cx="24" cy="26" r="14.5" fill={`url(#usMesh-${gid})`} stroke="#334155" strokeWidth="1.2" />
          <circle cx="24" cy="26" r="10.5" fill="#1e293b" />
          <g stroke="#64748b" strokeWidth="0.55" opacity="0.65">
            <line x1="15" y1="22" x2="33" y2="22" />
            <line x1="14" y1="26" x2="34" y2="26" />
            <line x1="15" y1="30" x2="33" y2="30" />
            <line x1="20" y1="17" x2="20" y2="35" />
            <line x1="24" y1="16" x2="24" y2="36" />
            <line x1="28" y1="17" x2="28" y2="35" />
          </g>
          {/* Right transducer with woven metallic mesh grid */}
          <circle cx="72" cy="26" r="14.5" fill={`url(#usMesh-${gid})`} stroke="#334155" strokeWidth="1.2" />
          <circle cx="72" cy="26" r="10.5" fill="#1e293b" />
          <g stroke="#64748b" strokeWidth="0.55" opacity="0.65">
            <line x1="63" y1="22" x2="81" y2="22" />
            <line x1="62" y1="26" x2="82" y2="26" />
            <line x1="63" y1="30" x2="81" y2="30" />
            <line x1="68" y1="17" x2="68" y2="35" />
            <line x1="72" y1="16" x2="72" y2="36" />
            <line x1="76" y1="17" x2="76" y2="35" />
          </g>
          {/* Center silver crystal */}
          <rect x="43" y="21" width="10" height="5" rx="2.5" fill="#e2e8f0" stroke="#475569" strokeWidth="0.6" />
          <text x="48" y="15" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#e0f2fe" fontFamily="monospace">
            {dist}cm
          </text>
          {/* Header pins */}
          <rect x="22.8" y="48" width="2.4" height="8" fill="#cbd5e1" />
          <rect x="38.8" y="48" width="2.4" height="8" fill="#cbd5e1" />
          <rect x="54.8" y="48" width="2.4" height="8" fill="#cbd5e1" />
          <rect x="70.8" y="48" width="2.4" height="8" fill="#cbd5e1" />
        </g>
      );
    }

    case 'dc_motor': {
      const rpm = isSimulating ? (simState?.rpm ?? 0) : 0;
      const spinning = rpm > 0.05;
      const duration = spinning ? Math.max(0.2, 1.4 - rpm * 1.1) : 0;
      return (
        <g>
          <defs>
            <linearGradient id={`motMetal-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="48%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
          </defs>
          <line x1="24" y1="54" x2="24" y2="72" stroke="#dc2626" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="56" y1="54" x2="56" y2="72" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="11" y="14" width="58" height="44" rx="11" fill={`url(#motMetal-${gid})`} stroke="#475569" strokeWidth="1.2" />
          <circle cx="40" cy="36" r="17" fill="#e2e8f0" stroke="#475569" strokeWidth="1.1" />
          <g>
            {spinning && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 40 36"
                to="360 40 36"
                dur={`${duration.toFixed(2)}s`}
                repeatCount="indefinite"
              />
            )}
            <line x1="40" y1="21" x2="40" y2="51" stroke={spinning ? '#0f766e' : '#334155'} strokeWidth="4" strokeLinecap="round" />
            <line x1="25" y1="36" x2="55" y2="36" stroke={spinning ? '#0f766e' : '#334155'} strokeWidth="4" strokeLinecap="round" />
          </g>
          <circle cx="40" cy="36" r="4.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.9" />
          <text x="40" y="9" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
            {spinning ? `${Math.round(rpm * 100)}% RPM` : 'DC MOTOR'}
          </text>
        </g>
      );
    }

    case 'buzzer': {
      const active = isSimulating && Boolean(simState?.active);
      return (
        <g>
          <defs>
            <radialGradient id={`buzBody-${gid}`} cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <line x1="16" y1="42" x2="16" y2="56" stroke="#dc2626" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="40" y1="42" x2="40" y2="56" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
          {active && (
            <>
              <circle cx="28" cy="24" r="24" fill="none" stroke="#d97706" strokeWidth="1.6" className="buzzer-pulse" />
              <circle cx="28" cy="24" r="29" fill="none" stroke="#d97706" strokeWidth="1" opacity="0.4" />
            </>
          )}
          <circle cx="28" cy="24" r="20" fill={`url(#buzBody-${gid})`} stroke={active ? '#d97706' : '#0f172a'} strokeWidth="1.5" />
          <circle cx="28" cy="24" r="14" fill="none" stroke="#475569" strokeWidth="0.8" />
          <circle cx="28" cy="24" r="5.5" fill={active ? '#f59e0b' : '#eab308'} opacity={active ? 1 : 0.72} />
          <text x="15" y="13" fontSize="8" fontWeight="800" fill="#cbd5e1">+</text>
        </g>
      );
    }

    case 'breadboard': {
      const width = BREADBOARD_COLS * BREADBOARD_PITCH + 32;
      return (
        <g>
          <rect x="0" y="0" width={width} height="272" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.4" />
          <rect x="3" y="3" width={width - 6} height="266" rx="6" fill="#f8fafc" />
          {/* Power rail stripes */}
          <line x1="16" y1="9" x2={width - 16} y2="9" stroke="#ef4444" strokeWidth="1.8" opacity="0.8" />
          <line x1="16" y1="39" x2={width - 16} y2="39" stroke="#2563eb" strokeWidth="1.8" opacity="0.65" />
          <line x1="16" y1="233" x2={width - 16} y2="233" stroke="#ef4444" strokeWidth="1.8" opacity="0.8" />
          <line x1="16" y1="263" x2={width - 16} y2="263" stroke="#2563eb" strokeWidth="1.8" opacity="0.65" />
          {/* Center trench */}
          <rect x="10" y="129" width={width - 20} height="14" rx="2.5" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="0.8" />
          {/* Plus / minus labels */}
          <text x="9" y="19" fontSize="9.5" fontWeight="800" fill="#dc2626">+</text>
          <text x="9" y="35" fontSize="9.5" fontWeight="800" fill="#2563eb">−</text>
          <text x="9" y="243" fontSize="9.5" fontWeight="800" fill="#dc2626">+</text>
          <text x="9" y="259" fontSize="9.5" fontWeight="800" fill="#2563eb">−</text>
          {/* Socket holes */}
          {def.pins.map((p) => (
            <g key={p.id}>
              <rect x={p.x - 3.3} y={p.y - 3.3} width="6.6" height="6.6" rx="1.2" fill="#e2e8f0" />
              <rect x={p.x - 2} y={p.y - 2} width="4" height="4" rx="0.6" fill="#334155" />
            </g>
          ))}
        </g>
      );
    }

    default:
      return (
        <ExtraComponentSvg
          component={component}
          simState={simState}
          isSimulating={isSimulating}
          onInteractiveClick={onInteractiveClick}
        />
      );
  }
};

/**
 * Reusable realistic SVG thumbnail for the Component Sidebar and drag ghost preview.
 */
export const ComponentThumbnail: React.FC<{ type: ComponentType; className?: string }> = ({
  type,
  className = 'w-14 h-11',
}) => {
  const def = COMPONENT_CATALOG[type];
  const mockComponent: CircuitComponent = {
    id: `thumb-${type}`,
    type,
    label: '',
    x: 0,
    y: 0,
    rotation: 0,
    props: { ...def.defaultProps },
  };
  const pad = 6;
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${def.width + pad * 2} ${def.height + pad * 2}`}
      className={`${className} overflow-visible pointer-events-none`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <ComponentSvg component={mockComponent} isSimulating={false} />
    </svg>
  );
};
