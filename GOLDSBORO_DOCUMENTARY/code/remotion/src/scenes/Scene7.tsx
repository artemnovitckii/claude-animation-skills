import React from 'react';
import {Img, staticFile} from 'remotion';
import {
  ArchivalChip,
  Background,
  C,
  Chrome,
  FONT,
  Kicker,
  Reveal,
  SceneFade,
  eOut,
  eOutQ,
  prog,
  useT,
} from '../lib';

const SHEET = {left: 140, top: 158, width: 800, height: 1006};

const DocSheet: React.FC<{
  src: string;
  pos: string;
  zoom: number;
  rotate: number;
  filter?: string;
}> = ({src, pos, zoom, rotate, filter = 'contrast(1.04) brightness(0.97) sepia(0.06)'}) => (
  <div
    style={{
      position: 'absolute',
      left: SHEET.left,
      top: SHEET.top,
      width: SHEET.width,
      height: SHEET.height,
      overflow: 'hidden',
      borderRadius: 2,
      border: '1px solid rgba(236,230,218,0.22)',
      boxShadow: '0 34px 70px rgba(0,0,0,0.62)',
      backgroundColor: '#e9e6dd',
      transform: `rotate(${rotate}deg)`,
    }}
  >
    <Img
      src={staticFile(src)}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: pos,
        transform: `scale(${zoom})`,
        filter,
      }}
    />
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,14,8,0.10) 0%, rgba(20,14,8,0) 16%, rgba(20,14,8,0) 84%, rgba(20,14,8,0.2) 100%)'}} />
  </div>
);

const Callout: React.FC<{
  label: string;
  quote: string;
  source: string;
  opacity: number;
  dy?: number;
}> = ({label, quote, source, opacity, dy = 0}) => (
  <div
    style={{
      position: 'absolute',
      left: 72,
      top: 1196,
      width: 936,
      padding: '20px 26px 22px',
      boxSizing: 'border-box',
      backgroundColor: 'rgba(10,16,21,0.94)',
      border: `1px solid ${C.line}`,
      borderLeft: `4px solid ${C.amber}`,
      boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
      opacity,
      transform: `translateY(${dy}px)`,
    }}
  >
    <div style={{fontFamily: FONT.mono, fontSize: 15.5, letterSpacing: '0.15em', color: C.amber, textTransform: 'uppercase'}}>{label}</div>
    <div style={{marginTop: 10, fontFamily: FONT.body, fontWeight: 600, fontSize: 28, lineHeight: 1.34, color: C.inkStrong}}>{quote}</div>
    <div style={{marginTop: 12, fontFamily: FONT.mono, fontSize: 15, letterSpacing: '0.08em', color: C.muted, textTransform: 'uppercase'}}>{source}</div>
  </div>
);

