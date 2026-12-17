import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import timing from './generated/timing.json';
import {Fonts} from './fonts';
import {FilmFinish, Subtitles} from './lib';
import {Scene1} from './scenes/Scene1';
import {Scene2} from './scenes/Scene2';
import {Scene3} from './scenes/Scene3';
import {Scene4} from './scenes/Scene4';
import {Scene5} from './scenes/Scene5';
import {Scene6} from './scenes/Scene6';
import {Scene7} from './scenes/Scene7';
import {Scene8} from './scenes/Scene8';

const FPS = timing.fps;
const scenes = timing.scenes;

/**
 * Master composition: 8 fixed-timecode scenes, global film finish and a separate
 * subtitle layer. The mastered mix (narration + music + ambience + SFX) is attached
 * here for editability in Remotion Studio; the delivered MP4 is muxed from the
 * picture-only render and the same WAV by code/ffmpeg/encode_final.sh.
 */
export const Goldsboro: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Fonts />
      <Audio src={staticFile('audio/final_mix.wav')} />

      <Sequence from={Math.round(scenes[0].start * FPS)} durationInFrames={Math.round((scenes[0].end - scenes[0].start) * FPS)} name="S1 The Hook">
        <Scene1 />
      </Sequence>
      <Sequence from={Math.round(scenes[1].start * FPS)} durationInFrames={Math.round((scenes[1].end - scenes[1].start) * FPS)} name="S2 The Mission">
        <Scene2 />
      </Sequence>
      <Sequence from={Math.round(scenes[2].start * FPS)} durationInFrames={Math.round((scenes[2].end - scenes[2].start) * FPS)} name="S3 The Failure">
        <Scene3 />
      </Sequence>
      <Sequence from={Math.round(scenes[3].start * FPS)} durationInFrames={Math.round((scenes[3].end - scenes[3].start) * FPS)} name="S4 Two Bombs Fall">
        <Scene4 />
      </Sequence>
      <Sequence from={Math.round(scenes[4].start * FPS)} durationInFrames={Math.round((scenes[4].end - scenes[4].start) * FPS)} name="S5 The First Bomb">
        <Scene5 />
      </Sequence>
      <Sequence from={Math.round(scenes[5].start * FPS)} durationInFrames={Math.round((scenes[5].end - scenes[5].start) * FPS)} name="S6 The Second Bomb">
        <Scene6 />
      </Sequence>
      <Sequence from={Math.round(scenes[6].start * FPS)} durationInFrames={Math.round((scenes[6].end - scenes[6].start) * FPS)} name="S7 The Investigation">
        <Scene7 />
      </Sequence>
      <Sequence from={Math.round(scenes[7].start * FPS)} durationInFrames={Math.round((scenes[7].end - scenes[7].start) * FPS)} name="S8 The Ending">
        <Scene8 />
      </Sequence>

      <FilmFinish />
      <Subtitles />
    </AbsoluteFill>
  );
};
