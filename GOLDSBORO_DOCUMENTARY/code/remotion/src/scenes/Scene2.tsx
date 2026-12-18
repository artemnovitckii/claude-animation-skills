import React from 'react';
import {Img, staticFile} from 'remotion';
import {
  ArchivalChip,
  Background,
  C,
  Chrome,
  FONT,
  Kicker,
  LineReveal,
  Reveal,
  SceneFade,
  eIO,
  eOut,
  prog,
  useT,
} from '../lib';
import {LM, MAP, MapSvg, VB_STATE, pointOnPolyline} from '../components/MapView';

/** SCENE 2 — THE MISSION (00:10–00:25) */
export const Scene2: React.FC = () => {
  const t = useT(); // local 0..15
  const a = 10 + t; // absolute seconds
  const photoA = eOut(a, 10.15, 10.7);
  const swap = eIO(a, 13.45, 13.95);
  const mapIn = eIO(a, 20.35, 20.85);
  const textAOut = 1 - eOut(a, 20.25, 20.7);
  const textBIn = eOut(a, 20.6, 21.05);
  const routeP = eIO(a, 20.9, 23.95);
  const pulse = (a * 0.85) % 1;
  const marker = pointOnPolyline(MAP.route.all, routeP);
  const mapScale = 1.012 + 0.026 * eIO(a, 20.4, 25.0);

  return (
    <Background glow="steel">
      <Chrome startSec={10} />

      {/* ---------- photo plate ---------- */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 232,
          width: 936,
          height: 624,
          overflow: 'hidden',
          borderRadius: 2,
          border: `1px solid ${C.line}`,
          backgroundColor: '#0a1015',
          opacity: photoA * (1 - mapIn),
          boxShadow: '0 26px 60px rgba(0,0,0,0.45)',
        }}
      >
        <Img
          src={staticFile('photos/b52g_in_flight_01.jpg')}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 46%',
            opacity: 1 - swap,
            transform: `scale(${1.06 + 0.07 * prog(a, 10, 14)}) translateX(${-10 + 18 * prog(a, 10, 14)}px)`,
            filter: 'contrast(1.07) saturate(0.8) brightness(0.9) sepia(0.08)',
          }}
        />
        <Img
          src={staticFile('photos/b52g_in_flight_02.jpg')}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 50%',
            opacity: swap,
            transform: `scale(${1.04 + 0.05 * prog(a, 13.5, 20.5)}) translateY(${8 - 12 * prog(a, 13.5, 20.5)}px)`,
            filter: 'contrast(1.06) saturate(0.78) brightness(0.88) sepia(0.07)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(4,7,10,0.55) 0%, rgba(4,7,10,0) 24%, rgba(4,7,10,0) 72%, rgba(4,7,10,0.62) 100%)',
          }}
        />
        <div style={{position: 'absolute', left: 20, top: 20}}>
          <ArchivalChip
            label="ARCHIVAL PHOTOGRAPH · U.S. AIR FORCE"
            sub="Illustrative B-52G type photo — not the accident aircraft"
          />
        </div>
      </div>

      {/* ---------- map plate ---------- */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 200,
          width: 936,
          height: 655.2,
          overflow: 'hidden',
          borderRadius: 2,
          border: `1px solid ${C.line}`,
          backgroundColor: '#09131a',
          opacity: mapIn,
          boxShadow: '0 26px 60px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{position: 'absolute', inset: 0, transform: `scale(${mapScale})`, transformOrigin: '48% 38%'}}>
          <MapSvg id="s2" vb={VB_STATE} counties={0.18}>
            {/* land and sea labels */}
            <text x="745" y="340" textAnchor="middle" fontFamily={FONT.mono} fill="#7f97a3" fillOpacity="0.85" letterSpacing="1.6" fontSize="13">
              ATLANTIC OCEAN
            </text>
            <text
              x="300"
              y="96"
              textAnchor="middle"
              fontFamily={FONT.display}
              fontWeight={700}
              fontSize="27"
              letterSpacing="7"
              fill="rgba(236,230,218,0.30)"
            >
              NORTH CAROLINA
            </text>
            {/* route: ghost + drawn line */}
            <polyline
              points={MAP.route.all.map((p: number[]) => p.join(',')).join(' ')}
              fill="none"
              stroke={C.amber}
              strokeOpacity={0.26}
              strokeWidth={1.4}
              strokeDasharray="4 6"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={MAP.route.all.map((p: number[]) => p.join(',')).join(' ')}
              fill="none"
              stroke={C.amberBright}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - routeP}
              vectorEffect="non-scaling-stroke"
            />
            {/* offshore patrol label */}
            <line x1="772" y1="244" x2="781" y2="201" stroke="#8da6b2" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
            <text x="752" y="262" textAnchor="middle" fontFamily={FONT.mono} fontSize="14" letterSpacing="1.3" fill="#a9c0ca">
              OFFSHORE PATROL
            </text>
            {/* moving marker */}
            {routeP > 0.001 ? (
              <>
                <circle cx={marker.x} cy={marker.y} r={12} fill={C.amberBright} opacity={0.22} />
                <circle cx={marker.x} cy={marker.y} r={5} fill="#f8d9a6" stroke="#0a1218" strokeWidth={1.2} />
              </>
            ) : null}
            {/* SJAFB base */}
            <circle cx={LM.sjafb.x} cy={LM.sjafb.y} r={7 + 16 * pulse} fill="none" stroke={C.amberBright} strokeWidth={1.2} opacity={(1 - pulse) * 0.8} />
            <circle cx={LM.sjafb.x} cy={LM.sjafb.y} r={6} fill={C.amberBright} stroke="#0a1218" strokeWidth={1.4} />
            <text x={LM.sjafb.x - 13} y={LM.sjafb.y + 17} textAnchor="end" fontFamily={FONT.mono} fontSize="15" letterSpacing="1" fill="#f3cf99" stroke="#081116" strokeWidth="3.2" paintOrder="stroke">
              SEYMOUR JOHNSON AFB
            </text>
            {/* Goldsboro */}
            <circle cx={LM.goldsboro.x} cy={LM.goldsboro.y} r={3.4} fill="#c7d6dc" stroke="#0a1218" strokeWidth="1" />
            <text x={LM.goldsboro.x + 10} y={LM.goldsboro.y - 3} fontFamily={FONT.mono} fontSize="14.5" letterSpacing="1" fill="#d5e0e5" stroke="#081116" strokeWidth="3" paintOrder="stroke">
              GOLDSBORO
            </text>
          </MapSvg>
        </div>
        <div style={{position: 'absolute', left: 18, top: 18}}>
          <ArchivalChip tone="amber" label="SCHEMATIC MAP · ILLUSTRATIVE" sub="Not to scale" />
        </div>
      </div>

      {/* ---------- text block A ---------- */}
      <div style={{position: 'absolute', left: 72, top: 904, width: 936, opacity: textAOut}}>
        <Kicker>THE MISSION</Kicker>
        <LineReveal t={a} at={10.42} dur={0.85} style={{marginTop: 10}}>
          <div
            style={{
              fontFamily: FONT.display,
              fontWeight: 800,
              fontSize: 92,
              lineHeight: 1.0,
              letterSpacing: '-0.02em',
              color: C.inkStrong,
              whiteSpace: 'nowrap',
            }}
          >
            JANUARY 24, <span style={{color: C.amberBright}}>1961</span>
          </div>
        </LineReveal>
        <Reveal t={a} at={11.5} dur={0.9} y={12} style={{marginTop: 26}}>
          <div style={{height: 2, width: 300, backgroundColor: C.amber}} />
        </Reveal>
        <Reveal t={a} at={11.5} dur={0.65} y={12} style={{marginTop: 16}}>
          <div style={{fontFamily: FONT.mono, fontSize: 19, letterSpacing: '0.14em', color: C.muted, textTransform: 'uppercase'}}>
            Seymour Johnson AFB, North Carolina
          </div>
        </Reveal>
        <Reveal t={a} at={13.8} dur={0.65} y={12} style={{marginTop: 30}}>
          <div style={{fontFamily: FONT.mono, fontSize: 20, letterSpacing: '0.1em', color: '#d8d2c5'}}>
            B-52G “Keep 19” · two Mk 39 hydrogen bombs
          </div>
        </Reveal>
      </div>

      {/* ---------- text block B (map phase) ---------- */}
      <div style={{position: 'absolute', left: 72, top: 904, width: 936, opacity: textBIn}}>
        <Kicker>THE MISSION</Kicker>
        <Reveal t={a} at={20.65} dur={0.7} y={22} style={{marginTop: 10}}>
          <div
            style={{
              fontFamily: FONT.display,
              fontWeight: 800,
              fontSize: 64,
              lineHeight: 1.0,
              letterSpacing: '-0.015em',
              color: C.inkStrong,
              whiteSpace: 'nowrap',
            }}
          >
            ANOTHER ROUTINE MISSION
          </div>
        </Reveal>
        <Reveal t={a} at={20.85} dur={0.6} y={12} style={{marginTop: 18}}>
          <div style={{fontFamily: FONT.mono, fontSize: 19, letterSpacing: '0.13em', color: C.amber, textTransform: 'uppercase'}}>
            Airborne alert patrol off the Atlantic coast
          </div>
        </Reveal>
      </div>

      <SceneFade t={t} dur={15} inDur={0.3} outDur={0.28} />
    </Background>
  );
};
