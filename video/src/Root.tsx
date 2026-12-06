import React from 'react';
import { Composition } from 'remotion';
import { MosqueTour, MosqueTourProps } from './MosqueTour';
import { LogoConcept, LOGO_CONCEPT_DURATION } from './LogoConcept';

// 135 + 165 + 180 + 150 + 180 + 180 + 210 + 345 - (7 * 15) = 1440 frames (48s @ 30fps)
const DURATION_IN_FRAMES = 1440;
const FPS = 30;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition<MosqueTourProps>
        id="MosqueTourLandscape"
        component={MosqueTour}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={{ orientation: 'landscape' }}
      />
      <Composition<MosqueTourProps>
        id="MosqueTourVertical"
        component={MosqueTour}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{ orientation: 'vertical' }}
      />
      <Composition
        id="LogoConcept"
        component={LogoConcept}
        durationInFrames={LOGO_CONCEPT_DURATION}
        fps={FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
