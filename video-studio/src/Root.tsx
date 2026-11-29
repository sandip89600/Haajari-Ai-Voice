import React from 'react';
import { Composition, Still } from 'remotion';
import './styles.css';
import { FPS, TOTAL_DURATION_FRAMES } from './data/timeline';
import { HaajariDemo } from './HaajariDemo';
import { HaajariThumbnail } from './HaajariThumbnail';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="HaajariDemo"
        component={HaajariDemo}
        durationInFrames={TOTAL_DURATION_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Still
        id="HaajariThumbnail"
        component={HaajariThumbnail}
        width={1280}
        height={720}
      />
    </>
  );
};
