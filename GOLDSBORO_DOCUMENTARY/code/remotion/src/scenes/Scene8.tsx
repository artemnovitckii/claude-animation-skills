import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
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
  eOutQ,
  prog,
  useT,
} from '../lib';
import {LM, MapSvg, VB_REGION, VB_STATE, VB_ZOOM, lerpVB, toScreen, zoomVB} from '../components/MapView';
import {MapMarkers} from '../components/MapMarkers';

/** SCENE 8 — THE ENDING (01:38–01:55) */
export const Scene8: React.FC = () => {
  const t = useT(); // local 0..17
  const a = 98 + t;

  // phase envelopes
  const aOut = 1 - eOut(t, 5.02, 5.32);
  const mapIn = eOut(t, 5.22, 5.55);
  const mapOut = 1 - eOut(t, 10.62, 11.02);
  const blackIn = prog(t, 10.72, 11.05);
  const chromeOp = t < 10.45 ? 1 : 1 - prog(t, 10.45, 10.85);

  // map camera
  const stage = {left: 72, top: 190, width: 936, height: 655.2};
  const p1 = eIO(a, 103.3, 106.2);
  const p2 = eIO(a, 106.2, 108.85);
  const zoomed = zoomVB(VB_ZOOM, 1.0);
  const drift = zoomVB(zoomed, 1 - 0.05 * prog(a, 108.85, 109.4), 533, 138);
  const vb = lerpVB(lerpVB(VB_STATE, VB_REGION, p1), drift, p2);
  const fS = toScreen(LM.faro, vb, stage);
  const gS = toScreen(LM.goldsboro, vb, stage);
  const sS = toScreen(LM.sjafb, vb, stage);
  const wS = toScreen({x: 524.6, y: 108}, vb, stage);
  const wayneLabel = eOut(a, 105.0, 105.6);
  const faroLabel = eOut(a, 106.6, 107.2);
  const baseLabel = eOut(a, 106.9, 107.5);
  const rings = (t * 0.85) % 1;

  // final title (local 13.0 = 111.0 s)
  const T0 = 12.82;
  const titleFade = 1 - prog(t, 16.25, 17.0);

  return (
    <Background glow="amber" style={{backgroundColor: '#06090c'}}>
      <Chrome startSec={98} opacity={chromeOp} />

      {/* ---------- PHASE A: archival rural North Carolina photograph (98.0–103.3) ---------- */}
      {t < 5.4 ? (
        <div style={{position: 'absolute', inset: 0, opacity: eOut(t, 0.1, 0.5) * aOut}}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 232,
              width: 1080,
              height: 754,
              overflow: 'hidden',
              backgroundColor: '#0c1114',
            }}
          >
            <Img
              src={staticFile('photos/loc_wake_hay_1939.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 50%',
                transform: `scale(${1.06 + 0.09 * prog(t, 0, 5.3)}) translateX(${16 - 32 * prog(t, 0, 5.3)}px)`,
                filter: 'sepia(0.42) grayscale(0.22) contrast(1.1) brightness(0.8) saturate(0.6)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,8,11,0.86) 0%, rgba(5,8,11,0.06) 24%, rgba(5,8,11,0) 62%, rgba(5,8,11,0.92) 100%)'}} />
            <div style={{position: 'absolute', left: 44, top: 26}}>
              <ArchivalChip
                label="ARCHIVAL PHOTOGRAPH · WAKE COUNTY, N.C. · 1939"
                sub="Illustrative rural North Carolina · Library of Congress"
              />
            </div>
          </div>

          <div style={{position: 'absolute', left: 72, top: 1024, width: 936}}>
            <Kicker>THE ENDING</Kicker>
            <Reveal t={t} at={0.35} dur={0.7} y={22} style={{marginTop: 10}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 82, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                RURAL NORTH CAROLINA.
              </div>
            </Reveal>
          </div>
        </div>
      ) : null}

      {/* ---------- PHASE B: slow map zoom (103.3–109.0) ---------- */}
      {t >= 5.1 && t < 11.1 ? (
        <div style={{position: 'absolute', inset: 0, opacity: mapIn * mapOut}}>
          <div
            style={{
              position: 'absolute',
              left: stage.left,
              top: stage.top,
              width: stage.width,
              height: stage.height,
              overflow: 'hidden',
              borderRadius: 3,
              border: `1px solid ${C.line}`,
              backgroundColor: '#09131a',
              boxShadow: '0 26px 60px rgba(0,0,0,0.45)',
            }}
          >
            <MapSvg id="s8" vb={vb} counties={eOut(a, 103.6, 105.2) * 0.85} wayne={eOut(a, 104.8, 105.5)} />

            <MapMarkers
              wS={wS}
              waneLabel={wayneLabel}
              fS={fS}
              faroLabel={faroLabel}
              faroLabelAlign="end"
              gS={gS}
              sS={sS}
              baseLabel={baseLabel}
              rings={rings}
              chipSub="Not to scale"
            />
          </div>

          <div style={{position: 'absolute', left: 72, top: 884, width: 936}}>
            <Kicker>THE PLACE</Kicker>
            <Reveal t={a} at={103.5} dur={0.65} y={20} style={{marginTop: 8}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 70, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                WAYNE COUNTY,
                <br />
                NORTH CAROLINA
              </div>
            </Reveal>
          </div>
        </div>
      ) : null}

      {/* ---------- PHASE C: black + final title (109.0–115.0) ---------- */}
      {t >= 10.7 ? (
        <AbsoluteFill style={{backgroundColor: '#000', opacity: blackIn, zIndex: 200}} />
      ) : null}
      {t >= T0 ? (
        <AbsoluteFill style={{zIndex: 210, opacity: titleFade, alignItems: 'center', justifyContent: 'center'}}>
          <div style={{position: 'absolute', left: 0, top: 742, width: 1080, textAlign: 'center', opacity: eOut(t, T0, T0 + 0.5)}}>
            <div style={{fontFamily: FONT.mono, fontSize: 21, letterSpacing: '0.3em', color: C.amber, textTransform: 'uppercase'}}>
              JANUARY 24, 1961 · WAYNE COUNTY, NORTH CAROLINA
            </div>
          </div>
          <div style={{position: 'absolute', left: 495, top: 800, width: 90 * eOutQ(t, T0 + 0.1, T0 + 0.8), height: 2, backgroundColor: C.amber}} />

          <div style={{position: 'absolute', left: 0, top: 842, width: 1080, textAlign: 'center'}}>
            <LineReveal
              t={t}
              at={T0 + 0.08}
              dur={0.95}
              style={{display: 'inline-block'}}
              innerStyle={{
                fontFamily: FONT.display,
                fontWeight: 800,
                fontSize: 142,
                lineHeight: 1.0,
                letterSpacing: '-0.015em',
                color: C.inkStrong,
              }}
            >
              GOLDSBORO
            </LineReveal>
          </div>

          <div style={{position: 'absolute', left: 0, top: 1004, width: 1080, textAlign: 'center', opacity: eOut(t, T0 + 0.42, T0 + 1.05)}}>
            <div style={{fontFamily: FONT.display, fontWeight: 700, fontSize: 78, lineHeight: 1.0, letterSpacing: '0.1em', color: C.amberBright}}>
              — 1961 —
            </div>
          </div>

          <div style={{position: 'absolute', left: 0, top: 1150, width: 1080, textAlign: 'center', opacity: eOut(t, T0 + 0.8, T0 + 1.4)}}>
            <div style={{fontFamily: FONT.mono, fontSize: 16.5, letterSpacing: '0.22em', color: 'rgba(154,154,147,0.9)', textTransform: 'uppercase'}}>
              A code-built historical documentary
            </div>
          </div>
        </AbsoluteFill>
      ) : null}

      <SceneFade t={t} dur={17} inDur={0.3} outDur={0} />
    </Background>
  );
};
