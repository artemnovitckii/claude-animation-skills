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
  prog,
  useT,
} from '../lib';
import {LM, MapSvg, VB_REGION, VB_STATE, lerpVB, toScreen, zoomVB} from '../components/MapView';
import {MapMarkers} from '../components/MapMarkers';

/* ---------- illustrative reconstruction: aircraft break-up + two falling weapons ---------- */
const Bomb: React.FC<{x: number; y: number; rot: number; color: string; dark: string; opacity?: number}> = ({
  x,
  y,
  rot,
  color,
  dark,
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <polygon points="-8,-25 8,-25 4,-15 -4,-15" fill={dark} stroke={color} strokeWidth="1.2" />
    <rect x="-6.5" y="-16" width="13" height="34" rx="5.5" fill={dark} stroke={color} strokeWidth="1.4" />
    <path d="M-6,18 L0,31 L6,18 Z" fill={color} fillOpacity="0.85" stroke={color} strokeWidth="1.2" />
    <line x1="0" y1="-12" x2="0" y2="15" stroke={color} strokeWidth="0.8" opacity="0.55" />
  </g>
);

const BreakupStage: React.FC<{lt: number}> = ({lt}) => {
  const groundY = 690;
  const altY = (ft: number) => groundY - ft * 0.062;
  const br = eOut(lt, 0.0, 0.85);
  const planeFade = 1 - prog(lt, 2.5, 3.9);
  const crackOp = br * (1 - prog(lt, 0.9, 1.7));

  // Weapon 1: aft bomb bay, separated high (est. 7,000–9,000 ft), slow descent.
  const w1Start = 0.35;
  const p1 = prog(lt, w1Start, 5.6);
  const w1x = 444 - 38 * eIO(p1, 0, 1) + 4 * Math.sin(p1 * 6);
  const w1y = 192 + 198 * Math.pow(p1, 1.12);

  // Weapon 2: forward bomb bay, separated lower (est. 2,000–5,000 ft), fast tumbling fall.
  const w2Start = 2.45;
  const p2 = prog(lt, w2Start, 5.58);
  const w2x = 462 + 44 * p2 + 5 * Math.sin(p2 * 9) * p2;
  const w2y = 466 + 200 * Math.pow(p2, 1.5);
  const w2rot = 14 + p2 * p2 * 225 + 10 * Math.sin(p2 * 11);

  // forward fuselage section falling before W2 separates
  const fp = prog(lt, 0.4, 2.45);
  const fx = 452 + 8 * fp;
  const fy = 158 + 306 * Math.pow(fp, 1.35);

  const ticks = [9000, 6000, 3000];
  const frags = Array.from({length: 12}).map((_, i) => {
    const fpr = eOut(lt, 0.02, 1.25);
    const ang = (i * 2.399 + 0.5) % (Math.PI * 2);
    const dist = 36 + (i % 4) * 24;
    const ddx = Math.cos(ang) * dist * fpr;
    const ddy = Math.sin(ang) * dist * fpr * 0.75 + 46 * fpr + 18 * Math.sin(fpr * Math.PI);
    const op = (1 - prog(lt, 0.9, 1.9)) * 0.9;
    return (
      <rect
        key={i}
        x={-(4 + (i % 3))}
        y={-(3 + (i % 2))}
        width={8 + (i % 3) * 2}
        height={6 + (i % 2) * 2}
        fill={i % 3 === 0 ? '#c8d6dc' : '#55707e'}
        opacity={op}
        transform={`translate(${450 + ddx},${170 + ddy}) rotate(${fpr * 220 * (i % 2 ? 1 : -1) + i * 20})`}
      />
    );
  });

  return (
    <svg viewBox="0 0 900 770" preserveAspectRatio="xMidYMid meet" style={{width: '100%', height: '100%', display: 'block'}}>
      <defs>
        <pattern id="groundHatchB" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#7f97a3" strokeWidth="1" strokeOpacity="0.35" />
        </pattern>
        <linearGradient id="skyB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#12202a" />
          <stop offset="70%" stopColor="#0b141b" />
          <stop offset="100%" stopColor="#0a1218" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="900" height="770" fill="url(#skyB)" />

      {/* altitude grid */}
      {ticks.map((ft) => {
        const y = altY(ft);
        return (
          <g key={ft}>
            <line x1="36" y1={y} x2="812" y2={y} stroke="#7f97a3" strokeWidth="0.8" strokeDasharray="2 8" opacity="0.16" />
            <line x1="820" y1={y} x2="834" y2={y} stroke="#8ca2ad" strokeWidth="1" />
            <text x="896" y={y + 4} textAnchor="end" fontFamily={FONT.mono} fontSize="13" fill="#8ca2ad" letterSpacing="0.8">
              {ft.toLocaleString('en-US')} FT
            </text>
          </g>
        );
      })}
      <line x1="820" y1="70" x2="820" y2={groundY} stroke="#8ca2ad" strokeWidth="1" opacity="0.55" />

      {/* ground */}
      <line x1="36" y1={groundY} x2="812" y2={groundY} stroke="#b6c5cc" strokeWidth="1.6" />
      <rect x="36" y={groundY} width="776" height="46" fill="url(#groundHatchB)" />

      {/* B-52 plan-view schematic breaking up */}
      {planeFade > 0.001 ? (
        <g opacity={planeFade}>
          <g transform={`translate(${-28 * br},${32 * br}) rotate(${-15 * br} 450 160)`}>
            <polygon points="416,128 232,176 234,194 418,164" fill="#1a2c36" stroke="#93aab5" strokeWidth="1.4" />
            <rect x="292" y="138" width="13" height="34" rx="6" fill="#12212a" stroke="#93aab5" strokeWidth="1" />
            <rect x="330" y="128" width="13" height="34" rx="6" fill="#12212a" stroke="#93aab5" strokeWidth="1" />
          </g>
          <g transform={`translate(${30 * br},${40 * br}) rotate(${18 * br} 450 160)`}>
            <polygon points="484,128 668,176 666,194 482,164" fill="#1a2c36" stroke="#93aab5" strokeWidth="1.4" />
            <rect x="595" y="138" width="13" height="34" rx="6" fill="#12212a" stroke="#93aab5" strokeWidth="1" />
            <rect x="557" y="128" width="13" height="34" rx="6" fill="#12212a" stroke="#93aab5" strokeWidth="1" />
          </g>
          <g transform={`translate(${12 * br},${44 * br}) rotate(${11 * br} 450 240)`}>
            <polygon points="424,246 356,264 354,275 426,264" fill="#172831" stroke="#93aab5" strokeWidth="1.2" />
            <polygon points="476,246 544,264 546,275 474,264" fill="#172831" stroke="#93aab5" strokeWidth="1.2" />
            <polygon points="450,226 450,274 444,264" fill="#20343f" stroke="#93aab5" strokeWidth="1" />
          </g>
          <g transform={`translate(${-10 * br},${-26 * br}) rotate(${-8 * br} 450 110)`}>
            <path d="M450,46 C439,52 435,74 433,102 L431,150 L469,150 L467,102 C465,74 461,52 450,46 Z" fill="#1d313c" stroke="#a3b8c1" strokeWidth="1.5" />
            <path d="M442,76 L458,76 L461,92 L439,92 Z" fill="#2e414a" stroke="#d7a25a" strokeWidth="1" />
          </g>
          {lt < 1.2 ? (
            <g transform={`translate(${10 * br + 8 * fp},${24 * br + 6 * fp}) rotate(${7 * br + 10 * fp} 450 230)`}>
              <path d="M433,150 L467,150 L467,244 C460,258 440,258 433,244 Z" fill="#1d313c" stroke="#a3b8c1" strokeWidth="1.5" />
            </g>
          ) : null}
          {/* forward section fragment that carries W2 lower before release */}
          {fp > 0.01 && lt < w2Start + 0.35 ? (
            <g transform={`translate(${fx},${fy}) rotate(${fp * 95 + 12})`} opacity={0.9}>
              <rect x="-19" y="-17" width="38" height="34" rx="7" fill="#1a2d37" stroke="#a3b8c1" strokeWidth="1.3" />
              <line x1="-10" y1="-8" x2="10" y2="10" stroke="#0c161c" strokeWidth="2" />
            </g>
          ) : null}
          {/* crack lines */}
          <g opacity={crackOp} stroke={C.amberBright} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="430,146 444,154 438,166 458,160 464,172 486,150 500,158 520,146 542,156" strokeWidth="2.4" />
            <polyline points="450,118 444,132 456,140 448,152" strokeWidth="1.8" />
            <polyline points="418,132 402,146 392,142 376,158" strokeWidth="1.6" />
            <polyline points="484,132 502,148 512,142 530,158" strokeWidth="1.6" />
          </g>
          {frags}
        </g>
      ) : null}

      {/* W1 trail + bomb + tag */}
      {lt > w1Start ? (
        <g>
          <line x1="450" y1="192" x2={w1x} y2={w1y} stroke={C.amberBright} strokeWidth="1.3" strokeDasharray="2 6" opacity="0.55" />
          <Bomb x={w1x} y={w1y} rot={0} color={C.amberBright} dark="rgba(60,42,20,0.9)" />
          <g transform={`translate(${w1x - 172},${w1y - 24})`} opacity={eOut(lt, w1Start, w1Start + 0.3)}>
            <line x1="132" y1="17" x2="142" y2="20" stroke={C.amberBright} strokeWidth="1.2" />
            <rect x="0" y="0" width="136" height="34" rx="3" fill="rgba(6,10,14,0.86)" stroke="rgba(242,194,124,0.7)" strokeWidth="1.1" />
            <text x="12" y="23" fontFamily={FONT.mono} fontSize="15" letterSpacing="1.8" fill={C.amberBright}>WEAPON 1</text>
          </g>
        </g>
      ) : null}

      {/* W2 trail + bomb + tag */}
      {lt > w2Start ? (
        <g>
          <line x1="464" y1="466" x2={w2x} y2={w2y} stroke="#d9a08a" strokeWidth="1.3" strokeDasharray="2 6" opacity="0.6" />
          <circle cx="464" cy="466" r={8 + 26 * prog(lt, w2Start, w2Start + 0.5)} fill="none" stroke="#d9a08a" strokeWidth="1.2" opacity={1 - prog(lt, w2Start, w2Start + 0.6)} />
          <Bomb x={w2x} y={w2y} rot={w2rot} color="#e3aa93" dark="rgba(70,32,26,0.92)" />
          <g transform={`translate(${Math.min(700, w2x + 34)},${Math.max(330, w2y - 24)})`} opacity={eOut(lt, w2Start + 0.05, w2Start + 0.35)}>
            <line x1="-12" y1="17" x2="0" y2="17" stroke="#d9a08a" strokeWidth="1.2" />
            <rect x="0" y="0" width="136" height="34" rx="3" fill="rgba(6,10,14,0.86)" stroke="rgba(217,160,138,0.7)" strokeWidth="1.1" />
            <text x="12" y="23" fontFamily={FONT.mono} fontSize="15" letterSpacing="1.8" fill="#f0c0ab">WEAPON 2</text>
          </g>
        </g>
      ) : null}
    </svg>
  );
};

/** SCENE 4 — TWO BOMBS FALL (00:42–00:55) */
export const Scene4: React.FC = () => {
  const t = useT(); // local 0..13

  const aOut = 1 - eOut(t, 2.76, 3.04);
  const bIn = eOut(t, 2.96, 3.22);
  const bOut = 1 - eOut(t, 8.42, 8.68);
  const cIn = eOut(t, 8.58, 8.95);
  const lt = t - 3.0;

  // phase C map zoom
  const zoomP = eIO(t, 8.65, 10.3);
  const zoomed = zoomVB(VB_REGION, 0.93, 533, 134.5);
  const vb = lerpVB(VB_STATE, lerpVB(VB_REGION, zoomed, eIO(t, 10.3, 13.0)), zoomP);
  const stage = {left: 72, top: 190, width: 936, height: 655.2};
  const fS = toScreen(LM.faro, vb, stage);
  const gS = toScreen(LM.goldsboro, vb, stage);
  const sS = toScreen(LM.sjafb, vb, stage);
  const wS = toScreen({x: 524.6, y: 108}, vb, stage);
  const waneLabel = eOut(t, 9.8, 10.4);
  const faroLabel = eOut(t, 10.0, 10.55);
  const baseLabel = eOut(t, 10.15, 10.7);
  const rings = (t * 0.85) % 1;

  return (
    <Background glow="amber" style={{backgroundColor: '#06090c'}}>
      <Chrome startSec={42} />

      {/* ---------- PHASE A: archival banking footage (42.0–45.0) ---------- */}
      {t < 3.2 ? (
        <div style={{position: 'absolute', inset: 0, opacity: aOut}}>
          <div style={{position: 'absolute', left: 0, top: 196, width: 1080, height: 810, overflow: 'hidden'}}>
            <OffthreadVideo
              src={staticFile('footage/clip_bank.mp4')}
              startFrom={8}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${1.04 + 0.06 * prog(t, 0, 3.1)}) translateX(${10 - 20 * prog(t, 0, 3.1)}px)`,
                filter: 'grayscale(0.2) contrast(1.1) brightness(0.76) saturate(0.75) sepia(0.07)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,8,11,0.82) 0%, rgba(5,8,11,0.04) 26%, rgba(5,8,11,0.0) 66%, rgba(5,8,11,0.9) 100%)'}} />
            <div style={{position: 'absolute', left: 44, top: 24}}>
              <ArchivalChip
                label="ARCHIVAL FOOTAGE · B-52 · 1960 · USAF / NARA"
                sub="Illustrative B-52 footage — not the accident aircraft"
              />
            </div>
          </div>
          <div style={{position: 'absolute', left: 72, top: 1052, width: 936}}>
            <Kicker>THE BREAKUP</Kicker>
            <Reveal t={t} at={0.35} dur={0.7} y={24} style={{marginTop: 14}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 86, lineHeight: 0.98, letterSpacing: '-0.02em', color: C.inkStrong}}>
                THE BOMBER BEGAN
                <br />
                BREAKING APART.
              </div>
            </Reveal>
          </div>
        </div>
      ) : null}

      {/* ---------- PHASE B: illustrative reconstruction (45.0–50.6) ---------- */}
      {t >= 2.9 && t < 8.9 ? (
        <div style={{position: 'absolute', inset: 0, opacity: bIn * bOut}}>
          <div style={{position: 'absolute', left: 72, top: 146, width: 936, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 15px',
                border: `1px solid ${C.amber}`,
                backgroundColor: 'rgba(215,162,90,0.14)',
                fontFamily: FONT.mono,
                fontSize: 18,
                letterSpacing: '0.15em',
                color: C.amberBright,
                textTransform: 'uppercase',
              }}
            >
              <div style={{width: 8, height: 8, backgroundColor: C.amberBright}} />
              Illustrative reconstruction
            </div>
            <div style={{fontFamily: FONT.mono, fontSize: 15.5, letterSpacing: '0.12em', color: C.muted, textAlign: 'right', textTransform: 'uppercase'}}>
              Code-generated · not to scale
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 72,
              top: 214,
              width: 936,
              height: 800,
              borderRadius: 3,
              border: `1px solid ${C.line}`,
              overflow: 'hidden',
              backgroundColor: '#0a131a',
              boxShadow: '0 26px 60px rgba(0,0,0,0.45)',
            }}
          >
            <div style={{position: 'absolute', inset: 0}}>
              <BreakupStage lt={lt} />
            </div>
          </div>

          <div style={{position: 'absolute', left: 72, top: 1038, width: 936}}>
            <Kicker>TWO BOMBS FALL</Kicker>
            <Reveal t={t} at={3.2} dur={0.65} y={18} style={{marginTop: 10}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 64, lineHeight: 1.0, letterSpacing: '-0.018em', color: C.inkStrong}}>
                TWO WEAPONS. TWO PATHS.
              </div>
            </Reveal>
            <Reveal t={t} at={3.55} dur={0.6} y={12} style={{marginTop: 16}}>
              <div style={{fontFamily: FONT.body, fontWeight: 500, fontSize: 24, color: C.muted}}>
                Report estimates: W1 at 7,000–9,000 ft · W2 at 2,000–5,000 ft
              </div>
            </Reveal>
          </div>
        </div>
      ) : null}

      {/* ---------- PHASE C: geographic map + impact geometry (50.6–55.0) ---------- */}
      {t >= 8.5 ? (
        <div style={{position: 'absolute', inset: 0, opacity: cIn}}>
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
            <MapSvg id="s4" vb={vb} counties={eOut(t, 8.9, 10.4) * 0.85} wayne={eOut(t, 9.5, 10.2)} />

            <MapMarkers
              wS={wS}
              waneLabel={waneLabel}
              fS={fS}
              faroLabel={faroLabel}
              faroLabelAlign="start"
              gS={gS}
              sS={sS}
              baseLabel={baseLabel}
              rings={rings}
              chipSub="Not to scale · illustrative"
            />
          </div>

          <div style={{position: 'absolute', left: 72, top: 882, width: 936}}>
            <Kicker>THE GROUND</Kicker>
            <Reveal t={t} at={9.0} dur={0.65} y={20} style={{marginTop: 8}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 80, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                WAYNE COUNTY, N.C.
              </div>
            </Reveal>
            {[
              {tag: 'W1', text: 'WEAPON 1 — ≈ 1 MILE SHORT', color: C.amberBright, at: 9.55},
              {tag: 'W2', text: 'WEAPON 2 — ≈ 1,500 FT PAST', color: '#e3aa93', at: 9.95},
            ].map((r) => (
              <Reveal key={r.tag} t={t} at={r.at} dur={0.6} y={16}>
                <div style={{marginTop: 18, borderTop: `1px solid ${C.line}`, paddingTop: 16, display: 'flex', alignItems: 'center', gap: 18}}>
                  <div style={{width: 52, height: 52, border: `1px solid ${r.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.mono, fontSize: 19, color: r.color, flexShrink: 0}}>
                    {r.tag}
                  </div>
                  <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 36, color: r.color, letterSpacing: '-0.01em', whiteSpace: 'nowrap'}}>
                    {r.text}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      ) : null}

      <SceneFade t={t} dur={13} inDur={0.25} outDur={0.3} />
    </Background>
  );
};
