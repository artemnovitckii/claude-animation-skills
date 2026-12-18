import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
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
  lerp,
  prog,
  useT,
} from '../lib';

/* ---------- simplified MC-772 Arm/Safe switch graphic (illustrative, not an engineering drawing) ---------- */
const SwitchPanel: React.FC<{id: string; t: number; tension: number; lit: number; statusLine: string}> = ({id, t, tension, lit, statusLine}) => {
  const wobble = Math.sin(t * 13.0) * 1.8 * tension * (1 - lit);
  const ticks = Array.from({length: 9}).map((_, i) => {
    const deg = 180 - i * 22.5;
    const rad = (deg * Math.PI) / 180;
    const r0 = 176;
    const r1 = i % 2 === 0 ? 194 : 186;
    return {
      x1: 450 + Math.cos(rad) * r0,
      y1: 440 - Math.sin(rad) * r0,
      x2: 450 + Math.cos(rad) * r1,
      y2: 440 - Math.sin(rad) * r1,
      major: i % 2 === 0,
    };
  });
  const screws = [
    [62, 62],
    [838, 62],
    [62, 718],
    [838, 718],
  ];
  return (
    <svg viewBox="0 0 900 780" preserveAspectRatio="xMidYMid meet" style={{width: '100%', height: '100%', display: 'block'}}>
      <defs>
        <linearGradient id={`panel-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d2a32" />
          <stop offset="52%" stopColor="#111b21" />
          <stop offset="100%" stopColor="#0a1217" />
        </linearGradient>
        <radialGradient id={`lamp-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.amberBright} stopOpacity={0.38 * lit} />
          <stop offset="100%" stopColor={C.amberBright} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`armglow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.red} stopOpacity={0.34 * tension * (1 - lit)} />
          <stop offset="100%" stopColor={C.red} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`lever-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7b8e98" />
          <stop offset="100%" stopColor="#d7a25a" />
        </linearGradient>
        <linearGradient id={`glass-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0c171d" />
          <stop offset="100%" stopColor="#05090c" />
        </linearGradient>
      </defs>

      <rect x="18" y="18" width="864" height="744" rx="24" fill={`url(#panel-${id})`} stroke="#3e5460" strokeWidth="2" />
      <rect x="36" y="36" width="828" height="708" rx="15" fill="none" stroke="rgba(215,162,90,0.20)" strokeWidth="1.2" />
      <rect x="44" y="44" width="812" height="692" rx="11" fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="2" />
      {screws.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="10" fill="#22313a" stroke="#627b88" strokeWidth="1.4" />
          <line x1={x - 6} y1={y - 3} x2={x + 6} y2={y + 3} stroke="#0a1217" strokeWidth="2" />
        </g>
      ))}

      {/* engraved header */}
      <text x="86" y="102" fontFamily={FONT.mono} fontSize="25" letterSpacing="4" fill="#c8b596">MC-772</text>
      <text x="820" y="102" textAnchor="end" fontFamily={FONT.mono} fontSize="18.5" letterSpacing="4" fill="#9fb3bd">ARM / SAFE SWITCH</text>
      <line x1="86" y1="120" x2="820" y2="120" stroke="rgba(236,230,218,0.14)" strokeWidth="1" />

      {/* arm-side tension glow */}
      <ellipse cx="220" cy="390" rx="190" ry="140" fill={`url(#armglow-${id})`} />

      {/* labels */}
      <text x="208" y="364" textAnchor="middle" fontFamily={FONT.display} fontWeight={800} fontSize="62" letterSpacing="2" fill="#b97b6e" opacity={0.72 + 0.2 * tension}>
        ARM
      </text>
      <text x="692" y="364" textAnchor="middle" fontFamily={FONT.display} fontWeight={800} fontSize="62" letterSpacing="2" fill={C.amberBright}>
        SAFE
      </text>

      {/* dial arc + ticks */}
      <path d="M 276 440 A 174 174 0 0 1 624 440" fill="none" stroke="#4d636f" strokeWidth="5" />
      {ticks.map((tk, i) => (
        <line key={i} x1={tk.x1} y1={tk.y1} x2={tk.x2} y2={tk.y2} stroke={tk.major ? '#a9bcc4' : '#5f7884'} strokeWidth={tk.major ? 2 : 1.2} />
      ))}
      <path d="M 214 440 A 162 162 0 0 1 398 298" fill="none" stroke={C.red} strokeWidth="2.4" strokeOpacity="0.55" strokeDasharray="4 6" />

      {/* lever + hub */}
      <g transform={`rotate(${wobble} 450 440)`}>
        <rect x="438" y="424" width="142" height="32" rx="16" fill={`url(#lever-${id})`} stroke="#e9c38a" strokeWidth="1.4" />
        <circle cx="580" cy="440" r="25" fill={C.amberBright} stroke="#fbe2b8" strokeWidth="2.4" />
        <circle cx="580" cy="440" r="10" fill="#2a3b45" stroke="#f3d29f" strokeWidth="1.4" />
      </g>
      <circle cx="450" cy="440" r="58" fill="#26363f" stroke="#708994" strokeWidth="3" />
      <circle cx="450" cy="440" r="38" fill="#14212a" stroke="#4d636f" strokeWidth="2" />
      <circle cx="450" cy="440" r="12" fill="#d7a25a" />

      {/* indicator window */}
      <text x="450" y="534" textAnchor="middle" fontFamily={FONT.mono} fontSize="15" letterSpacing="4" fill="#7f97a3">INDICATOR</text>
      <rect x="300" y="550" width="300" height="94" rx="9" fill={`url(#glass-${id})`} stroke="#4d636f" strokeWidth="2.2" />
      <ellipse cx="450" cy="600" rx="160" ry="72" fill={`url(#lamp-${id})`} />
      {lit > 0.01 ? <rect x="300" y="550" width="300" height="94" rx="9" fill="none" stroke={C.amberBright} strokeWidth="2.2" opacity={lit} /> : null}
      <text x="450" y="617" textAnchor="middle" fontFamily={FONT.mono} fontWeight={500} fontSize="48" letterSpacing="9" fill={C.amberBright}>
        SAFE
      </text>

      <text x="450" y="702" textAnchor="middle" fontFamily={FONT.mono} fontSize="16.5" letterSpacing="3" fill={lit > 0.4 ? '#e8c796' : '#8ca2ad'}>
        {statusLine}
      </text>
    </svg>
  );
};

