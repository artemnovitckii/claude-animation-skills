import React from 'react';
import maps from '../generated/maps.json';
import {C} from '../lib';

export type VB = [number, number, number, number];
export const MAP: any = maps;
export const VB_STATE: VB = (maps as any).viewBoxes.state;
export const VB_REGION: VB = (maps as any).viewBoxes.region;
export const VB_ZOOM: VB = (maps as any).viewBoxes.zoom;
export const LM: Record<string, {label: string; x: number; y: number}> = (maps as any).landmarks;

export const lerpVB = (a: VB, b: VB, p: number): VB => [
  a[0] + (b[0] - a[0]) * p,
  a[1] + (b[1] - a[1]) * p,
  a[2] + (b[2] - a[2]) * p,
  a[3] + (b[3] - a[3]) * p,
];

export const zoomVB = (vb: VB, factor: number, cx?: number, cy?: number): VB => {
  const mx = cx ?? vb[0] + vb[2] / 2;
  const my = cy ?? vb[1] + vb[3] / 2;
  const w = vb[2] * factor;
  const h = vb[3] * factor;
  return [mx - w / 2, my - h / 2, w, h];
};

export const toScreen = (
  pt: {x: number; y: number},
  vb: VB,
  stage: {left: number; top: number; width: number; height: number}
): {x: number; y: number} => ({
  x: stage.left + ((pt.x - vb[0]) / vb[2]) * stage.width,
  y: stage.top + ((pt.y - vb[1]) / vb[3]) * stage.height,
});

export const pointOnPolyline = (pts: number[][], p: number): {x: number; y: number} => {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(d);
    total += d;
  }
  let target = Math.min(1, Math.max(0, p)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (target <= lens[i] || i === lens.length - 1) {
      const q = lens[i] === 0 ? 0 : Math.min(1, target / lens[i]);
      return {x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q};
    }
    target -= lens[i];
  }
  return {x: pts[0][0], y: pts[0][1]};
};

export const MapSvg: React.FC<{
  id: string;
  vb: VB;
  counties?: number;
  wayne?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({id, vb, counties = 0, wayne = 0, children, style}) => {
  const neighbors: Record<string, string> = MAP.state.neighbors;
  const countiesMap: Record<string, string> = MAP.state.counties;
  const countyKeys = Object.keys(countiesMap);
  return (
    <svg
      viewBox={vb.join(' ')}
      preserveAspectRatio="xMidYMid meet"
      style={{position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', ...style}}
    >
      <defs>
        <linearGradient id={`ocean-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#09131a" />
          <stop offset="100%" stopColor="#0a1620" />
        </linearGradient>
        <pattern id={`hatch-${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke={C.amber} strokeWidth="1.1" strokeOpacity="0.55" />
          <line x1="4" y1="0" x2="4" y2="6" stroke={C.amber} strokeWidth="0.7" strokeOpacity="0.35" />
        </pattern>
        <radialGradient id={`landLight-${id}`} cx="50%" cy="45%" r="70%">
          <stop offset="0%" stopColor="#1a2c36" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0d1a22" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={vb[0] - 200} y={vb[1] - 200} width={vb[2] + 400} height={vb[3] + 400} fill={`url(#ocean-${id})`} />
      {/* Neighbour states */}
      <g>
        {Object.entries(neighbors).map(([name, d]) => (
          <path
            key={name}
            d={d}
            fill="#0c161d"
            stroke="#2b3d47"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            strokeOpacity={0.8}
          />
        ))}
      </g>
      {/* North Carolina */}
      <path d={MAP.state.north_carolina} fill="#14242d" stroke="#86a0ac" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
      <path d={MAP.state.north_carolina} fill={`url(#landLight-${id})`} />
      {/* Counties */}
      {counties > 0.001 ? (
        <g opacity={counties * 0.75}>
          {countyKeys.map((k) => (
            <path
              key={k}
              d={countiesMap[k]}
              fill="none"
              stroke="#6d8895"
              strokeWidth={0.7}
              vectorEffect="non-scaling-stroke"
              strokeOpacity={0.55}
            />
          ))}
        </g>
      ) : null}
      {/* Wayne County highlight */}
      {wayne > 0.001 ? (
        <g opacity={wayne}>
          <path d={MAP.wayne_county} fill={C.amber} fillOpacity={0.13} />
          <path d={MAP.wayne_county} fill={`url(#hatch-${id})`} opacity={0.5} />
          <path d={MAP.wayne_county} fill="none" stroke={C.amberBright} strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
        </g>
      ) : null}
      {children}
    </svg>
  );
};
