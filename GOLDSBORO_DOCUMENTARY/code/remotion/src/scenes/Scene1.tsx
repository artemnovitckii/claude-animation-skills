import React from 'react';
import {AbsoluteFill, OffthreadVideo, staticFile} from 'remotion';
import {
  ArchivalChip,
  C,
  FONT,
  LineReveal,
  MARKS,
  SceneFade,
  eOut,
  prog,
  useT,
} from '../lib';

/** SCENE 1 — THE HOOK (00:00–00:10) */
export const Scene1: React.FC = () => {
  const t = useT();
  const videoIn = eOut(t, 0.22, 1.0);
  const titleOut = 1 - eOut(t, 9.0, 9.55);
  const scale = 1.07 + 0.11 * prog(t, 0, 10);
  const tx = -12 + 20 * prog(t, 0, 10);
  const reveal = MARKS.titleReveal;

  return (
    <AbsoluteFill style={{backgroundColor: '#040506', overflow: 'hidden'}}>
      <AbsoluteFill style={{opacity: videoIn}}>
        <AbsoluteFill style={{transform: `scale(${scale}) translate(${tx}px, ${-8 + 16 * prog(t, 0, 10)}px)`}}>
          <OffthreadVideo
            src={staticFile('footage/clip_clouds.mp4')}
            startFrom={6}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '50% 44%',
              filter: 'grayscale(0.18) contrast(1.1) brightness(0.70) saturate(0.78) sepia(0.08)',
            }}
          />
        </AbsoluteFill>
      </AbsoluteFill>

      {/* cinematic gradients */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(3,5,7,0.90) 0%, rgba(3,5,7,0.62) 18%, rgba(3,5,7,0.0) 42%, rgba(3,5,7,0.0) 58%, rgba(3,5,7,0.66) 82%, rgba(3,5,7,0.92) 100%)',
        }}
      />

      {/* title block */}
      <div style={{position: 'absolute', left: 72, top: 196, width: 940, opacity: titleOut}}>
        <LineReveal t={t} at={reveal} dur={0.8}>
          <div
            style={{
              fontFamily: FONT.body,
              fontWeight: 700,
              fontSize: 42,
              lineHeight: 1.1,
              letterSpacing: '0.2em',
              color: C.amberBright,
              textShadow: '0 2px 18px rgba(0,0,0,0.65)',
            }}
          >
            THE NUCLEAR BOMB
          </div>
        </LineReveal>
        <LineReveal t={t} at={reveal + 0.18} dur={0.85} style={{marginTop: 18}}>
          <div
            style={{
              fontFamily: FONT.display,
              fontWeight: 800,
              fontSize: 98,
              lineHeight: 0.96,
              letterSpacing: '-0.018em',
              color: C.inkStrong,
              textShadow: '0 4px 26px rgba(0,0,0,0.72)',
            }}
          >
            AMERICA ALMOST
          </div>
        </LineReveal>
        <LineReveal t={t} at={reveal + 0.34} dur={0.85}>
          <div
            style={{
              fontFamily: FONT.display,
              fontWeight: 800,
              fontSize: 98,
              lineHeight: 1.0,
              letterSpacing: '-0.018em',
              color: C.inkStrong,
              textShadow: '0 4px 26px rgba(0,0,0,0.72)',
            }}
          >
            DROPPED ON ITSELF
          </div>
        </LineReveal>
      </div>

      {/* archival source chip */}
      <div style={{position: 'absolute', left: 72, top: 1432, opacity: eOut(t, 2.3, 3.1) * (1 - eOut(t, 9.0, 9.5))}}>
        <ArchivalChip
          label="ARCHIVAL FOOTAGE · B-52 · 1960 · USAF / NARA"
          sub="Illustrative B-52 footage — not the accident aircraft"
        />
      </div>

      <SceneFade t={t} dur={10} inDur={0.45} outDur={0.28} />
    </AbsoluteFill>
  );
};