/** SCENE 5 — THE FIRST BOMB (00:55–01:10) */
export const Scene5: React.FC = () => {
  const t = useT(); // local 0..15

  // phase envelopes
  const aOut = 1 - eOut(t, 2.95, 3.2);
  const bIn = eOut(t, 3.15, 3.4);
  const bOut = 1 - eOut(t, 6.95, 7.2);
  const cIn = eOut(t, 7.15, 7.4);
  const cOut = 1 - eOut(t, 9.85, 10.06);

  // phase D (MC-772 switch)
  // Key marks come from generated/timing.json (absolute seconds); convert to scene-local time.
  const safeSS = MARKS.safeSilenceStart - 55; // 12.636 s local
  const safeWord = MARKS.safeWord - 55;       // 13.186 s local
  // blackout: on just after the silence starts, off just before the word "SAFE"
  const blackout = prog(t, safeSS + 0.02, safeSS + 0.075) * (1 - prog(t, safeWord - 0.012, safeWord + 0.005));
  const chromeOp = t < safeSS + 0.02 ? Math.max(0, 1 - prog(t, safeSS - 0.095, safeSS)) : eOut(t, safeWord + 0.15, safeWord + 0.5);
  const revealOn = t >= safeWord;
  const revealP = eOutQ(t, safeWord, safeWord + 0.62);
  const tension = eIO(t, 11.0, safeSS + 0.02) * (1 - prog(t, safeWord - 0.05, safeWord));
  const lit = revealOn ? eOut(t, safeWord, safeWord + 0.35) : 0;

  // phase B steps
  const steps = [
    {n: '01', title: 'SAFING PINS EXTRACTED', at: 3.45},
    {n: '02', title: 'PARACHUTES DEPLOYED', at: 4.02},
    {n: '03', title: 'BAROSWITCH CLOSED', at: 4.59},
    {n: '04', title: 'GENERATOR & TIMER STARTED', at: 5.16},
    {n: '05', title: 'TIMER CLOSED AT 42 SECONDS', at: 5.73},
  ];
  const gateAt = 6.30;
  const gateP = eOut(t, gateAt, gateAt + 0.45);

  return (
    <Background glow="amber" style={{backgroundColor: '#06090c'}}>
      {/* PHASE A: archival weapon photo */}
      {t < 3.3 ? (
        <div style={{position: 'absolute', inset: 0, opacity: eOut(t, 0.1, 0.5) * aOut}}>
          <div
            style={{
              position: 'absolute',
              left: 200,
              top: 174,
              width: 680,
              height: 860,
              overflow: 'hidden',
              borderRadius: 2,
              border: `1px solid ${C.line}`,
              boxShadow: '0 30px 70px rgba(0,0,0,0.55)',
              backgroundColor: '#0c1114',
            }}
          >
            <Img
              src={staticFile('photos/weapon1_color.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 42%',
                transform: `scale(${1.03 + 0.07 * prog(t, 0, 3.2)}) translateY(${8 - 14 * prog(t, 0, 3.2)}px)`,
                filter: 'contrast(1.06) saturate(0.82) brightness(0.9) sepia(0.08)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,8,11,0.62) 0%, rgba(5,8,11,0) 24%, rgba(5,8,11,0) 74%, rgba(5,8,11,0.62) 100%)'}} />
            <div style={{position: 'absolute', left: 18, top: 18}}>
              <ArchivalChip
                label="ARCHIVAL PHOTOGRAPH · U.S. AIR FORCE · 1961"
                sub="Mk 39 Weapon 1 · found in a tree at Goldsboro"
              />
            </div>
          </div>
          <div style={{position: 'absolute', left: 72, top: 1064, width: 936}}>
            <Kicker>THE FIRST BOMB</Kicker>
            <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between'}}>
              <Reveal t={t} at={0.32} dur={0.7} y={22} style={{marginTop: 8}}>
                <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 104, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                  WEAPON 1
                </div>
              </Reveal>
              <Reveal t={t} at={0.6} dur={0.55} y={10} style={{paddingBottom: 14}}>
                <div style={{fontFamily: FONT.mono, fontSize: 19, letterSpacing: '0.15em', color: C.amberBright, textAlign: 'right'}}>
                  MK 39 · AFT BOMB BAY
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      ) : null}

      {/* PHASE B: safety-sequence diagram */}
      {t >= 3.05 && t < 7.3 ? (
        <div style={{position: 'absolute', inset: 0, opacity: bIn * bOut}}>
          <div style={{position: 'absolute', left: 72, top: 150, width: 936}}>
            <Kicker>THE FIRST BOMB</Kicker>
            <Reveal t={t} at={3.2} dur={0.6} y={18} style={{marginTop: 8}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 66, lineHeight: 1.0, letterSpacing: '-0.018em', color: C.inkStrong}}>
                THE SAFETY SEQUENCE
              </div>
            </Reveal>
            <Reveal t={t} at={3.35} dur={0.55} y={8} style={{marginTop: 10}}>
              <div style={{fontFamily: FONT.mono, fontSize: 16.5, letterSpacing: '0.1em', color: C.amber, textTransform: 'uppercase'}}>
                Simplified · after Sandia SCDR 81-61, Fig. 4
              </div>
            </Reveal>
          </div>

          <div style={{position: 'absolute', left: 72, top: 300, width: 936}}>
            {steps.map((s) => {
              const p = eOut(t, s.at, s.at + 0.42);
              return (
                <div
                  key={s.n}
                  style={{
                    height: 98,
                    marginBottom: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 20,
                    padding: '0 22px',
                    boxSizing: 'border-box',
                    backgroundColor: 'rgba(17,25,31,0.82)',
                    border: `1px solid ${C.line}`,
                    borderRadius: 3,
                    opacity: p,
                    transform: `translateX(${(1 - p) * -26}px)`,
                  }}
                >
                  <div style={{width: 46, fontFamily: FONT.mono, fontSize: 21, color: C.amber, letterSpacing: '0.06em'}}>{s.n}</div>
                  <div style={{flex: 1, fontFamily: FONT.body, fontWeight: 700, fontSize: 30.5, letterSpacing: '0.012em', color: C.ink}}>{s.title}</div>
                  <svg width="30" height="30" viewBox="0 0 30 30" style={{flexShrink: 0}}>
                    <circle cx="15" cy="15" r="13.5" fill="rgba(215,162,90,0.10)" stroke={C.amber} strokeWidth="1.4" />
                    <path d="M8.5 15.4 L13.2 20 L21.6 10.4" fill="none" stroke={C.amberBright} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              );
            })}

            {/* critical gate */}
            <div
              style={{
                height: 104,
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                padding: '0 22px',
                boxSizing: 'border-box',
                background: 'linear-gradient(90deg, rgba(215,162,90,0.18) 0%, rgba(215,162,90,0.06) 60%, rgba(125,48,38,0.16) 100%)',
                border: `1.5px solid rgba(242,194,124,${0.55 + 0.4 * gateP})`,
                borderRadius: 3,
                opacity: gateP,
                transform: `translateX(${(1 - gateP) * -26}px)`,
                boxShadow: '0 0 34px rgba(215,162,90,0.16)',
              }}
            >
              <div style={{width: 46, fontFamily: FONT.mono, fontSize: 21, color: C.amberBright, letterSpacing: '0.06em'}}>06</div>
              <div style={{flex: 1, fontFamily: FONT.body, fontWeight: 700, fontSize: 31, letterSpacing: '0.012em', color: C.inkStrong}}>ARM / SAFE SWITCH — SAFE</div>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 40, lineHeight: 1.1, letterSpacing: '0.04em', color: C.amberBright}}>SAFE</div>
            </div>
          </div>

        </div>
      ) : null}

      {/* PHASE C: authentic declassified document page */}
      {t >= 7.05 && t < 10.15 ? (
        <div style={{position: 'absolute', inset: 0, opacity: cIn * cOut}}>
          <div
            style={{
              position: 'absolute',
              left: 132,
              top: 160,
              width: 816,
              height: 1024,
              overflow: 'hidden',
              borderRadius: 2,
              border: '1px solid rgba(236,230,218,0.22)',
              boxShadow: '0 34px 70px rgba(0,0,0,0.6)',
              backgroundColor: '#e9e6dd',
              transform: `rotate(${-1.1 + 0.4 * prog(t, 7.2, 10.0)}deg)`,
            }}
          >
            <Img
              src={staticFile('docs/sandia_p10_analysis.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 36%',
                transform: `scale(${1.03 + 0.08 * prog(t, 7.2, 10.0)})`,
                filter: 'contrast(1.04) brightness(0.97) sepia(0.06)',
              }}
            />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,14,8,0.10) 0%, rgba(20,14,8,0) 18%, rgba(20,14,8,0) 82%, rgba(20,14,8,0.18) 100%)'}} />
          </div>
          <div style={{position: 'absolute', left: 92, top: 142}}>
            <ArchivalChip
              tone="amber"
              label="DECLASSIFIED · SANDIA SCDR 81-61 · FEB. 1961 · P. 11"
            />
          </div>

          <div style={{position: 'absolute', left: 72, top: 1212, width: 936}}>
            <div
              style={{
                padding: '20px 26px 22px',
                backgroundColor: 'rgba(10,16,21,0.94)',
                border: `1px solid ${C.line}`,
                borderLeft: `4px solid ${C.amber}`,
                boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
                opacity: eOut(t, 7.85, 8.25),
                transform: `translateY(${(1 - eOut(t, 7.85, 8.25)) * 16}px)`,
              }}
            >
              <div style={{fontFamily: FONT.mono, fontSize: 15.5, letterSpacing: '0.15em', color: C.amber, textTransform: 'uppercase'}}>
                Weapon 1 · Report text
              </div>
              <div style={{marginTop: 10, fontFamily: FONT.body, fontWeight: 600, fontSize: 29, lineHeight: 1.34, color: C.inkStrong}}>
                “The MC-772 Arm/Safe Switch and the MC-788 Safing Switch were in the SAFE positions.”
              </div>
              <div style={{marginTop: 12, fontFamily: FONT.mono, fontSize: 14, letterSpacing: '0.07em', color: C.muted, textTransform: 'uppercase'}}>
                Sandia Corp., SCDR 81-61 (Feb. 1961), p. 11
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* PHASE D: the switch + silence + SAFE reveal */}
      {t >= 9.95 ? (
        <>
          {/* pre-reveal layout */}
          {!revealOn ? (
            <div style={{position: 'absolute', inset: 0, opacity: eOut(t, 10.0, 10.35)}}>
              <div style={{position: 'absolute', left: 72, top: 150, width: 936}}>
                <Kicker>ONE CRUCIAL DETAIL</Kicker>
                <div style={{marginTop: 8, fontFamily: FONT.display, fontWeight: 800, fontSize: 84, lineHeight: 1.0, letterSpacing: '-0.02em', color: C.inkStrong}}>
                  ARM / SAFE SWITCH
                </div>
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 72,
                  top: 292,
                  width: 936,
                  height: 811,
                  borderRadius: 4,
                  overflow: 'hidden',
                  opacity: 0.55 + 0.45 * (1 - tension),
                }}
              >
                <SwitchPanel id="pre" t={t} tension={tension} lit={0} statusLine="SIMPLIFIED ILLUSTRATIVE GRAPHIC" />
              </div>
            </div>
          ) : null}

          {/* blackout */}
          <AbsoluteFill style={{backgroundColor: '#000', opacity: blackout, zIndex: 240}} />

          {/* reveal layout */}
          {revealOn ? (
            <div style={{position: 'absolute', inset: 0}}>
              <div style={{position: 'absolute', left: 72, top: 168, width: 936, textAlign: 'center', opacity: eOut(t, safeWord, safeWord + 0.3)}}>
                <div style={{display: 'inline-flex', alignItems: 'center', gap: 16}}>
                  <div style={{width: 34, height: 2, backgroundColor: C.amber}} />
                  <div style={{fontFamily: FONT.mono, fontSize: 21, letterSpacing: '0.26em', color: C.amber, textTransform: 'uppercase'}}>
                    MC-772 ARM/SAFE SWITCH
                  </div>
                  <div style={{width: 34, height: 2, backgroundColor: C.amber}} />
                </div>
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 200,
                  width: 1080,
                  textAlign: 'center',
                  fontFamily: FONT.display,
                  fontWeight: 800,
                  fontSize: 232,
                  lineHeight: 1.0,
                  letterSpacing: `${lerp(0.12, 0.035, revealP)}em`,
                  color: '#f5d190',
                  transform: `scale(${lerp(1.09, 1, revealP)})`,
                  opacity: eOut(t, safeWord, safeWord + 0.22),
                  textShadow: '0 0 60px rgba(242,194,124,0.28), 0 8px 30px rgba(0,0,0,0.6)',
                }}
              >
                SAFE
              </div>
              <div style={{position: 'absolute', left: 72, top: 520, width: 936, height: 800}}>
                <SwitchPanel id="post" t={t} tension={0} lit={lit} statusLine="WEAPON NOT ARMED · DID NOT FIRE" />
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      <Chrome startSec={55} opacity={chromeOp} />
      <SceneFade t={t} dur={15} inDur={0.28} outDur={0.28} />
    </Background>
  );
};