/** SCENE 7 — THE INVESTIGATION (01:22–01:38) */
export const Scene7: React.FC = () => {
  const t = useT(); // local 0..16

  // phase envelopes (local seconds)
  const d1Out = 1 - eOut(t, 3.02, 3.3);
  const d2In = eOut(t, 3.2, 3.48);
  const d2Out = 1 - eOut(t, 6.72, 7.0);
  const d3In = eOut(t, 6.88, 7.16);
  const d3Out = 1 - eOut(t, 11.05, 11.35);
  const tlIn = eOut(t, 11.25, 11.65);

  // timeline nodes
  const nodes = [
    {date: '24 JAN 1961', title: 'MID-AIR BREAKUP NEAR GOLDSBORO', at: 11.55},
    {date: 'FEB 1961', title: 'SANDIA SAFETY ANALYSES', at: 12.0},
    {date: '2014–2022', title: 'THE RECORD BECOMES PUBLIC', at: 12.45},
  ];

  return (
    <Background glow="steel" style={{backgroundColor: '#06090c'}}>
      <Chrome startSec={82} />

      {/* ---------- DOC 1: NARA / Sandia internal review memo (82.0–85.2) ---------- */}
      {t < 3.35 ? (
        <div style={{position: 'absolute', inset: 0, opacity: eOut(t, 0.1, 0.5) * d1Out}}>
          <DocSheet
            src="docs/nara_memo_2.jpg"
            pos="50% 42%"
            zoom={1.03 + 0.07 * prog(t, 0, 3.2)}
            rotate={-1.2 + 0.5 * prog(t, 0, 3.2)}
            filter="contrast(1.06) brightness(0.95) sepia(0.14)"
          />
          <div style={{position: 'absolute', left: 92, top: 140}}>
            <ArchivalChip
              tone="amber"
              label="ARCHIVAL DOCUMENT · NATIONAL ARCHIVES"
              sub="Sandia internal review · Parker F. Jones"
            />
          </div>
          <Callout
            label="Parker F. Jones · Sandia Laboratories"
            quote="“Goldsboro Revisited” — a later internal review re-examined the accident."
            source="National Archives · Records of the U.S. Joint Chiefs of Staff"
            opacity={eOut(t, 0.75, 1.15)}
            dy={(1 - eOut(t, 0.75, 1.15)) * 16}
          />
        </div>
      ) : null}

      {/* ---------- DOC 2: Sandia SCDR 81-61 p.11 (85.2–88.9) ---------- */}
      {t >= 3.1 && t < 7.05 ? (
        <div style={{position: 'absolute', inset: 0, opacity: d2In * d2Out}}>
          <DocSheet
            src="docs/sandia_p10_analysis.png"
            pos="50% 36%"
            zoom={1.03 + 0.08 * prog(t, 3.2, 6.9)}
            rotate={1.0 - 0.4 * prog(t, 3.2, 6.9)}
          />
          <div style={{position: 'absolute', left: 92, top: 140}}>
            <ArchivalChip
              tone="amber"
              label="DECLASSIFIED · SANDIA SCDR 81-61 · FEB. 1961 · P. 11"
            />
          </div>
          <Callout
            label="Weapon 1 · Report text"
            quote="“The MC-772 Arm/Safe Switch and the MC-788 Safing Switch were in the SAFE positions.”"
            source="Sandia Corp., SCDR 81-61 (Feb. 1961), p. 11"
            opacity={eOut(t, 3.85, 4.25)}
            dy={(1 - eOut(t, 3.85, 4.25)) * 16}
          />
        </div>
      ) : null}

      {/* ---------- DOC 3: Sandia SCDR 81-61 p.14 (88.9–93.3) ---------- */}
      {t >= 6.8 && t < 11.4 ? (
        <div style={{position: 'absolute', inset: 0, opacity: d3In * d3Out}}>
          <DocSheet
            src="docs/sandia_p13_mc772.png"
            pos="50% 40%"
            zoom={1.03 + 0.08 * prog(t, 6.9, 11.2)}
            rotate={-0.9 + 0.4 * prog(t, 6.9, 11.2)}
          />
          <div style={{position: 'absolute', left: 92, top: 140}}>
            <ArchivalChip
              tone="amber"
              label="DECLASSIFIED · SANDIA SCDR 81-61 · FEB. 1961 · P. 14"
            />
          </div>
          <Callout
            label="Weapon 2 · Report text"
            quote="“It must be concluded that the MC-772 was in the SAFE position until time of impact.”"
            source="Sandia Corp., SCDR 81-61 (Feb. 1961), p. 14"
            opacity={eOut(t, 7.55, 7.95)}
            dy={(1 - eOut(t, 7.55, 7.95)) * 16}
          />
        </div>
      ) : null}

      {/* ---------- TIMELINE (93.3–98.0) ---------- */}
      {t >= 11.15 ? (
        <div style={{position: 'absolute', inset: 0, opacity: tlIn}}>
          <div style={{position: 'absolute', left: 72, top: 150, width: 936}}>
            <Kicker>THE RECORD</Kicker>
            <Reveal t={t} at={11.35} dur={0.65} y={18} style={{marginTop: 8}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 72, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                WHAT THE RECORD SHOWS
              </div>
            </Reveal>
          </div>

          {/* vertical spine */}
          <div style={{position: 'absolute', left: 108, top: 300, width: 2, height: 560, backgroundColor: 'rgba(236,230,218,0.14)'}}>
            <div style={{width: 2, height: `${eOutQ(t, 11.5, 13.2) * 100}%`, backgroundColor: C.amber}} />
          </div>

          {nodes.map((n, i) => {
            const p = eOut(t, n.at, n.at + 0.5);
            const top = 300 + i * 190;
            return (
              <div key={n.date} style={{position: 'absolute', left: 108, top, width: 900, opacity: p, transform: `translateY(${(1 - p) * 18}px)`}}>
                <div
                  style={{
                    position: 'absolute',
                    left: -9,
                    top: 10,
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    backgroundColor: i === 2 ? C.amberBright : '#0b1116',
                    border: `2px solid ${C.amberBright}`,
                    boxShadow: '0 0 0 5px rgba(215,162,90,0.14)',
                  }}
                />
                <div style={{marginLeft: 46}}>
                  <div style={{fontFamily: FONT.num, fontWeight: 600, fontSize: 40, lineHeight: 1.1, letterSpacing: '0.02em', color: C.amberBright}}>{n.date}</div>
                  <div style={{marginTop: 10, fontFamily: FONT.body, fontWeight: 700, fontSize: 31, lineHeight: 1.15, letterSpacing: '0.015em', color: C.inkStrong}}>{n.title}</div>
                </div>
              </div>
            );
          })}

          {/* archival military photographs from the 1961 recovery at the site */}
          <div
            style={{
              position: 'absolute',
              left: 72,
              top: 900,
              width: 936,
              opacity: eOut(t, 13.15, 13.55),
              transform: `translateY(${(1 - eOut(t, 13.15, 13.55)) * 12}px)`,
            }}
          >
            <div style={{marginBottom: 10, fontFamily: FONT.mono, fontSize: 15, letterSpacing: '0.15em', color: C.amber, textTransform: 'uppercase'}}>
              Weapon 1 recovery · USAF · 1961
            </div>
            <div style={{display: 'flex', gap: 14, height: 196}}>
              {[
                {src: 'photos/weapon1_bw.jpg', pos: '50% 44%'},
                {src: 'photos/weapon1_closeup.jpg', pos: '50% 42%'},
              ].map((ph) => (
                <div key={ph.src} style={{flex: 1, overflow: 'hidden', border: `1px solid ${C.line}`, backgroundColor: '#0a1014', boxShadow: '0 16px 34px rgba(0,0,0,0.4)'}}>
                  <Img
                    src={staticFile(ph.src)}
                    style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: ph.pos, filter: 'grayscale(0.35) sepia(0.18) contrast(1.08) brightness(0.86)'}}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <SceneFade t={t} dur={16} inDur={0.28} outDur={0.3} />
    </Background>
  );
};
