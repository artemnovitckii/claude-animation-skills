import React, {CSSProperties} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import timing from './generated/timing.json';

export const FPS = timing.fps;
export const WIDTH = timing.width;
export const HEIGHT = timing.height;
export const DURATION = timing.duration;
export const MARKS = timing.marks;

export const C = {
  bg: '#070a0d',
  bgSoft: '#0b1116',
  panel: 'rgba(17, 25, 31, 0.82)',
  ink: '#ece6da',
  inkStrong: '#f6f2e9',
  muted: '#9a9a93',
  faint: '#66737a',
  amber: '#d7a25a',
  amberBright: '#f2c27c',
  red: '#c85644',
  redDeep: '#7d3026',
  steel: '#7f97a3',
  line: 'rgba(236, 230, 218, 0.18)',
  lineSoft: 'rgba(236, 230, 218, 0.10)',
};

export const FONT = {
  display: '"Inter Tight", "Inter", sans-serif',
  body: '"Inter", sans-serif',
  mono: '"JetBrains Mono", monospace',
  num: '"Poppins", "Inter", sans-serif',
};

export const prog = (t: number, a: number, b: number): number => {
  if (b <= a) return t >= b ? 1 : 0;
  return Math.min(1, Math.max(0, (t - a) / (b - a)));
};
export const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x: number): number => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutQuint = (x: number): number => 1 - Math.pow(1 - x, 5);
export const eOut = (t: number, a: number, b: number): number => easeOutCubic(prog(t, a, b));
export const eIO = (t: number, a: number, b: number): number => easeInOutCubic(prog(t, a, b));
export const eOutQ = (t: number, a: number, b: number): number => easeOutQuint(prog(t, a, b));
export const lerp = (a: number, b: number, p: number): number => a + (b - a) * p;
export const useT = (): number => useCurrentFrame() / FPS;

/** Fade + rise reveal. */
export const Reveal: React.FC<{
  t: number;
  at: number;
  dur?: number;
  y?: number;
  style?: CSSProperties;
  children: React.ReactNode;
  out?: number;
  hold?: number;
}> = ({t, at, dur = 0.65, y = 24, style, children, out, hold = 0.35}) => {
  const p = eOut(t, at, at + dur);
  let op = p;
  if (out !== undefined) {
    op = p * (1 - eOut(t, out, out + hold));
  }
  return (
    <div style={{opacity: op, transform: `translateY(${(1 - p) * y}px)`, ...style}}>{children}</div>
  );
};

/** Masked line reveal for big typography. */
export const LineReveal: React.FC<{
  t: number;
  at: number;
  dur?: number;
  style?: CSSProperties;
  innerStyle?: CSSProperties;
  children: React.ReactNode;
}> = ({t, at, dur = 0.8, style, innerStyle, children}) => {
  const p = easeOutQuint(prog(t, at, at + dur));
  return (
    <div style={{overflow: 'hidden', paddingBottom: '0.08em', marginBottom: '-0.08em', ...style}}>
      <div style={{transform: `translateY(${(1 - p) * 112}%)`, willChange: 'transform', ...innerStyle}}>{children}</div>
    </div>
  );
};

export const Kicker: React.FC<{
  children: React.ReactNode;
  color?: string;
  style?: CSSProperties;
  line?: boolean;
}> = ({children, color = C.amber, style, line = true}) => {
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 14, ...style}}>
      {line ? <div style={{width: 30, height: 2, backgroundColor: color, flexShrink: 0}} /> : null}
      <div
        style={{
          fontFamily: FONT.mono,
          fontWeight: 500,
          fontSize: 20,
          lineHeight: 1.2,
          letterSpacing: '0.17em',
          textTransform: 'uppercase',
          color,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export const ArchivalChip: React.FC<{
  label: string;
  sub?: string;
  style?: CSSProperties;
  tone?: 'dark' | 'amber' | 'red';
}> = ({label, sub, style, tone = 'dark'}) => {
  const border = tone === 'amber' ? 'rgba(215,162,90,0.75)' : tone === 'red' ? 'rgba(200,86,68,0.8)' : 'rgba(236,230,218,0.24)';
  const accent = tone === 'red' ? C.red : C.amber;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'flex-start',
        gap: 11,
        padding: '10px 14px 11px',
        backgroundColor: 'rgba(5, 8, 11, 0.80)',
        border: `1px solid ${border}`,
        borderRadius: 2,
        backdropFilter: 'blur(3px)',
        ...style,
      }}
    >
      <div style={{width: 4, alignSelf: 'stretch', backgroundColor: accent, flexShrink: 0, minHeight: 16}} />
      <div>
        <div
          style={{
            fontFamily: FONT.mono,
            fontWeight: 500,
            fontSize: 16.5,
            lineHeight: 1.3,
            letterSpacing: '0.10em',
            textTransform: 'uppercase',
            color: C.ink,
          }}
        >
          {label}
        </div>
        {sub ? (
          <div
            style={{
              marginTop: 3,
              fontFamily: FONT.mono,
              fontWeight: 500,
              fontSize: 13.5,
              lineHeight: 1.35,
              letterSpacing: '0.075em',
              textTransform: 'uppercase',
              color: tone === 'red' ? '#e0a094' : '#c7b28f',
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** Persistent header chrome drawn inside each scene so it fades with the scene. */
export const Chrome: React.FC<{
  startSec: number;
  opacity?: number;
}> = ({startSec, opacity = 1}) => {
  const frame = useCurrentFrame();
  const t = startSec + frame / FPS;
  const progress = Math.min(1, Math.max(0, t / DURATION));
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: WIDTH,
        height: 132,
        padding: '54px 72px 0',
        boxSizing: 'border-box',
        zIndex: 60,
        opacity,
        pointerEvents: 'none',
      }}
    >
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 36}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <div style={{width: 9, height: 9, backgroundColor: C.amber}} />
          <div
            style={{
              fontFamily: FONT.mono,
              fontWeight: 500,
              fontSize: 19,
              letterSpacing: '0.2em',
              color: C.ink,
              textTransform: 'uppercase',
            }}
          >
            GOLDSBORO · 1961
          </div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 104, height: 2, backgroundColor: 'rgba(236,230,218,0.16)'}}>
        <div style={{width: `${progress * 100}%`, height: 2, backgroundColor: C.amber}} />
      </div>
    </div>
  );
};

