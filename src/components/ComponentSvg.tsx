import React from 'react';
import { BREADBOARD_COLS, BREADBOARD_PITCH, COMPONENT_CATALOG } from '../data/components';
import { CircuitComponent, ComponentSimulationState } from '../types/circuit';

interface ComponentSvgProps {
  component: CircuitComponent;
  simState?: ComponentSimulationState;
  isSimulating: boolean;
  onInteractiveClick?: () => void;
}

export const ComponentSvg: React.FC<ComponentSvgProps> = ({
  component,
  simState,
  isSimulating,
  onInteractiveClick,
}) => {
  const def = COMPONENT_CATALOG[component.type];

  switch (component.type) {
    case 'battery_9v':
      return (
        <g>
          {/* Terminal caps */}
          <rect x="20" y="0" width="8" height="10" rx="1.5" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
          <rect x="36" y="0" width="8" height="10" rx="1.5" fill="#64748b" stroke="#334155" strokeWidth="1" />
          {/* Body */}
          <rect x="4" y="10" width="56" height="82" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="4" y="10" width="56" height="22" rx="4" fill="#d97706" />
          <text x="24" y="25" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">+</text>
          <text x="40" y="25" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">−</text>
          <text x="32" y="56" textAnchor="middle" fontSize="15" fontWeight="700" fill="#f8fafc">
            {Number(component.props.voltage ?? 9)}V
          </text>
          <text x="32" y="72" textAnchor="middle" fontSize="8" fill="#cbd5e1" fontFamily="monospace">
            {component.label}
          </text>
        </g>
      );

    case 'battery_aa':
      return (
        <g>
          <rect x="0" y="6" width="88" height="44" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
          <rect x="4" y="10" width="76" height="16" rx="2" fill="#0f766e" />
          <rect x="4" y="30" width="76" height="16" rx="2" fill="#0f766e" />
          <rect x="88" y="17" width="8" height="6" fill="#dc2626" />
          <rect x="88" y="33" width="8" height="6" fill="#1e293b" />
          <text x="42" y="22" textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">1.5V AA</text>
          <text x="42" y="42" textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">1.5V AA</text>
        </g>
      );

    case 'dc_supply':
      return (
        <g>
          <rect x="0" y="0" width="104" height="72" rx="6" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          <rect x="10" y="10" width="84" height="28" rx="3" fill="#0f172a" />
          <text x="52" y="29" textAnchor="middle" fontSize="14" fontWeight="700" fill="#5eead4" fontFamily="monospace">
            {Number(component.props.voltage ?? 5).toFixed(1)} V
          </text>
          <text x="52" y="54" textAnchor="middle" fontSize="9" fontWeight="600" fill="#475569">
            DC SUPPLY
          </text>
          <line x1="104" y1="24" x2="112" y2="24" stroke="#dc2626" strokeWidth="2.5" />
          <line x1="104" y1="48" x2="112" y2="48" stroke="#1e293b" strokeWidth="2.5" />
          <text x="98" y="27" textAnchor="end" fontSize="9" fontWeight="700" fill="#dc2626">+</text>
          <text x="98" y="51" textAnchor="end" fontSize="9" fontWeight="700" fill="#1e293b">−</text>
        </g>
      );

    case 'resistor': {
      const r = Number(component.props.resistance ?? 220);
      const rLabel = r >= 1000 ? `${(r / 1000).toFixed(r % 1000 === 0 ? 0 : 1)}kΩ` : `${r}Ω`;
      return (
        <g>
          <line x1="0" y1="16" x2="80" y2="16" stroke="#64748b" strokeWidth="2.5" />
          <rect x="16" y="7" width="48" height="18" rx="6" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
          {/* Resistor color bands */}
          <rect x="24" y="7.5" width="4" height="17" fill="#dc2626" />
          <rect x="33" y="7.5" width="4" height="17" fill="#dc2626" />
          <rect x="42" y="7.5" width="4" height="17" fill="#78350f" />
          <rect x="52" y="7.5" width="3" height="17" fill="#d97706" />
          <text x="40" y="31" textAnchor="middle" fontSize="9" fontWeight="600" fill="#334155" fontFamily="monospace">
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
          <line x1="16" y1="44" x2="16" y2="64" stroke="#64748b" strokeWidth="2.5" />
          <line x1="32" y1="44" x2="32" y2="64" stroke="#64748b" strokeWidth="2.5" />
          <rect x="6" y="6" width="36" height="40" rx="5" fill="#0f766e" stroke="#115e59" strokeWidth="1.2" />
          <rect x="30" y="6" width="8" height="40" rx="2" fill="#e2e8f0" opacity="0.85" />
          <text x="20" y="24" textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">{cap}µF</text>
          {isSimulating && (
            <text x="20" y="36" textAnchor="middle" fontSize="7.5" fill="#ccfbf1" fontFamily="monospace">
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
          <line x1="0" y1="24" x2="16" y2="24" stroke="#64748b" strokeWidth="2.5" />
          <path
            d="M 16 24 A 6 10 0 0 1 28 24 A 6 10 0 0 1 40 24 A 6 10 0 0 1 52 24 A 6 10 0 0 1 64 24"
            fill="none"
            stroke="#0f766e"
            strokeWidth="2.6"
          />
          <line x1="64" y1="24" x2="80" y2="24" stroke="#64748b" strokeWidth="2.5" />
          <text x="40" y="35" textAnchor="middle" fontSize="9" fontWeight="600" fill="#334155" fontFamily="monospace">
            {l}mH
          </text>
        </g>
      );
    }

    case 'led_red':
    case 'led_green':
    case 'led_yellow': {
      const baseColor = String(component.props.color ?? '#ef4444');
      const brightness = isSimulating ? (simState?.brightness ?? 0) : 0;
      const isLit = brightness > 0.04;
      return (
        <g>
          {/* Legs */}
          <line x1="16" y1="38" x2="16" y2="64" stroke="#64748b" strokeWidth="2.5" />
          <line x1="32" y1="38" x2="32" y2="64" stroke="#64748b" strokeWidth="2.5" />
          {/* Subtle illumination ring when active (no neon blur) */}
          {isLit && (
            <circle
              cx="24"
              cy="24"
              r={18 + brightness * 6}
              fill={baseColor}
              opacity={0.14 + brightness * 0.2}
            />
          )}
          {/* Dome */}
          <path
            d="M 12 36 L 12 22 A 12 12 0 0 1 36 22 L 36 36 Z"
            fill={baseColor}
            opacity={isLit ? 0.98 : 0.45}
            stroke={simState?.overcurrent ? '#b45309' : '#334155'}
            strokeWidth={simState?.overcurrent ? '2' : '1.2'}
          />
          {/* Base rim */}
          <rect x="9" y="34" width="30" height="5" rx="1.5" fill={baseColor} stroke="#334155" strokeWidth="1" />
          {/* Specular highlight */}
          <ellipse cx="20" cy="18" rx="3" ry="5" fill="#ffffff" opacity="0.45" />
          {/* Polarity markers */}
          <text x="16" y="54" textAnchor="end" fontSize="8" fill="#64748b">−</text>
          <text x="34" y="54" textAnchor="start" fontSize="8" fill="#dc2626">+</text>
          {simState?.overcurrent && isSimulating && (
            <text x="24" y="8" textAnchor="middle" fontSize="8" fontWeight="700" fill="#b45309">!</text>
          )}
        </g>
      );
    }

    case 'diode':
    case 'zener_diode':
      return (
        <g>
          <line x1="0" y1="16" x2="80" y2="16" stroke="#64748b" strokeWidth="2.5" />
          <rect x="20" y="6" width="40" height="20" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
          {/* Cathode band */}
          <rect x="50" y="6" width="6" height="20" fill={component.type === 'zener_diode' ? '#d97706' : '#e2e8f0'} />
          <polygon points="30,11 30,21 44,16" fill="#94a3b8" />
          <text x="40" y="31" textAnchor="middle" fontSize="8" fill="#475569" fontFamily="monospace">
            {component.type === 'zener_diode' ? 'ZENER' : 'DIODE'}
          </text>
        </g>
      );

    case 'switch_slide': {
      const closed = Boolean(component.props.closed);
      return (
        <g onClick={(e) => { e.stopPropagation(); onInteractiveClick?.(); }} className="cursor-pointer">
          <line x1="16" y1="30" x2="16" y2="40" stroke="#64748b" strokeWidth="2.5" />
          <line x1="48" y1="30" x2="48" y2="40" stroke="#64748b" strokeWidth="2.5" />
          <rect x="4" y="6" width="56" height="24" rx="4" fill="#f1f5f9" stroke="#334155" strokeWidth="1.2" />
          <rect x="10" y="12" width="44" height="12" rx="6" fill={closed ? '#0f766e' : '#94a3b8'} />
          <circle cx={closed ? 44 : 20} cy="18" r="5" fill="#ffffff" stroke="#334155" strokeWidth="1" />
          <text x="32" y="4" textAnchor="middle" fontSize="8" fontWeight="600" fill={closed ? '#0f766e' : '#64748b'}>
            {closed ? 'ON' : 'OFF'}
          </text>
        </g>
      );
    }

    case 'push_button': {
      const pressed = Boolean(component.props.pressed);
      return (
        <g onClick={(e) => { e.stopPropagation(); onInteractiveClick?.(); }} className="cursor-pointer">
          <line x1="0" y1="24" x2="48" y2="24" stroke="#64748b" strokeWidth="2.5" />
          <rect x="8" y="8" width="32" height="32" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="10" fill={pressed ? '#0f766e' : '#475569'} stroke="#1e293b" strokeWidth="1" />
          <circle cx="24" cy="24" r="6" fill={pressed ? '#5eead4' : '#94a3b8'} opacity={pressed ? 0.9 : 0.4} />
        </g>
      );
    }

    case 'potentiometer': {
      const pos = Number(component.props.position ?? 50);
      const angle = -135 + (pos / 100) * 270;
      return (
        <g>
          <line x1="16" y1="50" x2="16" y2="64" stroke="#64748b" strokeWidth="2.5" />
          <line x1="32" y1="50" x2="32" y2="64" stroke="#64748b" strokeWidth="2.5" />
          <line x1="48" y1="50" x2="48" y2="64" stroke="#64748b" strokeWidth="2.5" />
          <rect x="8" y="6" width="48" height="44" rx="8" fill="#0f766e" stroke="#115e59" strokeWidth="1.2" />
          <circle cx="32" cy="28" r="14" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
          <g transform={`rotate(${angle}, 32, 28)`}>
            <line x1="32" y1="28" x2="32" y2="16" stroke="#0f766e" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <text x="32" y="48" textAnchor="middle" fontSize="7" fontWeight="600" fill="#ffffff">{pos}%</text>
        </g>
      );
    }

    case 'transistor_npn':
    case 'transistor_pnp':
      return (
        <g>
          <line x1="16" y1="42" x2="16" y2="64" stroke="#64748b" strokeWidth="2.2" />
          <line x1="28" y1="42" x2="28" y2="64" stroke="#64748b" strokeWidth="2.2" />
          <line x1="40" y1="42" x2="40" y2="64" stroke="#64748b" strokeWidth="2.2" />
          <path d="M 10 42 L 10 18 A 18 14 0 0 1 46 18 L 46 42 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          <text x="28" y="29" textAnchor="middle" fontSize="9" fontWeight="700" fill="#f8fafc">
            {component.type === 'transistor_npn' ? 'NPN' : 'PNP'}
          </text>
          <text x="28" y="38" textAnchor="middle" fontSize="7" fill={simState?.active ? '#5eead4' : '#94a3b8'}>
            {component.type === 'transistor_npn' ? 'C  B  E' : 'E  B  C'}
          </text>
        </g>
      );

    case 'arduino_uno': {
      const led13 = isSimulating && Boolean(simState?.arduinoLed13);
      return (
        <g>
          {/* PCB */}
          <rect x="0" y="0" width="240" height="176" rx="8" fill="#0f766e" stroke="#115e59" strokeWidth="2" />
          {/* USB port */}
          <rect x="-4" y="30" width="32" height="36" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          {/* Power jack */}
          <rect x="-4" y="114" width="36" height="34" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          {/* Main ATmega328P IC */}
          <rect x="92" y="72" width="112" height="32" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
          <text x="148" y="91" textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="monospace">ATmega328P</text>
          {/* Board branding */}
          <text x="64" y="54" fontSize="13" fontWeight="700" fill="#ffffff" letterSpacing="0.5">ARDUINO</text>
          <text x="64" y="67" fontSize="9" fontWeight="600" fill="#ccfbf1">UNO R3</text>
          {/* ON LED */}
          <circle cx="212" cy="116" r="4" fill={isSimulating ? '#22c55e' : '#334155'} stroke="#0f172a" strokeWidth="0.8" />
          <text x="202" y="119" textAnchor="end" fontSize="7" fill="#ccfbf1">ON</text>
          {/* Pin 13 built-in LED */}
          <circle cx="64" cy="30" r="4" fill={led13 ? '#f59e0b' : '#334155'} stroke="#0f172a" strokeWidth="0.8" />
          <text x="72" y="33" fontSize="7" fill="#ccfbf1">L</text>
          {/* Header strips */}
          <rect x="54" y="0" width="180" height="16" rx="2" fill="#1e293b" />
          <rect x="70" y="160" width="68" height="16" rx="2" fill="#1e293b" />
          <rect x="150" y="160" width="68" height="16" rx="2" fill="#1e293b" />
          {/* Pin labels */}
          {def.pins.map((p) => {
            const isTop = p.y === 0;
            const v = simState?.arduinoPins?.[p.id];
            const isHigh = isSimulating && v !== undefined && v >= 2.5 && p.direction === 'digital';
            return (
              <g key={p.id}>
                <text
                  x={p.x}
                  y={isTop ? 24 : 154}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="600"
                  fill={isHigh ? '#fde68a' : '#e2e8f0'}
                  fontFamily="monospace"
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    case 'sensor_ldr': {
      const light = Number(component.props.lightLevel ?? 65);
      return (
        <g>
          <line x1="16" y1="34" x2="16" y2="48" stroke="#64748b" strokeWidth="2.5" />
          <line x1="48" y1="34" x2="48" y2="48" stroke="#64748b" strokeWidth="2.5" />
          <ellipse cx="32" cy="20" rx="20" ry="14" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <path d="M 18 20 L 24 14 L 30 26 L 36 14 L 42 26 L 46 20" fill="none" stroke="#92400e" strokeWidth="1.8" />
          <text x="32" y="42" textAnchor="middle" fontSize="8" fontWeight="600" fill="#475569">
            {light}% light
          </text>
        </g>
      );
    }

    case 'sensor_tmp36': {
      const temp = Number(component.props.temperature ?? 25);
      return (
        <g>
          <line x1="16" y1="40" x2="16" y2="56" stroke="#64748b" strokeWidth="2.2" />
          <line x1="32" y1="40" x2="32" y2="56" stroke="#64748b" strokeWidth="2.2" />
          <line x1="48" y1="40" x2="48" y2="56" stroke="#64748b" strokeWidth="2.2" />
          <rect x="10" y="10" width="44" height="30" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          <text x="32" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fill="#f8fafc">TMP36</text>
          <text x="32" y="35" textAnchor="middle" fontSize="8" fill="#5eead4" fontFamily="monospace">{temp}°C</text>
        </g>
      );
    }

    case 'sensor_ultrasonic': {
      const dist = Number(component.props.distanceCm ?? 42);
      return (
        <g>
          <rect x="0" y="4" width="96" height="44" rx="5" fill="#0f766e" stroke="#115e59" strokeWidth="1.2" />
          <circle cx="24" cy="26" r="14" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          <circle cx="24" cy="26" r="9" fill="#334155" />
          <circle cx="72" cy="26" r="14" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          <circle cx="72" cy="26" r="9" fill="#334155" />
          <line x1="24" y1="48" x2="24" y2="56" stroke="#64748b" strokeWidth="2" />
          <line x1="40" y1="48" x2="40" y2="56" stroke="#64748b" strokeWidth="2" />
          <line x1="56" y1="48" x2="56" y2="56" stroke="#64748b" strokeWidth="2" />
          <line x1="72" y1="48" x2="72" y2="56" stroke="#64748b" strokeWidth="2" />
          <text x="48" y="16" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#ffffff">{dist}cm</text>
        </g>
      );
    }

    case 'dc_motor': {
      const rpm = isSimulating ? (simState?.rpm ?? 0) : 0;
      const spinning = rpm > 0.05;
      const duration = spinning ? Math.max(0.2, 1.4 - rpm * 1.1) : 0;
      return (
        <g>
          <line x1="24" y1="54" x2="24" y2="72" stroke="#dc2626" strokeWidth="2.5" />
          <line x1="56" y1="54" x2="56" y2="72" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="12" y="14" width="56" height="44" rx="10" fill="#f1f5f9" stroke="#334155" strokeWidth="1.5" />
          <circle cx="40" cy="36" r="16" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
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
            <line x1="40" y1="22" x2="40" y2="50" stroke={spinning ? '#0f766e' : '#475569'} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="26" y1="36" x2="54" y2="36" stroke={spinning ? '#0f766e' : '#475569'} strokeWidth="3.5" strokeLinecap="round" />
          </g>
          <circle cx="40" cy="36" r="4" fill="#1e293b" />
          <text x="40" y="9" textAnchor="middle" fontSize="8" fontWeight="600" fill="#475569">
            {spinning ? `${Math.round(rpm * 100)}% RPM` : 'MOTOR'}
          </text>
        </g>
      );
    }

    case 'buzzer': {
      const active = isSimulating && Boolean(simState?.active);
      return (
        <g>
          <line x1="16" y1="42" x2="16" y2="56" stroke="#dc2626" strokeWidth="2.5" />
          <line x1="40" y1="42" x2="40" y2="56" stroke="#1e293b" strokeWidth="2.5" />
          <circle cx="28" cy="24" r="20" fill="#1e293b" stroke={active ? '#d97706' : '#0f172a'} strokeWidth="1.8" />
          <circle cx="28" cy="24" r="6" fill={active ? '#d97706' : '#475569'} />
          {active && (
            <>
              <circle cx="28" cy="24" r="25" fill="none" stroke="#d97706" strokeWidth="1.4" opacity="0.6" />
              <circle cx="28" cy="24" r="30" fill="none" stroke="#d97706" strokeWidth="1" opacity="0.35" />
            </>
          )}
        </g>
      );
    }

    case 'breadboard': {
      const width = BREADBOARD_COLS * BREADBOARD_PITCH + 32;
      return (
        <g>
          <rect x="0" y="0" width={width} height="272" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          {/* Power rail stripes */}
          <line x1="16" y1="10" x2={width - 16} y2="10" stroke="#ef4444" strokeWidth="1.5" opacity="0.7" />
          <line x1="16" y1="38" x2={width - 16} y2="38" stroke="#334155" strokeWidth="1.5" opacity="0.5" />
          <line x1="16" y1="234" x2={width - 16} y2="234" stroke="#ef4444" strokeWidth="1.5" opacity="0.7" />
          <line x1="16" y1="262" x2={width - 16} y2="262" stroke="#334155" strokeWidth="1.5" opacity="0.5" />
          {/* Center trench */}
          <rect x="12" y="130" width={width - 24} height="12" rx="2" fill="#e2e8f0" />
          {/* Plus / minus labels */}
          <text x="10" y="19" fontSize="10" fontWeight="700" fill="#dc2626">+</text>
          <text x="10" y="35" fontSize="10" fontWeight="700" fill="#334155">−</text>
          <text x="10" y="243" fontSize="10" fontWeight="700" fill="#dc2626">+</text>
          <text x="10" y="259" fontSize="10" fontWeight="700" fill="#334155">−</text>
          {/* Socket holes */}
          {def.pins.map((p) => (
            <rect
              key={p.id}
              x={p.x - 3}
              y={p.y - 3}
              width="6"
              height="6"
              rx="1"
              fill="#334155"
              opacity="0.7"
            />
          ))}
        </g>
      );
    }

    default:
      return null;
  }
};
