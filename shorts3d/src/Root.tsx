import React from 'react';
import {Composition} from 'remotion';
import {Prueba} from './Video';
import {DURATION, FPS} from './timeline';
import {Film} from './film/Film';
import {DURATION as FILM_DUR} from './film/story';
export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="Short" component={Prueba} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  <Composition id="Karansebes" component={Film} durationInFrames={FILM_DUR} fps={FPS} width={1080} height={1920} />
  </>
);