/** Cinematic dip to black at scene edges (in and/or out). */
export const SceneFade: React.FC<{
  t: number;
  dur: number;
  inDur?: number;
  outDur?: number;
}> = ({t, dur, inDur = 0.30, outDur = 0.30}) => {
  const a = inDur > 0 ? 1 - prog(t, 0, inDur) : 0;
  const b = outDur > 0 ? prog(t, dur - outDur, dur) : 0;
  const op = Math.min(1, Math.max(a, b));
  return <AbsoluteFill style={{backgroundColor: '#000', opacity: op, zIndex: 300, pointerEvents: 'none'}} />;
};

export const Background: React.FC<{glow?: 'amber' | 'steel' | 'red' | 'none'; style?: CSSProperties; children?: React.ReactNode}> = ({
  glow = 'amber',
  style,
  children,
}) => {
  const tint =
    glow === 'amber'
      ? 'radial-gradient(950px 760px at 50% 38%, rgba(190, 132, 66, 0.13), rgba(7,10,13,0) 70%)'
      : glow === 'steel'
      ? 'radial-gradient(950px 760px at 52% 38%, rgba(84, 122, 142, 0.16), rgba(7,10,13,0) 70%)'
      : glow === 'red'
      ? 'radial-gradient(950px 760px at 50% 40%, rgba(170, 66, 48, 0.15), rgba(7,10,13,0) 70%)'
      : 'none';
  return (
    <AbsoluteFill
      style={{
        backgroundColor: C.bg,
        backgroundImage: `${tint}, linear-gradient(180deg, #0a0f14 0%, #070a0d 46%, #050708 100%)`,
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Global film finish: vignette + animated subtle grain. */
export const FilmFinish: React.FC = () => {
  const frame = useCurrentFrame();
  const dx = Math.round(Math.abs(Math.sin(frame * 12.9898) * 43758.5453) % 28);
  const dy = Math.round(Math.abs(Math.sin(frame * 78.233 + 1.3) * 24634.6345) % 28);
  return (
    <>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.36) 82%, rgba(0,0,0,0.62) 100%)',
          zIndex: 80,
          pointerEvents: 'none',
        }}
      />
      <AbsoluteFill
        style={{
          zIndex: 85,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <Img
          src={staticFile('textures/grain.png')}
          style={{
            position: 'absolute',
            left: -32 - dx,
            top: -32 - dy,
            width: WIDTH + 64,
            height: HEIGHT + 64,
            objectFit: 'cover',
            opacity: 0.085,
            mixBlendMode: 'overlay',
          }}
        />
        <Img
          src={staticFile('textures/grain.png')}
          style={{
            position: 'absolute',
            left: -32 - ((dx * 3) % 28),
            top: -32 - ((dy * 5) % 28),
            width: WIDTH + 64,
            height: HEIGHT + 64,
            objectFit: 'cover',
            opacity: 0.035,
          }}
        />
      </AbsoluteFill>
    </>
  );
};

type Cue = {id: string; start: number; end: number; lines: string[]; text: string};

/** Subtitles: separate editing layer, white bold sans-serif, max two lines, lower third. */
export const Subtitles: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const cues = timing.cues as Cue[];
  // Walk backwards: the last matching cue wins if two ever touch.
  let active: Cue | null = null;
  for (let i = cues.length - 1; i >= 0; i--) {
    const c = cues[i];
    if (t >= c.start - 0.04 && t <= c.end + 0.08) {
      active = c;
      break;
    }
  }
  if (!active) return null;
  const fadeIn = prog(t, active.start - 0.04, active.start + 0.09);
  const fadeOut = 1 - prog(t, active.end - 0.09, active.end + 0.07);
  const opacity = Math.min(fadeIn, fadeOut);
  const maxLen = Math.max(...active.lines.map((l) => l.length));
  const fontSize = Math.max(40, Math.min(48, Math.floor(966 / (maxLen * 0.585))));
  return (
    <>
      <AbsoluteFill
        style={{
          zIndex: 95,
          pointerEvents: 'none',
          opacity: opacity * 0.9,
          background: 'linear-gradient(to top, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.34) 12%, rgba(0,0,0,0) 24%)',
        }}
      />
      <AbsoluteFill
        style={{
          zIndex: 110,
          pointerEvents: 'none',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingBottom: 132,
        }}
      >
        <div
          style={{
            maxWidth: 980,
            padding: '0 24px',
            textAlign: 'center',
            fontFamily: FONT.body,
            fontWeight: 700,
            fontSize,
            lineHeight: 1.27,
            letterSpacing: '-0.012em',
            color: '#ffffff',
            opacity,
            transform: `translateY(${(1 - fadeIn) * 8}px)`,
            textShadow: '0 2px 3px rgba(0,0,0,0.95), 0 0 18px rgba(0,0,0,0.75), 0 1px 0 rgba(0,0,0,0.85)',
          }}
        >
          {active.lines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      </AbsoluteFill>
    </>
  );
};
