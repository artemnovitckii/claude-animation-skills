import React from 'react';
import {Composition} from 'remotion';
import {Goldsboro} from './Goldsboro';
import timing from './generated/timing.json';

const FPS = timing.fps;
const DURATION_IN_FRAMES = Math.round(timing.duration * FPS);

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Goldsboro"
      component={Goldsboro}
      durationInFrames={DURATION_IN_FRAMES}
      fps={FPS}
      width={timing.width}
      height={timing.height}
    />
  );
};
