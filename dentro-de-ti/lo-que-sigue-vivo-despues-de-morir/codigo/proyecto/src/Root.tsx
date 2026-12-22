import React from 'react';
import {Composition} from 'remotion';
import {Muerte} from './Video';
import {TOTAL, FPS} from './core';
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Muerte" component={Muerte} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
  </>
);
