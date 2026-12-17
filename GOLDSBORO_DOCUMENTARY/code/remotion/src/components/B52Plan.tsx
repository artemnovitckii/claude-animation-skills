import React from 'react';
import {C} from '../lib';

/**
 * Code-generated B-52G plan-view schematic (not an engineering drawing).
 * Nose points up; the aircraft's RIGHT (starboard) wing is on the viewer's right.
 */
export const B52Plan: React.FC<{
  id: string;
  t: number;
  highlight?: number; // 0..1 amber highlight on right wing
  leak?: number; // 0..1 leak particle intensity
  style?: React.CSSProperties;
}> = ({id, t, highlight = 0, leak = 0, style}) => {
  const rightWing = 'M484,300 L872,408 L869,438 L480,421 Z';
  const leftWing = 'M416,300 L28,408 L31,438 L420,421 Z';
  // Engine pods: 2 per wing, x = centre, y = inlet top.
  const pods = [562, 708, 338, 192].map((x) => ({x, y: x > 450 ? 290 + (x - 562) * 0.246 : 290 + (338 - x) * 0.246}));
  // Leak particles along right wing trailing edge
  const particles: React.ReactNode[] = [];
  if (leak > 0.01) {
    for (let i = 0; i < 34; i++) {
      const ph = (t * 0.55 + i * 0.137) % 1;
      const lane = i % 7;
      const sx = 585 + lane * 37 + ((i * 13) % 11);
      const sy = 421 - lane * 2.2 + ((i * 7) % 5);
      const dist = 14 + (lane / 6) * 76;
      const px = sx + dist * ph + 16 * Math.sin(ph * 4 + i);
      const py = sy + 10 + 62 * ph + 18 * ph * ph;
      const r = 2.4 - 1.4 * ph + (i % 3) * 0.25;
      const op = leak * (1 - ph) * 0.85;
      particles.push(<circle key={i} cx={px} cy={py} r={Math.max(0.6, r)} fill={i % 4 === 0 ? '#f6d08f' : C.amber} opacity={op} />);
      if (i % 5 === 0) {
        particles.push(
          <circle key={`g${i}`} cx={px} cy={py} r={Math.max(1.4, r * 3.4)} fill={C.amber} opacity={op * 0.18} />
        );
      }
    }
  }
  return (
    <svg viewBox="0 0 900 760" preserveAspectRatio="xMidYMid meet" style={{width: '100%', height: '100%', display: 'block', ...style}}>
      <defs>
        <linearGradient id={`skin-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#223742" />
          <stop offset="100%" stopColor="#12202a" />
        </linearGradient>
        <linearGradient id={`wing-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1c2e39" />
          <stop offset="100%" stopColor="#0f1c25" />
        </linearGradient>
        <pattern id={`hatch-${id}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
          <line x1="0" y1="0" x2="0" y2="7" stroke={C.amber} strokeWidth="1.4" strokeOpacity="0.6" />
        </pattern>
        <radialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.red} stopOpacity="0.55" />
          <stop offset="100%" stopColor={C.red} stopOpacity="0" />
        </radialGradient>
        <filter id={`blur-${id}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      {/* faint reference grid / reticle */}
      <g opacity={0.5}>
        <line x1="450" y1="30" x2="450" y2="730" stroke="#39515f" strokeWidth="0.8" strokeDasharray="2 8" />
        <line x1="40" y1="430" x2="860" y2="430" stroke="#39515f" strokeWidth="0.8" strokeDasharray="2 8" />
        <circle cx="450" cy="430" r="300" fill="none" stroke="#39515f" strokeWidth="0.7" strokeDasharray="3 10" opacity="0.5" />
      </g>

      {/* Horizontal stabilizer */}
      <path d="M424,628 L330,666 L324,682 L424,668 Z" fill={`url(#wing-${id})`} stroke="#7f97a3" strokeWidth="1.4" strokeOpacity="0.75" />
      <path d="M476,628 L570,666 L576,682 L476,668 Z" fill={`url(#wing-${id})`} stroke="#7f97a3" strokeWidth="1.4" strokeOpacity="0.75" />

      {/* Engine pods: 2 per wing; each pod is a pylon and two nacelles */}
      {pods.map((p, i) => {
        const dir = p.x > 450 ? -1 : 1;
        const ex = p.x;
        return (
          <g key={i}>
            {/* pylon */}
            <line x1={ex} y1={p.y + 54} x2={ex + dir * 26} y2={p.y + 84} stroke="#6d8794" strokeWidth="3.2" strokeOpacity="0.8" />
            {/* two nacelles side by side */}
            {[-9.5, 9.5].map((dx, j) => (
              <g key={j}>
                <rect x={ex + dx - 7.5} y={p.y - 34} width="15" height="75" rx="7" fill="#13222b" stroke="#8ea6b0" strokeWidth="1.3" />
                <ellipse cx={ex + dx} cy={p.y - 33} rx="7.5" ry="3" fill="#0a1218" stroke="#a9bcc4" strokeWidth="1" />
                <line x1={ex + dx} y1={p.y - 20} x2={ex + dx} y2={p.y + 28} stroke="#4a6472" strokeWidth="1" opacity="0.8" />
              </g>
            ))}
          </g>
        );
      })}

      {/* Wings */}
      <path d={leftWing} fill={`url(#wing-${id})`} stroke="#8ea6b0" strokeWidth="1.7" strokeOpacity="0.9" />
      <path d={rightWing} fill={`url(#wing-${id})`} stroke="#8ea6b0" strokeWidth="1.7" strokeOpacity="0.9" />

      {/* Right wing highlight */}
      {highlight > 0.001 ? (
        <g opacity={highlight}>
          <path d={rightWing} fill={C.amber} fillOpacity={0.16} />
          <path d={rightWing} fill={`url(#hatch-${id})`} opacity={0.75} />
          <path d={rightWing} fill="none" stroke={C.red} strokeWidth="3" />
          <path d={rightWing} fill="none" stroke={C.amberBright} strokeWidth="1.2" strokeDasharray="10 7" />
        </g>
      ) : null}

      {/* Wing panel lines */}
      <g stroke="#5e7b89" strokeWidth="1" opacity="0.55">
        <line x1="484" y1="300" x2="480" y2="421" />
        <line x1="416" y1="300" x2="420" y2="421" />
        <line x1="590" y1="330" x2="584" y2="427" />
        <line x1="720" y1="368" x2="714" y2="435" />
        <line x1="310" y1="330" x2="316" y2="427" />
        <line x1="180" y1="368" x2="186" y2="435" />
      </g>

      {/* Fuselage */}
      <path
        d="M450,58 C438,66 431,92 428,130 L420,300 L420,600 C420,640 430,670 442,690 L458,690 C470,670 480,640 480,600 L480,300 L472,130 C469,92 462,66 450,58 Z"
        fill={`url(#skin-${id})`}
        stroke="#9bb2bc"
        strokeWidth="1.8"
      />
      {/* Cockpit glazing */}
      <path d="M442,102 L458,102 L462,124 L438,124 Z" fill="#33434a" stroke={C.amber} strokeWidth="1.2" opacity="0.9" />
      <line x1="450" y1="102" x2="450" y2="124" stroke={C.amber} strokeWidth="0.9" opacity="0.7" />
      {/* Bomb bay + station marks */}
      <g opacity="0.85">
        <rect x="434" y="318" width="32" height="40" rx="2" fill="none" stroke="#8ea6b0" strokeWidth="1.1" strokeDasharray="3 3" />
        <rect x="434" y="372" width="32" height="40" rx="2" fill="none" stroke="#8ea6b0" strokeWidth="1.1" strokeDasharray="3 3" />
      </g>
      {/* centreline */}
      <line x1="450" y1="130" x2="450" y2="676" stroke="#b7cbd3" strokeWidth="0.9" strokeDasharray="2 8" opacity="0.4" />
      {/* dorsal fin hint */}
      <path d="M450,590 L450,704 L444,690 Z" fill="#1a2b35" stroke="#8ea6b0" strokeWidth="1" opacity="0.9" />

      {/* Leak particles + glow */}
      {leak > 0.01 ? (
        <g filter={`url(#blur-${id})`} opacity={0.75}>
          <ellipse cx="742" cy="452" rx="86" ry="52" fill={`url(#glow-${id})`} opacity={leak} />
        </g>
      ) : null}
      <g>{particles}</g>
    </svg>
  );
};
