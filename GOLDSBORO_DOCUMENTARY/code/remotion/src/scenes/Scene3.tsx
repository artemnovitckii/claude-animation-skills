import React from 'react';
import {OffthreadVideo, staticFile} from 'remotion';
import {
  ArchivalChip,
  Background,
  C,
  Chrome,
  FONT,
  Kicker,
  Reveal,
  SceneFade,
  eIO,
  eOut,
  eOutQ,
  prog,
  useT,
} from '../lib';
import {B52Plan} from '../components/B52Plan';

/** SCENE 3 — THE FAILURE (00:25–00:42) */
export const Scene3: React.FC = () => {
  const t = useT(); // local 0..17

  // Phase envelopes
  const aOut = 1 - eOut(t, 2.78, 3.06);
  const bIn = eOut(t, 2.98, 3.26);
  const bOut = 1 - eOut(t, 11.45, 11.68);
  const cIn = eOut(t, 11.6, 11.9);

  // Diagram animation
  const hl = eOut(t, 3.1, 4.3);
  const leakOn = eOut(t, 3.05, 4.1);
  const leakIntensity = leakOn * (0.78 + 0.22 * Math.sin(t * 8.5));
  // two-stage gauge: filled bars 10 (full) -> 2 (red warning level)
  const gaugeDrop = eIO(t, 6.15, 10.55);
  const barsOn = 2 + Math.round(8 * (1 - gaugeDrop));
  const statIn = eOutQ(t, 5.75, 6.35);

  const cTint = eOut(t, 11.6, 16.6) * 0.26;
  const cZoom = 1.03 + 0.10 * prog(t, 11.6, 17.0);

  return (
    <Background glow="red" style={{backgroundColor: '#06090c'}}>
      <Chrome startSec={25} />

      {/* ---------- PHASE A: archival profile (25.0–28.0) ---------- */}
      {t < 3.3 ? (
        <div style={{position: 'absolute', inset: 0, opacity: aOut}}>
          <div style={{position: 'absolute', left: 0, top: 206, width: 1080, height: 810, overflow: 'hidden'}}>
            <OffthreadVideo
              src={staticFile('footage/clip_profile.mp4')}
              startFrom={12}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${1.04 + 0.05 * prog(t, 0, 3.2)}) translateX(${-8 + 16 * prog(t, 0, 3.2)}px)`,
                filter: 'grayscale(0.22) contrast(1.1) brightness(0.78) saturate(0.72) sepia(0.06)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,8,11,0.82) 0%, rgba(5,8,11,0.05) 26%, rgba(5,8,11,0.0) 68%, rgba(5,8,11,0.9) 100%)'}} />
            <div style={{position: 'absolute', left: 44, top: 24}}>
              <ArchivalChip
                label="ARCHIVAL FOOTAGE · B-52 · 1960 · USAF / NARA"
                sub="Illustrative B-52 footage — not the accident aircraft"
              />
            </div>
          </div>

          <div style={{position: 'absolute', left: 72, top: 1060, width: 936}}>
            <Kicker>THE FAILURE</Kicker>
            <Reveal t={t} at={0.32} dur={0.75} y={26} style={{marginTop: 14}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 86, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                THEN DISASTER BEGAN.
              </div>
            </Reveal>
          </div>
        </div>
      ) : null}

      {/* ---------- PHASE B: technical diagram (28.0–36.6) ---------- */}
      {t >= 2.9 && t < 11.85 ? (
        <div style={{position: 'absolute', inset: 0, opacity: bIn * bOut}}>
          <div style={{position: 'absolute', left: 72, top: 150, width: 936, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
            <div>
              <Kicker>THE FAILURE</Kicker>
              <Reveal t={t} at={3.05} dur={0.65} y={18} style={{marginTop: 10}}>
                <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 74, lineHeight: 1.0, letterSpacing: '-0.018em', color: C.inkStrong}}>
                  A SEVERE FUEL LEAK
                </div>
              </Reveal>
            </div>
          </div>

          {/* diagram stage */}
          <div
            style={{
              position: 'absolute',
              left: 72,
              top: 292,
              width: 936,
              height: 716,
              borderRadius: 3,
              border: `1px solid ${C.line}`,
              overflow: 'hidden',
              background: 'radial-gradient(700px 520px at 50% 44%, #11202a 0%, #0b151c 58%, #081015 100%)',
              boxShadow: '0 26px 60px rgba(0,0,0,0.42)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage:
                  'linear-gradient(rgba(127,151,163,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(127,151,163,0.07) 1px, transparent 1px)',
                backgroundSize: '52px 52px',
                maskImage: 'radial-gradient(ellipse at 50% 45%, black 30%, transparent 82%)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, padding: '8px 6px 0'}}>
              <B52Plan id="s3" t={t} highlight={hl} leak={leakIntensity} />
            </div>
            <div
              style={{
                position: 'absolute',
                left: 20,
                top: 16,
                padding: '9px 15px 10px',
                border: `1px solid ${C.amber}`,
                backgroundColor: 'rgba(7,10,13,0.72)',
                color: C.amber,
                fontFamily: FONT.mono,
                fontWeight: 500,
                fontSize: 18,
                lineHeight: 1.15,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                borderRadius: 2,
              }}
            >
              Schematic · top view
            </div>
          </div>

          {/* lower data block */}
          <div style={{position: 'absolute', left: 72, top: 1036, width: 936, display: 'flex', gap: 58}}>
            <div style={{width: 560}}>
              <Reveal t={t} at={3.45} dur={0.55} y={10}>
                <div style={{fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.15em', color: C.amber, textTransform: 'uppercase'}}>
                  Right wing · Fuel loss
                </div>
              </Reveal>
              <div style={{opacity: statIn, transform: `translateY(${(1 - statIn) * 18}px)`, marginTop: 12}}>
                <div style={{fontFamily: FONT.num, fontWeight: 600, fontSize: 74, lineHeight: 1.0, color: C.inkStrong, letterSpacing: '-0.02em'}}>
                  ≈ 37,000 <span style={{fontSize: 44, color: C.amberBright}}>LB</span>
                </div>
                <div style={{marginTop: 12, fontFamily: FONT.body, fontWeight: 600, fontSize: 28, color: '#dcd7cb'}}>
                  of fuel lost in under 3 minutes
                </div>
              </div>
            </div>

            <div style={{width: 318, paddingTop: 4}}>
              <Reveal t={t} at={3.6} dur={0.55} y={10}>
                <div style={{fontFamily: FONT.mono, fontSize: 17, letterSpacing: '0.14em', color: C.muted, textTransform: 'uppercase'}}>
                  Illustrative gauge
                </div>
                <div style={{marginTop: 20, display: 'flex', flexDirection: 'column', gap: 9}}>
                  {Array.from({length: 10}).map((_, i) => {
                    const filled = i < barsOn;
                    const dropping = i === barsOn && gaugeDrop > 0.02 && gaugeDrop < 0.98;
                    return (
                      <div
                        key={i}
                        style={{
                          height: 22,
                          width: 318,
                          backgroundColor: filled ? (i < 3 ? C.red : C.amber) : 'rgba(236,230,218,0.07)',
                          border: `1px solid ${filled ? 'transparent' : 'rgba(236,230,218,0.10)'}`,
                          boxShadow: filled && i < 3 ? '0 0 18px rgba(200,86,68,0.35)' : 'none',
                          transform: `scaleX(${dropping ? 0.4 + 0.6 * (1 - (gaugeDrop * 8) % 1) : 1})`,
                          transformOrigin: 'left center',
                        }}
                      />
                    );
                  })}
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      ) : null}

      {/* ---------- PHASE C: head-on archival approach (36.6–42.0) ---------- */}
      {t >= 11.55 ? (
        <div style={{position: 'absolute', inset: 0, opacity: cIn}}>
          <div style={{position: 'absolute', left: 0, top: 196, width: 1080, height: 810, overflow: 'hidden'}}>
            <OffthreadVideo
              src={staticFile('footage/clip_headon.mp4')}
              startFrom={4}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${cZoom}) translateY(${6 - 10 * prog(t, 11.6, 17.0)}px)`,
                filter: 'grayscale(0.3) contrast(1.12) brightness(0.72) saturate(0.7) sepia(0.05)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(5,8,11,0.85) 0%, rgba(5,8,11,0.05) 26%, rgba(5,8,11,0.0) 66%, rgba(5,8,11,0.92) 100%)`}} />
            <div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(140, 34, 22, ${cTint})`, mixBlendMode: 'multiply'}} />
            <div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(0,0,0,${0.35 * eOut(t, 15.9, 17.0)})`}} />
            <div style={{position: 'absolute', left: 44, top: 24}}>
              <ArchivalChip
                label="ARCHIVAL FOOTAGE · B-52 · 1960 · USAF / NARA"
                sub="Illustrative B-52 footage — not the accident aircraft"
              />
            </div>
          </div>

          <div style={{position: 'absolute', left: 72, top: 1044, width: 936}}>
            <Kicker>THE FAILURE</Kicker>
            <Reveal t={t} at={11.85} dur={0.7} y={24} style={{marginTop: 12}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 78, lineHeight: 0.98, letterSpacing: '-0.02em', color: C.inkStrong}}>
                THE CREW STRUGGLED
                <br />
                TO KEEP CONTROL.
              </div>
            </Reveal>
          </div>
        </div>
      ) : null}

      <SceneFade t={t} dur={17} inDur={0.28} outDur={0.36} />
    </Background>
  );
};
