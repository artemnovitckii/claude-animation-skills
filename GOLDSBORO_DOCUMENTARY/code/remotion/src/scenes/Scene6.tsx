import React from 'react';
import {Img, staticFile} from 'remotion';
import {
  ArchivalChip,
  Background,
  C,
  Chrome,
  FONT,
  Kicker,
  MARKS,
  Reveal,
  SceneFade,
  eIO,
  eOut,
  eOutQ,
  prog,
  useT,
} from '../lib';

/** Illustrative reconstruction of Weapon 2's free-fall, impact and break-up (no explosion). */
const FallStage: React.FC<{t: number; impactT: number}> = ({t, impactT}) => {
  const groundY = 690;
  const altY = (ft: number) => groundY - ft * 0.122;
  const releaseT = 3.75;
  const impactX = 454;

  const p = prog(t, releaseT, impactT);
  const bx = 446 + 12 * Math.sin(p * 7) * p;
  const by = 275 + (groundY - 275) * Math.pow(p, 1.32);
  const rot = 8 + 10 * Math.sin(p * 9) + 4 * p;
  const dt = t - impactT;
  const hit = dt >= 0;

  // timer readout (report: timer ran and stopped at ~12 s after impact deformation)
  const timerVal = hit ? 12.0 : Math.min(12, Math.max(0, ((t - releaseT) / (impactT - releaseT)) * 12));

  // failed parachute ghost
  const chuteIn = eOut(t, 4.02, 4.2);
  const chuteFail = eIO(t, 4.12, 4.52);
  const chuteOp = chuteIn * (1 - 0.72 * prog(t, 4.65, 5.3));
  const squeeze = 1 - 0.62 * chuteFail;
  const crossOp = eOut(t, 4.32, 4.6);

  const ticks = [5000, 3000, 1000];
  const dust = Array.from({length: 22}).map((_, i) => {
    if (!hit) return null;
    const d2 = Math.max(0, dt);
    const ang = -Math.PI * (0.1 + 0.8 * ((i * 47) % 100) / 100);
    const sp = 50 + (i % 5) * 28;
    const q = Math.min(1, d2 / 1.9);
    const dx = Math.cos(ang) * sp * q;
    const dy = Math.sin(ang) * sp * q * 0.55 + 26 * (1 - Math.pow(1 - Math.min(1, d2 / 0.9), 2)) * (i % 3 ? 1 : -0.3);
    const op = Math.max(0, 1 - d2 / 1.9) * 0.5;
    const r = 2.5 + (i % 4) * 1.8;
    return <circle key={i} cx={impactX + dx} cy={groundY - 4 + dy} r={r} fill={i % 3 === 0 ? '#c9b598' : '#8f8d86'} opacity={op} />;
  });

  const frags = Array.from({length: 5}).map((_, i) => {
    if (!hit) return null;
    const d2 = Math.max(0, dt);
    const q = eOutQ(d2, 0, 0.9);
    const dir = i % 2 ? 1 : -1;
    const fx = impactX + dir * (12 + i * 13) * q + (i - 2) * 6;
    const fy = groundY - 6 - (18 + (i % 3) * 11) * Math.sin(Math.min(1, d2 / 0.7) * Math.PI) - (i % 2) * 5;
    return (
      <g key={i} transform={`translate(${fx},${fy}) rotate(${dir * (25 + i * 35) * q + i * 30})`} opacity={Math.min(1, d2 / 0.12)}>
        <rect x="-9" y="-4" width={14 + (i % 3) * 3} height={7 + (i % 2) * 3} rx="2" fill="#5b4a3f" stroke="#e0b8a2" strokeWidth="1.1" />
      </g>
    );
  });

  const impactLabel = eOut(t, impactT + 0.18, impactT + 0.55);

  return (
    <svg viewBox="0 0 900 770" preserveAspectRatio="xMidYMid meet" style={{width: '100%', height: '100%', display: 'block'}}>
      <defs>
        <pattern id="groundHatch6" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#7f97a3" strokeWidth="1" strokeOpacity="0.35" />
        </pattern>
        <linearGradient id="sky6" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#101d26" />
          <stop offset="70%" stopColor="#0b141a" />
          <stop offset="100%" stopColor="#0a1217" />
        </linearGradient>
        <radialGradient id="dustGlow6" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#cbb89d" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#cbb89d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="900" height="770" fill="url(#sky6)" />

      {/* altitude scale */}
      {ticks.map((ft) => {
        const y = altY(ft);
        return (
          <g key={ft}>
            <line x1="36" y1={y} x2="812" y2={y} stroke="#7f97a3" strokeWidth="0.8" strokeDasharray="2 8" opacity="0.15" />
            <line x1="820" y1={y} x2="834" y2={y} stroke="#8ca2ad" strokeWidth="1" />
            <text x="896" y={y + 4} textAnchor="end" fontFamily={FONT.mono} fontSize="13" fill="#8ca2ad" letterSpacing="0.8">
              {ft.toLocaleString('en-US')} FT
            </text>
          </g>
        );
      })}
      <line x1="820" y1="70" x2="820" y2={groundY} stroke="#8ca2ad" strokeWidth="1" opacity="0.5" />

      {/* ground */}
      <line x1="36" y1={groundY} x2="812" y2={groundY} stroke="#b6c5cc" strokeWidth="1.6" />
      <rect x="36" y={groundY} width="776" height="46" fill="url(#groundHatch6)" />
      <text x="42" y={groundY + 62} fontFamily={FONT.mono} fontSize="13" fill="#8ca2ad" letterSpacing="1.6">
        GROUND LEVEL
      </text>

      {/* timer readout */}
      <g fontFamily={FONT.mono}>
        <text x="46" y="46" fontSize="13" letterSpacing="1.5" fill="#8ca2ad">MC-543 TIMER · ILLUSTRATIVE</text>
        <text x="46" y="84" fontSize="34" letterSpacing="1" fill={hit ? C.amberBright : '#dbe6ea'}>
          {hit ? 'STOPPED AT ≈ 12 s' : `${timerVal.toFixed(1)} s`}
        </text>
        {hit ? (
          <text x="46" y="108" fontSize="13" letterSpacing="1.2" fill="#c8b596">HIGH-VOLTAGE BATTERY NOT ACTIVATED</text>
        ) : null}
      </g>

      {/* separation marker + dashed drop axis */}
      <line x1="446" y1="275" x2={bx} y2={Math.min(by, groundY)} stroke="#d9a08a" strokeWidth="1.3" strokeDasharray="2 6" opacity="0.55" />
      <circle cx="446" cy="275" r="9" fill="none" stroke="#e3aa93" strokeWidth="1.4" />
      <line x1="432" y1="275" x2="460" y2="275" stroke="#e3aa93" strokeWidth="1" opacity="0.6" />
      <text x="396" y="272" textAnchor="end" fontFamily={FONT.mono} fontSize="13.5" letterSpacing="1.2" fill="#d9a08a">
        SEPARATION
      </text>

      {/* failing parachute ghost */}
      {t > 4.0 && t < 5.6 ? (
        <g opacity={Math.max(0, chuteOp)}>
          <g transform={`translate(${bx},${by - 86}) scale(${squeeze},${1})`}>
            <path d="M-40,0 Q-36,-42 0,-44 Q36,-42 40,0" fill="rgba(217,160,138,0.08)" stroke="#e3aa93" strokeWidth="1.8" strokeDasharray="5 5" />
            <line x1="-40" y1="0" x2="-14" y2="34" stroke="#e3aa93" strokeWidth="1.1" opacity="0.8" />
            <line x1="40" y1="0" x2="14" y2="34" stroke="#e3aa93" strokeWidth="1.1" opacity="0.8" />
            <line x1="0" y1="-44" x2="0" y2="34" stroke="#e3aa93" strokeWidth="0.9" opacity="0.5" />
          </g>
          <g opacity={crossOp} transform={`translate(${bx + 38},${by - 122})`}>
            <line x1="-10" y1="-10" x2="10" y2="10" stroke="#ff7b64" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="10" y1="-10" x2="-10" y2="10" stroke="#ff7b64" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <text x={bx + 56} y={by - 114} fontFamily={FONT.mono} fontSize="13" letterSpacing="1.2" fill="#e8b5a3" stroke="#081116" strokeWidth="3" paintOrder="stroke">
            PARACHUTE DID NOT DEPLOY
          </text>
        </g>
      ) : null}

      {/* falling bomb */}
      {!hit && t >= releaseT ? (
        <g transform={`translate(${bx},${by}) rotate(${rot})`}>
          <polygon points="-8,-25 8,-25 4,-15 -4,-15" fill="rgba(70,32,26,0.92)" stroke="#e3aa93" strokeWidth="1.2" />
          <rect x="-6.5" y="-16" width="13" height="34" rx="5.5" fill="rgba(70,32,26,0.92)" stroke="#e3aa93" strokeWidth="1.4" />
          <path d="M-6,18 L0,31 L6,18 Z" fill="#e3aa93" fillOpacity="0.85" stroke="#e3aa93" strokeWidth="1.1" />
        </g>
      ) : null}
      {t < releaseT + 0.3 && t > 3.2 ? (
        <g opacity={1 - prog(t, releaseT, releaseT + 0.3)} transform={`translate(${446},${230 + 45 * prog(t, 3.2, releaseT)}) rotate(${20 + 50 * prog(t, 3.2, releaseT)})`}>
          <rect x="-17" y="-15" width="34" height="30" rx="6" fill="#1a2d37" stroke="#a3b8c1" strokeWidth="1.3" />
        </g>
      ) : null}

      {/* impact: dust, cracks, fragments — no explosion */}
      {hit ? (
        <>
          <ellipse cx={impactX} cy={groundY} rx={210} ry={84} fill="url(#dustGlow6)" opacity={Math.max(0, 1 - dt / 1.4)} />
          {[0, 1, 2].map((i) => {
            const ph = ((dt * 1.05 + i * 0.33) % 1 + 1) % 1;
            return (
              <ellipse
                key={i}
                cx={impactX}
                cy={groundY}
                rx={26 + 150 * ph}
                ry={5 + 26 * ph}
                fill="none"
                stroke="#c9b598"
                strokeWidth="1.4"
                opacity={Math.max(0, 1 - ph) * 0.55 * Math.max(0, 1 - dt / 2.0)}
              />
            );
          })}
          <g stroke="#141a1d" strokeWidth="2.2" fill="none" opacity={Math.min(1, dt / 0.12) * 0.85}>
            <polyline points={`${impactX},${groundY} ${impactX - 22},${groundY + 14} ${impactX - 40},${groundY + 12} ${impactX - 58},${groundY + 28}`} />
            <polyline points={`${impactX},${groundY} ${impactX + 24},${groundY + 12} ${impactX + 44},${groundY + 9} ${impactX + 66},${groundY + 24}`} />
            <polyline points={`${impactX - 4},${groundY} ${impactX - 12},${groundY + 24} ${impactX - 26},${groundY + 38}`} />
          </g>
          {dust}
          {frags}
          <g opacity={impactLabel}>
            <line x1={impactX} y1={groundY - 8} x2={impactX + 26} y2={groundY - 68} stroke="#e3aa93" strokeWidth="1.3" />
            <circle cx={impactX} cy={groundY - 8} r="4.5" fill="#e3aa93" />
            <text x={impactX + 34} y={groundY - 68} fontFamily={FONT.mono} fontSize="17" letterSpacing="2" fill="#f0c0ab">IMPACT</text>
          </g>
        </>
      ) : null}

    </svg>
  );
};

