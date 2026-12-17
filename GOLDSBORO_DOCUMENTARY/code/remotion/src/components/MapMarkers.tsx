import React from 'react';
import {C, FONT} from '../lib';
import {ArchivalChip} from '../lib';

type Pt = {x: number; y: number};

/**
 * Labels and markers drawn over the MapSvg plate (Scenes 4 and 8):
 * Wayne County caption, crash area at Faro (pulse ring + label), Goldsboro,
 * Seymour Johnson AFB, and the "schematic map" chip.
 * Positions are screen pixels inside the map plate.
 */
export const MapMarkers: React.FC<{
  wS: Pt;
  waneLabel: number;
  fS: Pt;
  faroLabel: number;
  faroLabelAlign: 'start' | 'end';
  gS: Pt;
  sS: Pt;
  baseLabel: number;
  rings: number;
  chipSub: string;
}> = ({wS, waneLabel, fS, faroLabel, faroLabelAlign, gS, sS, baseLabel, rings, chipSub}) => {
  const faroEnd = faroLabelAlign === 'end';
  return (
    <>
      {/* Wayne County caption */}
      <div
        style={{
          position: 'absolute',
          left: wS.x,
          top: wS.y,
          transform: 'translate(-50%, -50%)',
          opacity: waneLabel,
          fontFamily: FONT.mono,
          fontSize: 21,
          letterSpacing: '0.28em',
          color: '#f2cfa0',
          textShadow: '0 2px 10px rgba(0,0,0,0.9)',
          whiteSpace: 'nowrap',
        }}
      >
        WAYNE COUNTY
      </div>

      {/* crash area at Faro */}
      <div style={{position: 'absolute', left: fS.x, top: fS.y, width: 0, height: 0, opacity: faroLabel}}>
        <div
          style={{
            position: 'absolute',
            left: -(14 + 62 * rings),
            top: -(14 + 62 * rings),
            width: 28 + 124 * rings,
            height: 28 + 124 * rings,
            borderRadius: '50%',
            border: '1.5px solid rgba(242,194,124,0.9)',
            opacity: 1 - rings,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -22,
            top: -22,
            width: 44,
            height: 44,
            borderRadius: '50%',
            border: '1.5px solid rgba(242,194,124,0.45)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -7,
            top: -7,
            width: 14,
            height: 14,
            borderRadius: '50%',
            backgroundColor: C.amberBright,
            boxShadow: '0 0 0 4px rgba(242,194,124,0.22)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: faroEnd ? -22 : 18,
            top: -46,
            transform: faroEnd ? 'translateX(-100%)' : undefined,
            textAlign: faroEnd ? 'right' : undefined,
            fontFamily: FONT.mono,
            fontSize: 19,
            letterSpacing: '0.14em',
            color: C.inkStrong,
            textShadow: '0 2px 10px rgba(0,0,0,0.95)',
            whiteSpace: 'nowrap',
          }}
        >
          FARO · CRASH AREA
        </div>
      </div>

      {/* Goldsboro */}
      <div style={{position: 'absolute', left: gS.x, top: gS.y, opacity: baseLabel}}>
        <div style={{position: 'absolute', left: -5, top: -5, width: 10, height: 10, borderRadius: '50%', backgroundColor: '#dbe6ea', border: '2px solid #0a1218'}} />
        <div style={{position: 'absolute', left: 14, top: -8, fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.13em', color: '#e3ecef', textShadow: '0 2px 10px rgba(0,0,0,0.95)', whiteSpace: 'nowrap'}}>
          GOLDSBORO
        </div>
      </div>

      {/* Seymour Johnson AFB */}
      <div style={{position: 'absolute', left: sS.x, top: sS.y, opacity: baseLabel}}>
        <div style={{position: 'absolute', left: -7, top: -7, width: 14, height: 14, borderRadius: '50%', border: `2px solid ${C.amberBright}`, backgroundColor: '#0a1218'}} />
        <div style={{position: 'absolute', left: -16, top: 4, transform: 'translateX(-100%)', textAlign: 'right', fontFamily: FONT.mono, fontSize: 17, letterSpacing: '0.11em', color: '#f2cfa0', textShadow: '0 2px 10px rgba(0,0,0,0.95)', whiteSpace: 'nowrap'}}>
          SEYMOUR JOHNSON AFB
        </div>
      </div>

      <div style={{position: 'absolute', left: 18, top: 18}}>
        <ArchivalChip tone="amber" label="SCHEMATIC MAP · APPROXIMATE" sub={chipSub} />
      </div>
    </>
  );
};
