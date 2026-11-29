import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { SCENES, SUBTITLES } from './data/timeline';
import { Subtitles } from './components/Subtitles';
import { Scene1Intro } from './scenes/Scene1Intro';
import { Scene2Problem } from './scenes/Scene2Problem';
import { Scene3Solution } from './scenes/Scene3Solution';
import { Scene4LiveDemo1 } from './scenes/Scene4LiveDemo1';
import { Scene5LiveDemo2 } from './scenes/Scene5LiveDemo2';
import { Scene6History } from './scenes/Scene6History';
import { Scene7ErrorHandling } from './scenes/Scene7ErrorHandling';
import { Scene8Impact } from './scenes/Scene8Impact';
import { Scene9Outro } from './scenes/Scene9Outro';

export const HaajariDemo: React.FC = () => {
  const { fps } = useVideoConfig();

  // Automatic audio ducking: lower BGM during active speech, gently lift during pauses/outro
  const getBgmVolume = (frame: number) => {
    const t = frame / fps;
    const isSpeaking = SUBTITLES.some((c) => t >= c.startSec - 0.1 && t <= c.endSec + 0.1);
    return isSpeaking ? 0.35 : 0.75;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0F172A' }}>
      {/* Original User Voice Narration (cleaned & normalized, natural voice preserved) */}
      <Audio src={staticFile('audio/narration_clean.wav')} volume={1} />

      {/* Subtle Royalty-Free Instrumental Background Music with Automatic Ducking */}
      <Audio src={staticFile('audio/bgm_subtle.wav')} volume={getBgmVolume} />

      <Sequence from={SCENES.intro.from} durationInFrames={SCENES.intro.duration}>
        <Scene1Intro />
      </Sequence>

      <Sequence from={SCENES.problem.from} durationInFrames={SCENES.problem.duration}>
        <Scene2Problem />
      </Sequence>

      <Sequence from={SCENES.solution.from} durationInFrames={SCENES.solution.duration}>
        <Scene3Solution />
      </Sequence>

      <Sequence from={SCENES.demo1.from} durationInFrames={SCENES.demo1.duration}>
        <Scene4LiveDemo1 />
      </Sequence>

      <Sequence from={SCENES.demo2.from} durationInFrames={SCENES.demo2.duration}>
        <Scene5LiveDemo2 />
      </Sequence>

      <Sequence from={SCENES.history.from} durationInFrames={SCENES.history.duration}>
        <Scene6History />
      </Sequence>

      <Sequence from={SCENES.errorHandling.from} durationInFrames={SCENES.errorHandling.duration}>
        <Scene7ErrorHandling />
      </Sequence>

      <Sequence from={SCENES.impact.from} durationInFrames={SCENES.impact.duration}>
        <Scene8Impact />
      </Sequence>

      <Sequence from={SCENES.outro.from} durationInFrames={SCENES.outro.duration}>
        <Scene9Outro />
      </Sequence>

      {/* Synchronized Subtitles */}
      <Subtitles />
    </AbsoluteFill>
  );
};