/** SCENE 6 — THE SECOND BOMB (01:10–01:22) */
export const Scene6: React.FC = () => {
  const t = useT(); // local 0..12
  // 76.059 s in generated/timing.json, expressed in scene-local seconds.
  const impactT = MARKS.impact - 70; // 6.059 s local

  const aOut = 1 - eOut(t, 2.95, 3.2);
  const bIn = eOut(t, 3.12, 3.42);
  const verdictIn = eOut(t, 8.85, 9.2);
  const jolt = t > impactT ? 7 * Math.exp(-(t - impactT) * 7) * Math.sin((t - impactT) * 42) : 0;

  return (
    <Background glow="red" style={{backgroundColor: '#06090c'}}>
      <Chrome startSec={70} />

      {/* ---------- PHASE A: recovery photograph (70.0–73.2) ---------- */}
      {t < 3.3 ? (
        <div style={{position: 'absolute', inset: 0, opacity: eOut(t, 0.1, 0.5) * aOut}}>
          <div
            style={{
              position: 'absolute',
              left: 72,
              top: 214,
              width: 936,
              height: 560,
              overflow: 'hidden',
              borderRadius: 2,
              border: `1px solid ${C.line}`,
              boxShadow: '0 26px 60px rgba(0,0,0,0.5)',
              backgroundColor: '#0a1014',
            }}
          >
            <Img
              src={staticFile('photos/buried_recovery.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 45%',
                transform: `scale(${1.05 + 0.08 * prog(t, 0, 3.2)}) translateX(${-10 + 16 * prog(t, 0, 3.2)}px)`,
                filter: 'grayscale(0.3) contrast(1.08) brightness(0.86) sepia(0.12)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,8,11,0.62) 0%, rgba(5,8,11,0) 26%, rgba(5,8,11,0) 72%, rgba(5,8,11,0.6) 100%)'}} />
            <div style={{position: 'absolute', left: 18, top: 18}}>
              <ArchivalChip
                label="ARCHIVAL PHOTOGRAPH · U.S. AIR FORCE · 1961"
                sub="Recovery at the Goldsboro site"
              />
            </div>
          </div>

          <div style={{position: 'absolute', left: 72, top: 840, width: 936}}>
            <Kicker>THE SECOND BOMB</Kicker>
            <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between'}}>
              <Reveal t={t} at={0.32} dur={0.7} y={22} style={{marginTop: 8}}>
                <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 104, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                  WEAPON 2
                </div>
              </Reveal>
              <Reveal t={t} at={0.6} dur={0.55} y={10} style={{paddingBottom: 14}}>
                <div style={{fontFamily: FONT.mono, fontSize: 19, letterSpacing: '0.15em', color: '#e3aa93', textAlign: 'right'}}>
                  MK 39 · FORWARD BOMB BAY
                </div>
              </Reveal>
            </div>
            <Reveal t={t} at={0.95} dur={0.6} y={12} style={{marginTop: 18}}>
              <div style={{fontFamily: FONT.mono, fontSize: 21, letterSpacing: '0.13em', color: '#e3aa93', textTransform: 'uppercase'}}>
                Parachutes did not deploy
              </div>
            </Reveal>
          </div>
        </div>
      ) : null}

      {/* ---------- PHASE B: explanatory animation (73.2–82.0) ---------- */}
      {t >= 3.02 ? (
        <div style={{position: 'absolute', inset: 0, opacity: bIn}}>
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
              top: 208,
              width: 936,
              height: 790,
              borderRadius: 3,
              border: `1px solid ${C.line}`,
              overflow: 'hidden',
              backgroundColor: '#0a131a',
              boxShadow: '0 26px 60px rgba(0,0,0,0.45)',
              transform: `translateY(${jolt}px)`,
            }}
          >
            <FallStage t={t} impactT={impactT} />
          </div>

          {/* verdict block (from "Neither weapon detonated.") */}
          <div style={{position: 'absolute', left: 72, top: 1050, width: 936, opacity: verdictIn, transform: `translateY(${(1 - verdictIn) * 16}px)`, textAlign: 'center'}}>
            <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 78, lineHeight: 1.04, letterSpacing: '-0.02em', color: C.inkStrong}}>
              NEITHER WEAPON
              <br />
              DETONATED.
            </div>
            <div style={{marginTop: 20, fontFamily: FONT.mono, fontSize: 16, letterSpacing: '0.16em', color: C.muted, textTransform: 'uppercase'}}>
              Sandia SCDR 81-61 · 1961
            </div>
          </div>
        </div>
      ) : null}

      <SceneFade t={t} dur={12} inDur={0.28} outDur={0.32} />
    </Background>
  );
};
